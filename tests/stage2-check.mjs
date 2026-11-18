import assert from 'node:assert/strict';
import { createWanted } from '../game/src/wanted.js';
import { createRespawn } from '../game/src/respawn.js';

const wanted = createWanted();
wanted.crime(80);
assert.equal(wanted.stars, 4);
wanted.update(9, false);
assert.equal(wanted.stars, 3);
wanted.update(100, false);
assert.equal(wanted.stars, 0);
wanted.crime(80);
wanted.update(30, true);
assert.equal(wanted.stars, 4);
wanted.clear();
assert.equal(wanted.stars, 0);

let cameraReset = false;
let resultCard = '';
const player = {
  position: { set(x, y, z) { this.x = x; this.y = y; this.z = z; } },
  model: { visible: false },
  car: { occupied: true, speed: 20, velocity: { set() {} } },
  cash: 400,
  health: 0,
  armor: 40
};
player.car.owner = 'player';
const game = {
  player,
  cameraRig: { reset() { cameraReset = true; } },
  hud: { card(title) { resultCard = title; }, toast() {} },
  wanted: { clear() {} },
  enemies: { clear() {} },
  missions: { fail() {} }
};
const respawn = createRespawn(game);
respawn.update([], 1 / 60);
assert.equal(respawn.result, 'WASTED');
assert.equal(player.car, null);
assert.equal(player.cash, 50);
assert.equal(player.health, 100);
assert.equal(player.armor, 15);
assert.equal(player.model.visible, true);
assert.equal(cameraReset, true);
assert.equal(resultCard, 'WASTED');

console.log('Stage 2 wanted and respawn checks passed.');
