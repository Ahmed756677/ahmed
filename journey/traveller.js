import * as T from './vendor/three.js';
import { Scenery } from './scenery.js';
import { footHeight } from './motion.js';
import { places, stops } from './places.js';
import { floatHull } from './tide.js';
import { tailor, modelFace, thobe, satchel, crown, shemagh, finishGrip } from './tailor.js';
import { bell, signedPower, spline, garment, sculpt, bindMuscle } from './drapery.js';
import { saddle, bitAnchor } from './saddlery.js';

const skin='#ab7051', skinLight='#bf825f', beard='#43332b';
const redShade='#823e36', gold='#d5ac61';
const leather='#785037', leatherEdge='#a4774e', darkLeather='#4f3b31';
const tau=Math.PI*2;
// A slight turn carries the camel's head into the silhouette of a rear view.
const neckTurn=-.385;

// A limb gets one vertex-colored mesh, regardless of how many seams, straps
// and small pieces it contains. Every pivot is expressed in its parent's space.
function joint(parent,materials,x,y,z,build) {
  const b=new Scenery(0,materials,12);
  const batch={positions:[],colors:[]};
  b.solids.set(0,batch);
  b.batch=()=>batch;
  build(b);
  const group=b.finish();
  group.position.set(x,y,z);
  for(const mesh of group.children) {
    mesh.castShadow=false;
    if(materials.figure && mesh.material===materials.solid) {
      mesh.material=materials.figure;
      tailor(mesh.geometry,b.thread);
    }
  }
  parent.add(group);
  return group;
}

// Horizontal oval rings. Front is -Z. A small alternating depth in the hem
// gives the cloth a fluted silhouette even at a distance.
function rings(b,rows,sides,c,pleat=0) {
  const verts=[];
  for(let j=0;j<rows.length;j++){
    const [y,rx,rz,x=0,z=0]=rows[j];
    for(let k=0;k<sides;k++){
      const angle=k*tau/sides;
      const fold=1+(k%2?pleat:-pleat)*(1-j/(rows.length-1));
      verts.push([x+Math.sin(angle)*rx*fold,y,z-Math.cos(angle)*rz*fold]);
    }
  }
  const faces=[];
  for(let j=0;j<rows.length-1;j++) for(let k=0;k<sides;k++) {
    const i=j*sides+k, n=j*sides+(k+1)%sides;
    faces.push([i,i+sides,n+sides,n]);
  }
  faces.push(Array.from({length:sides},(_,k)=>k));
  faces.push(Array.from({length:sides},(_,k)=>verts.length-1-k));
  b.mesh(verts,faces,c);
}

function cord(b,pts,r,c,n=6) {
  for(let i=1;i<pts.length;i++) b.beam(pts[i-1],pts[i],r,c,n);
}


// The gauntlet and both the landing and Hail birds share this socket. The
// knuckle pad is broad and flat enough for talons on either side of it.
export function gauntlet(fore,materials) {
  const side=fore.position.x<0?-1:1;
  const leather=0x4f3022,welt=0x835532,brass=0xc49855;
  const hide=[2,3,2,.54];
  const glove=sculpt(fore,materials,'Falconry gauntlet',0,0,0,b=>{
    const profile=[
      [-.058,.080,.078,-.011],[-.067,.080,.077,-.012],[-.093,.074,.070,-.014],
      [-.145,.067,.062,-.019],[-.182,.058,.055,-.022],[-.204,.055,.051,-.025],
      [-.237,.056,.052,-.029],[-.266,.055,.051,-.03],[-.296,.051,.049,-.027],
      [-.317,.039,.039,-.022],[-.327,.021,.023,-.019],[-.329,.002,.002,-.019],
    ];
    const surface=(u,v)=>{
      const [y,w,d,z]=spline(profile,v),a=u*tau;
      const pressure=bell(v,.43,.11),cap=smoothstep(v,.42,.65);
      const pinch=(1-cap)*(.0033*sin(35*v+1.3*cos(2*a))+.002*sin(a*8+v*14)+.0027*pressure*sin(61*v));
      const ridge=sin(a*4-.32)*.002*cap;
      const x=signedPower(sin(a),1-.34*cap)*(w+pinch);
      const h=y+.007*(1-cap)*sin(a);
      const depth=z+signedPower(cos(a),1-.32*cap)*(d+pinch+ridge);
      // Flatten the reinforced leather in the local plane of the two feet.
      // Leave the edges round so the outer talons can hook over the pad.
      const pad=smoothstep(-cos(a),.21,.568)*smoothstep(-h,.168,.2)*(1-smoothstep(-h,.296,.319));
      const plane=-.082+.0664*x-.0764*(h+.248);
      return [x,h,lerp(depth,plane,pad),
        .92+pinch*28-.22*bell(v,.409,.028)-.15*bell(v,.068,.021)-.23*pad];
    };
    b.patch(36,51,surface,leather,hide,true);
    for(const [v,r,c] of [[.004,.0048,welt],[.035,.0012,0xbc8b56],[.357,.002,welt],[.422,.0022,welt]]){
      b.cord(t=>surface(t,v),r,c,36,6);
    }
    b.patch(36,4,(u,v)=>{
      const p=surface(u,.004),i=.014*v;
      return [p[0]-i*sin(tau*u),p[1]-.003*v,p[2]-i*cos(tau*u),1-.76*v];
    },0x4b3220,null,true);
    // The folded fingers hook back towards the palm. Bone lengths and
    // knuckle heights differ, with a separate thumb crossing their roots.
    for(let i=0;i<4;i++){
      const z=-.064+i*.023;
      const tip=-.325+.008*Math.abs(i-1.24);
      const fold=[[.021*side,-.282,z],[-.001*side,tip,z],[-.024*side,tip+.004,z],
        [-.041*side,tip+.019,z],[-.041*side,tip+.038,z+.002]];
      b.cord(t=>spline(fold,t),v=>.0141+.0022*sin(PI*v)-.004*v*v,
        i%2?0x482a1a:leather,12,9,[2,.8,.84,.51]);
    }
    const thumb=[[-.024,-.207,-.048],[-.043,-.233,-.059],[-.05,-.259,-.055],
      [-.047,-.276,-.037],[-.044,-.279,-.021]];
    const thumbPath=t=>{
      const p=spline(thumb,t);
      p[0]*=side;
      return p;
    };
    b.cord(thumbPath,v=>.0205-.007*v+.0035*sin(PI*v),leather,15,12,[2,1,1.5,.54]);
    b.oval(thumbPath(1),[.014,.013,.014],leather,[2,.6,.5,.54]);
    const binding=(u,v)=>{
      const p=surface(u,.338+.084*v+.026*sin(tau*u));
      p[0]+=.0027*sin(tau*u);p[2]+=.0027*cos(tau*u);
      return p;
    };
    b.patch(36,5,binding,0x412516,[2,4,.32,.36],true);
    for(const v of [.08,.92]){
      b.cord(t=>binding(t,v),.0017,welt,36,5);
      for(let i=0;i<32;i++){
        b.cord(t=>binding((i+.63*t)/32,v),.00066,0xe3b073,1,4);
      }
    }
    // Short jess and tassel hang from the underside of the wrist strap.
    const ring=(x,y,z,w,h)=>b.cord(t=>[side*x,y+w*sin(t*tau),z+h*cos(t*tau)],.0022,brass,18,5);
    b.oval([-.054*side,-.161,.008],[.007,.009,.009],welt,null,9,6);
    ring(-.057,-.161,.019,.012,.014);
    ring(-.056,-.162,.041,.005,.009);
    b.oval([-.056*side,-.16,.053],[.007,.008,.008],brass,null,8,5);
    for(let i=0;i<13;i++){
      const a=tau*i/13;
      b.cord(t=>[side*(-.056+(.005+.008*t)*sin(a)-.005*t),-.160+(.005+.011*t)*cos(a)+.014*t,
        .055+(.057+.006*sin(i*37))*t],t=>.0022-.0015*t,i%3?welt:leather,4,4);
    }
  });
  const target=new T.Object3D();
  target.position.set(0,-.248,-.081);
  glove.add(target);
  return target;
}

function makePerson(parent,materials) {
  const hips=new T.Group();
  parent.add(hips);
  const torso=sculpt(hips,materials,'Thobe · collar and cross-body satchel',0,0,0,b=>{
    thobe(b);
    satchel(b);
  });
  const head=sculpt(torso,materials,'Shemagh · crown and double agal',0,.598,-.013,b=>{
    b.loft([[.194,.048,.052,0,.005],[.163,.077,.079,0,.012],[.087,.072,.067,0,.015],
      [.053,.062,.055,0,.015]],30,skin);
    crown(b);
  });
  const cloth=shemagh(torso,head,materials);
  const simple=joint(head,materials,0,0,0,b=>{
    // A continuous brow, cheek and jaw with dark stubble below the cheek line.
    rings(b,[[.006,.043,.063,0,-.018],[.024,.071,.086,0,-.017],
      [.053,.082,.096,0,-.008],[.097,.094,.103],[.127,.095,.102],
      [.164,.097,.101],[.195,.096,.100],[.229,.069,.071]],32,skinLight);
    for(const s of [-1,1]){
      b.rock(s*.094,.106,.006,.019,.031,.016,skin,3);
      b.rock(s*.095,.111,.012,.02,.019,.009,skinLight,2);
      b.rock(s*.047,.122,-.089,.020,.0062,.005,'#ccb899',3,s*-.40);
      b.rock(s*.042,.122,-.094,.006,.006,.004,'#301e1a',3);
      b.rock(s*.040,.124,-.097,.0016,.0013,.001,'#f7d6b0',1);
      cord(b,[[s*.020,.137,-.102],[s*.042,.142,-.096],[s*.069,.139,-.079]],.004,beard,7);
      cord(b,[[s*.025,.124,-.098],[s*.044,.129,-.094],[s*.066,.123,-.083]],.0026,beard,6);
      b.rock(s*.011,.09,-.104,.009,.008,.011,skin,2);
      b.rock(s*.009,.085,-.111,.003,.0019,.004,beard,2);
      cord(b,[[s*.002,.073,-.109],[s*.013,.072,-.111],[s*.029,.067,-.102]],.005,beard,6);
      b.rock(s*.011,.060,-.107,.013,.0033,.0038,'#884c3c',2);
    }
    rings(b,[[.084,.009,.008,0,-.110],[.092,.012,.015,0,-.113],
      [.111,.009,.013,0,-.105],[.133,.007,.007,0,-.098],[.142,.004,.005,0,-.097]],13,skinLight);
    const fringe=(u,v)=>{
      const a=(u-.5)*3.26,c=Math.cos(a);
      return [Math.sin(a)*(.097-.029*v*v),.131-.083*c+.01*Math.cos(a*4)-v*(.095-.039*c),
        -c*(.109-.016*v)-.003-.007*Math.sin(v*Math.PI)];
    };
    for(let i=0;i<32;i++){
      for(let j=0;j<5;j++){
        const a=i/32,t=(i+1)/32,v=j/5,m=v+.2;
        b.quad(fringe(a,v),fringe(t,v),fringe(t,m),fringe(a,m),j>2?'#342824':'#48332c');
      }
      const p=fringe(i/32,1);
      b.beam(p,[p[0]*.95,p[1]-.009-.004*Math.cos(i*313),p[2]+.005],.0026,beard,5,.0002);
    }
  });
  const detailed=modelFace(head,materials);
  if(detailed) {
    simple.visible=!materials.maps.traveller.userData.ready;
    detailed.visible=!simple.visible;
    head.userData.matchFace=()=>{
      if(!simple.visible||!materials.maps.traveller.userData.ready)return;
      detailed.visible=true;
      simple.visible=false;
    };
  }
  const legs=[],arms=[];
  for(const s of [-1,1]){
    const [thigh,shin]=garment(hips,materials,s,true);
    const ankle=sculpt(shin,materials,'Leather sandal',0,-.350,-.010,b=>{
      // A narrow heel opens into the ball of the foot. Lift the instep
      // from the sole and turn the front up a little under the toes.
      const grain=[2,1.3,.68,.38];
      const profile=[
        [.075,.009,.013,-.032,.0],[.067,.036,.037,-.017,.0],
        [.039,.047,.054,.003,.0],[-.003,.048,.059,.001,.001],
        [-.042,.046,.042,-.011,.004],[-.084,.056,.024,-.024,.001],
        [-.113,.062,.019,-.030,-.002],[-.127,.054,.014,-.033,-.003],
        [-.135,.025,.008,-.036,-.004]
      ];
      const foot=(a,t,raise=0)=>{
        const [z,w,h,mid,shift]=spline(profile,t),up=cos(a);
        const arch=bell(t,.47,.149)*smoothstep(-s*sin(a),-.1,.9);
        return [(w+raise)*sin(a)+shift*s,mid+(h+raise)*up+.014*arch,-.001+z,
          .85+.1*up-.19*bell(t,.58,.083)];
      };
      b.patch(22,24,(u,v)=>foot(tau*u,v),skin,null,true);
      // Inner ankle bone, heel and ankle rise inside the turned hem.
      b.loft([[.073,.032,.035,0,.011],[.032,.041,.045,0,.006],
        [-.007,.045,.052,0,.007],[-.023,.042,.046,0,.013]],20,skin);
      b.oval([s*.038,.003,.018],[.009,.012,.013],skin,null,9,5);
      for(let i=0;i<5;i++){
        const size=.0147-.00142*i,px=s*(-.044+i*.0225);
        const tip=-.146+.00154*i*i;
        b.oval([px,-.036+.00061*i,tip],[size,size*.81,size*1.77],skinLight,null,10,6);
        b.oval([px,-.036+size*.719,tip-.009],[size*.592,.0016,size*.68],0xbc8466,null,8,4);
      }
      const outsole=(u,v)=>{
        const a=tau*u,j=cos(a),front=smoothstep(-j,.28,1);
        const radius=.062-.012*bell(j,.252,.391)+.01*front;
        const x=radius*signedPower(sin(a),.65)-s*.008*front;
        const z=.139*signedPower(j,.79)-.046+s*.008*sin(a)*front;
        const y=-.053-.021*v+.012*front*front+.002*j;
        return [x,y,z,1-.31*v];
      };
      b.patch(42,3,outsole,darkLeather,grain,true);
      for(const edge of [0,1])b.patch(42,2,(u,v)=>{
        const p=outsole(u,edge);
        return [p[0]*(1-v),p[1],lerp(p[2],-.042,v),.86-.19*edge];
      },edge?0x36261c:0x714631,grain,true);
      b.cord(t=>outsole(t,.097),.0031,leatherEdge,42,5);
      for(const sign of [-1,1]){
        const strap=(u,v)=>{
          const a=(u-.5)*3.64,t=.637+sign*.096*sin(a)+.124*(v-.5);
          const p=foot(a,t,.005+.005*(sign+1)*.5);
          p[1]-=.034*Math.pow(Math.abs(2*u-1),3);
          return p;
        };
        b.patch(22,6,strap,sign===1?leather:darkLeather,grain);
        for(const end of [0,1])b.cord(t=>strap(t,end),.00146,leatherEdge,18,4);
      }
      // Fasten the rear strap on the outside, below the ankle bone.
      const clasp=(u,v)=>{
        const a=(u-.5)*4.08;
        return [.051*sin(a),-.033+.022*v+.007*cos(a),.063*cos(a)+.01];
      };
      b.patch(24,4,clasp,leather,grain);
      b.cord(t=>clasp(t,.94),.0014,leatherEdge,24,4);
      b.oval([.052*s,-.021,.003],[.003,.0047,.0047],0xbc915a,null,8,4);
    });
    ankle.scale.x=.88;
    legs.push({thigh,shin,ankle,s});
    const [arm,fore]=garment(torso,materials,s,false);
    sculpt(fore,materials,'Rein grip',0,0,0,b=>{
      // The reins end between the forefinger and the thumb. Curl the
      // fingers back toward the palm around that same point, leaving the
      // leather gauntlet room to enclose the bare hand in the falcon scenes.
      b.loft([[-.144,.027,.029,0,-.023,.7],[-.172,.026,.03,0,-.024,.72],
        [-.189,.025,.031,0,-.024,.91],[-.21,.024,.039,s*.005,-.025,1],
        [-.231,.021,.038,s*.011,-.024,.94],[-.243,.012,.032,s*.014,-.024,.88],
        [-.248,.004,.019,s*.012,-.024,.69]],20,skin);
      for(let i=0;i<4;i++){
        const z=-.054+i*.0195,top=-.256+.0032*Math.abs(i-1.23)**2;
        const size=.0108-.00051*i;
        const path=[[.023,-.217,z+.002],[.024,-.233,z],[.018,top+.003,z],
          [.003,top-.003,z+.001],[-.012,top+.002,z+.001],
          [-.021,top+.014,z],[-.018,top+.022,z-.002]];
        const digit=t=>{const p=spline(path,t);p[0]*=s;return p;};
        b.cord(digit,t=>size*(1-.21*t+.109*bell(t,.327,.105)+.067*bell(t,.641,.121)),
          i===3?0xa4694e:0xb77a56,12,8);
        b.oval(digit(1),[size*.71,size*.8,size*.76],skinLight,null,7,4);
      }
      const thumb=[[-.008,-.187,-.043],[-.018,-.202,-.052],[-.025,-.218,-.057],
        [-.027,-.229,-.051],[-.026,-.234,-.036]];
      const grip=t=>{const p=spline(thumb,t);p[0]*=s;return p;};
      b.cord(grip,t=>.016-.0052*t+.0014*sin(PI*t),skin,11,9);
      b.oval(grip(1),[.01,.01,.01],skinLight,null,9,5);
      b.oval([-.036*s,-.233,-.041],[.0012,.0066,.0077],0xc99170,null,8,5);
      finishGrip(b,s);
    });
    arms.push({arm,fore,s});
  }
  return {hips,torso,head,cloth,tails:[cloth.userData.tip],legs,arms};
}

const brow=0x623f29, fur=0xc79f70, mane=0x915a32, bridle=0x4d2c1e;
const {sin,cos,PI}=Math;

// A deterministic, low discrepancy scatter gives short guard hairs an
// irregular edge without changes between frames, districts or replays.
function pelt(b,count,surface,zone,length) {
  const tones=[0xb88556,0xa3734e,0xd0a676,0xcc9a61,0xba8957,0xe0b988];
  for(let i=1;i<=count;i++) {
    const u=(i*.7548776662467)%1,v=(i*.569840290998)%1;
    const p=surface(u,v),a=tau*u;
    const normal=zone(a,v,p);
    if(!normal)continue;
    const [nx,ny,nz]=normal;
    const l=length*(.41+.52*(.5+.5*sin(i*92.61))+.17*cos(i*28.92));
    const lift=.0024+.39*l;
    const brush=[nx*lift+.15*l*sin(7*a+v*18),
      ny*lift-l,nz*lift+l*(.29+.17*sin(6*a+v*13))];
    // Sink the roots into the surface to avoid floating locks.
    b.lock([p[0]-nx*.0016,p[1]-ny*.0016,p[2]-nz*.0016],normal,brush,
      .00072+.00087*(.5+.5*cos(i*17)),tones[i%tones.length]);
  }
}

// The first ring of the torso is also the last fixed ring of the neck.
// Both surfaces share its positions, coat projection and number of samples.
const breast={z:-.804,low:1.101,high:1.811,width:.296};
const neckY=1.845,neckZ=-.855;
function mottling(u,v) {
  const a=u*tau;
  return .093*sin(7*a+26*v)*cos(3*a-16*v)+.081*cos(11*a-43*v)*sin(4*a+8*v)+
    .062*sin(19*a+79*v)*cos(5*a-26*v);
}

// Changes of coat colour and the tangent of the brisket carry through the
// join, with lighter short hair down the breast and darker points at its sides.
function bib(u) {
  return mottling(u,0)+.241*bell(cos(u*tau),-.69,.322)-.19*bell(cos(u*tau),.37,.364);
}

// The body and legs share a row of skin around each shoulder and hip.
// Keep the two surfaces in their own animated batches with identical rim
// positions, shading, hair direction and averaged normals at the join.
const around=48,along=60;
const shoulder={outer:11,inside:21,front:1,back:12};
const haunch={outer:10,inside:22,front:27,back:47};
function inOpening(u,v) {
  const i=Math.min(u,1-u)*around,j=v*along;
  const cut=v<.4?shoulder:haunch;
  return i>cut.outer&&i<cut.inside&&j>cut.front&&j<cut.back;
}

// Skinning changes the slope as well as the position of the shoulder.
// Rebuild the local tangent frame on the bending rows only. Rotating the
// original normals alone leaves a stationary crease on the moving animal.
function followSkin(attributes,stride) {
  const p=attributes.position.array,n=attributes.normal.array;
  const pitch=3*stride;
  for(let row=2;row<=35;row++) {
    const start=row*pitch,end=start+pitch-3;
    for(let k=start;k<end;k+=3){
      const left=k===start?end-3:k-3;
      const prev=k-pitch,next=k+pitch;
      const ax=p[k+3]-p[left],ay=p[k+4]-p[left+1],az=p[k+5]-p[left+2];
      const bx=p[next]-p[prev],by=p[next+1]-p[prev+1],bz=p[next+2]-p[prev+2];
      const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
      const length=Math.sqrt(x*x+y*y+z*z);
      if(length>1e-10) {
        n[k]=x/length;
        n[k+1]=y/length;
        n[k+2]=z/length;
      }
    }
    n[end]=n[start];n[end+1]=n[start+1];n[end+2]=n[start+2];
  }
}

function skinJoin(body,front,s,hip) {
  const {position,occlusion,color,dress,normal}=body.geometry.attributes;
  const {outer,inside,front:a,back:b}=front?shoulder:haunch;
  const rim=[];
  function add(i,j) {
    const k=j*(around+1)+(s===1?i:around-i);
    rim.push({k,x:position.getX(k)-hip.x,y:position.getY(k)-hip.y,
      z:position.getZ(k)-hip.z,shade:occlusion.getX(k)});
  }
  const mid=(outer+inside)/2;
  for(let i=mid;i>outer;i--)add(i,b);
  for(let j=b;j>a;j--)add(outer,j);
  for(let i=outer;i<inside;i++)add(i,a);
  for(let j=a;j<b;j++)add(inside,j);
  for(let i=inside;i>mid;i--)add(i,b);
  if(s===-1)rim.push(...rim.splice(1).reverse());
  rim.push(rim[0]);
  const rows=48,hair=[];
  function weld(upper) {
    const geo=upper.geometry.attributes;
    const n=new T.Vector3(),m=new T.Vector3();
    for(let i=0;i<rim.length;i++) {
      const {k}=rim[i];
      if(i<rim.length-1){
        n.fromBufferAttribute(normal,k).add(m.fromBufferAttribute(geo.normal,i)).normalize();
        normal.setXYZ(k,n.x,n.y,n.z);
      }else n.fromBufferAttribute(normal,k);
      geo.normal.setXYZ(i,n.x,n.y,n.z);
      for(const attribute of [color,dress]){
        const to=attribute===color?geo.color:geo.dress;
        for(let j=0;j<9;j++){
          const r=i+j*rim.length,f=smoothstep(j,0,9);
          m.fromBufferAttribute(attribute,k).lerp(n.fromBufferAttribute(to,r),f);
          to.setXYZ(r,m.x,m.y,m.z);
        }
      }
    }
    // The rim stays on the torso even where the belly hangs low. The
    // shoulder blade rotates beneath it, then gives way to the free leg.
    let vertex=0;
    const patch=(rows+1)*rim.length;
    const flex=bindMuscle(upper,body,hip,()=>{
      const i=vertex++;
      const row=i<patch?Math.floor(i/rim.length):hair[Math.floor((i-patch)/3)];
      return 1-smoothstep(row,6,rows*.703);
    });
    return ()=>{
      const before=geo.position.version;
      flex();
      if(before!==geo.position.version)followSkin(geo,rim.length);
    };
  }
  return {rim,rows,hair,weld};
}

function camelBody(b) {
  const barrel=[
    [breast.z,breast.width,breast.low,breast.high],
    [-.632,.356,1.065,1.876],[-.417,.389,1.056,1.956],[-.196,.419,1.078,2.043],
    [.016,.424,1.077,2.137],[.239,.396,1.114,2.081],[.422,.349,1.183,1.981],
    [.585,.317,1.268,1.884],[.738,.285,1.336,1.806],[.837,.236,1.39,1.77],
    [.906,.167,1.462,1.725],[.946,.084,1.536,1.667],[.954,.001,1.601,1.602],
  ];
  const barrelSurface=(u,v)=>{
    const [z,w,lo,hi]=spline(barrel,v);
    const a=tau*u,c=cos(a),s=sin(a);
    const blend=smoothstep(v,0,.105)*(1-smoothstep(v,.905,1));
    const loin=bell(z,.523,.206);
    const rib=.0031*cos(12*a+4*v)+.0021*sin(21*a-3*v)+
      .0045*bell(c,-.287,.332)*bell(z,-.224,.214)*sin(52*z-8*c);
    const flank=.021*loin*bell(c,-.07,.46);
    const scapula=bell(z,-.632+.129*c,.164)*bell(c,.275,.483);
    const hollow=bell(z,-.432+.126*c,.093)*bell(c,.385,.437);
    const brisket=bell(z,-.453,.246)*bell(c,-.979,.085);
    const part=bell(s,0,.222)*bell(z,.898,.145);
    const coat=rib+flank+.032*scapula-.014*hollow;
    const shade=1.026+.14*c-.19*bell(c,.05,.44)*bell(z,.1,.38)-
      .33*part-.11*bell(c,-.84,.36)-.107*bell(z,-.804,.18)-
      .32*bell(z,.664,.111)*smoothstep(c,-.29,.74)+
      blend*(.05*scapula-.096*hollow-.224*brisket-.09*loin*bell(c,-.07,.46));
    return [(w+blend*coat)*s,(lo+hi)/2+c*((hi-lo)/2+blend*rib)-.031*brisket*blend,
      z-.032*part*blend,shade];
  };
  b.camelCoat(around,along,barrelSurface,[0,4,3,.526],(u,v,_x,y,z)=>{
    const shoulder=bell(z,-.627,.179);
    const tint=mottling(u,v)+.377*bell(y,1.216,.162)-.421*shoulder*bell(y,1.671,.184)-
      .398*bell(z,.803,.119)*bell(y,1.558,.237)-.69*bell(z,-.458,.201)*bell(y,1.041,.047);
    return lerp(bib(u),tint,smoothstep(v,0,.142));
  });
  // Remove the original torso faces inside the four apertures before
  // adding the hair or saddle. Each grid cell has two triangles.
  let keep=0;
  for(let j=0;j<along;j++)for(let i=0;i<around;i++){
    if(inOpening((i+.5)/around,(j+.5)/along))continue;
    const first=(j*around+i)*6;
    for(let n=0;n<6;n++)b.indices[keep++]=b.indices[first+n];
  }
  b.indices.length=keep;
  pelt(b,1810,barrelSurface,(a,v,p)=>{
    if(v>.949 || p[1]>1.996 || inOpening(a/tau,v))return;
    return [sin(a),cos(a),.41*bell(v,.84,.155)-.29*bell(v,.05,.12)];
  },.019);
  saddle(b,barrelSurface);
}

function camelHead(b,face) {
  // Top and underside follow separate splines. The lower arc reaches
  // forward ahead of the chest, recedes slightly at the throat and dips
  // again under the jaw. Sections are fixed at the breast while the
  // bridle turns about the base of the mobile part of the neck.
  const neckRows=[
    [breast.high,breast.z,breast.low,breast.z,breast.width],
    [1.763,-.932,1.135,-.946,.262],[1.735,-1.046,1.213,-1.098,.234],
    [1.748,-1.116,1.348,-1.251,.202],[1.802,-1.15,1.502,-1.387,.17],
    [1.901,-1.166,1.674,-1.493,.143],[2.019,-1.176,1.839,-1.534,.128],
    [2.153,-1.181,2.011,-1.538,.119],[2.293,-1.204,2.164,-1.514,.109],
    [2.425,-1.236,2.321,-1.504,.104],[2.499,-1.261,2.409,-1.522,.102],
    [2.567,-1.286,2.467,-1.563,.108],[2.622,-1.311,2.497,-1.622,.112],
  ];
  const profile=neckRows.map(([y,z,under,front,r])=>[y-neckY,z-neckZ,under-neckY,front-neckZ,r]);
  profile.push(
    [.853,-.49,.659,-.816,.120],[.923,-.534,.647,-.838,.128],
    [.971,-.622,.652,-.862,.141],[.995,-.707,.663,-.887,.144],
    [.989,-.773,.671,-.906,.139],[.959,-.838,.682,-.924,.123],
    [.921,-.912,.69,-.937,.109],[.903,-.978,.687,-.962,.105],
    [.894,-1.036,.661,-1.018,.115],[.89,-1.094,.636,-1.077,.123],
    [.876,-1.143,.646,-1.12,.119],[.853,-1.182,.668,-1.16,.092],
    [.819,-1.202,.702,-1.179,.059],[.78,-1.214,.729,-1.2,.032],
    [.75,-1.212,.75,-1.212,0],
  );
  const end=profile.length-1;
  const atSkull=station=>(neckRows.length+station)/end;
  const nostrilAxis=t=>.142+.344*t-.166*sin(t*tau)+.038*sin(PI*t);
  const lipHeight=j=>.746-.0079*(j-7.35)-.0067*bell(j,9.68,.641)+.0099*bell(j,11.725,.403);
  const skin=(u,v)=>{
    const [crest,back,throat,front,width]=spline(profile,v);
    const a=tau*u,c=cos(a),r=sin(a),t=(1+c)*.5;
    const j=v*end-neckRows.length,neck=v*end/(neckRows.length-1);
    const base=smoothstep(neck,0,.128)*(1-smoothstep(neck,.77,1.12));
    // The oblique muscle on the side of the neck and the groove below it
    // cross the section at different angles as it curves up from the torso.
    const tendon=bell(c,.174-.579*neck,.245)*bell(neck,.48,.318);
    const groove=bell(c,-.226-.518*neck,.174)*bell(neck,.452,.297);
    const braid=bell(c,.44-.167*neck,.155)*bell(neck,.657,.283);
    const nape=bell(c,.988,.125)*bell(neck,.711,.239);
    const throatFold=bell(c,-.963,.169)*bell(neck,.681,.297);
    const dewlap=bell(c,-.986,.104)*bell(neck,.389,.167);
    const wrinkle=.55*cos(83*neck+4*c+sin(12*a))+.37*cos(169*neck+5*c);
    const ridge=base*(.0036*sin(a*9+neck*6)+.015*tendon-.01*groove+.0069*braid+
      .011*nape+.024*dewlap+(.005+.005*wrinkle)*throatFold);
    const rise=smoothstep(neck,.075,.518);
    const y=lerp(throat,crest,t)+ridge*c*(1-rise);
    const z=lerp(front,back,t)+ridge*c*rise;
    const coat=.919+.14*c-.11*bell(c,-.84,.36)+base*(.087+.109*tendon-
      .156*groove+.078*braid+.085*wrinkle*throatFold-.121*nape-
      .237*bell(neck,.95,.138)*smoothstep(-c,-.35,.83));
    if(j<-.01)return [(width+ridge)*r,y,z,coat];

    const socket=bell(z,-.765,.042)*bell(y,.893,.026);
    const browRidge=bell(z,-.772,.069)*bell(y,.937-.113*(z+.772),.025);
    const cheek=bell(z,-.777,.094)*bell(y,.807+.23*(z+.771),.043);
    const tear=bell(y,.872+.384*(z+.811),.014)*bell(z,-.837,.058);
    const mandible=bell(y,.68,.028)*bell(z,-.844,.071);
    const nose=smoothstep(j,7.92,10);
    const nt=clamp((j-8.91)/2.79,0,1);
    const nostril=bell(c,nostrilAxis(nt),.146)*sin(PI*nt);
    const rim=bell(c,nostrilAxis(nt)+.175,.154)*sin(PI*nt);
    const lip=smoothstep(j,7.08,8)*bell(y,lipHeight(j),.011);
    const pad=nose*bell(y,.749,.033);
    const chin=nose*bell(y,.666,.032);
    const whiskers=nose*bell(c,-.896,.214)*(.58*sin(51*a+13*j)+.34*cos(37*a-8*j));
    const relief=.014*cheek-.017*socket+.014*browRidge+.009*pad+.008*chin+
      .013*mandible-.006*tear-.011*lip-.01*nostril+.009*rim;
    const close=smoothstep(j,end-.63,end);
    const x=(width+relief)*r*(1-close);
    const cleft=.026*bell(x,0,.014)*smoothstep(j,10.94,12.88)*lerp(smoothstep(c,-.64,-.19),.65,close);
    const shade=1+.071*c-.435*socket+.18*browRidge-.21*nose-.53*lip+.081*whiskers-
      .242*nostril+.141*rim-.213*tear+.084*cheek-.19*mandible-.251*bell(z,-.969,.025);
    return [x,y-.0022*whiskers*(1-close),z+cleft,lerp(coat,shade,smoothstep(j,0,1.66))];
  };
  b.camelCoat(48,5*end,skin,[0,4,4,.507],(u,v,_x,y,z)=>{
    const a=tau*u,j=v*end-neckRows.length;
    const bibLight=bell(cos(a),-.919,.483)*bell(v,.174,.175);
    const dark=bell(cos(a),.958,.304)*bell(v,.319,.157);
    const cheek=bell(y,.817,.065)*bell(z,-.789,.101);
    const brow=bell(y,.909,.048)*bell(z,-.765,.077);
    const muzzle=smoothstep(j,8.25,11);
    const tone=mottling(u,v)+.492*bibLight-.651*dark+.296*cheek-.59*muzzle-
      .657*brow+.221*bell(y,.97,.043)+.377*bell(y,.704,.031)*bell(z,-.878,.139);
    return lerp(bib(u),tone,smoothstep(v,0,.061));
  });
  pelt(b,1567,skin,(a,v,p)=>{
    if(v>.711 || (v>.53&&p[1]<.88))return;
    const rise=smoothstep(v,.05,.226)*(1-smoothstep(v,.5,.649));
    return [sin(a),(1-rise)*cos(a),rise*cos(a)];
  },.02);

  // Follow the darker nape and the light, folded bib with a mixture of
  // short undercoat and sparse curved clusters. The roots stay buried
  // in the skin so no distant tuft can detach when the neck bends.
  const amber=[0xbf905e,0xae784f,0xd8ab79,0xc38957,0xdab888,0xcfa776];
  const crest=[0x805033,0xad7144,0x996734,0x88583a,0x734528,0xc99763];
  for(let i=1;i<=1250;i++){
    const nape=i%5<2;
    const v=.067+.458*((i*.61803399)%1);
    const u=(nape?0:.5)+(nape?.075:.109)*sin(i*73.21);
    const p=skin(u,v),nx=sin(tau*u),rise=smoothstep(v,.064,.244);
    const ny=cos(tau*u)*(1-rise),nz=cos(tau*u)*rise;
    const length=(.021+(nape?.037:.047)*bell(v,nape?.317:.164,.111))*(.74+.26*sin(i*54.27));
    const brush=[.004*sin(i*3.51)+nx*.009,-length,.009+(.024*nz)+.008*sin(i*7.63)];
    const root=[p[0]-.003*nx,p[1]-.003*ny,p[2]-.003*nz];
    b.lock(root,[nx,ny,nz],brush,.0016+.00091*cos(i*3.93),(nape?crest:amber)[i%6]);
    if(i%4===1){
      b.lock(root,[nx,ny,nz],[brush[0]+.004*sin(i),-length*.77,brush[2]*.8],.0014,nape?mane:fur);
    }
  }

  for(const s of [-1,1]){
    const mark={s,ear:b.occlusion.length};
    face.push(mark);
    // The pinna leans away from the poll. Turn the concave side out
    // toward the camera and keep the rim uneven, with down around it.
    const ear=(u,v)=>{
      const a=u*tau,t=sin(PI*v),r=.045*(.89+.28*v)*t**.55;
      const side=r*sin(a),cup=.016*bell(cos(a),.946,.389)*t;
      const rim=r*.511*cos(a)-cup+.003*t*sin(a*3+v*7);
      return [s*(.079+.082*v+.014*t+.49*side+.871*rim),
        .885+.128*v-.343*side-.228*rim,-.636+.063*v+.871*side-.49*rim,
        .839+.272*v-.36*cup/.016];
    };
    b.patch(23,15,ear,fur,[0,.43,.43,.41],true);
    b.patch(10,9,(u,v)=>{
      const p=ear((u-.5)*.404,.217+.68*v);
      p[0]+=.0016*s;p[2]-=.0012;
      p[3]*=.83+.193*cos(9*u+2*v);
      return p;
    },0x9a6648,[0,.34,.24,.204]);
    for(let i=0;i<76;i++){
      const side=i%2?1:-1;
      const p=ear(side*(.192+.07*cos(i*7)),.291+.706*((i*.618)%1));
      b.lock(p,[s*side,.33,.29*side],[s*(side*.006+.003),.012+.007*cos(i*6),.006*side],
        .0015,i%3===0?0xb48861:0xe4bf89);
    }
    // The pupil, eyelids and lashes are parts of the same batch. Their
    // local movement is restricted to this interval of the mesh.
    mark.eye=b.occlusion.length;
    const canthus=t=>.889+.009*t-.002*sin(2*t*PI);
    const eye=(u,v)=>{
      const open=sin(PI*u)**.779;
      const arch=(v-.46)*2;
      const rise=open*(.011+.007*v);
      return [s*(.1275+open*(.014-.007*arch*arch)-.005*u),
        canthus(u)+arch*rise,-.726-.081*u,.54+.34*v+.25*open];
    };
    b.patch(21,8,eye,0x674729);
    b.patch(15,8,(u,v)=>{
      const p=eye(.128+.699*u,.026+.941*v);
      p[0]+=s*.0017;
      p[3]*=.79+.306*cos(15*u+v);
      return p;
    },0x25180f);
    b.patch(9,4,(u,v)=>{
      const p=eye(.493+.132*u,.61+.213*v);
      p[0]+=s*.0025;
      p[3]=sin(PI*u)*sin(PI*v)*1.48;
      return p;
    },0xf8e6cc);
    const lid=t=>eye(t,1);
    b.cord(lid,t=>.0037+.0023*sin(PI*t),0x492719,19,7);
    b.cord(t=>{
      const p=lid(t);
      p[1]+=.0077+.0039*sin(PI*t);
      p[0]-=s*.0062;
      return p;
    },t=>.0052+.0035*sin(PI*t),0x906042,16,6,[0,.16,.54,.15]);
    b.cord(t=>eye(t,0),t=>.0034+.0024*sin(PI*t),0x805230,18,5);
    for(let i=1;i<22;i++){
      const r=i/22,p=lid(r),len=.013+.009*sin(PI*r)+.0024*cos(i*4.73);
      b.cord(t=>[p[0]+s*len*t,p[1]+(.009+.003*cos(i))*t*t-.004*t,
        p[2]+(.015-.021*r)*t],t=>.00139-.00126*t,i%4?0x39291e:0x775338,3,3);
    }
    mark.end=b.occlusion.length;
    for(let i=1;i<=57;i++){
      const t=i*.618%1,u=(i*.4231)%1;
      const p=skin(s*Math.acos(.641+.117*u)/tau,atSkull(2.11+2.22*t));
      b.lock(p,[s,.61,.05],[s*.006,.005,-.019-.007*cos(i)],.001,amber[i%6]);
    }

    const feature=(station,c,lift)=>{
      const p=skin(s*Math.acos(c)/tau,atSkull(station));
      p[0]+=s*lift;
      return p;
    };
    // The nostril narrows to a slit at the rear of its folded upper rim.
    // Tilt the near edge through the actual muzzle skin, with darker wet
    // hair in the recess. Keep the opening and its shadow joined.
    const nostril=(u,v)=>{
      const h=.131*sin(PI*v)**.694*(.52+.736*v);
      const p=feature(8.91+2.79*v,nostrilAxis(v)+(2*u-1)*h,.0035);
      p[3]=.397+.261*(1-u)+.143*v;
      return p;
    };
    b.patch(6,22,nostril,0x50301e);
    b.cord(t=>nostril(1,t),t=>.0012+.004*sin(PI*t),0xb88052,22,6);
    b.cord(t=>nostril(0,t),t=>.00074+.0025*sin(PI*t),0x926043,22,5);
    const mouth=t=>{
      const j=7.32+4.53*t;
      const [top,,low]=spline(profile,atSkull(j));
      const c=clamp(2*(lipHeight(j)-low)/(top-low)-1,-.949,.96);
      return feature(j,c,.0035);
    };
    b.cord(mouth,t=>.0008+.00232*sin(t*PI),0x54321f,29,5);
    b.cord(t=>{
      const p=mouth(t);
      p[1]-=.0045;
      p[0]+=s*.0017;
      return p;
    },t=>.0013+.0021*sin(t*PI),0x996344,29,5);
    // Use darker, short whiskers near the nose. A few lie beyond the
    // outline of the chin. The soft mottled hair inside that silhouette
    // comes from the skin, avoiding isolated bright single-pixel fibres.
    for(let i=0;i<27;i++){
      const v=(i*.65919)%1;
      const p=feature(8.67+3.42*v,-.206+.197*sin(63.8*i),-.0012);
      b.lock(p,[s,-.14,-.24],[s*(.008+.004*sin(i*7)),-.004,-.009*v],.00061,0x724729);
    }
    for(let i=0;i<84;i++){
      const v=(i*.5341)%1;
      const p=feature(8.29+3.29*v,-.924-.073*cos(i*5.847),-.0006);
      p[1]+=.0022;
      b.lock(p,[s*.29,-.91,-.01],[s*.002,-.009-.006*v+.004*sin(76*i),.007],.00114,crest[i%4]);
    }

    const bit=bitAnchor(s);
    const cheek=[[s*.061,.952,-.594],[s*.124,.894,-.662],[s*.146,.847,-.744],
      [s*.142,.84,-.828],[s*.113,.817,-.907],bit];

    b.cord(t=>spline(cheek,t),.01,bridle,20,7,[2,.61,2,.47]);
    b.cord(t=>{const p=spline(cheek,t);p[0]+=.009*s;return p;},.0013,0xc0965b,20,4);
    b.cord(t=>[bit[0],bit[1]+.024*sin(t*tau),bit[2]+.025*cos(t*tau)],.0042,0xc5975a,19,6);
    for(const v of [.26,.69,.917])b.oval(spline(cheek,v),[.01,.008,.008],gold,null,8,5);
  }
  // Both bridles conform to the actual skin instead of cutting straight
  // through the underside of the jaw.
  for(const [station,width] of [[7,.36],[1.57,.246]]){
    const band=(u,v)=>{
      const j=atSkull(station+width*(v-.5)),p=skin(u,j);
      const [y,z,lo,front]=spline(profile,j);
      const a=u*tau,d=.0049*cos(a)/Math.hypot(y-lo,z-front);
      return [p[0]+.0049*sin(a),p[1]+d*(y-lo),p[2]+d*(z-front)];
    };
    b.patch(40,4,band,bridle,[2,2,.18,.49],true);
    for(const v of [0,1])b.cord(t=>band(t,v),.0029,leatherEdge,40,5);
  }
}

// Independent ear turns and a short blink occasionally break the steady
// pose. These ranges are beyond the neck's muscle blend. Keep the original
// coordinates and restore them exactly when a gesture ends or motion is off.
function faceMotion(mesh,marks) {
  const {position,normal}=mesh.geometry.attributes;
  const p=position.array,n=normal.array;
  const start=marks[0].ear*3,end=marks.at(-1).end*3;
  const rest=p.slice(start,end),normals=n.slice(start,end);
  let lastBlink=0;
  return (time,amount)=>{
    const cycle=time%7.93;
    const blink=amount*Math.max(bell(cycle,2.318,.071),bell(cycle,7.146,.08));
    let dirty=false;
    for(const mark of marks) {
      const {ear,eye,end,s}=mark;
      const turn=amount*(.23*bell(cycle,s>0?3.47:3.71,.216)-.123*bell(cycle,s>0?6.15:1.1,.164));
      if(Math.abs(turn-(mark.lastTurn??0))>.0003 || (!amount&&mark.lastTurn)) {
        mark.lastTurn=turn;
        for(let k=ear*3;k<eye*3;k+=3){
          const i=k-start,x=rest[i]-.079*s,z=rest[i+2]+.636;
          const a=s*turn*smoothstep(rest[i+1],.89,.984),c=cos(a),r=sin(a);
          p[k]=.079*s+x*c+z*r;
          p[k+2]=-.636+z*c-x*r;
          n[k]=normals[i]*c+normals[i+2]*r;
          n[k+2]=normals[i+2]*c-normals[i]*r;
        }
        dirty=true;
      }
      if(Math.abs(blink-lastBlink)>.0003 || (!amount&&lastBlink)) {
        for(let k=eye*3;k<end*3;k+=3){
          const i=k-start;
          const y=.885-.1*(rest[i+2]+.726);
          p[k+1]=lerp(rest[i+1],y,.923*blink);
        }
        dirty=true;
      }
    }
    if(dirty){
      lastBlink=blink;
      position.needsUpdate=normal.needsUpdate=true;
    }
  };
}

// Relax the transition from the curved socket to the descending limb.
// The boundary remains fixed. Work once on the rest mesh, never per step.
function fitShoulder(points,sides,front) {
  const step=3*(sides+1),extent=front?18:34,passes=front?20:96;
  const previous=new Float32Array((extent+1)*step);
  for(let pass=0;pass<passes;pass++) {
    for(let k=0;k<previous.length;k++)previous[k]=points[k];
    for(let j=1;j<extent;j++){
      const weight=.238*(1-smoothstep(j,10,extent));
      for(let i=0;i<sides;i++){
        const k=step*j+3*i;
        const l=i?k-3:k+3*(sides-1);
        for(let c=0;c<3;c++){
          const p=k+c;
          points[p]+=weight*(previous[p-step]+previous[p+step]+previous[l+c]+previous[p+3]-4*previous[p]);
          if(i===0)points[p+3*sides]=points[p];
        }
      }
    }
  }
}

// The scapula and hindquarter have different cross-sections. The stifle
// lies forward of the hock, while the elbow trails the front carpus.
function upperLimb(b,front,s,top,join) {
  const frontRows=[
    [.178,.021,.038,-.077,.023,.64],[.129,.087,.143,-.052,.023,.74],
    [.051,.147,.214,-.027,-.012,.86],[-.09,.173,.228,-.012,-.011,.96],
    [-.23,.18,.218,-.009,.021,1],[-.352,.156,.184,-.006,.065,1.035],
    [-.437,.128,.151,-.006,.094,.935],[-.55,.096,.124,-.002,.051,.985],
    [-.647,.073,.088,-.002,.026,1.04],[-.729,.057,.069,0,.014,1],
    [-.799,.054,.066,0,.008,.939],[-top+.034,.062,.077,0,0,.911],
    [-top,.062,.074,0,-.003,.859],[-top-.032,.051,.064,0,-.003,.822],
    [-top-.069,.009,.011,0,.002,.766],
  ];
  const backRows=[
    [.216,.004,.019,-.063,-.046,.61],[.182,.099,.144,-.049,.006,.71],
    [.127,.156,.209,-.022,.073,.91],[.044,.194,.265,-.003,.111,1.01],
    [-.066,.211,.297,.002,.111,1.048],[-.19,.201,.298,-.002,.096,1],
    [-.293,.191,.29,-.004,.031,1],[-.387,.173,.238,-.003,-.043,.983],
    [-.463,.152,.19,.001,-.11,.945],[-.514,.124,.161,.003,-.134,.913],
    [-.604,.108,.139,.005,-.088,.955],[-.726,.074,.09,.003,-.022,.982],
    [-.796,.054,.071,.001,.022,.913],[-top+.047,.053,.081,0,.035,.897],
    [-top+.003,.056,.079,0,.03,.857],[-top-.036,.049,.057,0,.018,.884],
    [-top-.069,.002,.003,0,.009,.813],
  ];
  const rows=front?frontRows:backRows;
  const {rim,rows:loops}=join;
  const sides=rim.length-1;
  // Each point begins at its own height on the curved rib cage. The
  // sections converge below the elbow before the IK-controlled joint.
  const elbow=(front?8:10)/(rows.length-1);
  for(const p of rim) {
    let lo=0,hi=elbow;
    for(let i=0;i<12;i++){
      const v=(lo+hi)/2;
      if(spline(rows,v)[0]>p.y)lo=v;
      else hi=v;
    }
    p.start=(lo+hi)/2;
  }
  const surface=(u,v,i=Math.round(u*sides))=>{
    const p=rim[i];
    if(v===0)return [p.x,p.y,p.z,p.shade];
    const at=v<.5?lerp(p.start,elbow,2*v):lerp(elbow,1,2*v-1);
    const [y,w,d,x,z,shade]=spline(rows,at);
    const a=tau*u,r=sin(a),c=cos(a),outer=s*r,haunch=bell(y,-.164,.273);
    const line=bell(c,-.104-.7*y,.19)*bell(outer,.96,.26);
    const adductor=bell(outer,-1,.54)*haunch;
    const groove=bell(outer,-.36+.19*y,.167)*bell(c,.91,.395)*bell(y,-.221,.307);
    const ridge=.0047*cos(a*3-y*6.7)*haunch+.0018*sin(a*13+y*9.4);
    const pad=Math.min(1,w*18);
    const quad=front?0:bell(c,-.59+.49*y,.434)*bell(y,-.36,.177);
    // Draw a long oblique hollow behind the shoulder and two cords above
    // the hock. Broad planes carry the shape at the normal follow distance.
    const scapula=front?bell(c,-.63-1.77*y,.235)*bell(y,-.18,.213):0;
    const triceps=front?bell(c,.595,.333)*bell(y,-.327,.136):0;
    const thigh=front?0:bell(c,.724-.8*(y+.21),.244)*bell(y,-.166,.294);
    const channel=front?0:bell(c,.963,.183)*bell(outer,.243,.199)*bell(y,-.252,.199);
    const joint=bell(y,-top+.013,.048)*bell(c,front?-.961:.981,.338);
    const out=(ridge+.014*line*haunch+.019*quad-.008*adductor-.013*groove+
      .018*triceps-.011*scapula+.015*thigh-.012*channel+.003*joint)*pad;
    const rear=bell(c,.929,.277)*bell(y,-.123,.189);
    const width=front?w:w*(.849+.151*smoothstep(-y,.206,.653));
    const radius=x*s+r*(width+out);
    const depth=z+c*(d+out)+.008*rear;
    const light=shade+.065*line+.116*rear+.086*quad-.356*adductor-.285*groove+
      .05*cos(6*a-y*8)*haunch+.097*triceps-.109*scapula+.084*thigh-.17*channel-.158*joint;
    const blend=smoothstep(v,0,front?.354:.286);
    const ease=v*(1-smoothstep(v,0,.216));
    const throat=front?.448:.428;
    return [lerp(p.x,radius,blend)-.121*r*ease,y,
      lerp(p.z,depth,blend)-throat*c*ease,lerp(p.shade,light,blend)];
  };
  b.camelCoat(sides,loops,surface,[0,2,2,.544],(u,v,_x,y)=>{
    const a=u*tau;
    const inner=bell(s*sin(a),-1,.375)*bell(y,-.26,.36);
    const callus=bell(y,-top,.061)*bell(cos(a),front?-1:1,.641);
    const tendon=bell(y,-.44,.19)*bell(cos(a),.802,.241);
    return mottling(u,v)-.544*inner-.81*callus+.238*bell(y,-.616,.124)-.382*tendon+
      .141*bell(y,-.213,.19)*bell(cos(a),.324,.316);
  });
  fitShoulder(b.points,sides,front);
  // Sample the relaxed triangles themselves so a lock follows the
  // same flex weight as the coat immediately beneath it.
  function hairRoot(u,v) {
    const a=u*sides,q=v*loops,i=Math.floor(a),j=Math.floor(q);
    const x=a-i,y=q-j,step=3*(sides+1),k=j*step+3*i;
    const source=b.points,p=[];
    const start=Math.max(x,y),end=Math.min(x,y);
    for(let c=0;c<3;c++) {
      p.push(source[k+c]*(1-start)+source[k+c+(x>y?3:step)]*(start-end)+source[k+c+step+3]*end);
    }
    return p;
  }
  pelt(b,front?459:849,hairRoot,(a,v,p)=>{
    if(v<.314 || p[1]<-.631 || s*sin(a)<-.73)return;
    join.hair.push(v*loops);
    return [sin(a),.28*sin(v*tau),cos(a)];
  },front?.019:.025);
}

function lowerLimb(b,front,bottom,s) {
  const hock=front?.003:.033;
  const rows=[
    [.059,.011,.014,.008,.76],[.031,.045,.054,.011,.82],
    [.001,.056,.069,.012,.87],[-.041,.052,.063,hock*.67+.006,.896],
    [-.083,.048,.061,hock,.93],[-.144,.04,.05,hock*.76,.96],
    [-.226,.035,.043,hock*.38,.98],[-.339,.032,.039,-.003,1],
    [-bottom+.197,.033,.039,-.006,1],[-bottom+.112,.036,.044,-.002,.96],
    [-bottom+.061,.038,.049,.005,.924],[-bottom+.032,.043,.054,.008,.903],
    [-bottom,.046,.056,.005,.84],[-bottom-.034,.036,.038,0,.8],
    [-bottom-.048,.007,.012,0,.77],
  ];
  const cannon=(u,v)=>{
    const [y,w,d,z,shade]=spline(rows,v);
    const a=u*tau,r=sin(a),c=cos(a);
    const tendon=bell(c,.537+.157*v,.194)*bell(v,.491,.291);
    const bone=bell(c,-.644+.139*v,.284)*bell(v,.534,.276);
    const joint=bell(v,.161,.079)*bell(c,front?-.958:.952,.552);
    const heel=bell(v,.794,.115)*bell(c,.86,.336);
    const sweep=(front?-.008:.004)*bell(v,.535,.182);
    const crease=bell(v,.742,.099)*(.55*sin(168*y+3*c)+.34*sin(273*y-4*c));
    const bow=s*(front?.002:.0084)*bell(v,.579,.184);
    return [r*(w-.0049*tendon+.0023*bone+.0019*crease)+bow,y,
      z+c*(d+(front?.007:.012)*joint+.005*heel+.002*crease)+sweep,
      shade-.169*tendon+.084*bone-.221*joint-.078*heel+.148*crease];
  };
  b.camelCoat(24,40,cannon,[0,1,2,.379],(u,v)=>{
    const c=cos(tau*u);
    return .67*mottling(u,v)+.269*bell(v,.469,.212)-.432*bell(v,.823,.104)-
      .699*bell(v,.173,.115)*bell(c,front?-1:1,.743);
  });
}

function footPad(b,front) {
  // The heel is narrower and taller than the spreading toes. An offset
  // crease runs between two heel cushions and continues to the sole.
  const cushion=[
    [.169,.023,.03,.031,.84],[.142,.039,.045,.029,.92],[.109,.043,.055,.018,.99],
    [.084,.053,.067,.006,1],[.062,.068,.083,-.006,.96],
    [.046,.079,.097,-.015,.894],[.026,.085,.106,-.022,.813],
    [.012,.087,.111,-.025,.716],[.003,.085,.108,-.024,.633],
    [-.006,.078,.097,-.025,.568],[-.011,.002,.002,-.018,.54],
  ];
  const heelPad=(u,v)=>{
    const [y,w,d,z,shade]=spline(cushion,v),a=tau*u,s=sin(a),c=cos(a);
    const cleft=bell(s,0,.22)*smoothstep(-c,.38,.98)*bell(y,.047,.052);
    const back=smoothstep(c,-.31,.97);
    const heel=bell(y,.062,.043)*back;
    const split=bell(s,.04,.172)*back*bell(y,.048,.036);
    const ridge=bell(Math.abs(s),.41,.217)*heel;
    const crease=bell(y,.051,.021)*(.73*cos(13*a)+.47*cos(12*a+21*v));
    const taper=1-(front?.19:.264)*back*smoothstep(v,.13,.63);
    const roll=bell(y,.083,.039)*back;
    return [s*(w*taper+.0021*crease),y-.007*cleft+.005*split,
      z+c*d+.021*cleft+.009*ridge-.013*split+.007*roll,
      shade-.268*cleft-.264*split+.089*ridge-.078*crease];
  };
  b.camelCoat(32,23,heelPad,[0,.86,.69,.29],(u,v)=>.59*mottling(u,v)-
    .714*smoothstep(v,.397,.724)-.254*bell(v,.118,.083));
  for(const sign of [-1,1]){
    b.loft([[.094,.009,.025,sign*.016,-.018,.85],[.079,.03,.064,sign*.029,-.041,.95],
      [.057,.041,.084,sign*.037,-.057,1],[.034,.044,.092,sign*.041,-.065,.923],
      [.016,.042,.093,sign*.043,-.065,.8],[.004,.037,.091,sign*.043,-.06,.641],
      [-.004,.008,.008,sign*.042,-.052,.58]],16,0xb08962,[0,.37,.59,.29]);
    b.patch(12,6,(u,v)=>{
      const a=(u-.5)*3.4,arch=cos(a);
      return [sign*.042+.024*sin(a)*(.812+.188*v),
        .006+.033*(1-v)*(.742+.258*arch),
        -.144-.021*arch+.018*(1-v)**2,.74+.19*arch-.229*v];
    },0x724f39);
  }
}

function camelTail(b) {
  const spine=[[0,0,-.012],[-.003,-.064,.064],[-.003,-.136,.099],[.007,-.281,.091],
    [.021,-.449,.053],[.026,-.581,.04],[.02,-.711,.058],[.011,-.805,.092]];
  const shaft=(u,v)=>{
    const [x,y,z]=spline(spine,v);
    const r=.018+.021*bell(v,.065,.222)+.014*bell(v,.853,.128)-.018*bell(v,1,.041);
    const a=tau*u;
    return [x+r*sin(a),y,z+.882*r*cos(a),.8+.116*cos(a)-.267*smoothstep(v,.57,.89)];
  };
  b.camelCoat(16,26,shaft,[0,.389,1.442,.421],(u,v)=>.11*mottling(u,v)-.812*smoothstep(v,.433,.802));
  for(let i=0;i<248;i++){
    const u=(.554381*i)%1,v=.027+.692*((i*.618033)%1);
    const p=shaft(u,v),a=tau*u;
    b.lock(p,[sin(a),0,cos(a)],[.006*sin(a),-.026-.019*sin(7*i),.006*cos(a)],.0016,i%3?fur:mane);
  }
  // Fan out from the last vertebrae into loose, darker guard hairs.
  for(let i=0;i<68;i++) {
    const a=tau*((i*.41421356)%1),v=.597+.166*((.618*i)%1);
    const [x,y,z]=spline(spine,v),len=.806+y+.052*sin(29*i)+.018*cos(47*i);
    const r=.024+.011*sin(7*i);
    b.cord(t=>{
      const w=r*(.4+.451*t+.6*sin(PI*t));
      return [x-.016*t*t+w*sin(a+.179*t),
        y-Math.max(.117,len)*t,z+.062*t*t+w*cos(a+.236*t)];
    },t=>.0057*(1-t*.978),i%5===1?mane:i%3?brow:0x473124,6,4);
  }
}

// A loose switch follows a beat behind the base of the tail. Keep its
// roots fixed to the sacrum and relax the bend back to rest when still.
function switchMotion(tail) {
  const {position,normal}=tail.geometry.attributes;
  const p=position.array,n=normal.array,rest=p.slice(),base=n.slice();
  const flex=new Float32Array(position.count);
  for(let i=0;i<position.count;i++)flex[i]=smoothstep(-rest[i*3+1],.263,.818);
  position.setUsage(T.DynamicDrawUsage);
  normal.setUsage(T.DynamicDrawUsage);
  let last=0;
  return bend=>{
    if(bend===last || (bend!==0&&Math.abs(bend-last)<.00025))return;
    last=bend;
    for(let i=0,k=0;i<flex.length;i++,k+=3){
      const move=flex[i]*bend;
      p[k]=rest[k]+move*(.243-rest[k+1]);
      const tilt=2*move;
      const m=1/Math.sqrt(1+tilt*tilt);
      n[k]=(base[k]-tilt*base[k+1])*m;
      n[k+1]=(base[k+1]+tilt*base[k])*m;
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}

function makeCamel(parent,materials) {
  const rig=new T.Group();
  parent.add(rig);
  const body=sculpt(rig,materials,'Dromedary · saddle and hump',0,0,0,camelBody);
  const face=[];
  const neck=sculpt(body,materials,'Dromedary · neck and bridle',0,neckY,neckZ,b=>camelHead(b,face));
  const twitch=faceMotion(neck,face);
  const flexNeck=bindMuscle(neck,null,null,(_x,y,z)=>1-smoothstep(.75*y-.58*z,.065,.65));
  const tail=sculpt(body,materials,'Dromedary · tail',0,1.696,.913,camelTail);
  const bendTail=switchMotion(tail);

  const legs=[];
  for(const s of [-1,1]) for(const front of [false,true]){
    const hip=new T.Vector3(s*(front?.23:.169),front?1.632:1.609,front?-.586:.572);
    const top=front?.875:.898,bottom=front?.649:.633;
    const join=skinJoin(body,front,s,hip);
    const upper=sculpt(rig,materials,'Shoulder',0,0,0,b=>upperLimb(b,front,s,top,join));
    const lower=sculpt(rig,materials,'Cannon',0,0,0,b=>lowerLimb(b,front,bottom,s));
    const pad=sculpt(rig,materials,'Pad',0,0,0,b=>footPad(b,front));
    const flex=join.weld(upper);

    const name='Camel '+(s===1?'right ':'left ')+(front?'fore':'hind');
    pad.name=name+' pad'; upper.name=name+' upper'; lower.name=name+' lower';
    pad.rotation.order='YXZ';
    // Let the forefoot leave just after the hindfoot on the same side.
    // A longer delay puts both pads in the same space mid-swing.
    legs.push({upper,lower,pad,hip,top,bottom,s,front,flex,offset:(s===1?0:.50)+(front?.087:0),
      contact:new T.Vector3(), takeoff:new T.Vector3(), toe:new T.Vector3(),
      stamp:NaN, grounded:true, joinAt:0, heading:0, lift:0, roll:0,
      heldAtRest:true, firstRelease:null, previousLift:0, previousRoll:0});
  }
  // The broad body shadow alone makes the far feet look suspended. Keep a
  // soft contact under each pad, with all four contacts in one draw call.
  const footprint = new T.Object3D();
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:materials.shade.map,color:0x351820,transparent:true,
      opacity:.64,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),legs.length);
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  shadows.frustumCulled=false;
  shadows.renderOrder=1;
  rig.add(shadows);
  function contactShadows() {
    for (let i=0;i<legs.length;i++) {
      const {pad,lift,roll}=legs[i];
      const weight=1-smoothstep(lift,.014,.23);
      footprint.position.set(0,.013,-.037).applyQuaternion(pad.quaternion).add(pad.position);
      footprint.position.y-=lift;
      footprint.rotation.copy(pad.rotation);
      footprint.rotation.x-=roll;
      footprint.scale.set(.402*weight*pad.scale.x,1,.522*weight*pad.scale.z);
      footprint.updateMatrix();
      shadows.setMatrixAt(i,footprint.matrix);
    }
    shadows.instanceMatrix.needsUpdate=true;
  }
  return {rig,body,neck,tail,legs,flexNeck,twitch,bendTail,contactShadows};
}

// The gunwales, ribs and planks all use the same hull stations. The steering
// board stays behind the transom, leaving room for the rider on the aft thwart.
function makeBoat(parent,materials) {
  const stations=[
    [-1.97,.012,.609,.351],[-1.69,.165,.446,-.01],[-1.34,.36,.347,-.165],
    [-.79,.515,.291,-.247],[-.15,.575,.26,-.27],[.47,.566,.272,-.255],
    [.93,.49,.317,-.205],[1.29,.373,.361,-.072],[1.53,.282,.426,.059],
  ];
  const side=(u,s,t)=>{
    const [z,w,rim,keel]=spline(stations,u);
    const camber=.042+.958*sin(t*1.52);
    return [s*w*camber,lerp(keel,rim,t),z];
  };
  const deck=(u,v)=>{
    const [z,w,rim]=spline(stations,u);
    return [v*w*.946,Math.max(.093,rim-.162)+.011*(1-v*v),z];
  };
  const base=[.119,.102,-.741],top=[.136,2.966,-1.149];
  const low=[-1.091,.987,-1.77],high=[1.207,3.55,-.474],clew=[.994,.832,-.301];
  const timber=0x7b543a,pale=0x986944,oiled=0x462d20;
  const wood=sculpt(parent,{solid:materials.solid},'Sambuk · hull and spar',0,0,0,b=>{
    const coats=[0x523525,0x563c2d,0x72432a,0x664230,0x704e3b,0x765037,0x936644,0x603f2d];
    for(const s of [-1,1]){
      for(let i=0;i<coats.length;i++){
        const plank=(u,v)=>{
          const p=side(u,s,(i+v)/coats.length);
          p[0]+=s*.005*sin(PI*v);
          return p;
        };
        b.patch(26,3,plank,coats[i]);
        if(i>2)b.cord(t=>plank(t,0),.0042,oiled,26,4);
      }
      b.cord(t=>side(t,s,1),.033,pale,32,9);
      b.cord(t=>side(t,s,.894),.0095,0xaf8150,32,6);
      for(let j=1;j<13;j++){
        const u=j/13;
        b.cord(v=>side(u,s,.47+.546*v),.0215,timber,8,6);
        b.oval(side(u,s,1),[.036,.041,.029],oiled,null,7,4);
      }
    }
    b.patch(14,10,(u,v)=>{const p=side(1,2*u-1,v);p[2]+=.016*sin(PI*u);return p;},timber);
    for(let j=1;j<5;j++)b.cord(t=>side(1,2*t-1,j/5),.007,oiled,9,4);
    for(let i=0;i<9;i++){
      b.patch(32,3,(u,v)=>deck(u,2*(i+v)/9-1),i%3?0x815b40:0x976a47);
      b.cord(t=>deck(t,2*i/9-1),.0045,oiled,32,4);
    }
    b.cord(t=>spline([[0,.241,-1.89],[0,.572,-1.97],[0,.823,-2.08]],t),
      t=>.064-.026*t,timber,10,9);
    b.cord(t=>spline([[0,.456,1.508],[0,.188,1.543],[0,-.236,1.748]],t),
      t=>.044+.016*t,oiled,8,8);
    b.patch(12,6,(u,v)=>[.024*cos(tau*u),-.239+.5*v,1.727-.16*v+.103*sin(u*tau)],timber,null,true);
    for(const [z,w] of [[.72,.972],[-.56,1.025]]){
      b.patch(14,8,(u,v)=>[(v-.5)*w,.323+.036*signedPower(cos(u*tau),.36),
        z+.102*signedPower(sin(u*tau),.36)],pale,null,true);
      for(const s of [-1,1])b.cord(t=>[s*w*.409,.104+.207*t,z],.035,timber,2,6);
    }
    b.cord(t=>spline([base,top],t),t=>.046-.018*t,timber,6,11);
    b.cord(t=>spline([low,high],t),t=>.033-.011*t,timber,6,11);
    b.cord(t=>spline([[-.335,.328,1.172],[-.481,.357,-.64]],t),.017,timber,5,7);
    b.oval([-.478,.36,-.732],[.053,.015,.172],pale);
  });
  const rope=0xb08c5d;
  sculpt(wood,materials,'Sambuk · rigging and woven creel',0,0,0,b=>{
    for(const end of [[-.46,.321,-.74],[.47,.296,-.648],[.017,.607,-1.91],high,low]){
      b.cord(t=>spline([top,end],t),.0071,0x836141,5,5);
    }
    for(const [p,r] of [[base,.051],[top,.034],[[.109,2.323,-1.102],.056],[[0,.399,1.523],.058]]){
      b.cord(t=>[p[0]+r*sin(tau*5*t),p[1]+.086*t-.022,p[2]+r*cos(tau*5*t)],.0088,rope,51,5);
    }
    b.cord(t=>spline([clew,[.562,.286,.34]],t),.009,0x825c38,5,6);
    for(let i=0;i<14;i++){
      const p=spline([low,high],(i+.5)/14);
      b.cord(t=>[p[0]+.031*sin(tau*t),p[1]-.026+.054*cos(tau*t),p[2]-.032*sin(tau*t)],
        .0054,rope,11,4);
    }
    const basket=(u,v)=>{
      const a=tau*u,r=.126+.014*v+.0028*sin(17*a+v*57);
      return [-.163+r*sin(a),.198+.198*v,1.132+r*cos(a),.62+.36*v];
    };
    b.patch(46,16,basket,0xa27747,[0,2,1,.21,(u,v)=>[v,u]],true);
    for(let i=0;i<13;i++){
      b.cord(t=>basket(t,i/12),i===12?.01:.004,i%2?0x866138:0xb68953,31,5);
    }
    for(let i=0;i<15;i++)b.cord(t=>basket(i/15,t),.0047,rope,6,4);
    b.oval([-.163,.251,1.132],[.122,.017,.122],0x533a22,null,15,5);
    for(let i=0;i<5;i++){
      b.oval([-.164+.073*sin(i*2.4),.276+.013*i,1.126+.059*cos(i*2.4)],
        [.041,.034,.042],i%2?0xc58126:0xa9661f,null,10,6);
    }
    b.cord(t=>{
      const a=t*tau*4.8,r=.112-.082*t;
      return [.163+cos(a)*r,.224+.013*t,1.12+sin(a)*r];
    },.0095,rope,88,5);
    b.oval([0,.386,.72],[.344,.04,.14],redShade,[3,1,1,.85],24,8);
  });
  // The curved lateen is built from parallel sewn panels. Only the free
  // canvas moves. All three corners and the edge at the yard remain fixed.
  const sheet=sculpt(wood,materials,'Lateen · sewn cotton',0,0,0,b=>{
    const sail=(u,v)=>{
      const a=u*(1-v),c=u*v,w=1-u;
      const pressure=Math.max(0,27*a*c*w);
      const belly=.234*pressure+.067*sin(PI*v)*u;
      const ripple=(.006*sin(58*u+9*v)+.004*sin(91*u-v*4))*(.18+pressure);
      const seam=.009*cos(8*tau*u)*sin(PI*v)*u;
      return [low[0]*w+high[0]*a+clew[0]*c-.261*belly,
        low[1]*w+high[1]*a+clew[1]*c-.05+.058*sin(PI*u)*v,
        low[2]*w+high[2]*a+clew[2]*c+belly+ripple+seam,
        .95+.058*sin(19*u+v)+.038*cos(9*v+6*u)-.13*bell(v,.046,.072)];
    };
    for(let i=0;i<8;i++){
      b.patch(6,20,(u,v)=>sail((i+u)/8,v),[0xdfd2b4,0xe5dac1,0xece1c8][i%3]);
      if(i)b.cord(t=>sail(i/8,t),.0045,0xbcab88,21,4);
    }
    for(const v of [0,1])b.cord(t=>sail(t,v),.011,0xd6bc8f,36,5);
    b.cord(t=>sail(1,t),.009,0xbfa575,24,5);
    for(const v of [.039,.953])b.cord(t=>sail(t,v),.0032,0xad9877,32,4);
  });
  const position=sheet.geometry.attributes.position,baseSheet=position.array.slice();
  const weight=new Float32Array(position.count);
  const ax=high[0]-low[0],ay=high[1]-low[1],bx=clew[0]-low[0],by=clew[1]-low[1];
  const det=ax*by-ay*bx;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)-low[0],y=position.getY(i)-low[1]+.05;
    const a=(by*x-bx*y)/det,c=(ax*y-ay*x)/det;
    weight[i]=Math.max(0,27*a*c*(1-a-c));
  }
  position.setUsage(T.DynamicDrawUsage);
  wood.userData.trim=(time,speed,turn,reduced)=>{
    const pressure=reduced?0:.052*sin(time*1.64)+.038*sin(.69*time)+.012*speed;
    const heave=reduced?0:clamp(turn,-1,1)*.082;
    for(let i=0;i<weight.length;i++){
      const j=i*3,lift=weight[i]*(pressure+(reduced?0:.018*sin(6.1*time+baseSheet[j+1]*3.1)));
      position.array[j]=baseSheet[j]-.26*lift+heave*weight[i];
      position.array[j+2]=baseSheet[j+2]+lift;
    }
    position.needsUpdate=true;
  };
  return wood;
}

const down=new T.Vector3(0,-1,0);
const reach=new T.Vector3(), bend=new T.Vector3(), hinge=new T.Vector3(), anklePoint=new T.Vector3();
const target=new T.Vector3(), offset=new T.Vector3();
const {clamp,lerp,smoothstep,smootherstep}=T.MathUtils;

// The track uses x and s (positive along the route) while the model faces -z.
function groundPoint(out,state,x,z,advance=0,turn=0) {
  const h=state.heading+turn, c=Math.cos(h), s=Math.sin(h);
  const mid=state.heading+turn*.5;
  return out.set(state.x+x*c-z*s+advance*Math.sin(mid),0,
    state.s-x*s-z*c+advance*Math.cos(mid));
}

function levelPad(leg,state,baseY) {
  const dx=leg.toe.x-state.x, ds=leg.toe.z-state.s, c=Math.cos(state.heading), s=Math.sin(state.heading);
  const floor=footHeight(leg.toe.x,leg.toe.z);
  // At the edge of a narrow bridge a pad can overhang the deck. Keep it on
  // the near supporting surface instead of reaching down into the water.
  const y=clamp(floor-baseY,-.27,.27);
  leg.pad.position.set(dx*c-ds*s,y+leg.lift+.001,-dx*s-ds*c);
  const fx=Math.sin(leg.heading), fs=Math.cos(leg.heading);
  const fore=footHeight(leg.toe.x+.11*fx,leg.toe.z+.11*fs);
  const aft=footHeight(leg.toe.x-.11*fx,leg.toe.z-.11*fs);
  const right=footHeight(leg.toe.x+.09*fs,leg.toe.z-.09*fx);
  const left=footHeight(leg.toe.x-.09*fs,leg.toe.z+.09*fx);
  const pitch=Math.abs(fore-aft)<.105?Math.atan2(fore-aft,.22):0;
  const bank=Math.abs(right-left)<.083?Math.atan2(right-left,.18):0;
  const splay=leg.s*(leg.front?.024:.061);
  leg.pad.rotation.set(pitch+leg.roll,state.heading-leg.heading-splay,bank);
  // Weight flattens and splays the pad around a ground-level pivot.
  // Unload before the swing reaches its apex. No vertex updates are needed.
  const load=1-smoothstep(leg.lift,.002,.073);
  leg.pad.scale.set(.916+(leg.front?.152:.12)*load,1.078-.087*load,.973+.056*load);
}

function solveLeg(leg,body) {
  const {upper,lower,pad,top,bottom,front}=leg;
  anklePoint.set(0,.122*pad.scale.y,.03*pad.scale.z).applyQuaternion(pad.quaternion).add(pad.position);
  upper.position.copy(leg.hip).applyQuaternion(body.quaternion).add(body.position);
  // The shoulder blade glides with the foreleg. The hip travels less.
  upper.position.z+=clamp((anklePoint.z-upper.position.z)*(front?.32:.26),-.254,.254);
  reach.subVectors(anklePoint,upper.position);
  const distance=Math.max(.001,reach.length());
  reach.multiplyScalar(1/distance);
  // Blend into extension so the hock does not snap as the stride widens.
  const slack=top+bottom-distance;
  const length=top+bottom-.5*(slack+Math.hypot(slack,.022));
  // At full extension let the shoulder slide beneath the coat. Sharing
  // the reach with the soft tissue avoids stretching the entire metatarsal.
  const glide=Math.min(.134,(distance-length)*(front?.77:.72));
  upper.position.addScaledVector(reach,glide);
  const along=(top*top-bottom*bottom+length*length)/(2*length);
  const height=Math.sqrt(Math.max(0,top*top-along*along));
  // Carpus bends forward, hock backward. Both bend in the direction of
  // travel even when the planted foot is offset laterally on a turn.
  // The two hocks draw slightly inward then flare out to the bearing
  // pads. Reduce that offset during deep flexion on a brisk step.
  const inward=front?.031:.286/(1+2.44*height);
  bend.set(-leg.s*inward,0,front?-1:1);
  bend.addScaledVector(reach,-bend.dot(reach)).normalize();
  hinge.copy(upper.position).addScaledVector(reach,along).addScaledVector(bend,height);
  upper.quaternion.setFromUnitVectors(down,offset.subVectors(hinge,upper.position).normalize());
  lower.position.copy(hinge);
  offset.subVectors(anklePoint,hinge);
  lower.scale.y=offset.length()/bottom;
  lower.quaternion.setFromUnitVectors(down,offset.normalize());
  leg.flex();
}

function placePad(leg,state,phase,strideLength,reset,advancing,restarted,baseY) {
  const absolute=phase-leg.offset, stamp=Math.floor(absolute), p=absolute-stamp;
  // A change of speed affects the next step. Re-timing a foot already in
  // the air would jump it along its arc the moment fast travel is selected.
  if (reset || leg.planStamp!==stamp) {
    leg.planStamp=stamp;
    leg.planLength=strideLength;
  }
  const length=leg.planLength, duty=clamp(1.68/length,.465,.627);
  const lead=length*duty*.5;
  const homeX=leg.s*(leg.front?.162:.137), homeZ=leg.hip.z;
  if (reset) {
    // A quiet staggered stance, with all four pads down on arrival.
    const stagger=(leg.s===1?-1:1)*(leg.front?.135:.25)+(leg.front?-.065:.014);
    groundPoint(leg.toe,state,homeX,homeZ+stagger);
    leg.contact.copy(leg.toe); leg.takeoff.copy(leg.toe);
    leg.grounded=true; leg.joinAt=0; leg.stamp=stamp; leg.lift=0; leg.roll=0; leg.heading=state.heading;
    leg.heldAtRest=true; leg.firstRelease=null;
  }
  // At departure or during acceleration the body may reach the end of
  // a planted leg's support sooner. Transfer weight before it would drag.
  if (advancing && leg.grounded && p<duty && !leg.firstRelease) {
    const dx=leg.contact.x-state.x, ds=leg.contact.z-state.s;
    const back=-dx*Math.sin(state.heading)-ds*Math.cos(state.heading)-homeZ;
    const side=dx*Math.cos(state.heading)-ds*Math.sin(state.heading)-homeX;
    if (back>(leg.heldAtRest?.74:.86) || Math.abs(side)>.50) leg.firstRelease={stamp, at:p};
  }
  const release=leg.firstRelease?.stamp===stamp?leg.firstRelease.at:duty;
  if (!advancing) {
    // Finish setting down a swinging foot at its current ground location.
    const settle=state.reduced?0:Math.exp(-Math.max(0,state.dt)*15);
    leg.lift*=settle; leg.roll*=settle;
    if (leg.lift<.0004) {leg.lift=0; leg.roll=0;}
    leg.contact.copy(leg.toe); leg.grounded=true; leg.stamp=stamp; leg.heldAtRest=true; leg.firstRelease=null;
  } else if (p<release) {
    if (!leg.grounded) {
      // Keep the position reached by the swinging pad. Reconstructing a
      // landing with the new stride length would slide it on a gear change.
      leg.contact.copy(leg.toe);
      leg.heading=state.heading; leg.heldAtRest=false;
    }
    if(leg.firstRelease?.stamp!==stamp) leg.firstRelease=null;
    leg.toe.copy(leg.contact);
    leg.grounded=true; leg.stamp=stamp; leg.joinAt=0; leg.lift=0; leg.roll=0;
  } else {
    const u=(p-release)/(1-release);
    if (leg.grounded && (leg.stamp!==stamp || restarted || !leg.joinAt)) {
      leg.takeoff.copy(leg.toe);
      leg.previousLift=leg.lift; leg.previousRoll=leg.roll;
      // If motion resumes just before touchdown there is no time for a
      // new full swing. Keep this pad supporting the next weight transfer.
      leg.joinAt=restarted?u:0;
      leg.grounded=restarted && u>.62;
      leg.stamp=stamp;
    }
    if (!leg.grounded) {
      const t=clamp((u-leg.joinAt)/(1-leg.joinAt),0,1), ease=smootherstep(t,0,1);
      const left=(1-p)*length, eta=left/Math.max(1,state.speed);
      const turn=clamp(state.turnRate*eta,-.72,.72);
      groundPoint(target,state,homeX,homeZ-lead,left,turn);
      leg.toe.lerpVectors(leg.takeoff,target,ease);
      const arc=Math.sin(t*Math.PI)**2;
      const outward=.034*leg.s*arc;
      leg.toe.x+=outward*Math.cos(state.heading); leg.toe.z-=outward*Math.sin(state.heading);
      leg.lift=leg.previousLift*(1-ease)+arc*(leg.front?.222:.196)*(1+.21*smoothstep(state.speed,3.35,6.45));
      leg.roll=leg.previousRoll*(1-ease)-.26*Math.sin(t*tau)*arc;
      const yaw=state.heading-leg.heading;
      leg.heading+=Math.atan2(Math.sin(yaw),Math.cos(yaw))*smoothstep(u,0,.94);
    } else {
      const settle=Math.exp(-state.dt*15);
      leg.lift*=settle; leg.roll*=settle;
    }
  }
  levelPad(leg,state,baseY);
  // Reach may be exceeded briefly when traversing an edge or turning back
  // against the first planted foot. Bring that exceptional contact under
  // the shoulder rather than stretching a cannon bone across the animal.
  const dx=leg.pad.position.x-homeX, dz=leg.pad.position.z-homeZ;
  const reachFraction=Math.hypot(dx/.63,dz/.99);
  if (reachFraction>1) {
    groundPoint(leg.toe,state,homeX+dx/reachFraction,homeZ+dz/reachFraction);
    if (leg.grounded) leg.contact.copy(leg.toe);
    levelPad(leg,state,baseY);
  }
}

export { joint, makePerson };

export function createTraveller(materials) {
  const root=new T.Group();
  root.name='Traveller';
  const person=makePerson(root,materials);
  const camel=makeCamel(root,materials);
  const boat=makeBoat(root,materials);
  const legRotation=new T.Quaternion();
  let gait=0, boatPhase=0, lastDistance=0, previousMode='',look=neckTurn;
  let lastPhase=0,lastX=0,lastS=0,wasAdvancing=false;
  function update({time=0,dt=0,speed=0,boating=false,reduced=false,stepDistance=0,
    stridePhase=0,strideLength=2.45,turnRate=0,x=0,s=0,heading=0,index=0}={}) {
    const mode=boating?'boat':'camel';
    const aboard=mode==='boat',mounted=mode==='camel';
    const switched=mode!==previousMode;
    camel.rig.visible=mounted;
    boat.visible=aboard;
    camel.rig.position.set(0,0,0);
    camel.rig.rotation.set(0,0,0);
    boat.position.set(0,0,0);
    boat.rotation.set(0,0,0);
    if(switched){
      (mounted?camel.body:root).add(person.hips);
      previousMode=mode;
      gait=0;
      lastDistance=stepDistance;
    }
    const reset=switched || stridePhase+.000001<lastPhase || Math.hypot(x-lastX,s-lastS)>2.15;
    const advancing=!reset && stridePhase>lastPhase+.0000001;
    const moving=aboard?clamp(Math.abs(speed)/3.5,0,1.38):advancing?smoothstep(speed,0,2.65):0;
    gait=reset?0:lerp(gait,moving,1-Math.exp(-Math.max(dt,0)*9));
    const air=reduced?0:1;
    if (aboard) boatPhase=(boatPhase+Math.abs(stepDistance-lastDistance)*tau/2.94)%tau;
    lastDistance=stepDistance;
    const phase=aboard?boatPhase:tau*(stridePhase%1);
    const step=Math.sin(phase), weight=Math.cos(phase*2);
    const breathe=air*Math.sin(time*1.7)*.0035;
    const sea=aboard?floatHull(x,-s,heading,time,turnRate,speed):null;
    const boatRoll=aboard?sea.roll*air:0;
    const boatPitch=aboard?sea.pitch*air:0;
    if(aboard){
      boat.userData.trim(time,speed,turnRate,reduced);
      boat.rotation.set(boatPitch,0,boatRoll);
      boat.position.y=sea.y;
    }
    if (mounted) {
      const state={time,dt,speed,turnRate,x,s,heading,reduced};
      const body=camel.body;
      const strength=gait*air;
      const transfer=Math.sin(phase-.48);
      const bank=clamp(turnRate*.009,-.027,.027)*strength;
      body.rotation.set((.016*Math.sin(phase*2-.70)*strength)+breathe*.78,0,
        .027*transfer*strength+bank);
      // Rotate about the rib cage; rotating about ground level would throw
      // the entire rider sideways. The saddle and seat inherit this motion.
      body.position.set(0,1.57,0);
      body.position.sub(offset.set(0,1.57,0).applyQuaternion(body.quaternion));
      body.position.x+=.032*transfer*strength;
      body.position.y+=(.017*Math.cos(phase*2-.42)-.011)*strength+breathe;
      const side=index===stops.ahsa ? 1 : (places[index].yaw || places[index].point[0]<0 ? -1 : 1);
      const idle=(1-.79*strength)*air;
      const listen=bell(time%12.27,4.92,.716)*idle;
      const direction=side*(neckTurn-.083*listen)-clamp(turnRate*.051,-.12,.12);
      look=reset||reduced?direction:lerp(look,direction,1-Math.exp(-dt*2.3));
      const nod=(.026*sin(phase*2-1.04)-.009*cos(phase-.13))*strength;
      camel.neck.rotation.set(-body.rotation.x*.49+nod+.0095*sin(time*1.29)*air+.033*listen,
        look+.019*sin(time*.61)*air+.024*cos(phase+.21)*strength,-body.rotation.z*.24+.019*side*listen);
      camel.flexNeck();
      camel.twitch(time,air);
      const flick=bell(time%8.61,6.33,.523)*sin((time%8.61-6.21)*6.41);
      camel.tail.rotation.z=(sin(phase-.6)*.088*gait+.044*sin(time*1.31)+.132*flick)*air;
      camel.bendTail((.043*sin(phase-1.24)*gait+.016*sin(time*1.33-.96)+.092*flick)*air);

      const length=clamp(strideLength,2.20,3.84);
      const baseY=footHeight(x,s);
      for(const leg of camel.legs) {
        placePad(leg,state,stridePhase,length,reset,advancing,!wasAdvancing,baseY);
        solveLeg(leg,body);
      }
      camel.contactShadows();
      person.hips.position.set(0,2.282,-.136);
      person.hips.rotation.set(.025-body.rotation.x*.48,0,-body.rotation.z*.64);
    } else {
      person.hips.position.set(0,.479+breathe+boat.position.y-boatPitch*.72,.71);
      person.hips.rotation.set(.025+boatPitch*.76,0,boatRoll*.81);
    }
    const lean=clamp(turnRate*.026,-.046,.046)*air;
    // Follow the alternating supports at the saddle. The rib cage turns
    // against the seat, while the lower legs and elbows trail the transfer.
    // Keep the falcon's perch and the reins on the moving wrists.
    const ride=mounted?air*gait:0;
    const balance=sin(phase-.879)*ride;
    const twist=cos(phase-.35)*ride;
    const settle=sin(phase*2-.906)*ride;
    const rest=mounted?(1-gait)*air:0;
    const shift=rest*(.012*sin(.804*time)+.006*cos(1.471*time));
    person.torso.rotation.set((mounted?-.077:-.043)-.033*gait*air+.019*settle-.46*shift,
      -.29*lean-.043*twist+shift,-lean-.021*balance+.67*shift);
    person.head.userData.matchFace?.();
    person.head.userData.blink?.(time,reduced);
    person.head.rotation.set(.018+weight*.014*gait*air-.013*settle+.013*rest*sin(time*1.17),
      sin(time*.55)*(.032*air+.061*rest)+.022*twist-1.3*lean,
      step*.019*gait*air+.008*balance-.51*shift);
    const loose=person.tails[0];
    const gust=air*(.073+.19*gait+.031*sin(time*2.53));
    loose.rotation.set(-gust,.43*gust*sin(time*2.16),-.53*gust*sin(time*2.81));
    for(const {thigh,shin,ankle,s} of person.legs) {
      // The knees open over the padded seat. Each sandal then hangs
      // alongside the outer flap with the toes pointing slightly outward.
      const pendulum=s*ride*sin(phase-1.197);
      thigh.rotation.set(aboard?1.40:.728+.017*pendulum,0,s*(aboard?.10:.822+.009*pendulum));
      shin.rotation.set(aboard?-.44:-.964-.045*pendulum-.017*settle,0,-s*(aboard?.08:.149));
      if(aboard)ankle.rotation.set(-(thigh.rotation.x+shin.rotation.x),0,0);
      else {
        ankle.rotation.set(.038-.048*pendulum,-s*.205,-s*.053);
        legRotation.copy(thigh.quaternion).multiply(shin.quaternion).invert();
        ankle.quaternion.premultiply(legRotation);
      }
    }
    for(const {arm,fore,s} of person.arms) {
      const draw=mounted?s*(.018+.023*twist+.37*shift):0;
      arm.rotation.set((mounted?.5:.18)+s*(.026*air*gait*step+lean)-draw+.012*settle,0,s*.075);
      fore.rotation.set(mounted?.88+1.41*draw-.034*settle:.68,0,-s*.15);
    }
    lastPhase=stridePhase; lastX=x; lastS=s; wasAdvancing=advancing;
  }
  update();
  return { root,update,person,camel,boat,rider:person.hips };
}
