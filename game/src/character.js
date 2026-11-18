// Assemble and animate original block-built residents.
import * as THREE from 'three';
import { box } from './world/geometry.js';

export function createCharacter(scene,{shirt=0xe8c69f,pants=0x353e51,skin=0xb97d5b,player=false}={}) {
  const model=new THREE.Group();scene.add(model);
  box(model,0,1.04,0,.47,.61,.29,shirt);
  box(model,0,1.51,0,.31,.36,.31,skin);
  box(model,0,1.71,-.015,.33,.13,.32,0x302b35);
  if(player){box(model,0,1.1,.16,.13,.55,.035,0xefa67a);box(model,0,1.24,-.17,.44,.13,.055,0x4d7d76);}
  const limbs=[];
  for(const side of [-1,1]) {
    const arm=new THREE.Group();arm.position.set(side*.32,1.3,0);model.add(arm);
    box(arm,0,-.13,0,.16,.3,.19,shirt);box(arm,0,-.37,0,.13,.23,.15,skin);limbs.push(arm);
    const leg=new THREE.Group();leg.position.set(side*.135,.74,0);model.add(leg);
    box(leg,0,-.32,0,.19,.63,.22,pants);box(leg,0,-.64,.055,.22,.13,.36,0x332c39);limbs.push(leg);
  }
  return {model,position:model.position,heading:0,limbs,phase:0};
}
export function animateCharacter(character,speed,dt) {
  character.phase+=Math.abs(speed)*dt*2.3;
  const swing=Math.sin(character.phase)*Math.min(Math.abs(speed)*.16,.72);
  character.limbs[0].rotation.x=swing;character.limbs[2].rotation.x=-swing;
  character.limbs[1].rotation.x=-swing;character.limbs[3].rotation.x=swing;
  character.model.position.y=(character.groundHeight || 0)+.03
    +Math.abs(Math.sin(character.phase))*Math.min(Math.abs(speed)*.008,.035);
  character.model.rotation.y=character.heading;
}
