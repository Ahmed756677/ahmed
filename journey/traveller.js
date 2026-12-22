import * as T from './vendor/three.js';
import { Scenery } from './scenery.js';
import { footHeight } from './motion.js';

const linen='#f3e1bd', lightLinen='#fff0d1', hem='#d9c5a0';
const skin='#ab7051', skinLight='#bf825f', beard='#43332b';
const red='#ab493c', redShade='#823e36', cream='#f0cea8';
const teal='#316869', darkTeal='#294f51', gold='#d5ac61';
const leather='#785037', leatherEdge='#a4774e', darkLeather='#4f3b31';
const camelTan='#be8650', camelGold='#cf995f', camelShade='#a37047';
const tau=Math.PI*2;
// A slight turn carries the camel's head into the silhouette of a rear view.
const neckTurn=-.37;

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
  for(const mesh of group.children) mesh.castShadow=false;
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

// A woven field of offset red lozenges follows the actual folds of the cloth.
// Borders carry thin contrasting threads; tessellation stays on the surface.
function weave(b,surface,cols,rows,base=red) {
  const p=(i,j)=>surface(i/cols,j/rows);
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
    const a=p(i,j),c=p(i+1,j+1),r=p(i+1,j),d=p(i,j+1);
    const col=j===rows-1?cream : (i+j)%2===0 ? base : '#c7634e';
    const m=p(i+.5,j+.52);
    for(const [p0,p1,colr] of [[a,r,col],[r,c,(i+j)%3===0?cream:col],[c,d,col],[d,a,(i+j)%3===1?'#e4aa82':col]]) {
      b.tri(p0,p1,m,colr);
    }
  }
}

function makePerson(parent,materials) {
  const hips=new T.Group();
  parent.add(hips);
  const torso=joint(hips,materials,0,0,0,b=>{
    rings(b,[[-.23,.237,.146],[-.03,.211,.14],[.16,.16,.125],[.39,.206,.133],[.52,.223,.112],[.57,.087,.086]],16,linen,.047);
    rings(b,[[.54,.094,.085],[.594,.090,.080]],14,lightLinen);
    b.box(0,.409,-.134,.037,.245,.013,hem);
    for(const y of [.35,.41,.47]) b.rock(.004,y,-.142,.008,.008,.005,leather,0);
    // Crossbody leather strap wraps over the shoulder and around the back.
    b.quad([-.16,.531,.05],[-.123,.54,.062],[-.063,.384,.144],[-.097,.365,.144],leather);
    b.quad([-.097,.365,.144],[-.063,.384,.144],[.159,.067,.146],[.128,.044,.154],leather);
    b.quad([-.16,.531,.05],[-.168,.52,-.082],[-.127,.526,-.097],[-.123,.54,.062],leatherEdge);
    b.quad([-.168,.52,-.082],[-.127,.526,-.097],[-.048,.395,-.144],[-.079,.371,-.144],leather);
    b.quad([-.079,.371,-.144],[-.048,.395,-.144],[.167,.058,-.120],[.136,.035,-.124],leather);
    // Asymmetric woven satchel at the rear hip. The contrasting stepped motif
    // remains visible in the follow camera, where front details disappear.
    b.group(.168,-.015,.12,.30,()=>{
      b.box(0,0,0,.22,.23,.089,darkLeather);
      b.box(0,-.003,.047,.201,.205,.018,teal);
      b.box(0,.05,.061,.216,.095,.024,darkTeal);
      for(const x of [-.067,.067]) b.box(x,-.013,.066,.015,.19,.012,leatherEdge);
      for(const y of [-.073,-.044]) b.box(0,y,.061,.197,.009,.009,'#d5b777');
      b.quad([-.051,.052,.078],[0,.016,.078],[.051,.052,.078],[0,.084,.078],gold);
      b.quad([-.027,.052,.080],[0,.033,.080],[.027,.052,.080],[0,.071,.080],redShade);
      for(const x of [-.074,-.036,.001,.038,.075]) b.beam([x,-.11,.045],[x-.003,-.139,.053],.0056,cream,4);
    });
    b.group(-.176,-.01,.064,-.24,()=>{
      b.beam([0,.075,0],[0,-.028,0],.010,leather,6);
      b.cyl(0,-.071,0,.034,.036,.076,'#d3aa64',6);
      b.cyl(0,-.023,0,.012,.042,.028,'#a2784b',6);
      b.cyl(0,-.118,0,.040,.025,.02,'#9c7649',6);
    });
  });
  const head=joint(torso,materials,0,.601,-.009,b=>{
    rings(b,[[-.02,.065,.066],[.043,.072,.075]],12,skin);
    rings(b,[[.018,.061,.077,0,-.012],[.062,.099,.103],[.144,.114,.109],[.214,.095,.094],[.233,.059,.06]],16,skinLight);
    // Faceted cheek planes, sloping eyebrows and a defined nose.
    for(const s of [-1,1]){
      b.rock(s*.103,.109,.002,.022,.033,.020,skin,1);
      b.rock(s*.049,.128,-.093,.028,.011,.009,beard,1);
      b.rock(s*.050,.131,-.101,.007,.007,.004,'#ece0c7',0);
      b.beam([s*.022,.151,-.108],[s*.079,.160,-.080],.008,beard,6,.005);
    }
    b.mesh([[0,.146,-.106],[-.018,.095,-.107],[.018,.095,-.107],[0,.092,-.139]],[[0,1,3],[0,3,2],[1,2,3]],skin);
    b.beam([-.032,.072,-.103],[0,.075,-.110],.0065,beard,5);
    b.beam([0,.075,-.110],[.032,.072,-.103],.0065,beard,5);
    b.beam([-.022,.061,-.101],[.024,.060,-.101],.0036,'#7e493b',5);
    // The cloth drops from the crown over the back of the neck; the agal
    // encircles the cap with two distinct dark cords.
    rings(b,[[.174,.122,.115],[.204,.121,.114],[.233,.076,.079],[.242,.025,.035]],16,cream);
    // Folded crown of the same headcloth, continuous above the agal.
    weave(b,(u,v)=>{
      const a=tau*u,r=.128*(1-.89*v);
      return [Math.sin(a)*r,.207+.055*Math.sin(v*Math.PI/2),Math.cos(a)*r*.96];
    },18,4,'#d88969');
    weave(b,(u,v)=>{
      const a=(u-.5)*(Math.PI*1.19);
      const radius=.109+.066*v+.009*Math.sin(5*a)*v;
      return [Math.sin(a)*radius,.215-.266*v+.023*v*Math.cos(3*a),Math.cos(a)*(radius+.018*v)+.017*v];
    },18,9);
    for(const y of [.181,.197]) {
      const arc=[];
      for(let k=0;k<=20;k++){
        const a=k*tau/20;
        arc.push([Math.sin(a)*.125,y+.003*Math.cos(2*a),Math.cos(a)*.121]);
      }
      cord(b,arc,.0098,'#352d2a',6);
    }
  });
  const tails=[];
  for(const s of [-1,1]){
    tails.push(joint(torso,materials,s*.081,.606,.117,b=>{
      const length=s===1?.357:.272;
      const edge=(u,v)=>[
        (u-.5)*(.104-.053*v)+s*.057*v+.048*v*v,
        -length*v+.015*Math.sin(u*Math.PI),
        .021+.059*v+.085*v*v+.011*Math.sin(u*Math.PI),
      ];
      weave(b,edge,5,10,s===1?red:redShade);
      for(let k=0;k<5;k++){
        const [x,y,z]=edge((k+.5)/5,1);
        b.beam([x,y,z],[x+s*.003,y-.025,z+.008],.0038,cream,4);
      }
    }));
  }
  const legs=[],arms=[];
  for(const s of [-1,1]){
    const thigh=joint(hips,materials,s*.112,0,0,b=>{
      rings(b,[[-.393,.102,.115],[-.19,.114,.13],[-.03,.110,.128],[.047,.09,.102]],12,linen,.046);
    });
    const shin=joint(thigh,materials,0,-.392,0,b=>{
      rings(b,[[-.336,.114,.128],[-.295,.112,.12],[-.11,.089,.097],[.025,.098,.108]],12,linen,.065);
      rings(b,[[-.334,.115,.129],[-.322,.114,.127]],12,hem,.059);
    });
    const ankle=joint(shin,materials,0,-.350,-.010,b=>{
      b.rock(0,-.001,.004,.057,.072,.065,skin,1);
      b.rock(0,-.035,-.039,.073,.043,.122,skinLight,1);
      b.rock(0,-.057,-.034,.08,.029,.144,darkLeather,1);
      b.beam([-.062,-.034,-.083],[.060,-.014,-.046],.016,leather,6);
      b.beam([.054,-.035,-.103],[-.049,-.014,-.029],.014,leatherEdge,6);
    });
    legs.push({thigh,shin,ankle,s});
    const arm=joint(torso,materials,s*.201,.480,0,b=>{
      rings(b,[[-.226,.066,.064,s*.034],[-.162,.073,.074,s*.026],[-.043,.076,.076,s*.008],[.04,.055,.063]],12,linen,.027);
    });
    const fore=joint(arm,materials,s*.032,-.210,0,b=>{
      rings(b,[[-.176,.064,.062,0,-.023],[-.149,.063,.065,0,-.020],[.023,.067,.071]],12,linen,.021);
      rings(b,[[-.176,.064,.064,0,-.023],[-.156,.064,.065,0,-.022]],12,hem);
      b.rock(0,-.213,-.026,.040,.069,.046,skinLight,1);
      b.rock(-s*.030,-.20,-.055,.018,.039,.019,skin,1);
    });
    arms.push({arm,fore,s});
  }
  return {hips,torso,head,tails,legs,arms};
}

// Lofted oval sections running from nose to tail give the body one continuous
// outline. The saddle blanket follows the hump rather than crossing through it.
function barrel(b,sections,color) {
  const verts=[], faces=[], sides=14;
  for(const [z,r,lo,hi] of sections){
    for(let k=0;k<sides;k++) {
      const a=k*tau/sides;
      verts.push([Math.sin(a)*r,(lo+hi)/2+(hi-lo)/2*Math.cos(a),z]);
    }
  }
  for(let j=0;j<sections.length-1;j++)for(let k=0;k<sides;k++){
    const a=j*sides+k,n=j*sides+(k+1)%sides;
    faces.push([a,n,n+sides,a+sides]);
  }
  faces.push(Array.from({length:sides},(_,k)=>k));
  faces.push(Array.from({length:sides},(_,k)=>verts.length-1-k));
  b.mesh(verts,faces,color);
}

function makeCamel(parent,materials) {
  const rig=new T.Group();
  parent.add(rig);
  const body=joint(rig,materials,0,0,0,b=>{
    barrel(b,[
      [-.91,.17,1.40,1.76],[-.73,.32,1.24,1.84],[-.37,.41,1.18,1.93],
      [.04,.426,1.16,1.99],[.46,.398,1.20,1.88],[.72,.31,1.28,1.80],[.86,.15,1.40,1.70],
    ],camelGold);
    b.rock(0,1.89,.06,.363,.357,.473,camelTan,2);
    b.rock(0,1.47,-.71,.285,.274,.312,camelTan,1);
    for(const s of [-1,1]){
      const surf=(u,v)=>{
        const z=-.44+.94*u;
        const a=(.21+1.82*v);
        const ridge=.59+.196*Math.sin(Math.PI*u);
        return [s*(.454+.025*Math.sin(u*Math.PI))*Math.sin(a),
          1.51+ridge*Math.cos(a),z];
      };
      const rows=[0,.12,.34,.54,.72,.77,.82,.94,1];
      const colors=['#984637',redShade,teal,darkTeal,gold,redShade,teal,'#d6bb83'];
      for(let i=0;i<12;i++) for(let j=0;j<rows.length-1;j++){
        const u=i/12,t=(i+1)/12,v=rows[j],w=rows[j+1];
        b.quad(surf(u,v),surf(t,v),surf(t,w),surf(u,w),colors[j]);
      }
      for(let i=0;i<7;i++){
        const u=(i+.5)/7,v=.56;
        const raised=(p,t)=>{const q=surf(p,t); q[0]+=s*.007; return q;};
        b.quad(raised(u-.064,v),raised(u,v-.072),raised(u+.064,v),raised(u,v+.072),gold);
        b.quad(raised(u-.034,v),raised(u,v-.040),raised(u+.034,v),raised(u,v+.040),redShade);
        const end=surf(u,1);
        b.beam(end,[end[0]+s*.012,end[1]-.066,end[2]+.015],.012,cream,5,.007);
      }
      // Soft panniers sit behind the reins and rider's legs.
      b.rock(s*.419,1.619,.36,.106,.143,.128,leatherEdge,1);
      b.box(s*.51,1.66,.34,.022,.105,.235,leather,0,0,s*.12);
      b.box(s*.525,1.61,.34,.017,.139,.035,'#c29960');
    }
    b.rock(0,2.158,-.10,.261,.096,.36,leather,1);
    b.rock(0,2.18,.18,.232,.152,.095,leatherEdge,1);
    b.cyl(0,2.013,.461,.107,.107,.699,'#ae644b',12,0,0,Math.PI/2);
    for(const x of [-.28,-.24,.24,.28]){
      b.cyl(x,2.013,.461,.109,.109,.012,cream,12,0,0,Math.PI/2);
    }
    for(const x of [-.16,.16]){
      b.cyl(x,2.013,.461,.113,.113,.036,darkLeather,12,0,0,Math.PI/2);
    }
    b.beam([0,2.16,-.33],[0,2.38,-.405],.040,darkLeather,7,.032);
    b.rock(0,2.39,-.408,.047,.033,.043,leatherEdge,1);
  });
  const neck=joint(body,materials,0,1.5,-.73,b=>{
    cord(b,[[0,-.004,-.02],[0,.07,-.25],[0,.25,-.43],[0,.51,-.53],[0,.75,-.58]],.12,camelGold,10);
    b.beam([0,-.025,.01],[0,.112,-.29],.22,camelTan,11,.139);
    b.beam([0,.100,-.27],[0,.33,-.46],.143,camelGold,11,.112);
    b.beam([0,.29,-.43],[0,.67,-.56],.118,camelGold,10,.087);
    b.beam([0,.61,-.545],[0,.78,-.62],.10,camelGold,10,.101);
    // Soft underside of the jaw, nostrils, ears and long lashes carry the
    // animal's expression when the camera moves around to its profile.
    b.rock(0,.766,-.677,.129,.138,.191,camelGold,2,-.018);
    b.rock(0,.713,-.845,.113,.083,.177,'#b98558',1);
    b.rock(0,.752,-.887,.117,.079,.159,'#d7a476',1);
    for (const s of [-1,1]){
      b.rock(s*.094,.911,-.58,.045,.087,.031,camelGold,1,0,-.28,-s*.29);
      b.rock(s*.104,.925,-.599,.027,.047,.018,'#a77354',1);
      b.rock(s*.113,.819,-.725,.019,.029,.035,'#735237',1);
      b.rock(s*.123,.824,-.733,.015,.017,.023,'#302c24',1);
      b.rock(s*.138,.830,-.742,.005,.007,.008,'#f6ddaa',0);
      b.beam([s*.120,.851,-.695],[s*.112,.849,-.759],.0098,'#80563a',5,.004);
      b.rock(s*.080,.769,-.999,.012,.014,.028,'#76503d',1);
      cord(b,[[s*.108,.718,-.818],[s*.109,.706,-.879],[s*.079,.704,-.994]],.005,'#805843',5);
      cord(b,[[s*.093,.85,-.612],[s*.135,.77,-.694],[s*.118,.753,-.89]],.015,teal,6);
      const ring=[s*.13,.752,-.904];
      b.rock(...ring,.019,.022,.022,gold,1);
      const handX=s*.227, handZ=.286;
      const end=[handX*Math.cos(neckTurn)-handZ*Math.sin(neckTurn),1.054,
        handX*Math.sin(neckTurn)+handZ*Math.cos(neckTurn)];
      cord(b,[ring,[s*.132,.63,-.71],[s*.14,.579,-.34],[s*.173,.757,.02],end],.0098,darkLeather,5);
    }
    b.beam([-.102,.77,-.916],[.102,.77,-.916],.015,teal,6);
  });
  const tail=joint(body,materials,0,1.64,.777,b=>{
    cord(b,[[0,0,0],[.049,-.23,.126],[.101,-.53,.144],[.088,-.70,.14]],.024,camelTan,7);
    b.rock(.091,-.753,.144,.049,.116,.047,'#785032',1);
  });
  const legs=[];
  for(const s of [-1,1]) for(const front of [false,true]){
    const hip=new T.Vector3(s*(front?.265:.245),front?1.562:1.545,front?-.575:.602);
    const top=front?.805:.811, bottom=front?.827:.833;
    const upper=joint(rig,materials,0,0,0,b=>{
      b.rock(0,-.089,0,front?.120:.145,.230,front?.137:.168,camelTan,1);
      b.beam([0,-.12,0],[0,-top,0],.096,camelGold,9,.060);
      b.rock(0,-top,0,.076,.083,.079,'#b17d4f',1);
    });
    const lower=joint(rig,materials,0,0,0,b=>{
      const hock=front?.014:.069;
      b.beam([0,0,0],[0,-.29,hock],.06,camelGold,8,.043);
      b.beam([0,-.288,hock],[0,-bottom,0],.045,camelTan,8,.047);
      b.rock(0,-bottom+.012,0,.056,.068,.053,camelShade,1);
    });
    const pad=joint(rig,materials,0,0,0,b=>{
      b.beam([0,.122,.030],[0,.046,-.015],.052,camelShade,7,.059);
      for(const sign of [-1,1]) {
        rings(b,[[0,.042,.089,sign*.037,-.030],[.017,.052,.104,sign*.036,-.030],
          [.045,.049,.099,sign*.034,-.027],[.065,.034,.068,sign*.029,-.015]],10,'#ab825b');
        b.rock(sign*.041,.043,-.115,.031,.025,.034,'#856a52',1);
      }
    });
    const name='Camel '+(s===1?'right ':'left ')+(front?'fore':'hind');
    pad.name=name+' pad'; upper.name=name+' upper'; lower.name=name+' lower';
    pad.rotation.order='YXZ';
    legs.push({upper,lower,pad,hip,top,bottom,s,front,offset:(s===1?0:.50)+(front?.11:0),
      contact:new T.Vector3(), takeoff:new T.Vector3(), toe:new T.Vector3(),
      stamp:NaN, grounded:true, joinAt:0, heading:0, lift:0, roll:0,
      heldAtRest:true, firstRelease:null, previousLift:0, previousRoll:0});
  }
  // The broad body shadow alone makes the far feet look suspended. Keep a
  // soft contact under each pad, with all four contacts in one draw call.
  const footprint = new T.Object3D();
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:materials.shade.map,color:0x351820,transparent:true,
      opacity:.48,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}),legs.length);
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  shadows.frustumCulled=false;
  shadows.renderOrder=1;
  rig.add(shadows);
  function contactShadows() {
    for (let i=0;i<legs.length;i++) {
      const {pad,lift,roll}=legs[i];
      const weight=1-smoothstep(lift,.014,.23);
      footprint.position.copy(pad.position);
      footprint.position.y+=.014-lift;
      footprint.rotation.copy(pad.rotation);
      footprint.rotation.x-=roll;
      footprint.scale.set(.38*weight,1,.49*weight);
      footprint.updateMatrix();
      shadows.setMatrixAt(i,footprint.matrix);
    }
    shadows.instanceMatrix.needsUpdate=true;
  }
  return {rig,body,neck,tail,legs,contactShadows};
}

function makeBoat(parent,materials) {
  return joint(parent,materials,0,0,0,b=>{
    // Long upturned stem, broad low stern, curved strakes and a separate
    // inlaid gunwale. The lateen is set forward of the helmsman's seat.
    const stations=[
      [-1.94,.018,.58,.36],[-1.69,.165,.40,-.010],[-1.34,.36,.30,-.165],
      [-.79,.515,.248,-.247],[-.15,.575,.233,-.27],[.47,.566,.239,-.255],
      [.93,.49,.265,-.205],[1.29,.373,.32,-.072],[1.53,.282,.372,.080],
    ];
    const hull=(st,side,t)=>{
      const [z,w,rim,keel]=st;
      return [side*w*(.045+.955*Math.sin(t*Math.PI/2)),keel+(rim-keel)*t,z];
    };
    const planks=['#584034','#734a37','#805038','#986042','#a46e4a','#81513b','#b27b50'];
    for(let i=0;i<stations.length-1;i++){
      const a=stations[i],d=stations[i+1];
      for(const s of [-1,1]){
        for(let k=0;k<planks.length;k++){
          const lo=k/planks.length,hi=(k+1)/planks.length;
          b.quad(hull(a,s,lo), hull(d,s,lo), hull(d,s,hi), hull(a,s,hi),planks[k]);
        }
        const u=hull(a,s,1),v=hull(d,s,1);
        b.beam(u,v,.033,'#d5a672',7);
        for(const t of [.76,.83]) {
          const p=hull(a,s,t),q=hull(d,s,t);
          b.beam(p,q,.009,t===.76?teal:cream,5);
        }
      }
      const [za,wa,ra]=a,[zd,wd,rd]=d;
      const da=Math.max(.11,ra-.085),dd=Math.max(.11,rd-.085);
      b.quad([-wa*.94,da,za],[wa*.94,da,za],[wd*.94,dd,zd],[-wd*.94,dd,zd],i%3?'#b4865a':'#c09565');
      if(wa>.2){
        b.beam([-wa*.90,da+.003,za],[wa*.90,da+.003,za],.009,'#896348',5);
        for(const s of [-1,1]) b.box(s*wa*.94,da+.035,za,.056,.10,.078,'#93694b');
      }
    }
    const back=stations.at(-1);
    b.quad(hull(back,-1,1),hull(back,1,1),hull(back,1,0),hull(back,-1,0),'#99704e');
    b.beam([0,.32,-1.89],[0,.70,-2.025],.061,leatherEdge,8,.043);
    b.beam([0,.70,-2.025],[0,.80,-2.086],.042,gold,8,.021);
    b.beam([0,.21,1.51],[0,-.145,1.80],.041,timberColor,7);
    b.box(0,-.03,1.70,.051,.38,.19,timberColor,0,-.45);
    for(const [z,w] of [[.72,.87],[-.56,.9]]){
      b.box(0,.331,z,w,.065,.187,'#986c48');
      for(const s of [-1,1]) b.box(s*w*.39,.25,z,.052,.14,.115,timberColor);
    }
    // Red woven pad on the aft bench lets the figure sit low in the boat.
    b.box(0,.389,.72,.52,.055,.225,redShade);
    for(const x of [-.21,-.17,.17,.21]) b.box(x,.418,.72,.012,.006,.217,cream);
    const mastBase=[.11,.19,-.735],mastTop=[.14,2.20,-.79];
    b.beam(mastBase,mastTop,.041,'#8c694c',9,.026);
    const low=[-.71,.78,-1.74],high=[.89,2.45,-.58],clew=[.775,.645,-.295];
    b.beam(low,high,.030,'#91694a',8,.018);
    function sail(u,v){
      // u travels along the yard. v drops down to the clew. A little belly
      // catches the light, leaving the entire cockpit aft of the sheet.
      const x=low[0]+(high[0]-low[0])*u,y=low[1]+(high[1]-low[1])*u,z=low[2]+(high[2]-low[2])*u;
      const bulge=.135*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
      return [x+(clew[0]-x)*v+bulge*.28,y+(clew[1]-y)*v-.055,z+(clew[2]-z)*v+bulge];
    }
    for(let i=0;i<9;i++)for(let j=0;j<4;j++){
      const a=i/9,d=(i+1)/9,v=j/4,n=(j+1)/4;
      const tint=i===0?'#d7bb89':i%3===1?'#f4e7c5':'#ebdab1';
      if(j===3) b.tri(sail(a,v),sail(d,v),sail(a,1),tint);
      else b.quad(sail(a,v),sail(d,v),sail(d,n),sail(a,n),tint);
      if(i>0 && i%2===0) b.beam(sail(a,v),sail(a,n),.004,'#c8b58e',4);
    }
    const moorings=[[-.47,.29,-.7],[.49,.28,-.64],[0,.56,-1.9]];
    for(const end of moorings) b.beam(mastTop,end,.0078,'#947959',5);
    b.beam(high,mastTop,.010,leatherEdge,5);
    b.beam(sail(0,1),[.5,.285,.41],.009,'#967453',5);
    // Coiled hawser by the stern, oar lashed inside the port gunwale.
    const coil=[];
    for(let i=0;i<=50;i++) {
      const a=i*.42,r=.15-i*.002;
      coil.push([-.24+Math.cos(a)*r,.24,1.034+Math.sin(a)*r]);
    }
    cord(b,coil,.014,'#c3a378',5);
    b.beam([-.34,.255,1.22],[-.48,.36,-.58],.017,timberColor,6);
    b.rock(-.47,.365,-.72,.053,.017,.185,'#b38a60',1);
  });
}

const timberColor='#735440';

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
  leg.pad.rotation.set(pitch+leg.roll,state.heading-leg.heading,bank);
}

function solveLeg(leg,body) {
  const {upper,lower,pad,top,bottom,front}=leg;
  anklePoint.set(0,.122,.030).applyQuaternion(pad.quaternion).add(pad.position);
  upper.position.copy(leg.hip).applyQuaternion(body.quaternion).add(body.position);
  // The shoulder blade glides with the foreleg. The hip travels less.
  upper.position.z+=clamp((anklePoint.z-upper.position.z)*(front?.16:.12),-.15,.15);
  reach.subVectors(anklePoint,upper.position);
  const distance=Math.max(.001,reach.length());
  reach.multiplyScalar(1/distance);
  const length=Math.min(top+bottom-.0001,distance);
  const along=(top*top-bottom*bottom+length*length)/(2*length);
  const height=Math.sqrt(Math.max(0,top*top-along*along));
  // Carpus bends forward, hock backward. Both bend in the direction of
  // travel even when the planted foot is offset laterally on a turn.
  bend.set(0,0,front?-1:1);
  bend.addScaledVector(reach,-bend.dot(reach)).normalize();
  hinge.copy(upper.position).addScaledVector(reach,along).addScaledVector(bend,height);
  upper.quaternion.setFromUnitVectors(down,offset.subVectors(hinge,upper.position).normalize());
  lower.position.copy(hinge);
  offset.subVectors(anklePoint,hinge);
  lower.scale.y=offset.length()/bottom;
  lower.quaternion.setFromUnitVectors(down,offset.normalize());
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
  const homeX=leg.hip.x+leg.s*.016, homeZ=leg.hip.z;
  if (reset) {
    // A quiet staggered stance, with all four pads down on arrival.
    const stagger=(leg.s===1?-1:1)*.125+(leg.front?-.052:.035);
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
  let gait=0, boatPhase=0, lastDistance=0, previousMode='';
  let lastPhase=0,lastX=0,lastS=0,wasAdvancing=false;
  function update({time=0,dt=0,speed=0,boating=false,reduced=false,stepDistance=0,
    stridePhase=0,strideLength=2.45,turnRate=0,x=0,s=0,heading=0}={}) {
    const mode=boating?'boat':'camel';
    const aboard=mode==='boat',mounted=mode==='camel';
    const switched=mode!==previousMode;
    if(switched){
      camel.rig.visible=mounted;
      boat.visible=aboard;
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
    const breathe=air*Math.sin(time*1.7)*.0024;
    const boatRoll=aboard?Math.sin(time*1.03)*.018*air:0;
    const boatPitch=aboard?Math.sin(time*.79)*.012*air:0;
    if(aboard){
      boat.rotation.set(boatPitch,0,boatRoll);
      boat.position.y=Math.sin(time*1.22)*.018*air;
    }
    if (mounted) {
      const state={time,dt,speed,turnRate,x,s,heading,reduced};
      const body=camel.body;
      const strength=gait*air;
      const transfer=Math.sin(phase-.48);
      const bank=clamp(turnRate*.009,-.027,.027)*strength;
      body.rotation.set((.016*Math.sin(phase*2-.70)*strength)+breathe*.78,0,
        .021*transfer*strength+bank);
      // Rotate about the rib cage; rotating about ground level would throw
      // the entire rider sideways. The saddle and seat inherit this motion.
      body.position.set(0,1.57,0);
      body.position.sub(offset.set(0,1.57,0).applyQuaternion(body.quaternion));
      body.position.x+=.023*transfer*strength;
      body.position.y+=(.017*Math.cos(phase*2-.42)-.011)*strength+breathe;
      camel.neck.rotation.set(-body.rotation.x*.50+.013*Math.sin(phase*2-1.0)*strength+
        Math.sin(time*1.29)*.007*air,neckTurn+.020*Math.sin(time*.61)*air,-body.rotation.z*.24);
      camel.tail.rotation.z=(Math.sin(phase-.6)*.086*gait+.075*Math.sin(time*1.31))*air;
      const length=clamp(strideLength,2.20,3.84);
      const baseY=footHeight(x,s);
      for(const leg of camel.legs) {
        placePad(leg,state,stridePhase,length,reset,advancing,!wasAdvancing,baseY);
        solveLeg(leg,body);
      }
        camel.contactShadows();
      person.hips.position.set(0,2.282,-.136);
      person.hips.rotation.set(.025-body.rotation.x*.48,0,-body.rotation.z*.59);
    } else {
      person.hips.position.set(0,.479+breathe+boat.position.y-boatPitch*.72,.71);
      person.hips.rotation.set(.025,0,boatRoll);
    }
    person.torso.rotation.set(-.043,0,0);
    person.head.rotation.set(.018+weight*.014*gait*air,Math.sin(time*.55)*.032*air,step*.019*gait*air);
    for(let i=0;i<person.tails.length;i++){
      const tail=person.tails[i];
      const flutter=Math.sin(time*3.9+i*1.65);
      tail.rotation.set(-.09-air*(.14*gait+.07*flutter),.04+air*.13*flutter,.09+air*.12*Math.sin(time*2.5+i*.85));
    }
    for(const {thigh,shin,ankle,s} of person.legs) {
      thigh.rotation.set(aboard?1.40:.68,0,s*(aboard?.10:.54));
      shin.rotation.set(aboard?-.44:-.94,0,-s*(aboard?.08:.25));
      ankle.rotation.x=aboard?-(thigh.rotation.x+shin.rotation.x):.03;
    }
    for(const {arm,fore,s} of person.arms) {
      arm.rotation.set(mounted?.50:.18,0,s*.075);
      fore.rotation.set(mounted?.88:.68,0,-s*.15);
    }
    lastPhase=stridePhase; lastX=x; lastS=s; wasAdvancing=advancing;
  }
  update();
  return { root, update };
}
