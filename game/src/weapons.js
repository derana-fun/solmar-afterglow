// Manage weapon ammunition, selection, reloads and respect unlocks.
const LOADOUT = [
  { name: 'PISTOL', capacity: 12, damage: 42, range: 42, delay: .28, reserve: 72 },
  { name: 'SHOTGUN', capacity: 6, damage: 24, range: 18, delay: .72, reserve: 36, pellets: 5 }
];

export function createWeapons(options = {}) {
  const slots = LOADOUT.map(weapon => ({ ...weapon, ammo: weapon.capacity, reloading: 0, cooldown: 0 }));
  let selected = 0;
  let respectLevel = typeof options.respect === 'function' ? options.respect() : options.respect || 0;
  function unlockRespect(value) {
    respectLevel = typeof value === 'function' ? value() : value ?? respectLevel;
    if (respectLevel < 8 || slots.some(weapon => weapon.name === 'CARBINE')) return false;
    slots.push({ name: 'CARBINE', capacity: 20, damage: 36, range: 58, delay: .18,
      reserve: 100, ammo: 20, reloading: 0, cooldown: 0 });
    return true;
  }
  unlockRespect(options.respect);

  return {
    get slots() { return slots; },
    get selected() { return selected; },
    get current() { return slots[selected]; },
    unlockRespect,
    selectCarbine() { return this.switch(2); },
    switch(slot) {
      if (!Number.isInteger(slot) || slot < 0 || slot >= slots.length) return false;
      selected = slot;
      return true;
    },
    reset(value = respectLevel) {
      respectLevel = value;
      selected = 0;
      slots.splice(2);
      unlockRespect(respectLevel);
      for (const weapon of slots) {
        const original = LOADOUT.find(item => item.name === weapon.name);
        weapon.ammo = weapon.capacity;
        if (original) weapon.reserve = original.reserve;
        else weapon.reserve = 100;
        weapon.reloading = 0;
        weapon.cooldown = 0;
      }
    },
    status() {
      return { slot: selected, weapons: slots.map(({ name, ammo, reserve }) => ({ name, ammo, reserve })) };
    },

    next() { selected = (selected + 1) % slots.length; },
    reload() {
      const weapon = slots[selected];
      if (weapon.reloading || weapon.ammo >= weapon.capacity || weapon.reserve <= 0) return false;
      weapon.reloading = weapon.name === 'SHOTGUN' ? 1.25 : .95;
      return true;
    },
    update(dt) {
      for (const weapon of slots) weapon.cooldown = Math.max(0, weapon.cooldown - dt);
      const weapon = slots[selected];
      if (weapon.reloading > 0) {
        weapon.reloading -= dt;
        if (weapon.reloading <= 0) {
          const count = Math.min(weapon.capacity - weapon.ammo, weapon.reserve);
          weapon.ammo += count;
          weapon.reserve -= count;
          weapon.reloading = 0;
        }
      }
    },
    spend() {
      const weapon = slots[selected];
      if (weapon.reloading || weapon.cooldown > 0 || weapon.ammo <= 0) return null;
      weapon.ammo--;
      weapon.cooldown = weapon.delay;
      return weapon;
    }
  };
}
