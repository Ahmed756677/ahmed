import * as T from './vendor/three.js';

// Transfer newly arrived static geometry to the device a few buffers at a
// time, in the gap after a drawing submission. Use the renderer's ordinary
// attribute cache. No data is copied back and no extra canvas is presented.
export function streamDistricts(renderer) {
  if(!renderer.backend.isWebGPUBackend)return null;
  const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,5);
  const target=new T.RenderTarget(1,1,{depthBuffer:false});
  const vertex=new T.MeshBasicNodeMaterial({depthTest:false,depthWrite:false});
  const {attribute,normalLocal}=T.TSL;
  vertex.colorNode=attribute('color','vec3').mul(normalLocal.abs());
  const jobs=[];
  let enabled=true,primed=false;

  function send(geometry) {
    const mesh=new T.Mesh(geometry,vertex);
    const {start,count}=geometry.drawRange;
    const old=renderer.getRenderTarget();
    mesh.frustumCulled=false;
    stage.add(mesh);
    try{
      // The first triangle references the original buffers, so each
      // attribute is uploaded once even though only one face is issued.
      geometry.setDrawRange(0,3);
      renderer.setRenderTarget(target);
      renderer.render(stage,camera);
    }catch{
      enabled=false;
      jobs.length=0;
    }finally{
      renderer.setRenderTarget(old);
      geometry.setDrawRange(start,count);
      stage.remove(mesh);
    }
  }
  function prime(root){
    if(primed||!enabled)return;
    const ground=root.children.find(o=>o.isMesh&&o.geometry.attributes.normal&&o.geometry.attributes.color?.itemSize===3);
    if(ground){send(ground.geometry);primed=true;}
  }
  function enqueue(root) {
    if(!enabled)return;
    root.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const geo=mesh.geometry,{position,normal,color}=geo.attributes;
      if(!normal||color?.itemSize!==3||position.count<3000)return;
      const bytes=position.count*36+(geo.index?.array.byteLength??0);
      jobs.push({root,geo,bytes});
    });
  }
  function step(frameMs,active) {
    if(!enabled||!primed||!jobs.length||frameMs>23)return;
    // A newly enabled district is drawn by the normal renderer instead.
    // Removed districts must never be uploaded again after disposal.
    let budget=2450000;
    while(jobs.length&&budget>0){
      const {root,geo,bytes}=jobs[0];
      if(!root.parent||root===active){jobs.shift();continue;}
      if(budget<2450000&&bytes>budget)return;
      jobs.shift();
      send(geo);
      budget-=bytes;
    }
  }
  return {prime,enqueue,step,dispose(){jobs.length=0;target.dispose();vertex.dispose();}};
}
