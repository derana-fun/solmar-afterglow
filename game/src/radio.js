// Schedule an original looping bass, chord and percussion radio track.
export function createRadio(context,output) {
  let enabled=true,step=0,next=context.currentTime+.12;
  const bass=[55,55,65.41,55,82.41,73.42,65.41,49];
  function tone(frequency,start,duration,volume,type='sine') {
    const oscillator=context.createOscillator(),gain=context.createGain();
    oscillator.type=type;oscillator.frequency.setValueAtTime(frequency,start);
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(volume,start+.015);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    oscillator.connect(gain);gain.connect(output);oscillator.start(start);oscillator.stop(start+duration+.02);
  }
  return {
    toggle(){enabled=!enabled;return enabled;},
    update(){
      if(context.state!=='running')return;
      if(next<context.currentTime-.5)next=context.currentTime+.05;
      while(next<context.currentTime+.18){
        if(enabled){
          const root=bass[Math.floor(step/4)%bass.length];
          if(step%2===0)tone(root,next,.27,.035,'triangle');
          if(step%8===0)[1,1.25,1.5,2].forEach(ratio=>tone(root*4*ratio,next,.7,.009,'sine'));
          if(step%4===0){tone(105,next,.12,.06);tone(52,next+.035,.14,.03);}
          if(step%4===2)tone(760,next,.045,.007,'triangle');
        }
        step++;next+=.1875;
      }
    }
  };
}
