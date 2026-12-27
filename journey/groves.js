import { randomSeed } from './places.js';

const { sin, cos, PI } = Math;
const spiral = PI * (3 - Math.sqrt(5));
const greens = [0x969a52,0x71864a,0x849455,0x596e3e,0x546d45,0x89964e];

// The right half of the leaf atlas has four long pinnae patterns. A frond
// always runs left to right in the image, from an exposed petiole to the tip.
// Two shades meet along each folded leaf, with little gaps between neighbours.
function paintFrond(g,kind,r) {
  const old=kind===3;
  const count=[61,68,57,51][kind];
  for(const side of [-1,1]) {
    const lag=r()*.8;
    for(let i=count-1;i>=0;i--) {
      if(r()<(old?.15:.025))continue;
      const t=Math.min(.999,(i+lag+.45*r())/count);
      const x=100+872*t;
      const size=sin(PI*t)**.65;
      const split=.5+.5*sin(i*2.689+kind*14.7+side*3.61);
      const length=(12+size*197)*(1-.46*t**4)*(.66+.39*r())*(1-.24*split**6);
      const ahead=Math.min(1014-x,(.34+.43*r()+.64*t)*length+32);
      const base=256-side*3;
      const tip=256+side*length;
      const width=(.72+.28*size)*(4.44+5.25*r());
      const bow=side*(.17+.34*r()+.082*sin(i*.56))*length;
      const mid=x+ahead*(.12+.45*r());
      const light=152+79*r()+18*size;
      for(const half of [-1,1]) {
        const value=Math.round(light+half*14);
        g.fillStyle='rgb('+value+','+value+','+value+')';
        g.beginPath();
        g.moveTo(x,base);
        g.quadraticCurveTo(mid,256+bow,x+ahead,tip);
        g.quadraticCurveTo(mid+width*half*1.65,256+bow,x+width*half*.77,base);
        g.closePath();
        g.fill();
      }
      if(split>.85) {
        // A few parted blades cast a fine second edge near their tips.
        g.strokeStyle=old?'rgba(182,149,97,.86)':'rgba(184,185,147,.87)';
        g.lineWidth=1.63;
        g.beginPath();
        g.moveTo(x,base);
        g.quadraticCurveTo(mid-width*1.42,256+bow,x+ahead-11,tip-side*12);
        g.stroke();
      }
      if(old || r()<.19) {
        g.strokeStyle='rgba(221,198,122,.47)';
        g.lineWidth=1.7;
        g.beginPath();
        g.moveTo(x+ahead,tip);
        g.lineTo(x+ahead*.89+1,tip+(256+bow-tip)*.19);
        g.stroke();
      }
    }
  }
  g.fillStyle='#dccb92';
  g.beginPath();
  g.moveTo(4,242);g.lineTo(1019,256);g.lineTo(4,270);g.closePath();g.fill();
  g.fillStyle='#fff4df';
  g.beginPath();
  g.moveTo(5,250);g.lineTo(1019,256);g.lineTo(5,257);g.closePath();g.fill();
}

function paintGrass(g,kind,r) {
  const reed=kind===1, seeds=kind===2;
  const count=[82,32,58,55][kind];
  for(let j=0;j<count;j++) {
    const x=256+(r()-.5)*(reed?182:353);
    const spread=2*r()-1;
    const shift=spread*(reed?163:237);
    const arc=(reed?235:162)+(reed?243:284)*r()-61*Math.abs(spread);
    const tipX=Math.max(7,Math.min(505,x+shift));
    const tipY=Math.max(8,Math.min(473,508-arc+spread*spread*(reed?77:139)));
    const w=(reed?8:3.7)*(.65+r());
    const rise=tipY-(reed?38:118)*Math.abs(spread);
    const light=Math.round(172+78*r()+9*j/count);
    const middle=x+shift*(.08+.34*r());
    for(const half of [-1,1]) {
      const value=light+half*11;
      g.fillStyle='rgb('+value+','+value+','+value+')';
      g.beginPath();
      g.moveTo(x,509);
      g.quadraticCurveTo(middle,rise,tipX,tipY);
      g.quadraticCurveTo(middle+half*w,rise,x+half*w*.84,509);
      g.closePath();
      g.fill();
    }
    if(seeds && j%8===0) {
      g.fillStyle='#ffe29c';
      for(let i=0;i<9;i++) {
        const angle=(i%2?.53:-.53)+spread*.23;
        g.beginPath();
        g.ellipse(tipX-16*spread+i*spread*2,tipY+22-i*4,2.2,7,angle,0,2*PI);
        g.fill();
      }
    }
    if(kind===3) {
      for(let i=0;i<6;i++){
        const t=(i+.4)/6;
        const px=x*(1-t)**2+2*t*(1-t)*middle+t*t*tipX;
        const py=509*(1-t)**2+2*t*(1-t)*rise+t*t*tipY;
        const side=i%2?1:-1;
        const value=Math.round(181+63*r());
        g.fillStyle='rgb('+value+','+value+','+value+')';
        g.beginPath();
        g.ellipse(px+side*11,py-12,19,7.2,-side*.94+spread*.53,0,2*PI);
        g.fill();
      }
    }
  }
}

// Shape the silhouette of a small branching shoot, not the whole crown.
// Leave sky between the forks: at a distance a uniformly scattered set of
// leaves turns into a single opaque oval in the lower mip levels.
export function paintShoots(g,kind,r) {
  const conifer=kind===0,bloom=kind===1,thorn=kind===2;
  const count=[19,14,18,17][kind];
  const shade=(v,cool=0)=>{
    const a=Math.min(254,Math.round(v));
    return 'rgb('+a+','+(a-cool)+','+(a+cool)+')';
  };
  const petal=(x,y,a,w,h,light)=>{
    g.fillStyle=shade(light,bloom?8:0);
    g.beginPath();g.ellipse(x,y,w,h,a,0,PI*2);g.fill();
  };
  g.save();
  g.beginPath();g.rect(-250,-250,500,500);g.clip();
  g.lineCap='round';
  for(let i=0;i<count;i++){
    const angle=i*spiral+.51*r(),distance=106+112*r();
    const dx=cos(angle),dy=sin(angle),curl=(r()-.5)*54;
    const x=dx*distance,y=dy*distance;
    const ax=x*.46-dy*curl,ay=y*.46+dx*curl;
    g.strokeStyle=shade(128+43*r());g.lineWidth=3.2+r()*2.2;
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(ax,ay,x,y);g.stroke();
    const n=conifer?13:bloom?7:10;
    const light=177+41*r();
    for(let j=0;j<n;j++){
      const t=.097+.895*(j+r()*.56)/n, u=1-t;
      const mx=2*t*u*ax+x*t*t,my=2*t*u*ay+y*t*t;
      const side=j%2?-1:1;
      const a=angle+side*(.33+1.12*r());
      const reach=(23+r()*39)*(1.21-t*.48);
      const ex=cos(a)*reach,ey=sin(a)*reach;
      const v=light+48*t-32*r();
      g.strokeStyle=shade(v-26);g.lineWidth=conifer?4.2:thorn?2.8:3.5;
      g.beginPath();g.moveTo(mx,my);g.lineTo(mx+ex,my+ey);g.stroke();
      const size=bloom?5.4+4*r():conifer?6+4*r():thorn?6.8+3.6*r():10+4*r();
      const leaves=conifer?10:bloom?12:9;
      for(let k=0;k<leaves;k++){
        const f=(k+.81)/leaves;
        const across=(k%2?-1:1)*(bloom?6+9*r():5+6*r());
        const yaw=a+Math.sign(across)*(.22+.68*r());
        const l=size*(.72+.66*r())*(1.22-.25*f);
        const px=mx+ex*f-sin(a)*across,py=my+ey*f+cos(a)*across;
        petal(px,py,yaw,l*(conifer?1.44:1),l*(bloom?.77:conifer?.33:thorn?.5:.6),v+22*r()-13);
        if(bloom&&k%3===0){
          petal(px+cos(yaw)*l*.58,py+sin(yaw)*l*.58,yaw,l*.55,l*.61,v-52);
          petal(px-l*.18,py-l*.26,yaw,l*.34,l*.64,v+37);
        }
      }
    }
  }
  g.restore();
}

export function paintGarden(g) {
  const r=randomSeed(979817);
  for(let k=0;k<4;k++) {
    g.save();
    g.translate(1024,512*k);
    paintFrond(g,k,r);
    g.restore();
    g.save();
    g.translate((k%2)*512,1024+Math.floor(k/2)*512);
    g.beginPath();
    g.rect(3,3,506,506);
    g.clip();
    paintGrass(g,k,r);
    g.restore();
  }
}

// Crossing, bowed groups of rushes. The upper blades lean out of the
// clump. Shorter overlapping strips are anchored inside it, in deeper shade.
export function tuft(b,x,y,z,h,tint,kind=0,r=b.rand) {
  const count=4+Math.floor(r()*3), start=r()*2*PI;
  for(let j=0;j<count;j++) {
    const a=start+j*spiral, dx=sin(a),dz=cos(a);
    const wide=h*(kind===1?.39:.81)*(.78+.91*r());
    const shift=h*(.12+.47*r());
    const high=h*(.58+.69*r());
    const tone=.96+.85*r();
    // Preserve the placement stream for neighbouring landmarks at every LOD.
    if(j>2 || !b.materials.foliage)continue;
    const k=kind===0 && j===1 && start<3.2 ? 3 : kind;
    b.patch(x,z,2,1,tint,(s,t)=>{
      const cross=2*s-1;
      const side=cross*wide*(.69+.31*t);
      const out=shift*(t-.29)+Math.abs(cross)*h*.36;
      const lift=high*t*(1-.27*cross*cross+.16*cross*sin(a));
      return [x+side*dx+out*dz,y+lift,z+side*dz-out*dx,
        tone*(.33+1.32*t),(.001+s*.998+k%2)*.25,(.001+t*.998+1-Math.floor(k/2))*.25];
    },true);
  }
}

// Small folded sedges at the canal edge need a silhouette when the camera
// looks straight down. Each blade rises from a dark keel and curls outward.
export function sedge(b,x,y,z,h,r) {
  const a=r()*2*PI;
  for(let i=0;i<7;i++){
    const f=a+i*spiral, dx=sin(f), dz=cos(f);
    const length=h*(.68+.44*r()), spread=(.96-.092*i)*length;
    const width=h*(.021+.034*r());
    const tint=[0x758635,0x909835,0x627932,0x81933e][i%4];
    b.patch(x,z,2,3,tint,(u,v)=>{
      const side=2*u-1, w=side*width*(1-v*v), out=spread*v**1.34;
      const tip=length*v*(1.08-.24*v)-spread*.53*v**4;
      return [x+dx*out+dz*w,y+tip+Math.abs(w)*.56,z+dz*out-dx*w,
        (.28+v*1.17)*(1+.26*side)];
    });
  }
  if(r()<.44){
    const p=t=>[x+h*t*.23*sin(a),y+h*t,z+h*t*.23*cos(a)];
    b.beam(p(0),p(1.14),h*.009,0x9d9f53,4);
    b.beam(p(1.13),p(1.29),h*.028,0xad8444,5,h*.009);
  }
}

// A fibrous core with overlapping, cut petiole stubs. The scars follow a
// spiral around the curved trunk. Weathering wears away more of the old bases.
export function dateTrunk(b,center,radius,height,detail,orientation,r) {
  const base=center(0);
  const older=b.index===0 && detail===2;
  const girth=t=>radius*(.91+(older?.48:.21)*Math.exp(-17*t)+.20*t**8
    +.026*sin(t*19+orientation)+.016*sin(7*t+orientation*2));
  const at=(t,a,raised)=>{
    const [x,y,z]=center(t);
    const w=girth(t)*(1+.029*sin(a*5+t*9)+.02*cos(a*7-t*4))+raised;
    return [x+sin(a)*w,y,z+cos(a)*w];
  };
  const sides=[7,9,14][detail], bands=Math.round(height*[1.2,1.8,3.5][detail]);
  b.patch(base[0],base[2],sides,bands,detail?0x9b7b5c:0xb18d67,(s,t)=>{
    const a=orientation+2*PI*s;
    // The low-detail band can undulate above the ground on one side.
    // Extend the bottom ring into the soil without changing the crown.
    const line=t+.19/bands*sin(3*a+t*11)-(t===0&&b.index===0?.18/height:0);
    return [...at(line,a,radius*.053*sin(t*bands*4.6+a*3)),
      .76+.42*r()+.18*cos(t*bands*5.4+a*1.2)];
  });
  if(!detail)return;
  if(older) {
    // The old root collar is darker where the irrigation reaches it. Fine
    // exposed roots flare into the soil in the spaces between old leaf bases.
    for(let j=0;j<31;j++) {
      const a=j*spiral+orientation;
      const start=at((.068+.025*sin(j*7.69))*radius*20/height,a,-radius*.094);
      const hip=at(radius*.41/height,a-.14,radius*.168);
      const end=at(-.092/height,a+.31*sin(j),radius*(.32+.84*sin(a*23)**2));
      b.beam(start,hip,radius*.091,0x70492b,4,radius*.074);
      b.beam(hip,end,radius*.074,j%3?0x825939:0x6d4a33,4,radius*.027);
    }
  }
  const count=Math.round(height*(detail===2?17:9));
  const bark=[0xceaa73,0xc29a73,0x96724f,0xcfab7f,0xd1b697,0xb28a64];
  for(let i=0;i<count;i++) {
    const t=(i+r())/count;
    const a=orientation+i*spiral+(r()-.5)*.20;
    const span=(.39+.35*r())*(detail===2?1:1.17);
    const length=(.96+.91*r())*radius/height;
    const weathering=older?.55+.45*Math.sqrt(t)+.11*sin(3*a+t*17):1;
    const heightGain=radius*(.16+.27*r()+.51*t**7)*weathering;
    const tilt=(r()-.5)*.88, chip=r()-.5;
    const shade=bark[Math.floor(r()*bark.length)];
    const segments=detail+1;
    b.patch(base[0],base[2],segments,segments,shade,(u,v)=>{
      const x=2*u-1, edge=Math.abs(x);
      const top=v===1;
      const level=top?.91:v*(detail===2?1.38:1.83);
      const lift=level-.47+.12*edge+tilt*x*.52+chip*.21*cos(5*x)+.12*(r()-.5);
      const y=t+length*lift;
      const out=top?-.28*radius:(level-.23)*heightGain*(1.33-edge*.65)-.08*radius*edge;
      const theta=a+(x*span*(.22+.8*level)+tilt*level);
      const light=(top?1.59:(.28+.95*level+.28*r())*(1-.29*edge))*(older?.71+.35*Math.sqrt(t):1);
      return [...at(y,theta,out),light];
    });
    if(detail===2 && i%3===0) {
      const y=t+.29*length;
      const root=at(y,a,heightGain*.93),edge=at(y+.04*length,a+.083,heightGain*.94);
      const tip=at(y-(.24+.71*r())*length,a+.13*r(),heightGain*1.18);
      b.tri(root,edge,tip,i%2?0xc89b69:0x977554);
      if(older){
        for(let j=0;j<4;j++){
          const side=a-.32+j*.18;
          const p=at(y,side,heightGain*.9);
          const q=at(y+.016*length,side+.033,heightGain*.91);
          const drop=.27+.58*sin(38*side)**2;
          const tail=at(y-drop*length,side+.21*sin(a+j),heightGain*(.92+.28*drop));
          b.tri(p,q,tail,j%2?0x92603c:0xb9915f);
        }
      }
    }
  }
}

// Each frond is a curved, twisted surface. Bent sides follow the evolving
// tangent of the central rib. Its end droops as the leaf ages, with a skirt
// of spent leaves beneath the much steeper young heart of the palm.
export function dateFrond(b,crown,h,age,angle,reach,bow,tint,detail,habit,r,dry) {
  const dx=sin(angle), dz=cos(angle);
  const spread=.225+.24*sin(age*PI)-.105*age**5+.095*reach;
  // Keep the silhouette consistent within one crown but let adjacent trees
  // vary from compact upright spears to broad, heavy outer skirts.
  const oasis=b.index===0,young=oasis&&h<5;
  const posture=oasis?sin(crown[0]*2.41-crown[2]*.72+habit*3.1):0;
  const exposure=oasis?cos(angle-.55+habit*2):0;
  const length=h*(dry?.115+reach*.123:spread)*(.91+.19*habit)
    *(1-.119*posture+.079*exposure);
  // The lowest inward leaves are pruned back above the approach to the
  // gate. Keep longer outward leaves over the water and the garden walls.
  const avenue=b.index===0&&h>5&&crown[2]>-28&&crown[2]<30;
  const inward=-Math.sign(crown[0])*dx;
  // On the east bank, the clearance widens at the entrance to the souk.
  // Shorter inward fronds stand up more steeply above the gateway while
  // their outward neighbours retain a full canopy over the garden walls.
  const gate=avenue&&crown[0]>0&&crown[0]<7?Math.max(0,1-((crown[2]+5.25)/17)**2):0;
  const opening=1.52+1.06*Math.max(0,Math.min(1,(crown[2]+15)/35))+gate*1.8;
  const space=Math.abs(crown[0])-opening;
  const radius=avenue&&inward>0?Math.max((.54-.31*gate)*length,Math.min(length,space/inward)):length;
  const raised=(length-radius)*(.27+.16*gate);
  const rise=h*(dry?-.27-.065*reach:-.25+.55*age+.136*(bow-.5)
    +.071*posture+.029*exposure+(young?.126:0));
  const arc=h*(dry?.044:.076+.082*bow+.015*exposure-.022*posture);
  const twist=(r()-.5)*1.37, tilt=(r()-.5)*.69;
  const sweep=h*((r()-.48)*.138+.031*exposure);
  const width=h*(.085+.035*r()+.017*sin(age*PI))*(dry?.67:1)*(avenue?.84-.27*gate*Math.max(0,inward):1);
  const y=crown[1]+(age-.5)*h*.076;
  const curve=t=>{
    const dist=radius*t*(.93+.07*t), drift=sweep*t*t+.24*sweep*sin(t*PI);
    return [crown[0]+dx*dist+dz*drift,y+(rise+raised)*t+4*arc*t*(1-t)-h*.029*bow*t**6,crown[2]+dz*dist-dx*drift];
  };
  if(detail===2) {
    const stem=dry?0xa18353:age>.64?0xb7ab6c:0x948b59;
    // The raised rachis is visible edge-on, including in silhouette.
    b.patch(crown[0],crown[2],8,2,stem,(t,s)=>{
      const [x,y,z]=curve(t), w=h*(.0005+.006*(1-t)**1.6);
      const k=2*s-1;
      return [x+k*w*dz,y+w*(1-1.28*Math.abs(k)),z-k*w*dx,.66+.36*s];
    });
  }
  const kind=dry?3:Math.floor(r()*3);
  const paint=dry?(r()<.48?0x9a8052:0xb29e6a):greens[Math.floor(tint*greens.length)];
  b.patch(crown[0],crown[2],[3,5,8][detail],detail===2?4:2,paint,(t,s)=>{
    const [x,y,z]=curve(t);
    const k=s*2-1, roll=tilt+t*twist+.143*sin(5*t+angle);
    const curl=.57-.92*age+.62*t+(dry?.36:0)+.091*sin(11*t+angle*1.81);
    const side=width*(k*cos(roll)+k*k*curl*sin(roll));
    const lift=width*(k*sin(roll)-k*k*curl*cos(roll));
    const light=(.61+.94*t+.45*sin(PI*t))*(1+.14*k)*(.967+.094*sin(9*t+angle));
    return [x+dz*side,y+lift,z-dx*side,light,.501+.498*t,1-(kind+.002+.996*s)*.25];
  },true);
}
