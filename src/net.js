const $=id=>document.getElementById(id);let ws,room,H,quit=true,tries=0;
export const send=m=>ws?.readyState===1&&ws.send(JSON.stringify(m));
const info=t=>$('oinfo').textContent=t;
function open(first){quit=false;ws=new WebSocket(import.meta.env.VITE_SERVER_URL||(location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws');
 ws.onopen=()=>{tries=0;send(first)};
 ws.onmessage=e=>{const m=JSON.parse(e.data);
  if(m.t==='pong')$('conn').textContent=`Conexão: ${Date.now()-m.n} ms`;
  else if(m.t==='room'){room=m;const o=m.players[1-m.me];info(`Sala ${m.code} · ${o?`adversário: ${o.char?'Voraz':'Kael'} (${o.ready?'pronto':'escolhendo'})`:'aguardando o segundo jogador…'} · você: ${m.players[m.me].ready?'pronto':'não pronto'}`);
   $('ostart').hidden=m.me!==0||!m.players.every(p=>p?.ready)}
  else if(m.t==='start')H.begin(m);else if(m.t==='s')H.snap(m);else if(m.t==='end')H.end(m.win);
  else if(m.t==='lost')$('conn').textContent='Adversário sem conexão, aguardando até 10 s…';else if(m.t==='back')$('conn').textContent='Reconectado';
  else if(m.t==='error'){info(m.msg);leave()}else if(m.t==='gone'){leave();H.quit('O adversário saiu');info('A sala foi encerrada')}};
 ws.onclose=()=>{if(quit)return;$('conn').textContent='Conexão perdida, reconectando…';
  if(room&&tries++<9)setTimeout(()=>open({t:'rejoin',code:room.code,token:room.token}),1000);else{leave();H.quit('Sem conexão com o servidor');info('Sem conexão com o servidor')}}}
export function leave(){if(!quit)send({t:'leave'});quit=true;room=null;ws?.close();$('conn').textContent='';$('ostart').hidden=true}
export function lobby(hooks){H=hooks;const set=ready=>send({t:'set',char:+$('char').value,ready});
 $('online').onclick=()=>$('lobby').hidden=!$('lobby').hidden;
 $('ocreate').onclick=()=>{leave();info('Conectando…');open({t:'create'})};
 $('ojoin').onclick=()=>{leave();info('Conectando…');open({t:'join',code:$('ocode').value.trim()})};
 $('oready').onclick=()=>set(!room?.players[room.me].ready);$('char').onchange=()=>set(false);
 $('ostart').onclick=()=>send({t:'start',...H.setup()});setInterval(()=>send({t:'ping',n:Date.now()}),1000)}
