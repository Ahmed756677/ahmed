// Street-scale studies of Najdi earth construction and the coral-stone trading
// houses of the Hejaz. Each facade is drawn in its own plane, facing local +Z.
import { randomSeed } from './places.js';
import { dateFrond } from './groves.js';

const timber = '#624031';
const darkwood = '#443029';
const lime = '#f4dcaf';
const clay = ['#cf905e', '#bd7950', '#dca373', '#bf815b', '#d49868'];
const { sin, cos, PI } = Math;

// Separate streams for wear, cloth and foliage. The regional stream controls
// the positions of rocks and trees later in the journey.
function detailSeed(x,z) {
  return randomSeed((Math.round(x*2179)*631 ^ Math.round(z*739)*7919) >>> 0);
}

// Scenery.group accumulates yaw for collision boxes. Restore the original
// value exactly after extra rotations that carry only decorative geometry.
function decoration(b,x,y,z,yaw,draw) {
  const angle=b.angle;
  b.group(x,y,z,yaw,draw);
  b.angle=angle;
}

function panel(b, x, y, z, w, h, color) {
  b.quad([x-w/2,y-h/2,z], [x+w/2,y-h/2,z], [x+w/2,y+h/2,z], [x-w/2,y+h/2,z], color);
}

function triangle(b, x, y, z, halfWidth, height, color) {
  b.tri([x-halfWidth,y,z], [x+halfWidth,y,z], [x,y+height,z], color);
}

function diamond(b, x, y, z, w, h, color) {
  b.quad([x-w/2,y,z], [x,y-h/2,z], [x+w/2,y,z], [x,y+h/2,z], color);
}

// Each plaster face meets its neighbour on the same sloping arris. The
// batter, shallow hollows and damp foot carry around all four elevations.
function taperedWall(b,w,h,d,inset,color) {
  const x=w/2-inset, z=d/2-inset;
  b.quad([-x,h,z],[x,h,z],[x,h,-z],[-x,h,-z],color);
  for(let i=0;i<4;i++){
    const width=i%2?d:w, depth=i%2?w:d;
    const a=i*PI/2, phase=i+.71*w+.32*d;
    b.patch(0,0,Math.ceil(width*1.6),Math.ceil(h*1.55),color,(u,v)=>{
      const y=v*h, back=inset*v, span=(width-2*back)*(u-.5);
      const dent=sin(4*span+phase+y)*cos(1.8*y+phase)+.7*cos(3*y+span);
      const relief=.008*dent*sin(u*PI)*sin(v*PI);
      const front=depth*.5-back+relief;
      const stain=Math.max(0,1-y*.92)*(.24+.12*sin(6*span));
      return [span*cos(a)+front*sin(a),y,front*cos(a)-span*sin(a),.967+.049*dent-stain];
    });
  }
}

// Rough stepped heads have a narrower back, plastered coping and a slight
// list from settling. Open bottoms avoid drawing internal faces at every step.
function merlon(b,x,y,z,w,color,white=false) {
  const lean=.038*sin(6*x+2*y+z), height=.95+.075*cos(x*3+z*5+y);
  const nick=cos(x*8.21+z*1.9+y*.31)**8;
  const level=(wide,deep,v)=>{
    const a=wide*w*.5, j=lean*v, h=y+v*height;
    return [[x+j-a,h,z+deep],[x+j+a,h+.32*j,z+deep],
      [x+j+a*.96,h+j,z-deep],[x+j-a*.97,h+.43*j,z-deep]];
  };
  const rim=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]];
  const foot=level(1,.214,-.059), mid=level(.904,.195,.24-.041*nick);
  b.mesh([...foot,...mid],rim,color);
  const cap=level(.617,.16,.427-.119*nick);
  b.mesh([...level(.681,.179,.19-.058*nick),...cap],rim,white?'#edc999':color);
  const tip=level(.33,.131,.617-.231*nick);
  tip[0][1]-=.065*nick;
  tip[1][1]+=.011*nick;
  b.mesh([...level(.408,.153,.41-.119*nick),...tip],rim,white?lime:color);
  if(white) {
    const [a,c]=mid;
    b.quad(a,c,[c[0],c[1]-.058,c[2]+.009],[a[0],a[1]-.072,a[2]+.009],'#f3d9ae');
  }
}

// A flush run of coarse local stones supports the outer render. Sloping
// plots use a buried footing to keep downhill corners seated on rock.
function footing(b,w,d,color) {
  b.box(0,-.964,0,w-.034,2.1,d-.034,color);
}

function masonry(b,w,height,face,r,stones) {
  for(let row=0;row<3;row++){
    const y=.033+row*height, next=y+height;
    let x=-w*.5+.07;
    while(x<w*.5-.36){
      const end=Math.min(w*.5-.079,x+.37+r()*.62);
      const p=x+.016, q=end-.011, lip=.012+.047*r(), top=next-.024*r();
      const lo=face(y)+lip, hi=face(top)+lip;
      const a=[p,y+.012,lo], c=[q-.021,top,hi], d=[p+.024,top-.019,hi];
      b.quad(a,[q,y+.009,lo],c,d,stones[Math.floor(r()*stones.length)]);
      b.quad(d,c,[q-.021,top+.006,face(top)-.019],[p+.024,top-.013,face(top)-.019],stones[1]);
      x=end;
    }
  }
}

function woodDoor(b, width, height, color, painted = false) {
  b.box(0,height/2,.06,width+.24,height+.08,.16,timber);
  panel(b,0,height/2,.148,width,height,color);
  for (let k=1;k<8;k++) panel(b,width*(k/8-.5),height/2,.15,.017,height-.06,darkwood);
  for (const t of [.13,.5,.88]) {
    b.box(0,height*t,.165,width+.02,.085,.08,painted ? '#6f4935' : '#483b32');
    for (const u of [-.41,-.21,.21,.41]) panel(b,width*u,height*t,.21,.035,.035,'#d4a568');
  }
  if (painted) {
    for (const y of [.32,.7]) for (let k=0;k<5;k++) {
      const x = width*(k-2)*.175;
      diamond(b,x,height*y,.166,.2,.33,'#e9b279');
      diamond(b,x,height*y,.168,.1,.16,'#775548');
    }
  }
  b.box(width*.17,height*.47,.20,.05,.12,.08,'#daae66');
  if(!painted)return;
  // Carved cross boards carry a running lozenge and two ochre rosettes.
  for(const side of [-1,1]){
    const cx=side*width*.433;
    b.box(cx,height*.5,.207,.069,height-.063,.054,'#553426');
    for(let i=0;i<12;i++){
      const y=(i+.5)*height/12;
      diamond(b,cx,y,.237,.047,.111,i%3?'#c09858':'#b9633a');
    }
  }
  for(const v of [.125,.86]) {
    const cx=0,y=height*v;
    b.cyl(cx,y,.229,.109,.131,.038,'#c89650',10,0,PI*.5);
    for(let i=0;i<8;i++){
      const a=i*PI*.25;
      b.tri([cx+.036*sin(a-.58),y+.036*cos(a-.58),.25],
        [cx+.09*sin(a),y+.09*cos(a),.25],
        [cx+.036*sin(a+.58),y+.036*cos(a+.58),.25],i%2?'#754230':'#e0bd74');
    }
  }
  const point=u=>[width*.17+.085*sin(2*PI*u),height*.437+.086*cos(2*PI*u),.266-.014*cos(2*PI*u)];
  for(let i=0;i<11;i++)b.beam(point(i/11),point((i+1)/11),.012,'#a97c43',4);
}

// A narrow break in the plaster runs down from a ledge. Follow the battered
// wall at both ends of every segment, including the short branching cracks.
function fissure(b,x,y,face,size,r,col) {
  for(let i=0;i<7;i++){
    const w=size*(.011-.0013*i), dx=(r()-.5)*size*.16, dy=size*(.06+r()*.14);
    const z=face(y), next=face(y-dy);
    b.quad([x-w,y,z],[x+w,y,z],[x+dx+w,y-dy,next],[x+dx-w,y-dy,next],col);
    if(i===2||i===4) b.tri([x-w,y,z],[x+w,y,z],[x-dx*1.9,y-dy, next],col);
    x+=dx;
    y-=dy;
  }
}

// White juss reveals surround a deep, shaded triangular vent. The bottom
// bevel is wide enough to catch light when seen from a camel in the lane.
function vent(b,x,y,z,size,light=lime) {
  const dx=.014*sin(11*x+4.3*y), slope=.01*cos(6*x+z*13);
  const p=(u,v,t)=>[x+(u+dx*v)*size,y+(v+slope*u)*size,z+t*size];
  const a=p(-.247,0,.091), c=p(.247,0,.091), d=p(0,.422,.069);
  const i=p(-.197,.032,.012), j=p(.197,.032,.012), k=p(0,.376,.008);
  // Vary the returns instead of superimposing dark triangles. The shadowed
  // throat, underside and chipped juss arris read from oblique approaches.
  b.tri(i,j,k,'#241611');
  b.quad(a,c,j,i,'#d29d67');
  b.quad(c,d,k,j,'#59311e');
  b.quad(d,a,i,k,'#77492e');
  const l=p(-.309,-.042,.083), m=p(.312,-.042,.085), n=p(-.014,.526,.07);
  b.quad(l,m,c,a,light);
  b.quad(m,n,d,c,light);
  b.quad(n,l,a,d,light);
  const lo=p(-.327,-.053,-.021), hi=p(.336,-.053,-.021), top=p(-.009,.557,-.029);
  b.quad(lo,hi,m,l,'#8e5a37');
  b.quad(hi,top,n,m,'#c58c56');
  b.quad(top,lo,l,n,'#cc9967');
}

// A projecting lookout (tarmah) lets someone upstairs see the threshold.
// The underside is left open between load-bearing timber cheeks.
function tarmah(b,x,y,z,c) {
  decoration(b,x,y,z,0,()=>{
    for(const s of [-1,1]) {
      b.box(s*.452,-.09,.301,.143,.187,.933,darkwood);
      b.box(s*.473,.466,.297,.147,.998,.763,c);
      b.beam([s*.45,-.504,.015],[s*.45,-.12,.57],.069,timber,6);
    }
    b.box(0,.478,.656,1.067,.986,.154,c);
    b.box(0,.979,.36,1.28,.128,.952,'#e4bb86');
    b.box(0,.069,.741,1.09,.097,.072,lime);
    vent(b,0,.287,.742,1.05);
    for(let i=-1;i<=1;i++)merlon(b,i*.415,1.025,.6,.325,c,true);
  });
}

function rainSpout(b,x,y,z,length=.834) {
  const end=[x+.056,y-.087,z+length];
  b.beam([x,y,z-.072],end,.103,'#6b422a',7,.076);
  for(const s of [-1,1]) {
    b.quad([x+.093*s,y,z],[end[0]+s*.07,end[1],end[2]],
      [end[0]+s*.081,end[1]+.069,end[2]],[x+.106*s,y+.096,z],'#a4784f');
  }
}

function najdiFacade(b,w,h,inset,color,door) {
  const face=y=>-inset*y/h+.02;
  const r=detailSeed(w,h);
  const vents=Math.max(2,Math.floor((w-1)/1.65));
  const vy=h-1.24, tall=h>5.2, span=w-2*inset;
  const crown=door && h>4.1;
  for(let i=0;i<vents;i++) {
    const x=(i-(vents-1)/2)*(span-.9)/vents;
    if(door && h>5.2 && h<6.5 && Math.abs(x)<.81)continue;
    vent(b,x,vy,face(vy),.851+.142*r(),tall?'#f5e0bd':'#e7bd88');
    if(tall && door && i%2===0)for(const s of [-1,1])vent(b,x+s*.251,vy-.421,face(vy-.421),.7);
    if(i%3===0)fissure(b,x+.31,vy+.38,face,.5+r()*.61,r,'#965d40');
  }
  // Broad whitewashed upper bands are reserved for important fronts.
  // Lower houses and rear parapets use plain mud coping with exposed spouts.
  b.box(0,h-.235,face(h-.235),span,.113,.21,crown?lime:'#d49e70');
  b.box(0,h-.399,face(h-.399),span-.08,.075,.17,'#a56a45');
  b.box(0,h+.054,-inset-.121,span,.196,.397,color);
  if(crown || tall){
    const n=Math.max(3,Math.floor(span/(h>7?1.18:1.53)));
    for(let i=0;i<n;i++) {
      const px=(i-(n-1)/2)*span/n;
      merlon(b,px,h+.084-.072*r(),-inset-.071,.735+.13*r(),color,crown);
    }
  }
  if(door || tall){
    for(const s of [-1,1]){
      const x=s*span*.383, y=h-(h<4.9?.516:1.81);
      rainSpout(b,x,y,face(y),h<4.9?.611:.852);
      b.patch(x,0,6,4,'#915733',(u,v)=>{
        const yy=y-.096-v*(.84+.37*cos(18*u));
        return [x+(u-.5)*(.31-.13*v)+.059*sin(4*v),yy,face(yy)+.008,.73+.57*v+.11*r()];
      });
    }
    if(h>4.88)for(let i=0;i<Math.floor(span/.73);i++){
      const x=-span/2+.47+i*.73, y=h-1.935+.062*r();
      if(Math.abs(x)<.806 && h<6.6 || Math.abs(Math.abs(x)-span*.383)<.218)continue;
      b.cyl(x,y,face(y)+.06,.054,.079,.21+r()*.17,'#73503a',6,0,PI/2);
    }
  }
  // Repairs at the eroding foot of the wall, exposing a stone base.
  b.patch(0,0,Math.ceil(w*3),2,'#a76b48',(u,v)=>{
    const y=v*(.66+.28*r()+.053*sin(17*u));
    return [(w-y*2*inset/h-.085)*(u-.5),y,face(y)-.005,.64+.52*v+r()*.14];
  });
  if(door)masonry(b,w-.24,.214,face,r,['#8e6449','#c79567','#a9754d','#bd8960','#a17559']);
  if(door) {
    if(tall)tarmah(b,0,3.36,face(3.36),color);
    const dx=w>9 && h<5.2 ? w*.093 : 0;
    decoration(b,dx,0,.01,0,()=>{
      b.box(0,1.381,.021,2.24,2.782,.186,'#8a5738');
      b.group(0,0,.098,0,()=>woodDoor(b,1.67,2.47,h>5?'#72442b':'#98573b',true));
      b.box(0,2.73,.153,2.57,.201,.647,'#d9a570');
      b.box(0,.181,.425,2.51,.168,.82,'#a97853');
      for(const side of [-1,1]) {
        const x=side*1.09;
        b.box(x,1.417,.169,.29,2.59,.467,'#d29b69');
        b.box(x-.014*side,1.428,.407,.177,2.48,.049,'#ecd0a2');
        b.box(x,2.538,.29,.315,.192,.539,'#98613c');
        for(let j=0;j<4;j++)diamond(b,x,.723+.418*j,.435,.085,.16,'#a96743');
      }
      for(let j=-6;j<=6;j++)triangle(b,j*.17,2.673,.48,.076,.096,j%2?lime:'#99503e');
      b.box(0,.289,.41,2.164,.129,.604,'#c4986d');
    });
  }
  if(h<3.95)return;
  for(const x of [-w*.31,w*.32]) {
    const sy=Math.min(2.4,h*.48), z=face(sy);
    panel(b,x,sy,z+.028,.557,.951,'#764635');
    panel(b,x,sy,z+.034,.419,.748,'#34231d');
    b.box(x,sy-.439,z+.061,.694,.102,.226,'#d49a69');
    for(let j=-1;j<=1;j++)panel(b,x+j*.1,sy,z+.042,.029,.776,'#97683c');
    panel(b,x,sy+.12,z+.048,.43,.042,'#b1845b');
  }
}

function adobe(b, x, z, w, h, d, yaw, color, door=true) {
  const foot=b.ground(x,z)-.24;
  const inset=Math.min(.34,h*.048);
  b.group(x,foot,z,yaw,()=> {
    footing(b,w,d,'#966744');
    taperedWall(b,w,h,d,inset,color);
    b.block(0,0,w,d);
    b.group(0,0,d/2,0,()=>najdiFacade(b,w,h,inset,color,door));
    b.group(w/2,0,0,Math.PI/2,()=>najdiFacade(b,d,h,inset,color,false));
    b.group(-w/2,0,0,-Math.PI/2,()=>najdiFacade(b,d,h,inset,color,false));
    b.group(0,h,0,0,()=> {
      b.box(0,.15,-d/2+inset+.1,w-inset*2,.3,.33,color);
    });
  });
}

function roundTower(b,x,z,h,r) {
  const y=b.ground(x,z)-.2;
  b.group(x,y,z,0,()=> {
    const stone=x<0?'#ba7951':'#c3895d', top=r*.715;
    const seed=detailSeed(x,z);
    const radius=t=>r*(1-.285*t/h);
    b.patch(0,0,46,28,stone,(u,v)=>{
      const a=u*2*PI;
      const course=.023*cos(61*v+sin(4*a));
      const rho=radius(v*h)+course+.024*sin(7*a-4*v)+.017*cos(11*a+9*v);
      const stripe=.059*cos(45*v+.59*sin(3*a+4*v));
      return [rho*sin(a),v*h,rho*cos(a),.67+.28*Math.min(v*5,1)+.087*seed()+stripe];
    });
    b.cyl(0,.253,0,r+.021,r+.126,.623,'#926344',25);
    b.cyl(0,h-1.93,0,radius(h-1.93)+.096,radius(h-1.93)+.068,.143,'#d99c6a',28);
    b.cyl(0,h-.36,0,top+.13,top+.08,.187,'#e4bf8a',28);
    b.cyl(0,h+.019,0,top+.099,top+.071,.25,stone,28);
    b.block(0,0,r*1.85,r*1.85);
    for(let i=0;i<14;i++){
      const a=i*PI/7;
      decoration(b,0,0,0,a,()=>{
        merlon(b,0,h+.102-seed()*.076,top-.034,.617+.054*seed(),stone,true);
        const y=h-1.47;
        vent(b,0,y,radius(y)+.058,.88);
        if(i===0 || i===6)rainSpout(b,0,h-1.845,radius(h-1.845),.61);
        if(i%2===0) {
          const low=h*.47+.26*cos(a*3);
          const point=(x,v,depth)=>[x,v,radius(v)+depth];
          const a0=point(-.104,low,.08), a1=point(.104,low,.08);
          const a2=point(.071,low+.77,.08), a3=point(-.071,low+.77,.08);
          b.quad(a0,a1,a2,a3,'#4e3326');
          b.quad(a0,a3,point(-.163,low+.851,.086),point(-.212,low-.079,.095),'#935d3d');
          b.quad(a1,point(.211,low-.079,.08),point(.144,low+.852,.075),a2,'#d89965');
          b.quad(a3,a2,point(.144,low+.852,.075),point(-.163,low+.851,.086),'#bf8859');
        }
      });
    }
  });
}

function najdGate(b) {
  // A thick passage wall sits on long palm beams. The two tower footings
  // remain separate, leaving the full centre free for the riding route.
  roundTower(b,-5.25,-14.8,10.84,2.02);
  roundTower(b,5.62,-15.7,9.74,1.81);
  decoration(b,0,b.ground(0,-15),-15,0,()=>{
    b.box(.12,5.366,0,10.42,2.083,2.56,'#b5764b');
    b.box(.12,4.33,0,10.50,.193,2.79,'#69442e');
    b.box(.12,4.627,1.232,10.40,.182,.352,'#d7a770');
    b.box(.12,6.209,1.286,10.42,.174,.257,'#efd4a6');
    for(let k=-4;k<=4;k++){
      merlon(b,k*.998,6.388,1.145,.763,'#da9e6a',true);
      merlon(b,k*.998,6.363,-1.145,.761,'#ba8055');
      vent(b,k*.91,4.993,1.302,1.107);
      for(const s of [-1,1])vent(b,k*.91+s*.222,5.59,1.307,.677);
    }
    for(let k=-8;k<=8;k++){
      const x=k*.519;
      b.beam([x,4.255,-1.72],[x,4.255,1.68+.095*sin(9*x)],.107,timber,7,.091);
      b.box(x,4.792,1.333,.172,.159,.256,'#e1b274');
    }
    for(const s of [-1,1]){
      rainSpout(b,s*2.683,4.951,1.29);
      b.box(s*3.506,4.07,-.166,.58,.328,2.93,'#925c38');
      b.beam([s*3.729,3.024,.802],[s*2.897,4.166,.802],.096,darkwood,6);
    }
  });
}

function clayJar(b,x,y,z,h,color) {
  const r=h*.31;
  b.cyl(x,y+h*.16,z,r,r*.56,h*.32,color,10);
  b.cyl(x,y+h*.46,z,r*.90,r,h*.28,color,10);
  b.cyl(x,y+h*.71,z,r*.50,r*.90,h*.22,color,10);
  b.cyl(x,y+h*.91,z,r*.50,r*.47,h*.18,color,10);
  b.cyl(x,y+h,z,r*.59,r*.59,h*.07,color,10);
  b.cyl(x,y+h*1.036,z,r*.42,r*.42,.008,'#503b31',10);
}

function basket(b,x,y,z,r,h,dates=false) {
  // Tapered palm-fibre baskets. The warp crosses over and under each coil.
  const point=(u,v,offset=0)=>{
    const a=u*PI*2, width=r*(.74+.21*v+.144*sin(PI*v)+offset);
    return [x+width*sin(a),y+h*v,z+width*cos(a)];
  };
  b.patch(x,z,16,8,'#c39862',(u,v)=>{
    const weave=cos(u*16*PI)*cos(v*8*PI);
    return [...point(u,v,.025*weave),.71+.25*v+.27*weave];
  });
  for(const v of [.087,.71,.838,.974]){
    b.patch(x,z,12,1,v===.71?'#643d27':'#deb87e',(s,t)=>[...point(s,v+t*.045,.047),.72+.42*t]);
  }
  b.cyl(x,y+h*.952,z,r*.95,r*.89,.025,'#4d3020',12);
  if(dates)for(let i=0;i<12;i++){
    const a=i*2.4,d=r*.216*Math.sqrt(i);
    b.rock(x+d*cos(a),y+h*.993+(r-d)*.37,z+d*sin(a),r*.309,r*.165,r*.193,
      ['#8d4523','#b5682c','#d79845'][i%3],0,a);
  }
}

// Young palms in reused pottery share the fronds of the orchard. Each plant
// stays on its original pot's footprint, including at the mouth of an alley.
function pottedPalm(b,x,y,z,size) {
  const r=detailSeed(x,z), crown=[x,y+.18*size,z];
  b.cyl(x,y+.075*size,z,.038,.065,.24*size,'#715138',8);
  for(let i=0;i<13;i++)dateFrond(b,crown,size,(i+.5)/13,i*2.4+r()*.28,r(),r(),r(),1,.41,r,i===0);
}

function saduMat(b,x,z,w,d) {
  const y=.035;
  b.box(x,y,z,w,.043,d,'#863d31');
  for(const edge of [-1,1]){
    for(const [offset,width,color] of [[.045,.055,'#dbb986'],[.11,.026,'#352d2b'],[.16,.047,'#cf7e51']]){
      b.box(x,y+.026,z+edge*(d/2-offset),w-.04,.01,width,color);
    }
  }
  for(let i=0;i<9;i++){
    const cx=x+(i-4)*w/9.5;
    const half=w/24, cz=z;
    b.quad([cx-half,y+.034,cz],[cx,y+.034,cz-d*.24],[cx+half,y+.034,cz],[cx,y+.034,cz+d*.24],'#dfc098');
    b.quad([cx-half*.51,y+.036,cz],[cx,y+.036,cz-d*.12],[cx+half*.51,y+.036,cz],[cx,y+.036,cz+d*.12],'#4c352d');
  }
  for(const side of [-1,1]) for(let j=0;j<48;j++){
    const u=x+side*w*.5, v=z+d*((j+.5)/48-.5), end=v+.025*cos(11*j);
    b.quad([u,y+.016,v],[u,y+.016,v+.031],[u+side*.126,y-.021,end+.014],
      [u+side*.14,y-.021,end],j%3?'#dbbd88':'#a75136');
  }
}

function saduCushion(b,x,z,variation) {
  const round=t=>Math.sign(t)*Math.abs(t)**.57;
  const seam=(u,v)=>{
    const a=2*PI*v, along=2*u-1, end=1-.37*along**8;
    const bulge=end*(1-.052*cos(u*36+variation));
    return [x+.613*along,.219+.161*bulge*round(sin(a)),z+.311*bulge*round(cos(a))];
  };
  b.patch(x,z,15,12,variation%2?'#983833':'#853531',(u,v)=>
    [...seam(u,v),.67+.37*sin(2*PI*v)+.16*cos(14*PI*u)]);
  for(const side of [-1,1]){
    const u=side>0?1:0;
    for(let j=0;j<12;j++)b.tri(seam(u,j/12),seam(u,(j+1)/12),[x+.626*side,.22,z],darkwood);
    for(const [inset,w,col] of [[.085,.021,lime],[.134,.048,'#392a28'],[.186,.013,'#d7ae77']]){
      b.patch(x,z,1,12,col,(s,t)=>{
        const [px,py,pz]=seam(u-side*(inset+w*s),t);
        return [px,py+.011*sin(2*PI*t),pz+.011*cos(2*PI*t),.92+.21*sin(t*2*PI)];
      });
    }
  }
}

function coffeeCamp(b) {
  const x=-8.7,z=5.2,y=b.ground(x,z);
  // The open long side faces the trail. Sloping cloth panels meet at the ridge
  // and come down onto timber supports; the low wall encloses the far side.
  b.group(x,y,z,Math.PI/2,()=> {
    const w=9.7, d=5.9, cloth=['#4b3b36','#52413a','#3b3632','#625044'];
    const rows=[[-d/2,1.60],[-d*.28,2.05],[0,3.38],[d*.29,2.53],[d/2,2.63]];
    const stripes=23;
    const roof=(u,j)=>{
      const [z,y]=rows[j], sag=sin(2*PI*u)**2;
      // The last row meets the independently animated front flaps.
      const dent=j===4?0:.31*sag+.029*sin(38*u+j)*sin(PI*u);
      return [w*(u-.5),y-dent,j===4?z:z+.06*sag*cos(4*u+j),.96+.13*cos(71*u)-.12*sag];
    };
    for(let i=0;i<stripes;i++){
      const color=i%7===5?'#b69e81':i%7===6?'#8a7161':cloth[i%cloth.length];
      b.patch(0,0,4,4,color,(s,t)=>roof((i+s)/stripes,t*4));
      b.patch(0,-d/2,4,2,color,(s,t)=>{
        const [x,y,z]=roof((i+s)/stripes,0);
        return [x,y*t,z-.05*(1-t)*sin(7*x),.35+.52*t];
      });
    }
    for(const px of [-w/2,0,w/2]){
      for(const [pz,ph] of [rows[0],rows[2],rows[4]]){
        b.beam([px,0,pz],[px,ph+.08,pz],.06,timber,7);
      }
      if(px!==0) for(const zz of [-1,1]){
        b.beam([px,zz<0?1.63:2.62,zz*d/2],[px+Math.sign(px)*1.1,.09,zz*(d/2+.9)],.022,'#aa8460',4);
      }
    }
    // A striped windbreak folds over the end facing the village, while
    // the arrival side and flap line stay open to the campfire.
    for(let i=0;i<11;i++){
      const col=i===3||i===9?'#cfac81':cloth[(i+1)%4];
      b.patch(w/2,0,3,6,col,(s,t)=>{
        const u=(i+s)/11;
        const h=1.59+1.76*u-.171*sin(PI*u);
        return [w/2+.068*sin(u*20)*sin(t*PI),t*h,(u-1)*d*.5,.58+.29*t+.08*cos(u*41)];
      });
    }
    for(const side of [-1,1]){
      const px=side*w/2;
      b.beam([px,3.343,0],[px+side*1.6,.052,.57],.024,'#b99974',5);
      b.beam([px+side*1.62,.019,.59],[px+side*1.69,.289,.593],.043,timber,5);
    }
    // Saddlebags and a tied sheepskin water carrier hang off the ridge pole.
    for(const s of [-1,1]){
      const hook=[-.052*s,1.812,0], end=[.338*s,1.103,.049];
      b.beam(hook,end,.019,'#c79862',5);
      b.beam(hook,[.085*s,1.108,.042],.018,'#9e7754',5);
      b.rock(.203*s,.803,.054,.195,.363,.158,s>0?'#965630':'#693b28',1,0,.066,-s*.13);
      b.cyl(.203*s,1.132,.054,.064,.101,.094,timber,6);
    }
    // The hooked roof edge, embroidered selvedge and tassels hang just
    // above the guest's sightline. Short lashings hold the cover to its poles.
    for(const [s,e,tint] of [[0,.175,'#852f20'],[.036,.054,'#f5ddb3'],[.112,.151,'#362123']]){
      b.patch(0,d*.5,61,1,tint,(u,v)=>{
        const [px,py,pz]=roof(u,4);
        return [px,py-(s+(e-s)*v)-.046*sin(4*PI*u)**2,pz+.018+v*.008+s*.16,.913+.183*cos(61*u)];
      });
    }
    for(let j=0;j<72;j++){
      const [px,py,pz]=roof((j+.5)/72,4);
      const low=py-.159-.046*sin(4*PI*(j+.5)/72)**2;
      b.tri([px-.037,low,pz+.041],[px+.04,low,pz+.041],[px+.014,low-.089-.078*cos(j*4.1)**2,pz+.061],j%4?'#a27754':'#631d17');
    }
    b.block(0,-d*.49,w,.25);
    saduMat(b,0,.45,7.6,3.45);
    for(let k=-2;k<=2;k++) if(k!==0) saduCushion(b,k*1.39,-.71+.07*cos(k*4),k);
    saduCushion(b,0,-1.04,0);
    b.shadow(0,0,0,w*.71,d*.72,.42);
    clayJar(b,3.9,0,1.14,.86,'#ac684d');
    basket(b,3.34,.06,1.22,.29,.49,true);
  });
  const fx=-2.28, fz=4.45, fy=b.ground(fx,fz);
  b.shadow(fx,fy+.014,fz,.73,.62,.29);
  b.cyl(fx,fy+.055,fz,.43,.48,.11,'#4c3831',13);
  for(let i=0;i<11;i++){
    const a=i*Math.PI*2/11;
    b.rock(fx+Math.cos(a)*.46,fy+.115,fz+Math.sin(a)*.46,.147,.115,.135,i%3?'#a0856b':'#806b5b',0,a);
  }
  b.beam([fx-.26,fy+.13,fz-.1],[fx+.29,fy+.17,fz+.13],.067,'#4e3025',7);
  b.beam([fx+.10,fy+.14,fz-.24],[fx-.17,fy+.21,fz+.22],.055,'#613726',7);
  // Brass dallah on a tray: conical lid, long curved spout and raised handle.
  b.group(fx-.88,fy,fz+.2,-.4,()=> {
    b.cyl(0,.04,0,.41,.43,.06,'#ae8252',18);
    b.cyl(-.09,.19,0,.18,.127,.24,'#cc994e',12);
    b.cyl(-.09,.35,0,.10,.18,.10,'#b28141',12);
    b.cyl(-.09,.46,0,.12,.095,.16,'#d7a454',12);
    b.cyl(-.09,.575,0,.025,.154,.1,'#e6bc70',12);
    b.rock(-.09,.65,0,.033,.055,.033,'#ebc583');
    b.beam([.035,.31,0],[.21,.37,0],.066,'#c3914a',8,.052);
    b.beam([.21,.37,0],[.29,.51,0],.054,'#d6a658',8,.021);
    b.beam([-.23,.43,0],[-.35,.44,0],.028,'#a5773f',7);
    b.beam([-.35,.44,0],[-.36,.28,0],.028,'#a5773f',7);
    b.beam([-.36,.28,0],[-.23,.24,0],.028,'#a5773f',7);
    b.cyl(.20,.13,.20,.065,.048,.105,'#eee0b9',9);
    for(const px of [-.035,.115]){
      b.cyl(px,.13,-.263,.065,.048,.105,'#f0e4c9',10);
      b.cyl(px,.185,-.263,.066,.066,.009,'#e4b360',10);
      b.cyl(px,.19,-.263,.053,.053,.005,'#8a552a',10);
    }
  });
}

// Wadi plots step down from the tall houses to low, battered garden walls.
// Their broken copings follow an irregular line between intact corners.
function gardenWall(b,x,z,w,h,yaw) {
  const r=detailSeed(x,z), d=.71;
  b.group(x,b.ground(x,z),z,yaw,()=>{
    b.block(0,0,w,d);
    footing(b,w,d,'#a57450');
    const top=u=>h+.056*sin(27*u)+.089*cos(11*u)-.23*Math.max(0,sin(19*u))**6;
    const n=Math.ceil(w*3);
    for(const s of [-1,1]) {
      b.patch(0,0,n,5,'#b37b52',(u,v)=>{
        const t=s>0?u:1-u;
        return [(t-.5)*(w-.132*v),v*top(t),s*(d/2-.102*v+.008*sin(33*u)),.68+.29*v+.12*r()];
      });
    }
    b.patch(0,0,n,2,'#cb9061',(u,v)=>[(u-.5)*(w-.132),top(u)+sin(v*PI)*.052,(.5-v)*(d-.204),.93+.12*r()]);
    for(const s of [-1,1]){
      const a=s*w*.5,f=s*(w-.132)*.5,y=top((s+1)/2);
      b.quad([a,0,s*d/2],[a,0,-s*d/2],[f,y,-s*.253],[f,y,s*.253],'#b37950');
    }
    masonry(b,w-.09,.202,y=>d/2-.032*y,r,['#917054','#c49e73','#a27953','#b48860']);
  });
}

function palmShade(b,x,z,w,d,yaw,h) {
  const r=detailSeed(x,z);
  b.group(x,b.ground(x,z),z,yaw,()=>{
    for(const s of [-1,1]){
      const px=s*w*.48;
      for(const t of [-1,1]){
        const pz=t*d*.47;
        b.beam([px,0,pz],[px+.04*s,h+.19,pz],.116,'#765031',7,.084);
        b.block(px,pz,.23,.23);
        b.beam([px,h-.62,pz],[px-.71*s,h,pz],.047,timber,6);
      }
      b.beam([-w*.54,h,s*d*.47],[w*.54,h,s*d*.47],.105,'#633e29',7);
    }
    for(let j=0;j<=8;j++){
      const px=(j/8-.5)*w;
      b.beam([px,h+.111,d*.56],[px+.064,h+.117,-d*.57],.067,'#98673f',6);
    }
    for(let j=0;j<45;j++){
      const zz=(j/44-.5)*d*1.07, width=w*(1.03+r()*.11);
      const rise=h+.14+.063*r();
      b.patch(0,zz,11,1,j%4?'#9f774b':'#b69160',(u,v)=>[
        width*(u-.5),rise+.034*cos(48*u)+.062*(r()-.5),zz-v*d*.021+.016*sin(9*u),.73+.31*r()]);
    }
    b.shadow(0,.007,0,w*.78,d*.77,.384);
  });
}

// Smaller roofs enclose the back of each courtyard. They are set into the
// main house's roof terrace, so only the containing building needs a blocker.
function roofHouse(b,x,z,y,w,h,d,yaw,c,crowned=false) {
  decoration(b,x,y+b.ground(x,z)-.31,z,yaw,()=>{
    taperedWall(b,w,h,d,.114,c);
    b.box(0,h-.077,0,w+.045,.156,d+.051,'#dbaf7b');
    b.box(0,h+.136,d*.5-.194,w-.214,.357,.259,c);
    if(crowned)for(let i=-2;i<=2;i++)merlon(b,i*1.121,h+.282,d*.5-.194,.858,c,true);
    // The narrow return faces the camp on a turned upper chamber.
    for(const side of [-1,1])decoration(b,side*w*.5,0,0,side*PI*.5,()=>{
      b.box(0,h-.251,-.087,d-.156,.107,.118,'#edc89c');
      const offset=Math.min(d*.233,.85);
      for(const sign of [-1,1]){
        const xx=sign*offset, cy=h*.443;
        panel(b,xx,cy,-.006,.524,1.103,'#815334');
        panel(b,xx,cy,.002,.41,.906,'#3e281d');
        b.box(xx,cy-.483,.015,.665,.093,.209,'#c89464');
        for(let k=-1;k<=1;k++)panel(b,xx+.112*k,cy,.015,.025,.941,'#a36a40');
        vent(b,xx,h-.952,-.027,.698);
      }
    });
    // Shallow crown over a thicker plaster return on each parapet end.
    for(const s of [-1,1]){
      b.box(s*(w*.5-.226),h+.165,-d*.5+.229,.443,.719,.499,c);
      b.box(s*(w*.5-.226),h+.534,-d*.5+.229,.503,.11,.552,'#efd1a5');
    }
    for(const s of [-1,1]) {
      const xx=w*.256*s;
      panel(b,xx,h*.463,d*.5-.015,.67,1.16,'#553726');
      b.box(xx,h*.463-.55,d*.5,.878,.11,.196,'#c89464');
      for(let j=-1;j<=1;j++)panel(b,xx+j*.17,h*.463,d*.5,.038,1.16,'#996a41');
      vent(b,xx,h-.758,d*.5-.049,.759);
      rainSpout(b,s*(w/2-.497),h-.231,d*.5-.097);
      b.box(s*(w*.5-.196),h+.25,0,.219,.562,d-.23,c);
    }
  });
}

function wadiQuarter(b) {
  // Step down into a second lane beyond the paired towers. The east plot
  // wraps a sheltered jar without closing its approach from the gate.
  adobe(b,9.6,-25.91,8.24,6.68,8.14,-PI/2+.108,clay[4]);
  adobe(b,-7.98,-37.46,9.79,4.97,7.37,PI/2-.085,clay[0]);
  adobe(b,8.56,-41.32,9.34,5.48,8.41,-.153,clay[3]);
  roofHouse(b,10.25,-26.1,6.68,6.12,3.51,4.82,-1.32,clay[2]);
  roofHouse(b,-7.97,-38.79,4.97,5.39,3.79,4.81,.278,clay[3]);
  gardenWall(b,10.98,-33.33,8.344,2.207,-1.373);
  gardenWall(b,-15.17,-32.434,8.88,2.12,-.21);
  palmShade(b,8.512,-33.28,4.52,3.75,-1.421,3.114);
  for(const [x,z,h] of [[9.51,-34.21,1.18],[9.064,-33.55,.821],[9.29,-32.85,.649]]){
    clayJar(b,x,b.ground(x,z),z,h,'#9d653d');
  }
  // Short runs of wall flank the camp, leaving both forks and the western
  // cup open. The far side of the trail has a shaded weaving yard.
  gardenWall(b,-15.31,15.73,11.42,1.54,.201);
  gardenWall(b,-20.41,1.716,13.66,1.69,1.458);
  gardenWall(b,-14.53,-3.53,9.94,2.084,.089);
  gardenWall(b,13.49,17.537,8.73,1.49,-.14);
  gardenWall(b,12.267,-6.87,13.52,1.733,-1.417);
  palmShade(b,9.92,-7.821,6.12,4.16,-1.516,3.45);
  palmShade(b,9.89,12.62,6.88,3.83,-1.512,3.209);
  for(const [x,z] of [[-11.58,14.499],[10.85,-5.62],[10.388,15.469]]){
    const y=b.ground(x,z);
    basket(b,x,y,z,.392,.755,true);
    basket(b,x-.214,y,z-.749,.32,.64);
    b.shadow(x,y+.019,z-.24,.81,1.261,.342);
  }
}

// The court rises by additions around the existing load-bearing rooms. One
// upper majlis has an intact parapet. The other has lost part of its coping
// and shows the athl roof poles and a strip of date mat under the clay.
function upperCourt(b) {
  const room=(x,y,z,yaw,w,d,h,tone,ruined)=>{
    const r=detailSeed(x,z);
    decoration(b,x,y+b.ground(x,z),z,yaw,()=>{
      taperedWall(b,w,h,d,.184,tone);
      for(const [side,span,returnDepth] of [[0,w,d],[-1,d,w],[1,d,w]]) {
        decoration(b,0,0,0,side*PI*.5,()=>{
          const face=y=>returnDepth*.5-.184*y/h+.019;
          const width=span-.391;
          b.box(0,h-.203,face(h),width,.157,.225,ruined?'#e4b27e':lime);
          const count=Math.floor(width/.741);
          for(let j=0;j<count;j++) {
            const u=(j+.5)/count,px=width*(u-.5);
            if(ruined&&(side===0?u<.51:side<0&&u>.44)){
              b.stone(px,h-.016,face(h)-.133,.441,.161*r()+.031,.241,'#b17851');
            }else merlon(b,px,h-.063,face(h)-.163,width/count-.029,tone,!ruined);
            vent(b,px,h-1.037,face(h-1.037),.863);
          }
          const dark=ruined?'#55301e':'#462b20';
          for(const sign of [-1,1]) {
            const cx=width*.266*sign,y=1.498;
            const left=cx-.208,right=cx+.208;
            const p=(u,v,t)=>[u,v,face(v)+t];
            const a=p(left,y,.013),e=p(right,y,.013),f=p(right,y+1.052,.013),g=p(left,y+1.052,.013);
            b.quad(a,e,f,g,dark);
            b.quad(g,f,p(right+.115,y+1.155,.093),p(left-.112,y+1.155,.093),'#7c4930');
            b.quad(a,g,p(left-.112,y+1.155,.093),p(left-.089,y,.093),'#c7844f');
            b.box(cx,y-.05,face(y)+.042,.701,.117,.231,'#dfae79');
            for(let j=-1;j<=1;j++)b.quad(p(cx+j*.111-.022,y,.053),p(cx+j*.111+.022,y,.053),
              p(cx+j*.111+.022,y+1.05,.053),p(cx+j*.111-.022,y+1.05,.053),'#75472b');
          }
          for(let i=0;i<9;i++) {
            const px=(i-4)*width/9;
            const end=ruined&&i<=4?.236+.377*r():.118+.137*r();
            b.beam([px,h-.482,face(h-.482)-.099],[px,h-.481+.048*r(),face(h-.482)+end],.061,'#725039',5,.047);
          }
        });
      }
      if(!ruined)tarmah(b,0,.97,d*.5-.048,tone);
      if(ruined){
        for(let j=0;j<4;j++)
          b.beam([-w*.42+j*.55,h+.065,d*.436],[-w*.43+j*.55,h+.077,-d*.429],.076,timber,6);
        for(let j=0;j<14;j++) {
          const p=d*(j/17-.423);
          b.quad([-w*.472,h+.126,p],[-.222,h+.135,p+.044],[-.081,h+.134,p+.191],[-w*.47,h+.127,p+.116],'#9e7545');
        }
      }
    });
  };
  room(12.021,7.79,-19.116,-.066,4.437,4.49,4.149,'#c6834b',false);
  room(-15.821,11.064,-22.844,-.075,5.416,4.39,3.83,'#b77445',true);
}

// Keep the bottom of the wash on the actual riding surface. Limestone beds
// show in the cut banks. Their two seams continue around the head of each
// spur, with an undercut beneath the hard top course and a broken scree foot.
function hanifah(b) {
  const r=detailSeed(41,-68);
  function bluff(x,z,rx,rz,h,angle) {
    const phase=.138*x+.42*z;
    const bands=[[-.87,1.027,.44],[.064,1.024,.563],[.236,.911,.773],
      [.28,.959,1.066],[.331,.939,.876],[.438,.917,.741],[.489,.819,.514],
      [.527,.88,1.147],[.604,.867,.94],[.739,.832,.772],[.827,.782,.515],
      [.85,.845,1.039],[.949,.797,1.077],[1,.751,1.072],[1.023,.438,1.03],[1.035,0,.994]];
    const crest=b.ground(x,z)+h;
    const signed=t=>Math.sign(t)*Math.abs(t)**.568;
    const at=(a,j)=>{
      const [height,scale,tone]=bands[j];
      const seam=19*a+phase+sin(8*a+phase)+.61*height;
      const notch=Math.max(0,cos(seam))**10;
      const fracture=.058*sin(5*a-1.21*height)+.027*sin(17*a+phase)+.019*sin(39*a-3.91*height);
      const u=scale*(1+fracture-.113*notch);
      const px=rx*u*signed(cos(a)),pz=rz*u*signed(sin(a));
      const ax=x+px*cos(angle)+pz*sin(angle),az=z+pz*cos(angle)-px*sin(angle);
      const ground=b.ground(ax,az);
      const strike=.034*sin(3*a+phase)+.021*sin(8*a+phase)+.014*sin(17*a+height*2.79);
      const top=crest+.061*px-.079*pz+h*scale*(strike-.092*notch+.024*fracture);
      const y=height<0?ground-2:ground+(top-ground)*height;
      return [ax,y,az,tone*(.914-.386*notch+.087*cos(14*a-.11*j)+.109*sin(31*a+2*height))];
    };
    const close=Math.abs(x)<40;
    b.relief(x,z,close?56:32,bands.length-1,'#c0986d',(u,v)=>at(-2*PI*u,Math.round(v*(bands.length-1))));
    if(!close)return;
    b.block(x,z,rx*1.966,rz*1.978,angle);
    // The broken talus collects on the inward, eroded face.
    for(let i=0;i<12;i++){
      const a=(x>0?PI:0)+((i+r())/12-.5)*PI*1.186;
      const [px,,pz]=at(a,1);
      const w=.21+.516*r(), y=b.ground(px,pz);
      b.stone(px,y,pz,w,.5*w,w*.671,i%3?'#ba8659':'#cd9862',0,angle+.67*r(),.164,.171);
    }
  }
  // The bend carries the road toward +X. Its narrowest point between
  // the ledges still admits the camel, both reins and the trailing camera.
  bluff(-10.141,-56.38,6.15,8.18,3.618,-.063);
  bluff(-7.381,-69.33,6.451,7.968,5.61,-.195);
  bluff(17.924,-55.727,8.28,7.701,3.947,.134);
  bluff(21.893,-69.519,8.873,8.294,5.044,.134);
  // Citadel shoulders outside the walkable field are open to the sky.
  bluff(-51.67,-11.477,9.873,18.518,9.112,.038);
  bluff(53.716,-25.671,11.812,17.445,10.782,-.083);
  // Short, young palms belong to the damp bottom, clustered against the
  // outer bank. Keep the existing settlement RNG and collision order intact.
  for(const [x,z,h] of [[-3.418,-46.7,4.04],[-3.193,-48.483,5.176],[-3.31,-54.2,3.833],
    [-1.892,-60.34,4.686],[-.693,-62.441,6.187],[6.315,-48.948,5.129],[7.051,-51.149,4.19],
    [7.236,-52.85,3.267],[8.321,-56.68,5.572],[9.963,-61.503,4.263]]){
    const base=b.ground(x,z), top=[x+.143*r(),base+.753*h,z+.21*r()];
    b.beam([x,base-.372,z],top,.157,'#63513c',7,.097);
    b.block(x,z,.344,.344);
    for(let i=0;i<16;i++)dateFrond(b,top,h,(i+.5)/16,i*2.4+r()*.22,r(),r(),r(),0,.53,r,i<2);
    for(let j=0;j<5;j++){
      const xx=x+1.481*r()-.706,zz=z+3.757*r()-1.82;
      const size=.36+.553*r();
      b.leafSpray([xx,b.ground(xx,zz)+size*.182,zz],r()*3.14,size*.791,size*.517,.386,.166,2,
        j%3?'#798146':'#606937');
    }
  }
}

// The weaving yard faces the arriving traveller, just behind the folded
// cloth on its stand. A hanging warp follows its rods and slackens between
// them. Draw the weft bands over the same surface so they follow the folds.
function weavingYard(b){
  const x=9.89,z=12.62;
  decoration(b,x,b.ground(x,z),z,-1.512,()=>{
    b.beam([3.304,3.114,-1.814],[3.304,3.114,1.814],.063,timber,7);
    b.block(3.304,.012,.21,3.672);
    for(const [centre,width,len,c,variation] of [[1.211,.969,2.201,'#88322c',0],[-.092,1.361,1.762,'#392e2a',1],[-1.349,.732,2.434,'#b66842',2]]){
      const surface=(u,v,rise=0)=>{
        const crease=sin(17*u+.72*v+variation*1.86)+.46*sin(38*u+v*1.12);
        const bow=sin(v*PI);
        return [3.378+rise+.051*crease*(.093+v)+.084*bow,
          3.174-v*len-v*(.117*sin(u*PI)+.038*cos(u*21+variation)),
          centre+width*(u-.5)*(1-.069*v)+.085*bow,.96+.116*crease-.119*bow];
      };
      b.patch(3.31,centre,28,7,c,(u,v)=>surface(u,v));
      for(const edge of [0,1]){
        for(const [offset,w,tone] of [[.043,.052,'#d6bc8b'],[.118,.019,'#b75b34'],[.161,.034,'#211e20']])
          b.patch(3.32,centre,2,7,tone,(u,v)=>surface(edge+(edge?-1:1)*(offset+w*u),v,.011));
      }
      const at=(u,v)=>surface(u,v,.017);
      for(let j=0;j<8;j++){
        const v=(j+.49)/8;
        for(const side of [-1,1]){
          const p=at(.5,v+.051*side),q=at(.5,v-.051*side);
          b.tri(p,at(.5+.186*side,v),q,'#e2c69a');
          b.tri(surface(.5,v+.028*side,.027),surface(.5+.117*side,v,.027),surface(.5,v-.028*side,.027),'#642d23');
        }
      }
      for(let j=0;j<30;j++){
        const a=at(j/30,1),c=at((j+.717)/30,1);
        b.tri(a,c,[a[0]+.038,a[1]-.078-.056*sin(j*8)**2,a[2]+.021],j%4?'#dcc09b':'#9d3b35');
      }
    }
    for(let j=0;j<4;j++) {
      const size=.109+.058*sin(7*j)**2;
      b.cyl(3.624,size,-1.42+j*.543,size,size,.611,['#995547','#53382b','#66302a','#a58253'][j],9,0,0,PI*.5);
    }
  });
}

export function buildNajd(b) {
  // The gate projects forward of each shoulder wall. Tower bases, palm
  // beams, the roofs above them and the inner alley all read from the camp.
  adobe(b,-10.68,-18.675,12.8,6.44,8.6,.068,clay[0]);
  adobe(b,-17,-23,14.3,8.55,9.8,-.06,clay[3]);
  adobe(b,-10.3,-26,9.8,7.58,11.1,.015,clay[2]);
  adobe(b,12.8,-18.782,15.3,5.47,8,-.065,clay[1]);
  roofHouse(b,-12.426,-17.02,6.44,6.18,3.17,3.24,.107,clay[2]);
  roofHouse(b,-17.387,-23,8.55,8.524,3.086,5.196,-.075,clay[0]);
  roofHouse(b,13.26,-19.17,5.47,7.57,2.967,5.255,-.066,clay[4]);
  najdGate(b);
  adobe(b,12.2,3.8,10,4.65,7.3,-PI/2+.08,clay[2]);
  roofHouse(b,12.863,2.68,4.65,6.817,3.342,4.23,-PI/2+.075,clay[4],true);
  adobe(b,15.6,13.4,8.3,3.45,7.2,-PI/2-.11,clay[0]);
  adobe(b,-18.5,12,8.4,3.75,6.6,.09,clay[3]);
  adobe(b,16,-32,9.6,4.25,6.6,-PI/2+.13,clay[4]);
  adobe(b,-16,-38.8,10,4.7,8.7,.16,clay[1]);
  adobe(b,-28,-4.2,12,5.1,7.4,.26,clay[4]);
  adobe(b,30,-17.1,12,6.1,9,-.32,clay[3]);
  wadiQuarter(b);
  // Cluster the trees on the garden side of the enclosure and at the turn
  // into the inner court. Each trunk adds its own ground-level collider.
  const stream=b.rand;
  b.rand=detailSeed(-15.87,-8.55);
  try {
    for(const [x,z,h] of [[-12.35,-1.12,6.06],[-15.87,-8.55,9.26],[4.14,-30.51,7.63]]){
      b.palm(x,b.ground(x,z),z,h);
    }
  } finally {
    b.rand=stream;
  }
  for(const [x,z,h] of [[-13,23,7.3],[-16.2,18.5,6],[-18.3,22.1,7.6],[12.1,23,5.9],[18,20.5,7.2],[7.7,-5,6.5],[-22,-9,8.5],[23,-26,7.6],[-9,-45,6.4],[16,-44,8.4],[26,13,6.4],[-27,10,7.1]]) {
    b.palm(x,b.ground(x,z),z,h);
  }
  coffeeCamp(b);
  upperCourt(b);
  weavingYard(b);
  hanifah(b);
  for(const [x,z,h] of [[7.8,8,.89],[8.49,8.48,.57],[-12.3,-9,.91],[-13.17,-9.23,.68],[5.16,-12.52,.69]]){
    clayJar(b,x,b.ground(x,z),z,h,'#aa6b47');
  }
}

const coral = ['#e8dbcd','#f4f0e2','#e4cbb0','#e8ded0','#d9c2a7'];
const screens = [
  {wood:'#226659',shade:'#0c2624',edge:'#45867a',light:'#7eab95'},
  {wood:'#246068',shade:'#0c292e',edge:'#348890',light:'#87ada7'},
  {wood:'#8b5537',shade:'#33211c',edge:'#b5774e',light:'#cba175'},
  {wood:'#3f7254',shade:'#183126',edge:'#648f71',light:'#9faa8c'},
];

// Two layers of diagonal battens clipped at the rails. Both layers sit in
// front of the pane, so a lit window still shows the pierced pattern at dusk.
function fretwork(b,x,y,z,w,h,c,pitch) {
  const cols=Math.max(2,Math.round(w/pitch));
  const rows=Math.max(1,Math.round(h/(pitch*1.24)));
  const dx=w/cols, dy=h/rows;
  for(const sign of [-1,1]){
    const at=(u,v,t)=>[x+sign*((u-.5*cols)*dx+t),y+(v-.5*rows)*dy,z+.006*sign];
    for(let k=1-rows;k<cols;k++) {
      const i=Math.max(0,k), j=Math.min(cols,k+rows), edge=.017;
      b.quad(at(i,i-k,-edge),at(i,i-k,edge),at(j,j-k,edge),at(j,j-k,-edge),sign===1?c.edge:c.wood);
    }
  }
  if(rows>2)for(let i=1;i<cols;i++) for(let j=1;j<rows;j++){
    if((i+j)%2)continue;
    const px=x+(i-cols*.5)*dx, py=y+(j-rows*.5)*dy;
    diamond(b,px,py,z+.012,.086,.107,c.edge);
    diamond(b,px,py,z+.015,.039,.057,c.shade);
  }
}

function brackets(b,w,depth,c,detail) {
  for(const t of [-.35,0,.35]){
    const x=t*w;
    if(!detail){
      b.quad([x,-.41,.018],[x,-.082,.018],[x,-.082,depth],[x,-.198,depth*.709],c.shade);
      b.quad([x-.055,-.41,.018],[x+.055,-.41,.018],[x+.055,-.198,depth*.709],[x-.055,-.198,depth*.709],c.shade);
      continue;
    }
    const profile=[[0,-.07],[.98,-.07],[.98,-.18],[.72,-.20],[.44,-.32],[.27,-.55],[0,-.55]];
    const at=(i,s)=>[x+s*.072,profile[i][1],depth*profile[i][0]];
    for(const side of [-1,1]){
      for(let i=2;i<profile.length;i++)b.tri(at(0,side),at(i-1,side),at(i,side),c.shade);
      b.tri([x+side*.078,-.12,depth*.84],[x+side*.078,-.14,.083],
        [x+side*.078,-.43,.083],c.wood);
    }
    for(let j=2;j<profile.length;j++)b.quad(at(j-1,1),at(j-1,-1),at(j,-1),at(j,1),j===2?c.edge:c.shade);
  }
}

// Separate screens can open on their upper hinge. The carved bottom board
// sits outside the lattice with a cut-out rosette over the dark air gap.
function rose(b,x,y,z,w,h,c) {
  const petal=(angle,r,k)=>[x+w*sin(angle)*r,y+h*cos(angle)*r,z+k];
  const n=8;
  for(let j=0;j<n;j++){
    const a=j*PI/4;
    b.quad(petal(a,.09,.004),petal(a-.339,.291,.012),petal(a,.49,.003),
      petal(a+.339,.291,.012),j%2?c.edge:c.light);
    b.tri(petal(a-.164,.239,.013),petal(a,.392,.014),petal(a+.164,.239,.013),c.shade);
  }
  diamond(b,x,y,z+.019,w*.239,h*.26,c.edge);
}

// Panels of interlocked teak project over the lower return. With the
// shutter lifted, the cross pins are visible from the ground below.
function screenCrown(b,w,h,z,c,phase){
  const span=w*.493, extension=.246+.075*sin(phase);
  const edge=z+extension;
  b.box(0,h+.214,z-.041,w+.218,.069,extension*2+.141,c.wood,0,.084);
  b.box(0,h+.141,edge,w+.219,.121,.072,c.shade);
  const teeth=Math.floor((w+.18)/.153);
  for(let i=0;i<teeth;i++){
    const x=(i+.5-teeth*.5)*(w+.171)/teeth;
    const a=[x-.068,h+.199,edge+.047], d=[x+.068,h+.199,edge+.047];
    const tip=[x,h+.004,edge+.061];
    b.quad(a,d,[x+.039,h+.099,edge+.059],[x-.038,h+.099,edge+.059],c.edge);
    b.tri([x-.038,h+.099,edge+.059],[x+.039,h+.099,edge+.059],tip,c.wood);
    diamond(b,x,h+.143,edge+.065,.055,.082,c.shade);
  }
  for(const sign of [-1,1]){
    const x=(span+.082)*sign;
    const a=[x,h+.209,edge+.031],d=[x,h+.209,.014];
    b.quad(a,d,[x,h+.106,.014],[x,h+.106,edge+.031],c.edge);
    b.quad([x,h+.076,edge], [x,h-.154,z-.376], [x,h-.477,z-.582],[x,h+.076,z-.582],c.wood);
    for(let i=0;i<7;i++){
      const v=(i+.5)*edge/7;
      b.tri([x+.005*sign,h+.144,v-.074],[x+.005*sign,h+.144,v+.074],
        [x+.005*sign,h-.032,v],i%2?c.edge:c.shade);
    }
  }
}

// A projecting roshan has a shaded belly, canted cheeks and a deep cornice.
// The individual shutters, sawn battens and louvers stand out from the wall.
function roshan(b,x,base,w,h,c,detail=false) {
  const phase=Math.round((x+2*base)*3)+screens.indexOf(c)*5;
  const projection=(detail?1.193:.836)+.161*sin(phase), front=projection+.021, lip=.13;
  b.group(x,base,0,0,()=> {
    brackets(b,w,projection,c,detail);
    b.box(0,.04,projection*.46,w+.18,.14,projection+.13,c.wood);
    const a=w/2, bevel=Math.min(detail?.192:.22,w*.09);
    const footprint=[[-a,0,.01],[-a,0,projection-bevel],[-a+bevel,0,projection],[a-bevel,0,projection],[a,0,projection-bevel],[a,0,.01]];
    b.mesh([...footprint,...footprint.map(([px,,pz])=>[px,h,pz])],
      [[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[6,7,8,9,10,11]],c.wood);
    const faceW=w-2*bevel;
    const bays=w>2.35?3:2;
    const bayW=(faceW-.16)/bays;
    const midBase=h*.29, midTop=h*.79;
    for(let i=0;i<bays;i++){
      const cx=(i+.5-bays/2)*bayW;
      // Set the louver field into a deep frame and give the shutter blades
      // an angled top face; from either end of the street they catch light.
      panel(b,cx,(midTop+midBase)/2,front,bayW-.065,midTop-midBase,c.shade);
      if ((i+Math.round(base*3+x*4))%3===0) {
        b.windowPane(cx,(midTop+midBase)/2,front+.007,bayW-.09,midTop-midBase-.035,
          base>5?0xffba63:0xffd68f,0,.88);
      }
      const carved=detail && (i===0 || (i===bays-1 && x>0) || c===screens[1]);
      const open=detail && i===bays-1 && phase%3!==1;
      if(open){
        // The top hinge is fixed to the lintel. The blades ride up and out
        // above the sightline, leaving a dark air gap above the sill.
        const depth=.392+.152*cos(phase), span=bayW*.455, w=bayW*.912;
        const at=(s,t)=>[cx+s*span,midTop-t*(midTop-midBase)*.704,front+.067+depth*t];
        for(const s of [-1,1]){
          b.beam(at(s,0),at(s,1),.031,c.edge,4);
          b.beam(at(s,1),[cx+s*span,midBase,front],.016,c.wood,4);
          b.beam(at(s*.606,.874),[cx+s*span,midBase-.028,front+.098],.012,c.shade,5);
        }
        for(let j=0;j<8;j++){
          const a=j/8, e=(j+.78)/8;
          b.quad(at(-1,e),at(1,e),at(1,a),at(-1,a),j%3===1?c.edge:c.wood);
        }
        b.box(cx,midTop-(midTop-midBase)*.704,front+.067+depth,w,.068,.075,c.edge);
      } else if(carved) {
        fretwork(b,cx,(midTop+midBase)*.5,front+.041,bayW-.081,midTop-midBase-.014,c,.178);
      } else {
        const rows=detail?11:7;
        for(let row=0;row<rows;row++){
          const y=midBase+(row+.43)*(midTop-midBase)/rows;
          const tilt=.026+.017*sin(x*8+base*7);
          b.quad([cx-bayW*.46,y-.025,front+.057],[cx+bayW*.46,y-.025,front+.057],
            [cx+bayW*.46,y+tilt,front+.014],[cx-bayW*.46,y+tilt,front+.014],row%4===0?c.edge:c.wood);
        }
      }
      const low=h*.154;
      panel(b,cx,low,front,bayW-.075,h*.188,c.shade);
      if(detail && !carved){
        fretwork(b,cx,low,front+.025,bayW-.099,h*.17,c,.124);
      } else {
        panel(b,cx,low,front+.009,bayW-.13,h*.151,c.wood);
        diamond(b,cx,low,front+.017,bayW*.51,h*.11,c.edge);
        diamond(b,cx,low,front+.023,bayW*.33,h*.075,c.wood);
        if(detail)rose(b,cx,low,front+.029,bayW*.302,h*.089,c);
      }
      const crown=h*.894;
      panel(b,cx,crown,front,bayW-.065,h*.121,c.shade);
      fretwork(b,cx,crown,front+.034,bayW-.084,h*.119,c,detail?.126:.213);
      b.box(cx-bayW*.5,h*.5,front+.029,.077,h*.97,.108,c.edge);
      if(detail)panel(b,cx-bayW*.5+.017,h*.5,front+.09,.013,h*.87,c.light);
    }
    for(const side of [-1,1]){
      if(side>0)b.box(side*(faceW/2-.04),h*.5,front+.029,.08,h*.98,.108,c.edge);
      // Looking along a street, riders see the cheeks before the fronts.
      const cheek=projection-bevel;
      decoration(b,side*a,0,cheek*.5,side*PI/2,()=>{
        panel(b,0,h*.54,.011,cheek-.069,h*.48,c.shade);
        if(detail)fretwork(b,0,h*.54,.029,cheek-.075,h*.47,c,.144);
        else for(let i=0;i<4;i++)panel(b,0,h*(.356+.129*i),.029,cheek-.081,.051,c.wood);
        for(const t of [.27,.809])panel(b,0,h*t,.044,cheek,.07,c.edge);
        if(detail) {
          for(const t of [-1,1]) b.box(t*(cheek*.5-.034),h*.5,.026,.069,h*.92,.056,c.edge);
          for(const t of [.155,.895]){
            panel(b,0,h*t,.017,cheek-.089,h*.139,c.shade);
            if(t>.5)fretwork(b,0,h*t,.033,cheek-.095,h*.121,c,.119);
            else for(const k of [-1,0,1])rose(b,k*(cheek-.05)/3,h*t,.032,(cheek-.107)/3,h*.118,c);
          }
          for(const u of [-1,1]){
            const x=u*cheek*.479;
            b.box(x,h*.504,.067,.051,h*.893,.058,c.shade);
            for(let j=0;j<4;j++)panel(b,x,h*(.14+.234*j),.099,.08,.063,c.light);
          }
        }
      });
    }
    for(const yy of [midBase-.05,midTop+.02]) b.box(0,yy,front+.027,faceW+.06,.09,.15,c.edge);
    b.box(0,h+.02,projection*.49,w+lip,.12,projection+.18,c.shade);
    b.box(0,h+.125,projection*.5,w+lip+.14,.11,projection+.31,c.wood);
    b.box(0,h+.19,projection*.5,w+.18,.035,projection+.28,'#a3987b');
    if(detail){
      if((phase&1)===0 || base<4)screenCrown(b,w,h,projection,c,phase);
      for(const yy of [.064,midBase-.083,midTop+.05,h+.112])
        panel(b,0,yy,projection+(yy>h?.16:.13),faceW,.015,c.light);
      for(let i=0;i<13;i++)panel(b,(i-6)*w/13,h+.026,projection+.089,.072,.083,c.edge);
      // A tongue-and-groove floor and a recessed edge shadow tie the
      // projecting screens to the corbels. Visible from underneath.
      for(let k=0;k<8;k++){
        const x=(k-4)*w/8,y=-.036;
        b.quad([x,y,.011],[x+w/8-.009,y,.011],[x+w/8-.009,y,projection],[x,y,projection],
          k%3?c.shade:c.wood);
      }
      b.box(0,-.034,projection+.021,w+.16,.078,.082,c.shade);
    }
  });
}

function archPanel(b,x,y,z,w,h,color) {
  const r=w/2, spring=y+h-r;
  panel(b,x,(spring+y)/2,z,w,spring-y,color);
  const center=[x,spring,z];
  for(let i=0;i<10;i++){
    const a=i*Math.PI/10, n=(i+1)*Math.PI/10;
    b.tri(center,[x+r*Math.cos(a),spring+r*Math.sin(a),z],[x+r*Math.cos(n),spring+r*Math.sin(n),z],color);
  }
}

// The ring is broader and paler than the dark intrados. Its stone returns
// join the recessed opening, including each vertical jamb below the spring.
function stoneArch(b,x,y,width,spring,depth,band) {
  const r=width/2, n=11;
  const tone=['#c1a989','#dbc8a9','#e9d5b5','#d2bc9b','#d7c8ae'];
  for(const s of [-1,1]){
    b.box(x+s*(r+band*.5),(y+spring)*.5,depth*.5,band,spring-y,depth,tone[3]);
    b.box(x+s*(r+band*.5),spring-.074,depth*.54,band+.071,.123,depth+.069,tone[2]);
    b.box(x+s*(r+band*.5),y+.089,depth*.47,band+.067,.18,depth+.105,tone[0]);
  }
  for(let i=0;i<n;i++){
    const a=PI*i/n, end=PI*(i+1)/n, key=i===5;
    const z=depth+(key?.071:.009*cos(i*7));
    const at=(angle,radius,d)=>[x+radius*cos(angle),spring+radius*sin(angle),d];
    const q=at(a,r,z), p=at(end,r,z), outer=r+band+(key?.047:0);
    b.quad(p,q,at(a,outer,z),at(end,outer,z),tone[key?2:i%5]);
    b.quad(q,p,at(end,r,.021),at(a,r,.021),'#947960');
    b.quad(at(end,outer,z),at(a,outer,z),at(a,outer,0),at(end,outer,0),tone[1]);
  }
}

function hejazDoor(b,x) {
  stoneArch(b,x,.196,1.792,1.948,.358,.206);
  archPanel(b,x,0,.025,2.15,3.02,'#c3ab85');
  archPanel(b,x,.03,.035,1.82,2.87,'#715f49');
  archPanel(b,x,.04,.047,1.58,2.71,'#564536');
  b.group(x,0,.055,0,()=>woodDoor(b,1.4,1.98,'#8b6847'));
  for(let i=0;i<7;i++){
    const a=i*Math.PI/6;
    b.beam([x,2,.075],[x+Math.cos(a)*.65,2+Math.sin(a)*.63,.075],.019,'#b39564',5);
  }
  b.box(x,.07,.34,2.05,.14,.66,'#c9b799');
  b.box(x,.18,.22,1.83,.14,.42,'#decbae');
}

// A canvas sheet pulled between two rods. Its cords are taut at the ends,
// but the surplus cloth folds lengthwise and hangs unevenly past the rod.
function awning(b,w,back,front,start,end,base,trim,phase) {
  const strips=13, amplitude=.08+.018*sin(phase);
  const fold=u=>sin(2*PI*u*9+phase)+.54*cos(34*PI*u-.6*phase);
  const at=(u,v)=>{
    const slack=sin(PI*u), across=sin(v*PI), pleat=fold(u);
    return [w*(u-.5),back+(front-back)*v-amplitude*slack*v-.16*across+.029*across*pleat,
      start+v*(end-start),.84+.11*pleat+.12*v-.07*slack];
  };
  const hem=(u,t)=>{
    const [x,y,z]=at(u,1), pleat=fold(u);
    const split=Math.max(0,1-32*Math.abs(u-(phase>0?.289:.712)));
    return [x+.026*t*pleat,y-t*(.184+.066*sin(4*PI*u+phase)+.026*pleat-.118*split),
      z+t*(.043+.038*pleat),.78+.11*pleat+.18*t];
  };
  for(let i=0;i<strips;i++) {
    const col=i%2?base:trim;
    b.patch(0,end,3,4,col,(s,v)=>at((i+s)/strips,v));
    b.patch(0,end,3,1,col,(s,t)=>hem((i+s)/strips,t));
    for(let k=0;k<3;k++){
      const u=(i+(k+.42)/3)/strips,[x,y,z]=hem(u,1);
      b.tri([x-.009,y+.007,z],[x+.01,y+.007,z],[x+.011*fold(u),y-.036-.044*sin(67*u)**4,z+.009],col);
    }
  }
  for(let j=0;j<8;j++)b.beam(at(j/8,1),at((j+1)/8,1),.02,timber,4);
}

function brassware(b,x,y,z,h,tint,spout) {
  const profile=[.174,.15,.239,.228,.078,.079,.121,.018];
  const levels=[0,.092,.37,.55,.74,.878,.908,1];
  b.patch(x,z,7,7,tint,(u,v)=>{
    const i=Math.round(v*7), a=2*PI*u, radius=h*profile[i];
    return [x+sin(a)*radius,y+h*levels[i],z+cos(a)*radius,
      .76+.24*cos(a)+.19*sin(a*3)+(i===6?.36:0)];
  });
  if(spout) {
    b.beam([x+.11*h,y+.43*h,z],[x+.409*h,y+.733*h,z],h*.091,tint,5,h*.027);
    b.beam([x-.071*h,y+.72*h,z],[x-.352*h,y+.595*h,z],h*.036,tint,4);
    b.beam([x-.352*h,y+.595*h,z],[x-.189*h,y+.386*h,z],h*.036,tint,4);
  }
}

function wallLamp(b,x,y) {
  b.box(x,y-.135,.063,.134,.46,.146,'#382723');
  b.beam([x,y,.068],[x,y,.709],.032,'#392c28',6);
  b.beam([x,y-.226,.093],[x,y,.398],.023,'#4b3729',5);
  b.beam([x,y,.61],[x,y-.211,.61],.012,'#362823',5);
  lantern(b,x,y-.509,.61,.88,false);
  b.nightLamp(x,y-.509,.65,.92);
}

function brassShop(b,x,c) {
  b.group(x,0,0,0,()=>{
    panel(b,0,1.52,.038,2.39,2.78,'#4a3224');
    panel(b,0,1.5,.069,2.22,2.54,'#231911');
    b.box(0,.251,.374,2.41,.14,.778,'#99816a');
    for(const s of [-1,1]){
      b.box(s*1.152,1.52,.146,.109,2.67,.237,c.wood);
      decoration(b,s*1.19,.344,.157,s*.28,()=>{
        b.box(.29*s,1.247,0,.58,2.494,.079,c.wood);
        for(let j=0;j<4;j++){
          const y=.32+.612*j;
          panel(b,.29*s,y,.044,.483,.51,c.shade);
          panel(b,.29*s,y,.054,.424,.445,c.wood);
          b.box(.29*s,y-.27,.07,.587,.069,.066,c.edge);
          for(const u of [.077,.408])diamond(b,u*s,y-.27,.107,.045,.049,'#dab576');
        }
      });
      b.beam([s*1.32,1.82,.086],[s*1.32,2.456,1.258],.034,timber,6);
    }
    const tints=['#d29843','#b27139','#e9bc70','#97643b','#c59a55'];
    for(let row=0;row<4;row++){
      const y=.415+row*.515;
      b.box(0,y,.198,2.245,.066,.318,'#835633');
      if(c===screens[3] && row%2===0) {
        for(let i=0;i<3;i++){
          const px=(i-1)*.651, cloth=['#a45538','#d6a460','#ae7758'];
          b.cyl(px,y+.164,.222,.122,.122,.584,cloth[(i+row)%3],8,0,0,PI/2);
          for(const s of [-1,1])panel(b,px+s*.19,y+.164,.351,.037,.165,lime);
        }
        continue;
      }
      for(let i=0;i<5;i++){
        if((i+3*row)%7===2)continue;
        const h=.266+.163*cos(i*4+row)**2;
        brassware(b,(i-2)*.42,y+.033,.211,h,tints[(i+row*2)%5],(row+i)%3===1);
      }
    }
    b.box(0,2.85,.089,2.87,.153,.414,c.wood);
    awning(b,2.79,2.908,2.468,.165,1.325,'#bc8a56','#ecd6ab',.72);
    wallLamp(b,-1.956,2.868);
    for(const [px,h,r] of [[-.912,.756,.252],[-.438,.521,.18],[.972,.612,.223]]){
      basket(b,px,.321,.521,r,h,px<0);
      b.shadow(px,.308,.514,r*1.43,r*1.28,.53);
    }
  });
}

// A shallow paired window breaks up the taller banks of timber bays.
// Stone shoulders and the recessed fanlights are visible from the street.
function twinWindows(b,x,base,c,lit,near) {
  for(const s of [-1,1]) {
    const px=x+s*.477;
    archPanel(b,px,base+.338,.021,.843,2.024,'#b69d82');
    archPanel(b,px,base+.421,.038,.702,1.823,c.shade);
    if(lit && s>0)b.windowPane(px,base+1.126,.044,.614,1.303,0xf4b86c);
    if(near){
      stoneArch(b,px,base+.38,.697,base+1.877,.172,.107);
      for(let i=-1;i<=1;i++)panel(b,px+i*.181,base+1.146,.084,.04,1.407,c.wood);
    } else {
      panel(b,px,base+1.19,.071,.053,1.518,c.wood);
    }
    for(const t of [.951,1.449,1.833])panel(b,px,base+t,.089,.71,.054,c.edge);
  }
  b.box(x,base+.386,.098,2.041,.145,.392,'#d4bf9d');
  b.box(x,base+.519,.117,1.826,.098,.297,c.wood);
}

// Narrow timber spandrels tie vertically stacked screens together. The
// darker void below each sill remains visible between the load brackets.
function screenLink(b,x,base,w,c,depth) {
  const z=depth*.5;
  b.box(x,base-.018,z,w-.176,.826,depth,c.shade);
  for(const s of [-1,1]){
    b.box(x+s*(w*.5-.149),base-.017,z,.122,.812,depth+.063,c.wood);
    b.box(x,base-.017+s*.262,depth+.031,w-.18,.081,.105,c.wood);
  }
  for(let i=-3;i<=3;i++){
    const px=x+i*(w-.44)/7;
    diamond(b,px,base,depth+.039,.226,.276,c.edge);
    diamond(b,px,base,depth+.042,.117,.156,c.wood);
  }
}

function hejazFacade(b,w,storeys,theme,main,near,shop) {
  const pitch=2.92, bayCount=w>9.5?3:2, spacing=(w-1.35)/bayCount;
  const variant=(Math.round(w*10)+storeys+screens.indexOf(theme))%5;
  for(let story=0;story<storeys;story++){
    const base=story*pitch;
    if(story===0) {
      for(let i=0;i<bayCount;i++){
        const x=(i+.5-bayCount/2)*spacing;
        if(i===0&&shop)brassShop(b,x,theme);
        else if(i===0&&main) {
          hejazDoor(b,x);
          if(near)wallLamp(b,x+1.21,2.77);
        }
        else {
          archPanel(b,x,.55,.026,1.54,2.12,'#c4b092');
          archPanel(b,x,.66,.035,1.28,1.84,theme.shade);
          if(near) {
            stoneArch(b,x,.576,1.293,1.838,.204,.166);
            fretwork(b,x,1.271,.076,1.176,1.171,theme,.172);
            b.box(x,1.88,.069,1.291,.073,.12,theme.wood);
            for(const s of [-1,1])b.box(x+.608*s,1.272,.065,.072,1.24,.135,theme.wood);
            for(let k=0;k<7;k++){
              const a=PI*k/6;
              b.tri([x-.023,1.909,.058],[x+.023,1.909,.058],[x+.558*cos(a),1.911+.514*sin(a),.055],theme.edge);
            }
          } else for(let r=0;r<5;r++)panel(b,x,.80+r*.21,.046,1.19,.06,theme.edge);
          b.box(x,1.46,.073,.07,1.5,.09,theme.wood);
          b.box(x,.58,.07,1.65,.10,.23,'#cfbd9c');
        }
      }
      continue;
    }
    // The narrow timber bonding courses between storeys are partly exposed
    // through pale plaster, characteristic of Red Sea coral masonry.
    panel(b,0,base-.18,.012,w-.12,.077,'#a9997e');
    if(story%2===1)b.box(0,base-.071,.029,w-.025,.124,.177,'#d4be9e');
    for(let i=0;i<bayCount;i++){
      const x=(i+.5-bayCount/2)*spacing;
      const bayW=Math.min(spacing-(variant===1?.169:.398),3.42);
      const tall=variant===0 || variant===2 || variant===3 && i===0;
      const flush=(!main && (story+i+variant)%3!==1) ||
        (variant===1 && i===0 || variant===4 && story%2===0) ||
        (story===storeys-1 && !tall && storeys>3);
      if(flush){
        twinWindows(b,x,base,theme,(i+story+variant)%3===1,near && story<=2);
        continue;
      }
      const detail=near && (story===1 || main && story===2);
      if(tall && story>1 && main)screenLink(b,x,base,bayW,theme,detail?.823:.573);
      roshan(b,x,base+.26,bayW,2.25,theme,detail);
    }
  }
}

function weatheredCorner(b,w,h,r,near) {
  const stone=['#c6b095','#a98c6e','#cfb79a','#b8a28b','#d1bda5','#ac947a'];
  // Exposed coral courses alternate with the wooden ties under the lime.
  // Recess the joints and break off only short runs near the street corners.
  if(near){
    const wear=detailSeed(w+31,h+157);
    const rows=Math.floor(h/2.92);
    for(let k=1;k<rows;k++){
      const dir=k%2===0?1:-1;
      const y=k*2.92-.18,span=.46+wear()*.428;
      const a=(w*.5-.042)*dir;
      const point=(dx,dy,z)=>[a-dx*dir,y+dy,z];
      for(let layer=-2;layer<=2;layer++){
        let off=0,extent=span*(.63+.47*wear()-.134*Math.abs(layer));
        while(off<extent-.079){
          const end=Math.min(extent,off+.181+.361*wear());
          const dy=layer*.163-.066, top=dy+.131+.034*wear(),z=.022+.027*wear();
          const low=point(off+.011,dy,z),high=point(end-.024,top,z+.003);
          b.quad(low,point(end-.006,dy+.014,z),high,point(off+.019,top-.018,z+.009),
            stone[Math.floor(wear()*stone.length)]);
          b.quad(high,point(end-.006,dy+.014,z),point(end+.009,dy,.002),point(end+.015,top,.002),'#947a5a');
          off=end+.006;
        }
      }
      const reach=span+.386;
      b.box(a-dir*.5*reach,y,.056,reach,.094,.083,'#815f42');
      b.tri(point(span,.085,.106),point(reach,-.132,.105),point(reach+.174,.097,.103),'#ddc9ac');
      for(const x of [.096,.269,.461])panel(b,a-dir*x,y,.103,.023,.036,'#554635');
    }
  }
  for(const s of [-1,1]){
    const rows=3+Math.floor(r()*8);
    for(let row=0;row<rows;row++){
      let inset=.026;
      const limit=.34+.92*(1-row/rows)**2+.39*r(), y=.525+.176*row;
      while(inset<limit){
        const length=Math.min(limit-inset,.218+.36*r());
        if(length<.082)break;
        const x=s*(w/2-inset), end=x-length*s;
        const z=.014+.012*r();
        const a=[x-s*.018,y+.008,z],d=[x-s*.041,y+.165,z];
        const e=[end,y+.129+.038*r(),z],f=[end+.035*s,y+.02,z];
        b.quad(a,d,e,f,stone[Math.floor(r()*stone.length)]);
        b.quad(a,f,[end+.03*s,y,.003],[x-s*.02,y,.003],'#977e66');
        inset+=length+.006;
      }
    }
    if(near){
      for(let i=1;i<h/2.92;i++) {
        const y=i*2.92-.19, x=s*(w*.5-.348-.43*r());
        fissure(b,x,y,()=>.016,.74+.93*r(),r,'#9d856e');
        b.tri([x-.19,y-.055,.017],[x+.187,y-.054,.017],[x-.064,y-.59*r()-.076,.017],'#c5ae97');
        b.box(x,y,.037,.139,.112,.136,'#7e5941');
      }
    }
  }
}

// The worn kerb follows each house, including its small turn away from the
// centre of the lane. Lightly chipped top edges fade into dust on the outside.
function doorSetts(b,w,r) {
  const tones=['#b1987e','#bcaa95','#c3ab91','#bfa386','#b09c88','#ccaf91'];
  for(let row=0;row<3;row++) {
    const z=.073+row*.339;
    let x=-w/2+.1*r();
    while(x<w/2-.19) {
      const end=Math.min(w/2,x+.423+.441*r()), y=.197+(2-row)*.009+.007*r();
      const chip=.032+r()*.054, far=z+.265+.06*r();
      const pts=[[x+.01,y,z],[end-.04,y,z+.016],[end-.007,y,far-chip],
        [end-chip,y,far],[x+chip,y,far-.01],[x+.009,y,far-.078]];
      b.mesh(pts,[[0,1,2,3,4,5]],tones[Math.floor(r()*tones.length)]);
      b.quad(pts[3],pts[4],[x+chip,.184,far],[end-chip,.184,far+.01],'#91785e');
      x=end;
    }
  }
}

function merchantHouse(b,x,z,w,d,storeys,yaw,themeIndex,stoneIndex,roofRoom=true,shop=false) {
  const y=b.ground(x,z)-.19, h=storeys*2.92;
  const c=coral[stoneIndex], col=screens[themeIndex], near=z>-19, r=detailSeed(x,z);
  b.group(x,y,z,yaw,()=> {
    b.block(0,0,w,d);
    footing(b,w,d,'#978169');
    b.box(0,h/2,0,w,h,d,c);
    b.box(0,.26,0,w+.13,.52,d+.14,'#c5b094');
    b.group(0,0,d/2,0,()=>{
      hejazFacade(b,w,storeys,col,true,near,shop);
      weatheredCorner(b,w,h,r,near);
      if(near)doorSetts(b,w,r);
    });
    // In the cross street, the second facade faces the arch. Elsewhere it
    // faces a visitor arriving along the main street.
    const side = Math.abs(yaw)<.4 ? -Math.sign(x) : -Math.sign(yaw);
    b.group(side*w/2,0,0,side*Math.PI/2,()=>{
      hejazFacade(b,d,storeys,col,false,near,false);
      weatheredCorner(b,d,h,r,near);
    });
    // Interrupted wooden ties are visible where the render has flaked
    // off. The unit above has its own setback and a projecting eaves line.
    b.box(0,h-.13,0,w+.23,.15,d+.22,'#c8b799');
    b.box(0,h+.07,0,w+.29,.17,d+.28,'#ecddbd');
    for(const k of [-1,1]){
      b.box(0,h+.37,k*(d/2-.075),w,.58,.22,c);
      b.box(k*(w/2-.08),h+.37,0,.23,.58,d,c);
    }
    if(roofRoom){
      const width=w*(.52+.23*r()), depth=d*(.49+.212*r()), top=2.68+.417*r();
      const dx=(w-width)*(.47-r()), dz=-(d-depth)*.24;
      b.box(dx,h+top/2,dz,width,top,depth,c);
      b.box(dx,h+top+.073,dz,width+.251,.188,depth+.254,'#dac8ad');
      decoration(b,dx,h,dz+depth/2,0,()=>{
        twinWindows(b,width*.184,.14,col,false,false);
        b.box(-width*.231,1.17,.059,1.154,2.205,.134,col.shade);
        for(let j=0;j<8;j++)panel(b,-width*.231,.39+.231*j,.135,1.086,.174,col.wood);
        b.box(0,top-.21,.18,width+.166,.108,.616,col.wood);
        for(let j=0;j<9;j++)b.box((j-4)*width/9,top-.328,.13,.096,.138,.561,col.shade);
      });
    }
    if(near || z<-23){
      // Lighter open screens on the accessible roofs allow a breeze above
      // the heavy storeys below. They vary with the plot and roof room.
      const screenW=w*(.397+.369*r()), left=(w-screenW)*(r()-.5);
      const high=.743+.614*r();
      decoration(b,left,h+.602,d*.5-.17,0,()=>{
        b.box(0,high,0,screenW+.15,.114,.221,col.wood);
        for(let j=0;j<=5;j++)b.box((j/5-.5)*screenW,high*.5,0,.092,high,.122,col.wood);
        for(let j=0;j<5;j++)fretwork(b,(j/5-.4)*screenW,high*.51,.036,screenW/5-.042,high-.064,col,.172);
      });
    }
    if(near && z>0){
      const px=w*.37,pz=d/2-.61;
      clayJar(b,px,h+.11,pz,.82,'#976042');
      pottedPalm(b,px,h+.93,pz,3.95);
      for(let i=0;i<7;i++){
        const fx=px-.86-.144*i;
        b.leafSpray([fx,h+.66+.13*sin(5*i),d*.5],i*.51,.395,.62,.3,.28,3,
          i%2?'#66843b':'#779450');
      }
    }
  });
}

// Folded cloth samples hang from the stalls' crosspieces. Keep their
// hems inside the existing counter footprint, clear of the walking lane.
function drapery(b,cx,top,depth,w,h,tone,trim,seed) {
  const fabric=(u,v,rise=0)=>{
    const fold=sin(23*u+.61*v+seed)+.43*cos(39*u-.547*v);
    return [cx+w*(u-.5)*(1-.126*v)+.016*sin(6*v+seed),
      top-h*v-.033*sin(PI*u)*v-.018*fold*v,
      depth+.058+.056*fold*(.142+.871*v)+.035*sin(6*v+seed)+rise,
      .765+.133*fold+.105*v];
  };
  b.patch(cx,depth,22,5,tone,fabric);
  for(const [v,band] of [[.115,.023],[.762,.048],[.891,.021],[.959,.018]])
    b.patch(cx,depth,22,1,trim,(u,t)=>fabric(u,v+t*band,.009));
  for(let k=0;k<21;k++){
    const a=fabric(k/21,1),end=fabric((k+.66)/21,1);
    b.tri(a,end,[a[0]+.018,a[1]-.047-.034*sin(k*4)**2,a[2]+.008],trim);
  }
}


function marketStand(b,x,z,yaw,baseColor,trim,stock) {
  const y=b.ground(x,z), w=3.4,d=1.65;
  b.group(x,y,z,yaw,()=>{
    for(const u of [-1,1]) for(const v of [-1,1]){
      const high=v<0?2.77:2.36;
      b.beam([u*w/2,0,v*d/2],[u*w/2,high+.09,v*d/2],.048,timber,7);
    }
    for(const s of [-1,1]) b.beam([-w/2,s<0?2.77:2.36,s*d/2],[w/2,s<0?2.77:2.36,s*d/2],.043,timber,7);
    awning(b,w+.25,2.833,2.389,-d/2-.06,d/2+.051,baseColor,trim,z);
    b.shadow(0,0,.05,w*.81,d*1.194,.5);
    b.box(0,.44,0,w-.2,.78,1.18,'#926a46');
    b.box(0,.85,0,w,.09,1.36,'#b6956d');
    for(let i=-6;i<=6;i++){
      panel(b,.241*i,.431,.598,.234,.745,i%3?'#926142':'#80583d');
      for(const y of [.147,.675])diamond(b,.241*i,y,.651,.038,.038,'#573729');
    }
    for(const y of [.147,.675])b.box(0,y,.619,w-.18,.081,.055,'#ac8056');
    b.beam([-.92,2.36,.82],[-.92,1.98,.82],.014,timber,6);
    lantern(b,-.92,1.78,.82,.66,false);
    b.nightLamp(-.92,1.78,.95,1.38,z>0);
    b.block(0,0,w,1.4);
    if(stock==='spice'){
      const spices=['#b45e36','#d1a245','#b47d48','#bb8d67','#928654','#a55635'];
      for(let i=0;i<6;i++){
        const px=(i%3-1)*.91, pz=(Math.floor(i/3)-.5)*.59;
        b.cyl(px,.97,pz,.27,.23,.17,'#c39c67',12);
        b.cyl(px,1.048,pz,.279,.278,.029,'#e4bb7e',12);
        b.patch(px,pz,12,3,spices[i],(u,v)=>{
          const a=u*2*PI,r=.254*(1-v*.961);
          return [px+r*sin(a),1.06+v*.187+.012*sin(a*3+i),pz+r*cos(a),.89+.12*cos(a*3+i)+v*.232];
        });
      }
      for(const s of [-1,1])basket(b,s*1.427,.891,.039,.167,.316,s===1);
    } else {
      drapery(b,1.218,2.383,.785,.703,1.082,z<-6?'#8d3d34':'#364f61','#e5c585',1);
      drapery(b,.571,2.383,.785,.488,.734,z<-6?'#426761':'#a85e44','#d8c29c',3);
      for(let i=0;i<6;i++){
        const px=(i%3-1)*.96,pz=(Math.floor(i/3)-.5)*.57;
        b.cyl(px,1.03,pz,.13,.13,.79,[trim,baseColor,'#b6835a','#a5ad8c','#77534a','#b36b51'][i],8,0,0,Math.PI/2);
        for(const v of [-1,1]) b.cyl(px+v*.28,1.03,pz,.138,.138,.036,'#ebca96',8,0,0,Math.PI/2);
      }
    }
  });
}

function soukPassage(b) {
  // A vaulted passage under an occupied upper gallery. The open arch keeps
  // a view down the street and out to the coastal horizon.
  const z=-23.8, y=b.ground(0,z), outer=6.1, r=3.85, spring=2.0, h=7.35, halfDepth=1.22, front=halfDepth+.03;
  b.group(0,y,z,0,()=> {
    for(const s of [-1,1]){
      const w=outer-r;
      b.box(s*(r+w/2),h/2,0,w,h,halfDepth*2,coral[2]);
      b.block(s*(r+w/2),0,w,halfDepth*2);
      b.box(s*(r+.16),spring-.09,0,.42,.19,halfDepth*2+.24,'#c3a98a');
      b.group(s*4.91,0,halfDepth,0,()=>{
        archPanel(b,0,.33,.021,1.28,2.89,'#b69a79');
        archPanel(b,0,.44,.034,1.037,2.61,'#49382e');
        fretwork(b,0,1.413,.067,.944,1.81,screens[2],.172);
        b.box(0,.401,.123,1.23,.108,.327,'#bd9f7b');
        wallLamp(b,0,3.928);
      });
    }
    const n=27;
    for(let i=0;i<n;i++){
      const a=i*Math.PI/n, t=(i+1)*Math.PI/n;
      const x0=Math.cos(a)*r,y0=spring+Math.sin(a)*r,x1=Math.cos(t)*r,y1=spring+Math.sin(t)*r;
      for(const s of [-1,1]) b.quad([x1,y1,s*halfDepth],[x0,y0,s*halfDepth],[x0,h,s*halfDepth],[x1,h,s*halfDepth],coral[2]);
      b.quad([x0,y0,halfDepth],[x1,y1,halfDepth],[x1,y1,-halfDepth],[x0,y0,-halfDepth],'#b9a286');
      const depth=front+.027*cos(i*7);
      const p=[x1,y1,depth], q=[x0,y0,depth];
      b.quad(p,q,[(r+.32)*cos(a),spring+(r+.32)*sin(a),depth],[(r+.32)*cos(t),spring+(r+.32)*sin(t),depth],
        ['#ecdbba','#dac4a3','#dbc8ad','#d7c1a0'][i%4]);
      b.quad(p,q,[x0,y0,halfDepth],[x1,y1,halfDepth],'#a88c71');
    }
    b.box(0,h-.06,0,outer*2,.14,halfDepth*2,coral[1]);
    b.box(0,h+.29,0,outer*2,.57,halfDepth*2,coral[1]);
    b.box(0,h+.63,0,outer*2+.32,.15,halfDepth*2+.3,'#c7b393');
    for(const xx of [-4.7,-2.35,0,2.35,4.7])
      decoration(b,xx,h-1.04,halfDepth,0,()=>roshan(b,0,0,2.219,1.253,screens[0],xx===0));
    // A single slash of shadow marks the whole bridge cornice. Within
    // the vault, radial limestone seams and a keystone follow the intrados.
    b.box(0,8.014,1.667,12.201,.165,1.719,'#775339');
    b.box(0,8.127,1.667,12.374,.096,1.844,'#b08c5d');
    b.box(0,8.199,1.667,12.519,.063,1.992,'#e6d3ae');
    for(let i=0;i<=31;i++){
      const px=(i-15.5)*.39;
      b.box(px,7.944,2.476,.143,.118,.238,'#9f825d');
      b.tri([px-.073,7.921,2.595],[px+.073,7.921,2.595],[px,7.825,2.594],'#86613f');
    }
    for(let i=1;i<n;i++){
      const a=PI*i/n;
      const u=(angle,z)=>[cos(angle)*(r-.01),spring+sin(angle)*(r-.01),z];
      b.quad(u(a-.003,-halfDepth),u(a-.003,halfDepth),u(a+.003,halfDepth),u(a+.003,-halfDepth),'#88735f');
    }
    b.box(0,spring+r+.167,front+.061,.409,.384,.167,'#eadac2');
    diamond(b,0,spring+r+.178,front+.153,.247,.237,'#a4855b');
  });

  // Beyond the arch, two shade cloths span the rear corners of the existing
  // houses and open up towards the quay. Keep the central slit open to the sky.
  const tie=(u,v)=>[-5.98+11.68*u+v*(-2.70+8.87*u),
    6.026+.483*v+.38*u-.914*sin(PI*u)-.22*sin(PI*v),-29.72-.13*u-v*(3.48+5.88*u)];
  for(const v of [0,1]) for(let j=0;j<12;j++)b.beam(tie(j/12,v),tie((j+1)/12,v),.022,'#765138',4);
  for(const [left,right,tint] of [[0,.369,'#caa373'],[.634,1,'#af7b51']]){
    b.patch(0,-32,18,7,tint,(s,t)=>{
      const u=left+(right-left)*s;
      const [x,y,z]=tie(u,t);
      return [x+.19*cos(PI*s)*sin(PI*t),y+.08*cos(7*PI*s)*sin(PI*t),z,
        .92+.094*sin(15*PI*s)+.072*sin(11*t+s)];
    });
  }
  const [lx,ly,lz]=tie(.5,1);
  b.beam([lx,ly,lz],[lx,ly-.35,lz],.018,timber,5);
  lantern(b,lx,ly-.62,lz,1.12,false);
  b.nightLamp(lx,ly-.62,lz,1.33);
}

function lantern(b,x,y,z,scale,lit) {
  const r=.178*scale, h=.38*scale;
  b.cyl(x,y-h*.60,z,r*1.22,r*.67,h*.22,'#af8554',6);
  b.cyl(x,y,z,r,r,h,lit?'#f9c679':'#e0b47d',6);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3, xx=x+Math.sin(a)*r,zz=z+Math.cos(a)*r;
    b.beam([xx,y-h/2,zz],[xx,y+h/2,zz],.014*scale,'#826342',5);
  }
  b.cyl(x,y+h*.66,z,r*.42,r*1.24,h*.32,'#9a744e',6);
  b.cyl(x,y+h*.88,z,r*.15,r*.42,h*.15,'#c8a46d',6);
}

function lights(b,z,delta,left,right,high) {
  const n=16, y=b.ground(0,z);
  // Each cable meets a timber post at both ends.
  for(const [x,zz] of [[left,z],[right,z+delta]]){
    const f=b.ground(x,zz);
    b.beam([x,f,zz],[x,y+high+.14,zz],.079,timber,8);
  }
  function point(t) {return [left+(right-left)*t,y+high-1.08*4*t*(1-t),z+delta*t];}
  for(let i=0;i<n;i++){
    const a=point(i/n),e=point((i+1)/n);
    b.beam(a,e,.017,'#6d5b47',4);
    if(i%3===1){
      b.beam(a,[a[0],a[1]-.12,a[2]],.016,'#79644d',4);
      b.rock(a[0],a[1]-.20,a[2],.073,.095,.073,'#ffe3a4',0);
      // The newly lit bulbs follow the actual sag of each cable.
      b.glow(a[0],a[1]-.20,a[2],1.34,0xffbb54,b.index);
    }
  }
}

function lampPost(b) {
  const x=2.25,z=4.9,y=b.ground(x,z);
  const postX=x+1.04, top=y+2.85;
  b.beam([postX,y,z],[postX,top+.17,z],.092,'#756147',8);
  b.beam([postX+.09,top,z],[x-.15,top,z],.068,'#967551',8);
  b.beam([postX,y+2.13,z],[x+.28,top,z],.048,'#94734f',7);
  b.beam([x,top,z],[x,y+2.42,z],.017,'#88704d',6);
  lantern(b,x,y+2.05,z,1.0,false);
  b.cyl(postX,y+.13,z,.15,.20,.26,'#c8ae89',8);
  b.block(postX,z,.26,.26);
}

function minaret(b,x,z) {
  const base=b.ground(x,z)-.21;
  b.group(x,base,z,0,()=> {
    b.box(0,2.05,0,3.4,4.1,3.4,coral[2]);
    b.group(0,.21,1.7,0,()=>hejazDoor(b,0));
    b.box(0,4.025,0,3.68,.172,3.71,'#b89472');
    // A tapered coral shaft has a recessed drum and a light timber
    // gallery. The narrow upper lantern clears the roof line of the souk.
    b.cyl(0,7.166,0,1.08,1.394,6.211,coral[1],20);
    for(const y of [4.225,6.172,9.283]) {
      const r=1.417-(y-4)*.051;
      b.cyl(0,y,0,r+.061,r+.032,.123,'#b48e69',20);
      b.cyl(0,y+.113,0,r+.092,r+.087,.086,'#f1e1c8',20);
    }
    b.cyl(0,10.174,0,1.728,1.126,.55,'#cfb18c',16);
    b.cyl(0,10.466,0,1.817,1.729,.131,'#e2cfb3',16);
    b.cyl(0,12.539,0,.783,.959,4.19,coral[1],16);
    for(let j=0;j<16;j++){
      const a=j*2*PI/16;
      decoration(b,0,0,0,a,()=>{
        b.beam([0,9.428,1.041],[0,10.436,1.796],.074,timber,5);
        b.box(0,10.976,1.714,.073,.899,.068,'#66432c');
        b.box(.328,11.411,1.648,.687,.097,.117,'#825636',PI/16);
        for(let k=1;k<6;k++){
          const dx=.109*k;
          b.beam([dx,10.531,1.714-.199*dx],[dx,11.389,1.714-.199*dx],.023,'#886243',4);
        }
        if(j%2===1)archPanel(b,0,12.177,.898,.376,1.524,'#665340');
      });
    }
    b.cyl(0,14.618,0,1.15,.825,.296,'#caae89',16);
    b.cyl(0,14.826,0,1.163,1.149,.165,'#f4ecdf',16);
    b.cyl(0,15.712,0,.683,.729,1.706,coral[0],12);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      decoration(b,sin(a)*.713,15.102,cos(a)*.713,a,()=>archPanel(b,0,0,.018,.31,1.161,'#705138'));
    }
    b.cyl(0,16.478,0,.851,.803,.191,'#c6a780',12);
    b.cyl(0,17.096,0,.341,.85,1.117,'#7c9284',16);
    b.cyl(0,17.843,0,.027,.341,.409,'#66847b',16);
    b.beam([0,17.85,0],[0,18.851,0],.043,'#c59249',7,.017);
    for(let k=0;k<3;k++)b.rock(0,18.153+.216*k,0,.147-.03*k,.109,.147-.03*k,'#c09054',0);

    b.block(0,0,3.3,3.3);
  });
}

// The animated shop shutter pivots around a fixed hinge in encounters.js.
// The limestone cheeks meet the angled house rather than ending in midair.
function shutterRecess(b) {
  decoration(b,6.95,b.ground(6.95,-10.618),-10.618,-PI/2,()=>{
    b.box(0,1.33,-.629,1.417,2.66,.308,'#4b3626');
    b.box(0,1.328,-.459,1.073,2.598,.063,'#261d18');
    for(const s of [-1,1]){
      b.box(s*.602,1.335,-.353,.238,2.734,.755,'#d2bda2');
      b.box(s*.541,1.326,.034,.091,2.631,.116,'#37706b');
      b.box(s*.59,2.618,-.264,.36,.116,.77,'#e3d2b4');
    }
    b.box(0,2.727,-.314,1.695,.141,.898,'#ba9d79');
    b.box(0,2.819,-.312,1.778,.068,1.012,'#e5d5be');
    for(let j=0;j<3;j++){
      b.box(0,.496+j*.515,-.282,.972,.054,.394,timber);
      for(const s of [-1,1])brassware(b,s*.194,.527+j*.515,-.306,.26+.07*j,'#bb8a4d',false);
    }
  });
}

// Cane mats over the narrow shop walks hang off cantilevered beams. Small
// splits in the roof and spaces between battens break the shade below.
function shopWalk(b,x,z,yaw,w,d) {
  const r=detailSeed(x,z);
  decoration(b,x,b.ground(x,z),z,yaw,()=>{
    const height=3.013;
    const at=(u,t)=>[w*(u-.5),height-.161*t-.039*sin(t*PI),d*t];
    for(let i=0;i<=5;i++){
      const u=i/5;
      b.beam(at(u,-.105),at(u,1.04),.067,'#5f3d28',5);
      if(i===0 || i===5){
        b.beam(at(u,.546),[w*(u-.5),height-.63,.064],.054,timber,5);
      }
    }
    b.beam(at(0,1),at(1,1),.095,timber,7);
    for(let i=0;i<29;i++){
      if(i===7 || i===18)continue;
      const left=-.039*r(), width=1-left+.014*r();
      b.patch(0,d*.5,13,1,i%4?'#be915c':'#946741',(u,v)=>{
        const [x,y,z]=at(left+width*u,(i+.855*v)/29);
        return [x,y+.061+.043*sin(u*19)+.021*r(),z+.012*cos(u*13+i),.734+.34*r()];
      });
    }
    const fringe=(u,v)=>{
      const [x,y,z]=at(u,1), wave=sin(PI*u*5)**2;
      return [x,y-.042-v*(.106+.137*wave),z+.094+v*.019*cos(39*u),.69+.13*wave+.16*v];
    };
    b.patch(0,d,54,3,yaw>0?'#b78a5b':'#748c7d',fringe);
    b.patch(0,d,54,1,'#efc394',(u,v)=>{
      const [x,y,z]=fringe(u,.78+.145*v);
      return [x,y,z+.011,.98];
    });
    for(let i=0;i<36;i++){
      const [x,y,z]=fringe((i+.53)/36,1);
      b.tri([x-.016,y+.013,z],[x+.015,y+.013,z],[x-.013,y-.056*r()-.043,z+.011],'#caa376');
    }
    if(z>8){
      // One shaded bay of the approach has a rail of dyed cloth. The
      // rail sits just inside the mat, well back from the lantern quest.
      const dir=x>0?1:-1;
      const t=.47, y=at(.4,t)[1],front=t*d;
      b.beam([-w*.5,y-.048,front],[w*.5,y-.048,front],.039,timber,6);
      for(let i=0;i<3;i++) {
        const dx=(.419-i*.099)*w*dir;
        const cloth=x>0?['#85553e','#37595a','#c6a677']:['#a39972','#934932','#3c4f58'];
        drapery(b,dx,y-.019,front,w*(.082+.004*i),.852+r()*.571,cloth[i],'#d8ba8b',r()*4);
      }
    }
    b.shadow(0,0,d*.399,w*.709,d*.884,.298);
  });
}

// Two stitched canvas runs are hung on sagging ropes fixed high in the
// masonry. Keep an opening between them over the riding line and lantern.
function soukShade(b,x1,x2,z1,z2,span,y) {
  const r=detailSeed(x1,z1);
  const drop=z1>0?1.42:.927;
  const at=(t,v)=>[x1+(x2-x1)*t,y+.383*t-.169*v-drop*4*t*(1-t),z1+(z2-z1)*t-span*v];
  for(const v of [0,1]){
    for(let i=0;i<18;i++)b.beam(at(i/18,v),at((i+1)/18,v),.024,'#7a5736',4);
  }
  for(const [a,e,c] of [[.025,.383,'#cca678'],[.546,.979,'#ad8d68']]){
    const sample=(s,t)=>{
      const u=a+(e-a)*s, [x,h,z]=at(u,t);
      const sag=sin(t*PI), folds=.047*sin(43*s+5*t)+.029*cos(17*s-4*t);
      const pull=(a<.1?.308:-.691)*sag;
      return [x+.219*cos(s*PI)*sag+pull,h+sag*(folds-.271-.087*sin(PI*s)),z,
        .87+.064*cos(38*s+4*t)+.14*r()];
    };
    b.patch(a*x2,z1,29,12,c,sample);
    for(let i=0;i<=6;i++){
      const s=i/6, before=i===6?s-.008:s;
      b.patch(0,z1,1,9,i===0 || i===6?'#77614e':'#ddbb8c',(p,t)=>{
        const [x,y,z]=sample(before+.008*p,t);
        return [x,y-.012,z,.95];
      });
    }
    for(const s of [0,1])for(let j=0;j<8;j++)b.beam(sample(s,j/8),sample(s,(j+1)/8),.021,'#886940',4);
  }
}

function quayWarehouse(b) {
  // A low loading bay breaks the sight line beyond the residential street.
  // Its western jamb stays outside the riding lane. The ticket is north of it.
  const x=8.966, z=-42.05, y=b.ground(x,z), w=8.76,d=7.814,h=6.172;
  b.group(x,y,z,-.168,()=>{
    b.block(0,0,w,d);
    footing(b,w,d,'#a58867');
    b.box(0,h*.5,0,w,h,d,'#cbb497');
    b.box(0,h,0,w+.237,.238,d+.277,'#e1ceb0');
    b.box(0,h+.394,0,w,.661,d,'#d4bea0');
    decoration(b,0,0,d/2,0,()=>{
      for(const s of [-1,1]){
        const px=s*2.09;
        stoneArch(b,px,.062,2.817,1.976,.34,.252);
        archPanel(b,px,0,.042,2.946,3.429,'#3d3026');
        for(let j=-4;j<=4;j++){
          const high=1.929+Math.sqrt(Math.max(0,1.96-(.296*j)**2));
          panel(b,px+j*.296,high/2,.069,.284,high,j%3?'#7e5136':'#63422d');
        }
        for(const height of [.477,1.479,2.567])b.box(px,height,.103,2.73,.139,.121,'#583724');
        roshan(b,px,4.099,2.462,1.339,screens[2]);
      }
      weatheredCorner(b,w,h,detailSeed(x,z),false);
    });
    decoration(b,-w/2,0,0,-PI/2,()=>{
      for(let k=-1;k<=1;k++){
        twinWindows(b,k*2.377,3.219,screens[2],k===1,false);
        stoneArch(b,k*2.377,.274,1.643,1.986,.178,.221);
        archPanel(b,k*2.377,.259,.025,1.837,2.594,'#3e332b');
        for(let j=0;j<8;j++)panel(b,k*2.377,.526+.214*j,.042,1.482,.16,'#654532');
      }
    });
  });
  const bags=[[6.821,-36.4],[7.512,-36.678],[8.13,-36.956]];
  for(const [x,z] of bags) {
    const y=b.ground(x,z);
    basket(b,x,y,z,.364,.772);
    b.shadow(x,y,z,.543,.497,.392);
  }
  b.block(7.511,-36.674,2.134,.72,.35);
}

// The walls visible through cross streets include shuttered storage rooms
// and a few taller rear houses, with simpler carpentry away from the rider.
function backLane(b,x,z,w,d,h,index) {
  const y=b.ground(x,z)-.16, c=coral[index], wood=screens[index];
  const yaw=x<0?PI/2+.124:-PI/2-.078;
  b.group(x,y,z,yaw,()=>{
    b.block(0,0,d,w);
    footing(b,d,w,'#ad9577');
    b.box(0,h/2,0,d,h,w,c);
    b.box(0,h-.127,0,d+.3,.172,w+.3,'#d4bea0');
    b.box(0,h+.24,0,d,.626,w,c);
    decoration(b,0,0,w/2,0,()=>{
      for(const xx of [-d*.251,d*.238]){
        panel(b,xx,1.411,.021,1.791,2.82,wood.shade);
        for(let j=0;j<8;j++)panel(b,xx,.44+.295*j,.054,1.729,.243,wood.wood);
        roshan(b,xx,h-3.0,2.249,2.06,wood);
        if(h>8.85)twinWindows(b,xx,3.292,wood,false,false);
      }
      b.box(0,2.983,.129,d-.12,.233,.482,'#b09b81');
    });
    const s=-Math.sign(yaw);
    decoration(b,s*d/2,0,0,s*PI/2,()=>{
      for(const xx of [-w*.237,w*.247]){
        twinWindows(b,xx,h-2.927,wood,false,false);
        if(h>8.61)twinWindows(b,xx,3.034,wood,false,false);
      }
    });
  });
}

export function buildJeddah(b) {
  const side=Math.PI/2;
  merchantHouse(b,-11.8,11.8,7.35,7.8,4,side+.06,2,2);
  merchantHouse(b,12.2,14.6,7.8,7.1,3,-side-.055,1,1,false,true);
  merchantHouse(b,11.35,2.8,9.6,8.6,5,-side+.026,0,0);
  merchantHouse(b,-10.9,-1.6,9.1,7.8,4,side-.06,3,1,true,true);
  merchantHouse(b,11.6,-10.8,9,7.95,3,-side-.035,2,3);
  merchantHouse(b,-11.3,-13.9,8.5,8.4,5,side+.035,1,0);
  merchantHouse(b,-10.35,-24.9,9.3,9.1,4,.06,0,2);
  merchantHouse(b,10.2,-25.2,9.4,8.9,4,-.045,3,1);
  merchantHouse(b,-13,-37.2,8.9,7.7,2,side+.11,2,3,false);
  merchantHouse(b,16.5,-42.6,8.4,7.8,2,-side-.19,0,1,false);
  // Rear terraces fill the long views through the spaces between the houses.
  for(const plot of [[-24,5,9,7,9.625,0],[-21,-8,7,8,11.471,1],
    [23,0,9,8,10.482,2],[23,-16,10,7.2,13.265,1],[-24,-27,7.8,9,7.6,3],
    [25,-32,8.2,8,8.8,1],[-23,14.46,9.6,8.941,14.08,2],[21,10.5,8.7,8.47,12.143,3]]) {
    backLane(b,...plot);
  }
  shutterRecess(b);
  shopWalk(b,-8.131,11.919,side+.06,6.745,3.096);
  shopWalk(b,8.82,14.861,-side-.055,6.847,3.575);
  shopWalk(b,-7.238,-1.832,side-.06,7.863,2.94);
  shopWalk(b,7.262,2.324,-side+.026,7.385,2.845);
  shopWalk(b,7.891,-12.318,-side-.035,5.889,3.016);
  soukShade(b,-8.316,8.957,14.842,15.468,4.236,8.44);
  soukShade(b,-7.518,8.059,-10.556,-8.441,4.494,7.968);
  quayWarehouse(b);
  soukPassage(b);
  minaret(b,-7.0,-47.1);
  marketStand(b,-5.9,4.65,side-.055,'#967955','#d7c29c','spice');
  marketStand(b,5.9,-3.9,-side+.05,'#657c71','#d1ccaa','cloth');
  marketStand(b,-5.8,-9.15,side+.05,'#ae7363','#e1c4a0','cloth');
  marketStand(b,6.18,-15.55,-side-.04,'#567976','#d5cba7','spice');
  lights(b,10.8,-2.6,-6.35,6.65,5.76);
  lights(b,-4.5,-2.7,-6.1,6.31,5.27);
  lights(b,-18.0,-2.9,-6.19,6.35,5.85);
  lampPost(b);
  for(const [x,z,h] of [[-7.4,13.7,.71],[-7.4,12.85,.95],[7.02,8.8,.62],[7.0,8.13,.82],[-7.71,-28.7,1.17],[6.95,-13.9,.86]]) {
    const y=b.ground(x,z);
    b.shadow(x,y+.019,z,h*.48,h*.42,.42);
    clayJar(b,x,y,z,h,'#a4785c');
    if(h>.76)pottedPalm(b,x,y+h,z,2.09*h);
  }
  for(const [x,z,h] of [[15.4,22,7.25],[-20.7,17.7,7.8],[-24,-34.6,7.7],[25,-40.6,8.9],[8.2,-51.4,7.45]]) b.palm(x,b.ground(x,z),z,h);
}
