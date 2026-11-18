// Build, drive and collide vehicle models in the city.
import * as THREE from 'three';
import { CARS } from './config.js';
import { box, material, glow, mergeBodyParts } from './world/geometry.js';
import { moveWithCollisions } from './collision.js';
import { surfaceHeight } from './world/layout.js';

const wheelGeometry=new THREE.CylinderGeometry(.36,.36,.24,12);wheelGeometry.rotateZ(Math.PI/2);
const hubGeometry=new THREE.CylinderGeometry(.2,.2,.252,8);hubGeometry.rotateZ(Math.PI/2);

// Cross-sections run from the tail to the nose. The hood and shoulders taper at both ends.
function shell(sections) {
  const points=[],faces=[];
  for(const [z,width,bottom,top] of sections) {
    points.push(-width,bottom,z, width,bottom,z, width*.9,top,z, -width*.9,top,z);
  }
  for(let base=0;base<points.length/3-4;base+=4) {
    for(let side=0;side<4;side++) {
      const a=base+side,b=base+(side+1)%4;
      faces.push(a,b,a+4,b,b+4,a+4);
    }
  }
  const end=points.length/3-4;
  faces.push(0,2,1,0,3,2,end,end+1,end+2,end,end+2,end+3);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geometry.setIndex(faces);
  const flat=geometry.toNonIndexed();flat.computeVertexNormals();
  return flat;
}
const sprintBody=shell([[-2.18,.83,.43,.83],[-1.59,1,.35,.98],[.79,.97,.36,.94],[1.56,.99,.38,.86],[2.18,.81,.44,.71]]);
const sprintCabin=shell([[-1.4,.78,.86,.93],[-.66,.7,.93,1.49],[.34,.7,.93,1.46],[1.02,.79,.89,.96]]);

export function createVehicle(scene,type=0,color) {
  const spec=type===4
    ?{name:'VESPER / SPRINT ELITE',color:0x81dbc2,top:1.42,push:16,steer:2.1}
    :CARS[Math.min(type, CARS.length - 1)];
  const model=new THREE.Group();scene.add(model);
  const paint=color??spec.color, van=type===3, sports=type===0||type===4;
  box(model,0,.37,0,1.68,.17,4.06,0x222b38);
  const glass={roughness:.17,metalness:.5};
  if(sports) {
    const panels = [[sprintBody,material(paint,{roughness:.32,metalness:.38})],
      [sprintCabin,material(0x283f56,glass)]];
    for(const [geometry,mat] of panels) {
      const part=new THREE.Mesh(geometry,mat);
      part.castShadow=part.receiveShadow=true;
      model.add(part);
    }
    const roof=box(model,0,1.485,-.16,1.28,.055,1.02,paint);
    roof.rotation.x=.03;
    box(model,0,.56,-2.19,1.52,.21,.05,0x2a2933);
  } else {
    box(model,0,.64,0,1.92,.59,4.35,paint,{roughness:.32,metalness:.38});
    box(model,0,.95,.9,1.82,.12,2,paint);
    box(model,0,van?1.35:1.18,van?-.25:-.23,van?1.8:1.58,van?1.35:.63,van?3.1:1.94,paint);
    box(model,0,van?1.48:1.22,van?1.33:.76,van?1.6:1.48,van?.7:.47,.06,0x344b60,glass);
    box(model,0,van?1.56:1.21,van?-1.82:-1.23,1.46,.43,.05,0x344b60,glass);
  }
  for(const side of [-1,1]) {
    if(!sports)box(model,side*(van ? .913 : .807),van ? 1.48 : 1.22,van ? .65 : -.1,
      .035,van ? .65 : .43,van ? 1.08 : 1.65,0x344b60,glass);
    box(model,side*.99,1.05,.5,.2,.13,.35,paint);
    box(model,side*.95,.96,-.4,.04,.045,.29,0xe4d5ba);
    box(model,side*.64,.72,2.19,.42,.18,.04,0xffe6b5,{emissive:0xffd294,emissiveIntensity:1});
    box(model,side*.65,.7,-2.19,.48,.15,.04,0xff5b4e,{emissive:0xff352b,emissiveIntensity:1.7});
    glow(model,0xff4734,side*.65,.7,-2.23,.8,.25);
  }
  box(model,0,.49,2.2,.86,.13,.06,0x29333d);
  box(model,0,.48,-2.22,.55,.12,.04,0xf1d8a9);
  if(sports) {box(model,0,1.04,-1.79,2.02,.1,.35,0x342f3c);box(model,0,.97,-1.79,.17,.3,.15,0x342f3c);}
  if(type===2) {box(model,0,1.66,-.3,.69,.21,.35,0xffd56d,{emissive:0xffcc66,emissiveIntensity:.4});}
  mergeBodyParts(model);
  const beamGeometry = new THREE.PlaneGeometry(2.6, 13);
  beamGeometry.rotateX(-Math.PI / 2);
  const beamMaterial = new THREE.MeshBasicMaterial({ color: 0xffe6b1,
    transparent: true, opacity: .09, depthWrite: false, blending: THREE.AdditiveBlending });
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(beamGeometry, beamMaterial);
    beam.position.set(side * .65, .045, 8.4);
    model.add(beam);
  }
  const wheels=[],steeringPivots=[];
  for(const side of [-1,1]) for(const axle of [-1.42,1.42]) {
    const pivot=new THREE.Group();pivot.position.set(side*.94,.4,axle);model.add(pivot);
    const tyre=new THREE.Mesh(wheelGeometry,material(0x222734));pivot.add(tyre);tyre.castShadow=true;
    const hub=new THREE.Mesh(hubGeometry,material(0xb7b3a5,{metalness:.7}));tyre.add(hub);
    wheels.push(tyre);if(axle>0) steeringPivots.push(pivot);
  }
  const car={model,type,spec,position:model.position,heading:0,speed:0,velocity:new THREE.Vector2(),
    steer:0,drifting:false,occupied:false,wheels,steeringPivots,crash:0,owner:'parked'};
  return car;
}
export function poseVehicle(car) {
  car.position.y = surfaceHeight(car.position.x, car.position.z);
  car.model.rotation.y=car.heading;
  car.model.rotation.z=-car.steer*Math.min(Math.abs(car.speed)/30,1)*.035;
  car.steeringPivots.forEach(pivot=>pivot.rotation.y=car.steer*.42);
}
export function updateVehicle(car,input,dt,city) {
  const throttle=input.axis('KeyS','KeyW','ArrowDown','ArrowUp');
  const steering=input.axis('KeyD','KeyA','ArrowRight','ArrowLeft');
  const handbrake=input.held('Space');
  car.steer=THREE.MathUtils.damp(car.steer,steering,7,dt);
  const braking=throttle!==0&&Math.sign(throttle)!==Math.sign(car.speed)&&Math.abs(car.speed)>1;
  car.speed+=throttle*(braking?24:car.spec.push)*dt;
  car.speed*=Math.exp(-(throttle===0? .6:.12)*dt);
  if(handbrake)car.speed*=Math.exp(-1.2*dt);
  car.speed=THREE.MathUtils.clamp(car.speed,-10,38*car.spec.top);
  const grip=handbrake?2.2:9;
  car.heading+=car.steer*car.spec.steer*dt*(car.speed/(Math.abs(car.speed)+7));
  const vx=Math.sin(car.heading)*car.speed,vz=Math.cos(car.heading)*car.speed;
  car.velocity.x=THREE.MathUtils.damp(car.velocity.x,vx,grip,dt);
  car.velocity.y=THREE.MathUtils.damp(car.velocity.y,vz,grip,dt);
  car.drifting=handbrake&&Math.abs(car.speed)>7;
  const hit=moveWithCollisions(car.position,car.velocity.x*dt,car.velocity.y*dt,1.55,city.colliders);
  car.crash=Math.max(0,car.crash-dt*3);
  if(hit){car.crash=Math.min(Math.abs(car.speed)/17,1);car.speed*=-.15;car.velocity.multiplyScalar(-.12);}
  car.wheels.forEach(wheel=>wheel.rotation.x+=car.speed*dt/.36);
  poseVehicle(car);
}
export function nearestVehicle(position,cars,maxDistance=5) {
  let nearest=null,distance=maxDistance;
  for(const car of cars){
    const d=car.position.distanceTo(position);
    if(car.model.visible&&!car.occupied&&d<distance){distance=d;nearest=car;}
  }
  return nearest;
}
export function collideVehicles(playerCar,cars,dt,colliders) {
  for(const other of cars){
    if(other===playerCar)continue;
    const dx=playerCar.position.x-other.position.x,dz=playerCar.position.z-other.position.z,d=Math.hypot(dx,dz);
    if(d>0&&d<3.1){
      const separation=(3.1-d)*.5/d;
      moveWithCollisions(playerCar.position,dx*separation,dz*separation,1.55,colliders);
      playerCar.crash=Math.min(1,Math.abs(playerCar.speed-other.speed)/20);
      playerCar.speed*=Math.exp(-8*dt);
      other.speed*=Math.exp(-8*dt);
    }
  }
}
