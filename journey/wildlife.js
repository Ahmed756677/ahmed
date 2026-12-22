import * as T from './vendor/three.js';
import { Scenery } from './scenery.js';
import { canalX, clamp, mix, places, stops, seaEnd, seaStart, smooth, spacing, terrainY } from './places.js';

// One vertex-coloured mesh per moving joint, shared lighting with the street.
function piece(parent, materials, x, y, z, draw) {
  const builder = new Scenery(0, materials);
  const batch = {positions: [], colors: []};
  builder.batch = () => batch;
  draw(builder);
  if (batch.positions.length) builder.solids.set(0, batch);
  const joint = builder.finish();
  joint.position.set(x, y, z);
  joint.children.forEach(mesh => { mesh.castShadow = false; });
  parent.add(joint);
  return joint;
}

function makeCat(scene, materials) {
  const root = new T.Group();
  root.name = 'Lantern cat';
  root.visible = false;
  scene.add(root);
  const ginger = 0xcf733a, pale = 0xffe6b8, stripe = 0x94401e, cream = 0xfff1d1;
  piece(root, materials, 0, 0, 0, b => b.shadow(0, 0, .015, .29, .51, .41));
  const body = piece(root, materials, 0, .37, 0, b => {
    b.rock(0, 0, .025, .175, .175, .315, ginger, 1);
    b.rock(0, .006, -.178, .145, .164, .139, pale, 1);
    b.rock(0, .016, -.209, .128, .157, .117, cream, 1);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const z = -.04 + i * .095;
        b.beam([side * .106, .125, z - .027], [side * .162, .018, z], .026, stripe, 5, .006);
      }
    }
  });
  const head = piece(body, materials, 0, .115, -.248, b => {
    b.rock(0, .025, -.014, .163, .145, .145, ginger, 1);
    for (const side of [-1, 1]) {
      const sx = v => side * v;
      const a = [sx(.047), .109, -.063], c = [sx(.153), .090, -.039];
      const tip = [sx(.145), .234, -.03], back = [sx(.111), .109, .065];
      b.mesh([a, c, tip, back], [[0,1,2],[2,1,3],[0,2,3],[1,0,3]], ginger);
      b.tri([sx(.069), .121, -.064], [sx(.139), .112, -.051], [sx(.139), .200, -.044], 0xcc8b70);
      b.rock(sx(.083), .046, -.122, .037, .033, .021, stripe, 1);
      b.rock(sx(.084), .048, -.137, .023, .022, .012, 0xb8b971, 1);
      b.rock(sx(.084), .048, -.149, .009, .019, .006, 0x382e27);
      b.rock(sx(.086), .055, -.155, .004, .005, .003, cream);
      b.rock(sx(.044), -.016, -.137, .060, .044, .042, cream, 1);
      b.beam([sx(.086), -.005, -.160], [sx(.192), .012, -.154], .005, pale, 3, .001);
      b.beam([sx(.083), -.018, -.160], [sx(.177), -.032, -.160], .004, pale, 3, .001);
      b.beam([sx(.127), .016, -.083], [sx(.150), -.003, -.034], .016, stripe, 5, .004);
      b.beam([sx(.065), .132, -.062], [sx(.041), .083, -.134], .012, stripe, 4, .004);
    }
    b.rock(0, .001, -.168, .026, .016, .016, 0x9e6250);
  });
  const legs = [];
  for (const side of [-1, 1]) {
    for (const rear of [false, true]) {
      const leg = piece(root, materials, side * .113, .30, rear ? .21 : -.18, b => {
        b.rock(0, -.042, .004, rear ? .078 : .050, rear ? .124 : .095,
          rear ? .092 : .056, ginger, 1);
        b.beam([0,-.085,.003], [0,-.229,.019], rear ? .044 : .040, ginger, 7, .033);
        b.beam([0,-.198,.016], [0,-.264,.010], .035, cream, 7, .032);
        b.rock(0, -.267, -.013, .045, .034, .069, cream, 1);
      });
      legs.push({leg, rear, phase: (side > 0) === rear ? 0 : Math.PI});
    }
  }
  const tail = piece(body, materials, 0, .028, .272, b => {
    b.beam([0,0,0], [.025,.073,.12], .058, ginger, 8, .052);
    b.beam([.025,.073,.12], [.047,.238,.156], .052, ginger, 8, .049);
    b.beam([.036,.144,.134], [.041,.178,.145], .053, stripe, 8, .052);
  });
  const tip = piece(tail, materials, .047, .238, .156, b => {
    b.beam([0,0,0], [-.009,.116,-.003], .05, ginger, 8, .044);
    b.beam([-.005,.047,-.001], [-.006,.081,-.002], .05, stripe, 8, .047);
    b.beam([-.009,.116,-.003], [-.028,.165,-.072], .044, pale, 8, .032);
    b.rock(-.028,.165,-.072,.033,.035,.039,cream,1);
  });
  return {root, body, head, tail, tip, legs};
}

function poseCat(cat, t, stride, walking, sitting, glance) {
  const {body, head, tail, tip, legs} = cat;
  const bounce = walking * .013 * Math.cos(stride * 2);
  body.position.y = .37 - .106 * sitting + bounce;
  body.rotation.x = .53 * sitting;
  head.rotation.x = -.49 * sitting + .043 * Math.cos(stride) * walking;
  head.rotation.z = .077 * Math.sin(t * .91) * (1 - walking);
  head.rotation.y = glance;
  for (const {leg, rear, phase} of legs) {
    const step = Math.sin(stride + phase) * walking;
    leg.rotation.x = .48 * step - (rear ? .67 : .13) * sitting;
    leg.scale.y = 1 - (rear ? .42 : .12) * sitting;
    leg.position.z = (rear ? .21 : -.18) + (rear ? .045 : -.036) * sitting;
    leg.position.y = .30 * leg.scale.y * Math.cos(leg.rotation.x) + .049 * Math.max(0, step);
  }
  tail.rotation.set(-.2 + .25 * walking + 1.37 * sitting, .33 * Math.sin(t * 1.45), -.1 - .59 * sitting);
  const flick = Math.max(0, Math.cos(t * .83)) ** 7;
  tip.rotation.set(-.08 + .26 * Math.sin(t * 3.5) * flick, .32 * Math.sin(t * 2.1),
    .36 + .69 * Math.sin(t * 6) * flick);
}

function makeDove(scene, materials, x, y, z, yaw, size, wing) {
  const root = new T.Group();
  root.name = 'Canal dove';
  root.position.set(x, y, z);
  root.scale.setScalar(size);
  root.rotation.y = yaw;
  root.visible = false;
  scene.add(root);
  const body = piece(root, materials, 0, 0, 0, b => {
    for (const side of [-1, 1]) {
      const x = side * .048;
      b.beam([x,.104,0],[x,.019,.016],.013,0xb9795c,5,.011);
      b.beam([x,.020,.016],[x + side * .026,.012,-.044],.011,0xba7863,4,.005);
    }
    b.rock(0,.170,.017,.105,.127,.182,0xe0d9c6,1,0,-.23);
    for (const side of [-1, 1]) {
      b.rock(side * .080,.179,.086,.045,.081,.170,wing,1,0,-.19,side * .13);
      b.beam([side * .103,.217,.084],[side * .108,.164,.146],.016,0x666875,5,.012);
      b.beam([side * .095,.206,.128],[side * .100,.152,.190],.013,0x737681,5,.009);
      b.beam([side * .049,.148,.133],[side * .042,.102,.307],.058,wing,6,.023);
    }
  });
  const head = piece(body, materials, 0, .267, -.114, b => {
    b.rock(0,-.004,.007,.073,.086,.073,0xc6bfaf,1);
    b.rock(0,.036,-.023,.081,.079,.082,0xe8daca,1);
    b.beam([0,.030,-.071],[0,.018,-.150],.026,0x5e4b43,6,.002);
    for (const side of [-1,1]) {
      b.rock(side * .067,.046,-.049,.012,.014,.012,0x372e2a,1);
      b.beam([side * .066,-.006,-.019],[side * .063,-.011,.033],.012,0x556058,5,.008);
    }
  });
  return {root, head};
}

function makeDolphin(scene, materials, size) {
  const root = new T.Group();
  root.name = 'Reef dolphin';
  root.visible = false;
  root.scale.setScalar(size);
  scene.add(root);
  const silver = 0xc3d7d5, mid = 0x8daab2, back = 0x587b8c, belly = 0xe5e6d7;
  piece(root, materials, 0, 0, 0, b => {
    // From beak to tailstock. The pale belly sweeps up along both flanks.
    const sections = [
      [-.91,.033,.047,.028],[-.77,.061,.085,.027],[-.67,.10,.15,.071],
      [-.51,.19,.219,.087],[-.27,.239,.253,.057],[.06,.245,.244,.018],
      [.32,.187,.170,-.029],[.54,.113,.114,-.055],[.78,.043,.067,-.074],
    ];
    const n = 12;
    const rings = sections.map(([z,w,h,y]) => Array.from({length:n}, (_,i) => {
      const a = i * 2 * Math.PI / n;
      return [Math.sin(a) * w, y + Math.cos(a) * h, z];
    }));
    for (let k = 0; k < rings.length - 1; k++) {
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, height = Math.cos((i+.5) * 2 * Math.PI / n);
        const tint = height > .66 ? back : height > -.10 ? mid : height > -.60 ? silver : belly;
        b.quad(rings[k][i],rings[k][j],rings[k+1][j],rings[k+1][i],tint);
      }
    }
    b.mesh(rings[0], [Array.from({length:n}, (_,i) => i)], mid);
    // The curved leading edge and swept tips keep the fins readable in silhouette.
    b.mesh([[-.044,.210,-.025],[.044,.210,-.025],[0,.400,.105],[0,.525,.265],
      [0,.327,.200],[0,.174,.326]], [[0,2,3,4],[1,4,3,2],[0,4,5],[1,5,4],[0,1,2]], back);
    for (const side of [-1,1]) {
      const v = [[side*.168,-.044,-.301],[side*.212,-.027,-.228],[side*.242,-.078,-.118],
        [side*.434,-.207,.071],[side*.401,-.185,-.070]];
      b.mesh(v,[[0,1,2],[1,3,2],[0,4,3,1]],back);
      b.rock(side*.166,.092,-.536,.020,.021,.034,0x243e48,1);
      b.beam([side*.081,.008,-.736],[side*.117,.018,-.639],.009,0x5d7d81,4,.005);
    }
  });
  const tail = piece(root, materials, 0, -.064, .684, b => {
    b.beam([0,0,0],[0,.009,.128],.069,mid,8,.040);
    for (const side of [-1,1]) {
      const v = [[0,.024,.099],[side*.13,.042,.105],[side*.286,.056,.151],
        [side*.394,.065,.248],[side*.188,.024,.227],[side*.057,.004,.194],[0,-.012,.148]];
      b.mesh(v, [[0,1,4,5,6],[1,2,3,4],[1,6,4],[4,3,2]], mid);
    }
  });
  return {root, tail, cycle:-1, route:null};
}

// Static reef islands, moored dhows, jetty ends and the small guiding buoy.
// Each course is chosen underwater, then remains fixed while the pair surfaces.
const seaObstacles = [[-23,14,10],[33,-23,13],[-53,-49,16],[20,52,7.5],[53,25,16],
  [11,6,3.8],[-10,-26,5],[16,-52,3.6],[-21,52,4.6],[2,4,1.1]];

function course(state, preferredSide) {
  const h = state.heading || 0, fx = Math.sin(h), fs = Math.cos(h);
  for (const side of [preferredSide, -preferredSide]) {
    for (const lead of [4.6, 9.4, -5.2]) {
      const x = state.x + fx * lead + fs * side * 3.6;
      const s = state.s + fs * lead - fx * side * 3.6;
      const route = {x,s, dx:fx * 4.2 + fs * side * 2.8, ds:fs * 4.2 - fx * side * 2.8,
        bowX:fs * side * .57, bowS:-fx * side * .57};
      let clear = true;
      for (const u of [0,.25,.50,.75,1]) {
        const px = x + route.dx * u + route.bowX * Math.sin(Math.PI * u);
        const ps = s + route.ds * u + route.bowS * Math.sin(Math.PI * u);
        const z = stops.sea * spacing - ps;
        if (ps < seaStart + 2.5 || ps > seaEnd - 2.5 ||
            (Math.abs(px) < 8 && (Math.abs(z-94) < 9 || Math.abs(z+62) < 8)) ||
            seaObstacles.some(([ox,oz,r]) => Math.hypot(px-ox,z-oz) < r+1.1)) {
          clear = false;
          break;
        }
      }
      if (clear) return route;
    }
  }
  return null;
}

function swim(fish, state, t, index) {
  const wave = (t + (index ? .42 : 1.14)) / 5.55;
  const cycle = Math.floor(wave);
  if (fish.cycle !== cycle) {
    fish.cycle = cycle;
    fish.route = course(state, index ? -1 : 1);
  }
  const u = (wave - cycle) * 2.12, path = fish.route;
  fish.root.visible = Boolean(path) && u < 1;
  if (!fish.root.visible) return;
  const arc = Math.sin(Math.PI * u), tangent = Math.PI * Math.cos(Math.PI * u);
  const x = path.x + u * path.dx + path.bowX * arc;
  const s = path.s + u * path.ds + path.bowS * arc;
  const dx = path.dx + path.bowX * tangent, ds = path.ds + path.bowS * tangent;
  // A dolphin dives if the player steers into its path.
  const depth = 1.4 * (1 - smooth(1.0, 2.9, Math.hypot(x - state.x, s - state.s)));
  const height = index ? 1.58 : 1.9;
  fish.root.position.set(x, -.73 + height * arc - depth, -s);
  fish.root.rotation.order = 'YXZ';
  fish.root.rotation.set(Math.atan2(height*tangent,Math.hypot(dx,ds)),Math.atan2(-dx,ds),.09 * arc * (index ? -1 : 1));
  fish.tail.rotation.x = .21 * Math.sin(2 * Math.PI * u + .48);
}

const homeZ = -stops.jeddah * spacing;
const catSteps = [[3.22,12.3],[4.12,9.0],[3.92,5.8],[4.08,8.65]];
const lampSeat = [3.73,5.72];

export function createWildlife(scene, materials) {
  const cat = makeCat(scene, materials);
  const canalY = places[0].height;
  const birds = [
    makeDove(scene, materials, -3.25, canalY + 1.29, 5, -.79, 1.16, 0x959da0),
    makeDove(scene, materials, canalX(1.5) + 1.28, canalY + .85 - .018*1.28**2, -.57, 2.25, 1.08, 0xa49b92),
  ];
  const dolphins = [makeDolphin(scene, materials, 1.17), makeDolphin(scene, materials, .95)];
  let waypoint = 0, stride = 0, rest = .72, sit = 0, onSea = false, seaTime = 0, previousTime;
  cat.root.position.set(3.42, places[stops.jeddah].height, homeZ + 10.2);
  return function update(state) {
    const dt = previousTime === undefined || state.reduced ? 0 : clamp(state.time - previousTime, 0, .16);
    previousTime = state.time;
    const visibleCat = state.index === stops.jeddah && Math.abs(state.s + homeZ) < 54;
    const lit = state.earned.has(stops.jeddah);
    const pos = cat.root.position;
    if (visibleCat) {
      const arrival = !cat.root.visible;
      if (lit && (arrival || state.reduced)) {
        pos.set(lampSeat[0], places[stops.jeddah].height, homeZ + lampSeat[1]);
        cat.root.rotation.y = 1.44;
        sit = 1;
      }
      let target = lit ? lampSeat : catSteps[waypoint];
      const nervous = Math.hypot(state.x - pos.x, -state.s - pos.z) < 1.08;
      if (nervous && !state.reduced) {
        // Slip along the edge of the lane, away from the visitor's feet.
        target = [4.35, pos.z-homeZ + (pos.z < -state.s ? -1 : 1) * 1.62];
      }
      const dx = target[0]-pos.x, dz = homeZ+target[1]-pos.z;
      const distance = Math.hypot(dx,dz);
      let walking = 0;
      if (distance < .05 && !lit && !nervous) {
        waypoint = (waypoint+1)%catSteps.length;
        rest = waypoint%2 ? 2.4 : 1.15;
      } else if (distance > .045 && (lit || nervous || rest <= 0)) {
        const advance = Math.min(distance, dt*(nervous ? 1.25 : .77));
        if (advance > 0) {
          pos.x += dx / distance * advance;
          pos.z += dz / distance * advance;
          stride += advance * 11.7;
          walking = 1;
          const yaw = Math.atan2(-dx,-dz), angle = yaw - cat.root.rotation.y;
          cat.root.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * Math.min(1,dt*7.8);
        }
      }
      rest -= dt;
      const settled = lit && !nervous && distance < .18;
      sit = mix(sit, settled ? 1 : 0, Math.min(1,dt*4));
      if (settled) {
        const angle = 1.44-cat.root.rotation.y;
        cat.root.rotation.y += Math.atan2(Math.sin(angle),Math.cos(angle))*Math.min(1,dt*3);
      }
      pos.y = terrainY(pos.x, -pos.z);
      const glance = .22 * Math.sin(state.time*.93) + (nervous ? .12 : 0);
      poseCat(cat,state.time,stride,walking,sit,glance);
    }
    cat.root.visible = visibleCat;
    const atGate = state.index === stops.ahsa && Math.abs(state.s) < 47;
    for (let i = 0; i < birds.length; i++) {
      const bird = birds[i];
      bird.root.visible = atGate;
      if (!atGate) continue;
      const t = state.time*.68+i*2.1;
      const peck = Math.max(0, Math.cos(t))**26;
      bird.head.rotation.set(-.27*peck, .39*Math.sin(t*.73+i), .09*Math.cos(t));
      bird.head.position.y = .267-.028*peck;
    }
    const boating = state.index === stops.sea && state.boating;
    if (boating) {
      if (!onSea) {
        seaTime = 0;
        for (const fish of dolphins) fish.cycle = -1;
      }
      seaTime += dt;
      if (!state.reduced || !onSea) {
        dolphins.forEach((fish,i) => swim(fish,state,seaTime,i));
      }
    } else if (onSea) {
      for (const fish of dolphins) fish.root.visible = false;
    }
    onSea = boating;
  };
}
