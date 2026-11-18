// Check batched vehicle geometry and raised coastal route surfaces.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === 'three'
      ? new URL('../game/vendor/three.module.min.js', import.meta.url).href : specifier, context);
  }
});
const THREE = await import('three');
const { box, mergeBodyParts } = await import('../game/src/world/geometry.js');
const { surfaceHeight, SCENIC_ROUTES } = await import('../game/src/world/layout.js');
const group = new THREE.Group();
box(group, 2, 1, -3, 2, 2, 4, 0xd96e58);
box(group, -1, 2, 1, 1, 1, 2, 0x6eb8ad);
const expected = new THREE.Box3().setFromObject(group);
const vertices = group.children.reduce((sum, part) => sum + part.geometry.index.count, 0);
mergeBodyParts(group);
assert.equal(group.children.length, 1, 'Opaque body pieces share one draw call');
assert.equal(group.children[0].geometry.attributes.position.count, vertices);
assert(new THREE.Box3().setFromObject(group).equals(expected), 'Baking preserves transformed bounds');
assert.equal(group.children[0].material.vertexColors, true);
assert.equal(SCENIC_ROUTES.length, 2);
assert.equal(surfaceHeight(-320, 106), 7);
assert.equal(surfaceHeight(321, 0), 2);
assert.equal(surfaceHeight(-44, -294), 0);
assert.equal(surfaceHeight(-320, -44), 0);
assert.equal(surfaceHeight(321, 206), 0);
console.log('World surface and geometry batching checks passed.');
