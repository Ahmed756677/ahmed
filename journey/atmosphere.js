import * as T from './vendor/three.js';
import { randomSeed, canalLights, places, spacing, stops, seaStart, seaEnd, gulfCenter, lastStep, mix, smooth } from './places.js';
import { waterSheet } from './land.js';
import { swell } from './tide.js';

// The eight points follow a continuous course over Asir. Allocate this only
// once. Completing the collection changes the light, never the sky texture.
function starPath() {
  const points=[[1595,439],[1577,412],[1551,422],[1539,398],[1522,381],[1505,399],[1486,391],[1471,372]];
  const canvas=document.createElement('canvas');
  canvas.width=1024; canvas.height=512;
  const g=canvas.getContext('2d');
  g.scale(6,6);
  g.translate(-1453,-360);
  g.strokeStyle='rgba(255,215,126,.82)';
  g.lineWidth=.6;
  g.beginPath();
  for(const [x,y] of points)g.lineTo(x,y);
  g.stroke();
  g.fillStyle='#fff3cb';
  for(const [x,y] of points){
    g.shadowBlur=24;g.shadowColor='#ffaf30';
    g.beginPath();g.arc(x,y,1.9,0,Math.PI*2);g.fill();
    g.shadowBlur=0;
    g.fillRect(x-4,y-.2,8,.4);g.fillRect(x-.2,y-4,.4,8);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const ribbon=new T.Mesh(new T.PlaneGeometry(82,41),new T.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,fog:false,side:T.DoubleSide,toneMapped:false,
  }));
  ribbon.renderOrder=-18;
  return ribbon;
}

// Celestial lights are part of the sky, at infinity. A finite billboard
// would otherwise intersect a distant peak or illuminate half a hillside.

export function makeSky(scene,maps) {
  const { texture,uniform,mix:blend,uv,vec2,vec3,smoothstep }=T.TSL;
  const dusk=uniform(0), darkness=uniform(0), drift=uniform(0);
  const material=new T.MeshBasicNodeMaterial({
    side:T.BackSide,fog:false,depthWrite:false,toneMapped:false
  });
  // Only sky is sampled above the horizon. Below it, blend to the current
  // atmospheric colour so no distant photographic horizon leaks into a pass.
  // Sun and moon keep their bearings. Cloud banks thin over the desert
  // plateau and gather over the highlands. Interpolate the *radiance*
  // between two sectors of sky, so the clouds do not spin as we travel.
  const layers=uniform(new T.Vector4());
  const blue=uniform(new T.Color()),low=uniform(new T.Color());
  const bank=places.map(({sky},i)=>({
    high:new T.Color(sky[0]),low:new T.Color(sky[1]),
    phase:[0,.157,.302,.797,.632,.088,.517,.219][i],
    cover:[.92,.74,.32,.55,.47,.61,.82,.98][i]
  }));
  const coords=vec2(uv().x.add(drift),uv().y.max(.507));
  const skyA=texture(maps.daylight,coords.add(vec2(layers.x,0))).rgb;
  const skyB=texture(maps.daylight,coords.add(vec2(layers.y,0))).rgb;
  const clear=blend(low,blue,smoothstep(.496,.713,uv().y)).mul(vec3(.77,.76,.83));
  const day=blend(clear,blend(skyA,skyB,layers.z).mul(vec3(1.02,1.14,1.25)),layers.w);
  const duskBlue=texture(maps.afterglow,coords).rgb.mul(vec3(1.34,1,.96));
  const night=texture(maps.starlight,vec2(uv().x,uv().y.mul(.75).add(.24))).rgb.mul(vec3(.43,.66,1.08));
  const horizon=uniform(new T.Color(places[0].haze));
  const cloudUV=vec2(uv().x.mul(2).sub(.4).abs().sub(1).abs().oneMinus(),uv().y.sub(.487).mul(4.31).clamp(.01,.99));
  const late=texture(maps.copper,cloudUV).rgb;
  const evening=blend(duskBlue,late,.63);
  const sky=blend(blend(day,evening,dusk),night.add(late.mul(vec3(.13,.29,.5))),darkness);
  const sunDirection=uniform(new T.Vector3()),moonDirection=uniform(new T.Vector3());
  const sunlight=uniform(0);
  // The full-resolution sky and the low-resolution scattering pass share
  // one celestial direction. It is never attached to the player's camera.
  scene.userData.sunDirection=sunDirection.value;
  scene.userData.sunVector=sunDirection;
  const ray=T.TSL.normalize(T.TSL.positionLocal);
  const disc=ray.sub(sunDirection).length();
  const white=smoothstep(.012,.0147,disc).oneMinus().mul(4);
  const corona=smoothstep(.01,.086,disc).oneMinus().pow(3).mul(.713)
    .add(smoothstep(0,.35,disc).oneMinus().pow(2).mul(.32));
  const sun=vec3(1,.816,.526).mul(white.add(corona)).mul(sunlight);
  const phase=ray.sub(moonDirection);
  const radius=phase.length();
  const crescent=smoothstep(.011,.0127,radius).oneMinus()
    .mul(smoothstep(.0108,.012,phase.sub(vec3(.005,.0037,0)).length()));
  const moon=vec3(.84,.896,1).mul(crescent.mul(2.2).add(smoothstep(0,.128,radius).oneMinus().pow(3).mul(.21)));
  material.colorNode=blend(horizon,sky,smoothstep(.474,.548,uv().y)).add(sun).add(moon.mul(darkness));
  const dome=new T.Mesh(new T.SphereGeometry(178,64,32),material);
  dome.frustumCulled=false;
  dome.renderOrder=-20;
  const constellation=starPath();
  scene.add(dome,constellation);
  return (state,cam) => {
    horizon.value.copy(scene.fog.color);
    const i=Math.min(bank.length-2,Math.max(0,Math.floor(state.s/spacing)));
    const a=bank[i],b=bank[i+1],t=smooth(i*spacing+49,(i+1)*spacing-49,state.s);
    blue.value.copy(a.high).lerp(b.high,t);
    low.value.copy(a.low).lerp(b.low,t);
    layers.value.set(a.phase,b.phase,t,mix(a.cover,b.cover,t));
    drift.value=(state.time*.00023)%1;
    constellation.visible=(state.collection ?? state.earned).size===places.length && state.night>.05;
    if(constellation.visible) {
      constellation.material.opacity=state.night;
      constellation.position.copy(cam.position);
      constellation.position.y+=46;
      constellation.position.z-=128;
      constellation.lookAt(cam.position);
    }
    darkness.value=state.night;
    dusk.value=state.twilight;
    dome.position.copy(cam.position);
    const h=state.sunHeight;
    const bearing=localSun(sunAngles,state.s);
    sunDirection.value.set(1.08*Math.sin(bearing),sunSlope(state),-1.08*Math.cos(bearing)).normalize();
    sunlight.value=smooth(-.19,.035,h);
    moonDirection.value.set(.044,.105-.18*h,-1).normalize();
  };
}

// Re-project the actual bank, rigging and buildings across the water plane.
// Reuse the last projection between updates, so turning the camera does not
// drag the reflected bank with it. The regular water shader is self-contained.
function waterMirror(renderer, scene) {
  if(!renderer.backend.isWebGPUBackend)return null;
  const camera=new T.PerspectiveCamera();
  camera.coordinateSystem=renderer.coordinateSystem;
  const wide=innerWidth>=1080&&(navigator.deviceMemory??8)>=8;
  const target=new T.RenderTarget(wide?1440:640,wide?900:400,{type:T.HalfFloatType});
  const projection=T.TSL.uniform(new T.Matrix4());
  const weights=[0,1,2].map(()=>T.TSL.uniform(0));
  const line=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4();
  const direction=new T.Vector3(),origin=new T.Vector3();
  const lastDirection=new T.Vector3(),lastOrigin=new T.Vector3();
  const visible=[false,false,false];
  let sheet=-1,stamp=-1,broken=false;
  function sample(position,normal,id) {
    const canal=id===0;
    const {texture,vec2,vec4,smoothstep}=T.TSL;
    const projected=projection.mul(vec4(position,1));
    const shift=normal.xz.mul(vec2(canal?.045:.033,canal?.153:.065));
    const coord=projected.xy.div(projected.w.max(.001)).mul(.5).add(.5).add(shift);
    const edge=coord.x.min(coord.y).min(coord.x.oneMinus()).min(coord.y.oneMinus());
    const amount=weights[id].mul(smoothstep(.003,.069,edge)).mul(smoothstep(.15,.42,projected.w));
    return {tint:texture(target.texture,vec2(coord.x,coord.y.oneMinus())).rgb,amount};
  }
  function update(state,view,sheets,force) {
    for(const weight of weights)weight.value=0;
    if(broken || state.tier<3 || state.reception || state.reserve)return;
    const id=state.index===0?0:state.boating?1:state.index===stops.eastern?2:-1;
    if(id<0 || !sheets[id].visible || (id===0 && Math.abs(state.x+6)>23))return;
    const waterLevel=sheets[id].geometry.attributes.position.getY(0);
    if(view.position.y-waterLevel<.2)return;
    view.updateMatrixWorld();
    view.getWorldDirection(direction);
    // Large camera motion invalidates the reflected frustum immediately.
    // An idle shore needs only a few refreshes a second.
    const elapsed=state.time-stamp;
    const interval=state.idle?.134:state.frameDt>.022?.112:wide&&state.frameDt<.016?.031:.052;
    if(!force && sheet===id && elapsed>=0 && elapsed<interval &&
       lastDirection.dot(direction)>.997 && lastOrigin.distanceToSquared(view.position)<.52){
      weights[id].value=1;
      return;
    }
    lastDirection.copy(direction);
    lastOrigin.copy(view.position);
    origin.copy(view.position);
    origin.y=2*waterLevel-origin.y;
    direction.y=-direction.y;
    camera.position.copy(origin);
    camera.up.set(0,1,0).applyQuaternion(view.quaternion);
    camera.up.y=-camera.up.y;
    camera.lookAt(direction.add(origin));
    camera.near=view.near; camera.far=view.far;
    camera.fov=view.fov; camera.aspect=view.aspect;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    // Oblique near plane, in the WebGPU zero-to-one clip volume. Geometry
    // underneath the bank can't hide objects seen from the reflected eye.
    line.normal.set(0,1,0);
    line.constant=-waterLevel-.012;
    line.applyMatrix4(camera.matrixWorldInverse);
    const n=line.normal;
    clip.set(n.x,n.y,n.z,line.constant);
    corner.set(Math.sign(n.x),Math.sign(n.y),1,1).applyMatrix4(camera.projectionMatrixInverse);
    const divisor=clip.dot(corner);
    if(divisor<.0001)return;
    clip.multiplyScalar(1/divisor);
    const p=camera.projectionMatrix.elements;
    p[2]=clip.x;p[6]=clip.y;p[10]=clip.z;p[14]=clip.w;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    projection.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const previous=renderer.getRenderTarget();
    for(let i=0;i<sheets.length;i++){visible[i]=sheets[i].visible;sheets[i].visible=false;}
    try {
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      weights[id].value=1;
      sheet=id;
      stamp=state.time;
    } catch(error) {
      broken=true;
      console.warn('Using the lighter water reflection.',error);
    } finally {
      renderer.setRenderTarget(previous);
      for(let i=0;i<sheets.length;i++)sheets[i].visible=visible[i];
    }
  }
  return {sample,update,dispose:()=>target.dispose()};
}

// The same tiny node graph is compiled to WGSL on WebGPU and GLSL on WebGL 2.
// World-space waves keep the highlights anchored as the traveller moves.
export function makeWater(scene,maps,renderer) {
  const mirror=waterMirror(renderer,scene);
  const {positionWorld,positionLocal,uniform,color,sin,cos,mix:blend,smoothstep,vec3,vec2,
    cameraPosition,normalize,texture,reflect,dot,pow}=T.TSL;
  const time=uniform(0),dark=uniform(0),warm=uniform(0),detail=uniform(.7),beacon=uniform(0);
  const hull=uniform(new T.Vector4()),pace=uniform(0);
  const sheets=['canal','sea','gulf'].map((kind,id)=>{
    const sea=kind==='sea',gulf=kind==='gulf';
    const material=new T.MeshBasicNodeMaterial({side:T.DoubleSide});
    const x=positionWorld.x,z=positionWorld.z;
    const clock=time.mul(sea?1:gulf?.62:.35);
    const weight=sea?1:gulf?.52:.15;
    let elevation=positionLocal.x.mul(0),sx=x.mul(0),sz=z.mul(0);
    for(const [kx,kz,w,a] of swell) {
      const argument=positionLocal.x.mul(kx).add(positionLocal.z.mul(kz)).add(clock.mul(w));
      const derivative=cos(x.mul(kx).add(z.mul(kz)).add(clock.mul(w))).mul(a*weight);
      elevation=elevation.add(sin(argument).mul(a*weight));
      sx=sx.add(derivative.mul(kx));
      sz=sz.add(derivative.mul(kz));
    }
    material.positionNode=positionLocal.add(vec3(0,elevation,0));
    // Capillary waves move obliquely across the main swell. Independent
    // directions prevent the regular parallel bands of a single sine wave.
    const planar=vec2(x,z);
    const wind=clock.mul(.04);
    const ripple=texture(maps.swell,planar.mul(sea?.085:gulf?.122:.24).add(vec2(wind.mul(-.42),wind))).rgb.sub(.5);
    const cross=texture(maps.swell,vec2(x.mul(.27).sub(z.mul(.18)),x.mul(.18).add(z.mul(.27)))
      .add(vec2(wind.mul(.76),wind.mul(.21)))).rgb.sub(.5);
    const noise=ripple.b.mul(.58).add(cross.b.mul(.22));
    const small=sea||gulf?detail.mul(.19).add(.126):detail.mul(.16).add(.073);
    const flow=sea?.438:gulf?.285:.158;
    const n=normalize(vec3(sx.negate().add(ripple.r.mul(flow)).add(cross.g.mul(small)),1,
      sz.negate().add(ripple.g.mul(flow)).sub(cross.r.mul(small))));

    const eye=normalize(cameraPosition.sub(positionWorld));
    const refl=reflect(eye.negate(),n);
    const facing=dot(eye,n).clamp();
    const fresnel=pow(facing.oneMinus(),sea?3.94:gulf?3.41:3.13).mul(.807).add(.057);
    const ray=scene.userData.sunVector;
    const alignment=dot(refl,ray).clamp();
    const glitter=pow(alignment,1053).mul(8.7).add(pow(alignment,82).mul(.32));
    const lens=vec2(refl.x.mul(.27).add(.38),refl.y.mul(.42).add(.49));
    const sky=texture(maps.daylight,lens).rgb.mul(vec3(.47,.73,1.06));
    const horizon=blend(blend(sky,color(0xf7b27a),warm.mul(.77)),color(0x263954),dark);
    const abyss=color(sea?0x00243c:gulf?0x00354c:0x111f1b);
    const shallow=color(sea?0x0dada9:gulf?0x1a787b:0x2e5e50);
    const refracted=planar.add(vec2(n.x,n.z).mul(sea?.875:.38));
    const sand=texture(maps.sand,refracted.mul(.081)).r;
    const coral=texture(maps.basalt,refracted.mul(.056)).rgb;
    const shoal=texture(maps.basalt,refracted.mul(.017)).r;
    const reefs=shoal.mul(5.7).add(coral.g.mul(3.45)).add(noise)
      .add(cos(x.mul(.31).add(z.mul(.17))).mul(.37)).sub(.73);
    const depth=sea?T.TSL.attribute('color','vec3').x:T.TSL.float(0);
    const reef=depth.oneMinus();
    const lagoon=sea?smoothstep(.09,1.48,reefs.mul(.53).add(reef.mul(1.02))):
      smoothstep(-.54,1.45,reefs);
    const turquoise=blend(abyss,shallow,lagoon);
    const rock=coral.mul(vec3(.54,.95,.86)).add(vec3(.016,.054,.041));
    const bed=blend(turquoise,rock,smoothstep(1.04,1.85,reefs).mul(reef).mul(sea?.63:.52));
    // Intersect two refracted, counter-moving wave fields on the shelf.
    // Thin light caustics and pale sand give way to blue as the water
    // column deepens. The Gulf is more turbid than the offshore reef.
    const caustic=sin(refracted.x.mul(3.2).add(clock.mul(.71)).add(n.z.mul(8.6)))
      .add(cos(refracted.y.mul(3.74).sub(clock).add(n.x.mul(9.1))));
    const seaBed=bed.mul(sand.add(.66)).add(smoothstep(1.68,2,caustic).mul(lagoon).mul(.062));
    let column=seaBed;
    if(sea){
      const flow=texture(maps.swell,refracted.mul(.171).add(vec2(wind,wind.mul(-.37)))).rg.sub(.5);
      const spray=texture(maps.swell,refracted.yx.mul(.21).add(flow.mul(.139)).sub(vec2(wind.mul(.68),wind))).rg.sub(.5);
      const net=flow.x.add(spray.y).abs().min(flow.y.sub(spray.x).abs());
      const line=smoothstep(.006,.051,net).oneMinus();
      const path=depth.add(noise.mul(.11)).max(0).div(facing.mul(.27).add(.72));
      const transmission=vec3(-4.92,-1.62,-1.14).mul(path).exp();
      const pockets=smoothstep(.015,.331,coral.r.mul(.64).add(shoal.mul(.74)));
      const coralSand=blend(vec3(.194,.329,.262),vec3(.392,.622,.571),pockets);
      const forks=line.mul(detail).mul(reef.mul(.76).add(.18));
      const lime=coralSand.mul(sand.mul(1.57).add(.49))
        .mul(forks.mul(.88).add(.71)).mul(transmission);
      const reefFlat=reef.mul(1.57).add(.066).clamp();
      column=blend(seaBed,lime.add(vec3(.002,.121,.151)),reefFlat.mul(.73));
    }
    if(gulf)column=column.mul(vec3(.89,1.105,.946)).add(vec3(.004,.017,.019));
    const tidal=blend(column,color(0x9e653d),warm.mul(.17));
    const pool=blend(tidal,tidal.mul(vec3(.073,.137,.22)),dark);
    let result=blend(pool,horizon,fresnel).mul(ripple.b.mul(.55).add(.965));
    const crest=smoothstep(.31,.6,ripple.b.add(cross.b.mul(.36))).mul(smoothstep(.04,.31,cross.r));
    if(sea){
      // Resolve the moving waterline in hull coordinates. The shadow stays
      // attached in a turn, while the particle trail remembers the old course.
      const delta=planar.sub(hull.xy);
      const side=delta.x.mul(hull.w).add(delta.y.mul(hull.z));
      const aft=delta.y.mul(hull.w).sub(delta.x.mul(hull.z));
      const end=aft.add(.176);
      const outline=side.mul(side).mul(2.53).add(end.mul(end).mul(.317));
      const shade=smoothstep(.38,2.37,outline.add(noise.mul(.64))).oneMinus();
      const chine=smoothstep(.02,.38,outline.sub(1).add(noise).abs()).oneMinus();
      const runs=aft.add(1.82);
      const wake=side.abs().sub(runs.mul(.284)).sub(.102).add(noise.mul(1.13));
      const vee=smoothstep(.024,.274,wake.abs()).oneMinus()
        .mul(smoothstep(0,.64,runs)).mul(smoothstep(1.04,7,runs).oneMinus());
      const churn=smoothstep(.05,.82,side.add(noise.mul(.74)).abs()).oneMinus()
        .mul(smoothstep(1.29,1.71,aft)).mul(smoothstep(2.1,5.6,aft).oneMinus());
      const foam=chine.mul(pace.mul(.42).add(.21)).add(vee.add(churn.mul(.75)).mul(pace))
        .mul(smoothstep(-.17,.26,noise.add(ripple.g.mul(.51))));
      const breaking=smoothstep(.43,.93,reef.add(noise.mul(.62))).mul(reef)
        .mul(smoothstep(.29,.67,ripple.b.add(cross.b).add(crest.mul(.41))));
      const shoals=color(0x8bb8a3).mul(reef.pow(2)).mul(.64).mul(dark.oneMinus());
      result=blend(result.add(shoals).mul(shade.mul(-.63).add(1)),blend(color(0xe1fdff),color(0x355566),dark),
        crest.mul(.37).add(foam).add(breaking.mul(.85)).clamp());
    }
    if(kind==='canal'){
      const grove=texture(maps.palm,planar.mul(vec2(.32,.043)).add(n.xz.mul(.57))).g;
      // Sample the line of palms from the reflected ray. Dark vertical
      // gaps stretch across the current, broken by the short surface waves.
      const overhead=planar.add(refl.xz.mul(3.4).div(refl.y.abs().add(.34)));
      const foliage=texture(maps.fibres,overhead.mul(vec2(.15,.104))).r;
      const shade=smoothstep(.023,.284,grove.add(foliage.mul(.53))).mul(.64).add(.41);
      const bankLight=smoothstep(.11,.31,foliage.add(cross.r.mul(.18))).mul(.29);
      const sunlit=blend(color(0xbbd2d2),color(0x1f3046),dark);
      const reed=blend(color(0x19332b),color(0x172439),dark);
      const current=blend(reed,result.mul(shade),.44);
      result=blend(current,sunlit,bankLight.mul(fresnel.add(.19)));
    }
    if(mirror){
      const canal=kind==='canal';
      const reflected=mirror.sample(positionWorld,n,id);
      const amount=fresnel.mul(canal?1.12:.81).add(canal?.405:.083).min(.938);
      const colour=reflected.tint.mul(canal?vec3(.75,.826,.79):vec3(.88,.95,1));
      result=blend(result,colour,reflected.amount.mul(amount).mul(crest.mul(-.64).add(1)));
    }
    const shine=blend(color(0xffefd8),color(0xc7deff),dark);
    result=result.add(shine.mul(glitter).mul(dark.mul(-.81).add(.94)));
    if(!sea) {
      const band=gulf?z.add(gulfCenter).add(9):z.sub(5);
      const mirror=smoothstep(.01,gulf?2.8:.68,band.add(noise.mul(14)).abs()).oneMinus();
      result=result.add(color(gulf?0xffdf9d:0xffcf83).mul(mirror).mul(beacon).mul(cross.r.add(.188).max(0)));
    }
    if(kind==='canal') {
      // The reflection stretches towards the eye as the viewing angle drops.
      // Its glints split over the same small normals that carry the sky.
      let lamps=x.mul(0);
      for(const light of canalLights){
        const lamp=vec3(light.x,places[0].height+light.y,light.z).sub(positionWorld);
        const ray=dot(refl,normalize(lamp)).clamp();
        lamps=lamps.add(pow(ray,146).mul(1.65).add(pow(ray,32).mul(.105)));
      }
      result=result.add(color(0xffae52).mul(lamps).mul(dark.add(warm.mul(.5))));
    }
    material.colorNode=result;
    const object=new T.Mesh(waterSheet(kind),material);
    scene.add(object);
    return object;
  });
  function update(state){
    time.value=state.time;
    dark.value=state.night;
    warm.value=state.twilight;
    detail.value=[.12,.37,.65,1][state.tier??2];
    beacon.value=state.earned.has(state.index)?1:0;
    hull.value.set(state.boating?state.x:-500,-state.s,Math.sin(state.heading),Math.cos(state.heading));
    pace.value=state.boating?Math.min(1,state.speed/6.5):0;
    sheets[0].visible=state.s<175;
    sheets[1].visible=state.s>seaStart-158 && state.s<seaEnd+158;
    sheets[2].visible=Math.abs(state.s-gulfCenter)<190;
  }
  update.reflect=(state,camera,force)=>mirror?.update(state,camera,sheets,force);
  update.dispose=()=>mirror?.dispose();
  return update;
}

// A small periodic volume stores signed density and in-scattered light.
// The field is shared by all slices and sampled in world space. Looking
// across the rail reveals gaps and parallax between the folds in the fog.
function valleyDensity(){
  const n=48, stride=n*n, voxels=stride*n, rand=randomSeed(31441);
  const field=new Float32Array(voxels);
  for(const period of [3,6,12,24]){
    const lattice=Float32Array.from({length:period**3},()=>rand()-.5);
    const scale=period/n,amplitude=(3/period)**.72;
    const ease=t=>t*t*(3-2*t);
    for(let k=0;k<n;k++){
      const z=k*scale,a=Math.floor(z),b=(a+1)%period;
      const z0=a*period*period,z1=b*period*period,w=ease(z-a);
      for(let j=0;j<n;j++){
        const y=j*scale,c=Math.floor(y),d=(c+1)%period,v=ease(y-c);
        const aa=z0+c*period,ab=z0+d*period,ba=z1+c*period,bb=z1+d*period;
        for(let i=0;i<n;i++){
          const x=i*scale,p=Math.floor(x),q=(p+1)%period,u=ease(x-p);
          const front=mix(mix(lattice[aa+p],lattice[aa+q],u),mix(lattice[ab+p],lattice[ab+q],u),v);
          const back=mix(mix(lattice[ba+p],lattice[ba+q],u),mix(lattice[bb+p],lattice[bb+q],u),v);
          field[k*stride+j*n+i]+=amplitude*mix(front,back,w);
        }
      }
    }
  }
  const data=new Uint8Array(voxels*4);
  const pack=t=>Math.round(255*Math.max(0,Math.min(1,t)));
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const k=z*stride+y*n+x;
    const ahead=field[((z+n-2)%n)*stride+((y+2)%n)*n+(x+1)%n];
    const far=field[((z+n-6)%n)*stride+((y+4)%n)*n+(x+3)%n];
    data[k*4]=pack(.53+field[k]*.873);
    data[k*4+1]=pack(.49+.91*(field[k]-ahead)+.41*(field[k]-far));
    data[k*4+2]=pack(.5+far*.84);
    data[k*4+3]=255;
  }
  const volume=new T.Data3DTexture(data,n,n,n);
  volume.wrapS=volume.wrapT=volume.wrapR=T.RepeatWrapping;
  volume.magFilter=volume.minFilter=T.LinearFilter;
  volume.needsUpdate=true;
  return volume;
}

function makeValleyMist(scene) {
  const density=valleyDensity();
  const {texture3D,uniform,positionWorld:p,smoothstep,mix:blend,vec3}=T.TSL;
  const amber=new T.Color(0xffbc89),midnight=new T.Color(0x577098);
  const day=new T.Color(0xfbeedf);
  const light=uniform(day.clone()),motion=uniform(0),strength=uniform(0);
  const material=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,fog:false});
  const delta=p.z.negate().sub(lastStep);
  const y=p.y.sub(places[stops.asir].height);
  const q=vec3(p.x.add(motion).mul(.017),y.mul(.044),delta.mul(.022));
  const broad=texture3D(density,q).rgb;
  const tuft=texture3D(density,q.zxy.mul(3.24).add(motion.mul(.002))).rg;
  const edge=smoothstep(7,23,delta).mul(smoothstep(69,90,delta).oneMinus());
  const fall=y.add(6.31).add(broad.b.sub(.5).mul(5.63)).abs();
  const shape=broad.r.mul(.816).add(tuft.r.mul(.266)).sub(fall.mul(.071));
  const scatter=smoothstep(.135,.591,shape).mul(edge);
  const sunward=broad.g.mul(.72).add(tuft.g.mul(.28)).add(y.mul(.037)).add(.22).clamp();
  material.colorNode=blend(vec3(.27,.408,.599),vec3(1.19,1.153,1.09),sunward).mul(light);
  material.opacityNode=scatter.mul(strength);
  const positions=[],triangles=[];
  // Far to near. The ordering is stable because every camera which can see
  // the shelf is on the village side of all the slices.
  for(let i=0;i<24;i++) {
    const j=i;
    const z=-lastStep-88+j*3.42,k=i*4;
    const h=places[stops.asir].height;
    positions.push(-141,h-17,z,141,h-17,z,141,h+6.9,z,-141,h+6.9,z);
    triangles.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  for(const step of [2,3])for(let k=0;k<24;k+=step)
    triangles.push(...triangles.slice(k*6,k*6+6));
  geometry.setIndex(triangles);
  const bank=new T.Mesh(geometry,material);
  bank.name='Sarawat · cloud inversion';
  scene.add(bank);
  material.addEventListener('dispose',()=>density.dispose());
  return state=>{
    bank.visible=state.s>lastStep-85;
    if(!bank.visible)return;
    const step=state.tier>=2?1:state.tier===1?2:3;
    geometry.setDrawRange(step===1?0:step===2?144:216,144/step);
    light.value.copy(day).lerp(amber,state.twilight).lerp(midnight,state.night);
    motion.value=state.reduced?0:state.time*.193;
    strength.value=(step===1?.102:step===2?.19:.28)*smooth(lastStep-85,lastStep-15,state.s);
  };
}

// The trail turns between towns. Resolve the local azimuth continuously
// through the pass. The disc, shadow projection and water glints all read
// the same angle. Keep a low sun in the gardens, rake the walls in Najd and
// the canyon obliquely, and give the Sarawat a cooler diffuse sky.
const sunAngles=[.387,.745,-1.046,.876,-1.22,.737,.46,-1.05];
const altitudes=[.293,.532,.459,.581,.546,.908,.58,.482];
const lightLevels=[7.05,6.07,6.19,6.48,6.27,6.67,6.89,5.83];
const skyStrength=[.936,.974,.902,.887,.848,.917,1.017,1.036];
const sunColors=[0xffe2b9,0xfff1d8,0xffdbac,0xffe1c0,0xffdeac,0xffebce,0xfff1d6,0xffedcf].map(v=>new T.Color(v));
const skyColors=[0xe1ecfa,0xd1e9ff,0xcfdeed,0xc0d7f9,0xd5ddfc,0xdfeeff,0xc5e6ff,0xcadff8].map(v=>new T.Color(v));
function localSun(table,s) {
  const i=Math.max(0,Math.min(table.length-2,Math.floor(s/spacing)));
  const t=smooth(i*spacing+44,(i+1)*spacing-44,s);
  return mix(table[i],table[i+1],t);
}
function sunSlope(state){
  const h=state.sunHeight;
  return h>=0?.105+h*localSun(altitudes,state.s):.105+.71*h;
}

export function makeLighting(scene,renderer) {
  const updateMist=makeValleyMist(scene);
  const lamplight=new T.PointLight(0xffb566,0,12,1.8);
  const bounce=new T.PointLight(0xffc983,0,9,1.8);
  scene.add(lamplight,bounce);
  const fill=new T.HemisphereLight(0xc6ddff,0xe6b398,1.32);
  const sun=new T.DirectionalLight(0xffdfac,4.2);
  const fog=new T.FogExp2(places[0].haze,.012);
  scene.fog=fog;
  scene.add(fill,sun,sun.target);
  sun.castShadow=true;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const shadow=sun.shadow;
  // Reserve memory for a denser atlas on desktop GPUs. The shadow camera
  // follows the actor in two-metre increments, independent of drawing size.
  const atlas=renderer.backend.device&&innerWidth>=1080&&
    (navigator.deviceMemory??8)>=8&&renderer.backend.device.limits.maxTextureDimension2D>=8192?4096:2048;
  shadow.mapSize.set(atlas,atlas);
  Object.assign(shadow.camera,{ left:-33,right:33,top:33,bottom:-33,near:2,far:148 });
  shadow.camera.updateProjectionMatrix();
  shadow.bias=-.000128;
  shadow.radius=atlas/1030;
  shadow.normalBias=atlas>=4096?.012:.018;
  shadow.autoUpdate=false;
  shadow.needsUpdate=true;
  const skyColor = new T.Color();
  const floorColor = new T.Color();
  let previousMode,previousTier,shadowTick=0;
  const sunsetHaze=new T.Color(0xba8181);
  const moonHaze=new T.Color(0x2c3b57);
  const sunsetFill=new T.Color(0xffdfca);
  const moonFill=new T.Color(0x9dbaff);
  const groundDusk=new T.Color(0xb06664);
  const groundNight=new T.Color(0x605973);
  const gold=new T.Color(0xffaa5a);
  const silver=new T.Color(0x94bfff);
  let lastX=Infinity,lastS=Infinity,refresh=true;
  return (state, playerY, force=false)=>{
    updateMist(state);
    const { night, twilight,tier=2 }=state;
    const berth=state.reception;
    const place=places[state.index];
    bounce.color.set(berth?0xffddba:0xffc983);
    const powered=state.earned.has(state.index);
    const nearby=state.distance<19 && powered;
    const glow=nearby?[1.5,8,15,2,3,12,5,3][state.index]:0;
    lamplight.position.set(berth?-.56:place.point[0],berth?playerY+2.26:place.height+place.point[1]+.39,
      berth?22.63:-(state.index*spacing-place.point[2]));
    lamplight.intensity=berth?12.9:glow;
    bounce.position.set(berth?.64:state.x+2,playerY+2.68,berth?24.14:-state.s+1.54);
    bounce.intensity=berth?3.48:tier>=2?1.47+night*.67:0;
    const t=force || state.reduced || state.reception || state.skyMode!==previousMode?1:1-Math.exp(-state.dt*4);
    previousMode=state.skyMode;
    fog.color.lerp(skyColor.set(state.boating?0x7d9daf:state.index===stops.asir?0x94acbd:state.index===0?0xffd4a1:places[state.index].haze).lerp(sunsetHaze,twilight).lerp(moonHaze,night),t);
    const high=state.index===stops.asir;
    const coast=state.index===stops.sea || state.index===stops.eastern;
    // Keep the far shoreline legible without bleaching its silhouette.
    // Dust and salt haze veil the distant seam as a new district comes into
    // view, falling away once its own palace, hills or waterfront are near.
    const seam=Math.abs(state.s-Math.round(state.s/spacing)*spacing);
    const trail=state.index===0&&state.s<0||high&&state.s>stops.asir*spacing;
    const dust=trail?0:smooth(28,46,seam)*smooth(83,65,seam);
    const native=high?.00711:state.boating?.00634:coast?.00621:state.index===0?.00718:
      state.index===stops.jeddah?.0068:state.index===stops.hail?.00489:state.index===stops.alula?.00431:.0058;
    const density=(native+.0068*dust)*(state.reserve?2.36:[1.61,1.23,1,.90][tier]);
    fog.density=mix(fog.density, density,t);
    fill.color.lerp(skyColor.copy(skyColors[state.index]).lerp(sunsetFill,twilight).lerp(moonFill,night),t);
    fill.groundColor.lerp(floorColor.set(high?0x9ca174:state.boating?0x7fc0d3:0xf6c592).lerp(groundDusk,twilight).lerp(groundNight,night),t);
    fill.intensity=mix(fill.intensity,mix(localSun(skyStrength,state.s)-.14*twilight,1.01,night),t);
    sun.color.lerp(skyColor.copy(sunColors[state.index]).lerp(gold,twilight).lerp(silver,night),t);
    sun.intensity=mix(sun.intensity,mix(localSun(lightLevels,state.s)-1.62*twilight,1.11,night),t);
    // Static architecture uses a cached, local shadow atlas. Walking and camera
    // rotation rarely invalidate it. Moving figures have soft contact shadows.
    const live=tier===3 && ++shadowTick%2===0 && !state.reduced;
    const elevation=mix(Math.max(.124,sunSlope(state)),.49,night);
    const bearing=mix(localSun(sunAngles,state.s),.044,night);
    const lateral=62.64*Math.sin(bearing),ahead=62.64*Math.cos(bearing);
    if (force || refresh || previousTier!==tier || live ||
        Math.abs(sun.position.x-sun.target.position.x-lateral)>2.2 ||
        Math.abs(sun.position.y-sun.target.position.y-58*elevation)>3.3 ||
        Math.hypot(state.x-lastX,state.s-lastS)>[11,9,7,4][tier]) {
      if(previousTier!==tier) {
        previousTier=tier;
        const r=[26,30,30,atlas===4096?32:25][tier];
        Object.assign(shadow.camera,{left:-r,right:r,top:r,bottom:-r});
        shadow.camera.updateProjectionMatrix();
      }
      const x=Math.round(state.x/2)*2;
      const z=-Math.round(state.s/2)*2-7;
      sun.target.position.set(x,playerY,z);
      sun.position.set(x+lateral,playerY+58*elevation,z-ahead);
      shadow.needsUpdate=true;
      lastS=state.s; lastX=state.x;
      refresh=false;
    }
  };
}

export function makeBirds(scene) {
  const flock = new T.Group();
  const random=randomSeed(668);
  const positions = new Float32Array(10 * 6 * 3);
  const geometry = new T.BufferGeometry();
  const buffer = new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',buffer);
  const mesh = new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x4b4547,side:T.DoubleSide}));
  mesh.frustumCulled=false;
  flock.add(mesh);
  scene.add(flock);
  const formation=Array.from({length:10},()=>[random()*23-10,random()*4,random()*14]);
  return (state,y)=>{
    flock.visible=state.night<.55;
    if(!flock.visible) return;
    const t=state.time;
    flock.position.set(Math.sin(t*.082)*21,y+9.5,-state.s-33);
    for (let i=0;i<formation.length;i++) {
      const [x,v,z]=formation[i], h=v + Math.sin(t*.35+i)*.65, w=.36+.1*Math.cos(i*65);
      const flutter = .08+.14*Math.sin(i+t*(4.6+i*.12));
      const tips=[[0,0,.11],[0,0,-.21],[-w,flutter,-.035],[0,0,-.21],[0,0,.11],[w,flutter,-.035]];
      for(let j=0;j<6;j++) buffer.setXYZ(i*6+j,x+tips[j][0],h+tips[j][1],z+tips[j][2]);
    }
    buffer.needsUpdate=true;
  };
}
