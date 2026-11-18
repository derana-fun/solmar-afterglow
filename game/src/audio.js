// Synthesize engine, tyre, ambient, radio and distance-based police sound.
import { createRadio } from './radio.js';
import { createRandom } from './world/random.js';
import { createSiren } from './siren.js';

export function createAudio() {
  let context,master,engine,engineGain,squeal,squealGain,radio,ambientGain;
  let muted=false;
  const siren = createSiren();
  function start() {
    if(context){context.resume().catch(()=>{});return;}
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
    try {
      context=new Audio();master=context.createGain();master.gain.value=.55;master.connect(context.destination);
      engine=context.createOscillator();engine.type='sawtooth';engine.frequency.value=40;
      const filter=context.createBiquadFilter();filter.type='lowpass';filter.frequency.value=430;
      engineGain=context.createGain();engineGain.gain.value=0;
      engine.connect(filter);filter.connect(engineGain);engineGain.connect(master);engine.start();
      squeal=context.createOscillator();squeal.type='triangle';squeal.frequency.value=760;
      squealGain=context.createGain();squealGain.gain.value=0;
      squeal.connect(squealGain);squealGain.connect(master);squeal.start();
      const buffer=context.createBuffer(1,context.sampleRate*3,context.sampleRate);
      const samples=buffer.getChannelData(0),random=createRandom(7331);let previous=0;
      for(let i=0;i<samples.length;i++){previous=(previous+(random.next()*2-1)*.025)/1.025;samples[i]=previous;}
      const noise=context.createBufferSource();noise.buffer=buffer;noise.loop=true;
      const ambientFilter=context.createBiquadFilter();ambientFilter.type='lowpass';ambientFilter.frequency.value=520;
      ambientGain=context.createGain();ambientGain.gain.value=.18;noise.connect(ambientFilter);
      ambientFilter.connect(ambientGain);ambientGain.connect(master);noise.start();
      radio=createRadio(context,master);
      siren.attach(context, master);
    }catch{context=null;}
  }
  return {
    start,
    toggleRadio(){return radio?.toggle()??false;},
    setWanted(level){siren.setWanted(level);},
    shot(){
      if(!context||context.state!=='running')return;
      const oscillator=context.createOscillator(),gain=context.createGain();
      oscillator.type='triangle';oscillator.frequency.value=145;
      gain.gain.setValueAtTime(.09,context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001,context.currentTime+.09);
      oscillator.connect(gain);gain.connect(master);oscillator.start();oscillator.stop(context.currentTime+.1);
    },
    dispose(){siren.dispose();},

    mute(value){muted=value;if(master)master.gain.setTargetAtTime(value?0:.55,context.currentTime,.08);},
    update(player,time,policeDistance=0){
      if(!context||context.state!=='running')return;
      const car=player.car,speed=Math.abs(car?.speed||0),now=context.currentTime;
      engine.frequency.setTargetAtTime(34+speed*3.4+(speed%9)*4,now,.09);
      engineGain.gain.setTargetAtTime(car ? .045+speed*.001 : 0,now,.15);
      squeal.frequency.setTargetAtTime(670+Math.sin(time*18)*70,now,.03);
      squealGain.gain.setTargetAtTime(car?.drifting ? .027 : 0,now,.05);
      ambientGain.gain.setTargetAtTime(.13+Math.sin(time*.12)*.025,now,.3);
      if(!muted)radio.update();
      siren.update(time,policeDistance);
    }
  };
}
