import { clamp, pathX, terrainY, canalX, pointFor, firstStep, lastStep, regionAt, isBoating, spacing, places, gulfCenter, seaStart, seaEnd, smooth } from './places.js';

export function canStand(x, s, blocks, margin = .28) {
  if (s < firstStep || s > lastStep || Math.abs(x)>40) return false;
  if (Math.min(Math.abs(s-seaStart),Math.abs(s-seaEnd))<.48 && Math.abs(x)>2.85-margin) return false;
  if (x > 6.05 - margin && Math.abs(s-gulfCenter) < 68+margin) return false;
  if (s>-47 && s<50 && Math.abs(x-canalX(s))<1.98 &&
      ![1.5,-27,31].some(bridge=>Math.abs(bridge-s)<.82)) return false;
  for (const block of blocks) {
    const dx=x-block.x, dz=-s-block.z;
    const reach=block.w+block.d+margin;
    if (Math.abs(dx)>reach || Math.abs(dz)>reach) continue;
    if (Math.abs(dx*block.cos-dz*block.sin)<block.w+margin &&
        Math.abs(dx*block.sin+dz*block.cos)<block.d+margin) return false;
  }
  return true;
}

export function footHeight(x,s) {
  if (isBoating(s)) return .018;
  if (s>-50 && s<52 && Math.abs(x-canalX(s))<2.79) {
    for (const z of [1.5,-27,31]) {
      if (Math.abs(s-z)<1.04) return 1.4+.2-.018*(x-canalX(z))**2;
    }
  }
  return terrainY(x,s);
}

export function angleToward(from,to,t) {
  const difference=to-from;
  return from+Math.atan2(Math.sin(difference),Math.cos(difference))*t;
}

// Arrive on the open terrace, before the benches and the curved railing.
// All controls and renderers use this same line, including a tap on the view.
export const overlookAt = lastStep - 6;
export const atOverlook = state => state.s >= overlookAt;

export function arrive(state,index) {
  const place=places[index];
  state.x=0;
  state.s=spacing*index-(place.approach ?? 22);
  state.index=index;
  state.yaw=place.yaw ?? 0;
  state.pitch=place.pitch ?? .178;
  state.heading=0;
  state.turnRate=0;
  state.stridePhase=0;
  state.strideLength=2.45;
  state.stepDistance=0;
  state.auto=false;
  state.guidedArrival=false;
  state.target=null;
  state.boating=isBoating(state.s);
  state.speed=0;
  state.nextStop=-1;
  state.distance=Math.hypot(pointFor(index).x, pointFor(index).s-state.s);
}

export function beginTour(state) {
  state.target=null;
  state.auto=true;
  state.guidedArrival=false;
  state.nextStop=-1;
  for (let i=0;i<places.length;i++) {
    if (!state.earned.has(i) && pointFor(i).s>state.s+2) {
      state.nextStop=i;
      break;
    }
  }
}

export function move(state,input,blocks,dt) {
  let dx=input.x, ds=-input.y;
  const manual=Math.abs(dx)+Math.abs(ds)>.055;
  const onTerrace=atOverlook(state);
  if (manual || state.target) state.guidedArrival=false;
  if(manual) {
    state.target=null;
    state.auto=false;
    const cos=Math.cos(state.yaw),sin=Math.sin(state.yaw);
    [dx,ds]=[dx*cos+ds*sin,ds*cos-dx*sin];
  } else if(state.auto && !state.target) {
    const ahead=pathX(state.s+3);
    dx=clamp((ahead-state.x)*.52,-1.85,1.85);
    ds=1;
    // At the trail's turns, lead the camera gently without steering the
    // player out of the lane. Manual orbit is left alone for a few seconds.
    if (!input.looking && !state.reduced) state.yaw=angleToward(state.yaw,Math.atan2(dx,1)*.74,1-Math.exp(-dt*1.52));
  } else if(state.target) {
    dx=state.target.x-state.x;
    ds=state.target.s-state.s;
    if (Math.hypot(dx,ds)<.23) {
      state.target=null;
      dx=ds=0;
    }
  } else {
    dx=ds=0;
  }
  const length=Math.hypot(dx,ds);
  const steering=length>.001;
  // Turn the animal toward the requested direction before transferring weight
  // into the new stride. Reversing slows it down instead of sliding backwards.
  const course=steering ? Math.atan2(dx,ds) : state.heading;
  const error=Math.atan2(Math.sin(course-state.heading),Math.cos(course-state.heading));
  const maxTurn=state.boating?3.1:4.9-1.75*smooth(.3,4.8,state.speed);
  const aim=clamp(error*10,-maxTurn,maxTurn);
  state.turnRate+=(aim-state.turnRate)*(1-Math.exp(-dt*16));
  let turn=state.turnRate*dt;
  if (steering && turn*error>0 && Math.abs(turn)>=Math.abs(error)) {
    turn=error;
    state.turnRate=0;
  }
  state.heading+=turn;
  // A relaxed manual pace, with a little extra speed on long guided sections.
  let rate=state.boating?7.9:input.fast?6.45:state.auto?4.6:3.35;
  if(state.auto && !state.target && state.nextStop>=0) {
    const until=pointFor(state.nextStop).s-state.s;
    rate=Math.min(rate,Math.max(.6,(until-.65)*1.7));
  }
  if(state.auto && !state.target) rate=Math.min(rate,Math.max(.8,(overlookAt-state.s)*1.85));
  if(state.target) rate=Math.min(rate,Math.max(.3,(length-.13)*3.25));
  const facing=smooth(.05,.99,Math.cos(error-turn));
  const desired=steering ? rate*Math.min(1,state.target?1:length)*facing : 0;
  const response=state.boating?5:desired>state.speed?5.8:12;
  state.speed+=(desired-state.speed)*(1-Math.exp(-dt*response));
  if (state.speed<.014 && desired===0) state.speed=0;
  let moved=0;
  if (state.speed>0) {
    const stride=state.speed*dt;
    const stepX=Math.sin(state.heading)*stride, stepS=Math.cos(state.heading)*stride;
    const beforeX=state.x, beforeS=state.s;
    const radius=state.boating?.83:.43;
    if (canStand(state.x+stepX,state.s,blocks,radius)) state.x+=stepX;
    if (canStand(state.x,state.s+stepS,blocks,radius)) state.s+=stepS;
    moved=Math.hypot(state.x-beforeX,state.s-beforeS);
    if (moved<.00001 && stride>.001 && Math.abs(error)<.15) {
      state.target=null;
      state.auto=false;
      state.speed=0;
    }
    state.stepDistance+=moved;
    if (moved>.0001) state.moved=true;
  }
  if (!state.boating) {
    state.strideLength=2.45+Math.min(6.45,state.speed)*.178;
    state.stridePhase+=moved/state.strideLength;
  }
  state.index=regionAt(state.s);
  state.boating=isBoating(state.s);
  const goal=pointFor(state.index);
  state.distance=Math.hypot(state.x-goal.x,state.s-goal.s);
  if(state.auto && !state.target && state.nextStop===state.index && state.s>=goal.s-.95 && state.distance<3.45) {
    state.auto=false;
    state.speed=0;
    state.guidedArrival=true;
    return 'arrived';
  }
  if (!onTerrace && atOverlook(state)) {
    state.auto=false;
    state.target=null;
    state.speed=0;
    state.turnRate=0;
    return 'end';
  }
  return null;
}
