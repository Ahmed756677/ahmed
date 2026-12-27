import { route, groundHeight, wrapAngle, clamp, gateRadius, gateHeight, landingRadius } from './flight.js';
import { randomSeed, smooth } from './places.js';

const tau = Math.PI * 2;
const landmarks = ['village','palm','fort','pine','tower','wave','tower','arch',
  'mesa','grove','tent','fort','palm','glass','waterTowerLit','grove'];

// Keep paths in local coordinates. Even while beating or banking, a quill
// uses the same little woodcut, turned and scaled around its own shaft.
const paths = new Map();
export function draw(c, d, fill, stroke, weight = 1.1) {
  let path = paths.get(d);
  if (!path) { path = new Path2D(d); paths.set(d, path); }
  if (fill) { c.fillStyle = fill; c.fill(path); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = weight; c.stroke(path); }
}
export function oval(c, x, y, rx, ry, fill) {
  c.fillStyle = fill;
  c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, tau); c.fill();
}
function light(c, x, y, r, color) {
  const wash = c.createRadialGradient(x,y,0,x,y,r);
  wash.addColorStop(0,color); wash.addColorStop(1,color.slice(0,7)+'00');
  oval(c,x,y,r,r,wash);
}
export function crescent(c,x,y,r) {
  light(c,x,y,r*4,'#fee7a83d');
  c.save(); c.translate(x,y); c.scale(r/20,r/20);
  draw(c,'M2-20C-8-15-10-5-4 4C1 11 13 13 20 5A20 20 0 1 1 2-20Z','#fff5cf');
  c.restore();
}

function quill(c, x, y, dx, dy, width, tint, pointed = false) {
  c.save(); c.translate(x,y); c.rotate(Math.atan2(-dx,dy));
  c.scale(width/10,Math.hypot(dx,dy)/40);
  draw(c,pointed ? 'M-3 0Q-8 18 0 40Q6 25 4 0Z' : 'M-4 0C-6 14-8 39 0 40Q6 40 5 0Z',tint,'#211e2c',.6);
  draw(c,'M-4 14L4 17L4 19L-4 17ZM-4 22L4 24L4 26L-4 25ZM-3 30L3 32L2 34L-3 33Z','#191e35a0');
  draw(c,'M-1 0Q-1 26 0 37',null,'#dab58f8f',.52);
  c.restore();
}

// The wrist leads the recovery stroke. The long primaries then sweep back
// toward one point, with a slight delay as the hand catches the updraft.
function wing(c, angle, power, inside, flare) {
  const flex = Math.sin(angle-.95)*power;
  c.rotate(-.05-Math.sin(angle)*power*.54+inside*.11-.2*flare);
  c.scale(1-.09*power*(1+Math.cos(angle))-.09*inside,1);
  c.save(); c.translate(53,-12); c.rotate(.08-.39*flex+.07*inside-.17*flare);
  draw(c,'M-10 4Q2-14 24-7L70 17L27 29L-7 24Z','#514046');
  for (let i=0;i<9;i++) {
    const u = i/8;
    const x = 7+70*Math.sin(u*1.79), y = 46-u*34;
    quill(c,13*u,1+u*2,x-13*u+Math.sin(angle-1.2)*power*2,y+i*flex*.55,
      13.5-u*6,i%2?'#584959':'#473c4b',true);
  }
  draw(c,'M-8 0Q3-14 22-8Q37-6 66 9Q41 4 29 12L32 15L15 14L19 19L5 17L-7 21Z','#866653');
  draw(c,'M-9-1Q5-15 25-7L55 4Q30-2 18 5L12 3L10 8L0 7Z','#ba875b');
  draw(c,'M-6-5Q9-14 24-8Q43-3 67 9',null,'#f6d39b',1.35);
  draw(c,'M2 3L14-2L8 5ZM9 10L23 5L17 11ZM22 1L35 3L25 5ZM-2 15L10 10L6 16Z','#523f46');
  c.restore();
  for (let i=7;i>=0;i--) {
    const u=i/7;
    quill(c,6+u*44,1-u*12,2+9*u,27+15*u+Math.sin(u*3)*4,10.5,i%2?'#654b48':'#755651');
  }
  draw(c,'M0-1Q15-15 44-18L58-20Q69-15 64-2L52 8L34 15L24 13L18 19L0 20Z','#866154');
  draw(c,'M0-1Q22-17 53-19Q63-20 68-13L54-8L44-4L25 2L7 11Z','#ab7956');
  draw(c,'M2-3Q26-19 57-19',null,'#f7d2a3',1.65);
  for (let row=0;row<3;row++) {
    for (let i=0;i<7;i++) {
      c.save(); c.translate(6+7.6*i+row*1.75,10-1.63*i-row*5);
      c.rotate(-.34-.028*i);
      draw(c,'M-4-2Q-4 5 1 8Q5 4 4-4Q0 2-4-2Z',row===0?'#594345':row===1?'#754e40':'#86543f');
      draw(c,'M-4 0Q-3 6 1 8L4 5',null,row===0?'#c79566':'#e3b67a',.82);
      c.restore();
    }
  }
}

function talon(c, reach) {
  c.save(); c.scale(1,reach);
  draw(c,'M-2-10L-1-1L-5 2M-1-1L4 1M-1-1L0 3',null,'#5b3728',3.5);
  draw(c,'M-2-10L-1-1L-5 2M-1-1L4 1M-1-1L0 3',null,'#f1b553',2.3);
  draw(c,'M-5 2Q-7 3-6 6M0 3Q1 4 0 6M4 1Q6 2 5 4',null,'#191524',1.57);
  c.restore();
}
function face(c) {
  draw(c,'M-12 8Q-17-2-12-10Q-6-20 7-14Q14-11 14-2L8 12L-8 15Z','#fbe2ad','#302838');
  draw(c,'M-12-12Q-2-21 9-13Q15-10 14-4L7-1L5 9L0-1L-6 0L-10 4L-10-4L-14-1Q-16-7-12-12Z','#302838');
  draw(c,'M-14-8Q-10-18 3-16Q11-15 13-10Q0-17-14-8Z','#b38967');
  draw(c,'M12-5Q22-5 19 5Q18 1 12 0L9-2Z','#ebb959','#2b2131',.88);
  draw(c,'M17-4Q23-2 19 5Q19 2 16 0Z','#241e2c');
  oval(c,7,-6,4.1,3.8,'#e6ae56'); oval(c,7,-6,3.3,3.24,'#170f20');
  oval(c,8,-7.25,1.1,.97,'#fff3cf');
  draw(c,'M1-10L12-10L10-8Z','#d69958');
  draw(c,'M-13 4L-6 7L-4 3L0 11L-6 10L-8 12Z','#bc8355');
}

export function drawFalcon(c, f, reduced) {
  const angle=(f.wingCycle ?? 0)*tau, power=reduced?0:f.wingPower;
  const bank=f.bank, flare=f.brake?.78:f.phase==='takeoff'?1-f.progress:0;
  c.save(); c.rotate(bank*.9);
  c.scale(.88+.12*Math.abs(Math.cos(f.lookX)),1+.24*f.pitch);
  c.translate(0,power*Math.sin(angle-.7)*2);
  c.save(); c.rotate(-bank*.16);
  for(let i=-4;i<=4;i++) {
    const spread=.078+.097*flare+.048*Math.abs(bank);
    c.save(); c.translate(0,13); c.rotate(i*spread);
    quill(c,0,0,0,51-Math.abs(i)*1.4,9,i%2?'#725449':'#563f43');
    draw(c,'M-3.6 36L4 35L3.7 38L-3 39Z','#edcc9a');
    c.restore();
  }
  c.restore();
  for (const sign of [-1,1]) {
    c.save(); c.scale(sign,1); c.translate(5,-4);
    wing(c,angle,power,Math.max(0,sign*bank),flare);
    c.restore();
  }
  for (const sign of [-1,1]) {
    c.save(); c.translate(6*sign,32+flare*3); c.rotate(-sign*.24); talon(c,.52+.45*flare); c.restore();
  }
  draw(c,'M0-20C-23-20-20 15-8 29L0 36L10 28C20 5 19-19 0-20Z','#533e40','#2c2032');
  draw(c,'M-15-10Q-17 9-5 19L0 29L5 17L14 10L16-9L4-18Z','#94614a');
  for(let row=0;row<4;row++) {
    c.save(); c.translate(0,17-row*7); c.scale(.67+row*.1,.79);
    draw(c,'M-14-7L-8 4L-6 0L0 10L6 1L9 6L14-7L6-3L0 1L-6-3Z','#684440','#c18b5e',.9);
    c.restore();
  }
  c.save(); c.translate(0,-16); c.rotate(-bank*.54);
  if (bank+f.lookX*.27<-.08) c.scale(-1,1);
  face(c);
  draw(c,'M-15-7Q-10-19 1-16L6-15L1-11L4-4L0 1L2 9L-7 5L-10 8Z','#4e3a3c');
  draw(c,'M-13-9Q-9-18 3-16M-11-4L-8-6M-6-10L-4-13',null,'#ce9b6e',1.1);
  c.restore(); c.restore();
}

// Local (0, 0) is the glove. Keep both feet independent of the torso as it
// rocks forward and the two sets of primaries fold behind the shoulder.
export function drawPerch(c, fold, flare = 1, beat = 0) {
  const open=1-fold;
  c.save();
  c.translate(-6,-21+fold*2); c.scale(.53,.53);
  c.save(); c.rotate(1.22-.31*fold);
  for(let i=-3;i<=3;i++) {
    c.save(); c.rotate(i*(.04+.115*open));
    quill(c,0,6,0,65-Math.abs(i)*1.1,12,i%2?'#705047':'#473b44');
    c.restore();
  }
  c.restore();
  for (const sign of [-1,1]) {
    c.save(); c.scale(sign*.72,.82);
    c.rotate(1.34*fold-.66*flare*open+.24*beat);
    c.scale(.28+.72*open,.54+.46*open);
    if (open>.001) { c.globalAlpha*=Math.min(1,open*4); wing(c,-.25,.08,0,flare); }
    c.restore();
  }
  draw(c,'M-26 16Q-22-21 10-30Q38-29 33 8Q29 20 19 29L8 23L0 29Z','#f1c48a','#2b2031',1.8);
  draw(c,'M25-14Q42 0 19 25L21 15L5 20L10 2Z','#ffe5ae');
  draw(c,'M19-10l5 9 1-8Zm7 9 4 8 1-8ZM13 1l5 8 1-8ZM21 7l4 8 1-8ZM8 9l5 7 1-7ZM17 15l3 7 2-7Z','#75473b');
  c.save(); c.translate(-2,-9); c.rotate(.22-.41*fold);
  draw(c,'M15-13C-15-23-21 0-51 33Q-6 25 9 11Q19 2 15-13Z','#644447','#392738');
  draw(c,'M11-12Q-7-22-22 3L-15 1L-17 8L-7 5L-8 12L4 6Q15 3 11-12Z','#a96e4a');
  draw(c,'M5 3L-35 25M-3 11L-35 26M-5-8L1-7L-4-2M-12-3L-6-3L-11 2',null,'#e1a46a',1.15);
  c.restore();
  c.save(); c.translate(18,-23); c.rotate(.09-.12*fold); c.scale(1.14,1.14);
  face(c); c.restore(); c.restore();
  for (const side of [-1,1]) {
    c.save(); c.translate(4.65*side,-1.2); c.scale(.72,.85); talon(c,.46+flare*.54); c.restore();
  }
}

function camelAtRest(c) {
  const hide='#b4774f', shade='#654344', edge='#362435';
  oval(c,-1,1,103,8,'#1a18307a');
  draw(c,'M-46-84L-63-49L-56-35L-70-5L-73 0H-59L-60-5L-47-34L-48-48L-26-68M23-76L36-46L24-5L24 0H39L35-6L46-46L45-93',shade,edge,1.8);
  draw(c,'M-42-63L-52-43L-43-30L-39-4L-41 1L-26 1L-32-5L-34-34L-39-44L-23-69M16-71L14-46L12-5L10 0H25L21-6L24-43L30-71',hide,edge,1.9);
  draw(c,'M-59-81Q-58-59-49-57Q-21-68-6-64L17-61Q38-53 54-70Q72-84 74-137L82-145L68-153Q62-150 58-124Q53-94 40-93C4-99 17-123-8-122C-27-122-29-101-48-99Q-57-97-59-81Z',hide,edge,2.2);
  draw(c,'M-58-92Q-77-71-64-45M-64-45L-66-39',null,edge,3.6);
  draw(c,'M-54-84Q-48-72-37-76Q10-61 24-71Q64-72 72-138Q67-59 34-59L-8-65L-41-65L-50-57Z','#8f5743');
  draw(c,'M-57-91Q-50-102-40-101M40-93Q52-92 57-120L65-146',null,'#efb571',2.4);
  draw(c,'M-39-105Q-7-128 13-109L28-83L8-73L-37-79Z','#355965',edge,1.6);
  draw(c,'M-40-99L-35-80L8-75L25-84M-36-95L-33-86L7-81L21-88',null,'#dc9960',2);
  for (let i=-3;i<=2;i++) {
    c.save(); c.translate(i*8-4,-89+i); c.rotate(.12);
    draw(c,'M0 0L4-4L8 0L4 4ZM4 7L4 14','#e7a766','#e3af6d',1);
    c.restore();
  }
  draw(c,'M-27-104L-31-117L-24-119L-18-110L10-111L13-120L19-119L18-102Q-2-94-27-104Z','#734135',edge,1.5);
  draw(c,'M67-142L60-155L63-161L70-155Q78-162 88-153L101-151Q109-142 102-135L93-135L89-132L76-135L70-131Z',hide,edge,1.8);
  draw(c,'M85-142Q93-151 101-149Q108-143 101-136L87-137Z','#df9962');
  draw(c,'M101-139L93-138L89-140M77-151L82-150M98-146L100-145',null,edge,2.3);
  oval(c,80,-148,1.45,1.8,'#20172b');
  draw(c,'M73-155L78-134L93-137L95-152M77-135Q69-74 16-98',null,'#452535',2.8);
  draw(c,'M94-151L93-137L78-134L73-155M77-135Q69-74 16-98',null,'#e0a861',1.18);
  oval(c,78,-135,3,3,'#f7c873');
}

function falconer(c, p, give) {
  const shadow='#35263a';
  oval(c,65,141,51,6,'#2116318c');
  draw(c,'M45 123L42 133L32 137L31 141H56L57 125M75 123L76 139L96 141L95 136L87 131L86 123','#492d32',shadow,1.6);
  draw(c,'M53-13Q38-9 38 7L42 45L32 126Q54 137 95 128L88 57L91 8Q89-14 70-13Z','#f1dbbb',shadow,1.8);
  draw(c,'M76-10Q90-8 89 6L86 62L93 127L76 131L68 83L73 118L65 130L62 68L60 95L58 129L41 127L48 60L43 39Z','#b3a4a5');
  draw(c,'M55 3L57 43L52 118L65 63L72 115L70 51L78 10L67-6Z','#f4dfba');
  draw(c,'M79-4Q96 2 91 28L92 52L80 52L75 20L70 1Z','#ccbbb0','#70606d',1);
  draw(c,'M82 52L81 59L86 65L90 64L92 55L90 52Z','#ad6546',shadow,1);
  draw(c,'M40 56L51 54M88 47L80 47M50 1L51 24M43 71L37 123M72 68L79 122',null,'#8e797c',1.1);
  c.save(); c.translate(58,-20); c.rotate(.11-.18*p+.019*give);
  draw(c,'M-11-12Q-9-31 7-22L16-7L7 9L-9 6L-10-2L-14-3Z','#bc724b',shadow,1);
  draw(c,'M-11-12L-13-4L-9-4L-9 0L-3-3L0-10L-5-14Z','#e89e67');
  draw(c,'M-11 0L-5 1L1-6L4-2L2 6L-6 10L-10 8Z','#3d2631');
  draw(c,'M-10-10L-5-11M-9-8L-7-8M-10 2L-7 2',null,shadow,1.45);
  draw(c,'M-14-15Q-12-28 2-27Q15-26 16-14L28 21L20 28L13 17L1 12L5-5L2-15Z','#b84238',shadow,1.35);
  draw(c,'M2-15L8-15L10-5L8 8L19 21L11 18L2 13L6-5Z','#ffdfb7');
  draw(c,'M-12-20L12-19M12-15L14-6L19 3L20 13L25 20M6-19L-3-25M12-23L-5-17',null,'#ffd59f',1.3);
  for(let i=0;i<7;i++) {
    oval(c,10+i*1.8,-13+i*5.6,1.3,1.15,'#ffe7bc');
    oval(c,13+i*1.85,-10+i*5.6,1.1,1,'#eeb595');
  }
  draw(c,'M-14-16Q-2-20 15-16M-13-19Q-1-23 14-19',null,'#221a29',2.38);
  c.restore();
  // Rotate the sleeve around the elbow. The glove and the talons then
  // receive the same translation, even during the spring after contact.
  draw(c,'M47-7Q40-4 34 10L25 8L18 22Q35 38 47 23L54 9','#f6e1bd','#715860',1.25);
  c.save(); c.translate(0,give);
  draw(c,'M37 13L18 3L12 15L33 29L43 23','#e0c9ad','#715860',1.1);
  draw(c,'M17 3L23 6L16 19L10 16Z','#ffe3b6','#ae8b6b',1);
  draw(c,'M21 3L13 18L-6 10Q-14 9-12 4L-9 0L7 0Z','#744031',shadow,1.4);
  draw(c,'M19 4L12 16L8 14L14 2ZM-11 3L-5 6L3 4L8 6L1 1L-6 0Z','#be7950');
  draw(c,'M14 3L8 14M-8 1L5 1M-9 4L-5 6M-7 8L-3 9',null,'#f1be7a',1.18);
  c.restore();
}

function oasisNight(sprite,palm) {
  // Cache the painted scenery for the short close-up. Only the actors move.
  let background;
  function paint(width,height) {
    const image=document.createElement('canvas');
    image.width=width; image.height=height;
    const c=image.getContext('2d'), sky=c.createLinearGradient(0,0,0,height);
    sky.addColorStop(0,'#06102a'); sky.addColorStop(.37,'#294869');
    sky.addColorStop(.54,'#ce8b6e'); sky.addColorStop(.58,'#655460');
    sky.addColorStop(1,'#252038');
    c.fillStyle=sky; c.fillRect(0,0,width,height);
    const random=randomSeed(9761);
    for(let i=0;i<410;i++) {
      const x=random()*width, y=random()*height*.47;
      oval(c,x,y,.32+random(),.29+random(),i%6?'#fff0c99b':'#cde6ff99');
    }
    crescent(c,width*.31,height*.19,Math.min(width,height)*.041);
    const unit=Math.min(width/318,height/298);
    const line=height*.433+40*unit, bank=height*.433+84*unit;
    for(let row=0;row<2;row++) {
      c.beginPath(); c.moveTo(0,line);
      for(let i=0;i<=80;i++) {
        const x=width*i/80, y=line-height*(.14-.06*row+.025*Math.sin(12*i/80+row)+random()*.015);
        c.lineTo(x,y);
      }
      c.lineTo(width,line); c.fillStyle=row?'#47394a':'#8a6170'; c.fill();
    }
    for(let i=0;i<38;i++) {
      const x=random()*width, y=line-random()*height*.12, size=height*(.04+random()*.075);
      c.fillStyle=i%2?'#422e3d':'#4f3443'; c.fillRect(x,y,size,line-y);
      c.fillRect(x-size*.05,y,size*1.1,4);
      if (i%3) {
        c.fillStyle='#ffb86f'; c.fillRect(x+size*.24,y+8,3,6);
        light(c,x+size*.24,y+11,20,'#ffb65c78');
      }
    }
    for(let i=0;i<23;i++){
      const x=random()*width, size=height*(.0014+random()*.0018);
      c.drawImage(sprite('palm'),x-68*size,line-110*size,178*size,144*size);
    }
    const dusk=c.createLinearGradient(0,line-height*.32,0,line);
    dusk.addColorStop(0,'#08193300'); dusk.addColorStop(.51,'#081933aa'); dusk.addColorStop(1,'#081933bd');
    c.fillStyle=dusk; c.fillRect(0,line-height*.32,width,height*.34);
    const water=c.createLinearGradient(0,line,0,bank);
    water.addColorStop(0,'#327574'); water.addColorStop(1,'#142c42');
    c.fillStyle=water; c.fillRect(0,line,width,bank-line);
    for (let i=0;i<180;i++) {
      c.fillStyle=i%3?'#99decd4c':'#f3b68165';
      c.fillRect(random()*width,line+random()*(bank-line),random()*height*.07,.75+random());
    }
    for(const side of [-1,1]) {
      c.save(); c.translate(side<0?0:width,line);
      const size=Math.min(height*.0065,width*.0043); c.scale(-side*size,size); c.translate(4,0);
      palm(c); c.restore();
    }
    c.fillStyle='#9c665a'; c.fillRect(0,bank,width,4*unit);
    c.fillStyle='#734549'; c.fillRect(0,bank+4*unit,width,4*unit);
    for(let i=0;i<210;i++) {
      c.fillStyle=i%2?'#f5ae7740':'#1a163286';
      c.fillRect(random()*width,bank+8*unit+(height-bank-8*unit)*random(),random()*height*.025,.8+random());
    }
    return image;
  }
  return function receive(c,w,h,state) {
    const f=state.flight, still=state.reduced;
    const p=still?1:f.progress, hold=state.handoff?.progress ?? 0;
    const fold=f.phase==='perched'?(still?1:smooth(.07,.53,hold)):0;
    const give=still?0:5.2*Math.sin(hold*11.6)*Math.exp(-hold*5.5);
    const unit=Math.min(w/318,h/298), scale=unit*(.87+.12*smooth(0,.96,p)+.05*fold);
    if(!background||background.width!==Math.round(w)||background.height!==Math.round(h)) {
      background=paint(Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));
    }
    c.save(); c.drawImage(background,0,0,w,h);
    c.translate(w*.5+38*unit,h*.433); c.scale(scale,scale);
    c.save(); c.translate(-124,119); c.scale(.78,.78); camelAtRest(c); c.restore();
    falconer(c,p,give);
    const distance=(1-p)**1.46, flare=smooth(.3,.91,p);
    const beat=still?0:Math.sin(f.wingCycle*tau)*f.wingPower*(1-flare);
    c.translate(-distance*Math.min(187,w*.46/scale),give-distance*57-Math.sin(p*Math.PI)*8);
    c.rotate((1-flare)*(.26+f.bank*.22));
    c.scale(1+.3*distance,1+.3*distance);
    drawPerch(c,fold,flare,beat);
    c.restore();
  };
}

// Relief, coastal shelves and populated areas are painted once. The chart
// rotates under a perspective scan of horizontal strips, even without WebGL.
function atlas() {
  const image = document.createElement('canvas');
  image.width = image.height = 1536;
  const c = image.getContext('2d');
  const random = randomSeed(7362);
  const map = c.createImageData(1536,1536), data=map.data;
  for (let row=0;row<1536;row+=2) {
    const s=768-row;
    let previous=0;
    for (let i=0;i<1536;i+=2) {
      const x=i-768, y=groundHeight(x,s);
      const relief=clamp(y-previous,-2,2)*7 + random()*3;
      const contour=y>2 && y%4<.43?5:0;
      const coast=clamp(1+y/6,0,1), high=clamp((y-8)/10,0,1);
      const ochre=clamp(1-Math.abs(y-5)/6,0,1);
      const index=(row*1536+i)*4;
      const r=y<0 ? 12+coast*14 : 38+ochre*31+relief+contour;
      const g=y<0 ? 48+coast*58 : 48+ochre*5+relief+contour;
      const b=y<0 ? 75+coast*38 : 79-ochre*5+high*13+relief+contour;
      for(let j=0;j<2;j++) {
        const n=index+j*4;
        data[n]=r; data[n+1]=g; data[n+2]=b; data[n+3]=255;
      }
      previous=y;
    }
    data.copyWithin((row+1)*6144,row*6144,(row+1)*6144);
  }
  c.putImageData(map,0,0);
  c.translate(768,768);
  c.lineCap='round';
  for(let j=0;j<4800;j++) {
    const x=random()*1160-580,s=random()*1160-580;
    const sea=groundHeight(x,s)<0;
    c.strokeStyle=sea?'#6ecbdf35':'#be889520';
    c.lineWidth=.3+random()*.53;
    c.beginPath(); c.moveTo(x,-s);
    c.quadraticCurveTo(x+4,-s-1,x+random()*9,-s-2.2); c.stroke();
  }
  c.setLineDash([.62,1.76]);
  c.lineWidth=.58; c.strokeStyle='#edb466a3';
  for (let i=1;i<route.length;i++) {
    const p=route[i-1],q=route[i];
    if (p.id==='sea'||q.id==='sea') continue;
    c.beginPath(); c.moveTo(p.x,-p.s);
    c.quadraticCurveTo((p.x+q.x)*.5+11,-(p.s+q.s)*.5+14,q.x,-q.s);
    c.stroke();
  }
  c.setLineDash([]);
  for (const stop of route) {
    if (stop.id==='sea') continue;
    if (stop.id==='ahsa') {
      light(c,stop.x,-stop.s,41,'#287a59');
      c.lineWidth=1.45; c.strokeStyle='#53a396';
      c.strokeRect(stop.x-16,-stop.s-16,32,32);
    } else light(c,stop.x,-stop.s,29,'#f783494d');
    const theta=random()*tau;
    for (let i=0;i<240;i++) {
      const u=(random()-.5)*49,v=Math.floor((random()-.5)*19)*2.4;
      const x=stop.x+Math.cos(theta)*u-Math.sin(theta)*v;
      const s=stop.s+Math.cos(theta)*v+Math.sin(theta)*u;
      if (groundHeight(x,s)<0 || (stop.id==='ahsa' && Math.hypot(u,v)<landingRadius)) continue;
      c.fillStyle=i%4?'#ffc069c2':'#fff3bcea';
      c.fillRect(x,-s,i%3?.58:.92,.64);
    }
  }
  return image;
}

function beacon(c, f, project, reduced) {
  const goal=route[f.target], final=goal===route.at(-1);
  const point=project(goal.x,goal.s,goal.y+(final?17:0));
  c.save();
  if(final) {
    // The landing meadow lies horizontally, unlike the fourteen flight gates.
    const rim=new Path2D();
    let pen=false;
    for(let i=0;i<=72;i++) {
      const a=i*tau/72;
      const p=project(goal.x+landingRadius*Math.sin(a),goal.s+landingRadius*Math.cos(a),goal.ground+.27);
      if(!p){pen=false; continue;}
      if(pen)rim.lineTo(p.x,p.y); else rim.moveTo(p.x,p.y);
      if(i%6===0)light(c,p.x,p.y,clamp(p.k*1.42,6,55),'#83ffe6c2');
      pen=true;
    }
    c.strokeStyle='#91ffda'; c.lineWidth=3.1; c.stroke(rim);
  } else if(point) {
    const x=gateRadius*point.k, y=gateHeight*point.k;
    c.save(); c.translate(point.x,point.y);
    const width=clamp(point.k*.24,1.2,6);
    for(const [k,w,tint] of [[1,width*5,'#ffc86426'],[.956,.8,'#ffe3a39c'],[1,width,'#ffde8b']]) {
      c.beginPath(); c.ellipse(0,0,x*k,y*k,0,0,tau);
      c.strokeStyle=tint; c.lineWidth=w; c.stroke();
    }
    for(let i=0;i<12;i++) {
      const a=i*tau/12, px=x*Math.cos(a),py=y*Math.sin(a);
      if(i%3===0)light(c,px,py,clamp(x*.14,8,27),'#ffc768a1');
      oval(c,px,py,i%3?1.3:2.7,i%3?1.3:2.7,'#fff9cf');
    }
    c.restore();
  }
  if(point){
    const size=clamp(point.k*.21,.42,1.17)*(reduced?1:1+.065*Math.sin(f.time*3.1));
    c.translate(point.x,point.y); c.scale(size,size);
    light(c,0,0,44,final?'#83ffd391':'#ffc063aa');
    draw(c,'M0-22Q2-2 17 0Q2 2 0 22Q-2 2-17 0Q-2-2 0-22Z',final?'#ddffed':'#fff8da',final?'#82fcd1':'#ffe29c',1.05);
  }
  c.restore();
}

export function createPaperFlight(sprite,palm) {
  const ground = atlas();
  const frame = document.createElement('canvas');
  frame.width = 840; frame.height = 480;
  const a = frame.getContext('2d');
  const random = randomSeed(7793);
  const stars = Array.from({length:1700}, () => [random()*tau,random()*.85,random()*1.55+.27]);
  const clusters = [];
  for (const [i,p] of route.entries()) {
    const oasis = p.id === 'ahsa';
    if (!oasis) clusters.push({x:p.x,s:p.s,y:p.ground,type:landmarks[i],scale:1});
    const types = {
      asir:['pine','hut','terrace'], baha:['pine','jacaranda','terrace'],
      jeddah:['tower','tower','palm','awning'], alula:['mesa','stone'],
      hail:['granite','tent'], najd:['glass','hut','tower'], sea:['reef','wave'],
      eastern:['glass','palm'], ahsa:['grove','palm','palm']
    }[p.id] ?? ['hut','palm','acacia'];
    for (let j=0;j<(oasis?32:15);j++) {
      const angle = j * 2.39996, r = oasis ? 18 + random()*12 : 6 + random()*18;
      const x = p.x + Math.cos(angle)*r, s = p.s + Math.sin(angle)*r;
      const y = groundHeight(x,s);
      if (y < 0 && p.id !== 'sea') continue;
      clusters.push({x,s,y:Math.max(0,y),type:types[j%types.length],scale:.47+random()*.33});
    }
  }
  const receive=oasisNight(sprite,palm);
  return function drawAir(c, width, height, state) {
    const {flight:f,reduced,arrival}=state;
    const landing=f.phase==='landing'||f.phase==='perched';
    const cross=landing?(reduced?1:smooth(0,.21,f.progress)):0;
    if(cross>=1) return receive(c,width,height,state);
    c.save();
    const approach=reduced?0:smooth(0,1,arrival ?? 0);
    const angle=f.heading+f.lookX+.22*approach;
    const lens=Math.min(height*.8,width*1.16)*[1,1.25,.76][f.view];
    const h=height*(.37+.21*f.pitch-f.lookY*.24-(f.view===2?.08:0)-.34*approach);
    const shade=c.createLinearGradient(0,0,0,Math.max(1,h));
    shade.addColorStop(0,'#060f2b'); shade.addColorStop(.46,'#192f55');
    shade.addColorStop(.87,'#52678a'); shade.addColorStop(1,'#be8c83');
    c.fillStyle=shade; c.fillRect(0,0,width,height);
    for(const [az,elevation,r] of stars) {
      const diff=wrapAngle(az-angle);
      if(Math.abs(diff)>1.4) continue;
      const x=width*.5+Math.tan(diff)*lens,y=h-elevation*lens;
      if(x<0||x>width||y<0) continue;
      if(r>1.76)light(c,x,y,6,'#ffe3ac5f');
      c.fillStyle=r>1.41?'#fff8da':'#cfdeff9c';
      c.fillRect(x,y,r,r);
    }
    const moon=wrapAngle(2.68-angle);
    if(Math.abs(moon)<1.42) {
      const x=width*.5+Math.tan(moon)*lens;
      crescent(c,x,h-height*.19,Math.min(height,width)*.036);
    }
    const cameraHeight=f.y+[5,3,12][f.view]+64*approach;
    const back=11+36*approach;
    const cosine=Math.cos(angle),sine=Math.sin(angle);
    a.setTransform(1,0,0,1,0,0);
    a.fillStyle='#34324c'; a.fillRect(0,0,840,480);
    a.translate(420,480-back); a.rotate(-angle);
    a.drawImage(ground,-768-f.x,-768+f.s);
    const band=width<560?3:2;
    for(let y=Math.max(0,Math.floor(h));y<height;y+=band) {
      const depth=Math.min(479,cameraHeight*lens/Math.max(.1,y-h+.1));
      const span=Math.min(840,width*depth/lens);
      c.drawImage(frame,(840-span)*.5,480-depth,span,1,0,y,width,band+.35);
    }
    const mist=c.createLinearGradient(0,h,0,h+height*.27);
    mist.addColorStop(0,'#bd8c84'); mist.addColorStop(.25,'#8991afff'); mist.addColorStop(1,'#6276a100');
    c.fillStyle=mist; c.fillRect(0,h-1,width,height*.27+1);
    for(let layer=0;layer<2;layer++) {
      c.beginPath(); c.moveTo(0,h+height*.04);
      for(let i=0;i<=96;i++) {
        const x=i*width/96,t=(Math.atan((x-width*.5)/lens)+angle)*13+layer*9;
        const rise=.48+.21*Math.sin(t)+.11*Math.sin(t*3)+.08*Math.cos(t*9);
        c.lineTo(x,h+height*(.04-(.105-.043*layer)*rise));
      }
      c.lineTo(width,h+height*.04);
      const ridge=c.createLinearGradient(0,h,0,h+height*.041);
      ridge.addColorStop(0,layer?'#44476b85':'#63577883');
      ridge.addColorStop(1,'#5f496500');
      c.fillStyle=ridge; c.fill();
    }
    function project(x,s,y) {
      const d=(x-f.x)*sine+(s-f.s)*cosine+back;
      if (d<3||d>470) return;
      const px=width*.5+((x-f.x)*cosine-(s-f.s)*sine)*lens/d;
      return {x:px,y:h+(cameraHeight-y)*lens/d,k:lens/d,d};
    }
    const visible=[];
    for(const item of clusters) {
      const pos=project(item.x,item.s,item.y*.4);
      if (!pos||pos.x < -140||pos.x>width+140||pos.y>height+180) continue;
      visible.push({item,pos});
    }
    visible.sort((a,b)=>b.pos.d-a.pos.d);
    for(const {item,pos} of visible) {
      const size=Math.min(1.75,pos.k*.082)*item.scale;
      c.globalAlpha=clamp(1-pos.d/385,0,.72);
      c.drawImage(sprite(item.type),pos.x-68*size,pos.y-116*size,178*size,144*size);
      if(!['wave','reef','arch','stone','mesa','pine','grove','palm','acacia','jacaranda'].includes(item.type)){
        light(c,pos.x,pos.y-8*size,Math.max(2,size*10),'#ffba5bd3');
      }
    }
    c.globalAlpha=1;
    if(!landing&&!state.sceneryOnly)beacon(c,f,project,reduced);
    c.translate(width*.5,height*(.616-.11*approach));
    const scale=Math.min(width/348,height/512)*[1,1.2,.72][f.view]*Math.pow(.19,approach);
    c.scale(scale,scale); drawFalcon(c,f,reduced);
    c.restore();
    if(cross>0){ c.save(); c.globalAlpha=cross; receive(c,width,height,state); c.restore(); }
  };
}
