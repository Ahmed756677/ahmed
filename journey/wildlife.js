import * as T from './vendor/three.js';
import { joint as piece } from './traveller.js';
import { angleToward } from './motion.js';
import { clamp, mix, stops, seaEnd, seaStart, smooth, spacing, terrainY } from './places.js';
import { waveY } from './tide.js';

const tau = Math.PI * 2;

// Oval sections from nose to tail. Tint can follow the contour of the flank.
function silhouette(b, sections, n, tint) {
  const rings = sections.map(([z,w,h,y]) => Array.from({length:n}, (_,i) =>
    [Math.sin(i*tau/n)*w,y+Math.cos(i*tau/n)*h,z]));
  for (let k=1;k<rings.length;k++) {
    const a=rings[k-1], d=rings[k];
    for (let i=0;i<n;i++) {
      const j=(i+1)%n;
      b.quad(a[i],d[i],d[j],a[j],tint(Math.cos((i+.5)*tau/n),k));
    }
  }
  const face=Array.from({length:n}, (_,i)=>i);
  b.mesh(rings[0],[face],tint(0,0));
  b.mesh(rings.at(-1),[face.reverse()],tint(0,rings.length));
}

function makeCat(scene, materials) {
  const root = new T.Group();
  root.name = 'Lantern cat';
  root.visible = false;
  root.scale.setScalar(.82);
  scene.add(root);
  const ginger = 0xcf733a, pale = 0xffe6b8, stripe = 0x94401e, cream = 0xfff1d1;
  piece(root, materials, 0, 0, 0, b => b.shadow(0, 0, .015, .29, .51, .41));
  const body = piece(root, materials, 0, .37, 0, b => {
    silhouette(b, [[-.317,.055,.066,.068],[-.26,.122,.158,.038],[-.18,.143,.177,.014],
      [-.04,.144,.158,0],[.11,.148,.144,.015],[.21,.167,.177,.01],
      [.278,.12,.136,.003],[.319,.056,.076,.006]], 16,
      (h,k)=>k<2 || h<-.62 ? cream : h<-.32 || k===2 ? pale : h>.93 ? 0xb65928 : ginger);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const z = -.12 + i * .077;
        b.beam([side*.038,.162,z-.026],[side*.115,.11,z],.018,stripe,6,.014);
        b.beam([side*.115,.11,z],[side*(i===4?.165:.146),.018+i%2*.027,z-.027],.014,stripe,6,.004);
      }
    }
  });
  const head = piece(body, materials, 0, .115, -.248, b => {
    b.rock(0, .025, -.014, .153, .141, .145, ginger, 3);
    b.rock(0,-.045,-.112,.078,.049,.051,cream,2);
    for (const side of [-1, 1]) {
      const sx = v => side * v;
      const a = [sx(.047), .109, -.063], c = [sx(.153), .090, -.039];
      const tip = [sx(.145), .234, -.03], back = [sx(.111), .109, .065];
      b.mesh([a, c, tip, back], [[0,1,2],[2,1,3],[0,2,3],[1,0,3]], ginger);
      b.tri([sx(.069), .121, -.064], [sx(.139), .112, -.051], [sx(.139), .200, -.044], 0xcc8b70);
      b.rock(sx(.083), .046, -.122, .034, .028, .021, 0x63321e, 2);
      b.rock(sx(.084), .048, -.137, .024, .021, .012, 0xb8b971, 2);
      b.rock(sx(.084), .048, -.149, .009, .019, .006, 0x382e27);
      b.rock(sx(.086), .055, -.155, .004, .005, .003, cream);
      b.rock(sx(.044), -.016, -.137, .060, .044, .042, cream, 1);
      b.beam([sx(.086), -.005, -.160], [sx(.192), .012, -.154], .005, pale, 3, .001);
      b.beam([sx(.083), -.018, -.160], [sx(.177), -.032, -.160], .004, pale, 3, .001);
      b.beam([sx(.074), -.027, -.170], [sx(.163), -.053, -.169], .003, cream, 3, .001);
      b.beam([sx(.127), .016, -.083], [sx(.150), -.003, -.034], .016, stripe, 5, .004);
      b.beam([sx(.065), .132, -.062], [sx(.041), .083, -.134], .012, stripe, 4, .004);
    }
    b.tri([-.022,.008,-.184],[.022,.008,-.184],[0,-.015,-.185],0x953f37);
    b.beam([0,-.015,-.185],[0,-.037,-.170],.004,0x7c432e,4,.002);
  });
  const legs = [];
  for (const side of [-1, 1]) {
    for (const rear of [false, true]) {
      const leg = piece(root, materials, side * .113, .30, rear ? .21 : -.18, b => {
        b.rock(0,-.042,-.018,rear?.078:.05,rear?.135:.112,rear?.099:.056,ginger,2);
        const hock=[0,-.195,rear?.059:.006];
        b.beam([0,-.088,-.028],hock,rear?.057:.041,ginger,8,.034);
        b.beam(hock,[0,-.264,.010],.035,cream,8,.032);
        b.rock(0,-.267,-.013,.045,.034,.069,cream,2);
      });
      legs.push({leg, rear, phase: (side>0?Math.PI:0)+(rear?0:1.55)});
    }
  }
  const tail = piece(root, materials, 0, .398, .272, b => {
    silhouette(b,[[0,.047,.047,0],[.076,.051,.051,0],[.117,.049,.049,.005],
      [.19,.047,.047,.012],[.229,.044,.044,.015],[.28,.042,.042,.018]],10,
      (_,k)=>k===2||k===4?stripe:ginger);
  });
  const tip = piece(tail, materials, 0,.018,.26, b => {
    silhouette(b,[[0,.042,.042,0],[.061,.042,.042,0],[.104,.041,.041,.002],
      [.16,.039,.039,.007],[.214,.032,.032,.021],[.236,.019,.019,.038]],10,
      (_,k)=>k===2?stripe:k>3?cream:ginger);
    b.rock(0,.037,.234,.022,.021,.021,cream,1);
  });
  return {root, body, head, tail, tip, legs};
}

function poseCat(cat, t, stride, walking, sitting, glance) {
  const {body, head, tail, tip, legs} = cat;
  const bounce = walking * .013 * Math.cos(stride * 2);
  body.position.y = .37 - .078 * sitting + bounce;
  body.rotation.x = .72 * sitting;
  head.rotation.x = -.69 * sitting + .043 * Math.cos(stride) * walking;
  head.rotation.z = .077 * Math.sin(t * .91) * (1 - walking);
  head.rotation.y = glance;
  for (const {leg, rear, phase} of legs) {
    const step = Math.sin(stride + phase) * walking;
    leg.rotation.x = .49 * step + (rear ? .87 : .13) * sitting;
    leg.scale.y = 1 - (rear ? .32 : -.11) * sitting;
    leg.position.z = (rear ? .21 : -.18) + (rear ? -.024 : .015) * sitting;
    leg.position.y = .30 * leg.scale.y * Math.cos(leg.rotation.x) + .059 * Math.max(0,Math.cos(stride+phase))*walking;
  }
  tail.position.set(0,.394-.3*sitting,.272-.044*sitting);
  tail.rotation.set(mix(-.71+.21*walking,.215,sitting),mix(.29*Math.sin(t*1.45),1.24,sitting),0,'YXZ');
  const flick = Math.max(0, Math.cos(t * .83)) ** 7;
  tip.rotation.set(mix(-.61+.26*Math.sin(t*3.5)*flick,-.17,sitting),
    mix(.32*Math.sin(t*2.1),1.45,sitting)+.24*Math.sin(t*6)*flick,0,'YXZ');
}

function makePigeon(scene, materials, size, wing) {
  const root = new T.Group();
  root.name = 'Canal pigeon';
  root.scale.setScalar(size);
  root.visible = false;
  scene.add(root);
  const slate=0x4c5668, flight=0x364154;
  const shadow=piece(root,materials,0,0,0,b=>b.shadow(0,0,0,.153,.24,.46));
  const body = piece(root,materials,0,.147,0,b=>{
    silhouette(b,[[-.137,.031,.052,.051],[-.108,.067,.087,.033],[-.049,.092,.097,.005],
      [.017,.088,.083,0],[.088,.066,.069,.015],[.162,.031,.032,.021]],12,
      h=>h<-.25?0xc2c7cf:h>.35?0x747d90:0x919cb0);
    // The tail is a fan of overlapping, dark-tipped rectrices.
    for(let j=-3;j<=3;j++) {
      const x=j*.019, z=.261-.003*j*j;
      b.quad([x*.52,.04,.094],[x*.52+.015,.04,.094],[x+.012,.004,z],[x-.012,.004,z],slate);
      b.quad([x-.012,.004,z],[x+.012,.004,z],[x+.012,-.01,z+.032],[x-.012,-.01,z+.032],flight);
    }
  });
  const head = piece(body,materials,0,.073,-.084,b=>{
    // An iridescent neck, small cere and orange iris distinguish the rock pigeon.
    b.rock(0,-.012,.008,.063,.086,.066,0x40596a,2,0,.24);
    b.rock(0,.039,-.021,.058,.058,.061,slate,2);
    for(const side of [-1,1]) {
      b.rock(side*.047,-.019,-.004,.018,.039,.042,0x356e70,2,0,.35);
      b.rock(side*.051,-.038,-.019,.013,.021,.032,0x695578,1,0,-.36);
      b.rock(side*.05,.047,-.047,.009,.013,.013,0xe1934e,1);
      b.rock(side*.056,.047,-.048,.005,.008,.008,0x1c1920,1);
    }
    b.beam([0,.029,-.062],[0,.014,-.126],.018,0x343343,7,.004);
    b.rock(0,.036,-.086,.014,.011,.017,0xe6dfce,1);
  });
  head.name='Pigeon head';
  const legs=[], wings=[];
  for(const side of [-1,1]) {
    const leg=piece(root,materials,side*.034,.097,0,b=>{
      b.beam([0,0,0],[0,-.046,.018],.011,0xa75654,6,.008);
      b.beam([0,-.046,.018],[0,-.088,0],.008,0xd3756c,5,.006);
      for(const toe of [-1,0,1]) b.beam([0,-.088,0],[toe*.021,-.094,-.043+Math.abs(toe)*.012],.005,0xc86b68,4,.002);
      b.beam([0,-.088,0],[0,-.094,.027],.004,0xb9585d,4,.002);
    });
    const arm=piece(body,materials,side*.075,.035,-.052,b=>{
      // Open wing in the XZ plane. Folding rolls the chord vertical and
      // sweeps the primaries back along the flank, leaving the bars visible.
      const point=(x,y,z)=>[side*x,y,z];
      const rows=[[0,-.039,.07],[.08,-.061,.094],[.145,-.057,.091],[.205,-.039,.078],[.248,-.024,.067]];
      for(let k=1;k<rows.length;k++) {
        const [x,a,d]=rows[k-1], [u,c,e]=rows[k];
        b.quad(point(x,0,a),point(u,0,c),point(u,-.023,0),point(x,-.023,0),wing);
        b.quad(point(x,-.023,0),point(u,-.023,0),point(u,0,e),point(x,0,d),k===4?slate:wing);
      }
      for(const x of [.127,.175]) {
        b.quad(point(x,-.024,0),point(x+.016,-.024,0),point(x+.038,-.002,.088),point(x+.017,-.002,.088),flight);
        b.quad(point(x-.009,-.003,-.051),point(x+.007,-.003,-.051),point(x+.016,-.024,0),point(x,-.024,0),flight);
      }
      for(let i=0;i<8;i++) {
        const z=i*.0115-.019, x=.373-i*i*.002;
        b.quad(point(.211,-.005,z-.017),point(.211,-.003,z+.014),
          point(x,-.005,z+.034),point(x+.006,-.006,z+.021),i%2?slate:flight);
      }
    });
    legs.push(leg);
    wings.push(arm);
  }
  return {root,body,head,wings,legs,shadow};
}

function posePigeon(bird,t,walking,lift,spread,phase) {
  const {root,body,head,legs,wings,shadow,alert,stride}=bird;
  const peck=(1-alert)*(1-walking)*Math.max(0,Math.cos(t*1.8))**15;
  body.position.y=.147+.009*walking*Math.cos(2*stride)-.015*peck;
  body.rotation.x=.10*alert-.45*peck-.25*spread;
  head.rotation.set(-.73*peck-.06*alert,.37*Math.sin(t*1.17),.09*Math.cos(t));
  head.position.set(0,.073+.032*alert-.038*peck,-.084-.024*peck+.017*walking*Math.sin(2*stride));
  for(let i=0;i<2;i++) {
    const leg=legs[i], wing=wings[i], side=i?1:-1;
    leg.rotation.x=mix(side*Math.sin(stride)*.64*walking,-1.31,spread);
    leg.position.y=.097*Math.cos(leg.rotation.x)+Math.max(0,side*Math.cos(stride))*.036*walking+.108*spread;
    wing.scale.x=.79+.21*spread;
    wing.rotation.set(1.46*(1-spread),-side*1.41*(1-spread),
      spread*side*(.24+.95*Math.cos(phase)),'YXZ');
  }
  shadow.position.y=-lift/root.scale.y;
  shadow.scale.setScalar(Math.max(0,1-lift/1.1));
  shadow.visible=lift<1;
}

// The rider rotates in place before changing stride. Measure against both
// ends of the footprint, then reserve the next step in the actual heading.
function approach(pos,state) {
  const x=pos.x-state.x, z=pos.z+state.s, fx=Math.sin(state.heading), fz=-Math.cos(state.heading);
  const along=x*fx+z*fz, side=z*fx-x*fz;
  const near=Math.hypot(side,along-clamp(along,-1.18,1.39));
  const ahead=along>0 && along<2.6+state.speed*.78 && state.speed>.15;
  return {x,z,fx,fz,side,near,ahead};
}

// Pick a clear bearing inside the strip of level sand. Score both the
// first step and the endpoint, so a shorter dodge on this side of the
// hooves is preferable to crossing the path into a larger clearing.
function refuge(pos,feet,box,speed,reach) {
  const {x,z,fx,fz}=feet;
  let best=-Infinity, target;
  for(let i=0;i<16;i++) {
    const px=clamp(pos.x+Math.sin(i*tau/16)*reach,box[0],box[1]);
    const pz=clamp(pos.z+Math.cos(i*tau/16)*reach,box[2],box[3]);
    const dx=px-pos.x, dz=pz-pos.z;
    const clearance=t=>{
      const a=x+t*dx, b=z+t*dz;
      const d=clamp(a*fx+b*fz,-1.28,1.5+speed*1.07);
      return Math.hypot(a-fx*d,b-fz*d);
    };
    const score=clearance(.33)*2+clearance(1)+.12*Math.hypot(dx,dz);
    if(score>best) {
      best=score;
      target=[px,pz];
    }
  }
  return target;
}

function walkTo(animal,target,dt,speed,stride) {
  const {root}=animal, pos=root.position;
  const dx=target[0]-pos.x, dz=target[1]-pos.z, distance=Math.hypot(dx,dz);
  if(distance<.018 || dt<=0)return 0;
  const step=Math.min(distance,dt*speed);
  pos.x+=dx*step/distance;
  pos.z+=dz*step/distance;
  animal.stride+=step*stride;
  root.rotation.y=angleToward(root.rotation.y,Math.atan2(-dx,-dz),1-Math.exp(-dt*14));
  return step;
}

// The separate strips exclude the gate wheel, bridge lip and stony bank.
// They also keep the pair apart if both choose the same side of the trail.
const bank=[[-3.64,2.06,6.24,11.54],[-2.48,2.05,-3.9,3.54]];
function forage(bird,state,dt,index,reset) {
  const {root}=bird, pos=root.position, box=bank[index], variation=state.sceneVariant??0;
  if(reset) {
    bird.home=[(index?-1.19:-.64)+.13*Math.sin(variation*2+index), (index?.66:7.93)+.24*Math.cos(variation+index)];
    pos.set(bird.home[0],0,bird.home[1]);
    root.rotation.y=index?.88:-.96;
    bird.alert=bird.stride=bird.air=bird.wait=bird.flaps=0;
    bird.target=null;
    // A map jump can initialise a scene right beside a foot. Choose a
    // safe first position only before the bird has ever appeared.
    const initial=approach(pos,state);
    if(initial.near<1.89) {
      const [x,z]=refuge(pos,initial,box,state.speed,2.75);
      pos.set(x,0,z);
    }
  }
  const feet=approach(pos,state);
  const watching=feet.near<5.8 || (feet.ahead && Math.abs(feet.side)<5.8);
  const dodge=feet.near<1.65 || (feet.ahead && Math.abs(feet.side)<2.09);
  const rush=feet.ahead && Math.abs(feet.side)<2.55 && state.speed>4.05;
  bird.alert=mix(bird.alert,watching?1:0,1-Math.exp(-dt*12));
  if(!state.reduced && !bird.air && (rush || feet.near<.79) && dt>0) {
    bird.air=.001;
    bird.flaps=0;
    bird.target=refuge(pos,feet,box,state.speed,5.9);
  }
  let lift=0, spread=0, walking=0;
  if(bird.air) {
    // Climb first. If the rider follows, stay above the saddle until
    // the landing strip clears, without moving the bird back to its origin.
    if(bird.air>.53 && dodge && !state.reduced) {
      // Mirror a descending arc at its current height, never at its apex.
      bird.air=Math.min(bird.air,2.08-bird.air);
      bird.target=refuge(pos,feet,box,state.speed,4.8);
    }
    bird.air+=dt;
    bird.flaps+=dt*29;
    const u=clamp(bird.air/2.08,0,1);
    lift=3.68*Math.sin(Math.PI*u);
    spread=smooth(0,.075,u)*smooth(1,.88,u);
    walkTo(bird,bird.target,dt,3.35,0);
    if(u===1) {
      bird.target=null;
      bird.air=0;
      bird.wait=3;
    }
  } else {
    if(dodge) {
      bird.wait=2.4;
      bird.target=refuge(pos,feet,box,state.speed,1.8);
    } else if(!watching) {
      bird.wait-=dt;
      if(bird.wait<=0)bird.target=bird.home;
    }
    if(bird.target && dt>0) {
      const speed=dodge ? (state.reduced ? 2.6 : 1.28) : .49;
      if(walkTo(bird,bird.target,dt,speed,26))walking=1;
      else bird.target=null;
    }
  }
  pos.y=terrainY(pos.x,-pos.z)+lift;
  posePigeon(bird,(state.reduced?0:state.time)+index*2.1+variation*.47,walking,lift,spread,bird.flaps);
}

function makeDolphin(scene, materials, size) {
  const root = new T.Group();
  root.name = 'Reef dolphin';
  root.visible = false;
  root.scale.setScalar(size);
  scene.add(root);
  const silver=0xb4cbd1, mid=0x7899ac, back=0x3e6177, belly=0xe0e7df;
  piece(root,materials,0,0,0,b=>{
    // A long rostrum meets the rounded melon above a pale lower jaw.
    silhouette(b,[[-.998,.032,.034,.008],[-.968,.057,.051,.015],[-.826,.078,.064,.022],
      [-.739,.111,.087,.038],[-.692,.137,.139,.076],[-.62,.172,.184,.091],
      [-.512,.192,.212,.082],[-.34,.218,.235,.06],[0,.239,.24,.013],[.21,.212,.219,-.02],
      [.415,.158,.156,-.045],[.57,.101,.113,-.06],[.723,.059,.078,-.069]],20,
      (h,k)=>h>(k<8?.61:.47)?back:h>-.16?mid:h>-.54?silver:belly);
    // Rounded leading edge with a swept, concave trailing edge.
    const fin=[[.231,-.082,.322,.054],[.302,.002,.232,.036],[.412,.093,.208,.019],
      [.485,.184,.231,.01],[.513,.25,.266,.004]];
    for(let k=1;k<fin.length;k++) for(const side of [-1,1]) {
      const [h,a,d,w]=fin[k-1], [y,c,e,r]=fin[k];
      b.quad([0,h,a],[side*w,h,mix(a,d,.33)],[side*r,y,mix(c,e,.33)],[0,y,c],back);
      b.quad([side*w,h,mix(a,d,.33)],[0,h,d],[0,y,e],[side*r,y,mix(c,e,.33)],back);
    }
    for(const side of [-1,1]) {
      const v=[[side*.18,-.054,-.325],[side*.24,-.084,-.30],[side*.35,-.18,-.19],
        [side*.432,-.258,-.044],[side*.45,-.288,.058],[side*.376,-.242,.021],
        [side*.282,-.17,-.109],[side*.201,-.079,-.133],[side*.286,-.124,-.177]];
      b.mesh(v,[[0,1,8,7],[1,2,8],[2,3,5,6,8],[3,4,5],[6,7,8]],back);
      b.rock(side*.173,.062,-.589,.015,.022,.031,0x142f40,2);
      b.rock(side*.183,.07,-.597,.005,.006,.007,0xd6e8e8,1);
      b.beam([side*.055,.008,-.964],[side*.11,.002,-.739],.005,back,5,.006);
      b.beam([side*.11,.002,-.739],[side*.131,.008,-.690],.006,back,5,.003);
    }
    b.rock(0,.297,-.43,.023,.006,.014,0x244652,1);
  });
  const tail = piece(root,materials,0,-.062,.65,b=>{
    silhouette(b,[[0,.072,.085,0],[.125,.044,.062,-.011],[.214,.036,.031,-.016]],12,h=>h>0?mid:silver);
    for(const side of [-1,1]) {
      const v=[[0,.012,.149],[side*.125,.024,.148],[side*.29,.036,.187],[side*.398,.043,.269],
        [side*.219,.016,.24],[side*.104,.005,.232],[side*.042,-.005,.241],[0,-.015,.2]];
      b.mesh(v,[[0,1,5,6,7],[1,2,4,5],[2,3,4]],mid);
    }
  });
  return {root,tail};
}

// Coordinates are local to the Red Sea in buildSea. Keep the whole breach
// clear of the islands' outer rocks, moored dhows, jetty ends and the buoy.
const seaObstacles=[[-23,14,10.3],[33,-23,12.8],[-53,-49,16],[20,52,7.8],[53,25,16],
  [11,6,3.8],[-10,-26,5],[16,-52,3.6],[-21,52,4.6],[2,4,1.1]];

function course(state,side,offset) {
  const fx=Math.sin(state.heading), fz=-Math.cos(state.heading);
  for(const lead of [4.1+state.speed*.56+offset,10.4,1.9,-3.6]) {
    const x=state.x+fx*lead-fz*side*4.58;
    const z=-state.s+fz*lead+fx*side*4.58;
    const dx=fx*6.22-fz*side*2.35, dz=fz*6.22+fx*side*2.35;
    let clear=true;
    for(let k=0;k<=8;k++) {
      const px=x+dx*k/8, pz=z+dz*k/8, localZ=pz+stops.sea*spacing;
      if(px < -32 || px>35 || -pz<seaStart+2.6 || -pz>seaEnd-2.6 ||
        (Math.abs(px)<8 && (Math.abs(localZ-94)<7 || Math.abs(localZ+62)<7)) ||
        seaObstacles.some(([ox,oz,r])=>Math.hypot(px-ox,localZ-oz)<r+1.95)) {
        clear=false;
        break;
      }
    }
    if(clear)return {x,z,dx,dz};
  }
  return null;
}

// A single dynamic mesh for both animals' entry and exit rings. Each
// crossing owns its original world coordinates even if the boat turns.
function makeRipples(scene) {
  const sides=32, capacity=4, span=2*sides*3;
  const geometry=new T.BufferGeometry(), indices=[];
  const xyz=new T.BufferAttribute(new Float32Array(capacity*span*3),3).setUsage(T.DynamicDrawUsage);
  const rgba=new T.BufferAttribute(new Float32Array(capacity*span*4),4).setUsage(T.DynamicDrawUsage);
  const circle=Array.from({length:sides},(_,i)=>[Math.cos(i*tau/sides),Math.sin(i*tau/sides)]);
  for(let k=0;k<capacity*2;k++)for(let i=0;i<sides;i++) {
    const a=(k*sides+i)*3, d=(k*sides+(i+1)%sides)*3;
    for(let j=0;j<2;j++)indices.push(a+j,a+j+1,d+j,d+j,a+j+1,d+j+1);
  }
  geometry.setIndex(indices);
  geometry.setAttribute('position',xyz);
  geometry.setAttribute('color',rgba);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true}));
  mesh.name='Dolphin ripples';
  mesh.visible=mesh.frustumCulled=false;
  scene.add(mesh);
  const contacts=[];
  function hit(x,z,time) {
    if(contacts.length===capacity)contacts.shift();
    contacts.push({x,z,time});
  }
  function draw(state) {
    let k=0;
    const light=1-(state.night??0)*.62;
    for(let j=contacts.length-1;j>=0;j--) {
      const {x,z,time}=contacts[j], age=state.time-time;
      if(age>2.16 || age<0 || Math.hypot(x-state.x,z+state.s)>29) {
        contacts.splice(j,1);
        continue;
      }
      for(const delay of [0,.26]) {
        const t=Math.max(0,age-delay), radius=.16+t*(1.04-t*.13), width=.082+.031*t;
        const opacity=smooth(0,.09,t)*smooth(2.16,.28,age)*(delay?.46:.79);
        for(const [dx,dz] of circle)for(let i=-1;i<=1;i++) {
          const px=x+dx*(radius+i*width), pz=z+dz*(radius+i*width);
          xyz.setXYZ(k,px,waveY(px,pz,state.time)+.024,pz);
          rgba.setXYZW(k++,.66*light,.94*light,light,i===0?opacity:0);
        }
      }
    }
    mesh.visible=k>0;
    if(!k)return;
    geometry.setDrawRange(0,k*4);
    xyz.needsUpdate=rgba.needsUpdate=true;
  }
  return {hit,draw,clear(){contacts.length=0;mesh.visible=false;}};
}

function swim(fish,state,dt,index,ripples) {
  const {root}=fish;
  fish.age+=dt;
  if(fish.age<0)return;
  const variant=state.sceneVariant??0;
  if(!fish.route) {
    const side=(index?-1:1)*(variant%2?-1:1);
    fish.route=course(state,side,variant*.31+index*.52);
    if(!fish.route) {
      fish.age=-.84;
      return;
    }
    fish.dive=0;
    fish.lastHeight=-1.47;
    fish.lastU=0;
  }
  const {x,z,dx,dz}=fish.route;
  const u=Math.min(1,fish.age/(1.93+.13*index+.05*variant));
  const px=x+dx*u, pz=z+dz*u;
  const gap=Math.hypot(px-state.x,pz+state.s);
  const ahead=Math.sin(state.heading)*(px-state.x)-Math.cos(state.heading)*(pz+state.s);
  const closing=state.speed*Math.max(0,ahead/Math.max(gap,.001));
  const peak=(index?2.46:2.79)+variant*.054;
  let height=-1.47+peak*Math.sin(Math.PI*u);
  let pitch=Math.atan2(peak*Math.PI*Math.cos(Math.PI*u),Math.hypot(dx,dz));
  // Commit to the dive when the bow turns towards the dolphin. Turning
  // away during the escape cannot force it back through the surface.
  if(gap<3.85+.43*closing || fish.dive) {
    if(!fish.dive)fish.startHeight=fish.lastHeight;
    fish.dive+=dt;
    const down=Math.max(smooth(0,.39,fish.dive),smooth(5,3.15,gap));
    height=Math.min(height,fish.lastHeight,mix(fish.startHeight,-1.55,down));
    pitch=mix(pitch,-1.05,smooth(0,.22,fish.dive));
  }
  if((height>0)!==(fish.lastHeight>0)) {
    const t=fish.lastHeight/(fish.lastHeight-height), crossing=mix(fish.lastU,u,t);
    ripples.hit(x+dx*crossing,z+dz*crossing,state.time-(1-t)*dt);
  }
  root.position.set(px,waveY(px,pz,state.time)+height,pz);
  root.rotation.set(pitch,Math.atan2(-dx,-dz),.09*Math.sin(Math.PI*u)*(index?-1:1),'YXZ');
  fish.tail.rotation.x=.24*Math.sin(tau*u+.42);
  root.visible=height> -1.31;
  fish.lastHeight=height;
  fish.lastU=u;
  if(u===1 || fish.dive>.4 || gap<2.9 || gap>29) {
    root.visible=false;
    fish.route=null;
    fish.age=-3.46-.17*variant;
  }
}

const homeZ=-stops.jeddah*spacing;
const catSteps=[[3.55,homeZ+11.93],[4.12,homeZ+8.95],[3.92,homeZ+6.17],[4.08,homeZ+8.65]];
const lampSeat=[3.76,homeZ+5.83];
const lane=[3.51,5.78,homeZ+5.72,homeZ+12.88];

function prowl(cat,state,dt,reset) {
  const {root}=cat, pos=root.position, variant=state.sceneVariant??0;
  const lit=state.earned.has(stops.jeddah);
  if(reset) {
    cat.waypoint=variant%catSteps.length;
    cat.rest=.77;
    cat.stride=cat.sit=cat.walking=0;
    pos.set(3.58+.18*variant,0,homeZ+10.21-.38*variant);
    root.rotation.y=.12;
    if(lit || state.reduced) {
      pos.set(lampSeat[0],0,lampSeat[1]);
      root.rotation.y=1.72;
      cat.sit=lit?1:0;
    }
    if(approach(pos,state).near<1.37) {
      const [x,z]=refuge(pos,approach(pos,state),lane,state.speed,2.8);
      pos.set(x,0,z);
      cat.sit=0;
    }
  }
  const feet=approach(pos,state);
  const dodge=feet.near<1.72 || feet.ahead && Math.abs(feet.side)<1.95;
  const restAtPost=lit || state.reduced;
  const target=dodge ? refuge(pos,feet,lane,state.speed,2.32) : restAtPost ? lampSeat : catSteps[cat.waypoint];
  const distance=Math.hypot(pos.x-target[0],pos.z-target[1]);
  cat.rest-=dt;
  let step=0;
  if(dodge || restAtPost || cat.rest<=0) {
    if(distance<.048 && !restAtPost && !dodge) {
      cat.waypoint=(cat.waypoint+1)%catSteps.length;
      cat.rest=cat.waypoint%2?2.37:1.22;
    } else {
      const speed=dodge?clamp(1.52+state.speed*.61,1.52,4.63):.77;
      step=walkTo(cat,target,dt,speed,13.46);
    }
  }
  if(dodge)cat.rest=.62;
  const settled=lit && !dodge && distance<.05;
  if(settled)root.rotation.y=angleToward(root.rotation.y,1.72,1-Math.exp(-dt*4));
  cat.sit=mix(cat.sit,settled?1:0,state.reduced?1:1-Math.exp(-dt*(dodge?19:5)));
  cat.walking=mix(cat.walking,step?1:0,1-Math.exp(-dt*18));
  pos.y=terrainY(pos.x,-pos.z);
  const t=state.reduced?0:state.time;
  const look=angleToward(root.rotation.y,Math.atan2(feet.x,feet.z),1)-root.rotation.y;
  const glance=mix(clamp(look,-.61,.61),.16*Math.sin(t*.94),smooth(1.9,5.5,feet.near));
  poseCat(cat,t,cat.stride,cat.walking,cat.sit,glance);
}

export function createWildlife(scene,materials) {
  const cat=makeCat(scene,materials);
  const birds=[makePigeon(scene,materials,1.18,0x99a6ba),makePigeon(scene,materials,1.10,0xb3b7be)];
  const dolphins=[makeDolphin(scene,materials,1.17),makeDolphin(scene,materials,.97)];
  const ripples=makeRipples(scene);
  let previousTime, previousX, previousS, variant, onSea=false;
  return function update(state) {
    const moved=state.x!==previousX || state.s!==previousS;
    const reset=variant!==state.sceneVariant || previousTime===undefined || previousTime>state.time;
    const dt=reset?0:clamp(state.reduced?(moved?state.dt??0:0):state.time-previousTime,0,.16);
    previousTime=state.time;
    previousX=state.x;
    previousS=state.s;
    variant=state.sceneVariant;
    const atLane=state.index===stops.jeddah && Math.hypot(state.x-4,state.s+homeZ+9)<34;
    if(atLane)prowl(cat,state,dt,reset || !cat.root.visible);
    cat.root.visible=atLane;
    const atGate=state.index===stops.ahsa && Math.hypot(state.x+1,state.s+4)<33;
    for(let i=0;i<birds.length;i++) {
      const bird=birds[i];
      if(atGate)forage(bird,state,dt,i,reset || !bird.root.visible);
      bird.root.visible=atGate;
    }
    const boating=state.index===stops.sea && state.boating && !state.reduced;
    if(onSea && (!boating || reset)) {
      for(const fish of dolphins)fish.root.visible=false;
      ripples.clear();
    }
    if(boating) {
      for(let i=0;i<dolphins.length;i++) {
        const fish=dolphins[i];
        if(!onSea || reset) {
          fish.age=-.18-i*.72;
          fish.route=null;
        }
        swim(fish,state,dt,i,ripples);
      }
      ripples.draw(state);
    }
    onSea=boating;
  };
}
