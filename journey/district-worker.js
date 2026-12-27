import * as T from './vendor/three.js';
import { makeRegion, releaseRegion } from './land.js';
import { buildAirChart } from './air-land.js';

// Authoring a palm grove allocates many small arrays. Do that work off the
// animation thread, and transfer the resulting static buffers without a copy.
// No gameplay state, textures, canvas or GPU context enters the worker.
export function packDistrict(index) {
  const keys=['solid','relief','bark','windows','shade','foliage','ground','airGround'];
  const materials=Object.fromEntries(keys.map(key=>[key,new T.MeshBasicMaterial()]));
  const {root,lights,lanes}=index==='air'?buildAirChart(materials):makeRegion(index,materials);
  const meshes=[], buffers=[];
  root.updateMatrixWorld(true);
  root.traverse(obj=>{
    if(!obj.isMesh)return;
    const geo=obj.geometry;
    geo.computeBoundingSphere();
    const attrs=Object.entries(geo.attributes).map(([key,a])=>{
      buffers.push(a.array.buffer);
      return [key,a.array,a.itemSize];
    });
    const faces=geo.index?.array;
    if(faces)buffers.push(faces.buffer);
    meshes.push({attrs,faces,material:keys.find(key=>materials[key]===obj.material),
      matrix:obj.matrixWorld.toArray(),sphere:[...geo.boundingSphere.center.toArray(),geo.boundingSphere.radius],
      cast:obj.castShadow,receive:obj.receiveShadow,order:obj.renderOrder});
  });
  releaseRegion({root});
  for(const material of Object.values(materials))material.dispose();
  return {value:{index,meshes,lights,lanes},buffers};
}

export function unpackDistrict({meshes,lights,lanes},materials) {
  const root=new T.Group();
  for(const part of meshes) {
    const geo=new T.BufferGeometry();
    for(const [key,array,n] of part.attrs)geo.setAttribute(key,new T.BufferAttribute(array,n));
    if(part.faces)geo.setIndex(new T.BufferAttribute(part.faces,1));
    geo.boundingSphere=new T.Sphere(new T.Vector3().fromArray(part.sphere),part.sphere[3]);
    const mesh=new T.Mesh(geo,materials[part.material]);
    mesh.matrixAutoUpdate=false;
    mesh.matrix.fromArray(part.matrix);
    mesh.castShadow=part.cast;
    mesh.receiveShadow=part.receive;
    mesh.renderOrder=part.order;
    root.add(mesh);
  }
  return {root,lights,lanes};
}

if(typeof WorkerGlobalScope!=='undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage=({data:index})=>{
    const {value,buffers}=packDistrict(index);
    self.postMessage(value,buffers);
  };
}
