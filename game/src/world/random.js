// Provide repeatable seeded choices for city layout and traffic.
export function createRandom(seed = 1) {
  let value = seed >>> 0 || 0x9e3779b9;
  return {
    next() {
      value = (value + 0x6d2b79f5) >>> 0;
      let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
      mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
      return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
    },
    range(min, max) { return min + (max - min) * this.next(); },
    integer(min, max) { return Math.floor(this.range(min, max + 1)); },
    pick(items) { return items[this.integer(0, items.length - 1)]; }
  };
}
