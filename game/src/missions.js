// Run story jobs, objective phases, dialogue and reward progression.
import { STORY } from './story.js';

const REACH = 9;
const TALK_REACH = 16;
const CHASE_REACH = 12;
const CHASE_TIMEOUT = 90;
const QUIET_SECONDS = 5;

function positionOf(player) {
  return player.car?.position || player.position;
}

function distanceTo(point, position) {
  return Math.hypot(point[0] - position.x, point[1] - position.z);
}

function livingEnemies(enemies) {
  if (Number.isFinite(enemies?.remaining)) return enemies.remaining;
  if (!enemies?.people) return 0;
  return enemies.people.filter(enemy => enemy.alive !== false && enemy.health !== 0).length;
}

export function createMissions(game) {
  let index = 0;
  let accepted = false;
  let phase = 'available';
  let timer = 0;
  let respect = 0;
  let warned = false;
  let courier = null;
  let chaseClose = 0;
  let quietTime = 0;
  function respectAward(value) {
    game.awardRespect?.(value);
  }

  function current() {
    return STORY[index] || null;
  }

  function notify(text) {
    game.hud?.toast(text);
  }

  function removeCourier() {
    if (!courier) return;
    const playerCar = game.player.car === courier;
    courier.owner = playerCar ? 'player' : 'parked';
    courier.occupied = playerCar;
    courier.speed = 0;
    courier.velocity?.set(0, 0);
    courier = null;
  }

  function targetPoint(job = current()) {
    if (!job) return null;
    if (accepted && phase === 'escape' && job.escapeTarget) return job.escapeTarget;
    if (accepted && job.mechanic === 'chase' && courier) return [courier.position.x, courier.position.z];
    return accepted ? job.target : job.giverAt;
  }

  function markCurrent() {
    const job = current();
    if (!job) {
      game.markers?.set(null);
      return;
    }
    const point = targetPoint(job);
    const label = accepted
      ? phase === 'escape' ? 'GET CLEAR' : job.title.toUpperCase()
      : `MEET ${job.giver.toUpperCase()}`;
    game.markers?.set(point, label);
  }

  function start() {
    const job = current();
    if (!job || accepted || game.activities?.active) return false;
    accepted = true;
    phase = 'active';
    timer = job.seconds || (job.mechanic === 'chase' ? CHASE_TIMEOUT : 0);
    warned = false;
    chaseClose = 0;
    quietTime = 0;
    markCurrent();
    game.dialogue?.show(job.giver, job.line);
    notify(`${job.title} · ${job.objective}`);

    if (job.mechanic === 'chase') {
      game.wanted?.crime(25);
      courier = game.traffic.cars.find(car => car.owner === 'parked' && car !== game.player.car);
      if (courier) {
        courier.owner = 'mission';
        courier.position.set(job.courierFrom[0], 0, job.courierFrom[1]);
        courier.heading = Math.atan2(job.target[0] - job.courierFrom[0], job.target[1] - job.courierFrom[1]);
        courier.speed = 7;
        courier.model.rotation.y = courier.heading;
      } else {
        notify('No courier car available. Retry after finding a parked car.');
      }
    }
    if (job.mechanic === 'getaway') game.wanted?.crime(65);
    if (job.mechanic === 'shootout' || job.mechanic === 'final-job') {
      const gang = job.mechanic === 'final-job'
        ? job.gang.map(([x, z]) => [x, z - 12])
        : job.gang;
      game.enemies?.spawn(gang.map(([x, z]) => ({ x, z })));
      game.wanted?.crime(job.mechanic === 'final-job' ? 85 : 20);
    }
    return true;
  }

  function reset() {
    removeCourier();
    game.enemies?.clear();
    accepted = false;
    phase = current() ? 'available' : 'complete';
    timer = 0;
    warned = false;
    chaseClose = 0;
    quietTime = 0;
    markCurrent();
  }

  function fail(reason = 'Job failed. Return to the contact and try again.') {
    if (!accepted) return;
    removeCourier();
    game.enemies?.clear();
    accepted = false;
    phase = 'failed';
    timer = 0;
    chaseClose = 0;
    quietTime = 0;
    markCurrent();
    notify(reason);
    game.dialogue?.show(current().giver, 'That went sideways. Catch your breath, then come back.');
  }

  function complete() {
    const job = current();
    if (!job) return;
    removeCourier();
    game.enemies?.clear();
    game.player.cash += job.reward;
    respect += job.respect;
    respectAward(respect);
    accepted = false;
    index += 1;
    phase = current() ? 'available' : 'complete';
    timer = 0;
    markCurrent();
    const reward = `+$${job.reward.toLocaleString('en-US')} · RESPECT +${job.respect}`;
    if (game.hud?.card) game.hud.card('JOB COMPLETE', `${job.title} · ${reward}`);
    else notify(`${job.title} complete · ${reward}`);
    game.dialogue?.show(job.giver, job.mechanic === 'final-job'
      ? 'Your name is yours again. The ledger is ash.'
      : 'Good. Keep moving. This island remembers favors.');
    game.saveGame?.();
  }

  function awardRespect(amount) {
    if (!Number.isInteger(amount) || amount < 0) return false;
    respect += amount;
    respectAward(respect);
    return true;
  }

  function objective() {
    const job = current();
    if (!job) return 'The ledger is closed. Solmar is yours.';
    if (!accepted) {
      if (phase === 'failed') return `Retry ${job.title} with ${job.giver} · Press E`;
      return `Meet ${job.giver} · Press E`;
    }
    if (job.mechanic === 'stealth' && phase === 'active') {
      return `Approach on foot, quietly · ${Math.ceil(Math.max(0, QUIET_SECONDS - quietTime))}s`;
    }
    if (job.mechanic === 'shootout' && phase === 'active') {
      return `Clear dock guards · ${livingEnemies(game.enemies)} remaining`;
    }
    if (job.mechanic === 'shootout' && phase === 'escape') return `Drive out of ${job.district}`;
    if (job.mechanic === 'final-job' && phase === 'active') {
      return `Find the ledger · ${livingEnemies(game.enemies)} guards remaining`;
    }
    if (job.mechanic === 'final-job' && phase === 'escape') return 'Take the ledger to the south gate';
    if (timer > 0) return `${job.objective} · ${Math.ceil(timer)}s`;
    return job.objective;
  }

  function target() {
    return targetPoint();
  }

  function canTalkAt(position = positionOf(game.player)) {
    const job = current();
    return !!job && !accepted && distanceTo(job.giverAt, position) <= TALK_REACH;
  }

  function moveCourier(dt) {
    if (!courier) return;
    const target = current().target;
    const dx = target[0] - courier.position.x;
    const dz = target[1] - courier.position.z;
    const distance = Math.hypot(dx, dz);
    const step = Math.min(distance, courier.speed * dt);
    if (distance > .01) {
      courier.position.x += dx / distance * step;
      courier.position.z += dz / distance * step;
      courier.heading = Math.atan2(dx, dz);
      courier.model.rotation.y = courier.heading;
    }
  }

  function update(dt, input) {
    const job = current();
    if (!job) return;
    const position = positionOf(game.player);

    if (!accepted) {
      if (canTalkAt(position) && input.take('KeyE')) start();
      return;
    }

    const timed = !!job.seconds || job.mechanic === 'chase';
    timer = timed ? Math.max(0, timer - dt) : 0;
    if (timed && timer === 0) {
      fail('The harbor gate is down. Return to Ivo and try again.');
      return;
    }

    if (job.mechanic === 'delivery' && game.player.car && distanceTo(job.target, position) < REACH) {
      complete();
    } else if (job.mechanic === 'chase') {
      moveCourier(dt);
      if (game.player.car && courier && distanceTo([courier.position.x, courier.position.z], position) < CHASE_REACH) {
        chaseClose += dt;
        if (chaseClose >= 2) complete();
      } else {
        chaseClose = 0;
      }
    } else if (job.mechanic === 'stealth') {
      if (game.player.car || (game.wanted?.stars || 0) > 0 || game.player.speed > 4.2) {
        quietTime = 0;
        if (!warned) notify('Park outside Mirador. Walk in quietly, without police attention.');
        warned = true;
      } else if (distanceTo(job.target, position) < 18) {
        quietTime += dt;
        if (quietTime >= QUIET_SECONDS) complete();
      }
    } else if (job.mechanic === 'shootout' || job.mechanic === 'final-job') {
      if (phase === 'active' && livingEnemies(game.enemies) === 0) {
        if (job.escapeTarget) {
          phase = 'escape';
          markCurrent();
        } else if (distanceTo(job.target, position) < REACH) {
          complete();
        } else {
          phase = 'recover';
          notify('Guards clear. Reach the plates to collect them.');
        }
      }
      if (phase === 'recover' && distanceTo(job.target, position) < REACH) complete();
      if (phase === 'escape' && game.player.car && distanceTo(job.escapeTarget, position) < REACH) complete();
    } else if (job.mechanic === 'getaway') {
      if ((game.wanted?.stars || 0) === 0 && distanceTo(job.target, position) < REACH) complete();
    } else if (job.mechanic === 'time-trial' && game.player.car && distanceTo(job.target, position) < REACH) {
      complete();
    }
  }

  function snapshot() {
    return { index, respect };
  }

  function restore(data) {
    removeCourier();
    game.enemies?.clear();
    index = Number.isInteger(data?.index) ? Math.max(0, Math.min(STORY.length, data.index)) : 0;
    respect = Number.isFinite(data?.respect) ? Math.max(0, data.respect) : 0;
    respectAward(respect);
    accepted = false;
    phase = current() ? 'available' : 'complete';
    timer = 0;
    markCurrent();
  }

  markCurrent();
  return {
    get index() { return index; },
    get active() { return accepted; },
    get phase() { return phase; },
    get timer() { return timer; },
    get respect() { return respect; },
    get job() { return current(); },
    update,
    start,
    reset,
    snapshot,
    restore,
    objective,
    target,
    fail,
    canTalkAt,
    awardRespect
  };
}
