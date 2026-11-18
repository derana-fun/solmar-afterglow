// Keep gameplay view smooth, collision-aware and responsive to impacts.
import * as THREE from 'three';
import { angleDifference } from './collision.js';

export function createCamera(canvas, isChasing = () => false) {
  const camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.1,3000);
  const focus=new THREE.Vector3(-45,1,-294),desired=new THREE.Vector3(),ray=new THREE.Ray();
  const box=new THREE.Box3(),hit=new THREE.Vector3();
  let yaw=Math.PI/2,pitch=.25,dragging=false,dragAge=10,shake=0;
  canvas.addEventListener('contextmenu',event=>event.preventDefault());
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==2)return;
    dragging=true;canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup',()=>dragging=false);
  canvas.addEventListener('lostpointercapture',()=>dragging=false);
  canvas.addEventListener('pointermove',event=>{
    if(!dragging)return;
    yaw-=event.movementX*.005;pitch=THREE.MathUtils.clamp(pitch+event.movementY*.003,.06,.85);dragAge=0;
  });
  return {
    camera,get yaw(){return yaw;},
    update(player,dt,city,snap=false) {
      const car=player.car,speed=car?Math.abs(car.speed):0;
      dragAge+=dt;
      if(car&&dragAge>1.7)yaw+=angleDifference(car.heading+Math.PI,yaw)*Math.min(1,dt*2.4);
      const target=car?car.position:player.position;
      const goal=new THREE.Vector3(target.x,target.y+(car?1.2:1.25),target.z);
      if(snap)focus.copy(goal);else focus.lerp(goal,1-Math.exp(-dt*9));
      const distance=car?8.5+speed*.105:5.3;
      desired.set(focus.x+Math.sin(yaw)*distance,focus.y+distance*Math.sin(pitch)+(car?1.9:.6),
        focus.z+Math.cos(yaw)*distance);
      ray.origin.copy(focus);ray.direction.copy(desired).sub(focus).normalize();
      let allowed=desired.distanceTo(focus);
      for(const collider of city.colliders) {
        box.min.set(collider.minX-.3,0,collider.minZ-.3);
        box.max.set(collider.maxX+.3,collider.height+.5,collider.maxZ+.3);
        if(ray.intersectBox(box,hit)){
          const distance=hit.distanceTo(focus)-.35;
          if(distance>0&&distance<allowed)allowed=distance;
        }
      }
      desired.copy(focus).addScaledVector(ray.direction,Math.max(1,allowed));
      if(snap)camera.position.copy(desired);else camera.position.lerp(desired,1-Math.exp(-dt*7));
      const impact = car?.crash || player.hitTime || 0;
      const chase = isChasing() && speed > 12 ? .018 : 0;
      shake = Math.max(shake, Math.min(.42, impact * .3 + chase));
      shake = Math.max(0, shake - dt * .9);
      camera.position.x += Math.sin(city.time * 73) * shake;
      camera.position.y += Math.cos(city.time * 89) * shake * .62;
      if(car?.drifting && speed > 12) camera.position.x += Math.sin(city.time * 31) * .045;
      camera.lookAt(focus.x,focus.y+.1,focus.z);
      camera.fov=THREE.MathUtils.damp(camera.fov,58+speed*.17,3,dt);camera.updateProjectionMatrix();
    },
    setPose(position,target){camera.position.set(...position);camera.lookAt(...target);},
    reset(player){
      yaw=player.car?player.car.heading+Math.PI:-Math.PI/2;pitch=.25;
      focus.copy(player.car?player.car.position:player.position);
    }
  };
}
