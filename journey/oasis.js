import { canalX } from './places.js';

function clayPot(b, x, y, z, h, paint) {
  b.cyl(x,y+h*.37,z,h*.44,h*.245,h*.74,paint,9);
  b.cyl(x,y+h*.85,z,h*.25,h*.44,h*.22,paint,9);
  b.cyl(x,y+h*.98,z,h*.295,h*.295,h*.09,0x9f5231,11);
  b.cyl(x,y+h*1.025,z,h*.234,h*.234,.012,0x613d31,11);
  b.shadow(x,y,z,h*.7,h*.65,.5);
}

function gateTower(b,x,z,h,r) {
  b.cyl(x,h*.49,z,r*.74,r,h,0xc9814e,16);
  b.cyl(x,h-.38,z,r*.795,r*.75,.44,0xe5a564,16);
  b.cyl(x,h-.65,z,r*.77,r*.75,.09,0xf6d498,16);
  for (let j=0; j<16; j++) {
    const t=j*Math.PI/8;
    b.group(x,0,z,t,()=>{
      b.box(0,h+.2,r*.72,r*.185,.56,.32,0xe4a265);
      b.box(0,h+.51,r*.72,r*.128,.145,.32,0xf5cf93);
      if (j%2 === 0) {
        for (const y of [.46,.77]) b.box(0,h*y,r*(1-y*.255),.18,.7,.07,0x493933);
      }
    });
  }
  b.shadow(x,0,z,1.6*r,1.6*r,.52);
  b.block(x,z,1.72*r,1.72*r);
}

function archway(b,x,y,z,w,h,depth,tone) {
  const inner=w*.345;
  const spring=h*.49;
  for (const sign of [-1,1]) {
    b.box(x+sign*(inner+w/2)/2,y+h/2,z,w/2-inner,h,depth,tone);
    for (let i=0;i<8;i++) {
      const seg = (a,dy) => [x+sign*Math.cos(a*Math.PI/16)*inner,y+spring+Math.sin(a*Math.PI/16)*inner,z+dy];
      const a=seg(i,depth/2),c=seg(i+1,depth/2),d=seg(i,-depth/2),e=seg(i+1,-depth/2);
      b.quad(a,c,[c[0],y+h,c[2]],[a[0],y+h,a[2]],tone);
      b.quad(d,e,[e[0],y+h,e[2]],[d[0],y+h,d[2]],tone);
      b.quad(a,c,e,d,0xbe7440);
      b.beam(a,c,.049,0xffdf9f,4);
    }
    b.box(x+sign*inner,y+spring/2,z+depth/2,.085,spring,.055,0xffdf9f);
  }
  b.box(x,y+h,z,w+.1,.18,depth+.1,0xf1bc80);
}

function courtyard(b,x,z,angle) {
  b.group(x,0,z,angle,()=>{
    const main=0xd79a5e;
    b.box(0,2.48,-3,9,5,6,main);
    b.box(-1.2,5.52,-3.65,5.2,1.82,4.45,0xcd7845);
    b.box(-1.2,6.48,-3.65,5.35,.2,4.56,0xf4ce8c);
    b.box(0,4.87,-3,9.21,.17,6.21,0xf4cf8c);
    for (let i=0; i<12; i++) {
      b.box(i*.755-4.16,5.22,-.18,.39,.52,.32,main);
      b.box(i*.755-4.16,5.48,-.18,.4,.075,.37,0xffdf99);
    }
    for (let i=-3; i<=3; ++i) {
      b.box(i*1.12,3.68,.054,.295,.64,.13,0x684332);
      if (i===-2 || i===1 || i===2) b.windowPane(i*1.12,3.68,.132,.27,.6,0xffbc60,0,.83);
      b.box(i*1.12,3.31,.13,.42,.09,.24,0xffd793);
    }
    b.box(.55,1.23,.022,1.7,2.46,.13,0x533d33);
    for (let j=0;j<10;j++) b.box(-.12+j*.15,1.15,.106,.14,2.32,.1,j%2?0x22696a:0x2e7c78);
    for (const p of [.26,1.58,2.11]) b.box(.55,p,.16,1.55,.075,.067,0x1e4e50);
    b.box(.55,2.48,.14,1.86,.18,.235,0x764e2a);
    for (const p of [-2.5,2.98]) {
      b.box(p,1.51,.06,1.57,1.65,.17,0x40322b);
      for(let i=0;i<9;i++) b.box(p-.7+i*.175,1.55,.18,.086,1.56,.11,0x2a776d);
      b.box(p,.68,.13,1.7,.17,.35,0x305950);
      b.box(p,2.37,.1,1.68,.2,.42,0x286564);
    }
    b.block(0,-3,9,5.9);
    b.shadow(0,0,0,6.5,1.6,.42);
    for (const side of [-1,1]) {
      b.beam([3.7*side,0,2.32],[3.7*side,2.66,2.32],.07,0x725232);
      b.block(3.7*side,2.32,.17,.18);
    }
    b.beam([-3.95,2.58,2.32],[3.95,2.58,2.32],.08,0x624532);
    for(let i=0;i<20;i++) {
      const start=-3.85+i*.385, end=start+.386;
      const tint = i%4===0?0x9e3e29:i%4===1?0xd17a36:i%4===2?0xc96832:0xffdf9a;
      b.quad([start,3.04,0],[end,3.04,0],[end,2.57,2.35],[start,2.57,2.35],tint);
      b.tri([start,2.57,2.35],[end,2.57,2.35],[(start+end)/2,2.36,2.39],tint);
    }
    for(const [i,j,r] of [[-3.18,1,.7],[-2.45,.91,.45],[2.88,.48,1],[3.45,1.2,.62]]) {
      clayPot(b,i,0,j,r,0xc97643);
      if (r>.6) b.grass(i,r,j,.83,0x6f903d);
    }
    // Bougainvillea spills over one side of each courtyard.
    for(let i=0;i<24;i++) {
      const py=1.3+b.rand()*3.8;
      const px=-4.3 + b.rand()*.7 + Math.max(0,py-3.8)*1.2;
      b.rock(px,py,.27,.33+b.rand()*.36,.43,.44,i%3?0x637e39:0x466e3f,0,b.rand()*5);
      for(let j=0;j<3;j++) b.rock(px+b.rand()*.74-.35,py+b.rand()*.34,.64,.19,.18,.18,
        [0xba3760,0xd74565,0xf28385][j],0,b.rand()*5);
    }
  });
}

function bridge(b, z) {
  const x=canalX(-z);
  for(let i=-8;i<=8;i++) {
    const dx=i*.32, h=.2-.018*dx*dx;
    b.box(x+dx,h-.11,z,.31,.19,2.08,i%3===0?0xaf773a:0x98633a);
    if(i%4===0) {
      for(const sign of [-1,1]) {
        b.cyl(x+dx,h+.29,z+sign*.93,.055,.078,.72,0x6f492f,7);
        if(i<8) b.beam([x+dx,h+.56,z+sign*.93],[x+dx+1.28,.77-.018*(dx+1.28)**2,z+sign*.93],.032,0xcc9f65);
      }
    }
  }
}

export function buildOasis(b) {
  const r=b.rand;
  // Low limewashed garden walls flank the water. The bath is open to the sky.
  for(let k=-48; k<50; k+=.75) {
    const x=canalX(-k);
    for (const sign of [-1,1]) {
      const dx=sign*(1.76+r()*.12);
      b.rock(x+dx,-.131,k,.34+r()*.18,.29+r()*.15,.62, r()>.5?0xba8d5a:0xcda372,0,r()*.64);
      if (r()>.33) b.grass(x+sign*1.6,-.11,k,.34+r()*.46,r()>.5?0x718c38:0x97a541);
    }
  }
  bridge(b, -1.5);
  bridge(b, 27);
  bridge(b, -31);
  for (let k=0;k<12;k++) {
    const z = 41-k*6.5;
    if (Math.abs(z+1.5)>2.3) b.palm(canalX(-z)-2.8-r()*1.6,0,z,6.7+r()*3.9);
  }
  for (const [x,z,h] of [[4.4,16,8.6],[6.4,6.6,8.1],[3.9,-4.8,7.6],[-3.65,14,7.6],
    [-9.3,11,7.2],[10.5,-25,9.8],[-4.45,-11,8.25],[4.6,28.4,9.3]]) b.palm(x,0,z,h);
  for (let k=0;k<70;k++) {
    const sign=r()>.52?1:-1;
    const x=sign*(13+r()*37),z=65-r()*135;
    b.palm(x,b.ground(x,z)-.15,z,5.9+r()*5.7);
  }
  courtyard(b,8.5,11,-1.12);
  courtyard(b,6.45,-12,-1.37);
  courtyard(b,-15,-4,1.4);
  courtyard(b,-16,24,1.9);
  // A single, legible skyline beyond the palms, including a bridge over the track.
  b.group(0,0,-28,0,()=>{
    for (const side of [-1,1]) {
      gateTower(b,side*5.8,0,side<0?10.9:8.6,2.92);
      b.box(side*13.3,2.37,-1.15,11,5.1,1.6,0xc17d4b);
      b.block(side*13.3,-1.15,11,1.6);
      for(let k=0;k<10;k++) b.box(side*(8.4+k*1.09),5,-1.18,.76,.57,1.65,0xdfa566);
    }
    archway(b,0,0,0,8,6.54,1.6,0xd69460);
  });
  // Irrigation wheel at the first bend. The animated spokes sit on the axle.
  for(const x of [-3.18,-1.94]) b.box(x,.63,5,.155,1.26,.18,0x694631);
  b.box(-2.6,1.21,5,1.65,.16,.18,0x70492e);
  b.box(-2.6,.27,5,1.23,.37,.19,0xa35b35);
  b.shadow(-2.6,0,5,1.4,.64,.4);
  b.block(-2.6,5,1.34,.32);
  for (let i=0; i<460; i++) {
    const z = r()*88-44, left=r()>.6;
    const x = left?canalX(-z)-(2.3+r()*8):2.43+r()**1.7*8.4;
    const y=b.ground(x,z);
    b.grass(x,y-.04,z,.16+r()*.51,[0x548441,0x7ca144,0x92a440,0xbdab46][i%4]);
    if (i%4===0) for(let j=0;j<3;j++) {
      const h=.18+r()*.29, dx=r()*.7, dz=r()*.6;
      b.beam([x+dx,y,z+dz],[x+dx-.05,y+h,z+dz],.009,0x6b8837,3);
      b.rock(x+dx-.05,y+h,z+dz,.064,.052,.068,i%3===0?0xffba57:0xffe4a4,0,j);
    }
  }
  // Pitched palm shade at the trailhead.
  for(const sign of [-1,1]) {
    for(let i=0;i<14;i++) {
      const x=sign*(24+r()*63),z=r()*158-77;
      const y=b.ground(x,z);
      b.rock(x,y-2,z,6+r()*12,4+r()*14,8+r()*11,i%2?0xd59665:0xba7151,1,i);
    }
  }
}

function lateen(b,x,z,yaw,k) {
  b.group(x,.02,z,yaw,()=>{
    b.box(0,.18,0,1.43*k,.41*k,4.2*k,0x6a4433);
    for(const sign of [-1,1]) {
      const a=[sign*.72*k,.48*k,1.8*k], c=[sign*.72*k,.48*k,-1.82*k];
      b.quad(a,c,[sign*.45*k,-.1,-2.1*k],[sign*.53*k,-.1,2*k],0x975634);
      b.tri(c,[0,.92*k,-3.16*k],[sign*.45*k,-.1,-2.1*k],0x854333);
      b.beam(a,c,.065*k,0xf3ad5b);
      b.beam(c,[0,.92*k,-3.16*k],.066*k,0xf3ad5b);
    }
    b.cyl(0,2.5*k,-.12*k,.034*k,.09*k,5*k,0x844d33,7);
    b.beam([0,5.63*k,-1.53*k],[0,1.3*k,2.25*k],.045*k,0x884933);
    b.tri([0,5.59*k,-1.46*k],[0,1.3*k,2.25*k],[-.48*k,.93*k,-1.38*k],0xffebbc);
    b.tri([0,4.65*k,-.28*k],[0,1.23*k,-1.53*k],[0,1.18*k,-2.63*k],0xffd992);
    b.block(0,0,1.6*k,4.8*k);
  });
}

export function buildSea(b) {
  const r=b.rand;
  for (const [x,z,scaleFactor] of [[-23,14,1],[33,-23,1.25],[-53,-49,1.58],[20,52,.7],[53,25,1.6]]) {
    const k=scaleFactor;
    b.rock(x,-.75,z,9*k,1.81,7.2*k,0xecc387,1);
    b.block(x,z,13*k,10.4*k);
    for(let j=0; j<5; j++) {
      const u=(r()-.5)*6.8*k,v=(r()-.5)*5*k;
      b.palm(x+u,.47,z+v,(5+r()*3.8)*k);
    }
    for(let j=0; j<24;j++) {
      const a=r()*6.28;
      b.rock(x+Math.cos(a)*7.9*k,-.08,z+Math.sin(a)*6*k,.5+r()*1.8,.45+r()*.96,.6+r()*1.2,
        [0x9e7861,0xe7bf8c,0xbc926e][j%3],0,a);
    }
  }
  for (const v of [[11,6,.82,.98],[-10,-26,-.61,1.43],[16,-52,1.67,.86],[-21,52,-.47,1.24]]) lateen(b,...v);
  // Painted daymark on the reef.
  b.cyl(28,6,-20,1.18,2.32,11.7,0xffecd0,13);
  b.cyl(28,7,-20,1.66,1.98,3.2,0xb74932,13);
  b.cyl(28,11.8,-20,1.81,1.81,.36,0x624840,13);
  b.cyl(28,12.9,-20,.97,1,2.15,0xe6c789,11);
  for(let i=0;i<7;i++) b.cyl(28+Math.sin(i*6.28/7),12.9,-20+Math.cos(i*6.28/7),.045,.045,2.18,0x4e4b47,5);
  b.cyl(28,14.45,-20,0,1.46,1.21,0x9f3e2c,12);
  b.glow(28,12.97,-20,3.74,0xffcc65);
  for(let i=0;i<8;i++) {
    const x=i%2===0? -1:1;
    const z=i<4?94:-62;
    b.box(x*(4+i%2*1.65),.32,z,1.82,.31,9,0x895438);
    b.cyl(x*(4+i%2*1.65),.35,z+(i%4-1.5)*2.32,.099,.13,1.72,0x5d4537,7);
  }
  b.cyl(2,.15,4,.34,.24,.46,0xab4827,10);
  b.cyl(2,.58,4,.062,.092,.7,0xdeb155,8);
  b.cyl(2,.89,4,.17,.17,.3,0xffda8e,9);
  for(let k=0;k<24;k++) {
    const x=(k%2?1:-1)*(58+r()*59),z=-102+211*r();
    b.rock(x,-2,z,8+r()*23,7+r()*19,12+r()*12,0xbd8e78,0,k);
  }
}
