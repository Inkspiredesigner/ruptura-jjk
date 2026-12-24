export const KITS=[
 {name:'Kael',color:0x22e6d0,skills:{q:['Poço',20,4,14,9,'pull'],e:['Estouro',30,6,18,5,'burst'],r:['Lança prisma',60,14,32,30,'beam']},domain:['Observatório de vidro','stun']},
 {name:'Voraz',color:0xffa21f,skills:{q:['Foice',18,3,12,11,'slash'],e:['Brasa',30,7,18,5,'burst'],r:['Mil lâminas',60,14,34,9,'flurry']},domain:['Forja eclipse','burn']}];
export const AI={facil:[.9,.1],normal:[.5,.3],dificil:[.22,.55]};
export const fighter=(k,x)=>({k,x,z:0,hp:200,en:50,cd:{},stun:0,block:false,dodge:0,atk:0,combo:0,ct:0,think:0,dom:0});
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function move(f,dx,dz,dt,s=6){if(f.stun>0||f.block)return;const l=Math.hypot(dx,dz)||1;f.x+=dx/l*s*dt;f.z+=dz/l*s*dt;clamp(f)}
function clamp(f){const r=Math.hypot(f.x,f.z);if(r>18){f.x*=18/r;f.z*=18/r}}
export function hit(a,d,dmg,kb,emit){
 if(d.dodge>0)return false;
 if(d.block){dmg*=.2;kb*=.3;emit('guard',d)}else{d.stun=.35;emit('hit',d)}
 d.hp=Math.max(0,d.hp-dmg);const l=dist(a,d)||1;d.x+=(d.x-a.x)/l*kb;d.z+=(d.z-a.z)/l*kb;clamp(d);a.en=Math.min(100,a.en+6);return true}
export function act(a,d,key,emit){
 if(a.stun>0||a.hp<=0)return false;const K=KITS[a.k];
 if(key==='atk'){if(a.atk>0)return false;a.combo=a.ct>0?a.combo%3+1:1;a.ct=.9;a.atk=a.combo===3?.6:.32;emit('punch',a);
  if(dist(a,d)<2.4)hit(a,d,a.combo===3?11:6,a.combo===3?2:.3,emit);return true}
 if(key==='dodge'){if(a.cd.dodge>0)return false;a.cd.dodge=1.2;a.dodge=.35;const l=dist(a,d)||1;a.x+=-(d.z-a.z)/l*3;a.z+=(d.x-a.x)/l*3;clamp(a);emit('dodge',a);return true}
 if(key==='f'){if(a.en<100||a.dom>0||d.dom>0)return false;a.en=0;a.dom=7;emit('domain',a,d);return true}
 const s=K.skills[key];if(!s)return false;const[,cost,cd,dmg,range,type]=s;
 if(a.en<cost||a.cd[key]>0)return false;a.en-=cost;a.cd[key]=cd;a.atk=.7;emit(type,a,d);
 a.pend={t:type==='beam'?.8:.35,dmg,range,type,n:type==='flurry'?6:1};return true}
export function step(a,d,dt,emit){
 for(const k in a.cd)a.cd[k]-=dt;
 for(const k of['stun','dodge','atk','ct'])a[k]=Math.max(0,a[k]-dt);
 a.en=Math.min(100,a.en+5*dt);const p=a.pend;
 if(p&&(p.t-=dt)<=0){if(dist(a,d)<=p.range){
   if(hit(a,d,p.dmg/(p.type==='flurry'?6:1),p.type==='pull'?0:p.type==='flurry'?.2:3,emit)&&p.type==='pull'){d.x=a.x+(d.x-a.x)*.3;d.z=a.z+(d.z-a.z)*.3}
   emit('impact',d,a)}
  if(--p.n>0)p.t=.12;else a.pend=null}
 if(a.dom>0){a.dom-=dt;const t=KITS[a.k].domain[1];if(t==='stun'&&a.dom>4)d.stun=.1;if(t==='burn'){d.hp=Math.max(0,d.hp-6*dt);if(Math.random()<dt*8)emit('slash',a,d)}}}
export function think(a,d,dt,level,emit){
 const[delay,def]=AI[level],r=dist(a,d);
 if(a.block&&(a.think-=dt)>0)return;a.block=false;
 if(r>2)move(a,d.x-a.x,d.z-a.z,dt,level==='facil'?3:4.5);
 if((a.think-=dt)>0)return;a.think=delay;
 if((d.atk>0||d.pend)&&Math.random()<def){if(Math.random()<.5)a.block=true,a.think=.6;else act(a,d,'dodge',emit);return}
 for(const k of['f','r','e','q']){const s=KITS[a.k].skills[k];if((!s||r<s[4])&&Math.random()<.35&&act(a,d,k,emit))return}
 if(r<2.4)act(a,d,'atk',emit)}
