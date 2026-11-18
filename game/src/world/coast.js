// Build procedural sea, shoreline, beach furniture, pier and palms.
import * as THREE from 'three';
import { PALETTE } from '../config.js';
import { box, boxGeometry, createBatch, material } from './geometry.js';
import { COAST } from './layout.js';

export function buildCoast(scene, random) {
  const outline=new THREE.Shape(COAST.map(([x,z])=>new THREE.Vector2(x,-z)));
  const sand=new THREE.Mesh(new THREE.ShapeGeometry(outline),material(PALETTE.sand));
  sand.rotation.x=-Math.PI/2;
  sand.position.y=-.12;
  sand.receiveShadow=true;
  scene.add(sand);
  box(scene, 0, -.05, -315, 624, .12, 28, PALETTE.sand);
  const waterGeometry = new THREE.PlaneGeometry(5000, 5000, 1, 1);
  const water = new THREE.Mesh(waterGeometry, new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.0)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.0);}`,
    fragmentShader: `precision highp float;varying vec3 world;uniform float time;
      void main(){float wave=sin(world.x*.55+world.z*.22+time*.8)*sin(world.z*.7-time*.5);
      float glint=pow(max(0.0,sin(world.x*.13+world.z*.12+time*.3)),30.0);
      vec3 col=mix(vec3(.105,.35,.40),vec3(.23,.57,.57),.6+wave*.15);
      float band=exp(-pow((world.x+140.0+world.z*.18)/155.0,2.0));
      col+=vec3(.66,.31,.19)*glint*band*.7;gl_FragColor=vec4(col,1.0);}`,
    side: THREE.DoubleSide
  }));
  water.rotation.x = -Math.PI / 2; water.position.y = -1.02; scene.add(water);
  const foam = [];
  for (let i = 0; i < 170; i++) foam.push({ x: random.range(-410, 410), y: -.9,
    z: random.range(-351, -337), w: random.range(2, 9), h: .03, d: .18, color: 0x9cc2b1 });
  createBatch(scene, boxGeometry, material(0xffffff), foam, false);
  const umbrellas = [], poles = [], chairs = [];
  for (let x = -270; x < 280; x += 17) {
    const z = -317 - random.range(0, 8);
    const color = random.pick([0xeb8972, 0xe5c286, 0x68b5a7, 0xf4d9af]);
    umbrellas.push({ x, y: 2.45, z, w: 3.4, h: .8, d: 3.4, color });
    poles.push({ x, y: 1.2, z, w: .11, h: 2.5, d: .11, color: 0xdac69b });
    chairs.push({ x: x + 2.5, y: .23, z, w: 1.1, h: .25, d: 2.2, color: 0xffe9c3 });
  }
  createBatch(scene, new THREE.ConeGeometry(1, 1, 8), material(0xffffff), umbrellas);
  createBatch(scene, boxGeometry, material(0xffffff), poles);
  createBatch(scene, boxGeometry, material(0xffffff), chairs);
  const pier = box(scene, 188, -.05, -362, 10, 1.2, 67, 0x8d796e);
  for (let x = 183; x <= 193; x += 10) {
    for (let z = -335; z >= -393; z -= 12) box(scene, x, -2.5, z, .6, 6, .6, 0x6a6662);
  }
  for (let z = -334; z > -395; z -= 3) box(scene, 188, .6, z, 10, .06, .14, 0xb4a18d);
  return { water, pier };
}

export function buildPalms(scene, locations, random) {
  const trunks = [], leaves = [];
  for (const location of locations) {
    const height = location.h || random.range(7.4, 11.3);
    const lean = random.range(-.13, .13);
    trunks.push({ x: location.x, y: height / 2, z: location.z, w: .35, h: height, d: .35, rz: lean, color: 0x9b7960 });
    const topX = location.x - Math.sin(lean) * height / 2;
    for (let leaf = 0; leaf < 7; leaf++) {
      const angle = leaf / 7 * Math.PI * 2 + random.range(-.15, .15);
      leaves.push({ x: topX + Math.sin(angle) * 1.45, y: height - .15,
        z: location.z + Math.cos(angle) * 1.45, w: .95, h: 1, d: 3.3, ry: angle, rx: .2,
        color: random.pick([0x467c61, 0x628b5d, 0x77985f]) });
    }
  }
  createBatch(scene, new THREE.CylinderGeometry(.8, 1, 1, 7), material(0xffffff), trunks);
  const leafGeometry = new THREE.BufferGeometry();
  leafGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
    0,.35,-.8, -.6,.1,.25, 0,-.3,1, 0,.35,-.8, 0,-.3,1, .6,.1,.25,
    -.6,.1,.25, 0,.35,.2, 0,-.3,1, 0,.35,.2, .6,.1,.25, 0,-.3,1
  ], 3));
  leafGeometry.computeVertexNormals();
  createBatch(scene, leafGeometry, material(0xffffff, { side: THREE.DoubleSide }), leaves);
}
