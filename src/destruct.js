import * as THREE from 'three';
// marcas persistentes: piso (um canvas), paredes (decalques), entulho (instâncias) e objetos avariados
export function destruction(scene,arena){
 const g=new THREE.Group();scene.add(g);const cv=document.createElement('canvas');cv.width=cv.height=1024;const c=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv),S=1024/40,px=v=>(v+20)*S,R=Math.random;
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}));floor.rotation.x=-Math.PI/2;floor.position.y=.025;g.add(floor);
 const rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1),new THREE.MeshStandardMaterial({color:0x4a4038,flatShading:true}),220),o=new THREE.Object3D();g.add(rocks);
 let n=0,dirty=false;const walls=[],hurt=new Map(),ray=new THREE.Raycaster();
 const wm=document.createElement('canvas');wm.width=wm.height=128;{const w=wm.getContext('2d');w.strokeStyle='#080404';w.lineWidth=7;for(const[a,b,d,e]of[[10,110,118,18],[30,120,100,50],[20,60,80,10]]){w.beginPath();w.moveTo(a,b);w.lineTo(d,e);w.stroke()}}
 const wmat=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(wm),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}),plane=new THREE.PlaneGeometry(1,1);
 const path=(x,z,a,len,w,col,jit)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(px(x),px(z));for(let i=1;i<=5;i++){const l=len*i/5,j=(R()-.5)*jit;c.lineTo(px(x+Math.cos(a)*l-Math.sin(a)*j),px(z+Math.sin(a)*l+Math.cos(a)*j))}c.stroke();dirty=true};
 const api={
  crack(x,z,r){for(let i=0;i<4+r*3;i++)path(x,z,R()*6.28,r*(.5+R()*.8),1+r*.7,'#0a0706cc',r*.5)},
  slash(x,z,len,a=R()*6.28){const sx=x-Math.cos(a)*len/2,sz=z-Math.sin(a)*len/2;path(sx,sz,a,len,5,'#060303dd',.1);path(sx,sz+.07,a,len,1.5,'#a8603888',.1)},
  crater(x,z,r){const gr=c.createRadialGradient(px(x),px(z),0,px(x),px(z),r*S);gr.addColorStop(0,'#000e');gr.addColorStop(.6,'#1a0d07bb');gr.addColorStop(.75,'#6a5444aa');gr.addColorStop(1,'#0000');c.fillStyle=gr;c.beginPath();c.arc(px(x),px(z),r*S,0,7);c.fill();api.crack(x,z,r);api.rubble(x,z,r,r*7)},
  rubble(x,z,r,count){for(let i=0;i<count;i++){const a=R()*6.28,d=r*(.7+R()*.7),s=.05+R()*.07*r;o.position.set(x+Math.cos(a)*d,s*.5,z+Math.sin(a)*d);if(Math.hypot(o.position.x,o.position.z)>18.5)continue;o.rotation.set(R()*6,R()*6,0);o.scale.set(s,s*.6,s);o.updateMatrix();rocks.setMatrixAt(n++%220,o.matrix)}rocks.count=Math.min(n,220);rocks.instanceMatrix.needsUpdate=true},
  // raio até a parede/estrutura mais próxima na direção dada
  wall(x,z,a,size){ray.set(new THREE.Vector3(x,.8+R()*1.6,z),new THREE.Vector3(Math.cos(a),0,Math.sin(a)));ray.far=40;const h=ray.intersectObject(arena,true)[0];if(!h?.face)return;
   const nm=h.face.normal.clone().transformDirection(h.object.matrixWorld);if(nm.dot(ray.ray.direction)>0)nm.negate();
   const m=new THREE.Mesh(plane,wmat);m.position.copy(h.point).addScaledVector(nm,.03);m.lookAt(m.position.clone().add(nm));m.rotateZ(R()*6);m.scale.setScalar(size);g.add(m);walls.push(m);if(walls.length>60)g.remove(walls.shift())},
  // objetos soltos próximos inclinam e escurecem
  props(x,z,r){for(const m of arena.children){if(!m.isMesh||Math.hypot(m.position.x,m.position.z)<1||m.position.y<0||Math.hypot(m.position.x-x,m.position.z-z)>r)continue;
    let h=hurt.get(m);if(!h)hurt.set(m,h={q:m.quaternion.clone(),p:m.position.clone(),col:m.material.color.clone(),n:0});if(h.n++>3)continue;m.rotateZ((R()-.5)*.22);m.position.y-=.12;m.material.color.multiplyScalar(.75);if(m.userData.home)m.userData.home.y-=.12}},
  update(visible){g.visible=visible;if(dirty){tex.needsUpdate=true;dirty=false}},
  reset(){c.clearRect(0,0,1024,1024);dirty=true;n=0;rocks.count=0;walls.splice(0).forEach(m=>g.remove(m));for(const[m,h]of hurt){m.quaternion.copy(h.q);m.position.copy(h.p);m.material.color.copy(h.col)}hurt.clear()}};
 api.reset();return api}
