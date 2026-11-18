// Stage deterministic in-engine scenes for the four dossier captures.
import { poseVehicle } from './vehicles.js';
import { animateCharacter } from './character.js';
import { glow, sign } from './world/geometry.js';

function park(car, x, z, heading, speed = 0) {
  car.position.set(x, 0, z);
  car.heading = heading;
  car.speed = speed;
  poseVehicle(car);
}

function placeWalker(person, x, z, heading) {
  person.position.set(x, .03, z);
  person.heading = heading;
  animateCharacter(person, 1, .2);
}

function stageChase(game) {
  const { player, traffic, pedestrians, police, wanted, cameraRig, missions, dialogue, lighting } = game;
  const car = traffic.cars.find(item => item.owner === 'parked' && item.type === 0);
  park(car, -48, -294, Math.PI / 2, 31.5);
  car.occupied = true;
  player.car = car;
  player.model.visible = false;
  player.position.copy(car.position);
  player.cash = 5780;
  player.health = 82;
  player.armor = 64;
  missions.restore({ index: 4, respect: 8 });
  missions.start();
  wanted.crime(14);
  police.update(1 / 60);
  police.units.slice(0, 2).forEach((unit, index) => {
    unit.model.position.set(-55 + index * 10, 0, -290 + index * 2);
    unit.model.rotation.y = Math.PI / 2;
    unit.flares[index].material.opacity = 1;
    unit.flares[1 - index].material.opacity = .5;
  });
  police.roadblock.position.set(-29, 0, -295);
  police.roadblock.rotation.y = Math.PI / 2;
  const { model, beam, spot } = police.helicopter;
  model.position.set(-51, 10.8, -294);
  model.rotation.y = .8;
  beam.scale.set(.62, .45, .62);
  beam.position.set(-51, 5.4, -294);
  spot.position.set(-51, .04, -294);
  spot.scale.setScalar(.65);
  const trafficSetup = [[-26, -290.8, 1.57], [-4, -297, -1.57], [18, -290.7, 1.57], [37, -296, -1.57]];
  trafficSetup.forEach(([x, z, heading], index) => park(traffic.cars[index], x, z, heading, 9));
  pedestrians.people.slice(0, 18).forEach((person, index) => {
    placeWalker(person, -50 + index * 9, index % 2 ? -302 : -283, Math.PI / 2);
  });
  placeWalker(pedestrians.people[0], -52, -301.6, -Math.PI / 2);
  dialogue.show('Mara Venn', 'Keep moving. The ledger can’t end up in a patrol car.', 60);
  lighting.night(.20);
  cameraRig.setPose([-63, 6.2, -300.5], [-31, 2.7, -293]);
  car.drifting = true;
  for (let step = 0; step < 9; step++) game.effects.update(1 / 60, car);
}

function stageGunfight(game) {
  const { player, traffic, enemies, missions, combat, cameraRig, lighting, scene } = game;
  player.position.set(-7, .03, 4.5);
  player.heading = Math.PI / 2;
  player.health = 68;
  player.armor = 35;
  player.cash = 3800;
  animateCharacter(player, 1, .35);
  missions.restore({index: 6, respect: 15});
  missions.start();
  enemies.spawn([[5, 3], [10, 9], [16, 5]]);
  park(traffic.cars[1], 13, 10, Math.PI / 2);
  sign(scene, 'GLASS CURRENT', 16, 5, 12.3, 11, 2.8, Math.PI,
    { background: '#361e55', color: '#ff9eec', subtitle: 'GOLDLINE AFTER DARK' });
  glow(scene, 0xff5add, 16, 4, 12, 13, .65);
  glow(scene, 0x5fc8ff, 2, 4, -1, 9, .65);
  lighting.night(.84);
  cameraRig.setPose([-12.7, 2.8, .8], [7, 1.55, 6.2]);
  scene.updateMatrixWorld(true);
  combat.switch(1);
  combat.update(0);
  combat.fire(enemies.people[0].position);
  combat.update(.026);
  enemies.people[1].windup = .1;
  enemies.update(.02);
}

export function stageShot(name, game) {
  const { player, traffic, cameraRig, hud, minimap, lighting, city, markers, dialogue, missions } = game;
  city.time = 132.5;
  city.water.material.uniforms.time.value = city.time;
  let screen = 'play';
  if (name === 'drive') {
    stageChase(game);
    hud.dismissToast();
  } else if (name === 'foot') {
    stageGunfight(game);
    game.police.update(1 / 60);
    game.effects.update(.016);
    hud.dismissToast();
    dialogue.hide();
  } else if (name === 'title') {
    screen = 'title';
    cameraRig.setPose([-151, 78, -391], [8, 4, -195]);
  } else {
    screen = 'map';
    missions.restore({ index: 3, respect: 5 });
    player.cash = 4250;
    cameraRig.setPose([-62, 4.4, -299], [-30, 1.6, -294]);
    minimap.drawFull(player, traffic.cars);
    minimap.drawStory(missions.snapshot(), player.cash);
  }
  lighting.update(player.position);
  cameraRig.camera.updateMatrixWorld();
  if (screen === 'play') markers.update(0, player.position, cameraRig.camera);
  hud.show(screen);
  hud.update(player, traffic.cars);
  minimap.draw(player, traffic.cars);
  return screen;
}
