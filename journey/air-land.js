import * as T from './vendor/three.js';
import { Scenery } from './scenery.js';
import { route, groundHeight } from './flight.js';

const { sin, cos, PI, hypot } = Math;
const places = Object.fromEntries(route.map(p => [p.id, p]));
const amber = 0xffae49, honey = 0xffdb82, pearl = 0xfff3cd, blue = 0x73dedf;
const sand = 0xc08a56, clay = 0x9d6042, stone = 0x6c5d5b, lime = 0xe4c995;
const wood = 0x603d2d, slate = 0x45445a, green = 0x4d774e;
const clamp = x => Math.max(0, Math.min(1, x));

// North is increasing s, i.e. negative Three.js Z. A fine lattice covers
// the settlements. The outer strips widen towards the foggy horizon.
function terrain(scene) {
  const edge = [5, 12, 22, 35, 53, 78, 112, 159, 224, 315, 445, 640, 920, 1220];
  const axis = (a,b) => {
    const row = edge.map(k => a - k).reverse();
    for (let i = a; i <= b; i += 5) row.push(i);
    return row.concat(edge.map(k => b + k));
  };
  const xs = axis(-510,435), ss = axis(-515,495);
  const width = xs.length, size = width * ss.length;
  const xyz = new Float32Array(size * 3), rgb = new Float32Array(size * 3);
  const indices = new Uint32Array((width - 1) * (ss.length - 1) * 6);
  const sand = new T.Color(0x876248), sandtop = new T.Color(0xbc8657);
  const stone = new T.Color(0x393952), ridge = new T.Color(0x716071);
  const shore = new T.Color(0xbbac83), meadow = new T.Color(0x3e704d);
  const soil = new T.Color(), rock = new T.Color();
  const groves = ['ahsa','asir','baha','jawf','qassim','jazan'].map(id => places[id]);
  let face = 0;
  for (let j = 0; j < ss.length; j++) {
    for (let i = 0; i < width; i++) {
      const k = j * width + i, x = xs[i], s = ss[j];
      const y = groundHeight(x,s);
      xyz[k*3] = x;
      xyz[k*3+1] = y;
      xyz[k*3+2] = -s;
      const fold = sin(.18*x + .21*s + 1.9*sin(.06*x - .08*s));
      const veins = sin(.026*s - .091*x + 1.5*cos(.049*s));
      const elevation = clamp((y - 7 + 1.5*veins) / 11);
      soil.copy(sand).lerp(sandtop,.41 + .27*fold + .16*veins);
      rock.copy(stone).lerp(ridge,clamp(.37 + .24*veins + .22*fold + (y-20)*.015));
      soil.lerp(rock,elevation);
      let garden = 0;
      for (const p of groves) {
        const d = (x - p.x)**2 + (s - p.s)**2;
        garden = Math.max(garden,1 - d/(p.id === 'ahsa' ? 1820 : 980));
      }
      soil.lerp(meadow,garden * (.73 + .16*veins));
      soil.lerp(shore,clamp(1 - y * .8) * .83);
      soil.multiplyScalar(.91 + .07 * sin(x*2.32 + s*1.72));
      soil.toArray(rgb, k*3);
      if (i && j) {
        indices[face++] = k-width-1; indices[face++] = k-width; indices[face++] = k-1;
        indices[face++] = k; indices[face++] = k-1; indices[face++] = k-width;
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setIndex(new T.BufferAttribute(indices,1));
  geo.setAttribute('position',new T.BufferAttribute(xyz,3));
  geo.setAttribute('color',new T.BufferAttribute(rgb,3));
  geo.computeVertexNormals();
  scene.add(new T.Mesh(geo,new T.MeshLambertMaterial({ vertexColors:true, color:0xc4d4f0 })));
  // Sample the rendered triangle for tiny road lights and tree roots.
  return (x,s) => {
    if (x < -510 || x >= 435 || s < -515 || s >= 495) return groundHeight(x,s);
    const i = (x+510)/5, j = (s+515)/5;
    const u = i - Math.floor(i), v = j - Math.floor(j);
    const k = ((Math.floor(j)+edge.length)*width + Math.floor(i)+edge.length)*3+1;
    const a = xyz[k], b = xyz[k+3], c = xyz[k+width*3], d = xyz[k+width*3+3];
    return u+v <= 1 ? a + (b-a)*u + (c-a)*v : d + (c-d)*(1-u) + (b-d)*(1-v);
  };
}

function moonWater(scene) {
  const { positionWorld, cameraPosition, uniform, normalize, color, mix, smoothstep, sin, cos } = T.TSL;
  const time = uniform(0);
  const x = positionWorld.x, z = positionWorld.z;
  const view = normalize(positionWorld.sub(cameraPosition));
  const swell = sin(z.mul(.59).add(x.mul(.33)).add(time.mul(.48)));
  const wave = sin(z.mul(2.81).add(x.mul(1.2)).add(swell.mul(1.76)).sub(time.mul(.77)))
    .mul(.69).add(cos(z.mul(1.4).sub(x.mul(.71)).add(time.mul(.39))).mul(.31));
  const pigment = mix(color(0x092039),color(0x155373),swell.mul(.16).add(wave.mul(.14)).add(.48));
  // The crescent lies on the [0.44, 0.27, 0.86] bearing. Break its reflection
  // into little wave crests rather than painting a static shaft on the sea.
  const cross = view.x.mul(.86).sub(view.z.mul(.44)).add(wave.mul(.042));
  const along = view.x.mul(.44).add(view.z.mul(.86));
  const light = smoothstep(.57,.95,along).mul(smoothstep(.012,.18,cross.abs()).oneMinus());
  const sparkle = smoothstep(.46,.95,wave);
  const water = new T.MeshBasicNodeMaterial();
  water.colorNode = mix(pigment,color(0xabcfe5),light.mul(sparkle.mul(.89).add(.09)).add(sparkle.mul(.065)));
  const sea = new T.Mesh(new T.PlaneGeometry(3300,3300),water);
  sea.rotation.x = -PI/2;
  sea.renderOrder = 1;
  scene.add(sea);
  return time;
}

// Crossed, feathered planes remain visible at grazing angles and overhead.
// The small central copies preserve the bright lamp within each diffuse pool.
function cityLights(scene, halo, lamps) {
  const vertices = [], uv = [], indices = [];
  for (const r of [1, .225]) {
    for (let axis = 0; axis < 3; axis++) {
      const start = vertices.length / 3;
      for (const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
        const a = [r*u, r*v, 0];
        vertices.push(a[axis], a[(axis+1)%3], a[(axis+2)%3]);
        uv.push((u+1)/2, (v+1)/2);
      }
      indices.push(start,start+1,start+2,start,start+2,start+3);
    }
  }
  const bulb = new T.BufferGeometry();
  bulb.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  bulb.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  bulb.setIndex(indices);
  const material = new T.MeshBasicMaterial({
    map:halo, transparent:true, blending:T.AdditiveBlending, side:T.DoubleSide,
    forceSinglePass:true, depthWrite:false, opacity:.83,
  });
  const lights = new T.InstancedMesh(bulb,material,lamps.length);
  const matrix = new T.Matrix4(), tint = new T.Color();
  for (let i = 0; i < lamps.length; i++) {
    const { x,y,z,size,tint:paint } = lamps[i];
    matrix.makeScale(size,size*.69,size).setPosition(x,y,z);
    lights.setMatrixAt(i,matrix);
    lights.setColorAt(i,tint.set(paint));
  }
  lights.renderOrder = 2;
  scene.add(lights);
}

// Small architectural and botanical details are merged in world-space by
// Scenery. Nothing here costs a separate object or material per dwelling.
function datePalm(b,x,y,z,h) {
  const a = b.rand()*PI*2;
  const base = [x,y-.31,z], crown = [x+.11*h*cos(a),y+h*.81,z+.11*h*sin(a)];
  b.beam(base,crown,.115,0x885333,5,.073);
  for (let j=0; j<10; j++) {
    const t = a+j*2.4, u = cos(t), v = sin(t), r = h*(.37-.013*j);
    const point = (d,f,w) => [crown[0]+r*(u*d-v*w), crown[1]+h*f, crown[2]+r*(v*d+u*w)];
    const lift = .087+j*.012, tip = point(1,-.12+.029*j,0);
    const l = point(.56,lift-.05,-.156), c = point(.57,lift,0), rgt = point(.53,lift-.056,.168);
    b.quad(crown,l,tip,c, j<5 ? 0x386341 : 0x7ba044);
    b.quad(crown,c,tip,rgt, j<5 ? 0x264f3a : 0x538839);
  }
}

function juniper(b,x,y,z,h) {
  b.beam([x,y-.15,z],[x,y+h*.87,z],.107,wood,4,.044);
  for (let j=0; j<8; j++) {
    const a = j*2.4, dx = cos(a), dz = sin(a), r = h*(.33-.021*j);
    const px = x+r*dx, pz = z+r*dz, py = y+h*(.31+.075*j);
    const bottom = [x,py-.16*h,z], tip = [px,py+.12*h,pz];
    const top = [x,py+.19*h,z];
    b.quad(bottom,[px*.48+x*.52-dz*r*.53,py,pz*.48+z*.52+dx*r*.53],top,tip,0x447352);
    b.quad(bottom,tip,top,[px*.56+x*.44+dz*r*.51,py,pz*.56+z*.44-dx*r*.51],0x274b3f);
  }
}

function house(b,h,w,paint,highland = false) {
  const d = w*.89;
  b.box(0,h*.5-.68,0,w,h+1.36,d,paint);
  b.box(0,h,0,w+.19,.15,d+.19,highland?lime:0xd5a972);
  b.box(0,h+.064,0,w-.4,.09,d-.36,paint);
  const floors = Math.max(1,Math.floor(h/1.47));
  for (let i=0; i<floors; i++) {
    const y = (i+.59)*h/floors;
    for (const sign of [-1,1]) {
      b.box(w*.21*sign,y,d*.5,.38,.47,.08,lime);
      b.box(w*.21*sign,y,d*.5+.04,.25,.36,.095,i%2 ? 0x895132 : 0x28565a);
      if ((i+sign)%2) b.glow(w*.21*sign,y,d*.5+.166,.53,honey);
    }
    if (highland) {
      b.box(0,y+.41,0,w+.046,.066,d+.046,lime);
      b.box(-w*.5,y,0,.1,.39,.32,0xffba6a);
      b.glow(-w*.5-.086,y,0,.52,honey);
    }
  }
  for (const sign of [-1,1]) b.box((w*.5-.15)*sign,h+.18,d*.5-.15,.29,.35,.29,lime);
}

function battlement(b,h,span,d,paint) {
  b.box(0,h*.5-.83,0,span,h+1.66,d,paint);
  for (const f of [-1,1]) {
    b.box(0,h-.21,d*.5*f,span+.24,.13,.34,lime);
    b.box(span*.5*f,h-.21,0,.34,.13,d,lime);
    for (let i=.5; i<span; i+=.91) b.box(i-span*.5,h+.16,d*.5*f,.45,.43,.38,paint);
    for (let i=.55; i<d; i+=.92) b.box(span*.5*f,h+.16,i-d*.5,.38,.43,.45,paint);
  }
  for (let i=1; i<span; i+=1.63) {
    b.box(i-span*.5,h-1.08,d*.5,.21,.45,.12,wood);
    b.glow(i-span*.5,h-1,d*.5+.12,.84,honey);
  }
}

function minaret(b,x,z,h,paint) {
  b.cyl(x,h*.28-.55,z,.34,.54,h*.56+1.1,paint,8);
  b.cyl(x,h*.715,z,.208,.278,h*.31,lime,8);
  for (const y of [h*.54,h*.84]) {
    b.cyl(x,y,z,.56,.42,.24,lime,8);
    b.glow(x,y+.15,z,1.58,honey);
  }
  b.cyl(x,h*.933,z,.012,.34,h*.14,paint,8);
  b.glow(x,h,z,.68,pearl);
}

function cityBlocks(b,ground,p) {
  if (p.id==='sea' || p.id==='alula') return;
  const dense = ['jeddah','najd','eastern','madinah'].includes(p.id);
  const rural = ['north','jawf','baha','tabuk','asir','hail','najran'].includes(p.id);
  const street = dense?7:rural?4:5;
  const turn = .31*sin(p.s*.047), ca = cos(turn), sa = sin(turn);
  const paints = rural ? [stone,clay,0x976755,0xc19974] : [0x766567,0x998274,0xb89b7a,0x78625b];
  for (let i=-street; i<=street; i++) {
    for (let j=-street; j<=street; j++) {
      const radial = hypot(i,j);
      if (radial < (p.id==='ahsa'?4.97:3.61) || radial > street+.84 || b.rand() < (rural ? .44 : .27)) continue;
      const u = i*6.1, v = j*6.1;
      const x = p.x + ca*u-sa*v, s = p.s + sa*u+ca*v;
      const y = ground(x,s);
      if (y<.54 || runway(x,s)) continue;
      const h = .7 + b.rand()**2 * (dense?3.6:1.8);
      const w = 1.78 + b.rand()*2.4, d = 1.58 + b.rand()*2.5;
      const tint = paints[Math.floor(b.rand()*paints.length)];
      b.group(x,y,-s,turn,()=>{
        b.box(0,h*.5-.74,0,w,h+1.48,d,tint);
        if (b.rand()>.55) b.box(.36,h+.23,.14,w*.48,.47,d*.52,sand);
        b.glow(w*.34,h+.15,d*.37,1.31,b.rand()<.18?pearl:honey);
        b.glow(w*.52,h*.54+.21,.21,1.26,amber);
        if (dense && h>1.65) b.glow(-w*.54,h*.72,d*.36,1.07,pearl);
      });
      const lightX = x + 2.67*ca, lightS = s + 2.67*sa;
      b.glow(lightX,ground(lightX,lightS)+.36,-lightS,2.19,b.rand()<.16?blue:amber);
    }
  }
}

function grove(b,ground,p) {
  // Parallel falaj channels, leaf shadows and small pools frame the landing.
  for (const sign of [-1,1]) {
    for (let i=-3; i<=3; i++) {
      for (let j=0; j<5; j++) {
        const u = sign*(19.3+j*3.32) + b.rand()*1.44;
        const v = i*4.68 + 1.62*b.rand();
        const x = p.x+u, s = p.s+v, y = ground(x,s);
        if (y < .3 || runway(x,s)) continue;
        datePalm(b,x,y,-s,3.78+2.38*b.rand());
        if ((i + j)%3 === 0) b.glow(x,y+.39,-s,1.48,honey);
      }
      const x = p.x+i*4.53+1.6*sign, s = p.s+sign*(18+b.rand()*2);
      if (!runway(x,s)) datePalm(b,x,ground(x,s),-s,3.87+1.61*b.rand());
    }
    b.group(p.x,ground(p.x,p.s),-p.s,0,()=>{
      b.box(sign*16.2,.006,0,1.36,.062,31.8,0x1a8787);
      for (const offset of [-.78,.78]) b.box(sign*16.2+offset,.034,0,.19,.19,31.8,0xaf9e74);
      b.box(0,.022,sign*15.71,32.75,.072,.92,0x227478);
      for (let i=-3; i<=3; i++) {
        b.box(sign*16.62,.32,i*3.76,.15,.59,.15,wood);
        b.glow(sign*16.62,.7,i*3.76,1.46,i%2?honey:amber);
      }
      b.box(sign*16.2,.23,0,2.24,.25,2.14,wood);
      b.cyl(sign*19.72,.017,6.91,3.15,3.25,.12,0x227c83,14);
    });
  }
}

function terraces(b,ground,p) {
  for (let i=0; i<6; i++) {
    let prev;
    for (let j=-7; j<=7; j++) {
      const u = 13+i*2.72+sin(j*.39+i*.2)*1.45;
      const z = -p.s+j*2.62;
      const x = p.x+u, y = ground(x,-z);
      const row = [[x,y+.17,z],[x+2.53,ground(x+2.53,-z)+.22,z],[x,y-.62,z]];
      if (prev) {
        b.quad(prev[0],row[0],row[1],prev[1],i%2?0x57754a:0x74954d);
        b.quad(prev[0],prev[2],row[2],row[0],0x71685b);
      }
      prev = row;
      if ((j+i)%4===0) b.glow(x,y+.53,z,1.19,honey);
      if (i%2 && j%3===0) juniper(b,x+1.42,ground(x+1.42,-z),z,3.11+b.rand());
    }
  }
}

function launchDeck(b,p,ground) {
  for (const side of [-1,1]) {
    // Dark slate retaining walls open to the southern take-off corridor.
    for (let i=-4; i<=4; i++) {
      const x = p.x+side*11.75, z = -p.s+i*2.18, y = ground(x,-z);
      b.box(x,y-.29,z,1.46,.91,2.24,stone);
      b.box(x,y+.177,z,1.51,.11,2.25,lime);
      if (i%2===0) {
        b.box(x,y+.65,z,.14,.91,.14,wood);
        b.glow(x,y+1.15,z,1.81,honey);
      }
    }
  }
}

function sail(b) {
  b.rock(0,.18,0,.96,.46,2.56,0x9a603e,0);
  b.beam([0,.3,0],[0,3.95,.05],.073,wood,5,.041);
  b.tri([0,3.86,.01],[-.38,.72,1.79],[-.055,1.08,-.33],lime);
  b.tri([0,3.03,0],[.38,.78,-1.93],[.054,.83,-.24],0xdfb47b);
  b.glow(0,4.01,.04,1.29,pearl);
  b.glow(0,.81,-1.61,1.06,amber);
}

function harbor(b,p,ground) {
  const dir = p.id==='eastern'?1:-1;
  // Find water along the actual shore, including the estuary at Jazan.
  for (let i=-3; i<=3; i++) {
    const s = p.s + i*6.72;
    let x = p.x;
    for (let j=0; j<64 && ground(x,s)>.03; j++) x+=dir;
    if (ground(x,s)>.03) continue;
    if (i%2===0) {
      b.box(x+dir*3,.22,-s,8,.39,1.04,wood);
      b.glow(x+dir*6.8,.72,-s,1.56,blue);
    }
    const px = x+dir*(10.2+b.rand()*4.1);
    if (ground(px,s)<0) b.group(px,0,-s,b.rand()*2,sail.bind(null,b));
  }
}

function skyline(b) {
  // The sky bridge and the spherical observation deck have very different
  // silhouettes, so the capital stays readable against a field of lights.
  b.box(0,2.62,0,3.71,6.92,1.72,0x466b86);
  for (const sign of [-1,1]) {
    const x = sign*1.52;
    b.box(x,7.81,0,.69,3.47,1.69,0x527991);
    for (const f of [-1,1]) {
      b.tri([sign*1.22,8.73,f*.84],[0,6,f*.84],[sign*1.22,6,f*.84],0x7196b0);
      b.box(x,5.22,f*.88,.13,8.51,.08,0x9ed3d6);
    }
    for (let i=0;i<5;i++) b.glow(x,1.36+1.96*i,.92,1.11,blue);
  }
  b.box(0,9.47,0,3.79,.39,1.61,0x9aafb8);
  b.glow(0,9.74,0,2.11,pearl);
  b.group(7.81,0,2.91,.36,()=>{
    b.cyl(0,2.47,0,.68,2.35,7.02,0x78675c,4);
    b.rock(0,6.42,0,.91,.91,.91,0xd49731,1);
    b.glow(0,6.54,0,1.74,amber);
    for (const dx of [-1,1]) for (const dz of [-1,1]) {
      b.beam([dx*1.69,0,dz*1.69],[0,8.96,0],.11,lime,4,.052);
    }
  });
}

function archedRock(b) {
  for (const side of [-1,1]) {
    const w = side < 0 ? 1.61 : 3.91;
    for (let j=0; j<6; j++) {
      const x = side * (1.97 + w*.72 - Math.max(0,j-2)*.37);
      b.rock(x,.44+j*1.13,0,w,.99+1.52/(j+1),w*.93, j%2?0xc5673f:0xb5563c,1,j*.11);
    }
    b.glow(side*2,1,2,3,amber);
  }
  b.rock(.77,6.37,0,5.09,2.09,2.59,0xd67742,1,.09,0,.037);
  b.rock(1.16,7.37,0,3.75,1.39,2.24,0xe18e51,1,.17);
}

function camp(b) {
  for (let i=-2; i<=2; i++) {
    const t = i * .86;
    b.group(6*sin(t),0,-6*cos(t),-t,()=>{
      for (const f of [-1,1]) {
        const side = f * 1.9;
        b.quad([0,2.4,-1.59],[0,2.4,1.59],[side,.57,1.59],[side,.57,-1.59],0x372c37);
        b.tri([0,2.4,-1.59],[side,.57,-1.59],[0,.57,-1.59],0x673d34);
        for (let j=-1; j<=1; j++) {
          b.beam([0,2.46,j*1.23],[side,.63,j*1.23],.061,lime,4);
        }
      }
      b.box(0,.84,1.34,.076,2.92,.076,wood);
      b.glow(.53,.74,1.74,.99,honey);
    });
  }
  b.rock(0,.39,0,.49,.94,.53,0xfa6f2c,0);
  b.glow(0,.83,0,3.24,amber);
}

function runway(x,s) {
  const u = x-places.ahsa.x, v = s-places.ahsa.s;
  return (x-places.asir.x)**2 + (s-places.asir.s)**2 < 144 || u*u + v*v < 256 ||
    (u>0 && v>0 && Math.abs(u-v)<10 && u+v<86);
}

function roads(b, ground) {
  // These are connected valley roads rather than the flight itinerary.
  const paths = [
    ['jazan','asir',5], ['asir','najran',-9], ['asir','baha',10], ['baha','jeddah',-7],
    ['baha','najd',-24], ['jeddah','madinah',-18], ['madinah','alula',-8],
    ['madinah','qassim',-16], ['alula','tabuk',8], ['alula','hail',7],
    ['tabuk','jawf',-14], ['jawf','north',3], ['north','hail',6], ['jawf','hail',14],
    ['hail','qassim',-11], ['qassim','najd',9], ['najd','eastern',14],
    ['najd','ahsa',-12], ['eastern','ahsa',-6],
  ];
  for (const [from,to,bend] of paths) {
    const a = places[from], end = places[to];
    const dx = end.x-a.x, ds = end.s-a.s;
    const length = hypot(dx,ds), steps = Math.ceil(length / 2.85);
    let previous;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const offset = (bend + 5*sin(11*u+dx) + 1.7*cos(23*u)) * sin(u*PI);
      const x = a.x + dx*u - ds*offset/length;
      const s = a.s + ds*u + dx*offset/length;
      const y = ground(x,s);
      if (y < .25 || runway(x,s)) { previous = null; continue; }
      const wx = .48*ds/length, wz = .48*dx/length;
      const l = [x+wx,ground(x+wx,s-wz)+.095,-s+wz];
      const r = [x-wx,ground(x-wx,s+wz)+.095,-s-wz];
      if (previous) b.quad(previous.l,previous.r,r,l,0x494451);
      previous = {l,r};
      if (b.rand() > .12) b.glow(l[0],l[1]+.29,l[2],1.61+b.rand()*.85, i%7 ? amber : honey);
      if (i%15 === 3) b.glow(r[0],r[1]+.24,r[2],1.29,pearl);
    }
  }
}

function dunes(b, ground) {
  for (let i = 0; i < 224; i++) {
    const x = 28 + b.rand()*381, s = -415 + b.rand()*398;
    const y = ground(x,s);
    if (y < 2 || y > 14) continue;
    const w = 7 + b.rand()*17, height = .9 + 3.1*b.rand();
    const dir = -.48 + .17*sin(.03*s);
    const point = (u,v,h) => {
      const px = x + w * (cos(dir)*u - sin(dir)*v);
      const ps = s + w * (cos(dir)*v + sin(dir)*u);
      return [px,ground(px,ps)+h,-ps];
    };
    let prev;
    for (let j = -4; j <= 4; j++) {
      const u = j*.25, bow = u*u*.45, h = (1-u*u)*height;
      const row = [point(u,bow-.55,-.4), point(u,bow,h), point(u,bow+.26,-.36)];
      if (prev) {
        b.quad(prev[0],row[0],row[1],prev[1],0xba8759);
        b.quad(prev[1],row[1],row[2],prev[2],0x795443);
      }
      prev = row;
    }
  }
}

function inland(b,ground,p,at,palm) {
  if (p.id==='alula') {
    at(-7,8,()=>archedRock(b),-.43);
    for (let j=0; j<14; j++) {
      const x = (j%2?1:-1)*(13+7*b.rand()), s = -21+b.rand()*33;
      at(x,s,()=>{
        const h = 2.4+4.13*b.rand();
        b.rock(0,h*.31,0,3.5,h*.78,3.91,0x904441,1);
        b.rock(.11,h*.74,.19,3.18,h*.46,3.15,0xbf6242,0,j);
        b.glow(2,.8,2,2.69,amber);
      });
    }
    for (let i=0; i<10; i++) palm(5+b.rand()*3,-10+2.26*i,3.18+b.rand());
  } else if (p.id==='jawf' || p.id==='tabuk' || p.id==='hail') {
    const hail = p.id==='hail', jawf = p.id==='jawf';
    at(9,-5,()=>{
      if (hail) b.rock(0,.4,0,8.76,3.21,6.54,0x624855,1,.15);
      b.group(0,hail?2.72:0,0,0,()=>{
        battlement(b,3.45,11,5.65,sand);
        b.group(-3.63,0,1.24,0,()=>battlement(b,5.95,3.31,3.65,clay));
        if (!hail) {
          for (const f of [-1,1]) {
            b.cyl(5,2.25,2.37*f,1.14,1.72,6.67,sand,9);
            b.glow(5,5.65,2.37*f,1.74,amber);
          }
        }
      });
    },.34);
    for (let j=0; j<15; j++) {
      const dx = -5-(j%3)*3.2, ds = Math.floor(j/3)*3.59-7;
      if (jawf) at(dx,ds,()=>{
        b.beam([0,-.3,0],[0,1.62,0],.15,wood,4,.09);
        b.rock(0,1.86,0,1.26,.91,1.21,green,0,j);
      });
      else if (hail) at(dx-6,ds+7,()=>b.rock(0,.6,0,2.59,2+b.rand()*5.62,2.47,0x665061,0,j));
      else palm(dx,ds,3.7+b.rand()*1.2);
    }
  } else if (p.id==='north') {
    at(-8,5,()=>camp(b),.48);
    at(9,-8,()=>camp(b),-1.97);
  } else if (p.id==='qassim') {
    at(-8,4,()=>{
      b.cyl(0,2.18,0,.66,.86,5.97,lime,9);
      b.cyl(0,5.56,0,2.41,.71,1.61,sand,12);
      b.cyl(0,6.64,0,2.37,2.44,.69,lime,12);
      b.cyl(0,7.16,0,.07,2.38,.48,sand,12);
      b.glow(0,7.53,0,2.11,pearl);
    });
    for (let i=-2; i<=2; i++) {
      for (let j=0; j<4; j++) palm(5+j*3.1,3.34*i,3.81+b.rand()*1.52);
      at(-7+i*3.14,-7,()=>{
        b.box(0,1,0,2.64,2.71,3.62,clay);
        b.box(0,2.19,1.97,2.92,.16,1.19,i%2 ? lime:0x953c35);
        b.glow(0,1.45,2.14,1.47,honey);
      });
    }
  } else if (p.id==='najd') {
    at(-10,8,()=>skyline(b),-.57);
    for (let i=-3; i<=3; i++) {
      at(7+b.rand()*4,i*4.53,()=>{
        const h = 4+b.rand()*5;
        b.box(0,h*.5-.55,0,2.83,h+1.1,2.9,0x536583);
        for (let j=1; j<h; j+=1.47) b.box(0,j,0,2.96,.139,3.02,0x9baabb);
        b.glow(0,h+.31,0,1.82,i%2 ? blue : pearl);
      },.29);
    }
  } else if (p.id==='eastern') {
    harbor(b,p,ground);
    at(-7,7,()=>{
      b.cyl(0,2.22,0,.71,1.92,5.76,lime,10);
      b.cyl(0,5.5,0,2.51,.83,1.2,0x9fa3b4,10);
      b.cyl(0,6.63,0,2.06,2.42,1.15,0x387087,12);
      b.cyl(0,7.72,0,.16,2.24,1.11,lime,12);
      for (let i=0;i<9;i++) b.glow(2.32*cos(i*.698),6.75,2.32*sin(i*.698),1.31,blue);
    });
    for (let i=-4;i<=4;i++) palm(8+1.3*sin(i),3.58*i,3.92+b.rand());
  }
}

export function createAirLand(scene,materials) {
  const ground = terrain(scene);
  const time = moonWater(scene);
  const b = new Scenery(0,materials,1847,215);
  roads(b,ground);
  dunes(b,ground);
  for (const place of route) {
    cityBlocks(b,ground,place);
    landmark(b,ground,place);
  }
  cityLights(scene,materials.halo,b.lamps);
  const root = b.finish();
  // Geometry here is already expressed in world coordinates.
  root.position.set(0,0,0);
  for (const mesh of root.children) mesh.castShadow = mesh.receiveShadow = false;
  scene.add(root);
  return function update(flight,reduced) {
    if (!reduced) time.value = flight.time;
  };
}

function landmark(b,ground,p) {
  const at = (dx,ds,fn,yaw=0) => {
    const x = p.x+dx, s = p.s+ds;
    b.group(x,Math.max(0,ground(x,s)),-s,yaw,fn);
  };
  const palm = (dx,ds,h) => {
    const x = p.x+dx, s = p.s+ds;
    if (!runway(x,s) && ground(x,s)>0) datePalm(b,x,ground(x,s),-s,h);
  };
  if (p.id==='asir' || p.id==='baha') {
    const launch = p.id==='asir';
    if (launch) launchDeck(b,p,ground);
    terraces(b,ground,p);
    for (let i=-2; i<=2; i++) {
      for (let j=0; j<2; j++) {
        const dx = (launch ? -15.33 : -6.5)-j*4.8, ds = i*4.28+j*.93;
        at(dx,ds,()=>{
          if (!launch) b.rock(0,-1,0,3.6,2.2,3.62,0xb2a999,0);
          house(b,3.53+1.08*j+1.31*b.rand(),3.72,launch?0x856757:0x8a8072,true);
        },.47);
      }
    }
    for (let j=0; j<27; j++) {
      const angle = j*2.4, r = 18 + b.rand()*14;
      const x = p.x+cos(angle)*r, s = p.s+sin(angle)*r;
      if (x>p.x || (launch && Math.abs(x-p.x)<10 && s<p.s)) continue;
      juniper(b,x,ground(x,s),-s,2+b.rand()*3);
    }
  } else if (p.id==='ahsa') {
    grove(b,ground,p);
    at(-6,-23,()=>{
      battlement(b,3.14,11.02,5.64,sand);
      for (const x of [-5,5]) {
        b.cyl(x,2.14,2.49,1.08,1.31,5.91,sand,10);
        b.cyl(x,5.11,2.49,1.16,1.12,.18,lime,10);
        b.glow(x,5.41,2.49,1.44,honey);
      }
    });
  } else if (p.id==='jazan') {
    harbor(b,p,ground);
    for (let i=-2; i<=2; i++) {
      at(7,i*3.47,()=>{
        b.cyl(0,.95,0,1.26,1.46,2.97,lime,10);
        b.cyl(0,3.32,0,.13,1.66,2.14,0xbb8d40,10);
        b.glow(.34,1.2,1.38,1.59,amber);
      });
      palm(11,i*4,4.66);
    }
  } else if (p.id==='najran') {
    for (let i=-1; i<=1; i++) {
      at(8+i*.83,5.11*i,()=>{
        const h = 7.96-i*i*2;
        b.cyl(0,h*.5-.6,0,2.28,3.41,h+1.2,clay,4,PI/4);
        for (let j=0; j<4; j++) {
          const r = 2.37+.2*j;
          b.cyl(0,h-.25-j*1.46,0,r,r,.14,lime,4,PI/4);
          b.glow(.66,h-.97-j*1.46,r*.73,1.06,honey);
        }
      });
      palm(-8,i*4,4.62);
    }
  } else if (p.id==='jeddah') {
    harbor(b,p,ground);
    for (let i=-2; i<=2; i++) {
      const h = 4.5+2.32*b.rand();
      at(9,i*4.15,()=>{
        b.box(0,h*.5-.71,0,3.87,h+1.42,3.33,lime);
        for (let j=1; j<h; j+=1.29) {
          const tone = i%2 ? 0x2e665e : 0x724833;
          b.box(0,j,1.89,2.85,.91,.52,tone);
          for (const u of [-1,0,1]) {
            b.box(u,j,2.17,.151,.97,.082,wood);
            b.glow(u+.22,j,2.21,.6,honey);
          }
        }
        b.box(0,h+.11,0,4.12,.22,3.64,wood);
      },-PI/2);
    }
    at(-7,6,()=>minaret(b,0,0,8.67,lime));
  } else if (p.id==='sea') {
    for (let j=0; j<9; j++) {
      const x = p.x+sin(j*2.4)*(8+j*1.78), s = p.s+cos(j*2.4)*(8+j*1.78);
      if (ground(x,s)<0) b.group(x,0,-s,.19+j*.13,()=>sail(b));
    }
  } else if (p.id==='madinah') {
    at(9,5,()=>{
      b.box(0,.21,0,12.13,1.7,16.5,lime);
      b.box(0,1.78,4.3,11.87,2.11,7.51,0xd8b98a);
      b.rock(1,2.94,4.54,2.15,2.17,2.15,0x207357,2);
      b.cyl(1,5.26,4.54,.031,.109,.61,honey,6);
      for (const side of [-1,1]) for (const z of [-7.46,0,7.46]) minaret(b,side*5.48,z,8.7,lime);
      for (let i=-1; i<=1; i++) for (let j=1;j<=2;j++) {
        b.cyl(i*2.96,2.12,-j*2.78,1.75,.15,1.13,pearl,4,PI/4);
        b.glow(i*2.96,2.83,-j*2.78,1.67,honey);
      }
    },-.18);
  } else inland(b,ground,p,at,palm);
}
