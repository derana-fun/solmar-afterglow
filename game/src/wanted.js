// Accumulate crime heat and decay it after breaking police sight.
export function createWanted() {
  let heat = 0;
  let unseen = 0;
  let time = 0;
  return {
    get heat() { return heat; },
    get stars() { return heat > 0 ? Math.min(5, Math.ceil(heat / 20)) : 0; },
    get time() { return time; },
    crime(amount = 18) {
      if (!Number.isFinite(amount) || amount <= 0) return;
      heat = Math.min(100, heat + amount);
      unseen = 0;
    },
    clear() {
      heat = 0;
      unseen = 0;
    },
    update(dt, policeSight) {
      time += dt;
      if (heat <= 0) return;
      if (policeSight) {
        unseen = 0;
        return;
      }
      unseen += dt;
      if (unseen > 8) heat = Math.max(0, heat - dt * 2.4);
    }
  };
}
