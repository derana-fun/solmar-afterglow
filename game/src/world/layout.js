// Describe district locations, landmark sites and the shared road grid.
import { DISTRICTS, WORLD } from '../config.js';

export const ROAD_STEP = WORLD.block + WORLD.road;
export const BOUNDS = (WORLD.blocks * ROAD_STEP - WORLD.road) / 2;
export const SHORE = WORLD.island;
export const CORNER = 24;
export const COAST = [
  [-SHORE+CORNER,-SHORE], [SHORE-CORNER,-SHORE], [SHORE,-SHORE+CORNER], [SHORE,SHORE-CORNER],
  [SHORE-CORNER,SHORE], [-SHORE+CORNER,SHORE], [-SHORE,SHORE-CORNER], [-SHORE,-SHORE+CORNER]
];

// Secondary routes cut through parcels; the original grid remains open for traffic.
export const DIAGONAL = Object.freeze({
  name: 'Solstice Avenue',
  from: [-244, 156],
  to: [156, -244],
  width: 16
});
export const PARK = Object.freeze({ name: 'Lantern Gardens', x: -19, z: -19, width: 34, depth: 34 });
export const CARGO_YARDS = Object.freeze([
  { x: 181, z: 231, width: 34, depth: 34 },
  { x: 231, z: 231, width: 34, depth: 34 }
]);
export const HARBOR_PIERS = Object.freeze([
  { x: 181, z: 315, width: 25, depth: 34 },
  { x: 231, z: 315, width: 25, depth: 34 },
  { x: 281, z: 315, width: 25, depth: 34 }
]);
export const LANDMARKS = Object.freeze([
  { name: 'Lantern Gardens', x: -19, z: -19, kind: 'park' },
  { name: 'Mirador Clockhouse', x: -219, z: 81, kind: 'clock' },
  { name: 'The Prism', x: 31, z: 31, kind: 'tower' },
  { name: 'Tideline Harbor', x: 231, z: 315, kind: 'harbor' },
  { name: 'Sundial Stadium', x: 181, z: 31, kind: 'stadium' },
  { name: 'Amberlight Casino', x: 81, z: -119, kind: 'casino' }
]);

export const SCENIC_ROUTES = Object.freeze([
  { name: 'Mirador Rise', width: 9, points: [[-294, -44], [-320, -44], [-320, 256], [-294, 256]] },
  { name: 'Pelican Causeway', width: 10, points: [[306, -194], [321, -194], [321, 206], [306, 206]] }
]);

export function surfaceHeight(x, z) {
  if (x < -309 && x > -330 && z > -44 && z < 256) {
    return Math.sin((z + 44) / 300 * Math.PI) ** 2 * 7;
  }
  if (x > 313 && x < 329 && z > -194 && z < 206) {
    return Math.min(1, (z + 194) / 35, (206 - z) / 35) * 2;
  }
  return 0;
}

export function roadCenter(index) { return -BOUNDS + index * ROAD_STEP; }

export function crossesDiagonal(x, z, width = 0, depth = 0, margin = 0) {
  const withinEnds = x + width / 2 >= DIAGONAL.from[0] && x - width / 2 <= DIAGONAL.to[0]
    && z + depth / 2 >= DIAGONAL.to[1] && z - depth / 2 <= DIAGONAL.from[1];
  const distance = Math.abs(x + z + 88);
  return withinEnds && distance < DIAGONAL.width / Math.SQRT2 + (width + depth) / 2 + margin;
}

export function districtAt(x, z) {
  let winner = DISTRICTS[0];
  let distance = Infinity;
  for (const district of DISTRICTS) {
    const next = Math.hypot((x - district.x) * (district.type === 'beach' ? 1.2 : 1), z - district.z);
    if (next < distance) { winner = district; distance = next; }
  }
  return winner;
}
