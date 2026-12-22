import { places, stops, spacing, pathX, pointFor, regionAt, randomSeed, clamp, canalX, seaStart, seaEnd, firstStep, lastStep, gulfCenter } from './places.js';

import { createPaperFlight } from './paper-flight.js';

const tau = Math.PI * 2;
const ink = '#65503f';
const art = {
  ahsa: ['#d8bb81','gate',.72,['palm','palm','palm','grove','hut']],
  eastern: ['#e2c899','signal',.55,['palm','palm','awning','glass']],
  najd: ['#e4bc79','hearth',.53,['dune','grass','dune','acacia','tent']],
  hail: ['#d4aa7d','perch',.61,['granite','acacia','granite','hut','grass']],
  alula: ['#d99868','arch',.63,['mesa','stone','mesa','grass']],
  jeddah: ['#ddbc90','lantern',.62,['tower','palm','tower','awning']],
  sea: ['#6daea6','coral',.56,['wave','reef','wave','wave']],
  asir: ['#9cab77','chimes',.73,['pine','terrace','jacaranda','village','grass']],
};
const ground = places.map(p=>art[p.id][0]);
const landmarks = places.map(p=>art[p.id][1]);
const bitmapWidth = 178, bitmapHeight = 144, originX = 68, originY = 116;
const pathCache = new Map();
const lamplights = {
  hut:[-8,-6], village:[-8,-6], tower:[-7,-32], glass:[2,-23],
  lantern:[9,-32], tent:[5,-7], hearth:[0,-4], fort:[0,-12], signal:[0,-7],
};
// An eight-point figure drawn over the upper edge of the illustrated landscape.
const nightFigure = [[-.49,.19],[-.34,.07],[-.19,.15],[-.08,.01],[.07,.11],[.22,-.01],[.34,.05],[.49,-.10]];

function draw(ctx, d, fill, stroke, weight = 1.1) {
  let geometry = pathCache.get(d);
  if (!geometry) { geometry = new Path2D(d); pathCache.set(d, geometry); }
  if (fill) { ctx.fillStyle = fill; ctx.fill(geometry); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = weight; ctx.stroke(geometry); }
}
function oval(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, tau); ctx.fill();
}

function palm(c) {
  draw(c,'M-5 1Q3-17 3-35L1-54L6-56Q11-28 1 2Z','#987249',ink);
  draw(c,'M-2 0Q7-24 4-48',null,'#c59962',1.2);
  draw(c,'M0-6l3 1 1-2m-3-5 3 2 1-3m-3-5 3 2 1-3m-3-5 3 1 1-3m-4-5 2 2 2-3m-4-5 2 2 2-2m-5-6 3 2 1-3',null,'#644830',.82);
  for (const [angle, length, tone] of [[.92,.63,'#8e7942'],[.42,.96,'#4b6543'],[-.04,1,'#577543'],
    [-.48,.95,'#68884f'],[-.98,.81,'#839751']]) {
    for (const sign of [-1,1]) {
      c.save(); c.translate(4,-54); c.scale(sign * length,length);
      c.rotate(angle + sign*.088);
      draw(c,'M0 0Q9-15 17-15L15-12L21-15L20-13Q31-13 37 4L31-3L32 1L27-6L28-1L23-8L22-2L18-8L16-4L14-8L11-4L11-7Z',tone);
      draw(c,'M0 0Q20-24 36 2',null,'#b5b36b',.65);
      c.restore();
    }
  }
  for (const side of [-1,1]) {
    draw(c,side>0?'M4-54Q10-53 9-48':'M4-54Q-1-54-2-49',null,'#99602e',1.1);
    for(let i=0;i<5;i++) oval(c,3 + side*(4 + i%2*1.8),-49 + i,1.33,1.86,i%2?'#995529':'#d4923b');
  }
}
function house(c, tall) {
  const plaster = tall ? '#e7cfa4' : '#c59466', shade = tall ? '#baa27f' : '#ac7e56';
  c.save(); if (!tall) c.scale(1,.64);
  draw(c,'M-20 0v-48l28-5v52l-8 3Z',plaster,ink);
  draw(c,'m8-53 17 8v44L8 2Z',shade,ink);
  draw(c,'m-21-48 3-6 25-5 19 9-1 5-18-6Z',tall?'#e9d7b4':'#c69c71',ink);
  draw(c,'M-12 0v-13q3-5 7-2v16',tall?'#635f4c':'#70513c',ink);
  if (tall) {
    for (const dy of [-33,-19]) {
      c.save(); c.translate(-5,dy);
      draw(c,'m-13-4 23-4 1 12-24 5Z','#77928a','#585e50');
      draw(c,'m-12-5 24-4 2 3-27 5z','#a5a98d','#5f675b',.7);
      draw(c,'m-10 0 1 7m4-8 1 7m4-8 1 7m4-8 1 7m-16-3 20-4',null,'#526a60',.8);
      c.restore();
    }
    draw(c,'m13-36 6 3v7l-6-2z m0 15 6 3v6l-6-2z','#7e8371',ink,.8);
  } else {
    draw(c,'m-17-31 4-1v6l-4 1Zm10-2 4-1v6l-4 1Zm10-1 3-1v6l-3 1Z','#87664c');
    draw(c,'m-18-47 5-1v-5l3-1v5l8-2v-5l3-1v6l5-1',null,'#9e7750',1.4);
  }
  c.restore();
}
function stone(c) {
  draw(c,'m-25 2 3-11 8-13 3-16 12-3 8 5 4 15 9 9 5 18-30 4Z','#bf8058','#93694b');
  draw(c,'m-22-7 12-14 5-17 6-3-1 17-8 18z','#da9f76');
  draw(c,'m2-38 6 3 7 14-5 15 17 5-12 4L1 3l4-17Z','#a96f51');
  draw(c,'m-13-8 14-3m-10 7 8-1m-4-11 11-2m-6-9 6-1m3 20 8 2',null,'#94694f',.85);
}
function acacia(c) {
  draw(c,'M-3 2Q1-9-2-17L-9-23L-13-33L-8-25L-2-22L1-31L6-36L3-29L2-22L9-25L18-36L13-25L5-20L1-16L3-6L3 1Z','#715039',ink,.8);
  draw(c,'M-8-24L-19-25L-25-32M-18-25L-15-33M0-24L-4-36M3-30L12-40M13-27L22-29L26-36M22-29L30-31',null,'#684735',1.18);
  for (const [x,y,w] of [[-23,-30,.85],[-12,-34,1.08],[26,-33,.76],[11,-37,1.15],[0,-40,.91]]) {
    c.save(); c.translate(x,y); c.scale(w,1);
    draw(c,'M-13-2L-8-3L-11-4L-5-6L-6-8L3-7L7-9L6-6L13-4L10-3L14-1L9 0L10 1L5 0L2 2L-3 0L-5 2L-8 0L-10 1Z','#536641');
    draw(c,'M-13-2L-7-6L-9-7L-2-7L2-10L3-8L9-9L8-7L13-5L8-4L5-5L0-3L-3-5L-6-3Z','#83944d');
    draw(c,'M-7-6L-2-6L1-8M4-7L7-8M7-4L11-5',null,'#b7b869',.9);
    c.restore();
  }
}
function jacaranda(c) {
  draw(c,'M-3 2Q1-9-3-18L-10-24L-17-35L-7-26L-4-31L-4-23L1-20L5-29L6-41L8-34L15-39L8-29L5-20L15-26L20-34L16-24L4-16L1-9L3 2Z','#74523d',ink,.83);
  draw(c,'M-10-25L-19-29L-25-36M-12-29L-11-42M4-26L0-32L-2-44M11-23L19-25L25-31',null,'#5b4134',1.1);
  for (const [x,y,w] of [[-19,-30,.86],[18,-29,.83],[-10,-38,.9],[10,-37,1.12],[-1,-42,.92],[1,-29,.57]]) {
    c.save(); c.translate(x,y); c.scale(w,1);
    draw(c,'M-11-3L-6-7L-3-5L-4-9L4-7L5-9L10-4L9-1L5-2L3 3L1 0L-3 3L-7 0L-8 2Z','#704d82');
    draw(c,'M-13-3L-8-9L-6-8L-3-11L1-9L4-11L8-7L11-8L13-4L8-5L6-2L3-5L2-2L-3-4L-6-1L-9-5Z','#ae79c7');
    draw(c,'M-9-7L-6-8M-3-9L1-8M4-7L7-6M8-2L10-4M-5 0L-6-3',null,'#dda9e6',1.46);
    c.restore();
  }
}
function pine(c) {
  draw(c,'M-2 2Q1-6-2-19L1-36L1-44L3-35L1-18L3 1Z','#74563d',ink,.8);
  draw(c,'M0-9L-11-11L-17-17M1-12L12-16L16-23M-1-20L-9-23L-13-30M0-27L8-31M1-36L-6-37',null,'#584734',1.3);
  for (const [x,y,k] of [[0,-10,-1.05],[0,-14,1],[1,-20,-.89],[1,-25,.82],
    [1,-29,-.72],[1,-33,.59],[1,-36,-.48],[1,-39,.36]]) {
    c.save(); c.translate(x,y); c.scale(k,1);
    draw(c,'M-5 1L-1-4L-2-10L2-7L4-14L7-6L11-10L10-5L15-10L16-7L21-10L17-3L12-2L13 0L6-1L3 2Z','#365943');
    draw(c,'M-3-1L0-9L2-7L4-15L6-8L5-9L6-5L12-12L10-5L16-11L14-6L19-9L16-4L9-3L8-5L5-2L3-5Z','#648151');
    draw(c,'M3-6L4-11M9-5L11-8M14-5L17-7',null,'#98a668',.8);
    c.restore();
  }
}
function tent(c) {
  draw(c,'m-28 1 0-11 14-17 18-5 25 23v9l-26-6Z','#b66e4c',ink);
  draw(c,'m-28-11 14-16 17-5-17 24z','#d69661',ink);
  draw(c,'m-16-8 15-21 18 20-14 3z','#935c47',ink);
  draw(c,'M-14-7 2-11 14-6 2-5-14 1Z','#513e35');
  draw(c,'m-30-8-8 12m61-12 9 10m-45-12 12-17m-8 16 11-15',null,'#e2b77a');
}
function boat(c) {
  draw(c,'M0-26C17-19 18 6 12 22L0 29-12 22C-18 0-14-19 0-26Z','#a2724f',ink,1.4);
  draw(c,'M0-20C11-16 14 4 9 17L0 23-9 17C-14 1-10-16 0-20Z','#d6ae7a',ink);
  draw(c,'m-10 6 20 0m-17-9h14',null,'#916542',3);
  draw(c,'M-17 9q-3 10 3 17m32-14q1 9-3 14',null,'#cee3c7',1.2);
}
function sketch(c, type) {
  switch (type) {
    case 'waterTower':
    case 'waterTowerLit':
      oval(c,0,0,32,8,'#e4c793');
      draw(c,'M-10 0 -6-55 7-55 10 0Z','#efe4cf',ink);
      draw(c,'M-5-4 -3-54 3-54 5-4Z','#638b99');
      draw(c,'M-7-45 -25-62 -25-69 25-69 25-62 7-45Z','#f3eee0',ink);
      draw(c,'M-25-67H25V-61H-25Z',type==='waterTowerLit'?'#ffbb4d':'#548394',ink);
      draw(c,'M-24-70 -16-75H15L24-70ZM0-75V-86','#ffedd3',ink);
      draw(c,'M-16-60 -4-46M-8-60 -2-46M8-60 2-46M16-60 4-46',null,'#a08464');
      if(type==='waterTowerLit') oval(c,0,-86,4,4,'#ffeb85');
      break;
    case 'signal':
      draw(c,'M-8 1 -6-13 6-13 8 1Z','#af7f44',ink);
      oval(c,0,-17,7,7,'#ffeed0');
      draw(c,'M-8-18Q0-6 8-18L6-10H-6Z','#c5954a',ink);
      break;
    case 'glass':
      draw(c,'M-18 0V-60L3-72 19-62V0Z','#85b4bd',ink);
      draw(c,'M3-72 19-62V0H3Z','#517684',ink);
      for(let j=1;j<7;j++) { c.fillStyle='#e0e1cc'; c.fillRect(-17,-j*8,35,1.8); }
      break;
    case 'granite':
      draw(c,'M-32 0 -25-20 -14-28 -10-49 -1-55 12-52 17-36 29-22 32 1Z','#876967','#654d48');
      draw(c,'M-30-1 -20-18 -4-21 0-53 11-49 7-28 15-21 3-12 0-2Z','#af8980');
      draw(c,'M-8-7 -5-24 -14-27M15-4 21-24 12-37',null,'#634c45',1.6);
      break;
    case 'fort':
      draw(c,'M-43 2 -32-17 -24-18 -13-32 16-26 37-16 48 3Z','#886967',ink);
      draw(c,'M-32-11 -28-45 -21-42 -15-47 -10-44 -5-29 25-27 27-9Z','#c48657',ink);
      draw(c,'M-21-42 -15-47 -11-44 -7-13 -19-14Z','#f3c084',ink);
      draw(c,'M-5-32 2-30 4-34 9-30 14-33 18-29 24-31 26-12 -6-12Z','#e7b27e',ink);
      draw(c,'M-24-34V-29M-17-33V-28M4-25V-21M15-24V-20M8-12V-19',null,'#563c36',3);
      break;
    case 'perch':
      draw(c,'M-10 2H10M0 0V-18M-9-18H9',null,ink,3);
      break;
    case 'falcon':
      draw(c,'M0 1Q-9-6-20-6L-6-4 1 6 9-5 19-10Q5-7 0 1Z','#694a34',ink);
      break;
    case 'palm': palm(c); break;
    case 'grove':
      c.save(); c.translate(-10,-1); c.scale(.68,.7); palm(c); c.restore();
      c.save(); c.translate(11,0); c.scale(.65,.85); palm(c); c.restore(); break;
    case 'hut': house(c,false); break;
    case 'tower': house(c,true); break;
    case 'tent': tent(c); break;
    case 'acacia': acacia(c); break;
    case 'pine': pine(c); break;
    case 'jacaranda': jacaranda(c); break;
    case 'stone': stone(c); break;
    case 'mesa':
      c.save(); c.translate(-12,0); c.scale(.8,1.15); stone(c); c.restore();
      c.save(); c.translate(12,-1); c.scale(.85,.7); stone(c); c.restore(); break;
    case 'village':
      house(c,false); draw(c,'m-19-23 24-4m-19 4 4-3 4 2 4-3 4 2',null,'#bd674c',1.8); break;
    case 'dune':
      draw(c,'M-42 4Q-8 4 8-11q8 3 31 11-28-4-47 5Z','#d1a472');
      draw(c,'M-42 4Q-9 3 8-11',null,'#efd7a1',1.5); break;
    case 'terrace':
      draw(c,'m-35-7 23-4 10-5 21 3 17-4m-70 17 24-4 10-4 21 2 19-4m-68 12 20-3 12-5 21 2 17-4',null,'#75886b',2);
      break;
    case 'grass':
      draw(c,'m-10 2-5-4m6 4-2-9m4 9 5-5m7 6-2-4m4 4 4-6',null,'#8c9261',1.5); break;
    case 'wave':
      draw(c,'M-25 1q9-4 15-1t14 0t12 0m-28 5q5-2 11 0',null,'#bed4bb',1.2); break;
    case 'reef':
      oval(c,0,3,27,9,'#458e89'); oval(c,-7,2,11,5,'#609991');
      draw(c,'M-13 4q1-6 6-8m1 9q3-6 9-7m0 8 9-5',null,'#acc0a0',1.5); break;
    case 'awning':
      draw(c,'m-22 0v-17m39 18v-18',null,ink,2);
      draw(c,'m-23-18 14-12 28 2 2 10-12 3z','#a9674e',ink);
      draw(c,'m-14-17 11-11m-2 11 10-10m-1 10 7-9',null,'#e6bf89',3.2); break;
    case 'gate':
      draw(c,'M-15 3v-24l4-1V2Zm26 0v-25l4-1V2Z','#8e704f',ink);
      draw(c,'m-11-15 23-2v11l-23 2Z','#a78053',ink);
      draw(c,'m-8-11 17-2m-14 6 14-2',null,'#73583f'); break;
    case 'hearth':
      oval(c,0,4,13,6,'#7e6b57');
      draw(c,'M-6 4q-5-7 3-13l2-7 4 10 5-3q3 9-2 13Z','#d88143','#a56447');
      draw(c,'M-1 4q-3-3 2-10l4 8Z','#f4ca7c'); break;
    case 'arch':
      draw(c,'M-25 3-20-15l1-14 8-14 17-5 15 6 1 9 9 15 2 20-12 3-5-14-3-15-8-4-6 5-3 11-1 14Z','#c98c65',ink);
      draw(c,'m-20-15 11-20 16-6 12 5-7-8-10-2-15 8z','#e2ab80');
      draw(c,'m-18-7 10-4m19-25 8 3m-5 11 8-3m-3 12 7 2',null,'#a67355'); break;
    case 'lantern':
      draw(c,'M-2 0v-39q0-6 6-6h5v8',null,'#635746',2.3);
      draw(c,'m5-37 9 0-1 11H6z','#f0cc7c',ink);
      draw(c,'m4-37 6-5 5 5z','#6f7f6b',ink); break;
    case 'coral':
      oval(c,0,3,18,6,'#438b87');
      draw(c,'M0 3v-15m0 8-8-4-1-6m9 10 8-7 1-5m-16 8-6 1m20-4 4 0',null,'#d39173',3.4); break;
    case 'chimes':
      draw(c,'M-13 2v-32l27 1v30',null,'#846b4e',3);
      draw(c,'m-8-29 0 12m8-12v8m7-8v13',null,ink,.8);
      draw(c,'m-8-17 0 9m8-13v10m7-6v9',null,'#c39757',3.2); break;
  }
}

function spriteLibrary() {
  const sprites = new Map();
  return type => {
    if (sprites.has(type)) return sprites.get(type);
    const image = document.createElement('canvas');
    image.width = bitmapWidth; image.height = bitmapHeight;
    const c = image.getContext('2d');
    c.translate(originX,originY);
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (!['wave','reef','terrace','dune','grass'].includes(type)) {
      oval(c,8,2,20,5,'rgba(69,62,47,.18)');
    }
    sketch(c,type);
    sprites.set(type,image);
    return image;
  };
}

function makeRows() {
  const rows = new Map();
  const margin = spacing / 2;
  const firstRow = Math.floor((firstStep - margin) / 5.7);
  const lastRow = Math.ceil((lastStep + margin) / 5.7);
  for (let row = firstRow; row <= lastRow; row++) {
    const random = randomSeed(86750 + row * 811);
    const items = [];
    for (let col = -12; col <= 12; col++) {
      const x = col * 6.8 + (random()-.5)*4.6, s = row*5.7 + random()*5.4;
      const index = regionAt(s), roadside = Math.abs(x-pathX(s));
      const [, , density, choices] = art[places[index].id];
      if (roadside < 5.2 || random() > density) continue;
      if (s < 52 && Math.abs(x - canalX(s)) < 1.65) continue;
      if (index===stops.hail && Math.abs(s-stops.hail*spacing)<8 && x>-11 && x<0) continue;
      const type = x>6 && Math.abs(s-gulfCenter)<67 ? 'wave' : choices[Math.floor(random() * choices.length)];
      const size = .67 + random()*.56;
      items.push({ x,s,type,size,flip:random()>.5 && type!=='tower' });
    }
    for (let n=0;n<3;n++) {
      const s = row*5.7 + random()*5.4, index=regionAt(s);
      const x = pathX(s) + (n===0 ? (random()-.5)*4.8 : (n===1?1:-1)*(3+random()*2));
      items.push({ x,s,type:index===stops.sea?'wave':'grass',size:.28+random()*.36,flip:random()>.5 });
    }
    rows.set(row,items);
  }
  return rows;
}

function passenger(c, state) {
  c.save();
  draw(c,'m-5-7-2 6 3 2m8-8 2 6-3 2',null,'#775841',3);
  draw(c,'M-5-28q5-3 11 0l4 12-3 3L5-19 8-3Q1 0-8-3l3-17-3 6-3-2Z','#f1dfbb','#806c54');
  draw(c,'M-4-27 4-28 7-15 2-13-5-18Z','#4b7b75','#48635c');
  draw(c,'m-5-17 12 4-1 4-12-4Z','#936b48','#78563c',.7);
  oval(c,0,-32,6,7,'#b98059');
  draw(c,'M-6-34q1-9 9-6l4 4 1 7-4-2-1 7-5-2-3-6Z','#ad5849','#794b3a');
  draw(c,'M-4-37q4-3 9 0m-4 4 3 2m-8-4 2 2',null,'#ebba8a',1);
  if (Math.cos(state.heading) < 0) {
    draw(c,'M-4-32q4-3 8 0l-1 4q-2 3-5 0Z','#bf8a66','#8e6047',.65);
  }
  const flutter=state.reduced?0:Math.sin(state.time*3)*1.4;
  c.translate(0,flutter);
  draw(c,'m-3-28-5 3-6 1 2 3 7-1 5-4Z','#b95d49','#884a3a',.7);
  c.restore();
}
// A hoof moves backwards by the distance the camel travels while it bears weight.
// During swing it catches up along a smooth curve with the same velocity at contact.
function hoof(phase, offset, cycleLength, activity) {
  const p = ((phase - offset) % 1 + 1) % 1;
  const stance = .61;
  const u = clamp((p - stance) / (1 - stance), 0, 1);
  const catchUp = u * u * (3 - 2 * u);
  return {
    reach: cycleLength * activity * (stance / 2 - p + catchUp),
    lift: Math.sin(Math.PI * u) ** 2 * 4.1 * activity,
  };
}

function traveller(c,state) {
  if (state.boating) {
    c.save(); c.rotate(state.heading); boat(c); c.restore();
    c.save(); c.translate(0,6); c.scale(.72,.72); passenger(c,state); c.restore(); return;
  }
  const sin = Math.sin(state.heading), cos = Math.cos(state.heading);
  const phase = state.stridePhase ?? 0;
  const activity = state.reduced ? 0 : clamp(state.speed / .9, 0, 1);
  const length = (state.strideLength ?? 2.2) * 15;
  const sway = Math.sin(tau * phase) * activity;
  const settle = Math.cos(2 * tau * phase) * .58 * activity;
  const turn = state.reduced ? 0 : clamp(state.turnRate || 0, -2, 2);
  function position(forward, side, height) {
    const x = forward * sin + side * cos, s = forward * cos - side * sin;
    return [x + .07 * s, -s * .65 - height];
  }
  const legs = [
    {forward:-12, side:4, offset:0}, {forward:10, side:4, offset:.11},
    {forward:-12, side:-4, offset:.50}, {forward:10, side:-4, offset:.61},
  ];
  legs.sort((a,b) => position(a.forward,a.side,0)[1] - position(b.forward,b.side,0)[1]);
  function leg({forward, side, offset}, near) {
    const {reach, lift} = hoof(phase, offset, length, activity);
    const shoulder = position(forward, side + sway*.5, 18 + settle);
    const bend = forward > 0 ? 2 + lift*.7 : -2 - lift*.8;
    const knee = position(forward + reach*.42 + bend, side, 9 + lift*.7);
    const ankle = position(forward + reach - 1, side, 2.6 + lift);
    const pad = position(forward + reach, side, lift);
    c.beginPath(); c.moveTo(...shoulder); c.lineTo(...knee); c.lineTo(...ankle); c.lineTo(...pad);
    c.strokeStyle = near ? '#916943' : '#815f42'; c.lineWidth = 3.9; c.stroke();
    c.strokeStyle = near ? '#c79b68' : '#a78157'; c.lineWidth = 2.2; c.stroke();
    oval(c,...pad,2.2,1.15,'#795b42');
  }
  const axis = Math.atan2(-.65*cos, sin+.07*cos);
  function bodyEllipse(forward, side, height, rx, ry, fill, outline) {
    c.save(); c.translate(...position(forward,side,height)); c.rotate(axis);
    oval(c,0,0,rx,ry,fill);
    if (outline) { c.strokeStyle=outline; c.lineWidth=.9; c.stroke(); }
    c.restore();
  }
  bodyEllipse(0,2,-1,19,6,'rgba(65,52,41,.20)');
  legs.slice(0,2).forEach(l => leg(l,false));
  bodyEllipse(-1,sway*.5,18+settle,19-4*Math.abs(cos),7.5,'#c99863',ink);
  bodyEllipse(-3,sway*.55,23+settle,9,6,'#c99b65','#a87d53');
  legs.slice(2).forEach(l => leg(l,true));
  bodyEllipse(-3,sway*.6,25+settle,8.3,4,'#537c72','#806040');
  const nod = Math.sin(tau*phase-.8)*.7*activity;
  function neck() {
    const base=position(10,sway*.55,20+settle);
    const crest=position(19+nod,turn*.65,36+nod);
    const muzzle=position(26+nod,turn*.85,36+nod);
    c.beginPath(); c.moveTo(...base);
    c.quadraticCurveTo(...position(17,turn*.4,23+settle),...crest);
    c.lineTo(...muzzle);
    c.strokeStyle=ink; c.lineWidth=6.5; c.stroke();
    c.strokeStyle='#cca16b'; c.lineWidth=5; c.stroke();
    const eye=position(20+nod,1.6+turn*.65,37+nod);
    oval(c,...eye,.8,.8,'#4a4031');
    c.beginPath(); c.moveTo(...crest); c.lineTo(...position(17.7+nod,turn*.65,39.2+nod));
    c.strokeStyle='#a67c50'; c.lineWidth=2.1; c.stroke();
  }
  if (cos > 0) neck();
  c.save(); c.translate(...position(-2,sway*.45,24+settle*.5));
  c.rotate(.018*sway + .014*turn); c.scale(.61,.61); passenger(c,state); c.restore();
  if (cos <= 0) neck();
}

export function createPaper(canvas) {
  const c = canvas.getContext('2d', {alpha:false});
  if (!c) throw new Error('Canvas 2D is unavailable.');
  const sprite = spriteLibrary(), rows = makeRows(), points = places.map((_,i)=>pointFor(i));
  const grain = document.createElement('canvas');
  grain.width = grain.height = 192;
  const grainContext = grain.getContext('2d');
  const random = randomSeed(48165);
  for (let i = 0; i < 430; i++) {
    grainContext.fillStyle = i % 3 ? 'rgba(75,55,42,.055)' : 'rgba(255,239,199,.18)';
    grainContext.fillRect(random()*192, random()*192, .6 + random()*1.6, .6 + random());
  }
  const paperGrain = c.createPattern(grain, 'repeat');
  const starNoise = randomSeed(1347);
  const stars = Array.from({length:38}, () => ({
    x:starNoise(), y:starNoise()**1.3*.28, radius:.55+starNoise()*.78, phase:starNoise()*tau,
  }));
  const lamp = document.createElement('canvas');
  lamp.width = lamp.height = 48;
  const lampContext = lamp.getContext('2d');
  const gleam = lampContext.createRadialGradient(24,24,0,24,24,24);
  gleam.addColorStop(0,'#fff0ad'); gleam.addColorStop(.15,'#ffd182cf');
  gleam.addColorStop(.45,'#f6ae5b54'); gleam.addColorStop(1,'#f5a85000');
  oval(lampContext,24,24,24,24,gleam);
  let width=1, height=1, sx=1, sy=1, cameraX=0, cameraS=0, marker=null, ratio=1;
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width=Math.max(1,rect.width); height=Math.max(1,rect.height);
    ratio=Math.min(window.devicePixelRatio||1,1.35);
    const w=Math.round(width*ratio), h=Math.round(height*ratio);
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w;canvas.height=h; }
    sx=clamp(Math.min(height/40,width/24),10,32); sy=sx*.65;
  }
  const screenX=(x,s)=>width*.5+(x-cameraX+(s-cameraS)*.07)*sx;
  const screenY=s=>height*.60-(s-cameraS)*sy;
  // Paint strips between world-space banks. Their edges share the same projection as picking.
  function ribbon(start,end,center,half,fill) {
    if (end<=start) return;
    const count=Math.ceil((end-start)/1.3);
    c.beginPath();
    for(let i=0;i<=count;i++){
      const s=start+(end-start)*i/count, x=screenX(center(s)-half(s),s), y=screenY(s);
      if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
    }
    for(let i=count;i>=0;i--){
      const s=start+(end-start)*i/count;
      c.lineTo(screenX(center(s)+half(s),s),screenY(s));
    }
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function land(lo,hi) {
    const color = c.createLinearGradient(0,screenY(hi),0,screenY(lo));
    for(let i=0;i<=16;i++){
      const s=hi+(lo-hi)*i/16;
      color.addColorStop(i/16,ground[regionAt(s)]);
    }
    c.fillStyle=color;c.fillRect(0,0,width,height);
    for(const [a,b] of [[lo,Math.min(hi,seaStart)],[Math.max(lo,seaEnd),hi]]){
      ribbon(a,b,pathX,s=>3.2+.18*Math.sin(s*.24),'#b28e5c80');
      ribbon(a,b,pathX,s=>3+.18*Math.sin(s*.24),'#e8c999');
      for(const side of [-1,1]) ribbon(a,b,s=>pathX(s)+side*(1.6+.10*Math.sin(s*.14)),()=>.07,'#bb9d704d');
    }
    const a=Math.max(lo,-55), b=Math.min(hi,58);
    ribbon(a,b,canalX,()=>1.65,'#9ba177'); ribbon(a,b,canalX,()=>1.32,'#73a59a');
    ribbon(a,b,s=>canalX(s)-.96,()=>.065,'#bdd1ab');
    const south=Math.max(lo,gulfCenter-67), north=Math.min(hi,gulfCenter+67);
    ribbon(south,north,()=>86,()=>80,'#6eabb9');
    ribbon(south,north,()=>6,()=>.30,'#fcdb9a');
    if(hi>seaStart && lo<seaEnd){
      c.fillStyle=ground[stops.sea];c.fillRect(0,screenY(seaEnd),width,(seaEnd-seaStart)*sy);
      c.fillStyle='#b9d0ad';c.fillRect(0,screenY(seaStart+1),width,sy);
      c.fillRect(0,screenY(seaEnd),width,sy);
    }
    c.save();
    const offsetX = ((-cameraX - cameraS*.07)*sx) % grain.width;
    const offsetY = (cameraS*sy) % grain.height;
    c.translate(offsetX, offsetY);
    c.fillStyle = paperGrain;
    c.fillRect(-offsetX, -offsetY, width, height);
    c.restore();
  }
  function drawOverlook() {
    const edge=screenY(lastStep);
    if (edge<0) return;
    // The paper trail ends at the same terrace as the three-dimensional
    // route. Keep the mountains anchored to the valley as the rider moves.
    const sky=c.createLinearGradient(0,edge-height*.52,0,edge);
    sky.addColorStop(0,'#8fb8c4');
    sky.addColorStop(.72,'#f3deae');
    sky.addColorStop(1,'#cad5b6');
    c.fillStyle=sky;
    c.fillRect(0,0,width,edge);
    const layers=['#acb6bb','#849fa4','#648d88','#476f5b'];
    layers.forEach((tone,k)=>{
      const ridge=c.createLinearGradient(0,edge-height*(.36-k*.062),0,edge);
      ridge.addColorStop(0,tone);
      ridge.addColorStop(.82,k===3?'#789567':'#d1d6bf');
      c.fillStyle=ridge;
      c.beginPath(); c.moveTo(0,edge);
      for(let i=0;i<=50;i++) {
        const u=i/50, t=(width*u/sx+cameraX)*.39+k*3.17;
        const top=.28-k*.063+.045*Math.sin(t)+.034*Math.sin(t*2.4)+.009*Math.cos(t*12);
        c.lineTo(width*u,edge-height*Math.max(.007,top));
      }
      c.lineTo(width,edge); c.closePath(); c.fill();
    });
    const x0=screenX(0,lastStep), step=2.04*sx;
    let prev;
    c.lineWidth=Math.max(1,sx*.068);
    for(let i=-6;i<=6;i++){
      const x=x0+i*step, y=edge+sy*(.04*i*i+.04);
      if (prev) {
        c.beginPath();c.moveTo(prev.x,prev.y-sx);
        c.quadraticCurveTo(x-step*.5,y-sx*.19,x,y-sx);
        c.strokeStyle='#af8b51';c.stroke();
      }
      c.fillStyle='#71513a';c.fillRect(x-sx*.105,y-sx*1.2,sx*.21,sx*1.27);
      c.fillStyle='#ebb855';c.fillRect(x-sx*.12,y-sx*1.22,sx*.24,sx*.17);
      prev={x,y};
    }
  }
  function drawSprite(item) {
    const x=screenX(item.x,item.s), y=screenY(item.s), scale=item.size*sx/15;
    if(x < -100*scale || x>width+100*scale || y < -20*scale || y>height+116*scale)return;
    c.save(); c.translate(x,y); c.scale(item.flip?-scale:scale,scale);
    c.drawImage(sprite(item.type),-originX,-originY);c.restore();
  }
  function markerStar(point,state) {
    const x=screenX(point.x,point.s), y=screenY(point.s)-sx*2.45;
    const pulse = state.reduced ? 0 : .035 * Math.sin(state.time*2.1);
    const radius = sx * (.46 + pulse);
    const glow=c.createRadialGradient(x,y,0,x,y,radius*3);
    glow.addColorStop(0,'#ffecafcf');glow.addColorStop(1,'#ffedbb00');
    oval(c,x,y,radius*3,radius*3,glow);
    c.save();c.translate(x,y);c.scale(radius/10,radius/10);
    draw(c,'m0-11 2.9 8.1L11 0 2.9 2.9 0 11-2.9 2.9-11 0l8.1-2.9Z','#ffe19b','#8b6943',1.2);
    c.restore();marker={x,y,r:Math.max(16,radius*1.7),point};
  }
  function illuminations(state, scenery) {
    const night = clamp(state.night ?? 0, 0, 1);
    const twilight = clamp(state.twilight ?? 0, 0, 1);
    if (!night && !twilight) return;
    c.save();
    if (twilight) {
      const dusk = c.createLinearGradient(0,0,width,height*.8);
      dusk.addColorStop(0,'#de86577a'); dusk.addColorStop(.46,'#d397742a'); dusk.addColorStop(1,'#69496f66');
      c.globalAlpha=twilight; c.fillStyle=dusk; c.fillRect(0,0,width,height);
    }
    if (night) {
      // An opening in the blue wash lets the player read the caravan and the trail.
      const x=screenX(state.x,state.s), y=screenY(state.s)-sx*1.45;
      const blue=c.createRadialGradient(x,y,sx*.65,x,y,Math.max(sx*12,height*.68));
      blue.addColorStop(0,'#20394848'); blue.addColorStop(.24,'#172e478e');
      blue.addColorStop(.68,'#0e2741bf'); blue.addColorStop(1,'#0d1e37dc');
      c.globalAlpha=night; c.fillStyle=blue; c.fillRect(0,0,width,height);
    }
    c.globalAlpha = Math.max(night,.43*twilight);
    for (const item of scenery) {
      const local = lamplights[item.type];
      if (!local) continue;
      const k=item.size*sx/15;
      const x=screenX(item.x,item.s)+local[0]*k*(item.flip?-1:1), y=screenY(item.s)+local[1]*k;
      const size=12*k;
      if (x < -size || x > width+size || y < -size || y > height+size) continue;
      c.drawImage(lamp,x-size,y-size,2*size,2*size);
    }
    if (night) {
      for (const star of stars) {
        const light = state.reduced ? .76 : .74+.17*Math.sin(state.time*.67+star.phase);
        c.globalAlpha = night*light*(1-star.y*1.8);
        oval(c,star.x*width,star.y*height,star.radius,star.radius,'#f3ecd0');
      }
  if ((state.collection ?? state.earned).size === places.length) {
        const span=Math.min(width*.65,height*.7), cx=width*.51, cy=height*.18;
        c.beginPath();
        nightFigure.forEach(([dx,dy], i) => {
          const x=cx+dx*span, y=cy+dy*span;
          if (i===0) c.moveTo(x,y); else c.lineTo(x,y);
        });
        c.globalAlpha=night*.72; c.strokeStyle='#dfcd92'; c.lineWidth=1; c.stroke();
        c.globalAlpha=night;
        for (const [dx,dy] of nightFigure) {
          const x=cx+dx*span, y=cy+dy*span;
          c.drawImage(lamp,x-8,y-8,16,16);
          oval(c,x,y,1.6,1.6,'#fff4c8');
        }
      }
    }
    c.restore();
  }
  let renderFlight;
  function render(state) {
    cameraX=state.x;cameraS=state.s;marker=null;
    c.setTransform(ratio,0,0,ratio,0,0);c.lineJoin='round';c.lineCap='round';
    if (state.flight) {
      renderFlight ??= createPaperFlight(sprite);
      return renderFlight(c, width, height, state.flight, state.reduced, state.arrival);
    }
    const lo=cameraS-(height*.4+sx*7)/sy,hi=cameraS+(height*.6+sx*7)/sy;
    land(lo,hi);
    if (hi>=lastStep) drawOverlook();
    const visible=[];
    for(let i=Math.floor(lo/5.7)-1;i<=Math.ceil(hi/5.7);i++) {
      for(const item of rows.get(i) ?? []) if(item.s<lastStep-1) visible.push(item);
    }
    for(const [i,p] of points.entries()) if(p.s>=lo && p.s<=hi) visible.push({...p,type:landmarks[i],size:.95,flip:false});
    if(hi>gulfCenter-60 && lo<gulfCenter+60) {
      visible.push({x:8.7,s:gulfCenter-2,type:state.earned.has(stops.eastern)?'waterTowerLit':'waterTower',size:1.17});
    }
    if(state.index===stops.hail) visible.push({x:-7,s:stops.hail*spacing,type:'fort',size:1.34});
    visible.sort((a,b)=>b.s-a.s);
    let playerDrawn=false;
    function actor(){
      c.save();c.translate(screenX(state.x,state.s),screenY(state.s));c.scale(sx/15,sx/15);
      traveller(c,state);c.restore();playerDrawn=true;
    }
    for(const item of visible){ if(!playerDrawn && item.s<state.s)actor();drawSprite(item); }
    if(!playerDrawn)actor();
    if(state.index===stops.hail) {
      const loose=state.earned.has(stops.hail), p=points[stops.hail];
      const t=state.reduced?0:state.time;
      drawSprite({x:loose?4*Math.sin(t):p.x,s:p.s+(loose?12+2*Math.cos(t):.2),type:'falcon',size:loose?1.15:.6});
    }
    illuminations(state,visible);
    const point=points[state.index];
    if(point && !state.earned.has(state.index) && point.s>=lo && point.s<=hi)markerStar(point,state);
  }
  function pick(clientX,clientY) {
    const rect=canvas.getBoundingClientRect(), x=clientX-rect.left, y=clientY-rect.top;
    if(x<0 || y<0 || x>width || y>height)return null;
    if(marker && Math.hypot(x-marker.x,y-marker.y)<=marker.r)return {x:marker.point.x,s:marker.point.s};
    const s=cameraS+(height*.6-y)/sy;
    return {x:clamp(cameraX+(x-width*.5)/sx-(s-cameraS)*.07,-40,40), s:clamp(s,firstStep,lastStep)};
  }
  resize();
  return {backend:'Canvas 2D',render,resize,pick,prepare(){},blocks:[]};
}
