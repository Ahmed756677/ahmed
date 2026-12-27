import { TSL } from './vendor/three.js';

// Each of four 1K surveys has 48 texels of wrap on every edge. Take
// derivatives before folding the UVs. In particular a continuous crack
// across a mortar joint should not pick up another rock's coarsest mip.
export function surfaceTrace(maps,uv,tile) {
  const {texture,dFdx,dFdy}=TSL;
  const pos=uv.mul(1024/2240);
  const pixels=uv.fract().mul(1024/2240).add(48/2240).add(tile);
  return texture(maps.erosion,pixels).grad(dFdx(pos),dFdy(pos)).rgb.sub(.5);
}

// Project the measured gradients onto the actual tangent plane, including
// sloped roof edges, tilted stones and the shoulder of the road. The three
// projections share world axes, with no secondary UV mesh or seam at corners.
export function stoneTrace(maps,p,weights,offset) {
  const {vec3}=TSL;
  const a=surfaceTrace(maps,p.zy,offset).mul(weights.x);
  const b=surfaceTrace(maps,p.xz,offset).mul(weights.y);
  const c=surfaceTrace(maps,p.xy,offset).mul(weights.z);
  const gradient=vec3(b.r.add(c.r),a.g.add(c.g),a.r.add(b.g));
  return {gradient,shade:a.b.add(b.b).add(c.b)};
}

export function contourNormal(base,gradient,gain) {
  const {cameraViewMatrix,vec4}=TSL;
  const view=cameraViewMatrix.mul(vec4(gradient,0)).xyz;
  const tangent=view.sub(base.mul(base.dot(view)));
  return base.add(tangent.mul(gain)).normalize();
}
