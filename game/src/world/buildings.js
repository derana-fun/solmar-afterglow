// Populate district parcels with color-coded procedural buildings.
import * as THREE from 'three';
import { WORLD } from '../config.js';
import { box, boxGeometry, createBatch, material, sign, glow } from './geometry.js';
import { CARGO_YARDS, crossesDiagonal, districtAt, roadCenter } from './layout.js';

export function buildBuildings(scene, random) {
  const walls = [], trims = [], windows = [], roofs = [], colliders = [], parcels = [];
  const palettes = {
    beach: [0xf0b59a,0xe8cfaa,0x9dbbb0,0xd38a83],
    old: [0xe0ad84,0xd68e7f,0xd4c59e,0xbc8c7a],
    downtown: [0x88a4a3,0xc5ada0,0x7f929d,0xd1b69b],
    dock: [0xb69a88,0x8c9a9c,0xa4afa5]
  };
  const accents = { beach: 0xe49b83, old: 0xe6ba79, downtown: 0x78c5bd, dock: 0xc9956d };
  for (let ix = 0; ix < WORLD.blocks; ix++) for (let iz = 0; iz < WORLD.blocks; iz++) {
    const x = roadCenter(ix) + 25, z = roadCenter(iz) + 25;
    const district = districtAt(x, z);
    const park = (ix === 5 && iz === 5) || (ix === 2 && iz === 7);
    const yard = CARGO_YARDS.some(parcel => parcel.x === x && parcel.z === z);
    const diagonal = crossesDiagonal(x, z, 34, 34);
    const blockWidth = district.type === 'old' ? 14 : district.type === 'dock' ? 32 : 34;
    const blockDepth = district.type === 'old' ? 32 : district.type === 'dock' ? 28 : 34;
    const landmark = (x === 31 && z === 31) || (x === -219 && z === 81)
      || (x === 181 && z === 31) || (x === 81 && z === -119);
    parcels.push({ x, z, district: district.type, park, yard, diagonal, blockWidth, blockDepth });
    if (yard || landmark) continue;
    if (park) {
      walls.push({x,y:.16,z,w:33,h:.2,d:33,color:0x7a9576});
      trims.push({x,y:.29,z,w:3,h:.1,d:32,color:0xc7b99d});
      trims.push({x,y:.29,z,w:32,h:.1,d:3,color:0xc7b99d});
      continue;
    }
    const count = district.type === 'dock' ? 1 : district.type === 'old' ? 4
      : district.type === 'downtown' ? 2 : 3;
    for (let lot = 0; lot < count; lot++) {
      let bx = x + (lot === 0 ? -9 : 9), bz = z + (lot === 2 ? 10 : -7);
      let w = lot === 2 ? 30 : random.range(12, 16);
      let d = lot === 2 ? 13 : random.range(17, 21);
      if (district.type === 'old') {
        bx = x + (lot % 2 ? 10 : -10);
        bz = z + (lot < 2 ? -10 : 10);
        w = random.range(11, 14);
        d = random.range(11, 14);
      } else if (district.type === 'dock') {
        bx = x;
        bz = z;
        w = 32;
        d = 28;
      }
      const h = district.type === 'downtown' ? random.range(22, 72)
        : district.type === 'beach' ? random.range(6, 18)
        : district.type === 'old' ? random.range(5, 13) : random.range(6, 10);
      const color = random.pick(palettes[district.type]);
      if (crossesDiagonal(bx, bz, w, d, 2)) continue;
      walls.push({ x:bx,y:h/2+.25,z:bz,w,h,d,color });
      roofs.push({ x:bx,y:h+.45,z:bz,w:w+.5,h:.35,d:d+.5,color:0xe0ceae });
      trims.push({ x:bx,y:.65,z:bz,w:w+.35,h:.6,d:d+.35,color:0x9b8d81 });
      colliders.push({ minX:bx-w/2, maxX:bx+w/2, minZ:bz-d/2,maxZ:bz+d/2,height:h });
      for (let floor = 2.2; floor < h - .4; floor += 3.5) {
        for (let wx = -w/2+1.8; wx < w/2-.7; wx += 3) {
          const lit = random.next() > .35;
          const tint = lit ? random.pick([0xffd58b,0xf2be7e,0x86c8bd]) : 0x526875;
          windows.push({x:bx+wx,y:floor,z:bz-d/2-.025,w:1.35,h:1.65,d:.06,color:tint});
          windows.push({x:bx+wx,y:floor,z:bz+d/2+.025,w:1.35,h:1.65,d:.06,color:tint});
        }
        for (let wz = -d/2+2; wz < d/2-1; wz += 3) {
          windows.push({x:bx-w/2-.025,y:floor,z:bz+wz,w:.06,h:1.65,d:1.3,color:random.next()>.4?0xffd390:0x526875});
          windows.push({x:bx+w/2+.025,y:floor,z:bz+wz,w:.06,h:1.65,d:1.3,color:random.next()>.4?0xe9bb86:0x526875});
        }
      }
      if (h > 30) {
        roofs.push({x:bx,y:h+1.3,z:bz,w:w*.6,h:1.3,d:d*.6,color:0x7f8990});
        trims.push({x:bx,y:h*.5,z:bz-d/2-.07,w:.16,h:h*.9,d:.12,color:0xd9c4a4});
      }
      trims.push({
        x: bx,
        y: district.type === 'dock' ? 1.4 : 2.7,
        z: bz - d / 2 - .9,
        w: Math.max(3, w - .5),
        h: district.type === 'downtown' ? .42 : .22,
        d: 2,
        color: accents[district.type]
      });
    }
  }
  createBatch(scene, boxGeometry, material(0xffffff), walls);
  createBatch(scene, boxGeometry, material(0xffffff), trims);
  createBatch(scene, boxGeometry, material(0xffffff), roofs);
  createBatch(scene, boxGeometry, new THREE.MeshBasicMaterial({color:0xffffff}), windows, false);
  // Street-facing brands belong to the island, not an external asset library.
  sign(scene,'SUNROOM',-65,5.1,-281.7,12,2.2,Math.PI,
    {background:'#345b5d',color:'#ffe2aa',subtitle:'SOUND FOR THE LONG WAY HOME'});
  sign(scene,'PALOMA',-15,8.2,-279.8,13,3.4,Math.PI,
    {background:'#cc716c',color:'#ffedc8',subtitle:'HOTEL · ROOFTOP · SOLMAR'});
  sign(scene,'SOLAR CLUB',35,6.8,-279,15,3,Math.PI,
    {background:'#30364a',color:'#7bf0cb',subtitle:'UNTIL THE MORNING FINDS US'});
  sign(scene,'AFTERHOURS',-2,7,-29.7,9,1.8,Math.PI,
    {background:'#383047',color:'#ff9ba1',subtitle:'THE CITY NEVER TELLS'});
  for(const x of [-6,2])box(scene,x,3.5,-29.5,.2,7,.22,0x414353);
  sign(scene,'ORO FREIGHT',185,8,121,13,2.6,Math.PI,
    {background:'#454649',color:'#ffd481',subtitle:'YOUR CARGO. OUR SILENCE.'});
  glow(scene,0xff717f,-4,8,-32,11,.32);
  glow(scene,0x50eac0,35,7,-281,14,.25);
  return { colliders, parcels };
}
