import * as T from './vendor/three.js';
import { createMaterials } from './scenery.js';
import { makeGroundMaterial, makeRegion, releaseRegion } from './land.js';
import { makeBirds, makeLighting, makeSky, makeWater } from './atmosphere.js';
import { makeEffects } from './effects.js';
import { createTraveller } from './traveller.js';
import { createAir } from './air.js';
import { createWildlife } from './wildlife.js';
import { createHailEffects } from './hail.js';
import { clamp, places, pointFor, lastStep, firstStep, terrainY, mix, smooth } from './places.js';
import { canStand, footHeight } from './motion.js';

export async function createWorld(canvas, forceWebGL, onLost) {
  const renderer = new T.WebGPURenderer({
    canvas, alpha:false, antialias:true, forceWebGL,
    outputBufferType:T.UnsignedByteType, powerPreference:'low-power',
  });
  renderer.onDeviceLost=onLost;
  await renderer.init();
  const backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(53,1,.08,195);
  const materials = createMaterials();
  materials.ground = makeGroundMaterial();
  const setSky = makeSky(scene);
  const setLight = makeLighting(scene,renderer);
  const water = makeWater(scene);
  const birds = makeBirds(scene);
  const effects = makeEffects(scene,materials);
  const traveller = createTraveller(materials);
  const wildlife = createWildlife(scene, materials);
  const falcon = createHailEffects(scene, materials);
  scene.add(traveller.root);

  const regions = new Map();
  let blocks=[], lamps=[];
  let dirty=true;
  let current=-1;
  let lastQuality, scale=1, lowWindows=0, fastWindows=0;
  let totalElapsed=0, frames=0, cooldown=1.4;
  let distance=7.18, height=2.19, orbit=0, lastState;
  let air;
  const projectedStar = new T.Vector3();
  const forward = new T.Vector3();
  const caster = new T.Raycaster();
  const pickNdc = new T.Vector2();

  function refreshSets() {
    blocks=Array.from(regions.values()).flatMap(r=>r.blocks);
    lamps=Array.from(regions.values()).flatMap(r=>r.lights);
    dirty=true;
  }
  function add(index) {
    if(index<0 || index>=places.length || regions.has(index)) return;
    const region=makeRegion(index,materials);
    regions.set(index,region);
    scene.add(region.root);
    refreshSets();
  }
  function prepare(index) {
    current=index;
    for (const [i,region] of regions) {
      if(Math.abs(i-index)>1) {
        releaseRegion(region);
        regions.delete(i);
      }
    }
    add(index);
    refreshSets();
    cooldown=1.4;
    // Warm only immediate neighbours, one per idle slot. All farther regions are
    // unloaded. No network, scene-wide rebuild or loading screen at a boundary.
    const warm=i=>{
      if(Math.abs(current-i)>1 || i<0 || i>=places.length) return;
      const run=()=>{ if(Math.abs(current-i)<=1) add(i); };
      if(window.requestIdleCallback) requestIdleCallback(run,{timeout:850});
      else setTimeout(run,120);
    };
    warm(index+1);
    warm(index-1);
  }
  function resize(){
    const w=Math.max(1,canvas.clientWidth), h=Math.max(1,canvas.clientHeight);
    camera.aspect=w/h;
    camera.fov=camera.aspect<.83?64:53;
    camera.updateProjectionMatrix();
    const cap=lastQuality==='high'?3000000:lastQuality==='performance'?800000:1740000;
    const pixelRatio=Math.min(Math.sqrt(cap/(w*h)),window.devicePixelRatio||1,1.75)*scale;
    renderer.setSize(Math.round(w*pixelRatio),Math.round(h*pixelRatio),false);
  }
  function quality(state) {
    if (lastQuality!==state.quality) {
      lastQuality=state.quality;
      scale=1;
      totalElapsed=frames=lowWindows=fastWindows=0;
      cooldown=1.4;
      resize();
    }
    if (lastQuality==='high' || state.frameDt>.32 || state.idle) return;
    if(cooldown>0) { cooldown-=state.frameDt; return; }
    frames++;
    totalElapsed+=state.frameDt;
    if(totalElapsed<1.15) return;
    const fps=frames/totalElapsed;
    lowWindows=fps<36?lowWindows+1:0;
    fastWindows=fps>55?fastWindows+1:0;
    const next=clamp(scale+(lowWindows>=2?-.13:fastWindows>=5?.075:0),.58,1);
    if(Math.abs(scale-next)>.001) {
      scale=next;
      lowWindows=fastWindows=0;
      cooldown=2;
      resize();
    }
    frames=totalElapsed=0;
  }
  function placeCamera(state,y) {
    const vista=state.reduced?0:smooth(lastStep-24,lastStep-6,state.s);
    const targetDist=state.boating?7.9:7.18+2.1*vista;
    const targetHeight=state.boating?1.8:2.19+.44*vista;
    const k=dirty || state.reduced?1:1-Math.exp(-state.dt*8.4);
    // Leave a clear sightline to the star beside the rider. The Corniche
    // already has its own oblique view across the water.
    const place = places[state.index];
    const side = place.yaw ? 0 : -Math.sign(place.point[0]);
    const shoulder = side * (camera.aspect<.8?.063:.11);
    // Keep a stable angle while accelerating and braking. The rider moves
    // independently of the camera, even at a full stride.
    orbit=mix(orbit,!state.boating && !state.reduced ? shoulder : 0,k);
    const dx=-Math.sin(state.yaw+orbit), dz=Math.cos(state.yaw+orbit);
    let open=targetDist;
    // Keep the camera on the near side of buildings when crossing a narrow lane.
    for(let t=.75;t<targetDist;t+=.34) {
      const camX=state.x+dx*t, camS=state.s-dz*t;
      if(Math.abs(camX)>39.8||camS<firstStep+1||camS>lastStep-1) continue;
      if (camS<60 && camX< -3 && camX> -11) continue;
      if (!canStand(camX,camS,blocks,.08)) {
        open=Math.max(1.3,t-.23);
        break;
      }
    }
    distance=open<distance?open:mix(distance,open,k);
    height=mix(height,targetHeight,k);
    const cx=state.x+dx*distance, cz=-state.s+dz*distance;
    const cameraY=Math.max(terrainY(cx,-cz)+.53,y+height+Math.tan(state.pitch)*distance);
    camera.position.set(cx,cameraY,cz);
    forward.set(state.x,y+height,-state.s);
    if (state.arrival > 0) {
      // Bring the aerial view down through the centre of the oasis path.
      // Movement stays live and shortens the approach to the normal camera.
      const lift = smooth(0,1,state.arrival);
      camera.position.y += lift * 10.8;
      camera.position.z += lift * 4.6;
      forward.y += lift * 1.6;
      forward.z -= lift * 6;
    }
    camera.lookAt(forward);
  }
  function render(state) {
    lastState=state;
    quality(state);
    if (state.flight) {
      air ??= createAir(materials);
      return air.render(renderer, state, camera.aspect);
    }
    if(current!==state.index) prepare(state.index);
    const y=footHeight(state.x,state.s);
    placeCamera(state,y);
    setSky(state,camera);
    setLight(state,y,dirty);
    materials.windows.opacity=Math.min(.91,state.night*.91+state.twilight*.36);
    materials.windows.visible=materials.windows.opacity>.005;
    water(state);
    birds(state,y);
    wildlife(state);
    falcon(state);
    effects(state,camera,y,lamps);
    traveller.root.position.set(state.x,y,-state.s);
    traveller.root.rotation.y=-state.heading;
    traveller.update(state);
    renderer.render(scene,camera);
    dirty=false;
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
    current=-5;
    const used=new Set();
    for (const view of air ? [scene, air.scene] : [scene]) view.traverse(object=>{
      if(object.geometry) object.geometry.dispose();
      if(object.material) used.add(object.material);
    });
    for(const mat of used) { mat.map?.dispose(); mat.dispose(); }
    renderer.dispose();
  }
  return { backend,render,prepare,resize,pick,dispose,get blocks(){return blocks;} };
}
