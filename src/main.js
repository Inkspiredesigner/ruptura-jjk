import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {KITS,fighter,act,step,think,move,dist} from './combat.js';
import {loadAll,make} from './characters.js';
import {turn} from './facing.js';
import {loadVoices,speak,hush,pauseVoices} from './voices.js';
import {loadArena,cosmos} from './arenas.js';
import {grow,clamp,WORLD} from './combat.js';
import {send,leave as netLeave,lobby} from './net.js';
import {VOICE} from './combat.js';
import {destruction} from './destruct.js';
import {forge} from './forge.js';
import {loadSfx,sfx} from './sfx.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {aloft,canTp,TP_RANGE} from './combat.js';
import {FX} from './fx.js';
const $=id=>document.getElementById(id),R=new THREE.WebGLRenderer({antialias:true});
document.body.prepend(R.domElement);R.shadowMap.enabled=true;
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.1,300),comp=new EffectComposer(R);
const bloom=new UnrealBloomPass(new THREE.Vector2(256,256),.55,.4,.72);comp.addPass(new RenderPass(scene,cam));comp.addPass(bloom);
const resize=()=>{R.setSize(innerWidth,innerHeight);comp.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()};onresize=resize;
const hemi=new THREE.HemisphereLight(0x9bb8ff,0x302028,1.4),sun=new THREE.DirectionalLight(0xffffff,2);sun.position.set(8,18,6);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-20});scene.add(hemi,sun);
const warp=new ShaderPass({uniforms:{tDiffuse:{value:null},c:{value:new THREE.Vector2()},s:{value:0},t:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:'uniform sampler2D tDiffuse;uniform vec2 c;uniform float s,t;varying vec2 u;void main(){vec2 d=u-c;float l=length(d);gl_FragColor=texture2D(tDiffuse,u+d/(l+.001)*sin(l*70.-t*12.)*s*smoothstep(.28,0.,l));}'});comp.addPass(warp);
const fx=new FX(scene),runForge=forge(scene),arena=new THREE.Group();scene.add(arena);
const ruin=destruction(scene,arena);let trail=0;
function wreck(x,z,r){ruin.crater(x,z,r);ruin.props(x,z,r+3);for(let i=0;i<r*2;i++)ruin.wall(x,z,Math.random()*6.28,r*.7);fx.dust(x,.3,z,5,r*.35);fx.debris(x,.3,z,0x3a2a20,Math.ceil(r*4))}
let sky,fighters,views,playing=false,time=99,yaw=0,zoom=6,paused=false;
let imported,real=0;const space=cosmos();scene.add(space.g);
function buildArena(n){real=n;
 arena.children.filter(o=>o===imported?.root).forEach(o=>arena.remove(o));arena.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});arena.clear();
 sky=new THREE.Color(n===2?0x5f7fa8:n?0x0b2420:0x241a3a);scene.background=sky.clone();scene.fog=new THREE.Fog(sky.clone(),25,80);
 if(n===2&&imported){arena.add(imported.root);return}
 const add=(g,c,x,y,z,e=0)=>{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,emissive:e,roughness:.9}));m.position.set(x,y,z);m.receiveShadow=m.castShadow=true;arena.add(m);return m};
 add(new THREE.CylinderGeometry(19,19,1,64),n?0x1d2b27:0x34343c,0,-.5,0);
 add(new THREE.TorusGeometry(19,.12,6,96),0,0,.05,0,n?0x2fae7a:0xb04a6a).rotation.x=Math.PI/2;
 for(let i=0;i<40;i++){const a=i/40*6.283,r=22+Math.random()*10,h=3+Math.random()*12;
  const b=add(n?new THREE.ConeGeometry(.8+Math.random(),h,5):new THREE.BoxGeometry(3,h,3),n?0x24453b:0x2b2a38,Math.cos(a)*r,h/2-1,Math.sin(a)*r);
  b.rotation.set((Math.random()-.5)*.25,a,(Math.random()-.5)*.25);
  if(!n)for(let y=1;y<h-1;y+=2)if(Math.random()<.4){const w=add(new THREE.BoxGeometry(.5,.6,3.05),0,0,0,0,0xffc56b);w.position.set(0,y-h/2,0);b.add(w)}}
 for(let i=0;i<60;i++){const a=Math.random()*6.283,r=14+Math.random()*5;const m=add(new THREE.DodecahedronGeometry(.1+Math.random()*.35),0x55505a,Math.cos(a)*r,.1,Math.sin(a)*r);m.userData.home=m.position.clone()}
 add(new THREE.SphereGeometry(4,32,16),0,-30,28,-60,n?0x9fffe0:0xffb0a0)}
let ac;function beep(f,d=.15,type='sawtooth'){const v=+$('vol').value;if(!v)return;ac??=new AudioContext();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
 o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f/4,t+d);g.gain.setValueAtTime(v*.2,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ac.destination);o.start();o.stop(t+d)}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
let freeze=0,swap=null,wellView=null;
const say=m=>{$('msg').textContent=m;clearTimeout(say.t);say.t=setTimeout(()=>$('msg').textContent='',2500)};
function emit(type,a,d){const vol=+$('vol').value;
 const snd={hit:'punch',punch:'swoosh',dodge:'swoosh',cut:'slice'}[type]||type==='boom'&&(a.type==='reap'?'slice':'explosion')||type==='launch'&&'swoosh';if(snd)sfx(snd,vol);
 if(type==='clash'){say('Disputa de domínios: '+KITS[a.k].name+' vence');fx.wave(0,0,0xffffff,19);fx.shake=1;return}
 if(type==='broke'){say('Domínio quebrado!');fx.wave(a.x,a.z,0xffffff,14);fx.shake=.8;sfx('explosion',vol);return}
 if(type==='cancel'){say('Cena interrompida!');fx.wave(a.x,a.z,0xff3050,5);fx.shake=.6;return}
 if(type==='leap'){fx.wave(a.x,a.z,KITS[a.k].color,3);fx.dust(a.x,.2,a.z,6,.3);sfx('swoosh',vol);return}
 if(type==='grab'){fx.glow(a.x,1.2+(a.y||0),a.z,KITS[d.k].color,1.6,.25);fx.shake=.4;sfx('punch',vol);return}
 if(type==='heal'){beep(400,.6,'sine');return}
 if(type==='healed'){say('Vida recuperada');fx.wave(a.x,a.z,0xffffff,6);fx.burst(a.x,1.2,a.z,0xffffff,200,4);fx.glow(a.x,1.2,a.z,0xffffff,2.5,.6);beep(900,.8,'sine');return}const c=KITS[a.k].color;
 if(type==='hit'){freeze=.06;const by=KITS[fighters[1-fighters.indexOf(a)]?.k??a.k].color;fx.glow(a.x,1.25,a.z,by,.6,.14);fx.dust(a.x,1.2,a.z,2,.18);fx.shake=.16;beep(150,.12,'square')}
 else if(type==='guard'){fx.shield(a.x,a.z,c,views[fighters.indexOf(a)].root.rotation.y);fx.glow(a.x,1.15,a.z,c,1.6,.25);beep(600,.1,'triangle')}
 else if(type==='punch')beep(260,.07,'triangle');
 else if(type==='dodge')for(let i=0;i<4;i++)fx.glow(a.x-a.dash.x*i*.04,1+i%2*.3,a.z-a.dash.z*i*.04,c,.7,.22+i*.06,2.2);
 else if(type==='cast'){beep(120,a.shot.t,'sine');if(a.shot.voice)speak(a.k+'_'+a.shot.key,+$('vol').value)}
 else if(type==='storm'){const o=fighters[1-fighters.indexOf(d)];for(let k=.15;k<=1;k+=.12)ruin.burn(o.x+(a.x-o.x)*k,o.z+(a.z-o.z)*k,k*.45);for(let i=0;i<6;i++)ruin.burn(a.x+Math.cos(i)*2,a.z+Math.sin(i)*2,.5);fx.area(a.x,a.z,3,1.4,0x8090c0);beep(1500,.45,'sine')}
 else if(type==='cut'){for(let i=0;i<4;i++)fx.line(a.x+Math.random()*4-2,.4+Math.random()*2,a.z+Math.random()*4-2,1.6+Math.random()*2,Math.random()*6,Math.random()*3,.22,i%3?0xffffff:0x9fb4ff);ruin.slash(a.x+Math.random()*4-2,a.z+Math.random()*4-2,2.5);fx.shake=.18;beep(700+a.n*120,.06,'square');
  if(!a.n){fx.scar(a.x,a.z,yaw);ruin.crack(a.x,a.z,2.2);ruin.wall(a.x,a.z,Math.random()*6.28,2);fx.wave(a.x,a.z,0xffffff,5);fx.shake=.5}}
 else if(type==='rain'||type==='finale'){const end=type==='finale';for(let i=0;i<(end?40:5);i++){const r=Math.sqrt(Math.random())*17,g=Math.random()*6.28;ruin.slash(Math.cos(g)*r,Math.sin(g)*r,1+Math.random()*4)}
  for(let i=0;i<(end?14:2);i++)ruin.wall(0,0,Math.random()*6.28,1+Math.random()*2);ruin.props(Math.random()*44-22,Math.random()*44-22,7);ruin.rubble(Math.random()*24-12,Math.random()*24-12,1,end?40:3);
  fx.shake=end?1.2:.25;beep(end?60:900+Math.random()*900,end?1.3:.09,end?'sawtooth':'square');if(end){fx.wave(0,0,0xff5a18,19);fx.dust(0,.4,0,12,3)}}
 else if(type==='well'){beep(70,1.2)}
 else if(type==='absorb'){fx.burst(a.x,1.2,a.z,0x3a7bff,4,3,true);fx.shake=.12}
 else if(type==='wellEnd'){wreck(a.x,a.z,2.2);fx.wave(a.x,a.z,0x1e5bff,7);fx.burst(a.x,1.2,a.z,0x9fd0ff,160,7);fx.shake=.4;beep(60,.6)}
 else if(type==='cine'){say(a.cine.key==='f'?KITS[a.k].domain[0]:KITS[a.k].skills.r[0]);beep(50,a.cine.dur,'sine');}
 else if(type==='launch')beep(a.shot.type==='lance'?1400:700,.35);
 else if(type==='boom'){wreck(a.x,a.z,a.type==='lance'?3.2:a.type==='nova'?2:1.1);
  const col={reap:0xffffff,orb:0x1e5bff,nova:0xff1a2a,lance:0x9b30ff,ember:0xff7a12}[a.type],big=a.type==='lance';
  if(a.type==='reap'){ruin.slash(a.x,a.z,3.5,yaw);ruin.slash(a.x,a.z,2.5,yaw+1);ruin.wall(a.x,a.z,Math.random()*6.28,1.4);ruin.props(a.x,a.z,2.5);fx.scar(a.x,a.z,yaw);fx.shake=.25;beep(1800,.12,'square');return}
  if(a.type==='ember'){wreck(a.x,a.z,2.8);fx.blast(a.x,a.z);fx.shake=.9;beep(45,1,'sawtooth');beep(130,.5,'square');return}
  if(a.type==='x'){fx.pillar(a.x,a.z,col);fx.wave(a.x,a.z,col,4);fx.burst(a.x,a.y,a.z,0xffd080,140,8);fx.shake=.6;beep(80,.7);return}
  fx.orb(a.x,a.z,col,big?2:a.type==='nova'?1.1:.9,big?.9:.5);fx.wave(a.x,a.z,col,big?10:5);fx.burst(a.x,a.y,a.z,col,big?300:120,a.type==='orb'?3:9,a.type==='orb');fx.burst(a.x,a.y,a.z,0xffffff,50,7);
  if(big){fx.wave(a.x,a.z,0x3a6bff,9);fx.wave(a.x,a.z,0x9b30ff,6)}fx.shake=big?1.1:.4;beep(big?50:110,big?1.2:.5)}
 else if(type==='domain'){say('Domínio: '+KITS[a.k].domain[0]);if(a.k){fx.wave(a.x,a.z,0xff4a08,16);fx.debris(a.x,.3,a.z,0x2a1008,24);beep(40,1.8,'square')}fx.shake=.8;beep(70,2)}}
const shots=[null,null],hp=new THREE.Vector3(),sp=new THREE.Vector3();
const lamps=[0,1].map(()=>{const l=new THREE.PointLight(0xffffff,0,10);scene.add(l);return l});
function drawShots(dt){let w=0;lamps.forEach(l=>l.intensity=0);fighters.forEach((f,i)=>{const s=f.shot;if(shots[i]&&(!s||shots[i].s!==s)){shots[i].v.remove();shots[i]=null}if(!s)return;
  const v=(shots[i]??={s,v:fx.projectile(s.type)}).v,k=s.live?1:1-Math.max(0,s.t)/s.dur;
  if(s.live)sp.set(s.x,s.y,s.z);else{sp.copy(f.hand);if(s.type==='lance')sp.y+=.5}
  v.set(sp,s.type==='lance'?.2+.8*k:s.type==='reap'?.3+.7*k:s.live?.18+1.5*grow(s):.1+.08*k,dt,s.live,s.live?Math.atan2(s.vx,s.vz):views[i].root.rotation.y);const lt=lamps[i];lt.color.set(v.col);lt.position.copy(sp);lt.intensity=6+9*k;
  sp.project(cam);if(sp.z<1){warp.uniforms.c.value.set(sp.x*.5+.5,sp.y*.5+.5);w=(s.type==='reap'?.04:s.type==='nova'?.012:.025)*k}});
 warp.uniforms.s.value=w;warp.uniforms.t.value+=dt}
let over=0,result='';
const ICONS=[['M20 6a14 14 0 1 0 14 14 10 10 0 1 0-10-10 6 6 0 1 0 4 10','M20 3l4 12 13 5-13 5-4 12-4-12-13-5 13-5z','M4 36L30 10M22 6l12 0 0 12zM6 26l8 8','M20 3L37 20 20 37 3 20zM20 3v34M3 20h34','M20 20m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0M3 8l8 6M37 8l-8 6M3 32l8-6M37 32l-8-6'],
 ['M30 4C6 8 6 32 30 36C18 26 18 14 30 4','M20 37C6 30 10 18 18 12c0 8 6 8 6 2 2-4 0-8-2-11 16 10 18 28-2 34','M6 34L18 4M16 36L28 6M26 36L36 12','M20 20m-10 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0M20 2v6M20 32v6M2 20h6M32 20h6']];
function buildHud(){const k=fighters[0].k;document.querySelectorAll('.card').forEach((el,i)=>el.style.setProperty('--c',fighters[i].k?'#ffa21f':'#2f7bff'));$('skills').style.setProperty('--c',k?'#ffa21f':'#2f7bff');
 $('skills').innerHTML=(k?['q','e','r','f']:['q','e','r','f','t']).map((key,i)=>`<div class="sk" id="s${key}"><kbd>${key.toUpperCase()}</kbd><svg viewBox="0 0 40 40"><path d="${ICONS[k][i]}"/></svg><span>${key==='f'?'Domínio':KITS[k].skills[key][0]}</span><em></em></div>`).join('');
 views.forEach((v,i)=>{const sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(30,innerWidth/innerHeight,.1,9);sc.add(v.root,new THREE.HemisphereLight(0xffffff,0x334466,3));v.update(0,fighters[i]);v.root.position.set(0,0,0);v.root.rotation.y=0;c.position.set(0,1.62,1.25);c.lookAt(0,1.58,0);R.render(sc,c);
  const w=R.domElement.width,h=R.domElement.height,d=Math.min(w,h)*.8,g=$('pt'+i).getContext('2d');g.clearRect(0,0,96,96);g.drawImage(R.domElement,(w-d)/2,(h-d)/2,d,d,0,0,96,96);scene.add(v.root)})}
function hud(p){for(const key of(p.k?['q','e','r','f']:['q','e','r','t','f'])){const el=$('s'+key),s=KITS[p.k].skills[key],cd=s?Math.max(0,p.cd[key]||0):0,ready=s?cd<=0&&p.en>=s[1]:p.en>=100;
  el.classList.toggle('on',ready);el.lastChild.style.setProperty('--p',s?cd/s[2]:1-p.en/100);el.lastChild.textContent=cd>0?Math.ceil(cd):''}
 const c=p.shot&&!p.shot.live?1-Math.max(0,p.shot.t)/p.shot.dur:0;$('cast').hidden=!c;$('cast').firstChild.style.width=c*100+'%'}
const dome=new THREE.Mesh(new THREE.IcosahedronGeometry(1,3),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.14}));scene.add(dome);dome.visible=false;let dr=0;
function warp2(on){const f=$('flash');f.style.opacity=1;setTimeout(()=>f.style.opacity=0,280);
 if(on)swap={pos:fighters.map(f=>[f.x,f.z]),yaw,fog:scene.fog,blocked:WORLD.blocked};else{fighters.forEach((f,i)=>{[f.x,f.z]=swap.pos[i];f.ok=null});yaw=swap.yaw}
 space.g.visible=on;arena.visible=!on;scene.fog=on?null:swap.fog;WORLD.blocked=on?null:swap.blocked;if(on)yaw=0;else swap=null}
function leave(){if(swap){space.g.visible=false;arena.visible=true;scene.fog=swap.fog;swap=null}wellView?.remove();wellView=null;$('flash').style.opacity=0}
let snap=null,me=0,sent=0;
let prism=null;
$('resume').onclick=()=>{paused=false;$('pause').hidden=true;pauseVoices(false)};$('quit').onclick=()=>{paused=false;pauseVoices(false);end('')};
let ghost=null,sentTp=null;
function dropGhost(){if(!ghost)return;scene.remove(ghost.o);ghost.mats.forEach(m=>m.dispose());ghost=null}
function makeGhost(p){const o=cloneRig(views[0].root),mats=[],col=new THREE.Color(KITS[p.k].color),meshes=[];o.traverse(m=>{if(m.isMesh)meshes.push(m)});
 for(const m of meshes){const body=new THREE.MeshBasicMaterial({map:[].concat(m.material)[0].map,color:col.clone().lerp(new THREE.Color(0xffffff),.5),transparent:true,opacity:.34,depthWrite:true});
  m.geometry.computeBoundingBox();const bb=m.geometry.boundingBox,thick=(Math.max(bb.max.y-bb.min.y,bb.max.z-bb.min.z)*.009).toPrecision(3),rim=new THREE.MeshBasicMaterial({color:col,side:THREE.BackSide,transparent:true,opacity:.8,depthWrite:false});
  rim.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n transformed+=normalize(normal)*float(${thick});`)};rim.customProgramCacheKey=()=>'rim'+thick;
  m.material=body;m.castShadow=false;m.renderOrder=1;const line=m.clone();line.material=rim;line.renderOrder=2;if(m.isSkinnedMesh)line.bind(m.skeleton,m.bindMatrix);m.parent.add(line);mats.push(body,rim)}
 o.visible=true;scene.add(o);ghost={o,mats,col,x:p.x,z:p.z,ok:false}}
function aim3(p,ix,iz,il,dt){if(!aloft(p)||p.cine||p.rest||p.well||p.stun>0){dropGhost();return}
 if(il&&!ghost)makeGhost(p);const g=ghost;if(!g)return;
 if(il){const x=g.x+ix/il*9*dt,z=g.z+iz/il*9*dt;if(Math.hypot(x,z)<=18&&!WORLD.blocked?.(x,z)&&Math.hypot(x-p.x,z-p.z)<=TP_RANGE)g.x=x,g.z=z}
 p.foe={x:fighters[1].x,y:fighters[1].y||0,z:fighters[1].z};g.ok=canTp(p,g.x,g.z);g.o.position.set(g.x,p.y,g.z);g.o.rotation.y=views[0].root.rotation.y;
 g.mats.forEach(m=>{if(m.side===THREE.BackSide)m.color.set(g.ok?g.col:0xff2020)})}
function teleport(){if(!ghost.ok)return;const p=fighters[0],x=ghost.x,z=ghost.z;if(fighters.online)send({t:'act',k:'tp',x,z});else{p.tp={x,z};if(!act(p,fighters[1],'tp',emit))return}dropGhost()}
function start(training,online){dropGhost();$('pause').hidden=true;prism?.remove();prism=null;fx.hold(false);document.body.classList.remove('cine');ruin.reset();hush();leave();shots.forEach((s,i)=>{s?.v.remove();shots[i]=null});warp.uniforms.s.value=0;
 const k=online?online.chars[online.me]:+$('char').value;views?.forEach(v=>scene.remove(v.root));buildArena(online?online.arena:+$('arena').value);
 fighters=[fighter(k,-4),fighter(1-k,4)];if(online){me=online.me;snap=null;fighters=[fighter(k,me?4:-4),fighter(online.chars[1-me],me?-4:4)];fighters.online=true}views=fighters.map(f=>{const v=make(f.k,KITS[f.k].color,$('skin').value);scene.add(v.root);return v});
 WORLD.blocked=real===2&&imported?imported.blocked:null;for(const f of fighters){for(let r=0;r<15&&WORLD.blocked?.(f.x,f.z);r+=.5)f.z=r*(r*2%2?-1:1);clamp(f)}
 fighters.training=training;time=99;yaw=online&&online.me?Math.PI/2:-Math.PI/2;playing=true;paused=false;$('menu').hidden=true;over=0;$('banner').hidden=true;buildHud();$('hud').hidden=false;
 ['n0','n1'].forEach((id,i)=>$(id).textContent=KITS[fighters[i].k].name);say(training?'Treinamento':'Lute!')}
function end(t){dropGhost();$('pause').hidden=true;hush();leave();playing=false;$('menu').hidden=false;$('hud').hidden=true;$('result').textContent=t;document.exitPointerLock?.()}
const keys={};
const action=k=>fighters.online?send({t:'act',k}):act(...fighters,k,emit);
function netFrame(dt){const fw=!!keys.KeyW-!!keys.KeyS,sd=!!keys.KeyD-!!keys.KeyA,s=Math.sin(yaw),c=Math.cos(yaw),[p]=fighters;
 if((sent+=dt)>.033){sent=0;send({t:'in',x:-s*fw+c*sd,z:-c*fw-s*sd,block:!!keys.guard,fly:!!(keys.ShiftLeft||keys.ShiftRight),up:!!keys.KeyV-!!keys.KeyC,hand:p.hand})}
 if(!snap)return;const k=1-Math.exp(-22*dt);fighters.forEach((f,i)=>{const n=snap[i?1-me:me];if(n.blink&&n.blink.n!==f.netBlink){f.netBlink=n.blink.n;f.x=n.x;f.z=n.z}f.x+=(n.x-f.x)*k;f.z+=(n.z-f.z)*k;f.y=(f.y||0)+((n.y||0)-(f.y||0))*k})}
lobby({setup:()=>({arena:+$('arena').value,cells:+$('arena').value===2&&imported?imported.list:[],voice:VOICE}),
 begin:m=>start(false,m),
 snap:m=>{if(!playing||!fighters.online||over)return;snap=m.f;time=m.time;fighters.forEach((f,i)=>{const{x,z,y,hand,...rest}=m.f[i?1-me:me];Object.assign(f,rest)});
  const pick=o=>o&&o.i!==undefined?fighters[o.i===me?0:1]:o;for(const[t,a,d]of m.ev)try{emit(t,pick(a),pick(d))}catch(e){console.warn(t,e)}},
 end:w=>{result=w<0?'Empate':w===me?'Vitória':'Derrota';over=2.6;$('banner').textContent=result;$('banner').hidden=false},
 quit:t=>{if(playing&&fighters.online)end(t);else $('result').textContent=t}});
onkeydown=e=>{keys[e.code]=true;if(!playing)return;if(fighters[0].qte&&/^Key[WASDJK]$/.test(e.code)){if(!e.repeat)action('qte:'+e.code[3]);return}if(e.code==='KeyP'&&!fighters.online)paused=!paused,$('pause').hidden=!paused,document.exitPointerLock?.(),pauseVoices(paused),0;if(e.code==='KeyM'){netLeave();return end('')};
 if(fighters.online&&e.code==='KeyP')return;const k={Space:'dodge',KeyQ:'q',KeyE:'e',KeyR:'r',KeyT:'t',KeyH:'h',KeyV:'jump',ShiftLeft:'leap',ShiftRight:'leap',KeyF:'f'}[e.code];if(k==='dodge'&&ghost&&!paused){e.preventDefault();if(!e.repeat)teleport();return}if(k&&!paused&&!e.repeat){e.preventDefault();action(k)}};
onkeyup=e=>keys[e.code]=false;
R.domElement.onmousedown=e=>{if(!playing)return;if(!document.pointerLockElement)R.domElement.requestPointerLock?.();if(e.button===0&&!paused)action('atk');if(e.button===2)keys.guard=true};
onmouseup=e=>{if(e.button===2)keys.guard=false};oncontextmenu=e=>e.preventDefault();
onmousemove=e=>{if(document.pointerLockElement)yaw-=e.movementX*.003};onwheel=e=>zoom=Math.min(14,Math.max(2.2,zoom+e.deltaY*.005));
$('play').onclick=()=>start(false);$('train').onclick=()=>start(true);
document.querySelectorAll('#menu button,#menu select').forEach(b=>b.addEventListener('click',()=>beep(500,.08,'sine')));
$('quality').onchange=e=>{const hi=e.target.value==='alta';bloom.enabled=hi;R.shadowMap.enabled=hi;sun.castShadow=hi;R.setPixelRatio(hi?Math.min(devicePixelRatio,1.5):.75);resize()};
const clock=new THREE.Clock(),look=new THREE.Vector3(),want=new THREE.Vector3(),tint=new THREE.Color();
function loop(){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.1);if(paused)return;if(freeze>0){freeze-=dt;return}
 if(playing&&over){over-=dt;views.forEach((v,i)=>{const f=fighters[i];f.stun=f.atk=f.dodge=0;f.moving=f.block=false;v.update(dt,f)});if(over<=0){over=0;$('banner').hidden=true;end(result)}}
 else if(playing){const[p,q]=fighters,old=fighters.map(f=>[f.x,f.z]);
  let cine=fighters.find(f=>f.cine);
  {const fw=!!keys.KeyW-!!keys.KeyS,sd=!!keys.KeyD-!!keys.KeyA,s=Math.sin(yaw),c=Math.cos(yaw),ix=-s*fw+c*sd,iz=-c*fw-s*sd;aim3(p,ix,iz,Math.hypot(ix,iz),dt)}
  if(fighters.online)netFrame(dt);else{p.ai=false;
  p.inp={fly:!!(keys.ShiftLeft||keys.ShiftRight),up:!!keys.KeyV-!!keys.KeyC};p.block=!p.cine&&!p.rest&&!!keys.guard&&p.stun<=0&&!p.shot&&!p.seq;
  const fwd=!!keys.KeyW-!!keys.KeyS,side=!!keys.KeyD-!!keys.KeyA,s=Math.sin(yaw),c=Math.cos(yaw);
  const ix=-s*fwd+c*side,iz=-c*fwd-s*side,il=Math.hypot(ix,iz);p.dir=il?{x:ix/il,z:iz/il}:null;
  if(p.well){if(il)p.well.auto=false;if(!p.well.auto){p.well.ix=il?ix/il:0;p.well.iz=il?iz/il:0}}else if(il&&!p.cine)move(p,ix,iz,dt);
  if(fighters.training){p.en=100;q.hp=Math.max(q.hp,50)}else{think(q,p,dt,$('diff').value,emit);time-=dt}
  step(p,q,dt,emit);step(q,p,dt,emit);}
  cine=fighters.find(f=>f.cine);
  fighters.forEach((f,i)=>{const o=fighters[1-i],v=views[i];const m=1-Math.exp(-18*dt);f.vx=(f.vx||0)+((f.x-old[i][0])/dt-(f.vx||0))*m;f.vz=(f.vz||0)+((f.z-old[i][1])/dt-(f.vz||0))*m;f.speed=Math.hypot(f.vx,f.vz);f.moving=f.y<=.15&&f.speed>(f.moving?.7:1.4);
   v.root.position.x=f.x;v.root.position.z=f.z;v.root.position.y=f.y||0;
   if(f.blink&&f.blink.n!==(v.seen||0)){const b=f.blink,c=KITS[f.k].color;v.seen=b.n;v.gone=.05;fx.glow(b.x,b.y+1.1,b.z,c,1.5,.22,.4);fx.wave(b.x,b.z,c,.9);fx.glow(f.x,f.y+1.1,f.z,c,.8,.14)}
   v.gone=Math.max(0,(v.gone||0)-dt);v.root.visible=!v.gone;v.root.rotation.order='YXZ';const flat=Math.hypot(o.x-f.x,o.z-f.z),fly=f.k===0&&f.inp?.fly&&f.y>.15,yr=v.root.rotation.y,fwd=(f.vx||0)*Math.sin(yr)+(f.vz||0)*Math.cos(yr),side=(f.vx||0)*Math.cos(yr)-(f.vz||0)*Math.sin(yr),lim=(x,m)=>Math.max(-m,Math.min(m,x));
   v.root.rotation.z+=((fly&&!(f.atk>0)?lim(-side*.004,.05):0)-v.root.rotation.z)*Math.min(1,dt*6);const aim=f.atk>0||f.cine?Math.max(-.6,Math.min(.6,Math.atan2((f.y||0)-(o.y||0),flat||1))):fly?lim(fwd*.004,.05):0;v.root.rotation.x+=(aim-v.root.rotation.x)*Math.min(1,dt*9);v.root.rotation.y=turn(v.root.rotation.y,f,o,f.x-old[i][0],f.z-old[i][1],dt);if(f.cine||f.y>.15)f.moving=false;v.update(dt,f);
   if(f.block&&Math.random()<dt*6)fx.shield(f.x,f.z,KITS[f.k].color,v.root.rotation.y);if(f.cast&&f.atk>.4&&!(f.dom>0&&!f.k)||f.dom>0&&f.k)fx.burst(f.x,1,f.z,KITS[f.k].color,2,1.5);
   f.hand=f.k===0&&f.cast==='r'?v.between(hp)[0].clone():v.hand(hp,f.k===0&&f.cast==='e').clone();
   if(f.k&&f.cast&&f.atk>.25)fx.burst(f.hand.x,f.hand.y,f.hand.z,f.cast==='e'||f.cast==='f'?0xff7a12:0xffffff,4,1,true);
   $('tx'+i).textContent=`${Math.ceil(f.hp)}/200 · EN ${Math.floor(f.en)}`;$('pp'+i).dataset.n=f.dom>0?'dom':Math.floor(f.en/20);
   $('hp'+i).style.width=f.hp/2+'%';$('en'+i).style.width=f.en+'%'});
  drawShots(dt);
  for(const f of fighters)if(f.cine?.key==='f'&&Math.floor(f.cine.t*3)!==Math.floor((f.cine.t+dt)*3)){fx.wave(f.x,f.z,KITS[f.k].color,3+(f.cine.dur-f.cine.t)*3);fx.shake=.12}
  for(const f of fighters)if(f.heal){const k=f.heal.p;if(Math.random()<.6)fx.burst(f.x+(Math.random()-.5),Math.random()*2,f.z+(Math.random()-.5),0xffffff,1+k*3|0,.5);if(Math.random()<dt*(5+k*8))fx.glow(f.x,1,f.z,0xffffff,1.1+k*.6,.3,.7)}
  const hl=p.heal,q2=p.qte;$('heal').textContent=hl?'Recuperação (acerte golpes)':p.healCd>0?`H recarga ${Math.ceil(p.healCd)}s`:p.hp<=40?'H: recuperar vida':'';$('healbar').hidden=!hl;if(hl)$('healbar').firstChild.style.width=hl.p*100+'%';
  $('qte').hidden=!q2;if(q2)$('qte').innerHTML=`<p>Quebre o domínio · ${Math.max(0,q2.t).toFixed(1)}s</p>`+[...q2.s].map((c,i)=>`<b class="${i<q2.i?'ok':i===q2.i?'now':''}">${c}</b>`).join('');
  if(cine?.cine.key==='r'&&!cine.k){const v=views[fighters.indexOf(cine)],[m,gap]=v.between(sp),g=Math.min(1,(1-cine.cine.t/cine.cine.dur)*1.3);
   for(const left of[false,true])if(Math.random()<dt*22){const from=v.hand(new THREE.Vector3(),left),to=m.clone();fx.solid(fx.shard,left?0x9b30ff:0xffffff,from.x,from.y,from.z,.3,(o,k)=>{o.position.lerpVectors(from,to,k*k);o.position.y+=Math.sin(k*3.14)*.18;o.scale.set(.025,.09*(1-k*.5),.025);o.rotation.set(k*7,k*5,0)})}
   prism??=fx.projectile('lance');prism.set(m,Math.max(.03,g*Math.min(.3,gap*.5)),dt,false,v.root.rotation.y);lamps[0].color.set(0x8a40ff);lamps[0].position.copy(m);lamps[0].intensity=3+8*g}
  else if(prism){prism.remove();prism=null}
  document.body.classList.toggle('cine',!!cine);
  if((trail+=dt)>.09){trail=0;for(const f of fighters){const s=f.shot;if(s?.live&&s.type==='lance')ruin.dig(s.x,s.z,1.4);if(s?.live&&s.type==='reap')ruin.slash(s.x,s.z,1.6,Math.atan2(s.vz,s.vx));const w=f.well;if(w&&Math.random()<.35)ruin.crack(w.x,w.z,1)}}
  const caster=fighters.find(f=>f.dom>0&&!f.k);if(!!caster!==!!swap)warp2(!!caster);
  const w=fighters.find(f=>f.well)?.well||fighters.find(f=>f.shot?.live&&f.shot.type==='orb')?.shot;
  if(w){ruin.suck(w.x,w.z,7,dt);fx.burst(w.x,1,w.z,0x3a7bff,3,3,true)}
  if(w){wellView??=fx.projectile('orb');sp.set(w.x,w.y??1.3,w.z);wellView.set(sp,1.1,dt,true);
   for(let i=0;i<8;i++){const g=Math.random()*6.283,r=3+Math.random()*6;fx.burst(w.x+Math.cos(g)*r,Math.random()*2,w.z+Math.sin(g)*r,0x3a7bff,1,r/3,true)}
   if(Math.random()<.08)fx.wave(w.x,w.z,0x17307a,5);sp.project(cam);if(sp.z<1){warp.uniforms.c.value.set(sp.x*.5+.5,sp.y*.5+.5);warp.uniforms.s.value=.03}}
  else if(wellView){wellView.remove();wellView=null}
  for(const m of arena.children){const h=m.userData.home;if(!h)continue;const near=w&&Math.hypot(m.position.x-w.x,m.position.z-w.z)<6;
   if(near){m.position.lerp(sp.set(w.x,1.3,w.z),dt*3);m.scale.setScalar(Math.max(.05,Math.min(1,m.position.distanceTo(sp)/3)))}else{m.position.lerp(h,dt*2);m.scale.lerp(sp.set(1,1,1),dt*2)}}
  const dom=fighters.find(f=>f.dom>0),glass=dom&&KITS[dom.k].domain[1]==='stun';tint.copy(dom?tint.set(glass?0x020203:KITS[dom.k].color).multiplyScalar(glass?1:.15):sky);
  hemi.intensity+=((glass?.35:1.4)-hemi.intensity)*.06;
  const rise=fighters.find(f=>f.seq);if(rise)tint.set(rise.k?0x2a1502:0x020203).lerp(sky,Math.max(0,rise.seq.t/rise.seq.dur));
  scene.background.lerp(tint,.08);scene.fog?.color.copy(scene.background);hemi.color.set(dom?(glass?0xffffff:KITS[dom.k].color):0x9bb8ff);
  if(dom&&!glass&&Math.random()<.8)fx.burst((Math.random()-.5)*30,Math.random()*8,(Math.random()-.5)*30,KITS[dom.k].color,4,dom.k?5:.5);
  const zm=p.seq?3.2:dom&&dom.dom>(glass?3.5:5.5)?11:zoom,zw=Math.min(1,(zm-2.2)/6),soft=1-Math.exp(-8*dt);
  const far=zm+dist(p,q)*.45*zw+Math.abs((p.y||0)-(q.y||0))*.8,mix=zw*.33,side2=(1-zw)*.8;
  want.set(p.x+(q.x-p.x)*mix+Math.cos(yaw)*side2,1.35+((p.y||0)+(q.y||0))/2,p.z+(q.z-p.z)*mix-Math.sin(yaw)*side2);look.lerp(want,soft);
  want.set(look.x+Math.sin(yaw)*far,look.y+.15+far*(.15+.27*zw),look.z+Math.cos(yaw)*far);
  if(Math.hypot(want.x-q.x,want.z-q.z)<1.6)want.y+=1.5;
  if(WORLD.blocked)for(let k=.15;k<=1;k+=.05)if(WORLD.blocked(look.x+(want.x-look.x)*k,look.z+(want.z-look.z)*k)){want.y+=(1-k)*far;break}
  if(cine){const i=fighters.indexOf(cine),yr=views[i].root.rotation.y,g=1-cine.cine.t/cine.cine.dur,an=yr+.9-g*.7,ult=cine.cine.key==='f',r=ult?2.75-g*.4:3.6-g*1.1;want.set(cine.x+Math.sin(an)*r,1.5+g*.3,cine.z+Math.cos(an)*r);look.set(cine.x,(ult?1.35:1.25)+(cine.y||0),cine.z);want.y+=cine.y||0}
  cam.position.lerp(want,soft);cam.lookAt(look);cam.position.x+=(Math.random()-.5)*fx.shake*.3;cam.position.y+=(Math.random()-.5)*fx.shake*.3;
  $('time').textContent=fighters.training?'∞':Math.ceil(time);$('combo').textContent=p.combo>1&&p.ct>0?p.combo+' golpes':'';
  hud(p);
  if(!fighters.training&&!fighters.online&&(p.hp<=0||q.hp<=0||time<=0)){result=p.hp===q.hp?'Empate':p.hp>q.hp?'Vitória':'Derrota';over=2.6;$('banner').textContent=result;$('banner').hidden=false}
 }else{const t=clock.elapsedTime;cam.position.set(Math.sin(t*.1)*14,6,Math.cos(t*.1)*14);cam.lookAt(0,1,0);if(Math.random()<.3)fx.burst((Math.random()-.5)*16,Math.random()*4,(Math.random()-.5)*16,KITS[Math.random()<.5?0:1].color,3,.6)}
 const vd=playing&&fighters.find(f=>f.k&&(f.dom>0||f.cine?.key==='f'));runForge(dt,!!vd,vd&&vd.dom>0?(vd.dom<=1.2?2600:700):0);ruin.flames(fx,dt);ruin.update(!space.g.visible);
 if(space.g.visible)space.update(clock.elapsedTime,dt);
 fx.update(dt);bloom.enabled?comp.render():R.render(scene,cam)}
resize();buildArena(0);loop();
Promise.all([loadAll(say),loadVoices(),loadSfx(),loadArena('models/arenas/arena.glb').then(a=>imported=a).catch(()=>say('Arena importada não carregou'))]).then(()=>{$('play').disabled=$('train').disabled=false;$('result').textContent=''}).catch(e=>$('result').textContent='Falha ao carregar animações: '+e.message);
