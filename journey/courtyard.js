// A district is built once, normally in the geometry worker. Estimate the
// sky visible around each doorway and under each overhang on a coarse grid.
// Store the result in existing vertex colours and discard the grid before
// transferring the meshes. Lights, shadows and moving actors remain dynamic.
const width=176,depth=344,layers=62;
const row=width, plane=width*depth, cells=2.5;
const unit=1/cells;
const floor=9;
const offsets=[];
for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
  if(!x&&!z)continue;
  const delta=x+row*z;
  offsets.push([delta+plane,delta*2+plane,delta*4+plane*2,delta*7+plane*4]);
  offsets.push([delta+plane*2,delta*2+plane*4,delta*3+plane*6,delta*4+plane*9]);
}

export function courtyardShade(){
  // Zero is empty, one is solid. All other values cache sky visibility.
  const grid=new Uint8Array(plane*layers);
  function record(e,w,h,d) {
    if(h<.113 || (w<.23&&d<.23) || w*d<.082 || Math.abs(e[5])<.92*h)return;
    const x=e[12]*cells+width*.5,z=e[14]*cells+depth*.5;
    const start=Math.max(0,Math.floor((e[13]-h*.5)*cells+floor));
    const end=Math.min(layers,Math.max(start+1,Math.round((e[13]+h*.5)*cells+floor)));
    if(start>=end)return;
    const c=e[0]/w,s=e[2]/w,a=w*cells*.5,b=d*cells*.5;
    const dx=Math.abs(c)*a+Math.abs(s)*b+.51,dz=Math.abs(s)*a+Math.abs(c)*b+.51;
    const i0=Math.max(0,Math.floor(x-dx)),i1=Math.min(width-1,Math.ceil(x+dx));
    const j0=Math.max(0,Math.floor(z-dz)),j1=Math.min(depth-1,Math.ceil(z+dz));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const p=i+.5-x,q=j+.5-z;
      if(Math.abs(p*c+q*s)>a+.13 || Math.abs(p*s-q*c)>b+.13)continue;
      const foot=i+j*row;
      for(let k=start;k<end;k++)grid[foot+k*plane]=1;
    }
  }
  function exposed(k){
    if(grid[k]>1)return grid[k]/255;
    if(grid[k]===1)return .72;
    let shade=0;
    for(let i=0;i<offsets.length;i++){
      const ray=offsets[i];
      if(grid[k+ray[0]]===1)shade+=1;
      else if(grid[k+ray[1]]===1)shade+=.82;
      else if(grid[k+ray[2]]===1)shade+=.62;
      else if(grid[k+ray[3]]===1)shade+=.39;
    }
    const factor=1-.047*shade;
    grid[k]=Math.round(factor*255);
    return factor;
  }
  function bake(geo,dy=0,dz=0) {
    const {position,normal,color}=geo.attributes;
    if(!normal||color?.itemSize!==3)return;
    const xyz=position.array,n=normal.array,rgb=color.array;
    for(let v=0;v<xyz.length;v+=3) {
      const u=(xyz[v]+n[v]*unit*.69)*cells+width*.5;
      const w=(xyz[v+2]-dz+n[v+2]*unit*.69)*cells+depth*.5;
      const y=(xyz[v+1]-dy+n[v+1]*unit*.66)*cells+floor;
      if(u<8||u>=width-8||w<8||w>=depth-8||y<0||y>=layers-10)continue;
      const k=Math.floor(u)+row*Math.floor(w)+plane*Math.floor(y);
      const opacity=1-exposed(k);
      // A little amber bounce survives in the deeper recesses.
      rgb[v]*=1-.85*opacity;
      rgb[v+1]*=1-.93*opacity;
      rgb[v+2]*=1-opacity;
    }
  }
  return {record,bake};
}
