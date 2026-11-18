import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const root=resolve(import.meta.dirname,'..');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const chrome=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',[
  '--headless=new','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-background-networking','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=9226',`--user-data-dir=${root}/.captures/browser-profile`,'--window-size=1280,800','about:blank'
],{stdio:'ignore'});
let socket;
try{
  let targets;
  for(let i=0;i<100;i++){try{targets=await fetch('http://127.0.0.1:9226/json/list').then(r=>r.json());if(targets.some(t=>t.type==='page'))break;}catch{}await delay(100);}
  const target=targets?.find(t=>t.type==='page');assert(target,'Chrome debugging endpoint started');
  socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
  const pending=new Map(),errors=[];let sequence=0;
  socket.addEventListener('message',event=>{const message=JSON.parse(event.data);if(message.id){const entry=pending.get(message.id);if(entry){pending.delete(message.id);message.error?entry.reject(new Error(JSON.stringify(message.error))):entry.resolve(message.result);}}else if(message.method==='Runtime.exceptionThrown'){const error=message.params.exceptionDetails;errors.push(error.exception?.description||error.text);console.error('BROWSER ERROR',JSON.stringify(error));}else if(message.method==='Log.entryAdded'&&message.params.entry.level==='error')console.error('BROWSER LOG',message.params.entry.text);});
  function send(method,params={}){return new Promise((resolve,reject)=>{const id=++sequence;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params}));});}
  async function evaluate(expression){const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);return result.result.value;}
  async function until(expression,timeout=20000){
    const deadline=Date.now()+timeout;
    while(Date.now()<deadline){if(await evaluate(expression))return;await delay(80);}
    console.error('STATE',await evaluate('window.__solmar?.getState()'));
    const screenshot=await send('Page.captureScreenshot',{format:'png'});
    await writeFile(resolve(root,'.captures/failed.png'),Buffer.from(screenshot.data,'base64'));
    throw new Error(`Timed out: ${expression}`);
  }
  const state='window.__solmar.getState()';
  const getState=()=>evaluate(state);
  const screen=name=>until(`${state}.screen===${JSON.stringify(name)}`);
  async function held(keys,check,timeout=30000){
    let modifiers=0;
    for(const [code,key] of keys){
      if(code==='ShiftLeft')modifiers|=8;
      await send('Input.dispatchKeyEvent',{type:'keyDown',code,key,modifiers});
    }
    try{await until(check,timeout);}finally{
      for(const [code,key] of keys.toReversed()){
        if(code==='ShiftLeft')modifiers&=~8;
        await send('Input.dispatchKeyEvent',{type:'keyUp',code,key,modifiers});
      }
    }
  }
  const press=(code,key,check,timeout)=>held([[code,key]],check,timeout);
  async function click(id){const point=await evaluate(`(()=>{const r=document.getElementById(${JSON.stringify(id)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);await send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});}
  await send('Runtime.enable');await send('Log.enable');await send('Page.enable');await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  await mkdir(resolve(root,'.captures'),{recursive:true});
  const play=process.argv.includes('--play');
  const profile=process.argv.includes('--profile');
  const stage3=process.argv.includes('--stage3');
  const final=process.argv.includes('--final');
  const scenes=process.argv.includes('--shots')?['drive','foot','title','map']:play||profile||stage3?[]:['drive'];
  for(const scene of scenes){
    await send('Page.navigate',{url:`http://127.0.0.1:8080/?shot=${scene}&seed=1`});
    await until('window.__shotReady===true');await delay(700);
    const screenshot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    await writeFile(resolve(root,`.captures/${scene}.png`),Buffer.from(screenshot.data,'base64'));
    console.log('SCENE',scene,await evaluate('window.__solmar.getState()'));
    if(final){
      await mkdir(resolve(root,'screenshots'),{recursive:true});
      const index=['drive','foot','title','map'].indexOf(scene)+1;
      const jpeg=await send('Page.captureScreenshot',{format:'jpeg',quality:88,captureBeyondViewport:false});
      const bytes=Buffer.from(jpeg.data,'base64');
      assert(bytes.length<=256*1024,'JPEG satisfies screenshot size cap');
      await writeFile(resolve(root,`screenshots/${index}-${scene}.jpg`),bytes);
      if(scene==='drive'){
        await send('Emulation.setDeviceMetricsOverride',{width:768,height:480,deviceScaleFactor:1,mobile:false});
        await delay(1200);
        const small=await send('Page.captureScreenshot',{format:'jpeg',quality:88,captureBeyondViewport:false});
        await writeFile(resolve(root,'.captures/responsive-768.jpg'),Buffer.from(small.data,'base64'));
        await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
        await delay(1000);
        const cover=await send('Page.captureScreenshot',{format:'jpeg',quality:88,captureBeyondViewport:false,
          clip:{x:0,y:0,width:1280,height:800,scale:.6}});
        await writeFile(resolve(root,'.captures/cover-768.jpg'),Buffer.from(cover.data,'base64'));
        await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
      }
    }
  }
  if(stage3){
    await send('Page.navigate',{url:'http://127.0.0.1:8080/?seed=1'});
    await until('window.__solmar?.ready');
    const save={version:3,seed:1,cash:5000,health:100,armor:50,
      mission:{index:7,respect:8},position:[-44,-294],heading:Math.PI/2,car:0,unlocks:[]};
    await evaluate(`localStorage.setItem('solmar.afterglow.save.v1',${JSON.stringify(JSON.stringify(save))})`);
    const origin=await evaluate('performance.timeOrigin');
    await send('Page.reload');
    await until(`performance.timeOrigin!==${origin} && window.__solmar?.ready`);
    await click('continue');await screen('play');
    await until(`${state}.unlocks.includes('VESPER ELITE')`,180000);
    assert((await getState()).availableVehicleTypes.includes(4),'Respect unlock inserts Elite into traffic list');
    await press('KeyK','k',`${state}.activity.active`);
    await until(`${state}.activity.objective.includes('checkpoint 2/5')`,180000);
    await press('KeyW','w',`${state}.speed>1`);
    await press('KeyF','f',`!${state}.vehicle`);
    await press('Digit3','3',`${state}.weapons.slot===2`);
    await until('document.querySelectorAll("#weapons .weapon").length===3');
    await press('Escape','Escape',`${state}.screen==='paused'`);
    await click('back-title');await screen('title');
    await until('getComputedStyle(document.getElementById("menu")).visibility==="visible"');
    await click('new-game');await screen('play');
    const fresh=await getState();
    assert.equal(fresh.activity.active,false,'New game cancels side activity');
    assert.equal(fresh.weapons.weapons.length,2,'New game clears carbine');
    assert(!fresh.availableVehicleTypes.includes(4),'New game removes locked Elite');
    await press('KeyJ','j','document.getElementById("toast").textContent.startsWith("Find a vehicle")');
    assert.equal((await getState()).activity.active,false,'On-foot race start rejected');
    console.log('STAGE 3 PLAY CHECK',JSON.stringify({fresh,afterRejectedRace:await getState()}));
  }
  if(profile){
    await send('Page.navigate',{url:'http://127.0.0.1:8080/?seed=1'});
    await until('window.__solmar?.ready');
    await click('new-game');await screen('play');
    await until(`${state}.time>1`,180000);
    const samples=[];
    for(let index=0;index<8;index++){
      await delay(1200);
      const sample=await getState();
      samples.push({time:sample.time,fps:sample.fps,drawCalls:sample.drawCalls,
        renderSubmissionMs:sample.frameTimeMs,maximumSubmissionMs:sample.slowestFrameMs,samples:sample.frameSamples});
    }
    await writeFile(resolve(root,'.captures/performance.json'),JSON.stringify(samples,null,2)+'\n');
    console.log('LIVE PERFORMANCE',JSON.stringify(samples));
  }
  if(play){
    await send('Page.navigate',{url:'http://127.0.0.1:8080/?seed=1'});
    await until('window.__solmar?.ready && !window.__shotReady');
    await evaluate('localStorage.removeItem("solmar.afterglow.save.v1")');
    await click('new-game');await screen('play');
    const initial=await getState();
    await press('KeyW','w',`${state}.position[0]>${initial.position[0]+.2}`);
    await held([['ShiftLeft','Shift'],['KeyS','s']],`${state}.speed>5 && ${state}.position[0]<=${initial.position[0]}`);
    await press('KeyF','f',`!!${state}.vehicle`);
    await press('KeyW','w',`${state}.speed>14`);
    const driving=await getState();
    await held([['KeyA','a'],['Space',' ']],`${state}.drifting && ${state}.heading>${driving.heading+.025}`);
    await press('KeyR','r','document.getElementById("toast").textContent.startsWith("Radio off")');
    await press('KeyM','m',`${state}.screen==="map"`);
    await press('Escape','Escape',`${state}.screen==="play"`);
    await press('Escape','Escape',`${state}.screen==="paused"`);
    await click('save-game');
    await until('document.getElementById("save-status").textContent.startsWith("Evening saved")');
    const parked=await getState();
    await click('back-title');await screen('title');
    await until('getComputedStyle(document.getElementById("menu")).visibility==="visible"');
    await click('continue');await screen('play');
    const continued=await getState();
    assert.equal(continued.vehicle,parked.vehicle);
    assert.deepEqual(continued.position,parked.position);
    await press('KeyF','f',`!${state}.vehicle`);
    console.log('PLAY CHECK', {initial,driving,continued,onFoot:await getState()});
    const screenshot=await send('Page.captureScreenshot',{format:'png'});
    await writeFile(resolve(root,'.captures/play-check.png'),Buffer.from(screenshot.data,'base64'));

    // Seed only valid checkpoints; every action after Continue uses browser input.
    const saveKey='solmar.afterglow.save.v1';
    // SwiftShader can advance only a few seconds of simulation per wall-clock minute.
    const gameplayTimeout=180000;
    async function continueAfterReload(save){
      if((await getState()).screen==='play')await press('Escape','Escape',`${state}.screen==="paused"`);
      if((await getState()).screen==='paused'){await click('back-title');await screen('title');}
      if(save)await evaluate(`localStorage.setItem(${JSON.stringify(saveKey)},${JSON.stringify(JSON.stringify(save))})`);
      const origin=await evaluate('performance.timeOrigin');
      await send('Page.reload');
      await until(`performance.timeOrigin!==${origin} && window.__solmar?.ready && ${state}.screen==="title"`);
      await click('continue');await screen('play');
    }
    async function fireUntil(check){
      const point=await evaluate('(()=>{const r=document.getElementById("game").getBoundingClientRect();return {x:r.x+r.width*.6,y:r.y+r.height*.45}})()');
      await send('Input.dispatchMouseEvent',{type:'mouseMoved',...point});
      await send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',buttons:1,clickCount:1});
      try{await until(check,gameplayTimeout);}finally{
        await send('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',buttons:0,clickCount:1});
      }
    }
    const checkpoint={version:2,seed:1,cash:2450,health:100,armor:50,mission:{index:0,respect:0},position:[-33,-294],heading:Math.PI/2,car:0};
    await continueAfterReload(checkpoint);
    const deliveryStart=await getState();
    assert(deliveryStart.vehicle,'Delivery checkpoint restores a vehicle');
    assert.deepEqual(deliveryStart.mission,{index:0,respect:0,active:false,phase:'available',target:[-33,-301]});
    await press('KeyE','e',`${state}.mission.active`);
    assert.deepEqual((await getState()).mission.target,[94,-294],'E accepts the delivery');
    await press('KeyW','w',`${state}.mission.index===1`,gameplayTimeout);
    const delivered=await getState();
    assert.equal(delivered.cash,deliveryStart.cash+450,'Delivery pays its reward');
    assert.equal(delivered.mission.respect,1,'Delivery awards respect');
    assert.equal(delivered.mission.active,false);
    assert.equal(delivered.mission.phase,'available');
    const deliverySave=await evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(saveKey)}))`);
    assert.deepEqual(deliverySave.mission,{index:1,respect:1},'Completion autosaves progress');
    assert.equal(deliverySave.cash,delivered.cash,'Completion autosaves reward');
    await continueAfterReload();
    const restored=await getState();
    assert.equal(restored.cash,delivered.cash,'Reward survives a page reload and Continue');
    assert.equal(restored.mission.index,1,'Next mission survives a page reload');
    assert.equal(restored.mission.respect,1,'Respect survives a page reload');
    assert.equal(restored.mission.active,false,'Continue does not restart the completed job');

    const streetSave={...deliverySave,position:[-69,-244],heading:Math.PI/2,car:null,health:65,armor:50};
    await continueAfterReload(streetSave);
    await press('Digit2','2',`${state}.weapons.slot===1`);
    assert.equal((await getState()).weapons.weapons[1].name,'SHOTGUN');
    await press('KeyQ','q',`${state}.weapons.slot===0`);
    await press('Digit2','2',`${state}.weapons.slot===1`);
    await press('Digit1','1',`${state}.weapons.slot===0`);
    const loaded=(await getState()).weapons.weapons[0];
    await fireUntil(`${state}.weapons.weapons[0].ammo<${loaded.ammo} && ${state}.wanted>0`);
    const fired=(await getState()).weapons.weapons[0];
    assert.equal(fired.reserve,loaded.reserve,'Firing spends magazine rounds, not reserve');
    await press('KeyG','g',`${state}.weapons.weapons[0].ammo===${loaded.ammo}`,gameplayTimeout);
    await press('Escape','Escape',`${state}.screen==="paused"`);
    const reloaded=await getState();
    assert.equal(reloaded.weapons.weapons[0].reserve,loaded.reserve-(loaded.ammo-fired.ammo),'G reload transfers exactly the spent rounds');
    assert.deepEqual(reloaded.weapons.weapons[1],{name:'SHOTGUN',ammo:6,reserve:36},'Pistol use leaves the other weapon unchanged');
    assert.equal(reloaded.result,'','Reload finishes before police recovery');

    // Separate pursuit from reload timing so arrest cannot mask an ammo check.
    await continueAfterReload(streetSave);
    const patrol=await getState();
    assert.equal(patrol.wanted,0);
    assert.equal(patrol.health,65,'Recovery scenario starts with an injured player');
    assert.equal(patrol.police.length,1,'One patrol remains visible without a wanted level');
    await fireUntil(`${state}.wanted>=3 && ${state}.police.length>=2`);
    const pursuit=await getState();
    assert(pursuit.heat>40,'Repeated actual shots escalate beyond two stars');
    assert(pursuit.weapons.weapons[0].ammo<=9,'Escalation consumes at least three pistol rounds');
    const nearest=positions=>Math.min(...positions.map(([x,z])=>Math.hypot(x-pursuit.position[0],z-pursuit.position[1])));
    const responseDistance=nearest(pursuit.police);
    await until(`Math.min(...${state}.police.map(([x,z])=>Math.hypot(x-(${pursuit.position[0]}),z-(${pursuit.position[1]}))))<${responseDistance-1}`,gameplayTimeout);
    await until(`${state}.result==="BUSTED"`,gameplayTimeout);
    await press('Escape','Escape',`${state}.screen==="paused"`);
    const recovered=await getState();
    assert.equal(recovered.cash,patrol.cash-350,'Arrest charges the recovery penalty once');
    assert.equal(recovered.health,100,'Arrest restores health');
    assert.equal(recovered.armor,25,'Arrest removes armor');
    assert.equal(recovered.wanted,0,'Arrest clears the wanted level');
    assert.equal(recovered.heat,0);
    assert.equal(recovered.vehicle,null);
    assert.deepEqual(recovered.position,[-51,-301],'Arrest returns the player to the safehouse');
    assert.equal(recovered.mission.index,1,'Recovery retains completed missions');
    assert.equal(recovered.mission.respect,1,'Recovery retains earned respect');
    console.log('STAGE 2 PLAY CHECK',{delivered,restored,reloaded,pursuit,recovered});
  }
  assert.deepEqual(errors,[],'No browser runtime exceptions');
}finally{socket?.close();chrome.kill('SIGTERM');}
