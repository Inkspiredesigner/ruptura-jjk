import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// arena importada: junta por material, escala, acha o piso e marca obstáculos
export async function loadArena(url,size=60){
 const g=await new GLTFLoader().loadAsync(url);g.scene.updateMatrixWorld(true);
 const all=[],sand=new THREE.Box3();g.scene.traverse(m=>{if(m.isMesh){all.push(m);if(m.material.name==='Sand')sand.expandByObject(m)}});
 const sc=sand.getCenter(new THREE.Vector3()),h=(sand.max.x-sand.min.x)/2,keep=m=>{if(sand.isEmpty()||m.material.name==='Sand')return true;
  const b=new THREE.Box3().setFromObject(m),o=b.getCenter(new THREE.Vector3()),w=Math.max(b.max.x-b.min.x,b.max.z-b.min.z),dx=o.x-sc.x,dz=o.z-sc.z;
  return m.material.name!=='Grass'&&Math.abs(dx)<h*1.7&&Math.abs(dz)<h*1.7&&w<h*4&&!(Math.hypot(dx,dz)<h*.85&&w<h)};
 const by=new Map();all.filter(keep).forEach(m=>{const q=m.geometry.clone().applyMatrix4(m.matrixWorld),k=m.material.uuid+Object.keys(q.attributes).sort()+!!q.index;(by.get(k)||by.set(k,{mat:m.material,l:[]}).get(k)).l.push(q)});
 const root=new THREE.Group();for(const{mat,l}of by.values()){const geo=mergeGeometries(l);if(!geo)continue;const m=new THREE.Mesh(geo,mat);m.receiveShadow=true;root.add(m)}
 const box=new THREE.Box3().setFromObject(root),s=sand.isEmpty()?size/Math.max(box.max.x-box.min.x,box.max.z-box.min.z):21/h,c=sand.isEmpty()?box.getCenter(new THREE.Vector3()):sc;
 root.scale.setScalar(s);root.position.set(-c.x*s,-box.min.y*s,-c.z*s);root.updateMatrixWorld(true);
 const hits=new THREE.Raycaster(new THREE.Vector3(.1,size,.1),new THREE.Vector3(0,-1,0)).intersectObject(root,true);
 const floor=hits.length?hits[0].point.y:0;root.position.y-=floor;root.updateMatrixWorld(true);
 const cells=new Set(),key=(x,z)=>Math.round(x*2)+','+Math.round(z*2),a=new THREE.Vector3(),b=new THREE.Vector3(),d=new THREE.Vector3();
 const mark=(a,b,d,n)=>{if(Math.min(a.y,b.y,d.y)>1.8||Math.max(a.y,b.y,d.y)<.6)return;
  if(n<7&&Math.max(a.distanceTo(b),b.distanceTo(d),d.distanceTo(a))>.5){const ab=a.clone().lerp(b,.5),bd=b.clone().lerp(d,.5),da=d.clone().lerp(a,.5);mark(a,ab,da,n+1);mark(ab,b,bd,n+1);mark(da,bd,d,n+1);mark(ab,bd,da,n+1);return}
  for(const p of[a,b,d])if(p.y>.6&&p.y<1.8&&Math.hypot(p.x,p.z)<19&&Math.hypot(p.x,p.z)>16)cells.add(key(p.x,p.z))};
 for(const m of root.children){const P=m.geometry.attributes.position,I=m.geometry.index,n=I?I.count:P.count;
  for(let i=0;i<n;i+=3){[a,b,d].forEach((v,j)=>v.fromBufferAttribute(P,I?I.getX(i+j):i+j).applyMatrix4(m.matrixWorld));mark(a,b,d,0)}}
 return{root,blocked:(x,z)=>cells.has(key(x,z)),cells:cells.size,list:[...cells]}}
// dimensão cósmica do domínio
export function cosmos(){
 const g=new THREE.Group(),spin=[],T={value:0},add=(o,x=0,y=0,z=0)=>{o.position.set(x,y,z);g.add(o);return o};
 const mesh=(geo,mat)=>new THREE.Mesh(geo,mat),basic=c=>new THREE.MeshBasicMaterial({color:c,fog:false});
 const shader=(f,o={})=>new THREE.ShaderMaterial({uniforms:{t:T},fog:false,side:THREE.DoubleSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;varying vec3 p;'+f,...o});
 add(mesh(new THREE.SphereGeometry(140,32,16),shader('void main(){vec3 d=normalize(p);float n=sin(d.x*5.+sin(d.y*7.))*sin(d.z*6.+d.x*3.);gl_FragColor=vec4(vec3(.004,.006,.015)+max(n,0.)*vec3(.02,.025,.06),1.);}')));
 const star=new Float32Array(6000).map(()=>Math.random()-.5);for(let i=0;i<6000;i+=3){const v=new THREE.Vector3(...star.slice(i,i+3)).setLength(110+Math.random()*20);v.toArray(star,i)}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(star,3));spin.push([add(new THREE.Points(sg,new THREE.PointsMaterial({size:.45,color:0xdde6ff,fog:false}))),.004]);
 const hole=new THREE.Group();add(hole,0,6,-62);
 hole.add(mesh(new THREE.SphereGeometry(10,48,24),basic(0x000000)));
 const glow=(a,b,k)=>mesh(new THREE.RingGeometry(a,b,128,8),shader(`void main(){float r=length(p.xy),a=atan(p.y,p.x),x=(r-${a.toFixed(1)})/${(b-a).toFixed(1)};float s=.6+.4*sin(a*9.+r*1.7-t*2.)*sin(a*4.-r*.9-t);vec3 c=mix(vec3(1.,.95,.82),vec3(1.,.42,.06),smoothstep(0.,.55,x));c=mix(c,vec3(.15,.35,1.),smoothstep(.6,1.,x));gl_FragColor=vec4(c*s*${k},(1.-x)*smoothstep(0.,.05,x));}`,{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
 hole.add(glow(10.2,17,'1.3'));const disk=glow(13,40,'1.');disk.rotation.x=-1.45;hole.add(disk);
 const ball=new THREE.SphereGeometry(1,20,12);
 for(let i=0;i<36;i++){const a=Math.random()*6.283,r=30+Math.random()*55,lit=i%9===0;
  const m=add(mesh(ball,lit?basic(0xffb060):new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(Math.random(),.35,.4),fog:false})),Math.cos(a)*r,Math.random()*50-18,Math.sin(a)*r);m.scale.setScalar(.3+Math.random()**3*4);spin.push([m,.05+Math.random()*.1])}
 for(let k=0;k<4;k++){const p=new Float32Array(900);for(let i=0;i<300;i++){const r=Math.random()*9,a=r*.8+(i%2)*3.14+Math.random()*.6;p.set([Math.cos(a)*r,(Math.random()-.5)*.5,Math.sin(a)*r],i*3)}
  const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.BufferAttribute(p,3));const o=add(new THREE.Points(q,new THREE.PointsMaterial({size:.3,color:[0x8fb8ff,0xffc9a0,0xc9a0ff,0xffffff][k],fog:false,transparent:true,opacity:.7})),[-55,60,-30,48][k],[25,30,45,8][k],[-70,-40,-80,50][k]);o.rotation.x=.7;spin.push([o,.08])}
 const floor=add(mesh(new THREE.CircleGeometry(19,96),new THREE.MeshStandardMaterial({color:0x07080f,metalness:.85,roughness:.28})));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
 const edge=add(mesh(new THREE.TorusGeometry(19,.08,6,128),basic(0x6a8cff)),0,.05,0);edge.rotation.x=Math.PI/2;
 const rim=add(new THREE.PointLight(0xff9a40,900,90),0,9,-35);
 g.visible=false;return{g,update(t,dt){T.value=t;for(const[o,v]of spin)o.rotation.y+=v*dt;rim.intensity=800+Math.sin(t*2)*150}}}
