import * as T from './vendor/three.js';
import { joint } from './traveller.js';
import { sculpt, spline, bell } from './drapery.js';
import { places, stops, pointFor, spacing, mix, smooth, randomSeed } from './places.js';
import { actionProgress } from './experience.js';
import { waveY } from './tide.js';
import { catalogue } from './stories.js';
import { dhow } from './eastern.js';

const tau=2*Math.PI;
const {sin,cos}=Math;
// One travel limit for the crank, the rake and the first outgoing ripple.
export function gateLift(progress) {
  return smooth(0,.24,progress);
}

function channel(scene,materials) {
  const root=new T.Group();
  const pos=[],triangles=[];
  const slices=116,columns=7;
  function bank(u,side){
    const x=mix(-2.76,-3.65,smooth(0,.29,u))+.17*sin(u*tau*1.6);
    return [x+side*(.173+.06*u),.063-.035*u,5.08+8.87*u];
  }
  joint(root,materials,0,0,0,b=>{
    for(let j=0;j<45;j++) {
      const u=j/45,v=(j+1)/45;
      b.quad(bank(u,-1),bank(u,1),bank(v,1),bank(v,-1),0x8d6445);
      for(const side of [-1,1]) {
        const [x,y,z]=bank(u,side);
        b.stone(x+.045*side,y-.027,z,.097,.076,.137,j%2?0xbb8553:0xa07d5f,1,.31*sin(j));
      }
    }
    // Line the sluice and the date palm's basin with dressed stone.
    for(let i=0;i<18;i++) {
      const a=i*tau/18;
      b.stone(-3.65+.72*cos(a),.068,14+.74*sin(a),.175,.118,.18,0xb28660,1,a);
    }
    for(const sign of [-1,1]){
      // The face stays open, so a rider approaching from the date gardens
      // can see where the channel is fed when the gate rises.
      const x=-2.74+.322*sign;
      const timber=[0x69442e,0x8e603e,0xa17047,0x855432,0x98643e];
      for(let j=0;j<5;j++)b.box(x,.115+.128*j,5.205,.184,.123,.54,timber[j]);
      b.box(x,.735,5.205,.219,.085,.59,0xba8853);
      b.box(x,.414,5.485,.064,.706,.044,0x4e3a2a);
      b.box(x,.483,5.331,.213,.947,.082,0x603c26);
      b.box(x-sign*.101,.583,5.301,.028,1.073,.184,0x483e35);
      for(let j=0;j<4;j++){
        const y=.16+j*.182;
        b.beam([x,y,5.50],[x,y,5.528],.016,0xc39258,7);
      }
      b.stone(x,.052,5.406,.15,.139,.242,0x8e6a4f,1,.2*sign);
    }
    b.box(-2.74,.84,5.333,.988,.117,.125,0x5a3a27);
    for(const x of [-3.062,-2.418]){
      b.beam([x,.84,5.39],[x,.84,5.426],.031,0xb58751,7);
    }
    b.box(-2.74,.93,5.278,.187,.136,.215,0x423c31);
    b.beam([-2.933,1.204,5.226],[-2.117,1.204,5.226],.053,0x483e36,10);
    for(let i=0;i<5;i++)b.cyl(-2.74,1.085+i*.043,5.287,.056,.056,.026,0xb08754,12);
  });
  // A narrow stream follows the same bend as the masonry. Its surface
  // breaks into small glints at the outlet and slows against the edges.
  for(let row=0;row<=slices;row++)for(let col=0;col<columns;col++){
    const [x,y,z]=bank(row/slices,2*col/(columns-1)-1);
    const k=pos.length/3;
    pos.push(x,y+.025,z);
    if(row&&col)triangles.push(k-columns-1,k-columns,k,k-columns-1,k,k-1);
  }
  const geo=new T.BufferGeometry();
  const colours=new T.BufferAttribute(new Float32Array(pos.length),3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',colours);
  geo.setIndex(triangles);
  const ribbon=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  const basin=new T.Mesh(new T.CircleGeometry(.64,24),new T.MeshBasicMaterial({color:0x42665d,side:T.DoubleSide}));
  basin.rotation.x=-Math.PI/2;
  basin.position.set(-3.65,.078,14);
  const shutter=joint(root,materials,-2.74,.32,5.241,b=>{
    for(let j=0;j<5;j++)b.box(.089*(j-2),0,0,.085,.537,.091,j%2?0x69432b:0x885632);
    for(const y of [-.202,.20]){
      b.box(0,y,.049,.446,.045,.027,0x393431);
      for(const x of [-.169,0,.169])b.beam([x,y,.055],[x,y,.078],.013,0xd1a064,8);
    }
    b.cyl(0,.597,.046,.025,.026,.798,0x574938,9);
    b.box(0,.252,0,.48,.071,.144,0xb78852);
    for(let i=0;i<9;i++)b.box(0,.31+i*.065,.075,.062,.015,.031,0xb38346);
  });
  root.add(ribbon,basin);
  root.position.y=places[0].height;
  scene.add(root);
  return (state,progress,sparkle)=>{
    const level=smooth(.024,.88,progress);
    shutter.position.y=.32+.434*gateLift(progress);
    const wet=Math.round(level*slices);
    ribbon.visible=wet>0;
    ribbon.geometry.setDrawRange(0,6*wet*(columns-1));
    if(wet){
      const t=state.time;
      for(let row=0;row<=wet;row++)for(let col=0;col<columns;col++){
        const edge=Math.abs(col-3)/3;
        const front=.65*row-6*t+sin(.21*row-2*t)+.9*edge;
        const crest=sin(front)*cos(1.53*col+.44*row-3.45*t);
        const glint=Math.max(0,crest-.61)**2*(row<9?3.2:1.64);
        const depth=(.76+.21*sin(.32*row+.22*col)+.13*crest)*(1-.61*edge*edge);
        colours.setXYZ(row*columns+col,.068*depth+glint,.14*depth+.94*glint,.137*depth+.88*glint);
      }
      colours.needsUpdate=true;
    }
    ribbon.material.color.setScalar(1-.69*state.night);
    basin.visible=progress>.81;
    basin.scale.setScalar(smooth(.81,1,progress));
    if(level>0)for(let j=0;j<23;j++){
      const u=(state.time*.49+j*.17)%1;
      if(u>level)continue;
      const [x,y,z]=bank(u,.64*sin(j*1.21));
      sparkle(x,y+root.position.y+.06,z,.097,0x87e8ff,.026);
    }
  };
}

// One indexed surface per moving part, sharing the rider's cloth material.
// Local -Z is the face. Each profile is in metres, from collar to hem.
const cut=[[1.478,.077,.076],[1.438,.182,.113],[1.374,.209,.126],
  [1.26,.195,.14],[1.08,.17,.117],[.94,.183,.133],[.8,.193,.15],
  [.61,.204,.155],[.37,.22,.176],[.195,.238,.194],[.126,.242,.197]];

function robe(b,tint,walking,shawl) {
  const cloth=(u,v)=>{
    const a=tau*u,x=sin(a),z=cos(a),[y,w,d]=spline(cut,v);
    const fold=.008*sin(8*a+3*v)+.005*cos(12*a-5*v)+.004*sin(5*a+9*v);
    const tuck=.008*sin(56*v+5*x-2*z)*bell(v,.38,.124);
    const ridge=fold*(.5+.72*v)+tuck;
    return [x*(w+ridge+(shawl?.036:0)*v*v)+.011*sin(4*v),y+.009*cos(a*5)*v*v,
      z*(d+ridge+(walking?.044:0)*v*v)-.019*(1-v),
      .99+Math.min(0,ridge)*14-.22*bell(v,.04,.08)-.12*v*v];
  };
  b.patch(32,24,cloth,tint,null,true);
  b.cord(t=>cloth(t,.973),.002,tint,32,4);
  if(shawl){
    // A narrow woven facing follows the same folds as the front panels.
    for(const s of [-1,1])b.patch(2,20,(u,v)=>{
      const p=cloth(.5+s*(.004+.009*u),.15+.844*v);
      p[2]-=.003;
      p[3]*=u===.5?1:.46;
      return p;
    },0xa58359);
    return;
  }
  b.patch(3,11,(u,v)=>{
    const p=cloth(.485+.03*u,.022+.327*v);
    p[2]-=.003;
    p[3]*=u===0||u===1?.78:1;
    return p;
  },tint);
  for(const v of [.084,.154,.224]){
    const p=cloth(.5,v);
    b.oval([p[0],p[1],p[2]-.005],[.005,.005,.002],0xe0d9c7,null,6,3);
  }
  b.loft([[1.503,.077,.079,0,-.017],[1.464,.09,.093,0,-.015],
    [1.453,.093,.096,0,-.015]],16,tint,null,1);
}

function face(b,skin,cap,beard,wrapped,shawl) {
  b.loft([[.21,.054,.063,0,0],[.17,.087,.094,0,0],[.118,.088,.099,0,0],
    [.088,.085,.096,0,0],[.064,.08,.101,0,0],[.029,.069,.082,0,-.019],
    [.003,.048,.055,0,-.041],[-.01,.02,.029,0,-.054]],20,skin,null,1);
  b.loft([[.12,.006,.006,0,-.093,1],[.072,.011,.014,0,-.105,1],
    [.06,.017,.014,0,-.109,.99],[.053,.016,.011,0,-.10,.74]],8,skin,null,1);
  b.patch(18,4,(u,v)=>{
    const a=(u-.5)*3.94;
    const edge=.059+.044*bell(Math.abs(a),1.48,.34)+.005*cos(8*a);
    return [(.092-.006*v)*sin(a),mix(.158,edge,v),(.104-.003*v)*cos(a),.73+.24*v];
  },shawl?cap:beard);
  for(const s of [-1,1]){
    b.oval([s*.083,.082,0],[.014,.029,.017],skin,null,8,5);
    b.cord(t=>[s*(.013+.044*t),.111+.004*sin(t*3.6),-.1+.021*t*t],
      .0038,beard??0x4a3029,5,4);
    b.cord(t=>[s*(.019+.034*t),.092+.003*sin(t*3.1),-.095+.015*t*t],
      .0028,0x352823,5,4);
  }
  if(shawl){
    b.cord(t=>[(t-.5)*.041,.034-.004*sin(t*Math.PI),-.108+.005*(2*t-1)**2],
      .0029,0x763a32,6,4);
    // A close inner hood around the forehead and jaw. The outer folds flare
    // over the shoulders and follow the turn of the head.
    b.loft([[.239,.006,.007],[.226,.067,.075],[.208,.092,.103],
      [.165,.101,.113],[.144,.1,.111]],16,cap,null,1);
    b.patch(24,14,(u,v)=>{
      const a=(u-.5)*(4.61+.79*v+1.1*smooth(.4,.64,v));
      const fold=.006*sin(a*8+v*7)+.004*sin(17*a+v);
      const width=.097+.067*v**3+fold;
      return [width*sin(a),.165-.367*v+.034*sin(a)*v,
        (.115+.062*v*v+fold)*cos(a)-.025*v,.94+9*fold-.13*v];
    },cap);
    b.patch(16,6,(u,v)=>{
      const a=(u-.5)*2.19,r=.126+.024*v;
      return [r*sin(a),.089*sin(a)**2-.025-v*.102+.021*sin(a)*v,
        -r*cos(a)-.027*v,.75+.18*sin(9*v+2*a)];
    },cap);
    return;
  }
  // Let the beard climb back up both cheeks, leaving the mouth exposed.
  b.patch(20,6,(u,v)=>{
    const a=(u-.5)*4.2,s=sin(a),z=cos(a);
    const y=.036+.078*s**4-.018*bell(a,0,.34);
    return [s*(.083-.024*v*v),mix(y,-.022+.045*s*s,v),
      -z*(.102-.042*v*v)-.046*v*v,.95-.35*v];
  },beard);
  b.cord(t=>[(t-.5)*.071,.04-.012*(2*t-1)**2,-.102+.006*(2*t-1)**2],.005,beard,8,4);
  b.cord(t=>[(t-.5)*.048,.026,-.102+.004*(2*t-1)**2],.0025,0x643a2d,6,4);
  b.loft([[.23,.002,.002],[.221,.066,.069],[.204,.088,.096],
    [.164,.095,.107],[.14,.096,.107]],20,cap,null,1);
  for(let i=0;i<(wrapped?3:2);i++)b.cord(t=>{
    const a=t*tau;
    return [.096*sin(a),.145+i*(wrapped?.016:.009)+
      (wrapped?.014*sin(a+i*1.65):.004*cos(a)),.107*cos(a)];
  },wrapped?.012:.0025,cap,20,5);
}

function sleeve(b,s,tint,skin,bent,offsetX=0,offsetY=0) {
  const path=[[0,.064,0],[.012*s,.015,0],[.041*s,-.136,.013],
    [.06*s,-.255,-.006],bent?[.046*s,-.29,-.081]:[.056*s,-.343,-.029],
    bent?[.015*s,-.303,-.205]:[.043*s,-.47,-.055],
    bent?[-.01*s,-.31,-.304]:[.039*s,-.557,-.087]];
  for(const p of path){p[0]+=offsetX;p[1]+=offsetY;}
  b.cord(t=>spline(path,t),(t,u)=>{
    const wrinkle=.004*sin(52*t+2*sin(tau*u))+.003*cos(5*tau*u+6*t);
    return (.084-.025*t+wrinkle-.013*smooth(.86,.92,t))*Math.sqrt(.01+smooth(0,.18,t));
  },tint,18,12);
  const [x,y,z]=path[6];
  // The cuff follows the forearm, including when a resident lifts a cup.
  b.cord(t=>spline(path,.915+.086*t),t=>.047+.003*cos(t*tau),tint,4,12);
  const hand=(a,h,d)=>[x+a*s,y+(bent?h:-d),z+(bent?-d:-h)];
  b.oval(hand(0,0,.04),bent?[.036,.023,.064]:[.036,.064,.023],skin,null,8,5);
  b.cord(t=>hand(-.022-.022*t,.007,.034+.055*t),.012,skin,3,5);
  for(let i=0;i<4;i++)b.cord(t=>hand((i-1.5)*.015,-.018*t*t,.076+(.058-.005*Math.abs(i-1))*t),
    t=>.009-.002*t,skin,3,5);
}

function shoe(b,s,skin,x=0,z=0) {
  b.loft([[.23,.051,.054,x,z],[.073,.043,.055,x,z],[.054,.052,.101,x,z-.038],
    [.025,.056,.129,x,z-.055]],10,skin,null,1);
  b.oval([x,.017,z-.052],[.064,.017,.146],0x42342a,null,10,5);
  b.cord(t=>[x+.06*cos(Math.PI*t),.018+.049*sin(Math.PI*t),z-.08+.01*s*cos(Math.PI*t)],
    .016,0x674431,7,5);
}

// The arched handles lie between thumb and fingers. A darker weft catches
// the changing light on the lower part of the woven palm basket.
function shoppingBag(b) {
  for(const side of [-1,1])b.cord(t=>[.036+side*.058*(2*t-1)**2,
    -.793+.167*sin(Math.PI*t),-.083+.117*cos(Math.PI*t)],.008,0x8d572d,10,5);
  b.loft([[-.785,.08,.146,.036,-.083],[-.927,.076,.131,.036,-.083],
    [-.993,.061,.119,.036,-.083],[-.995,.002,.002,.036,-.083]],14,0xc99755,null,1);
  b.oval([.036,-.785,-.083],[.08,.006,.146],0x583919,null,14,4);
  for(let j=0;j<5;j++)b.cord(t=>[.036+(.079-.002*j)*sin(t*tau),
    -.786-.042*j+.002*sin(t*tau*9),-.083+(.146-.005*j)*cos(t*tau)],
    j?.004:.007,j===3?0x7a3627:0x915828,16,4);
}

function resident(root,materials,name,tint,skin,cap,beard,pose,carry) {
  const shawl=pose==='basket',walking=shawl||pose==='walk',fishing=pose==='net';
  const mobile=s=>walking||fishing||(s===1&&pose!=='listen');
  const figure=new T.Group();
  root.add(figure);
  const body=sculpt(figure,materials,name,0,0,0,b=>{
    robe(b,tint,walking,shawl);
    b.loft([[1.59,.066,.065,0,-.016,.78],[1.473,.069,.071,0,-.016,.62]],12,skin);
    if(!walking)for(const s of [-1,1]){
      shoe(b,s,skin,.099*s,.036*s);
      if(!mobile(s))sleeve(b,s,tint,skin,false,.182*s,1.375);
    }
  });
  const head=sculpt(body,materials,name+' · head',0,1.525,-.018,
    b=>{
      face(b,skin,cap,beard,fishing||pose==='talk'||pose==='shore',shawl);
      if(pose==='host'||pose==='well'){
        for(const y of [.164,.18])b.cord(t=>[.103*sin(t*tau),y+.007*cos(t*tau),.113*cos(t*tau)],
          .009,0x302824,24,6);
        // A short folded end clears the collar as the wearer looks around.
        b.patch(24,9,(u,v)=>{
          const a=(u-.5)*(4.41-1.7*v),fold=.009*v*sin(a*9+2*v);
          return [(.099+.073*v*v+fold)*sin(a),.17-v*(.254-.035*cos(4*u)),
            (.11+fold+.054*v)*cos(a)+.023*v,.94+fold*11];
        },cap,pose==='host'?[1,1,.68,.88]:null);
      }
    });
  const arms=[-1,1].map(s=>mobile(s)&&sculpt(body,materials,name+' · sleeve',.182*s,1.375,0,
    b=>{
      sleeve(b,s,tint,skin,!walking);
      if(s===1)carry?.(b);
    }));
  joint(figure,materials,0,0,0,b=>{
    b.shadow(0,-.009,0,.41,.34,.29);
    if(!walking)for(const s of [-1,1])b.shadow(.099*s,-.012,.036*s-.057,.097,.186,.56);
  });
  // Only the top tier refreshes sun shadows as the actors walk. Ground
  // contact remains visible even with the lower tiers' cached sun atlas.
  function sunlight(tier) {
    const live=tier===3;
    body.castShadow=head.castShadow=live;
    if(arms[0])arms[0].castShadow=live;
    if(arms[1])arms[1].castShadow=live;
  }
  return {figure,body,head,arms,pose,sunlight};
}

// Test around eye height when the camera turns in a narrow street. Figure
// positions are local to the district except for the residents in the scene.
function clearView(state,camera,figure,parent=null) {
  const p=figure.position,x=p.x,y=p.y+(parent?.position.y??0),z=p.z+(parent?.position.z??0);
  const c=camera.position;
  return (x-state.x)**2+(z+state.s)**2>.55&&
    (x-c.x)**2+(y+1.19-c.y)**2+(z-c.z)**2>1.5;
}

// Work is built into the sleeve's indexed surface. The dates and the handle,
// for instance, stay attached to the same hand in every pose.
function dateBasket(b) {
  b.cord(t=>[-.008+.144*cos(t*Math.PI),-.45+.138*sin(t*Math.PI),-.39],.009,0xa97640,14,5);
  b.loft([[-.448,.144,.123,-.008,-.39],[-.495,.138,.119,-.008,-.39],
    [-.567,.09,.072,-.008,-.39],[-.57,.002,.002,-.008,-.39]],16,0xb58449,null,1);
  b.cord(t=>[.144*sin(t*tau)-.008,-.45,-.39+.123*cos(t*tau)],.008,0xdfb16b,18,5);
  b.oval([-.008,-.451,-.39],[.139,.035,.119],0x713722,null,14,4);
  for(let i=0;i<23;i++){
    const r=Math.sqrt(i/24),a=i*2.4;
    b.oval([-.008+.116*r*sin(a),-.406-.029*r*r,-.39+.095*r*cos(a)],
      [.015,.014,.022],i%3?0x924421:0xbe7130,null,6,4);
  }
}

function finjan(b) {
  b.loft([[-.212,.001,.001,-.009,-.387],[-.211,.043,.043,-.009,-.387],
    [-.234,.036,.036,-.009,-.387],[-.28,.024,.024,-.009,-.387],
    [-.289,.027,.027,-.009,-.387]],14,0xfff3d6,null,1);
  for(const [y,r] of [[-.212,.043],[-.222,.04]])b.cord(t=>[-.009+r*sin(t*tau),y,-.387+r*cos(t*tau)],
    .0024,0xc78939,16,4);
}

function waterJar(b) {
  b.loft([[-.147,.035,.035,-.01,-.381],[-.183,.031,.031,-.01,-.381],
    [-.216,.081,.081,-.01,-.381],[-.268,.065,.065,-.01,-.381],
    [-.29,.043,.043,-.01,-.381]],14,0xbb7652);
  b.cord(t=>[-.01+.035*sin(t*tau),-.147,-.381+.035*cos(t*tau)],.006,0xd2946c,14,5);
  b.cord(t=>[.014+.072*sin(Math.PI*t),-.171-.093*t,-.381],.008,0xb96d40,9,5);
}

function orange(b) {
  b.oval([-.01,-.248,-.376],[.046,.044,.046],0xe18b21);
  b.cord(t=>[-.01-.015*t,-.211+.024*t,-.376],.003,0x6c5731,3,4);
  b.oval([-.045,-.196,-.376],[.027,.005,.013],0x557136,null,6,4);
}

function honeyPot(b) {
  b.loft([[-.176,.052,.052,-.01,-.385],[-.21,.064,.064,-.01,-.385],
    [-.271,.059,.059,-.01,-.385],[-.29,.043,.043,-.01,-.385]],14,0x985122);
  b.oval([-.01,-.177,-.385],[.057,.015,.057],0xd8b37b,null,12,5);
  for(const y of [-.189,-.197])b.cord(t=>[-.01+.062*sin(t*tau),y,-.385+.062*cos(t*tau)],
    .004,0x604128,14,4);
}

function fishingRod(b) {
  b.cord(t=>[-.01,-.335+.55*t-.21*t*t,-.241-2.54*t],t=>.017-.013*t,0xba8445,16,6);
  b.cord(t=>[-.01,-.313+.05*t,-.332-.255*t],.021,0x604535,4,7);
  b.cord(t=>[-.01,.005-2*t,-2.781-.21*t*t],.0027,0xdfd5bc,6,3);
}

function neighbours(scene,materials) {
  const residents=[];
  const rangeSquared=[24,40,76,96].map(radius=>radius*radius);
  const walk=passerby(scene,materials,false),browse=passerby(scene,materials,true);
  function visit(person,index,x,y,z,yaw,scale,pose,level=2) {
    person.schedule[index]={x,y:places[index].height+y,z:z-index*spacing,yaw,scale,pose,level};
  }
  function place(index,x,y,z,yaw,scale,...details) {
    const person=resident(scene,materials,...details);
    person.figure.visible=false;
    person.schedule={};
    visit(person,index,x,y,z,yaw,scale,person.pose,person.pose==='listen'?1:0);
    residents.push(person);
    return person;
  }
  // Local metre coordinates match the courtyard shade, tent rug, well rim,
  // citrus stall, guest-room carpet and the planked western landing.
  const grower=place(stops.ahsa,8.57,0,12.5,2.08,.97,
    'Date grower',0x9a896a,0x9b5938,0xe6d0aa,0x43332e,'dates',dateBasket);
  const host=place(stops.najd,-6.9,.057,7.36,-1.98,1.02,
    'Coffee host',0xeee5ce,0xa76442,0xf4e3d6,0x3f3329,'host',finjan);
  const bearer=place(stops.hail,-6.99,0,11.09,-1.26,.95,
    'Water bearer',0xb7a286,0x965a36,0xe7dcc5,0x5b4b41,'well',waterJar);
  const friend=place(stops.hail,-5.17,0,10.55,1.83,1.03,
    'Neighbour',0xdcd4be,0xb57345,0x836455,0x362c26,'listen');
  place(stops.alula,9.38,0,9.12,2.67,.99,
    'Citrus grower',0x6e7761,0x995b44,0xd3b37b,0x564235,'fruit',orange);
  place(stops.asir,5.636,.329,-.127,2.71,.96,
    'Honey seller',0xc4b696,0x945235,0xf0e3c1,0x3a2b25,'honey',honeyPot);
  place(stops.sea,-3.89,.354,-57.85,2.18,.98,
    'Shore angler',0x637f82,0x864f35,0xd8c49e,0x493934,'shore',fishingRod);
  // Only one district performs at a time. Reuse its visitors and their
  // carried props elsewhere without cloning meshes or uploading new skin.
  visit(host,stops.eastern,-7.58,.006,6.12,-2.46,1.02,'coffee',1);
  visit(friend,stops.eastern,-6.71,.006,7.23,.68,.99,'listen',1);
  visit(bearer,stops.jeddah,5.66,0,13.07,-2.11,.98,'ceramics',1);
  visit(grower,stops.jeddah,-4.32,0,5.92,2.22,.96,'shop');
  visit(friend,stops.najd,-5.17,0,8.1,1.17,1.01,'listen',1);
  visit(grower,stops.alula,8.61,0,10.38,-.55,.98,'shop');

  return (state,camera,progress)=>{
    walk(state,camera);
    browse(state,camera);
    const tier=state.tier??2;
    for(const {schedule,figure,sunlight,head,arms} of residents){
      const place=schedule[state.index];
      figure.visible=!!place&&tier>=place.level;
      if(!figure.visible)continue;
      const {x,y,z,yaw,scale,pose}=place;
      const p=figure.position.set(x,y,z);
      figure.rotation.y=yaw;
      figure.scale.setScalar(scale);
      figure.visible=p.distanceToSquared(camera.position)<rangeSquared[tier]&&clearView(state,camera,figure);
      if(!figure.visible)continue;
      sunlight(tier);
      const t=state.reduced?0:state.time;
      const phase=t*(.69+.03*state.index)+state.index+.34*x;
      const lift=Math.max(0,sin(phase))**3;
      if(pose==='listen'){
        head.rotation.set(-.05-.097*lift*sin(5*t),.13*sin(.72*t),-.02);
        continue;
      }
      const hand=arms[1];
      if(pose==='shore'){
        hand.rotation.set(.019+.052*lift,0,0);
        head.rotation.set(-.28+.097*lift,.19*sin(.42*t),-.035);
      }else if(pose==='dates'){
        const dx=p.x-state.x,dz=p.z+state.s,a=figure.rotation.y;
        const front=dx*sin(a)+dz*cos(a);
        const glance=state.reduced?0:smooth(17,6,Math.hypot(dx,dz))*smooth(0,1.5,front);
        const yaw=Math.atan2(dx*cos(a)-dz*sin(a),front);
        hand.rotation.set(.046+.032*lift,.2+.043*sin(phase),0);
        head.rotation.set(-.29+.36*glance+.032*sin(phase),
          mix(-.11,Math.min(.53,Math.max(-.65,yaw)),glance),.023*lift);
      }else if(pose==='coffee'||pose==='shop'||pose==='ceramics'){
        // A customer turns the pot to check the glaze. The man with the
        // basket looks towards the counter as its contents are weighed.
        const pottery=pose==='ceramics',coffee=pose==='coffee';
        const hold=smooth(.04,.75,lift);
        hand.rotation.set(.037+(pottery?.57:coffee?.37:.11)*hold,
          .12+(coffee?.08:.16)*sin(phase),pottery?.111*hold:0);
        head.rotation.set((coffee?-.068:-.215)+.104*hold,
          -.15+.19*sin(phase*.91),pottery?-.083*hold:0);
      }else if(pose==='host'){
        const offer=state.reduced?0:smooth(.52,.85,progress);
        hand.rotation.set(.055+.066*lift+.096*offer,.14-.11*offer,0);
        head.rotation.set(-.084+.093*offer+.034*sin(phase),.18*sin(.6*t),.021);
      }else{
        const inspect=pose==='fruit'?.51:.115;
        hand.rotation.set(.027+inspect*lift,.14+.153*lift,0);
        head.rotation.set(-.24+.18*lift+.049*sin(phase),-.13+.18*sin(.79*phase),.036*lift);
      }
    }
  };
}

function returningDhow(root,materials) {
  // Leave the tower causeway clear. The bow follows the tangent to the turn.
  const hull=joint(root,materials,0,0,0,b=>dhow(b,0,0,0,.79));
  const signal=catalogue.get('beacon');
  const channel=-stops.eastern*spacing;
  let start;
  return (state,sparkle)=>{
    const t=state.time;
    const lit=!!state.guide?.done(signal);
    if(start===undefined)start=lit?t-16:null;
    if(start===null&&lit)start=t;
    const elapsed=lit?t-start:0;
    const u=lit&&state.reduced?1:smooth(.36,13.65,elapsed),v=1-u;
    const x=20.1*v**3+3*v*v*u*26+3*v*u*u*18.62+10.45*u**3;
    const z=5.8*v**3-3*v*v*u*.4-3*v*u*u*17.46-18.35*u**3;
    const yaw=Math.atan2(-5.9*v*v+14.76*v*u+8.17*u*u,6.2*v*v+34.12*v*u+.89*u*u);
    const surface=waveY(x,z+channel,t*.62)*.52;
    hull.position.set(x,surface,z);
    hull.rotation.set(.025*sin(t*1.6),yaw,.041*sin(t*1.31),'YXZ');
    if(!lit)return;
    const blink=state.reduced||elapsed>4?.62:.21+.76*Math.max(0,sin(elapsed*5));
    sparkle(x,places[stops.eastern].height+surface+1.46,z+channel,1.85*blink,0xffc776);
    if(u>0&&u<1)for(const side of [-1,1]){
      const d=sin(u*Math.PI);
      sparkle(x+.96*sin(yaw)+side*.43*cos(yaw),.86+surface,
        z+channel+.96*cos(yaw)-side*.43*sin(yaw),.51*d,0x9fd5dc);
    }
  };
}

function fishingPier(root,materials) {
  const reply=returningDhow(root,materials);
  const {figure,head,arms,sunlight}=resident(root,materials,'Net mender',0x597c80,0x995c3d,0xa44c32,0x43352c,'net');
  figure.position.set(5.42,.021,8.3);figure.rotation.y=-Math.PI/2;
  const net=joint(root,materials,5.81,1.19,8.3,b=>{
    // Warp and weft share the same knots. The weights swing clear of the
    // parapet, whose stone cap is 19 cm above the promenade.
    const at=(u,v)=>[.014*sin(u*11)*v-.076*v+.054*sin(Math.PI*v),
      -.832*v-.045*u*u-.042*cos(4*u)*sin(Math.PI*v),u*(.31+.48*v)];
    for(let j=0;j<=12;j++)for(let i=-8;i<=8;i++){
      const p=at(i/8,j/12);
      if(j<12){
        const q=at(i/8,(j+1)/12);
        b.quad(p,q,[q[0],q[1],q[2]+.007],[p[0],p[1],p[2]+.007],0xb8986f);
      }
      if(i<8){
        const q=at((i+1)/8,j/12);
        if(j===0||j===12)b.beam(p,q,.009,0x94724a,5);
        else b.quad(p,q,[q[0],q[1]+.008,q[2]],[p[0],p[1]+.008,p[2]],0xdbbb8b);
      }
      if(j===12&&i%2===0)b.rock(...p,.024,.032,.022,0x705f4d);
    }
  });
  const skiff=joint(root,materials,8,-.61,8.3,b=>{
    for(const s of [-1,1]){
      b.quad([0,-.12,-1.7],[s*.52,.29,-.91],[s*.51,.31,1.26],[s*.19,-.15,1.24],0x73412c);
      b.tri([0,-.17,-1.74],[0,.58,-1.77],[s*.52,.29,-.91],0x8f553c);
      b.beam([0,.57,-1.75],[s*.52,.29,-.91],.035,0xe6c37e);
      b.beam([s*.52,.29,-.91],[s*.51,.31,1.26],.031,0xd3a865);
    }
    b.box(0,.197,0,.96,.068,.27,0xc58451);
    b.box(0,.093,1.21,.98,.40,.12,0x6e3e2f);
  });
  const cord=joint(root,materials,5.94,.55,6.47,b=>b.beam([0,0,0],[1,0,0],.014,0xb59464,6));
  return (state,progress,sparkle,camera)=>{
    const t=state.reduced?0:state.time,draw=.5+.5*sin(t*1.42);
    figure.visible=net.visible=clearView(state,camera,figure,root);
    sunlight(state.tier);
    reply(state,sparkle);
    head.rotation.x=-.19-.20*draw;
    arms[1].rotation.x=.16+.32*draw;
    arms[0].rotation.x=.25+.16*draw;
    net.rotation.x=.105-.19*draw;
    net.position.y=1.19+.111*draw;
    net.position.x=5.838+.054*draw;
    skiff.position.y=-.6+.52*waveY(8,8.3-stops.eastern*spacing,t*.62);
    skiff.position.x=8+.17*sin(.73*t);
    skiff.rotation.x=.041*sin(t*1.14);
    const dx=skiff.position.x-cord.position.x,dy=skiff.position.y+.58-cord.position.y;
    cord.rotation.z=Math.atan2(dy,dx);
    cord.scale.x=Math.hypot(dx,dy);
    if(progress>0) {
      const tower=-stops.eastern*spacing-33;
      const level=smooth(0,.73,progress);
      for(let j=0;j<21;j++) {
        const u=j/20;
        if(u>level)break;
        const size=.85+1.5*(1-smooth(.023,.12,level-u));
        for(const sign of [-1,1])sparkle(17.5+sign*(1.6+1.2*cos(u*tau)),2.61+u*16,tower+2.38,size,0xffc565);
      }
      if(progress>.77&&progress<.94)sparkle(20.1,3.1,5.8-stops.eastern*spacing,3.8*sin((progress-.77)*Math.PI/.17),0xffedbb);
    }
  };
}
// The same two walkers visit several districts. Each lane stays on a level
// surface, clear of the cat, palm wells, benches, stars and shop counters.
// The paving in Khobar is raised 16 mm and shell inlays rise another 12 mm.
function passerby(scene,materials,shawl) {
  const skin=shawl?0xb97751:0x995738;
  const {figure,head,body,arms,sunlight}=shawl
    ?resident(scene,materials,'Shopper',0x312e39,skin,0x59404a,null,'basket',shoppingBag)
    :resident(scene,materials,'Visitor',0xbbb2a0,skin,0xebe0ca,0x352722,'walk');
  const feet=[-1,1].map(s=>sculpt(figure,materials,'Sandal',s*.092,0,0,b=>shoe(b,s,skin)));
  const scale=shawl?.938:1.023;
  figure.scale.setScalar(scale);
  // x, paving rise, near end, number of strides, lateral curve, phase offset.
  const lanes=shawl?{
    [stops.jeddah]:[-3.26,0,17.7,48,-.25,2.6],
    [stops.eastern]:[-2.31,.019,22.6,64,.23,1.5],
    [stops.najd]:[5.22,0,18.9,38,.42,.68],
  }:{
    [stops.jeddah]:[4.15,0,2.4,32,-.38,2.8],
    [stops.eastern]:[3.46,.024,21.6,68,-.23,52.3],
    [stops.alula]:[-3.4,0,25.1,36,.24,2.31],
  };
  const length=shawl?.418:.472, pace=shawl?.467:.419;
  const turn=shawl?2.65:1.85;
  return (state,camera)=>{
    const lane=lanes[state.index],tier=state.tier??2;
    figure.visible=!!lane&&tier>=(shawl?2:0);
    if(!figure.visible)return;
    const [x,y,start,steps,arc,offset]=lane;
    const time=(state.reduced?0:state.time)+offset;
    const period=steps*pace+turn;
    const back=Math.floor(time/period)%2,phase=time%period;
    const step=Math.min(steps,phase/pace);
    const travel=back?steps-step:step;
    const angle=Math.PI*travel/steps;
    const pivot=smooth(period-turn,period,phase);
    const weight=state.reduced?0:smooth(0,1,step)*smooth(steps,steps-1,step);
    const swing=cos(Math.PI*step)*weight;
    const bank=-Math.atan(arc*Math.PI*cos(angle)/(steps*length));
    figure.position.set(x+arc*sin(angle),places[state.index].height+y,
      start-travel*length-spacing*state.index);
    figure.visible=figure.position.distanceToSquared(camera.position)<(tier<2?1100:3300)&&
      clearView(state,camera,figure);
    if(!figure.visible)return;
    sunlight(tier);
    figure.rotation.y=bank-Math.sign(x)*Math.PI*(back?1-pivot:pivot);
    body.position.set(.015*weight*sin(Math.PI*step),.019*weight*sin(Math.PI*step)**2,0);
    body.rotation.y=-.059*swing;
    const dx=figure.position.x-state.x,dz=figure.position.z+state.s;
    const yaw=figure.rotation.y;
    const front=dx*sin(yaw)+dz*cos(yaw);
    const look=state.reduced?0:smooth(110,21,dx*dx+dz*dz)*smooth(-.4,1.6,front);
    const toward=Math.atan2(dx*cos(yaw)-dz*sin(yaw),front);
    const glance=.14*sin(.81*time)-Math.sign(x)*.33*sin(Math.PI*pivot);
    head.rotation.set(-.09+.032*sin(.71*time)+.21*look,
      mix(glance,Math.max(-.61,Math.min(.61,toward)),look),0);
    for(let i=0;i<2;i++){
      const k=(step+i)%2;
      const advance=k<=1?k-.5:.5-smooth(1,2,k);
      feet[i].castShadow=tier===3;
      feet[i].position.z=weight*length*advance/scale;
      feet[i].position.y=k<=1?0:.061*sin(Math.PI*(k-1))*weight;
      // The loaded hand stays farther from the hip and swings less.
      const bag=shawl&&i===1;
      arms[i].rotation.x=.036+(i?1:-1)*(bag?.083:.24)*swing;
      arms[i].rotation.z=bag?.154+.014*swing:0;
    }
  };
}

function souk(root,materials) {
  const {figure,arms,head,sunlight}=resident(root,materials,'Spice merchant',0xeae1cd,0xaf704c,0xf6f3e6,0x352b26,'sell');
  // Near end of the counter, clear of the corner post and hanging cloth.
  figure.position.set(-5.62,0,6.78);
  figure.rotation.y=-1.78;
  const speaker=resident(root,materials,'Speaker',0xc6ac87,0x91583d,0x956348,0x46372e,'talk');
  const friend=resident(root,materials,'Listener',0xe2e1d7,0xb87d59,0xd8c7a5,0x625047,'listen');
  speaker.figure.position.set(-3.53,0,-29.1);
  speaker.figure.rotation.y=-1.03;
  speaker.figure.scale.setScalar(.956);
  friend.figure.position.set(-2.36,0,-29.82);
  friend.figure.rotation.y=2.17;
  friend.figure.scale.setScalar(1.032);
  const drape=joint(root,materials,-6.5,2.46,4.4,b=>{
    for(let i=0;i<17;i++){
      const u=i*.11-.92;
      b.quad([.02*cos(2*i),0,u],[.02*cos(2*i+2),0,u+.11],[.11*cos(2*i+2),-1.1,u+.11],
        [.11*cos(2*i),-1.1,u],i%3?0xad6a3e:0xe0aa6a);
    }
  });
  const shutter=joint(root,materials,6.95,1.34,-11.08,b=>{
    for(let i=0;i<6;i++){
      b.box(0,0,(i+.5)*.154,.088,2.67,.149,i%2?0x285955:0x2d655f);
    }
    for(const y of [-.93,.81])b.box(-.057,y,.46,.056,.11,.96,0x534535);
    b.rock(-.098,-.11,.78,.045,.045,.039,0xc99e50,2);
  });
  return (state,p,sparkle,camera)=>{
    const t=state.reduced?0:state.time;
    const z=spacing*stops.jeddah-state.s;
    const open=smooth(.45,.93,p);
    drape.scale.y=.83-.44*open;
    drape.rotation.z=.046*sin(t*1.51)-.06*open;
    figure.visible=Math.abs(z-6.78)<55&&clearView(state,camera,figure,root);
    if(figure.visible){
      sunlight(state.tier);
      const dx=state.x-figure.position.x,dz=z-figure.position.z;
      const glance=state.reduced?0:smooth(24,8,Math.hypot(dx,dz))*smooth(0,2,dx);
      const yaw=Math.atan2(-dx,-dz)-figure.rotation.y;
      const greeting=glance*Math.max(0,sin(t*1.12))**3;
      arms[1].rotation.x=.27+.058*sin(t*1.42)+.42*greeting;
      head.rotation.set(-.12+.23*glance+.024*sin(t*1.29),
        mix(-.33+.072*sin(.97*t),Math.max(-.86,Math.min(.8,yaw)),glance),.032*greeting);
    }
    // Both speakers stand past the arch under the western shade cloth.
    speaker.figure.visible=Math.abs(z+29.4)<64&&clearView(state,camera,speaker.figure,root);
    friend.figure.visible=Math.abs(z+29.4)<64&&clearView(state,camera,friend.figure,root);
    if(speaker.figure.visible||friend.figure.visible){
      const gesture=Math.max(0,sin(1.37*t))**2;
      speaker.arms[1].rotation.x=.16+.36*gesture;
      speaker.head.rotation.set(.074+.048*sin(t*1.43),.063*sin(.89*t),.03*gesture);
      friend.head.rotation.set(-.087-.095*gesture*sin(5*t),-.045+.1*sin(.64*t),-.025);
    }
    shutter.rotation.y=-1.31*open;
    if(open>0)sparkle(6.87,2.73,-stops.jeddah*spacing-10.51,1.65*open,0xffc06f,2.5*open);
  };
}

function chimes(root,materials){
  const group=new T.Group();
  group.position.set(2.38,1.9,4);
  group.rotation.y=-.35;
  root.add(group);
  const brass=[];
  for(let i=-2;i<=2;i++){
    const h=.74-Math.abs(i)*.102;
    brass.push(joint(group,materials,.16*i,0,0,b=>{
      b.beam([0,0,0],[0,-.2,0],.008,0x583932,4);
      b.cyl(0,-.2-h*.5,0,.042,.046,h,0xd69c4c,14);
      b.cyl(0,-.2-h,0,.049,.059,.046,0xf1c469,14);
      b.cyl(0,-.24,0,.044,.044,.047,0x8c4924,14);
    }));
  }
  const striker=joint(group,materials,0,-.17,.104,b=>{
    b.beam([0,0,0],[0,-.92,0],.007,0x8c5a3f,4);
    b.box(0,-.96,0,.14,.14,.035,0x237778,0,0,Math.PI/4);
  });
  const delays=[0,.13,.27,.47,.91];
  return state=>{
    const time=state.time,age=3.9-state.flash;
    const wind=state.reduced?0:.045*sin(time*2.8)+.025*cos(time*1.7);
    for(let i=0;i<5;i++){
      const t=age-delays[i];
      const swing=state.flash && t>=0?.52*Math.exp(-1.26*t)*sin(13*t):0;
      brass[i].rotation.x=wind+.79*swing;
      brass[i].rotation.z=wind*.7+(.13-.057*i)*swing;
    }
    striker.rotation.z=wind*1.5+(state.flash?.49*sin(10*age)*Math.exp(-age*.63):0);
  };
}

function marketWind(root,materials) {
  const flaps=[];
  for(let j=0;j<18;j++) {
    flaps.push(joint(root,materials,-5.741,2.62,.35+j*.539,b=>{
      const c=j%6===1?0xad8366:j%2?0x503b37:0x3d3431;
      b.quad([0,0,0],[0,0,.54],[.08,-.39,.54],[.08,-.38,0],c);
      b.beam([.08,-.39,.5],[.08,-.46,.53],.009,0xbf8c49,4);
    }));
  }
  return state=>{
    for(let j=0;j<flaps.length;j++)
      flaps[j].rotation.z=.23+.18*sin(state.time*3.63+j*.52)+.11*sin(state.time*.78);
  };
}

function reef(root,materials) {
  const school=[];
  for(let i=0;i<3;i++) {
    const fish=joint(root,materials,0,0,0,b=>{
      b.rock(0,0,0,.044,.082,.184,[0x1796a6,0xf1ca45,0xd68d56][i],2);
      b.tri([0,0,.113],[0,-.08,.239],[0,.083,.25],0xd4923e);
      for(const side of [-1,1])b.rock(side*.031,.023,-.11,.009,.013,.015,0x112733);
    });
    school.push(fish);
    for(let j=0;j<4;j++){
      const other=fish.clone();
      root.add(other);
      school.push(other);
    }
  }
  return state=>{
    const active=state.earned.has(stops.sea);
    const t=state.time;
    const wake=smooth(.06,.52,actionProgress(state)),join=smooth(.41,.97,actionProgress(state));
    for(const [i,fish] of school.entries()){
      fish.visible=active&&i<([4,7,11,15][state.tier??2]);
      if(!fish.visible)continue;
      const a=i*2.38+t*.74;
      const r=1.45+(i%5)*.39+2.4*wake;
      const x=mix(2+r*cos(a),state.x+sin(a*1.86)*.83+(i%2?1:-1)*2.74,join);
      const z=mix(4+r*sin(a),-state.s+spacing*stops.sea-2.7+sin(a)*2.67,join);
      fish.position.set(x,waveY(x,z-stops.sea*spacing,t)+.013+.059*sin(t*3+i),z);
      fish.rotation.set(.23*sin(t*3+i),a+Math.PI+.13*sin(t*15+i),.28*sin(t*4+i));
    }
  };
}

export function encounters(scene,materials) {
  const updates=new Map();
  const seeds=randomSeed(976);
  const mist=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:materials.halo,transparent:true,opacity:.37,depthWrite:false,
  }),65);
  mist.frustumCulled=false;
  const particle=new T.Object3D(),tint=new T.Color();
  scene.add(mist);
  const motes=Array.from({length:64},()=>[seeds(),seeds(),seeds()]);
  const water=channel(scene,materials);
  const dailyLife=neighbours(scene,materials);
  for(const [index,build] of [[stops.eastern,fishingPier],[stops.najd,marketWind],
    [stops.jeddah,souk],[stops.asir,chimes],[stops.sea,reef]]){
    const root=new T.Group();
    root.position.set(0,places[index].height,-index*spacing);
    root.visible=false;
    scene.add(root);
    updates.set(index,{root,update:build(root,materials)});
  }
  return (state,camera,sparkle)=>{
    const {index,time:t,tier=2}=state;
    const progress=actionProgress(state);
    dailyLife(state,camera,progress);
    for(const [id,section] of updates) {
      section.root.visible=index===id;
      if(section.root.visible)section.update(state,progress,sparkle,camera);
    }
    if(index===stops.ahsa)water(state,progress,sparkle);
    const steam=index===stops.najd&&progress>0;
    const dust=index===stops.alula;
    mist.visible=steam||dust;
    if(!mist.visible)return;
    // Wind lifts a low, thin sheet of sand from the runout. Keep the
    // sightline through the upper arch clear even on the densest preset.
    mist.material.opacity=steam?.37:.138;
    const p=pointFor(index);
    const amount=[11,19,34,64][tier];
    mist.count=amount;
    for(let i=0;i<amount;i++){
      const [u,v,k]=motes[i];
      const age=(t*(dust?.074:.38)+u)%1;
      const wispy=i%3===0;
      const spread=sin(t*.87+v*17);
      if(steam) {
        particle.position.set(p.x+(wispy?-.88:0)+age*(.87+.24*spread),
          p.y+(wispy?.39:.26)+age*(wispy?1.37:2.51),-p.s+(wispy?.2:0)+age*(k-.5)*.57);
        particle.scale.setScalar((.17+age*1.65)*sin(Math.PI*age)*smooth(0,.27,progress)*(wispy?.65:1));
        tint.set(wispy?0xffe7c4:0x857569);
      }else{
        const bank=.27+v*v*(1.48+.84*k);
        particle.position.set(age*32-15,places[index].height+bank+spread*.17,-index*spacing-7-k*22);
        const fall=sin(age*Math.PI);
        particle.scale.set((1.8+3.4*k)*fall,(.62+1.01*v)*fall,1);
        tint.set(0xd09972).multiplyScalar(.16+.77*Math.max(0,state.sunHeight));
      }
      particle.quaternion.copy(camera.quaternion);
      particle.updateMatrix();
      mist.setMatrixAt(i,particle.matrix);
      mist.setColorAt(i,tint);
    }
    mist.instanceMatrix.needsUpdate=true;
    mist.instanceColor.needsUpdate=true;
  };
}
