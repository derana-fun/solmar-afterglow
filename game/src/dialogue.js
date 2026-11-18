// Display timed contact dialogue with a procedural portrait.
import { drawPortrait } from './portraits.js';

export function createDialogue() {
  const panel = document.getElementById('dialogue');
  const name = document.getElementById('dialogue-name');
  const text = document.getElementById('dialogue-text');
  const portrait = document.getElementById('portrait');
  const context = portrait?.getContext('2d');
  let until = 0;

  return {
    show(character, line, duration = 6) {
      if (!panel || !name || !text || !portrait) return;
      name.textContent = character;
      text.textContent = line;
      drawPortrait(portrait, character);
      panel.hidden = false;
      until = performance.now() + duration * 1000;
    },
    update() {
      if (panel && !panel.hidden && performance.now() > until) panel.hidden = true;
    },
    hide() {
      if (panel) panel.hidden = true;
    }
  };
}
