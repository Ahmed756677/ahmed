import { grids, elevations } from './relief-data.js';

// Terrain rasters use cartographic axes (+s north). All consumers, including
// the pilots' altimeter and the worker building the landscape, sample the same
// fields. Linear interpolation also keeps the triangles continuous at tile edges.
const sat=t=>Math.max(0,Math.min(1,t));
const ease=t=>t*t*(3-2*t);
const fade=(a,b,n)=>ease(sat((n-a)/(b-a)));
const lerp=(a,b,t)=>a+(b-a)*t;

function sample({at,width,height,low,scale},x,y) {
  const i=Math.min(width-2,Math.floor(x)), j=Math.min(height-2,Math.floor(y));
  const a=at+j*width+i, b=a+width;
  return low+scale*lerp(lerp(elevations[a],elevations[a+1],x-i),
    lerp(elevations[b],elevations[b+1],x-i),y-j);
}

// The two sand seas are sculpted into the same height field sampled by
// the flight model and road builder. Model long windward slopes, narrow
// lee faces and secondary crescent crests over the surveyed relief.
export function sandSea(x,s) {
  if(s< -38 && x>18 && x<479 && s> -451) {
    const d=((x-243)/225)**2+((s+245)/207)**2;
    return fade(1,.64,d)*fade(19,63,x)*fade(-41,-93,s);
  }
  if(s>235&&s<324&&x> -271&&x< -39){
    const a=x+156, b=s-281+.073*a;
    return fade(1,.3,(a/112)**2+(b/42)**2);
  }
  return 0;
}

function duneHeight(x,s){
  const mask=sandSea(x,s);
  if(mask===0)return 0;
  const north=s>0;
  const u=north?.184*x-.096*s:.149*x-.174*s;
  const v=north?.176*s+.092*x:.136*x+.089*s;
  const curl=.74*Math.sin(.32*v)+.4*Math.sin(1.19*v+.5*Math.cos(.77*u));
  const crest=u+.84*Math.sin(.268*u+.147*v)+curl;
  const ripple=2.14*crest-.57*v+1.32*Math.sin(v*.736);
  const profile=.5+.5*Math.sin(crest+.47*Math.sin(crest+1.18));
  const lobe=.5+.5*Math.cos(ripple);
  const lift=.68+.32*Math.cos(.6*v-.25*Math.sin(u*.522));
  return mask*lift*((north?2.76:3.86)*profile**1.79+.83*lobe**3*(.39+.61*profile));
}

export function airRelief(x,s) {
  const i=(x+555)*.4, j=(s+550)*.4, g=grids.sky;
  const border=Math.min(i,j,g.width-1-i,g.height-1-j);
  // The playable chart has a coarse apron. In particular keep the
  // northern plains dry behind the final oasis and border forts.
  // Cross-fade in the overlap with the fine grid, before its last cell.
  const rim=975-Math.max(Math.abs(x),Math.abs(s));
  if(rim<=0)return -5;
  let m;
  if(border>=10)m=sample(g,i,j);
  else{
    const far=sample(grids.fringe,130+x/7.5,130+s/7.5);
    m=border<=0?far:lerp(far,sample(g,i,j),ease(border*.1));
  }
  if(m<=0)return Math.max(-5,m*.095);
  // Keep the shore at sea level. At the scale of the flight path the sampled
  // Sarawat relief needs more separation from the foothills than the plains.
  const ridge=fade(570,2340,m);
  const spine=Math.sin(x*.27-s*.32+.66*Math.sin(x*.18+s*.34));
  const incision=.53*Math.sin(x*.49+s*.28)+.32*Math.cos(x*.27-s*.56);
  const erosion=(1.02-Math.abs(spine+incision)*1.22)*(.26+ridge*2.18);
  const sand=Math.sin(.12*x+.057*s+1.75*Math.sin(s*.052))*.36*(1-ridge);
  const plain=fade(0,180,m)*(.65+erosion+sand);
  // The exaggerated vertical scale of the highland flight course makes the
  // opposite shore of the Gulf rise like a cliff over the Corniche. Ease back
  // towards the chart's horizontal scale on the far side of the water.
  const gulf=fade(332,388,x)*fade(181,263,s);
  const above=(m*(.0099+.00134*ridge)+plain)*lerp(1,.105,gulf)+duneHeight(x,s)*fade(0,130,m);
  // The national raster compresses the western ridges and bed of Wadi
  // Najran into very few cells. Keep the sampled relief on both sides,
  // opening a descending alluvial strip for the old houses and orchards.
  let surface=above;
  if(Math.abs(x+4)<39 && Math.abs(s+389)<24){
    const dx=x+4,ds=s+389;
    const bank=ds-3.51*Math.sin(dx*.15)-.64*Math.cos(.31*dx);
    const inner=fade(19.5,7.4,Math.abs(bank))*fade(39,18,Math.abs(dx));
    const bed=15.72-.162*dx+.00697*bank*bank+.16*Math.sin(.4*dx+.31*ds);
    surface=lerp(above,bed,inner*.925);
  }
  // The central quarter of Medina sits in a basin. Taper the coarse
  // relief into the precinct, leaving the outer lava ridges undisturbed.
  if(Math.abs(x+230)<43 && Math.abs(s-37)<40){
    const dx=x+230,ds=s-37;
    const bowl=fade(1,.23,(dx/43)**2+(ds/40)**2);
    const bench=6.92-.017*ds+.0061*dx+.087*Math.sin(dx*.19+ds*.21);
    surface=lerp(surface,bench,.929*bowl);
  }
  return lerp(-5,Math.max(.025,surface),fade(0,118,rim));
}

// Ground hubs compress between 8 and 32 km each. Keep hand-built foundations
// and passable roads full size while fitting the incoming contour to the outer
// views. The oasis, port, Tihamah shelf and Corniche stay naturally low.
const factors={ahsa:.03,eastern:.013,najd:.065,hail:.071,alula:.078,jeddah:.019,sea:.012,asir:.049};
function hills(key,x,along){
  const g=grids[key];
  const delta=altitude(key,x/186,along/160)-g.base;
  const crest=key==='asir';
  const cut=crest?-470:key==='jeddah'||key==='eastern'?-18:-89;
  return Math.max(cut,delta)*factors[key];
}

// Each street has its own bearing. The end of the garden avenue looks
// east-northeast, the approach to A'arif slightly west of north, and the
// Abha lookout west-southwest over the escarpment. Apply the same rotation
// to near and distant terrain, while the pilot's chart stays north-up.
const bearings = {ahsa:60, hail:-24, asir:-115};
const axes=Object.fromEntries(Object.entries(bearings).map(([key,degrees])=>{
  const a=degrees*Math.PI/180;
  return [key,[Math.cos(a),Math.sin(a)]];
}));
export function altitude(key,x,along){
  const axis=axes[key];
  const east=axis?axis[0]*x+axis[1]*along:x;
  const north=axis?axis[0]*along-axis[1]*x:along;
  const field=grids[key];
  return sample(field,(field.width-1)*sat(.5+.5*east),(field.height-1)*sat(.5+.5*north));
}

const ids=['ahsa','eastern','najd','hail','alula','jeddah','sea','asir'];
export function localRelief(x,s,spacing) {
  const side=fade(45,94,Math.abs(x));
  const abha=s-7*spacing;
  if(abha>77){
    const open=fade(77,118,abha);
    // A deep break in the slope below the lookout. Peaks rise again behind it.
    // Average a small footprint in the ravine to avoid an artificial sawtooth
    // at the edge of a coarse DEM pixel. Restore detail at the distant rim.
    const centre=hills('asir',x,abha);
    const north=(hills('asir',x-5.3,abha+4.5)+hills('asir',x+5.3,abha+4.5))*.5;
    const south=(hills('asir',x-5.3,abha-4.5)+hills('asir',x+5.3,abha-4.5))*.5;
    const folded=.46*centre+.27*(north+south);
    const ridge=fade(119,171,abha);
    return (open+side*(1-open))*folded*(.67+.31*ridge)+open*(8+ridge*5);
  }
  if(side===0)return 0;
  if(s<=48)return side*hills('ahsa',x,s);
  if(abha>=-spacing*.5)return side*fade(-66,-14,abha)*hills('asir',x,abha);
  const n=Math.floor(s/spacing);
  const t=s-n*spacing;
  const a=ids[n],b=ids[n+1];
  const from=a==='sea'?0:hills(a,x,t);
  const to=b==='sea'?0:hills(b,x,t-spacing);
  return side*lerp(from,to,fade(50,spacing-50,t));
}
