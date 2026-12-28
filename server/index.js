import http from 'http';import fs from 'fs';import path from 'path';import {WebSocketServer} from 'ws';
import {fighter,act,step,move,WORLD,VOICE} from '../src/combat.js';
const dist=path.resolve(import.meta.dirname,'../dist'),TYPE={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary','.mp3':'audio/mpeg'};
const web=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(dist,u==='/'?'index.html':u);
 if(!f.startsWith(dist+path.sep))return r.writeHead(403).end();fs.readFile(f,(e,d)=>{if(e)return r.writeHead(404).end();r.writeHead(200,{'content-type':TYPE[path.extname(f)]||'application/octet-stream'});r.end(d)})});
const rooms=new Map(),send=(s,m)=>s?.ws?.readyState===1&&s.ws.send(JSON.stringify(m)),all=(R,m)=>R.p.forEach(s=>send(s,m));
const lobby=R=>R.p.forEach((s,i)=>s&&send(s,{t:'room',code:R.code,me:i,token:s.token,players:R.p.map(p=>p&&{char:p.char,ready:p.ready})}));
const drop=(R,i)=>{send(R.p[1-i],{t:'gone'});rooms.delete(R.code)};
new WebSocketServer({server:web,path:'/ws',maxPayload:64e3}).on('connection',ws=>{let R,i;
 const enter=(room,n)=>{R=room;i=n;R.p[n]={ws,token:Math.random().toString(36).slice(2),char:n,ready:false,in:{x:0,z:0},acts:[]};lobby(R)};
 ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}if(!m)return;const s=R?.p[i];
  if(m.t==='ping')return ws.send(JSON.stringify({t:'pong',n:m.n}));
  if(m.t==='create'&&!R){let c;do c=Math.random().toString(36).slice(2,7).toUpperCase();while(rooms.has(c)||c.length<5);const room={code:c,p:[null,null]};rooms.set(c,room);enter(room,0)}
  else if(m.t==='join'&&!R){const room=rooms.get(String(m.code).toUpperCase()),n=room?.p.indexOf(null);if(!room)return ws.send('{"t":"error","msg":"Sala não encontrada"}');if(n<0)return ws.send('{"t":"error","msg":"Sala cheia"}');enter(room,n)}
  else if(m.t==='rejoin'&&!R){const room=rooms.get(m.code),n=room?.p.findIndex(p=>p?.token===m.token);if(!(n>=0))return ws.send('{"t":"gone"}');R=room;i=n;clearTimeout(R.p[n].timer);R.p[n].ws=ws;all(R,{t:'back'});if(!R.f)lobby(R)}
  else if(!s)return;
  else if(m.t==='set'&&!R.f){s.char=m.char?1:0;s.ready=!!m.ready;lobby(R)}
  else if(m.t==='start'&&i===0&&!R.f&&R.p.every(p=>p?.ws&&p.ready)){R.arena=+m.arena||0;const cells=new Set(Array.isArray(m.cells)?m.cells:[]);R.blocked=cells.size?(x,z)=>cells.has(Math.round(x*2)+','+Math.round(z*2)):null;
   R.voice=m.voice||{};R.f=R.p.map((p,n)=>fighter(p.char,n?4:-4));R.time=99;R.saved=null;R.p.forEach(p=>{p.in={x:0,z:0};p.acts=[]});R.p.forEach((p,n)=>send(p,{t:'start',me:n,arena:R.arena,chars:R.p.map(q=>q.char)}))}
  else if(m.t==='in'){s.in={x:+m.x||0,z:+m.z||0,block:!!m.block,fly:!!m.fly,up:Math.sign(+m.up||0)};const h=m.hand,f=R.f?.[i];if(f&&h&&Math.hypot(h.x-f.x,h.z-f.z)<2&&h.y-f.y>-.5&&h.y-f.y<3)f.hand={x:+h.x,y:+h.y,z:+h.z}}
  else if(m.t==='act'&&/^(atk|dodge|jump|leap|[qerfth]|qte:[WASDJK]|tp)$/.test(m.k)&&s.acts.length<6){if(m.k==='tp'&&R.f?.[i])R.f[i].tp={x:+m.x,z:+m.z};s.acts.push(m.k)}
  else if(m.t==='leave'){drop(R,i);R=null}});
 ws.on('close',()=>{const s=R?.p[i];if(!s||s.ws!==ws||!rooms.has(R.code))return;s.ws=null;send(R.p[1-i],{t:'lost'});const room=R,n=i;s.timer=setTimeout(()=>drop(room,n),10000)})});
const DT=1/30;
setInterval(()=>{for(const R of rooms.values()){if(!R.f||R.p.some(p=>!p?.ws))continue;
 WORLD.blocked=R.saved?null:R.blocked;for(const k of['0_q','0_e','1_q','1_e']){delete VOICE[k];if(R.voice[k]>0)VOICE[k]=Math.min(8,R.voice[k])}
 const f=R.f,ev=[],enc=o=>{const n=f.indexOf(o);return n>=0?{i:n}:o},emit=(t,a,d)=>ev.push([t,enc(a),enc(d)]);
 f.forEach((a,n)=>{const d=f[1-n],p=R.p[n],{x,z,block}=p.in,l=Math.hypot(x,z);a.dir=l?{x:x/l,z:z/l}:null;a.block=!!block&&a.stun<=0&&!a.shot&&!a.seq;
  const acts=p.acts.splice(0);a.inp={fly:!!p.in.fly,up:p.in.up};if(a.cine)return;for(const k of acts)act(a,d,k,emit);
  if(a.well){if(l)a.well.auto=false;if(!a.well.auto){a.well.ix=l?x/l:0;a.well.iz=l?z/l:0}}else if(l)move(a,x,z,DT)});
 step(f[0],f[1],DT,emit);step(f[1],f[0],DT,emit);R.time-=DT;
 const glass=f.some(a=>a.dom>0&&!a.k);if(glass&&!R.saved)R.saved=f.map(a=>[a.x,a.z]);else if(!glass&&R.saved){f.forEach((a,n)=>{[a.x,a.z]=R.saved[n];a.ok=null});R.saved=null}
 all(R,{t:'s',f,time:R.time,ev});
 if(f[0].hp<=0||f[1].hp<=0||R.time<=0){all(R,{t:'end',win:f[0].hp===f[1].hp?-1:f[0].hp>f[1].hp?0:1});R.f=null;R.p.forEach(p=>p.ready=false);lobby(R)}}},1000*DT);
web.listen(process.env.PORT||8787,()=>console.log('servidor na porta',web.address().port));
