import { DISTRICTS, WORLD } from '../config.js';

export const ROAD_STEP = WORLD.block + WORLD.road;
export const BOUNDS = (WORLD.blocks * ROAD_STEP - WORLD.road) / 2;
export const SHORE = WORLD.island;
export const CORNER = 24;
export const COAST = [
  [-SHORE+CORNER,-SHORE], [SHORE-CORNER,-SHORE], [SHORE,-SHORE+CORNER], [SHORE,SHORE-CORNER],
  [SHORE-CORNER,SHORE], [-SHORE+CORNER,SHORE], [-SHORE,SHORE-CORNER], [-SHORE,-SHORE+CORNER]
];

export function roadCenter(index) { return -BOUNDS + index * ROAD_STEP; }

export function districtAt(x, z) {
  let winner = DISTRICTS[0];
  let distance = Infinity;
  for (const district of DISTRICTS) {
    const next = Math.hypot((x - district.x) * (district.type === 'beach' ? 1.2 : 1), z - district.z);
    if (next < distance) { winner = district; distance = next; }
  }
  return winner;
}
