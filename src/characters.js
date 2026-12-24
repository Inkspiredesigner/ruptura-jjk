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
 const strip=c=>{c.tracks=c.tracks.filter(t=>!/Hips\.position/.test(t.name));return c};
 base={obj:box,attack:strip(box.animations[0]),hit:strip(re.animations[0])};
 await Promise.all(CONFIG.map((c,i)=>new GLTFLoader().loadAsync(c.url).then(g=>cache[i]=g).catch(()=>warn(`Modelo ausente ou inválido: ${c.url}. Usando o humanoide.`))))}
export function make(k,color,useGlb){
 const c=CONFIG[k],g=useGlb&&cache[k],obj=clone(g?g.scene:base.obj),root=new THREE.Group();
 const box=new THREE.Box3().setFromObject(obj),s=c.height/(box.max.y-box.min.y);
 obj.scale.multiplyScalar(s);obj.position.y=-box.min.y*s;obj.rotation.y=c.rotY;root.add(obj);
 obj.traverse(m=>{if(!m.isMesh)return;m.castShadow=true;if(!g)m.material=new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.35),emissive:color,emissiveIntensity:.08,roughness:.4,metalness:.5})});
 const mixer=new THREE.AnimationMixer(obj),A={};
 const find=n=>g&&g.animations.find(a=>a.name.toLowerCase()===c.clips[n].toLowerCase());
 let rigged=!g;if(g)g.scene.traverse(m=>{if(m.isBone&&/mixamorig/.test(m.name))rigged=true});
 for(const n of['idle','run','attack','hit']){const clip=find(n)||(rigged&&base[n==='hit'?'hit':'attack']);if(clip)A[n]=mixer.clipAction(clip.clone())}
 let cur,t=0,bone;obj.traverse(m=>{if(!bone&&m.isBone&&/RightHand$/.test(m.name))bone=m});
 return{root,hand(v){root.updateMatrixWorld(true);return bone?bone.getWorldPosition(v):root.localToWorld(v.set(-.35,1.25,.55))},update(dt,st){t+=dt;
  const n=st.stun>0?'hit':st.atk>0?'attack':st.moving?'run':'idle',a=A[n];
  if(a&&n!==cur){mixer.stopAllAction();a.reset().play();a.timeScale=n==='attack'?(st.shot?.6:2.2):n==='idle'?.25:1;cur=n}
  mixer.update(dt);
  // movimento procedural (modelos sem rig e passada)
  obj.rotation.x=st.hp<=0?-1.5:st.stun>0?-.25:st.atk>0&&!A.attack?.35:st.moving?.12:0;
  obj.position.z=st.atk>0&&!A.attack?Math.sin(st.atk*10)*.3:0;
  root.position.y=st.moving?Math.abs(Math.sin(t*11))*.1:st.dodge>0?.3:0}}}
