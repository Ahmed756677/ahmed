import { clamp, loadLap, loadProgress, saveProgress, places, pointFor, stops } from './places.js';
import { text } from './language.js';
import { createFieldGuide } from './field-guide.js';
import { stories } from './stories.js';
import { angleToward, arrive, move, overlookAt } from './motion.js';
import { createFlight, fly, requestLanding, wrapAngle } from './flight.js';
import { createUI } from './ui.js';
import { nearbyBarriers } from './barriers.js';
import { beginHandoff, stepHandoff, claimStar, nextObjective, nextRegion, ambientFire, commitShore, takesOver } from './experience.js';
import { createSoundscape } from './sounds.js';
import { advanceSky, celebrateSky, placeSky } from './daylight.js';

let canvas = document.getElementById('world');
const loading = document.getElementById('loading');
const soundscape = createSoundscape();
let storage;
try { storage = window.localStorage; } catch { /* Play without storage. */ }
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const collection = loadProgress(storage);
const state = {
  collection, earned:loadLap(storage,collection), sound:soundscape.enabled, quality:'auto', reduced:motionPreference.matches,
  skyMode:'cycle', run:false, shortTrip:false, sceneryOnly:false,
  arrival:document.documentElement.hasAttribute('data-arrival') && !motionPreference.matches ? 1 : 0,
  moved:false, handoff:null, sceneVariant:0, stepDistance:0, flash:0, time:0, dt:0, frameDt:0,
};
const guide=createFieldGuide(state,storage);
state.guide=guide;
let engine, running = false, dirty = true, motionOverride = false;
let balanceUntil = 0;
let last = 0, look = null, pinch = null, lookUntil = 0, scheduled = 0;
let stickX = 0, stickY = 0;
const throttle = { boost:false, brake:false };
const keys = new Set();
const near = () => state.distance <= 3.5;
const startsInAir = () => !location.hash || location.hash === '#flight' || location.hash === '#arrival';
const destination = () => Math.max(0, places.findIndex(place => '#' + place.id === location.hash));
arrive(state, startsInAir() ? stops.asir : destination());
placeSky(state);

function releaseInput() {
  keys.clear();
  ui.releaseControls?.();
  stickX = stickY = 0;
  throttle.boost = throttle.brake = false;
  if (pinch && canvas.hasPointerCapture(pinch.id)) canvas.releasePointerCapture(pinch.id);
  pinch = null;
  if (look && canvas.hasPointerCapture(look.id)) canvas.releasePointerCapture(look.id);
  if (state.flight) state.flight.lookDelay = 0;
  look = null;
}
function show() {
  const { index, auto, boating, distance, moved, quality, reduced, earned, skyMode } = state;
  state.sound = soundscape.enabled;
  const objective=nextObjective(state);
  const next = index < places.length - 1 ? pointFor(index + 1).s : overlookAt;
  ui.update({ explore:guide.view(), discoveries:guide.discoveries, shortTrip:state.shortTrip,
    nextRegion:nextRegion(state), index, auto, boating, distance, moved, run:state.run, sound:state.sound, quality, skyMode,
    remaining:Math.max(0, next - state.s), flight:state.flight,
    handoff:state.handoff?.kind??null, nextStop:objective?.index??-1, nextDistance:objective?.distance??0,
    mutedMotion:reduced, earned:[...earned], near:near(), backend:engine.backend });
}
function travel(index, terrace=false, fromFlight=false, shortTrip=false) {
  state.shortTrip=shortTrip;
  state.framing=0;
  guide.stop(true);
  state.inspection=null;
  releaseInput();
  if(!fromFlight)soundscape.cut();
  state.handoff=null;
  state.moved=false;
  state.arrivalLight=fromFlight&&!state.reduced?1:0;
  state.arrival = 0;
  ui.notify('');
  state.flash = 0;
  arrive(state, index);
  state.flight = null;
  if (terrace) {
    state.s = overlookAt - 3;
    const goal = pointFor(index);
    state.distance = Math.hypot(goal.x-state.x, goal.s-state.s);
  }
  placeSky(state);
  if(state.arrivalLight){state.night=1;state.sunHeight=-1;state.twilight=0;}
  engine.prepare(index);
  history.replaceState(null, '', '#' + places[index].id);
  lookUntil = 0;
  dirty = true;
  last = 0;
  if (!fromFlight && !state.reduced && canvas.animate) {
    canvas.animate([{ opacity:.35 }, { opacity:1 }], { duration:420, easing:'ease-out' });
  }
  show();
}
function launch(source = 'terrace') {
  if (state.flight) return;
  guide.stop(true);
  state.inspection=null;
  const airborne = source === 'entry';
  state.shortTrip=false;
  if (!airborne) state.arrival = 0;
  releaseInput();
  ui.notify('');
  if (source !== 'terrace') {
    arrive(state, stops.asir);
    state.s = overlookAt;
  }
  state.auto = state.boating = false;
  state.target = null;
  state.flash = state.speed = 0;
  state.moved = false;
  state.handoff = null;
  state.arrivalLight=0;
  state.flight = createFlight(state.x, { airborne });
  state.night = 1;
  state.sunHeight = -1;
  state.twilight = 0;
  history.replaceState(null, '', '#flight');
  canvas.focus({ preventScroll:true });
  if (!airborne && state.sound) soundscape.chime(stops.asir, false);
  last = 0;
  dirty = true;
  if (!airborne && !state.reduced && canvas.animate) {
    canvas.animate([{opacity:.18}, {opacity:1}], {duration:560, easing:'ease-out'});
  }
  show();
}

function landed() {
  state.flight = null;
  travel(stops.ahsa,false,true);
  canvas.focus({ preventScroll:true });
  ui.notify(text('Back among the palms of Al Ahsa.','عدت إلى نخيل الأحساء.'));
  if (state.sound) soundscape.chime(stops.ahsa, false);
}

function skip() {
  const kind=stepHandoff(state,0,true);
  if(!kind)return;
  if(kind==='perch')landed();
  else {dirty=true; show();}
  canvas.focus({preventScroll:true});
}

function camera() {
  const f = state.flight;
  if (!f) return recenter();
  f.view = (f.view + 1) % 3;
  f.lookDelay = f.lookX = f.lookY = 0;
  dirty = true;
  show();
}

function assist() {
  const f = state.flight;
  if (!f || f.phase !== 'flying') return;
  f.assist = !f.assist;
  dirty = true;
  show();
}

function land() {
  const f = state.flight;
  if (f.phase !== 'flying') return;
  if (requestLanding(f)) {
    releaseInput();
    ui.notify('');
    dirty = true;
    show();
  } else if (!f.landingHint) {
    ui.notify(text('Fly through the gold rings to reach Al Ahsa.','اعبر الحلقات الذهبية حتى تصل إلى الأحساء.'));
  } else if (f.landingHint === 'near') {
    ui.notify(text('Fly closer to the green circle.','اقترب من الدائرة الخضراء.'));
  } else if (f.landingHint === 'high') {
    ui.notify(text('Descend over the palms.','انخفض فوق النخيل.'));
  } else {
    ui.notify(text('Slow down to land.','خفّف سرعتك للهبوط.'));
  }
}

function toggleAuto() {
  if (state.flight || state.handoff) return;
  if(!guide.followTrail())ui.notify(text('Move into the open to rejoin the trail.','تحرّك إلى مكان مفتوح للعودة إلى الدرب.'));
  dirty = true;
  show();
}
function toggleSound() {
  const requested = !soundscape.enabled;
  state.sound = soundscape.toggle();
  if (requested && !state.sound) {
    ui.notify(text('Sound is unavailable in this browser.','الصوت غير متاح في هذا المتصفح.'));
  }
  show();
}
// Browsers may defer sound until a trusted user gesture. An ordinary game
// action can unlock audio without intercepting the action or undoing a mute.
function activateSound(event) {
  if (!event.isTrusted || !soundscape.enabled || document.hidden) return;
  if (event.type === 'keydown' && (event.repeat || event.ctrlKey || event.metaKey || event.altKey)) return;
  if (event.target.closest?.('#journey-sound') &&
      (event.type !== 'keydown' || event.code === 'Space' || event.key === 'Enter')) return;
  soundscape.start();
}
for (const name of ['pointerdown','pointerup','touchend','keydown','click']) {
  document.addEventListener(name, activateSound, { capture:true, passive:true });
}
function interact() {
  if (state.handoff) return skip();
  if (state.flight) return land();
  if (!near()||state.earned.has(state.index)) {
    const entry=guide.view()?.nearby;
    if(entry){ui.inspect(entry);return;}
    if(state.earned.has(state.index))return;
  }
  if (!near()) {
    ui.notify(text('Follow the golden star. Get closer to interact.','اقترب من النجمة الذهبية للتفاعل.'));
    return;
  }
  const place = places[state.index];
  guide.stop(true);
  const result=claimStar(state);
  if(!result)return;
  state.glance=!state.reduced&&!look;
  const saved = saveProgress(storage,collection,state.earned);
  const {complete}=result;
  if (complete) {state.shortTrip=false;state.glance=false;celebrateSky(state);}
  const finale = engine.backend === 'Canvas 2D' || state.skyMode==='day'
    ? text('You collected all eight stars.','جمعت النجوم الثماني.')
    : text('Eight stars. Look up to see your constellation.','جمعت النجوم الثماني. ارفع نظرك لترى كوكبتك.');
  ui.notify((complete ? finale : place.memory) + (saved ? '' :
    text(' Progress lasts for this visit.',' سيبقى تقدّمك خلال هذه الزيارة فقط.')));
  if (state.sound) soundscape.chime(state.index, complete);
  if (complete && state.skyMode !== 'day' && !state.reduced && engine.backend !== 'Canvas 2D') {
    state.yaw = 0;
    state.pitch = -.09;
  }
  if (document.activeElement?.id === 'journey-action') canvas.focus({ preventScroll:true });
  dirty = true;
  show();
}

function canFrame() {
  return running && !state.flight && !state.handoff && !ui.isOpen() && engine.backend !== 'Canvas 2D';
}
function frameCloser(amount) {
  if (!canFrame()) return;
  state.framing=clamp((state.framing ?? 0)+amount,-1,1);
  state.glance=false;
  state.inspection=null;
  lookUntil=performance.now()+1500;
  dirty=true;
}
function recenter() {
  state.framing=0;
  state.glance=false;
  state.yaw = 0;
  state.pitch = .14;
  lookUntil = 0;
  dirty = true;
}
const ui = createUI(places, {
  travel, toggleAuto, toggleSound, interact, camera, assist, skip, fly:() => launch('map'),
  shortTrip() {
    const next=nextRegion(state);
    if(next<0 || (state.shortTrip && !state.earned.has(state.index)))return;
    const starting=!state.shortTrip;
    travel(next,false,false,true);
    if(starting)ui.notify(text('Follow the star, then choose the next region.','اتبع النجمة ثم اختر المنطقة التالية.'));
  },
  endShortTrip() {
    state.shortTrip=false;
    ui.notify(text('Explore at your own pace.','استكشف المكان على مهلك.'));
    show();
    dirty=true;
  },
  track(id,automatic=false){
    const ok=guide.track(id,automatic);
    dirty=true;
    show();
    return ok;
  },
  discover(id,answer){
    const entry=stories[state.index].find(task=>task.id===id);
    const point=entry&&guide.current(entry);
    const result=guide.discover(id,answer);
    if(result.ok&&result.done&&!state.reduced&&engine.backend!=='Canvas 2D') {
      state.inspection={point,time:0,small:entry.secret};
    }
    if(result.ok&&state.sound)soundscape.beacon();
    dirty=true;
    show();
    return result;
  },
  returnToTrail() { travel(stops.asir,true); },
  replay() {
    if (state.earned.size !== places.length || state.flight) return;
    state.earned.clear();
    state.sceneVariant=(state.sceneVariant+1)%4;
    const saved = saveProgress(storage,collection,state.earned);
    travel(stops.ahsa);
    ui.notify(saved ? text('New journey. Your constellation is saved.','جولة جديدة. كوكبتك محفوظة.')
      : text('New journey for this visit.','جولة جديدة لهذه الزيارة.'));
  },
  pause(paused) {
    releaseInput();
    soundscape.suspend(paused||document.hidden);
    last=0;
    dirty=true;
  },
  throttle(key, held) { throttle[key] = held; },
  toggleRun() {
    if (state.boating) return;
    guide.stop();
    state.run = !state.run;
    state.auto = false;
    state.target = null;
    dirty = true;
    show();
  },
  setSceneryOnly(value) {
    // A photographic view is temporary. It never changes the current goal,
    // quest stage, steering assistance or the player's saved progress.
    state.sceneryOnly=value;
    dirty=true;
  },
  setQuality(value) { state.quality = value; balanceUntil=performance.now()+8500; dirty = true; },
  setSky(value) {
    if (state.flight) return;
    state.skyMode=value;
    advanceSky(state,0,true);
    dirty=true;
  },
  setReduced(value) {
    motionOverride = true;
    state.reduced = value;
    if (value) state.flash = 0;
    dirty = true;
  },
  stick(x, y) { stickX = x; stickY = y; },
  recenter,
});
motionPreference.addEventListener('change', event => {
  if (!motionOverride) {
    state.reduced = event.matches;
    dirty = true;
  }
});

const movementKeys = new Set(['KeyA','KeyD','KeyW','KeyS','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight']);
const shortcuts = { KeyE:interact, Space:toggleAuto, KeyC:camera, KeyR:assist };
document.addEventListener('keydown', event => {
  if (!running || ui.isOpen() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.target.closest?.('select,input,textarea,[contenteditable="true"]')) return;
  if (event.code === 'Space' && event.target.closest?.('button,a')) return;
  if (movementKeys.has(event.code) || (state.flight && event.code === 'Space')) {
    if (!event.code.startsWith('Shift')) event.preventDefault();
    if (!event.repeat) keys.add(event.code);
  } else if (canFrame() && (event.code==='BracketLeft'||event.code==='BracketRight')) {
    event.preventDefault();
    frameCloser(event.code==='BracketRight'?.2:-.2);
  } else if (Object.hasOwn(shortcuts, event.code)) {
    event.preventDefault();
    if (!event.repeat) shortcuts[event.code]();
  }
});
document.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', releaseInput);
window.addEventListener('hashchange', () => {
  if (!running) return;
  if (startsInAir()) launch('entry');
  else travel(destination());
});
document.addEventListener('visibilitychange', () => {
  releaseInput();
  last = 0;
  dirty = true;
  soundscape.suspend(document.hidden||ui.isOpen());
});

function bindCanvas() {
  canvas.addEventListener('wheel', event => {
    if (!canFrame() || event.ctrlKey || event.metaKey || !event.deltaY) return;
    event.preventDefault();
    const units=event.deltaMode===1?23:event.deltaMode===2?270:1;
    frameCloser(clamp(-event.deltaY*units*.0017,-.29,.29));
  },{passive:false});
  canvas.addEventListener('pointerdown', event => {
    if (!running || ui.isOpen() || event.button !== 0) return;
    if (look) {
      if (pinch || event.pointerType!=='touch' || !look.touch || !canFrame()) return;
      canvas.setPointerCapture(event.pointerId);
      // Both contacts now belong to the camera. Neither release can walk
      // to a point on the ground or trigger the nearby object.
      look.drag=true;
      pinch={id:event.pointerId,x:event.clientX,y:event.clientY,
        span:Math.max(12,Math.hypot(event.clientX-look.px,event.clientY-look.py))};
      return;
    }
    canvas.focus({ preventScroll:true });
    canvas.setPointerCapture(event.pointerId);
    look = { id:event.pointerId, x:event.clientX, y:event.clientY, drag:false,
      touch:event.pointerType==='touch',px:event.clientX,py:event.clientY,
      yaw:state.flight?.lookX ?? state.yaw, pitch:state.flight?.lookY ?? state.pitch };
  });
  canvas.addEventListener('pointermove', event => {
    if (!look || ui.isOpen()) return;
    if (event.pointerId===look.id) { look.px=event.clientX;look.py=event.clientY; }
    else if (event.pointerId===pinch?.id) { pinch.x=event.clientX;pinch.y=event.clientY; }
    else return;
    if (pinch) {
      const span=Math.max(12,Math.hypot(pinch.x-look.px,pinch.y-look.py));
      frameCloser(1.53*Math.log(span/pinch.span));
      pinch.span=span;
      return;
    }
    const dx = event.clientX - look.x, dy = event.clientY - look.y;
    if (Math.hypot(dx,dy) < 6 && !look.drag) return;
    look.drag = true;
    state.glance=false;
    if (state.flight) {
      state.flight.lookX = wrapAngle(look.yaw - dx * .007);
      state.flight.lookY = clamp(look.pitch - dy * .004, -.39, 1.22);
      state.flight.lookDelay = Infinity;
      dirty = true;
      return;
    }
    if (engine.backend === 'Canvas 2D') return;
    lookUntil = performance.now() + 3600;
    state.yaw = look.yaw - dx * .0053;
    state.pitch = clamp(look.pitch - dy * .0034, -.155, .88);
    dirty = true;
  });
  function finishPinch(id) {
    if(!pinch || !look || (id!==pinch.id && id!==look.id))return false;
    // Continue an orbit from the remaining finger's actual position.
    const first=id===look.id;
    const x=first?pinch.x:look.px, y=first?pinch.y:look.py;
    look={id:first?pinch.id:look.id,x,y,px:x,py:y,touch:true,drag:true,
      yaw:state.yaw,pitch:state.pitch};
    pinch=null;
    return true;
  }
  canvas.addEventListener('pointerup', event => {
    if (finishPinch(event.pointerId) || !look || event.pointerId !== look.id) return;
    const tap = !look.drag && !ui.isOpen();
    look = null;
    if(tap&&ui.restoreControls()){
      if(state.flight)state.flight.lookDelay=1.4;
      return;
    }
    if (state.flight) {
      state.flight.lookDelay = 1.4;
      return;
    }
    if (!tap || state.handoff) return;
    let target = engine.pick(event.clientX, event.clientY);
    if (!target) return;
    const goal = pointFor(state.index);
    if (!state.earned.has(state.index) && Math.hypot(target.x-goal.x, target.s-goal.s)<1.5) {
      if (near()) { interact(); return; }
      // Approach from the clear side of the trail, just outside the landmark.
      target = { x:Math.sign(goal.x)*.48, s:goal.s-1.45 };
    }
    guide.stop();
    // A marked object can be approached by touch, without auto-collecting it.
    for(const entry of stories[state.index]){
      if(guide.done(entry))continue;
      const site=guide.current(entry);
      if(Math.hypot(target.x-site.x,target.s-site.s)>1.15)continue;
      const item=guide.view().items.find(t=>t.id===entry.id);
      if(item.within){ui.inspect(item.id);return;}
      if(!entry.secret){guide.track(item.id,true);dirty=true;return;}
    }
    state.auto = false;
    state.target = target;
    dirty = true;
  });
  for (const name of ['lostpointercapture','pointercancel']) {
    canvas.addEventListener(name, event => {
      if (finishPinch(event.pointerId) || event.pointerId !== look?.id) return;
      if (state.flight) state.flight.lookDelay = 0;
      look = null;
    });
  }
}

function frame(now) {
  if (!running) return;
  if (document.hidden || ui.isOpen()) {
    if (last) releaseInput();
    last = 0;
    if (dirty && !document.hidden) { state.frameDt=0; state.dt=0; engine.render(state); show(); dirty = false; }
    scheduled = requestAnimationFrame(tick);
    return;
  }
  const held = (a,b) => Number(keys.has(a) || keys.has(b));
  const input = {
    x:held('KeyD','ArrowRight') - held('KeyA','ArrowLeft') + stickX,
    y:held('KeyS','ArrowDown') - held('KeyW','ArrowUp') + stickY,
    fast:state.run || held('ShiftLeft','ShiftRight'), looking:!!look || now < lookUntil,
  };
  if(state.handoff && (takesOver(state.handoff,input) || look?.drag))skip();
  if(state.auto || state.target || input.x || input.y || input.looking){
    state.glance=false;
    state.inspection=null;
  }
  // A first, still view of the garden also needs enough full-rate frames
  // to choose its working resolution. Respect reduced motion immediately.
  const balanced=state.reduced||state.quality==='performance'||now>=balanceUntil;
  state.idle = balanced && !state.inspection && !state.flight && !state.handoff && !state.arrivalLight && !dirty && !!last && !input.x && !input.y && !state.auto && !state.target &&
    state.speed < .01 && !look && !state.flash && now > lookUntil;
  // Keep input at display cadence. Save battery on a still view, including
  // high refresh rate screens, without treating the idle cap as GPU pressure.
  if (state.idle && (state.reduced || (state.quality !== 'high' && now-last < 16))) {
    if (state.sound) soundscape.update(state.index, 0, state.boating, state.stridePhase, state.night, null, ambientFire(state),state.s,state.x);
    if (state.reduced) last = now;
    scheduled = requestAnimationFrame(tick);
    return;
  }
  state.frameDt = last ? Math.max(0, (now-last)/1000) : 0;
  last = now;
  state.dt = Math.min(.16, state.frameDt);
  if(state.inspection){
    state.inspection.time+=state.dt;
    if(state.inspection.time>3.17||state.reduced)state.inspection=null;
  }
  if (state.arrival > 0) {
    // The camera catches up with a flying, fully steerable falcon. No input lock.
    const steering = input.x || input.y || look?.drag || input.fast || throttle.boost || throttle.brake || keys.has('Space');
    state.arrival = state.reduced ? 0 : Math.max(0, state.arrival - state.dt * (steering ? .95 : .38));
  }
  if (!state.reduced) state.time += state.dt;
  if (!state.flight) {
    advanceSky(state,state.dt);
    if(state.arrivalLight) {
      state.arrivalLight=state.reduced?0:Math.max(0,state.arrivalLight-state.dt/2.6);
      const dark=state.arrivalLight*state.arrivalLight;
      state.night+=dark*(1-state.night);
      state.sunHeight-=dark*(state.sunHeight+1);
      state.twilight=Math.max(state.twilight,Math.sin(Math.PI*dark)*(1-state.night));
    }
  }
  state.flash = Math.max(0, state.flash - state.dt);
  const before = state.index, wasBoating=state.boating;
  dirty = false;
  const flightInput = state.flight && {
    turn:clamp(input.x,-1,1), lift:clamp(held('KeyW','ArrowUp') - held('KeyS','ArrowDown') + stickY,-1,1),
    boost:throttle.boost || held('ShiftLeft','ShiftRight'), brake:throttle.brake || keys.has('Space')
  };
  const holding=!!state.handoff;
  if(holding) {
    const done=stepHandoff(state,state.dt);
    if(done==='perch')landed();
  }
  if (!state.flight && (keys.has('ShiftLeft') || keys.has('ShiftRight')))state.auto=false;
  if(flightInput && (flightInput.turn || flightInput.lift || flightInput.brake || flightInput.boost))state.moved=true;
  for (let remaining=holding?0:state.dt; remaining>0; remaining-=1/60) {
    const dt = Math.min(1/60,remaining);
    if (state.flight) {
      const event = fly(state.flight,flightInput,dt);
      if (event === 'landed') {
        releaseInput();
        beginHandoff(state,'perch');
        break;
      }
      if (event === 'beacon' && state.sound) soundscape.beacon();
    } else {
      guide.advance(input,dt);
      const event = move(state,input,nearbyBarriers[state.index],dt);
      if(wasBoating!==state.boating){
        beginHandoff(state,state.boating?'boarding':'docking');
        commitShore(state,input);
        if(state.sound)soundscape.moor();
        break;
      }
      if (event === 'end') { launch(); break; }
      if (event === 'arrived') break;
    }
  }
  if (before !== state.index) {
    guide.stop(true);
    state.flash = 0;
  }
  if (before !== state.index && state.reduced) placeSky(state);
  if (state.auto && state.s>overlookAt-18 && !state.reduced && !input.looking) {
    state.pitch = angleToward(state.pitch, -.09, 1-Math.exp(-state.dt*1.7));
  }
  if (state.sound) soundscape.update(state.index, state.speed, state.boating, state.stridePhase, state.night, state.flight, ambientFire(state),state.s,state.x);
  engine.render(state);
  ui.measureFrame(canvas,state.frameDt===0);
  show();
  scheduled = requestAnimationFrame(tick);
}

function tick(now) {
  try { frame(now); }
  catch (error) { recover(error); }
}

window.addEventListener('resize', () => {
  if (!running) return;
  engine.resize();
  dirty = true;
});

function renewCanvas() {
  const next = canvas.cloneNode(false);
  canvas.replaceWith(next);
  canvas = next;
}

function recover(error) {
  if (!running) return;
  running = false;
  cancelAnimationFrame(scheduled);
  releaseInput();
  const fallback = engine.backend === 'WebGPU' ? 1 : engine.backend === 'WebGL 2' ? 2 : 3;
  console.warn('Switching renderer after a graphics interruption.', error);
  try { engine.dispose?.(); } catch { /* A lost device can already be gone. */ }
  renewCanvas();
  start(fallback);
}

// Never acquire two incompatible context types on the same canvas. On GPU
// loss the replacement keeps the entire trip, including any unsaved stars.
async function start(first) {
  state.sceneryOnly=false;
  loading.hidden = false;
  loading.classList.remove('awake');
  loading.dataset.stage='start';
  for (let mode=first; mode<=2; mode++) {
    const surface = canvas;
    let cancel,expired=false,accepted=false,alarm;
    const interrupted=new Promise((_,reject)=>{cancel=reject;});
    const lost=reason=>{
      if(expired || surface!==canvas)return;
      if(accepted)recover(reason);
      else cancel(new Error('Graphics setup interrupted',{cause:reason}));
    };
    const bounded=promise=>Promise.race([promise,interrupted]);
    engine=null;
    try {
      if (mode === 2) {
        const { createPaper } = await import('./paper.js');
        engine = createPaper(surface);
      } else {
        const { createWorld } = await import('./world.js');
        alarm=setTimeout(()=>lost('Graphics initialization timed out'),35000);
        const candidate=createWorld(surface,mode===1,lost,!!state.flight || startsInAir(),name=>{
          if(!expired&&surface===canvas)loading.dataset.stage=name;
        },state.index);
        candidate.then(view=>{if(expired)view.dispose();},()=>{});
        engine=await bounded(candidate);
      }
      engine.resize();
      if (!state.flight && startsInAir()) launch('entry');
      if (!state.flight && !engine.ready) engine.prepare(state.index);
      show();
      ui.prime();
      if(engine.ready)await bounded(engine.ready(state));
      else engine.render(state);
      bindCanvas();
      show();
      ui.setReady();
      last = 0;
      dirty = false;
      accepted=true;
      clearTimeout(alarm);
      running = true;
      balanceUntil=performance.now()+8500;
      loading.classList.add('awake');
      setTimeout(() => { if (running && surface === canvas) loading.hidden = true; }, state.reduced ? 0 : state.arrival ? 1180 : 600);
      scheduled = requestAnimationFrame(tick);
      return;
    } catch (error) {
      expired=true;
      clearTimeout(alarm);
      try{engine?.dispose?.();}catch { /* renderer was only partly initialized */ }
      engine=null;
      console.warn('Renderer initialization failed.', error);
      renewCanvas();
    }
  }
  const home = document.createElement('a');
  home.href = '../#profile';
  home.textContent = text('Return home','العودة للرئيسية');
  document.getElementById('load-state').replaceChildren(text('Unable to draw the trail. ','تعذّر عرض الدرب. '), home);
}

if (document.hidden) soundscape.suspend(true);
else soundscape.start();
start(navigator.gpu ? 0 : window.WebGL2RenderingContext ? 1 : 2);
