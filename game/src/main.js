import * as THREE from 'three';
import { WORLD,SHOT_NAMES } from './config.js';
import { createCity } from './world/city.js';
import { createLighting } from './lighting.js';
import { createPlayer,updatePlayer,interactVehicle } from './player.js';
import { createTraffic } from './traffic.js';
import { createPedestrians } from './pedestrians.js';
import { updateVehicle,collideVehicles,poseVehicle } from './vehicles.js';
import { createCamera } from './camera.js';
import { createInput } from './input.js';
import { createHUD } from './hud.js';
import { createMinimap } from './minimap.js';
import { createAudio } from './audio.js';
import { readSave,writeSave,applySave } from './save.js';
import { stageShot } from './shots.js';
import { isBlocked } from './collision.js';

const params=new URLSearchParams(location.search);
const shot=SHOT_NAMES.includes(params.get('shot'))?params.get('shot'):null;
const saved=readSave();
const requestedSeed=Number(params.get('seed'));
const seed=params.has('seed')&&Number.isFinite(requestedSeed)?requestedSeed>>>0:saved?.seed??WORLD.seed;
const canvas=document.getElementById('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight);
const scene=new THREE.Scene();
const lighting=createLighting(scene,renderer);
const city=createCity(scene,seed);
const traffic=createTraffic(scene,seed);
const pedestrians=createPedestrians(scene,seed);
const player=createPlayer(scene);
const cameraRig=createCamera(canvas);
const input=createInput();
const hud=createHUD();
const minimap=createMinimap(city);
const audio=createAudio();
let screen='title',previousScreen='play',accumulator=0,last=performance.now(),saveTimer=0,uiTimer=0;
const game={scene,renderer,city,traffic,pedestrians,player,cameraRig,hud,minimap,lighting};
const continueButton=document.getElementById('continue');
continueButton.disabled=!!shot||saved?.seed!==seed;
if(!shot&&saved&&saved.seed!==seed)continueButton.title='Open without a seed override to continue your saved evening.';

function setScreen(next) {
  screen=next;hud.show(screen);input.clear();audio.mute(screen!=='play');
  if(next==='play'&&document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
  if(next==='map')minimap.drawFull(player,traffic.cars);
}
function saveGame() {
  const ok=writeSave(player,seed);
  document.getElementById('save-status').textContent=ok?'Evening saved on this browser.':'Browser storage unavailable. This evening cannot be saved.';
  if(ok)continueButton.disabled=false;
  return ok;
}
function begin(restore=false) {
  if(player.car){player.car.occupied=false;player.car=null;}
  player.model.visible=true;player.cash=2450;player.position.set(-45,.03,-301);player.heading=0;
  if(restore){const data=readSave();if(data?.seed===seed)applySave(data,player,traffic.cars,city);}
  if(!player.car&&isBlocked(player.position.x,player.position.z,.35,city.colliders))player.position.set(-45,.03,-301);
  if(player.car)poseVehicle(player.car);
  cameraRig.reset(player);cameraRig.update(player,1/60,city,true);audio.start();setScreen('play');hud.toast('Solmar is yours. Press F near a car.');
}
document.getElementById('new-game').addEventListener('click',()=>begin());
continueButton.addEventListener('click',()=>begin(true));
document.getElementById('resume').addEventListener('click',()=>setScreen('play'));
document.getElementById('save-game').addEventListener('click',()=>{saveGame();});
document.getElementById('back-title').addEventListener('click',()=>{saveGame();setScreen('title');});
addEventListener('resize',()=>{
  renderer.setSize(innerWidth,innerHeight);
  cameraRig.camera.aspect=innerWidth/innerHeight;
  cameraRig.camera.updateProjectionMatrix();
  if(shot&&window.__shotReady)render();
});
addEventListener('blur',()=>{if(!shot&&screen==='play'){saveGame();setScreen('paused');}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!shot&&screen==='play'){saveGame();setScreen('paused');}});
addEventListener('pagehide',()=>{if(!shot&&screen!=='title')saveGame();});

function handleActions() {
  if(input.take('Escape')||input.take('KeyP')){
    if(screen==='map')setScreen(previousScreen);
    else if(screen==='play'){saveGame();setScreen('paused');}
    else if(screen==='paused')setScreen('play');
  }
  if(input.take('Enter')){if(screen==='title')begin();else if(screen==='paused')setScreen('play');}
  if(input.take('KeyM')){
    if(screen==='map')setScreen(previousScreen);
    else if(screen==='play'||screen==='paused'){previousScreen=screen;setScreen('map');}
  }
  if(input.take('KeyF')&&screen==='play')hud.toast(interactVehicle(player,traffic.cars,city));
  if(input.take('KeyR')&&screen==='play'){
    const enabled=audio.toggleRadio();
    document.getElementById('radio-status').textContent=enabled?'LOW TIDE / HIGH LIFE':'OFF AIR';
    hud.toast(enabled?'97.6 Sunroom FM · On air.':'Radio off. Listen to the city.');
  }
}
function step(dt) {
  city.time+=dt;city.water.material.uniforms.time.value=city.time;
  if(player.car){updateVehicle(player.car,input,dt,city);collideVehicles(player.car,traffic.cars,dt,city.colliders);}
  updatePlayer(player,input,dt,city,cameraRig.yaw);
  traffic.update(dt,city.time,player);pedestrians.update(dt,traffic.cars,city);
}
function render() {
  const camera=cameraRig.camera;
  // Keep distant actors in simulation. Their individual mesh parts cost more than their pixels.
  for(const car of traffic.cars)car.model.visible=car.position.distanceToSquared(camera.position)<260**2;
  for(const person of pedestrians.people)person.model.visible=person.position.distanceToSquared(camera.position)<130**2;
  renderer.render(scene,camera);
}
function frame(now) {
  const elapsed=Math.min((now-last)/1000,.12);last=now;
  if(!shot) {
    handleActions();
    if(screen==='play'){
      accumulator+=elapsed;
      while(accumulator>=1/60){step(1/60);accumulator-=1/60;}
      cameraRig.update(player,elapsed,city);lighting.update(player.car?.position||player.position);audio.update(player,city.time);
      saveTimer+=elapsed;if(saveTimer>20){saveGame();saveTimer=0;}
    }else if(screen==='title'){
      city.water.material.uniforms.time.value=now*.0003;
      cameraRig.setPose([-151+Math.sin(now*.000025)*8,78,-391],[8,4,-195]);
      lighting.update(new THREE.Vector3(-50,0,-250));
    }else accumulator=0;
    uiTimer+=elapsed;
    if(uiTimer>1/15){hud.update(player,traffic.cars);minimap.draw(player,traffic.cars);uiTimer=0;}
  }
  render();
  if(shot){window.__shotReady=true;return;}
  requestAnimationFrame(frame);
}
if(shot)screen=stageShot(shot,game);
else{hud.show('title');cameraRig.setPose([-151,78,-391],[8,4,-195]);}
// Read-only diagnostics for the browser smoke check.
window.__solmar={getState:()=>({screen,seed,time:city.time,position:[player.position.x,player.position.z],heading:player.car?.heading??player.heading,vehicle:player.car?.spec.name??null,speed:player.car?.speed??player.speed,drifting:player.car?.drifting??false,cars:traffic.cars.length,pedestrians:pedestrians.people.length,buildings:city.colliders.length,drawCalls:renderer.info.render.calls}),ready:true};
requestAnimationFrame(frame);
