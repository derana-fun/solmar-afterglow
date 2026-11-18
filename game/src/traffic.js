// Populate parked cars and lane-following traffic with intersection stops.
import * as THREE from 'three';
import { createVehicle,poseVehicle } from './vehicles.js';
import { createRandom } from './world/random.js';
import { roadCenter } from './world/layout.js';
import { WORLD } from './config.js';
import { angleDifference } from './collision.js';

function lanePoint(ix,iz,heading) {
  return new THREE.Vector3(roadCenter(ix)+Math.cos(heading)*2.4,0,roadCenter(iz)-Math.sin(heading)*2.4);
}
function chooseNextNode(car,random) {
  let {ix,iz,dx,dz}=car.route;
  ix+=dx;iz+=dz;
  if(ix<0||ix>WORLD.blocks||iz<0||iz>WORLD.blocks){
    dx=-dx;dz=-dz;ix=Math.max(0,Math.min(WORLD.blocks,ix));iz=Math.max(0,Math.min(WORLD.blocks,iz));
  }
  const turn=random.next();
  if(turn<.3){const old=dx;dx=dz*(turn<.15?1:-1);dz=old*(turn<.15?-1:1);}
  if(ix+dx<0||ix+dx>WORLD.blocks)dx=-dx;
  if(iz+dz<0||iz+dz>WORLD.blocks)dz=-dz;
  const heading=Math.atan2(dx,dz);
  car.route={ix,iz,dx,dz};car.target=lanePoint(ix+dx,iz+dz,heading);
}
export function createTraffic(scene,seed) {
  const random=createRandom(seed+121),cars=[];
  for(let i=0;i<38;i++) {
    const car=createVehicle(scene,i%4,random.pick([0xdcad77,0x74a8a7,0xd97869,0xe0d5ba,0x545f75,0xac927b]));
    const ix=random.integer(0,WORLD.blocks-1),iz=random.integer(0,WORLD.blocks-1);
    const dx=i%2?1:0,dz=i%2?0:1;
    car.route={ix,iz,dx,dz};car.heading=Math.atan2(dx,dz);car.position.copy(lanePoint(ix,iz,car.heading));
    car.position.x+=dx*random.range(5,35);car.position.z+=dz*random.range(5,35);
    car.target=lanePoint(ix+dx,iz+dz,car.heading);car.cruise=random.range(6,10);
    car.owner='traffic';car.wait=0;poseVehicle(car);cars.push(car);
  }
  const parked=[[-44,-298,0,Math.PI/2],[-74,-298,1,Math.PI/2],[-4,-298,2,Math.PI/2],
    [45,-298,3,Math.PI/2],[57,31,0,0],[-91,57,1,Math.PI]];
  for(const [x,z,type,heading] of parked){
    const car=createVehicle(scene,type);car.position.set(x,0,z);car.heading=heading;poseVehicle(car);cars.push(car);
  }
  return {
    cars,random,
    update(dt,time,player){
      for(const car of cars) {
        if(car.occupied||car.owner!=='traffic')continue;
        const dx=car.target.x-car.position.x,dz=car.target.z-car.position.z,distance=Math.hypot(dx,dz);
        if(distance<2){chooseNextNode(car,random);continue;}
        const heading=Math.atan2(dx,dz);
        let speed=car.cruise;
        const red=Math.floor(time/7)%2===(car.route.dx?0:1);
        if(distance<11&&distance>4&&red)speed=0;
        for(const other of cars) {
          if(other===car)continue;
          const ox=other.position.x-car.position.x,oz=other.position.z-car.position.z;
          const ahead=ox*Math.sin(car.heading)+oz*Math.cos(car.heading);
          const lateral=Math.abs(ox*Math.cos(car.heading)-oz*Math.sin(car.heading));
          if(ahead>0&&ahead<8&&lateral<2.5)speed=0;
        }
        if(!player.car&&player.position.distanceTo(car.position)<5)speed=0;
        car.speed=THREE.MathUtils.damp(car.speed,speed,speed===0?7:2,dt);
        car.heading+=angleDifference(heading,car.heading)*Math.min(1,dt*3);
        car.position.x+=Math.sin(car.heading)*car.speed*dt;car.position.z+=Math.cos(car.heading)*car.speed*dt;
        car.wheels.forEach(w=>w.rotation.x+=car.speed*dt/.36);poseVehicle(car);
        if(Math.max(Math.abs(car.position.x),Math.abs(car.position.z))>roadCenter(WORLD.blocks)+8){
          car.position.copy(car.target);chooseNextNode(car,random);
        }
      }
    }
  };
}
