// Define shared world dimensions, district identities, vehicles and palette.
export const WORLD = Object.freeze({
  seed: 314159, blocks: 12, block: 38, road: 12, island: 335, walk: 3.6, sprint: 6.1
});
export const DISTRICTS = Object.freeze([
  Object.freeze({ id: 'SUNSET QUAY', x: -5, z: -190, color: 0xe99572, type: 'beach' }),
  Object.freeze({ id: 'MIRADOR', x: -128, z: 80, color: 0xe8ad76, type: 'old' }),
  Object.freeze({ id: 'GOLDLINE', x: 10, z: 20, color: 0xe0a06c, type: 'downtown' }),
  Object.freeze({ id: 'TIDELINE PORT', x: 153, z: 152, color: 0xc98172, type: 'dock' })
]);
export const PALETTE = Object.freeze({
  asphalt: 0x383b4b, road: 0x373846, pavement: 0xa99c8d, sand: 0xe7c18f,
  ocean: 0x378d91, deepOcean: 0x266c7d, grass: 0x718a70, white: 0xfff0d9,
  gold: 0xffd184, coral: 0xfb806f, teal: 0x55dbc0, night: 0x29263f, glass: 0x6ea4a5
});
export const CARS = Object.freeze([
  Object.freeze({ name: 'VESPER / SPRINT', color: 0xe95e50, top: 1.26, push: 13, steer: 1.9 }),
  Object.freeze({ name: 'MARLIN / GT', color: 0xf0c36e, top: 1.05, push: 10, steer: 1.65 }),
  Object.freeze({ name: 'PALMA / TAXI', color: 0xd9af52, top: .91, push: 8, steer: 1.42 }),
  Object.freeze({ name: 'ORO / CARGO', color: 0x61a9a0, top: .78, push: 7, steer: 1.27 })
]);
export const SHOT_NAMES = Object.freeze(['drive', 'foot', 'title', 'map']);
