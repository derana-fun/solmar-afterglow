// Refresh the player's compact status, mission and response display.
import { districtAt } from './world/layout.js';
import { nearestVehicle } from './vehicles.js';

export function createHUD() {
  const element = id => document.getElementById(id);
  let toastUntil = 0;
  let cardUntil = 0;
  let game;
  return {
    connect(state) { game = state; },
    show(screen) {
      element('hud').hidden = screen === 'title';
      element('menu').classList.toggle('hidden', screen !== 'title');
      element('pause').hidden = screen !== 'paused';
      element('map-overlay').hidden = screen !== 'map';
      element('status').textContent = screen === 'play' ? 'Exploring Solmar.' : `${screen}.`;
    },
    toast(text) {
      element('toast').textContent = text;
      toastUntil = performance.now() + 3200;
      element('toast').classList.add('visible');
      element('status').textContent = text;
    },
    dismissToast() {
      toastUntil = 0;
      element('toast').classList.remove('visible');
    },
    card(title, text = '') {
      element('result-card').replaceChildren();
      const heading = document.createElement('h2');
      heading.textContent = title;
      const detail = document.createElement('p');
      detail.textContent = text;
      element('result-card').append(heading, detail);
      element('result-card').hidden = false;
      cardUntil = performance.now() + 4300;
      element('status').textContent = `${title}. ${text}`;
    },
    update(player, cars) {
      const car = player.car;
      const position = car?.position || player.position;
      const district = districtAt(position.x, position.z);
      element('cash').textContent = `$${player.cash.toLocaleString('en-US')}`;
      element('district').textContent = district.id;
      element('street').textContent = position.z < -270 ? 'Maré Boulevard' : {
        downtown: 'Lumen Avenue', old: 'Saffron Street', dock: 'Breakwater Road', beach: 'Sunroom Drive'
      }[district.type];
      element('health-fill').style.transform = `scaleX(${Math.max(0, player.health ?? 100) / 100})`;
      element('armor-fill').style.transform = `scaleX(${Math.max(0, player.armor ?? 50) / 100})`;
      element('health-fill').parentElement.setAttribute('aria-label', `Health ${Math.ceil(player.health ?? 100)}`);
      element('speed-panel').hidden = !car;
      if (car) {
        const speed = Math.round(Math.abs(car.speed) * 3.6);
        element('speed').textContent = String(speed).padStart(3, '0');
        element('car-name').textContent = car.spec.name;
        element('rev').style.width = `${Math.min(100, 12 + Math.abs(car.speed) * 2)}%`;
        element('gear').textContent = car.speed < -.5 ? 'R' : speed < 2 ? 'N' : String(Math.min(5, 1 + speed / 30 | 0));
        element('hint').innerHTML = 'W A S D drive <em>SPACE</em> drift <em>F</em> exit <em>M</em> map';
      } else {
        const nearest = nearestVehicle(player.position, cars);
        element('hint').textContent = nearest ? `F take ${nearest.spec.name} · E job · G reload · M map` :
          'W A S D walk · SHIFT sprint · E job · CLICK fire · G reload · M map';
      }
      if (game) {
        const { wanted, police, missions, combat } = game;
        element('wanted').textContent = '★'.repeat(wanted.stars) + '☆'.repeat(5 - wanted.stars);
        element('wanted').classList.toggle('searching', wanted.stars > 0 && !police.sight);
        element('wanted').setAttribute('aria-label', `Wanted level ${wanted.stars} of 5`);
        element('respect').textContent = `${missions.respect} REP`;
        const hint = car
          ? 'W A S D drive · SPACE drift · F exit · M map'
          : 'W A S D walk · SHIFT sprint · E interact · CLICK fire · G reload · M map';
        element('hint').textContent = missions.respect >= 2
          ? `${hint} · J race · K delivery · L theft list`
          : hint;
        element('response').querySelector('p').textContent = police.response || 'Patrols monitoring Solmar';
        const objective = game.activities?.active ? game.activities.objective : missions.objective();
        const target = game.activities?.active ? game.activities.target : missions.target();
        const distance = target ? Math.round(Math.hypot(target[0] - position.x, target[1] - position.z)) : null;
        let text = typeof objective === 'string' ? objective : objective.text;
        const remaining = game.activities?.remaining;
        if (game.activities?.active && remaining !== null) text += ` · ${Math.ceil(remaining)}s`;
        element('objective-text').textContent = distance === null ? text : `${text} · ${distance} m`;
        const job = missions.job;
        document.querySelector('.objective h2').textContent = game.activities?.active
          ? 'City side jobs' : job?.title || 'Solmar is yours';
        document.querySelector('.objective .eyebrow').textContent = game.activities?.active
          ? 'SIDE ACTIVITY / IN PROGRESS'
          : missions.active ? 'STORY / IN PROGRESS' : 'STORY / E TO ACCEPT';
        if (combat?.status) {
          const status = combat.status();
          const slots = document.getElementById('weapons');
          slots.replaceChildren();
          status.weapons.forEach((weapon, index) => {
            const slot = document.createElement('span');
            slot.className = `weapon${status.slot === index ? ' active' : ''}`;
            slot.textContent = `${index + 1} / ${weapon.name}  ${weapon.ammo} / ${weapon.reserve}`;
            slots.append(slot);
          });
        }
        document.body.classList.toggle('chasing', wanted.stars > 0);
        document.body.classList.toggle('fast', Math.abs(car?.speed || 0) > 28);
      }
      if (performance.now() > toastUntil) element('toast').classList.remove('visible');
      if (performance.now() > cardUntil) element('result-card').hidden = true;
    }
  };
}
