import * as T from './vendor/three.js';

// Resolve in linear light. The colour buffer, depth, and soft image all belong to
// this frame. No reprojection or history trails behind a turning wing or a sail.
export function makeLens(renderer) {
  const gl=renderer.backend.gl;
  const supported=!gl || !!gl.getExtension('EXT_color_buffer_float');
  if(!supported)return {paint:(scene,camera)=>renderer.render(scene,camera),dispose(){}};
  const {uniform,uv,texture,vec2,vec3,vec4,float,mix,smoothstep,luminance,dot}=T.TSL;
  const near=uniform(.05),far=uniform(190),focus=uniform(1),aperture=uniform(0);
  const exposure=uniform(1),occlusion=uniform(.65),haze=uniform(.065),grove=uniform(0);
  // Contribution of the local film curve in daylight. Warm reflected
  // light in the garden falls off faster than it does over open water.
  const contrast=[1,.33,.49,.48,.59,.39,.242,.513];
  const exposureByPlace=[1.09,1.015,1.05,1.108,1.048,1.151,1.08,1.094];
  const sunUV=uniform(new T.Vector2()),sunGain=uniform(0),mist=uniform(0);
  const sunPoint=new T.Vector3();
  const pixel=uniform(new T.Vector2()),texel=uniform(new T.Vector2());
  const hdr={type:T.HalfFloatType,depthBuffer:false};
  const image=new T.RenderTarget(1,1,{...hdr,depthBuffer:true,depthTexture:new T.DepthTexture(1,1)});
  const scatter=new T.RenderTarget(1,1,hdr);
  const at=uv();
  function distance(point) {
    const d=texture(image.depthTexture,point).x;
    return near.mul(far).div(far.sub(d.mul(far.sub(near))));
  }
  // Keep the subject out of the blurred background. Alpha stores usable
  // coverage so the out-of-focus lanterns cannot bleed through the glove.
  const beauty=texture(image.texture,at).rgb;
  const z=distance(at);
  const blur=smoothstep(focus.mul(1.25),focus.mul(2.65),z).mul(aperture);
  const seed=new T.NodeMaterial();
  seed.depthWrite=seed.depthTest=false;
  let soft=vec4(0);
  for(const [x,y] of [[-.91,-.54],[.54,-.91],[.91,.54],[-.54,.91]]){
    const coord=at.add(pixel.mul(vec2(x,y)));
    const background=smoothstep(focus.mul(1.16),focus.mul(1.52),distance(coord));
    const tone=texture(image.texture,coord).rgb;
    const light=smoothstep(.36,1.65,luminance(tone));
    const w=mix(1,background,aperture).mul(light.mul(aperture).mul(1.23).add(1));
    soft=soft.add(vec4(tone.mul(w),w));
  }
  // On the top tier, use the idle depth-of-field alpha channel for light
  // scattered through gaps in leaves and rooflines. A quarter-size trace
  // shares both existing blur passes and never reads a previous frame.
  const sunlight=T.TSL.Fn(()=>{
    const sky=float(0).toVar();
    T.TSL.If(sunGain.greaterThan(.0001),()=>{
      const delta=sunUV.sub(at);
      for(let i=0;i<13;i++){
        const coord=at.add(delta.mul((i+.39)/16));
        const visible=smoothstep(.001,.025,coord.y).mul(smoothstep(.001,.025,coord.x))
          .mul(smoothstep(.976,.999,coord.x.max(coord.y)).oneMinus());
        const trans=smoothstep(14,66,distance(coord));
        sky.addAssign(trans.mul(visible));
      }
      sky.mulAssign(smoothstep(.025,1.04,delta.length()).oneMinus().mul(1/13));
    });
    return sky;
  })();
  seed.fragmentNode=vec4(soft.rgb.mul(.25),soft.a.mul(.25).add(sunlight));
  const downsample=new T.QuadMesh(seed);
  const smear=new T.RenderTarget(1,1,hdr);
  // Linear filtering combines adjacent taps into a compact separable blur.
  // The radius grows with the output size, keeping the lens consistent at 4K.
  const radius=uniform(1);
  function diffuseAxis(map,dx,dy){
    const delta=texel.mul(vec2(dx,dy)).mul(radius);
    let sample=texture(map,at).mul(.192);
    for(const [distance,weight] of [[1.41,.294],[3.26,.095],[5.19,.015]]){
      const shift=delta.mul(distance);
      sample=sample.add(texture(map,at.add(shift)).add(texture(map,at.sub(shift))).mul(weight));
    }
    return sample;
  }
  const lateral=new T.NodeMaterial();
  lateral.depthWrite=lateral.depthTest=false;
  lateral.fragmentNode=diffuseAxis(scatter.texture,1,0);
  const horizontal=new T.QuadMesh(lateral);
  const bokeh=diffuseAxis(smear.texture,0,1);
  const softTone=bokeh.rgb.div(sunGain.greaterThan(.0001).select(float(1),bokeh.a.max(.003)));
  const rays=bokeh.a.sub(1).max(0).mul(sunGain).mul(smoothstep(3.2,20,z))
    .mul(vec3(1,.753,.454));

  // Opposite depth samples cancel a locally planar slope. Discard silhouettes
  // with a large depth jump. This darkens only the inside of contacts.
  let cavity=float(0);
  for(const [x,y] of [[2.1,.4],[-.4,2.1],[4.5,5.2],[-5.2,4.5],[13.2,2.4],[-2.4,13.2]]) {
    const offset=pixel.mul(vec2(x,y));
    const scale=z.mul(Math.hypot(x,y)).mul(pixel.y).mul(.93);
    const a=z.sub(distance(at.add(offset))).div(scale);
    const b=z.sub(distance(at.sub(offset))).div(scale);
    const horizon=a.div(a.abs().add(1)).add(b.div(b.abs().add(1)));
    const range=smoothstep(2,10,a.abs().max(b.abs())).oneMinus();
    cavity=cavity.add(horizon.sub(.072).clamp(0,1).mul(range));
  }
  // Resolve wider contact shadows in metres. A second pair of radii
  // reaches underneath the front of a shop, a saddle flap or a stair
  // even as the drawing size changes. The test is uniform across the
  // full-screen quad, so lower tiers skip its extra depth reads.
  const reach=uniform(new T.Vector2());
  const wideShadow=T.TSL.Fn(()=>{
    const sum=float(0).toVar();
    T.TSL.If(reach.y.greaterThan(0),()=>{
      const radius=reach.div(z.max(5.4));
      for(const [x,y] of [[.119,.026],[-.026,.119],[.132,.138],[-.138,.132],[.322,-.084],[.084,.322]]){
        const offset=radius.mul(vec2(x,y));
        const size=z.div(z.max(5.4)).mul(Math.hypot(x,y)).max(.008);
        const a=z.sub(distance(at.add(offset))).div(size);
        const b=z.sub(distance(at.sub(offset))).div(size);
        const angle=a.div(a.abs().add(1)).add(b.div(b.abs().add(1)));
        const continuous=smoothstep(1.78,5.2,a.abs().max(b.abs())).oneMinus();
        sum.addAssign(angle.sub(.069).clamp(0,.81).mul(continuous));
      }
    });
    return sum.mul(.097).min(.265).mul(smoothstep(21,49,z).oneMinus());
  })();
  // The depth buffer belongs to the solid terrain behind translucent mist.
  // A screen-space contact can only be seen at this scale on near surfaces.
  const shadow=cavity.mul(occlusion).mul(.19).mul(smoothstep(12,42,z).oneMinus()).add(wideShadow).min(.678);
  // A low-gain local contrast pass brings out the texture of plaster and
  // sand. Bound the change at high-contrast edges to avoid bright outlines.
  const detail=beauty.sub(softTone).clamp(beauty.mul(-.46),beauty.mul(.39));
  const local=beauty.add(detail.mul(.119).mul(aperture.oneMinus())).mul(shadow.oneMinus());
  // The dust hangs behind the travelling subject. It catches light around
  // the avenue's far gate without glowing over the foreground rider.
  const veil=smoothstep(12,62,z).mul(mist);
  const diffuse=mix(local,softTone,blur.max(veil.mul(.39)).mul(smoothstep(.04,.49,bokeh.a)))
    .add(veil.mul(vec3(.137,.082,.039)));
  const glow=softTone.sub(.23).max(0).mul(haze);
  // The shoulder rolls off bright sand, white cloth and specular glints.
  // Apply the curve to luminance so it preserves the colour of dark skies.
  const p=at.sub(.5);
  const light=diffuse.add(glow).add(rays).mul(exposure).mul(dot(p,p).mul(-.29).add(1));
  const l=luminance(light).max(.00001);
  const toe=l.div(l.add(.089)).mul(.558).add(.442);
  const scale=l.mul(1.017).add(1);
  const toned=light.mul(toe).mul(1.54).div(scale);
  const grade=mix(vec3(luminance(toned)),toned,.941);
  // In the date gardens, open shade is several stops below the sunlit
  // path. Preserve the colour of the woven saddle and soften only the
  // brightest reflections and the folds of the white thobe.
  const lum=luminance(grade).max(.0001);
  const gain=smoothstep(.023,.277,lum).mul(.918).add(.508);
  const mapped=lum.mul(gain),excess=mapped.sub(.624).max(0);
  const curve=mapped.sub(excess).add(excess.mul(.47).div(excess.add(.47)));
  const oasis=grade.mul(curve.div(lum)).mul(vec3(1.016,.986,1.045));
  const display=new T.RenderPipeline(renderer,vec4(mix(grade,oasis,grove),1));

  function prime(scene,camera) {
    // The first attachment has the same pixel and depth formats as gameplay.
    // Its initial 1 × 1 size avoids displaying or shading a second view.
    try {
      renderer.setRenderTarget(image);
      renderer.render(scene,camera);
    } finally { renderer.setRenderTarget(null); }
  }
  function paint(scene,camera,state,air=false){
    const tier=state.tier??2;
    if(tier<2){
      renderer.render(scene,camera);
      return;
    }
    const {width:w,height:h}=renderer.domElement;
    const cw=Math.max(1,Math.ceil(w/4)),ch=Math.max(1,Math.ceil(h/4));
    image.setSize(w,h);
    scatter.setSize(cw,ch);
    smear.setSize(cw,ch);
    radius.value=state.reception?Math.max(.66,Math.min(1.19,h/1130)):1.03;
    pixel.value.set(1/w,1/h);
    const projection=tier===3&&!air?.5/Math.tan(Math.PI*camera.fov/360):0;
    reach.value.set(projection*h/w,projection);
    texel.value.set(1/cw,1/ch);
    near.value=camera.near;
    far.value=camera.far;
    const shot=state.inspection;
    const blend=shot?.view?Math.max(0,Math.min(1,(shot.time-.46)*3.5,(2.49-shot.time)*3.5)):0;
    const close=!air&&tier===3&&!shot?.view?camera.userData.closeUp||0:0;
    aperture.value=state.reception?1:Math.max(.45*blend,.68*close*close);
    focus.value=shot?.view?(shot.small?1.85:2.41):close?Math.max(3.3,camera.userData.subjectDistance):state.focus??5;
    sunGain.value=0;
    const daylight=Math.max(0,Math.min(1,state.sunHeight*1.3));
    const garden=state.index===0?Math.max(0,Math.min(1,(78-state.s)/31)):1;
    const blendGain=air||state.reception?0:daylight*garden*contrast[state.index];
    grove.value+=((air||state.reception||!state.dt||state.reduced||state.arrival===0&&!state.moved)?1:Math.min(1,state.dt*6))*(blendGain-grove.value);
    mist.value=air||aperture.value||state.index!==0?0:
      Math.max(0,Math.min(1,(63-state.s)*.046))*Math.max(0,state.sunHeight);
    const sun=scene.userData.sunDirection;
    if(tier===3 && sun && state.sunHeight>0 && !aperture.value && !air){
      camera.updateMatrixWorld();
      sunPoint.copy(sun).add(camera.position).project(camera);
      if(sunPoint.z<1) {
        const fade=Math.max(0,Math.min(1,(1.52-Math.max(Math.abs(sunPoint.x),Math.abs(sunPoint.y)))*2));
        sunUV.value.set(.5+.5*sunPoint.x,.5-.5*sunPoint.y);
        sunGain.value=(state.index===0?.225:.074)*fade*Math.min(1,state.sunHeight*6);
      }
    }
    exposure.value=air?1.09:state.reception?1.14:state.index===0?1.09+.195*Math.max(0,state.sunHeight):1.11+daylight*(exposureByPlace[state.index]-1.11);
    occlusion.value=air?.59:state.reception?.67:1.07;
    haze.value=state.reception?.128:air?.117:.073;
    try {
      renderer.setRenderTarget(image);
      renderer.render(scene,camera);
      renderer.setRenderTarget(scatter);
      downsample.render(renderer);
      renderer.setRenderTarget(smear);
      horizontal.render(renderer);
    } finally { renderer.setRenderTarget(null); }
    display.render();
  }
  function dispose() {
    image.dispose();scatter.dispose();
    smear.dispose();seed.dispose();lateral.dispose();display.dispose();
  }
  return {prime,paint,dispose};
}
