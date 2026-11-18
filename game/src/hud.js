import { districtAt } from './world/layout.js';
import { nearestVehicle } from './vehicles.js';

export function createHUD() {
  const ids=['hud','menu','pause','map-overlay','cash','district','street','speed','car-name','speed-panel','rev','gear','hint','toast','status'];
  const elements=Object.fromEntries(ids.map(id=>[id,document.getElementById(id)]));
  let toastUntil=0;
  return {
    show(screen){
      elements.hud.hidden=screen==='title';elements.menu.classList.toggle('hidden',screen!=='title');
      elements.pause.hidden=screen!=='paused';elements['map-overlay'].hidden=screen!=='map';
      elements.status.textContent=screen==='play'?'Exploring Solmar.':screen==='map'?'City map. Press M to close.':screen==='paused'?'Paused.':'Welcome to Solmar.';
    },
    toast(text){elements.toast.textContent=text;toastUntil=performance.now()+3200;elements.toast.classList.add('visible');elements.status.textContent=text;},
    update(player,cars){
      const car=player.car,position=car?.position||player.position,district=districtAt(position.x,position.z);
      elements.cash.textContent=`$${player.cash.toLocaleString('en-US')}`;
      elements.district.textContent=district.id;
      elements.street.textContent=position.z<-270?'Maré Boulevard':district.type==='downtown'?'Lumen Avenue':district.type==='old'?'Saffron Street':district.type==='dock'?'Breakwater Road':'Sunroom Drive';
      elements['speed-panel'].hidden=!car;
      if(car){
        const speed=Math.round(Math.abs(car.speed)*3.6);
        elements.speed.textContent=String(speed).padStart(3,'0');elements['car-name'].textContent=car.spec.name;
        elements.rev.style.width=`${Math.min(100,12+Math.abs(car.speed)*2)}%`;
        elements.gear.textContent=car.speed<-.5?'R':speed<2?'N':String(Math.min(5,1+Math.floor(speed/30)));
        elements.hint.innerHTML='W A S D &nbsp; drive <em>SPACE</em> drift <em>F</em> exit <em>M</em> map';
      }else{
        const nearest=nearestVehicle(player.position,cars);
        elements.hint.innerHTML=nearest?`<em>F</em> take ${nearest.spec.name.split(' / ')[0]} &nbsp; <em>SHIFT</em> sprint <em>M</em> map`:'W A S D &nbsp; walk <em>SHIFT</em> sprint <em>F</em> enter car <em>M</em> map';
      }
      if(performance.now()>toastUntil)elements.toast.classList.remove('visible');
    }
  };
}
