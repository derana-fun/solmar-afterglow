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
  async function held(keys,check){
    let modifiers=0;
    for(const [code,key] of keys){
      if(code==='ShiftLeft')modifiers|=8;
      await send('Input.dispatchKeyEvent',{type:'keyDown',code,key,modifiers});
    }
    try{await until(check,30000);}finally{
      for(const [code,key] of keys.toReversed()){
        if(code==='ShiftLeft')modifiers&=~8;
        await send('Input.dispatchKeyEvent',{type:'keyUp',code,key,modifiers});
      }
    }
  }
  const press=(code,key,check)=>held([[code,key]],check);
  async function click(id){const point=await evaluate(`(()=>{const r=document.getElementById(${JSON.stringify(id)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);await send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});await send('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});}
  await send('Runtime.enable');await send('Log.enable');await send('Page.enable');await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:1,mobile:false});
  await mkdir(resolve(root,'.captures'),{recursive:true});
  const play=process.argv.includes('--play');
  const scenes=process.argv.includes('--shots')?['drive','foot','title','map']:play?[]:['drive'];
  for(const scene of scenes){
    await send('Page.navigate',{url:`http://127.0.0.1:8080/?shot=${scene}&seed=1`});
    await until('window.__shotReady===true');await delay(700);
    const screenshot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
    await writeFile(resolve(root,`.captures/${scene}.png`),Buffer.from(screenshot.data,'base64'));
    console.log('SCENE',scene,await evaluate('window.__solmar.getState()'));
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
  }
  assert.deepEqual(errors,[],'No browser runtime exceptions');
}finally{socket?.close();chrome.kill('SIGTERM');}
