// Aim, fire, resolve hits and present weapon state.
import * as THREE from 'three';
import { createWeapons } from './weapons.js';
import { box } from './world/geometry.js';

export function createCombat(game, enemies) {
  const { scene, player, cameraRig, hud } = game;
  const canvas = document.getElementById('game');
  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.2);
  const aim = new THREE.Vector3();
  const origin = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  const weapons = createWeapons();
  const tracers = [];
  const pistol = new THREE.Group();
  const gun = box(pistol, .36, 1.2, .2, .1, .11, .4, 0x26313b);
  const arms = new THREE.Group();
  arms.position.set(0, .02, .12);
  arms.add(pistol);
  player.model.add(arms);
  const muzzle = new THREE.Mesh(
    new THREE.SphereGeometry(.11, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffca71 })
  );
  muzzle.visible = false;
  pistol.add(muzzle);
  let muzzleUntil = 0;
  const crosshair = document.createElement('div');
  crosshair.className = 'aim-reticle';
  crosshair.setAttribute('aria-hidden', 'true');
  Object.assign(crosshair.style, {
    position: 'fixed',
    zIndex: '5',
    width: '18px',
    height: '18px',
    margin: '-9px 0 0 -9px',
    border: '1px solid rgba(255, 218, 153, .95)',
    borderRadius: '50%',
    boxShadow: '0 0 0 1px rgba(20, 18, 30, .7)',
    pointerEvents: 'none',
    display: 'none'
  });
  document.body.append(crosshair);
  let pointer = new THREE.Vector2();
  let havePointer = false;
  let mouseHeld = false;
  const hitFlash = document.createElement('div');
  hitFlash.setAttribute('aria-hidden', 'true');
  Object.assign(hitFlash.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '4',
    pointerEvents: 'none',
    opacity: '0',
    background: 'radial-gradient(transparent 48%, rgba(246, 73, 68, .38))',
    transition: 'opacity .12s'
  });
  document.body.append(hitFlash);
  let hitFlashUntil = 0;
  let damageHandler = amount => {
    const absorbed = Math.min(player.armor || 0, amount);
    player.armor = Math.max(0, (player.armor || 0) - absorbed);
    player.health = Math.max(0, (player.health ?? 100) - (amount - absorbed));
    player.hitTime = .18;
    hitFlashUntil = .16;
  };
  let crimeHandler = () => {};

  canvas.addEventListener('pointermove', event => {
    const bounds = canvas.getBoundingClientRect();
    pointer.set(
      (event.clientX - bounds.left) / bounds.width * 2 - 1,
      -((event.clientY - bounds.top) / bounds.height) * 2 + 1
    );
    havePointer = true;
  });

  function canControl() {
    return !game.screen || game.screen() === 'play';
  }

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || player.car || !canControl()) return;
    mouseHeld = true;
    pointer.set(
      event.offsetX / canvas.clientWidth * 2 - 1,
      -(event.offsetY / canvas.clientHeight) * 2 + 1
    );
    havePointer = true;
    fire();
  });
  addEventListener('pointerup', event => {
    if (event.button === 0) mouseHeld = false;
  });
  addEventListener('blur', () => { mouseHeld = false; });

  function targetPoint() {
    if (!havePointer) {
      const camera = cameraRig.camera;
      ndc.set(0, 0);
      raycaster.setFromCamera(ndc, camera);
    } else {
      raycaster.setFromCamera(pointer, cameraRig.camera);
    }
    if (!raycaster.ray.intersectPlane(plane, aim)) {
      aim.copy(player.position).add(new THREE.Vector3(0, 0, -18));
      aim.y = 1.2;
    }
    return aim;
  }

  function clearShot(start, end) {
    const distance = start.distanceTo(end);
    const steps = Math.ceil(distance / 1.5);
    for (let step = 1; step < steps; step++) {
      const x = THREE.MathUtils.lerp(start.x, end.x, step / steps);
      const z = THREE.MathUtils.lerp(start.z, end.z, step / steps);
      if (game.city.colliders.some(box =>
        x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ
      )) return false;
    }
    return true;
  }

  function addTracer(start, end, color = 0xffc578) {
    const geometry = new THREE.BufferGeometry().setFromPoints([start.clone(), end.clone()]);
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: .95 });
    const line = new THREE.Line(geometry, material);
    scene.add(line);
    tracers.push({ line, life: .11 });
  }

  function fire(point) {
    if (player.car || !canControl()) return false;
    const weapon = weapons.spend();
    if (!weapon) {
      if (weapons.current.ammo === 0 && !weapons.current.reloading) hud.toast('Empty. Press G to reload.');
      return false;
    }
    if (point) aim.set(point.x, 1.2, point.z);
    else targetPoint();
    origin.set(player.position.x, 1.3, player.position.z);
    direction.copy(aim).sub(origin).normalize();
    const pellets = weapon.pellets || 1;
    muzzleUntil = .08;
    arms.rotation.y = Math.atan2(direction.x, direction.z) - player.heading;
    let hit = false;
    for (let pellet = 0; pellet < pellets; pellet++) {
      const spread = pellets === 1 ? 0 : (pellet - 2) * .018;
      const shotDirection = direction.clone();
      shotDirection.x += spread;
      shotDirection.z -= spread * .35;
      shotDirection.normalize();
      raycaster.set(origin, shotDirection);
      raycaster.far = weapon.range;
      let end = origin.clone().addScaledVector(shotDirection, weapon.range);
      const candidates = enemies.people.filter(enemy => enemy.alive);
      const intersections = raycaster.intersectObjects(candidates.map(enemy => enemy.model), true);
      const target = intersections.find(item => item.distance <= weapon.range);
      let pelletHit = false;
      if (target) {
        const enemy = candidates.find(person => person.model.getObjectById(target.object.id));
        if (enemy && clearShot(origin, target.point)) {
          enemies.hit(enemy, weapon.damage);
          end = target.point;
          game.effects?.burst(end, 8);
          hit = true;
          pelletHit = true;
        }
      }
      addTracer(origin, end, pelletHit ? 0xff7d65 : 0xffd18a);
    }
    crimeHandler(1);
    game.pedestrians?.alarm(player.position);
    game.audio?.shot();
    if (hit) hud.toast('Target hit.');
    return true;
  }

  enemies.setDamageHandler(amount => damageHandler(amount));

  return {
    weapons,
    fire,
    reload: () => weapons.reload(),
    switch: slot => weapons.switch(slot),
    setDamageHandler(handler) { damageHandler = handler; },
    setCrimeHandler(handler) { crimeHandler = handler; },
    damage(amount) { damageHandler(amount); },
    reset(respect = 0) {
      weapons.reset(respect);
      mouseHeld = false;
      muzzleUntil = 0;
      player.health = 100;
      player.armor = 25;
    },
    status() { return weapons.status(); },
    get aimPoint() { return targetPoint(); },
    update(dt, input) {
      weapons.update(dt);
      weapons.unlockRespect(game.missions?.respect);
      crosshair.style.display = canControl() && !player.car ? 'block' : 'none';
      if (havePointer) {
        crosshair.style.left = `${(pointer.x + 1) * innerWidth / 2}px`;
        crosshair.style.top = `${(1 - pointer.y) * innerHeight / 2}px`;
      }
      muzzleUntil = Math.max(0, muzzleUntil - dt);
      muzzle.visible = muzzleUntil > 0;
      hitFlashUntil = Math.max(0, hitFlashUntil - dt);
      hitFlash.style.opacity = String(Math.min(.65, hitFlashUntil * 4));
      player.hitTime = Math.max(0, (player.hitTime || 0) - dt);
      arms.visible = !player.car;
      gun.scale.z = weapons.current.name === 'SHOTGUN' ? 1.7 : 1;
      if (!canControl()) mouseHeld = false;
      if (input?.take('KeyG')) weapons.reload();
      if (input?.take('Digit1')) weapons.switch(0);
      if (input?.take('Digit2')) weapons.switch(1);
      if (input?.take('Digit3')) weapons.switch(2);
      if (input?.take('KeyQ')) weapons.next();
      if (!player.car && mouseHeld) fire();
      for (let index = tracers.length - 1; index >= 0; index--) {
        const tracer = tracers[index];
        tracer.life -= dt;
        tracer.line.material.opacity = Math.max(0, tracer.life / .11);
        if (tracer.life <= 0) {
          scene.remove(tracer.line);
          tracer.line.geometry.dispose();
          tracer.line.material.dispose();
          tracers.splice(index, 1);
        }
      }
    }
  };
}
