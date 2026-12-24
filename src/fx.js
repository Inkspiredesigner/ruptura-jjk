import * as THREE from 'three';
const V=`varying vec3 p;varying vec3 n;void main(){p=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const F=`uniform float t,o;uniform vec3 c;varying vec3 p;varying vec3 n;
float h(vec3 q){return fract(sin(dot(q,vec3(12.9,78.2,37.7)))*43758.5);}
float N(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);float a=mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y);float b=mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1)),f.x),f.y);return mix(a,b,f.z);}
void main(){float e=N(p*4.+t*3.)*.65+N(p*11.-t*5.)*.35,r=1.-abs(normalize(n).z);gl_FragColor=vec4(c*(.4+e*2.),(r+smoothstep(.55,.8,e))*o);}`;
export class FX{
 constructor(scene){this.s=scene;this.live=[];this.i=0;this.shake=0;const N=this.N=1500;
  this.pos=new Float32Array(N*3).fill(-99);this.col=new Float32Array(N*3);this.vel=new Float32Array(N*3);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.pos,3));g.setAttribute('color',new THREE.BufferAttribute(this.col,3));
  this.pts=new THREE.Points(g,new THREE.PointsMaterial({size:.11,vertexColors:true,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));this.pts.frustumCulled=false;scene.add(this.pts);
  this.ball=new THREE.IcosahedronGeometry(1,5);this.ring=new THREE.TorusGeometry(1,.04,6,64);this.arc=new THREE.TorusGeometry(1,.035,4,32,2.2);
  this.light=new THREE.PointLight(0xffffff,0,14);scene.add(this.light);this.c=new THREE.Color()}
 burst(x,y,z,color,n=80,sp=6,inward=false){this.c.set(color);while(n--){const j=this.i++%this.N*3,v=[Math.random()-.5,Math.random()-.5,Math.random()-.5];
  v.forEach((d,a)=>{const s=d*sp*2;this.pos[j+a]=[x,y,z][a]+(inward?s*.6:0);this.vel[j+a]=inward?-s:s});this.c.toArray(this.col,j)}}
 add(geo,color,x,y,z,life,fn){const m=new THREE.ShaderMaterial({vertexShader:V,fragmentShader:F,uniforms:{t:{value:0},o:{value:1},c:{value:new THREE.Color(color)}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
  const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);this.s.add(o);this.live.push({o,age:0,life,fn});
  this.light.color.set(color);this.light.position.set(x,y+1,z);this.light.intensity=40;return o}
 orb(x,z,c,size,life,to){this.add(this.ball,c,x,1.2,z,life,(o,k)=>{o.scale.setScalar(size*Math.min(1,k*3));o.rotation.y+=.1;
  if(to&&k>.5){o.position.x=x+(to.x-x)*(k-.5)*2;o.position.z=z+(to.z-z)*(k-.5)*2}
  this.burst(o.position.x,1.2,o.position.z,c,3,size*2,true)})}
 wave(x,z,c,max=6){const r=this.add(this.ring,c,x,.2,z,.5,(o,k)=>o.scale.setScalar(.2+max*k));r.rotation.x=Math.PI/2}
 slash(x,z,c){const m=this.add(this.arc,c,x,.6+Math.random()*1.4,z,.25,(o,k)=>o.scale.setScalar(.6+k*1.6));m.rotation.set(Math.random()*3,Math.random()*3,Math.random()*6);this.burst(x,1.2,z,c,12,4)}
 update(dt){for(let i=this.live.length;i--;){const e=this.live[i];e.age+=dt;const k=e.age/e.life;
   if(k>=1){this.s.remove(e.o);e.o.material.dispose();this.live.splice(i,1);continue}
   e.o.material.uniforms.t.value=e.age;e.o.material.uniforms.o.value=1-k*k;e.fn(e.o,k)}
  for(let j=0;j<this.N*3;j++){this.pos[j]+=this.vel[j]*dt;this.vel[j]*=.94}
  for(let j=1;j<this.N*3;j+=3)this.pos[j]-=dt*.8;
  this.pts.geometry.attributes.position.needsUpdate=this.pts.geometry.attributes.color.needsUpdate=true;
  this.light.intensity*=.9;this.shake*=.88}}
