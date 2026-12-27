import * as T from './vendor/three.js';
import { color } from './scenery.js';
import { tuft } from './groves.js';
import { createFalcon } from './falcon.js';
import { gauntlet } from './reception.js';
import { mix, places, randomSeed, smooth, spacing, stops, terrainY } from './places.js';

const { sin, cos, PI } = Math;
const granite = [0x765048, 0x85574b, 0x54403e, 0x966f54, 0x6d4942, 0x9c6b4f];
const ochre = 0xd3a567, sun = 0xe9c78f, shade = 0xa96d43, timber = 0x603a28;

// Aja rises west of the city. Two connected sheets of weathered granite
// run obliquely inland. Washes divide the ridges into unequal shoulders.
// The ground sample under every vertex includes the outer elevation grid.
function massif(b, far) {
  const knots = far ? [5, 14, 9, 17, 19, 15, 27, 23, 11, 18, 8, 13, 4]
    : [2, 8, 5, 9, 15, 11, 13, 19, 14, 9, 11, 8, 6, 2];
  const length = knots.length - 1;
  b.relief(far ? -71 : -40, 0, far ? 31 : 48, far ? 93 : 137,
    far ? 0x514142 : 0x624037, (u, v) => {
      const along = v * length, k = Math.min(length - 1, Math.floor(along));
      const high = mix(knots[k], knots[k + 1], smooth(0, 1, along - k));
      const z = 82 - 164 * v;
      const spine = (far ? -77 : -44) - .132 * z + 4.72 * sin(.089 * z + 2 * u);
      const r = u * 2 - 1, cross = r * (far ? 41 : 21);
      const x = spine + cross;
      const joint = .46 * z + .18 * x + .79 * sin(.82 * x + .42 * z);
      const bed = .27 * x - .05 * z + .75 * sin(.11 * z);
      const f = .53 * sin(.6 * x - .71 * z) + .27 * sin(x * 1.71 + z * .87) + .16 * cos(1.1 * x - z * 2.63);
      const fault = Math.max(0, sin(joint + f * .45)) ** 5;
      const flake = Math.max(0, cos(2.85 * bed + f)) ** 4;
      const rise = (1 - smooth(.06, 1, Math.abs(r))) * smooth(0, .06, v) * smooth(1, .94, v);
      const rake = high * (.89 + .14 * sin(bed) + .091 * f - .13 * fault - .067 * flake);
      const h = rise * rake - 1.05;
      const tone = (.88 + .23 * f - .37 * fault - .22 * flake + .12 * sin(bed))
        * (.65 + .45 * rise);
      return [x, b.ground(x, z) + h, z, Math.max(.24, tone)];
    });
  if (!far) {
    // Leave the alluvial flat open on the eastern side of the valley.
    for (let z = -72; z <= 72; z += 12) {
      const edge = Math.max(-38, -32 - .13 * z + 3.3 * sin(.089 * z + 1.5));
      b.block((edge - 41) * .5, z, 41 + edge, 12.4);
    }
  }
}

// A separate family of fractured tors breaks out of the scree apron.
// Two oblique sets of joints meet shallow exfoliation planes. The cap
// collapses to a single point so every outcrop is closed from above.
function outcrop(b, x, z, rx, rz, h, pitch, seed) {
  const angle = 1.08 * seed, y = b.ground(x,z);
  const near = Math.abs(z) < 36 && x > -27;
  const tilt = .14 * cos(seed * 1.21);
  const pigment = granite[seed % granite.length];
  b.relief(x,z,near ? 35 : 23,near ? 14 : 10,pigment,(u,v)=>{
    const a = 2 * PI * u;
    const nx = sin(a), nz = cos(a);
    const bend = sin(3 * a + angle) + .37 * sin(5 * a - angle * 1.3);
    const joint = 6 * a + sin(2 * a + angle) + 2.67 * v + angle;
    const split = Math.max(0, cos(joint)) ** 7;
    const shell = sin(v * 17 + 1.61 * bend + nx + tilt * 3);
    const seam = Math.max(0, shell) ** 6;
    const scale = sin(11 * a - 3 * v + angle) * sin(v * 36 + 3 * nx);
    const back = .54 + .11 * sin(angle) + .084 * bend + .039 * nz;
    const cap = smooth(back, 1, v);
    const cut = .89 + .089 * bend + .056 * shell - .087 * split - .043 * seam + .033 * scale;
    const radius = cut * (1.17 - .41 * v) * (1 - cap);
    const dx = radius * Math.sign(nx) * Math.abs(nx) ** .8;
    const dz = radius * Math.sign(nz) * Math.abs(nz) ** .8;
    const level = mix(v * 1.45 - .266, 1, cap)
      + (1 - cap) * (.105 * bend - .071 * split + .029 * scale + .026 * shell);
    const height = h * (level + tilt * dx + .13 * dz - .32 * (1 - v) ** 6);
    const tone = (.86 + .084 * bend + .135 * scale + .124 * shell)
      * (1 - .51 * split) * (1 - .41 * seam);
    return [x + rx * (dx + pitch * v), y + height, z + rz * (dz + tilt * v),
      mix(tone, 1.06, cap) * (.52 + v * .65)];
  });
  b.block(x, z, rx * 1.91, rz * 1.91);
  b.shadow(x,y+.019,z,rx*1.56,rz*1.33,.54);
}

// Granite is exposed in compound tors along the western shoulder. The blocks
// have a broad, exfoliating top and a steep side broken by oblique fractures.
// The subsidiary slabs begin *inside* the parent stone and share its dip.
function tor(b,x,z,rx,rz,height,yaw,seed) {
  const root=b.ground(x,z);
  const polarity=sin(seed*2.81)>.08?1:-1;
  const pigment=[0x74504a,0x614541,0x875643,0x725046,0x523e3e,0x684038];
  const depth=(nx,nz)=>Math.sign(nx)*Math.abs(nx)**(.64+.071*nz);
  b.group(x,root,z,yaw,()=>{
    function sheet(dx,dz,sx,sz,h,phase) {
      const crown=.66+.094*sin(phase*2.13);
      const main=dx===0;
      const tilt=.08*sin(seed*2.23);
      const hue=pigment[(seed+phase)%pigment.length];
      b.relief(dx,dz,main?30:19,main?16:10,hue,(u,t)=>{
        const a=u*2*PI,nx=sin(a),nz=cos(a);
        const joint=a+phase*.61+t*.29;
        const flute=.077*sin(3*a+phase)+.051*cos(4*a+seed*2.1);
        const gully=Math.max(0,cos(5*joint+sin(2*a+phase)+.19*sin(t*14+phase)))**13;
        const fault=Math.max(0,cos(3*joint+.8*sin(a+phase)+.9*t))**16;
        // Vary the slope of the cap by azimuth so a row of distant
        // blocks does not resolve into a row of similarly rounded domes.
        const edge=crown+.066*cos(a+seed)+flute*.39;
        const cap=smooth(edge,1,t);
        const lip=t*13.8+nx*1.83-nz*1.2+phase+.39*sin(joint*4);
        const rift=Math.max(0,sin(lip))**12;
        const notch=.153*gully+.074*rift+.213*fault;
        const w=(1.03-.214*t+flute-notch+.048*cos(lip))*(1-cap);
        const px=w*depth(nx,nz);
        const pz=w*depth(nz,nx);
        const bevel=.12*px*polarity+tilt*pz;
        const rise=mix(t*1.3-.187,1,cap)+bevel*t-.18*(1-t)**4;
        const shade=(.75+flute*.9+.26*t+.088*sin(lip-1.05))*(1-.48*rift)*(1-.68*gully)*(1-.53*fault);
        return [dx+sx*(px+.12*polarity*t), h*rise, dz+sz*(pz-.17*t),
          mix(Math.max(.16,shade),1.07,cap)];
      });
    }
    sheet(0,0,rx,rz,height,seed);
    sheet(-.45*rx,.53*rz,.54*rx,.55*rz,height*(.73+.125*cos(seed)),seed+2);
    sheet(.58*rx,.44*rz,.39*rx,.58*rz,height*(.56+.17*sin(seed)),seed+3);
  });
}

// From the normal riding camera the two saddles open towards the centre
// of the pass. The raised blocks sit in existing rocky margins. Retain the
// lower apron and its original collision envelope along the palm gardens.
function brokenRidge(b) {
  for(const [i,rock] of [
    [-34.1,-23,6.2,7.8,16.7,.07], [-29.5,-24.3,4.31,6.1,15,-.34],
    [-27.9,-35.6,5.27,7.84,22.6,.54], [-23.3,-40.8,3.63,4.75,15.3,-.26],
    [-22.6,-29.6,2.9,3.74,12.46,.21], [-19.2,-31.5,3.81,4.2,10.56,.06],
    [-31.8,-59.3,7.76,7.42,21.6,.39], [-25.4,-56.6,5.18,5.01,16.3,-.18],
    [-18.57,-60.7,3.74,5.93,18.37,.09], [-15.66,-64.63,2.38,3.6,10.82,-.28],
    [-29.1,-8.8,6.29,6.42,13.17,.41], [-23.84,1.74,5.55,6.02,9.67,-.54],
  ].entries())tor(b,...rock,i+1);
}

// A debris apron grows at the mouths of the gullies. Chips are wedges,
// settled close to the ground, interleaved with dried thorn or grass.
function scree(b) {
  const rng=randomSeed(938412);
  const sites=[[-9,18],[7.8,-24],[9.5,9],[-10,-25],[-13,2],[13.6,-34]];
  for (const [x,z,dx,dz,spread] of [
    [-15.4,1,8.32,3.41,3.65],[-11.6,-7,6.81,2.9,2.72],[-11.8,-13.3,7.71,-1.26,2.72],
    [-14.6,-27,7.1,-2.3,3.8],[-7.5,22.6,3.62,-2.52,1.56],[-9.61,11.2,4.3,-2.41,1.76],
    [6.13,-6.2,-3.44,3,2.2],[11.82,-3.7,-4.5,6.6,2.71],[16.62,-3.3,-2.43,7.69,2.31],
    [7.36,20,-3.52,4.31,1.76],[13.38,9.91,-5.41,3.05,1.74],
  ]) {
    const length=Math.hypot(dx,dz);
    for(let i=0;i<83;i++) {
      const v=rng(), across=(rng()-.5)*spread*(.52+1.43*v);
      const px=x+v*dx+across*dz/length, pz=z+v*dz-across*dx/length;
      if(Math.abs(px)<2.37 || sites.some(([a,c])=>(a-px)**2+(c-pz)**2<1.49))continue;
      const y=b.ground(px,pz);
      const r=(.12+rng()**2*.45)*(1-.68*v);
      if(i%11===1){
        tuft(b,px,y-.034,pz,.12+r*.86,i%2?0x817039:0x817747,1,rng);
        continue;
      }
      const angle=.82+1.31*(rng()-.5);
      const a=sin(angle)*r,c=cos(angle)*r;
      const tip=[px-.22*a+.16*c,y+r*(.19+.41*rng()),pz-.16*a-.22*c];
      const stone=granite[i%granite.length];
      const p=[px+a,y-.014,pz+c],q=[px-.48*c,y-.021,pz+.48*a],
        u=[px-a+.25*c,y-.01,pz-c-.25*a],w=[px+.74*c,y-.015,pz-.74*a];
      b.tri(p,tip,q,stone);
      b.tri(q,tip,u,stone);
      b.tri(u,tip,w,stone);
      b.tri(w,tip,p,stone);
      if(r>.22&&i%4===0)b.shadow(px,y+.001,pz,1.2*r,.95*r,.42,angle);
    }
  }
}

function aja(b) {
  massif(b, true);
  massif(b, false);
  brokenRidge(b);
  // A low pass connects the two signal lamps. The dark overhang at
  // (-13, 2) shelters the claw mark, east of the foot of the rocks.
  const spurs = [
    [-28, 49, 9, 11, 8, -.12], [-21, 53, 5.2, 6.2, 4.2, .12],
    [-25, 31, 6, 8, 7.1, -.16], [-22, 12, 6.5, 7.1, 6, -.09],
    [-24, 1, 8, 8, 10.6, -.22], [-18.8, 1.6, 4, 4.4, 4.8, .46],
    [-29, -9.1, 8.3, 8.6, 13.4, -.12], [-21, -7, 7.1, 6.1, 7.9, -.15],
    [-15.3, -7.4, 4.6, 4, 6.2, .09], [-11.86, -9.3, 2.75, 3.95, 2.7, -.16],
    [-24, -15.4, 5.1, 4.1, 6.1, -.21], [-29, -24, 6.1, 9, 8.1, .21],
    [-16.8, -26, 4.2, 5.6, 3.8, -.16], [-20, -31, 6.4, 5.7, 7.8, .21],
    [-23, -42, 4.7, 5.8, 6, -.16], [-25, -55, 6, 6, 8.1, .22],
    [-18, -60, 4.1, 7.3, 8.3, -.17], [-15.2, -64.3, 3, 5, 2.4, -.19],
    [20.1, 38.4, 5.9, 8, 4, .22], [24.5, 43, 5.9, 4.5, 5.6, .12],
    [12.85, 10.25, 1.93, 3.1, 1.74, .12], [11.5, -25.4, 2.32, 2.42, 1.98, .13],
    [13.7, -28.2, 2.8, 2.65, 1.07, -.16],
  ];
  spurs.forEach((p,i) => outcrop(b,...p,i+1));
}

// Lay short broken courses across the face of the original core. Each
// stone has a recessed joint, sheared top, chipped ends and a short return.
// Six courses step down with the gradient of the spur at the south wall.
function rubble(b,span,y,z,rows,seed,block=.265,side=1) {
  const r=randomSeed(seed);
  const stone=[0x795645,0x9e765a,0x66483b,0xac8766,0x896654,0x785f4f,0xb79576];
  for(let j=0;j<rows;j++) {
    let end=-span*.5;
    while(end<span*.5-.001) {
      const x=end;
      end=Math.min(span*.5,x+block*(1.38+1.69*r()));
      if(span*.5-end<block)end=span*.5;
      const c=stone[Math.floor(r()*stone.length)];
      const low=y-block*(j+1),high=low+block;
      const left=x+.008,right=end-.008,depth=z+side*(.039+.081*r());
      const drift=block*(r()-.5)*.29;
      const a=[left,low+.008,depth], q=[right,low+.019,depth-.012*side];
      const u=[right-.01-r()*.052,high-.018+drift,depth-.016*side];
      const v=[left+.012+r()*.035,high-.016-drift,depth+.004*side];
      const back=(p)=>[p[0],p[1],z-.032*side];
      const ridge=[mix(left,right,.35+r()*.31),low+block*(.42+.21*r()),depth+.043*side];
      b.tri(a,q,ridge,color(c,.77));b.tri(q,u,ridge,c);
      b.tri(u,v,ridge,color(c,1.14));b.tri(v,a,ridge,color(c,.91));
      b.quad(q,back(q),back(u),u,color(c,.68));
      b.quad(v,back(v),back(a),a,color(c,.73));
      b.quad(u,back(u),back(v),v,color(c,1.1));
    }
  }
}

// Mud and gypsum wear back differently. Keep the alternating whitewashed
// merlons visible from the valley and give the opening a real recess.
function embrasure(b,x,y,z,width,height,light) {
  const w=.5*width,h=.5*height;
  const inner=(a,c)=>[x+a*w,y+c*h,z+.007];
  const edge=(a,c)=>[x+a*(w+.046),y+c*(h+.048),z+.119];
  b.quad(inner(-1,-1),inner(1,-1),inner(1,1),inner(-1,1),0x271b17);
  for(const i of [-1,1])b.quad(inner(i,-1),inner(i,1),edge(i,1),edge(i,-1),i>0?0xb38c67:0x91603d);
  b.quad(inner(-1,-1),inner(1,-1),edge(1,-1),edge(-1,-1),sun);
  b.quad(inner(-1,1),inner(1,1),edge(1,1),edge(-1,1),0x9b7043);
  if(light)b.windowPane(x,y,z+.016,width*.73,height*.91,0xffb973);
}

function parapet(b, span, y, z) {
  const ivory=0xf5e5c0;
  b.box(0,y-.16,z,span,.32,.44,ochre);
  b.box(0,y-.318,z,span+.017,.074,.482,shade);
  b.box(0,y-.232,z,span+.057,.084,.53,sun);
  const n=Math.max(3,Math.round(span/.93));
  for (let i=0;i<n;i++){
    const x=span*((i+.5)/n-.5);
    const w=.322*span/n;
    const h=.49+.046*sin(7*x+span);
    const cap=h*.76;
    const top=.72*w;
    for(const sign of [-1,1]){
      const edge=z+sign*.176;
      b.quad([x-w,y,edge],[x+w,y,edge],[x+top,y+cap,edge],[x-top,y+cap,edge],
        color(ochre,.97+.08*cos(11*x)));
      b.quad([x+sign*w,y,z-.176],[x+sign*w,y,z+.176],
        [x+sign*top,y+cap,z+.176],[x+sign*top,y+cap,z-.176],shade);
    }
    b.box(x,y+cap+.036,z,top*2.07,.085,.365,ivory);
    b.box(x,y+h-.026,z,top*1.25,.105,.337,i%3?ivory:0xe7cea8);
  }
}

function lookout(b,x,y,z) {
  for(let i=-1;i<=1;i++) {
    b.box(x+i*.49,y-.432,z+.248,.13,.15,.83,timber);
    b.beam([x+i*.49,y-.75,z],[x+i*.49,y-.492,z+.57],.064,0x805135,5);
  }
  b.box(x,y,z+.226,1.46,.762,.65,ochre);
  b.box(x,y+.393,z+.231,1.56,.091,.715,0xefd298);
  b.box(x,y-.361,z+.212,1.49,.095,.692,shade);
  for(const s of [-1,1]) {
    embrasure(b,x+s*.316,y,z+.551,.117,.335,false);
    b.windowPane(x+s*.316,y,z+.564,.102,.275,0xffc575,0,.48);
  }
}

function watchtower(b) {
  const h=7.22;
  for(let i=0;i<4;i++) {
    b.group(0,0,0,i*PI/2,()=>{
      const point=(x,y,d=0)=>[x,y,2.674-.054*y+d];
      // Preserve the district random stream used to place the date gardens.
      for(let j=0;j<13;j++){
        const a=h*j/13,c=h*(j+1)/13;
        const u=point(0,a)[2],v=point(0,c)[2];
        b.quad(point(-u,a),point(u,a),point(v,c),point(-v,c),color(ochre,.935+b.rand()*.084));
      }
      for(const y of [1.48,3.61,6.43]){
        for(let j=-2;j<=2;j++){
          const x=j*.822;
          if(y>6&&Math.abs(j)<2)continue;
          embrasure(b,x,y,point(0,y,.026)[2],y>6?.142:.167,y>6?.331:.409,(i+j)%3===1);
        }
      }
      // A wide, stepped timber-capped collar carries the projecting
      // lookout above the highest court. Keep the skyline asymmetric.
      b.box(0,4.32,2.43,4.92,.114,.213,shade);
      b.box(0,4.42,2.445,4.96,.09,.261,sun);
      for(const sign of [-1,1]){
        const x=sign*1.79;
        b.box(x,5.23,2.413,.376,.52,.17,0x472c22);
        b.box(x,5.534,2.433,.51,.108,.32,0xc7a372);
        b.box(x,4.952,2.43,.48,.072,.36,sun);
        for(const k of [-1,1])b.box(x+k*.084,5.23,2.498,.041,.52,.041,timber);
        if(sign===1)b.windowPane(x,5.23,2.502,.287,.434,0xffb664);
      }
      lookout(b,i%2?.48:-.3,5.95,2.36);
      for(const sign of [-1,1]){
        const x=sign*1.795;
        b.box(x,6.725,2.53,.159,.115,.703,timber,0,.118);
        b.box(x,6.697,2.87,.192,.128,.051,0x533620);
      }
      parapet(b,4.81,h,2.32);
    });
  }
  b.box(0,h-.23,0,4.52,.15,4.52,shade);
}

// A'arif follows the rise of a rocky spur. The sloping forecourt below
// the south gate is cut into the same surface as the natural shelves.
function summit(x) {
  return 7.15 - 2.51 * smooth(-9.4, 12.8, x);
}
function spurHeight(x,z) {
  const joint = cos(.97 * x + .67 * z + .63 * sin(.47 * x - z));
  const cleft = Math.max(0, joint) ** 7;
  const plate = cos(.52 * x - 1.58 * z + joint * .74);
  const vein = sin(x * 4 - .79 * z) * cos(z * 4.3 + x);
  const bank = smooth(18.55, 12.7, Math.abs(x) - plate * .55);
  const foot = smooth(z>0 ? 9.84 : 8.5, 3.11, Math.abs(z) + .45 * joint + .48 * cos(x));
  const height = (summit(x) - .44 + .36 * plate - .42 * cleft + .18 * vein) * bank * foot - .54;
  // The mason cut a narrow channel into the flank for the southern steps.
  const stair = smooth(2.08, 1.22, Math.abs(x + 4.36)) * smooth(3.4, 4.12, z);
  return mix(height, Math.min(height, summit(-4.36) - .66 - (z - 4.12) * .65), stair);
}

// Angular shoulders share one joint direction with the mass of the hill.
// Their broad roots disappear into the ground and the tops lean into the
// escarpment. Loose stone only collects at the foot of these slabs.
function shoulder(b,x,z,rx,rz,h,salt) {
  b.relief(x,z,24,10,granite[salt % granite.length],(u,t)=>{
    const a=2*PI*u, nx=sin(a), nz=cos(a);
    const fissure=Math.max(0,cos(4*a+salt+.83*t))**7;
    const seam=Math.max(0,sin(10*t+.89*nz+1.18*nx+salt))**5;
    const chip=.1*cos(3*a+salt)+.046*sin(9*a+t*3)+.022*cos(13*a-21*t);
    const cap=smooth(.55+.076*sin(2*a+salt),1,t);
    const width=(1.09-.39*t+chip-.163*fissure-.061*seam)*(1-cap);
    const dx=width*Math.sign(nx)*Math.abs(nx)**.63;
    const dz=width*Math.sign(nz)*Math.abs(nz)**.59;
    const y=mix(t*1.19-.062,1,cap) + (.178*dx-.18*dz)*t +
      (.051*chip-.061*fissure)*(1-cap);
    const light=.64+.46*t+.074*dx+.89*chip-.38*fissure-.21*seam;
    return [x+rx*(dx+.45*t), h*y-.19, z+rz*(dz-.49*t), mix(Math.max(.26,light),1.08,cap)];
  });
}

function foundation(b) {
  b.relief(0, 0, 115, 53, 0x755248, (u,v)=>{
    const x = 38 * u - 19, z = 11 - 20 * v;
    const seam = Math.max(0, cos(.97 * x + .67 * z + .63 * sin(.47 * x - z))) ** 7;
    const eroded = sin(1.83 * x + .55 * z) * sin(2.18 * z - 3.7 * x);
    const y = spurHeight(x,z);
    const tone = (1 - .56 * seam) * (.65 + .23 * eroded + .061 * y + .09 * sin(z + 5 * x));
    return [x,y,z,Math.max(.21,tone)];
  });
  const shoulders=[
    [-15.88,1.28,1.78,3.46,6.58],[-15.64,-2.49,1.79,2.04,5.85],[-16.61,-4.12,1.58,1.59,2.68],
    [-14.69,4.1,2.36,2.51,6.68],[-16.33,4.81,1.33,1.84,3.85],[-15.01,6.43,1.91,2.35,3.65],
    [-13.14,6.32,1.8,2.68,5.55],[-12.13,7.69,1.59,1.45,2.01],[-10.7,6.13,2.17,2.72,5.17],
    [-9.37,7.27,1.98,2.14,2.32],[-8.26,5.96,1.32,2.15,5.47],[-7.42,6.98,.81,1.82,3.38],
    [-.57,6.03,1.35,2.57,4.76],[.32,7.21,1.73,1.84,2.27],[2.83,6.25,2.38,2.27,4.24],
    [6.78,6.33,1.91,2.23,3.82],[10.27,5.97,2.17,2.69,3.32],[14.12,5.47,1.37,1.8,3.73],
  ];
  shoulders.forEach((p,i)=>shoulder(b,...p,i+1));
  for (const side of [-1,1]) {
    for (let i = 0; i < 92; i++) {
      const x = (b.rand() - .5) * 34, z = side * (4.16 + b.rand() * (side > 0 ? 5.53 : 4.02));
      if (side > 0 && Math.abs(x + 4.36) < 2.28) continue;
      const base = spurHeight(x,z);
      const r = .13 + b.rand() ** 2 * (base>.67?.48:.94);
      const turn = .5 * sin(x * .69);
      b.stone(x, Math.max(0,base) - r * .29,z,r,r*(.49 + .54 * b.rand()),r*.88,
        granite[i % granite.length],0,turn,.37 * side,-.18);
      if (base < .28 && r > .52) b.shadow(x,.013,z,r*1.52,r*1.36,.36,turn);
    }
  }
  // Hairline clefts on the front face shelter remnants of the winter
  // growth, giving the vertical extent of A'arif's foundation a scale.
  const r=randomSeed(2651);
  for(let i=0;i<124;i++){
    const x=r()*29-14.5,z=4.97+r()*3.63;
    if(Math.abs(x+4.36)<1.98)continue;
    const y=spurHeight(x,z);
    if(y<.07 || y>4.93)continue;
    const h=.226+r()*.48;
    tuft(b,x,y-h*.23,z,h,i%2?0x70763c:0x956d35,1,r);
  }
  b.block(0, 0, 35.45, 15.9);
  b.block(.43, 8.31, 32.45, 2.19);
  b.shadow(0, .032, 0, 21.5, 11.84, .58);
}

function entrance(b) {
  const h = summit(-4.36);
  b.group(-4.36,h,3.93,0,()=>{
    // A projecting gate with deep stepped jambs and a brass-studded door.
    b.box(0, .79,-.25,3.36,5.16,1.54,ochre);
    b.box(0, 1.06,.55,2.01,2.32,.16,0x2a1e19);
    for (const side of [-1,1]) {
      b.box(side*1.22,1.04,.68,.45,2.35,.34,sun);
      b.box(side*1.22,.29,.73,.53,.61,.41,0xb08557);
    }
    b.box(0,2.29,.7,2.97,.22,.54,sun);
    b.box(0,2.14,.79,2.18,.12,.29,0x604330);
    b.box(0,3.29,.61,3.45,.12,.45,sun);
    parapet(b,3.35,3.48,.36);
    lookout(b,0,2.81,.55);
    for (let i=0;i<12;i++) {
      const x=(i-5.5)*.153;
      b.box(x,.99,.651,.147,2.09,.072,i%3?0x7a492b:0x8c5230);
      for(const y of [.35,.42,1.61,1.68]) b.box(x,y,.703,.032,.032,.035,0xb79a60);
    }
    b.beam([1.61,2.9,.15],[1.61,2.9,.95],.042,timber,6);
    b.cyl(1.61,2.59,.89,.128,.132,.35,0xf1bd72,8);
    b.cyl(1.61,2.811,.89,.047,.17,.14,timber,8);
    b.nightLamp(1.61,2.59,1.01,1.71,true);
    // Vary the run at two landings. The treads and both retaining walls
    // fill down to the rock and below the level of the basin.
    let z=.62;
    for (let i=0;i<35;i++) {
      const depth = i===0 || i===13 || i===24 ? .83 : .309;
      const y = -i*h/35, run = z+depth*.5;
      b.box(0, y-(h+y+.38)*.5,run,2.26,h+y+.38,depth+.014,
        color(0xb18b6e, .85+.13*sin(i*1.8)));
      b.box(0,y-.021,z+depth,2.28,.046,.081,0xd4ac85);
      for(const sign of [-1,1]) {
        b.box(sign*1.239,(y-h)*.5,run,.32,h+y+.71,depth+.014,0x87634f);
        b.box(sign*1.239,y+.37,run,.405,.083,depth+.025,0xb39679);
        if(depth>.5||i===34){
          // Each landing has a short masonry pier set into its retaining
          // cheek. Lamps on the lower turns trace the path after dusk.
          b.box(sign*1.239,y+.32,run,.48,.88,.48,0xa97e59);
          b.box(sign*1.239,y+.784,run,.56,.118,.56,0xe3c69a);
          if(i===13||i===34){
            b.cyl(sign*1.239,y+.944,run,.082,.104,.25,0xac7848,6);
            b.cyl(sign*1.239,y+1.093,run,.036,.139,.112,timber,6);
            b.nightLamp(sign*1.239,y+.977,run+.095,.84);
          }
        }
        const rows=Math.min(5,Math.floor((y+h)/.33));
        if(rows>0)b.group(sign*1.394,y+.332,run,sign*PI/2,
          ()=>rubble(b,depth,.001,0,rows,12634+i+sign*174,.299));
      }
      z+=depth;
    }
    b.block(0,z*.5,2.85,z);
  });
}

function fort(b) {
  b.group(21.45,0,-14.35,.228,()=>{
    foundation(b);
    // The watchtower occupies the uphill end. Lower rooms interrupt the
    // outer ramparts at different levels around the two open courts.
    b.group(-11.36,6.73,.76,0,()=>watchtower(b));
    const parts = [[-14.2,-8.27,7.07,2.93],[-8.27,-1.04,6.7,2.98],
      [-1.04,4.11,5.78,3.25],[4.11,9.5,5.06,3.08],[9.5,14.2,4.62,2.94]];
    for (const [i,[lo,hi,base,h]] of parts.entries()) {
      const width=hi-lo, x=(lo+hi)*.5;
      b.box(x,base-1.39,0,width,2.78,7.79,0x604639);
      b.box(x,base-.088,0,width,.21,7.95,0xa4866b);
      for (const side of [-1,1]) {
        b.group(x,base,side*3.65,side<0?PI:0,()=>{
          b.box(0,h*.5-.15,0,width,h+.3,.55, i%2?0xcb9866:0xc19367);
          rubble(b,width,-.068,.318,side===1?6:3,924+i*51+side*31);
          parapet(b,width,h,.075);
          b.box(0,.07,.28,width,.12,.166,0xc2915f);
          const count=Math.floor(width/.96);
          for(let j=0;j<count;j++) {
            const a=width*((j+.5)/count-.5);
            if(side===1&&i===1&&Math.abs(a+x+4.36)<1.67) continue;
            if((i===2&&Math.abs(a)<.88)||(i===4&&Math.abs(a-1.31)<.88))continue;
            embrasure(b,a,h-.9,.275,.133,.39,(i+j)%4===1);
            if(i%2===0&&j%2===0)b.box(a,h-1.63,.384,.127,.115,.47,timber,0,.086);
          }
          if(i===2||i===4)lookout(b,i===4?1.31:0,h-.74,.31);
        });
      }
      if (i===0||i===parts.length-1) {
        b.group(i===0?lo:hi,base,0,i===0?-PI/2:PI/2,()=>{
          b.box(0,h*.5-.15,0,7.85,h+.3,.56,ochre);
          rubble(b,7.79,-.077,.322,7,724+i*69);
          parapet(b,7.84,h,.075);
          lookout(b,-.74,h-.61,.28);
          for (let j=-3;j<=3;j++)embrasure(b,j,h-1.46,.281,.148,.381,j%3===0);
        });
      }
      if(i===2||i===4) {
        const top=base+h+(i===2?1.63:.93);
        b.box(x,(top+base)*.5,-.51,width-.4,top-base,5.5,shade);
        b.box(x,top,-.51,width-.27,.14,5.65,sun);
        for(let j=-2;j<=2;j++) {
          b.box(x+j*.69,top-.63,2.258,.181,.362,.069,timber);
          b.box(x+j*.69,top-.21,2.443,.11,.113,.46,timber);
        }
      }
    }
    entrance(b);
  });
}

// A tapered, bent stem. The projected direction of the limb supplies a
// stable pair of axes, even for the nearly upright leader.
function stem(b, origin, tip, radius, end, seed, trunk = false) {
  const dx = tip[0] - origin[0], dy = tip[1] - origin[1], dz = tip[2] - origin[2];
  const reach = Math.hypot(dx, dz), length = Math.hypot(reach, dy);
  const u = reach ? dx / reach : 1, v = reach ? dz / reach : 0;
  const curve = t => {
    const elbow = sin(PI * t) * length;
    const bow = elbow * (.086 * sin(seed + 5 * t) + .051 * cos(seed));
    const sweep = elbow * (.063 * sin(1.53 * seed) - .119);
    return [origin[0] + dx * t + u * sweep - v * bow,
      origin[1] + dy * t + elbow * .055 * sin(t * 4 + seed),
      origin[2] + dz * t + v * sweep + u * bow];
  };
  b.patch(origin[0], origin[2], trunk ? 9 : 4, trunk ? 12 : 3, 0x624734, (s, t) => {
    const p = curve(t), a = 2 * PI * s + seed + t * .68;
    const fluting = cos(5 * a + 2.2 * t);
    const r = mix(radius, end, t) * (1 + .134 * fluting + (trunk ? .67 * (1 - t) ** 8 : 0));
    const across = r * cos(a), along = r * sin(a) * dy / length;
    return [p[0] + u * along - v * across, p[1] - reach * r * sin(a) / length,
      p[2] + v * along + u * across, .76 + .23 * fluting + .18 * sin(a + seed) + .21 * t];
  });
  return curve;
}

function acacia(b, x, z, h,wind=0) {
  const y = b.ground(x, z);
  const turn = sin(x * z) * PI;
  b.block(x, z, h * .071, h * .071);
  h*=1-.54*Math.abs(wind);
  b.shadow(x, y + .016, z, .61 * h, .47 * h, .26);
  b.shadow(x, y + .009, z, .18 * h, .17 * h, .62);
  const bark = 0x5a4030;
  const green = [0x454d2b, 0x626731, 0x798144, 0x9d9e52, 0xbab675];
  // This windswept thorn leans away from the southern stair.
  const lean=h*wind;
  const crown = [x+lean+h*.16*sin(turn), y+h*.72, z+h*.13*cos(turn)];
  const trunk = stem(b, [x, y - .12, z], crown, h * .038, h * .012, turn, true);
  for (let i = 0; i < 5; i++) {
    const a = turn + i * 2.4;
    b.beam(trunk(.132), [x + h * .103 * sin(a), y - .028, z + h * .099 * cos(a)],
      h * .026, bark, 4, .013);
  }

  // Layer the thorn sprays almost level with one another. Fine sunlit
  // leaflets break up the edges and let the sky show through the canopy.
  function spray(p, angle, size, seed) {
    const u = cos(angle), v = sin(angle);
    const point = (a, c, d) => [p[0] + size * (a * u - c * v), p[1] + size * d,
      p[2] + size * (a * v + c * u)];
    const lean = sin(seed * 1.75 + angle);
    const tip = point(.71, .084 * lean, .18);
    const fork = point(.22, -.095 * lean, .11);
    b.tri(p, point(.03, .034, -.026), tip, bark);
    b.tri(p, point(.043, -.031, .032), fork, bark);
    b.leafSpray(point(.26, 0, .05), angle, size * .62, size * .43, 1.2, .17, 2, green[1]);
    b.leafSpray(tip, angle + 1.77, size * .45, size * .25, .36 + .66 * lean, .12, 2, green[3]);
    for (const side of [-1, 1]) {
      const t = cos(seed * 2.63 + side);
      const q = point(.43 + .22 * t, side * (.31 + .085 * lean), .16 + .12 * t);
      b.tri(fork, point(.24, .018 - .095 * lean, .084), q, timber);
      b.leafSpray(q, angle + side * (.69 + .21 * t), size * .52,
        size * (.31 + .082 * lean), .64 + side * .43 * t, .14 + .083 * t, 2, green[t > .27 ? 3 : 2]);
      if (Math.abs(z) < 28) {
        b.leafSpray(point(.64, side * .52, .25 + .14 * t), angle + .36 * t, size * .26,
          size * .135, .31, .35 * lean, 2, green[t > .6 ? 4 : 2]);
      }
    }
  }

  for (let i = 0; i < 9; i++) {
    const n = b.rand(), u = i / 8, t = turn + i * 2.4 + .62 * n;
    const base = trunk(.96 - .66 * u + .028 * sin(i));
    const reach = h * (.13 + .43 * u) * (.81 + .33 * n);
    const height = y + h * (.945 - .163 * u + .042 * n + .061 * sin(t));
    const fork = [mix(base[0], x+lean + cos(t + .21) * reach, .61), height - h * (.13 + .069 * u),
      mix(base[2], z + sin(t + .21) * reach, .61)];
    const branch = stem(b, base, fork, h * (.01 + .011 * u), h * .008, t);
    for (const side of [-1, 1]) {
      const angle = t + side * (.19 + .33 * n);
      const p = [x+lean + reach * cos(angle), height + h * .031 * side, z + reach * sin(angle)];
      const twig = stem(b, fork, p, h * .009, h * .002, angle);
      const length = h * (.184 + .093 * n);
      spray(p, angle + .32, length, i);
      spray(p, angle - 1.21, length * .81, i + 2);
      if (side > 0 && Math.abs(z) < 29) {
        const split = twig(.52);
        const tip = [split[0] - sin(t) * .093 * h, split[1] + .035 * h, split[2] + cos(t) * .093 * h];
        b.beam(split, tip, .018, bark, 3, .006);
        spray(tip, angle + 2.12, length * .62, i + 4);
      }
    }
    const thorn = [fork[0] + .084 * h * cos(t + .95), fork[1] + h * .012, fork[2] + .084 * h * sin(t + .95)];
    b.tri(branch(.75), branch(.82), thorn, bark);
  }
}

// Northern Najdi courtyards have stone footings, a stepped roof screen,
// narrow openings and triangular ventilation bands. Faces look into a
// lane or a garden. Only the sheltered entrance has large timber shutters.
function dwelling(b, x, z, yaw, w, d, h, pigment) {
  const y = b.ground(x,z);
  const near = Math.abs(z)<34;
  const base = 0x8a6650;
  b.group(x,y,z,yaw,()=>{
    b.block(0,0,w,d);
    b.shadow(0,.012,0,w*.84,d*.8,.52);
    b.box(0,-.23,0,w+.04,1.33,d+.04,base);
    b.box(0,h-.35,0,w-.42,.13,d-.42,shade);
    for(let j=0;j<4;j++) {
      const span=j%2?d:w, front=j%2?w:d;
      b.group(0,0,0,j*PI*.5,()=>{
        const batter=.21/h;
        const edge=(x,y,z=0)=>[x,y,front*.5-y*batter+z];
        function face(a,c,lo,hi) {
          const xl=a===-span*.5, xr=c===span*.5;
          b.quad(edge(a+(xl?lo*batter:0),lo),edge(c-(xr?lo*batter:0),lo),
            edge(c-(xr?hi*batter:0),hi),edge(a+(xl?hi*batter:0),hi),pigment);
        }
        if(j===0) {
          // Cut the opening into the wall so a low sun casts across
          // the reveal and only the step stands proud of the plinth.
          face(-span*.5,-.68,.21,h);
          face(.68,span*.5,.21,h);
          face(-.68,.68,2.16,h);
          for(const sign of [-1,1]) {
            const a=.68*sign;
            b.quad(edge(a,.33),edge(a,2.16),edge(a,2.16,-.31),edge(a,.33,-.31),shade);
          }
          b.box(0,1.2,front*.5-.27,1.47,2.06,.14,0x361e14);
          for(let i=0;i<10;i++) {
            const x=(i-4.5)*.132;
            b.box(x,1.26,front*.5-.19,.127,1.81,.054,i%3?timber:0x78472b);
            for(const y of [.64,1.68]) b.box(x,y,front*.5-.148,.033,.036,.048,0xe8bb70);
          }
          b.box(0,2.16,front*.5-.09,1.76,.14,.66,0x674331);
          b.box(0,2.29,front*.5,1.86,.15,.39,0xe2bf8e);
          b.box(0,.21,front*.5+.167,1.79,.432,.52,base);
          b.box(0,.1,front*.5+.542,1.97,.204,.43,0xb59776);
        } else face(-span*.5,span*.5,.21,h);
        if(near) {
          // Anchor the lower dwellings in the same granite as the fort,
          // leaving the worn threshold clear of the courses.
          const seed=Math.round(5463+x*21+z*15+j*89);
          const width=j?span:span*.5-.88;
          const start=j?[0]:[-1,1];
          for(const sign of start){
            b.group(sign*(span*.5-width*.5),0,front*.5+.021,0,
              ()=>rubble(b,width,.475,0,2,seed+sign,.244));
          }
        }
        const roof=front*.5-.206;
        b.box(0,h-.119,roof,span-.267,.28,.29,pigment);
        b.box(0,h+.038,roof,span-.237,.065,.34,0xefd9b0);
        for(const sign of [-1,1]) {
          for(let k=0;k<3;k++) {
            const width=1.13-.31*k;
            b.box(sign*(span*.5-.23-.5*width),h+.126+.155*k,roof,width,.172,.306,pigment);
          }
        }
        if(j===2) return;
        for(let i=-2;i<=2;i++) {
          const x=i*.463, y=h-.612;
          b.tri(edge(x-.149,y,.018),edge(x+.149,y,.018),edge(x,y+.214,.018),0x3b271e);
          b.tri(edge(x-.149,y,.024),edge(x+.149,y,.024),edge(x-.094,y+.055,.024),0xa27755);
        }
        for(const sign of [-1,1]) {
          const x=span*.267*sign;
          const y=h>4.9?h-1.85:1.67;
          const at=edge(x,y,.021)[2];
          b.box(x,y,at,.46,.87,.091,0x2c1b14);
          b.box(x,y+.455,at,.66,.086,.222,timber);
          b.box(x,y-.43,at,.67,.114,.226,sun);
          b.windowPane(x,y,at+.05,.319,.667,0xf8ba6e,0,near&&j===0?.56:0);
          for(let i=-1;i<=1;i++)b.box(x+i*.118,y,at+.081,.036,.812,.049,timber);
          if(near||j===0)b.box(x,y+.074,at+.086,.451,.062,.056,timber);
          if(!j) {
            b.box(x,h-.87,roof+.32,.15,.101,.89,0x634732,0,.114);
            b.box(x-.087,h-.827,roof+.32,.04,.156,.89,timber,0,.114);
            b.box(x+.087,h-.827,roof+.32,.04,.156,.89,timber,0,.114);
          }
        }
      });
    }
    if(!near)return;
    // A palm-pole awning and a pair of split-cane drying baskets.
    const e=d*.5+.09;
    for(const side of [-1,1]) {
      b.beam([side*1.72,-.083,e+1.72],[side*1.77,2.46,e+1.77],.056,timber,6,.043);
      b.beam([side*1.77,2.46,e+1.77],[side*1.77,2.75,e-.35],.043,timber,6);
      b.block(side*1.72,e+1.72,.14,.14);
    }
    b.beam([-1.98,2.469,e+1.77],[1.98,2.469,e+1.77],.046,timber,6);
    for(let i=0;i<10;i++) {
      const tint=i===1||i===8?0xbfa677:i===2||i===7?0x80583d:0x473531;
      b.patch(0,e+.9,2,6,tint,(u,v)=>{
        const x=(i+u)*.366-1.83;
        return [x,2.75-.293*v-.19*sin(PI*v)-.086*(1-(x/1.83)**2),e-.24+v*2.16,
          .96+.093*cos(x*4.6+v)];
      });
    }
    for(let i=0;i<2;i++){
      const x=1.26+i*.6,h=.47-i*.17;
      b.cyl(x,h*.5,e+.38,.306,.19,h,0xa67947,11);
      for(let j=1;j<=4;j++)b.cyl(x,j*h*.25,e+.38,.205+j*.029,.207+j*.029,.025,
        j%2?0x785633:0xd1aa6c,11);
    }
  });
}

// The same fieldstone is sorted by size at the edge of the date garden.
// Step the two leaves and seat flat split capstones across both of them.
function wall(b,x,z,yaw,length) {
  const y=b.ground(x,z);
  const count=Math.ceil(length/.67),width=length/count;
  const r=randomSeed(Math.round((x+z)*213));
  b.group(x,y,z,yaw,()=>{
    b.block(0,0,length,.52);
    b.box(0,.221,0,length,.74,.314,0x553e32);
    for(const side of [-1,1]){
      rubble(b,length,.594,side*.156,3,Math.floor(r()*65536),.211,side);
    }
    for(let i=0;i<count;i++){
      const cx=(i+.5)*width-length*.5;
      const tilt=.036*sin(4*cx)+.014*cos(3*cx);
      const t=.08+.075*r();
      b.box(cx,.571+t*.5,0,width*.982,t,.49+.064*r(),granite[(i+2)%6],.05*cos(i),.053,tilt);
      if(i===0||i===count-1)b.box(cx,.59,0,width*.48,.417,.44,0x95704d,.05*cos(i),0,tilt);
    }
  });
}

function farmsteads(b) {
  for(const plot of [
    [-13.66,11.63,1.31,6.7,5.3,4.02,0xb5855d],[-16.78,19.54,.83,7,6.4,5.98,0xc19465],
    [15.1,20.15,-1.31,7.69,5.81,3.77,0xba875a],[21.08,13.78,-.31,7.21,5.36,5.63,0xbb8f65],
    [-11.94,-45.63,.29,7.84,6.76,4.32,0xc49b73],[-17.53,-51.26,1.01,6.53,5.84,5.86,0xa97b51],
    [18.4,-47.1,-.23,8.11,6,5.62,0xc29268],[10.12,-52.84,-.36,7.4,5.3,4.02,0xcda177],
    [23.95,-39.39,-1.22,8.46,5.9,3.69,0xae8059],
  ]) dwelling(b,...plot);
  for(const fence of [
    [-7.83,23.41,1.29,5.06],[-12.15,26.05,.06,6.79],[8.21,23.61,-1.31,5.46],
    [-12.34,-35.32,1.2,5.82],[18.38,-31.64,.09,6.95],[17.05,-37.61,-1.18,4.29],
  ]) wall(b,...fence);

  // A windlass draws from the well between the date gardens. The bucket
  // hangs from the spindle and the opening is modelled as an annulus.
  b.group(-6.32,0,9.62,.53,()=>{
    b.block(0,0,1.86,1.86);
    b.shadow(0,.004,0,1.82,1.63,.49);
    b.cyl(0,.021,0,.89,.9,.048,0x221819,16);
    for(let j=0;j<3;j++)for(let i=0;i<15;i++){
      const a=(i+j*.5)*2*PI/15;
      b.box(.749*sin(a),.126+j*.249,.749*cos(a),.332,.241,.296,
        j===2?0xb89879:granite[(i+j)%granite.length],a);
    }
    for(const side of [-1,1]) {
      b.beam([.911*side,-.07,0],[.91*side,1.93,.04],.088,timber,7,.068);
      b.beam([.892*side,.02,.36],[.91*side,1.5,.04],.054,timber,6);
    }
    b.beam([-1.09,1.73,.04],[1.18,1.73,.04],.097,timber,10);
    for(let i=-4;i<=4;i++)b.beam([i*.041,1.73,.04],[i*.041+.038,1.73,.04],.126,0xb49461,9);
    b.beam([.14,1.73,.154],[.14,.68,.154],.012,0xab8753,5);
    b.cyl(.14,.533,.154,.171,.126,.29,0x614128,10);
    b.beam([1.12,1.73,.04],[1.12,1.48,.24],.045,timber,6);
    b.beam([1.12,1.48,.24],[1.38,1.48,.24],.039,timber,6);
  });
}

function valley(b) {
  for (const [x, z, h,wind] of [[-7.72,14.56,4.52], [9.82,15.6,4.12,-.34], [17.4,5.58,4.58],
    [-8.2,-19.82,4.61], [-14.6,6.81,4.14], [7.91,-28.4,3.72], [13.32,-39.54,4.52],
    [-9.21,37,4.76], [-12.4,41,3.55], [10.44,48,5.8], [-12.4,-40.4,3.61]]) acacia(b,x,z,h,wind);

  // Dates cluster on the lower ground where the side gullies fan into
  // the basin. Dry grasses thin out away from the irrigated strips.
  for (const [x,z,h] of [
    [-11.35,5.21,6.86],[-9.16,1.65,5.47],[-11.76,-2.87,5.54],[-14.5,-17.3,6.55],
    [-17.54,-19.7,7.32],[-12.77,-21.58,4.76],[-16.05,-36.4,6.32],[-9.52,-38.41,5.81],
    [-10.52,24.61,6.5],[-14.77,29,5.47],[-17.16,33.47,6.06],
    [11.83,25.3,5.54],[15.34,28.21,7.44],[18.55,26.51,6.61],
    [9.63,-43,6.85],[12.22,-45.7,5.31],[20.21,-35,5.87],[22.52,-33.43,4.98],
  ]) {
    const y=b.ground(x,z);
    b.palm(x,y,z,h);
    for(let k=0;k<15;k++) {
      const a=k*2.398+x, r=.28+1.74*b.rand();
      const tx=x+cos(a)*r, tz=z+sin(a)*r;
      b.grass(tx,b.ground(tx,tz)-.027,tz,(.32+.49*b.rand())*(1.13-.19*r),
        k%3===0?0x8c843a:k%3===1?0x788243:0xb4a060,k%3);
    }
  }
  // Small pockets of green gather in the shade of the well and walls.
  for(const [x,z,rx,rz] of [
    [-6.12,11.31,1.48,.77],[-7.22,13.67,1.23,1.43],[-9.99,8.3,1.21,2.17],
    [-7.24,23.41,.96,2.24],[7.37,23.56,.81,2.35],[9.26,16.42,2.23,1.26],
    [-6.4,-19.13,2.11,1.05],[-10.12,-37,3.83,1.34],[15.41,-31.17,2.34,.69],
  ]) {
    b.shadow(x,.004,z,rx*1.48,rz*1.51,.26);
    for(let j=0;j<41;j++){
      const a=2.4*j, distance=Math.sqrt(b.rand());
      const tx=x+rx*distance*cos(a), tz=z+rz*distance*sin(a);
      const size=(.27+b.rand()*.51)*(1.04-.44*distance);
      b.grass(tx,b.ground(tx,tz)-.014,tz,size,[0x777839,0xa49b56,0x636538][j%3],j%4===0?0:1);
    }
  }
  const sites=[[-9,18],[7.8,-24],[9.5,9],[-10,-25],[-13,2],[13.6,-34]];
  for (let i = 0; i < 184; i++) {
    const x = (i % 2 ? 1 : -1) * (3.67 + b.rand() * 21);
    const z = 57 - b.rand() * 114;
    const r = .16 + b.rand() ** 2 * .65;
    if (sites.some(([a,c])=>(a-x)**2+(c-z)**2<3.4)) continue;
    if (b.blocks.some(block=>{
      const dx=x-block.x,dz=z+b.center-block.z;
      return Math.abs(dx*block.cos-dz*block.sin)<block.w+.6*r &&
        Math.abs(dx*block.sin+dz*block.cos)<block.d+.6*r;
    })) continue;
    const y = b.ground(x, z);
    for (let j = 0; j < 4; j++) {
      const d = r / (1 + .66 * j);
      const tx = x + r * sin(j * 2.4), tz = z + r * cos(j * 2.4);
      const pigment = granite[(i + j) % granite.length];
      if (d > .27) b.stone(tx, y + d * .11, tz, d, d * .52, d * .78, pigment, 0, z, .31);
      else b.rock(tx, y + d * .11, tz, d, d * .52, d * .78, pigment, 0, z, .31);
    }
    b.grass(x + r, y, z, .25 + .59 * b.rand(), i % 2 ? 0xae9b56 : 0x8a924e);
    if (r > .55) b.shadow(x, y + .02, z, 1.57 * r, 1.89 * r, .28);
  }
  for (const side of [-1, 1]) {
    for (let z = -36; z < 35; z += .44) {
      if (sin(.57 * z + side) > .56 || Math.abs(z - 5) < 1.41) continue;
      // Preserve the district seed while breaking the even spacing
      // into fans of scree and scattered chips outside the ridden track.
      const across = b.rand(), size = b.rand(), shape = b.rand();
      const pigment = granite[Math.floor(b.rand() * 6)], rotation = b.rand();
      const pocket = Math.max(0, sin(1.34 * z - side) + .24 * cos(3.1 * z));
      const r = .029 + size * size * (.072 + .132 * pocket);
      const x = side * (2.31 + sin(.39 * z) * .26 + (across - .28) * 1.08 + .37 * pocket);
      const tz = z + .43 * cos(1.34 * z - side) + .38 * (rotation - .5);
      const y = b.ground(x, tz);
      if (r > .094) {
        b.stone(x, y + .16 * r, tz, r, r * (.43 + .34 * shape), r * 1.18, pigment, 0, rotation * PI);
        b.shadow(x, y + .004, tz, 1.32 * r, 1.43 * r, .39);
      } else b.rock(x, y + .11 * r, tz, r, r * .65, r * 1.17, pigment, 0, rotation * PI);
      if (pocket > .42) {
        for (let j = 0; j < 3; j++) {
          const s = .012 + .053 * shape * (.74 + .26 * cos(j + z));
          const a = rotation * PI * 2 + j * 1.92;
          b.rock(x + (.11 + j * .079) * cos(a), y + s * .15, tz + .24 * sin(a),
            s, .62 * s, s * 1.19, granite[j + 1], 0, a);
        }
      }
    }
  }
}

function perch(b) {
  const [x, y, z] = places[stops.hail].point;
  // Only the upright is solid. The splayed foot sits below walking height.
  b.block(x, z, .34, .34);
  b.group(x, y - 1.52, z, .14, () => {
    b.shadow(0, .012, 0, .54, .55, .36);
    b.cyl(0, .08, 0, .28, .36, .19, 0x986146, 10);
    b.cyl(0, .2, 0, .127, .23, .12, 0xc48649, 10);
    b.cyl(0, .664, 0, .078, .105, .817, timber, 10);
    for (const h of [.27, .34, .92, 1.02]) b.cyl(0, h, 0, .112, .112, .04, 0xf5bf60, 10);
    b.cyl(0, 1.12, 0, .241, .091, .17, 0x905133, 14);
    b.cyl(0, 1.208, 0, .266, .257, .047, 0xeda948, 14);
    b.cyl(0, 1.265, 0, .242, .266, .075, 0x2c6857, 14);
    for (let i = 0; i < 14; i++) {
      const edge = (k, r, h) => [cos(k * PI / 7) * r, h, sin(k * PI / 7) * r];
      b.tri(edge(i, .246, 1.2), edge(i + 1, .246, 1.2), edge(i + .5, .176, 1.116), i % 2 ? 0xf3cc78 : 0x282f3a);
    }
  });
}

export function buildHail(b) {
  aja(b);
  fort(b);
  farmsteads(b);
  valley(b);
  scree(b);
  perch(b);
}

// Each articulated part fits in a single mesh. Keep the moving bird out of
// the cached shadow atlas so a perched silhouette cannot remain after takeoff.
export function createHailEffects(scene,materials,traveller) {
  const {arm,fore}=traveller.person.arms[0];
  const wrist=gauntlet(fore,materials);
  const glove=wrist.parent;
  const grip=new T.Vector3();
  const index=stops.hail,place=places[index];
  const bird=createFalcon(materials);
  const shadow=new T.Mesh(new T.PlaneGeometry(1.23,.56),new T.MeshBasicMaterial({
    color:0x210f04,map:materials.shade.map,transparent:true,opacity:.38,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-2,
  }));
  shadow.rotation.x=-PI/2;
  scene.add(bird.root,shadow);
  const v=(x,y,z)=>new T.Vector3(x,y,z);
  const perch=v(...place.point);
  perch.y-=.213;
  const lift=v(2.61,5.07,-4.5);
  const launch=new T.CubicBezierCurve3(perch,v(-.7,3.22,4.97),v(3.16,4.41,-1.68),lift);
  const climb=new T.CubicBezierCurve3(lift,v(1.61,6.75,-10.05),v(-7,10.2,-23),v(-7,12,-33));
  const tangent=new T.Vector3();
  const route=(t,out,variation)=>{
    if(t<=1.63)return launch.getPoint(t/1.63,out);
    if(t<=4.83)return climb.getPoint((t-1.63)/3.2,out);
    const phase=(t-4.83)*.607;
    return out.set(4-11*cos(phase),12+(2.82+.3*variation)*sin(phase),-33-15.44*sin(phase));
  };
  let takeoff;
  return state=>{
    const free=state.earned.has(index);
    if(!free)takeoff=undefined;
    bird.root.visible=state.index===index;
    glove.visible=bird.root.visible;
    shadow.visible=false;
    if(!bird.root.visible)return;
    const drift=state.reduced?0:state.time;
    if(free&&takeoff===undefined)takeoff=drift-(state.flash>0?3.9-state.flash:5.4);
    const t=free?(state.reduced?5.4:Math.max(0,drift-takeoff)):0;
    const variant=state.sceneVariant??0;
    const open=1-smooth(.15,1.14,t);
    if(open>0){
      const weight=state.reduced?0:.12*Math.sin(t*14)*Math.exp(-t*5);
      arm.rotation.set(mix(arm.rotation.x,1.115-weight,open),0,mix(arm.rotation.z,-.83,open));
      fore.rotation.set(mix(fore.rotation.x,.57-weight,open),0,mix(fore.rotation.z,-.049,open));
      wrist.getWorldPosition(grip);
      if(!free || t<=.045)perch.set(grip.x,grip.y-place.height,grip.z+spacing*index);
    }
    const flight=smooth(.04,.54,t);
    route(t,bird.root.position,variant);
    route(t+.03,tangent,variant).sub(bird.root.position).normalize();
    bird.root.position.y+=place.height;
    bird.root.position.z-=spacing*index;
    const pitch=Math.asin(tangent.y)*flight;
    const bank=flight*(.34*sin(t*1.28)-.12);
    bird.root.rotation.set(pitch,mix(-.86,Math.atan2(-tangent.x,-tangent.z),flight),bank,'YXZ');
    bird.update({
      time:drift,pitch,bank,phase:t<=.24?'perched':t<1.13?'takeoff':'flying',
      progress:t<=.24?1:smooth(.24,1.13,t),fold:.62*(1-smooth(0,.24,t)),
      wingCycle:t*2.13+.22,wingPower:free?1-.92*smooth(.58,3.77,t):0,
      glance:free?0:Math.atan2(state.x-place.point[0],Math.abs(state.s+bird.root.position.z)+1)*.33
    },state.reduced);
    if(t>.02&&t<3.23){
      const {x,z}=bird.root.position;
      shadow.visible=true;
      shadow.position.set(x,terrainY(x,-z)+.023,z);
      shadow.material.opacity=.49*(1-smooth(.6,3.23,t))*(1-.5*state.night);
      shadow.rotation.z=-bird.root.rotation.y;
    }
  };
}
