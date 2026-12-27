// One controller for flight, landing and the trail. The 30 fps floor applies
// even to the highest setting. Measure the raw callback interval, never dt.
const limits={
  performance:{top:1, pixels:1050000, ratio:1.35},
  auto:{top:3, pixels:6075000, ratio:2.17},
  high:{top:3, pixels:8294400, ratio:2.5},
};
const scales=[.55,.76,1,1];
export const frameBudget = 1000/30;

export function makeQuality() {
  let tier=2, reserve=false, mode, elapsed=0, frames=0, slow=0, steady=0, severe=0, hold=0;
  let lifting=0,canExpand=false;
  function reset() { elapsed=frames=slow=steady=severe=hold=lifting=0; }
  function change(step) {
    const next=Math.max(0,Math.min(limits[mode].top,tier+step));
    if(step>0 && reserve)reserve=false;
    else if(step<0 && tier===0 && !reserve)reserve=true;
    else {
      if(next===tier)return false;
      tier=next;
    }
    reset();
    // Wait only to increase quality. Another expensive turn can lower it again.
    hold=step<0?6:2.5;
    return true;
  }
  function sample(setting, ms, idle=false, canRaise=true) {
    if(!Object.hasOwn(limits,setting))setting='auto';
    if(setting!==mode) {
      mode=setting;
      tier=mode==='auto'?2:limits[mode].top;
      reserve=false;
      reset();
      return true;
    }
    if(idle||!Number.isFinite(ms)||ms<=0)return false;
    const seconds=ms/1000;
    hold=Math.max(0,hold-seconds);
    // A single scheduling stall (e.g. resuming a dialog) cannot be solved
    // by recompiling shaders or resizing the surface. Count every missed
    // deadline, but require corroboration before changing the drawing size.
    elapsed+=Math.min(seconds,.065);
    frames++;
    if(ms>frameBudget+.6)slow++;
    severe=ms>frameBudget*1.42?severe+1:Math.max(0,severe-1);
    if(tier>0 && (severe>=2 || (slow>=3&&slow>frames*.28)))return change(-1);
    if(elapsed<.48)return false;
    const average=1000*elapsed/frames;
    if (average>28.8 || (slow>=3&&slow>frames*.17)) {
      // On the lowest tier, keep a last reduction for sustained overload.
      // A panel delivering evenly paced 30 Hz already meets its target.
      if(tier>0||(!reserve&&(average>34.1||slow>frames*.31)))return change(-1);
      steady=0;
    } else if(tier===3 && lifting>0 && (average>23.1||slow>2)){
      // Recover spare time before late frames accumulate. Keep the atlas,
      // reflections and foliage intact and reduce only the extra samples.
      reset();
      hold=18;
      return true;
    } else if(average<21.7 && slow<=2 && hold<=0 && canRaise){
      steady+=elapsed;
      if(steady>=3.15 && tier<limits[mode].top)return change(1);
      // A fast desktop can spend spare time on finer leaf edges, fibres and
      // distant stonework. Do not resize in the middle of a landing or a cut.
      if(tier===3 && canExpand && lifting===0){
        if(average>17.65||slow>1)steady=0;
        if(steady>=1.86){
          const headroom=average<14.1?2:1;
          reset();
          lifting=headroom;
          return true;
        }
      }
    } else steady=0;
    frames=elapsed=slow=0;
    return false;
  }
  function resolution(width,height,dpr=1) {
    const preset=limits[mode]??limits.auto;
    const px=tier===3?preset.pixels:Math.min(preset.pixels,2350000);
    // Resolve the highest tier above CSS resolution even on a desktop panel
    // with a device ratio of one. The regular pixel budget is still binding.
    const limit=Math.min(Math.sqrt(px/(width*height)),preset.ratio);
    const base=Math.max(mode==='high'?1.73:1.43,dpr||1);
    canExpand=width>=1080 && height>=576 && limit>base*1.05;
    // Unlock the extra automatic samples only after a stable full pass.
    // On a 60 Hz device the intermediate step keeps more reserve.
    const full=mode==='high'?2.5:2.17;
    const desired=canExpand?base+Math.max(0,full-base)*lifting*.5:base;
    const cap=Math.min(limit,tier===3?desired:dpr||1);
    const ratio=cap*scales[tier]*(reserve?.76:1);
    return [Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio))];
  }
  return {sample,resolution,reset,get tier(){return tier},get reserve(){return reserve}};
}
