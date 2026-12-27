import * as T from './vendor/three.js';
import { bell, signedPower, spline, sculpt, bindCloth } from './drapery.js';

// Dress a joint before batching it. Curved fabric has authored UV coordinates.
// Hide and leather are projected in local space and move with the body part.
const coats=new Map();
for(const key of [0xbe8650,0xcf995f,0xa37047,0xb98558,0xd7a476,0xb17d4f,0x785032])coats.set(key,0);
for(const key of [0x643e28,0x98623d,0x785037,0xa4774e,0x4f3b31,0x99704e])coats.set(key,2);
const source=new T.Color();

// Coordinates are on the rider's albedo chart. The orbit, lid margins,
// nostrils and beard are in relief, including when seen in profile.
function eyeLine(p) {
  const t=(p-.151)/.077;
  const aperture=Math.max(0,1-t*t);
  const arch=aperture**.738;
  const line=.407+.0017*arch*t;
  return [line-.0315*arch,line+.0175*arch,.407+.0087*arch];
}
function portrait(k,v) {
  const p=Math.abs(k),a=k*(2.56+4.5*k*k),jaw=smoothstep(v,.59,1);
  const eye=bell(p,.15,.084);
  const [top,bottom]=eyeLine(p);
  const brow=.0066*eye*bell(v,.337+.014*(p-.16)/.09,.038)
    +.0028*bell(k,0,.046)*bell(v,.345,.055);
  const orbit=-.012*eye*bell(v,.395,.06)+.0082*eye*bell(v,.404,.036);
  const lid=eye*(.0035*bell(v,top-.003,.012)+.0027*bell(v,bottom+.004,.011)
    -.0017*bell(v,top-.024,.012)+.0012*bell(v,.456,.021));
  const bridge=.0182*bell(k,0,.042+.013*bell(v,.544,.073))*bell(v,.49,.126);
  const tip=.017*bell(k,0,.047)*bell(v,.573,.044)
    +.0058*bell(k,0,.0172)*bell(v,.615,.022);
  const nose=.0125*bell(p,.066,.033)*bell(v,.593,.031)
    -.006*bell(p,.052,.017)*bell(v,.608,.0104)
    -.0024*bell(p,.097,.012)*bell(v,.6,.031);
  const cheeks=.0104*bell(p,.233,.108)*bell(v,.483,.093)
    -.0048*bell(p,.271,.089)*bell(v,.64,.082);
  const smile=-.0018*bell(p,.122+(v-.66)*.43,.017)*bell(v,.656,.075);
  const mouth=.0064*bell(k,0,.171)*bell(v,.697,.085)
    +.0024*bell(p,.032,.014)*bell(v,.651,.034);
  const gap=.733+.0033*sin(12*k)-.005*bell(p,.117,.018);
  const lips=.0058*bell(k,0,.128)*(bell(v,gap-.022,.023)+bell(v,gap+.026,.027)
    -.53*bell(v,gap,.0095))-.0029*bell(p,.123,.024)*bell(v,gap,.022);
  const chin=.0116*bell(k,0,.166)*bell(v,.89,.09)-.003*bell(k,0,.092)*bell(v,.81,.023);
  const jawline=.006*bell(p,.31,.09)*bell(v,.798,.135);
  const beard=.004*bell(v,.92-.18*p,.112);
  const ear=bell(p,.461,.042)*bell(v,.47,.144);
  const widthAt=.088-.006*bell(v,0,.2)-.007*jaw-.026*smoothstep(v,.866,1)
    +.002*bell(v,.5,.073)+jawline;
  const x=(widthAt+beard)*sin(a)+Math.sign(k)*.012*ear;
  const y=.214-.212*v+(.049*jaw+.004)*smoothstep(p,.14,.49)-.002*eye*bell(v,.44,.037)
    -.022*(1-smoothstep(v,0,.185))-beard;
  const z=-cos(a)*(.098-.008*jaw+beard)-.012*jaw+.043*smoothstep(v,.917,1)-
    (brow+lid+orbit+bridge+tip+nose+cheeks+smile+mouth+lips+chin);
  return [x,y,z];
}

// The eyelid rows slide over the same sphere. Their texture compresses to
// the dark lash line at full closure. No additional material or draw call.
function bindEyelids(head,mesh,rows) {
  const attr=mesh.geometry.attributes.position;
  const first=rows[0],last=rows[rows.length-7]+3;
  attr.setUsage(T.DynamicDrawUsage);
  let previous=0;
  head.userData.blink=(time,reduced)=>{
    const t=(time+5.03)%11.81;
    const age=t-(t<3.65?0:t<3.95?3.65:t<8.32?3.95:8.32);
    const amount=reduced||!mesh.visible?0:
      smoothstep(age,0,.072)*(1-smoothstep(age,.083,.193));
    if(amount===previous)return;
    previous=amount;
    for(let i=0;i<rows.length;i+=7){
      const n=rows[i];
      attr.array[n]=rows[i+1]+rows[i+4]*amount;
      attr.array[n+1]=rows[i+2]+rows[i+5]*amount;
      attr.array[n+2]=rows[i+3]+rows[i+6]*amount;
    }
    attr.clearUpdateRanges();
    attr.addUpdateRange(first,last-first);
    attr.needsUpdate=true;
  };
}

export function modelFace(head,materials) {
  const map=materials.maps?.traveller;
  if(!map)return;
  const width=100,height=80;
  const points=[],uv=[],faces=[],tone=[],rows=[];
  function vertex(x,y,z,u,v,shade,warm=0) {
    points.push(x,y,z);
    uv.push(.006+.988*u,.995-.99*v);
    tone.push(shade*(1+.52*warm),shade*(1-.15*warm),shade*(1-.36*warm));
    return points.length/3-1;
  }
  for(let j=0;j<=height+4;j++) {
    for(let i=0;i<=width;i++){
      const u=i/width,k=u-.5,p=Math.abs(k);
      let v=Math.min(1,j/height),shut=v;
      if(p>.066&&p<.236&&j>26&&j<38){
        const [upper,lower,line]=eyeLine(p);
        const row=(a,b)=>j<30?lerp(.325,a,(j-26)*.25):
          j<=34?lerp(a,b,(j-30)*.25):lerp(b,.475,(j-34)*.25);
        // Fade the extra lid rows out at each corner of the eye. At the
        // bridge of the nose the chart stays regular even during a blink.
        const weight=smoothstep(Math.min(p-.074,.228-p),-.008,.012);
        v=lerp(v,row(upper,lower),weight);
        shut=lerp(v,row(line,line),.968*weight);
      }
      const pt=portrait(k,v);
      const shade=1.085-.34*(1-smoothstep(v,.176,.359))-.32*smoothstep(v,.91,1)
        -.18*smoothstep(p,.36,.49)-.115*bell(p,.145,.091)*bell(v,.365,.023)
        -.098*bell(p,.068,.045)*bell(v,.619,.029);
      const warm=.077*bell(p,.209,.101)*bell(v,.511,.078)+.044*bell(p,.074,.067)*bell(v,.592,.056);
      if(j>height) {
        // Turn the underside of the beard inward, behind the collar.
        const t=(j-height)*.25;
        pt[0]*=1-.11*t;
        pt[1]+=(.021+.004*cos(k*4))*t*t-.0012*sin(PI*t);
        pt[2]=lerp(pt[2],.018,t);
      }
      if(shut!==v) {
        const q=portrait(k,shut);
        rows.push(points.length,...pt,q[0]-pt[0],q[1]-pt[1],q[2]-pt[2]);
      }
      const n=vertex(...pt,u,v,shade,warm);
      if(i&&j)faces.push(n-width-2,n-width-1,n,n-width-2,n,n-1);
    }
  }
  // Grow short tapered locks along the jaw and under the chin. Follow the
  // surface as it turns, so the beard has a broken edge from the side too.
  const phase=i=>i-Math.floor(i);
  for(let i=0;i<885;i++){
    const s=i%2?1:-1;
    const p=.374*phase(i*.618034);
    const low=.874-.266*(p/.374)**1.86+.01*sin(28*p);
    const v=lerp(low,.992-.058*smoothstep(p,.25,.374),phase(i*.41421356));
    const [x,y,z]=portrait(p*s,v);
    const a=s*p*(2.56+4.5*p*p);
    const w=.00052+.0008*phase(i*.3769);
    const l=.002+.0041*phase(i*.23617);
    const tu=.414+.172*phase(i*.1733),tv=.911+.069*phase(i*.48327);
    const h=.71+.42*phase(i*.75487);
    const start=vertex(x-w*cos(a),y,z-w*sin(a),tu,tv,h);
    vertex(x+w*cos(a),y,z+w*sin(a),tu+.003,tv,h);
    vertex(x+.0021*sin(a)-s*l*.31,y-l,z-.0029*cos(a)+.002*bell(v,.99,.05),tu+.002,tv+.012,h*1.3);
    faces.push(start,start+1,start+2);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(tone,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({map,vertexColors:true,roughness:.71,side:T.DoubleSide}));
  mesh.name='Traveller · portrait';
  mesh.receiveShadow=true;
  bindEyelids(head,mesh,rows);
  head.add(mesh);
  return mesh;
}

const {sin,cos,PI}=Math;
const {smoothstep,lerp}=T.MathUtils;
const tau=PI*2;
const ivory=0xfffdf5,red=0xb32427,cordBlack=0x241e1e;
const grain=[2,3,2,.63];

export function crown(b) {
  // The cotton is folded back under the double agal. A slightly off-centre
  // pleat and shallow ridges break the highlight across the top of the head.
  b.patch(64,22,(u,v)=>{
    const a=tau*u,r=sin(v*1.677);
    const tuck=bell(sin(2*a+.23+r*.24),0,.253);
    const crease=.0035*sin(5*a+v*3)+.0023*cos(8*a-v*2)-.0043*tuck;
    return [(.108+crease)*sin(a)*r+.0031*(1-r),
      .185+.058*cos(1.677*v)+(.005*cos(a)+crease-.003*tuck)*r,
      (.121+crease)*cos(a)*r,1-.28*smoothstep(v,.807,1)-.19*tuck*r];
  },red,[1,1,1,.857,(_u,_v,p)=>[p[0]*5.04+.52,p[2]*4.86+.56]],true);
  const visor=(u,v)=>{
    const a=(u-.5)*2.31;
    const flare=bell(a,-.057,.34);
    const lift=.002*cos(7*a)-.0015*cos(13*a)+.0023*a;
    const r=.113+.005*v+.009*v*flare-.009*smoothstep(Math.abs(a),.75,1.12)
      +.0026*sin(PI*v)*sin(9*a);
    return [r*sin(a),.179-.0235*v+v*(.007*flare-.017*a*a+lift),
      -r*cos(a)-.003,.51+.47*v-.13*bell(v,.74,.104)];
  };
  b.patch(56,10,visor,red,[1,2.49,.37,.91]);
  b.patch(56,5,(u,v)=>{
    const p=visor(u,1),angle=(u-.5)*2.31;
    p[0]-=.019*sin(angle)*v;
    p[1]+=.0021*v-.0035*sin(v*PI);
    p[2]+=.019*cos(angle)*v;
    p[3]=.88-.57*v;
    return p;
  },0xf3d5b9);
  b.cord(t=>visor(t,1),.00154,0xeec9b1,56,5);
  for(let roll=0;roll<2;roll++){
    b.patch(12,180,(u,v)=>{
      const a=tau*v,c=tau*u;
      const twist=cos(63*a+2*c);
      const radius=.00805+.00052*twist+.00021*cos(11*a);
      const width=.111+.0019*cos(5*a)+.002*(1-roll)+radius*cos(c);
      const contact=sin(c)*(roll?-1:1);
      return [sin(a)*width,.177+roll*.0154+.005*cos(a)+.0014*sin(2*a)+radius*sin(c),
        cos(a)*(width+.012)-.001,.98+.21*twist-.44*smoothstep(contact,.43,.85)];
    },cordBlack,null,true);
  }
  // The short piece of wool binding at the nape holds the two coils.
  b.patch(16,24,(u,v)=>{
    const a=tau*u;
    const r=.0097+.00051*cos(16*PI*v);
    return [(.5-v)*.017,.189+1.69*r*signedPower(sin(a),.63),
      .1235+r*signedPower(cos(a),.63),.94+.19*cos(16*PI*v)];
  },0x332a28,null,true);
}

// Drape the folded square over the shoulders first. Let the bias-cut point
// hang from this line independently of the man's head movement.
const shoulderLine=.46;
const fall=v=>Math.max(0,(v-shoulderLine)/(1-shoulderLine));
function drape(u,v) {
  const s=u*2-1,h=Math.min(1,v/shoulderLine),t=fall(v);
  const start=s*(2.28-.79*h),release=smoothstep(h,.58,1);
  const diagonal=s+.13*sin(v*5+s)+.08*h;
  const folds=.68*sin(diagonal*11+2*v)+.31*sin(s*19-4*v)+.22*cos(31*s+3*v);
  const pleat=bell(diagonal,.41,.106)-.86*bell(diagonal,.57,.069)
    +.73*bell(diagonal,-.443,.17)-.61*bell(diagonal,-.277,.105);
  const ridge=(.002+.006*h)*folds+.009*pleat*h;
  const width=.106+.033*h+.082*release+ridge;
  const shoulder=sin(start)*width;
  const x=lerp(shoulder,.015+.002*s,t)+(.005*s-.012)*sin(PI*t);
  const drop=.0055*cos(s*7+v*4)+.004*sin(13*s-5*v)-.012*s;
  const y=lerp(.787-h*(.232+.042*s*s)+drop*h,.231+.003*s,t)
    -.012*sin(PI*t)*bell(s,-.33,.5);
  const upper=(.116+h*.043+ridge)*cos(start)-.011+h*.023;
  const z0=lerp(upper,.166-.088*(shoulder/.224)**2+ridge,release);
  const z=lerp(z0,.161+.003*s+.004*folds,t)
    +(.006+.034*s*s+.008*pleat)*sin(t*PI);
  const shade=1+.094*folds+.11*pleat-.37*bell(h,.074,.062)
    -.112*bell(h,.72,.11)-.135*bell(Math.abs(s),.798,.048);
  return [x,y,z,shade];
}

export function shemagh(torso,head,materials) {
  const cloth=sculpt(torso,materials,'Shemagh · bias cut',0,0,0,b=>{
    b.patch(75,61,drape,red,[1,1,1,.827,
      (u,v)=>[.5+.928*(u-.5)*(1-.986*fall(v)),1.126*v]]);
    for(const side of [0,1]){
      const sign=side?1:-1;
      const panel=(d,t)=>drape(side?1-d:d,t);
      // Roll the cut edge under at the temples. It opens out into a
      // broader, softer fold just above each shoulder.
      const edge=(u,v)=>{
        const t=.033+.423*v;
        const p=panel((.042+.032*v*v)*u,t);
        const turn=sin(PI*u),weight=smoothstep(v,0,.126);
        p[0]+=sign*(.002+.005*turn+.0032*v*v)*weight;
        p[1]-=.009*turn*bell(v,.84,.11);
        p[2]-=(.005+.004*turn)*(1-1.22*v);
        p[3]*=.82+.22*turn;
        return p;
      };
      b.patch(8,34,edge,red,[1,.105,.65,.865]);
      b.cord(t=>edge(.09,t),.0014,0xf3ded1,34,4);
      b.cord(t=>edge(.84,t),.0011,0xae3433,34,4);
      // Keep the woven stripe a constant width in metres as the cloth
      // narrows. Adjacent coloured strips share edges without coplanar
      // layers, so the V stays legible at the normal riding distance.
      const border=(u,v)=>{
        const t=.427+v*.573;
        const inset=(.002+.121*u)/Math.max(.256,1-fall(t));
        const p=panel(inset,t);
        p[0]+=sign*.0021*(1-smoothstep(v,.02,.24));
        p[2]+=.0035+.0021*sin(u*PI)+.0014*cos(v*18+u*2);
        p[3]*=.88+.14*sin(u*PI);
        return p;
      };
      for(const [a,z,c,amount] of [
        [0,.091,0xeacdbd,0],[.091,.244,0xb62d2d,.16],[.244,.351,0xffe6d4,0],
        [.351,.783,0xb22632,.21],[.783,.899,0xffe4cf,0],[.899,1,0x92202a,.16]
      ]) {
        b.patch(a===.351?5:2,37,(u,v)=>border(lerp(a,z,u),v),
          c,amount?[1,.069,.78,amount]:null);
      }
      b.cord(t=>border(.066,t),.00119,0xf9e3d0,37,4);
      b.cord(t=>border(.937,t),.00103,0xa42c2e,37,4);
      for(let i=0;i<27;i++){
        const p=border(.023,.142+i*.031);
        b.cord(q=>[p[0]+sign*(.003+.002*sin(16*i))*q,p[1]-(.006+.003*cos(i*11))*q,p[2]+.002*q],
          q=>.00093-.00076*q,i%3?0xa8262c:0xefe5d8,2,3);
      }
      // Tie the threads at the point instead of leaving a rigid flat end.
      const p=border(.25,.971);
      for(let k=0;k<8;k++){
        b.cord(t=>[p[0]+sign*(.008*t+.001*k+.0015*sin(k*15+t*6)),
          p[1]-(.034+.008*cos(k*7))*t,p[2]+.002*sin(k)+.006*t*t],
          t=>.0018-.00138*t,k%4?0xa4262f:0xf4dcc7,5,4);
      }
    }
  });
  bindCloth(cloth,head,(_x,y)=>smoothstep(y,.558,.73));
  const tip=new T.Object3D();
  tip.position.set(.013,.378,.152);
  cloth.userData.tip=tip;
  bindCloth(cloth,tip,(_x,y)=>1-smoothstep(y,.227,.383));
  return cloth;
}

// The thobe is cut around a high band collar. The front overlap and its
// stitching lie on exactly the same folds as the chest.
function shirt(a,v) {
  const x=sin(a),z=cos(a);
  const shoulder=smoothstep(v,.834,.99),waist=bell(v,.46,.21);
  const hem=1-smoothstep(v,.05,.235);
  const rx=.209+.036*hem-.032*waist+.021*bell(v,.812,.119)-.132*shoulder;
  const rz=.135+.019*hem-.016*waist-.053*shoulder;
  const y=-.128+.695*v+.009*hem*sin(a*7)-.012*shoulder*x*x;
  const twist=a+.078*sin(6*v-2*a)+.044*sin(5*v+2*a);
  const ridge=.0056*sin(8*twist+3*v)+.0037*sin(13*twist-4*v)+.0023*cos(6*a+8*v);
  // Creases radiate toward the strap under tension. The cloth below them
  // bunches up along a shallow diagonal across the lower back and hip.
  const diagonal=rx*x+.836*y-.273;
  const strap=bell(diagonal,0,.021);
  const pull=v+.074*sin(2*a-2*v)+.055*x;
  const gather=(.0081*sin(33*pull+3*z)+.0035*cos(56*pull))*bell(v,.311,.173)
    *(.31+.69*x*x);
  const tuck=v-.065*x-.039*sin(3*a+2*v);
  const seat=(.0074*bell(tuck,.286,.039)-.0041*bell(tuck,.333,.028)
    +.0039*bell(tuck,.399,.026))*Math.max(0,z);
  const darts=.0061*bell(v+.18*Math.abs(x),.884,.036)-.0038*bell(v+.18*Math.abs(x),.921,.021);
  const shoulderBlade=.0081*bell(Math.abs(x),.5,.32)*bell(v,.715,.152)*Math.max(0,z);
  const fold=(ridge+gather+seat+darts-.0048*strap)*(1-shoulder)*(.69+.31*Math.abs(x))+shoulderBlade;
  // The edge of the shemagh casts a soft contact shadow down the shoulder
  // blades. Keep a small, darker patch where the bag rests against the hip.
  const back=smoothstep(z,.15,.8);
  const overlap=smoothstep(y-1.23*Math.abs(x*rx-.015),.159,.24);
  const shadow=back*overlap*(.34+.16*bell(v,.666,.161));
  const bag=.22*bell(x*rx,.185,.056)*bell(y,.076,.092)*smoothstep(z,.12,.87);
  const shade=1.012+Math.min(0,fold)*15-.21*bell(v,.95,.062)-.22*hem-.12*x*x
    -shadow-.19*strap-bag;
  return [x*(rx+fold),y,z*(rz+fold)-.011*shoulder,Math.max(.31,shade)];
}

export function thobe(b) {
  b.patch(74,62,(u,v)=>shirt(u*tau,v),ivory,null,true);
  for(const side of [-1,1]){
    // A single panel drapes over the hip and into the gathered skirt.
    // Its pleats widen below the waist, then tuck back onto the seat.
    const gusset=(u,v)=>{
      const a=side*(.47+u*1.87+.076*v);
      const line=.339-.267*v+.022*cos(4*u+.4*side)-.072*sin(PI*u)*v;
      const q=shirt(a,line);
      const crease=.0076*sin(11.7*u+3*v+side)+.003*cos(26*u-6*v);
      const fill=sin(PI*u)*sin(PI*v)*(.018+crease+.018*v);
      q[0]+=sin(a)*fill;
      q[2]+=cos(a)*(fill+.021*bell(u,.196,.14)*sin(PI*v)*sin(PI*u));
      q[3]*=.93+15*crease-.11*bell(v,.82,.11);
      return q;
    };
    b.patch(26,16,gusset,0xf6f2eb);
    // A fine pressed seam slips under the sleeve at the armhole.
    b.cord(t=>{
      const angle=side*(1.408+.148*t);
      const p=shirt(angle,.305+t*.445);
      p[0]+=.0013*side;
      return p;
    },.0012,0xd5cabb,28,5);
  }

  // Keep the base of the neck under the collar as the head turns. Leave
  // a small shadow under the jaw and close the inside return of the band.
  b.loft([[.676,.056,.061,0,.001,.54],[.649,.067,.066,0,.002,.69],
    [.612,.067,.066,0,-.003,.82],[.581,.071,.068,0,-.004,.63],
    [.556,.073,.069,0,-.005,.48]],32,0xa46b4e);
  const band=(u,v)=>{
    const a=.019+u*(tau-.033),r=.078+.013*(1-v)+.0018*sin(a*3+v);
    return [r*sin(a),.545+.05*v-.009*cos(a),-.009-r*cos(a),.98-.24*v*v-.13*(1-v)**6];
  };
  b.patch(48,7,band,ivory);
  b.patch(48,4,(u,v)=>{
    const p=band(u,1);
    return [p[0]*(1-.37*v),p[1]-.002*v-.005*v*v,p[2]*(1-.37*v),.94-.65*v];
  },0xded0bd);
  b.patch(3,6,(u,v)=>{
    const p=band(.001,v);p[0]=.012*(u-.5);p[2]+=.0018;return p;
  },ivory);
  b.cord(t=>band(t,1),.0016,0xdfd6c5,48,5);
  // The breast pocket sits on the opposite side from the bag strap.
  const pocket=(u,v)=>{
    const angle=PI-(.21+.596*u);
    const p=shirt(angle,.58+.177*v-.012*(1-v)*sin(PI*u));
    const ease=.0022+.0032*sin(PI*u)*sin(v*2.31);
    p[0]+=sin(angle)*ease;
    p[2]+=cos(angle)*ease;
    p[3]*=.97+.02*v;
    return p;
  };
  b.patch(12,11,pocket,0xf7f5ed);
  b.cord(t=>pocket(t,1),.00129,0xe5dcc9,12,4);
  for(const edge of [0,1])b.cord(t=>pocket(edge,t),.00075,0xd9d2c6,11,4);
  const fold=(u,v)=>{
    const p=shirt(PI+(u-.5)*.149,.598+.366*v);
    p[2]-=.002+.0014*sin(PI*u);
    return p;
  };
  b.patch(6,32,fold,0xf2efe6);
  for(const u of [0,1])b.cord(t=>fold(u,t),.00082,0xd8cfbf,28,4);
  for(const v of [.24,.54,.84]){
    const p=fold(.48,v);
    b.oval([p[0],p[1],p[2]-.002],[.0047,.0047,.002],0xd5cab7,null,8,4);
  }
}

// Finish the bare grip in the same draw as the hand. In this joint's
// frame -Y runs from wrist to fingertips and -Z points to the thumb.
// The glove can cover the entire hand without changing its grip point.
export function finishGrip(b,side) {
  for(let j=0;j<b.occlusion.length;j++) {
    const k=j*3;
    const x=b.points[k]*side,y=b.points[k+1],z=b.points[k+2];
    const digit=(z+.054)/.0195;
    const nearest=Math.max(0,Math.min(3,Math.round(digit)));
    const ridge=bell(digit,nearest,.289);
    const outside=smoothstep(x,.002,.021);
    const back=outside*bell(y,-.217,.032);
    const knuckle=bell(y,-.232+.0016*nearest,.013);
    const crease=bell(y,-.243+.0012*nearest,.0031);
    b.points[k]+=side*outside*((.0017+.0011*knuckle)*ridge*back-.0009*crease);
    b.points[k+1]-=.0017*outside*ridge*knuckle;
    const shade=.23*bell(y,-.172,.011)+.11*crease+
      (1-ridge)*smoothstep(-y,.206,.239)*.173+.084*smoothstep(z,-.031,.003);
    b.occlusion[j]*=1-shade+ridge*knuckle*.14;
  }
  for(let i=0;i<4;i++){
    const z=-.054+i*.0195;
    const top=-.256+.0032*Math.abs(i-1.23)**2;
    // The last phalanges turn in toward the palm. Let light fall on the
    // nail on the inner face, with its base just under the skin fold.
    const nail=(u,v)=>{
      const r=(u-.5)*2;
      const edge=.0076-.00037*i;
      return [-side*(.019+edge*(1-.3*r*r)-.0018*v*v),
        top+.0144+.0101*v-.0016*v*r*r,z-.001+.0052*r,
        .83+.12*v-.16*r*r];
    };
    b.patch(6,4,nail,0xc88e70);
  }
  // Only the layered return is exposed beneath the buttoned sleeve.
  const cuff=(u,v)=>{
    const a=tau*u;
    const r=.0388-.0048*v+.0016*sin(PI*v)+.00088*cos(4*a);
    return [sin(a)*r,-.164-.0117*v+.0017*cos(a+.31*side),
      -.022+cos(a)*(r+.0014),1-.18*v-.13*bell(v,.22,.141)];
  };
  b.patch(32,5,cuff,0xf8f6ed,null,true);
  b.patch(32,3,(u,v)=>{
    const p=cuff(u,1),r=.012*v;
    return [p[0]-sin(tau*u)*r,p[1]+.0031*v,p[2]-cos(tau*u)*r,.825-.52*v];
  },0xdad0bd,null,true);
  b.cord(t=>cuff(t,.737),.00061,0xcbbeaa,32,4);
}

// Narrow, burnished leather binding over both shoulders of the bag. Stitches
// wrap round a rounded gusset and follow the weight in the bottom corners.
export function satchel(b) {
  const path=[
    [.203,.067,.125],[.214,.067,.028],[.199,.08,-.054],[.143,.159,-.102],
    [.063,.258,-.142],[-.020,.365,-.15],[-.097,.47,-.135],[-.133,.516,-.086],
    [-.14,.537,.011],[-.14,.513,.073],[-.11,.476,.104],[-.047,.403,.145],
    [.022,.299,.143],[.094,.218,.146],[.171,.133,.145],
  ];
  const strap=(u,v)=>{
    const p=spline(path,v),width=(u-.5)*.019,back=smoothstep(v,.53,.6);
    const turn=smoothstep(v,0,.21),over=bell(v,.579,.092),roll=.002*sin(PI*u);
    return [p[0]+width*turn+(1-turn)*roll,p[1]+width*(.74-.72*over)+roll*over,
      p[2]-width*(1-turn)+roll*(2*back-1)];
  };
  b.patch(6,58,strap,0x67432c,[2,.36,6,.53]);
  for(const u of [.06,.94])b.cord(t=>strap(u,t),.0012,0x986943,53,4);
  function bag(x,y,z,shade=1){
    return [.207+x*.469+z*.403,.061+y*.632-.109*x,.098+z*.512-.431*x,shade];
  }
  const shell=(u,v)=>{
    const a=tau*u,t=2*v-1;
    const r=(1-.984*t**6)**.23;
    const x=.116*signedPower(sin(a),.45)*r;
    const z=.048*signedPower(cos(a),.46)*r+.004*cos(a*4+6*v)*v;
    return bag(x,.103*t+.008*sin(a)*v,z,1-.25*bell(t,.11,.27)-.18*t*t);
  };
  b.patch(34,20,shell,0x71492c,grain,true);
  const flap=(u,v)=>{
    const x=2*u-1;
    const y=.109-.121*v+.016*x**4*v;
    const z=.057-.012*x**6-.035*Math.exp(-v*25)+.0025*cos(x*5+v);
    return bag(x*.113,y,z);
  };
  b.patch(20,13,flap,0x855936,[2,2,1,.55]);
  for(const end of [0,1]){
    b.cord(t=>flap(end,t),.0032,0x382119,14,5);
    b.cord(t=>shell(t,end?.82:.12),.0028,0x70462b,32,5);
  }
  b.cord(t=>flap(t,1),.0033,0x351e15,24,6);
  b.cord(t=>flap(t,.955),.00094,0xbb895b,24,4);
  const loop=(x,y,z,w,h)=>b.cord(t=>bag(x+w*signedPower(cos(t*tau),.43),y+h*signedPower(sin(t*tau),.43),z),
    .0028,0xc69958,18,6);
  loop(-.086,.098,.016,.02,.012);
  b.patch(4,9,(u,v)=>bag((u-.5)*.025,.022-.077*v,.065-.005*v),0x432819);
  loop(0,-.02,.066,.014,.01);
  b.oval(bag(0,.008,.067),[.004,.004,.003],0xd3aa65,null,8,5);
}

// Smooth only compatible normals at a joint. Creases and the cut edges of
// straps remain sharp. UV seams can still share a normal without sharing UVs.
export function tailor(geo,thread){
  const {normal,position,color}=geo.attributes;
  const p=position.array,n=normal.array,raw=n.slice(),uvs=new Float32Array(p.length);
  const prev=new Int32Array(p.length/3),groups=new Map();
  let last=-1,kind;
  for(let k=0;k<p.length;k+=3) {
    const x=p[k],y=p[k+1],z=p[k+2];
    const id=(Math.round(x*20000)*100003+Math.round(y*20000))*100003+Math.round(z*20000);
    prev[k/3]=groups.get(id)??-1;
    groups.set(id,k);
    if(thread?.has(k)) {
      uvs.set(thread.get(k),k);
      continue;
    }
    if(k===0||color.array[k]!==color.array[last]||color.array[k+1]!==color.array[last+1]||color.array[k+2]!==color.array[last+2]){
      last=k;
      kind=coats.get(source.fromArray(color.array,k).getHex());
    }
    if(kind===undefined)continue;
    const horizontal=x+.53*z,vertical=y-.27*z;
    uvs[k]=.25+.231*Math.sin(horizontal*(kind===0?1.64:3.46));
    uvs[k+1]=(kind===0?.75:.25)+.223*Math.sin(vertical*(kind===0?1.39:3.49));
    uvs[k+2]=kind===0?.73:.81;
  }
  for(const first of groups.values()) {
    if(prev[first/3]===-1)continue;
    for(let k=first;k>=0;k=prev[k/3]){
      const a=raw[k],b=raw[k+1],c=raw[k+2];
      let x=0,y=0,z=0;
      for(let j=first;j>=0;j=prev[j/3]){
        if(a*raw[j]+b*raw[j+1]+c*raw[j+2]<.40)continue;
        x+=raw[j];y+=raw[j+1];z+=raw[j+2];
      }
      const r=Math.sqrt(x*x+y*y+z*z)||1;
      n[k]=x/r;n[k+1]=y/r;n[k+2]=z/r;
    }
  }
  geo.setAttribute('dress',new T.BufferAttribute(uvs,3));
  geo.setAttribute('occlusion',new T.BufferAttribute(new Float32Array(position.count).fill(1),1));
}
