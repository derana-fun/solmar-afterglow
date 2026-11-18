import { poseVehicle } from './vehicles.js';
import { animateCharacter } from './character.js';

export function stageShot(name,game) {
  const {player,traffic,pedestrians,cameraRig,hud,minimap,lighting,city}=game;
  const car=traffic.cars.find(car=>car.owner==='parked'&&car.type===0);
  car.position.set(-48,0,-294);car.heading=Math.PI/2;car.speed=24;car.steer=.08;car.occupied=true;car.owner='player';poseVehicle(car);
  player.car=car;player.model.visible=false;player.position.copy(car.position);city.time=132.5;city.water.material.uniforms.time.value=132.5;
  // Place actual traffic and walkers around the beach segment without running wall-clock simulation.
  const beachCars=[[-24,-291.5,Math.PI/2],[-7,-296.4,-Math.PI/2],[-78,-296.4,-Math.PI/2],[18,-291.5,Math.PI/2],[54,-296.4,-Math.PI/2]];
  beachCars.forEach(([x,z,heading],index)=>{const vehicle=traffic.cars[index];vehicle.position.set(x,0,z);vehicle.heading=heading;vehicle.speed=8;poseVehicle(vehicle);});
  pedestrians.people.slice(0,18).forEach((person,index)=>{person.position.set(-96+index*9,.03,index%2?-302:-283);person.heading=index%2?Math.PI/2:-Math.PI/2;animateCharacter(person,1,index*.2);});
  let screen='play';
  if(name==='foot') {
    car.occupied=false;player.car=null;player.model.visible=true;player.position.set(-9,.03,-39);player.heading=1.2;animateCharacter(player,2,.5);
    cameraRig.setPose([-13.7,2.8,-42.4],[0,2.9,-34]);
    const walkers=[[-2,-38],[2,-38],[9,-39],[14,-54],[18,-54],[21,-37],[27,-37],[13,-33],[10,-31]];
    walkers.forEach(([x,z],index)=>{const person=pedestrians.people[index];person.phase=0;person.position.set(x,.03,z);person.heading=index%2?Math.PI/2:-Math.PI/2;animateCharacter(person,1,index*.3);});
    for(const person of pedestrians.people.slice(walkers.length,18))person.position.z=-302;
    traffic.cars[1].position.set(-12,0,-46);traffic.cars[1].heading=Math.PI/2;poseVehicle(traffic.cars[1]);
  } else if(name==='title') {
    screen='title';cameraRig.setPose([-151,78,-391],[8,4,-195]);
  } else if(name==='map') {
    screen='map';cameraRig.setPose([-62,4.4,-299],[-30,1.6,-294]);
  } else {
    cameraRig.setPose([-59.5,4.6,-297.5],[-31,1.5,-293]);
  }
  lighting.update(player.car?.position||player.position);
  hud.show(screen);hud.update(player,traffic.cars);minimap.draw(player,traffic.cars);
  if(screen==='map')minimap.drawFull(player,traffic.cars);
  return screen;
}
