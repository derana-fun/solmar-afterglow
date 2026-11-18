// Synthesize police sirens with wanted-level sweep and distance attenuation.
export function createSiren() {
  let context = null;
  let master = null;
  let tone = null;
  let overtone = null;
  let gain = null;
  let stars = 0;

  function attach(audioContext, destination) {
    if (context === audioContext && master === destination) return;
    stop();
    context = audioContext;
    master = destination;
    if (!context || !master) return;
    tone = context.createOscillator();
    overtone = context.createOscillator();
    gain = context.createGain();
    tone.type = 'sawtooth';
    overtone.type = 'triangle';
    tone.frequency.value = 540;
    overtone.frequency.value = 810;
    gain.gain.value = 0;
    tone.connect(gain);
    overtone.connect(gain);
    gain.connect(master);
    tone.start();
    overtone.start();
  }

  function stop() {
    if (tone) {
      tone.stop();
      overtone.stop();
      tone.disconnect();
      overtone.disconnect();
      gain.disconnect();
    }
    tone = null;
    overtone = null;
    gain = null;
  }

  return {
    attach,
    setWanted(level) {
      stars = Math.max(0, Math.min(5, Math.floor(level)));
    },
    update(time, distance = 0) {
      if (!context || !gain) return;
      const active = stars > 0 && context.state === 'running';
      const attenuation = Number.isFinite(distance) ? 1 / (1 + (distance / 40) ** 2) : 0;
      const volume = active ? (.018 + stars * .004) * attenuation : 0;
      gain.gain.setTargetAtTime(volume, context.currentTime, .12);
      if (active) {
        const sweep = Math.sin(time * (3.2 + stars * .24));
        tone.frequency.setTargetAtTime(520 + sweep * 250, context.currentTime, .035);
        overtone.frequency.setTargetAtTime(780 - sweep * 300, context.currentTime, .035);
      }
    },
    dispose: stop
  };
}
