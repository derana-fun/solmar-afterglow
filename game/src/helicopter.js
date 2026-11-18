// Orbit the pursuit helicopter and its procedural searchlight.
import * as THREE from 'three';
import { box } from './world/geometry.js';

export function createHelicopter(scene) {
  const model = new THREE.Group();
  model.visible = false;
  scene.add(model);
  box(model, 0, 0, 0, 2.8, .82, 1.5, 0x323b4c);
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(.6, 7, 5),
    new THREE.MeshStandardMaterial({ color: 0x83a5a5, roughness: .3, metalness: .3 })
  );
  nose.position.set(0, -.02, 1.15);
  nose.scale.set(1, .7, 1.5);
  model.add(nose);
  box(model, 0, .12, -2.15, .28, .3, 3.5, 0xb7b2a0);
  box(model, 0, .1, -3.82, 1.2, .16, .35, 0xb7b2a0);
  box(model, 0, .59, 0, .16, .12, 9.2, 0xc9c6b8);
  const rotor = new THREE.Group();
  rotor.position.y = .68;
  model.add(rotor);
  const blades = [];
  for (let index = 0; index < 4; index++) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(.2, .04, 5.1),
      new THREE.MeshStandardMaterial({ color: 0x313541, roughness: .6 })
    );
    blade.rotation.y = index * Math.PI / 2;
    rotor.add(blade);
    blades.push(blade);
  }
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(4.8, 24, 16, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe5a2, transparent: true,
      opacity: .18, side: THREE.DoubleSide, depthWrite: false })
  );
  beam.position.y = -13;
  beam.rotation.x = Math.PI;
  beam.visible = false;
  scene.add(beam);
  const spot = new THREE.Mesh(
    new THREE.CircleGeometry(4.7, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe6a4, transparent: true, opacity: .22, depthWrite: false })
  );
  spot.rotation.x = -Math.PI / 2;
  spot.position.y = .035;
  spot.visible = false;
  scene.add(spot);
  let phase = 0;

  return {
    model,
    beam,
    spot,
    update(dt, target, active) {
      phase += dt;
      model.visible = active;
      beam.visible = active;
      spot.visible = active;
      if (!active) return;
      const orbit = phase * .35;
      const x = target.x + Math.cos(orbit) * 30;
      const z = target.z + Math.sin(orbit) * 30;
      model.position.set(x, 29 + Math.sin(phase * 1.3) * 1.2, z);
      model.rotation.y = -orbit + Math.PI / 2;
      rotor.rotation.y = phase * 12;
      beam.position.set(x, 16, z);
      beam.rotation.z = Math.sin(phase * .8) * .11;
      spot.position.set(x + Math.sin(phase * .8) * 3, .04, z);
      spot.material.opacity = .15 + Math.sin(phase * 6) * .05;
    }
  };
}
