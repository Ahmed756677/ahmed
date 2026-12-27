import * as T from './vendor/three.js';
import { stoneTrace, contourNormal } from './weathering.js';
import { spacing, stops } from './places.js';

// Small first draw, replace only the pixels when the compressed local surface is decoded.
// Failure of an individual texture never changes a model or its collision envelope.
const defaults={
  moonlight:'#000000', erosion:'#808080', fibres:'#785438', strata:'#ac7357', setts:'#b39170', teak:'#79553a',
  copper:'#273f64', adobe:'#c69e74', swell:'#808048', basalt:'#78664b', earth:'#756046', plaster:'#9e845b', trail:'#93816e', sand:'#887862',
  palm:'#65594c', timber:'#442819', starlight:'#1b2f45', daylight:'#91bcdc',
  afterglow:'#f4b687', plumage:'#92887d', footing:'#c7ab8a', masonry:'#c79d76', saddlework:'#dab98d', traveller:'#bb8060',
};
export function surfaceLibrary() {
  const textures={}, pending=new Map();
  let disposed=false;
  for(const [name,color] of Object.entries(defaults)){
    const source=document.createElement('canvas');
    source.width=source.height=8;
    const c=source.getContext('2d');
    c.fillStyle=color;c.fillRect(0,0,8,8);
    if(name==='saddlework'){
      c.fillStyle='#ab5044';c.fillRect(4,0,4,4);
      c.fillStyle='#684431';c.fillRect(0,4,4,4);
      c.fillStyle='#97382d';c.fillRect(4,4,4,4);
    }
    if(name==='footing'){
      c.fillStyle='#a47754';c.fillRect(4,0,4,4);
      c.fillStyle='#766944';c.fillRect(0,4,4,4);
      c.fillStyle='#e5d5be';c.fillRect(4,4,4,4);
    }
    if(name==='masonry'){
      c.fillStyle='#d7cdc5';c.fillRect(4,0,4,4);
      c.fillStyle='#897669';c.fillRect(0,4,4,4);
      c.fillStyle='#cba989';c.fillRect(4,4,4,4);
    }
    if(name==='plumage'){
      c.fillStyle='#564e49';c.fillRect(0,0,4,4);
      c.fillStyle='#544e49';c.fillRect(0,4,4,4);
      c.fillStyle='#ded0b0';c.fillRect(4,4,4,4);
    }
    const texture=new T.Texture(source);
    texture.name=name;
    texture.colorSpace=name==='swell'||name==='erosion'||name==='moonlight'?T.NoColorSpace:T.SRGBColorSpace;
    texture.wrapS=texture.wrapT=T.RepeatWrapping;
    if(name==='moonlight')texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;
    if(['fibres','strata','setts','teak','adobe'].includes(name))texture.wrapT=texture.wrapS=T.MirroredRepeatWrapping;
    if(['afterglow','daylight','starlight','copper'].includes(name))texture.wrapT=T.ClampToEdgeWrapping;
    texture.anisotropy=['erosion','saddlework','masonry','footing','setts','trail','fibres'].includes(name)?8:4;
    texture.needsUpdate=true;
    textures[name]=texture;
  }
  function load(name) {
    if(!pending.has(name)){
      const image=new Image();
      image.decoding='async';
      image.src=new URL('./materials/'+name+'.webp',import.meta.url).href;
      pending.set(name,image.decode().then(()=>{
        if(disposed)return;
        const texture=textures[name];
        texture.dispose();
        texture.image=image;
        texture.userData.ready=true;
        texture.needsUpdate=true;
      }).catch(()=>{/* retain the matching fallback colour */}));
    }
    return pending.get(name);
  }
  return {
    ...textures,
    prime(airborne) {
      const first=airborne?['plumage','moonlight','copper','swell','afterglow','basalt','starlight','earth','plaster','timber']:
        ['trail','adobe','footing','masonry','plaster','daylight','sand','saddlework','basalt','earth','timber'];
      return Promise.race([Promise.all(first.map(load)),new Promise(resolve=>setTimeout(resolve,900))]);
    },
    detail(){
      return Promise.race([Promise.all(Object.keys(textures).map(load)),
        new Promise(resolve=>setTimeout(resolve,850))]);
    },
    dispose(){
      disposed=true;
      for(const t of Object.values(textures))t.dispose();
    }
  };
}

// The mesh carries a real geometric surface. Its coating follows local coordinates
// so grain never swims on a moving saddle, sail or forearm.
export function paintedMaterial(maps, character=false) {
  const {texture,positionLocal:p,normalLocal,vec2,vec3,mix,uniform,smoothstep,abs,attribute,bumpMap}=T.TSL;
  const tint=attribute('color','vec3');
  const n=abs(normalLocal);
  const strength=uniform(1);
  const m=new T.MeshStandardNodeMaterial({side:T.DoubleSide,shadowSide:T.DoubleSide});
  const uv=vec2(mix(p.x,p.z,smoothstep(.55,.85,n.x)),mix(p.y,p.z,smoothstep(.50,.82,n.y)));
  if(character){
    const dress=attribute('dress','vec3');
    const cloth=texture(maps.saddlework,dress.xy).rgb;
    // Blend the sampled fibres, never their coordinates. Interpolating two
    // projected positions across a muscle used to drag the relief sideways
    // on the chest and leave pinched ridges where the shoulder turned.
    const axis=n.mul(n);
    const scale=3.16;
    const weave=texture(maps.plaster,p.yz.mul(scale)).r.mul(axis.x)
      .add(texture(maps.plaster,p.xz.mul(scale)).r.mul(axis.y))
      .add(texture(maps.plaster,p.xy.mul(scale)).r.mul(axis.z));
    const painted=tint.mul(weave.mul(.33).add(.885));
    // Edge fibres catch the skylight. Coarse wool and short camel hair give
    // a much broader sheen than the lower-left leather quadrant.
    const fur=dress.x.lessThan(.5).select(1,0).mul(dress.y.greaterThan(.5).select(1,0)).mul(dress.z);
    const leather=dress.x.lessThan(.5).select(1,0).mul(dress.y.lessThan(.5).select(1,0)).mul(dress.z);
    const facing=T.TSL.normalView.dot(T.TSL.positionViewDirection).abs().clamp(0,1);
    const edge=facing.oneMinus().pow(2.35).mul(strength);
    // The nap scatters broad light on raised hair, while the strap edges
    // have a narrower waxed gleam. Vary the coat with a second, oblique
    // lay of hair in the same skin coordinates, stable across animation.
    const nap=texture(maps.saddlework,
      vec2(dress.x.mul(.722).add(dress.y.mul(.182)).sub(.085),
        dress.y.mul(.773).sub(dress.x.mul(.14)).add(.19)).clamp(vec2(.017,.52),vec2(.481,.983))).g;
    const part=nap.sub(.317).mul(.95).add(weave.sub(.23).mul(.305));
    const fibre=fur.mul(part.add(.91)).add(.21).mul(leather.oneMinus());
    const tones=cloth.mul(vec3(1.052,1.033,.994));
    const value=mix(painted,tones,dress.z).mul(weave.sub(.29).mul(.275).mul(fur).add(1));
    const roots=value.mul(part.mul(fur).mul(.67).add(1));
    const glancing=roots.mul(edge.mul(fibre).mul(vec3(1.08,1,.89)).add(1));
    m.colorNode=glancing.mul(attribute('occlusion','float'));
    const fibreDepth=weave.mul(.167).add(cloth.g.mul(dress.z).mul(fur.mul(.10).add(.096)));
    m.normalNode=bumpMap(fibreDepth.add(nap.mul(fur).mul(.152)),strength.mul(.022));
    m.roughnessNode=weave.mul(.14).add(.73).sub(leather.mul(.34));
  }else{
    // Blend the adobe samples on the three axes to keep chips and cracks
    // continuous on battlements, roofs and the underside of arches.
    const axis=n.pow(5);
    const w=axis.div(axis.x.add(axis.y).add(axis.z).max(.001));
    const ashlar=texture(maps.adobe,p.zy.mul(.209)).rgb.mul(w.x)
      .add(texture(maps.adobe,p.xz.mul(.209)).rgb.mul(w.y))
      .add(texture(maps.adobe,p.xy.mul(.209)).rgb.mul(w.z));
    const planks=texture(maps.teak,uv.mul(vec2(.98,.43))).rgb;
    const grain=texture(maps.timber,uv.mul(vec2(.84,.31))).rgb;
    const layer=texture(maps.plaster,uv.mul(.079)).r;
    const relief=texture(maps.basalt,uv.mul(.13)).r;
    const worn=ashlar.mul(vec3(1.51,2.36,3.76)).mul(layer.add(.77));
    const wooden=grain.mul(vec3(1.43,1.81,2.15)).add(planks.mul(vec3(3.63,5.67,9.87))).add(.19);
    // Flaked paint on the wooden screens, lintels and dark shutters.
    const lowPigment=smoothstep(.09,.34,tint.r).oneMinus()
      .mul(smoothstep(.018,.059,tint.r.add(tint.g)));
    // Choose a full atlas cell before sampling. Mixing cell coordinates
    // would show adjoining finishes across a façade. p is district-local
    // so stains and mineral deposits rise from the foot of each building.
    const area=T.TSL.positionWorld.z.negate().div(spacing).add(.5).floor();
    const coast=area.equal(stops.jeddah).or(area.equal(stops.sea)).or(area.equal(stops.eastern));
    const slate=area.equal(stops.asir).and(tint.r.lessThan(.285)).and(tint.r.sub(tint.b).lessThan(.165));
    const lime=area.equal(stops.ahsa);
    const tower=area.equal(stops.eastern);
    const port=area.equal(stops.jeddah);
    const palace=area.equal(stops.najd);
    const timber=lowPigment.mul(slate.select(.09,1));
    // The limestone shelters of the Corniche are dressed and sawn, while
    // the harat of Al Balad expose coral only beneath damaged limewash.
    const limewash=port.or(lime).or(tower);
    const exposed=smoothstep(.091,.291,relief.mul(.36).add(layer.mul(.56)));
    const masonry=slate.select(vec2(0,.5),vec2(0));
    const size=slate.select(.209,palace.select(.142,.256));
    const survey=stoneTrace(maps,p.mul(size).add(layer.mul(.014)),w,masonry);
    const offset=coast.select(vec2(.507,.507),slate.select(vec2(.007,.007),
      lime.select(vec2(.507,.007),vec2(.007,.507))));
    const normalise=coast.select(vec3(1.473,1.626,1.795),slate.select(vec3(4,5.57,7.74),
      lime.select(vec3(1.68,2.33,3.55),vec3(1.88,3.24,6.21))));
    const span=slate.select(vec2(.33,.39),vec2(.244,.269));
    const tiled=uv.mul(span).add(layer.mul(.022)).mul(.5).fract().mul(2).sub(1).abs();
    const block=texture(maps.masonry,offset.add(tiled.mul(.486))).rgb;
    const coat=block.mul(normalise);
    const damp=smoothstep(.06,.79,p.y.add(layer.mul(.32))).oneMinus().mul(n.y.oneMinus());
    const sediment=vec3(.32,.41,.46).mul(damp).oneMinus();
    const flake=smoothstep(.11,.51,layer.add(relief.mul(.29)));
    const finish=mix(worn,coat,slate.select(.91,flake.mul(.38).add(.444)));
    const chalk=finish.mul(relief.mul(.65).add(.844)).mul(sediment).clamp(.113,1.71);
    const cured=limewash.select(tower.select(.28,.59),palace.select(.71,.87));
    const flakeEdge=survey.shade.mul(cured).mul(1.61);
    const plasterTone=layer.mul(.42).add(.917).add(flakeEdge);
    const plaster=plasterTone.mul(port.select(vec3(1.035,1.064,1.093),vec3(1)));
    const patch=exposed.mul(.39).add(.19).mul(tower.select(.22,1));
    const mineral=mix(plaster,chalk.mul(flakeEdge.mul(.73).add(1)),limewash.select(patch,.66));
    const substrate=mix(mineral.clamp(.16,1.63),wooden.clamp(.21,1.75),timber);
    const salt=mix(ashlar.g.mul(.46).add(coat.g.mul(.24)),planks.r,timber).add(relief.mul(.21));
    const glass=tower.and(tint.b.greaterThan(tint.r.mul(1.45))).and(tint.b.greaterThan(.031));
    const grazing=T.TSL.normalView.dot(T.TSL.positionViewDirection).abs().oneMinus().clamp();
    // Sample the same local day sky as the waterfront. Upper windows
    // reflect cloud caps while near eye-level panes retain the dark
    // interiors. The orbit changes the reflection, never the masonry.
    const {cameraPosition,positionWorld,normalWorld,equirectUV,reflect,normalize}=T.TSL;
    const daylight=uniform(0);
    const ray=reflect(normalize(positionWorld.sub(cameraPosition)),normalWorld);
    const skyUV=equirectUV(ray);
    const sky=texture(maps.daylight,vec2(skyUV.x.oneMinus().add(.157),skyUV.y.max(.507))).level(2).rgb;
    const fresnel=grazing.pow(3).mul(.739).add(.136);
    const reflectance=smoothstep(-.036,.199,ray.y).mul(.766).add(.234);
    const reflected=sky.mul(vec3(.81,1,1.16)).mul(fresnel).mul(reflectance).mul(daylight);
    const reflection=vec3(.151,.245,.36).mul(grazing.pow(3).mul(.64).add(.048));
    m.emissiveNode=glass.select(reflected,vec3(0));
    m.userData.daylight=daylight;
    const finishTint=tint.mul(mix(vec3(1),substrate,strength));
    // Exposed paving loses pigment in the wash between the kerb and
    // the shopfronts. Keep the shell motifs on their inlaid slabs.
    const pavement=tower.and(n.y.greaterThan(.91)).and(p.y.abs().lessThan(.26));
    const scuff=layer.mul(.295).add(relief.mul(.228)).add(survey.shade.mul(.72)).add(.879);
    const finishStone=pavement.select(finishTint.mul(scuff.clamp(.69,1.17)),finishTint);
    m.colorNode=glass.select(tint.mul(.64).add(reflection),finishStone);
    const base=bumpMap(salt,strength.mul(tower.select(.007,.051)));
    const chipped=timber.oneMinus().mul(cured).mul(strength);
    m.normalNode=contourNormal(base,survey.gradient,chipped.mul(1.83));
    m.roughnessNode=glass.select(.19,mix(salt.mul(.22).add(.75),grain.r.mul(.39).add(.61),timber));
  }
  m.userData.strength=strength;
  return m;
}

// Exposed bedrock has metre-scale fissures as well as fine grains. The
// eroded beds are mostly horizontal in AlUla and rougher on the Aja massif.
export function createRelief(maps) {
  const {texture,positionLocal:p,positionWorld,normalLocal,vec2,vec3,mix,
    uniform,smoothstep,abs,attribute,bumpMap}=T.TSL;
  const strength=uniform(1);
  const material=new T.MeshStandardNodeMaterial({
    side:T.DoubleSide,shadowSide:T.DoubleSide,roughness:.93
  });
  const factors=abs(normalLocal).pow(4);
  const w=factors.div(factors.x.add(factors.y).add(factors.z).max(.001));
  const radius=positionWorld.z.add(stops.alula*spacing).abs();
  const valley=smoothstep(54,92,radius).oneMinus();
  const rough=texture(maps.basalt,p.zy.mul(.089)).rg.mul(w.x)
    .add(texture(maps.basalt,p.xz.mul(.089)).rg.mul(w.y))
    .add(texture(maps.basalt,p.xy.mul(.089)).rg.mul(w.z));
  const bed=p.y.mul(.081).add(p.x.mul(.0027)).sub(p.z.mul(.0032)).add(rough.x.mul(.037));
  const sediment=texture(maps.strata,vec2(p.z.mul(.061),bed)).rg.mul(w.x)
    .add(texture(maps.strata,vec2(p.x.mul(.061),bed)).rg.mul(w.z))
    .add(texture(maps.strata,p.xz.mul(.063)).rg.mul(w.y));
  const stone=rough.x.mul(2.48).add(rough.y.mul(1.59)).add(.39);
  const strata=sediment.x.mul(2.51).add(sediment.y.mul(1.41)).add(.16);
  const patina=texture(maps.earth,vec2(p.x.add(p.z).mul(.036),p.y.mul(.042))).r;
  const face=mix(stone,strata,valley.mul(.59).add(.23));
  const mineral=face.mul(patina.mul(.96).add(.785)).clamp(.21,1.79);
  const oxidized=vec3(1.047,.976,.91).mul(attribute('color','vec3'));
  // The stratified beds are wider than they are tall. Follow their local
  // dip in the valley. Igneous outcrops split along much less regular seams.
  const joint=valley.mul(.073).add(.079);
  const sheet=vec3(p.x.mul(.091),p.y.mul(joint).add(p.x.mul(.004)).sub(p.z.mul(.002)),p.z.mul(.082));
  const outcrop=stoneTrace(maps,sheet.add(patina.mul(.018)),w,
    valley.greaterThan(.39).select(vec2(.5,.5),vec2(0,.5)));
  const varnish=outcrop.shade.mul(1.84).add(.917).clamp(.17,1.73);
  const tone=mineral.mul(.59).add(.393).mul(varnish);
  material.colorNode=oxidized.mul(mix(1,tone,strength));
  const normal=bumpMap(face.add(patina.mul(.51)),strength.mul(.083));
  material.normalNode=contourNormal(normal,outcrop.gradient,strength.mul(1.76));
  material.userData.strength=strength;
  return material;
}

export function createBark(maps) {
  const {texture,positionLocal:p,attribute,vec2,normalLocal,abs}=T.TSL;
  const weight=abs(normalLocal.x).pow(2);
  const tone=texture(maps.fibres,vec2(p.x.mul(1.22),p.y.mul(1.16))).rgb.mul(weight.oneMinus())
    .add(texture(maps.fibres,vec2(p.z.mul(1.22),p.y.mul(1.16))).rgb.mul(weight));
  const m=new T.MeshStandardNodeMaterial({roughness:.91,side:T.DoubleSide});
  m.colorNode=attribute('color','vec3').mul(tone.r.mul(3.89).add(.14).clamp(.092,1.95));
  m.normalNode=T.TSL.bumpMap(tone.r,T.TSL.float(.066));
  return m;
}

export function createPlumage(maps) {
  const m=new T.MeshStandardNodeMaterial({map:maps.plumage,vertexColors:true,
    side:T.DoubleSide,roughness:.68,metalness:0,bumpMap:maps.plumage,bumpScale:.009});
  // Amber transmitted light appears at the thin vanes, leaving the shafts
  // and overlapping coverts in shadow. The landing lights are close and low.
  const {attribute,texture,uniform,vec3}=T.TSL;
  const through=uniform(.11);
  const thin=attribute('vane','float');
  const barbs=texture(maps.plumage).r;
  const contour=thin.mul(through).mul(barbs.mul(3.77).add(.36));
  m.emissiveNode=vec3(1,.555,.23).mul(contour);
  m.userData.through=through;
  m.name='Peregrine · flight feathers';
  return m;
}
