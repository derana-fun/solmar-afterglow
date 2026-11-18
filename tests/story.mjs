import assert from 'node:assert/strict';
import { STORY } from '../game/src/story.js';
import { createMissions } from '../game/src/missions.js';

function makeGame() {
  const game = {
    player: { position: { x: -45, z: -301 }, cash: 1000, speed: 0, car: null },
    scene: {},
    traffic: { cars: [] },
    enemies: {
      people: [],
      remaining: 0,
      spawn(points) { this.people = points.map(point => ({ ...point, alive: true })); this.remaining = points.length; },
      clear() { this.people = []; this.remaining = 0; }
    },
    wanted: { stars: 0, amounts: [], crime(amount) { this.amounts.push(amount); }, clear() { this.stars = 0; } },
    hud: { toast() {}, card(title, detail) { this.lastCard = [title, detail]; } },
    dialogue: { show() {} },
    markers: { set(point, label) { this.point = point; this.label = label; } },
    saveGame() { this.saved = true; }
  };
  return game;
}

const game = makeGame();
const missions = createMissions(game);
const input = { key: false, take(code) { if (code !== 'KeyE' || !this.key) return false; this.key = false; return true; } };
assert.equal(STORY.length, 7);
assert.equal(missions.job.title, 'Borrowed Name');
assert.equal(missions.canTalkAt(), true);
input.key = true;
missions.update(1 / 60, input);
assert.equal(missions.active, true);
assert.equal(missions.phase, 'active');
game.player.car = { position: { x: 94, z: -294 } };
missions.update(1 / 60, input);
assert.equal(missions.index, 1);
assert.equal(game.player.cash, 1450);
assert.equal(missions.respect, 1);
assert.equal(game.hud.lastCard[0], 'JOB COMPLETE');
assert.equal(game.saved, true);

missions.restore({ index: 3, respect: 5 });
assert.equal(missions.job.title, 'Porcelain Harbor');
assert.equal(missions.snapshot().respect, 5);
missions.start();
assert.deepEqual(game.enemies.people.map(({ x, z }) => [x, z]), STORY[3].gang);
assert.equal(game.wanted.amounts.at(-1), 20);
game.enemies.remaining = 0;
game.player.car.position = { x: STORY[3].target[0], z: STORY[3].target[1] };
missions.update(1 / 60, input);
assert.equal(missions.phase, 'available');
assert.equal(missions.index, 4);

missions.restore({ index: 6, respect: 10 });
missions.start();
assert.equal(game.wanted.amounts.at(-1), 85);
game.enemies.remaining = 0;
missions.update(1 / 60, input);
assert.equal(missions.phase, 'escape');
assert.deepEqual(missions.target(), STORY[6].escapeTarget);
game.player.car.position = { x: -44, z: -294 };
missions.update(1 / 60, input);
assert.equal(missions.phase, 'complete');
assert.equal(missions.index, 7);

const failed = createMissions(makeGame());
failed.restore({ index: 5, respect: 0 });
failed.start();
failed.update(100, input);
assert.equal(failed.phase, 'failed');
assert.match(failed.objective(), /Retry High Water/);

console.log('Story mission checks passed.');
