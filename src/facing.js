// gira suavemente: segue o deslocamento; em combate ou parado, encara o adversário
export function turn(cur,f,o,vx,vz,dt){
 const free=f.moving&&f.atk<=0&&f.stun<=0&&f.dodge<=0&&!f.block&&!f.shot&&!f.pend;
 const to=free?Math.atan2(vx,vz):Math.atan2(o.x-f.x,o.z-f.z),d=Math.atan2(Math.sin(to-cur),Math.cos(to-cur));
 return cur+d*(1-Math.exp(-(free?12:20)*dt))}
