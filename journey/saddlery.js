import * as T from './vendor/three.js';
import { canalX, seaStart, seaEnd, stops } from './places.js';
import { footHeight } from './motion.js';
import { bell, signedPower, spline } from './drapery.js';

const tau=2*Math.PI;
const {sin,cos,PI}=Math;
const leather=0x56341f,edge=0x966033,brass=0xc6924c;
const grain=[2,3,3,.54];
export const bitAnchor=s=>[s*.114,.814,-.975];

// A padded girth follows the rib cage behind the front legs. Sampling
// the skin keeps the woven band and its edge stitching in contact with
// the belly all the way around, including the shadow at either side.
function girth(b,body) {
  const wrap=(u,v,lift=0)=>{
    const at=.167+.666*u;
    const t=.252+.046*(v-.5)+.026*sin(PI*u)**2+.002*sin(14*u);
    const [x,y,z,light]=body(at,t);
    const a=at*tau,h=.009+.006*sin(v*PI)+lift;
    return [x+h*sin(a),y+h*cos(a),z,light*(.82+.167*sin(PI*v))];
  };
  b.patch(42,6,(u,v)=>wrap(u,v),0x925037,[2,5,.421,.53]);
  for(const v of [0,1])b.cord(u=>wrap(u,v),.0054,0x492e24,42,5);
  b.cord(u=>wrap(u,.33,.002),.0039,0xa57747,42,4);
  b.cord(u=>wrap(u,.66,.002),.0039,0x632511,42,4);
  // The short tongues run out from under the blanket. Both keepers
  // sit proud of the leather with a narrow line of polished metal.
  for(const side of [-1,1]) {
    const buckle=(u,v)=>wrap(.5+side*(.292-.115*v),.5+.704*(u-.5),.007);
    b.patch(4,10,buckle,leather,[2,.348,1.13,.49]);
    for(const level of [.51,.672]){
      b.cord(t=>buckle(.5+.623*signedPower(cos(tau*t),.43),level+.06*signedPower(sin(tau*t),.43)),
        .0047,level>.6?edge:brass,18,5);
    }
  }
}

// The saddle cloth travels over the hump in a single sheet then drops down
// the rump. Side flaps, the welt and the tassels all use this same edge.
export function saddle(b,barrelSurface) {
  girth(b,barrelSurface);
  // Measure the rear edge on the loin, above the tail root. A narrow padded
  // underlay keeps the wool off the spine and leaves both haunches exposed.
  const profile=[
    [-.59,1.941,.399,.492],[-.414,2.083,.44,.593],[-.22,2.212,.471,.687],
    [.031,2.255,.48,.731],[.19,2.226,.484,.712],[.339,2.153,.471,.657],
    [.486,2.072,.455,.622],[.603,1.992,.433,.56],[.671,1.918,.414,.511],
  ];
  const blanket=(u,v,extra=0)=>{
    const [z,peak,width,depth]=spline(profile,v);
    const roll=T.MathUtils.smoothstep(v,.498,1);
    const s=2*u-1,edge=Math.abs(s),hem=edge**3;
    const side=T.MathUtils.smoothstep(edge,.51,1);
    const a=s*(1.796-.219*roll),around=1-cos(a);
    const front=bell(v,0,.186),rear=bell(v,1,.144);
    // The leading edge clears the shoulder. The rider's knee presses
    // the wool inward while loose folds fan out below the saddlebag.
    const knee=bell(v,.255,.127)*bell(edge,.783,.225);
    const bag=bell(v,.586,.121)*bell(edge,.845,.174);
    const pull=v+.076*side-.124*edge*bell(v,.246,.243)+.029*s;
    const pleat=(.014*sin(31*pull)+.006*cos(53*pull-2*edge))*side;
    const ridge=.0041*cos(13*a+4*v)+.0036*sin(a*9-8*v)+.004*sin(29*v)*edge;
    const seat=bell(v,.354,.171)*bell(s,0,.391);
    const crease=bell(v,.431,.16)*bell(edge,.56,.206)*cos(53*v-13*edge+1.3*s);
    const lift=ridge+pleat+.032*hem-.032*knee-.018*bag-.027*seat+.009*crease+extra;
    const drape=.169*front+.052*rear-.078*bell(v,.486,.226)+.032*sin(18*v+1.7*s);
    const sweep=front*(.167*hem-.061*bell(edge,.47,.185))+.082*rear*hem;
    const x=sin(a)*(width+lift);
    const y=peak-depth*around+lift*cos(a)+hem*drape+.036*knee-.035*bag;
    const fall=z+roll*(lift-.067*around)+sweep+side*(.019*sin(8*v+s)+.013*cos(16*v));
    const shade=1.072+ridge*6+pleat*7-.299*bell(v,.365,.154)-.15*hem-
      .26*knee-.212*bag-.185*seat+.093*crease;
    return [x,y,fall,shade];
  };
  b.patch(60,48,(u,v)=>blanket(u,v),0xb33322,[3,3.24,1.93,.946]);
  // A rounded felt pad packs the leading edge against the withers.
  // Tuck the inner return into the shoulder so a low or oblique camera
  // cannot see daylight through the space beneath the patterned layer.
  const bolster=(u,v)=>{
    const p=blanket(u,0);
    const s=2*u-1,edge=Math.abs(s),bend=sin(v*PI);
    const fall=.143-.094*edge;
    const nap=.0027*cos(86*u+5*v)*bend;
    return [p[0]*(1-.269*v)+s*.013*bend,p[1]-v*fall+.006*bend,
      p[2]+.033*v-.024*bend+nap,.89-.468*v+.094*bend];
  };
  b.patch(60,7,bolster,0x805131,[2,3,.18,.22]);
  b.cord(t=>bolster(t,.211),.0074,0x6a3925,60,6);
  b.cord(t=>bolster(t,.314),.0035,0xbe864f,60,4);
  // At the back the blanket turns under a compressed layer of felt.
  // Its lower edge tucks into the loin, sealing the light gap that would
  // otherwise open when looking forward from above the tail.
  const rearPad=(u,v)=>{
    const p=blanket(u,1),s=2*u-1,roll=sin(PI*v);
    const ripple=.0038*sin(41*u+6*v)+.0024*cos(79*u+2*v);
    const under=.131-.044*s*s;
    return [p[0]*(1-.275*v)+s*.004*roll,p[1]-v*under+ripple*roll,
      p[2]-.067*v+.013*roll+ripple*roll,.87-.457*v+.071*roll];
  };
  b.patch(60,7,rearPad,0x65351d,[2,3,.191,.271]);
  b.cord(t=>rearPad(t,.31),.0066,0x472623,60,5);
  b.cord(t=>rearPad(t,.43),.0035,0xb47539,60,4);
  // The turned underside of the binding catches a narrow band of shade.
  b.patch(60,4,(u,v)=>{
    const p=blanket(u,1-.028*v,-.061*v);
    p[1]-=.013*sin(PI*v);
    p[3]=.67-.24*v;
    return p;
  },0x4d2719);
  // A pair of hand-bound red and umber stripes crosses the saddle
  // above the lower two woven bands.
  for(const v of [.654,.818]){
    b.cord(t=>blanket(t,v,.003),.0055,0x6a2117,60,5);
    b.cord(t=>blanket(t,v+.012,.003),.0043,0xc24f20,60,5);
  }
  const wool=[0x4f2019,0x892815,0xb67039,0x351f19,0xbe4928,0x79351d];
  for(const side of [0,1]){
    const sign=side?1:-1;
    // Loose felt shows below the tighter patterned outer layer. Its edge
    // and the knots both use the same drape, including the flared corners.
    const lining=(u,v)=>{
      const p=blanket(side?1-.037*(1-u):.037*(1-u),v);
      p[0]-=sign*(.021-.013*u+.004*cos(25*v));
      p[1]-=(.039+.009*sin(v*20+side))*u;
      p[2]+=.011*u*sin(PI*v);
      p[3]*=.65+.18*u;
      return p;
    };
    b.patch(5,44,lining,0x50271e,[2,.16,1.74,.24]);
    b.cord(t=>lining(1,t),.0076,0x7a4126,44,5);
    b.cord(t=>lining(.843,t),.0038,0xb67a3d,44,4);
    const along=t=>blanket(side,t);
    b.cord(along,.013,0x442117,44,7);
    b.cord(t=>blanket(side?.979:.021,t,.005),.007,0xc74721,40,6);
    b.cord(t=>blanket(side?.967:.033,t,.004),.0032,0xd2a264,40,5);
    b.cord(t=>blanket(t,side),.0126,0x5d241b,56,6);
    b.cord(t=>blanket(t,side?.977:.023,.006),.0058,0xb94022,56,6);
    b.cord(t=>blanket(t,side?.953:.047,.004),.0037,0xd5a265,56,5);
    for(let i=0;i<22;i++){
      const p=lining(1,(i+.39)/22),length=.057+.02*sin(7*i);
      b.cord(t=>[p[0]+sign*(.023*t+.011*sin(PI*t)),p[1]-length*t,p[2]+.017*t*t],
        t=>.008-.005*t,wool[i%6],3,4);
    }
    // Weighted knots and the split tails of the warp sit at the corners.
    const [x,y,z]=lining(1,.988);
    b.oval([x,y-.022,z],[.021,.025,.021],0x86271d,null,10,7);
    for(let i=0;i<13;i++){
      const a=i*2.4,length=.131+.026*sin(i*21);
      b.cord(t=>[x+.027*cos(a)*t+sign*.014*t,y-.023-length*t,z+.023*sin(a)*t+.034*t*t],
        t=>.0067-.004*t,wool[i%6],4,4);
    }
  }
  for(let i=0;i<65;i++){
    const u=(i+.43)/65,p=blanket(u,1);
    const length=.072+.017*sin(i*14)-.022*sin(u*PI)+.008*cos(i*69);
    b.cord(t=>[p[0]+.008*sin(i*79)*t,p[1]-length*t,p[2]+.017*t+.004*sin(t*PI)],
      t=>.0058-.0033*t,wool[(i*5)%6],3,4);
  }
  // Fleece edging lies under a low, curved leather seat and cantle.
  b.oval([0,2.2,-.084],[.274,.077,.351],0x9a6237,[2,4,2,.58],24,11);
  b.cord(t=>[.267*cos(t*tau),2.214,.333*sin(t*tau)-.084],.013,0xcf955b,36,6);
  const cantle=t=>[.24*sin(3.08*(t-.5)),2.202+.052*sin(PI*t),.115+.103*sin(PI*t)];
  b.cord(cantle,t=>.024+.011*sin(PI*t),leather,25,12,[2,1,4,.62]);
  b.cord(t=>{const p=cantle(t);p[2]+=.032;return p;},.0045,edge,24,5);
  b.cord(t=>[0,2.164+.214*t,-.327-.069*t],t=>.027+.017*(1-t)**3,leather,9,10,grain);
  b.oval([0,2.378,-.397],[.045,.027,.041],edge,grain);
  for(const s of [-1,1]){
    const hanging=t=>blanket(.5+s*(.072+.313*t),.565+.025*t+.015*sin(PI*t),.017);
    const harness=(u,v)=>{
      const p=hanging(v);
      p[2]+=(u-.5)*.064;
      return p;
    };
    b.patch(5,20,harness,leather,[2,.37,3,.55]);
    for(const side of [0,1])b.cord(t=>harness(side,t),.0038,edge,19,5);
    // Curved leather saddlebag, a folded lid, two straps and brass keepers.
    const pouch=(u,v)=>{
      const a=tau*u,t=2*v-1;
      const w=(1-.997*t**6)**.29;
      return [s*(.449+.066*signedPower(cos(a),.49)*w+.017*v),
        1.67+.133*t-.018*cos(a),.302+.149*signedPower(sin(a),.47)*w-.024*v,
        .83-.23*bell(v,.7,.08)];
    };
    b.patch(25,15,pouch,leather,grain,true);
    const flap=(u,v)=>{
      const k=u*2-1;
      return [s*(.538-.051*k**6-.054*(1-v)**5+.004*cos(k*7+3*v)),1.803-.144*v+.022*k*k,.291+.148*k];
    };
    b.patch(18,8,flap,0x72462a,grain);
    b.cord(t=>flap(t,1),.0056,edge,20,5);
    b.cord(t=>flap(t,.923),.0019,0xb88553,20,4);
    for(const end of [0,1])b.cord(t=>flap(end,t),.0052,0x593821,11,5);
    for(const u of [.207,.79]){
      const p=flap(u,1);
      b.patch(3,6,(x,y)=>[p[0]+s*(.006-.019*y*y),p[1]+.077-.151*y,p[2]+.028*(x-.5)],
        0x321e18);
      b.cord(t=>[p[0]+s*.006,p[1]-.013+.019*signedPower(cos(t*tau),.39),
        p[2]+.019*signedPower(sin(t*tau),.39)],.0039,brass,15,5);
    }
  }
}

// Endpoints belong to the bridle and the two moving hands, including
// when the rider leans into a turn. Put the reins back over the pommel
// before the rider leaves the saddle.
export function reinsFor({camel,person}) {
  const n=25,up=new T.Vector3(0,1,0),link=new T.Object3D();
  const start=new T.Vector3(),end=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3();
  // Tie the leather to the rear arc of the brass ring. Lead it along
  // the cheek before letting it hang clear either side of the throat.
  const rings=person.arms.map(({s})=>{
    const [x,y,z]=bitAnchor(s);
    return new T.Vector3(x+.002*s,y-.007,z+.024);
  });
  const leather=new T.InstancedMesh(new T.CylinderGeometry(.0078,.0078,1,7,1,true),
    new T.MeshLambertMaterial({color:0x462b1d}),2*n);
  leather.frustumCulled=false;
  leather.instanceMatrix.setUsage(T.DynamicDrawUsage);
  camel.body.add(leather);
  return state=>{
    if(!camel.rig.visible)return;
    const mounted=person.hips.visible&&!state.boating&&!state.handoff;
    const rocking=state.reduced?0:Math.sin(2*Math.PI*state.stridePhase)*Math.min(1,state.speed*.3);
    let i=0;
    for(const [hand,{s,fore}] of person.arms.entries()) {
      start.copy(rings[hand]).applyQuaternion(camel.neck.quaternion).add(camel.neck.position);
      if(mounted){
        fore.localToWorld(end.set(0,-.232,-.049));
        camel.body.worldToLocal(end);
      }else end.set(s*.16,2.24,-.37);
      const sag=.227+rocking*.022-s*T.MathUtils.clamp(state.turnRate*.047,-.079,.079);
      a.copy(start);
      for(let j=1;j<=n;j++){
        const t=j/n,w=4*t*(1-t);
        b.lerpVectors(start,end,t);
        b.y-=sag*w*(.18+.82*T.MathUtils.smoothstep(t,.041,.45));
        // Bow away from the lower cheek as the cord exits the side
        // ring. The early part must clear the widest part of the jaw
        // before the reins are free to swing back toward the neck.
        const lead=.049*bell(t,.106,.093)*T.MathUtils.smoothstep(t,0,.044);
        b.x+=s*((.068+.008*rocking+.024*(1-t))*w+lead);
        axis.subVectors(b,a);
        link.position.lerpVectors(a,b,.5);
        link.scale.y=axis.length()+.002;
        link.quaternion.setFromUnitVectors(up,axis.normalize());
        link.updateMatrix();
        leather.setMatrixAt(i++,link.matrix);
        a.copy(b);
      }
    }
    leather.instanceMatrix.needsUpdate=true;
  };
}

// Stamp the pad's touchdown, not the centre of the body. A fixed pool
// bounds memory and leaves older tracks in the world as the camel turns.
export function tracksFor(scene,materials,legs) {
  const capacity=44,mark=new T.Object3D();
  const prints=new T.InstancedMesh(new T.PlaneGeometry(.135,.295).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:materials.shade.map,color:0x553424,transparent:true,
      opacity:.38,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),2*capacity);
  prints.frustumCulled=false;
  prints.count=0;
  prints.renderOrder=1;
  prints.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(prints);
  let cursor=0,lastX=0,lastS=0;
  return state=>{
    const {x,s,index,tier,boating,reception,handoff}=state;
    prints.visible=tier>=2&&!boating&&!reception;
    const discontinuity=Math.hypot(x-lastX,s-lastS)>2.8||!prints.visible||handoff;
    lastX=x;
    lastS=s;
    if(discontinuity)cursor=prints.count=0;
    for(const leg of legs){
      const contact=!leg.wasDown&&leg.grounded;
      leg.wasDown=leg.grounded;
      if(!contact||discontinuity||index===stops.eastern||index===stops.jeddah)continue;
      const u=leg.contact.x,v=leg.contact.z;
      if((v<52&&Math.abs(canalX(v)-u)<2.75)||Math.abs(v-seaStart)<3||Math.abs(v-seaEnd)<3)continue;
      mark.rotation.set(leg.pad.rotation.x-leg.roll,-leg.heading,leg.pad.rotation.z,'YXZ');
      for(let k=0;k<2;k++){
        const lateral=k?.036:-.036;
        mark.position.set(u+Math.cos(leg.heading)*lateral,footHeight(u,v)+.008,-v+Math.sin(leg.heading)*lateral);
        mark.updateMatrix();
        prints.setMatrixAt(2*cursor+k,mark.matrix);
      }
      cursor=(cursor+1)%capacity;
      prints.count=Math.min(2*capacity,prints.count+2);
      prints.instanceMatrix.needsUpdate=true;
    }
    prints.visible=prints.visible&&prints.count>0;
  };
}
