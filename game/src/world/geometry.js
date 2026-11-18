// Share primitive geometry, instancing, procedural signs and glow sprites.
import * as THREE from 'three';

export const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const materials = new Map();
export function material(color, options = {}) {
  const key = `${color}/${JSON.stringify(options)}`;
  if (!materials.has(key)) {
    materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: .73, metalness: .05, ...options }));
  }
  return materials.get(key);
}
export function box(parent, x, y, z, width, height, depth, color, options = {}) {
  const mesh = new THREE.Mesh(boxGeometry, material(color, options));
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  mesh.castShadow = height > .2;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export function createBatch(scene, geometry, mat, entries, shadows = true) {
  if (!entries.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, mat, entries.length);
  const transform = new THREE.Object3D();
  const color = new THREE.Color();
  entries.forEach((entry, index) => {
    transform.position.set(entry.x, entry.y, entry.z);
    transform.rotation.set(entry.rx || 0, entry.ry || 0, entry.rz || 0);
    transform.scale.set(entry.w || 1, entry.h || 1, entry.d || 1);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
    if (entry.color !== undefined) mesh.setColorAt(index, color.set(entry.color));
  });
  mesh.castShadow = shadows;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}
// Bake opaque vehicle body parts together; moving wheels remain separate.
export function mergeBodyParts(parent) {
  parent.updateMatrixWorld(true);
  const parts = parent.children.filter(child => child.isMesh && !child.material.map && !child.material.transparent);
  const groups = new Map();
  for (const part of parts) {
    const mat = part.material;
    const key = [mat.roughness, mat.metalness, mat.emissive.getHex(), mat.emissiveIntensity].join('/');
    if (!groups.has(key)) groups.set(key, { material: mat, positions: [], normals: [], colors: [] });
    const group = groups.get(key);
    const geometry = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry.clone();
    geometry.applyMatrix4(part.matrix);
    const position = geometry.attributes.position, normal = geometry.attributes.normal;
    for (let index = 0; index < position.count; index++) {
      group.positions.push(position.getX(index), position.getY(index), position.getZ(index));
      group.normals.push(normal.getX(index), normal.getY(index), normal.getZ(index));
      group.colors.push(mat.color.r, mat.color.g, mat.color.b);
    }
    geometry.dispose();parent.remove(part);
  }
  for (const group of groups.values()) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(group.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(group.normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(group.colors, 3));
    const mat = group.material.clone();mat.color.set(0xffffff);mat.vertexColors = true;
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.castShadow = mesh.receiveShadow = true;parent.add(mesh);
  }
}
export function textTexture(text, {
  color = '#ffda99', background = '#29283e', width = 512, height = 128,
  font = 'bold 66px Arial', subtitle = ''
} = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background; ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.strokeRect(8, 8, width - 16, height - 16);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.font = font;
  ctx.fillText(text, width / 2, height * (subtitle ? .4 : .52), width - 36);
  if (subtitle) { ctx.font = 'bold 17px Arial'; ctx.fillText(subtitle, width / 2, height * .79, width - 36); }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
export function sign(parent, text, x, y, z, width, height, rotation = 0, colors = {}) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: textTexture(text, colors), side: THREE.DoubleSide }));
  mesh.position.set(x, y, z); mesh.rotation.y = rotation; parent.add(mesh);
  return mesh;
}
let glowTexture;
export function glow(parent, color, x, y, z, size = 3, opacity = .5) {
  if (!glowTexture) {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, '#ffffff'); gradient.addColorStop(.15, '#ffffff88'); gradient.addColorStop(1, '#ffffff00');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, 64, 64);
    glowTexture = new THREE.CanvasTexture(canvas);
  }
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color,
    transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  sprite.position.set(x, y, z); sprite.scale.set(size, size, 1); parent.add(sprite);
  return sprite;
}
