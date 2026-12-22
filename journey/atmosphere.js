import * as T from './vendor/three.js';
import { randomSeed, places, stops, seaStart, seaEnd, gulfCenter, lastStep, mix, smooth } from './places.js';
import { waterSheet } from './land.js';

// Paint the sky only when a palette changes. The same dome and colour weights
// work on WebGPU and WebGL 2. No per-frame canvas uploads or sky downloads.
function paintSky(colors,kind,complete=false) {
  const night=kind==='night', dawn=kind==='twilight';
  const image=document.createElement('canvas');
  image.width=night?2560:1280;
  image.height=image.width/2;
  const g=image.getContext('2d');
  g.scale(image.width/2048,image.width/2048);
  const r=randomSeed(9281);
  const gradient=g.createLinearGradient(0,0,0,580);
  const bands=night ? [0,.48,.72,.84,.95,1] : dawn ? [0,.51,.70,.80,.89,1] : [0,.57,.775,.891,.98,1];
  [colors[0],colors[0],colors[1],colors[2],colors[3],colors[3]].forEach((c,i)=>gradient.addColorStop(bands[i],c));
  g.fillStyle=gradient;
  g.fillRect(0,0,2048,1024);
  if(night) {
    // A narrow dust lane broken up by little clusters of distant blue stars.
    g.save();
    g.globalCompositeOperation='lighter';
    for(let i=0;i<160;i++) {
      const x=890+r()*1130, y=350+.29*(x-1380)+(r()-.5)*67;
      const d=16+61*r();
      const halo=g.createRadialGradient(x,y,0,x,y,d);
      halo.addColorStop(0,'rgba(58,71,154,.052)');
      halo.addColorStop(1,'rgba(36,68,125,0)');
      g.fillStyle=halo;
      g.fillRect(x-d,y-d,d*2,d*2);
    }
    for(let i=0;i<3250;i++) {
      const x=r()*2048;
      const y=i<2200?25+r()*448:350+.29*(x-1380)+(r()+r()+r()-1.5)*79;
      if(y>488) continue;
      const d=.27+.61*Math.pow(r(),3);
      g.globalAlpha=(.32+r()*.65)*smooth(490,426,y);
      g.fillStyle=i%4?'#fff4da':'#abc9ff';
      g.beginPath();g.arc(x,y,d,0,Math.PI*2);g.fill();
      if(i%52===0) {
        g.globalAlpha*=.46;
        g.fillRect(x-2.7,y-.4,5.4,.8);
        g.fillRect(x-.35,y-3.4,.7,6.8);
      }
    }
    g.restore();
    if(complete) {
      const constellation=[[1595,439],[1577,412],[1551,422],[1539,398],[1522,381],[1505,399],[1486,391],[1471,372]];
      g.strokeStyle='rgba(255,223,144,.83)';
      g.lineWidth=.95;
      g.beginPath();
      for(const [x,y] of constellation) g.lineTo(x,y);
      g.stroke();
      g.shadowColor='#ffbd55';g.shadowBlur=6;
      for(const [x,y] of constellation) {
        g.fillStyle='#fff3cb';g.beginPath();g.arc(x,y,2.3,0,Math.PI*2);g.fill();
      }
      g.shadowBlur=0;
    }
  }
  const cloudSeed=randomSeed(231);
  for(let i=0; i<41; i++) {
    const x=10+cloudSeed()*2028, y=305+cloudSeed()*191, wide=32+cloudSeed()*160;
    const height=(.033+cloudSeed()*.077)*wide;
    g.globalAlpha=(night?.033:dawn?.19:.18)+cloudSeed()*(night?.052:.26);
    for(let k=0;k<3;k++) {
      g.fillStyle=night?'#91a6cc':dawn?['#e39399','#ffac75','#ffd191'][k]:['#fff4dc','#ffe4c3','#fff7dd'][k];
      const yy=y+k*height*.057;
      g.beginPath();
      g.moveTo(x-wide*.55,yy);
      for(let j=1;j<=12;j++) {
        const start=(j-1)/12,end=j/12;
        const drop=Math.sin(Math.PI*end)*height*(.5+cloudSeed()*.45);
        g.quadraticCurveTo(x+wide*(start-.52),yy-drop*1.24,x+wide*(end-.55),yy-drop*.66);
      }
      g.lineTo(x+wide*.66,yy+.3);g.lineTo(x+wide*.07,yy+height*.23);
      g.closePath();g.fill();
      if (k===0) {
        g.fillRect(x-wide*.32,yy+height*.34,wide*.6,.78);
        g.fillRect(x-wide*.8,yy+height*.27,wide*.4,.52);
      }
    }
  }
  const texture = new T.CanvasTexture(image);
  texture.colorSpace=T.SRGBColorSpace;
  texture.wrapS=T.RepeatWrapping;
  return texture;
}

function makeOrb(moon) {
  const disk=document.createElement('canvas');
  disk.width=disk.height=512;
  const g=disk.getContext('2d');
  const gradient=g.createRadialGradient(256,256,12,256,256,256);
  gradient.addColorStop(0,moon?'rgba(178,213,255,.27)':'rgba(255,239,165,.93)');
  gradient.addColorStop(.28,moon?'rgba(123,161,240,.19)':'rgba(255,216,129,.48)');
  gradient.addColorStop(1,moon?'rgba(117,149,221,0)':'rgba(255,182,94,0)');
  g.fillStyle=gradient;
  g.fillRect(0,0,512,512);
  g.fillStyle=moon?'#ffefd0':'#fffde7';
  g.beginPath();
  g.arc(256,256,moon?21:23,0,Math.PI*2);
  if(moon) {
    // Cut into the moon only. The halo behind the crescent stays continuous.
    g.clip();
    g.beginPath();
    g.rect(0,0,512,512);
    g.moveTo(283.5,249);
    g.arc(264,249,19.5,0,Math.PI*2);
    g.fill('evenodd');
  } else g.fill();
  const map=new T.CanvasTexture(disk);
  map.colorSpace=T.SRGBColorSpace;
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,fog:false,toneMapped:false}));
  sprite.renderOrder=-17;
  sprite.scale.setScalar(moon?97:131);
  return sprite;
}

export function makeSky(scene) {
  const { texture,uniform,mix:blend }=T.TSL;
  const blue=texture(paintSky(places[0].sky,'day'));
  const afterglow=texture(paintSky(['#38376c','#91567d','#ed8865','#ffe1a4'],'twilight'));
  const nightColors=['#050c23','#0e2350','#354976','#89607e'];
  const starlight=texture(paintSky(nightColors,'night'));
  const dusk=uniform(0), darkness=uniform(0);
  const material=new T.MeshBasicNodeMaterial({
    side:T.BackSide, fog:false, depthWrite:false, toneMapped:false
  });
  material.colorNode=blend(blend(blue.rgb,afterglow.rgb,dusk),starlight.rgb,darkness);
  material.addEventListener('dispose',()=>{
    for(const node of [blue,afterglow,starlight]) node.value.dispose();
  });
  const dome=new T.Mesh(new T.SphereGeometry(178,48,26),material);
  dome.frustumCulled=false;
  dome.renderOrder=-20;
  const sun=makeOrb(false), moon=makeOrb(true);
  scene.add(dome,sun,moon);
  let current=0, unlocked=false;
  return (state,cam) => {
    if(current!==state.index) {
      blue.value.dispose();
      blue.value=paintSky(places[state.index].sky,'day');
      current=state.index;
    }
    if (!unlocked && (state.collection ?? state.earned).size===places.length) {
      unlocked=true;
      starlight.value.dispose();
      starlight.value=paintSky(nightColors,'night',true);
    }
    darkness.value=state.night;
    dusk.value=state.twilight;
    dome.position.copy(cam.position);
    // Draw the discs against distant scenery. The tips of the hills naturally
    // eclipse the sun as it sinks beneath the horizon.
    const h=state.sunHeight;
    sun.position.set(.35,.045+.245*h,-1).setLength(151).add(cam.position);
    sun.material.opacity=smooth(-.19,.035,h);
    sun.visible=sun.material.opacity>.002;
    moon.position.set(.044,.105-.18*h,-1).setLength(154).add(cam.position);
    moon.material.opacity=state.night;
    moon.visible=state.night>.002;
  };
}

// The same tiny node graph is compiled to WGSL on WebGPU and GLSL on WebGL 2.
// World-space waves keep the highlights anchored as the traveller moves.
export function makeWater(scene) {
  const { positionWorld, positionLocal, uniform, color, sin, cos, mix:blend, smoothstep, vec3, cameraPosition, normalize } = T.TSL;
  const time=uniform(0), dark=uniform(0), warm=uniform(0);
  const sheets=['canal','sea','gulf'].map(kind=>{
    const sea=kind==='sea', gulf=kind==='gulf';
    const material=new T.MeshBasicNodeMaterial({ side:T.DoubleSide });
    const x=positionWorld.x, z=positionWorld.z;
    const short=sin(x.mul(2.48).add(z.mul(3.2)).add(time.mul(1.9)));
    const long=sin(z.mul(1.63).add(x.mul(.82)).sub(time.mul(1.45)));
    const wave=sin(z.mul(9.1).add(x.mul(.29)).add(time.mul(1.8)).add(short.mul(1.19))).mul(.6)
      .add(cos(x.mul(1.43).add(time).sub(z.mul(4.6))).mul(.39));
    const view=normalize(cameraPosition.sub(positionWorld));
    const reflection=sin(x.mul(.56).add(z.mul(.16)).add(short.mul(.45))).mul(.24).add(long.mul(.12)).add(.48);
    const water=blend(color(gulf?0x1a658e:sea?0x167994:0x136e70),color(gulf?0x39adc7:sea?0x36d4c4:0x63cbb0),reflection);
    const edge=blend(water,color(gulf?0x93c6dc:sea?0x96dae0:0x93cfbd),smoothstep(.025,.32,view.y).oneMinus());
    const shimmer=smoothstep(.75,.995,wave);
    const sun=smoothstep(.012,.19,view.x.add(.29).add(short.mul(.048)).abs()).oneMinus().mul(smoothstep(.02,.42,view.y).oneMinus());
    const flecks=shimmer.mul(.48).add(sun.mul(smoothstep(-.1,.74,wave)).mul(.82)).clamp();
    const sundown=blend(edge,blend(color(0x493d63),color(0xcb8582),reflection),warm.mul(.86));
    const moonlit=blend(color(sea?0x072246:0x102b48),color(sea?0x116481:0x245776),reflection);
    const ripples=blend(sundown,moonlit,dark);
    const highlights=blend(blend(color(0xfff2c5),color(0xffcb80),warm),color(0xa4dffc),dark);
    material.colorNode=blend(ripples,highlights,flecks.mul(dark.mul(-.48).add(1)));
    const swell=sin(positionLocal.x.mul(.64).add(time)).mul(.031)
      .add(sin(positionLocal.z.mul(2).sub(time.mul(1.54))).mul(.028));
    material.positionNode=positionLocal.add(vec3(0,swell.mul(sea?1:.36),0));
    const object=new T.Mesh(waterSheet(kind),material);
    scene.add(object);
    return object;
  });
  return (state)=>{
    time.value=state.time;
    dark.value=state.night;
    warm.value=state.twilight;
    sheets[0].visible=state.s<175;
    sheets[1].visible=state.s>seaStart-158 && state.s<seaEnd+158;
    sheets[2].visible=Math.abs(state.s-gulfCenter)<190;
  };
}

// A shelf of mist sits below the viewing rail. Three depths let the ridges
// break through it as the rider approaches or looks to either side.
function makeValleyMist(scene) {
  const image=document.createElement('canvas');
  image.width=1024; image.height=192;
  const g=image.getContext('2d'), rand=randomSeed(481);
  for(let n=0;n<150;n++) {
    const x=rand()*1024, size=16+rand()*66;
    const y=114+Math.sin(x*.023)*8+Math.cos(x*.01)*13+(rand()-.5)*46;
    const wash=g.createRadialGradient(x,y,0,x,y,size);
    wash.addColorStop(0,'rgba(255,255,255,.59)');
    wash.addColorStop(.47,'rgba(255,255,255,.32)');
    wash.addColorStop(1,'rgba(255,255,255,0)');
    g.fillStyle=wash;
    g.fillRect(x-size,y-size,size*2,size*2);
  }
  const fade=g.createLinearGradient(0,0,0,192);
  fade.addColorStop(0,'transparent');fade.addColorStop(.34,'white');
  fade.addColorStop(.72,'white');fade.addColorStop(1,'transparent');
  g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,1024,192);
  const material=new T.MeshBasicMaterial({
    map:new T.CanvasTexture(image), transparent:true, depthWrite:false, fog:false,
  });
  const bank=new T.Group();
  const height=places[stops.asir].height;
  for (const [width,h,y,d] of [[213,18,5.2,49],[161,10.3,2.86,29],[134,8.9,.56,15]]) {
    const strip=new T.Mesh(new T.PlaneGeometry(width,h),material);
    strip.position.set(0,height+y,-lastStep-d);
    bank.add(strip);
  }
  scene.add(bank);
  const sunset=new T.Color(0xffc699), night=new T.Color(0x566ea1);
  return state=>{
    bank.visible=state.s>lastStep-69;
    if(!bank.visible) return;
    material.color.set(0xf4f5ed).lerp(sunset,state.twilight).lerp(night,state.night);
    material.opacity=.64*smooth(lastStep-69,lastStep-21,state.s);
    bank.children.forEach((mesh,i)=> {
      mesh.position.x=Math.sin(state.time*(.042+.009*i)+2.34*i)*7;
    });
  };
}

export function makeLighting(scene,renderer) {
  const updateMist=makeValleyMist(scene);
  const fill=new T.HemisphereLight(0xfff1e3,0xe6b398,2.08);
  const sun=new T.DirectionalLight(0xffdfac,2.21);
  const fog=new T.FogExp2(places[0].haze,.012);
  scene.fog=fog;
  scene.add(fill,sun,sun.target);
  sun.castShadow=true;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const shadow=sun.shadow;
  shadow.mapSize.set(1536,1536);
  Object.assign(shadow.camera,{ left:-33,right:33,top:33,bottom:-33,near:2,far:148 });
  shadow.camera.updateProjectionMatrix();
  shadow.bias=-.00036;
  shadow.normalBias=.038;
  shadow.autoUpdate=false;
  shadow.needsUpdate=true;
  const skyColor = new T.Color();
  const floorColor = new T.Color();
  let previousMode;
  const sunsetHaze=new T.Color(0xd78c7f);
  const moonHaze=new T.Color(0x2d416c);
  const sunsetFill=new T.Color(0xffdfca);
  const moonFill=new T.Color(0x7da7ff);
  const groundDusk=new T.Color(0xb06664);
  const groundNight=new T.Color(0x766794);
  const gold=new T.Color(0xffa348);
  const silver=new T.Color(0x94bfff);
  let lastX=Infinity,lastS=Infinity,refresh=true;
  return (state, playerY, force=false)=>{
    updateMist(state);
    const { night, twilight }=state;
    const t=force || state.reduced || state.skyMode!==previousMode?1:1-Math.exp(-state.dt*4);
    previousMode=state.skyMode;
    fog.color.lerp(skyColor.set(places[state.index].haze).lerp(sunsetHaze,twilight).lerp(moonHaze,night),t);
    const high=state.index===stops.asir;
    const coast=state.index===stops.sea || state.index===stops.eastern;
    const density = high?.0138:coast?.0091:.0114;
    fog.density=mix(fog.density, density,t);
    fill.color.lerp(skyColor.set(0xf0f6ff).lerp(sunsetFill,twilight).lerp(moonFill,night),t);
    fill.groundColor.lerp(floorColor.set(high?0xc1b791:0xe6aa81).lerp(groundDusk,twilight).lerp(groundNight,night),t);
    fill.intensity=mix(fill.intensity,mix(2.04-.47*twilight,1.23,night),t);
    sun.color.lerp(skyColor.set(0xffddac).lerp(gold,twilight).lerp(silver,night),t);
    sun.intensity=mix(sun.intensity,mix(2.31-.49*twilight,.92,night),t);
    // Static architecture uses a cached, local shadow atlas. Walking and camera
    // rotation rarely invalidate it. Moving figures have soft contact shadows.
    if (force || refresh || Math.hypot(state.x-lastX,state.s-lastS)>8) {
      const x=Math.round(state.x/2)*2;
      const z=-Math.round(state.s/2)*2-7;
      sun.target.position.set(x,playerY,z);
      sun.position.set(x+45,playerY+51,z-35);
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
