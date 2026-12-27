import * as T from './vendor/three.js';
import { geometry, patch, section, feather, wingSkin, mantle, breeches } from './plumes.js';

const tau=Math.PI*2;
const {clamp,lerp,smoothstep}=T.MathUtils;
const {sin,cos,abs}=Math;
const vector=(...p)=>new T.Vector3(...p);
const colors=new Map();
function rgb(hex) {
  if(!colors.has(hex))colors.set(hex,new T.Color(hex).toArray());
  return colors.get(hex);
}

// The three views share immutable geometry and materials. Only joint poses,
// feather folding and the two bones of the neck belong to each individual rig.
const libraries=new WeakMap();
function library(materials) {
  if(!libraries.has(materials)){
    const forms=new Map();
    const horn=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.41});
    horn.name='Peregrine · keratin and eyes';
    libraries.set(materials,(name,build,material=materials.plumage,skin=false)=>{
      if(!forms.has(name))forms.set(name,geometry(build));
      const g=forms.get(name);
      const mesh=skin?new T.SkinnedMesh(g,material):new T.Mesh(g,material??horn);
      mesh.name=name;
      mesh.castShadow=mesh.receiveShadow=true;
      return mesh;
    });
  }
  return libraries.get(materials);
}

// Cross sections are perpendicular to the centre line, including around a
// sharply hooked bill or claw. The previous axis keeps the sections untwisted.
function sweep(b,path,sides=10,steps=2) {
  const rows=path.map(([x,y,z,w,h,color],i)=>[i,x,y,z,w,h,...rgb(color)]);
  const length=steps*(path.length-1),lateral=vector(1,0,0),up=vector();
  const tangent=vector();
  const rings=[];
  for(let j=0;j<=length;j++){
    const t=j/steps;
    const [,x,y,z,w,h,r,g,blue]=section(rows,t);
    const a=section(rows,t-.02),c=section(rows,t+.02);
    tangent.set(c[1]-a[1],c[2]-a[2],c[3]-a[3]).normalize();
    if(!j && abs(tangent.x)>.86)lateral.set(0,0,1);
    lateral.addScaledVector(tangent,-lateral.dot(tangent)).normalize();
    up.crossVectors(lateral,tangent);
    rings.push({x,y,z,w,h,r,g,blue,right:lateral.clone(),above:up.clone()});
  }
  patch(b,sides,length,(u,v)=>{
    const {x,y,z,w,h,r,g,blue,right,above}=rings[Math.round(v*length)];
    const a=u*tau,p=w*sin(a),q=h*cos(a);
    const light=.83+.17*cos(a);
    return [x+right.x*p+above.x*q,y+right.y*p+above.y*q,z+right.z*p+above.z*q,
      [r*light,g*light,blue*light]];
  });
}

// The cornea sits in the socket under the supraorbital ridge. The small
// golden rim meets a dark iris, with the upper lid shading the pupil.
function eye(b,s) {
  const point=(x,y,d)=>[s*(.273+.455*x-.176*y+.871*d),-.117+.984*y+.158*d,
    -1.250+.89*x+.09*y-.446*d];
  const iris=[
    [.0001,.022,0x06080a],[.022,.021,0x060709],[.033,.018,0x100e0a],
    [.040,.015,0x52361a],[.045,.013,0x241911],[.049,.011,0x16100e],
    [.052,.010,0xd69e41],[.057,.009,0xecbd53],[.061,.006,0x946629],
    [.065,.005,0x24201d],[.074,.001,0x292a2c],[.082,-.012,0x24262a],
  ];
  patch(b,28,iris.length-1,(u,v)=>{
    const [r,depth,tone]=iris[Math.round(v*(iris.length-1))];
    const a=tau*u,x=r*cos(a),y=r*sin(a)*(.90-.14*Math.max(0,sin(a)))+.128*x;
    const value=1-.46*smoothstep(y,.004,.04);
    return [...point(x,y,depth),rgb(tone).map(c=>c*value)];
  });
  // A narrow reflection follows the curve of the lens, above the centre.
  patch(b,10,2,(u,v)=>[...point(-.014+v*.008*cos(tau*u),.013+v*.0047*sin(tau*u),.0225),
    rgb(v<1?0xfff1d4:0x8897a4)]);
  sweep(b,[[-.082,.030,-.015,.004],[-.043,.045,.001,.014],[.010,.057,.004,.017],
    [.067,.051,-.002,.012],[.106,.037,-.027,.003]].map(([x,y,d,w])=>
    [...point(x,y,d),w,w*.72,0x303035]),8);
}

function face(b) {
  for(const side of [-1,1])eye(b,side);
  // Lower mandible, cutting edge, cere and the strongly recurved upper bill.
  sweep(b,[
    [0,-.240,-1.339,.127,.056,0x856836],[0,-.253,-1.399,.109,.045,0x9a885f],
    [0,-.262,-1.457,.075,.030,0x777b76],[0,-.269,-1.501,.044,.012,0x383d41],
    [0,-.268,-1.515,.002,.002,0x222228],
  ],14);
  sweep(b,[
    [0,-.184,-1.331,.147,.066,0xba7821],[0,-.178,-1.383,.138,.079,0xe9a428],
    [0,-.178,-1.422,.121,.077,0xffc744],[0,-.188,-1.442,.107,.068,0xd7bf86],
    [0,-.196,-1.464,.101,.060,0xa3a9a0],[0,-.217,-1.503,.077,.053,0x717b82],
    [0,-.250,-1.529,.056,.040,0x3c424a],[0,-.292,-1.535,.035,.026,0x1d2028],
    [0,-.330,-1.518,.016,.012,0x16151b],[0,-.351,-1.496,.001,.001,0x171417],
  ],18,3);
  for(const s of [-1,1]){
    // The dark gape separates the two bills and continues back to the cheek.
    sweep(b,[
      [s*.199,-.200,-1.352,.004,.005,0xb78433],[s*.157,-.217,-1.366,.009,.009,0xe5af43],
      [s*.123,-.226,-1.403,.007,.008,0x775221],[s*.092,-.239,-1.454,.007,.008,0x31231b],
      [s*.061,-.253,-1.493,.005,.006,0x17181c],[s*.043,-.261,-1.517,.001,.001,0x17181c],
    ],8);
    patch(b,14,4,(u,t)=>{
      const a=u*tau,x=t*.021*cos(a),y=t*.012*sin(a);
      const rim=[0xbf8734,0x3b2a12,0x443216,0x8f5b1b,0xfac252][t*4];
      return [s*(.122+x*.37-y*.32+.003*t),-.153+y+.10*x,-1.409+x,rgb(rim)];
    });
  }
}

function trunk(make) {
  const body=make('Mantle, throat and breast',mantle,undefined,true);
  const g=body.geometry;
  if(!g.getAttribute('skinIndex')){
    const indices=[],weights=[],p=g.getAttribute('position');
    for(let i=0;i<p.count;i++){
      const head=1-smoothstep(p.getZ(i)-.65*p.getY(i),-1.022,-.34);
      indices.push(0,1,0,0);
      weights.push(1-head,head,0,0);
    }
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
  }
  const base=new T.Bone(),head=new T.Bone();
  body.add(base);
  base.add(head);
  head.position.set(0,-.171,-1.024);
  body.bind(new T.Skeleton([base,head]));
  const bill=make('Bill and orbital rims',face,null);
  bill.position.copy(head.position).negate();
  head.add(bill);
  return {body,head};
}

function arm(b,s) {
  wingSkin(b,s,[[-.19,-.02,-.49,.78,.172],[.18,.052,-.553,.82,.166],
    [.69,.091,-.388,.743,.134],[1.21,.083,-.27,.66,.096]],8);
  for(let k=0;k<7;k++){
    const u=k/6;
    feather(b,s,[u*.98,.066+u*.054,.18-u*.025],
      [.042+u*1.185,-.040+.067*u,1.34-.108*u+.034*sin(k*2.1)],.146,'secondary',k);
  }
}

function forearm(b,s) {
  wingSkin(b,s,[[-.16,0,-.299,.594,.111],[.37,.017,-.459,.48,.122],
    [.84,.028,-.697,.29,.101],[1.16,.018,-.746,.154,.063]],8);
  for(let k=0;k<7;k++){
    const u=k/6;
    feather(b,s,[u*.89,.031-u*.024,.105-.43*u],
      [.156+1.122*u,-.046-.046*u,1.20-u*.227+.037*sin(k*2.3)],.16-.021*u,'secondary',k+7);
  }
}

function primaries(b,s) {
  wingSkin(b,s,[[-.145,.018,-.183,.59,.087],[.33,.002,-.216,.51,.074],
    [.78,-.017,-.096,.51,.043],[1.12,-.034,.091,.434,.022]],7,true);
  const ends=[[.39,1.53],[.64,1.55],[.93,1.49],[1.19,1.36],[1.46,1.18],
    [1.71,.99],[1.89,.81],[1.98,.64],[1.86,.50],[1.58,.39]];
  for(let k=0;k<ends.length;k++){
    const u=k/(ends.length-1),[x,z]=ends[k];
    feather(b,s,[.065+u*.63,.006+u*.049,.31-.42*u],
      [x,-.141+.063*u+.027*sin(k*2.25),z],.184-.052*u,'primary',k);
  }
}

// Folding changes the camber and overlap as well as the angles at the elbow
// and wrist. A rest shape on each bone lets the feathers pack along the flank.
function restShape(g,s,index,pivot,rotation) {
  if(g.morphAttributes.position)return;
  const position=g.getAttribute('position'),rest=position.clone();
  const inverse=rotation.clone().invert(),p=vector();
  const widths=[[-1.07,.327],[-.69,.485],[-.28,.512],[.12,.468],[.64,.36],
    [1.06,.23],[1.60,.122],[2.04,.052]];
  for(let i=0;i<rest.count;i++){
    const x=s*position.getX(i),y=position.getY(i),z=position.getZ(i);
    let depth,height;
    if(index===0){
      depth=-.45+.895*x+.617*z;
      height=-.236+.056*x+.077*z;
    }else if(index===1){
      depth=.47-1.061*x+.641*z;
      height=-.261-.18*x-.22*z;
    }else{
      depth=-.712+1.076*x+.762*z;
      height=-.619-.028*x+.148*z+.073*smoothstep(depth,.54,1.86);
    }
    // Nest the folded wrist below the cheek, clear of the orbital rim.
    height-=.098*smoothstep(-depth,.38,1.042);
    // The wrist turns back along the ribcage as the primaries tuck in.
    if(depth<-.23)depth=-.23-.38*Math.tanh((-depth-.23)/.43);
    const width=section(widths,depth)[1];
    const curve=Math.sqrt(Math.max(.32,1-((height+.415)*1.97)**2));
    const span=width*curve+.031+.026*index+.37*y;
    p.set(span*s,height,depth).sub(pivot).applyQuaternion(inverse);
    rest.setXYZ(i,p.x,p.y,p.z);
  }
  const folded=new T.BufferGeometry();
  folded.setIndex(g.index);
  folded.setAttribute('position',rest);
  folded.computeVertexNormals();
  g.morphAttributes.position=[rest];
  g.morphAttributes.normal=[folded.getAttribute('normal')];
}

function wings(body,make,s) {
  const pose=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,s*y,s*z,'YXZ'));
  const parts=[
    [arm,vector(s*.38,-.19,-.41),vector(s*.38,-.19,-.41),pose(-1.41,-1.54,-.03)],
    [forearm,vector(s*1.075,.088,-.02),vector(s*.413,-.212,.445),pose(1.46,1.57,.02)],
    [primaries,vector(s*1.026,0,-.518),vector(s*.473,-.265,-.598),pose(-1.41,-1.745,.06)],
  ];
  let parent=body;
  const bones=parts.map(([build,open,pivot,rotation],index)=>{
    const mesh=make('Wing '+s+' · '+index,b=>build(b,s));
    restShape(mesh.geometry,s,index,pivot,rotation);
    mesh.updateMorphTargets();
    mesh.position.copy(open);
    const rest=pivot.clone(),q=rotation.clone();
    if(index){
      const inverse=parts[index-1][3].clone().invert();
      rest.sub(parts[index-1][2]).applyQuaternion(inverse);
      q.premultiply(inverse);
    }
    parent.add(mesh);
    parent=mesh;
    return {mesh,open,rest,q};
  });
  const [upper,fore,hand]=bones.map(part=>part.mesh);
  return {upper,fore,hand,s,bones};
}

function tarsus(b,s) {
  const path=[];
  for(let i=0;i<=12;i++){
    const u=i/12,r=.059-.015*sin(u*Math.PI)+(i%2?.003:-.001);
    path.push([s*.019*u,-.365-.285*u,.165-.15*u+.029*sin(Math.PI*u),
      r,r*.93,i%2?0xe1a035:0xb87923]);
  }
  sweep(b,path,10,1);
}

// Three splayed forward toes and an opposed hallux. Every claw follows its
// toe past the edge of the pad before curling back into the leather.
function digits(b,s) {
  for(const [x,z,size] of [[-.128,-.149,1.05],[.005,-.227,1],[.145,-.172,.92],[-.054,.175,1.11]]){
    const p=(t,y,r,c)=>[s*x*t,y,z*t,r*size,r*.91*size,c];
    sweep(b,[
      p(-.11,.029,.038,0xbd7f28),p(.05,.039,.050,0xe6ae44),p(.26,.032,.033,0xd4942c),
      p(.43,.029,.036,0xe7aa3e),p(.58,.026,.028,0xc68024),p(.78,.023,.031,0xeeae32),
      p(.93,.016,.026,0xda9428),p(1,.011,.014,0xa76420),
    ],9);
    sweep(b,[
      p(.89,.021,.023,0x736452),p(1.02,.017,.024,0x363331),p(1.12,-.003,.018,0x202127),
      p(1.13,-.034,.012,0x14171d),p(1.08,-.056,.007,0x111219),p(.98,-.069,.001,0x0f1013),
    ],9);
  }
}

function foot(body,make,s) {
  const leg=make('Feathered hock '+s,b=>breeches(b,s));
  leg.position.set(s*.249,-.503,.021);
  const scales=make('Tarsus '+s,b=>tarsus(b,s),null);
  const toes=make('Toes and talons '+s,b=>digits(b,s),null);
  toes.position.set(s*.019,-.675,.012);
  leg.add(scales,toes);
  body.add(leg);
  return {leg,toes,s};
}

function rectrices(body,make) {
  const root=new T.Group(),fans=[];
  root.position.set(0,-.325,.805);
  body.add(root);
  for(const index of [-2,-1,0,1,2]){
    const s=index<0?-1:1,n=abs(index);
    const fan=make('Tail fan '+index,b=>{
      const count=n===1?3:2;
      for(let i=0;i<count;i++){
        const x=n===0?(i-.5)*.117:(i-(count-1)*.5)*.086+n*.096;
        const length=1.376-n*.083+.021*cos(i*3.17+n);
        feather(b,s,[x*.35,.017-i*.008,-.04],[x*1.43,-.053-n*.029,length],.129,'tail',i+n);
      }
    });
    fan.position.set(s*n*.052,.037-n*.017,n*.022);
    root.add(fan);
    fans.push({fan,index});
  }
  return {root,fans};
}

export function createFalcon(materials) {
  const root=new T.Group(),make=library(materials);
  root.name='Peregrine falcon';
  root.scale.setScalar(.126);
  const {body,head}=trunk(make);
  root.add(body);
  const pair=[wings(body,make,-1),wings(body,make,1)];
  const tail=rectrices(body,make);
  const feet=[foot(body,make,-1),foot(body,make,1)];
  const toe=vector();
  function update(flight={},reduced=false) {
    const {time=0,speed=0,boost=false,brake=false,bank=0,pitch=0,phase='flying',progress=1}=flight;
    const takeoff=phase==='takeoff', landing=phase==='landing'||phase==='perched', p=clamp(progress,0,1);
    const fold=phase==='perched'?(reduced?1:smoothstep(flight.fold??0,.09,.5)):0;
    const fast=clamp(speed/45,0,1), flare=landing?smoothstep(p,0,.84):brake?.75:0;
    const amplitude=reduced?0:(flight.wingPower??.62)*(1-fold)*(landing?1-smoothstep(p,.75,1):1);
    const raised=landing?smoothstep(p,.67,.99):0;
    const tick=flight.wingCycle??time*1.24;
    const angle=tick*tau,beat=sin(angle),recovery=(cos(angle)+1)*.5;
    const bankAngle=clamp(bank,-1.10,1.10);
    for(const {upper,fore,hand,s,bones} of pair){
      const inside=s*bankAngle,tuck=reduced?0:amplitude*recovery;
      const catchAir=amplitude*(.83*beat+.075*sin(2*angle-.38));
      upper.rotation.set(.033+flare*.095-.055*amplitude*cos(angle),-s*(.018+.072*tuck),
        s*(.105+.15*flare+.362*raised+catchAir-.063*inside));
      fore.rotation.set(-.028+.035*amplitude*cos(angle-.32),-s*(.044+.34*tuck+.049*fast),
        s*(-.105+.064*raised+amplitude*.24*sin(angle-.93)-.051*inside));
      hand.rotation.set(-.025+.12*tuck+.082*flare,-s*(.025+.24*tuck+.11*(boost?1:0)-.050*flare),
        s*(.046+amplitude*.31*sin(angle-1.43)-.060*inside));
      for(const {mesh,open,rest,q} of bones){
        mesh.quaternion.slerp(q,fold);
        mesh.position.lerpVectors(open,rest,fold);
        mesh.morphTargetInfluences[0]=fold;
      }
    }
    body.rotation.x=fold*.53+flare*.194;
    const spread=clamp(.21+.69*flare+(takeoff?.52*(1-p):0)+.23*abs(bankAngle)-(boost?.14:0),0,1);
    tail.root.rotation.set(-.051+.405*flare*(1-fold)+.037*amplitude*sin(angle-.86),
      -.076*bankAngle,.075*bankAngle);
    for(const {fan,index} of tail.fans)fan.rotation.y=index*(.018+.197*spread*(1-fold));
    const extension=landing?smoothstep(p,.17,.87):takeoff?1-smoothstep(p,.08,.74):0;
    for(const {leg,toes,s} of feet){
      leg.rotation.set(lerp(-1.20,.093,extension)-fold*.71,0,s*.051*extension);
      toes.rotation.set(lerp(-1.61,-body.rotation.x-leg.rotation.x,extension),-s*.07,-leg.rotation.z);
    }
    // Sight the glove as it comes into reach, then settle into a level gaze.
    const sight=raised*(1-fold);
    head.rotation.set(clamp(-pitch*.40,-.28,.28)-.037*amplitude*beat-.48*sight-.69*fold,
      -.085+.49*sight-.20*bankAngle+(flight.glance??0)+(reduced?0:.067*sin(time*.56)),bankAngle*.52);
    // Anchor the centre of both soles to the wrist while the shoulders lift.
    if(landing){
      const {leg,toes}=feet[0];
      toe.copy(toes.position).applyQuaternion(leg.quaternion).add(leg.position).applyQuaternion(body.quaternion);
      body.position.set(0,-toe.y*extension,-toe.z*extension);
    }else body.position.set(0,0,0);
  }
  return {root,update};
}
