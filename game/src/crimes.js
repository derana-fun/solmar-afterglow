// Turn witnessed theft, reckless driving and collisions into police heat.
export function createCrimes(game) {
  let cooldown = 0;
  let collisionDamage = 0;
  return {
    theft(previousCar) {
      if (!previousCar && game.player.car && game.police.sight) {
        game.wanted.crime(23);
        game.hud.toast('Vehicle theft reported. Break police line of sight.');
      }
    },
    update(dt) {
      cooldown = Math.max(0, cooldown - dt);
      collisionDamage = Math.max(0, collisionDamage - dt);
      const car = game.player.car;
      if (!car) return;
      if (car.crash > .35 && collisionDamage === 0) {
        game.player.health = Math.max(0, game.player.health - car.crash * 12);
        collisionDamage = 1.5;
      }
      if (cooldown > 0 || Math.abs(car.speed) < 5) return;
      const pedestrian = game.pedestrians.people.find(person => person.position.distanceTo(car.position) < 2.4);
      if (pedestrian) {
        game.wanted.crime(24);
        pedestrian.fear = 5;
        cooldown = 2;
        game.hud.toast('Pedestrian struck. Emergency call received.');
        return;
      }
      const rammed = game.traffic.cars.some(other => other !== car &&
        other.position.distanceTo(car.position) < 3.5 && Math.abs(car.speed - other.speed) > 6);
      if (rammed) {
        game.wanted.crime(12);
        cooldown = 2;
      }
    }
  };
}
