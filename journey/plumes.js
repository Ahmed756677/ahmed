import * as T from './vendor/three.js';

const {sin,cos,PI,abs,sqrt,max,min}=Math;
const {lerp,clamp,smoothstep}=T.MathUtils;

// Each articulated part has one indexed surface, including the small feathers.
// UVs stay inside the individual quarters of the local plumage atlas.
export function geometry(build) {
  const b={positions:[],uv:[],colors:[],indices:[],light:[]};
  build(b);
  const g=new T.BufferGeometry();
  g.setIndex(b.indices);
  g.setAttribute('position',new T.Float32BufferAttribute(b.positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
  g.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));
  g.setAttribute('vane',new T.Float32BufferAttribute(b.light,1));
  g.computeVertexNormals();
  return g;
}

export function patch(b,columns,rows,point) {
  const start=b.positions.length/3;
  for(let row=0;row<=rows;row++)for(let col=0;col<=columns;col++){
    const [x,y,z,color,u=0,v=0,tile=0,light=0]=point(col/columns,row/rows);
    b.positions.push(x,y,z);
    b.light.push(light);
    b.uv.push((tile%2)*.5+.011+u*.478,.989-Math.floor(tile/2)*.5-v*.478);
    if(typeof color==='number')b.colors.push(color,color,color);
    else b.colors.push(...color);
    if(row && col){
      const d=start+row*(columns+1)+col;
      b.indices.push(d-columns-2,d-columns-1,d,d-columns-2,d,d-1);
    }
  }
}

// Smooth profiles use the actual distances between sections. This lets the
// leading edge turn tightly without flattening the much longer trailing edge.
export function section(rows,x) {
  let i=1;
  while(i<rows.length-1 && x>rows[i][0])i++;
  const a=rows[i-1],b=rows[i],before=rows[max(0,i-2)],after=rows[min(rows.length-1,i+1)];
  const span=b[0]-a[0],t=clamp((x-a[0])/span,0,1),s=1-t;
  const out=[x];
  for(let k=1;k<a.length;k++){
    const m=(b[k]-before[k])/(b[0]-before[0]),n=(after[k]-a[k])/(after[0]-a[0]);
    out.push(lerp(a[k],b[k],t*t*(3-2*t))+t*s*span*(s*m-t*n));
  }
  return out;
}

// Narrow outer webs overlap broader inner webs. The shafts run down the
// centre of the atlas tiles, while the free ends cup and separate in the air.
export function feather(b,side,from,to,width,kind,order) {
  const tail=kind==='tail', primary=kind==='primary';
  const dx=to[0]-from[0],dz=to[2]-from[2],len=Math.hypot(dx,dz);
  const nx=-dz/len,nz=dx/len;
  const phase=order*2.37+.41*side;
  const hue=(tail?.79:primary?1.39:.46)*(1+.11*cos(phase));
  patch(b,6,tail?16:13,(u,v)=>{
    const w=2*u-1;
    const t=v-(primary?.083:.047)*w*w*v**7;
    const arch=sin(t*PI);
    const vane=w*(w<0?(primary?.69:.88):1);
    const tip=primary?1-.38*v*v-.46*v**9:1-.082*v*v-.29*v**11;
    const bell=(.22+.78*sqrt(min(1,v*3.8)))*tip;
    const nick=1-.07*(.5+.5*sin(phase*3+v*55+u*12))**6;
    const lateral=width*vane*bell*nick+arch*len*((primary?.044:.019)+.014*cos(phase));
    const x=from[0]+dx*t+nx*lateral,z=from[2]+dz*t+nz*lateral;
    const y=lerp(from[1],to[1],t)+arch*(tail?.035:.061)
      +width*bell*(.084*vane-.21*vane*vane)+.013*v*v*sin(phase);
    const edge=smoothstep(v,.85,.995)+.46*abs(w)**6;
    const tone=(.56+.27*t+.16*arch+.16*(1-abs(w))+.48*edge)*hue;
    return [x*side,y,z,[tone,tone*1.025,tone*(primary?1.19:1.09)],
      u,.045+.021*sin(phase)+t*.915,primary?0:1,
      (.16+.84*v*v)*(.25+.75*edge)*(primary?.94:.72)];
  });
}

// These coordinates follow the curve of a single rounded covert on the atlas.
// Their small variations keep a row from reading as a repeated stamped pattern.
function covert(b,side,skin,x,z,dx,dz,width,layer,above,seed) {
  const angle=seed*2.391+side*.38;
  const normal=above?1:-1;
  const tint=(above?1.04:.81)*(1+.135*cos(angle));
  patch(b,4,6,(u,t)=>{
    const w=u*2-1,arch=sin(t*PI);
    const vane=width*w*(.34+.65*sqrt(arch)+.17*t-.23*t**7);
    const span=x+dx*t-vane+.007*sin(angle)*arch;
    const chord=z+dz*(t-.075*w*w*t**5)+vane*dx;
    const [y,depth]=skin(span,chord);
    const lift=(.010+.019*layer)*t+.026*arch-.017*w*w*arch;
    const tone=tint*(.60+.26*arch+.34*t+.48*t**6+.18*w*w*t);
    const uvX=above?.505+.075*w+.011*sin(angle):.51+.147*w+.23*cos(angle);
    const uvY=above?.196+.286*t+.013*cos(angle):.29+.48*t+.11*sin(angle);
    return [side*span,y+normal*lift,depth,[tone,tone*1.015,tone*1.097],uvX,uvY,above?2:3,.14*t**4];
  });
}

// The leading edge, shoulder, greater coverts and pale underwing all share
// the same airfoil. Each successive row overlaps the bases of the next.
export function wingSkin(b,side,rows,count,hand=false) {
  const x0=rows[0][0],x1=rows.at(-1)[0],span=x1-x0;
  for(const above of [true,false]){
    const skin=(x,v)=>{
      const [,y,lead,rear,depth]=section(rows,x);
      const arch=sin(PI*clamp(v,0,1)**.78);
      const height=y+(above?1:-.72)*depth*arch-.071*max(0,v-1);
      return [height,lerp(lead,rear,v)];
    };
    patch(b,16,10,(u,v)=>{
      const x=lerp(x0,x1,u),[y,z]=skin(x,v);
      const tone=(above?.85:.73)*(.92+.24*v);
      return [side*x,y,z,[tone,tone*1.02,tone*1.09],u,v,above?2:3];
    });
    for(let layer=0;layer<(above?3:2);layer++){
      const n=count+layer;
      for(let k=0;k<n;k++){
        const seed=k+layer*16, t=(k+.41+.19*(layer%2))/n;
        const x=x0+t*span;
        const z=[.53,.27,.055][layer]+.028*cos(seed*2.6);
        const dx=(hand?.24+.19*t:.058+.105*t)*(1-.24*layer);
        const dz=(hand?.63-.14*t:.62)-.085*layer+.042*sin(seed*2.75);
        covert(b,side,skin,x,z,dx,dz,.91*span/n,layer+1,above,seed);
      }
    }
    if(hand && above)for(let k=0;k<3;k++){
      covert(b,side,skin,-.08+k*.078,.026,.34+.068*k,.29+.026*k,.081,3,true,41+k);
    }
  }
}

// A single loft runs from the cere through the neck, keel and rump. The face
// turns with a short, weighted neck instead of rotating against a collar seam.
const sections=[
  [-1.449,.008,-.231,-.213],[-1.412,.124,-.298,-.115],[-1.349,.211,-.350,-.019],
  [-1.256,.274,-.404,.067],[-1.148,.316,-.514,.127],[-1.038,.352,-.654,.143],
  [-.883,.400,-.797,.113],[-.650,.477,-.903,.067],[-.423,.515,-.935,.030],
  [-.141,.503,-.897,-.006],[.205,.445,-.790,-.052],[.580,.364,-.659,-.112],
  [.904,.267,-.515,-.177],[1.183,.133,-.425,-.254],[1.308,.014,-.367,-.315],
];
function surface(z,a,pad=0){
  const [,w,b,t]=section(sections,z);
  return [sin(a)*(w+pad),(b+t)*.5+cos(a)*((t-b)*.5+pad),z];
}

// The dark hood runs down into the malar stripe. A pale cheek reappears
// behind it, with flecks grading into slate on the nape and along the flank.
function markings(y,z,a,shade) {
  const streak=.011*sin(113*y+47*z)+.009*sin(57*y-38*z+sin(a*14));
  const side=abs(sin(a));
  const stripe=abs(z+1.235+.38*(y+.14)+streak);
  const malar=(1-smoothstep(stripe,.041,.122))*smoothstep(y,-.457,-.262);
  const mask=(1-smoothstep(z,-1.26,-1.085))*smoothstep(y,-.306,-.187);
  const hood=smoothstep(y+streak+.13*smoothstep(z,-1.06,-.54),-.117,-.039);
  const mantle=smoothstep(z,-.95,-.46)*smoothstep(cos(a)+streak*2,-.11,.39);
  const dark=max(hood,mantle,max(malar,mask)*smoothstep(side,.24,.68));
  const cheek=smoothstep(z,-1.15,-.74)*smoothstep(y,-.48,-.18);
  const fleck=cheek*(.5+.5*sin(103*a+19*z))**6;
  const light=(1-.45*fleck)*(.85+.13*smoothstep(y,-.85,-.43));
  const tint=.028+.085*smoothstep(z,-1.05,-.57)+.014*sin(a*79+22*z);
  return [lerp(light,tint,dark)*shade,lerp(light*1.006,tint*1.39,dark)*shade,
    lerp(light*1.056,tint*2.15,dark)*shade];
}

export function mantle(b) {
  for(const side of [-1,1]){
    patch(b,36,60,(u,v)=>{
      const z=lerp(sections[0][0],sections.at(-1)[0],v**1.48);
      const a=side*u*PI,p=surface(z,a);
      const color=markings(p[1],z,a,.93+.091*sin(73*a+34*z));
      return [...p,color,u,v,3];
    });
    // Fine contour feathers fan away from the eyes and the throat. They
    // inherit the pigment at the root, breaking up the edges of the mask.
    for(let j=0;j<10;j++)for(let k=0;k<21;k++){
      const seed=k*3.74+j*1.83+side*.4;
      const z=-1.329+.062*j+.018*sin(seed);
      const a=side*(.037+.141*k+.063*(j%2)+.018*cos(seed));
      if(z< -1.127 && abs(abs(a)-1.30)<.38)continue;
      const p=surface(z,a),color=markings(p[1],z,a,.83+.25*sin(seed*3));
      patch(b,2,3,(u,t)=>{
        const w=u*2-1,v=z+t*(.142+.033*cos(seed));
        const angle=a+side*(w*.113*(1-.91*t*t)+.084*t);
        const q=surface(v,angle,-.004+t*(.015+.007*cos(seed))+.004*sin(PI*t)*(1-w*w));
        return [...q,color,.48+.26*sin(seed)+.06*w,.19+.29*t+.15*cos(seed),3];
      });
    }
    // Shoulder to rump. The rows shorten and tighten towards the tail coverts.
    for(let j=0;j<10;j++)for(let k=0;k<9;k++){
      const seed=j*6.43+k*3.71+side;
      const z=-.857+j*.193+.031*cos(seed),a=(.01+.138*k+.066*(j%2))*side;
      const length=(.336+.037*sin(seed))*(1-.24*smoothstep(z,.53,1.08));
      patch(b,4,4,(u,t)=>{
        const w=u*2-1,fluff=sin(t*PI);
        const angle=a+side*(.022*t+w*.122*(.58+.56*fluff-.42*t**5));
        const p=surface(z+length*(t-.09*w*w*t**4),angle,
          -.004+.016*t+.025*fluff-.012*w*w*fluff);
        const tone=(.81+.13*cos(seed))*(.81+.25*fluff+.37*t**4);
        return [...p,[tone,tone*1.06,tone*1.18],.505+.079*w+.019*cos(seed),.19+.29*t,2];
      });
    }
  }
}

// The feathering continues past the hock in overlapping wisps, then ends
// above the exposed scales. This entire section moves with the leg.
export function breeches(b,side) {
  const rows=[[0,.038,.032,-.03],[.116,.127,.155,.02],[.242,.163,.189,.088],
    [.353,.143,.164,.135],[.417,.096,.129,.156],[.469,.043,.071,.176]];
  const leg=(a,t,pad=0)=>{
    const [h,w,d,z]=section(rows,t*.469);
    return [side*sin(a)*(w+pad),-h,z+cos(a)*(d+pad)];
  };
  patch(b,18,10,(u,t)=>[...leg(PI*2*u,t),.88+.16*t,u,t,3]);
  for(let row=0;row<3;row++)for(let i=0;i<14;i++){
    const seed=i*3.41+row*1.47;
    patch(b,2,4,(u,t)=>{
      const a=PI*2*(i+row*.5)/14+(u-.5)*.75*(1-.87*t*t);
      const h=.29+row*.211+t*(.318+.056*sin(seed));
      const p=leg(a,h,.010+.018*t+.017*sin(PI*t));
      const tone=.85+.16*sin(seed)+.20*t;
      return [...p,tone,.51+.27*cos(seed)+.137*(u-.5),.11+.27*row+.27*t,3];
    });
  }
}
