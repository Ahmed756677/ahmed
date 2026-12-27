import { seaStart, seaEnd, spacing, stops, smooth, randomSeed } from './places.js';
const {sin,cos,PI}=Math;
const tau=PI*2;

// Local x runs east. The skiff passes between a broken fringing reef to
// the west and the lower Tihamah shore to the east. Dhow hulls float about
// fixed moorings. These footprints are also read by the collision exporter.
export const anchorages=[[11,6,.82,.98],[-10,-26,-.61,1.43],[16,-52,1.67,.86],[-21,52,-.47,1.24],[4.65,84.6,-1.38,1.26],[-5.82,90.8,1.28,1.28]];
const reefs=[
  // Centre, half-lengths, crest in metres, preferred axis.
  [-23,14,8.85,5.06,.51,-.39],[33,-23,11.41,8.24,1.27,.31],
  [-54,-48,19.7,7.79,.78,.25],[21,52,6.74,3.96,.43,.56],
  [53,25,17.7,9.11,.89,.41],[70,-3,9.81,14,.49,-.71],
  [-72,47,21.8,4.64,.245,.74],[-91,-12,34.8,6.79,.45,1.04],
];

// A narrow pale fringe and a deeper blue channel follow the geometry of the
// reef, rather than a fixed patch on the boat or a screen-space decoration.
export function waterColumn(x,s){
  const z=spacing*stops.sea-s;
  let d=Math.min(s-seaStart,seaEnd-s)*.088;
  for(const [a,b,w,h,,yaw] of reefs){
    const dx=x-a,dz=z-b;
    if(Math.abs(dx)>w+h+13||Math.abs(dz)>w+h+13)continue;
    const u=(dx*cos(yaw)-dz*sin(yaw))/w,v=(dx*sin(yaw)+dz*cos(yaw))/h;
    d=Math.min(d,Math.sqrt(u*u+v*v)-.63);
  }
  // Spur-and-groove reef. A pair of irregular submerged ledges leaves a
  // navigable blue channel between them, with sand pockets inside the lip.
  if(z>-54&&z<24&&Math.abs(x)>3.8){
    const west=x<0;
    const a=west?-x:x;
    const run=west?z:-z-26;
    const edge=(west?8.8:12.9)-run*.14+1.77*sin(run*.217)+.53*cos(run*.63);
    const teeth=.94*sin(.71*run+.37*a)+.72*cos(.81*a-.35*run);
    const width=(west?4.36:3.42)+1.25*cos(.17*run)+.42*teeth;
    const crest=1-smooth(.38,1.36,Math.abs(a-edge+.44*teeth)/width);
    const pocket=smooth(1.04,1.65,teeth);
    const ends=smooth(-52,-31,z)*(1-smooth(13,23,z));
    const reef=ends*crest*smooth(3.8,6.1,a)*(1-.68*pocket);
    d=Math.min(d,1.62-1.58*reef);
  }
  const shelf=.19*sin(x*.152+cos(z*.12))+.068*cos(z*.31+x*.447);
  return smooth(-.08,1.32,d+shelf);
}

function mangrove(b,x,z,k,r){
  const bark=0x644c34;
  const crown=[0x5c6b3a,0x7d824c,0x525e3e,0x637949,0x66724a];
  const foot=[x,.33*k,z];
  for(let a=0;a<6;a++){
    const t=a*2.4+.32*r();
    const u=sin(t)*k,v=cos(t)*k;
    const bend=[x+.54*u,k*(.45+r()*.61),z+.54*v];
    b.beam([x+.41*u,-.28,z+.33*v],foot,.042*k,bark,5,.06*k);
    b.beam(foot,bend,.044*k,bark,5,.023*k);
    b.leafSpray(bend,t,.75*k,.577*k,.49,.11,3,crown[a%5]);
    if(a%2===0){
      const tip=[bend[0]+.32*u,bend[1]+(.16+.21*cos(3*t))*k,bend[2]+.33*v];
      b.leafSpray(tip,t-.38,.437*k,.398*k,-.47,.29,2,crown[(a+1)%5]);
      // Exposed breathing roots at the tidal margin.
      b.beam([x+.96*u,-.09,z+.96*v],[x+.93*u,.20*k,z+.97*v],.019*k,bark,4,.009*k);
    }
    b.leafSpray([bend[0],bend[1]+.094*k,bend[2]],t+1.28,.62*k,.562*k,.27,-.3,2,crown[(a+2)%5]);
  }
}

function bank(b,row,i) {
  const [x,z,w,h,y,yaw]=row;
  const r=randomSeed(7894+i*793);
  const shape=t=>.89+.063*sin(5*t+i)+.089*cos(3*t+i*1.74)+.05*sin(11*t+sin(t*6));
  const bleached=[0xcdb99a,0xd8cbb1,0xcfc0a3,0xe7dabb,0xbbad97];
  b.group(x,0,z,yaw,()=>{
    // The coral is undermined at water level with a broken white lip
    // above it. The inner sand slope is finer and more level than the cut.
    b.patch(0,0,80,12,bleached[i%5],(u,v)=>{
      const t=u*tau,rough=sin(t*25+i)+cos(t*18.1-v*5.26)+cos(t*49)*.55;
      const rim=shape(t)+.022*rough;
      const spread=v<.35?rim*(.99+.105*cos(v*16)):rim*(1-v)/.65;
      const top=y*(.77+.21*sin(t*3.2+i+v*5)*(1-v)+.13*cos(v*8+t*2)*(1-v));
      const rise=(top+.84)*smooth(.03,.45,v)-.84+rough*.051*(1-v);
      const shade=.42+.57*smooth(-.09,.42,rise)+.038*rough;
      return [w*cos(t)*spread,rise,h*sin(t)*spread,shade];
    });
    // Three intersecting width bands leave room for the hull at the
    // shoulders. The middle one is the widest strip of dry reef.
    for(let j=-1;j<=1;j++){
      if(Math.abs(x)<47)b.block(j*w*.551,0,w*(j?.56:.65),h*(j?1.43:1.84));
    }
    for(let j=0;j<(i<5?35:23);j++){
      const a=r()*tau,dist=shape(a)*(.94+r()*.28);
      const u=w*cos(a)*dist,v=h*sin(a)*dist;
      const size=.13+r()**2*.75;
      b.stone(u,-.033,v,size*(1+.54*r()),size*(.117+.36*r()),size,
        [0x8a7663,0xbeab85,0xab967b,0xd5bd98][j%4],0,a);
    }
    if(i===1||i===2||i===4||i===5){
      for(let j=0;j<15;j++){
        const t=(i===2?2.42:i*2)+.105*j,radius=shape(t)*(.65+.42*r());
        mangrove(b,w*cos(t)*radius,h*sin(t)*radius,.98+1.29*r(),r);
      }
    }else if(i===3||i===0){
      for(let j=0;j<19;j++){
        const p=tau*r(),d=r()*.6;
        b.grass(cos(p)*d*w,y*.66,sin(p)*d*h,.154+r()*.31,0x8b8a55);
      }
    }
  });
}

// Whitewashed octagonal pilot light with a working deck, inner lantern,
// narrow iron rail and practical ladder, all visible from the channel.
function daymark(b) {
  const lime=0xe6decc, iron=0x344546, plinth=0x8c755e, lintel=0xbca27f;
  b.group(28,0,-20,.23,()=>{
    b.cyl(0,.77,0,2.98,3.42,1.74,plinth,10);
    b.cyl(0,1.73,0,2.97,3.03,.36,lintel,10);
    for(let f=0;f<4;f++){
      const base=1.89+f*1.89,t=1.93-f*.23;
      b.cyl(0,base+.93,0,t-.23,t,1.891,lime,10);
      b.cyl(0,base+.05,0,t+.042,t+.044,.097,lintel,10);
      for(let j=0;j<5;j++){
        const a=j*tau/5+.31;
        b.group(0,base,0,a,()=>{
          b.box(0,.99,t-.178,.286,.78,.073,iron,.0,-.125);
          b.box(0,.56,t-.063,.43,.091,.24,lintel);
          b.box(0,1.43,t-.194,.39,.105,.21,lime);
          if(j===2||f===3)b.windowPane(0,1,t-.128,.16,.58,0xffdc96);
        });
      }
    }
    for(const sign of [-1,1])b.beam([sign*.19,1.9,2.18],[sign*.19,9.51,1.25],.026,iron);
    for(let j=0;j<25;j++)b.box(0,1.93+j*.303,2.18-j*.037,.424,.032,.037,iron);
    b.cyl(0,9.45,0,1.67,1.06,.39,lime,16);
    b.cyl(0,9.69,0,1.77,1.77,.16,iron,16);
    b.cyl(0,10.56,0,.84,.86,1.56,0x727f77,12);
    for(let j=0;j<16;j++){
      const a=j*tau/16, c=(j+1)*tau/16;
      b.cyl(sin(a)*1.68,10.21,cos(a)*1.68,.021,.024,.91,iron,5);
      for(const h of [10.2,10.65])b.beam([sin(a)*1.68,h,cos(a)*1.68],[sin(c)*1.68,h,cos(c)*1.68],.021,iron,5);
      if(j%2===0)b.cyl(sin(a)*.86,10.56,cos(a)*.86,.046,.05,1.62,iron,6);
    }
    b.cyl(0,11.59,0,.44,1.16,.51,iron,16);
    b.cyl(0,12.12,0,.057,.097,.8,iron,8);
    b.glow(-.61,10.77,.61,3.11,0xffd080);
    b.block(0,0,5.7,5.7);
  });
}

// Small coral-stone compounds beside the landing. Masonry runs below the
// slope and each inhabited roof has a low parapet, shade and scuppers.
function house(b,x,z,yaw,w,h,d,paint,shop) {
  const y=b.ground(x,z);
  const frame=0xe6d6b5,wood=0x674a33,shutter=shop?0x355052:0x596155;
  const front=d*.5;
  b.group(x,y,z,yaw,()=>{
    b.block(0,0,w,d);
    b.box(0,h*.5-1,0,w,h+2,d,paint);
    b.box(0,h-.19,0,w+.24,.157,d+.23,frame);
    b.box(0,h+.17,front-.119,w,.51,.24,paint);
    b.box(0,h+.17,-front+.119,w,.51,.24,paint);
    for(const sign of [-1,1]){
      b.box(sign*(w*.5-.13),h+.17,0,.27,.51,d-.43,paint);
      const center=sign*w*.292;
      b.box(center,h-.11,front+.37,.116,.091,1.06,wood);
      b.box(center,h-1.22,front+.027,1.17,1.39,.05,0x302c26);
      b.box(center,h-1.22,front+.081,1.03,1.27,.07,shutter);
      b.windowPane(center,h-1.21,front+.137,.92,1.21,0xffcf7a);
      for(let j=0;j<7;j++)b.box(center,h-1.79+.186*j,front+.142,.962,.067,.106,shutter,0,.32);
      b.box(center,h-1.22,front+.157,.059,1.33,.058,wood);
      for(const side of [-1,1])b.box(center+.574*side,h-1.22,front+.116,.116,1.54,.186,frame);
      b.box(center,h-.477,front+.23,1.52,.115,.51,frame);
      b.box(center,h-1.97,front+.161,1.38,.091,.38,frame);
      for(let j=0;j<3;j++){
        const x=sign*(w*.5+.056),z=(j-1)*d*.32;
        b.box(x,h-1.17,z,.119,1.055,.66,wood);
        for(let a=0;a<4;a++)b.box(x+sign*.073,h-1.58+a*.259,z,.11,.129,.63,shutter);
      }
    }
    b.box(0,.764,front+.023,1.42,2.88,.092,wood);
    for(let j=-3;j<=3;j++)b.box(j*.173,.703,front+.115,.166,2.591,.054,shutter);
    for(const sign of [-1,1])b.box(sign*.756,.86,front+.129,.145,2.87,.243,frame);
    b.box(0,2.26,front+.123,1.69,.17,.226,frame);
    b.nightLamp(.97,2,front+.38,1.87);
    if(shop) {
      b.box(0,h+.673,-.66,w*.61,1.42,2.94,paint);
      b.box(0,h+1.39,-.66,w*.63,.158,3.13,frame);
      b.box(-.21,h+.64,.839,1.06,1.11,.13,wood);
      // Woven shade tied between the shop lintel and two posts.
      for(const side of [-1,1]){
        b.cyl(side*w*.382,.84,front+1.93,.049,.09,3.74,wood,7);
        b.beam([side*w*.374,2.7,front],[side*w*.382,2.51,front+2.17],.066,wood);
      }
      for(let f=0;f<6;f++)b.patch(0,front+1,6,5,f%2?0xdac7a0:0x8e6653,(u,v)=>{
        const t=(f+u)/6;
        return [(t-.5)*w*.75,2.76-v*.231-.256*sin(PI*t)-.12*sin(v*PI)-.02*sin(PI*u),front+v*2.14,.84+.16*u];
      });
      b.block(0,front+1.85,w*.79,.47);
    }
  });
}

function fishery(b,x,z,angle){
  b.group(x,b.ground(x,z),z,angle,()=>{
    b.block(0,0,3.9,1.18);
    for(let j=-1;j<=1;j++){
      const foot=[j*1.75,-1,0],pole=[j*1.75,2.18-.11*j,0];
      b.beam(foot,pole,.058,0x70513b);
    }
    // Drying nets fall unevenly between the posts.
    const mesh=(s,t)=>[3.48*(s-.5),1.98-.32*Math.abs(sin(tau*s))-1.59*t+.086*cos(5*s),
      .041+.14*sin(13*s+t*2)+t*.17];
    for(let i=0;i<27;i++)for(let j=0;j<5;j++)
      b.beam(mesh(i/26,j/5),mesh(i/26,(j+1)/5),.008,0x564a3e,3);
    for(let j=0;j<=11;j++)for(let i=0;i<14;i++)
      b.beam(mesh(i/14,j/11),mesh((i+1)/14,j/11),.007,0x77634e,3);
    for(let i=0;i<8;i++) {
      const [x,y,z]=mesh(i/7,0);
      b.cyl(x,y,z,.05,.053,.118,i%2?0xc48653:0xe8c596,6);
    }
    for(let i=0;i<4;i++) {
      const x=1.37-i*.89;
      b.box(x,.18,.46,.76,.42,.62,0x714932);
      for(let j=0;j<3;j++)b.box(x,.06+j*.147,.79,.75,.104,.05,0x9b7348);
    }
  });
}

function shoreVillage(b) {
  const r=randomSeed(6843);
  for(const [x,z,yaw,w,h,d,c,awning] of [
    [8.4,-73.3,-.27,6.15,3.43,5.83,0xe3d2b1,true],
    [16.1,-75.9,-.18,8.2,4.05,6.53,0xba9e81,false],
    [21.3,-72.7,-.27,5.25,3.18,4.36,0xd7cdbc,true],
    [28.3,-70.4,-.54,6.22,3.11,5.29,0xd2af7f,false],
    [-12.5,-75.4,.34,8.16,4.18,6.13,0xcbb898,true],
    [-19.91,-78,.29,6.66,3.49,6.27,0xd2b595,false],
    [-25.34,-74.8,.28,4.36,3.6,5.27,0xe4d5ba,false],
    [-31.4,-71.8,.24,6.79,3.27,5.46,0xd2b697,true],
    [-7.6,-85.61,.17,5.96,4.17,5.82,0xc9b391,false],
    [12.3,-83.12,-.16,6.67,3.76,5.37,0xcbb397,false],
    [24.31,95.02,2.61,7.41,3.62,5.42,0xcda982,true],
    [-23.91,96.42,3.12,6.37,3.43,5.87,0xc9ac8a,false],
  ])house(b,x,z,yaw,w,h,d,c,awning);
  fishery(b,-9.46,-66,.04);
  fishery(b,15.84,-66.7,-.14);
  for(const [x,z] of [[6,-66.6],[-6.4,-66.72],[-17.5,-67],[-22,-70],[-29,-67.08],
    [11,-67.62],[26.3,-66.94],[29.52,-65.81],[34.9,-67.28],[24.23,-79],[-14.52,-84.1]]){
    b.palm(x,b.ground(x,z)-.201,z,5.63+3.56*r());
  }
  for(let j=0;j<167;j++){
    const side=j%2?-1:1, x=side*(5.89+58*r()),z=-63.43-1.7*r();
    const k=.145+r()**2*.66;
    b.stone(x,-.114,z,k,.16+k*.54,k*.9,j%2?0x906d55:0xc7ad88,0,r()*tau);
  }
  // The western side opens onto the Red Sea. Scatter a narrow low stand
  // where the eastward terrain samples meet the water along the mainland.
  for(let j=0;j<62;j++){
    const z=-57+147*r();
    for(let x=56;x<160;x+=2){
      if(b.ground(x,z)>-.19){mangrove(b,x-1,z,.85+r()*1.9,r);break;}
    }
  }
}

// Seven-metre marine-stone drum inspired by Al Qunfudhah's historic mill.
// A low sill, rough coral courses and a broken lip catch grazing sunlight.
function mill(b,x,y,z) {
  const r=randomSeed(3637);
  b.group(x,y,z,.51,()=>{
    b.cyl(0,.11,0,3.68,3.95,.35,0x87735c,36);
    b.cyl(0,3.52,0,3.35,3.45,6.75,0x806c57,40);
    const stone=[0xac9272,0xbea487,0xc1a787,0x9c8066,0xb89b76,0xc7b194];
    for(let row=0;row<16;row++){
      const n=22+Math.floor(5*r()),a=r()*tau;
      const radius=3.485-row*.006;
      for(let j=0;j<n;j++){
        const t=a+tau*j/n;
        const h=.405+(row===15?.145:.016)*r();
        b.box(sin(t)*radius,.287+h*.5+row*.418,cos(t)*radius,
          2*radius*Math.tan(PI/n)-.018,h,.224+.12*r(),stone[Math.floor(6*r())],t,0,.055*r()-.024);
      }
    }
    for(let j=0;j<6;j++)b.group(0,0,0,j*tau/6,()=>{
      b.box(0,5.31,3.54,.52,.98,.11,0x372e24);
      b.box(0,5.836,3.528,.82,.129,.25,0xd3bfa0);
      if(j!==0)return;
      b.box(0,1.307,3.617,1.46,2.34,.101,0x2c251e);
      for(let k=-3;k<=3;k++)b.box(k*.167,1.29,3.68,.162,2.25,.061,0x67442a);
      for(const a of [-1,1]){
        b.box(.77*a,1.38,3.611,.209,2.32,.326,0xd6b787);
        b.box(0,1.4+.66*a,3.736,1.28,.132,.076,0x433126);
      }
      b.box(0,2.58,3.658,1.92,.228,.327,0xcdba91);
      b.box(0,.084,3.85,1.74,.21,.83,0xa38b6f);
    });
  });
}

// Gypsum-framed openings, high fanlights and a perforated roof screen
// above a coral-stone merchant's house, after the Farasan waterfront.
function coralHall(b,x,y,z) {
  const lime=0xf0dfbe,plaster=0xd3b88f,shutter=0x375c59,deep=0x2e302a;
  b.group(x,y,z,.54,()=>{
    b.box(0,2.83,0,9.75,6.07,6.19,plaster);
    b.box(0,.28,0,9.95,.64,6.36,0x98785c);
    b.box(0,5.62,0,10.04,.17,6.48,lime);
    b.box(0,5.81,0,9.91,.117,6.32,0xad8761);
    for(const side of [-1,1]){
      b.box(4.76*side,6.13,0,.219,.76,6.13,plaster);
      b.box(0,6.49,2.963*side,9.86,.114,.33,lime);
      for(let i=-10;i<=10;i++)b.box(i*.474,6.161,2.972*side,.257,.564,.226,plaster);
    }
    const arch=(cx,sill,half,top,panels)=>{
      b.group(cx,0,0,0,()=>{
        const h=top-sill;
        b.box(0,sill+h*.5,.026,2*half,h,.087,deep);
        for(const sign of [-1,1]){
          b.box((half+.078)*sign,sill+h*.5,.112,.155,h+.15,.224,lime);
          b.box(sign*half*.47,sill+h*.48,.095,half*.873,h*.942,.082,shutter);
        }
        for(let j=0;j<panels;j++)b.box(0,sill+.194+j*(h-.34)/(panels-1),.166,
          half*1.91,.092,.089,0x577971,0,.18);
        b.box(0,sill+.5*h,.18,.092,h,.08,shutter);
        b.box(0,sill,.189,2*half+.49,.112,.48,lime);
        b.box(0,top,.142,2*half+.46,.145,.31,lime);
        b.windowPane(0,sill+.52*h,.141,1.63*half,h*.83,0xffbc70);
        const fan=(angle,r,d)=>[r*cos(angle),top+r*1.21*sin(angle),d];
        for(let i=0;i<10;i++){
          const a=i*PI/10,c=(i+1)*PI/10;
          b.tri([0,top,.062],fan(a,half,.062),fan(c,half,.062),deep);
          b.quad(fan(a,half,.192),fan(a,half+.161,.192),fan(c,half+.161,.192),fan(c,half,.192),lime);
          if(i>0&&i%2===0)b.beam([0,top,.14],fan(a,half,.14),.036,lime,4);
        }
      });
    };
    b.group(0,0,3.095,0,()=>{
      for(const x of [-3.72,-2.04,0,2.04,3.72]){
        arch(x,x?.89:.11,x?.52:.82,x?3.1:3.27,8);
        b.box(x,4.704,.063,.684,.64,.117,deep,0,0,PI/4);
        b.box(x,4.704,.154,.5,.491,.149,lime,0,0,PI/4);
        b.box(x,4.704,.229,.262,.27,.068,shutter,0,0,PI/4);
      }
      b.nightLamp(1.26,2.62,.38,2.52);
    });
    b.group(4.875,0,0,PI/2,()=>{
      for(const x of [-1.86,0,1.86])arch(x,1.04,.594,3.44,7);
    });
  });
}

// Keel on timber stocks with the upper strakes still off. Exposed knees
// run up through the gunwale at the bow and along the shaded work side.
function slipway(b,x,y,z) {
  const timber=0x62351f,oak=0xb58150,rope=0x917352;
  b.group(x,y,z,.31,()=>{
    const hull=(u,v,side)=>{
      const t=2*u-1;
      const beam=1.66*sin(PI*u)**.73*(.124+.876*sin(v*1.37))*(1-.19*t);
      return [t*(4.76+.93*v),.29+(.67+.126*t)*t*t+(1.42+.41*t**4)*v,side*beam];
    };
    for(const sign of [-1,1]){
      for(let j=0;j<5;j++){
        b.patch(0,0,24,3,[0x582e21,0x794229,0x9b6540,0x88502f,0xbe8758][j],(u,v)=>{
          const p=hull(sign===1?u:1-u,.17*(j+.943*v),sign);
          return [...p,.74+.23*v+.074*sin(15*u+j)];
        });
      }
      for(let i=1;i<16;i++){
        const u=i/16,a=hull(u,0,sign),m=hull(u,.39,sign),end=hull(u,1.05,sign);
        b.beam(a,m,.079,timber,5);
        b.beam(m,end,.071,oak,5);
        if(i%4===0){
          b.beam([m[0],0,1.95*sign],m,.107,timber,5);
          if(sign===1)b.box(m[0],.115,0,.35,.288,4.26,timber);
        }
      }
    }
    for(const u of [0,1])b.beam(hull(u,0,1),hull(u,1.24,1),.139,oak,7,.097);
    b.beam([0,0,-.27],[.83,9.25,-.27],.141,timber,8,.071);
    b.beam([-4.23,4.05,-.25],[3.19,7.28,-.25],.09,oak,7,.055);
    for(const tip of [[-4.23,4.05,-.25],[3.19,7.28,-.25],[-5.14,.02,-2.18],[5.14,.02,-2.21]])
      b.beam([.78,9.13,-.27],tip,.031,rope,4);
    // A small piece of furled canvas on the yard.
    b.patch(0,0,18,4,0xceb891,(u,v)=>[
      -4.07+6.59*u,4.14+2.879*u-(.169+.12*sin(5*u*PI)**2)*(1-v),
      -.216+.14*sin(PI*v),.69+.2*v+.097*cos(32*u)]);
    for(let j=0;j<4;j++){
      const x=j*1.04-2.8;
      b.box(x,.252,2.63,.924,.534,.764,timber);
      for(let i=0;i<3;i++)b.box(x,.083+.189*i,3.03,.937,.135,.051,oak);
    }
  });
}

function boatyard(b){
  // Behind the western outcrop and outside the boating envelope. The
  // slipway drops one step down to the foreshore, clear of the main route.
  const y=Math.max(.981,b.ground(-45,-64)+.23);
  const deck=(x,z,w,d,h)=>{
    b.box(x,(h-1.21)*.5,z,w,h+1.21,d,0x896f56);
    b.box(x,h-.127,z,w+.12,.255,d+.14,0xcdb28b);
    for(let j=0;j<Math.floor(w/1.23);j++){
      const u=(j+.5)*1.23-w*.5;
      b.box(x+u,h-.498,z+d*.5,1.205,.478,.13,j%3?0xa98e70:0xbca17d);
    }
  };
  deck(-52.91,-58.53,23.42,20.79,y);
  deck(-49.57,-45.71,14.48,5.11,y-.119);
  mill(b,-45.64,y,-64.16);
  coralHall(b,-56.71,y,-56.84);
  slipway(b,-49.52,y,-47.13);
  const r=randomSeed(56936);
  for(let j=0;j<28;j++){
    const t=j/27;
    const x=t<.66?-42.26:-42.26-(t-.66)*42;
    const z=t<.66?-43.08-(.66-t)*7.8:-43.12;
    const k=.32+.74*r();
    b.stone(x,.041,z,k,.31*k,k*.81,j%3?0x9b8368:0xc5ac86,0,t*9);
  }
  for(let j=0;j<=5;j++){
    const x=-55.16+2.407*j;
    const top=1.23+.415*r();
    b.cyl(x,.5*(top-.59),-42.78,.08,.124,top+.59,0x523521,8);
    for(let k=0;k<3;k++)b.cyl(x,top-.09-.061*k,-42.78,.111,.111,.057,0xb38c64,7);
  }
}

// Basalt-coloured benches at either end of the sun-bleached beach. Heights
// follow the terrain all the way inland. Each drainage cut crosses the beds.
function coastalBluffs(b){
  for(const [x,z,w,d,h,tint] of [
    [-83,-84,27,14,6.4,0x8e7560],[-59,-93,21,12,4.21,0xb69571],
    [54,-87,19,12,5.1,0x9e816a],[78,-96,22,17,6.73,0x86705e]
  ]){
    b.relief(x,z,56,14,tint,(u,v)=>{
      const t=2*u-1,along=t*w;
      const level=sin(PI*v)**.77;
      const joint=sin(.53*along+.63*v+x)+.41*cos(1.63*along+v);
      const cut=Math.max(0,joint)**3*.119;
      const layer=v*34+cos(along*.37)+.08*along;
      const px=x+along+.23*sin(3*v+x);
      const pz=z+d*(1-2*v)+2.2*sin(.275*along+x)+.54*cos(layer)-cut*4;
      const shape=(1-t*t)**.54*(.85+.16*sin(along*.48+x)+.117*cos(.183*along)-cut);
      const py=b.ground(px,pz)-.675+level*shape*(h+.284*sin(layer));
      return [px,py,pz,.73+.17*level+.124*cos(layer+.83)-.65*cut+.05*joint];
    });
  }
}

export function buildSea(b) {
  reefs.forEach((reef,i)=>bank(b,reef,i));
  for(const [x,z,yaw,k] of anchorages)b.block(x,z,1.6*k,4.8*k,yaw);
  daymark(b);
  for(const [z,sign] of [[100,-1],[-64,1]])for(const side of [-1,1]) {
    const x=side*3.89;
    b.block(x,z+sign*3.4,1.89,9.25);
    for(let i=-3;i<23;i++) {
      b.box(x,.274,z+sign*i*.345,1.89,.16,.338,i%3?0x845236:0x975e3e,0,.007*Math.sin(i));
      for(const edge of [-.66,.66])b.cyl(x+edge,.36,z+sign*i*.345,.023,.023,.014,0x43382f,6);
    }
    for(let i=0;i<4;i++)for(const offset of [-.79,.79]) {
      const post=x+offset,t=z+sign*(i*2.4+.2);
      b.cyl(post,.27,t,.087,.115,1.59,0x513428,12);
      for(const h of [.67,.701,.732])b.cyl(post,h,t,.105,.105,.026,0xbc905d,12);
      if(i<3)b.beam([post,.91,t],[post,.91,t+sign*2.4],.034,0xad885b,7);
      if(i===0||i===3){
        b.cyl(post,1.19,t,.078,.087,.233,0xffcd80,8);
        b.cyl(post,1.337,t,.039,.143,.07,0x573728,8);
        b.nightLamp(post,1.19,t,1.97);
      }
    }
  }
  b.cyl(2,.15,4,.34,.24,.46,0xab4827,10);
  b.cyl(2,.58,4,.062,.092,.7,0xdeb155,8);
  b.cyl(2,.89,4,.17,.17,.3,0xffda8e,9);
  shoreVillage(b);
  boatyard(b);
  coastalBluffs(b);
}
