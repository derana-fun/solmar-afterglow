// Check checkpoint activities, rewards, unlock progression and persistent upgrades.
import assert from 'node:assert/strict';
import { createActivities } from '../game/src/activities.js';
import { createWeapons } from '../game/src/weapons.js';

function fixture() {
  const weapons = createWeapons();
  const game = {
    player: { position: { x: -44, z: -294 }, car: null, cash: 100 },
    traffic: { cars: [3, 2, 1].map((type, index) => ({
      type, owner: 'parked', position: { x: index * 20, z: 0 }, spec: { name: `CAR ${type}` }
    })) },
    missions: {
      respect: 0,
      target() { return [-33, -301]; },
      job: { giver: 'Mara' },
      awardRespect(amount) { this.respect += amount; },
    },
    combat: { weapons },
    markers: { set(point) { this.point = point; } },
    hud: { toast(text) { this.lastToast = text; }, card(title) { this.lastCard = title; } },
    saveGame() { this.saved = true; },
  };
  return { game, activities: createActivities(game), weapons };
}

const race = fixture();
assert.equal(race.activities.start('race'), false, 'Timed drives require a vehicle');
race.game.player.car = { position: race.game.player.position };
assert.equal(race.activities.start('race'), true);
assert.deepEqual(race.activities.target, [-44, -294]);
assert.equal(race.activities.objective, 'Street race · reach checkpoint 1/8');
race.activities.update(1 / 60);
for (const [x, z] of [[-44, -194], [56, -194], [56, -94], [156, -94], [156, 6], [256, 6], [256, 106]]) {
  race.game.player.car.position = { x, z };
  race.activities.update(1);
  if (race.activities.active) race.activities.update(1);
}
assert.equal(race.activities.active, false);
assert.equal(race.game.player.cash, 1500);
assert.equal(race.game.missions.respect, 3);
assert.equal(race.game.hud.lastCard, 'STREET RACE WON');
assert.equal(race.game.saved, true);

const delivery = fixture();
delivery.game.player.car = { position: { x: -44, z: -294 } };
delivery.activities.start('delivery');
delivery.activities.update(1 / 60);
delivery.game.player.car.position = { x: -44, z: -194 };
delivery.activities.update(1);
assert.match(delivery.activities.objective, /checkpoint 3\/5/);
delivery.activities.update(60);
assert.equal(delivery.activities.active, false);
assert.equal(delivery.game.hud.lastCard, 'ACTIVITY FAILED');

const unlock = fixture();
unlock.game.missions.awardRespect(8);
unlock.weapons.unlockRespect(unlock.game.missions.respect);
assert.equal(unlock.weapons.status().weapons[2].name, 'CARBINE');

delivery.activities.start('theft');
for (const car of delivery.game.traffic.cars) {
  delivery.game.player.car = car;
  delivery.activities.update(1 / 60);
  delivery.game.player.car = null;
}
assert.equal(delivery.activities.active, false);
assert.equal(delivery.game.hud.lastCard, 'VEHICLE LIST COMPLETE');
assert.equal(delivery.game.player.cash, 1900);

console.log('Activities and progression checks passed.');
