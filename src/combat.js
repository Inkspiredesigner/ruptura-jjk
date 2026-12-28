export const KITS=[
 {name:'Kael',color:0x2f7bff,skills:{t:['Núcleo errante',35,16,24,14,'well'],q:['Poço',20,4,14,14,'orb'],e:['Estouro',30,6,18,12,'nova'],r:['Lança prisma',60,14,48,30,'lance']},domain:['Observatório de vidro','stun'],extra:true},
 {name:'Voraz',color:0xffa21f,skills:{q:['Foice',18,3,12,14,'reap'],e:['Brasa',30,7,18,12,'ember'],r:['Mil lâminas',60,14,34,9,'storm']},domain:['Forja eclipse','burn']}];
// projéteis: carga (s), velocidade, raio de acerto, empurrão
export const SHOT={orb:[.7,7,.9,0],nova:[.9,17,.9,4.5],ember:[.75,15,1,4],reap:[.22,38,1,1.5],lance:[1.7,22,1.6,5]};
// duração (s) das falas carregadas, por tecla, do primeiro lutador
export const VOICE={};
export const CRITICAL_HP=.2; // fração de vida do adversário que libera as falas de Q e E
// duração das cenas por lutador [Kael, Voraz]
export const CINE=[{r:1.5,f:2},{r:1.5,f:2.5}];
// o Voraz afasta quem estiver colado ao começar a cena (sem dano e sem invulnerabilidade)
export const REPEL=[{r:0,f:0},{r:0,f:0}]; // sem efeito: o adversário já fica em repouso
function away(a,d,n){const l=dist(a,d)||1,x=l>.01?(d.x-a.x)/l:1,z=(d.z-a.z)/l;d.x+=x*n;d.z+=z*n;clamp(d)}
function startCine(a,d,key,extra,emit){const t=CINE[a.k][key];d.rest=true;d.swing=d.dash=null;d.buf=0;d.block=false;if(d.mv)d.mv.x=d.mv.z=0;a.cine={key,t,dur:t,...extra};if(REPEL[a.k][key]&&dist(a,d)<2.6)away(a,d,REPEL[a.k][key]);emit('cine',a,d)}
// duração (s) e velocidade do arrasto
export const DRAG={nova:[.45,13],lance:[.6,16],ember:[.45,12]};
export const TP_RANGE=10,DOWN=2;
export const aloft=f=>f.y>.4;
export function canTp(a,x,z){const free=(x,z)=>Math.hypot(x,z)<=18&&!WORLD.blocked?.(x,z),o=a.foe,l=Math.hypot(x-a.x,z-a.z);
 if(!(l<=TP_RANGE+.01)||o&&Math.abs(o.y-a.y)<1.8&&Math.hypot(x-o.x,z-o.z)<1.2)return false;
 for(const[i,j]of[[0,0],[.4,0],[-.4,0],[0,.4],[0,-.4]])if(!free(x+i,z+j))return false;
 for(let k=.25;k<l;k+=.25)if(!free(a.x+(x-a.x)*k/l,a.z+(z-a.z)*k/l))return false;return true}
export const WORLD={blocked:null};
export const grow=s=>s.type==='lance'?1:Math.min(1,(s.age||0)/.7);
export const AI={facil:[.9,.1],normal:[.5,.3],dificil:[.22,.55]};
export const fighter=(k,x)=>({k,x,z:0,y:0,vy:0,hp:200,en:50,cd:{},stun:0,block:false,dodge:0,atk:0,combo:0,ct:0,think:0,dom:0});
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const dy=(a,b)=>Math.abs((a.y||0)-(b.y||0));
export function move(f,dx,dz,dt,s=6){if(f.rest||f.cine||f.stun>0||f.block||f.pulled>0||f.well)return;if(aloft(f)){if(!f.ai)return; // no ar o jogador escolhe o destino
  f.go=true;if(f.mv)f.mv.x=f.mv.z=0;if(f.hopT>0)return;f.hopT=.16;
  const l=Math.hypot(dx,dz)||1,o=f.foe,from={x:f.x,y:f.y,z:f.z};
  for(let i=0;i<6;i++){const x=f.x+dx/l*.25,z=f.z+dz/l*.25;if(Math.hypot(x,z)>18||WORLD.blocked?.(x,z)||o&&Math.abs(o.y-f.y)<1.4&&Math.hypot(x-o.x,z-o.z)<1.1&&Math.hypot(x-o.x,z-o.z)<Math.hypot(f.x-o.x,f.z-o.z))break;f.x=x;f.z=z}
  f.blink={...from,n:(f.blink?.n||0)+1};clamp(f);return}const l=Math.hypot(dx,dz)||1,v=f.mv??={x:0,z:0},m=1-Math.exp(-14*dt);v.x+=(dx/l*s-v.x)*m;v.z+=(dz/l*s-v.z)*m;f.x+=v.x*dt;f.z+=v.z*dt;f.go=true;clamp(f)}
export function clamp(f){const r=Math.hypot(f.x,f.z);if(r>18){f.x*=18/r;f.z*=18/r}
 if(WORLD.blocked?.(f.x,f.z)&&f.ok){f.x=f.ok[0];f.z=f.ok[1]}else f.ok=[f.x,f.z]}
function cancel(d,emit){if(d.cine){d.cine=null;d.atk=0;d.cast=null;emit('cancel',d)}}
function air(a,dt){a.y??=0;a.vy??=0;const i=a.inp;
 if(a.k===0&&i?.fly&&a.stun<=0&&!a.cine){const to=a.rest?0:(i.up||0)*10||(a.y<1.5?4:0);a.vy+=(to-a.vy)*Math.min(1,dt*9);a.flyT=(a.flyT||0)+dt}
 else if((a.flyT=0),a.hang>0){a.hang-=dt;a.vy*=Math.exp(-9*dt)}else if(a.y>0||a.vy>0)a.vy-=18*dt;
 if(a.leap&&a.vy<=0){a.leap=false;a.hang=1.4}
 a.y=Math.min(9,a.y+a.vy*dt);if(a.y<=0){a.y=0;a.vy=0;a.hang=0;a.leap=false;a.high=false}}
export function hit(a,d,dmg,kb,emit){
 if(d.dodge>.1)return false;
 cancel(d,emit);
 if(d.block){dmg*=.2;kb*=.3;emit('guard',d)}else{d.stun=.35;emit('hit',d)}
 d.hp=Math.max(0,d.hp-dmg);const l=dist(a,d)||1;d.x+=(d.x-a.x)/l*kb;d.z+=(d.z-a.z)/l*kb;clamp(d);a.en=Math.min(100,a.en+6);return true}
export function act(a,d,key,emit){
 if(a.cine||d.cine&&!key.startsWith('qte:'))return false;
 if(key==='jump'){if(a.y>.05||a.stun>0||a.hp<=0)return false;a.vy=7.5;return true}
 if(key==='leap'){if(a.k!==1||a.y>.05||a.stun>0||a.cd.leap>0)return false;a.cd.leap=5;a.vy=13;a.leap=true;a.high=true;emit('leap',a);return true}
 if(key.startsWith('qte:')){a.inp={fly:d.y>1.5,up:Math.sign(d.y-a.y)};if(a.k===1&&d.y>a.y+1.6&&Math.random()<dt*3)act(a,d,'leap',emit);else if(d.y>a.y+.8&&Math.random()<dt*3)act(a,d,'jump',emit);
 const q=a.qte;if(!q)return false;if(q.s[q.i]===key[4])q.i++;else{q.i=Math.max(0,q.i-2);q.t-=.6;q.miss=(q.miss||0)+1}
  if(q.i>=q.s.length){a.qte=null;a.stun=0;d.dom=0;emit('broke',a,d)}return true}
 if(key==='h'){if(a.hp<=0||a.heal||a.healCd>0||a.hp>200*CRITICAL_HP)return false;a.heal={p:0};emit('heal',a,d);return true}
 if(key==='f'&&d.dom>0){if(a.en<100||a.hp<=0)return false;a.en=0;const win=a.hp>d.hp;emit('clash',win?a:d,win?d:a);
  if(win){d.dom=0;a.qte=null;a.stun=0;a.shot=null;a.cast='f';startCine(a,d,'f',{},emit)}return true}
 if(key==='tp'){const t=a.tp;if(!t||!aloft(a)||a.stun>0||a.pulled>0||a.hp<=0||a.well||a.cd.tp>0||!canTp(a,t.x,t.z))return false;a.cd.tp=.3;a.blink={x:a.x,y:a.y,z:a.z,n:(a.blink?.n||0)+1};a.x=t.x;a.z=t.z;a.ok=[a.x,a.z];a.dash=null;if(a.mv)a.mv.x=a.mv.z=0;return true}
 if(a.well){if(key!=='t')return false;a.well.t=0;return true}
 if(a.stun>0||a.hp<=0||a.shot||a.pulled>0&&key!=='atk')return false;const K=KITS[a.k];
 if(key==='atk'){if(a.atk>0){a.buf=.25;return false}a.combo=a.ct>0?a.combo%5+1:1;a.ct=.9;a.slam=a.y>.3&&a.y-d.y>.6;a.cast=null;a.atk=[.32,.46,.66,.55,.7][a.combo-1];emit('punch',a);
  a.swing={t:[.1,.18,.28,.24,.3][a.combo-1],dmg:[6,6,8,8,11][a.combo-1],kb:[.25,.3,.6,.5,2][a.combo-1]};return true}
 if(key==='dodge'){if(a.cd.dodge>0)return false;a.cd.dodge=1.2;a.dodge=.35;a.atk=0;a.swing=null;a.buf=0;const l=dist(a,d)||1,v=a.dir||{x:-(d.z-a.z)/l,z:(d.x-a.x)/l};a.dash={x:v.x*14,z:v.z*14,t:.25};emit('dodge',a);return true}
 if(key==='f'){if(a.en<100||a.dom>0)return false;a.en=0;a.cast='f';startCine(a,d,'f',{},emit);return true}
 const s=K.skills[key];if(!s)return false;const[,cost,cd,dmg,range,type]=s;
 if(a.en<cost||a.cd[key]>0)return false;a.en-=cost;a.cd[key]=cd;a.cast=key;
 if(key==='r'){startCine(a,d,'r',{type,dmg},emit);return true}
 if(type==='well'){const l=dist(a,d)||1;a.cast='q';a.well={x:a.x+(d.x-a.x)/l,z:a.z+(d.z-a.z)/l,vx:0,vz:0,ix:(d.x-a.x)/l,iz:(d.z-a.z)/l,auto:true,t:5,dealt:0};a.atk=.3;emit('well',a,d);return true}
 if(SHOT[type]){const line=(key==='q'||key==='e')&&d.hp<=200*CRITICAL_HP?VOICE[a.k+'_'+key]||0:0,t=Math.max(SHOT[type][0],line);a.shot={id:a.sid=(a.sid||0)+1,type,dmg,t,dur:t,key,voice:line>0,live:false,life:2};a.atk=t+.2;emit('cast',a,d);return true}
 if(type==='storm'){a.storm={k:1,x:d.x,z:d.z,wait:.45,t:0,n:8,dmg:dmg/8};a.atk=.6;emit('storm',a.storm,d);return true}
 a.atk=.7;emit(type,a,d);
 a.pend={t:type==='beam'?.8:.35,dmg,range,type,n:type==='flurry'?6:1};return true}
function control(a,d,dt,emit){const w=a.well;if(!w)return;a.atk=.3;
 if(a.stun<=0){const k=1-Math.exp(-6*dt);w.vx+=(w.ix*8-w.vx)*k;w.vz+=(w.iz*8-w.vz)*k}
 const nx=w.x+w.vx*dt,nz=w.z+w.vz*dt;
 if(Math.hypot(nx,nz)<18&&Math.hypot(nx-a.x,nz-a.z)<14&&!WORLD.blocked?.(nx,nz)){w.x=nx;w.z=nz}else w.vx=w.vz=0;
 w.y=Math.max(.6,Math.min(9,(w.y??(a.y||0)+1.2)+(a.inp?.up||0)*6*dt));const r=Math.hypot(d.x-w.x,d.z-w.z,(d.y||0)+1.1-w.y);
 if(r<9&&d.dodge<=.1){d.pulled=.15;d.block=false;d.dash=null;const v=Math.min(r,(6.5+9*(1-r/9))*dt)/(r||1);d.x+=(w.x-d.x)*v;d.z+=(w.z-d.z)*v;d.y=Math.max(0,d.y+(w.y-1.1-d.y)*v);d.vy=0;clamp(d);
  if(r<1.3&&w.dealt<24){const n=Math.min(12*dt,24-w.dealt);w.dealt+=n;cancel(d,emit);d.hp=Math.max(0,d.hp-n);emit('absorb',d,a)}}
 if((w.t-=dt)<=0){a.well=null;a.atk=0;emit('wellEnd',{k:a.k,x:w.x,z:w.z},d)}}
function powers(a,d,dt,emit){
 const s=a.storm;if(s&&(s.wait-=dt)<=0){const m=Math.min(1,dt*1.5);s.x+=(d.x-s.x)*m;s.z+=(d.z-s.z)*m;s.y=(s.y??d.y)+(d.y-(s.y??d.y))*m;
  if((s.t-=dt)<=0){s.t=.11;s.n--;emit('cut',{k:1,x:s.x,z:s.z,n:s.n},d);
   if(Math.hypot(d.x-s.x,d.z-s.z)<3&&Math.abs(d.y-s.y)<2.2&&hit({x:s.x-.01,z:s.z,en:0},d,s.dmg,.05,emit)){if(!d.block)s.hit=true;if(s.n>0)d.stun=Math.min(d.stun,.08)}
   if(s.n<=0){if(s.hit&&!(d.down>0))d.down=DOWN;a.storm=null}}}
 if(a.k&&a.dom>0){const en=a.en,cutd=(n,kind)=>{if(hit(a,d,n,0,emit))d.stun=Math.min(d.stun,.06);a.en=en;emit(kind,a,d)};
  if(a.dom<=.8){if(!a.final){a.final=true;cutd(10,'finale')}}else if((a.next=(a.next??.5)-dt)<=0){a.next=.35;cutd(2.4,'rain')}}
 else{a.next=.5;a.final=false}}
function splash(s,d,x,z,emit){if(s.type==='ember'&&Math.hypot(d.x-x,d.z-z,(d.y||0)+1.1-s.y)<3.5)hit({x,z:z-.01,en:0},d,s.dmg/2,2,emit)}
function fly(a,d,dt,emit){const s=a.shot;if(!s)return;const[,v,rad,kb]=SHOT[s.type];
 if(!s.live){if((s.t-=dt)>0)return;const l=dist(a,d)||1,h=a.hand||{x:a.x+(d.x-a.x)/l*.6,y:1.3+(a.y||0),z:a.z+(d.z-a.z)/l*.6},m=Math.hypot(d.x-h.x,d.z-h.z)||1;
  Object.assign(s,{vy:((d.y||0)+1.15-h.y)/(m/v),reach:m,gone:0,age:0,live:true,x:h.x,y:h.y,z:h.z,vx:(d.x-h.x)/m,vz:(d.z-h.z)/m});emit('launch',a,d);return}
 s.age+=dt;const px=s.x,pz=s.z;
 const g=s.drag;if(g){s.x+=s.vx*g.v*dt;s.z+=s.vz*g.v*dt;d.x=s.x;d.z=s.z;d.y=Math.max(0,s.y-1.1);d.vy=0;d.hang=.1;d.stun=.3;d.pulled=.15;d.dash=d.swing=null;if(d.mv)d.mv.x=d.mv.z=0;clamp(d);
  if((g.t-=dt)<=0||Math.hypot(s.x,s.z)>17.8||Math.hypot(d.x-s.x,d.z-s.z)>.5){d.stun=.45;if(s.type!=='nova'&&d.hp>0)d.downQ=true;d.x+=s.vx*.6;d.z+=s.vz*.6;clamp(d);emit('boom',{k:a.k,x:d.x,y:s.y,z:d.z,type:s.type},d);a.shot=null}return}s.x+=s.vx*v*dt;s.z+=s.vz*v*dt;s.y+=s.vy*dt;
 const sx=s.x-px,sz=s.z-pz,k=Math.max(0,Math.min(1,((d.x-px)*sx+(d.z-pz)*sz)/(sx*sx+sz*sz||1))),cx=px+sx*k,cz=pz+sz*k,gap=Math.hypot(d.x-cx,d.z-cz);
 const high=Math.abs(s.y-(d.y||0)-1.1);
 if(s.type==='orb'){if(Math.hypot(gap,high)<7&&gap<7&&gap>.1&&d.dodge<=0){const m=Math.min(gap,(3+11*(1-gap/7))*(d.block?.4:1)*dt)/gap;d.x+=(s.x-d.x)*m;d.z+=(s.z-d.z)*m;d.pulled=.1;d.y=Math.max(0,(d.y||0)+(s.y-1.1-(d.y||0))*m);clamp(d)}
  const o=d.shot;if(o?.live){const r=Math.hypot(o.x-s.x,o.z-s.z);if(r<1)d.shot=null;else if(r<6){o.x+=(s.x-o.x)/r*14*dt;o.z+=(s.z-o.z)/r*14*dt}}}
 if(high<1+rad*.6&&gap<(s.type==='lance'?rad:rad*(.3+.9*grow(s)))&&hit({x:px-s.vx,z:pz-s.vz,en:0},d,s.dmg,DRAG[s.type]&&!d.block?0:kb,emit)){a.en=Math.min(100,a.en+6);
  if(DRAG[s.type]&&!d.block){const[t,v]=DRAG[s.type];s.drag={t,v};if(s.type!=='nova'){d.down=0;d.downQ=false}s.x=d.x;s.z=d.z;emit('grab',d,a);return}
  if(s.type==='orb'&&!d.block){d.x+=(a.x-d.x)*.35;d.z+=(a.z-d.z)*.35}
  emit('boom',{k:a.k,x:cx,y:s.y,z:cz,type:s.type},d);a.shot=null;return}
 s.gone+=v*dt;
 if((s.life-=dt)<=0||s.type==='ember'&&s.gone>=s.reach+.4||s.y<.05||Math.hypot(s.x,s.z)>19||WORLD.blocked?.(s.x,s.z)){splash(s,d,s.x,s.z,emit);emit('boom',{k:a.k,x:s.x,y:s.y,z:s.z,type:s.type},d);a.shot=null}}
// o golpe só é executado quando a cena termina
function unleash(a,d,emit){const c=a.cine;a.cine=null;a.atk=.25;
 if(c.key==='f'){a.dom=KITS[a.k].domain[1]==='stun'?9:7;if(!a.k)d.qte={s:Array.from({length:11},()=>'WASDJK'[Math.random()*6|0]).join(''),i:0,t:7.5,ai:1};emit('domain',a,d)}
 else if(c.type==='lance')a.shot={id:a.sid=(a.sid||0)+1,type:'lance',dmg:c.dmg,t:0,dur:.01,key:'r',live:false,life:2};
 else{a.storm={k:1,x:d.x,z:d.z,wait:.45,t:0,n:8,dmg:c.dmg/8};emit('storm',a.storm,d)}}
export function step(a,d,dt,emit){if(a.cine){a.block=false;if((a.cine.t-=dt)<=0)unleash(a,d,emit)}if(a.downQ){if(a.y>0){a.stun=Math.max(a.stun,.2);a.hang=0;a.leap=false}else{a.downQ=false;a.down=DOWN}}if(a.down>0){a.down=Math.max(0,a.down-dt);a.stun=Math.max(a.stun,a.down);a.swing=null;a.buf=0;a.atk=0;a.cast=null;a.dodge=0;a.dash=null;if(a.shot&&!a.shot.live)a.shot=null}a.hopT=Math.max(0,(a.hopT||0)-dt);a.foe={x:d.x,y:d.y||0,z:d.z};a.rest=!!d.cine;if(a.rest){a.block=false;a.swing=null;a.buf=0;if(a.well)a.well.ix=a.well.iz=0}air(a,dt);a.healCd=Math.max(0,(a.healCd||0)-dt);if(a.qte&&((a.qte.t-=dt)<=0||d.dom<=0))a.qte=null;const v=a.mv;if(v&&!a.go){if(a.stun>0||a.block||a.dodge>0||a.well||a.pulled>0)v.x=v.z=0;else{const m=Math.exp(-16*dt);v.x*=m;v.z*=m;a.x+=v.x*dt;a.z+=v.z*dt;clamp(a)}}a.go=false;control(a,d,dt,emit);fly(a,d,dt,emit);powers(a,d,dt,emit);a.pulled=Math.max(0,(a.pulled||0)-dt);
 if(a.dash){a.x+=a.dash.x*dt;a.z+=a.dash.z*dt;clamp(a);if((a.dash.t-=dt)<=0)a.dash=null}
 const sw=a.swing;if(sw){const r=dist(a,d);if(r>1.1&&r<3&&a.stun<=0&&!(a.pulled>0)){const m=Math.min(r-1.1,11*dt);a.x+=(d.x-a.x)/r*m;a.z+=(d.z-a.z)/r*m;clamp(a)}
  if(a.y>0){a.hang=Math.max(a.hang||0,.12);if(dy(a,d)<2.5&&r<3)a.y+=(d.y+(a.slam?.7:0)-a.y)*Math.min(1,dt*8)}
  if(a.stun>0)a.swing=null;else if((sw.t-=dt)<=0){a.swing=null;if(dist(a,d)<=2.1&&(a.slam?a.y-d.y<=2.4&&d.y-a.y<=.5:dy(a,d)<=1.3)&&hit(a,d,sw.dmg,sw.kb,emit)&&(a.slam&&!d.block?(d.vy=-13,d.hang=0):d.y>.3&&(d.vy=0,d.hang=.3),a.heal)&&(a.heal.p+=d.block?.07:.17)>=.999){a.heal=null;a.healCd=45;a.hp=Math.min(200,a.hp+60);emit('healed',a,d)}}}
 const gap=dist(a,d);if(dy(a,d)<1.4&&gap<1&&gap>.01){const k=(1-gap)/2/gap,x=(a.x-d.x)*k,z=(a.z-d.z)*k;a.x+=x;a.z+=z;d.x-=x;d.z-=z;clamp(a);clamp(d)}
 if(a.buf>0){a.buf-=dt;if(a.atk<=0&&act(a,d,'atk',emit))a.buf=0}
 if(a.shot||a.seq)a.block=false;
 for(const k in a.cd)a.cd[k]-=dt;
 for(const k of['stun','dodge','atk','ct'])a[k]=Math.max(0,a[k]-dt);
 a.en=Math.min(100,a.en+5*dt);const p=a.pend;
 if(p&&(p.t-=dt)<=0){if(dist(a,d)<=p.range){
   if(hit(a,d,p.dmg/(p.type==='flurry'?6:1),p.type==='pull'?0:p.type==='flurry'?.2:3,emit)&&p.type==='pull'){d.x=a.x+(d.x-a.x)*.3;d.z=a.z+(d.z-a.z)*.3}
   emit('impact',d,a)}
  if(--p.n>0)p.t=.12;else a.pend=null}
 if(a.dom>0){a.dom-=dt;const t=KITS[a.k].domain[1];if(t==='stun')d.stun=Math.max(d.stun,.1);}}
export function think(a,d,dt,level,emit){a.ai=true;if(a.cine||d.cine)return;
 
 const q=a.qte;if(q&&(q.ai-=dt)<=0){q.ai={facil:1.2,normal:.8,dificil:.6}[level];act(a,d,'qte:'+(Math.random()<.93?q.s[q.i]:'x'),emit)}
 if(d.dom>0&&a.en>=100&&a.hp>d.hp)act(a,d,'f',emit);act(a,d,'h',emit);
 const[delay,def]=AI[level],r=dist(a,d);
 const e=d.storm;if(e&&Math.hypot(a.x-e.x,a.z-e.z)<2.6&&Math.random()<def*dt*5)act(a,d,'dodge',emit);
 if(a.block&&(a.think-=dt)>0)return;a.block=false;
 if(r>1.8)move(a,d.x-a.x,d.z-a.z,dt,level==='facil'?3:4.5);
 if((a.think-=dt)>0)return;a.think=delay;
 if((d.atk>0||d.pend||d.shot)&&Math.random()<def){if(Math.random()<.5)a.block=true,a.think=.6;else act(a,d,'dodge',emit);return}
 const safe=d.stun>.3||r>7;
 for(const k of['f','r','e','q']){if((k==='f'||k==='r')&&!safe)continue;const s=KITS[a.k].skills[k];if((!s||r<s[4])&&Math.random()<.35&&act(a,d,k,emit))return}
 if(r<2.1)act(a,d,'atk',emit)}
