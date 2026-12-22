// Street-scale studies of Najdi earth construction and the coral-stone trading
// houses of the Hejaz. Each facade is drawn in its own plane, facing local +Z.
const timber = '#624031';
const darkwood = '#443029';
const lime = '#f4dcaf';
const clay = ['#cf905e', '#bd7950', '#dca373', '#bf815b', '#d49868'];

function panel(b, x, y, z, w, h, color) {
  b.quad([x-w/2,y-h/2,z], [x+w/2,y-h/2,z], [x+w/2,y+h/2,z], [x-w/2,y+h/2,z], color);
}

function triangle(b, x, y, z, halfWidth, height, color) {
  b.tri([x-halfWidth,y,z], [x+halfWidth,y,z], [x,y+height,z], color);
}

function diamond(b, x, y, z, w, h, color) {
  b.quad([x-w/2,y,z], [x,y-h/2,z], [x+w/2,y,z], [x,y+h/2,z], color);
}

function taperedWall(b, w, h, d, inset, color) {
  const bottom = [[-w/2,0,d/2], [w/2,0,d/2], [w/2,0,-d/2], [-w/2,0,-d/2]];
  const top = bottom.map(([x,,z]) => [x-Math.sign(x)*inset,h,z-Math.sign(z)*inset]);
  b.mesh([...bottom,...top], [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]], color);
}

function merlon(b, x, y, z, w, color) {
  b.box(x,y+.16,z,w,.32,.36,color);
  b.box(x,y+.4,z,w*.7,.17,.31,color);
  b.box(x,y+.54,z,w*.4,.13,.28,color);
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
}

function najdiFacade(b, w, h, inset, color, door) {
  // Courses follow the slight batter of the wall rather than floating in front of it.
  const face = y => -inset*y/h+.015;
  const vents = Math.max(2, Math.floor((w-1)/1.65));
  const vy = h-1.24;
  for (let i=0;i<vents;i++) {
    const x=(i-(vents-1)/2)*1.45;
    triangle(b,x,vy,face(vy)+.006,.25,.4,'#f1c18b');
    triangle(b,x,vy+.035,face(vy)+.011,.173,.28,'#63463a');
  }
  b.box(0,h-.24,face(h-.24),w-2*inset,.11,.21,'#e1af81');
  b.box(0,h-.4,face(h-.4),w-2*inset-.08,.075,.17,'#ad734e');
  const n=Math.max(3,Math.floor(w/1.48));
  for (let i=0;i<n;i++) merlon(b,(i-(n-1)/2)*(w-2*inset)/n,h,-inset-.035,.72,color);
  if (door) {
    b.group(0,0,.025,0,()=> {
      b.box(0,1.39,.02,2.09,2.78,.19,'#e5af79');
      b.group(0,0,.115,0,()=>woodDoor(b,1.67,2.47,'#965a3d',true));
      b.box(0,2.73,.1,2.38,.16,.45,'#e9b77e');
      b.box(0,.085,.40,2.38,.17,.74,'#a97853');
    });
  }
  for (const x of [-w*.31,w*.32]) {
    if (!door || Math.abs(x)>1.6) {
      const sy = Math.min(2.4,h*.48);
      panel(b,x,sy,face(sy)+.025,.42,.79,'#754b35');
      panel(b,x,sy,face(sy)+.034,.29,.63,'#44342b');
      panel(b,x,sy+.12,face(sy)+.048,.3,.045,'#b1845b');
    }
  }
}

function adobe(b, x, z, w, h, d, yaw, color, door=true) {
  const foot=b.ground(x,z)-.24;
  const inset=Math.min(.34,h*.048);
  b.group(x,foot,z,yaw,()=> {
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
    const stone='#c88d5d', top=r*.78;
    b.cyl(0,h/2,0,top,r,h,stone,14);
    b.cyl(0,h*.84,0,top+.14,top+.25,.24,'#dca774',14);
    b.cyl(0,h-.36,0,top+.13,top+.08,.18,'#e3ac74',14);
    b.cyl(0,h+.10,0,top+.06,top+.06,.23,stone,14);
    b.block(0,0,r*1.85,r*1.85);
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7;
      b.group(Math.sin(a)*(top-.1),h+.20,Math.cos(a)*(top-.1),a,()=> {
        merlon(b,0,0,0,.57,'#d79c6c');
        if(i%2===0) triangle(b,0,-1.4,.23,.15,.35,'#533a2d');
      });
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
}

function coffeeCamp(b) {
  const x=-8.7,z=5.2,y=b.ground(x,z);
  // The open long side faces the trail. Sloping cloth panels meet at the ridge
  // and come down onto timber supports; the low wall encloses the far side.
  b.group(x,y,z,Math.PI/2,()=> {
    const w=9.7, d=5.9, cloth=['#4b3b36','#52413a','#3b3632','#625044'];
    const rows=[[-d/2,1.60],[-d*.28,2.05],[0,3.38],[d*.29,2.53],[d/2,2.63]];
    const stripes=23;
    for(let i=0;i<stripes;i++){
      const l=-w/2+i*w/stripes, r=l+w/stripes;
      const color=i%7===5?'#b69e81':i%7===6?'#8a7161':cloth[i%cloth.length];
      for(let j=1;j<rows.length;j++){
        const [za,ya]=rows[j-1],[zb,yb]=rows[j];
        b.quad([l,ya,za],[l,yb,zb],[r,yb,zb],[r,ya,za],color);
      }
      b.quad([l,.12,-d/2],[r,.12,-d/2],[r,1.6,-d/2],[l,1.6,-d/2],color);
      b.quad([l,2.63,d/2],[r,2.63,d/2],[r,2.36,d/2],[l,2.40,d/2],color);
    }
    for(const px of [-w/2,0,w/2]){
      for(const [pz,ph] of [rows[0],rows[2],rows[4]]){
        b.beam([px,0,pz],[px,ph+.08,pz],.06,timber,7);
      }
      if(px!==0) for(const zz of [-1,1]){
        b.beam([px,zz<0?1.63:2.62,zz*d/2],[px+Math.sign(px)*1.1,.09,zz*(d/2+.9)],.022,'#aa8460',4);
      }
    }
    b.block(0,-d*.49,w,.25);
    saduMat(b,0,.45,7.6,3.45);
    for(let k=-2;k<=2;k++){
      b.box(k*1.39,.19,-.71,1.22,.30,.63,'#974e37');
      for(const f of [-.42,-.35,.35,.42]) b.box(k*1.39+f,.35,-.71,.045,.012,.60,'#e5c392');
    }
    clayJar(b,3.9,0,1.14,.86,'#ac684d');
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
  });
}

export function buildNajd(b) {
  // A paired tower gate frames the route. Roofs climb to the left like the
  // layered courtyards of a hill settlement, leaving long views through it.
  adobe(b,-10,-15,12.8,6.8,8.6,.045,clay[0]);
  adobe(b,-17,-23,14.3,10,9.8,-.06,clay[3]);
  adobe(b,-10.3,-26,9.8,8.0,11.1,.015,clay[2]);
  adobe(b,12.8,-17,15.3,5.4,8,-.065,clay[1]);
  roundTower(b,-5.25,-14.8,8.15,2.02);
  roundTower(b,5.62,-15.7,6.74,1.81);
  b.group(0,b.ground(0,-15),-15,0,()=> {
    b.box(.12,4.85,0,10.4,1.15,1.95,clay[0]);
    b.box(.12,4.30,0,10.6,.18,2.10,'#976540');
    for(let k=-4;k<=4;k++) merlon(b,k*1.01,5.42,.74,.6,clay[2]);
    for(let k=-5;k<=5;k++) b.cyl(k*.72,4.34,1.08,.082,.082,.4,timber,7,0,Math.PI/2);
    for(let k=-3;k<=3;k++) triangle(b,k*.9,4.78,.986,.18,.28,'#7a4e35');
  });
  adobe(b,12.2,3.8,10,4.65,7.3,-Math.PI/2+.08,clay[2]);
  adobe(b,15.6,13.4,8.3,3.45,7.2,-Math.PI/2-.11,clay[0]);
  adobe(b,-18.5,12,8.4,3.75,6.6,.09,clay[3]);
  adobe(b,16,-32,9.6,4.25,6.6,-Math.PI/2+.13,clay[4]);
  adobe(b,-16,-38.8,10,4.7,8.7,.16,clay[1]);
  adobe(b,-28,-4.2,12,5.1,7.4,.26,clay[4]);
  adobe(b,30,-17.1,12,6.1,9,-.32,clay[3]);
  for(const [x,z,h] of [[-13,23,7.3],[-16.2,18.5,6],[-18.3,22.1,7.6],[12.1,23,5.9],[18,20.5,7.2],[7.7,-5,6.5],[-22,-9,8.5],[23,-26,7.6],[-9,-45,6.4],[16,-44,8.4],[26,13,6.4],[-27,10,7.1]]) {
    b.palm(x,b.ground(x,z),z,h);
  }
  coffeeCamp(b);
  for(const [x,z,h] of [[7.8,8,.89],[8.49,8.48,.57],[-12.3,-9,.91],[-13.17,-9.23,.68],[5.16,-12.52,.69]]){
    clayJar(b,x,b.ground(x,z),z,h,'#aa6b47');
  }
}

const coral = ['#e5d5b4','#ecdec4','#ddc7a6','#e2cdb0','#d4bea0'];
const screens = [
  {wood:'#35655d',shade:'#22473f',edge:'#719483',light:'#a2b797'},
  {wood:'#5f775f',shade:'#354d40',edge:'#9aa782',light:'#b8bd93'},
  {wood:'#936d46',shade:'#543f31',edge:'#bd9261',light:'#d3b182'},
  {wood:'#437572',shade:'#2c5251',edge:'#76a099',light:'#afc5ac'},
];

function brackets(b,x,z,y,w,c) {
  for(const t of [-.35,0,.35]){
    const xx=x+t*w;
    b.beam([xx,y-.39,z+.07],[xx,y-.03,z+.52],.065,c,5);
  }
}

// A projecting roshan has a shaded belly, canted cheeks and a deep cornice.
// The individual shutters, sawn battens and louvers stand out from the wall.
function roshan(b,x,base,w,h,c) {
  const projection=.6, front=projection+.021, lip=.13;
  b.group(x,base,0,0,()=> {
    brackets(b,0,0,0,w,c.shade);
    b.box(0,.04,.25,w+.18,.14,.68,c.edge);
    const a=w/2, bevel=Math.min(.22,w*.09);
    const footprint=[[-a,0,.01],[-a,0,projection-bevel],[-a+bevel,0,projection],[a-bevel,0,projection],[a,0,projection-bevel],[a,0,.01]];
    b.mesh([...footprint,...footprint.map(([px,,pz])=>[px,h,pz])],
      [[0,1,7,6],[1,2,8,7],[2,3,9,8],[3,4,10,9],[4,5,11,10],[6,7,8,9,10,11]],c.wood);
    const faceW=w-2*bevel;
    const bays=w>2.35?3:2;
    const bayW=(faceW-.16)/bays;
    const midBase=h*.32, midTop=h*.80;
    for(let i=0;i<bays;i++){
      const cx=(i+.5-bays/2)*bayW;
      // Set the louver field into a deep frame and give the shutter blades
      // an angled top face; from either end of the street they catch light.
      panel(b,cx,(midTop+midBase)/2,front,bayW-.065,midTop-midBase,c.shade);
      if ((i+Math.round(base*3+x*4))%3===0) {
        b.windowPane(cx,(midTop+midBase)/2,front+.007,bayW-.09,midTop-midBase-.035,
          base>5?0xffba63:0xffd68f,0,.88);
      }
      for(let row=0;row<8;row++){
        const y=midBase+(row+.45)*(midTop-midBase)/8;
        b.quad([cx-bayW*.43,y-.015,front+.026],[cx+bayW*.43,y-.015,front+.026],
          [cx+bayW*.43,y+.038,front+.012],[cx-bayW*.43,y+.038,front+.012],row%3===0?c.edge:c.wood);
      }
      const low=h*.16;
      panel(b,cx,low,front,bayW-.075,h*.21,c.shade);
      panel(b,cx,low,front+.004,bayW-.13,h*.16,c.wood);
      diamond(b,cx,low,front+.008,bayW*.51,h*.11,c.edge);
      diamond(b,cx,low,front+.010,bayW*.28,h*.057,c.wood);
      const crown=h*.90;
      panel(b,cx,crown,front,bayW-.065,h*.12,c.shade);
      for(let fret=0;fret<3;fret++){
        const fx=cx+(fret-1)*bayW*.26;
        diamond(b,fx,crown,front+.01,bayW*.20,h*.095,c.edge);
        diamond(b,fx,crown,front+.012,bayW*.09,h*.046,c.shade);
      }
      b.box(cx-bayW*.5,h*.5,front,bayW*.055+.018,h*.97,.078,c.edge);
    }
    for(const side of [-1,1]){
      b.box(side*(faceW/2-.04),h*.5,front,.08,h*.98,.085,c.edge);
      for(const yy of [.18,.52,.84]) b.box(side*(a+.003),h*yy,.26,.035,.053,.40,c.edge);
    }
    for(const yy of [midBase-.05,midTop+.02]) b.box(0,yy,front,faceW+.06,.09,.13,c.edge);
    b.box(0,h+.02,.27,w+lip,.12,.78,c.shade);
    b.box(0,h+.125,.29,w+lip+.14,.11,.90,c.edge);
    b.box(0,h+.19,.26,w+.18,.035,.88,'#a3987b');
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

function hejazDoor(b,x) {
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

function hejazFacade(b,w,storeys,theme,main) {
  const pitch=2.92, bayCount=w>9.5?3:2, spacing=(w-1.35)/bayCount;
  for(let story=0;story<storeys;story++){
    const base=story*pitch;
    if(story===0) {
      for(let i=0;i<bayCount;i++){
        const x=(i+.5-bayCount/2)*spacing;
        if(i===0&&main) hejazDoor(b,x);
        else {
          archPanel(b,x,.55,.026,1.54,2.12,'#c4b092');
          archPanel(b,x,.66,.035,1.28,1.84,theme.shade);
          for(let r=0;r<5;r++) panel(b,x,.80+r*.21,.046,1.19,.06,theme.edge);
          b.box(x,1.46,.06,.07,1.5,.09,theme.wood);
          b.box(x,.58,.07,1.65,.10,.23,'#cfbd9c');
        }
      }
      continue;
    }
    // The narrow timber bonding courses between storeys are partly exposed
    // through pale plaster, characteristic of Red Sea coral masonry.
    panel(b,0,base-.18,.012,w-.12,.077,'#a9997e');
    for(let i=0;i<bayCount;i++){
      const x=(i+.5-bayCount/2)*spacing;
      const bayW=Math.min(spacing-.28,3.17);
      if(!main && i===0 && story%2){
        archPanel(b,x,base+.39,.02,1.65,1.98,'#cab99d');
        archPanel(b,x,base+.49,.032,1.38,1.76,theme.shade);
        for(let k=-2;k<=2;k++) panel(b,x+k*.22,base+1.27,.042,.045,1.33,theme.edge);
        panel(b,x,base+1.58,.044,1.25,.05,theme.edge);
        b.box(x,base+.41,.08,1.62,.12,.25,theme.wood);
      } else roshan(b,x,base+.26,bayW,2.25,theme);
    }
  }
}

function merchantHouse(b,x,z,w,d,storeys,yaw,themeIndex,stoneIndex,roofRoom=true) {
  const y=b.ground(x,z)-.19, h=storeys*2.92;
  const c=coral[stoneIndex], col=screens[themeIndex];
  b.group(x,y,z,yaw,()=> {
    b.block(0,0,w,d);
    b.box(0,h/2,0,w,h,d,c);
    b.box(0,.26,0,w+.13,.52,d+.14,'#c5b094');
    b.group(0,0,d/2,0,()=>hejazFacade(b,w,storeys,col,true));
    // Develop the corner facing the arriving walker as fully as the main elevation.
    const side = yaw>0 ? -1 : 1;
    b.group(side*w/2,0,0,side*Math.PI/2,()=>hejazFacade(b,d,storeys,col,false));
    b.box(0,h-.13,0,w+.23,.15,d+.22,'#c8b799');
    b.box(0,h+.07,0,w+.29,.17,d+.28,'#ecddbd');
    for(const k of [-1,1]){
      b.box(0,h+.37,k*(d/2-.075),w,.58,.22,c);
      b.box(k*(w/2-.08),h+.37,0,.23,.58,d,c);
    }
    if(roofRoom){
      b.box(-w*.15,h+.94,-d*.15,w*.47,1.86,d*.44,c);
      b.box(-w*.15,h+1.91,-d*.15,w*.47+.24,.15,d*.44+.26,'#c8b394');
      panel(b,-w*.15,h+.87,d*.07+.016,.71,1.49,col.wood);
    }
    // Damaged corners and a few exposed stones, distributed in compact patches.
    for(const edge of [-1,1]) for(let row=0;row<5;row++){
      const off=(row%2)*.24, yy=.66+row*.21;
      const px=edge*(w/2-.57-off);
      panel(b,px,yy,d/2+.013,.54,.15,coral[(row+stoneIndex+1)%coral.length]);
      if(row<3) panel(b,px-edge*.57,yy,d/2+.013,.46,.14,'#cfb99a');
    }
  });
}

function marketStand(b,x,z,yaw,baseColor,trim,stock) {
  const y=b.ground(x,z), w=3.4,d=1.65;
  b.group(x,y,z,yaw,()=>{
    for(const u of [-1,1]) for(const v of [-1,1]){
      const high=v<0?2.77:2.36;
      b.beam([u*w/2,0,v*d/2],[u*w/2,high+.09,v*d/2],.048,timber,7);
    }
    for(const s of [-1,1]) b.beam([-w/2,s<0?2.77:2.36,s*d/2],[w/2,s<0?2.77:2.36,s*d/2],.043,timber,7);
    const strips=11;
    for(let i=0;i<strips;i++){
      const a=-w/2-.12+i*(w+.24)/strips, t=a+(w+.24)/strips;
      const col=i%4===0 || i%4===3 ? trim : baseColor;
      b.quad([a,2.79,-d/2-.1],[t,2.79,-d/2-.1],[t,2.45,0],[a,2.45,0],col);
      b.quad([a,2.45,0],[t,2.45,0],[t,2.36,d/2+.19],[a,2.36,d/2+.19],col);
      b.quad([a,2.37,d/2+.19],[t,2.37,d/2+.19],[t,2.12,d/2+.21],[a,2.12,d/2+.21],col);
      triangle(b,(a+t)/2,2.12,d/2+.21,(t-a)/2,-.085,col);
    }
    b.box(0,.44,0,w-.2,.78,1.18,'#926a46');
    b.box(0,.85,0,w,.09,1.36,'#b6956d');
    b.beam([-.92,2.36,.82],[-.92,1.98,.82],.014,timber,6);
    lantern(b,-.92,1.78,.82,.66,false);
    b.nightLamp(-.92,1.78,.95,1.38,z>0);
    b.block(0,0,w,1.4);
    if(stock==='spice'){
      const spices=['#b45e36','#d1a245','#b47d48','#bb8d67','#928654','#a55635'];
      for(let i=0;i<6;i++){
        const px=(i%3-1)*.91, pz=(Math.floor(i/3)-.5)*.59;
        b.cyl(px,.97,pz,.27,.23,.17,'#c39c67',12);
        b.cyl(px,1.13,pz,.061,.245,.17,spices[i],10);
      }
    } else {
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
    }
    const n=15;
    for(let i=0;i<n;i++){
      const a=i*Math.PI/n, t=(i+1)*Math.PI/n;
      const x0=Math.cos(a)*r,y0=spring+Math.sin(a)*r,x1=Math.cos(t)*r,y1=spring+Math.sin(t)*r;
      for(const s of [-1,1]) b.quad([x1,y1,s*halfDepth],[x0,y0,s*halfDepth],[x0,h,s*halfDepth],[x1,h,s*halfDepth],coral[2]);
      b.quad([x0,y0,halfDepth],[x1,y1,halfDepth],[x1,y1,-halfDepth],[x0,y0,-halfDepth],'#b9a286');
      b.quad([x1,y1,front],[x0,y0,front],[(r+.32)*Math.cos(a),spring+(r+.32)*Math.sin(a),front],[(r+.32)*Math.cos(t),spring+(r+.32)*Math.sin(t),front],i%2?'#eadbc0':'#d7c1a0');
    }
    b.box(0,h-.06,0,outer*2,.14,halfDepth*2,coral[1]);
    b.box(0,h+.29,0,outer*2,.57,halfDepth*2,coral[1]);
    b.box(0,h+.63,0,outer*2+.32,.15,halfDepth*2+.3,'#c7b393');
    for(const xx of [-4.7,-2.35,0,2.35,4.7]) b.group(xx,h-1.04,halfDepth,0,()=>roshan(b,0,0,2.15,1.19,screens[0]));
  });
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
    b.cyl(0,6.65,0,1.18,1.40,5.1,coral[1],8,Math.PI/8);
    b.cyl(0,9.31,0,1.55,1.18,.26,'#cfb28e',12);
    b.cyl(0,9.69,0,1.54,1.52,.51,coral[0],12);
    b.cyl(0,11.77,0,.76,.91,3.68,coral[1],8,Math.PI/8);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      b.group(Math.sin(a)*.79,10.62,Math.cos(a)*.79,a,()=>archPanel(b,0,0,.015,.37,.96,'#726953'));
    }
    b.cyl(0,13.67,0,.93,.79,.19,'#bdac8d',12);
    b.cyl(0,14.35,0,.31,.82,1.22,'#7b9e91',12);
    b.cyl(0,15.17,0,.02,.31,.41,'#679183',12);
    b.beam([0,15.32,0],[0,15.98,0],.041,'#cda769',7,.016);
    b.block(0,0,3.3,3.3);
  });
}

export function buildJeddah(b) {
  const side=Math.PI/2;
  merchantHouse(b,-11.8,11.8,7.35,7.8,3,side+.06,2,2);
  merchantHouse(b,12.2,14.6,7.8,7.1,2,-side-.055,1,1,false);
  merchantHouse(b,11.35,2.8,9.6,8.6,4,-side+.026,0,0);
  merchantHouse(b,-10.9,-1.6,9.1,7.8,3,side-.06,3,1);
  merchantHouse(b,11.6,-10.8,9,7.95,3,-side-.035,2,3);
  merchantHouse(b,-11.3,-13.9,8.5,8.4,4,side+.035,1,0);
  merchantHouse(b,-10.35,-24.9,9.3,9.1,3,.06,0,2);
  merchantHouse(b,10.2,-25.2,9.4,8.9,4,-.045,3,1);
  merchantHouse(b,-13,-37.2,8.9,7.7,2,side+.11,2,3,false);
  merchantHouse(b,16.5,-42.6,8.4,7.8,2,-side-.19,0,1,false);
  // Rear terraces fill the long views through the spaces between the houses.
  for(const [x,z,w,d,h,c] of [[-24,5,9,7,7,0],[-21,-8,7,8,9.1,1],[23,0,9,8,9,2],[23,-16,10,7.2,10.4,1],[-24,-27,7.8,9,7.6,3],[25,-32,8.2,8,8.8,1]]) {
    const y=b.ground(x,z);
    b.box(x,y+h/2-.16,z,w,h,d,coral[c]);
    b.box(x,y+h-.17,z,w+.3,.16,d+.3,'#d4bea0');
    b.block(x,z,w,d);
    b.group(x,y,z+d/2,0,()=> {
      for(const xx of [-w*.24,w*.23]) roshan(b,xx,h-3.0,2.14,2.06,screens[c]);
    });
  }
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
    clayJar(b,x,b.ground(x,z),z,h,'#a4785c');
  }
  for(const [x,z,h] of [[15.4,22,7.25],[-20.7,17.7,7.8],[-24,-34.6,7.7],[25,-40.6,8.9],[8.2,-51.4,7.45]]) b.palm(x,b.ground(x,z),z,h);
}
