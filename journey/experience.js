import { stops, places, pointFor, smooth, clamp, seaStart, seaEnd } from './places.js';
import { overlookAt } from './motion.js';

// Every input device uses these semantics. Looking around is independent of piloting.
export function activePilot({turn=0, lift=0, brake=false, boost=false}) {
  return brake || boost || Math.hypot(turn,lift)>.065;
}

// A short journey skips only the empty stretches between district entrances.
// Landmarks always require reaching the interaction radius and a deliberate E.
export function nextRegion({index,earned,flight}) {
  const from=flight?0:index;
  for(let i=0;i<places.length;i++){
    const candidate=(from+i)%places.length;
    if(!earned.has(candidate))return candidate;
  }
  return -1;
}

export function nextObjective(state) {
  if (!state.auto || state.flight) return null;
  const goal=state.nextStop>=0 ? pointFor(state.nextStop) : {x:0,s:overlookAt};
  return {index:state.nextStop, distance:Math.hypot(goal.x-state.x,goal.s-state.s)};
}

// A handoff is owned by the simulation, independent of camera, renderer or decorative time.
// In particular a map jump cancels it and a GPU restart can resume the same handoff.
export function beginHandoff(state,kind) {
  if (state.handoff) return;
  const perch=kind==='perch';
  if (perch) {
    state.flight.phase='perched';
    state.flight.assist=false;
  }
  state.handoff={kind,age:0,progress:0,duration:state.reduced ? .42 : perch?2.12:1.25};
  state.moved=false;
}
export function stepHandoff(state,dt,skip=false) {
  const h=state.handoff;
  if(!h)return null;
  if(skip || h.progress>=1) {
    state.handoff=null;
    return h.kind;
  }
  h.age+=dt;
  h.progress=Math.min(1,h.age/h.duration);
  return null;
}

export function claimStar(state) {
  if (state.flight || state.handoff || state.distance>3.5 || !places[state.index] || state.earned.has(state.index)) return null;
  state.earned.add(state.index);
  state.collection.add(state.index);
  state.flash=state.reduced?0:3.9;
  state.auto=false;
  state.target=null;
  state.guidedArrival=false;
  return {complete:state.earned.size===places.length, index:state.index};
}

// Keep transient environmental effects anchored when revisiting a stop.
export function actionProgress(state,index=state.index) {
  if(!state.earned.has(index))return 0;
  if(state.index!==index||state.reduced)return 1;
  return smooth(0,3.55,3.9-state.flash);
}

export function ambientFire(state) {
  return state.index===stops.najd && state.earned.has(stops.najd)
    ? 1-smooth(3,24,state.distance) : 0;
}

// Commit once at the painted threshold and finish in clear water or on
// dry ground. A small reversal cannot repeatedly retrigger the same cut.
export function commitShore(state,input) {
  const shore=Math.abs(state.s-seaStart)<Math.abs(state.s-seaEnd)?seaStart:seaEnd;
  const inward=shore===seaStart?1:-1;
  state.s=shore+inward*(state.boating?2.46:-1.82);
  state.x=clamp(state.x,-1.84,1.84);
  state.speed=state.turnRate=0;
  const target=pointFor(state.index);
  state.distance=Math.hypot(state.x-target.x,state.s-target.s);
  state.handoff.input={x:input.x,y:input.y};
}

export function takesOver(transition,input) {
  if(!transition)return false;
  const held=transition.input;
  if(Math.hypot(input.x,input.y)<=.065){
    transition.input=null;
    return false;
  }
  return !held || Math.hypot(held.x-input.x,held.y-input.y)>.29;
}
