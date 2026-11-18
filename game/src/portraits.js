// Paint original contact portraits directly into a canvas.
const PEOPLE = {
  'Mara Venn': { skin: '#bd8063', hair: '#252438', shirt: '#d87861', accent: '#f6c679' },
  'Ivo Sanz': { skin: '#9e694f', hair: '#332c35', shirt: '#417c77', accent: '#f1c775' },
  'Nessa Vale': { skin: '#d5a17c', hair: '#533c47', shirt: '#927c9d', accent: '#e8b77d' },
  'Tomas Rill': { skin: '#b7825e', hair: '#48404a', shirt: '#d2aa66', accent: '#79c5b2' }
};

export function drawPortrait(canvas, name) {
  const context = canvas.getContext('2d');
  const person = PEOPLE[name] || PEOPLE['Mara Venn'];
  const { width, height } = canvas;
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#394f59');
  gradient.addColorStop(1, '#c47e68');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  context.fillStyle = 'rgba(255, 218, 163, .24)';
  context.beginPath();
  context.arc(width * .77, height * .22, height * .24, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = person.shirt;
  context.beginPath();
  context.ellipse(width * .5, height * .98, width * .48, height * .37, 0, Math.PI, 0);
  context.fill();
  context.fillStyle = person.skin;
  context.beginPath();
  context.ellipse(width * .5, height * .48, width * .25, height * .32, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = person.hair;
  context.beginPath();
  context.ellipse(width * .49, height * .32, width * .27, height * .18, -.08, Math.PI, Math.PI * 2);
  context.lineTo(width * .74, height * .49);
  context.lineTo(width * .63, height * .43);
  context.lineTo(width * .5, height * .47);
  context.lineTo(width * .28, height * .42);
  context.closePath();
  context.fill();
  context.fillStyle = '#392d35';
  context.fillRect(width * .37, height * .48, width * .07, height * .025);
  context.fillRect(width * .56, height * .48, width * .07, height * .025);
  context.fillStyle = person.accent;
  context.fillRect(width * .47, height * .62, width * .08, height * .018);
  context.strokeStyle = 'rgba(255, 244, 218, .8)';
  context.lineWidth = 2;
  context.strokeRect(1, 1, width - 2, height - 2);
}
