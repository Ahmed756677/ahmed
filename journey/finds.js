import * as T from './vendor/three.js';
import { stories } from './stories.js';
import { Scenery } from './scenery.js';
import { stops, smooth } from './places.js';
import { footHeight } from './motion.js';
import { floatHull } from './tide.js';

const tau=Math.PI*2;
const brass=0xc89952,bright=0xe4bd78,bronze=0x936434,iron=0x42372a;
const teal=0x235653,oxblood=0x742d25,saddle=0x603722,wood=0x815638,cut=0xb38354;
const chalk=0xd7bb8a,peat=0x392820,clay=0xbc7143,linen=0xe2cb9a;
const sin=Math.sin,cos=Math.cos;
export const orientation=p=>-Math.sign(p.x)*.73+.23*sin(p.s*11);
const deck=area=>area===stops.sea?.175:0;
const tableKinds=new Set(['basket','jars','chest','pot','cloth','coffee','cup','mortar','shell','hive']);
const tabletop=task=>task.secret?.34:.58;

function skiff(b){
  for(let i=-2;i<=2;i++){
    b.box(0,-.086,i*.242,1.42-.026*sin(i*7),.168,.23,(i&1)?wood:cut);
    for(const sign of [-1,1])b.cyl(.58*sign,.006,.24*i,.018,.021,.014,iron,6);
  }
  for(const x of [-.48,.48]){
    b.cyl(x,-.19,0,.16,.16,1.16,0x614b2f,10,0,Math.PI*.5);
    for(const z of [-.41,.41])b.cyl(x,-.19,z,.168,.168,.05,iron,10,0,Math.PI*.5);
  }
}
function jar(b,x,y,z,k,tint){
  const profile=[[0,.085],[.03,.113],[.14,.152],[.24,.146],[.307,.081],[.365,.074],[.382,.089],[.39,.089]];
  for(let i=1;i<profile.length;i++){
    const [a,r]=profile[i-1],[c,d]=profile[i];
    b.cyl(x,y+k*(a+c)/2,z,k*d,k*r,k*(c-a),i===7?chalk:tint,16);
  }
  b.cyl(x,y+.391*k,z,k*.063,k*.065,.004,peat,14);
  for(const h of [.175,.199])b.cyl(x,y+h*k,z,.155*k,.155*k,.013*k,teal,16);
}
function basket(b,y,k){
  for(let i=0;i<12;i++){
    const w=.168+.0055*i;
    b.cyl(0,y+(.014+i*.022)*k,0,w*k,(w-.003)*k,.026*k,i%4?cut:brass,18);
  }
  for(let i=0;i<23;i++){
    const a=tau*i/23;
    b.beam([.164*k*sin(a),y,.164*k*cos(a)],[.237*k*sin(a+.16),y+.27*k,.237*k*cos(a+.16)],.007*k,bronze,4);
  }
  b.cyl(0,y+.274*k,0,.231*k,.24*k,.027*k,chalk,20);
  b.cyl(0,y+.288*k,0,.19*k,.19*k,.004,peat,16);
}
function pillar(b,h) {
  b.cyl(0,.05,0,.237,.288,.17,iron,8);
  b.cyl(0,h/2,0,.035,.068,h,wood,12);
  for(const y of [.19,h-.034])b.cyl(0,y,0,.077,.078,.05,brass,10);
}
function scalePan(b,x,left){
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    b.beam([x,0,0],[x+sin(a)*.157,-.36,cos(a)*.157],.005,bright,4);
  }
  b.cyl(x,-.388,0,.164,.087,.065,bronze,16);
  b.cyl(x,-.35,0,.17,.16,.015,bright,16);
  for(let j=0;j<3;j++)b.rock(x+.056*cos(j*2),-.31,.058*sin(j*2),.044,.045,.046,left?chalk:brass,1,j);
}
function frame(b,w,h){
  for(const side of [-1,1]){
    const x=w*side;
    b.cyl(x,h*.5,0,.033,.049,h+.12,wood,8);
    b.beam([x,0,.265],[x,.39,0],.021,cut,6);
    b.beam([x,0,-.265],[x,.39,0],.021,cut,6);
    b.cyl(x,h,0,.051,.055,.065,brass,8);
  }
  b.beam([-w-.077,h-.024,0],[w+.077,h-.024,0],.039,saddle);
}

const outlets=[-.32,0,.32], lip=.37, bore=.632, pool=.116;
function distributor(b){
  // Recessed staves between pegged corner posts. All of the fixed ironwork
  // and masonry share the district's existing textured scenery batches.
  b.box(0,.39,0,1.082,.729,.398,peat);
  for(let i=-4;i<=4;i++){
    b.box(.109*i,.416,.206,.105,.629,.038,[0x67422d,0x704832,wood,0x73492c][(i+4)%4]);
  }
  for(const s of [-1,1]){
    for(const z of [-.178,.178]){
      b.box(s*.517,.417,z,.089,.748,.113,saddle);
      for(const y of [.206,.702])b.box(s*.517,y,z,.095,.052,.12,iron);
      b.box(s*.517,.795,z,.061,.033,.074,cut);
    }
    for(const y of [.206,.702]){
      b.box(s*.537,y,0,.056,.05,.453,iron);
      b.cyl(s*.517,y,.244,.012,.018,.013,brass,8,0,Math.PI/2);
    }
  }
  b.box(0,.719,0,1.122,.048,.472,saddle);
  for(let j=-1;j<=1;j++)b.box(0,.76,.159*j,1.157,.052,.155,j?0x97673f:0x815435);
  b.box(0,.744,.242,1.137,.009,.009,brass);
  for(const x of outlets){
    const collar=(z,r,h,c,base=r)=>b.cyl(x,bore,z,r,base,h,c,18,0,Math.PI/2);
    collar(.231,.082,.017,iron);
    collar(.245,.069,.017,bronze,.081);
    for(let i=0;i<4;i++){
      const a=tau*(i+.5)/4;
      b.cyl(x+.06*cos(a),bore+.06*sin(a),.256,.006,.009,.009,bright,7,0,Math.PI/2);
    }
    collar(.302,.043,.112,brass,.051);
    collar(.268,.054,.012,bronze);
    collar(.348,.047,.012,bronze);
    collar(.36,.052,.013,bright,.046);
    collar(lip-.002,.04,.004,0x211e19);
    const patina=0x476250;
    b.cyl(x,.772,-.033,.04,.055,.044,bronze,12);
    b.cyl(x,.822,-.033,.014,.019,.068,brass,10);
    b.cyl(x,.849,-.033,.028,.028,.017,patina,10);
    b.beam([x-.091,.866,-.033],[x+.091,.866,-.033],.015,bronze,10);
    for(const s of [-1,1])b.rock(x+s*.087,.866,-.033,.024,.021,.021,brass);
    b.cyl(x,.88,-.033,.015,.021,.019,bright,8);
  }
  // A continuous footing sunk below grade supports the tank and trough.
  b.box(0,-.031,.151,1.15,.186,.765,0x897052);
  b.box(0,.102,.003,1.152,.111,.464,0xa99171);
  b.box(0,.076,.367,1.026,.042,.271,0x39504a);
  for(const s of [-1,1]){
    b.box(s*.542,.09,.364,.079,.167,.273,0xb09b79);
    b.box(s*.498,.106,.367,.018,.057,.268,0x55543b);
    b.box(s*.16,.103,.367,.025,.081,.279,0x746749);
  }
  for(const x of outlets){
    b.box(x,.104,.239,.317,.05,.023,0x5e553d);
    b.box(x,.104,.493,.317,.05,.023,0x5e553d);
  }
  for(let j=-2;j<=2;j++){
    b.box(.233*j,.078,.526,.23,.174+.008*cos(j*5),.081,j%2?0x9b8567:0xb39a75);
    b.stone(j*.234,.004,.559,.099,.032,.041,0x847159,0,j*.2);
  }
}

// Baked with each district in its worker. Only working parts and floating
// structures are submitted separately. No per-frame mesh generation.
export function buildFind(b,task,point){
  const {model}=point;
  const table=tabletop(task);
  if(task.index===stops.sea)skiff(b);
  if(tableKinds.has(model)){
    const w=task.secret?.66:1.09;
    for(const x of [-1,1])for(const z of [-1,1]){
      b.box(x*w*.39,table/2-.045,z*.172,.058,table+.09,.063,wood);
    }
    for(let j=-1;j<=1;j++)b.box(0,table-.035,j*.183,w,.07,.176,j?cut:wood);
    b.box(0,table-.14,0,w*.83,.059,.05,saddle);
  }
  if(model==='jars') {
    for(let i=-1;i<=1;i++)jar(b,i*.318,table,.03*cos(i*6),i?.81:1.2,i<0?teal:clay);
  }else if(model==='pot'){
    jar(b,0,table,0,.86,clay);
  }else if(model==='basket'){
    const k=task.secret?.87:1.32;
    basket(b,table,k);
    for(let i=0;i<21;i++){
      const r=.174*Math.sqrt(i/21)*k;
      b.rock(cos(i*2.4)*r,table+.31*k-.24*r,r*sin(i*2.4),.041,.041,.061,task.index===0?0x7b3519:linen,1,i);
    }
  }else if(model==='chest'){
    const w=task.secret?.56:.83;
    for(let i=0;i<4;i++)b.box(0,table+.046+.086*i,0,w,.083,.426,wood);
    for(const side of [-1,1])b.box(w*side*.35,table+.172,0,.052,.353,.44,iron);
    b.box(0,table+.27,.23,.091,.118,.016,brass);
  }else if(model==='coffee'||model==='cup'||model==='mortar'){
    if(model==='coffee'){
      b.cyl(-.136,table+.136,0,.112,.154,.27,brass,18);
      b.cyl(-.136,table+.32,0,.057,.154,.14,bright,18);
      b.cyl(-.136,table+.418,0,.018,.039,.074,bronze,12);
      b.beam([-.054,table+.105,0],[.1,table+.29,0],.047,brass,10,.022);
      b.beam([.1,table+.29,0],[.173,table+.34,0],.023,brass,10,.012);
      for(let j=1;j<=10;j++){
        const a=Math.PI*(j-1)/10,c=Math.PI*j/10;
        b.beam([-.237-.136*sin(a),table+.17+.12*cos(a),0],
          [-.237-.136*sin(c),table+.17+.12*cos(c),0],.014,bronze);
      }
    }
    const mortar=model==='mortar',r=mortar?.127:.083,x=model==='coffee'?.29:0;
    b.cyl(x,table+r*.73,0,r,r*.69,r*1.46,mortar?brass:linen,16);
    b.cyl(x,table+r*1.47,0,r*.84,r*.78,.003,peat,16);
    b.cyl(x,table+r*1.29,0,r,r,.012,mortar?bronze:teal,16);
    if(mortar)b.beam([-.026,table+.17,0],[.166,table+.55,0],.027,wood,8,.036);
  }else if(model==='hive'){
    for(let i=0;i<3;i++){
      const x=[-.2,.2,0][i],y=table+.19+(i===2?.33:0);
      b.cyl(x,y,0,.19,.192,.47,wood,14,0,Math.PI/2);
      b.cyl(x,y,.239,.16,.16,.02,cut,14,0,Math.PI/2);
      b.cyl(x,y,.251,.049,.05,.009,iron,10,0,Math.PI/2);
    }
  }else if(model==='cloth'){
    for(let i=0;i<5;i++)b.box(0,table+.026+i*.051,0,task.secret?.47:.81,.055,.361,[oxblood,chalk,teal,chalk,oxblood][i],sin(i)*.052);
  }else if(model==='shell'){
    for(let i=0;i<16;i++){
      const a=(i/15-.5)*2.2;
      b.beam([0,table+.028,.075],[.147*sin(a),table+.072,.075-.201*cos(a)],.009,i%2?linen:0xf3dcac,6,.018);
    }
  }else if(model==='net'||model==='loom'||model==='shutter'||model==='bell'){
    frame(b,.47,1.415);
    if(model==='net'||model==='loom'){
      for(let j=-9;j<=9;j++){
        const dx=.046*j;
        b.beam([dx,1.38,0],[dx*.89,.364,.017],model==='loom'?.007:.0045,j%3?linen:cut,4);
        const h=.407+(j+9)*.048;
        b.beam([-.45,h,0],[.45,h,.014],.005,bronze,4);
      }
      for(let j=0;j<5;j++)b.rock(j*.184-.367,.386,0,.043,.064,.043,model==='net'?oxblood:clay,1);
    }
    if(model==='shutter')for(const y of [.31,1.3])b.box(0,y,.018,.96,.077,.11,teal);
  }else if(model==='perch'){
    pillar(b,.92);
    b.cyl(0,.975,0,.144,.187,.16,saddle,16);
    b.cyl(0,1.05,0,.153,.149,.041,teal,16);
    b.beam([.131,1.03,0],[.162,.58,.064],.008,cut,5);
  }else if(model==='beacon'){
    for(let i=0;i<3;i++){
      const a=tau*i/3;
      b.beam([sin(a)*.4,-.079,cos(a)*.4],[0,1.17,0],.042,wood,8,.021);
    }
    b.cyl(0,1.13,0,.217,.144,.082,brass,8);
    b.cyl(0,1.327,0,.15,.158,.316,0x877253,8);
    b.cyl(0,1.535,0,.051,.24,.119,bronze,8);
    for(let i=0;i<8;i++){
      const a=tau*i/8;
      b.cyl(sin(a)*.156,1.33,cos(a)*.156,.014,.014,.334,iron,5);
    }
  }else if(model==='scales'||model==='compass'){
    pillar(b,model==='scales'?1.31:.86);
    if(model==='compass') {
      b.cyl(0,.907,0,.374,.319,.104,brass,30);
      b.cyl(0,.964,0,.33,.33,.016,teal,30);
      for(let i=0;i<16;i++)b.box(.289*sin(tau*i/16),.978,.289*cos(tau*i/16),.021,.012,i%4?.04:.11,linen,tau*i/16);
    }
  }else if(model==='sluice'){
    distributor(b);
  }else{
    for(let i=0;i<5;i++){
      const size=.323-.047*i;
      b.stone(.027*sin(i*3),.056+i*.14,0,size,.12,size*.88,i%2?0xc7976c:0x875335,1,i*1.43);
    }
  }
}

export function placeFinds(b) {
  for(const task of stories[b.index])for(const point of task.sites){
    const z=-point.along;
    const width=b.index===stops.sea?1.42:task.secret?.65:1.15;
    b.block(point.x,z,width,width*.79);
    if(b.index===stops.sea)continue;
    const y=b.ground(point.x,z);
    b.group(point.x,y,z,orientation(point),()=>{
      buildFind(b,task,point);
      b.shadow(0,.012,0,width*.83,width*.54,.51);
    });
  }
}

function movingPart(parent,materials,x,y,z,build){
  const b=new Scenery(0,materials);
  const batch={positions:[],colors:[]};
  b.batch=()=>batch;
  b.solids.set(0,batch);
  build(b);
  const group=b.finish();
  group.position.set(x,y,z);
  parent.add(group);
  return group;
}

// One indexed surface for the pools, falling jets, spray and the small mint
// leaf from the keeper's story. The existing RGBA shade material samples white
// at the centre of its map, so switching on the water needs no new shader.
function runningWater(root,materials,measures){
  const geometry=new T.BufferGeometry(), indices=[];
  const sides=12, steps=20, rings=20;
  let count=0;
  function grid(cols,rows){
    const start=count;
    count+=(cols+1)*(rows+1);
    for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
      const a=start+i*(cols+1)+j, c=a+cols+1;
      indices.push(a,a+1,c,c,a+1,c+1);
    }
    return start;
  }
  const channels=outlets.map((x,i)=>{
    const amount=measures[i];
    return {x,amount,surface:grid(8,8),jet:grid(sides,steps),
      waves:[grid(rings,2),grid(rings,2),grid(rings,2)],
      drops:Array.from({length:3*amount},()=>grid(4,2))};
  });
  const leaf=grid(2,8);
  const xyz=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const rgba=new T.BufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage);
  geometry.setIndex(indices);
  geometry.setAttribute('position',xyz);
  geometry.setAttribute('color',rgba);
  geometry.setAttribute('uv',new T.BufferAttribute(new Float32Array(count*2).fill(.5),2));
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.38,.36),.65);
  const mesh=new T.Mesh(geometry,materials.shade);
  mesh.name='Orchard distributor';
  mesh.visible=false;
  mesh.renderOrder=2;
  root.add(mesh);
  let light,lastTime,lastLight;
  function point(k,x,y,z,r,g,b,alpha){
    xyz.setXYZ(k,x,y,z);
    rgba.setXYZW(k,r*light,g*light,b*light,alpha);
  }
  return (v,time,state,distance)=>{
    mesh.visible=v>.01;
    if(!mesh.visible)return;
    const t=state.reduced?0:time;
    light=1-.72*(state.night??0);
    if(v>.999 && lastTime!==undefined && (distance>16 || (lastTime===t&&lastLight===light)))return;
    lastTime=v>.999?t:undefined;
    lastLight=light;
    const fall=Math.min(1,1.55*v), wet=smooth(.64,1,v);
    for(const {x,amount,surface,jet,waves,drops} of channels){
      const phase=amount*1.47;
      const reach=.048+.009*amount, impact=lip+reach;
      for(let j=0;j<=8;j++)for(let i=0;i<=8;i++){
        const dx=(i-4)*.0375+(i===0&&x<0||i===8&&x>0?x*.072:0), dz=(j-4)*.03;
        const crest=.5+.5*sin(171*Math.hypot(dx,dz+.366-impact)-t*13+phase);
        point(surface+j*9+i,x+dx,pool+.002*crest,.366+dz,
          .038+.07*crest,.161+.13*crest,.177+.15*crest,.68*wet);
      }
      // Equal flight times, linear travel outwards and quadratic free fall.
      // Area times speed stays proportional to the keeper's measures.
      const launch=.041, gravity=bore-pool-launch;
      for(let j=0;j<=steps;j++){
        const u=fall*j/steps, slope=launch+2*gravity*u;
        const tangent=Math.hypot(slope,reach), pulse=sin(u*23-t*24+phase);
        const r=.021*Math.sqrt(amount*Math.min(1,v*4)*.079/tangent)*(1+.069*u*pulse);
        const y=bore-.003-u*(launch+gravity*u);
        const z=lip+reach*u;
        for(let i=0;i<=sides;i++){
          const a=tau*i/sides, across=cos(a), out=sin(a);
          const bend=sin(3*a+phase+u*18-t*17);
          const radius=r*(1+.082*u*bend);
          const glint=Math.max(0,cos(2*a+.43*bend+.23*pulse+.61))**9;
          const sheen=glint*(.57+.19*pulse)+.13*(1+out);
          point(jet+j*(sides+1)+i,x+across*radius+.002*u*pulse,
            y+out*radius*reach/tangent,z+out*radius*slope/tangent,
            .052+sheen,.18+sheen,.22+sheen,.32+.46*glint+.07*bend);
        }
      }
      for(let j=0;j<waves.length;j++){
        const age=(t*1.33+phase+j/3)%1;
        for(let i=0;i<=rings;i++){
          const a=tau*i/rings, froth=sin(5*a+phase+t*7)+.42*cos(9*a-t*5);
          const r=.009+.088*age+.004*froth;
          for(let k=-1;k<=1;k++){
            const edge=r+k*(.004+.016*(1-age)**3);
            point(waves[j]+(k+1)*(rings+1)+i,x+edge*cos(a),pool+.004+(1-age)*.008,
              impact+edge*sin(a)*.47-.028*age,.66,.89,.91,
              k===0?wet*(1-age)*(.73+.19*froth):0);
          }
        }
      }
      for(let j=0;j<drops.length;j++){
        const age=(t*(3.6+.78*cos(j*7))+j*.614+phase)%1;
        const a=j*2.4+phase, spread=age*(.077+.026*sin(j*4));
        const y=pool+(.14+.065*cos(j*7))*age*(1-age);
        const size=.003+.002*cos(j*3);
        for(let k=-1;k<=1;k++)for(let i=0;i<=4;i++){
          const r=k===0?size:0;
          point(drops[j]+(k+1)*5+i,x+spread*cos(a)+r*cos(i*tau/4),
            y+k*size*1.64,impact+spread*(.5*sin(a)-.14)+r*sin(i*tau/4),
            .8,.94,1,wet*.88);
        }
      }
    }
    const drift=t*.91;
    for(let j=0;j<=8;j++)for(let k=-1;k<=1;k++){
      const w=.016*sin(Math.PI*j/8)*k;
      point(leaf+3*j+k+1,.055+.023*cos(drift)+w,.123+.002*sin(2*drift+j*.52)-.002*Math.abs(k),
        .334+.043*sin(drift)+(j-4)*.008+w*.32,k?.042:.23,k?.19:.39,.041,wet);
    }
    xyz.needsUpdate=rgba.needsUpdate=true;
  };
}

function movingMechanism(root,task,p,materials){
  const kind=p.model;
  const part=(y,z,make)=>movingPart(root,materials,0,y,z,make);
  if(kind==='chest'){
    const width=task.secret?.56:.83;
    const lid=part(tabletop(task)+.35,-.2,b=>{
      b.box(0,.036,.202,width+.03,.073,.457,wood);
      for(const side of [-1,1])b.box(side*width*.35,.067,.207,.054,.033,.45,bronze);
      b.box(0,-.014,.437,.092,.109,.018,bright);
    });
    return v=>{lid.rotation.x=-v*1.26;};
  }
  if(kind==='compass'){
    const marker=part(.99,0,b=>{
      b.tri([-.05,0,0],[.05,0,0],[0,0,.322],bright);
      b.tri([-.05,0,0],[.05,0,0],[0,0,-.292],oxblood);
      b.cyl(0,.011,0,.028,.038,.06,brass,10);
      b.beam([0,.035,0],[0,.32,0],.012,bright);
      b.tri([0,.30,0],[0,.156,0],[0,.218,.25],teal);
    });
    return v=>{marker.rotation.y=2.13*(1-v)+.43;};
  }
  if(kind==='scales'){
    const beam=part(1.255,0,b=>{
      b.beam([-.48,0,0],[.48,0,0],.019,brass,8);
      b.cyl(0,0,0,.04,.04,.088,bright,12,0,Math.PI/2);
    });
    const pans=[-1,1].map(s=>movingPart(beam,materials,.442*s,0,0,b=>scalePan(b,0,s<0)));
    return v=>{
      beam.rotation.z=.27*(1-v);
      for(const pan of pans)pan.rotation.z=-beam.rotation.z;
    };
  }
  if(kind==='loom'){
    const panel=part(.371,.028,b=>{
      for(let i=0;i<26;i++){
        b.box(0,.017+.036*i,0,.801,.039,.022,[oxblood,teal,linen,brass,oxblood,oxblood][i%6]);
      }
    });
    return v=>{panel.scale.y=.23+v*.76;};
  }
  if(kind==='bell'){
    const rack=part(1.37,0,b=>{
      for(const i of [-1,0,1]){
        const y=-.46+i*.11;
        b.beam([.26*i,0,0],[.26*i,y,0],.006,cut);
        b.cyl(.26*i,y,0,.049,.105,.173,brass,12);
        b.cyl(.26*i,y-.075,0,.107,.106,.017,bright,12);
      }
    });
    return (v,t)=>{rack.rotation.x=v*sin(t*2.1)*.24;};
  }
  if(kind==='shutter'){
    const shutters=[-1,0,1].map(i=>movingPart(root,materials,.29*i-.142,.817,.091,b=>{
      for(const x of [.01,.274])b.box(x,0,0,.028,.92,.043,teal);
      for(let k=-9;k<=9;k++)b.box(.142,.046*k,0,.256,.031,.051,k%4?teal:cut,0,.48);
    }));
    return v=>{shutters.forEach((panel,i)=>{panel.rotation.y=-[.65,1.45,.03][i]*v;});};
  }
  if(kind==='sluice')return runningWater(root,materials,task.puzzle.answer);
  if(kind==='jars'||kind==='pot'){
    const lids=part(tabletop(task)+.026,0,b=>{
      for(const i of kind==='pot'?[0]:[-1,0,1]){
        const k=kind==='pot'?.86:i?.81:1.2;
        b.cyl(i*.318,.38*k,.03*cos(i*6),k*.075,k*.064,.048,cut,11);
      }
    });
    return v=>{lids.position.y=tabletop(task)+.143-v*.12;lids.visible=v>.04;};
  }
  if(kind==='beacon'){
    const glass=new T.Mesh(new T.CylinderGeometry(.166,.161,.27,8),new T.MeshBasicMaterial({color:0xffd691}));
    glass.position.y=1.328;
    root.add(glass);
    const flare=new T.Sprite(new T.SpriteMaterial({map:materials.halo,color:0xffb053,
      transparent:true,blending:T.AdditiveBlending,depthWrite:false}));
    flare.position.y=1.329;
    root.add(flare);
    return (v,t)=>{
      glass.visible=flare.visible=v>.03;
      glass.scale.y=v;
      flare.material.opacity=.73+.16*sin(2.67*t);
      flare.scale.setScalar(v*2.39);
    };
  }
  if(kind==='mortar'){
    const wisps=Array.from({length:4},()=>{
      const vapor=new T.Sprite(new T.SpriteMaterial({map:materials.halo,color:0xfff0d8,transparent:true,depthWrite:false}));
      root.add(vapor);
      return vapor;
    });
    return (v,t)=>wisps.forEach((steam,i)=>{
      const h=(t*.29+i/4)%1;
      steam.position.set(.09*h+.057*sin(t+h*4),.784+h*.89,.04);
      steam.material.opacity=v*.24*sin(h*Math.PI);
      steam.scale.set(.41+h*.45,.51+h*.55,1);
    });
  }
  return null;
}

const height={perch:1.32,beacon:1.75,loom:1.69,net:1.69,shutter:1.69,bell:1.72,scales:1.68,compass:1.56};
// Nothing is attached to the camera. Signalling lamps and the floats are
// occluded by the same buildings and ridges as the player.
export function makeFinds(scene,materials){
  const root=new T.Group();
  scene.add(root);
  function landmark(task,p,step){
    const group=new T.Group(), afloat=task.index===stops.sea;
    group.visible=false;
    group.position.set(p.x,footHeight(p.x,p.s),-p.s);
    group.rotation.order='YXZ';
    group.rotation.y=orientation(p);
    root.add(group);
    if(afloat)movingPart(group,materials,0,0,0,b=>buildFind(b,task,p));
    const drive=movingMechanism(group,task,p,materials);
    const mark=new T.Sprite(new T.SpriteMaterial({map:materials.halo,transparent:true,depthWrite:false,
      color:0x94e9da,blending:T.AdditiveBlending}));
    mark.position.y=task.secret?.77:height[p.model]??1.29;
    group.add(mark);
    let level;
    return state=>{
      const guide=state.guide;
      const stage=guide.stage(task);
      const complete=step<stage;
      const selected=task.id===guide.pinned&&step===stage;
      const distance=Math.hypot(p.x-state.x,p.s-state.s);
      group.visible=distance<66||selected;
      if(!group.visible)return;
      const t=state.time;
      if(afloat){
        const attitude=floatHull(p.x,-p.s,-group.rotation.y,t);
        group.position.y=deck(task.index)+attitude.y;
        group.rotation.x=attitude.pitch;
        group.rotation.z=attitude.roll;
      }
      const target=complete?1:0;
      if(level===undefined||state.reduced)level=target;
      level+=(target-level)*(1-Math.exp(-state.dt*3.1));
      drive?.(level,t,state,distance);
      mark.visible=!state.sceneryOnly&&!complete&&step===stage&&(selected||distance<(task.secret?3.4:13));
      if(mark.visible){
        const range=selected?1:1-smooth(task.secret?2:6,task.secret?3.4:13,distance);
        mark.material.opacity=range*(selected?.93:.64);
        mark.scale.setScalar((selected?.89:.49)*(.92+.08*sin(2.31*t))*(1+distance*.026));
      }
    };
  }
  const zones=stories.map(region=>region.flatMap(task=>task.sites.map((point,i)=>landmark(task,point,i))));
  let shown=-1;
  return state=>{
    root.visible=!!state.guide&&!state.reception;
    if(!root.visible)return;
    if(shown!==state.index){
      for(const group of root.children)group.visible=false;
      shown=state.index;
    }
    for(const update of zones[shown])update(state);
  };
}
