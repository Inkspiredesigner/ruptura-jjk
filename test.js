import assert from 'assert';import {fighter,act,step,think,KITS} from './src/combat.js';
for(const key of['q','e','r']){const a=fighter(0,-5),d=fighter(1,5),ev=[];a.en=100;a.hand={x:-4.5,y:1.4,z:.3};const emit=(t,o)=>ev.push([t,o.x]);
 assert(act(a,d,key,emit));assert(a.en<100&&a.cd[key]>0);assert(!act(a,d,key,emit),'sem repetir');
 let start;for(let i=0;i<200;i++){step(a,d,.02,emit);if(a.shot?.live&&start===undefined)start=a.shot.x}
 assert(Math.abs(start+4.5)<.01,'nasce na mão');assert.equal(ev.filter(e=>e[0]==='hit').length,1);
 assert.equal(d.hp,200-KITS[0].skills[key][3]);const boom=ev.find(e=>e[0]==='boom');assert(boom[1]>0,'impacto no alvo '+boom[1]);
 console.log(key,'ok, impacto x=',boom[1].toFixed(1),'dano',200-d.hp)}
{const a=fighter(0,-2),d=fighter(1,2);a.en=100;act(a,d,'f',()=>{});assert(a.seq&&!a.dom&&!act(a,d,'dodge',()=>{}));for(let i=0;i<76;i++)step(a,d,.02,()=>{});assert(a.dom>0);for(let i=0;i<150;i++){step(a,d,.02,()=>{});assert(d.stun>0)}console.log('f ok')}
for(const k of[0,1])for(const key of['atk','q','e','r']){const a=fighter(k,0),d=fighter(1-k,2);a.en=100;assert(act(a,d,key,()=>{}));for(let i=0;i<200;i++)step(a,d,.02,()=>{});assert(d.hp<200,k+key)}
for(const l of['facil','normal','dificil']){const a=fighter(0,-5),d=fighter(1,5);for(let i=0;i<1500;i++){think(d,a,.04,l,()=>{});think(a,d,.04,l,()=>{});step(d,a,.04,()=>{});step(a,d,.04,()=>{})}assert(a.hp<200&&d.hp<200,l)}
{const a=fighter(1,-5),d=fighter(0,5),ev=[];a.en=100;a.hand={x:-4.5,y:1.3,z:0};const emit=(t,o)=>ev.push([t,o.x]);assert(act(a,d,'e',emit));let x;for(let i=0;i<200;i++){step(a,d,.02,emit);if(a.shot?.live&&x===undefined)x=a.shot.x}
 assert(Math.abs(x+4.5)<.01);assert.equal(d.hp,182);assert.equal(ev.filter(e=>e[0]==='hit').length,1);assert(ev.find(e=>e[0]==='boom')[1]>3);console.log('brasa ok')}
{const {turn}=await import('./src/facing.js');const f={x:0,z:0,moving:true,atk:0,stun:0,dodge:0},o={x:0,z:5};
 for(const[x,z]of[[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,-1]]){let r=.1;const first=turn(r,f,o,x,z,.016);assert(Math.abs(first-r)<.7,'suave');for(let i=0;i<90;i++)r=turn(r,f,o,x,z,.016);assert(Math.cos(r-Math.atan2(x,z))>.999)}
 let r=3;for(let i=0;i<90;i++)r=turn(r,{...f,atk:.5},o,1,0,.016);assert(Math.cos(r)>.999,'mira no ataque');console.log('orientação ok')}
{const{VOICE}=await import('./src/combat.js');for(const key of['q','e','r','f']){VOICE[key]=3;const a=fighter(0,-5),d=fighter(1,5);a.en=100;let t=0,at;const emit=x=>{if(x==='launch'||x==='domain')at=t};
  assert(act(a,d,key,emit));for(let i=0;i<200;i++){t+=.02;step(a,d,.02,emit)}assert(Math.abs(at-3)<.05,key+' '+at);delete VOICE[key]}console.log('sincronia ok')}
{const{grow,WORLD}=await import('./src/combat.js');const a=fighter(0,-6),d=fighter(1,3),n=()=>{};a.en=100;assert(act(a,d,'t',n));assert(!act(a,d,'q',n));
 const x=d.x;for(let i=0;i<60;i++){a.well.ix=1;a.well.iz=0;step(a,d,.02,n)}assert(a.well.x>-5);for(let i=0;i<100&&a.well;i++){a.well.ix=a.well.iz=0;step(a,d,.02,n)}assert(d.hp<200&&d.hp>175.9,'atrai '+d.hp);
 for(let i=0;i<200;i++)step(a,d,.02,n);assert(!a.well);assert(grow({type:'orb',age:0})<grow({type:'orb',age:.5}));
 const b=fighter(0,0),c=fighter(1,5);act(b,c,'atk',n);for(let i=0;i<20;i++)step(b,c,.02,n);assert.equal(c.hp,200,'longe não acerta');
 WORLD.blocked=(x)=>x>1;const e=fighter(0,0),f=fighter(1,-8);e.ok=[0,0];e.dir={x:1,z:0};act(e,f,'dodge',n);for(let i=0;i<30;i++)step(e,f,.02,n);assert(e.x<=1,'parede');WORLD.blocked=null;{const g=fighter(0,-6),h=fighter(1,3);g.well={x:0,z:0,vx:0,vz:0,ix:0,iz:0,t:1,dealt:0};step(g,h,.1,n);assert(h.x<3&&h.pulled>0,'puxa')}console.log('núcleo, alcance e parede ok')}
for(const moving of[false,true]){const a=fighter(0,-4),d=fighter(1,4),n=()=>{};a.en=100;act(a,d,'t',n);let min=99;for(let i=0;i<80&&a.well;i++){if(moving)think(d,a,.025,'dificil',n);step(a,d,.025,n);step(d,a,.025,n);if(a.well)min=Math.min(min,Math.hypot(d.x-a.well.x,d.z-a.well.z))}assert(min<1.3,'T sem tocar em nada '+min)}console.log('T puxa o Voraz, parado e com IA')
{const run=(a,d,s,f)=>{for(let i=0;i<s/.02;i++){f?.();step(a,d,.02,()=>{})}};
 let a=fighter(1,-4),d=fighter(0,4);a.en=100;act(a,d,'r',()=>{});run(a,d,2.5);assert(Math.abs(d.hp-166)<.1,'lâminas '+d.hp);
 a=fighter(1,-4);d=fighter(0,4);a.en=100;act(a,d,'r',()=>{});d.z=9;d.x=-9;run(a,d,.6);assert(d.hp===200,'fora da área');
 a=fighter(1,-4);d=fighter(0,4);a.en=100;act(a,d,'e',()=>{});run(a,d,.8);d.z=2.5;run(a,d,1.5);assert.equal(d.hp,191,'explosão em área');
 a=fighter(1,-4);d=fighter(0,4);a.en=100;act(a,d,'f',()=>{});run(a,d,9);assert(d.hp<=164&&d.hp>=140,'forja '+d.hp);assert(!a.final&&a.dom<=0);console.log('poderes do Voraz ok')}
console.log('dois lutadores e IA ok')
