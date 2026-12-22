import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MeshBasicMaterial } from '../journey/vendor/three.js';
import { places, stops, loadProgress, loadLap, saveProgress, lastStep } from '../journey/places.js';
import { arrive, atOverlook, beginTour, move, overlookAt } from '../journey/motion.js';
import { createFlight, fly, groundHeight, requestLanding, route } from '../journey/flight.js';
import { makeRegion, releaseRegion } from '../journey/land.js';
import { selectLanguage } from '../journey/language.js';
import { advanceSky, celebrateSky, cycleSeconds, placeSky } from '../journey/daylight.js';

test('the sky crosses dusk and dawn before any star, with independent fixed settings', () => {
  const state={index:0,skyMode:'cycle',reduced:false,earned:new Set()};
  placeSky(state);
  assert.equal(state.night,0);
  const phase=state.skyPhase;
  let dusk=false, night=false, dawn=false;
  for (let i=0;i<cycleSeconds*10;i++) {
    advanceSky(state,.1);
    if (state.twilight>.9) {
      if (night) dawn=true;
      else dusk=true;
    }
    if(state.night>.99) night=true;
  }
  assert.ok(dusk && night && dawn && state.night<.01);
  assert.ok(Math.abs(phase-state.skyPhase)<.00001);
  state.skyMode='night';
  advanceSky(state,0,true);
  assert.equal(state.night,1);
  state.skyMode='day';
  celebrateSky(state);
  advanceSky(state,0,true);
  assert.equal(state.night,0);
  state.skyMode='cycle';
  state.reduced=true;
  const held=state.skyPhase;
  advanceSky(state,cycleSeconds/2);
  assert.equal(state.skyPhase,held);
});

test('the eight-stop route preserves legacy star identities and reaches both shores', () => {
  assert.equal(selectLanguage(['fr', 'ar-SA', 'en-US']), 'ar');
  assert.equal(selectLanguage(['en-GB', 'ar']), 'en');
  assert.equal(selectLanguage([], 'zh'), 'en');
  const records = new Map([['suhail.stars.v1', '[0,1,2,3,4,5]']]);
  const storage = { getItem:key=>records.get(key), setItem:(key,value)=>records.set(key,value) };
  const saved = loadProgress(storage);
  assert.deepEqual([...saved], [stops.ahsa,stops.najd,stops.alula,stops.jeddah,stops.sea,stops.asir]);
  saved.add(stops.eastern);
  saved.add(stops.hail);
  assert.equal(saveProgress(storage,saved), true);
  assert.deepEqual(loadProgress(storage), saved);
  assert.equal(saved.size, 8);

  // Step the actual collision rectangles without launching a browser or waiting
  // for the journey in real time. Both new landmarks must leave the lane open.
  const material = new MeshBasicMaterial();
  const blocks = places.flatMap((_,index) => {
    const region=makeRegion(index, { solid:material, shade:material, ground:material });
    releaseRegion(region);
    return region.blocks;
  });
  material.dispose();
  const state = { stepDistance:0, earned:new Set() };
  arrive(state,0);
  for (const [index,place] of places.entries()) {
    beginTour(state);
    let result;
    // Allow a minute at the new relaxed pace for each 168 m section.
    for(let n=0;n<3600 && state.auto;n++) result=move(state,{x:0,y:0},blocks,1/60);
    assert.equal(result, 'arrived', place.id);
    assert.equal(state.index,index);
    assert.equal(state.boating,place.id==='sea');
    assert.ok(state.distance<3.5);
    state.earned.add(index);
  }

  // The last star and the lookout are separate. Use the actual benches,
  // rail and trees, and follow through to the next playable stop.
  const idle={x:0,y:0};
  const run={...idle,fast:true};
  beginTour(state);
  let event;
  for(let i=0;i<1200 && state.auto;i++) event=move(state,run,blocks,1/60);
  assert.equal(event,'end');
  assert.ok(atOverlook(state) && state.s<lastStep-4);
  assert.equal(state.auto,false);
  assert.equal(move(state,idle,blocks,1/60),null);
  const replay=new Set([stops.ahsa]);
  assert.ok(saveProgress(storage,state.earned,replay));
  assert.equal(loadProgress(storage).size,8);
  assert.deepEqual(loadLap(storage,loadProgress(storage)),replay);

  // Coming up to a bench manually or tapping the edge must also finish.
  for (const method of ['manual','tap','guided']) {
    arrive(state,stops.asir);
    state.s=overlookAt-1;
    state.x=method==='manual'?5.2:0;
    if (method==='tap') state.target={x:0,s:lastStep};
    if (method==='guided') beginTour(state);
    for (let i=0;i<120;i++) {
      event=move(state,method==='manual'?{x:0,y:-1}:idle,blocks,1/60);
      if (event) break;
    }
    assert.equal(event,'end',method);
    assert.equal(state.auto,false);
    assert.equal(move(state,{...idle,looking:true},blocks,1/60),null);
  }
});

test('an orbital entry gives flight control on the first frame, but the Asir rail keeps its takeoff', () => {
  assert.equal(createFlight().phase, 'takeoff');
  const f = createFlight(0, {airborne:true});
  const start = {...f};
  assert.equal(f.phase,'flying');
  assert.equal(f.target,1);
  assert.equal(f.assist,false);
  assert.ok(f.clearance >= 12 && f.speed > 0);
  fly(f,{turn:-1,lift:1,boost:true},1/60);
  assert.ok(f.boost && f.speed > start.speed && f.bank < 0 && f.y > start.y);
  assert.equal(f.target,1);
  fly(f,{brake:true},1/60);
  assert.ok(f.brake && !f.boost);
  assert.equal(requestLanding(f),false);
});

test('free flight responds to turn, climb, boost and brake, without awarding missed rings', () => {
  const f = createFlight();
  const moveFor = (frames, input) => {
    for (let i=0; i<frames; i++) fly(f,input,1/60);
  };
  moveFor(127,{});
  assert.equal(f.phase,'flying');
  assert.equal(f.assist,false);
  const start = {...f};
  moveFor(76,{turn:1,lift:1,boost:true});
  assert.ok(f.bank > .6 && f.y > start.y+15 && f.speed > 37);
  assert.ok(Math.abs(f.heading-start.heading) > 1);
  assert.equal(f.target,1);
  const highPoint = f.y;
  moveFor(120,{turn:-1,lift:-1,brake:true});
  assert.ok(f.speed<.1 && f.bank<-.6);
  assert.ok(f.y < highPoint-20 && f.pitch<-.4);
  assert.equal(requestLanding(f),false);
  moveFor(190,{lift:-1});
  assert.ok(f.y>=Math.max(0,groundHeight(f.x,f.s))+12);
  assert.equal(f.target,1);
});

test('a complete course reaches the oasis and needs a low, slow, deliberate landing', () => {
  const f = createFlight(5);
  f.assist=true;
  const visited = [];
  for (let i=0;i<60*145 && f.landingHint!=='ready';i++) {
    const change=fly(f,{},1/60);
    if (change==='beacon') visited.push(route[f.target-1].id);
  }
  assert.deepEqual(visited,route.slice(1,-1).map(p=>p.id));
  const oasis=route.at(-1);
  assert.equal(f.landingHint,'ready');
  assert.equal(f.phase,'flying');
  for (const [hint,pose] of [['near',{x:oasis.x+55}],['high',{y:60}],['fast',{speed:35}]]) {
    const missed={...f,...pose};
    fly(missed,{},1/60);
    assert.equal(missed.landingHint,hint);
    assert.equal(requestLanding(missed),false);
  }
  assert.ok(requestLanding(f));
  let result;
  for (let i=0;i<180 && !result;i++) result=fly(f,{},1/60);
  assert.equal(result,'landed');
  assert.deepEqual([f.x,f.s],[oasis.x,oasis.s]);
  assert.ok(Math.abs(f.y-oasis.y)<.001);
});
