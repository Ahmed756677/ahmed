// World coordinates in metres. A short crossing swell rides on a longer
// wind wave. CPU contacts and GPU vertices consume these exact coefficients.
export const swell=Object.freeze([
  [.38,.71,1.35,.074],
  [-1.14,.29,-1.92,.035],
  [.64,1.87,2.32,.023],
]);
export function waveY(x,z,time) {
  let y=0;
  for(const [kx,kz,w,a] of swell)y+=a*Math.sin(x*kx+z*kz+time*w);
  return y;
}

export function floatHull(x,z,heading,time,turn=0,speed=0) {
  const c=Math.cos(heading),s=Math.sin(heading);
  const bow=waveY(x+s*1.14,z-c*1.14,time);
  const stern=waveY(x-s*1.14,z+c*1.14,time);
  const port=waveY(x-c*.49,z-s*.49,time);
  const starboard=waveY(x+c*.49,z+s*.49,time);
  return {
    y:(bow+stern+port+starboard)*.25,
    pitch:Math.atan2(bow-stern,2.28),
    roll:Math.atan2(starboard-port,.98)*.72+Math.max(-.078,Math.min(.078,turn*speed*.007)),
  };
}

// Store wake samples in water space. A moving stern cannot rotate old foam
// when the helmsman changes bearing. One sample per 17 cm, max 72 samples.
export function makeWake(){
  const samples=[];
  let distance=0,time=0;
  function update(state){
    const t=state.time;
    if(!state.boating || state.reduced || t<time || t-time>.42 || state.stepDistance<distance ||
      samples.length && Math.hypot(samples[0].x-state.x,samples[0].z+state.s)>4) {
      samples.length=0;
      distance=0;
    }
    time=t;
    while(samples.length && t-samples.at(-1).t>3.5)samples.pop();
    if(!state.reduced && state.boating&&state.speed>.24 && state.stepDistance-distance>=.17) {
      const c=Math.cos(state.heading),s=Math.sin(state.heading);
      samples.unshift({x:state.x-s*.95,z:-state.s+c*.95,c,s,t,speed:state.speed});
      distance=state.stepDistance;
      if(samples.length>72)samples.pop();
    }
    return samples;
  }
  return update;
}
