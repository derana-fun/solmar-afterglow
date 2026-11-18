import { isBlocked } from './collision.js';
import { SHORE } from './world/layout.js';

const SAVE_KEY='solmar.afterglow.save.v1';
export function readSave() {
  try {
    const data=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');
    if(!data||data.version!==1||!Number.isInteger(data.seed)||!Number.isFinite(data.cash)||data.cash<0||data.cash>1e9)return null;
    if(!Array.isArray(data.position)||data.position.length!==2||!data.position.every(n=>Number.isFinite(n)&&Math.abs(n)<=SHORE))return null;
    if(!Number.isFinite(data.heading))return null;
    if(data.car!==null&&(!Number.isInteger(data.car)||data.car<0||data.car>3))return null;
    return data;
  }catch{return null;}
}
export function writeSave(player,seed) {
  const position=player.car?.position||player.position;
  const data={version:1,seed,cash:player.cash,position:[position.x,position.z],heading:player.car?.heading??player.heading,car:player.car?.type??null};
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(data));return true;}catch{return false;}
}
export function applySave(data,player,cars,city) {
  player.cash=data.cash;player.position.set(data.position[0],.03,data.position[1]);player.heading=data.heading;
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
