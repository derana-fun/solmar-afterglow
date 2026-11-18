// Validate and restore versioned local player progress.
import { isBlocked } from './collision.js';
import { SHORE } from './world/layout.js';

const SAVE_KEY='solmar.afterglow.save.v1';
const SAVE_VERSION = 3;
export function readSave() {
  try {
    const data=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
    if(!data||![1,2,SAVE_VERSION].includes(data.version)||!Number.isInteger(data.seed)
      ||!Number.isFinite(data.cash)||data.cash<0||data.cash>1e9)return null;
    if(data.version>=2&&(
      !Number.isFinite(data.health)||data.health<0||data.health>100
      ||!Number.isFinite(data.armor)||data.armor<0||data.armor>100
      ||!Number.isInteger(data.mission?.index)||data.mission.index<0||data.mission.index>7
      ||!Number.isFinite(data.mission?.respect)||data.mission.respect<0
    ))return null;
    if(data.version===SAVE_VERSION&&(!Array.isArray(data.unlocks)
      ||data.unlocks.some(item=>!['VESPER ELITE','CARBINE'].includes(item))))return null;
    if(!Array.isArray(data.position)||data.position.length!==2
      ||!data.position.every(n=>Number.isFinite(n)&&Math.abs(n)<=SHORE))return null;
    if(!Number.isFinite(data.heading))return null;
    if(data.car!==null&&(!Number.isInteger(data.car)||data.car<0||data.car>4))return null;
    return data;
  }catch{return null;}
}
export function writeSave(player,seed,progress={index:0,respect:0},unlocks=[]) {
  const position=player.car?.position||player.position;
  const data={version:SAVE_VERSION,seed,cash:player.cash,health:player.health??100,armor:player.armor??50,
    mission:progress,unlocks:[...new Set(unlocks)],position:[position.x,position.z],
    heading:player.car?.heading??player.heading,car:player.car?.type??null};
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(data));return true;}catch{return false;}
}
export function applySave(data,player,cars,city) {
  player.cash=data.cash;player.health=data.health??100;player.armor=data.armor??50;
  player.unlocks = data.unlocks || [];
  player.respect = data.mission?.respect || 0;
  player.position.set(data.position[0],.03,data.position[1]);player.heading=data.heading;
  if(data.car===null||isBlocked(player.position.x,player.position.z,1.55,city.colliders))return;
  const car=cars.find(car=>car.type===data.car&&car.owner!=='traffic'&&!car.occupied)
    ?? cars.find(car=>car.type===data.car&&!car.occupied);
  if(!car)return;
  car.position.set(player.position.x,0,player.position.z);
  car.heading=data.heading;
  car.speed=car.steer=car.crash=0;
  car.drifting=false;
  car.velocity.set(0,0);
  car.occupied=true;
  car.owner='player';
  player.car=car;
  player.model.visible=false;
}
