import { places, stops, spacing, pathX, pointFor, regionAt, randomSeed, clamp, canalX, seaStart, seaEnd, firstStep, lastStep, gulfCenter, smooth, mix } from './places.js';

import { createPaperFlight, draw, oval, crescent, drawFalcon, drawPerch } from './paper-flight.js';

import { actionProgress } from './experience.js';
import { barriers } from './barriers.js';
import { stories } from './stories.js';
import { floatHull, makeWake, waveY } from './tide.js';

const tau = Math.PI * 2;
const ink = '#65503f';
const art = {
  ahsa: ['#d8bb81','gate',.72,['palm','palm','palm','grove','hut']],
  eastern: ['#e2c899','signal',.55,['palm','palm','awning','glass']],
  najd: ['#e4bc79','hearth',.53,['dune','grass','dune','acacia','tent']],
  hail: ['#d4aa7d','perch',.61,['granite','acacia','granite','hut','grass']],
  alula: ['#d99868','sight',.63,['mesa','stone','mesa','grass']],
  jeddah: ['#ddbc90','lantern',.62,['tower','palm','tower','awning']],
  sea: ['#6daea6','coral',.56,['wave','reef','wave','wave']],
  asir: ['#9cab77','chimes',.73,['pine','terrace','jacaranda','village','grass']],
};
const ground = places.map(p=>art[p.id][0]);
const landmarks = places.map(p=>art[p.id][1]);
const bitmapWidth = 178, bitmapHeight = 144, originX = 68, originY = 116;
const lamplights = {
  hut:[-8,-6], village:[-8,-6], tower:[-7,-32], glass:[2,-23],
  tent:[5,-7], fort:[0,-12], light:[0,-17], turret:[0,-7],
};
// An eight-point figure drawn over the upper edge of the illustrated landscape.
const nightFigure = [[-.49,.19],[-.34,.07],[-.19,.15],[-.08,.01],[.07,.11],[.22,-.01],[.34,.05],[.49,-.10]];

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
  draw(c,'M0-32Q22-18 15 23L0 31L-15 23Q-22-18 0-32Z','#5f3c32','#342d33',1.5);
  draw(c,'M0-29Q19-16 13 20L0 26L-13 20Q-19-16 0-29Z','#c88956','#fce0a7',1.35);
  draw(c,'M0-24Q14-13 10 18L0 23L-10 18Q-14-13 0-24Z','#865332','#592f26',1.1);
  draw(c,'M-8-8H8M-11 1H11M-10 13H10',null,'#d49c67',3.1);
  draw(c,'M-7-1L-6 18M6-1L6 18M0-24V23',null,'#45313a',.65);
  draw(c,'M-12 12L-12 19L0 25L12 19L12 12L0 17Z','#4a817a','#513f32',.88);
  draw(c,'M-10 15L0 20L10 15M-9 18L0 23L9 18',null,'#ebbd73',1.25);
  draw(c,'M-16 14Q-18 19-14 23M17 12Q19 18 15 22M-8-18L-5-21M8-18L5-21',null,'#deefe0',1.35);
}
function vessel(c,state,crew) {
  const time=state.reduced?0:state.time;
  const {y,pitch,roll}=floatHull(state.x,-state.s,state.heading,time,state.turnRate,state.speed);
  c.save(); c.translate(0,-y*14);
  c.save(); c.scale(1,.78); c.rotate(state.heading); c.rotate(state.reduced?0:roll*.55);
  c.scale(1,1+pitch*.35); boat(c);
  c.restore();
  c.save(); c.translate(0,-17);
  c.rotate(state.reduced?0:roll*.42);
  draw(c,'M0 10V-35M-14-14L16-32',null,'#513c33',1.86);
  draw(c,'M-14-14L15-31Q6-18 13 0Z','#ffe9c0','#946948',.9);
  draw(c,'M8-24L15-31Q6-18 13 0L7-3Q3-13 8-24Z','#eec084');
  draw(c,'M0-35L-10-36L0-31Z','#a33e3b');
  c.restore();
  if(crew){ c.translate(0,8); c.scale(.69,.69); passenger(c,state); }
  c.restore();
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
    case 'track':
      draw(c,'M-9-1L-5-2L1-1L-2 1ZM4 1L11 0L9 2Z','#8f543934');
      draw(c,'M-5 1L1 0M7 3L10 1',null,'#ffefb88c',1.2); break;
    case 'light':
      draw(c,'M0 0V-19',null,'#694331',3);
      draw(c,'M-3-19L0-23L3-19V-14H-3Z','#efc38f','#5c3927',1.25);
      break;
    case 'turret':
      draw(c,'M-28 0L-20-70L20-70L28 0Z','#b16e48',ink);
      draw(c,'M-26-2L-19-66L4-62L6-1Z','#d79966');
      draw(c,'M-26-62V-73H-21V-78H-15V-73H-8V-78H-2V-73H5V-78H11V-73H18V-78H24V-63Z','#e2a571',ink);
      draw(c,'M-25-62H24M-22-57H22M-17-27L-12-28M4-36L9-36M-7-8L0-8',null,'#a36848',1.6);
      for(let i=-2;i<=2;i++){
        c.save(); c.translate(i*8,-49);
        draw(c,'M-2 0L0-5L2 0V4H-2Z','#654044'); c.restore();
      }
      draw(c,'M-8 0V-16Q0-28 8-16V0Z','#613d39');
      break;
    case 'pot':
      draw(c,'M-4-6Q-12-15-12-19L-4-14L-5-23L0-14L4-25L5-14L13-19L6-6Z','#537542');
      draw(c,'M-9-10H9L6 0H-6Z','#bc6c4c',ink);
      draw(c,'M-10-9H10M-6-3H6',null,'#f4be7f',1.8);
      break;
    case 'bench':
      draw(c,'M-11 0V-10M11 0V-10M-13-9H13M-13-6H13M-13-3H13',null,'#725340',2.1);
      break;
    case 'island':
      oval(c,0,0,50,15,'#b3e5c6');
      oval(c,0,0,46,12,'#f5d697');
      draw(c,'M-43-1Q-11-14 6-8L16-14L39-3L23 3L10 1L-4 6Z','#8fa55d');
      for(const side of [-1,1]) {
        c.save(); c.translate(side*13,-3); c.scale(side*.57,.55+side*.09); palm(c); c.restore();
      }
      break;
    case 'dhow':
      oval(c,1,1,31,3,'#2867759a');
      draw(c,'M-32-12L-15-7H19L32-15L24-2Q8 4-24-2Z','#753c36','#42353c');
      draw(c,'M-29-10L-11-5H20L28-11',null,'#f0ae59',1.6);
      draw(c,'M-2-5V-53M-21-34L21-57',null,'#684436',1.55);
      draw(c,'M-21-33L18-54Q5-34 21-12Q-1-24-21-33Z','#fff0cd','#af866c',.9);
      draw(c,'M7-44Q2-31 12-17L20-13Q9-28 13-46Z','#ebc690');
      draw(c,'M-30-11L-4-40L-5-18Z','#eed19f','#ac7961',.8);
      draw(c,'M-19 4Q-5 6 20 3M-23 1H-9',null,'#ebefcc',1.1);
      break;
    case 'gate':
      draw(c,'M-15 3V-25H-11V2ZM11 3V-25H15V2Z','#8f6442',ink);
      draw(c,'M-11-17H11V-2H-11Z','#a7764c',ink);
      draw(c,'M-10-12H10M-10-7H10M-15-22H15',null,'#5a4634',1.6);
      draw(c,'M-17-24H17M-16-22H16',null,'#ffc273',1.6);
      break;
    case 'hearth':
      oval(c,0,2,15,6,'#71584e');
      draw(c,'M-10 4L9-2M9 4L-9-4',null,'#422b2a',3.7);
      for(let i=0;i<10;i++)oval(c,13*Math.cos(i*tau/10),2+5*Math.sin(i*tau/10),3,2.24,i%2?'#997665':'#b2937a');
      draw(c,'M12-5L13-11L12-16H17L16-11Q23-4 17 0H12Q9-2 12-5ZM16-10L25-14L20-7','#c28c49',ink,.84);
      draw(c,'M10-15L14-19L19-15Z','#efbc72',ink,.74);
      break;
    case 'sight':
      draw(c,'M-8 2H8M0 1V-15',null,ink,3);
      oval(c,0,-17,8,8,'#906045');
      oval(c,0,-17,6.6,6.6,'#fbd580');
      oval(c,0,-17,4.6,4.6,'#714439');
      break;
    case 'arch':
      draw(c,'M-31 2L-29-15L-24-19L-24-30L-19-44L-9-54L-1-53L4-56L22-49L24-34L27-26L34-14L33 3L18 4L16-14L12-24L4-32L-5-32L-12-25L-15-13L-15 4Z','#b25b3e','#874632');
      draw(c,'M-31 1L-24-22L-21-40L-10-52L1-51L-4-44L-13-40L-17-29L-17-22L-24-11L-21-5Z','#e99158');
      draw(c,'M-17-33L-6-45L6-51L19-45L10-46L17-34L6-40L-4-38Z','#f5ab6c');
      draw(c,'M13-24L18-17L20 1L26-4L24-12L27-17L19-26L19-34L7-38Z','#8d483c');
      draw(c,'M-23-8L-17-11M-19-24L-11-27M-11-40L-1-44M-6-47L9-51M6-40L14-37M22-23L26-21M21-13L24-14M25-6L33-9',null,'#fcb477',1.1);
      break;
    case 'lantern':
      draw(c,'M-5 0H4M-2 0V-39Q0-46 9-45V-38',null,'#56453d',2.5);
      draw(c,'M0-32L-2-24M8-39L3-36L5-26L9-23L14-26L16-36L10-39Z','#bc9158',ink);
      draw(c,'M5-35H13L12-27H6Z','#778588',ink);
      draw(c,'M3-36L9-42L16-36ZM4-26L10-23L14-26Z','#bd7548',ink);
      break;
    case 'coral':
      oval(c,0,3,21,8,'#216c70');
      draw(c,'M0 3V-15M0-6L-8-9L-9-16M0-6L7-10L9-19M-8-8L-14-6L-16-13M8-11L15-14M-8-10L-5-15M4 1L15-5L17-10',null,'#c45e59',4.2);
      draw(c,'M-2-8V-15M7-13L9-18M-12-7L-15-10M8-3L15-6',null,'#ffad78',2.2);
      break;
    case 'chimes':
      draw(c,'M-13 2V-32H13V2M-16-34H16M-12-26L-5-33M6-33L12-26',null,'#684737',2.7);
      draw(c,'M-8-32V-17M0-32V-21M7-32V-16',null,ink,.8);
      draw(c,'M-8-17V-8M0-21V-10M7-16V-7',null,'#9e612e',4.4);
      draw(c,'M-9-17V-9M-1-21V-12M6-16V-8',null,'#ffe3a2',1.5);
      break;
  }
}

function spriteLibrary() {
  const sprites = new Map();
  return type => {
    if (sprites.has(type)) return sprites.get(type);
    const image = document.createElement('canvas');
    image.width = bitmapWidth*2; image.height = bitmapHeight*2;
    const c = image.getContext('2d');
    c.scale(2,2); c.translate(originX,originY);
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (!['wave','reef','terrace','dune','grass','track','dhow','island','light','pot'].includes(type)) {
      oval(c,8,2,20,5,'rgba(69,62,47,.18)');
    }
    sketch(c,type);
    sprites.set(type,image);
    return image;
  };
}

// Small woodcuts use their own tightly cropped sheets. Only the sites that
// enter view are painted, and a completed story replaces its old illustration.
const siteHeight = {
  jars:18, sluice:15, basket:14, chest:15, pot:16, stone:13, net:24,
  beacon:30, scales:23, shell:10, coffee:24, mortar:19, cloth:10,
  loom:25, cup:10, perch:21, compass:19, bell:24, shutter:24, hive:19,
};
function paintSite(c,task,site,done) {
  const {model}=site, {id,index}=task;
  const wood='#85472f', straw='#f2bf68', cream='#fff0be', blue='#23677a', red='#b64430';
  const line=(d,color=ink,w=1.4)=>draw(c,d,null,color,w);
  const shape=(d,color)=>draw(c,d,color,ink);
  if(index===stops.sea) {
    oval(c,0,1,19,5,'#114c6677');
    if(model!=='shell') {
      shape('M-18 0L-14-4H14L18 0V3H-18Z','#be7747');
      line('M-16 0H16M-11-3L-13 2M11-3L13 2',straw,1.8);
    }
    line('M-22 3Q-16 6-10 4M5 5Q14 7 21 3','#b1e9d9');
  } else oval(c,2,1,15,3.6,'#47302e49');

  switch(model) {
    case 'jars':
    case 'pot':
      if(index===stops.sea) {
        shape('M-4 0Q-8-6-2-10V-16H3V-10Q9-6 5 0Z','#338c82');
        line('M-2-7L-3-3M-2-14H3',cream);
        if(!done)line('M-1-16H2',wood,3);
        break;
      }
      for(const i of model==='pot'?[0]:[-1,0,1]) {
        c.save(); c.translate(i*10,0); if(i)c.scale(.8,.8);
        shape('M-3 0Q-11-9-4-12V-16H4V-12Q11-9 3 0Z',i===1?'#a45037':'#d77d48');
        line('M-5-15H5M-6-8H6M-4-4H4',straw,1.7);
        if(id==='hives'&&done) {
          line('M-5-16H5M3-16V-12','#ffcb37',2.5);
        } else oval(c,0,-16,4,1.3,id==='cargo'?['#7f3326','#ba5723','#5d763b'][i+1]:wood);
        c.restore();
      }
      break;
    case 'sluice':
      shape('M-16 0V-15H16V0Z','#cc8b52');
      line('M-16-14H16M-14-3H14',straw,2);
      for(const x of [-10,0,10]) {
        oval(c,x,-8,3.6,3.4,wood);
        if(done) {
          c.save(); c.translate(x,0);
          draw(c,'M-2-8Q-4 2-1 6H5Q1 0 2-8Z','#3cbbc0');
          line('M0-8Q-1-1 2 4','#bbfff1'); c.restore();
        }
      }
      if(done)draw(c,'M-1-1Q3-6 6-4Q5 1-1-1','#607e37');
      break;
    case 'basket':
      shape('M-13-10H13L9 0H-9Z','#c88b40');
      line('M-11-7H11M-10-3H10M-7-9L-5-1M7-9L5-1M0-9V-1',straw);
      oval(c,0,-10,13,3,wood);
      for(let i=-2;i<=2;i++)oval(c,i*4,-11-i%2,2.5,2,id==='pearls'?cream:id==='juniper'?'#b294d2':'#a8532d');
      line('M-12-10Q0-5 12-10',cream);
      break;
    case 'chest':
      shape('M-14 0V-11H14V0Z','#9b512e');
      shape(done?'M-14-11L-12-22H12L14-11Z':'M-14-11L-11-15H11L14-11Z',done?wood:'#cf8644');
      line('M-9-13V0M9-13V0M-14-10H14',straw,2);
      if(done)oval(c,0,-12,8,2,'#ffda71');
      else shape('M-3-11H3V-6H-3Z',cream);
      break;
    case 'stone':
      shape('M-13 0L-10-7L-3-10L10-8L13 0Z','#9c6951');
      shape('M-9-7L-5-13L6-12L9-8L1-6Z','#cb9160');
      line('M-5-5L-4-2M0-5L1-2M5-5L6-2',done?straw:cream);
      break;
    case 'net':
      line('M-13 0V-23M13 0V-23M-16-20H16',wood,2.8);
      shape('M-12-19H12L8-3L-7-5Z','#467f7d');
      line('M-10-18L6-4M-3-19L9-8M4-19L10-14M9-18L-6-5M1-19L-8-10M-6-19L-10-15',cream,1);
      shape('M-13-23H-2L-13-16Z',red);
      break;
    case 'beacon':
      line('M-9 0L0-21L9 0M0-20V0M-6-6H6',wood,2.6);
      shape('M-6-14V-24H6V-14Z',done?'#ffd254':blue);
      shape('M-8-24L0-30L8-24Z',red);
      line('M-3-21V-16M-6-14H6',done?'#fffbe2':straw,2);
      if(index===stops.asir)shape('M0-30L15-27L0-24Z',cream);
      break;
    case 'scales':
      line('M-8 0H8M0 0V-22',wood,3);
      c.save(); c.translate(0,-18); if(!done)c.rotate(.21);
      line('M-12 0H12',ink,2.7); line('M-12 0H12',straw);
      for(const x of [-11,11]) {
        c.save(); c.translate(x,0); if(!done)c.rotate(-.21);
        line('M-6 9L0 0L6 9',ink,1);
        shape('M-7 9H7Q0 18-7 9Z',straw); c.restore();
      }
      c.restore();
      break;
    case 'shell':
      shape('M-3 1Q-17-9-7-9Q-4-14 0-11Q5-14 7-9Q17-9 3 1Z','#f7c89f');
      line('M0 0L-6-8M0 0V-10M0 0L6-8',cream,1.8);
      break;
    case 'coffee':
      line('M-4-13C-17-19-15-5-6-5',wood,2.2);
      shape('M-6 0Q-10-7-4-12V-17H4V-11Q10-9 15-19Q14-8 7-6L6 0Z','#ce9141');
      shape('M-6-17L0-23L6-17Z',straw);
      line('M-5-4H5M-4-14H4M0-21V-24',cream,1.7);
      break;
    case 'mortar':
      line('M1-8L10-19',wood,4);
      shape('M-10-12H10L5-3L8 0H-8L-5-3Z','#ca8d3e');
      line('M-10-11H10M-5-5H5',cream,2);
      if(done)line('M-5-13Q-9-16-5-20T-4-25',cream,1.7);
      break;
    case 'loom':
      line('M-14 0V-25M14 0V-25M-16-22H16M-16-3H16',wood,2.7);
      line('M-9-21V-4M-3-21V-4M3-21V-4M9-21V-4',id==='shutters'?blue:cream,1.8);
      if(!done||id==='shutters')break;
      c.translate(0,-7);
      // The missing band belongs to the same cloth seen at the first site.
      // falls through
    case 'cloth':
      shape('M-13-10H13V0H-13Z',red);
      line('M-12-9H12M-12-1H12',cream,1);
      draw(c,'M-11-5L-8-8L-5-5L-8-2ZM-3-3L0-8L3-3ZM5-5L8-8L11-5L8-2Z',straw);
      break;
    case 'cup':
      shape('M-8-9H8L5 0H-5Z',cream);
      oval(c,0,-9,8,2,blue);
      line('M-6-5H6',blue);
      break;
    case 'perch':
      sketch(c,'perch');
      line('M-8-18H8','#ac5f37',4);
      draw(c,'M-6-14Q-12-12-12-4Q-7-6-6-14Z',cream);
      line('M6-16Q10-9 5-6',red,2);
      break;
    case 'compass':
      line('M-7 0H7M0 0V-12',wood,3);
      oval(c,0,-11,10,9,ink); oval(c,0,-11,8.5,7.5,straw);
      c.translate(0,-11); if(!done)c.rotate(.93);
      draw(c,'M0-7L3 0L0 7L-3 0Z',blue);
      draw(c,'M0-7L3 0H-3Z',red);
      break;
    case 'bell':
      line('M-13 0V-22H13V0',wood,2.6);
      if(id==='echo') {
        for(const i of [-1,0,1]) {
          const x=i*8;
          c.fillStyle=ink; c.fillRect(x-.6,-22,1.2,11);
          oval(c,x,-10,3,6+i*1.6,done?straw:'#bb7956');
        }
      } else {
        line('M0-22V-6',ink,2.3);
        shape('M-8-7Q-5-9-5-15Q0-21 5-15Q5-9 8-7Z','#d08444');
        line('M-7-8H7',straw);
      }
      break;
    case 'shutter':
      shape('M-16 0V-22H16V0Z',done?'#ffdf9b':'#363e4b');
      line('M-17-23H17M-17-1H17',blue,3);
      for(const i of [-1,0,1]) {
        c.save(); c.translate(i*10,0);
        if(done&&i!==1)c.scale(i===0?.18:.55,1);
        shape('M-5-2V-21H5V-2Z',blue);
        line('M-3-18H3M-3-14H3M-3-10H3M-3-6H3','#68b6bd');
        c.restore();
      }
      break;
    case 'hive':
      for(const i of [-1,1,0]) {
        const x=i*7, y=i?-5:-14;
        oval(c,x,y,6.5,6,wood); oval(c,x,y,5,4.6,straw); oval(c,x,y,3.7,3.4,ink);
        oval(c,x-1,y+1,1.6,1.3,'#e6a823');
      }
      break;
  }
}

// Nearby objects share the collision footprints used by the simulation.
// The distant painted hills, undergrowth and water ripples are decorative.
function landmarkFor(index,{x,z,w,d},random) {
  const point=pointFor(index);
  if (Math.hypot(x-point.x,z+point.s)<1.2 || d>12 || w>3.8&&d<.2) return null;
  switch(index) {
    case stops.ahsa:
      if(w>1) return [Math.abs(x)<8?'turret':'hut',w*.64];
      return w<.15?['pot',.71]:['palm',5.8*w];
    case stops.eastern:
      if(w>1)return w>2?['glass',w*.72]:['awning',.92];
      if(d>.7)return ['bench',.78];
      return w<.17?['pot',.65]:['palm',1.15];
    case stops.najd:
      if(w>3&&d>2)return ['tent',w*.52];
      if(w>1)return ['stone',w*.54];
      return [w<.15?'grass':'acacia',1.3];
    case stops.hail:
      if(w>1)return ['granite',w*.65];
      return [w<.15?'grass':'acacia',1.1];
    case stops.alula:
      if(w>.95)return ['mesa',w*.84];
      return [w<.22?'acacia':'stone',w<.22?.87:w*.86];
    case stops.jeddah:
      if(w>2)return ['tower',w*.7];
      if(w>.7)return ['awning',1.06];
      return ['palm',1.22];
    case stops.sea:
      // Small footprints on an island are its palms, painted with the sandbar.
      if(w>4)return ['island',w*.32];
      return d>1?['dhow',d*.51]:null;
    case stops.asir:
      if(w>1)return d<.36?['bench',1.16]:['village',w*.72];
      return [random()<.32?'jacaranda':'pine',1.35+random()*.66];
  }
}

function makeRows(variant) {
  const rows=new Map(), random=randomSeed(32981+variant*37);
  function add(item) {
    const row=Math.floor(item.s/6);
    if(!rows.has(row))rows.set(row,[]);
    rows.get(row).push(item);
  }
  for(const [index,blocks] of barriers.entries()) {
    for(const b of blocks) {
      const pair=landmarkFor(index,b,random);
      if(!pair)continue;
      const [type,size]=pair;
      add({x:b.x,s:-b.z,type,size:Math.min(size,3.3),flip:random()>.5});
    }
  }
  for(let s=firstStep-48;s<lastStep-1;s+=5) {
    for(let col=-10;col<=10;col++) {
      const x=col*7+(random()-.5)*5, pos=s+random()*5;
      const index=regionAt(pos),roadside=Math.abs(x-pathX(pos));
      const [, , density, choices]=art[places[index].id];
      const water=index===stops.sea||x>6&&Math.abs(pos-gulfCenter)<68;
      if (random()>density || roadside<3.4&&!water)continue;
      if (pos<52 && Math.abs(x-canalX(pos))<2.1)continue;
      const type=water ? (random()<.22?'reef':'wave') :
        roadside>17 ? choices[Math.floor(random()*choices.length)] :
        index===stops.najd?'dune':index===stops.asir?'terrace':'grass';
      const size=(roadside>17?1.4:.65)*(.68+random()*.66);
      add({x,s:pos,type,size,flip:random()>.5});
    }
    for(let n=0;n<5;n++) {
      const pos=s+random()*5,index=regionAt(pos);
      const x=pathX(pos)+(random()-.5)*6.35;
      const type=index===stops.sea?'wave':'track';
      add({x,s:pos,type,size:.28+random()*.55,flip:random()>.5});
    }
    if(s>lastStep-16 || s<firstStep+4 || s>seaStart-10&&s<seaEnd+10) continue;
    if((s-firstStep)%15===0) add({x:pathX(s)+2.91,s,type:'light',size:.56});
  }
  for(const [x,s,type,size] of [
    [0,stops.alula*spacing+17,'arch',3.1],
    [-8,stops.hail*spacing+5,'fort',2.62],
    [11.4,gulfCenter+9,'waterTower',2.12],
    [15.2,gulfCenter-6,'dhow',.94],
    [20,gulfCenter+16,'dhow',1.24],
  ])add({x,s,type,size});
  for(const [i] of places.entries()) add({...pointFor(i),type:landmarks[i],size:.89,stop:i});
  for(const area of stories)for(const task of area)for(const site of task.sites) {
    add({x:site.x,s:site.s,type:'find',size:task.secret ? .73 : 1,task,site});
  }
  return rows;
}

function passenger(c, state) {
  c.save();
  draw(c,'M-6-9L-8-2L-5 0M7-9L8-2L6 0',null,'#4a332d',3.3);
  draw(c,'M-5-28Q0-31 6-28L11-16L8-13L5-20L10-4Q2-1-9-4L-5-19L-8-14L-11-16Z','#ffe9c7','#5e433c',.9);
  draw(c,'M-4-20L-2-9L-8-5L-5-12ZM5-17L8-6L4-9Z','#c6b7aa');
  draw(c,'M-7-13L1-10L7-13L8-9L0-7L-8-10Z','#824833','#5e3a2d',.68);
  draw(c,'M-3-12L-1-9L1-11L4-9L6-11',null,'#f4c77c',.78);
  oval(c,0,-32,6,7,'#b98059');
  const front=Math.cos(state.heading)<0;
  draw(c,'M-6-34Q-6-42 2-40L6-37L7-30L10-20L5-15L2-19L-4-16L-9-21L-6-30Z','#b84436','#6d362e',.85);
  draw(c,'M-5-35L-3-29L-6-21L-4-19L0-26L2-20L6-19L4-26L6-30L5-35Z','#e58467');
  draw(c,'M-5-34L4-26M-6-26L3-19M-4-21L5-30M-2-29L4-34M1-18L6-23',null,'#ffdcad',.88);
  if(front) {
    draw(c,'M-4-34L4-34L4-27L0-23L-4-27Z','#c48759','#71392a',.72);
    draw(c,'M-4-29L0-27L4-29L2-24L0-23L-3-25Z','#362534');
  }
  draw(c,'M-6-35Q0-38 6-35M-6-37Q0-40 6-37',null,'#2a2027',1.15);
  const flutter=state.reduced?0:Math.sin(state.time*3)*1.3;
  c.translate(0,flutter);
  draw(c,'M-5-26L-10-23L-16-22L-13-19L-8-20L-4-24Z','#b84436','#883b35',.6);
  draw(c,'M-12-23L-10-20M-9-23L-8-21',null,'#ffe4bd',.93);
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

function traveller(c,state,crew=true) {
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
    const crest=position(19+nod,turn*.65+cos*5.4,36+nod);
    const muzzle=position(26+nod,turn*.85+cos*6.35,36+nod);
    c.beginPath(); c.moveTo(...base);
    c.quadraticCurveTo(...position(17,turn*.4,23+settle),...crest);
    c.lineTo(...muzzle);
    c.strokeStyle=ink; c.lineWidth=6.5; c.stroke();
    c.strokeStyle='#cca16b'; c.lineWidth=5; c.stroke();
    c.beginPath(); c.moveTo(...muzzle);
    c.quadraticCurveTo(...position(16,6,22),...position(2,5,26+settle));
    c.strokeStyle='#634331'; c.lineWidth=.93; c.stroke();
    c.beginPath(); c.moveTo(...crest); c.lineTo(...muzzle);
    c.strokeStyle='#dcaa68'; c.lineWidth=4.22; c.stroke();
    const eye=position(20+nod,1.6+turn*.65+cos*5.4,37+nod);
    oval(c,...eye,.8,.8,'#4a4031');
    c.beginPath(); c.moveTo(...crest); c.lineTo(...position(17.7+nod,turn*.65+cos*5.4,39.2+nod));
    c.strokeStyle='#a67c50'; c.lineWidth=2.1; c.stroke();
  }
  const rump=position(-12,sway*.55,16+settle);
  c.beginPath(); c.moveTo(...rump); c.quadraticCurveTo(...position(-19,2,11),...position(-18,2+sway*2,6));
  c.lineWidth=1.6; c.strokeStyle='#77503d'; c.stroke();
  c.save(); c.translate(...position(-3,sway*.6,23+settle)); c.rotate(.025*sway);
  draw(c,'M-9-5Q0-8 9-5L10 4L0 7L-10 4Z','#386563','#553637',.8);
  draw(c,'M-9 1L0 4L9 1M-9 3L0 6L9 3',null,'#efaf5d',.82); c.restore();
  if (cos > 0) neck();
  c.save(); c.translate(...position(-2,sway*.45,24+settle*.5));
  c.rotate(.018*sway + .014*turn); c.scale(.65,.65); if(crew)passenger(c,state); c.restore();
  if (cos <= 0) neck();
}


// A shoreline transfer keeps both vehicles on screen while one passenger
// crosses between them. The game owns the duration, skip and movement lock.
function crossing(c,state) {
  const {kind,progress}=state.handoff;
  const entering=kind==='boarding';
  const p=state.reduced?1:smooth(0,1,progress);
  const aboard=entering?p:1-p;
  const side=Math.abs(state.s-seaStart)<2?1:-1;
  const cx=-36*aboard, cy=side*18*aboard;
  const bx=36*(1-aboard), by=-side*18*(1-aboard);
  const camel=()=>{ c.save(); c.translate(cx,cy); traveller(c,state,false); c.restore(); };
  const dhow=()=>{ c.save(); c.translate(bx,by); vessel(c,state,false); c.restore(); };
  if(side<0){ camel(); dhow(); } else { dhow(); camel(); }
  c.save();
  c.translate(mix(cx,bx,aboard),mix(cy-23,by+8,aboard)-11*Math.sin(aboard*Math.PI));
  c.scale(.64,.64); passenger(c,state); c.restore();
}

export function createPaper(canvas) {
  const c = canvas.getContext('2d', {alpha:false});
  if (!c) throw new Error('Canvas 2D is unavailable.');
  const sprite = spriteLibrary(), wake = makeWake(), points = places.map((_,i)=>pointFor(i));
  const siteImages=new Map(), siteTargets=[];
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
  const stars = Array.from({length:115}, () => ({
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
    sx=clamp(Math.min(height/20,width/14.1),11,54);
    sy=sx*.7;
    foot=height*.675;
    curve=sy/(height*.415);
    marker=null;
    siteTargets.length=0;
  }
  // The trail, footprints, boat wake and pick ray share this projection.
  // Its inverse stays finite above the skyline, so a tap there goes ahead.
  const scaleAt=s=>sx/(1+(s-cameraS)*curve);
  const screenX=(x,s)=>width*.5+(x-cameraX+(s-cameraS)*.055)*scaleAt(s);
  const screenY=s=>foot-(s-cameraS)*.7*scaleAt(s);
  const worldS=y=>cameraS+(foot-y)/Math.max(sy-curve*(foot-y),foot/105);
  function flare(x,y,r) {
    c.drawImage(lamp,x-r,y-r,2*r,2*r);
  }
  function skyline(edge,state) {
    const place=places[state.index], colors=place.sky;
    const sky=c.createLinearGradient(0,0,0,edge);
    sky.addColorStop(0,colors[0]); sky.addColorStop(.6,colors[1]);
    sky.addColorStop(.91,colors[2]); sky.addColorStop(1,colors[3]);
    c.fillStyle=sky; c.fillRect(0,0,width,edge+1);
    const sunX=width*(.64+.086*Math.cos(state.skyPhase*tau));
    const sunY=edge*(.89-.34*Math.max(0,state.sunHeight));
    const radius=Math.min(width,height)*.044;
    c.save(); c.globalAlpha=1-state.night;
    flare(sunX,sunY,radius*4.4);
    oval(c,sunX,sunY,radius,radius,'#fff3b9');
    c.restore();
    const sea=state.index===stops.sea;
    const hills=state.index===stops.asir;
    const rocky=state.index===stops.hail||state.index===stops.alula;
    for(let layer=0;layer<3;layer++) {
      const tint=hills?['#7b939e','#62887d','#405f62']:rocky?['#b37f7f','#a96152','#75484b']:
        sea?['#809eae','#648b99','#5d878d']:['#cc9b84','#d29669','#997056'];
      const ridge=c.createLinearGradient(0,edge*.5,0,edge);
      ridge.addColorStop(0,tint[layer]);
      ridge.addColorStop(1,layer===2?tint[2]+'cb':colors[2]+'c4');
      c.beginPath(); c.moveTo(0,edge);
      for(let i=0;i<=86;i++) {
        const u=i/86, t=(width*u/sx+cameraX)*(.27+.042*layer)+layer*4.37+state.sceneVariant;
        const top=.68-layer*.21+.154*Math.sin(t)+.1*Math.sin(t*2.7)+.057*Math.cos(t*7.3);
        const relief=hills?.49:rocky?.42:sea?.095:.2;
        const shape=state.index===stops.alula?Math.round(top*8)/8:top;
        c.lineTo(width*u,edge*(1-relief*Math.max(0,shape)));
      }
      c.lineTo(width,edge+1); c.closePath(); c.fillStyle=ridge; c.fill();
    }
    for(let i=0;i<5;i++) {
      const x=(.16+i*.27)*width-cameraX*.72;
      const y=edge*(.37+.18*Math.sin(i*2.27));
      c.save(); c.translate(x,y); c.scale(width/850,width/1100);
      draw(c,'M-87 1Q-47-3-14-2Q6-11 20-6Q40-8 62-4L86-2L61 0L34-1L44 1L12 3Z','#fff3d554');
      c.restore();
    }
  }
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
  function plank(left,right,a,b,fill) {
    c.fillStyle=fill; c.beginPath();
    c.moveTo(screenX(left,a),screenY(a)); c.lineTo(screenX(right,a),screenY(a));
    c.lineTo(screenX(right,b),screenY(b)); c.lineTo(screenX(left,b),screenY(b));
    c.closePath(); c.fill();
  }
  function bridge(s) {
    const x=canalX(s), size=scaleAt(s);
    plank(x-2.61,x+2.61,s-1,s+1,'#75523c');
    for(let i=-6;i<=6;i++)plank(x+i*.39-.18,x+i*.39+.18,s-.86,s+.86,i%2?'#c38756':'#e29e64');
    for(const side of [-1,1]) {
      const k=s+side*.94, y=screenY(k);
      for(let i=-2;i<=2;i++) {
        const px=screenX(x+i*1.17,k);
        c.fillStyle='#654434'; c.fillRect(px-.065*size,y-.47*size,.13*size,.51*size);
        oval(c,px,y-.47*size,.072*size,.043*size,'#edc48e');
      }
      c.beginPath(); c.moveTo(screenX(x-2.5,k),y-.39*size);
      c.lineTo(screenX(x+2.5,k),y-.39*size);
      c.lineWidth=.085*size; c.strokeStyle='#88613c'; c.stroke();
    }
  }
  function waterways(lo,hi,state) {
    const a=Math.max(lo,-49), b=Math.min(hi,52);
    if(a<b) {
      ribbon(a,b,canalX,()=>2.08,'#859757');
      ribbon(a,b,canalX,()=>1.8,'#fbda9d');
      ribbon(a,b,canalX,()=>1.57,'#745a43');
      ribbon(a,b,canalX,()=>1.42,'#286c6e');
      ribbon(a,b,canalX,()=>1.15,'#348f89');
      ribbon(a,b,s=>canalX(s)+.18,()=>.76,'#55aaa0');
      ribbon(a,b,s=>canalX(s)-1.16,()=>.037,'#b3dfc6');
      for(let i=Math.floor(a*2);i<b*2;i++) {
        const s=i*.5, x=canalX(s)+.8*Math.sin(i*7.1);
        const y=screenY(s), size=scaleAt(s);
        const phase=Math.sin(i*2.37+time*1.6);
        c.fillStyle=i%3?'#d8f1dd9c':'#ffefb689';
        c.fillRect(screenX(x,s),y+phase*size*.069,size*(.24+phase*.088),Math.max(.8,size*.033));
        if(i%3===0) {
          for(const side of [-1,1]) {
            const px=screenX(canalX(s)+side*1.78,s);
            c.fillStyle='#98714f8a'; c.fillRect(px,y,size*.16,1.7);
          }
        }
      }
      // A sluice leads from the interaction wheel into the main canal.
      const gate=points[stops.ahsa], amount=actionProgress(state,stops.ahsa);
      if(gate.s>a&&gate.s<b) {
        plank(canalX(gate.s)+1.17,gate.x,gate.s-.5,gate.s+.5,'#866645');
        plank(canalX(gate.s)+1.17,gate.x,gate.s-.32,gate.s+.32,'#cf9f6e');
        if(amount>0)plank(mix(gate.x,canalX(gate.s)+1.17,smooth(0,.45,amount)),gate.x,gate.s-.3,gate.s+.3,'#449f9c');
      }
      for(const s of [-27,1.5,31])if(s>a&&s<b)bridge(s);
    }
    const south=Math.max(lo,gulfCenter-68),north=Math.min(hi,gulfCenter+68);
    if(south<north) {
      const gulf=c.createLinearGradient(0,screenY(north),0,screenY(south));
      gulf.addColorStop(0,'#6fbbc8'); gulf.addColorStop(1,'#267996');
      plank(6,280,south,north,gulf);
      plank(5.75,6.24,south,north,'#f2ddad');
      plank(5.74,5.82,south,north,'#a87952');
      for(let s=Math.ceil(south/2)*2;s<north;s+=2) {
        const size=scaleAt(s),x=screenX(6,s),y=screenY(s);
        c.fillStyle='#d59f6c'; c.fillRect(x-.094*size,y-size*.7,.188*size,size*.72);
        oval(c,x,y-size*.7,.136*size,.066*size,'#f9e2bf');
      }
      for(let s=Math.ceil(south*3)/3;s<north;s+=.33)ripple(6.37+Math.abs(Math.sin(s*17.32))*15,s);
    }
    const low=Math.max(lo,seaStart),high=Math.min(hi,seaEnd);
    if(low<high) {
      const sea=c.createLinearGradient(0,screenY(high),0,screenY(low));
      sea.addColorStop(0,'#80c9cb'); sea.addColorStop(.19,'#32999f');
      sea.addColorStop(.74,'#136d85'); sea.addColorStop(1,'#175670');
      c.fillStyle=sea;
      c.fillRect(0,screenY(high),width,screenY(low)-screenY(high));
      for(let i=Math.floor(low*3);i<=high*3;i++) {
        const s=i/3;
        const left=Math.floor((cameraX-width*.52/scaleAt(s))/8);
        const right=Math.ceil((cameraX+width*.52/scaleAt(s))/8);
        for(let j=left;j<right;j++)ripple(j*8+4*Math.sin(i*389+j*269),s);
      }
      for(const [shore,sign] of [[seaStart,1],[seaEnd,-1]]) {
        if(shore<lo-3||shore>hi+3)continue;
        const waterline=screenY(shore), scale=scaleAt(shore);
        c.fillStyle='#f6deb1'; c.fillRect(0,waterline,width,scale*sign*.5);
        c.fillStyle='#ccf6dbaa'; c.fillRect(0,waterline,width,-scale*sign*.16);
        c.fillStyle='#7fdfc985'; c.fillRect(0,waterline-scale*sign*.19,width,-scale*sign*.38);
        if(shore>=lo&&shore<=hi)jetty(shore,sign);
      }
    }
  }

  function ripple(x,s) {
    const px=screenX(x,s);
    if(px< -60||px>width)return;
    const k=scaleAt(s), y=screenY(s), wave=waveY(x,-s,time);
    const length=k*(.46+wave*2.2);
    c.fillStyle=wave>.075?'#fffbcdbe':wave<-.04?'#0b505c55':'#d2fff94e';
    c.fillRect(px,y-k*wave,length,Math.max(.68,k*.03));
  }
  function jetty(shore,sign) {
    const near=shore-2.2*sign, tip=shore+1.45*sign;
    plank(-2,2,near,tip,'#624737');
    for(let i=0;i<13;i++) {
      const s=near+i*.28*sign;
      plank(-1.98,1.98,s,s+.25*sign,i%2?'#b37d50':'#d1965a');
    }
    for(const side of [-1,1]) {
      for(let i=0;i<3;i++) {
        const s=near+i*1.69*sign,x=screenX(side*1.88,s),y=screenY(s),k=scaleAt(s);
        c.fillStyle='#644139'; c.fillRect(x-k*.12,y-k*.78,k*.24,k*.95);
        c.fillStyle='#e1b87e'; c.fillRect(x-k*.12,y-k*.62,k*.24,k*.19);
        oval(c,x,y-k*.78,k*.12,k*.068,'#dba874');
      }
    }
  }
  function land(lo,hi,state) {
    const edge=screenY(hi);
    const color=c.createLinearGradient(0,edge,0,screenY(lo));
    for(let i=0;i<=26;i++) {
      const s=mix(hi,lo,i/26);
      color.addColorStop(clamp((screenY(s)-edge)/(screenY(lo)-edge),0,1),ground[regionAt(s)]);
    }
    c.fillStyle=color; c.fillRect(0,0,width,height);
    for(const [start,end] of [[lo,Math.min(hi,seaStart)],[Math.max(lo,seaEnd),hi]]){
      ribbon(start,end,pathX,s=>3.37+.21*Math.sin(s*.24),'#bd874872');
      ribbon(start,end,pathX,s=>3.16+.17*Math.sin(s*.24),'#e1b881');
      ribbon(start,end,pathX,s=>2.99+.18*Math.sin(s*.24),'#f3d29b');
      for(const side of [-1,1]) {
        ribbon(start,end,s=>pathX(s)+side*(1.46+.13*Math.sin(s*.14)),()=>.11,'#d5995c48');
        ribbon(start,end,s=>pathX(s)+side*(1.53+.13*Math.sin(s*.14)),()=>.024,'#f8e7b9a1');
        ribbon(start,end,s=>pathX(s)+side*(2.51+.16*Math.sin(s*.21)),()=>.046,'#d6975854');
      }
    }
    waterways(lo,hi,state);
    skyline(edge,state);
    c.save();
    const offsetX=((-cameraX-cameraS*.055)*sx)%grain.width;
    const offsetY=(cameraS*sy)%grain.height;
    c.translate(offsetX,offsetY); c.fillStyle=paperGrain;
    c.fillRect(-offsetX,-offsetY,width,height); c.restore();
    if(hi===lastStep) {
      let previous;
      for(let i=-6;i<=6;i++) {
        const s=lastStep-.04*i*i, k=scaleAt(s), x=screenX(i*2.04,s), y=screenY(s);
        if(previous) {
          c.beginPath(); c.moveTo(previous.x,previous.y);
          c.quadraticCurveTo(x-k,y-k*.16,x,y-k);
          c.strokeStyle='#8d6448'; c.lineWidth=Math.max(1,k*.074); c.stroke();
        }
        c.fillStyle='#66412e'; c.fillRect(x-k*.105,y-k*1.2,k*.21,k*1.27);
        c.fillStyle='#edb755'; c.fillRect(x-k*.12,y-k*1.22,k*.24,k*.17);
        previous={x,y:y-k};
      }
    }
  }
  function foam(state) {
    const contacts=wake(state);
    for(const p of contacts) {
      const age=time-p.t;
      const strength=(1-smooth(.03,3.5,age))*Math.min(1,p.speed*.28);
      for(const sign of [-1,1]){
        const spread=sign*(.46+age*.68+.054*Math.sin(12*p.t));
        const x=p.x+p.c*spread, s=-p.z-p.s*spread;
        if(s<seaStart||s>seaEnd||s<cameraS-7)continue;
        const k=scaleAt(s), px=screenX(x,s), py=screenY(s)-k*waveY(x,-s,time);
        const size=Math.max(0,k*strength*(.18+.065*Math.cos(p.t*39)));
        oval(c,px,py,size,size*.4,state.earned.has(stops.sea)?'#6fffd8':'#c8f5ea');
      }
    }
  }
  function drawSite(item,state) {
    const {site,task,scale:k}=item, guide=state.guide;
    const done=guide.done(task);
    let image=siteImages.get(site);
    if(!image||image.done!==done) {
      const sheet=document.createElement('canvas');
      sheet.width=156; sheet.height=144;
      const pen=sheet.getContext('2d');
      pen.scale(3,3); pen.translate(26,36);
      pen.lineJoin='round'; pen.lineCap='round';
      paintSite(pen,task,site,done);
      image={sheet,done}; siteImages.set(site,image);
    }
    const active=!done&&!state.handoff&&task.index===state.index&&guide.current(task)===site;
    if(active&&c.globalAlpha>.25&&k>.46) {
      siteTargets.push(item);
      if(!task.secret&&!state.sceneryOnly) {
        const pinned=guide.pinned===task.id;
        c.strokeStyle=pinned?'#a6ffde':'#258f84';
        c.lineWidth=pinned?2:1.35;
        const radius=pinned?23+Math.sin(time*2):18;
        c.beginPath(); c.ellipse(0,1,radius,radius*.32,0,0,tau); c.stroke();
        draw(c,'M-3 7L0 3L3 7L0 11Z','#35c5ac','#fff3da',1);
      }
    }
    c.drawImage(image.sheet,-26,-36,52,48);
    if(done&&site.model==='beacon')flare(0,-19,17);
  }
  function drawSprite(item,state) {
    const {x,y,scale:k,type}=item;
    const sway=type==='dhow'||type==='wave'?waveY(item.worldX,-item.s,time)*12*k:0;
    const behind=smooth(-1.5,-5.5,item.s-cameraS);
    if(behind===1)return;
    c.save();
    c.globalAlpha=(1-.69*smooth(31,90,item.s-cameraS))*(1-behind);
    if(item.s<cameraS&&Math.abs(x-width*.5)<Math.min(60*k,sx*2.1))c.globalAlpha*=.36;
    c.translate(x,y-sway); c.scale(item.flip?-k:k,k);
    if(item.site) {
      drawSite(item,state);
      c.restore(); return;
    }
    const spriteType=type==='waterTower'&&actionProgress(state,stops.eastern)>.16?'waterTowerLit':type;
    c.drawImage(sprite(spriteType),-originX,-originY,bitmapWidth,bitmapHeight);
    if(type==='perch'&&!state.earned.has(stops.hail)) {
      c.translate(0,-18); c.scale(.47,.47); drawPerch(c,1);
    }
    if(type==='gate') {
      c.translate(0,-13);
      if(state.earned.has(stops.ahsa))c.rotate(time*.89);
      oval(c,0,0,9,9,'#834824'); oval(c,0,0,7.4,7.4,'#c88749');
      for(let i=0;i<4;i++){
        draw(c,'M0-8V8',null,'#764029',1.2); c.rotate(Math.PI*.25);
      }
      oval(c,0,0,2.6,2.6,'#f8c870');
    }
    c.restore();
  }
  function markerStar(point,state) {
    const k=scaleAt(point.s);
    const x=screenX(point.x,point.s), y=screenY(point.s)-k*2.72-5;
    const pulse=state.reduced?1:1+.048*Math.sin(time*2.1);
    const radius=clamp(k*.56,11,21)*pulse;
    flare(x,y,radius*3);
    c.save(); c.translate(x,y); c.scale(radius/10,radius/10);
    draw(c,'M0-12L2-4L6-6L4-2L11 0L4 2L6 6L2 4L0 12L-2 4L-6 6L-4 2L-11 0L-4-2L-6-6L-2-4Z','#fff7d3','#9e5c21',1.26);
    draw(c,'M0-9L1-2L8 0L1 2L0 9L-1 2L-8 0L-1-2Z','#ffbc31');
    c.restore(); marker={x,y,r:Math.max(23,radius*1.55),point};
  }
  // Reward animation is derived only from the current lap. Permanent stars
  // light the constellation independently, including on a replay.
  function effects(state,scenery) {
    const {index}=state, point=points[index], progress=actionProgress(state);
    if(!progress)return;
    const x=screenX(point.x,point.s), k=scaleAt(point.s), y=screenY(point.s);
    const light=smooth(0,.2,progress);
    c.save();
    if(index===stops.eastern||index===stops.jeddah) {
      for(const item of scenery) {
        const tower=item.type==='waterTower', lamp=item.type==='lantern'||item.type==='light';
        if(index===stops.eastern?!tower&&!lamp:!lamp&&item.type!=='tower')continue;
        const spread=Math.abs(item.s-point.s);
        const u=smooth(0,.17,progress-Math.min(.78,spread*.017));
        const px=item.x+(lamp&&item.type==='lantern'?9:0)*item.scale;
        const py=item.y-(tower?86:item.type==='light'?17:32)*item.scale;
        flare(px,py,item.scale*(tower?38:23)*u);
        if(tower)for(let j=-2;j<=2;j++)flare(px+j*9*item.scale,py+22*item.scale,item.scale*12*u);
      }
      flare(x,y-k,1.63*k*light);
    }
    if(point.s>=cameraS-6&&point.s<=cameraS+86) {
      if(index===stops.ahsa) {
        const end=screenX(canalX(point.s),point.s);
        for(let i=0;i<42;i++) {
          const u=(time*.87+i/42)%1;
          if(u>progress*2)continue;
          const h=k*(.49*(1-u*u)+.08*Math.sin(u*31));
          oval(c,mix(x-k*.55,end,u),y-h,k*.096,k*.041,i%2?'#b0ffed':'#8dcce0');
        }
      }
      if(index===stops.najd) {
        flare(x,y-k*.3,k*2.9*light);
        c.save(); c.translate(x,y); c.scale(k*light/16,k*light*(1+.14*Math.sin(time*8))/16);
        draw(c,'M-6 3Q-11-4-4-11L-3-20L3-8L6-12Q12 1 4 4Z','#ed642b','#be4d32');
        draw(c,'M-3 4Q-7-2-1-12L5 2Z','#ffdc65'); c.restore();
        for(let i=0;i<10;i++) {
          const u=(time*.66+i*.19)%1;
          flare(x+Math.sin(i+time)*k*.26,y-k*(.74+u*1.5),k*.21*(1-u));
        }
      }
      if(index===stops.hail) {
        const s=point.s+progress*(15+4*Math.sin(time*.62));
        const size=scaleAt(s)*.023;
        c.save(); c.translate(screenX(mix(point.x,5*Math.sin(time*.73),progress),s),screenY(s)-scaleAt(s)*(1.4+progress*7));
        c.rotate(.28*Math.cos(time*.73)); c.scale(size,size);
        drawFalcon(c,{bank:0,lookX:0,pitch:0,wingCycle:time*1.21,wingPower:.39},state.reduced);
        c.restore();
      }
      if(index===stops.alula) {
        const s=point.s+21*progress, size=scaleAt(s);
        const px=screenX(point.x*(1-progress),s);
        const py=screenY(s)-size*(2.6+progress*1.47+1.5*Math.sin(Math.PI*progress));
        flare(px,py,2*size);
        c.save(); c.translate(px,py); c.scale(size*.055,size*.055);
        draw(c,'M0-11L2-2L9 0L2 2L0 11L-2 2L-9 0L-2-2Z','#fff8c9'); c.restore();
      }
      if(index===stops.sea) {
        for(let i=0;i<55;i++) {
          const a=i*tau/55,r=light*(1.21+Math.sin(time*1.34)*.44+i%2*.73);
          oval(c,x+k*r*Math.sin(a),y+k*r*.45*Math.cos(a),k*.057,k*.032,'#96ffdf');
        }
      }
      if(index===stops.asir) {
        for(let i=0;i<36;i++){
          const u=(i/36+time*.14)%1;
          flare(x-u*k*8*progress,y-k*(1.23+Math.sin(u*9+i)*u*2),k*.16);
        }
      }
      if(progress<1)for(let i=0;i<20;i++) {
        const a=i*2.4, r=progress*k*(1+i%4*.6);
        flare(x+Math.sin(a)*r,y-k*(1+progress*2.5)+Math.cos(a)*r,k*.32*(1-progress));
      }
    }
    c.restore();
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
      const k=item.scale;
      const x=item.x+local[0]*k*(item.flip?-1:1), y=item.y+local[1]*k;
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
      c.globalAlpha=night;
      crescent(c,width*.72,height*.15,Math.min(width,height)*.032);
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
  let renderFlight, rows, variant, time=0, foot, curve;
  function render(state) {
    cameraX=state.x; cameraS=state.s; marker=null;
    siteTargets.length=0;
    time=state.reduced?0:state.time;
    c.setTransform(ratio,0,0,ratio,0,0); c.lineJoin='round'; c.lineCap='round';
    if(state.flight) {
      renderFlight ??= createPaperFlight(sprite,palm);
      return renderFlight(c,width,height,state);
    }
    if(!rows||variant!==state.sceneVariant) {
      variant=state.sceneVariant;
      rows=makeRows(variant ?? 0);
    }
    const lo=worldS(height*1.35),hi=Math.min(lastStep,cameraS+94);
    land(lo,hi,state);
    foam(state);
    const scenery=[];
    for(let i=Math.floor(lo/6);i<=Math.floor(hi/6);i++) {
      for(const item of rows.get(i) ?? []) {
        if(item.s<lo||item.s>hi||(item.site&&!state.guide))continue;
        const x=screenX(item.x,item.s),y=screenY(item.s),scale=item.size*scaleAt(item.s)/15;
        if(x< -54*scale||x>width+54*scale||y>height+96*scale)continue;
        const lift=item.task?.index===stops.sea?waveY(item.x,-item.s,time)*scaleAt(item.s):0;
        scenery.push({...item,worldX:item.x,x,y:y-lift,scale});
      }
    }
    scenery.sort((a,b)=>b.s-a.s);
    const veil=c.createLinearGradient(0,screenY(hi),0,screenY(cameraS+17));
    veil.addColorStop(0,'#ffe3b5b8'); veil.addColorStop(1,'#ffe6c000');
    c.fillStyle=veil; c.fillRect(0,screenY(hi),width,height);
    let playerDrawn=false;
    function actor(){
      c.save(); c.translate(width*.5,foot); c.scale(sx/15,sx/15);
      if(state.handoff)crossing(c,state);
      else if(state.boating)vessel(c,state,true);
      else traveller(c,state);
      c.restore(); playerDrawn=true;
    }
    for(const item of scenery) {
      if(!playerDrawn&&item.s<state.s)actor();
      drawSprite(item,state);
    }
    if(!playerDrawn)actor();
    illuminations(state,scenery);
    effects(state,scenery);
    const point=points[state.index];
    if(!state.sceneryOnly&&point&&!state.earned.has(state.index)&&point.s>=lo&&point.s<=hi)markerStar(point,state);
  }
  function pick(clientX,clientY) {
    const rect=canvas.getBoundingClientRect(),x=clientX-rect.left,y=clientY-rect.top;
    if(x<0||y<0||x>width||y>height)return null;
    if(marker&&Math.hypot(x-marker.x,y-marker.y)<=marker.r)return {x:marker.point.x,s:marker.point.s};
    // The mast or lid can project metres behind its footprint. Return only the
    // ground point and let the shared controls decide what a tap should do.
    for(let i=siteTargets.length-1;i>=0;i--) {
      const target=siteTargets[i], {site,scale:k}=target;
      if(Math.abs(x-target.x)<=Math.max(11,16*k)&&y>=target.y-siteHeight[site.model]*k-3&&
         y<=target.y+(target.task.secret?4:11)*k)return {x:site.x,s:site.s};
    }
    const s=clamp(worldS(y),firstStep,lastStep);
    return {x:clamp(cameraX+(x-width*.5)/scaleAt(s)-(s-cameraS)*.055,-40,40),s};
  }
  resize();
  return {backend:'Canvas 2D',render,resize,pick,prepare(){},blocks:[]};
}
