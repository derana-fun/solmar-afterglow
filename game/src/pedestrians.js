// Move residents along sidewalks and react to traffic or nearby gunfire.
import { createCharacter,animateCharacter } from './character.js';
import { createRandom } from './world/random.js';
import { roadCenter,BOUNDS } from './world/layout.js';
import { moveWithCollisions,angleDifference } from './collision.js';

export function createPedestrians(scene,seed) {
  const random=createRandom(seed+842),people=[];
  for(let i=0;i<86;i++) {
    const person=createCharacter(scene,{
      shirt:random.pick([0xe2b769,0x54a59b,0xdc897d,0xe6d5b8,0x78789b]),
      pants:random.pick([0x4b5164,0x797767,0x3d5c67]),
      skin:random.pick([0xbd8b6b,0xd6ab87,0x81543e,0xa47154])
    });
    const axis=i%2?'x':'z',side=i%4<2?1:-1;
    person.position.set(
      axis==='z'?roadCenter(random.integer(0,11))+side*8:random.range(-280,280),.03,
      axis==='x'?roadCenter(random.integer(0,11))+side*8:random.range(-280,280)
    );
    if(i<18){person.position.set(-120+i*12,.03,-302+(i%3)*.5);}
    person.axis=i<18?'x':axis;person.direction=i%3?1:-1;person.speed=random.range(.7,1.2);
    person.fear=0;person.home=person.position.clone();people.push(person);
  }
  return {
    people,
    alarm(position) {
      for (const person of people) {
        if (person.position.distanceToSquared(position) < 36 ** 2) person.cower = 2.2;
      }
    },
    update(dt,cars,city) {
      for(const person of people) {
        let vx=person.axis==='x'?person.direction:0,vz=person.axis==='z'?person.direction:0;
        if (person.cower > 0) {
          person.cower = Math.max(0, person.cower - dt);
          person.model.scale.y = .65;
          person.limbs[0].rotation.x = -2;
          person.limbs[2].rotation.x = -2;
          continue;
        }
        person.model.scale.y = 1;
        let speed=person.speed;
        person.fear=Math.max(0,person.fear-dt);
        for(const car of cars) {
          if(Math.abs(car.speed)<3)continue;
          const dx=person.position.x-car.position.x,dz=person.position.z-car.position.z,d=Math.hypot(dx,dz);
          if(d<9&&d>.01){person.fear=2.5;vx=dx/d;vz=dz/d;speed=3.5;break;}
        }
        if(person.fear>0)speed=Math.max(speed,2.2);
        if(Math.abs(person.position.x)>BOUNDS+5||Math.abs(person.position.z)>BOUNDS+5){
          person.direction*=-1;person.position.lerp(person.home,.02);
        }
        if(moveWithCollisions(person.position,vx*speed*dt,vz*speed*dt,.28,city.colliders))person.direction*=-1;
        person.heading+=angleDifference(Math.atan2(vx,vz),person.heading)*Math.min(1,dt*7);
        animateCharacter(person,speed,dt);
      }
    }
  };
}
