import {VOICE} from './combat.js';
// coloque public/audio/voices/kael_q.mp3, kael_e.mp3, kael_r.mp3, kael_f.mp3 (opcionais)
const buf={},live=new Set();let ac;
export async function loadVoices(){ac=new AudioContext();await Promise.all([...'qerf'].map(async k=>{try{const r=await fetch(`audio/voices/kael_${k}.mp3`);if(!r.ok)return;
 buf[k]=await ac.decodeAudioData(await r.arrayBuffer());VOICE[k]=Math.min(8,buf[k].duration)}catch{}}))}
export function speak(k,vol){if(!buf[k]||!vol)return;ac.resume();const s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf[k];g.gain.value=vol;s.connect(g).connect(ac.destination);live.add(s);s.onended=()=>live.delete(s);s.start()}
export const hush=()=>{live.forEach(s=>s.stop());live.clear();ac?.resume()};
export const pauseVoices=p=>p?ac?.suspend():ac?.resume();
