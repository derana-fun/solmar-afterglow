import * as THREE from 'three';

const HOME = [-44, -294];
const USE_RANGE = 6;
const COOLDOWN = 60;
const FEE = 150;

export function createSafehouse(game) {
  let cooldown = 0;
  const marker = new THREE.Group();
  marker.position.set(HOME[0], .08, HOME[1]);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, .13, 8, 28),
    new THREE.MeshBasicMaterial({ color: 0x72edcf, transparent: true, opacity: .85 })
  );
  ring.rotation.x = Math.PI / 2;
  marker.add(ring);
  const beacon = new THREE.Mesh(
    new THREE.CylinderGeometry(.08, .6, 1.8, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x72edcf, transparent: true, opacity: .24 })
  );
  beacon.position.y = 1;
  marker.add(beacon);
  game.scene.add(marker);
  const label = document.createElement('div');
  label.className = 'world-marker-label safehouse-label';
  label.textContent = 'SAFEHOUSE · E TO SAVE';
  document.body.append(label);

  function reset() {
    cooldown = 0;
  }

  function update(dt, input, camera = game.cameraRig?.camera) {
    cooldown = Math.max(0, cooldown - dt);
    marker.rotation.y += dt * .3;
    const position = game.player.car?.position || game.player.position;
    const near = Math.hypot(position.x - HOME[0], position.z - HOME[1]) < 14;
    if (near && camera) {
      const projected = marker.position.clone().project(camera);
      label.hidden = projected.z < -1 || projected.z > 1;
      label.style.left = `${(projected.x * .5 + .5) * innerWidth}px`;
      label.style.top = `${(-projected.y * .5 + .5) * innerHeight - 34}px`;
    } else {
      label.hidden = true;
    }
    if (!near || Math.hypot(position.x - HOME[0], position.z - HOME[1]) > USE_RANGE) return false;
    if (!input.take('KeyE')) return false;
    if (cooldown > 0) {
      game.hud?.toast(`Safehouse ready in ${Math.ceil(cooldown)} seconds.`);
      return false;
    }
    if (game.player.cash < FEE) {
      game.hud?.toast('Safehouse care costs $150.');
      return false;
    }
    game.player.cash -= FEE;
    game.player.health = 100;
    game.player.armor = 100;
    game.wanted?.clear();
    cooldown = COOLDOWN;
    game.hud?.toast('Safehouse · healed, wanted cleared, $150 paid.');
    game.saveGame?.();
    return true;
  }

  return { update, reset, position: HOME, marker, label, get cooldown() { return cooldown; } };
}
