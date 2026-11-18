// Project active world objectives into visible rings and distance labels.
import * as THREE from 'three';

export function createMarkers(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, .09, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xffd386, transparent: true, opacity: .92 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = .12;
  group.add(ring);
  const core = new THREE.Mesh(
    new THREE.ConeGeometry(.45, 1.45, 6),
    new THREE.MeshBasicMaterial({ color: 0xff876f, transparent: true, opacity: .72 })
  );
  core.position.y = 1.1;
  group.add(core);
  const label = document.createElement('div');
  label.className = 'world-marker-label';
  label.hidden = true;
  document.body.append(label);
  let active = false;
  let time = 0;
  let camera = null;

  function set(point, text, nextCamera = camera) {
    if (!point) {
      active = false;
      group.visible = false;
      label.hidden = true;
      return;
    }
    active = true;
    camera = nextCamera;
    group.position.set(point[0], .05, point[1]);
    group.visible = true;
    label.textContent = text || 'OBJECTIVE';
    label.hidden = !camera;
  }

  function update(dt, position, nextCamera = camera) {
    if (!active) return;
    camera = nextCamera;
    time += dt;
    group.position.y = .05 + Math.sin(time * 2.6) * .12;
    group.rotation.y = time * .45;
    if (!camera || !position) return;
    const projected = group.position.clone().project(camera);
    const visible = projected.z > -1 && projected.z < 1;
    label.hidden = !visible;
    if (visible) {
      label.style.left = `${(projected.x * .5 + .5) * innerWidth}px`;
      label.style.top = `${(-projected.y * .5 + .5) * innerHeight - 25}px`;
      label.dataset.distance = `${Math.round(Math.hypot(
        position.x - group.position.x, position.z - group.position.z
      ))} M`;
    }
  }

  return { set, update, group, label };
}
