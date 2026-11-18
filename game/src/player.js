// Update the on-foot character and vehicle enter/exit interactions.
import * as THREE from 'three';
import { createCharacter,animateCharacter } from './character.js';
import { WORLD } from './config.js';
import { moveWithCollisions,angleDifference,isBlocked } from './collision.js';
import { nearestVehicle } from './vehicles.js';
import { surfaceHeight } from './world/layout.js';

export function createPlayer(scene) {
  const character=createCharacter(scene,{shirt:0xe6c497,pants:0x2d4853,skin:0xbb805d,player:true});
  character.position.set(-45,.03,-301);
  return {...character,car:null,cash:2450,speed:0,health:100,armor:50,unlocks:[]};
}
export function updatePlayer(player,input,dt,city,cameraYaw) {
  if(player.car){player.position.copy(player.car.position);return;}
  let x=input.axis('KeyA','KeyD','ArrowLeft','ArrowRight');
  let z=input.axis('KeyW','KeyS','ArrowUp','ArrowDown');
  const length=Math.hypot(x,z);if(length>0){x/=length;z/=length;}
  const speed=input.held('ShiftLeft')||input.held('ShiftRight')?WORLD.sprint:WORLD.walk;
  const dx=(x*Math.cos(cameraYaw)+z*Math.sin(cameraYaw))*speed*dt;
  const dz=(-x*Math.sin(cameraYaw)+z*Math.cos(cameraYaw))*speed*dt;
  moveWithCollisions(player.position,dx,dz,.35,city.colliders);
  player.groundHeight = surfaceHeight(player.position.x, player.position.z);
  player.speed=length?speed:0;
  if(length)player.heading+=angleDifference(Math.atan2(dx,dz),player.heading)*Math.min(1,12*dt);
  animateCharacter(player,player.speed,dt);
}
export function interactVehicle(player,cars,city) {
  if(player.car) {
    const car=player.car;
    if(Math.abs(car.speed)>5)return 'Slow down before getting out.';
    for(const side of [-1,1]) {
      const x=car.position.x+Math.cos(car.heading)*2.2*side;
      const z=car.position.z-Math.sin(car.heading)*2.2*side;
      if(!isBlocked(x,z,.4,city.colliders)) {
        player.position.set(x,surfaceHeight(x,z)+.03,z);player.heading=car.heading;player.model.visible=true;
        car.occupied=false;car.speed=0;car.velocity.set(0,0);player.car=null;
        return `Left ${car.spec.name.split(' / ')[0]}.`;
      }
    }
    return 'Door blocked. Move into the street.';
  }
  const car=nearestVehicle(player.position,cars,5);
  if(!car)return 'No vehicle nearby. Walk closer and press F.';
  player.car=car;car.occupied=true;car.owner='player';player.model.visible=false;
  return `${car.spec.name} · Keys are yours.`;
}
