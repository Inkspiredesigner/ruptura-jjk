const buf={},last={};let ac;
export async function loadSfx(){ac=new AudioContext();await Promise.all(['punch','swoosh','slice','explosion'].map(async n=>{try{buf[n]=await ac.decodeAudioData(await(await fetch(`audio/effects/${n}.mp3`)).arrayBuffer())}catch{}}))}
// intervalo mínimo por som e corte suave evitam sobreposição
const GAP={punch:.12,swoosh:.2,slice:.25,explosion:.7},LEN={punch:.8,swoosh:.8,slice:1.1,explosion:3},GAIN={punch:.9,swoosh:.45,slice:.55,explosion:.6};
export function sfx(n,vol){if(!buf[n]||!vol)return;ac.resume();const t=ac.currentTime;if(t-last[n]<GAP[n])return;last[n]=t;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[n];
 g.gain.setValueAtTime(vol*GAIN[n],t);g.gain.setValueAtTime(vol*GAIN[n],t+LEN[n]*.7);g.gain.linearRampToValueAtTime(0,t+LEN[n]);s.connect(g).connect(ac.destination);s.start(t);s.stop(t+LEN[n])}
