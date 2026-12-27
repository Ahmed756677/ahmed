import { canalX, canalLights, firstStep, pathX, randomSeed, stops } from './places.js';
import { stories } from './stories.js';
import { Scenery, color } from './scenery.js';
import { dateFrond, dateTrunk, sedge, tuft } from './groves.js';
import { anchorages } from './coast.js';
import { floatHull } from './tide.js';

const {sin,cos,PI}=Math;
const tau=2*PI;

function clayPot(b, x, y, z, h, paint) {
  const profile=[[0,.205],[.041,.215],[.18,.301],[.42,.397],[.59,.411],
    [.72,.372],[.83,.284],[.915,.213],[.95,.242],[.98,.254],[1,.234],[1,.189],[.82,.199]];
  b.patch(x,z,18,profile.length-1,paint,(u,v)=>{
    const [height,radius]=profile[Math.round(v*(profile.length-1))];
    const a=tau*u, w=h*radius*(1+.012*cos(5*a+height));
    return [x+w*sin(a),y+h*height,z+w*cos(a),v>.88?.53:.71+height*.39];
  });
  b.cyl(x,y+h*.875,z,h*.226,h*.224,.01,0x493023,16);
  for(const dy of [.015,.045])b.cyl(x,y+h*(.722+dy),z,h*(.374-.75*dy),h*(.38-.75*dy),.01,0xd8b482,16);
  for(const side of [-1,1]){
    const point=t=>[x+side*h*(.246+.146*t+.142*sin(PI*t)),y+h*(.881-.31*t),z];
    for(let j=0;j<5;j++)b.beam(point(j/5),point((j+1)/5),h*.035,paint,5);
  }
  b.shadow(x,y,z,h*.7,h*.65,.5);
}

// Rounded edges, a wave in the coping and a bleached upper edge break up the
// silhouette of the plaster. All dimensions are local to the enclosing house.
function coping(b,x,y,z,w,h,d,paint,phase) {
  const chip=Math.min(w*.14,d*.14,h*.165,.067);
  const top=[];
  const W=w/2,D=d/2;
  const corners=[[-W+chip,D],[W-chip,D],[W,D-chip],[W,-D+chip],
    [W-chip,-D],[-W+chip,-D],[-W,-D+chip],[-W,D-chip]];
  const at=(j,t)=>{
    const [u,v]=corners[j%8];
    const a=phase+j%8*7.73;
    const cut=t===1?chip*(.42+.75*sin(a)**2):0;
    return [x+u-Math.sign(u)*cut+.011*t*sin(phase),y+t*h+chip*.33*t*cos(a),
      z+v-Math.sign(v)*cut];
  };
  for(let j=0;j<8;j++){
    const a=at(j,0),d=at(j+1,0),c=at(j+1,1),e=at(j,1);
    b.quad(a,d,c,e,color(paint,.96+.06*cos(j*4+phase)));
    top.push(e);
  }
  b.mesh(top,[[0,1,2,3,4,5,6,7]],color(paint,1.13));
}

// Crenellated gypsum parapets at the top of the majlis. A low opening
// beneath the steps is a through-cut, casting alternating slivers of light.
function piercedCrown(b,x,y,z,size,paint,phase) {
  const row=(dx,dy,w,h)=>b.box(x+size*dx,y+size*dy,z,w*size,h*size,size*.24,paint);
  row(0,.048,.91,.112);
  for(const sign of [-1,1])row(.258*sign,.181,.28,.174);
  row(0,.319,.61,.122);
  row(0,.435,.412,.111);
  coping(b,x,y+size*.478,z,size*.22,size*.137,size*.24,paint,phase);
}

function plasterScars(b,x,y,z,w,h,r,paint,door=Infinity) {
  // Rain erodes the toe of the wall first, leaving the lime finish ragged
  // around a seam of exposed masonry instead of a continuous painted stripe.
  const columns=Math.max(4,Math.ceil(w/.19));
  for(let j=0;j<columns;j++){
    const u=j/columns,dx=x+(u-.5)*w;
    const high=.42+.32*cos(dx*2.74+j*.16)+.17*r();
    if(high<.32||Math.abs(dx-door)<.995)continue;
    const tint=color(paint,.76+.31*r());
    const W=w/columns*(.61+.55*r());
    const Y=y+h*high;
    const p=(s,t)=>[dx+W*s,y+(Y-y)*t,z+.032*cos(t*1.48)+.009*r()];
    const a=p(-.09,0),d=p(1,0),c=p(1.12,.52),e=p(.52,1),f=p(.024,.85);
    b.quad(a,d,c,f,tint); b.tri(f,c,e,tint);
    for(let m=0;m<2;m++){
      const v=p(.11+.38*r(),.28+.63*r());
      const k=.04+.083*r();
      b.quad([v[0]-k,v[1],z+.024],[v[0]+k*.76,v[1]-.015,z+.034],
        [v[0]+k,v[1]+k*.46,z+.038],[v[0]-k*.85,v[1]+k*.49,z+.027],
        color(0xac8159,.79+.42*r()));
    }
  }
}

function gateTower(b,x,z,h,r) {
  const rand=randomSeed(412+Math.floor(17*h));
  b.patch(x,z,39,21,0xc09269,(u,v)=>{
    const a=tau*u,w=r*(1-v*.22)+.043*sin(7*a+v*20)+.021*cos(a*9-v*31);
    return [x+w*sin(a),h*v-.15,z+w*cos(a),
      .65+.37*Math.sqrt(v)+.08*sin(11*a+v*6)+.047*cos(16*a-21*v)];
  });
  for(const [lift,width,base,top,tint] of [[-.93,.21,.792,.814,0x997249],
    [-.78,.13,.815,.839,0xd7ae80],[-.49,.55,.827,.855,0xca9c73],
    [-.12,.17,.854,.864,0xe4c19b]]){
    b.cyl(x,h+lift,z,r*top,r*base,width,tint,36);
  }
  for(let j=0;j<17;j++) {
    const t=tau*j/17;
    b.group(x,0,z,t,()=>{
      const gain=rand()*.066;
      coping(b,0,h-.084,r*.764,r*(.157+.05*rand()),.61+gain,.371,0xd3a277,3*x+j);
      b.beam([0,h-.98,r*.74],[0,h-.965,r*(.89+.05*rand())],.059,0x61422e,7);
      if(j%2) {
        for(const y of [.47,.741]) {
          const d=r*(1-y*.22);
          b.box(0,h*y,d+.038,.117,.67,.072,0x413322,0,-.075);
          b.box(0,h*y-.364,d+.066,.281,.071,.199,0xe3ba87);
          for(const s of [-1,1])b.box(s*.093,h*y,d+.071,.047,.678,.067,0xc49a72,0,-.075);
        }
      }
      if(j%3!==0) {
        for(let k=0;k<5;k++){
          const y=.145+k*.18;
          b.box(.082*sin(k*8),y,r*(1-.22*y/h),.41+.31*rand(),.169,.14,
            color(0xab805b,.89+.22*rand()),.04*sin(k));
        }
      }
    });
  }
  b.shadow(x,0,z,1.6*r,1.6*r,.52);
  b.block(x,z,1.72*r,1.72*r);
}

// The square watch room sits over the east pier. Its lower walls narrow
// towards the roof. The slots above the vault cut through to a second,
// unlit plane, so their visible width changes on the approach.
function watchRoom(b,x,z,r) {
  const base=.86*r, eave=base-.268, roof=12.64;
  const finish=0xc39267, lime=0xe1ba8e;
  const rand=randomSeed(5408);
  b.group(x,0,z,0,()=>{
    for(let face=0;face<4;face++)b.group(0,0,0,face*PI/2,()=>{
      b.patch(0,base,10,12,finish,(u,v)=>{
        const edge=Math.sin(PI*u), a=u*2-1, h=v*9.41-.22;
        const rough=edge*(.043*sin(h*2.2+u*8)+.019*cos(u*34-h*3));
        const w=base-.268*v;
        return [a*w,h,w+rough,.65+.37*Math.sqrt(v)+.094*cos(u*13+v*5)+.038*sin(h*5)];
      });
      plasterScars(b,0,0,base-.016,base*1.89,.96,rand,0x986a46);
      const panel=(left,right,y0,y1)=>b.box((left+right)*.5,(y0+y1)*.5,eave-.206,
        right-left,y1-y0,.412,finish);
      let edge=-eave;
      for(const u of [-1.117,1.117]){
        const w=.162;
        panel(edge,u-w,9.17,11.754);
        panel(u-w,u+w,9.17,9.624);
        panel(u-w,u+w,10.952,11.754);
        edge=u+w;
        b.box(u,10.29,eave-.418,.361,1.38,.058,0x382a1c);
        b.box(u,9.592,eave-.067,.543,.11,.374,lime);
        b.box(u,11.006,eave-.027,.594,.104,.252,0x8e603e);
        for(const side of [-1,1]){
          b.box(u+side*(w+.037),10.28,eave+.017,.074,1.344,.108,lime);
        }
      }
      panel(edge,eave,9.17,11.754);
      // Projecting palm ends and a shallow drip course sit below the
      // stepped parapet. Adjacent faces share each corner merlon.
      for(let j=-2;j<=2;j++){
        const u=j*.956;
        b.beam([u,11.534,eave-.15],[u,11.49,eave+.317+.114*rand()],.083,0x60432b,6);
      }
      for(let i=0;i<4;i++){
        coping(b,(i-2)*1.073,roof-.04,2.146,.639,.771+.113*rand(),.627,
          color(0xd4a67b,.93+.135*rand()),i+face);
      }
    });
    b.box(0,11.745,0,4.811,.156,4.811,0x976842);
    b.box(0,11.875,0,4.944,.17,4.944,lime);
    b.box(0,12.225,0,4.737,.557,4.737,finish);
    b.box(0,roof-.086,0,4.937,.173,4.937,0xe3b78a);
    b.shadow(0,0,0,1.6*r,1.6*r,.52);
    b.block(0,0,2*base,2*base);
  });
}

// Narrow carved petals in a gypsum disc, used sparingly in the spandrels
// and above the market door. V-shaped cuts catch raking light from the side.
function rosette(b,x,y,z,r) {
  const at=(a,s,d)=>[x+cos(a)*s*r,y+sin(a)*s*r,z+r*d];
  for(let j=0;j<24;j++){
    const a=tau*j/24,c=tau*(j+1)/24;
    b.quad(at(a,1,0),at(c,1,0),at(c,.92,.157),at(a,.92,.157),0xcca17b);
    b.quad(at(a,.92,.157),at(c,.92,.157),at(c,.79,.19),at(a,.79,.19),0xf2d6ad);
    b.quad(at(a,.79,.19),at(c,.79,.19),at(c,.74,.073),at(a,.74,.073),0xb18861);
    b.tri(at(a,.74,.073),at(c,.74,.073),at(0,0,.073),0x956947);
    if(j%3)continue;
    const tip=at(a,.743,.096),base=at(a,.084,.125),ridge=at(a,.462,.221);
    for(const sign of [-1,1]){
      const lip=at(a+.302*sign,.433,.097);
      b.tri(tip,lip,ridge,0xe4bd8c);
      b.tri(base,lip,ridge,0xf1cb9e);
    }
  }
}

// A deep, tapered vault. The canal has its own low arch west of the
// carriageway and remains open under the fortification.
function archway(b,x,y,z,w,h,depth,tone,water=false) {
  const inner=water?2.01:3.01;
  const spring=water?1.22:4.08;
  const rise=water?1.77:3.46;
  const rand=randomSeed(water?346:417);
  const half=depth*.5;
  const N=17;
  for(const sign of [-1,1]) {
    const pier=w/2-inner;
    b.box(x+sign*(inner+pier*.5),y+h/2,z,pier,h,depth,tone);
    for(let i=0;i<N;i++){
      const seg=(a,dy,r=0)=>{
        const f=a*PI/(2*N);
        return [x+sign*cos(f)*(inner+r),y+spring+(sin(f)-.14*cos(f)*sin(f))*(rise+r),z+dy];
      };
      const a=seg(i,half),c=seg(i+1,half),d=seg(i,-half),e=seg(i+1,-half);
      b.quad(a,c,[c[0],y+h,c[2]],[a[0],y+h,a[2]],tone);
      b.quad(d,e,[e[0],y+h,e[2]],[d[0],y+h,d[2]],tone);
      b.quad(a,c,e,d,0x956d50);
      const w1=(water?.212:.388)+.047*rand();
      for(const front of [-1,1]){
        const plane=front*(half+.092+.029*rand());
        const tone=color(water?0xe1bf97:0xedd3ab,.88+.161*rand());
        b.quad(seg(i,plane),seg(i+1,plane),seg(i+1,plane,w1),seg(i,plane,w1),tone);
        b.quad(seg(i,front*half),seg(i+1,front*half),seg(i+1,plane),seg(i,plane),0x9e7252);
        b.quad(seg(i,plane,w1),seg(i+1,plane,w1),seg(i+1,front*half,w1),seg(i,front*half,w1),0xb38e67);
        const lip=water?.286:.462;
        b.beam(seg(i,plane,lip),seg(i+1,plane,lip),water?.038:.061,0xf5e0bb,5);
        if(!water){
          const inlay=plane+front*.012;
          b.quad(seg(i,inlay,.088),seg(i+1,inlay,.088),seg(i+1,inlay,.135),seg(i,inlay,.135),0xb28359);
        }
      }
      if(!water&&i%3===0)b.beam(seg(i,-half,-.019),seg(i,half,-.019),.052,0x936e4e,6);
    }
    const courses=water?4:10;
    const casing=water?.257:.415;
    for(let k=0;k<courses;k++)b.box(x+sign*(inner+casing*.5-.016),y+spring*(k+.5)/courses,z,
      casing,spring/courses-.011,depth+.217,k%2?0xd6ae83:0xe0bc92);
    b.box(x+sign*(inner+casing*.5),y+spring,z,casing+.28,.151,depth+.36,0xf4dab3);
    if(!water) {
      const dx=x+sign*3.694;
      b.box(dx,y+3.83,z,.142,7.8,depth+.36,0xd7aa85);
      b.box(dx+sign*.123,y+3.81,z,.07,7.78,depth+.255,0xb88c64);
      b.block(x+sign*(inner+pier*.5),z,pier,depth);
      for(const face of [-1,1]) {
        const front=z+face*half;
        b.group(x+sign*2.928,y+7.232,front,face===1?0:PI,()=>rosette(b,0,0,0,.475));
        b.box(x+sign*(inner+.456),y+spring*.5,front+face*.085,.106,spring,.192,0xf1d6b0);
      }
      // Leaves of the gate folded flat against the inner reveals.
      for(let k=0;k<10;k++){
        b.box(x+sign*(inner-.053),y+1.998,z+depth*(k-4.5)/10,
          .107,3.941,depth/10-.009,color(0x684327,.73+.38*rand()));
      }
      for(const v of [.57,2.53,3.65]){
        b.box(x+sign*(inner-.101),y+v,z,.069,.112,depth*.984,0x42362a);
      }
    }
  }
  if(!water)b.box(x,y+h-.388,z,w+.021,.122,depth+.122,0x946843);
  b.box(x,y+h-.27,z,w+.044,.13,depth+.19,0xe6c39c);
  b.box(x,y+h-.062,z,w+.09,.14,depth+.174,0xe8cba7);
  if(!water){
    for(let j=-4;j<=4;j++){
      for(const face of [-1,1]) {
        const p=x+j*.914;
        coping(b,p,y+h-.018,z+face*(half-.211),.493,.574+.091*rand(),.418,0xd6a57c,j);
        b.beam([p,y+h-.62,z+face*(half-.04)],[p,y+h-.63,z+face*(half+.28)],.073,0x6d5139,7);
      }
    }
  }
}

// A vine grows from the bottom corner and branches along the parapet.
// Each layer of leaves is inclined a little differently against the wall.
function bougainvillea(b,r) {
  const start=[-4.13,.02,.14];
  const vine=t=>[-4.19+.12*sin(t*14)+2.18*t**5,.04+4.76*t,.16+.13*sin(5*t)**2];
  let prev=start;
  for(let i=1;i<=16;i++){
    const t=i/16,p=vine(t);
    b.beam(prev,p,.056-.033*t,0x584129,5);
    prev=p;
    if(i<3)continue;
    const branch=[p[0]+(r()-.36)*.97,p[1]+.19+.19*r(),p[2]+.28*r()];
    b.beam(p,branch,.022,0x65502f,4,.009);
    for(let j=0;j<4;j++){
      const f=(j+.2)/4;
      const x=p[0]+(branch[0]-p[0])*f,y=p[1]+(branch[1]-p[1])*f,z=p[2]+(branch[2]-p[2])*f;
      const w=.19+.28*r(), a=r()*1.6-.8;
      b.leafSpray([x,y,z],a,w,w*.88,r()-.6,.36,3,[0x4d682f,0x607d36,0x728445,0x48613a][j]);
      if(r()>.54)continue;
      b.leafSpray([x-.09+r()*.2,y+.085,z+.21],a,w*.53,w*.47,r()-.65,-.2,1,
        [0xa42f4b,0xd75864,0xda6a72,0xba435d][j]);
    }
  }
}

function canopy(b,r,tone,span=3.74,post=true) {
  // A woven shade tied between uneven palm rafters. The hem and the
  // crown of the cloth share the same displaced seam vertices.
  const roof=(x,t)=>{
    const u=x/span;
    const sag=(1-u*u)*.195;
    const ripple=.022*cos(x*10.61+t*3.88)+.015*sin(x*28.35+t*4);
    return [x+.034*sin(x*3)*t,3.125-t*(.41+.024*u)
      -.237*sin(PI*t)-sag*t+ripple*t,2.37*t+.029*t*cos(12*x)];
  };
  for(const side of [-1,1]){
    const x=span*side;
    if(post){
      b.beam([x,-.084,2.32],[x+.05*side,2.794,2.32],.061,0x69482f,8,.049);
      b.block(x,2.32,.17,.18);
      b.beam([x,2.13,2.32],[x-.46*side,2.608,2.32],.04,0x694027,6);
      b.beam([x,2.17,2.32],[x,2.639,1.49],.036,0x674433,6);
      for(let j=0;j<5;j++)b.cyl(x,2.512+.025*j,2.32,.069,.069,.024,0xb68d62,8);
    }else{
      b.beam([x,2.051,-.06],[x,2.622,2.294],.054,0x775231,7);
      b.beam([x,3.078,-.06],[x,2.61,2.57],.069,0x593721,7);
    }
  }
  const panels=15;
  const stride=(span+.14)*2/panels;
  let prev=roof(-span-.14,1);prev[1]-=.056;
  for(let i=0;i<panels;i++){
    const x=-span-.14+i*stride;
    const tint=color(i%2?tone:0xecd6b1,.88+.164*r());
    b.patch(x,0,6,10,tint,(s,t)=>[...roof(x+stride*s,t),
      .58+.34*t+.17*sin(s*PI)+.068*sin((x+stride*s)*23+2*t)]);
    const hem=.09+.061*r();
    b.patch(x,2.37,6,2,tint,(s,t)=>{
      const [u,y,z]=roof(x+stride*s,1);
      return [u+.018*t*cos(u*6),y-t*(hem+.038*sin(s*PI)),z+t*(.025+.056*cos(s*2*PI)),.76+.19*t];
    });
    const next=roof(x+stride,1);next[1]-=.056;
    b.beam(prev,next,.046,0x62412f,7);prev=next;
    if(i%3===1){
      const p=roof(x,.38),q=roof(x,.76);
      for(const j of [p,q])j[1]-=.049;
      b.beam([x,3.05,-.07],p,.049,0x73502e,7);
      b.beam(p,q,.044,0x725030,7);
      b.beam(q,[x,q[1]-.064,2.574],.045,0x5d3e27,7);
      b.beam([x,3.71,-.124],[x,q[1]-.055,2.562],.012,0x9d7447,4);
    }
    const strands=1+Math.floor(r()*5);
    for(let j=0;j<strands;j++){
      const p=roof(x+stride*r(),1);
      p[1]-=hem*.9;
      b.beam(p,[p[0]+.045*r(),p[1]-.021-r()*.094,p[2]+.053],.003,0xe5c393,3);
    }
  }
}

function panelDoor(b,x,h,z,w,wood,r,detail) {
  const count=detail?12:8;
  const width=w/count;
  for(let i=0;i<count;i++){
    const p=x-w*.5+width*(i+.5);
    b.box(p,h*.49,z,width-.005,h*.986,.061,color(wood,.64+.44*r()));
  }
  const iron=0x3c392f;
  for(const side of [-1,1]){
    b.box(x+side*(w*.5-.028),h*.5,z+.035,.069,h,.116,0x614a34);
    if(detail) {
      for(let j=0;j<5;j++) {
        const px=x+side*(.149+j*.024);
        b.box(px,h*.506,z+.066,.021,.17+.046*(2-Math.abs(j-2)),.029,0xb28b49);
      }
      const ring=t=>[x+side*.187+.059*cos(t),h*.493+.065*sin(t),z+.111];
      for(let i=0;i<9;i++)b.beam(ring(tau*i/9),ring(tau*(i+1)/9),.01,0x443424,5);
    }
  }
  for(const step of [.134,.396,.642,.891]){
    for(const sign of [-1,1]){
      const mid=x+sign*w*.24;
      b.box(mid,h*step,z+.049,w*.459,.076,.043,iron);
      for(let j=-1;j<=1;j++)b.cyl(mid+w*j*.198,h*step,z+.078,.017,.022,.018,0xc39750,6,0,PI/2);
    }
  }
  b.box(x,.047,.03,w+.27,.115,.649,0xb39570);
  b.box(x,.156,-.064,w+.1,.083,.252,0x785838);
  b.box(x,h+.008,z+.126,w+.174,.135,.269,0x725033);
}

// Each storey is built around its apertures. The jambs and the curved
// intrados return to a recessed back plane, so moving past a window
// reveals the thickness of the plaster and the wooden screen inside it.
function openings(b,y,top,features,paint,wood,r,extent=4.5,detail=false) {
  const front=0, depth=.378;
  const slab=(x0,x1,bottom,high)=>{
    if(x1<=x0||high<=bottom)return;
    b.box((x0+x1)*.5,(bottom+high)*.5,-depth*.5,(x1-x0)+.002,high-bottom,depth,paint);
  };
  let edge=-extent;
  for(const [x,width,sill,height,rise=0,kind='screen'] of features){
    const a=x-width*.5,c=x+width*.5,head=sill+height;
    slab(edge,a,y,top); slab(a,c,y,sill);
    edge=c;
    const door=kind==='door',tiny=kind==='vent';
    const tone=tiny&&!rise?color(paint,1.102):detail?0xebd0a9:0xddbc96;
    const back=-depth+.028;
    if(rise>0){
      const curve=(s,offset,z)=>{
        const u=2*s-1;
        const y=Math.sqrt(Math.max(0,1-(.19+.81*Math.abs(u))**2));
        return [x+u*(width*.5+offset),head+(rise+offset)*y,z];
      };
      for(let j=0;j<12;j++){
        const l=j/12,m=(j+1)/12;
        const p=curve(l,0,front),q=curve(m,0,front);
        const U=curve(l,0,-depth),V=curve(m,0,-depth);
        b.quad(p,q,[q[0],top,front],[p[0],top,front],paint);
        b.quad(p,q,V,U,0x8e694c);
        const E=curve(l,0,.069),F=curve(m,0,.069);
        b.quad(E,F,curve(m,.113,.069),curve(l,.113,.069),tone);
        b.quad(p,q,F,E,0xd5b389);
        b.quad(curve(l,.113,.069),curve(m,.113,.069),curve(m,.113,0),curve(l,.113,0),tone);
        if(detail)b.beam(curve(l,.151,.017),curve(m,.151,.017),.024,0xf2d4ae,5);
      }
      if(detail&&width>1){
        for(let i=0;i<=8;i++){
          const dx=(i+1)/10;
          b.beam([x,head,back+.038],curve(dx,0,back+.038),.017,0x835f38,5);
        }
      }
    }else slab(a,c,head,top);
    b.box(x,sill+(height+rise)*.5,back-.026,width,height+rise,.043,0x322920);
    if(door){
      panelDoor(b,x,height,-.212,width,wood,r,detail);
    }else{
      const count=tiny?2:detail?12:7;
      if(!tiny||r()>.5)b.windowPane(x,sill+height*.47,back+.011,width*.94,height*.89,0xffba6c,0,detail&&!tiny?.53:0);
      for(let j=0;j<count;j++){
        const u=a+(j+.5)*width/count;
        b.box(u,sill+height*.5,-.18,width*(tiny?.111:.45/count),height,.07,color(wood,.66+.46*r()));
      }
      if(!tiny) {
        for(const f of [.08,.374,.668,.927]){
          b.box(x,sill+height*f,-.121,width,.057,.064,wood);
        }
        for(const side of [-1,1]){
          b.box(x+side*(width*.5-.035),sill+height*.5,-.107,.098,height,.11,wood);
        }
        b.box(x,head-.026,-.107,width,.076,.112,0x63432e);
      }
      b.box(x,sill-.034,.018,width+.178,.085,.253,tiny?tone:0xe6c69b);
      if(tiny&&!rise){
        // A worn palm-wood lintel caps the sharply cut ventilator.
        b.box(x,head-.023,-.086,width+.062,.066,.28,0x735035);
      }
    }
    for(const sign of [-1,1]){
      if(tiny&&!rise){
        const u=x+sign*width*.5;
        b.quad([u,sill,.016],[u,head,.016],[u+sign*.051,head,0],[u+sign*.061,sill,0],tone);
      }else b.box(x+sign*(width*.5+.047),sill+height*.5,.028,.094,height,.093,tone);
      if(rise)b.box(x+sign*(width*.5+.068),head,.054,.213,.076,.172,0xeacc9f);
    }
    if(!rise)b.box(x,head+.016,.019,width+.204,.087,.108,tone);
  }
  slab(edge,extent,y,top);
}

// The shop's painted timber leaves sit just in front of the wooden grid.
// One is left ajar. The lower rails are rubbed back to exposed wood.
function shopShutters(b,x,width,sill,height,wood) {
  const w=width*.456, h=height-.087;
  for(const sign of [-1,1]){
    const angle=x>0?.261:sign===1?.48:.826;
    b.group(x+sign*(width*.5-.027),sill+.043,-.051,angle*sign,()=>{
      for(let i=0;i<5;i++){
        b.box(-sign*w*(i+.5)/5,h*.5,0,w*.2-.006,h,.047,color(wood,.77+.18*sin(i*8.13+x)));
      }
      for(const u of [.068,.932])b.box(-sign*w*u,h*.5,.031,.082,h,.047,wood);
      for(const v of [.051,.508,.952]){
        b.box(-sign*w*.5,h*v,.039,w,.115,.063,wood);
        b.box(-sign*w*.5,h*v-.052,.064,w*.88,.022,.021,0x916e48);
        for(const u of [.088,.912])b.cyl(-sign*w*u,h*v,.082,.014,.018,.017,0xc39e60,6,0,PI/2);
      }
    });
  }
}

// Frontage heights, openings and upper-room setbacks change with use. The
// house facing the wheel has a shaded shop. Two dwellings open to the west
// bank, where gardens replace the street awnings.
function courtyard(b,x,z,angle,kind) {
  const base=Math.min(.014,b.ground(x,z));
  b.group(x,base,z,angle,()=>{
    const r=randomSeed(53+Math.round(8297*z));
    const market=kind===0,west=kind>1;
    const main=[0xc89d73,0xdcc3a0,0xcfa87b,0xc49a72][kind];
    const trim=[0xdfba95,0xeddbbe,0xe6d1ae,0xd4b384][kind];
    const wood=[0x548178,0x665038,0x54442f,0x47635a][kind];
    const H=[4.59,5.45,4.93,4.32][kind];
    b.box(0,(H-1.43)*.5,-3.189,8.248,H+1.43,5.623,main);
    const low=west
      ? [[-3.17,1.44,.75,1.55,.42],[-1.32,1.42,.75,1.55,.42],[1.76,1.61,.006,2.346,.377,'door']]
      : [[-2.47,1.67,.623,1.672],[.473,1.702,.007,2.452,market?0:.427,'door'],[2.97,1.53,.644,1.654]];
    openings(b,-1.43,3.134,low,main,wood,r,4.5,!west);
    if(market){
      shopShutters(b,...low[0],wood);
      shopShutters(b,...low[2],wood);
      rosette(b,.473,2.814,0,.214);
    }
    const high=market?[[-3.29,.33],[-1.873,.34],[-.62,.297],[.574,.32],[2.319,.35],[3.48,.31]]
      :kind===1?[[-3.257,1.08],[-1.83,1.08],[.61,.96],[2.77,.91]]
      :[[-3.03,.52],[-1.98,.52],[.081,.51],[2.157,.52],[3.16,.52]];
    openings(b,3.134,H,high.map(([dx,w])=>[dx,w,3.356,w>.8?1.172:.578,
      w>.8?.541:w>.4?.202:0,w<.8?'vent':'screen']),main,wood,r,4.5,!west);
    plasterScars(b,0,.057,0,8.88,.545,r,0xa57450,west?1.76:.473);
    b.box(0,H-.137,-3.071,9.151,.143,6.159,trim);
    for(let i=0;i<12;i++){
      const u=(i-5.5)*.749;
      b.beam([u,H-.353,-.134],[u,H-.352-r()*.051,.148+.219*r()],.069,0x60442e,7,.058);
      if(kind===1)piercedCrown(b,u,H-.02,-.174,.823,0xeed7b4,i);
      else if(i%4!==2||market)coping(b,u,H-.049,-.147,.421,.446+.093*r(),.345,
        color(main,.94+.112*r()),i+z);
    }
    // The upper room opens onto a shallow roof terrace. A colonnade of
    // palm logs and reed laths shelters the unglazed majlis openings.
    if(kind!==3) {
      const cx=market?-1.74:1.46,p=market?-2.43:-1.58;
      const rise=market?2.17:2.82;
      b.group(cx,H,p,0,()=>{
        b.box(0,rise*.5,-1.763,4.95,rise,2.777,main);
        openings(b,0,rise,[[-1.50,.956,.366,.987,.42],[0,.924,.366,.987,.42],
          [1.50,.967,.366,.987,.42]],trim,wood,r,2.475);
        b.box(0,rise,-1.562,5.09,.145,3.297,trim);
        if(!market)for(let i=0;i<6;i++)piercedCrown(b,(i-2.5)*.82,rise+.039,-.151,.841,0xf1dcb6,i);
        if(!market) {
          for(const u of [-2.13,2.13]) b.beam([u,0,1.36],[u,2.071,1.36],.058,0x765436,6);
          b.beam([-2.358,2.071,1.36],[2.358,2.071,1.36],.078,0x564027,7);
          for(let i=0;i<26;i++){
            const u=(i-12.5)*.176;
            b.beam([u,2.372,-.096],[u,2.084,1.53+r()*.19],.042,color(0x916841,.77+.36*r()),5);
          }
        }
      });
    }
    for(const side of [-1,1]){
      // Return the parapet onto the side wall visible from the arrival road.
      b.group(side*4.5,0,-3.189,side*PI/2,()=>{
        for(let j=0;j<8;j++){
          const u=(j-3.5)*.745;
          if(kind===1)piercedCrown(b,u,H-.02,-.202,.813,0xe9d4ac,j);
          else coping(b,u,H-.052,-.183,.388,.412+.157*r(),.351,main,j);
        }
        const vents=[-1.194,0,1.194].map(u=>[u,.392,1.912,.816,kind===1?.217:0,'vent']);
        openings(b,-1.43,H,vents,main,wood,randomSeed(307+kind+side),2.812);
        plasterScars(b,0,0,0,5.85,.719,r,0xa97355);
        b.beam([2.206,H-.313,-.119],[2.206,H-.411,.752],.089,0x654930,7);
        b.box(2.206,.131,.016,.36,.653,.223,0x987052);
      });
    }
    b.block(0,-3,9,6);
    b.shadow(0,0,0,6.5,1.6,.42);
    if(!west)canopy(b,r,market?0x994635:0x8c6741,market?3.74:3.43,market);
    for(const [i,j,size] of [[-3.18,1,.7],[-2.45,.91,.45],[2.88,.48,1],[3.45,1.2,.62]]) {
      clayPot(b,i,0,j,size,color(0xb76e47,.74+.49*r()));
      if(size>.6)tuft(b,i,size*.89,j,.71,0x819754,1,r);
    }
    if(kind!==1)bougainvillea(b,r);
  });
}

function bridge(b, z) {
  const x=canalX(-z);
  const r=randomSeed(Math.abs(z)*5056);
  const deck=t=>.2-.018*t*t;
  for(let i=-8;i<=8;i++) {
    const dx=i*.32, h=deck(dx);
    b.box(x+dx,h-.10,z,.312,.193,2.04+.105*r(),color(0x986843,.71+.44*r()),0,.009*(r()-.5),-.034*dx);
    for(const sign of [-1,1])b.cyl(x+dx,h+.001,z+sign*.729,.024,.029,.011,0x443123,6);
    if(i%4===0) {
      for(const sign of [-1,1]) {
        const row=z+sign*.93;
        b.cyl(x+dx,h+.166,row,.054,.084,.98,0x68422c,8);
        for(let j=0;j<4;j++)b.cyl(x+dx,h+.52+j*.025,row,.078,.077,.024,0xbc935f,8);
        if(i===8)continue;
        const rope=t=>[x+dx+1.28*t,deck(dx+1.28*t)+.56-.091*sin(PI*t),row];
        for(let j=0;j<5;j++)b.beam(rope(j/5),rope((j+1)/5),.024,0xc1915b,5);
        b.beam([x+dx,h-.215,row],[x+dx+1.28,deck(dx+1.28)-.215,row],.089,0x553722,7);
      }
    }
  }
}

// Plant in irregular drifts along the damp banks and the worn edge of the
// path. Keep the moving shutter, its channel and the three decks unobstructed.
function gardenFloor(b) {
  const r=randomSeed(2810);
  const palette=[0x859743,0x76943e,0xb6b45b,0xb9954d,0x798f4a,0x929f55];
  for(let i=0;i<337;i++) {
    const z=r()*86-42,bank=canalX(-z),side=i%2?1:-1;
    const x=i%5<3?bank+side*(2.24+r()**1.6*2.3):side*(2.68+r()**1.5*4.43);
    const high=.22+.41*r(), count=3+Math.floor(7*r());
    for(let j=0;j<count;j++){
      const dx=x+(r()-.5)*1.04,dz=z+(r()-.5)*1.47;
      const distance=Math.abs(dx-canalX(-dz));
      if(Math.abs(dx)<2.68+.32*sin(.91*dz)||distance<2.03||nearFind(dx,dz))continue;
      if(distance<3.2 && [-1.5,27,-31].some(v=>Math.abs(v-dz)<1.19))continue;
      if(dx<0 && dx>-4.3 && dz>4.13 && dz<15 && (Math.abs(dx+3.57)<.51 || dz<7))continue;
      if((dx>5.94 && dx<9.7 && Math.abs(dz-11)<4.3)||
        (dx>4.45 && dx<9.7 && Math.abs(dz+12)<4.9))continue;
      const y=b.ground(dx,dz);
      const h=high*(.52+.71*r())*(Math.abs(dx)<3?.66:1);
      tuft(b,dx,y-.027,dz,h,palette[(i+j)%6],j===1?2:j===4?3:0,r);
      if(j===0)b.shadow(dx,y,dz,h*1.66,h*1.16,.32,dz);
      if(j===1 && i%4===0)blossoms(b,dx,y,dz,h,r);
    }
  }
  // Low ground cover follows the moist soil around the roots. Leave strips
  // of dry soil between drifts rather than a repeated row of isolated tufts.
  for(const [x,z,size] of [[4.4,16,1.8],[4.96,14,1.07],[3.9,-4.8,1.35],[-3.65,14,1.46],
    [-9.3,11,1.95],[-4.45,-11,1.62],[4.6,28.4,1.68],[4.75,21.14,1.17],
    [5.4,6,1.67],[-10.83,23.3,1.88],[-11.27,6.2,2.02],[4.42,-17.92,1.7],
    [-4.55,19.8,1.63],[-4.24,4.45,1.04],[-11.23,17.93,1.49],[4.76,2.35,1.31]]) {
    b.shadow(x,0,z,size*1.24,size,.27);
    for(let j=0;j<26;j++) {
      const a=tau*r(),u=Math.sqrt(r());
      const dx=x+size*u*cos(a),dz=z+size*u*.93*sin(a);
      if(Math.abs(dx)<2.51||Math.abs(dx-canalX(-dz))<2.05||nearFind(dx,dz))continue;
      if(dx<0 && dx>-4.4 && dz>4.75 && dz<14.89 && (Math.abs(dx+3.57)<.51 || dz<7))continue;
      if(x<0&&Math.abs(dx+3.65)<.93&&Math.abs(dz-14)<.93)continue;
      const h=(.87-.54*u)*(.62+.62*r());
      tuft(b,dx,-.042,dz,h,palette[j%6],[0,3,2,0][j%4],r);
      if(j%9===3)blossoms(b,dx,0,dz,h*1.04,r);
    }
  }
  // Smaller date suckers in the shade of the older palms.
  for(const [x,z,h] of [[5.5,22.5,3.85],[-11.5,15,4.2],[-10.84,6,3.5],
    [-12.5,-9,3.2],[4.13,-3.95,2.95],[6.1,-18.2,3.5],[-10.8,25.56,2.88],
    [-4.75,21.83,2.12],[7.4,16.5,2.56],[3.77,28.9,2.78],[-10.8,1,2.62]]) {
    const y=b.ground(x,z);
    b.shadow(x,y,z,.85,.85,.47);
    for(let j=0;j<12;j++){
      const age=.33+.66*j/11;
      dateFrond(b,[x,y+.077,z],h,age,x+2.4*j+.19*r(),r(),r(),r(),1,.57,r,false);
    }
    tuft(b,x,y-.06,z,.48,0x6e8842,1,r);
  }
}

function blossoms(b,x,y,z,h,r) {
  for(let j=0;j<4;j++) {
    const dx=x+(r()-.5)*.34, dz=z+(r()-.5)*.34;
    const top=y+h*(.81+.37*r()), w=.017+.024*r();
    const c=[dx,top,dz];
    b.beam([dx-.073,y,dz],c,.004,0x7a7e3d,3,.002);
    for(let k=0;k<5;k++){
      const a=tau*k/5+j;
      const p=(t,s)=>[dx+w*(t*cos(a)+s*sin(a)),top+w*(.43*t+.18*s),dz+w*(t*sin(a)-s*cos(a))];
      b.quad(c,p(.68,-.38),p(1,0),p(.68,.37),j===3?0xe8c374:0xffedc1);
    }
  }
}

function bankLantern(b,x,y,z) {
  const bronze=0x624022, iron=0x422b1e;
  b.cyl(x,.106,z,.135,.173,.228,0x987151,12);
  b.cyl(x,.601,z,.039,.061,.94,iron,10);
  for(const h of [.213,.26,.929,.988])b.cyl(x,h,z,.079,.085,.027,bronze,10);
  b.cyl(x,y-.159,z,.165,.082,.094,bronze,10);
  b.cyl(x,y,z,.112,.105,.29,0xf5c987,8);
  for(let i=0;i<6;i++){
    const a=tau*i/6;
    const point=dy=>[x+(.126+dy*.10)*sin(a),y+dy,z+(.126+dy*.10)*cos(a)];
    b.beam(point(-.155),point(.158),.012,iron,5);
  }
  b.cyl(x,y+.148,z,.174,.156,.038,iron,10);
  b.cyl(x,y+.206,z,.059,.188,.097,bronze,10);
  b.cyl(x,y+.269,z,.027,.062,.046,iron,8);
  b.cyl(x,y+.309,z,.006,.024,.072,bronze,8);
  b.nightLamp(x,y,z,1.58,z===14);
  b.shadow(x,0,z,.31,.29,.44);
  b.block(x,z,.245,.245);
}

function waterGate(b) {
  // The moving wheel, shutter and water are placed by effects and encounters.
  // An axle, bearing pads and cross braces connect them to the old timberwork.
  for(const x of [-3.18,-1.94]){
    b.box(x,.63,5,.155,1.26,.18,0x68412a);
    b.box(x,.119,5,.275,.25,.32,0x9b7a5b);
    for(const y of [.328,.424,1.084,1.32])b.box(x,y,5,.169,.044,.196,0x473123);
    b.cyl(x,1.197,5.111,.031,.031,.028,0xa98043,8,0,PI/2);
  }
  b.box(-2.6,1.21,5,1.65,.16,.18,0x70492e);
  b.box(-2.6,.27,5,1.23,.37,.19,0x8a5a37);
  b.beam([-3.15,.41,4.914],[-2.16,1.168,4.914],.061,0x75502f,5);
  b.cyl(-2.12,1.20,4.944,.078,.097,.369,0x78472e,9,0,PI/2);
  b.cyl(-2.12,1.20,5.097,.142,.147,.061,0x493326,10,0,PI/2);
  b.shadow(-2.6,0,5,1.4,.64,.48);
  b.block(-2.6,5,1.34,.32);
}

// Garden walls step from the houses to the next plot. Both faces share
// the worn crest and the lower courses flare into exposed foundation stone.
function gardenWall(b,x0,z0,x1,z1,h,paint,defensive=false) {
  const r=randomSeed(1987+Math.round(111*x0+47*z1));
  const length=Math.hypot(x1-x0,z1-z0);
  const x=(x0+x1)*.5,z=(z0+z1)*.5;
  const d=defensive?.613:.282;
  const distant=Math.min(z0,z1)>-firstStep+1;
  b.group(x,b.ground(x,z),z,Math.atan2(z0-z1,x1-x0),()=>{
    const count=Math.ceil(length/(distant?1.14:defensive?.58:.39));
    const rift=length*(r()-.5)*.68;
    let previous;
    for(let i=0;i<=count;i++){
      const u=length*(i/count-.5);
      const worn=Math.max(0,1-Math.abs(u-rift)*1.06);
      const top=h+.074*cos(u*1.4)+r()*.116-worn*(defensive?.19:.46);
      const wave=.042*sin(6*u)+.045*sin(2*u);
      const edge=d*(.85+.15*r());
      const ring=[[-1,-d-.06],[.42,-d],[top-.09,-edge],[top,-edge+.067],
        [top,edge-.055],[top-.118,edge],[.38,d],[-1,d+.134]]
        .map(([y,v])=>[u,y,v+wave]);
      if(previous){
        const shades=[.67,.94,1.09,1.16,1.07,.98,.68];
        for(let j=0;j<7;j++)b.quad(previous[j],ring[j],ring[j+1],previous[j+1],
          color(paint,shades[j]*(.931+r()*.13)));
        if(!defensive&&!distant&&r()<.58){
          const tint=color(0xaf885f,.82+.34*r());
          b.box(u-.192,.174,d+wave+.045,.322+r()*.094,.313,.168,tint,.07*r(),-.123,.1*r());
          if(r()<.44)b.box(u-.27,.418,d+wave-.012,.306,.164,.146,tint,.08,.097,.091);
        }
      }
      if(!i||i===count)b.mesh(ring,[[0,1,2,3,4,5,6,7]],paint);
      previous=ring;
    }
    const gap=length/Math.max(1,Math.round(length/(defensive?3.57:4.96)));
    for(let j=0;j<=length+.001;j+=gap){
      const px=j-length*.5;
      b.box(px,h*.42,0,.594,h*1.2,2*d+.39,paint);
      coping(b,px,h*.994,0,.64,.261,2*d+.446,0xd8ad83,px);
    }
    if(defensive){
      for(let j=.59;j<length;j+=1.13){
        const u=j-length*.5;
        coping(b,u,h-.034,0,.614,.579+.091*r(),1.119,paint,u);
        b.beam([u,h-.32,d*.65],[u,h-.365,d+.39*r()],.067,0x604533,6);
        b.box(u,h-.987,d,.117,.417,.151,0x5a4332);
      }
    }
    if(!distant)b.block(0,0,length,d*2+.16);
    b.shadow(0,0,0,length*.721,d*3,.53);
  });
}

// Lower buildings beyond the walled gardens. An offset stair room, a
// ventilated parapet or a second floor breaks up the line of adjoining roofs.
function villageHouse(b,x,z,yaw,w,d,h,style) {
  const r=randomSeed(Math.floor(401*x+721*z));
  const plaster=[0xb98f69,0xd2b08a,0xc4956c,0xd8b898][style];
  const trim=color(plaster,1.16);
  b.group(x,b.ground(x,z),z,yaw,()=>{
    const half=d/2;
    b.box(0,h*.5-.81,0,w,h+1.62,d,plaster);
    if(z-.5*Math.hypot(w,d)<=-firstStep)b.block(0,0,w,d);
    b.box(0,h-.08,0,w+.164,.161,d+.24,trim);
    b.shadow(0,0,0,w*.759,d*.75,.44);
    for(const side of [-1,1]){
      b.box(side*(w*.5-.123),h+.149,0,.297,.386,d,plaster);
      b.box(0,h+.159,half*side,w,.41,.31,plaster);
    }
    const n=Math.max(3,Math.round(w/1.8));
    for(let j=0;j<n;j++) {
      const u=w*((j+.5)/n-.5);
      const door=j===style%n;
      const width=door?1.29:.67;
      const y=door?1.137:1.546;
      const span=door?2.274:1.176;
      b.box(u,y,half,width,span,.073,0x493225);
      for(const s of [-1,1])b.box(u+s*width*.537,y,half+.052,.094,span,.178,trim);
      for(let k=1;k<5;k++)b.box(u+(k*.2-.5)*width,y,half+.054,.047,span,.051,0x745534);
      b.box(u,y+span*.5,half+.09,width+.191,.119,.278,0x795639);
      b.beam([u,h-.273,half-.11],[u,h-.364,half+.413],.078,0x624531,6);
      if(h>4)b.box(u,h-1.06,half,.333,.521,.063,0x674d38);
      if(style%2===0)coping(b,u,h+.341,half,.412,.399+.133*r(),.284,trim,u);
    }
    if(style){
      const width=w*(style===2?.65:.396),rise=style===2?2.96:2.137;
      const gap=(w-width)*(style===3?.425:-.4);
      const depth=d*(.522+.255*r());
      b.box(gap,h+rise*.5,-.421,width,rise,depth,plaster);
      b.box(gap,h+rise,-.421,width+.15,.149,depth+.173,trim);
      for(let j=-1;j<=1;j++){
        const u=gap+j*.264*width;
        b.box(u,h+rise*.54,depth*.5-.421,.42,1.153,.09,0x553a27);
        b.box(u,h+rise*.54-.577,depth*.5-.351,.55,.081,.213,trim);
      }
    }
  });
}

function village(b) {
  courtyard(b,8.5,11,-1.12,0);
  courtyard(b,6.45,-12,-1.37,1);
  courtyard(b,-15,-4,1.4,2);
  courtyard(b,-16,24,1.9,3);
  for(const section of [
    [10.46,15.04,9.48,22.62,1.78,0xc4996f],[9.48,22.62,12.93,29.39,1.93,0xcba075],
    [6.57,6.96,8.84,.91,2.18,0xb8885f],[7.34,-7.62,8.9,-3,1.96,0xd3a980],
    [5.72,-16.37,8.18,-23.92,2.28,0xc4956d],
    [-15.72,.39,-14.55,9,2.29,0xc39d70],[-14.63,12.05,-17.48,19.74,1.93,0xc9a16d],
    [-14.24,-8.36,-15.63,-16.93,2.09,0xb88765],[-15.63,-16.93,-13.82,-23.03,1.72,0xc49b77],
    [8.42,-28.21,19.25,-29.27,4.95,0xbf9269,true],[-12.84,-27.87,-23.78,-26.44,4.54,0xcb9d6e,true],
    [16.61,-36.37,12.76,-45.56,1.87,0xbf9269],[-15.1,-33.8,-12.09,-41.66,1.6,0xd2aa79],
    [12.93,29.39,17.62,31.14,1.25,0xc39972],[21.63,33.51,31.83,36.64,1.56,0xb9895f],
    [-11.06,-50.46,-8.91,-59.23,1.28,0xc4976a],[-8.91,-59.23,-9.66,-64.51,1.64,0xc59a75],
    [-9.14,-68.16,-2.54,-69.32,1.62,0xc19972],[-2.54,-69.32,-.31,-74.26,1.32,0xd3af89]
  ])gardenWall(b,...section);
  for(const house of [
    [20.78,17.53,-1.36,9.44,7,4.64,2],[21.34,26.39,-.88,7.28,6.61,3.41,3],
    [24.48,-2.93,-1.43,12.19,8.85,4.37,0],[18.39,-17.79,-1.24,11.24,7.59,5.81,1],
    [27.56,-20.56,-.31,8.74,8.19,4.64,3],[28.79,-30.5,-1.26,12.66,8.41,6.36,2],
    [-26.59,19.46,1.51,12.28,7.18,4.45,0],[-29.31,9.65,1.88,8.49,7.65,3.88,3],
    [-28.45,-10.67,1.21,9.65,9,4.51,2],[-23.32,-19.82,1.04,10.41,7.24,5.45,1],
    [-22.93,-36.36,.71,11.91,8.22,5.73,0],[-29.91,-42.8,.44,8.73,9,4.05,2],
    [17.43,-50.64,-.79,13.93,8,4.38,1],[25.71,-47.31,-.27,9.83,9.42,5,3],
    [-17.17,-60.35,1.42,9.22,6.21,3.42,0],
    [-5.81,-76.33,.195,10.17,6.34,3.94,3],[31.64,44.91,-1.74,9.43,7.85,3.62,0]
  ])villageHouse(b,...house);
  b.group(0,0,-28,0,()=>{
    archway(b,0,-.035,-.89,8.62,8.7,1.975,0xc69b76);
    archway(b,-5.775,-.235,-.83,5.21,5.48,1.677,0xba906b,true);
    gateTower(b,-10.8,.61,10.9,2.95);
    watchRoom(b,6.37,-.193,3.01);
  });
}

// East of the gardens the Al Qarah ridge is capped by a pale, nearly
// level limestone bed. Adjacent buttresses share the same weathering lines.
// Narrow gaps between them form deep vertical fissures at the foot of the hill.
function qarah(b) {
  function ledge(x,z,wide,deep,top,phase,main=false) {
    const sections=main?52:24;
    const strata=[[-3,1.42],[.9,1.28],[3.1,1.106],[4.7,1.025],[6.2,.97],
      [6.72,1.025],[7.2,.998],[9.5,.951],[11.68,.904],[12.14,.939],
      [14.66,.932],[16.38,.983],[16.94,.907],[18.19,.861],[18.94,.883],
      [20.79,.924],[21.76,.876],[22.58,.755],[22.62,.38],[22.64,.002]];
    const exponent=main?.51:.69;
    const facet=v=>Math.sign(v)*Math.abs(v)**exponent;
    const cap=top-22.64;
    b.relief(x,z,sections,strata.length-1,main?0xc6a377:0xd4b284,(u,v)=>{
      const a=2*PI*u;
      const [y,k]=strata[Math.round(v*(strata.length-1))];
      const notch=.042*cos(3*a+phase+y*.07)+.047*cos(7*a+phase*2)
        +.032*sin(a*9+phase+.4*v)+.022*cos(20*a-5*v);
      const offset=main?.69:1.12;
      const width=k*(1+notch*offset);
      const X=x+wide*facet(sin(a))*width+v*.813*sin(phase);
      const Z=z+deep*facet(cos(a))*width+v*.833*cos(phase*.71);
      const layer=y+Math.max(0,(y-12.14)/10.5)*cap;
      const Y=layer+.42*sin(Z*.162)+.24*sin(X*.38+Z*.061)+.12*cos(a*5+v);
      const light=.61+.391*Math.sqrt(v)+.12*sin(y*1.93)+.063*cos(Y*5.03)
        +Math.min(.085,notch*1.95)+(k<.89&&y>17?.096:0);
      return [X,Y,Z,light];
    });
  }
  ledge(76,-26,21,29,22.3,3.84,true);
  ledge(81,18,22,25,19.6,4.72,true);
  const r=randomSeed(7622);
  for(let i=0;i<17;i++){
    const z=-54+5.94*i+r()*2.22;
    const x=52+4.4*sin(.094*z)+2.72*r();
    const height=19.31+3.37*cos(z*.097)+2.66*r();
    ledge(x,z,4.2+r()*4.88,2.6+1.86*r(),height,2*PI*r());
    if(i%3!==1)ledge(x-5.32,z+1.23,2.71+2.3*r(),2.243+.88*r(),height-6.41,2*PI*r());
  }
}

const finds=stories[stops.ahsa].flatMap(task=>task.sites);
function nearFind(x,z) {
  return finds.some(p=>(x-p.x)**2+(z+p.along)**2<1.21);
}

// A small gap around each boundary keeps the roots out of foundations
// and the offshoots out of recessed doors. These are the actual rotated
// footprints used by the rider, in the first district's local coordinates.
function plantedOver(b,x,z,gap) {
  return b.blocks.some(wall=>{
    const u=x-wall.x,v=z-wall.z;
    return Math.abs(u*wall.cos-v*wall.sin)<wall.w+gap &&
      Math.abs(u*wall.sin+v*wall.cos)<wall.d+gap;
  });
}

// Young date offshoots grow in clumps around mature palms. The smallest
// crowns keep their leaves folded upwards. The two nearest the trail have
// visible ribs, while the far grove uses the coarsest frond geometry.
function offshoot(b,x,z,h,r,close=false) {
  const y=b.ground(x,z),habit=r(),angle=r()*tau;
  const n=close?17:9;
  const crown=[x,y+.09,z];
  b.shadow(x,y,z,h*.48,h*.43,.44);
  for(let j=0;j<n;j++){
    const age=.44+.54*(j+.46*r())/n;
    dateFrond(b,crown,h,age,angle+j*2.4+.24*r(),r(),.32+.68*r(),r(),close?2:0,habit,r,false);
  }
  tuft(b,x,y-.013,z,.61,0x697736,1,r);
}

// Follow the water down to the roots in shallow, irregular stone-edged
// planting beds. The low lip sits in the soil and is passable on foot.
function plantingBed(b,x0,z0,x1,z1,bow,r) {
  const length=Math.hypot(x1-x0,z1-z0);
  const steps=Math.ceil(length/.56);
  const nx=(z1-z0)/length,nz=(x0-x1)/length;
  const at=(t,side)=>{
    const offset=bow*sin(PI*t)+.08*sin(length*t*1.47)+side;
    const x=x0+(x1-x0)*t+nx*offset,z=z0+(z1-z0)*t+nz*offset;
    return [x,b.ground(x,z),z];
  };
  for(let j=0;j<steps;j++){
    const t=(j+.5)/steps;
    const [x,y,z]=at(t,0);
    const depth=.13+.095*r(),h=.092+r()*.154;
    const paint=color(r()>.34?0xb99a6a:0x8f7856,.83+.32*r());
    const width=.44+.097*r();
    b.patch(x,z,4,4,paint,(u,v)=>{
      const end=2*u-1,side=2*v-1;
      const [dx,dy,dz]=at(t+end*width/steps,depth*side+.022*cos(j));
      const edge=Math.max(Math.abs(end),Math.abs(side));
      return [dx,dy-.079*edge+h*(1-edge**4)*(.91+.08*cos(j+end*.55)),dz,
        .69+.39*(1-edge)+.13*sin(7*j+u)];
    });
    const side=j%3?1:-1;
    b.shadow(x,y,z,.72,.75,.31);
    for(let k=0;k<3;k++){
      const [u,v,w]=at(t+.23*r()/steps,side*(.29+.73*r()));
      tuft(b,u,v-.036,w,(.32+.44*r())*(side<0?.61:1.13),
        [0x829246,0x5d7337,0x9b9956][k],k===1?3:0,r);
    }
  }
}

function outerGardens(b,trees) {
  const r=randomSeed(867519);
  const green=[0x8d984d,0x708846,0x596d33,0x80894a,0x9d964c,0x718d53];
  // Interplant the outer rows rather than scattering separate palms on
  // bare earth. The moist bed thins out on the way to the coastal road.
  for(const [x,z,h] of trees){
    const y=b.ground(x,z);
    b.shadow(x,y,z,h*.148,h*.139,.45);
    if(Math.abs(x)<13&&z>-30&&z<27)continue;
    const radius=1.25+1.32*r();
    const dense=(Math.abs(x)<27&&z<47)||Math.abs(x)<14;
    const n=dense?15:8;
    const angle=r()*tau;
    b.shadow(x,y,z,radius*1.43,radius*.84,.27,angle);
    for(let j=0;j<n;j++){
      const a=angle+2.4*j, d=radius*Math.sqrt((j+r())/n);
      const u=x+d*sin(a),v=z+d*.81*cos(a);
      if(Math.abs(u-pathX(-v))<2.33||nearFind(u,v))continue;
      if(Math.abs(v)<52&&Math.abs(u-canalX(-v))<2.04)continue;
      const size=(.81+.55*r())*(1-.47*d/radius);
      tuft(b,u,b.ground(u,v)-.036,v,size,green[Math.floor(r()*green.length)],j%4,r);
      if(j===4&&r()<.48)offshoot(b,u,v,2.17+1.66*r(),r);
    }
  }
  for(const bed of [
    [7.58,17.05,8.33,23.61,-.47],[8.33,23.61,11.64,29.72,-.53],
    [11.64,29.72,19.87,34.27,.89],[3.19,30.66,4.97,40.17,-.42],
    [8.06,36.66,21.46,41.61,.94],[22.57,39.44,32.81,44.21,1.21],
    [-11.34,29.83,-18.87,38.85,.51],[-18.87,38.85,-30.45,39.66,.24],
    [-10.82,-33.74,-11.29,-44.21,.77],[-11.29,-44.21,-17.92,-50.96,-.86],
    [6.24,-32.41,8.84,-42.18,.87],[8.84,-42.18,8.61,-47.22,.21],
    [-3.49,-48.86,-4.21,-57.74,-.55],[-4.21,-57.74,-9.52,-62.54,-.76],
    [4.26,-50.14,6.66,-57.4,-.44],[6.66,-57.4,9.49,-64.25,.34],
    [-7.32,-65.91,.12,-67.91,-.74]
  ])plantingBed(b,...bed,r);
  for(const [x,z,h] of [
    [4.28,24.48,4.72],[-4.17,24.22,3.03],[6.76,26.49,3.98],
    [8.14,22.81,3.12],[9.58,28.97,3.43],[13.41,32.07,4.76],[18.52,34.76,3.8],
    [-3.56,-39.1,3.8],[4.57,-40.29,4.53],[-3.31,-50.65,3.6],[5.18,-53.97,3.7],
    [-3.84,-60.85,4.14],[-.34,-64.16,4.43],[1.93,-73.65,4.27]
  ])offshoot(b,x,z,h,r,Math.abs(x)<5&&z>20);
}

// Keep the reverse view from ending on an empty plain. Beyond the start
// of the ride a farm lane bends between plots, with tall palms above a
// lower orchard and two houses set back behind the irrigation walls.
function farOrchard(b) {
  const r=randomSeed(425916);
  // Leave the full camera orbit clear beyond the last playable metre.
  for(const wall of [
    [-34,74.2,-16.2,75.7,1.75,0xc29568],[-16.2,75.7,-3.4,79.2,1.43,0xcda77a],
    [-3.4,79.2,1.1,90.5,1.62,0xd1a77c],[3.74,77.2,15.35,74.6,1.68,0xc49b70],
    [15.35,74.6,34.8,78.24,2.03,0xbd8f68]
  ])gardenWall(b,...wall);
  villageHouse(b,-16.17,90.33,2.82,12.5,8.37,4.53,1);
  villageHouse(b,16.23,88.6,-2.86,9.85,6.44,4.02,2);
  for(let row=0;row<2;row++){
    for(let j=0;j<10;j++){
      const x=-32+j*7.03+r()*2.84, z=78.6+r()*5.51+row*19.03;
      const y=b.ground(x,z), height=7.24+6.47*r(), angle=tau*r(), habit=r();
      const center=t=>[x+sin(angle)*t*t,y+height*.74*t,z+cos(angle)*t*t], crown=center(1);
      if(row)b.beam([x,y-.27,z],crown,.031*height,0x846143,7,height*.023);
      else dateTrunk(b,center,height*.029,height*.74,0,angle,randomSeed(1230+j));
      for(let i=0;i<15;i++){
        dateFrond(b,crown,height,(i+.5)/15,angle+i*2.4,r(),r(),r(),0,habit,r,i<2);
      }
      if(!row)offshoot(b,x+.66,z-1.47,3.21+1.83*r(),r);
    }
  }
}

function orchard(b) {
  const r=randomSeed(21975);
  const trees=[];
  function palm(x,z,h) {
    b.palm(x,b.ground(x,z)-.064,z,h);
    trees.push([x,z,h]);
  }
  // Mature trees stand clear of the three bridge decks, the six finds,
  // the water wheel and the awning. Lower crowns fill the far bank.
  for(const [x,z,h] of [
    [4.28,15.52,10.37],[5.62,4.69,9.26],[4.28,-4.83,10.76],
    [7.22,21.84,8.11],[4.72,28.79,10.64],[3.99,-18.37,8.35],
    [-3.95,13.72,10.03],[-4.16,4.03,8.73],[-3.14,-9.48,10.32],[-3.53,-19.16,8.8],
    [-12.02,23.03,9.88],[-12.82,13.43,8.72],[-12.64,6.53,8.42],[-12.4,-12.25,10.61],
    [12.35,-21.67,10.74],[13.67,.91,11.53],[14.89,4.58,10.24],
    [-3.16,-35.65,9.1],[5.26,-38.7,10.13],[6.12,-44.32,7.81],[-3.69,-44.76,8.74],
    [3.92,-49.84,9.63],[-3.69,-52.48,9.01],[5.96,-58.4,8.88],
    [-.59,-62.36,9.46],[-4.9,-63.28,6.38],[1.46,-70.45,7.12],
    [9.82,33.04,8.61],[5.82,37.66,6.94],[7.51,42.64,10.72],[3.96,48.28,7.45],
    [15.53,37.31,8.48],[21.29,41.05,11.26],[17.47,43.64,7.13],[11.37,46.89,9.57],
    [9.62,-35.83,9.89],[10.58,-42.07,7.26],[7.37,-53.21,9.26],[9.75,-60.41,6.01],
    [-3.83,-57.67,7.88],[-2.78,-66.28,10.71],[-7.21,-66.56,7.41],
    [1.68,-77.62,9.62],[-2.82,-80.96,11.34],[-9.71,-81.53,7.45]
  ])palm(x,z,h);
  for(const z of [41.5,35.6,30.1,22.95,17.81,11.04,6.07,1.93,-6.44,-11.23,-17.82,
    -23.41,-35.7,-41.21,-47.38,-54.52]) {
    const x=canalX(-z)-2.62-.82*r();
    if(!plantedOver(b,x,z,1.08))palm(x,z,8.25+3.45*r());
  }
  // Plots are irrigated in short, slightly offset rows. Far groves use
  // the coarser trunk and pinna geometry selected by Scenery.palm.
  for(const side of [-1,1]){
    for(let row=0;row<5;row++){
      const offset=8*r();
      for(let i=0;i<14;i++){
        const z=-65+offset+i*8.31+6.18*r()+1.46*sin(i+row);
        const x=side*(10.87+row*6.41+sin(.108*z+row*.31)*2.24+5.44*r());
        if(r()<.29||plantedOver(b,x,z,2.44))continue;
        palm(x,z,6.18+6.85*r());
      }
    }
  }
  outerGardens(b,trees);
}

function bankRushes(b) {
  const r=randomSeed(7878);
  // The rushes follow the water. Short sedges and bleached grasses give
  // way to deeper green clumps in the shaded soil under the orchard.
  for(let i=0;i<141;i++){
    const z=-35+72*r();
    const side=i%5?-1:1;
    if([-31,-1.5,27].some(deck=>Math.abs(z-deck)<1.86))continue;
    if(side===1 && z>3 && z<16)continue;
    const x=canalX(-z)+side*(1.79+2.52*r()**2);
    if(Math.abs(x)<2.84)continue;
    const height=.19+.65*r();
    for(let j=0;j<5;j++){
      const dx=x+.771*(r()-.5),dz=z+1.6*(r()-.5);
      const d=Math.abs(canalX(-dz)-dx);
      if(d<1.12||Math.abs(dx)<2.67||nearFind(dx,dz))continue;
      const y=d<1.99?-.203:b.ground(dx,dz)-.029;
      const h=height*(.41+.93*r());
      tuft(b,dx,y,dz,h,[0x6b7b37,0x738543,0x93914a,0xa59b56,0x778043][j],d<2.32?1:j%4,r);
      if(j===0&&d>2.02)b.shadow(dx,y+.026,dz,h*1.47,h*1.91,.24);
    }
  }
  for(const [x,z] of [[-12.34,16.14],[-11.71,11.06],[-11.94,4.41],[-11.04,-8.65],
    [-11.74,-20.63],[7.94,18.25],[6.84,1.77],[5.36,-20.04],[-11.87,23.61],[6.15,-35.96]]) {
    const y=b.ground(x,z);
    b.shadow(x,y,z,2.62,2.38,.29);
    for(let i=0;i<48;i++){
      const t=2*PI*r(),d=Math.sqrt(r());
      const dx=x+1.83*d*sin(t),dz=z+2.01*d*cos(t);
      if(Math.abs(dx-canalX(-dz))<2.02||plantedOver(b,dx,dz,.16)||nearFind(dx,dz))continue;
      const h=(1.14-.52*d)*(.66+.55*r());
      tuft(b,dx,b.ground(dx,dz)-.039,dz,h,[0x5d773d,0x768d52,0x718744,0x98a457][i%4],i%4,r);
    }
  }
}

// Flat limestone blocks line the irrigation channel. Individual beds tip
// and chip in different directions, but the stained foot of every block
// meets the same water plane. Shallow undercuts hold the darkest deposits.
function canalStone(b,x,z,rx,ry,rz,tint,yaw,pitch,roll) {
  const phase=x*2.47+z*1.73+ry*17.2;
  const power=.545+.175*cos(phase), top=ry-.18;
  const rounded=t=>Math.sign(t)*Math.abs(t)**power;
  const c=cos(yaw),s=sin(yaw);
  const bands=[
    [-.384,.731,.26],[-.133,1,.39],[-.067,.957,.53],
    [-.032,1,.789],[top-.063,.892,.934],[top,.486,1.147],[top+.009,0,1.062]
  ];
  b.patch(x,z,12,bands.length-1,tint,(u,v)=>{
    const [y,r,light]=bands[Math.round(v*(bands.length-1))];
    const a=u*tau+.121*sin(4*v+phase);
    const chip=Math.max(0,cos(4*a+phase+v))**6;
    const edge=.103*sin(3*a+phase)+.091*cos(5*a+3*phase+v*3)-chip*.17;
    const d=r*(1+edge+.037*sin(a*5+v*11));
    const dx=rx*(rounded(sin(a))*d+.188*v*cos(phase));
    const dz=rz*(rounded(cos(a))*d+.096*v*sin(phase));
    const slope=r*(rz*pitch*cos(a)+rx*roll*sin(a))*.63;
    const h=y+r*(.016*sin(3*a+phase+v*2)-.011*chip)+slope*Math.max(0,v*2-1);
    return [x+dx*c+dz*s,h,z+dz*c-dx*s,light+edge*r*.58];
  });
}

function canalEdges(b) {
  const r=randomSeed(807);
  for(let i=0;i<50;i++){
    const z=24.6-i*1.013+.73*r(),side=i%3?-1:1;
    if(Math.abs(z+1.5)<1.94||side===1&&z>3&&z<16)continue;
    const x=canalX(-z)+side*(1.276+.185*r());
    if(nearFind(x,z))continue;
    sedge(b,x,-.182,z,.227+.369*r(),r);
    // Lighter chips of limestone settle in pockets at the waterline.
    if(r()<.51)b.stone(x+side*.155,-.256,z+.132,.161,.173,.201,0xab936c,0,i);
  }
  for(const [x,z] of [[4.28,15.52],[5.62,4.69],[4.28,-4.83],[-3.95,13.72],[-4.16,4.03],
    [-3.14,-9.48],[-3.53,-19.16],[-12.82,13.43],[-12.64,6.53]]){
    for(let i=0;i<3;i++){
      const a=r()*tau,d=.491+.534*r(),u=x+d*sin(a),v=z+d*cos(a);
      if(Math.abs(u)<2.85||Math.abs(u-canalX(-v))<2.08||nearFind(u,v)||plantedOver(b,u,v,.103))continue;
      sedge(b,u,b.ground(u,v)-.023,v,.26+.312*r(),r);
    }
  }
}

export function buildOasis(b) {
  const r=b.rand;
  const bank=randomSeed(9281);
  for(let k=-48; k<50; k+=.75) {
    const x=canalX(-k);
    for (const sign of [-1,1]) {
      const dx=sign*(1.76+r()*.12);
      const width=.31+r()*.17,height=.31+r()*.17;
      const pigment=r()>.5?0xbca586:0xd5bc98;
      const z=k+.147*(bank()-.5),depth=.48+bank()*.19,tint=color(pigment,.88+.21*bank());
      const yaw=r()*.76-.38,pitch=.53*(bank()-.5),roll=.19*(bank()-.5);
      if(Math.abs(k)<35)canalStone(b,x+dx,z,width,height,depth,tint,yaw,pitch,roll);
      else b.stone(x+dx,-.18,z,width,height,depth,tint,0,yaw,pitch,roll);
      if(r()>.33)b.grass(x+sign*1.52,-.155,k,.34+r()*.46,r()>.5?0x6c863a:0x8d984a,1);
      if(bank()>.68){
        b.stone(x+sign*1.41,-.194,k+.24,.16,.11+bank()*.147,.279,0x81725d,0,k);
        if(bank()>.37)tuft(b,x+sign*1.36,-.203,k+.24,.52+.48*bank(),0x86943d,1,bank);
      }
    }
  }
  bridge(b, -1.5);
  bridge(b, 27);
  bridge(b, -31);
  village(b);
  for(const {x,y,z} of canalLights)bankLantern(b,x,y,z);
  waterGate(b);
  orchard(b);
  gardenFloor(b);
  bankRushes(b);
  canalEdges(b);
  farOrchard(b);
  qarah(b);
}

// The anchors also define the fixed navigation obstacles. Sails, rudders and
// the bow can pitch with the wave field without moving those anchors.
export function makeMoorings(scene,materials) {
  const fleet=anchorages.map(([x,z,yaw,k])=>{
    const b=new Scenery(stops.sea,materials);
    const rows=[[-3.13,0,.91],[-2.28,.51,.55],[-1.36,.71,.48],[.5,.79,.46],[1.52,.71,.52],[2.09,.54,.64]];
    const rail=([v,w,h],s,r)=>[s*w*(1-.33*r*r)*k,(h-(h+.29)*r)*k,v*k];
    for(let i=1;i<rows.length;i++) {
      const a=rows[i-1],d=rows[i];
      for(const side of [-1,1]){
        b.beam(rail(a,side,0),rail(d,side,0),.05*k,0xdfaa61);
        for(let j=0;j<4;j++){
          const u=j/4,v=(j+1)/4;
          b.quad(rail(a,side,u),rail(d,side,u),rail(d,side,v),rail(a,side,v),[0x744632,0x8a5434,0x975634,0x653224][j]);
        }
        b.beam(rail(d,side,.09),[0,.25*k,d[0]*k],.036*k,0x784839);
      }
      b.quad(rail(a,-1,.15),rail(d,-1,.15),rail(d,1,.15),rail(a,1,.15),0xad7451);
    }
    const aft=rows.at(-1);
    b.quad(rail(aft,-1,0),rail(aft,1,0),rail(aft,1,1),rail(aft,-1,1),0x68402f);
    b.cyl(0,2.5*k,-.12*k,.034*k,.09*k,5*k,0x844d33,7);
    const mast=[0,5*k,-.12*k];
    for(const side of [-1,1])b.beam(mast,rail(rows[3],side,0),.009,0x5b4838,5);
    b.beam(mast,rail(rows[0],1,0),.009,0x5b4838,5);
    b.beam([0,5.63*k,-1.53*k],[0,1.3*k,2.25*k],.045*k,0x884933);
    const sheet=(u,v)=>[-k*v*(.48+.60*(1-v)*Math.sin(u*Math.PI)),
      k*((5.59-4.29*u)*(1-v)+.93*v),k*((-1.46+3.71*u)*(1-v)-1.38*v)];
    for(let i=0;i<9;i++){
      const a=i/9,d=(i+1)/9;
      for(let j=0;j<5;j++){
        const v=j/5,h=(j+1)/5;
        if(j===4)b.tri(sheet(a,v),sheet(d,v),sheet(a,1),0xf3dfae);
        else b.quad(sheet(a,v),sheet(d,v),sheet(d,h),sheet(a,h),i%2?0xe8c993:0xf5e3b9);
        if(i%3===0)b.beam(sheet(a,v),sheet(a,h),.008*k,0xb19061,4);
      }
    }
    b.tri([0,4.65*k,-.28*k],[0,1.23*k,-1.53*k],[0,1.18*k,-2.63*k],0xffd992);
    b.beam(sheet(1,0),rail(aft,1,0),.013*k,0x654332,5);
    const ship=b.finish();
    ship.position.set(x,0,z+b.center);
    scene.add(ship);
    return {ship,yaw};
  });
  return state=>{
    for(const {ship,yaw} of fleet) {
      ship.visible=Math.abs(ship.position.z+state.s)<145;
      if(!ship.visible)continue;
      const {x,z}=ship.position;
      const wave=floatHull(x,z,-yaw,state.time);
      const scale=state.reduced?0:1;
      ship.rotation.set(wave.pitch*.64*scale,yaw+.028*Math.sin(x+.39*state.time)*scale,wave.roll*.86*scale,'YXZ');
      ship.position.y=wave.y+.02;
    }
  };
}
