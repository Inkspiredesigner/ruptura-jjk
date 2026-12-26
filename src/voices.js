import {VOICE} from './combat.js';
// falas só de Q e E, usadas com o adversário em vida crítica: public/audio/voices/{kael|voraz}_{q|e}.mp3
const buf={},live=new Set();let ac;
export async function loadVoices(){ac=new AudioContext();await Promise.all(['kael','voraz'].flatMap((n,k)=>[...'qe'].map(async key=>{try{const r=await fetch(`audio/voices/${n}_${key}.mp3`);if(!r.ok)return;
 const id=k+'_'+key;buf[id]=await ac.decodeAudioData(await r.arrayBuffer());VOICE[id]=Math.min(8,buf[id].duration)}catch{}})))}
export function speak(id,vol){if(!buf[id]||!vol||live.size)return;ac.resume();const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[id];g.gain.value=vol;s.connect(g).connect(ac.destination);live.add(s);s.onended=()=>live.delete(s);s.start()}
export const hush=()=>{live.forEach(s=>s.stop());live.clear();ac?.resume()};
export const pauseVoices=p=>p?ac?.suspend():ac?.resume();
