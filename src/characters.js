import * as THREE from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
// Ajustes por lutador. clips: nomes das animações de um GLB com rig próprio.
export const CONFIG=[{url:'models/characters/lutador1/model.glb',height:1.85,rotY:0,clips:{idle:'idle',run:'run',attack:'attack',hit:'hit'}},
 {url:'models/characters/lutador2/model.glb',height:1.85,rotY:0,clips:{idle:'idle',run:'run',attack:'attack',hit:'hit'}}];
let base,cache=[],extra=[];
// decolagem, ponto alto e toque no chão, pela altura do quadril no arquivo
function jumpMarks(o,clip){const mx=new THREE.AnimationMixer(o),v=new THREE.Vector3(),ys=[];let hips;o.traverse(b=>{if(b.isBone&&/Hips$/.test(b.name))hips??=b});mx.clipAction(clip).play();
 for(let t=0;t<clip.duration;t+=1/30){mx.setTime(t);o.updateMatrixWorld(true);ys.push(hips.getWorldPosition(v).y)}mx.stopAllAction();mx.uncacheRoot(o);
 const top=ys.indexOf(Math.max(...ys)),base=ys[0],rise=(ys[top]-base)*.15;let off=top,land=top;while(off>0&&ys[off]>base+rise)off--;while(land<ys.length-1&&ys[land]>base+rise)land++;
 return[off,top,land].map(i=>i/30/clip.duration)}
async function glbClip(url){const g=await new GLTFLoader().loadAsync(url),map={pelvis:'Hips',spine_01:'Spine',spine_02:'Spine1',spine_03:'Spine2',neck_01:'Neck'},part={clavicle:'Shoulder',upperarm:'Arm',lowerarm:'ForeArm',hand:'Hand',thigh:'UpLeg',calf:'Leg',foot:'Foot',ball:'ToeBase'};
 const name=n=>{if(map[n])return map[n];let m=n.match(/^([a-z]+)_([lr])$/);if(m&&part[m[1]])return(m[2]==='l'?'Left':'Right')+part[m[1]];m=n.match(/^(thumb|index|middle|ring|pinky)_0([123])_([lr])$/);return m?(m[3]==='l'?'Left':'Right')+'Hand'+m[1][0].toUpperCase()+m[1].slice(1)+m[2]:n};
 const clip=g.animations[0].clone(),all=[];g.scene.traverse(b=>all.push(b));all.forEach(b=>b.name=name(b.name));clip.tracks.forEach(t=>{const i=t.name.lastIndexOf('.');t.name=name(t.name.slice(0,i))+t.name.slice(i)});
 // altura do quadril ao longo do tempo, relativa à pose em pé
 const mx=new THREE.AnimationMixer(g.scene),hips=g.scene.getObjectByName('Hips'),v=new THREE.Vector3(),drop=[];mx.clipAction(clip).play();for(let i=0;i<=60;i++){mx.setTime(Math.min(i/60*clip.duration,clip.duration-.001));g.scene.updateMatrixWorld(true);drop.push(hips.getWorldPosition(v).y)}mx.stopAllAction();mx.uncacheRoot(g.scene);
 const top=drop[0];return{obj:g.scene,clip,drop:drop.map(y=>y/top)}}
// instante de maior extensão da mão/pé = contato do golpe
function contact(o,clip,re){const mx=new THREE.AnimationMixer(o),ends=[],v=new THREE.Vector3(),h=new THREE.Vector3();let hips,best=0,at=clip.duration/2;
 o.traverse(b=>{if(!b.isBone)return;if(re.test(b.name))ends.push(b);if(/Hips$/.test(b.name))hips??=b});mx.clipAction(clip).play();
 for(let t=0;t<clip.duration;t+=1/30){mx.setTime(t);o.updateMatrixWorld(true);hips.getWorldPosition(h);for(const e of ends){e.getWorldPosition(v);const d=Math.hypot(v.x-h.x,v.z-h.z);if(d>best){best=d;at=t}}}
 mx.stopAllAction();mx.uncacheRoot(o);return at}
export async function loadAll(warn){
 const f=new FBXLoader(),[box,re]=await Promise.all(['Boxing','Reaction'].map(n=>f.loadAsync(`models/anim/${n}.fbx`)));
 
 const unique=o=>{const seen={};o.traverse(b=>{if(!b.isBone)return;const n=b.name;if(seen[n])b.name=n+'_dup'+seen[n]++;else seen[n]=1})};unique(box);
 extra=await Promise.all([['Hook_Punch',/Hand$/],['Martelo_2',/Foot$/],['Knee_Jabs_To_Uppercut',/Hand$/],['Armada',/Foot$/],['Dodging',/Head$/],['Jump',/Head$/],['Idle',/Head$/],['AirPunch',/Hand$/],['AirKick',/Foot$/],['AirKickDown',/Foot$/],['VorazE',/Hand$/]].map(async([n,re])=>{const o=await f.loadAsync(`models/anim/${n}.fbx`);unique(o);return{obj:o,clip:o.animations[0],at:contact(o,o.animations[0],re)}}).map(p=>p.catch(()=>null)));
 const fall=await glbClip('models/anim/queda.glb').catch(()=>{warn('Queda não carregou');return null});
 base={fall,obj:box,attack:box.animations[0],hit:re.animations[0]};
 await Promise.all(CONFIG.map((c,i)=>new GLTFLoader().loadAsync(c.url).then(g=>cache[i]=g).catch(()=>warn(`Modelo ausente ou inválido: ${c.url}. Usando o humanoide.`))))}
const V=(a)=>new THREE.Vector3(...a).normalize(),Q=()=>new THREE.Quaternion();
const short=n=>n.replace(/^mixamorig\d*:?/,'').replace(/_dup\d+$/,'');
export const rigged=g=>{let n=0;g?.scene.traverse(m=>{if(m.isBone&&/^(Hips|RightHand|LeftArm)$/.test(short(m.name)))n++});return n>=3};
function skeleton(o){o.updateMatrixWorld(true);const list=[],by={};o.traverse(b=>{if(!b.isBone)return;const e={b,n:short(b.name),w:b.getWorldQuaternion(Q()),l:b.quaternion.clone(),pw:b.parent.getWorldQuaternion(Q()),p:b.getWorldPosition(new THREE.Vector3())};list.push(e);by[e.n]??=e});return{list,by}}
const CHILD={Spine:'Spine1',LeftArm:'LeftForeArm',LeftForeArm:'LeftHand',RightArm:'RightForeArm',RightForeArm:'RightHand',LeftUpLeg:'LeftLeg',LeftLeg:'LeftFoot',RightUpLeg:'RightLeg',RightLeg:'RightFoot',LeftFoot:'LeftToeBase',RightFoot:'RightToeBase'};
function bake(sk,name,times,want){const data=sk.list.map(()=>[]);
 times.forEach((t,i)=>{const W=new Map();sk.list.forEach((e,j)=>{const pw=W.get(e.b.parent)||e.pw,w=want(e,i,pw)||pw.clone().multiply(e.l);W.set(e.b,w);pw.clone().invert().multiply(w).toArray(data[j],i*4)})});
 return new THREE.AnimationClip(name,-1,sk.list.map((e,j)=>new THREE.QuaternionKeyframeTrack(e.b.name+'.quaternion',times,data[j])))}
const aim=(sk,poses)=>(e,i,pw)=>{const d=poses[i][e.n],c=sk.by[CHILD[e.n]];if(d&&c){const w=pw.clone().multiply(e.l);return Q().setFromUnitVectors(c.b.position.clone().normalize().applyQuaternion(w),V(d)).multiply(w)}};
function retarget(sk,name,clip,from,exact){const SEG={...CHILD,Spine1:'Spine2',Spine2:'Neck',Neck:'Head'};const src=clone(from||base.obj),S=skeleton(src),mx=new THREE.AnimationMixer(src),times=[];mx.clipAction(clip).play();
 const LIMB={...CHILD,LeftShoulder:'LeftArm',RightShoulder:'RightArm',LeftFoot:'LeftToeBase',RightFoot:'RightToeBase'},align=new Map(),dir=(k,e)=>{const c=k.by[LIMB[e.n]];return c&&c.p.clone().sub(k.by[e.n].p).normalize()};
 for(const e of sk.list){const s=S.by[e.n],a=s&&dir(sk,e),b=s&&dir(S,e);const parent=sk.list.find(x=>x.b===e.b.parent);
  align.set(e.n,a&&b?Q().setFromUnitVectors(a,b):/Hand/.test(e.n)&&parent?align.get(parent.n):Q())}
 for(let t=0;t<clip.duration;t+=1/30)times.push(t);
 return bake(sk,name,times,(e,i)=>{const s=S.by[e.n];if(!s)return;mx.setTime(times[i]);src.updateMatrixWorld(true);const w=s.b.getWorldQuaternion(Q()).multiply(s.w.clone().invert()).multiply(align.get(e.n)).multiply(e.w);const c=exact&&sk.by[SEG[e.n]],sc=c&&S.by[SEG[e.n]];if(sc&&e.n!=='Neck'){const want=sc.b.getWorldPosition(new THREE.Vector3()).sub(s.b.getWorldPosition(new THREE.Vector3())).normalize(),cur=c.b.position.clone().normalize().applyQuaternion(w);w.premultiply(Q().setFromUnitVectors(cur,want))}return w})}
// poses: direção de cada membro (+z frente, +x lado esquerdo)
const arms=(a,f,a2=a,f2=f)=>({LeftArm:a,LeftForeArm:f,RightArm:[-a2[0],a2[1],a2[2]],RightForeArm:[-f2[0],f2[1],f2[2]]});
const legs=(u,l,u2=u,l2=l)=>({LeftUpLeg:u,LeftLeg:l,RightUpLeg:u2,RightLeg:l2});
const stance=legs([.2,-1,.2],[0,-1,-.15],[-.2,-1,-.15],[0,-1,-.1]);
const G={...arms([.35,-.8,.4],[-.4,.6,.6]),...stance,Spine:[0,1,.1]},G2={...arms([.4,-.85,.35],[-.4,.55,.65]),...stance,Spine:[0,1,.16]};
const P=(a,f,a2,f2,sp=[0,1,0])=>({...arms(a,f,a2,f2),...stance,Spine:sp});
const down=[.5,-.8,0],fw=[.1,0,1];
const CAST={q:[P(down,fw,[.7,-.3,-.5],[0,.7,.6]),P(down,[.2,-.5,.8],[.2,0,1],[0,.05,1],[0,1,.2])],
 e:[P([.2,0,1],[0,0,1],[.5,-.1,-.9],[-.3,.3,.9],[0,1,-.1]),P([.6,-.5,-.4],[.3,-.6,.3],[.15,.1,1],[0,0,1],[0,1,.35])],
 r:[P([.6,.7,.2],[-.3,1,.2],undefined,undefined,[0,1,-.25]),P([.2,0,1],[-.15,0,1],undefined,undefined,[0,1,.3])],
 f:[P([.1,-.5,.8],[-.9,.4,.3],undefined,undefined,[0,1,.2]),P([1,.4,.1],[.8,.7,.2],undefined,undefined,[0,1,-.2])]};
const flip=p=>Object.fromEntries(Object.entries(p).map(([n,[x,y,z]])=>[n.replace(/Left|Right/,m=>m==='Left'?'Right':'Left'),[-x,y,z]]));
CAST.eL=CAST.e.map(flip);
Object.assign(CAST,{
 qv:[P([.5,-.6,.4],[-.3,.2,.8],[-.3,.5,.3],[.8,.6,.2],[.25,1,0]),P([.6,-.7,-.2],[.4,-.5,.5],[.7,-.3,.6],[1,-.4,.2],[-.25,1,.3])],
 ev:[P([.2,.2,1],[-.6,.5,.6],[.2,.2,1],[-.6,.5,.6],[0,1,-.2]),P([.7,-.4,-.6],[.5,-.3,.4],[.1,.1,1],[0,0,1],[0,1,.4])],
 rv:[P([.9,.5,-.3],[.2,1,0],undefined,undefined,[0,1,-.25]),P([-.3,-.4,.9],[-.8,-.3,.5],undefined,undefined,[0,1,.45])],
 fv:[P([.2,1,.1],[-.3,1,0],undefined,undefined,[0,1,-.3]),P([.3,-.8,.5],[0,-1,.3],undefined,undefined,[0,1,.55])]});
CAST.rl=[{...arms([.8,-.4,.5],[.15,.2,1]),...stance,Spine:[0,1,0]},{...arms([.22,-.5,.8],[-.4,.15,.9]),...stance,Spine:[0,1,.2]}];
const run=(k)=>[0,1].map(i=>{const A=[0,-.75,.65],a=[0,-1,-.2],B=[0,-.9,-.45],b=[0,-.4,-.9];return{...arms([.3,-.9,i?k:-k],[0,-.2,1],[.3,-.9,i?-k:k],[0,-.2,1]),...(i?legs(B,b,A,a):legs(A,a,B,b)),Spine:[0,1,.2]}});
function library(sk,g,libKind){const pose=(n,t,p)=>bake(sk,n,t,aim(sk,p)),C={};
 C.idle=pose('idle',[0,1,2],[G,G2,G]);C.guard=pose('guard',[0,.09],[G,{...G,...arms([.15,-.5,.85],[-.55,.8,.2])}]);
 C.dodge=pose('dodge',[0,.09,.24,.35],[G,{...arms([.8,-.5,-.3],[.3,-.3,.8]),...legs([.2,-.6,.8],[0,-.6,-.8],[-.1,-.9,-.4],[0,-.5,-.9]),Spine:[0,.8,.55]},{...G,Spine:[0,.9,.4]},G]);
 C.dead=pose('dead',[0,.5],[G,{...arms([1,-.2,0],[1,0,.2]),...legs([.3,-1,.3],[0,-1,-.3])}]);
 for(const k in CAST){const[a,b]=CAST[k];C[k]=pose(k,[0,.5,.78,1],[G,a,b,G])}
 for(const[n,re]of[['walk',/walk/i],['run',/run/i]]){const c=g&&g.animations.find(a=>re.test(a.name));
  const o=!c&&g&&cache[0]?.animations.find(a=>re.test(a.name));
  C[n]=o?retarget(sk,n,new THREE.AnimationClip(n,o.duration,o.tracks.filter(t=>t.name.endsWith('.quaternion'))),cache[0].scene):c?new THREE.AnimationClip(n,c.duration,c.tracks.filter(t=>t.name.endsWith('.quaternion'))):bake(sk,n,[0,.3,.6].map(t=>t*(n==='run'?.8:1.4)),(e,i,pw)=>aim(sk,run(n==='run'?.7:.3).map((_,j,r)=>r[j]))(e,i%2,pw))}
 const punch=(s,z)=>({...G,[s+'Arm']:[0,-.05,1],[s+'ForeArm']:[0,0,1],Spine:[0,1,z]});
 [['Right',.18],['Left',.22],['Right',.38]].forEach(([s,z],i)=>C['attack'+(i+1)]=pose('attack'+(i+1),[0,.32,.52,1],[G,punch(s,z),punch(s,z),G]));
 // gancho (2º golpe) e martelo (3º): recorta em torno do contato e encaixa nos tempos do combate
 [[0,'attack2',.18,.46,.35,.4],[1,'attack3',.28,.66,.55,.55],[2,'attack4',.24,.55,.45,.45],[3,'attack5',.3,.7,.6,.55],[4,'dodge',.17,.35,.45,.45],[7,'airpunch',.14,.4,.3,.3],[8,'airkick',.24,.55,.45,.45],[9,'airdown',.24,.55,.45,.45],[10,'rv',.78,1,.9,.5]].forEach(([i,n,hitAt,dur,lead,tail])=>{const e=extra[i];if(!e)return;const full=retarget(sk,n,e.clip,e.obj),t0=Math.max(0,e.at-lead),N=Math.round(dur*60),times=[...Array(N+1)].map((_,j)=>j/N*dur);
  C[n]=new THREE.AnimationClip(n,dur,full.tracks.map(tr=>{const it=tr.createInterpolant(),out=[];for(const t of times){const s=t<hitAt?t0+(e.at-t0)*t/hitAt:e.at+tail*(t-hitAt)/(dur-hitAt);out.push(...it.evaluate(Math.min(s,e.clip.duration)))}return new THREE.QuaternionKeyframeTrack(tr.name,times,out)}))});
 if(extra[5]){C.jump=retarget(sk,'jump',extra[5].clip,extra[5].obj);C.jump.marks=jumpMarks(extra[5].obj,extra[5].clip)}if(extra[6])C.idle=retarget(sk,'idle',extra[6].clip,extra[6].obj);{// no ar: tronco em pé, pernas soltas e um pouco diferentes entre si, pés para baixo
  const k=libKind,w=k?.14:.06,out=k?.4:.26,foot=[0,-.9,.45];
  const air=(sway,back,tilt)=>({...arms([out+sway,-1,-back*.8],[out*.55+sway,-1,.16-back*.5]),Spine:[0,1,tilt],
   LeftUpLeg:[w,-1,.03-back*.35+sway*.4],LeftLeg:[w*.4,-1,-.08-back*.55],RightUpLeg:[-w,-1,.17-back*.3-sway*.4],RightLeg:[-w*.4,-1,-.22-back*.5],LeftFoot:foot,RightFoot:foot});
  C.hover=pose('hover',[0,2,4],[air(0,0,0),air(.05,0,.03),air(0,0,0)]);const vary=(n,extra)=>C[n]=pose(n,[0,2,4],[0,.05,0].map(s=>({...air(s*.4,0,s*.5),...extra})));
  vary('hover_bolso',{RightArm:[-.3,-1,-.12],RightForeArm:[.2,-.95,.22]});
  vary('hover_cruzado',{LeftArm:[.16,-.9,.4],LeftForeArm:[-1,.12,.48],RightArm:[-.16,-.9,.36],RightForeArm:[1,.3,.36]});
  }if(C.dodge&&C.hover){const times=[...Array(17)].map((_,i)=>i/10),it=C.dodge.tracks.map(t=>t.createInterpolant());
  C.amove=bake(sk,'amove',times,(e,i,pw)=>{const j=sk.list.indexOf(e),n=e.n,w=/Shoulder|Arm|Hand/.test(n)?.8:/Spine|Neck|Head/.test(n)?.4:/UpLeg|Leg/.test(n)?.35:0,s=.05+.22*(1-Math.cos(times[i]/1.6*6.283))/2;
   return pw.clone().multiply(Q().fromArray(C.hover.tracks[j].values,0).slerp(Q().fromArray(it[j].evaluate(s)),w))})}if(base.fall){
  C.down=retarget(sk,'down',base.fall.clip,base.fall.obj,true);
  // Recuperação suave da cabeça/pescoço: a animação de queda termina com
  // esses ossos inclinados para trás em alguns rigs. Leva-os gradualmente
  // à pose neutra original antes de liberar o controle para idle.
  const recoveryStart=C.down.duration*.72, recoveryEnd=C.down.duration;
  C.down.tracks=C.down.tracks.map(tr=>{
   const boneName=tr.name.replace(/\.quaternion$/,'');
   if(!/^(Neck|Head)$/.test(short(boneName)))return tr;
   const bind=sk.by[short(boneName)]?.l;if(!bind)return tr;
   const sample=tr.createInterpolant(),times=[];
   for(let t=0;t<C.down.duration;t+=1/30)times.push(t);
   times.push(recoveryStart,recoveryEnd);
   times.sort((a,b)=>a-b);
   const values=[];
   for(const t of times){
    const q=new THREE.Quaternion().fromArray(sample.evaluate(t));
    if(t>recoveryStart){const f=THREE.MathUtils.smoothstep((t-recoveryStart)/(recoveryEnd-recoveryStart),0,1);q.slerp(bind,f)}
    values.push(q.x,q.y,q.z,q.w);
   }
   return new THREE.QuaternionKeyframeTrack(tr.name,times,values);
  });
 }
 C.hit=retarget(sk,'hit',base.hit);return C}
const libs={};
export function make(k,color,mode){
 const c=CONFIG[k],g=(mode==='glb'||mode==='auto'&&rigged(cache[k]))&&cache[k],obj=clone(g?g.scene:base.obj),root=new THREE.Group();
 obj.updateMatrixWorld(true);const sk=skeleton(obj),key=k+(g?'g':'b'),C=sk.list.length?libs[key]??=library(sk,g,k):{};
 const box=new THREE.Box3().setFromObject(obj,true),s=c.height/(box.max.y-box.min.y);
 obj.scale.multiplyScalar(s);obj.position.y=-box.min.y*s;obj.rotation.y=c.rotY;root.add(obj);
 obj.traverse(m=>{if(!m.isMesh)return;m.castShadow=true;m.frustumCulled=false;if(!g)m.material=new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.35),emissive:color,emissiveIntensity:.08,roughness:.4,metalness:.5})});
 const mixer=new THREE.AnimationMixer(obj),U={},L={},LOWER=/(Hips|UpLeg|Leg|Foot|Toe)/;
 for(const n in C)for(const[set,low]of[[U,false],[L,true]]){const a=set[n]=mixer.clipAction(new THREE.AnimationClip(n+(low?'_pernas':'_tronco'),C[n].duration,C[n].tracks.filter(t=>LOWER.test(t.name)===low)));
  if(!['idle','walk','run','hover','amove','hover_bolso','hover_cruzado'].includes(n)){a.setLoop(THREE.LoopOnce);a.clampWhenFinished=true}}
 root.updateMatrixWorld(true);const hipH=sk.by.Hips?sk.by.Hips.b.getWorldPosition(new THREE.Vector3()).y:1;
 const bone=sk.by.RightHand?.b,left=sk.by.LeftHand?.b,hips=sk.by.Hips?.b,spine=sk.by.Spine?.b,y=obj.position.y;
 let cu,cl,t=0,twist=0,saved,wasAir=false,landing=0;const UP=new THREE.Vector3(0,1,0),tmp=new THREE.Vector3();
 const swap=(set,n,old)=>{if(!set[n]||n===old)return old;const fade=/^hover.*hover/.test(n+old)?.7:/hover|amove/.test(n+old)?.35:.14;if(n==='down'){set[old]?.stop();set[n].reset().play()}else{set[n].reset().fadeIn(fade).play();set[old]?.fadeOut(fade)};return n};
 const yawBone=(b,a)=>{b.parent.updateWorldMatrix(true,false);const P=b.parent.getWorldQuaternion(Q());b.quaternion.premultiply(P.clone().invert().multiply(Q().setFromAxisAngle(UP,a)).multiply(P))};
 return{root,obj,clips:C,between(v){root.updateMatrixWorld(true);if(!bone||!left)return[root.localToWorld(v.set(0,1.2,.6)),.4];const b=bone.getWorldPosition(new THREE.Vector3());left.getWorldPosition(v);const gap=v.distanceTo(b);return[v.lerp(b,.5),gap]},hand(v,l){root.updateMatrixWorld(true);const b=l?left:bone;return b?b.getWorldPosition(v):root.localToWorld(v.set(l?.35:-.35,1.25,.55))},update(dt,st){t+=dt;
  const ch=st.cine?st.cine:st.shot&&!st.shot.live&&st.shot.dur>.1?st.shot:st.well?{t:0,dur:1}:st.seq,walking=st.moving&&!(st.y>.15)&&st.hp>0&&st.stun<=.12&&!(st.dodge>0),gait=st.speed<4?'walk':'run';
  const cn=st.k?(st.cast==='e'?'rv':st.cast==='r'?'idle':st.cast&&st.cast+'v'):st.cast==='e'?'eL':st.cast==='r'?'rl':st.cast;
  let n=st.hp<=0?'dead':st.down>0&&C.down?'down':ch?cn:st.stun>.12?'hit':st.dodge>0?'dodge':st.atk>0?cn||'attack'+(st.combo||1):st.block?'guard':walking?gait:'idle';
  const flying=st.k===0&&st.inp?.fly,floating=flying||st.k===1&&st.hang>0,drift=st.k===0?['hover','hover_bolso','hover_cruzado'][Math.floor((st.flyT||0)/5)%3]:'hover',free=['idle','walk','run'].includes(n);
  if(st.y>.15){wasAir=true}else if(wasAir){wasAir=false;landing=.3}landing=Math.max(0,landing-dt);
  if(C.jump&&free&&(st.y>.15&&!floating||landing>0&&!st.moving))n='jump';if(floating&&st.y>.15&&free)n=drift;
  if(st.y>.3&&n.startsWith('attack')){const air=st.slam?'airdown':st.combo>=3?'airkick':'airpunch';if(C[air])n=air}
  const aloft=st.y>.15&&!st.cine&&!/^(dead|down|hit|dodge|attack[345]|air.*)$/.test(n)?(floating?drift:C.jump?'jump':null):null;
  cu=swap(U,n,cu);cl=swap(L,aloft||(!n.startsWith('air')&&n!=='jump'&&walking&&!/attack[345]/.test(n)?gait:n),cl);
  // direção das pernas em relação ao corpo (andar de lado ou de costas)
  let rel=0,back=false;if(walking){rel=Math.atan2(st.vx||0,st.vz||0)-root.rotation.y;rel=Math.atan2(Math.sin(rel),Math.cos(rel));if(Math.abs(rel)>1.75){back=true;rel-=Math.sign(rel)*Math.PI}rel=Math.max(-1.1,Math.min(1.1,rel))}
  twist+=(rel-twist)*Math.min(1,dt*12);
  for(const[set,cur]of[[U,cu],[L,cl]]){const a=set[cur];if(!a)continue;const len=a.getClip().duration;
   if(cur==='walk'||cur==='run')a.timeScale=(back?-1:1)*Math.max(.7,Math.min(1.6,st.speed/(cur==='run'?5.5:2.5)));
   else if(CAST[cur]){if(ch){a.timeScale=0;const g=1-Math.max(0,ch.t)/ch.dur;a.time=len*(st.cine?.3+.48*g:.78*g)}else a.timeScale=cur==='rv'?1.6:len*.22/.2}
   else a.timeScale=cur.startsWith('attack')?(cur==='attack1'?len/.32:1):cur.startsWith('air')?1:cur==='hit'?2:1}
  for(const set of[U,L]){const j=set.jump;if(j){j.timeScale=0;const[off,top,land]=C.jump.marks,vy=st.vy||0,p=st.y<=.15?land+(1-land)*(1-landing/.3):vy>0?off+(top-off)*Math.max(0,1-vy/(st.k?13:7.5)):top+(land-top)*Math.min(1,-vy/8);j.time=j.getClip().duration*Math.min(.98,p)}}
  for(const set of[U,L]){const d=set.down;if(d){d.timeScale=0;d.time=d.getClip().duration*Math.min(.99,1-(st.down||0)/2)}}
  if(saved){hips.quaternion.copy(saved[0]);spine.quaternion.copy(saved[1])}
  mixer.update(dt);
  if(hips&&spine){saved=[hips.quaternion.clone(),spine.quaternion.clone()];yawBone(hips,twist);yawBone(spine,-twist)}
  obj.rotation.x+=((st.hp<=0?-1.5:0)-obj.rotation.x)*Math.min(1,dt*6);obj.position.y=y+(st.hp<=0?.15:0)+(/^(hover|amove)/.test(cu)?Math.sin(t*1.8)*.045:0);
  if(st.down>0&&C.down){root.updateMatrixWorld(true);let low=Infinity;for(const e of sk.list)low=Math.min(low,e.b.getWorldPosition(tmp).y);obj.position.y+=root.position.y+.07-low}
  if(!C.idle){obj.position.z=st.atk>0?Math.sin(st.atk*10)*.3:0;root.position.y=walking?Math.abs(Math.sin(t*11))*.1:0}}}}
