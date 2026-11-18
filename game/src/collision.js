// Resolve swept ground movement against buildings and the island boundary.
import { CORNER, SHORE } from './world/layout.js';

export function circleHitsBox(x,z,radius,box) {
  const nearX=Math.max(box.minX,Math.min(box.maxX,x));
  const nearZ=Math.max(box.minZ,Math.min(box.maxZ,z));
  return (x-nearX)**2+(z-nearZ)**2<radius*radius;
}
export function isBlocked(x,z,radius,colliders) {
  const margin=radius+2;
  if(Math.max(Math.abs(x),Math.abs(z))>SHORE-margin) return true;
  if(Math.abs(x)+Math.abs(z)>2*SHORE-CORNER-margin*Math.SQRT2) return true;
  return colliders.some(box=>circleHitsBox(x,z,radius,box));
}
export function moveWithCollisions(position,dx,dz,radius,colliders) {
  let hit=false;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/Math.max(radius*.65,.2)));
  for(let i=0;i<steps;i++) {
    if(!isBlocked(position.x+dx/steps,position.z,radius,colliders)) position.x+=dx/steps;else hit=true;
    if(!isBlocked(position.x,position.z+dz/steps,radius,colliders)) position.z+=dz/steps;else hit=true;
  }
  return hit;
}
export function angleDifference(target,current) {
  return Math.atan2(Math.sin(target-current),Math.cos(target-current));
}
