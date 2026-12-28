import assert from 'assert';import {move,fighter,act,step,think,KITS} from './src/combat.js';
for(const key of['q','e','r']){const a=fighter(0,-5),d=fighter(1,5),ev=[];a.en=100;a.hand={x:-4.5,y:1.4,z:.3};const emit=(t,o)=>ev.push([t,o.x]);
 assert(act(a,d,key,emit));assert(a.en<100&&a.cd[key]>0);assert(!act(a,d,key,emit),'sem repetir');
 let start;for(let i=0;i<320;i++){step(a,d,.02,emit);if(a.shot?.live&&start===undefined)start=a.shot.x}
 assert(Math.abs(start+4.5)<.01,'nasce na mão');assert.equal(ev.filter(e=>e[0]==='hit').length,1);
 assert.equal(d.hp,200-KITS[0].skills[key][3]);const boom=ev.find(e=>e[0]==='boom');assert(boom[1]>0,'impacto no alvo '+boom[1]);
 console.log(key,'ok, impacto x=',boom[1].toFixed(1),'dano',200-d.hp)}
{const n=()=>{},a=fighter(0,-2),d=fighter(1,2);a.en=100;d.en=100;act(a,d,'f',n);assert(a.cine&&!act(d,a,'q',n)&&!act(d,a,'r',n)&&!act(d,a,'jump',n)&&!act(d,a,'atk',n)&&!act(d,a,'dodge',n));const x=d.x;move(d,1,0,.1);assert.equal(d.x,x,'repouso');for(let i=0;i<20;i++){step(a,d,.02,n);step(d,a,.02,n)}assert(d.rest&&a.cine);for(let i=0;i<150;i++)step(a,d,.02,n);assert(a.dom>0);
 const b=fighter(0,-5),c=fighter(1,5),ev=[],e=t=>ev.push(t);c.en=100;b.en=100;act(c,b,'q',e);for(let i=0;i<15;i++)step(c,b,.02,e);act(b,c,'f',e);for(let i=0;i<200;i++){step(c,b,.02,e);step(b,c,.02,e)}assert(ev.includes('cancel')&&!ev.includes('domain')&&!b.dom&&b.hp<200,'cancela')
 const g=fighter(0,0),h=fighter(1,1.5);h.y=4;h.hang=9;act(g,h,'atk',n);for(let i=0;i<20;i++)step(g,h,.02,n);assert.equal(h.hp,200,'alto demais');
 const i=fighter(1,-4),j=fighter(0,4);j.y=4;j.hang=9;i.en=100;act(i,j,'q',n);for(let k=0;k<60;k++)step(i,j,.02,n);assert(j.hp<200,'projétil sobe');
 const l=fighter(1,0),m=fighter(0,9);let top=0;act(l,m,'leap',n);for(let k=0;k<300;k++){step(l,m,.02,n);top=Math.max(top,l.y)}assert(top>4&&l.y===0,'salto '+top);console.log('cena interrompível e altura ok')}
for(const k of[0,1])for(const key of['atk','q','e','r']){const a=fighter(k,0),d=fighter(1-k,2);a.en=100;assert(act(a,d,key,()=>{}));for(let i=0;i<400;i++)step(a,d,.02,()=>{});assert(d.hp<200,k+key)}
for(const l of['facil','normal','dificil']){const a=fighter(0,-5),d=fighter(1,5);for(let i=0;i<1500;i++){think(d,a,.04,l,()=>{});think(a,d,.04,l,()=>{});step(d,a,.04,()=>{});step(a,d,.04,()=>{})}assert(a.hp<200&&d.hp<200,l)}
{const a=fighter(1,-5),d=fighter(0,5),ev=[];a.en=100;a.hand={x:-4.5,y:1.3,z:0};const emit=(t,o)=>ev.push([t,o.x]);assert(act(a,d,'e',emit));let x;for(let i=0;i<320;i++){step(a,d,.02,emit);if(a.shot?.live&&x===undefined)x=a.shot.x}
 assert(Math.abs(x+4.5)<.01);assert.equal(d.hp,182);assert.equal(ev.filter(e=>e[0]==='hit').length,1);assert(ev.find(e=>e[0]==='boom')[1]>3);console.log('brasa ok')}
{const {turn}=await import('./src/facing.js');const f={x:0,z:0,moving:true,atk:0,stun:0,dodge:0},o={x:0,z:5};
 for(const[x,z]of[[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1]]){let r=.1;const first=turn(r,f,o,x,z,.016);assert(Math.abs(first-r)<.7,'suave');for(let i=0;i<90;i++)r=turn(r,f,o,x,z,.016);assert(Math.cos(r-Math.atan2(x,z))>.999)}
 let r=3;for(let i=0;i<90;i++)r=turn(r,{...f,atk:.5},o,1,0,.016);assert(Math.cos(r)>.999,'mira no ataque');console.log('orientação ok')}
{const{VOICE}=await import('./src/combat.js');for(const key of['q','e']){VOICE['0_'+key]=3;for(const hp of[200,30]){const a=fighter(0,-5),d=fighter(1,5);a.en=100;d.hp=hp;act(a,d,key,()=>{});assert.equal(a.shot.voice,hp===30);assert(hp===30?a.shot.t===3:a.shot.t<1)}delete VOICE['0_'+key]}console.log('fala só em vida crítica ok')}
{const{grow,WORLD}=await import('./src/combat.js');const a=fighter(0,-6),d=fighter(1,3),n=()=>{};a.en=100;assert(act(a,d,'t',n));assert(!act(a,d,'q',n));
 const x=d.x;for(let i=0;i<60;i++){a.well.ix=1;a.well.iz=0;step(a,d,.02,n)}assert(a.well.x>-5);for(let i=0;i<100&&a.well;i++){a.well.ix=a.well.iz=0;step(a,d,.02,n)}assert(d.hp<200&&d.hp>175.9,'atrai '+d.hp);
 for(let i=0;i<200;i++)step(a,d,.02,n);assert(!a.well);assert(grow({type:'orb',age:0})<grow({type:'orb',age:.5}));
 const b=fighter(0,0),c=fighter(1,5);act(b,c,'atk',n);for(let i=0;i<20;i++)step(b,c,.02,n);assert.equal(c.hp,200,'longe não acerta');
 WORLD.blocked=(x)=>x>1;const e=fighter(0,0),f=fighter(1,-8);e.ok=[0,0];e.dir={x:1,z:0};act(e,f,'dodge',n);for(let i=0;i<30;i++)step(e,f,.02,n);assert(e.x<=1,'parede');WORLD.blocked=null;{const g=fighter(0,-6),h=fighter(1,3);g.well={x:0,z:0,vx:0,vz:0,ix:0,iz:0,t:1,dealt:0};step(g,h,.1,n);assert(h.x<3&&h.pulled>0,'puxa')}console.log('núcleo, alcance e parede ok')}
for(const moving of[false,true]){const a=fighter(0,-4),d=fighter(1,4),n=()=>{};a.en=100;act(a,d,'t',n);let min=99;for(let i=0;i<80&&a.well;i++){if(moving)think(d,a,.025,'dificil',n);step(a,d,.025,n);step(d,a,.025,n);if(a.well)min=Math.min(min,Math.hypot(d.x-a.well.x,d.z-a.well.z))}assert(min<1.3,'T sem tocar em nada '+min)}console.log('T puxa o Voraz, parado e com IA')
{const run=(a,d,s,f)=>{for(let i=0;i<s/.02;i++){f?.();step(a,d,.02,()=>{})}};
 let a=fighter(1,-4),d=fighter(0,4);a.en=100;act(a,d,'r',()=>{});run(a,d,4.7);assert(Math.abs(d.hp-166)<.1,'lâminas '+d.hp);
 a=fighter(1,-4);d=fighter(0,4);a.en=100;act(a,d,'r',()=>{});run(a,d,1.55);d.z=9;d.x=-9;run(a,d,.6);assert(d.hp===200,'fora da área');
 a=fighter(1,-4);d=fighter(0,4);a.en=100;act(a,d,'e',()=>{});run(a,d,.8);d.z=2.5;run(a,d,1.5);assert.equal(d.hp,191,'explosão em área');
 a=fighter(1,-4);d=fighter(0,4);a.en=100;act(a,d,'f',()=>{});run(a,d,12);assert(d.hp<=164&&d.hp>=140,'forja '+d.hp);assert(!a.final&&a.dom<=0);console.log('poderes do Voraz ok')}
{const n=()=>{},run=(a,d,s)=>{for(let i=0;i<s/.02;i++){step(a,d,.02,n);step(d,a,.02,n)}};let a=fighter(0,-4),d=fighter(1,4);a.en=d.en=100;act(a,d,'f',n);run(a,d,3);assert(d.qte);d.hp=150;a.hp=120;assert(act(d,a,'f',n));assert(a.dom===0&&d.cine,'disputa');
 a=fighter(0,-4);d=fighter(1,4);a.en=100;act(a,d,'f',n);run(a,d,3);act(d,a,'qte:x',n);assert.equal(d.qte.i,0);for(const c of d.qte.s)act(d,a,'qte:'+c,n);assert(a.dom===0&&!d.qte,'quebra');
 a=fighter(0,0);d=fighter(1,1.5);assert(!act(a,d,'h',n));a.hp=30;assert(act(a,d,'h',n));run(a,d,5);assert.equal(a.heal.p,0);for(let i=0;i<9&&a.heal;i++){d.x=a.x;d.z=a.z+1.5;act(a,d,'atk',n);run(a,d,.9)}assert(!a.heal&&a.hp===90&&a.healCd>0,'cura '+a.hp);console.log('disputa, quebra e recuperação ok')}
for(const[k,key,dmg]of[[0,'e',18],[0,'r',48],[1,'e',18]]){const a=fighter(k,-6),d=fighter(1-k,0),ev=[],e=t=>ev.push(t);a.en=100;act(a,d,key,e);for(let i=0;i<250;i++){step(a,d,.02,e);step(d,a,.02,e)}assert(d.x>3,'arrasta '+k+key+' '+d.x);assert.equal(d.hp,200-dmg);assert.equal(ev.filter(t=>t==='hit').length,1);assert(ev.indexOf('grab')<ev.indexOf('boom')&&!a.shot&&d.stun===0)}
{const a=fighter(1,-6),d=fighter(0,0);a.en=100;act(a,d,'q',()=>{});for(let i=0;i<100;i++)step(a,d,.02,()=>{});assert(d.x<2.5,'Foice não arrasta');
 const g=fighter(0,0),h=fighter(1,1.2);g.y=3;g.hang=1;h.y=1.5;h.hang=1;act(g,h,'atk',()=>{});let low=0;for(let i=0;i<25;i++){step(g,h,.02,()=>{});step(h,g,.02,()=>{});low=Math.min(low,h.vy)}assert(h.hp<200&&low<-8,'derruba');console.log('arrasto e golpe de cima ok')}
{const{CINE}=await import('./src/combat.js');assert.deepEqual(CINE,[{r:1.5,f:2},{r:1.5,f:2.5}]);
 const v=fighter(1,0),k=fighter(0,1.2);v.en=100;act(v,k,'f',()=>{});assert(k.x===1.2&&k.rest&&k.hp===200);for(let i=0;i<200;i++){step(v,k,.02,()=>{});step(k,v,.02,()=>{})}assert(!k.rest,'recupera');console.log('cenas curtas ok')}
{const a=fighter(0,-8),d=fighter(1,8),n=()=>{};a.inp={fly:true,up:0};a.ai=true;for(let i=0;i<50;i++)step(a,d,.02,n);const x=a.x;for(let i=0;i<50;i++){move(a,1,0,.02);step(a,d,.02,n)}assert(a.x-x>7&&a.blink.n>4,'impulsos '+(a.x-x));a.hopT=0;a.foe={x:a.x+1.3,y:a.y,z:a.z};move(a,1,0,.02);assert(a.x<a.foe.x-1,'não atravessa');a.hopT=0;a.foe=null;a.x=17.8;move(a,1,0,.02);assert(a.x<=18,'limite');assert(a.flyT>1.9);a.inp.fly=false;step(a,d,.02,n);assert.equal(a.flyT,0);
 const v=fighter(1,0);v.y=2;v.inp={fly:true};for(let i=0;i<50;i++){move(v,1,0,.02);step(v,d,.02,n)}assert(v.x<6.5,'Voraz igual');console.log('voo do Kael ok')}
{const n=()=>{},a=fighter(0,-6),d=fighter(1,6);a.y=2;a.hang=9;a.foe={x:6,y:2,z:0};move(a,1,0,.1);assert.equal(a.x,-6,'parado no ar');a.tp={x:6,z:0};assert(!act(a,d,'tp',n),'no adversário');a.tp={x:19,z:0};assert(!act(a,d,'tp',n),'fora');a.tp={x:-2,z:3};assert(act(a,d,'tp',n)&&a.x===-2&&a.z===3&&a.blink.n===1,'destino exato');a.y=0;a.cd.tp=0;a.tp={x:0,z:0};assert(!act(a,d,'tp',n),'no chão');
 for(const k of[0,1]){const u=fighter(k,-4),v=fighter(1-k,4);u.en=100;act(u,v,'r',n);let down=0,max=0;for(let i=0;i<400;i++){step(u,v,.02,n);step(v,u,.02,n);down=Math.max(down,v.down||0);max=Math.max(max,u.down||0)}assert(down>1.9&&!max&&v.down===0&&v.stun===0,'queda '+k)}
 const u=fighter(0,-4),v=fighter(1,4);u.en=100;act(u,v,'r',n);for(let i=0;i<400;i++){v.dodge=1;step(u,v,.02,n)}assert(!v.down,'erro não derruba');console.log('destino no ar e queda ok')}
{const n=()=>{};const run=(a,d,secs,each)=>{for(let i=0;i<secs/.02;i++){step(a,d,.02,n);step(d,a,.02,n);each?.()}};
 for(const[k,key]of[[0,'r'],[1,'e']]){const a=fighter(k,-6),d=fighter(1-k,0);a.en=100;act(a,d,key,n);let dragged=false,fell=false;
  run(a,d,8,()=>{if(a.shot?.drag){dragged=true;assert(!d.down,'queda durante o arrasto '+key)}if(d.down>0){assert(dragged&&!a.shot?.drag&&d.y===0);fell=true;if(d.down>.1)assert(!act(d,a,'atk',n),'sem controle caído')}});
  assert(fell&&!d.down&&!d.downQ&&d.stun===0&&act(d,a,'atk',n),'recupera '+key)}
 for(const why of['erro','bloqueio']){const a=fighter(1,-6),d=fighter(0,0);a.en=100;act(a,d,'e',n);run(a,d,5,()=>{if(why==='erro')d.dodge=1;else d.block=true;assert(!d.down&&!d.downQ,why)})}
 {const a=fighter(1,-6),d=fighter(0,0);a.en=100;d.y=3;d.hang=3;act(a,d,'e',n);let fell=false;run(a,d,8,()=>{if(d.down>0){fell=true;assert.equal(d.y,0,'cai só no chão')}});assert(fell,'queda após arrasto no ar')}
 console.log('arrasto e queda (R Kael, E Voraz, erro, bloqueio, ar) ok')}
console.log('dois lutadores e IA ok')
