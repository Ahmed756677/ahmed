import * as T from './vendor/three.js';
import { createMaterials, clipDistant } from './scenery.js';
import { makeGroundMaterial, makeRegion, releaseRegion } from './land.js';
import { makeBirds, makeLighting, makeSky, makeWater } from './atmosphere.js';
import { streamDistricts } from './streaming.js';
import { makeHorizon } from './horizon.js';
import { makeFinds, orientation } from './finds.js';
import { makeEffects } from './effects.js';
import { createTraveller } from './traveller.js';
import { createAir } from './air.js';
import { createFlight, route } from './flight.js';
import { createWildlife } from './wildlife.js';
import { createHailEffects } from './hail.js';
import { places, stops, spacing, pointFor, lastStep, firstStep, terrainY, mix, smooth } from './places.js';
import { arrive, canStand, footHeight } from './motion.js';
import { nearbyBarriers } from './barriers.js';
import { unpackDistrict } from './district-worker.js';
import { makeQuality } from './quality.js';
import { surfaceLibrary, paintedMaterial, createPlumage, createBark, createRelief } from './materials.js';
import { makeLens } from './lens.js';
import { placeSky } from './daylight.js';
import { makeReception } from './reception.js';
import { makeHarbour } from './harbour.js';
import { makeMoorings } from './oasis.js';
import { reinsFor, tracksFor } from './saddlery.js';

// One worker builds the current chart and nearby districts in order. A failed
// worker hands queued requests back to the normal in-thread construction path.
function districtJobs() {
  const jobs=new Map();
  let worker;
  function close(){
    worker?.terminate();
    worker=null;
    for(const task of jobs.values())task.done(null);
    jobs.clear();
  }
  try {
    worker=new Worker(new URL('./district-worker.js',import.meta.url),{type:'module'});
    worker.onmessage=({data})=>{
      jobs.get(data.index)?.done(data);
      jobs.delete(data.index);
    };
    worker.onerror=e=>{e.preventDefault();close();};
    worker.onmessageerror=close;
  }catch{close();}
  function request(index) {
    if(!worker)return Promise.resolve(null);
    if(jobs.has(index))return jobs.get(index).promise;
    const task={};
    task.promise=new Promise(resolve=>{task.done=resolve;});
    jobs.set(index,task);
    try{worker.postMessage(index);}catch{close();}
    return task.promise;
  }
  return {request,close};
}

export async function createWorld(canvas,forceWebGL,onLost,airborne=false,stage=()=>{},startIndex=0) {
  const renderer = new T.WebGPURenderer({
    canvas,alpha:false,antialias:true,forceWebGL,
    outputBufferType:T.UnsignedByteType,powerPreference:'high-performance',
  });
  renderer.onDeviceLost=onLost;
  const maps=surfaceLibrary();
  const jobs=districtJobs();
  // Overlap mesh generation with the graphics driver and texture decoders.
  let chartPacket, chartRequest,air,closed=false;
  function requestAir(){
    return chartRequest??=jobs.request('air').then(packet=>{
      if(!closed&&!air)chartPacket=packet;
    });
  }
  function openAir(){
    if(air)return air;
    air=createAir(materials,chartPacket?m=>unpackDistrict(chartPacket,m):null,reception.release);
    chartPacket=null;
    return air;
  }
  if(airborne)requestAir();
  let firstArea=jobs.request(airborne?0:startIndex);
  performance.mark('suhail:renderer');
  try {
    await Promise.all([renderer.init(),maps.prime(airborne)]);
  } catch(error) {
    closed=true;
    jobs.close();
    maps.dispose();
    renderer.dispose();
    throw error;
  }
  stage('landscape');
  // Let the decoders run while the articulated figures are being built.
  const coating=maps.detail();
  const backend=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL 2';
  const lens=makeLens(renderer);
  const streaming=streamDistricts(renderer);
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(53,1,.051,195);
  const materials=createMaterials();
  materials.solid.dispose();
  Object.assign(materials,{maps,solid:paintedMaterial(maps),figure:paintedMaterial(maps,true),
    bark:createBark(maps),relief:createRelief(maps),ground:makeGroundMaterial(maps),plumage:createPlumage(maps)});
  const setSky=makeSky(scene,maps);
  const setLight=makeLighting(scene,renderer);
  const water=makeWater(scene,maps,renderer);
  const birds=makeBirds(scene);
  const horizon=makeHorizon(scene,maps);
  const effects=makeEffects(scene,materials);
  const finds=makeFinds(scene,materials);
  const traveller=createTraveller(materials);
  const harbour=makeHarbour(traveller);
  const moorings=makeMoorings(scene,materials);
  const reins=reinsFor(traveller);
  const tracks=tracksFor(scene,materials,traveller.camel.legs);
  const wildlife=createWildlife(scene,materials);
  const falcon=createHailEffects(scene,materials,traveller);
  const reception=makeReception(scene,materials);
  scene.add(traveller.root);

  const regions=new Map(),pending=new Set();
  const governor=makeQuality();
  let lamps=[],dirty=true,current=-1;
  let distance=7.18, height=2.19, orbit=0, framing=0, lastState;
  const projectedStar=new T.Vector3();
  const forward=new T.Vector3();
  const caster=new T.Raycaster();
  const pickNdc=new T.Vector2();

  function refreshSets() {
    lamps=Array.from(regions.values()).flatMap(r=>r.lights);
    dirty=true;
  }
  function add(index,packet) {
    pending.delete(index);
    if(closed || Math.abs(current-index)>1 || regions.has(index))return;
    const region=packet?unpackDistrict(packet,materials):makeRegion(index,materials);
    region.clip=clipDistant(region.root,materials.ground);
    regions.set(index,region);
    scene.add(region.root);
    if(index!==current)streaming?.enqueue(region.root);
    refreshSets();
  }
  function warm(index) {
    if(index<0||index>=places.length||regions.has(index)||pending.has(index))return;
    pending.add(index);
    return jobs.request(index).then(data=>{
      if(closed)return;
      if(data)add(index,data);
      else if(window.requestIdleCallback)requestIdleCallback(()=>add(index),{timeout:1300});
      else setTimeout(()=>add(index),80);
    });
  }
  function prepare(index,packet) {
    if(current===index && regions.has(index)){dirty=true;return;}
    current=index;
    for(const [i,region] of regions) {
      if(Math.abs(i-index)>1) {
        releaseRegion(region);
        regions.delete(i);
      }
    }
    if(index>=places.length-2)requestAir();
    if(!regions.has(index))add(index,packet);
    refreshSets();
    const ahead=warm(index+1);
    warm(index-1);
    return ahead;
  }
  function resize(){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    camera.aspect=w/h;
    camera.fov=camera.aspect<.83?64:51;
    camera.updateProjectionMatrix();
    const [width,height]=governor.resolution(w,h,window.devicePixelRatio);
    if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false);
  }
  function castFigureShadows(enabled) {
    traveller.root.traverse(node=>{if(node.isMesh && node.material===materials.figure)node.castShadow=enabled;});
  }
  function quality(state) {
    const stable=!state.handoff&&!state.arrivalLight&&state.flight?.phase!=='landing';
    // Cinematic mode keeps rendering a stationary scene at full cadence.
    // Count those real intervals too, so a cold first shadow allocation
    // cannot hold it at a lower tier until the player starts moving.
    const paced=state.idle&&(state.quality!=='high'||state.reduced);
    if(governor.sample(state.quality,state.frameDt*1000,paced,stable)){
      resize();
      const tier=governor.tier;
      for(const m of [materials.ground,materials.figure,materials.solid,materials.relief])m.userData.strength.value=[.51,.72,.92,1][tier];
      castFigureShadows(tier===3);
      dirty=true;
    }
    state.tier=governor.tier;
    state.reserve=governor.reserve;
  }
  const insertView=new T.Vector3();
  // Choose a clear three-quarter view once, on completion. Keep both the
  // optical axis and the path of the lens off the rider and out of walls.
  function chooseView(state,inspection){
    const p=inspection.point,front=orientation(p);
    const span=(inspection.small?1.52:2.08)*(camera.aspect<.84?1.35:1);
    const base=footHeight(p.x,p.s)+(state.boating?.18:0);
    const y=base+(inspection.small?.45:.74);
    const cy=y+(inspection.small?.69:.83);
    let best=null,score=Infinity;
    for(const offset of [.28,-.28,.66,-.66,1.08,-1.08,1.45,-1.45,1.96,-1.96,2.52,-2.52]){
      const x=p.x+Math.sin(front+offset)*span,z=-p.s+Math.cos(front+offset)*span;
      const cost=Math.abs(offset)+.22*Math.hypot(x-camera.position.x,z-camera.position.z);
      if(cost>=score)continue;
      let clear=true;
      for(let i=1;i<=12&&clear;i++){
        const t=i/12;
        const vx=mix(camera.position.x,x,t),vz=mix(camera.position.z,z,t);
        const ax=mix(p.x,x,t),az=mix(-p.s,z,t);
        if(Math.hypot(vx-state.x,vz+state.s)<(state.boating?1.36:.84)||
           Math.hypot(ax-state.x,az+state.s)<(state.boating?1.3:.76)||
           !canStand(vx,-vz,nearbyBarriers[state.index],.075)||
           (i>=7&&!canStand(ax,-az,nearbyBarriers[state.index],.07)))clear=false;
      }
      if(clear){
        best={x,cy:Math.max(cy,terrainY(x,-z)+.56),z,y};
        score=cost;
      }
    }
    return best;
  }
  function placeCamera(state,y) {
    const vista=state.reduced?0:smooth(lastStep-24,lastStep-6,state.s);
    const docking=state.handoff&&!state.reduced?Math.sin(state.handoff.progress*Math.PI):0;
    const k=dirty || state.reduced?1:1-Math.exp(-state.dt*8.4);
    // A physical dolly keeps the reins, reflections and foreground moving
    // in perspective. The same obstruction check protects every focal length.
    framing=mix(framing,state.framing??0,k);
    const tight=Math.max(0,framing),wide=Math.max(0,-framing);
    const room=Math.max(0,.87-camera.aspect);
    const chase=state.boating?6.34:state.index===5?6.33:state.index===0?8.04:
      state.index===stops.hail?7.33:state.index===stops.najd?7.16:6.82+1.77*vista;
    const eye=state.boating?1.86:state.index===5?2.18:state.index===0?3.05:
      state.index===stops.najd?2.59:state.index===stops.alula?2.24:2.46+.44*vista;
    const close=state.boating?4.42:4.18;
    const targetDist=mix(chase,close+room*3.67,tight)+wide*2.69;
    const targetHeight=mix(eye,state.boating?1.62:1.765,tight)+wide*.85;
    // Leave a clear sightline to the star beside the rider. The Corniche
    // already has its own oblique view across the water.
    const place = places[state.index];
    const side = place.yaw ? 0 : -Math.sign(place.point[0]);
    // Give each sightline a reason. From the wadi face the stair rather
    // than the fort centre, then across the lane for the hanging rawasheen.
    const oblique=[.025,.079,.249,.227,.082,.216,.173,.116][state.index];
    const shoulder = state.index===0 ? (camera.aspect<.8?-.019:-.025) :
      side * (camera.aspect<.8?Math.min(.091,.51*oblique):oblique);
    // Keep a stable angle while accelerating and braking. The rider moves
    // independently of the camera, even at a full stride.
    // See past the lateen sail to the reef and the far jetty.
    const quarter=state.boating?(camera.aspect<.8?-.163:-.332):shoulder;
    orbit=mix(orbit,state.reduced?0:quarter*(1-.66*tight),k);
    const reveal=state.reduced||!state.glance?0:smooth(0,.82,3.9-state.flash)*smooth(0,1.2,state.flash);
    const revealAngle=[-.24,.21,-.22,-.11,0,.11,.064,.13][state.index];
    const cameraBearing=state.yaw+orbit+.41*docking+reveal*revealAngle;
    const dx=-Math.sin(cameraBearing), dz=Math.cos(cameraBearing);
    let open=targetDist;
    // Keep the camera on the near side of buildings when crossing a narrow lane.
    for(let t=.75;t<targetDist;t+=.34) {
      const camX=state.x+dx*t, camS=state.s-dz*t;
      if(Math.abs(camX)>39.8||camS<firstStep+1||camS>lastStep-1) continue;
      if (camS<60 && camX< -3 && camX> -11) continue;
      if (!canStand(camX,camS,nearbyBarriers[state.index],.08)) {
        open=Math.max(1.3,t-.23);
        break;
      }
    }
    distance=open<distance?open:mix(distance,open,k);
    height=mix(height,targetHeight,k);
    const cx=state.x+dx*distance, cz=-state.s+dz*distance;
    const rise=state.index===4?.245:state.index===1?.18:state.index===3?.28:0;
    const slope=state.pitch+(state.index===0?.11:state.index===5?-.092:
      state.index===stops.asir?-.017*(1-vista):state.boating?.031:0)-.14*tight+.086*wide;
    const cameraY=Math.max(terrainY(cx,-cz)+.53,y+height+Math.tan(slope-rise*reveal)*distance);
    camera.position.set(cx,cameraY,cz);
    // Frame the rider over one shoulder without moving the steering axes.
    const focus=state.reduced?0:camera.aspect<.8?(state.index===0?.013:.30):
      [.013,.48,.78,.91,.65,.92,.89,.69][state.index];
    const lead=focus*(1-.93*tight);
    forward.set(state.x-lead*side*Math.cos(cameraBearing),y+height,-state.s-lead*side*Math.sin(cameraBearing));
    camera.userData.closeUp=tight;
    camera.userData.subjectDistance=camera.position.distanceTo(forward);
    const shot=state.inspection;
    if(shot&&!state.reduced){
      if(shot.view===undefined)shot.view=chooseView(state,shot);
      if(shot.view){
        const {x,cy,z,y:focusY}=shot.view;
        const w=smooth(0,.74,shot.time)*(1-smooth(2.14,3.16,shot.time));
        camera.position.lerp(insertView.set(x,cy,z),w);
        forward.lerp(insertView.set(shot.point.x,focusY,-shot.point.s),w);
      }
    }
    camera.lookAt(forward);
  }
  function onGround(state,catching=false,preparing=false) {
    if(!preparing&&(current!==state.index||!regions.has(current)))prepare(state.index);
    const y=footHeight(state.x,state.s);
    if(!catching)placeCamera(state,y);
    // Keep nearby fronds out of the chase lens. Restore the short near plane
    // for the handoff and for inspections of small objects.
    const near=(catching || state.inspection?.view) ? .051 : Math.min(2.12,distance*.26);
    if(Math.abs(near-camera.near)>.01){
      camera.near=near;
      camera.updateProjectionMatrix();
    }
    const range=governor.reserve?64:state.tier===0?93:state.tier===1?132:Infinity;
    // A neighbouring district is streamed early, but its architecture must
    // stay behind the skyline until the rider reaches its approach. Preserve
    // the contiguous terrain underneath throughout the transition.
    for(const [i,area] of regions){
      const gap=Math.abs(state.s-i*spacing);
      const approach=i===stops.sea?192:124;
      // Far ground beyond the Corniche must not cap the open Gulf.
      area.root.visible=state.index!==stops.eastern||i===stops.eastern||gap<134;
      const visible=i===state.index||gap<approach;
      area.clip(camera.position.x,camera.position.z,visible?range:-1);
    }
    const air=state.index===stops.sea?1.23:state.index===stops.asir?.86:.77;
    materials.foliage.userData.weather.value.set(state.time,
      state.reduced||state.tier<2?0:air,.14+.86*Math.max(0,state.sunHeight));
    setLight(state,y,dirty);
    setSky(state,camera);
    horizon(state,camera,y);
    materials.windows.opacity=Math.min(.91,state.night*.91+state.twilight*.36);
    materials.windows.visible=materials.windows.opacity>.005;
    materials.ground.userData.body.value.set(catching?3.53:state.boating?-500:state.x,
      catching?-state.s-3.05:-state.s,Math.sin(state.heading),Math.cos(state.heading));
    water(state);
    moorings(state);
    birds(state,y);
    wildlife(state);
    effects(state,camera,y,lamps);
    finds(state);
    traveller.root.position.set(catching?3.53:state.x,y,catching?-state.s-3.05:-state.s);
    traveller.root.rotation.y=-state.heading;
    traveller.update(state);
    harbour(state);
    falcon(state);
    traveller.rider.visible=!catching;
    reins(state);
    tracks(state);
    reception.root.visible=catching;
    water.reflect(state,camera,dirty);
    if(preparing)lens.prime(scene,camera);
    else lens.paint(scene,camera,state);
    dirty=false;
  }
  function render(state) {
    lastState=state;
    quality(state);
    const f=state.flight;
    const catching=f && (f.phase==='landing' || f.phase==='perched');
    materials.solid.userData.daylight.value=f?0:Math.max(0,Math.min(1,state.sunHeight*1.66));
    materials.plumage.userData.through.value=catching ? .325 : f ? .083 : .043;
    if(catching){
      onGround(reception.place(state,camera),true);
    } else if(f) {
      if(current!==0) {
        // Taking off from Asir should not build the far end of the route
        // on this frame. The worker has the flight to prepare the oasis.
        current=0;
        for(const [i,region] of regions)if(i>1){releaseRegion(region);regions.delete(i);}
        refreshSets();
        warm(0);
        warm(1);
      }
      openAir().render(lens,state,camera.aspect);
    } else onGround(state);
    if(!closed&&state.tier>=2)streaming?.step(state.idle?0:state.frameDt*1000,regions.get(current)?.root);
  }
  async function ready(state) {
    quality(state);
    stage('light');
    const queue=renderer.backend.device?.queue;
    async function fence() {
      if(queue)await queue.onSubmittedWorkDone();
      else renderer.backend.gl?.finish();
    }
    const [,packet]=await Promise.race([
      Promise.all([state.flight?requestAir():null,firstArea]),
      new Promise(resolve=>setTimeout(()=>resolve([]),2200))
    ]);
    if(closed)return;
    firstArea=null;
    if(state.flight)openAir();
    const ahead=prepare(state.flight?0:state.index,packet);
    streaming?.prime(regions.get(current).root);
    performance.mark('suhail:geometry');
    await coating;
    if(closed)return;
    // Skinning a perched bird, the people in the market and the moving boat
    // use different pipelines. Prime only their animated meshes, without
    // changing the loaded districts, user input, or stored discoveries.
    if(lens.prime && queue) {
      const test={...state,flight:null,handoff:null,inspection:null,dt:0,frameDt:0,
        earned:new Set(),night:0,twilight:0,sunHeight:1,sceneVariant:((state.sceneVariant??0)+1)%4};
      for(const area of [stops.hail,stops.jeddah,stops.sea,stops.asir]){
        arrive(test,area);
        dirty=true;
        onGround(test,false,true);
      }
      if(state.flight && state.quality!=='performance') {
        // The green landing circle, the low flight shadow and the first
        // close-up of the falconer are outside both opening views. Submit
        // these poses to the tiny offscreen target while it is still 1×1.
        // Separating them from the first live cut avoids a cold pipeline.
        const goal=route.at(-1),from=route.at(-2);
        const heading=Math.atan2(goal.x-from.x,goal.s-from.s);
        const f={...createFlight(0,{airborne:true}),heading,target:route.length-1,
          distance:12,clearance:8,x:goal.x-12*Math.sin(heading),
          s:goal.s-12*Math.cos(heading),y:goal.ground+8};
        const approach={...state,arrival:0,flight:f,dt:0,frameDt:0,tier:3,handoff:null};
        openAir().render({paint:lens.prime},approach,camera.aspect);
        f.phase='landing';
        onGround(reception.place(approach,camera),true,true);
      }
      dirty=true;
    }
    // Direct starts on land need the same moving, sunlit rider as a
    // landing. Otherwise the first footfall builds the instanced tracks
    // and their reflected pass while the player is already steering.
    const ride=queue&&!state.boating&&state.quality!=='performance';
    if(state.flight||ride) {
      // The vista down the canal includes the edge of the next district.
      // Upload those meshes while the loading view is still on screen.
      if(queue && ahead)await Promise.race([ahead,new Promise(done=>setTimeout(done,640))]);
      if(closed)return;
      const ground={...state,flight:null,handoff:null};
      if(queue&&state.quality!=='performance'){
        ground.tier=3;
        castFigureShadows(true);
      }
      if(state.flight)arrive(ground,0);
      placeSky(ground);
      dirty=true;
      onGround(ground);
      if(queue){
        // A moving camel needs the footprint and cloth passes that are
        // absent in a still. The private pose never advances gameplay.
        if(!state.reduced && lens.prime){
          const pose={...ground,speed:2.45,dt:1/60};
          for(const phase of [.21,.57]){
            pose.time=ground.time+phase;
            pose.stridePhase=phase;
            pose.stepDistance=phase*pose.strideLength;
            pose.s=ground.s+pose.stepDistance;
            onGround(pose,false,true);
          }
        } else onGround(ground);
        await fence();
        if(closed)return;
      }
      if(ground.tier!==state.tier){
        castFigureShadows(state.tier===3);
      }
      if(state.flight){
        const f={...state.flight,phase:'perched',progress:1};
        const test={...state,flight:f,handoff:{progress:.45}};
        onGround(reception.place(test,camera),true);
      }else{
        // Discard the rehearsal steps exactly as a real dismount does.
        tracks({...ground,reception:true});
        dirty=true;
      }
    }
    if(!state.flight&&state.index===places.length-1){
      await Promise.race([requestAir(),new Promise(resolve=>setTimeout(resolve,1200))]);
      if(!closed)openAir().render(lens,{...state,flight:createFlight(),arrival:0},camera.aspect);
    }
    if(closed)return;
    performance.mark('suhail:coated');
    render(state);
    await fence();
    performance.mark('suhail:first-draw');
    stage('view');
    // A driver can acknowledge the queue while the compositor is still
    // building its first layers. Require a short, continuous stretch of
    // delivered animation frames, bounded so slow displays can still start.
    if(!document.hidden) {
      const since=performance.now();
      let previous=since,steady=0;
      const preview=state.flight?.phase==='flying'?{...state,flight:{...state.flight}}:state;
      while(steady<176 && performance.now()-since<930 && !document.hidden){
        await new Promise(resolve=>requestAnimationFrame(resolve));
        if(closed)return;
        const now=performance.now();
        const gap=now-previous;
        previous=now;
        if(preview!==state&&!state.reduced) {
          // Only the wind and water move. No travel, scoring or input is
          // consumed until the controls are genuinely available.
          preview.flight.time=state.flight.time+(now-since)*.001;
        }
        render(preview);
        steady=gap<=34?steady+gap:0;
      }
      await fence();
    }
    governor.reset();
    performance.mark('suhail:ready');
  }
  function pick(x,y) {
    const size=canvas.getBoundingClientRect();
    // A star floats above its landmark. A ground-only ray would miss it,
    // especially on a narrow phone where the star can overlap the skyline.
    if (lastState.distance < 58 && !lastState.earned.has(lastState.index)) {
      const goal = pointFor(lastState.index);
      projectedStar.set(goal.x,goal.y+.92+.07*Math.sin(lastState.time*2.15),-goal.s).project(camera);
      const px = size.left + (1+projectedStar.x)*size.width*.5;
      const py = size.top + (1-projectedStar.y)*size.height*.5;
      if (Math.abs(projectedStar.z)<=1 && Math.hypot(px-x,py-y)<28) return goal;
    }
    pickNdc.set((x-size.left)/size.width*2-1,1-2*(y-size.top)/size.height);
    caster.setFromCamera(pickNdc,camera);
    const { origin:o, direction:d }=caster.ray;
    for(let t=.25;t<56;t+=.18) {
      const px=o.x+t*d.x, s=-(o.z+t*d.z);
      if(o.y+t*d.y<=footHeight(px,s)) return {x:px,s};
    }
    return null;
  }
  function dispose(){
    if(closed)return;
    closed=true;
    jobs.close();
    chartPacket=null;
    current=-5;
    streaming?.dispose();
    water.dispose();
    maps.dispose();
    lens.dispose();
    const used=new Set();
    for (const view of air ? [scene, air.scene] : [scene]) view.traverse(object=>{
      if(object.geometry) object.geometry.dispose();
      if(object.material) used.add(object.material);
    });
    for(const mat of used) { mat.map?.dispose(); mat.dispose(); }
    renderer.dispose();
  }
  return {backend,ready,render,prepare,resize,pick,dispose};
}
