// Coordinate the open-world simulation, menus, renderer and browser save.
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
import { createWanted } from './wanted.js';
import { createPolice } from './police.js';
import { createRespawn } from './respawn.js';
import { createEnemies } from './enemies.js';
import { createCombat } from './combat.js';
import { createMissions } from './missions.js';
import { createDialogue } from './dialogue.js';
import { createMarkers } from './markers.js';
import { createSafehouse } from './safehouse.js';
import { createCrimes } from './crimes.js';
import { createActivities } from './activities.js';
import { createEffects } from './effects.js';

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
const cameraRig=createCamera(canvas,()=>wanted?.stars>0);
const input=createInput();
const hud=createHUD();
const minimap=createMinimap(city);
const audio=createAudio();
const effects=createEffects(scene);
let screen='title',previousScreen='play',accumulator=0,last=performance.now(),saveTimer=0,uiTimer=0;
let frameSample=performance.now(),frameCount=0,fps=0,frameMilliseconds=0;
let renderSamples=0,renderTotal=0,slowestFrame=0,renderMaximum=0,publishedSamples=0;
const game={scene,renderer,city,traffic,pedestrians,player,cameraRig,hud,minimap,lighting,audio,effects,
  screen:()=>screen,saveGame:()=>saveGame()};
const wanted=createWanted();
const enemies=createEnemies(scene,player,city);
const markers=createMarkers(scene);
const dialogue=createDialogue();
const missions=createMissions(Object.assign(game,{wanted,enemies,markers,dialogue}));
game.awardRespect=value=>combat.weapons.unlockRespect(value);
const police=createPolice(game,wanted);
const respawn=createRespawn(Object.assign(game,{wanted,enemies,missions}));
const safehouse=createSafehouse(Object.assign(game,{wanted}));
const combat=createCombat(game,enemies);
const crimes=createCrimes({...game,wanted,police});
Object.assign(game,{wanted,enemies,markers,dialogue,missions,police,respawn,safehouse,combat,crimes});
combat.weapons.unlockRespect(missions.respect);
const activities=createActivities(game);
game.activities=activities;
combat.setCrimeHandler(()=>wanted.crime(14));
hud.connect(game);minimap.connect(game);
const continueButton=document.getElementById('continue');
continueButton.disabled=!!shot||saved?.seed!==seed;
if(!shot&&saved&&saved.seed!==seed)continueButton.title='Open without a seed override to continue your saved evening.';

function setScreen(next) {
  screen=next;hud.show(screen);input.clear();audio.mute(screen!=='play');
  if(next==='play'&&document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
  if(next==='map'){
    minimap.drawFull(player,traffic.cars,missions.snapshot());
    minimap.drawStory(missions.snapshot(),player.cash);
  }
}
function saveGame() {
  const ok=writeSave(player,seed,missions.snapshot(),player.unlocks);
  document.getElementById('save-status').textContent=ok?'Evening saved on this browser.'
    :'Browser storage unavailable. This evening cannot be saved.';
  if(ok)continueButton.disabled=false;
  return ok;
}
function begin(restore=false) {
  if(player.car){player.car.occupied=false;player.car.owner='parked';player.car=null;}
  activities.cancel();combat.reset();enemies.clear();wanted.clear();dialogue.hide();safehouse.reset();
  player.model.visible=true;player.health=100;player.armor=50;player.cash=2450;
  player.position.set(-45,.03,-301);player.heading=0;
  if(restore){
    const data=readSave();
    if(data?.seed===seed){
      safehouse.restore(data.unlocks||[]);applySave(data,player,traffic.cars,city);missions.restore(data.mission);
    }
  }
  else{wanted.clear();missions.restore({index:0,respect:0});player.unlocks=[];safehouse.restore([]);safehouse.reset();}
  if(!player.car&&isBlocked(player.position.x,player.position.z,.35,city.colliders))player.position.set(-45,.03,-301);
  if(player.car)poseVehicle(player.car);
  audio.start();audio.setWanted(wanted.stars);cameraRig.reset(player);
  cameraRig.update(player,1/60,city,true);setScreen('play');
  hud.toast('Solmar is yours. E meets Mara at the beach house.');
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
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&!shot&&screen==='play'){saveGame();setScreen('paused');}
});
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
  if(input.take('KeyF')&&screen==='play'){
    const previous=player.car;hud.toast(interactVehicle(player,traffic.cars,city));crimes.theft(previous);
  }
  if(screen==='play'){
    if(input.take('KeyJ'))activities.start('race');
    if(input.take('KeyK'))activities.start('delivery');
    if(input.take('KeyL'))activities.start('theft');
    if(input.take('KeyR')){
      const enabled=audio.toggleRadio();
      document.getElementById('radio-status').textContent=enabled?'LOW TIDE / HIGH LIFE':'OFF AIR';
      hud.toast(enabled?'97.6 Sunroom FM · On air.':'Radio off. Listen to the city.');
    }
  }
}
function step(dt) {
  city.time+=dt;city.water.material.uniforms.time.value=city.time;
  if(player.car){updateVehicle(player.car,input,dt,city);collideVehicles(player.car,traffic.cars,dt,city.colliders);}
  updatePlayer(player,input,dt,city,cameraRig.yaw);
  traffic.update(dt,city.time,player);pedestrians.update(dt,traffic.cars,city);
  combat.update(dt,input);enemies.update(dt);
  missions.update(dt,input);safehouse.update(dt,input);activities.update(dt);
  const response=police.update(dt);
  wanted.update(dt,response.sight);audio.setWanted(wanted.stars);
  crimes.update(dt);respawn.update(police.cops,dt);dialogue.update();
  effects.update(dt,player.car);
  const target=player.car?.position||player.position;
  if(activities.active&&activities.target)markers.set(activities.target,'CHECKPOINT',cameraRig.camera);
  markers.update(dt,target,cameraRig.camera);
}
function render() {
  const started = performance.now();
  const camera=cameraRig.camera;
  // Keep distant actors in simulation. Their individual mesh parts cost more than their pixels.
  for(const car of traffic.cars)car.model.visible=car.occupied||car.position.distanceToSquared(camera.position)<160**2;
  for(const person of pedestrians.people)person.model.visible=person.position.distanceToSquared(camera.position)<85**2;
  renderer.render(scene,camera);
  const duration = performance.now() - started;
  renderTotal += duration;
  renderSamples++;
  renderMaximum = Math.max(renderMaximum, duration);
}
function frame(now) {
  const elapsed=Math.min((now-last)/1000,.12);last=now;
  frameCount++;
  if (now - frameSample >= 1000) {
    fps = frameCount * 1000 / Math.max(1, now - frameSample);
    frameMilliseconds = renderSamples ? renderTotal / renderSamples : 0;
    slowestFrame = renderMaximum;
    publishedSamples = renderSamples;
    renderTotal = 0;renderSamples = 0;renderMaximum = 0;
    frameCount = 0;
    frameSample = now;
  }
  if(!shot) {
    handleActions();
    if(screen==='play'){
      accumulator+=elapsed;
      while(accumulator>=1/60){step(1/60);accumulator-=1/60;}
      cameraRig.update(player,elapsed,city);
      const position=player.car?.position||player.position;
      lighting.night(Math.min(.88,.12+city.time/1800));lighting.update(position);
      const distance=Math.min(...police.units.filter(unit=>unit.model.visible)
        .map(unit=>unit.model.position.distanceTo(position)));
      audio.update(player,city.time,distance);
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
if(shot){
  screen='play';
  screen=stageShot(shot,game);
}
else{hud.show('title');cameraRig.setPose([-151,78,-391],[8,4,-195]);}
// Read-only diagnostics for the browser smoke check.
window.__solmar={getState:()=>({screen,seed,time:city.time,position:[player.position.x,player.position.z],
  heading:player.car?.heading??player.heading,vehicle:player.car?.spec.name??null,
  speed:player.car?.speed??player.speed,drifting:player.car?.drifting??false,cars:traffic.cars.length,
  pedestrians:pedestrians.people.length,buildings:city.colliders.length,drawCalls:renderer.info.render.calls,
  fps,frameTimeMs:frameMilliseconds,slowestFrameMs:slowestFrame,frameSamples:publishedSamples,
  health:player.health,armor:player.armor,cash:player.cash,wanted:wanted.stars,heat:wanted.heat,
  activity:{active:activities.active,objective:activities.objective,
    target:activities.target,elapsed:activities.elapsed},
  unlocks:[...player.unlocks],availableVehicleTypes:[...new Set(traffic.cars.map(car=>car.type))],
  police:police.units.filter(unit=>unit.model.visible).map(unit=>[unit.model.position.x,unit.model.position.z]),
  mission:{...missions.snapshot(),active:missions.active,phase:missions.phase,target:missions.target()},
  weapons:combat.status(),enemies:enemies.people.map(person=>({
    position:[person.position.x,person.position.z],health:person.health,alive:person.alive
  })),result:respawn.result}),ready:true};
requestAnimationFrame(frame);
