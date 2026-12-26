import * as THREE from 'three';
// Forja Eclipse: sol negro, colunas de obsidiana, correntes, bigorna e fendas de lava
export function forge(scene){
 const g=new THREE.Group(),up=new THREE.Group();g.add(up);scene.add(g);g.visible=false;
 const std=(c,e=0,i=1)=>new THREE.MeshStandardMaterial({color:c,emissive:e,emissiveIntensity:i,roughness:.35,metalness:.6,flatShading:true});
 const rock=std(0x120b0a),lava=std(0x200800,0xff4a08,1.6),iron=std(0x2a2020,0x3a0c00),black=new THREE.MeshBasicMaterial({color:0,fog:false});
 const add=(geo,m,x,y,z,p=up)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);p.add(o);return o};
 add(new THREE.SphereGeometry(7,32,16),black,0,22,-42);
 const corona=add(new THREE.TorusGeometry(7.6,.5,8,80),new THREE.MeshBasicMaterial({color:0xff6a10,fog:false}),0,22,-42);
 const column=new THREE.CylinderGeometry(.5,1.4,11,5),link=new THREE.TorusGeometry(.35,.08,6,12);
 for(let i=0;i<10;i++){const a=i/10*6.283,x=Math.cos(a)*18.5,z=Math.sin(a)*18.5;add(column,rock,x,5,z).rotation.y=a;add(new THREE.OctahedronGeometry(.6),lava,x,11.4,z);
  for(let j=1;j<14;j++){const k=j/14;add(link,iron,x*(1-k*.6),11+k*9-Math.sin(k*3.14)*3,z*(1-k*.6)).rotation.set(j%2*1.57,a,.5)}}
 add(new THREE.BoxGeometry(7,1.8,3),iron,0,3.4,-23);add(new THREE.CylinderGeometry(1.2,2.2,3,6),rock,0,1,-23);add(new THREE.ConeGeometry(.9,3.5,6),iron,5,3.4,-23).rotation.z=-1.57;
 const crack=new THREE.BoxGeometry(1,.03,.14);
 for(let i=0;i<9;i++){let x=0,z=0,a=i/9*6.283;for(let j=0;j<9;j++){a+=(Math.random()-.5)*1.1;const nx=x+Math.cos(a)*1.9,nz=z+Math.sin(a)*1.9,o=add(crack,lava,(x+nx)/2,.04,(z+nz)/2,g);o.scale.x=1.95;o.rotation.y=-a;x=nx;z=nz}}
 const P=new Float32Array(900).map((_,i)=>i%3===1?Math.random()*10:(Math.random()-.5)*34),pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(P,3));
 g.add(new THREE.Points(pg,new THREE.PointsMaterial({color:0xff7a20,size:.09,transparent:true,opacity:.8,depthWrite:false})));
 const light=new THREE.PointLight(0xff3808,0,45);light.position.set(0,7,0);g.add(light);
 let k=0,t=0;
 return(dt,on)=>{t+=dt;k+=((on?1:0)-k)*Math.min(1,dt*2.5);g.visible=k>.02;if(!g.visible)return;
  up.position.y=(k-1)*14;lava.emissiveIntensity=k*(1.3+Math.sin(t*5)*.5);light.intensity=k*90;corona.scale.setScalar(1+Math.sin(t*3)*.05);corona.rotation.z=t*.4;
  for(let i=1;i<900;i+=3){P[i]+=dt*(1+i%5*.4);if(P[i]>10)P[i]=0}pg.attributes.position.needsUpdate=true}}
