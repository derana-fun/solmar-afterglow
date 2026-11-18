// Run optional races, delivery trials and a vehicle recovery list.
const RACE = [
  [-44, -294], [-44, -194], [56, -194], [56, -94],
  [156, -94], [156, 6], [256, 6], [256, 106]
];
const DELIVERY = [[-44, -294], [-44, -194], [56, -194], [56, -94], [156, -94]];
const THEFT_LIST = [3, 2, 1];
const DISTANCE = 11;
const LIMITS = { race: 105, delivery: 60 };

function resumeStoryMarker(game) {
  const target = game.missions.target();
  game.markers.set(target, game.missions.active
    ? game.missions.phase === 'escape' ? 'GET CLEAR' : game.missions.job.title.toUpperCase()
    : `MEET ${game.missions.job?.giver.toUpperCase() || 'SOLMAR'}`);
}

export function createActivities(game) {
  let kind = '';
  let checkpoint = 0;
  let elapsed = 0;
  let lastCar = null;
  let stolen = 0;
  let objective = '';
  let target = null;

  function start(next) {
    if (!['race', 'delivery', 'theft'].includes(next)) return false;
    if (game.missions.active) {
      game.hud.toast('Finish the story job before starting a side activity.');
      return false;
    }
    if (next !== 'theft' && !game.player.car) {
      game.hud.toast('Find a vehicle before starting this timed drive.');
      return false;
    }
    kind = next;
    checkpoint = 0;
    elapsed = 0;
    if (next === 'theft' && !THEFT_LIST.every(type => game.traffic.cars.some(car => car.type === type))) {
      kind = '';
      game.hud.toast('Vehicle list unavailable. Find another parked car.');
      return false;
    }
    target = next === 'race' ? RACE[0] : next === 'delivery' ? DELIVERY[0] : [-51, -301];
    lastCar = game.player.car;
    stolen = 0;
    const first = game.traffic.cars.find(car => car.type === THEFT_LIST[0] && car.owner !== 'player');
    objective = next === 'race' ? 'Street race · reach checkpoint 1/8' :
      next === 'delivery' ? 'Timed delivery · reach checkpoint 1/5' :
        `Vehicle list · steal ${first?.spec.name || 'a cargo car'}`;
    game.hud.toast(`Side activity started · ${objective}`);
    if (next === 'race' || next === 'delivery') game.markers.set(target, 'CHECKPOINT');
    else game.markers.set(target, 'THEFT LIST');
    return true;
  }

  function finish(reward, rep, label) {
    game.player.cash += reward;
    game.missions.awardRespect(rep);
    game.combat?.weapons?.unlockRespect(game.missions.respect);
    kind = '';
    objective = '';
    target = null;
    resumeStoryMarker(game);
    game.hud.card(label, `+$${reward.toLocaleString('en-US')} · RESPECT +${rep}`);
    game.saveGame();
  }

  function update(dt) {
    if (!kind) return;
    elapsed += dt;
    if (kind !== 'theft' && elapsed >= LIMITS[kind]) {
      kind = '';
      objective = '';
      target = null;
      resumeStoryMarker(game);
      game.hud.card('ACTIVITY FAILED', 'Time ran out. Start again from any street.');
      return;
    }
    const car = game.player.car;
    const position = car?.position || game.player.position;
    if (kind === 'theft') {
      if (car && car !== lastCar && car.type === THEFT_LIST[stolen]) stolen++;
      lastCar = car;
      if (stolen >= THEFT_LIST.length) {
        finish(1800, 3, 'VEHICLE LIST COMPLETE');
        return;
      }
      const next = game.traffic.cars.find(item => item.type === THEFT_LIST[stolen]);
      target = next ? [next.position.x, next.position.z] : [-51, -301];
      objective = `Vehicle list · ${stolen}/${THEFT_LIST.length} · steal ${next?.spec.name || 'next vehicle'}`;
      return;
    }
    if (!car) return;
    const route = kind === 'race' ? RACE : DELIVERY;
    const point = route[checkpoint];
    if (Math.hypot(position.x - point[0], position.z - point[1]) >= DISTANCE) return;
    checkpoint++;
    if (checkpoint === route.length) {
      finish(kind === 'race' ? 1400 : 900, kind === 'race' ? 3 : 2,
        kind === 'race' ? 'STREET RACE WON' : 'DELIVERY COMPLETE');
      return;
    }
    const label = kind === 'race' ? 'Street race' : 'Timed delivery';
    objective = `${label} · reach checkpoint ${checkpoint + 1}/${route.length}`;
    target = route[checkpoint];
    game.markers.set(target, 'CHECKPOINT');
  }

  return {
    start,
    update,
    cancel() {
      kind = '';
      objective = '';
      target = null;
      resumeStoryMarker(game);
    },
    get active() { return !!kind; },
    get target() { return target; },
    get objective() { return objective; },
    get elapsed() { return elapsed; },
    get remaining() { return LIMITS[kind] ? Math.max(0, LIMITS[kind] - elapsed) : null; }
  };
}
