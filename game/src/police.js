// Dispatch patrols, street pursuit, roadblocks and helicopter support.
import * as THREE from 'three';
import { box, glow, material, sign } from './world/geometry.js';
import { moveWithCollisions, isBlocked } from './collision.js';
import { roadCenter } from './world/layout.js';
import { createHelicopter } from './helicopter.js';

const GRID_MAX = 12;

function createCruiser(scene, index) {
  const model = new THREE.Group();
  scene.add(model);
  box(model, 0, .55, 0, 1.95, .62, 4.5, 0xe5e1d2);
  box(model, 0, 1.16, -.15, 1.6, .62, 2.15, 0x35495b);
  box(model, 0, .8, .95, 1.93, .14, .52, 0x202c3a);
  box(model, 0, .8, -1.65, 1.93, .14, .52, 0x202c3a);
  box(model, 0, 1.53, -.1, 1.34, .13, .42, 0x243343);
  const lights = [];
  const flares = [];
  for (const side of [-1, 1]) {
    const color = side < 0 ? 0x429dff : 0xff434e;
    const lamp = box(model, side * .43, 1.64, -.1, .48, .19, .36, color, { emissive: color });
    lamp.material = lamp.material.clone();
    lights.push(lamp);
    flares.push(glow(model, color, side * .43, 1.66, -.1, 2.3, .62));
    box(model, side * .64, .61, 2.26, .45, .18, .04, 0xffe4b2, { emissive: 0xffc37d });
    glow(model, 0xffdfab, side * .64, .61, 2.28, 1.4, .65);
    box(model, side * .65, .61, -2.26, .52, .16, .04, 0xff564f, { emissive: 0xff271c });
  }
  sign(model, 'SOLMAR', 0, .56, 2.28, 1.08, .24, 0,
    { background: '#152b4b', color: '#eaf4ff' });
  for (const side of [-1, 1]) {
    sign(model, 'PATROL', side * .98, .65, .02, 1.65, .32, side * Math.PI / 2,
      { background: '#18365d', color: '#eaf4ff' });
  }
  const wheels = [];
  for (const side of [-1, 1]) for (const z of [-1.45, 1.45]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .24, 10), material(0x20232b));
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(side * .99, .39, z);
    model.add(wheel);
    wheels.push(wheel);
  }
  return { model, lights, flares, wheels, index, speed: 0, heading: 0, flashing: index * .3, engaged: false };
}

function visible(from, to, colliders) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const distance = Math.hypot(dx, dz);
  if (distance > 100) return false;
  const steps = Math.ceil(distance / 5);
  for (let i = 1; i < steps; i++) {
    const x = from.x + dx * i / steps;
    const z = from.z + dz * i / steps;
    if (colliders.some(box => x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ)) {
      return false;
    }
  }
  return true;
}

function nearestRoad(value) {
  let best = roadCenter(0);
  for (let index = 1; index <= GRID_MAX; index++) {
    const road = roadCenter(index);
    if (Math.abs(road - value) < Math.abs(best - value)) best = road;
  }
  return best;
}

function behindOnStreet(target, heading, distance, side = 0) {
  const x = target.x - Math.sin(heading) * distance + Math.cos(heading) * side;
  const z = target.z - Math.cos(heading) * distance - Math.sin(heading) * side;
  const roadX = nearestRoad(x);
  const roadZ = nearestRoad(z);
  return Math.abs(roadX - x) < Math.abs(roadZ - z)
    ? { x, z: roadZ }
    : { x: roadX, z };
}

export function createPolice(game, wanted) {
  const units = [0, 1, 2].map(index => createCruiser(game.scene, index));
  units.forEach((unit, index) => { unit.model.visible = index === 0; });
  const roadblock = new THREE.Group();
  roadblock.visible = false;
  game.scene.add(roadblock);
  box(roadblock, 0, .8, 0, 8, .7, .7, 0x393847);
  box(roadblock, 0, 1.24, 0, 6.8, .15, .78, 0xf2c96e);
  for (let x = -2.7; x <= 2.71; x += 1.8) box(roadblock, x, 1.24, .4, .9, .16, .12, 0x373747);
  const beacon = box(roadblock, 0, 1.75, 0, .38, .3, .38, 0xff4d4d,
    { emissive: 0xff2222, emissiveIntensity: 2 });
  const helicopter = createHelicopter(game.scene);
  let elapsed = 0;
  let roadblockAge = 0;
  let damageCooldown = 0;
  let response = 'One patrol car nearby';
  const patrolOrigin = game.player.position.clone();
  const patrolPoint = behindOnStreet(patrolOrigin, game.player.heading, 30, 5);
  const patrol = units[0];
  patrol.model.position.set(patrolPoint.x, 0, patrolPoint.z);
  patrol.model.visible = true;
  patrol.heading = Math.atan2(patrolOrigin.x - patrolPoint.x, patrolOrigin.z - patrolPoint.z);
  patrol.model.rotation.y = patrol.heading;

  function chasePoint(unit, target, car, index) {
    const distance = Math.hypot(target.x - unit.model.position.x, target.z - unit.model.position.z);
    if (distance <= (car ? 34 : 24) && visible(unit.model.position, target, game.city.colliders)) {
      if (!car || index === 0) return { x: target.x, z: target.z };
      return behindOnStreet(target, car.heading, index % 2 ? 5 : 3, index === 1 ? 2 : -2);
    }
    const goalX = nearestRoad(target.x);
    const goalZ = nearestRoad(target.z);
    const unitX = nearestRoad(unit.model.position.x);
    const unitZ = nearestRoad(unit.model.position.z);
    if (Math.abs(unitX - goalX) > 4) return { x: goalX, z: unitZ };
    if (Math.abs(unitZ - goalZ) > 4) return { x: unitX, z: goalZ };
    return { x: target.x, z: target.z };
  }

  function drive(unit, goal, dt, maxSpeed) {
    const position = unit.model.position;
    const dx = goal.x - position.x;
    const dz = goal.z - position.z;
    const distance = Math.hypot(dx, dz);
    const targetHeading = Math.atan2(dx, dz);
    const turn = Math.atan2(Math.sin(targetHeading - unit.heading), Math.cos(targetHeading - unit.heading));
    unit.heading += turn * Math.min(1, dt * 3.5);
    unit.speed = distance < .5 ? 0 : Math.min(maxSpeed, distance * 1.65);
    const moveX = Math.sin(unit.heading) * unit.speed * dt;
    const moveZ = Math.cos(unit.heading) * unit.speed * dt;
    if (isBlocked(position.x + moveX, position.z + moveZ, 1.4, game.city.colliders)) {
      const roadX = nearestRoad(position.x);
      const roadZ = nearestRoad(position.z);
      const alongX = Math.abs(goal.x - roadX) < Math.abs(goal.z - roadZ);
      const detour = alongX ? Math.atan2(goal.x - position.x, 0) : Math.atan2(0, goal.z - position.z);
      unit.heading += Math.sign(Math.sin(detour - unit.heading) || 1) * Math.min(1.8 * dt, .35);
    } else {
      moveWithCollisions(position, moveX, moveZ, 1.4, game.city.colliders);
    }
    unit.model.rotation.y = unit.heading;
    unit.flashing += dt;
    const phase = Math.sin(unit.flashing * 14) > 0;
    unit.lights[0].material.emissiveIntensity = phase ? 2.8 : .08;
    unit.lights[1].material.emissiveIntensity = phase ? .08 : 2.8;
    unit.flares[0].material.opacity = wanted.stars ? (phase ? .8 : .1) : 0;
    unit.flares[1].material.opacity = wanted.stars ? (phase ? .1 : .8) : 0;
    unit.wheels.forEach(wheel => wheel.rotation.x += unit.speed * dt / .38);
  }

  function setRoadblock(target, direction) {
    const point = behindOnStreet(target, direction, -30);
    const x = nearestRoad(point.x);
    const z = nearestRoad(point.z);
    roadblock.position.set(x, 0, z);
    const horizontalRoad = Math.abs(point.x - x) > Math.abs(point.z - z);
    roadblock.rotation.y = horizontalRoad ? Math.PI / 2 : 0;
    roadblockAge = 0;
  }

  return {
    units,
    cops: units,
    roadblock,
    helicopter,
    get response() { return response; },
    get sight() {
      const target = game.player.car?.position || game.player.position;
      return units.some(unit => unit.model.visible && visible(unit.model.position, target, game.city.colliders));
    },
    update(dt) {
      elapsed += dt;
      damageCooldown = Math.max(0, damageCooldown - dt);
      const stars = wanted.stars;
      const player = game.player;
      const car = player.car;
      const target = car?.position || player.position;
      const count = stars === 0 ? 1 : Math.min(3, Math.ceil(stars / 2));
      units.forEach((unit, index) => {
        unit.model.visible = index < count;
        if (index === 0 && stars === 0) {
          const center = patrolOrigin;
          const phase = elapsed * .13;
          const point = { x: nearestRoad(center.x + Math.cos(phase) * 34),
            z: nearestRoad(center.z + Math.sin(phase) * 34) };
          if (Math.hypot(point.x - unit.model.position.x, point.z - unit.model.position.z) > 3) {
            drive(unit, point, dt, 5);
          }
        } else if (index < count) {
          const far = Math.hypot(unit.model.position.x - target.x, unit.model.position.z - target.z);
          if (!unit.engaged || far > 170) {
            const spawn = behindOnStreet(target, car?.heading ?? player.heading, 20 + index * 12, index % 2 ? 5 : -5);
            unit.model.position.set(spawn.x, 0, spawn.z);
            unit.speed = 0;
            unit.engaged = true;
          }
          drive(unit, chasePoint(unit, target, car, index), dt, 14 + stars * 1.7);
        }
      });

      if (stars >= 3) {
        roadblockAge += dt;
        if (!roadblock.visible || roadblockAge >= 15 || Math.hypot(roadblock.position.x - target.x,
          roadblock.position.z - target.z) > 60) {
          const direction = car?.heading ?? player.heading;
          setRoadblock(target, direction);
        }
        roadblock.visible = true;
        beacon.material.emissiveIntensity = 1.1 + Math.sin(elapsed * 9) * .8;
      } else {
        roadblock.visible = false;
        roadblockAge = 0;
      }

      if (roadblock.visible && car && damageCooldown <= 0) {
        const collisionDistance = Math.hypot(car.position.x - roadblock.position.x,
          car.position.z - roadblock.position.z);
        if (collisionDistance < 5.2) {
          car.speed *= .28;
          player.health = Math.max(0, (player.health ?? 100) - 12);
          damageCooldown = 1.4;
        }
      }

      helicopter.update(dt, target, stars >= 4);
      const patrols = `${count} patrol ${count === 1 ? 'car' : 'cars'}`;
      const additions = [];
      if (stars >= 3) additions.push('roadblock east');
      if (stars >= 4) additions.push('air unit');
      response = [patrols, ...additions].join(' · ');
      return { text: response, units: count, sight: this.sight };
    }
  };
}
