import * as T from './vendor/three.js';
import { joint, makePerson } from './traveller.js';

const tau=Math.PI*2;
const {clamp,lerp,smoothstep}=T.MathUtils;
const slate=0x556675, ash=0x849396, ink=0x354550, cream=0xe9dab5;
const ochre=0xc09863, gold=0xe3b153, saddle=0x81583f, sea=0x386b6c;
const flightPlumes=[
  [0x536370,0x697983,0x3f4e5a,0x9aa5a0], [0x607280,0x76868c,0x465663,0xa2aaa2],
  [0x586a78,0x71808a,0x40505a,0x929c9d], [0x626e75,0x7a8588,0x4a555f,0xb1b4a8],
];
const tailPlumes=[
  [0x8a8174,0xa39b86,0x59636a,0xd4cbb0], [0x767d7e,0x909690,0x515f65,0xc4c5b2],
];
const mirror=(s,p)=>[p[0]*s,p[1],p[2]];

// The vane has an arched shaft and dissimilar inner and outer webs.
// The lower surface carries the lighter, barred pattern visible in a bank.
function feather(b,side,from,to,width,palette,kind,order) {
  const dx=to[0]-from[0], dz=to[2]-from[2], length=Math.hypot(dx,dz);
  const nx=-dz/length,nz=dx/length;
  const stops=kind==='tail'?[0,.22,.41,.48,.62,.68,.83,.91,.966,1]:
    kind==='primary'?[0,.24,.48,.65,.73,.86,.94,1]:[0,.30,.57,.80,.91,1];
  const section=t=>{
    const wave=Math.sin(Math.PI*t);
    const w=width*(.045*(1-t)+wave**.63);
    const sweep=(order%3-1)*length*.019*wave;
    const x=from[0]+dx*t+nx*sweep;
    const y=lerp(from[1],to[1],t)+.053*wave;
    const z=from[2]+dz*t+nz*sweep;
    const skew=kind==='primary'?.61:.85;
    const m=(px,py,pz)=>[side*px,py,pz];
    return {l:m(x+nx*w,y-.23*w,z+nz*w), r:m(x-nx*w*skew,y-.18*w,z-nz*w*skew),
      ridge:m(x,y+.035*w,z), below:m(x,y-.39*w-.008*wave,z),
      line:m(x-nx*.0075*(1-t),y+.037*w+.0015,z-nz*.0075*(1-t))};
  };
  let a=section(0);
  for(let i=1;i<stops.length;i++) {
    const t=stops[i], e=section(t), tip=i===stops.length-1, underbar=i%3===0;
    const band=kind==='tail' && (i===3 || i===5 || i===7);
    const left=tip?palette[3]:band||t>.9?palette[2]:palette[0];
    const right=tip?palette[3]:band||t>.9?palette[2]:palette[1];
    if(tip) {
      b.tri(a.l,a.ridge,e.ridge,left); b.tri(a.ridge,a.r,e.ridge,right);
      b.tri(a.r,a.below,e.ridge,palette[3]); b.tri(a.below,a.l,e.ridge,palette[3]);
    } else {
      b.quad(a.l,a.ridge,e.ridge,e.l,left); b.quad(a.ridge,a.r,e.r,e.ridge,right);
      b.quad(a.r,a.below,e.below,e.r,underbar?0x8d8e83:0xd0c8a9);
      b.quad(a.below,a.l,e.l,e.below,underbar?0x7e817a:0xbcbcab);
      if (kind!=='secondary' && i>1 && t<.91) b.quad(a.line,a.ridge,e.ridge,e.line,palette[3]);
    }
    a=e;
  }
}

// Short, overlapping feathers on the mantle and wing coverts. A paler
// crescent at each edge reads at chase-camera distance.
function covert(b,side,x,y,z,dx,dy,dz,w,tint,edge) {
  const l=Math.hypot(dx,dz), nx=-dz/l,nz=dx/l;
  const root=mirror(side,[x,y,z]), tip=mirror(side,[x+dx,y+dy,z+dz]);
  const mx=x+dx*.57, my=y+dy*.57, mz=z+dz*.57;
  const a=mirror(side,[mx+nx*w,my,mz+nz*w]), e=mirror(side,[mx-nx*w,my,mz-nz*w]);
  const ridge=mirror(side,[mx,my+.027,mz]);
  const toe=mirror(side,[x+dx*.84,y+dy*.84+.012,z+dz*.84]);
  b.tri(root,a,ridge,tint); b.tri(root,ridge,e,tint);
  b.tri(a,toe,ridge,tint); b.tri(ridge,toe,e,tint);
  b.tri(a,tip,toe,edge); b.tri(toe,tip,e,edge);
}

function wingSkin(b,side,rows) {
  const cross=([x,y,lead,rear,depth])=>[
    mirror(side,[x,y-.018,lead]),mirror(side,[x,y+depth,lerp(lead,rear,.30)]),
    mirror(side,[x,y+.013,rear]),mirror(side,[x,y-depth*.77,lerp(lead,rear,.35)]),
  ];
  for(let i=1;i<rows.length;i++){
    const a=cross(rows[i-1]),e=cross(rows[i]);
    for(let j=0;j<4;j++) b.quad(a[j],a[(j+1)%4],e[(j+1)%4],e[j],
      [ash,slate,0xb5b3a2,0xcfccb5][j]);
  }
}

function wings(body,materials,s) {
  const upper=joint(body,materials,s*.38,-.19,-.41,b=>{
    wingSkin(b,s,[[-.14,-.02,-.46,.73,.16],[.21,.04,-.50,.77,.15],
      [.72,.087,-.34,.71,.135],[1.19,.083,-.27,.66,.09]]);
    for(let k=0;k<7;k++) {
      const u=k/6;
      feather(b,s,[u*.98,.066+u*.054,.18-u*.025],[.055+u*1.20,-.035+.065*u,1.36-u*.15],
        .145,flightPlumes[(k+1)%4],'secondary',k);
    }
    for(let row=0;row<2;row++)for(let k=0;k<7;k++){
      const x=k*.158+(row%2)*.069;
      covert(b,s,x,.165+.056*Math.sin(x*2)-row*.018,-.32+row*.35+.091*x,
        .068+.055*x,-.068,.66-row*.045,.130,flightPlumes[(k+row)%4][0],row?0x95a19e:0x899996);
    }
  });
  const fore=joint(upper,materials,s*1.075,.088,-.02,b=>{
    wingSkin(b,s,[[-.14,0,-.24,.54,.109],[.38,.021,-.43,.47,.114],
      [.88,-.001,-.69,.24,.082],[1.15,-.008,-.72,.15,.046]]);
    for(let k=0;k<7;k++) {
      const u=k/6;
      feather(b,s,[u*.89,.021-u*.024,.105-.43*u],[.16+1.13*u,-.079-.032*u,1.19-u*.24],
        .154-.024*u,flightPlumes[k%4],'secondary',k+7);
    }
    for(let row=0;row<2;row++)for(let k=0;k<6;k++){
      const x=k*.174+(row%2)*.063;
      covert(b,s,x,.104-.032*x-row*.029,-.18-.45*x+.30*row,
        .12+.08*x,-.049,.60,.13,flightPlumes[(k+row+1)%4][0],row?0x97a29d:0x879797);
    }
    // The alula is a distinct group of short dark leading-edge feathers.
    for(let k=0;k<3;k++) covert(b,s,.70+k*.094,.094,-.49-.031*k,
      .34+k*.05,-.045,.22+.036*k,.078,ink,0x87918c);
  });
  const hand=joint(fore,materials,s*1.026,0,-.518,b=>{
    wingSkin(b,s,[[-.12,0,-.13,.55,.071],[.36,-.017,-.20,.48,.061],[.82,-.020,-.08,.49,.038],
      [1.21,-.050,.16,.42,.019]]);
    // Folded inner primaries are broad and rounded. Outer primaries narrow
    // and meet in the long pointed wing tip of a falcon.
    const ends=[[.39,1.53],[.64,1.55],[.93,1.49],[1.19,1.36],[1.46,1.18],
      [1.71,.99],[1.89,.81],[1.98,.64],[1.86,.50],[1.58,.39]];
    for(let k=0;k<ends.length;k++) {
      const u=k/(ends.length-1),[x,z]=ends[k];
      feather(b,s,[.065+u*.63,.006+u*.051,.31-.42*u],[x,-.145+.058*u,z],
        .166-.046*u,flightPlumes[(k+2)%4],'primary',k);
    }
    for(let k=0;k<7;k++) {
      const u=k/6;
      covert(b,s,u*.75,.068-.015*u,-.14+.061*u,.24+.48*u,-.075,.76-.21*u,
        .117,flightPlumes[k%4][0],0x98a39f);
    }
  });
  return {upper,fore,hand,s};
}

const bodySections=[
  [-1.15,.235,-.56,-.105],[-.92,.417,-.82,-.048],[-.56,.505,-.958,-.063],
  [-.12,.486,-.912,-.086],[.32,.420,-.778,-.133],[.72,.333,-.602,-.198],
  [1.07,.191,-.437,-.246],
];
function surface(z,a,pad=0) {
  let i=1;
  while(i<bodySections.length-1 && z>bodySections[i][0])i++;
  const [z0,w0,b0,t0]=bodySections[i-1], [z1,w1,b1,t1]=bodySections[i];
  const u=clamp((z-z0)/(z1-z0),0,1), w=lerp(w0,w1,u), t=lerp(t0,t1,u), b=lerp(b0,b1,u);
  return [Math.sin(a)*(w+pad),(b+t)*.5+Math.cos(a)*((t-b)*.5+pad),z];
}

function torso(b) {
  const sides=18;
  for(let j=1;j<bodySections.length;j++)for(let k=0;k<sides;k++){
    const a=k*tau/sides,e=(k+1)*tau/sides,z=bodySections[j-1][0],n=bodySections[j][0];
    const lift=Math.cos((a+e)*.5);
    const tint=lift>.6?slate:lift>.04?ash:lift>-.28?0xb9b8a5:0xe0cfaa;
    b.quad(surface(z,a),surface(n,a),surface(n,e),surface(z,e),tint);
  }
  for(const end of [bodySections[0],bodySections.at(-1)]) {
    const v=Array.from({length:sides},(_,i)=>surface(end[0],i*tau/sides));
    b.mesh(v,[Array.from({length:sides},(_,i)=>i)],slate);
  }
  for(const s of [-1,1]) {
    for(let row=0;row<4;row++)for(let k=0;k<11;k++){
      const z=-.85+k*.16+(row%2)*.065, a=1.53+row*.28;
      const p=(dz,da)=>surface(z+dz,s*(a+da),.009);
      b.quad(p(-.033,-.09),p(.020,0),p(-.035,.094),p(-.062,.083),0x77776b);
      b.tri(p(-.033,-.09),p(-.062,-.068),p(-.062,.083),0x77776b);
    }
    for(let row=0;row<3;row++)for(let k=0;k<5;k++) {
      const z=-.80+row*.44, a=.54+k*.185;
      const start=surface(z,a,.018),end=surface(z+.54,a+.12,.020);
      covert(b,s,...start,end[0]-start[0],end[1]-start[1],.54,.086,flightPlumes[k%4][0],0x9ea49a);
    }
    // A fitted woven saddle cloth follows the feathers. The edges and
    // diamonds sit on the same curvature as the ground rider's saddle.
    const point=(u,v,extra=0)=>surface(lerp(-.42,.47,u),s*(.05+1.13*v),.043+extra);
    for(let j=0;j<5;j++)for(let k=0;k<10;k++){
      const row=[0,.15,.59,.73,.90,1];
      b.quad(point(k/10,row[j]),point((k+1)/10,row[j]),point((k+1)/10,row[j+1]),point(k/10,row[j+1]),
        [0xaa6550,sea,0xc6a568,sea,0xbf7256][j]);
    }
    for(let i=0;i<5;i++) {
      const u=(i+.5)/5;
      b.quad(point(u-.082,.375,.006),point(u,.206,.006),point(u+.082,.375,.006),point(u,.547,.006),cream);
      b.quad(point(u-.043,.375,.011),point(u,.282,.011),point(u+.043,.375,.011),point(u,.462,.011),0x995b45);
    }
  }
  b.rock(0,.004,-.035,.267,.088,.342,saddle,1);
  b.rock(0,.047,.206,.225,.106,.073,0xa37751,1);
  b.rock(0,.040,-.268,.195,.098,.062,0x976e50,1);
}

function face(b) {
  b.rock(0,-.102,.059,.285,.277,.289,0xc5bda2,2);
  b.rock(0,.056,-.063,.294,.267,.306,0xf1dfb3,2);
  b.rock(0,.153,-.038,.297,.202,.285,0x485963,2);
  for(const s of [-1,1]) {
    // Pale cheek interrupted by a dark malar stripe from the eye.
    b.rock(s*.237,.006,-.083,.071,.145,.176,cream,1);
    const p=(x,y,z)=>[s*x,y,z];
    b.mesh([p(.292,.106,-.178),p(.296,.055,-.080),p(.282,-.109,-.034),
      p(.248,-.229,-.069),p(.267,-.126,-.142),p(.293,.015,-.190)],
      [[0,1,2,3,4,5]],0x45545a);
    b.rock(s*.251,.099,-.189,.054,.078,.095,0xdbaa5f,2,s*.48);
    b.rock(s*.277,.102,-.202,.044,.056,.070,0x463e35,2,s*.45);
    b.rock(s*.302,.101,-.215,.026,.040,.046,0x262b2e,1,s*.45);
    b.rock(s*.319,.120,-.231,.011,.013,.014,0xffedc7,1);
    b.beam(p(.255,.169,-.266),p(.295,.174,-.130),.022,0x48565a,7,.012);
    b.beam(p(.283,.164,-.124),p(.278,.147,-.016),.013,0xaeaa92,6,.003);
  }
  // Yellow cere, slate beak and its dark downward hook.
  b.rock(0,.054,-.302,.132,.088,.138,0xe0b25b,1);
  for(const s of [-1,1])b.rock(s*.103,.069,-.347,.021,.018,.031,0x786f50,1,s*.46);
  const sections=[[-.328,.094,.092,-.016],[-.403,.100,.084,-.024],[-.470,.065,.045,-.042],
    [-.495,.041,-.007,-.079],[-.486,.010,-.076,-.138]];
  const ring=([z,w,hi,lo])=>[[-w,(hi+lo)*.5,z],[-w*.53,hi,z],[w*.53,hi,z],
    [w,(hi+lo)*.5,z],[w*.50,lo,z],[-w*.50,lo,z]];
  for(let i=1;i<sections.length;i++) {
    const a=ring(sections[i-1]),e=ring(sections[i]);
    for(let k=0;k<6;k++)b.quad(a[k],a[(k+1)%6],e[(k+1)%6],e[k],
      i>2?0x39454d:k<3?0x73818a:0x56636b);
  }
  b.rock(0,-.038,-.369,.080,.044,.081,0x67716f,1);
}

function makeTalons(body,materials,s) {
  return joint(body,materials,s*.222,-.680,.197,b=>{
    b.rock(0,-.056,.084,.127,.176,.159,0xcfc4a7,1);
    b.beam([0,-.095,.056],[0,-.256,.136],.067,0xcda354,9,.045);
    b.rock(0,-.262,.134,.069,.052,.080,0xe3b758,1);
    for(const [x,z] of [[-.081,-.062],[0,-.136],[.074,-.088],[-.015,.115]]) {
      const knuckle=[x,-.310,.134+z];
      b.beam([0,-.249,.143],knuckle,.028,0xd4a64e,6,.018);
      b.beam(knuckle,[x*1.07,-.353,.128+z],.018,0x665644,6,.009);
      b.beam([x*1.07,-.353,.128+z],[x*.96,-.36,.139+z*.89],.009,0x3e433e,5,.0015);
    }
    b.cyl(0,-.204,.115,.058,.059,.044,0x906544,9,0,-.42);
    b.rock(s*.057,-.206,.124,.019,.013,.018,gold,0);
  });
}

function rectrices(body,materials) {
  const root=new T.Group();
  root.position.set(0,-.342,.822);
  body.add(root);
  const fans=[];
  for(const index of [-2,-1,0,1,2]) {
    const s=index<0?-1:1,n=Math.abs(index);
    const fan=joint(root,materials,s*n*.054,.032-n*.014,n*.027,b=>{
      const count=n===0?2:n===1?3:2;
      for(let i=0;i<count;i++){
        const a=count===2&&n===0?(i-.5)*.106:(i-(count-1)*.5)*.069+n*.081;
        const length=1.31-n*.073+(i%2)*.019;
        const x=n===0?a:a*.74;
        feather(b,s,[x*.35,.015-i*.006,-.04],[x*1.34,-.049-n*.023,length],
          .121,tailPlumes[(n+i)%2],'tail',i);
      }
    });
    fans.push({fan,index});
  }
  return {root,fans};
}

export function createFalcon(materials) {
  const root=new T.Group();
  root.name='Falcon and rider';
  const body=joint(root,materials,0,0,0,torso);
  const head=joint(body,materials,.034,-.007,-.938,face);
  const pair=[wings(body,materials,-1),wings(body,materials,1)];
  const tail=rectrices(body,materials);
  const feet=[makeTalons(body,materials,-1),makeTalons(body,materials,1)];
  const person=makePerson(body,materials);
  person.hips.position.set(0,.119,-.053);
  for(const {thigh,shin,ankle,s} of person.legs){
    thigh.rotation.set(.67,0,s*.92);
    shin.rotation.set(-.99,0,-s*.40);
    ankle.rotation.set(.14,0,-s*.25);
  }
  for(const {arm,fore,s} of person.arms) {
    arm.rotation.set(.39,0,s*.08);
    fore.rotation.set(.98,0,-s*.12);
  }
  joint(body,materials,0,0,0,b=>{
    for(const s of [-1,1]) {
      const points=[[s*.128,.095,-.268],[s*.171,.219,-.249],[s*.224,.328,-.313]];
      for(let i=1;i<points.length;i++) b.beam(points[i-1],points[i],.010,0x9d7951,5);
      b.rock(s*.128,.095,-.268,.020,.019,.020,gold,1);
    }
  });
  let tick=0,previous,amplitude=0;
  function update(flight={},reduced=false) {
    const {time=0,speed=0,boost=false,brake=false,bank=0,pitch=0,phase='flying',progress=1}=flight;
    const dt=previous===undefined?0:clamp(time-previous,0,.12);
    const fresh=previous===undefined||time<previous;
    previous=time;
    const takeoff=phase==='takeoff', landing=phase==='landing', p=clamp(progress,0,1);
    const fast=clamp(speed/45,0,1), flare=landing?smoothstep(p,0,.84):brake?.75:0;
    const groupTime=((time+.50)%8.9+8.9)%8.9;
    const beatGroup=smoothstep(groupTime,0,.60)*(1-smoothstep(groupTime,2.8,3.85));
    const effort=takeoff?(.94-.27*p):landing?lerp(.37,.76,p):boost?.80:brake?.19:.025+.66*beatGroup;
    const desired=reduced?0:effort;
    amplitude=fresh||reduced?desired:lerp(amplitude,desired,1-Math.exp(-dt*4.4));
    if(fresh)tick=.17;
    if(!reduced)tick=(tick+dt*(takeoff?1.14:boost?1.27:.88+.13*fast))%1;
    const angle=tick*tau, beat=Math.sin(angle), recovery=(Math.cos(angle)+1)*.5;
    const bankAngle=clamp(bank,-1.10,1.10);
    for(const {upper,fore,hand,s} of pair) {
      const inside=s*bankAngle, tuck=reduced?0:amplitude*recovery;
      const catchAir=amplitude*(.83*beat+.075*Math.sin(2*angle-.38));
      upper.rotation.set(.033+flare*.095-.055*amplitude*Math.cos(angle),-s*(.018+.072*tuck),
        s*(.105+.15*flare+catchAir-.063*inside));
      fore.rotation.set(-.028+.035*amplitude*Math.cos(angle-.32),-s*(.044+.34*tuck+.049*fast),
        s*(-.105+amplitude*.24*Math.sin(angle-.93)-.051*inside));
      hand.rotation.set(-.025+.12*tuck+.082*flare,-s*(.025+.24*tuck+.11*(boost?1:0)-.050*flare),
        s*(.046+amplitude*.31*Math.sin(angle-1.43)-.060*inside));
    }
    const spread=clamp(.20+.69*flare+(takeoff?.52*(1-p):0)+.23*Math.abs(bankAngle)-(boost?.14:0),0,1);
    tail.root.rotation.set(-.032-.22*flare+.037*amplitude*Math.sin(angle-.86),-.076*bankAngle,.075*bankAngle);
    for(const {fan,index} of tail.fans) fan.rotation.y=index*(.023+.137*spread);
    const extension=landing?smoothstep(p,.17,.87):takeoff?1-smoothstep(p,.08,.74):0;
    feet.forEach((leg,i)=>leg.rotation.set(lerp(-.83,.12,extension),0,(i?1:-1)*.09*extension));
    head.rotation.set(clamp(-pitch*.40,-.28,.28)-.075*flare-.037*amplitude*beat,
      -.18-.20*bankAngle+(reduced?0:.079*Math.sin(time*.56)),bankAngle*.52);
    person.hips.rotation.set(-.055-.13*fast+.074*flare-.021*beat*amplitude,0,bankAngle*.086);
    person.torso.rotation.set(-.024-.093*(boost?1:0)-.029*amplitude*beat,0,bankAngle*.06);
    person.head.rotation.set(-.04-clamp(pitch*.26,-.14,.14),-.088*bankAngle,bankAngle*.27);
    for(let i=0;i<person.tails.length;i++) {
      const wind=reduced?0:Math.sin(time*(4.4+i*.65)+i*2.0);
      person.tails[i].rotation.set(-.24-.52*fast-.09*wind,.12+.11*wind-.13*bankAngle,
        .093+(i?-.12:.11)*wind);
    }
  }
  return {root,update};
}
