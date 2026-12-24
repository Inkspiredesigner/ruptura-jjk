import assert from 'assert';import {fighter,act,step,think,KITS} from './src/combat.js';
const n=()=>{};
for(const k of[0,1])for(const key of['atk','q','e','r','f']){const a=fighter(k,0),d=fighter(1-k,2);a.en=100;assert(act(a,d,key,n),key);for(let i=0;i<200;i++){step(a,d,.05,n)}assert(d.hp<200||key==='f'&&KITS[k].domain[1]==='stun',k+key)}
for(const l of['facil','normal','dificil']){const a=fighter(0,-5),d=fighter(1,5);for(let i=0;i<1200;i++){think(d,a,.05,l,n);step(d,a,.05,n);step(a,d,.05,n)}assert(a.hp<200,l)}
console.log('combate e IA ok')
