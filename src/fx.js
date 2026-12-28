import * as THREE from 'three';
const V=`varying vec3 p;varying vec3 n;void main(){p=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const F=`uniform float t,o;uniform vec3 c;varying vec3 p;varying vec3 n;
float h(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}
float N(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);float a=mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y);float b=mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y);return mix(a,b,f.z);}
void main(){float e=N(p*4.+t*3.)*.65+N(p*11.-t*5.)*.35,r=1.-abs(normalize(n).z);gl_FragColor=vec4(c*(.4+e*2.),(r+smoothstep(.55,.8,e))*o);}`;
export class FX{
 constructor(scene){this.s=scene;this.live=[];this.i=0;this.shake=0;const N=this.N=1500;
  this.pos=new Float32Array(N*3).fill(-99);this.col=new Float32Array(N*3);this.vel=new Float32Array(N*3);
  const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#fff');gr.addColorStop(.35,'#fff9');gr.addColorStop(1,'#fff0');x.fillStyle=gr;x.fillRect(0,0,64,64);this.dot=new THREE.CanvasTexture(cv);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setAttribute('color',new THREE.BufferAttribute(this.col,3));
  this.pts=new THREE.Points(g,new THREE.PointsMaterial({size:.16,map:this.dot,vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));this.pts.frustumCulled=false;scene.add(this.pts);
  this.ball=new THREE.IcosahedronGeometry(1,5);this.ring=new THREE.TorusGeometry(1,.04,6,64);this.arc=new THREE.TorusGeometry(1,.035,4,32,2.2);
  const sh=new THREE.Shape();sh.absarc(0,0,1,-1.3,1.3,false);sh.quadraticCurveTo(.45,0,Math.cos(-1.3),Math.sin(-1.3));
  this.crescent=new THREE.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:false});this.shard=new THREE.OctahedronGeometry(1);this.cone=new THREE.ConeGeometry(1,1,9,4,true);this.disc=new THREE.CircleGeometry(1,40);this.dark=new THREE.MeshBasicMaterial({color:0x0a0503,side:THREE.DoubleSide});
  this.white=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});
  this.bar=new THREE.BoxGeometry(1,1,1);
  this.light=new THREE.PointLight(0xffffff,0,14);scene.add(this.light);this.c=new THREE.Color()}
 burst(x,y,z,color,n=80,sp=6,inward=false){this.c.set(color);while(n--){const j=this.i++%this.N*3,v=[Math.random()-.5,Math.random()-.5,Math.random()-.5];
  v.forEach((d,a)=>{const s=d*sp*2;this.pos[j+a]=[x,y,z][a]+(inward?s*.6:0);this.vel[j+a]=inward?-s:s});this.c.toArray(this.col,j)}}
 add(geo,color,x,y,z,life,fn){const m=new THREE.ShaderMaterial({vertexShader:V,fragmentShader:F,uniforms:{t:{value:0},o:{value:1},c:{value:new THREE.Color(color)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);this.s.add(o);this.live.push({o,age:0,life,fn});
  this.light.color.set(color);this.light.position.set(x,y+1,z);this.light.intensity=14;return o}
 mat(c){return new THREE.ShaderMaterial({vertexShader:V,fragmentShader:F,uniforms:{t:{value:0},o:{value:1},c:{value:new THREE.Color(c)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide})}
 projectile(type){const g=new THREE.Group(),part=(geo,c,s)=>{const m=new THREE.Mesh(geo,this.mat(c));m.scale.setScalar(s);g.add(m);return m};
  const col={orb:0x1e5bff,nova:0xff1a2a,lance:0x9b30ff,ember:0xff7a12,reap:0xffffff}[type],parts=[];
  if(type==='orb'){parts.push(part(this.ball,0xffffff,.18),part(this.ball,col,.4),part(this.ring,col,.65),part(this.ring,0x9fd0ff,.8))}
  else if(type==='nova'){const star=new THREE.IcosahedronGeometry(1,0);parts.push(part(star,0xffffff,.22),part(star,col,.48),part(star,0xff5a1f,.55))}
  else if(type==='reap'){const m=part(this.crescent,0xdfe8ff,1.5);m.rotation.set(-1.571,0,-1.571);parts.push(m);const e=new THREE.Mesh(this.crescent,this.dark);e.scale.setScalar(.85);m.add(e)}
  else if(type==='ember'){const rock=new THREE.DodecahedronGeometry(1,0);parts.push(part(rock,0xffe0a0,.2),part(rock,col,.42),part(rock,0xff2a00,.52));const core=new THREE.Mesh(rock,new THREE.MeshBasicMaterial({color:0x140804}));core.scale.setScalar(.3);g.add(core)}
  else{const q=new THREE.OctahedronGeometry(1);for(const[c,w,len]of[[0xe9d5ff,.25,2],[0x9b30ff,.55,2.6],[0x6a1bd8,.75,1.6]]){const m=part(q,c,1);m.scale.set(w,w,len);parts.push(m)}
   for(let i=0;i<3;i++){const r=part(this.ring,i%2?0x9b30ff:0x7a22e8,1.1-i*.25);r.position.z=-i*.8;parts.push(r)}}
  const bolts=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(60),3)),new THREE.LineBasicMaterial({color:col,blending:THREE.AdditiveBlending}));g.add(bolts);this.s.add(g);
  const round=type==='orb'||type==='nova';let shell,halo;if(round){bolts.visible=type==='nova';const v=[];for(let i=0;i<90;i++)v.push(...new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).setLength(.75+Math.random()*.35).toArray());
   shell=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(v,3)),new THREE.PointsMaterial({size:.12,map:this.dot,color:col,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
   halo=new THREE.Sprite(new THREE.SpriteMaterial({map:this.dot,color:col,transparent:true,opacity:.14,depthWrite:false,blending:THREE.AdditiveBlending}));halo.scale.setScalar(2.8);g.add(shell,halo)}
  // Lança prisma: aura redonda e suave em volta do prisma (mais densa no centro, some na borda)
  let aura,glow,q=0;if(type==='lance'){aura=new THREE.Mesh(this.ball,new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(col)},o:{value:.55}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform vec3 c;uniform float o;varying vec3 n,v;void main(){float f=abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c,pow(f,1.5)*o);}'}));
   glow=new THREE.Sprite(new THREE.SpriteMaterial({map:this.dot,color:col,transparent:true,opacity:.4,depthWrite:false,blending:THREE.AdditiveBlending}));g.add(aura,glow)}
  let t=0;return{group:g,col,set:(pos,size,dt,live,dir)=>{t+=dt;g.position.copy(pos);g.scale.setScalar(size);if(dir)g.rotation.y=dir;
    parts.forEach((m,i)=>{m.material.uniforms.t.value=t;if(round)m.material.uniforms.o.value=.45;else if(type==='lance')m.material.uniforms.o.value=live?1:.3;if(m.geometry===this.ring){if(type==='lance')m.rotation.z=t*(4+i);else m.rotation.set(t*3+i,t*5,i)}else if(type!=='lance'&&type!=='reap')m.rotation.set(t*(i+1),t*3,0)});
    if(aura){q=live?Math.min(1,q+dt/.25):0;const pulse=1+Math.sin(t*9)*.04;aura.scale.setScalar(1.35*pulse);glow.scale.setScalar(3.8*pulse);
     parts.forEach((m,i)=>{if(i<3)m.scale.z=[2,2.6,1.6][i]*(.4+.6*q);else m.visible=live})} // compacto na formação, alonga no disparo
    const a=bolts.geometry.attributes.position;for(let i=0;i<20;i++){const r=i%2?1.2:.3;a.setXYZ(i,(Math.random()-.5)*r*2,(Math.random()-.5)*r*2,(Math.random()-.5)*r*2)}a.needsUpdate=true;
    if(shell){shell.rotation.set(t*2,t*4,0);shell.material.size=.14*size;halo.scale.setScalar(size*(1.9+Math.sin(t*14)*.12))}else if(type==='reap'){if(live)this.glow(pos.x,pos.y,pos.z,0x8fa8e0,.7,.12,2)}else if(live||type!=='lance')this.burst(pos.x,pos.y,pos.z,col,live?5:3,live?1.5:size*1.6,!live||type==='orb');if(type==='lance'&&live)this.burst(pos.x,pos.y,pos.z,t*20%2<1?0x7a22e8:0x9b30ff,4,1)},
   remove:()=>{this.s.remove(g);if(aura){aura.material.dispose();glow.material.dispose()}if(shell){shell.geometry.dispose();shell.material.dispose();halo.material.dispose()}parts.forEach(m=>m.material.dispose());bolts.geometry.dispose();bolts.material.dispose()}}}
 blade(from,to,life,size,c,spin=0){if(this.live.length>70)return;const a=from.clone(),m=this.add(this.crescent,c,a.x,a.y,a.z,life,(o,k)=>{o.position.lerpVectors(a,to,k*k);o.rotation.z=spin+k*9;o.scale.setScalar(size*(.6+k*.6));this.burst(o.position.x,o.position.y,o.position.z,c,2,.8)});
  m.rotation.set(Math.random()-.5,Math.atan2(to.x-a.x,to.z-a.z),spin);const d=new THREE.Mesh(this.crescent,this.white);d.scale.setScalar(.82);m.add(d)}
 debris(x,y,z,c,n=10){while(n--){const v=new THREE.Vector3(Math.random()-.5,Math.random(),Math.random()-.5).multiplyScalar(5),m=this.add(this.shard,c,x,y,z,.7,(o,k)=>{o.position.set(x+v.x*k,Math.max(.1,y+v.y*k*1.5-4*k*k),z+v.z*k);o.rotation.x=k*9;o.scale.setScalar(.22*(1-k*.5))})}}
 pillar(x,z,c){for(let i=0;i<3;i++){const m=this.add(this.cone,i?c:0xff2a00,x,0,z,.45+i*.12,(o,k)=>{const h=Math.sin(Math.min(1,k*1.6)*1.57)*(3.2-i*.7);o.scale.set(.5+i*.35,h,.5+i*.35);o.position.y=h/2;o.rotation.y=k*(i+1)*4})}this.debris(x,.8,z,c)}
 black(x,z,max){const m=new THREE.Mesh(this.ring,new THREE.MeshBasicMaterial({color:0x000000,transparent:true}));m.rotation.x=Math.PI/2;m.position.set(x,.3,z);this.s.add(m);this.live.push({o:m,age:0,life:1.1,fn:(o,k)=>{o.scale.setScalar(.2+max*k);o.material.opacity=1-k}})}
 eclipse(x,z,life){const g=this.add(this.ring,0xff8a14,x,7,z-9,life,(o,k)=>{o.scale.setScalar(2.6*Math.min(1,k*6));o.rotation.z=k*3});const d=new THREE.Mesh(this.disc,this.dark);g.add(d);
  for(let i=0;i<8;i++){const a=i/8*6.283,r=this.add(this.shard,i%2?0xff8a14:0xffffff,x,0,z,life,(o,k)=>{const q=a+k*5;o.position.set(x+Math.cos(q)*5,1.5+Math.sin(q*3),z+Math.sin(q)*5);o.scale.set(.15,1.2*Math.min(1,k*6),.15)})}}
 glow(x,y,z,c,size,life,sx=1){if(this.live.length>70)return;const m=new THREE.Sprite(new THREE.SpriteMaterial({map:this.dot,color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));m.position.set(x,y,z);this.s.add(m);this.live.push({o:m,age:0,life,fn:(o,k)=>{o.scale.set(size*sx*(.4+k),size*(.4+k),1);o.material.opacity=1-k}})}
 sparks(x,y,z,c){for(let i=0;i<9;i++){const v=new THREE.Vector3(Math.random()-.5,Math.random()-.4,Math.random()-.5).normalize(),l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([v.clone().multiplyScalar(.15),v.clone().multiplyScalar(.6)]),new THREE.LineBasicMaterial({color:c,transparent:true,blending:THREE.AdditiveBlending}));l.position.set(x,y,z);this.s.add(l);this.live.push({o:l,age:0,life:.18,fn:(o,k)=>{o.scale.setScalar(.5+k*2);o.material.opacity=1-k}})}}
 shield(x,z,c,yaw){const m=this.add(this.ring,c,x,1.15,z,.28,(o,k)=>o.scale.setScalar(.75+k*.5));m.rotation.y=yaw}
 solid(geo,color,x,y,z,life,fn,blend=true){if(this.live.length>110)return;const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:blend?THREE.AdditiveBlending:THREE.NormalBlending}));m.position.set(x,y,z);this.s.add(m);this.live.push({o:m,age:0,life,fn});fn(m,0);return m}
 line(x,y,z,len,ang,yaw,life,color=0xffffff,w=.05){const m=this.solid(this.bar,color,x,y,z,life,(o,k)=>{o.scale.set(len*Math.min(1,k*6),w*(1-k),w);o.material.opacity=1-k*k});m?.rotation.set(0,yaw,ang,'YXZ')}
 scar(x,z,yaw){for(const[a,l]of[[.7,3.4],[-.7,3],[0,4]]){this.line(x,1.2,z,l,a,yaw,.45);this.line(x,1.1,z,l,a,yaw,.6,0x6a80b0,.14)}this.sparks(x,1.2,z,0xffffff)}
 blast(x,z){this.solid(this.ball,0xff6a10,x,1,z,.55,(o,k)=>{o.scale.setScalar(.4+3.1*Math.sqrt(k));o.material.opacity=.7*(1-k)});this.solid(this.ball,0xffd060,x,1,z,.3,(o,k)=>{o.scale.setScalar(.3+1.6*k);o.material.opacity=1-k});
  for(let i=0;i<6;i++){const a=i*1.05;this.solid(this.ball,0x1c100c,x,1,z,1.3,(o,k)=>{o.position.set(x+Math.cos(a)*k*2.6,1+k*2,z+Math.sin(a)*k*2.6);o.scale.setScalar(.4+k*.9);o.material.opacity=.55*(1-k)},false)}
  this.solid(this.disc,0x0a0402,x,.05,z,3,(o,k)=>{o.rotation.x=-1.571;o.scale.setScalar(2.8);o.material.opacity=.8*(1-k*k)},false);
  this.wave(x,z,0xff8a20,7);this.debris(x,1,z,0xffa030,14);this.burst(x,1,z,0xffb040,110,7);this.light.color.set(0xff6a10);this.light.position.set(x,2,z);this.light.intensity=30}
 area(x,z,r,life,color){this.solid(this.disc,color,x,.06,z,life,(o,k)=>{o.rotation.x=-1.571;o.scale.setScalar(r*(.3+.7*k));o.material.opacity=.15+.35*k});this.solid(this.ring,color,x,.1,z,life,(o)=>{o.rotation.x=1.571;o.scale.setScalar(r)})}
 hammer(x,z){const m=this.solid(this.bar,0x3a1408,x,9,z,.8,(o,k)=>{o.position.y=9-8.4*k*k*k;o.rotation.y=k*2},false);m?.scale.set(1.8,1.1,1.1)}
 dust(x,y,z,n,size=.6){while(n--){const dx=Math.random()-.5,dz=Math.random()-.5;this.solid(this.ball,0x6a5a4c,x,y,z,.7+Math.random()*.5,(o,k)=>{o.position.set(x+dx*(.4+k*2)*size*2,y+k*size,z+dz*(.4+k*2)*size*2);o.scale.setScalar(size*(.4+k));o.material.opacity=.4*(1-k)},false)}}
 hold(on){if(on)this.live.forEach(e=>e.held=true);else this.live.forEach(e=>e.held=false)}
 ray(x,y,z){const p=[new THREE.Vector3(x,y,z)];for(let i=0;i<6;i++)p.push(p[i].clone().add(new THREE.Vector3(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1)));
  const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(p),new THREE.LineBasicMaterial({color:0xffffff,transparent:true}));this.s.add(l);setTimeout(()=>{this.s.remove(l);l.geometry.dispose();l.material.dispose()},120)}
 orb(x,z,c,size,life,to){this.add(this.ball,c,x,1.2,z,life,(o,k)=>{o.scale.setScalar(size*Math.min(1,k*3));o.rotation.y+=.1;
  if(to&&k>.5){o.position.x=x+(to.x-x)*(k-.5)*2;o.position.z=z+(to.z-z)*(k-.5)*2}
  this.burst(o.position.x,1.2,o.position.z,c,3,size*2,true)})}
 wave(x,z,c,max=6){const r=this.add(this.ring,c,x,.2,z,.5,(o,k)=>o.scale.setScalar(.2+max*k));r.rotation.x=Math.PI/2}
 slash(x,z,c){const m=this.add(this.arc,c,x,.6+Math.random()*1.4,z,.25,(o,k)=>o.scale.setScalar(.6+k*1.6));m.rotation.set(Math.random()*3,Math.random()*3,Math.random()*6);this.burst(x,1.2,z,c,12,4)}
 update(dt){for(let i=this.live.length;i--;){const e=this.live[i];if(e.held)continue;e.age+=dt;const k=e.age/e.life;
   if(k>=1){this.s.remove(e.o);e.o.material.dispose();if(e.o.isLine)e.o.geometry.dispose();this.live.splice(i,1);continue}
   const u=e.o.material.uniforms;if(u){u.t.value=e.age;u.o.value=(1-k*k)*.8}e.fn(e.o,k)}
  for(let j=0;j<this.N*3;j++){this.pos[j]+=this.vel[j]*dt;this.vel[j]*=.94}
  for(let j=1;j<this.N*3;j+=3)this.pos[j]-=dt*.8;
  this.pts.geometry.attributes.position.needsUpdate=this.pts.geometry.attributes.color.needsUpdate=true;
  this.light.intensity*=.9;this.shake*=.88}}
