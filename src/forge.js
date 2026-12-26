import * as THREE from 'three';
// Forja Eclipse: sol negro, colunas de obsidiana, fendas e uma tempestade de lâminas em toda a arena
export function forge(scene){
 const g=new THREE.Group(),up=new THREE.Group();g.add(up);scene.add(g);g.visible=false;
 const lava=new THREE.MeshStandardMaterial({color:0x200800,emissive:0xff3004,emissiveIntensity:1.4}),rock=new THREE.MeshStandardMaterial({color:0x120b0a,flatShading:true});
 const add=(geo,m,x,y,z,p=up)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o};
 add(new THREE.SphereGeometry(6,32,16),new THREE.MeshBasicMaterial({color:0,fog:false}),0,13,-34);
 const corona=add(new THREE.TorusGeometry(6.5,.45,8,80),new THREE.MeshBasicMaterial({color:0xff4a10,fog:false}),0,13,-34);
 const column=new THREE.CylinderGeometry(.2,1.2,9,5);for(let i=0;i<10;i++){const a=i/10*6.283;add(column,rock,Math.cos(a)*19,4,Math.sin(a)*19).rotation.y=a}
 const crack=new THREE.BoxGeometry(2,.03,.12);for(let i=0;i<9;i++){let x=0,z=0,a=i/9*6.283;for(let j=0;j<9;j++){a+=Math.random()-.5;const nx=x+Math.cos(a)*1.9,nz=z+Math.sin(a)*1.9;add(crack,lava,(x+nx)/2,.04,(z+nz)/2,g).rotation.y=-a;x=nx;z=nz}}
 const N=420,cuts=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}),N),o=new THREE.Object3D(),col=new THREE.Color(),life=new Float32Array(N),data=[];
 cuts.frustumCulled=false;for(let i=0;i<N;i++){o.scale.setScalar(0);o.updateMatrix();cuts.setMatrixAt(i,o.matrix);cuts.setColorAt(i,col.set(i%5?(i%2?0xff5a18:0xff1a08):0xfff0d0))}g.add(cuts);
 const light=new THREE.PointLight(0xff2808,0,45);light.position.set(0,7,0);g.add(light);
 let k=0,t=0,acc=0,next=0;
 return(dt,on,rate=0)=>{t+=dt;k+=((on?1:0)-k)*Math.min(1,dt*2.5);g.visible=k>.02;if(!g.visible)return;
  up.position.y=(k-1)*14;light.intensity=k*(60+Math.random()*rate*.08);corona.rotation.z=t;corona.scale.setScalar(1+Math.sin(t*4)*.05);
  for(acc+=rate*dt;acc>=1;acc--){const i=next++%N,r=Math.sqrt(Math.random())*18,a=Math.random()*6.283;life[i]=.16;data[i]=[Math.cos(a)*r,Math.random()**2*5,Math.sin(a)*r,Math.random()*3.14,Math.random()*6.28,1.2+Math.random()*3]}
  for(let i=0;i<N;i++){if(life[i]<=0)continue;life[i]-=dt;const[x,y,z,rz,ry,len]=data[i],f=Math.max(0,life[i]/.16);o.position.set(x,y+.1,z);o.rotation.set(0,ry,rz*.6);o.scale.set(len*(1.3-f*.3),.045*f,.02*f);o.updateMatrix();cuts.setMatrixAt(i,o.matrix)}
  cuts.instanceMatrix.needsUpdate=true}}
