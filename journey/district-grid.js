import { randomSeed } from './places.js';

const {abs,ceil,cos,floor,hypot,min,max,sin}=Math;
const amber=0xffb759, ivory=0xffedcb;

// Aerial buildings, streets and ground use the same east/north coordinates.
// Put the crown and both kerbs on the actual terrain triangles. Reject water
// and cut the ribbon where either bank gets too steep for a street.
function street(b,ground,x,s,ex,es,half,stone=false,major=false) {
  const length=hypot(ex-x,es-s);
  if(length<.18||half<.093)return;
  const steps=ceil(length/.94),nx=(es-s)/length,ns=(x-ex)/length;
  const width=major?5:3;
  const lateral=major?[-1,-.85,-.73,.73,.85,1]:[-1,-.78,.78,1];
  const bed=stone?.49:major?.115:.183;
  const shades=major?[.77,.79,bed,bed,.79,.77]:[.71,bed,bed,.71];
  const rise=major?.049:.035;
  let first=-1,previous;
  const rows=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps,px=x+(ex-x)*t,ps=s+(es-s)*t;
    const row=lateral.map((r,k)=>{
      const tx=px+nx*r*half,ts=ps+ns*r*half;
      return [tx,ground(tx,ts)+rise+(abs(r)>.81?.012:0),-ts,shades[k]];
    });
    rows.push(row);
    const y=ground(px,ps);
    const valid=y>.025&&row.every(q=>q[1]>rise+.034&&abs(q[1]-rise-y)<.13+half*.39);
    const broken=!valid||abs(previous-y)>.39*length/steps;
    if(first>=0&&(broken||i===steps)){
      const n=i-first-(broken?1:0);
      if(n>0)b.patch(px,-ps,width,n,stone?0xb8a287:0xa39e95,
        (u,v)=>rows[first+Math.round(n*v)][Math.round(width*u)]);
      first=-1;
    }
    if(valid&&first<0)first=i;
    previous=y;
  }
}

// Seven split fronds and a tapered trunk. These are drawn in the masonry
// batches, even on the worker path which has no atlas or canvas.
function planting(b,x,y,s,height,angle){
  const z=-s;
  const crown=[x,y+height,z];
  b.beam([x,y-.064,z],crown,.068,0x74503a,4,.045);
  for(let i=0;i<7;i++){
    const a=angle+2.4*i,dx=cos(a)*height,dz=sin(a)*height;
    const tip=[x+dx*.41,y+height*(.9+.028*i),z+dz*.41];
    const side=k=>[x+dx*.21-k*dz*.077,y+height*1.11,z+dz*.21+k*dx*.077];
    b.tri(crown,side(-1),tip,i%2?0x306144:0x34663b);
    b.tri(crown,tip,side(1),i%2?0x708339:0x617839);
  }
}

// The yaw of the building may differ a little from the survey line. Sample
// the whole compound before placing a garden wall or a yard on that plot.
function forecourt(b,ground,block,rand,occupied,rural){
  const {x,s,yaw,w,d}=block;
  const c=cos(yaw),a=sin(yaw);
  const w2=w*.5+(rural?.31:.54),d2=d*.5+(rural?.34:.64);
  const rows=[];
  let low=Infinity,high=-Infinity;
  for(let j=-2;j<=2;j++){
    const row=[];
    for(let i=-2;i<=2;i++){
      const u=w2*i*.5,v=d2*j*.5;
      const tx=x+c*u-a*v,ts=s+a*u+c*v,y=ground(tx,ts);
      low=min(low,y); high=max(high,y);
      if(low<.026||high-low>.82)return;
      // A shaded apron meets the base of the walls all the way round.
      row.push([tx,y+.022,-ts,abs(i)<2&&abs(j)<2?.183:.68+.2*rand()]);
    }
    rows.push(row);
  }
  b.patch(x,-s,4,4,rural?0x928263:rand()<.36?0x898074:0xa28e76,
    (u,v)=>rows[Math.round(v*4)][Math.round(u*4)]);
  const end=rand()<.5?0:4;
  if(rand()<.61&&high-low<.38) {
    const left=rows[4][0],right=rows[4][4];
    const rise=rural?.2:.29;
    if(!occupied(left[0],-left[2],.1)&&!occupied(right[0],-right[2],.1)){
      const l=[left[0],left[1]+rise,left[2]],r=[right[0],right[1]+rise,right[2]];
      b.quad(left,right,r,l,0x976e50);
      b.quad(l,r,[r[0]+.086*a,r[1],r[2]+.086*c],
        [l[0]+.086*a,l[1],l[2]+.086*c],0xe1bd89);
    }
  }
  const [tx,y,z]=rows[1][end];
  if(!rural&&rand()<.5&&!occupied(tx,-z,.2)){
    planting(b,tx,y,-z,1.12+.62*rand(),rand()*6.28);
  }
}

// Small secondary buildings fill the space behind the waterfront. The
// public arcade faces the street. The screened upper floor faces the sea.
function souq(b,ground,x,s,dir,historic,rand) {
  const w=1.96+rand()*.43,d=1.51+rand()*.53;
  let top=-Infinity,base=Infinity;
  for(const u of [-1,0,1])for(const v of [-1,0,1]){
    const y=ground(x+d*.57*u,s+w*.57*v);
    top=max(top,y);base=min(base,y);
  }
  if(base<.055||top-base>.42)return;
  const h=historic?1.88+rand()*1.41:.91+rand()*1.84;
  const front=d*.5,t=top-base+.14;
  const shade=historic?(rand()<.5?0x395047:0x673827):0x364d66;
  b.group(x,top,-s,dir*Math.PI*.5,()=>{
    b.box(0,(h-t)*.5,0,w,h+t,d,historic?0xc8ae8f:0xa99e91);
    b.box(0,h+.048,0,w+.079,.108,d+.077,0xe3cba6);
    b.box(0,h+.109,0,w-.21,.044,d-.2,0x756152);
    b.box(-w*.19,h+.18,-d*.19,.67,.32,.53,0xa9977b);
    b.box(0,.31,front,w*.83,.58,.031,0x493b34);
    b.box(0,.64,front+.18,w,.082,.5,rand()<.5?0x97462d:0xa28a5d,0,.14);
    for(let level=1.12;level<h-.16;level+=.83){
      const span=historic?.52:w*.89;
      const n=historic?1:0;
      for(let j=-n;j<=n;j++)b.box(j*w*.31,level,front+.07,span,.412,.159,shade);
      b.box(0,level-.19,front+.117,w*.914,.059,.29,0xb79874);
    }
    b.glow(.18,.42,front+.067,.88,rand()<.74?amber:ivory);
  });
}

// Look up the same smoothed shore samples as the harbour. A gap in the bank
// stays a gap in the road, including the seaward end of each market alley.
function quay(bank,p) {
  const historic=p.id==='jeddah',dir=historic?-1:1;
  const offset=historic?12.13:6.51;
  const streetX=s=>{
    const t=(s-p.s)/1.19+24;
    if(t<0||t>48)return;
    const a=bank[floor(t)],b=bank[ceil(t)];
    if(a!==undefined&&b!==undefined)return a+(b-a)*(t-floor(t))-dir*offset;
  };
  return {streetX,offset,dir,historic};
}

function port(b,ground,p,waterfront,blocks,rand,occupied) {
  const {streetX,offset,dir,historic}=waterfront;
  const free=(x,s,r)=>!occupied(x,s,r)&&blocks.every(h=>
    abs(x-h.x)>h.w*.5+r+.36||abs(s-h.s)>h.d*.5+r+.36);
  let prev;
  for(let j=-24;j<=24;j++){
    const s=p.s+j*1.19,x=streetX(s);
    if(x===undefined||ground(x,s)<.04){prev=null;continue;}
    if(prev&&abs(x-prev.x)<1.17)
      street(b,ground,prev.x,prev.s,x,s,historic?.387:.626,historic,true);
    prev={x,s};
    if(j%2===0){
      const tx=x-dir*(historic?.62:.91),y=ground(tx,s);
      if(y>.06&&free(tx,s,.26)){
        if(j%4===0)planting(b,tx,y,s,1.52+rand()*.63,rand()*6.28);
        else b.glow(tx,y+.33,-s,.88,j%3?amber:ivory);
      }
    }
    if(j%3!==0)continue;
    // Leave the historic minaret's short lane open. Short transverse
    // paths run through the gaps between the existing waterfront houses.
    const side=s+1.785,front=streetX(side);
    if(front!==undefined){
      const end=historic&&abs(side-p.s)<=13.6?front:front+dir*(offset-1.38);
      street(b,ground,front-dir*4.45,side,end,side,.205,true);
    }
    const tx=x-dir*(historic?2.26:2.85);
    if(!free(tx,s,1.41)||abs(j)>15||abs(x-p.x)>18)continue;
    // The inner market ends at the first complete residential plots.
    if(hypot(tx-p.x,s-p.s)<18.84&&rand()>.16)souq(b,ground,tx,s,dir,historic,rand);
  }
}

// The avenue occupies the strip between the sky bridge and the eastern row
// of high-rises. Palm and lamp intervals give both carriageways a scale.
function boulevard(b,ground,p,occupied,rand) {
  for(const shift of [-.97,.97]){
    const x=p.x+1.59+shift;
    street(b,ground,x,p.s-19.5,x,p.s+19.5,.69,false,true);
  }
  for(const j of [-1,1]){
    const s=p.s+j*17.7;
    street(b,ground,p.x-14.2,s,p.x+14.2,s,.389,false,true);
  }
  for(let j=-7;j<=7;j++){
    const x=p.x+1.59,s=p.s+j*2.54,y=ground(x,s);
    if(y<.046||occupied(x,s,.22))continue;
    if(j%2)planting(b,x,y,s,1.66+rand()*.78,j);
    else b.glow(x,y+.48,-s,1.29,ivory);
  }
}

export function streetGrid(b,ground,p,blocks,bank,occupied=()=>false) {
  const id=p.id;
  const hill=id==='asir'||id==='baha'||id==='jazan';
  const dense=id==='jeddah'||id==='eastern'||id==='najd'||id==='madinah';
  const settlement=dense||id==='qassim';
  const rand=randomSeed(7901+p.x*379+p.s*97);
  const waterfront=bank?quay(bank,p):null;
  const {streetX,dir}=waterfront||{};
  const inMarket=(x,s)=>{
    if(!waterfront)return false;
    const line=streetX(s);
    return line!==undefined&&(line-x)*dir<.26;
  };
  // Preserve the walls and forecourt of the mosque, the two tower groups
  // and the landing route. Other towns with historic cores retain dirt tracks.
  const clear=(x,s)=>{
    const dx=x-p.x,ds=s-p.s;
    if(id==='madinah'&&abs(dx-9)<8.8&&abs(ds-5)<10.6)return false;
    if(id==='najd'&&dx>-14&&dx<14&&abs(ds)<16.9)return false;
    if(waterfront&&hypot(dx,ds)<18.72)return false;
    return !inMarket(x,s);
  };
  // CityBlocks uses a rotated allotment grid with independently turned
  // facades. Join only accepted plots and derive the usable lane width
  // from both rotated footprints on the two sides of the proposed road.
  const turn=.31*sin(p.s*.047),c=cos(turn),a=sin(turn);
  const step=hill?4.6:6.1;
  const position=(u,v)=>[p.x+c*u-a*v,p.s+a*u+c*v];
  const edges=new Map();
  function edge(i,j,along,free){
    const key=(i*64+j)*2+(along?1:0);
    const entry=edges.get(key);
    if(entry){
      entry.free=min(entry.free,free);
      entry.shared=true;
    }else edges.set(key,{i,j,along,free,shared:false});
  }
  for(const house of blocks){
    const {x,s,i,j,yaw,w,d}=house;
    const dc=abs(cos(yaw-turn)),da=abs(sin(yaw-turn));
    const dx=x-p.x,ds=s-p.s;
    const u=dx*c+ds*a-i*step,v=ds*c-dx*a-j*step;
    const ux=(step-w*dc-d*da)*.5-.14,vy=(step-d*dc-w*da)*.5-.14;
    edge(i,j,true,vy+v);
    edge(i,j+1,true,vy-v);
    edge(i,j,false,ux+u);
    edge(i+1,j,false,ux-u);
    if(!hill&&clear(x,s)&&!occupied(x,s,.24))
      forecourt(b,ground,house,rand,occupied,!dense);
  }
  const links=new Map();
  for(const {i,j,along,free,shared} of edges.values()){
    // Walled lanes link neighbouring plots in hamlets. On the mountains
    // the terraces and switchbacks stay dominant, with no imposed city grid.
    if((!settlement&&!shared)||(hill&&rand()<.52))continue;
    const major=dense&&(along?j:i)%3===0;
    const [x,s]=position((i-.5)*step,(j-.5)*step);
    const [ex,es]=position((i+(along?.5:-.5))*step,(j+(along?-.5:.5))*step);
    const mx=(x+ex)*.5,ms=(s+es)*.5;
    if(!clear(mx,ms)||!clear(x,s)||!clear(ex,es)){
      // The quay bends independently of the surveyed plots. Each landward
      // street meets the nearest gap between stalls, preserving the front row.
      if(waterfront&&along&&clear(x,s)!==clear(ex,es)){
        const [tx,ts]=clear(x,s)?[x,s]:[ex,es];
        const k=floor((ts-p.s)/3.57);
        const endS=p.s+3.57*(k+.5),line=streetX(endS);
        if(line===undefined)continue;
        const endX=line-dir*4.45;
        const reach=dir*(endX-tx);
        if(reach>0&&reach<19&&(!links.has(k)||reach<links.get(k).reach))
          links.set(k,{tx,ts,endX,endS,reach});
      }
      continue;
    }
    const half=min(free,major?.55:dense?.34:.212);
    if(half<.1)continue;
    street(b,ground,x,s,ex,es,half,!dense||id==='jeddah',major);
    if(major&&ground(mx,ms)>.075&&rand()<.72)
      b.glow(mx,ground(mx,ms)+.31,-ms,.76,rand()<.69?amber:ivory);
  }
  for(const {tx,ts,endX,endS} of links.values())
    street(b,ground,tx,ts,endX,endS,.273,id==='jeddah');
  if(waterfront)port(b,ground,p,waterfront,blocks,rand,occupied);
  if(id==='najd')boulevard(b,ground,p,occupied,rand);
}
