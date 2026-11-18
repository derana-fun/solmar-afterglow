// Coordinate hostile guards, flanking, telegraphed fire and damage.
import * as THREE from 'three';
import { createCharacter, animateCharacter } from './character.js';
import { box } from './world/geometry.js';
import { moveWithCollisions } from './collision.js';

const GANG_COLORS = [0xb25752, 0x4f697e, 0x74618b];

export function createEnemies(scene, player, city) {
  const people = [];
  let onPlayerHit = () => {};
  let simulationTime = 0;

  function spawn(points) {
    clear();
    points.forEach((point, index) => {
      const coordinates = Array.isArray(point) ? { x: point[0], z: point[1] } : point;
      if (!coordinates || !Number.isFinite(coordinates.x) || !Number.isFinite(coordinates.z)) return;
      const character = createCharacter(scene, {
        shirt: GANG_COLORS[index % GANG_COLORS.length],
        pants: 0x333342,
        skin: 0xa66f53
      });
      character.position.set(coordinates.x, .03, coordinates.z);
      const weapon = box(character.model, .42, 1.18, .17, .13, .1, .66, 0x252b35);
      weapon.rotation.x = -.16;
      const flash = new THREE.Mesh(
        new THREE.SphereGeometry(.43, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xff5c4e, transparent: true, opacity: .62 })
      );
      flash.position.set(.42, 1.18, .58);
      flash.visible = false;
      character.model.add(flash);
      const tracerGeometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(), new THREE.Vector3()
      ]);
      const tracerMaterial = new THREE.LineBasicMaterial({ color: 0xff665c, transparent: true, opacity: .9 });
      const tracer = new THREE.Line(tracerGeometry, tracerMaterial);
      tracer.visible = false;
      scene.add(tracer);
      people.push({
        ...character,
        weapon,
        flash,
        tracer,
        alive: true,
        health: 100,
        cooldown: 1.2 + index * .45,
        windup: 0,
        nextShot: 0,
        id: index
      });
    });
    return people;
  }

  function clear() {
    for (const enemy of people) {
      scene.remove(enemy.model, enemy.tracer);
      enemy.flash.geometry.dispose();
      enemy.flash.material.dispose();
      enemy.tracer.geometry.dispose();
      enemy.tracer.material.dispose();
    }
    people.length = 0;
  }

  function hit(enemy, damage) {
    if (!enemy?.alive || !Number.isFinite(damage) || damage <= 0) return false;
    enemy.health -= damage;
    enemy.flash.visible = true;
    enemy.flashUntil = .16;
    if (enemy.health <= 0) {
      enemy.alive = false;
      enemy.model.visible = false;
      return true;
    }
    return false;
  }

  function clearSight(from, to) {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const distance = Math.hypot(dx, dz);
    const steps = Math.ceil(distance / 2);
    for (let step = 1; step < steps; step++) {
      const x = from.x + dx * step / steps;
      const z = from.z + dz * step / steps;
      if (city.colliders.some(collider =>
        x > collider.minX && x < collider.maxX && z > collider.minZ && z < collider.maxZ
      )) return false;
    }
    return true;
  }

  function update(dt) {
    simulationTime += dt;
    for (const enemy of people) {
      if (!enemy.alive) continue;
      enemy.cooldown -= dt;
      enemy.flash.visible = enemy.windup > 0;
      const distance = enemy.position.distanceTo(player.position);
      const direction = player.position.clone().sub(enemy.position);
      enemy.heading = Math.atan2(direction.x, direction.z);
      if (!player.car && distance > 8 && distance < 42) {
        direction.normalize();
        const blocked = !clearSight(enemy.position, player.position);
        const flank = blocked || enemy.id % 2 === 1;
        const side = enemy.id % 2 ? 1 : -1;
        const dx = direction.x * (flank ? .35 : 1) + (flank ? direction.z * side : 0);
        const dz = direction.z * (flank ? .35 : 1) - (flank ? direction.x * side : 0);
        moveWithCollisions(enemy.position, dx * dt, dz * dt, .4, city.colliders);
        animateCharacter(enemy, 1, dt);
      } else {
        animateCharacter(enemy, 0, dt);
      }
      if (enemy.windup > 0) {
        enemy.windup = Math.max(0, enemy.windup - dt);
        if (enemy.windup === 0) {
          enemy.flash.visible = false;
          enemy.cooldown = 2.2 + enemy.id * .17;
          const muzzle = enemy.position.clone().add(new THREE.Vector3(
            Math.sin(enemy.heading) * .85, 1.2, Math.cos(enemy.heading) * .85
          ));
          const target = player.position.clone().add(new THREE.Vector3(0, 1, 0));
          enemy.tracer.geometry.setFromPoints([muzzle, target]);
          enemy.tracer.visible = true;
          enemy.tracerUntil = .12;
          const accuracy = Math.max(.18, 1 - distance / 32);
          const roll = Math.abs(Math.sin(simulationTime * 12.9898 + enemy.id * 78.233)) % 1;
          if (!player.car && distance < 28 && clearSight(enemy.position, player.position) &&
              roll < accuracy) onPlayerHit(8);
        }
      } else if (!player.car && enemy.cooldown <= 0 && distance < 28 &&
          clearSight(enemy.position, player.position)) {
        enemy.windup = .2;
        enemy.flash.visible = true;
      }
      enemy.tracerUntil = Math.max(0, enemy.tracerUntil - dt);
      enemy.tracer.visible = enemy.tracerUntil > 0;
    }
  }

  return {
    people,
    spawn,
    update,
    hit,
    clear,
    get remaining() { return people.filter(person => person.alive).length; },
    setDamageHandler(handler) { onPlayerHit = handler; }
  };
}
