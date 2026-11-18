// Share primitive geometry, instancing, procedural signs and glow sprites.
import * as THREE from 'three';

export const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const materials = new Map();
export function material(color, options = {}) {
  const key = `${color}/${JSON.stringify(options)}`;
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: .73, metalness: .05, ...options }));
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
export function textTexture(text, { color = '#ffda99', background = '#29283e', width = 512, height = 128, font = 'bold 66px Arial', subtitle = '' } = {}) {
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
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: textTexture(text, colors), side: THREE.DoubleSide }));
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
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  sprite.position.set(x, y, z); sprite.scale.set(size, size, 1); parent.add(sprite);
  return sprite;
}
