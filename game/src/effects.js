// Reuse one particle pool for drifting tyres, collisions and bullet impacts.
import * as THREE from 'three';

export function createEffects(scene) {
  const count = 144;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const opacity = new Float32Array(count);
  const particles = Array.from({ length: count }, () => ({ life: 0, duration: 1, vx: 0, vy: 0, vz: 0 }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('alpha', new THREE.BufferAttribute(opacity, 1));
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, vertexColors: true,
    vertexShader: `attribute float size; attribute float alpha;
      varying vec3 tint; varying float fade;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.0);tint=color;fade=alpha;
      gl_PointSize=clamp(size*500.0/max(1.0,-p.z),1.0,95.0);gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec3 tint; varying float fade;
      void main(){float r=length(gl_PointCoord-.5)*2.0;
      gl_FragColor=vec4(tint,fade*(1.0-smoothstep(.15,1.0,r)));}`
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  let cursor = 0, clock = 0, smokeAge = 0, impactAge = 0;

  function emit(x, y, z, spark) {
    const index = cursor++ % count, offset = index * 3;
    const particle = particles[index];
    const angle = cursor * 2.39996;
    particle.life = particle.duration = spark ? .22 + (cursor % 4) * .05 : .8;
    particle.vx = Math.sin(angle) * (spark ? 5 : .7);
    particle.vz = Math.cos(angle) * (spark ? 5 : .7);
    particle.vy = spark ? 1.8 + cursor % 3 : .9;
    positions.set([x, y, z], offset);
    colors.set(spark ? [1, .58, .16] : [.64, .66, .69], offset);
    sizes[index] = spark ? .13 : .7;
  }

  function burst(point, amount = 12) {
    for (let index = 0; index < amount; index++) emit(point.x, point.y, point.z, true);
  }

  function update(dt, car) {
    clock += dt;smokeAge += dt;impactAge = Math.max(0, impactAge - dt);
    if (car?.drifting && smokeAge > .045) {
      smokeAge = 0;
      for (const side of [-1, 1]) {
        emit(car.position.x - Math.sin(car.heading) * 1.4 + Math.cos(car.heading) * side,
          car.position.y + .35,
          car.position.z - Math.cos(car.heading) * 1.4 - Math.sin(car.heading) * side, false);
      }
    }
    if (car?.crash > .2 && impactAge === 0) {
      burst({ x: car.position.x + Math.sin(car.heading) * 2,
        y: car.position.y + .7, z: car.position.z + Math.cos(car.heading) * 2 });
      impactAge = .3;
    }
    for (let index = 0; index < count; index++) {
      const particle = particles[index], offset = index * 3;
      particle.life = Math.max(0, particle.life - dt);
      opacity[index] = particle.life / particle.duration * .75;
      if (!particle.life) continue;
      positions[offset] += particle.vx * dt;
      positions[offset + 1] += particle.vy * dt;
      positions[offset + 2] += particle.vz * dt;
      if (sizes[index] > .2) sizes[index] += dt * .9;
      else particle.vy -= dt * 9;
    }
    for (const name of ['position', 'size', 'alpha', 'color']) geometry.attributes[name].needsUpdate = true;
  }
  return { update, burst };
}
