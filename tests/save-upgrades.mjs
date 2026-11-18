// Verify upgrade and respect persistence through validated browser saves.
import assert from 'node:assert/strict';
import { applySave, readSave, writeSave } from '../game/src/save.js';

let stored = null;
globalThis.localStorage = {
  getItem() { return stored; },
  setItem(_key, value) { stored = value; }
};

const player = {
  position: { x: -44, y: .03, z: -294, set(x, y, z) { Object.assign(this, { x, y, z }); } },
  cash: 4300,
  health: 91,
  armor: 63,
  heading: 1.2,
  car: null,
  unlocks: ['VESPER ELITE', 'CARBINE']
};
const progress = { index: 5, respect: 8 };
assert.equal(writeSave(player, 1, progress, player.unlocks), true);
const saved = readSave();
assert.equal(saved.version, 3);
assert.deepEqual(saved.unlocks, ['VESPER ELITE', 'CARBINE']);
assert.deepEqual(saved.mission, progress);

const restored = {
  position: { set(x, y, z) { Object.assign(this, { x, y, z }); } },
  unlocks: [],
  car: null
};
applySave(saved, restored, [], { colliders: [] });
assert.deepEqual(restored.unlocks, player.unlocks);
assert.equal(restored.respect, 8);
assert.equal(restored.cash, 4300);

stored = JSON.stringify({ ...saved, unlocks: ['VESPER ELITE', 'unknown'] });
assert.equal(readSave(), null);
console.log('Upgrade save checks passed.');
