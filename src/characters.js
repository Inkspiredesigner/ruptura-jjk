import * as THREE from 'three';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
// Ajustes por lutador. clips: nomes das animações de um GLB com rig próprio.
export const CONFIG=[{url:'models/characters/lutador1/model.glb',height:1.85,rotY:0,clips:{idle:'idle',run:'run',attack:'attack',hit:'hit'}},
 {url:'models/characters/lutador2/model.glb',height:1.85,rotY:0,clips:{idle:'idle',run:'run',attack:'attack',hit:'hit'}}];
let base,cache=[];
export async function loadAll(warn){
 const f=new FBXLoader(),[box,re]=await Promise.all(['Boxing','Reaction'].map(n=>f.loadAsync(`models/anim/${n}.fbx`)));
 
 const seen={};box.traverse(b=>{if(!b.isBone)return;const n=b.name;if(seen[n])b.name=n+'_dup'+seen[n]++;else seen[n]=1});
 base={obj:box,attack:box.animations[0],hit:re.animations[0]};
 await Promise.all(CONFIG.map((c,i)=>new GLTFLoader().loadAsync(c.url).then(g=>cache[i]=g).catch(()=>warn(`Modelo ausente ou inválido: ${c.url}. Usando o humanoide.`))))}
const V=(a)=>new THREE.Vector3(...a).normalize(),Q=()=>new THREE.Quaternion();
const short=n=>n.replace(/^mixamorig\d*:?/,'').replace(/_dup\d+$/,'');
export const rigged=g=>{let n=0;g?.scene.traverse(m=>{if(m.isBone&&/^(Hips|RightHand|LeftArm)$/.test(short(m.name)))n++});return n>=3};
function skeleton(o){o.updateMatrixWorld(true);const list=[],by={};o.traverse(b=>{if(!b.isBone)return;const e={b,n:short(b.name),w:b.getWorldQuaternion(Q()),l:b.quaternion.clone(),pw:b.parent.getWorldQuaternion(Q()),p:b.getWorldPosition(new THREE.Vector3())};list.push(e);by[e.n]??=e});return{list,by}}
const CHILD={Spine:'Spine1',LeftArm:'LeftForeArm',LeftForeArm:'LeftHand',RightArm:'RightForeArm',RightForeArm:'RightHand',LeftUpLeg:'LeftLeg',LeftLeg:'LeftFoot',RightUpLeg:'RightLeg',RightLeg:'RightFoot'};
function bake(sk,name,times,want){const data=sk.list.map(()=>[]);
 times.forEach((t,i)=>{const W=new Map();sk.list.forEach((e,j)=>{const pw=W.get(e.b.parent)||e.pw,w=want(e,i)||pw.clone().multiply(e.l);W.set(e.b,w);pw.clone().invert().multiply(w).toArray(data[j],i*4)})});
 return new THREE.AnimationClip(name,-1,sk.list.map((e,j)=>new THREE.QuaternionKeyframeTrack(e.b.name+'.quaternion',times,data[j])))}
const aim=(sk,poses)=>(e,i)=>{const d=poses[i][e.n],c=sk.by[CHILD[e.n]];if(d&&c)return Q().setFromUnitVectors(c.p.clone().sub(e.p).normalize(),V(d)).multiply(e.w)};
function retarget(sk,name,clip){const src=clone(base.obj),S=skeleton(src),mx=new THREE.AnimationMixer(src),times=[];mx.clipAction(clip).play();
 for(let t=0;t<clip.duration;t+=1/30)times.push(t);
 return bake(sk,name,times,(e,i)=>{const s=S.by[e.n];if(!s)return;mx.setTime(times[i]);src.updateMatrixWorld(true);return s.b.getWorldQuaternion(Q()).multiply(s.w.clone().invert()).multiply(e.w)})}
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
const run=(k)=>[0,1].map(i=>{const A=[0,-.75,.65],a=[0,-1,-.2],B=[0,-.9,-.45],b=[0,-.4,-.9];return{...arms([.3,-.9,i?k:-k],[0,-.2,1],[.3,-.9,i?-k:k],[0,-.2,1]),...(i?legs(B,b,A,a):legs(A,a,B,b)),Spine:[0,1,.2]}});
function library(sk,g){const pose=(n,t,p)=>bake(sk,n,t,aim(sk,p)),C={};
 C.idle=pose('idle',[0,1,2],[G,G2,G]);C.guard=pose('guard',[0,.12],[G,{...G,...arms([.15,-.5,.85],[-.55,.8,.2])}]);
 C.dodge=pose('dodge',[0,.12,.35],[G,{...arms([.8,-.5,-.3],[.3,-.3,.8]),...legs([.2,-.6,.8],[0,-.6,-.8],[-.1,-.9,-.4],[0,-.5,-.9]),Spine:[0,.7,.7]},G]);
 C.dead=pose('dead',[0,.5],[G,{...arms([1,-.2,0],[1,0,.2]),...legs([.3,-1,.3],[0,-1,-.3])}]);
 for(const k in CAST){const[a,b]=CAST[k];C[k]=pose(k,[0,.5,.78,1],[G,a,b,G])}
 for(const[n,re]of[['walk',/walk/i],['run',/run/i]]){const c=g&&g.animations.find(a=>re.test(a.name));
  C[n]=c?new THREE.AnimationClip(n,c.duration,c.tracks.filter(t=>t.name.endsWith('.quaternion'))):bake(sk,n,[0,.3,.6].map(t=>t*(n==='run'?.8:1.4)),(e,i)=>aim(sk,run(n==='run'?.7:.3))(e,i%2))}
 const punch=(s,z)=>({...G,[s+'Arm']:[0,-.05,1],[s+'ForeArm']:[0,0,1],Spine:[0,1,z]});
 [['Right',.18],['Left',.22],['Right',.38]].forEach(([s,z],i)=>C['attack'+(i+1)]=pose('attack'+(i+1),[0,.32,.52,1],[G,punch(s,z),punch(s,z),G]));C.hit=retarget(sk,'hit',base.hit);return C}
const libs={};
export function make(k,color,mode){
 const c=CONFIG[k],g=(mode==='glb'||mode==='auto'&&rigged(cache[k]))&&cache[k],obj=clone(g?g.scene:base.obj),root=new THREE.Group();
 obj.updateMatrixWorld(true);const sk=skeleton(obj),key=k+(g?'g':'b'),C=sk.list.length?libs[key]??=library(sk,g):{};
 const box=new THREE.Box3().setFromObject(obj,true),s=c.height/(box.max.y-box.min.y);
 obj.scale.multiplyScalar(s);obj.position.y=-box.min.y*s;obj.rotation.y=c.rotY;root.add(obj);
 obj.traverse(m=>{if(!m.isMesh)return;m.castShadow=true;m.frustumCulled=false;if(!g)m.material=new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.35),emissive:color,emissiveIntensity:.08,roughness:.4,metalness:.5})});
 const mixer=new THREE.AnimationMixer(obj),A={};for(const n in C){A[n]=mixer.clipAction(C[n]);if(!['idle','walk','run','guard'].includes(n)){A[n].setLoop(THREE.LoopOnce);A[n].clampWhenFinished=true}}
 const bone=sk.by.RightHand?.b,left=sk.by.LeftHand?.b,y=obj.position.y;let cur,t=0;
 return{root,obj,clips:C,hand(v,l){root.updateMatrixWorld(true);const b=l?left:bone;return b?b.getWorldPosition(v):root.localToWorld(v.set(l?.35:-.35,1.25,.55))},update(dt,st){t+=dt;
  const ch=st.shot&&!st.shot.live?st.shot:st.well?{t:0,dur:1}:st.seq;
  const n=st.hp<=0?'dead':ch?(st.cast==='e'&&st.k===0?'eL':st.cast):st.stun>.12?'hit':st.dodge>0?'dodge':st.atk>0?(st.cast==='e'&&st.k===0?'eL':st.cast)||'attack'+(st.combo||1):st.block?'guard':st.moving?(st.speed<4?'walk':'run'):'idle',a=A[n];
  if(a&&n!==cur){a.reset().fadeIn(.1).play();A[cur]?.fadeOut(.1);a.timeScale=CAST[n]?a.getClip().duration/st.atk:n.startsWith('attack')?a.getClip().duration/st.atk:n==='hit'?2:1;cur=n}
  if(a&&CAST[n]){const len=a.getClip().duration;if(ch){a.timeScale=0;a.time=len*.78*(1-Math.max(0,ch.t)/ch.dur)}else a.timeScale=len*.22/.2}
  mixer.update(dt);
  obj.rotation.x+=((st.hp<=0?-1.5:0)-obj.rotation.x)*Math.min(1,dt*6);obj.position.y=y+(st.hp<=0?.15:0);
  if(!a){obj.position.z=st.atk>0?Math.sin(st.atk*10)*.3:0;root.position.y=st.moving?Math.abs(Math.sin(t*11))*.1:0}}}}
