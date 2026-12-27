import assert from 'assert';import {spawn} from 'child_process';import WebSocket from 'ws';
const s=spawn('node',['server/index.js'],{env:{...process.env,PORT:'8799'}}),wait=t=>new Promise(r=>setTimeout(r,t));await wait(600);
const client=async()=>{const w=new WebSocket('ws://localhost:8799/ws'),c={w,log:[],send:m=>w.send(JSON.stringify(m)),last:t=>c.log.findLast(m=>m.t===t)};w.on('message',d=>c.log.push(JSON.parse(d)));await new Promise(r=>w.on('open',r));return c};
try{const a=await client(),b=await client(),c=await client();a.send({t:'create'});await wait(100);const code=a.last('room').code;b.send({t:'join',code});await wait(100);c.send({t:'join',code});await wait(100);assert.equal(c.last('error').msg,'Sala cheia');
 a.send({t:'set',char:0,ready:true});b.send({t:'set',char:1,ready:true});await wait(100);a.send({t:'start',arena:0});await wait(100);assert(b.last('start'));
 a.send({t:'in',x:1,z:0});await wait(1000);a.send({t:'in',x:0,z:0});a.send({t:'act',k:'atk'});await wait(600);
 assert.equal(a.last('s').f[1].hp,194,'um soco, um dano');assert.equal(b.last('s').f[1].hp,194);
 await wait(2500);const bx=a.last('s').f[1].x;a.send({t:'act',k:'r'});await wait(150);assert(a.last('s').f[0].cine&&b.last('s').f[1].rest,'cena nos dois');b.send({t:'in',x:1,z:0});await wait(500);assert.equal(a.last('s').f[1].x,bx,'repouso no servidor');await wait(1500);assert(!b.last('s').f[1].rest&&b.last('s').f[1].x>bx,'volta a andar');
 b.w.close();await wait(200);assert(a.last('lost'));a.send({t:'leave'});console.log('online: sala, limite, dano único e queda ok')}finally{s.kill()}
process.exit();
