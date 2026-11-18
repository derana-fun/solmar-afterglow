// Blend sunset into night while tracking local shadow lighting.
import * as THREE from 'three';
import { glow } from './world/geometry.js';

export function createLighting(scene, renderer) {
  scene.fog = new THREE.FogExp2(0xcaa1a0,.0033);
  const ambient = new THREE.HemisphereLight(0xc5c3eb,0xb18472,2.1);
  scene.add(ambient);
  const sun = new THREE.DirectionalLight(0xffd194,3.5);
  sun.position.set(180,33,-18);
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  Object.assign(sun.shadow.camera,{left:-100,right:100,top:100,bottom:-100,near:1,far:600});
  sun.shadow.bias=-.0004;
  sun.shadow.normalBias=.035;
  sun.shadow.radius=3;
  scene.add(sun,sun.target);
  const fill=new THREE.DirectionalLight(0x8ba7e8,.65);fill.position.set(-70,120,100);scene.add(fill);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2300,32,16),new THREE.ShaderMaterial({
    uniforms: { dusk: { value: 0 } },
    side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 direction;void main(){direction=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`precision highp float;varying vec3 direction;uniform float dusk;
      void main(){vec3 d=normalize(direction);float h=max(d.y,0.0);
      vec3 c=mix(vec3(.96,.63,.43),vec3(.40,.31,.55),smoothstep(0.0,.6,h));
      c=mix(c,vec3(.20,.22,.39),smoothstep(.45,1.0,h));
      float halo=pow(max(0.0,dot(d,normalize(vec3(.99,.18,-.10)))),18.0);
      c+=vec3(.28,.12,.035)*halo;
      vec3 night=mix(vec3(.17,.12,.24),vec3(.025,.045,.11),smoothstep(0.0,.55,h));
      gl_FragColor=vec4(mix(c,night,dusk),1.0);}`
  }));scene.add(sky);
  const disc = new THREE.Mesh(new THREE.SphereGeometry(36,32,20),
    new THREE.MeshBasicMaterial({color:0xffe1ad,fog:false,toneMapped:false}));
  scene.add(disc);
  const halo=glow(scene,0xffaa65,0,0,0,310,.3);halo.material.fog=false;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  return {
    sun,sky,
    night(amount) {
      amount = THREE.MathUtils.clamp(amount, 0, 1);
      sky.material.uniforms.dusk.value = amount;
      disc.visible = halo.visible = amount < .65;
      ambient.intensity = 2.1 - amount * 1.32;
      sun.intensity = 3.5 - amount * 3.02;
      scene.fog.color.set(0xcaa1a0).lerp(new THREE.Color(0x453651), amount);
    },
    update(position){
      sun.position.set(position.x+180,33,position.z-18);sun.target.position.set(position.x,0,position.z);
      sky.position.copy(position);
      disc.position.set(position.x+1800,330,position.z-180);
      halo.position.copy(disc.position);
    }
  };
}
