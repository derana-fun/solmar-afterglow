// Recover arrests and defeats without losing completed jobs or respect.
const SAFEHOUSE = Object.freeze({ x: -51, z: -301 });

function restoreVehicle(player) {
  if (!player.car) return;
  const car = player.car;
  car.occupied = false;
  car.owner = 'parked';
  car.speed = 0;
  car.velocity?.set(0, 0);
  car.drifting = false;
  player.car = null;
}

export function createRespawn(game) {
  let cooldown = 0;
  let result = '';

  function finish(kind) {
    if (cooldown > 0) return false;
    const player = game.player;
    restoreVehicle(player);
    player.position.set(SAFEHOUSE.x, .03, SAFEHOUSE.z);
    player.heading = 0;
    player.model.visible = true;
    game.cameraRig?.reset(player);
    player.cash = Math.max(0, player.cash - 350);
    player.health = 100;
    player.armor = Math.max(0, (player.armor || 0) - 25);
    game.wanted?.clear();
    game.enemies?.clear();
    game.missions?.fail?.(kind.toLowerCase());
    game.activities?.cancel();
    cooldown = 3;
    result = kind;
    if (game.hud.card) game.hud.card(kind, 'Safehouse · $350 lost · Health restored', 3000);
    else game.hud.toast(`${kind} · Safehouse · $350 lost`);
    return true;
  }

  return {
    busted() { return finish('BUSTED'); },
    wasted() { return finish('WASTED'); },
    update(cops, dt) {
      cooldown = Math.max(0, cooldown - dt);
      const player = game.player;
      if (cooldown > 0) return;
      if (player.health <= 0) {
        finish('WASTED');
        return;
      }
      if (player.car || !game.wanted?.stars) return;
      const near = cops.some(cop => cop.model.visible && cop.model.position.distanceTo(player.position) < 1);
      if (near) finish('BUSTED');
    },
    get result() { return result; },
    get cooldown() { return cooldown; }
  };
}
