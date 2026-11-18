import * as THREE from 'three';
import { WORLD, PALETTE } from '../config.js';
import { createRandom } from './random.js';
import { BOUNDS, ROAD_STEP, roadCenter, districtAt } from './layout.js';
import { box, boxGeometry, createBatch, material, sign, glow } from './geometry.js';
import { buildBuildings } from './buildings.js';
import { buildCoast, buildPalms } from './coast.js';

export function createCity(scene, seed) {
  const random = createRandom(seed);
  const coast = buildCoast(scene, random);
  const streets = [], markings = [], sidewalks = [], poles = [], lights = [], palms = [], signals = [];
  box(scene,0,-.18,0,618,.3,618,PALETTE.asphalt);
  for (let index = 0; index <= WORLD.blocks; index++) {
    const value = roadCenter(index);
    streets.push({x:value,y:.004,z:6,w:12,h:.02,d:612,color:PALETTE.road});
    streets.push({x:6,y:.004,z:value,w:612,h:.02,d:12,color:PALETTE.road});
    for (let along = -BOUNDS; along <= BOUNDS; along += 6) {
      const nearCross = Math.abs((along + BOUNDS + ROAD_STEP / 2) % ROAD_STEP - ROAD_STEP / 2) < 9;
      if (!nearCross) {
        markings.push({x:value,y:.025,z:along,w:.12,h:.01,d:2.5,color:0xdbbd80});
        markings.push({x:along,y:.025,z:value,w:2.5,h:.01,d:.12,color:0xdbbd80});
      }
    }
    for (let other = 0; other < WORLD.blocks; other++) {
      const middle = roadCenter(other)+25;
      sidewalks.push({x:value-7.4,y:.1,z:middle,w:2.6,h:.2,d:38,color:PALETTE.pavement});
      sidewalks.push({x:value+7.4,y:.1,z:middle,w:2.6,h:.2,d:38,color:PALETTE.pavement});
      sidewalks.push({x:middle,y:.1,z:value-7.4,w:38,h:.2,d:2.6,color:PALETTE.pavement});
      sidewalks.push({x:middle,y:.1,z:value+7.4,w:38,h:.2,d:2.6,color:PALETTE.pavement});
      const lx = value+7.7, lz = middle+12;
      poles.push({x:lx,y:2.8,z:lz,w:.14,h:5.4,d:.14,color:0x45535c});
      poles.push({x:lx-.8,y:5.5,z:lz,w:1.7,h:.12,d:.12,color:0x45535c});
      lights.push({x:lx-1.5,y:5.45,z:lz,w:.6,h:.1,d:.5,color:0xffdf9b});
      if (index % 2 === 0 && other % 2 === 0) glow(scene,0xffc881,lx-1.5,5.5,lz,2,.22);
      if (index < 8 && other < 8 && (index + other) % 2 === 0) palms.push({x:value-8.2,z:middle});
    }
  }
  for (let ix = 0; ix <= WORLD.blocks; ix++) for (let iz = 0; iz <= WORLD.blocks; iz++) {
    const x = roadCenter(ix), z = roadCenter(iz);
    for (let stripe=-4; stripe<=4; stripe+=1.5) {
      markings.push({x:x+stripe,y:.033,z:z-8,w:.7,h:.01,d:2,color:0xd8ccad});
      markings.push({x:x-8,y:.033,z:z+stripe,w:2,h:.01,d:.7,color:0xd8ccad});
    }
    if (ix % 2 === 0 && iz % 2 === 0) {
      poles.push({x:x+6.3,y:2.3,z:z+6.3,w:.12,h:4.5,d:.12,color:0x414b55});
      poles.push({x:x+5.3,y:4.5,z:z+6.3,w:2.1,h:.1,d:.1,color:0x414b55});
      signals.push({x:x+4.5,y:4.3,z:z+6.3,w:.35,h:.7,d:.35,color:0x2c3443});
      lights.push({x:x+4.5,y:4.45,z:z+6.1,w:.16,h:.16,d:.06,color:0xffae6e});
    }
  }
  // Continuous beachfront boulevard: water on one side, hotels on the other.
  box(scene,0,.01,-294,612,.02,12,PALETTE.road);
  box(scene,0,.14,-303,620,.28,6,0xcab59b);
  box(scene,0,.35,-307,620,.7,.4,0xe0cbaa);
  for (let x=-292;x<305;x+=13) {
    palms.push({x,z:-303,h:10+(x%3)*.35});
    if (x%2) palms.push({x:x+3,z:-283,h:8.5});
    markings.push({x,y:.035,z:-294,w:5,h:.01,d:.14,color:0xf4ca87});
  }
  createBatch(scene,boxGeometry,material(0xffffff),streets,false);
  createBatch(scene,boxGeometry,material(0xffffff),sidewalks);
  createBatch(scene,boxGeometry,material(0xffffff),markings,false);
  createBatch(scene,boxGeometry,material(0xffffff),poles);
  createBatch(scene,boxGeometry,new THREE.MeshBasicMaterial({color:0xffffff}),lights,false);
  createBatch(scene,boxGeometry,material(0xffffff),signals);
  const buildings = buildBuildings(scene,random);
  for (const park of buildings.parcels.filter(p=>p.park)) for (let tree=0;tree<8;tree++) palms.push({x:park.x+random.range(-13,13),z:park.z+random.range(-13,13),h:random.range(6,9)});
  buildPalms(scene,palms,random);
  const containers=[];
  for(let i=0;i<28;i++) containers.push({x:170+(i%7)*7,y:1.5+Math.floor(i/21)*3,z:205+Math.floor(i/7)%3*13,w:6,h:3,d:11,color:random.pick([0xa25756,0x427b79,0xa08c55])});
  createBatch(scene,boxGeometry,material(0xffffff),containers);
  for (const c of containers) buildings.colliders.push({minX:c.x-3,maxX:c.x+3,minZ:c.z-5.5,maxZ:c.z+5.5,height:3});
  for (let x=180;x<270;x+=40) {
    box(scene,x,10,290,1,20,1,0xd09b66);
    box(scene,x+10,19.5,290,23,.7,.7,0xd09b66);
    box(scene,x+20,14,290,.12,11,.12,0x6d7779);
  }
  sign(scene,'SOLMAR',-110,14,-281.5,18,5,Math.PI,{background:'#425d63',color:'#ffe1a6',subtitle:'THE COAST IS CLEAR'});
  return { ...buildings, water:coast.water, seed, districtAt, time:0 };
}
