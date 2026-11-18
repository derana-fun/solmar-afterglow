import * as THREE from 'three';
import { boxGeometry, createBatch, material, sign, glow } from './geometry.js';
import { DIAGONAL, HARBOR_PIERS, LANDMARKS, PARK } from './layout.js';

export function buildLandmarks(scene, colliders, palms) {
  const structures = [], paving = [], rails = [];
  function block(x, y, z, w, h, d, color, solid = false, ry = 0) {
    structures.push({ x, y, z, w, h, d, color, ry });
    if (solid) {
      colliders.push({ minX: x - w / 2, maxX: x + w / 2,
        minZ: z - d / 2, maxZ: z + d / 2, height: y + h / 2 });
    }
  }

  const [ax, az] = DIAGONAL.from, [bx, bz] = DIAGONAL.to;
  const length = Math.hypot(bx - ax, bz - az);
  const angle = Math.atan2(bx - ax, bz - az);
  paving.push({ x: (ax + bx) / 2, y: .025, z: (az + bz) / 2,
    w: 20, h: .02, d: length, color: 0xb49e8c, ry: angle });
  paving.push({ x: (ax + bx) / 2, y: .05, z: (az + bz) / 2,
    w: DIAGONAL.width, h: .02, d: length, color: 0x454351, ry: angle });
  for (let distance = 10; distance < length - 10; distance += 8) {
    const fraction = distance / length;
    paving.push({ x: ax + (bx - ax) * fraction, y: .31, z: az + (bz - az) * fraction,
      w: .15, h: .01, d: 4, color: 0xf7cf8e, ry: angle });
  }
  sign(scene, 'SOLSTICE AVENUE', -235, 3.2, 153, 9, 1.3, Math.PI / 4,
    { background: '#315b5c', color: '#ffe4ac', subtitle: 'MIRADOR / SUNSET QUAY' });

  // Mirador's inner lanes split its blocks into smaller, walkable courtyards.
  for (let x = -269; x <= -119; x += 50) {
    for (let z = 31; z <= 181; z += 50) {
      paving.push({ x, y: .23, z, w: 4, h: .05, d: 38, color: 0xb8a083 });
      paving.push({ x, y: .23, z, w: 38, h: .05, d: 4, color: 0xb8a083 });
    }
  }

  // Lantern Gardens retains a clear path through its center.
  const px = PARK.x, pz = PARK.z;
  block(px, .25, pz, 33, .16, 33, 0x78966c);
  paving.push({ x: px, y: .35, z: pz, w: 4, h: .04, d: 34, color: 0xd0bc99 });
  paving.push({ x: px, y: .35, z: pz, w: 34, h: .04, d: 4, color: 0xd0bc99 });
  block(px + 8, .55, pz + 7, 7, .7, 7, 0xd4b995, true);
  block(px + 8, .94, pz + 7, 5.8, .08, 5.8, 0x61b2ad);
  block(px + 8, 1.7, pz + 7, .6, 1.5, .6, 0xe8d3ad, true);
  for (const side of [-1, 1]) {
    block(px + side * 8, .65, pz - 7, 4, .5, .8, 0xa57961, true);
    block(px + side * 8, 1.05, pz - 7.4, 4, .7, .15, 0xa57961);
    palms.push({ x: px + side * 12, z: pz - 12, h: 8 });
    palms.push({ x: px + side * 12, z: pz + 12, h: 8 });
  }
  sign(scene, 'LANTERN GARDENS', px, 2.4, pz - 17, 8, 1.4, Math.PI,
    { background: '#3b6758', color: '#ffe9b7' });

  // Clockhouse sits in a dedicated old-town square.
  block(-219, .2, 81, 34, .25, 34, 0xbdaa8b);
  block(-219, 6, 81, 8, 12, 8, 0xe9bd91, true);
  block(-219, 12.3, 81, 9, .7, 9, 0xf4d9ad);
  block(-219, 14, 81, 5, 3, 5, 0xc27969);
  block(-219, 15.8, 81, 6, .6, 6, 0xe9c79c);
  sign(scene, '18:42', -219, 9.5, 76.95, 5.4, 2.5, Math.PI,
    { background: '#34565b', color: '#ffe2a8', subtitle: 'MIRADOR' });

  // Goldline's Prism is readable from across the city.
  block(31, .25, 31, 34, .3, 34, 0xa79e91);
  block(31, 35, 31, 15, 70, 15, 0x648f99, true);
  block(31, 72, 31, 10, 4, 10, 0xd2b184);
  for (let height = 4; height < 70; height += 4) {
    block(31, height, 31, 15.2, .18, 15.2, 0xb3c1b7);
  }
  for (const offset of [-7.6, 7.6]) {
    block(31 + offset, 35, 31, .2, 70, 15.3, 0xd8b991);
    block(31, 35, 31 + offset, 15.3, 70, .2, 0xd8b991);
  }
  sign(scene, 'THE PRISM', 31, 8, 23.35, 12, 3, Math.PI,
    { background: '#294d59', color: '#91f0d5', subtitle: 'GOLDLINE / SOLMAR' });
  glow(scene, 0x69ead3, 31, 75, 31, 12, .35);

  for (const pier of HARBOR_PIERS) {
    block(pier.x, .2, pier.z, pier.width, .5, pier.depth, 0x8e9290);
    for (const side of [-1, 1]) {
      const x = pier.x + side * (pier.width / 2 - 1);
      for (let z = pier.z - 13; z <= pier.z + 13; z += 6) {
        block(x, .9, z, .6, 1.3, .6, 0xe4bc7e, true);
      }
      rails.push({ x, y: 1.4, z: pier.z, w: .12, h: .12, d: 28, color: 0xd7b581 });
    }
    const x = pier.x;
    block(x - 7, 10, 306, 1.3, 20, 1.3, 0xe0ad68, true);
    block(x + 7, 10, 306, 1.3, 20, 1.3, 0xe0ad68, true);
    block(x, 20, 306, 17, 1, 1, 0xe0ad68);
    block(x, 20, 316, 1, 1, 25, 0xe0ad68);
    block(x, 14, 328, .15, 12, .15, 0x5d666c);
    block(x, 8.3, 328, 1.3, .7, .8, 0x424b53);
  }
  sign(scene, 'TIDELINE HARBOR', 231, 5, 297, 22, 3, Math.PI,
    { background: '#38565d', color: '#ffd59a', subtitle: 'PIERS 01–03 / BREAKWATER ROAD' });
  createBatch(scene, boxGeometry, material(0xffffff), paving, false);
  createBatch(scene, boxGeometry, material(0xffffff), structures);
  createBatch(scene, boxGeometry, material(0xffffff), rails);
  return { diagonal: DIAGONAL, park: PARK, piers: HARBOR_PIERS, landmarks: LANDMARKS };
}
