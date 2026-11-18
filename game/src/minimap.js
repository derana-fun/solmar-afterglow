// Draw local navigation, district geography and persistent story progress.
import { WORLD,DISTRICTS } from './config.js';
import { COAST, roadCenter } from './world/layout.js';
import { STORY } from './story.js';

const INK='#f4e6cf',MUTED='#b0b2b2',GOLD='#ffd386',WATER='#294a59',LAND='#465657';
const DISTRICT_COLORS = {
  beach: '#ce8273',
  old: '#d4b37b',
  downtown: '#71a9a6',
  dock: '#9d8971'
};
function drawBase(ctx,city,project,scale,full) {
  ctx.fillStyle=WATER;ctx.fillRect(-4000,-4000,8000,8000);
  ctx.beginPath();
  for(const [x,z] of COAST){const p=project(x,z);ctx.lineTo(p.x,p.y);}
  ctx.closePath();ctx.fillStyle='#b39b78';ctx.fill();
  const a=project(-309,-309),b=project(309,309);
  ctx.fillStyle=LAND;ctx.fillRect(a.x,a.y,b.x-a.x,b.y-a.y);
  for(const parcel of city.parcels) {
    const p=project(parcel.x-16,parcel.z-16);
    ctx.fillStyle=parcel.park?'#527d65':DISTRICT_COLORS[parcel.district]||'#63716c';
    ctx.fillRect(p.x,p.y,32*scale,32*scale);
    ctx.globalAlpha = parcel.park ? 1 : .52;
    ctx.fillStyle = parcel.park ? '#72a979' : '#f2dfc5';
    if (parcel.park) {
      ctx.fillRect(p.x + 3 * scale, p.y + 3 * scale, 26 * scale, 26 * scale);
    } else if (parcel.district === 'old') {
      ctx.fillRect(p.x + 3 * scale, p.y + 3 * scale, 5 * scale, 26 * scale);
      ctx.fillRect(p.x + 12 * scale, p.y + 3 * scale, 5 * scale, 26 * scale);
      ctx.fillRect(p.x + 21 * scale, p.y + 3 * scale, 8 * scale, 26 * scale);
    } else if (parcel.district === 'dock') {
      ctx.fillRect(p.x + 3 * scale, p.y + 4 * scale, 26 * scale, 7 * scale);
      ctx.fillRect(p.x + 3 * scale, p.y + 18 * scale, 26 * scale, 10 * scale);
    }
    ctx.globalAlpha = 1;
    if(full&&!parcel.park&&parcel.district!=='old'&&parcel.district!=='dock'){
      ctx.fillStyle='#7d8278';ctx.fillRect(p.x+3*scale,p.y+3*scale,11*scale,23*scale);
      ctx.fillRect(p.x+18*scale,p.y+3*scale,10*scale,23*scale);
    }
  }
  ctx.strokeStyle='#b9b6a0';ctx.lineWidth=(full?6:5)*scale;
  ctx.beginPath();
  for(let i=0;i<=WORLD.blocks;i++) {
    const value=roadCenter(i),start=roadCenter(0),end=roadCenter(WORLD.blocks);
    const p=project(value,start),q=project(value,end),r=project(start,value),s=project(end,value);
    ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.moveTo(r.x,r.y);ctx.lineTo(s.x,s.y);
  }
  ctx.stroke();
  const p=project(-305,-294),q=project(305,-294);
  ctx.strokeStyle='#f0cea1';ctx.lineWidth=8*scale;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
  const geography=city.geography;
  if(geography){
    for (const route of geography.routes || []) {
      ctx.strokeStyle = '#e5c499';ctx.lineWidth = route.width * scale;ctx.beginPath();
      route.points.forEach(([x, z], index) => {
        const point = project(x, z);
        if (index) ctx.lineTo(point.x, point.y);else ctx.moveTo(point.x, point.y);
      });
      ctx.stroke();
    }
    const avenue=geography.diagonal;
    const start=project(...avenue.from),end=project(...avenue.to);
    ctx.strokeStyle='#dfc39b';ctx.lineWidth=avenue.width*scale;
    ctx.beginPath();ctx.moveTo(start.x,start.y);ctx.lineTo(end.x,end.y);ctx.stroke();
    const park=geography.park,corner=project(park.x-park.width/2,park.z-park.depth/2);
    ctx.fillStyle='#6b987c';ctx.fillRect(corner.x,corner.y,park.width*scale,park.depth*scale);
    for(const pier of geography.piers){
      const point=project(pier.x-pier.width/2,pier.z-pier.depth/2);
      ctx.fillStyle='#bdab8a';ctx.fillRect(point.x,point.y,pier.width*scale,pier.depth*scale);
    }
    if (full) {
      for (const landmark of geography.landmarks) {
        const point = project(landmark.x, landmark.z);
        const radius = landmark.kind === 'tower' ? 8 : landmark.kind === 'stadium' ? 10 : 6;
        ctx.fillStyle = landmark.kind === 'park' ? '#73c884' : '#f2deb6';
        ctx.strokeStyle = '#202638';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (landmark.kind === 'stadium') {
          ctx.ellipse(point.x, point.y, radius + 4, radius, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.stroke();
      }
    }
  }
  if(full){
    ctx.fillStyle='#d6bd8e';ctx.font='12px Arial';ctx.textAlign='center';
    const sea=project(0,-364);ctx.fillText('T H E   A M B E R   S E A',sea.x,sea.y);
  }
}
function drawPlayer(ctx,p,heading,size) {
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(-heading);ctx.beginPath();ctx.moveTo(0,size);
  ctx.lineTo(-size*.65,-size*.7);ctx.lineTo(0,-size*.35);ctx.lineTo(size*.65,-size*.7);ctx.closePath();
  ctx.fillStyle=GOLD;ctx.strokeStyle='#242438';ctx.lineWidth=3;ctx.stroke();ctx.fill();ctx.restore();
}
export function createMinimap(city) {
  const canvas=document.getElementById('minimap'),ctx=canvas.getContext('2d');
  const map=document.getElementById('city-map'),mapCtx=map.getContext('2d');
  let game;
  function mark(ctx,project,point,color,size=6){
    const p=project(...point);ctx.fillStyle=color;ctx.strokeStyle='#202638';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(p.x,p.y-size);ctx.lineTo(p.x+size,p.y);
    ctx.lineTo(p.x,p.y+size);ctx.lineTo(p.x-size,p.y);ctx.closePath();ctx.fill();ctx.stroke();
  }
  function drawMarkers(ctx,project,full=false){
    mark(ctx,project,[-51,-301],'#72edcf',full?9:8);
    const target = game?.activities?.active
      ? game.activities.target
      : game?.missions.target();
    if(target){
      const point=target;
      mark(ctx,project,point,GOLD,full?11:10);
    }
    if(game)for(const unit of game.police.units){
      if(!unit.model.visible)continue;
      mark(ctx,project,[unit.model.position.x,unit.model.position.z],'#82baff',full?4:5);
    }
  }
  function draw(player,cars) {
    const position=player.car?.position||player.position,heading=player.car?.heading??player.heading;
    ctx.clearRect(0,0,320,320);ctx.save();ctx.beginPath();ctx.arc(160,160,158,0,Math.PI*2);ctx.clip();
    const scale=2.25,project=(x,z)=>({x:160+(x-position.x)*scale,y:160+(z-position.z)*scale});
    drawBase(ctx,city,project,scale,false);
    for(const car of cars){
      const p=project(car.position.x,car.position.z);ctx.fillStyle=car===player.car?GOLD:'#f4c0a2';
      ctx.fillRect(p.x-2.5,p.y-2.5,5,5);
    }
    drawMarkers(ctx,project);
    const target=game?.activities?.active
      ?game.activities.target
      :game?.missions.target();
    if(target){
      const point=project(...target),dx=point.x-160,dy=point.y-160,distance=Math.hypot(dx,dy);
      if(distance>140){
        ctx.save();ctx.translate(160+dx/distance*139,160+dy/distance*139);
        ctx.rotate(Math.atan2(dy,dx));ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-7,-7);
        ctx.lineTo(-7,7);ctx.closePath();ctx.fillStyle=GOLD;ctx.strokeStyle='#202638';
        ctx.lineWidth=3;ctx.fill();ctx.stroke();ctx.restore();
      }
    }
    drawPlayer(ctx,{x:160,y:160},heading,12);ctx.restore();
  }
  function drawFull(player,cars) {
    const width=1280,height=800,scale=.97,cx=550,cy=410;
    mapCtx.clearRect(0,0,width,height);
    mapCtx.fillStyle='#171f32';mapCtx.fillRect(0,0,width,height);
    const project=(x,z)=>({x:cx+x*scale,y:cy+z*scale});
    drawBase(mapCtx,city,project,scale,true);
    for(const car of cars){
      const p=project(car.position.x,car.position.z);mapCtx.fillStyle='#fa8c75';mapCtx.beginPath();
      mapCtx.arc(p.x,p.y,2.7,0,Math.PI*2);mapCtx.fill();
    }
    for(const district of DISTRICTS) {
      const p=project(district.x,district.z);
      mapCtx.font='bold 13px Arial';mapCtx.textAlign='center';
      const textWidth=mapCtx.measureText(district.id).width;
      mapCtx.fillStyle='#222638e6';mapCtx.fillRect(p.x-textWidth/2-12,p.y-12,textWidth+24,25);
      mapCtx.strokeStyle='#d9c092';mapCtx.lineWidth=1;mapCtx.strokeRect(p.x-textWidth/2-12,p.y-12,textWidth+24,25);
      mapCtx.fillStyle=INK;mapCtx.fillText(district.id,p.x,p.y+5);
    }
    for(const job of STORY)mark(mapCtx,project,job.giverAt,'#d8a969',6);
    for (const landmark of city.geography.landmarks) {
      const point = project(landmark.x, landmark.z);
      if (landmark.kind === 'tower') { point.x += 8;point.y += 44; }
      const label = `${landmark.kind === 'park' ? '✿' : landmark.kind === 'stadium' ? '◉' : '◆'} ${landmark.name}`;
      mapCtx.font = '11px Arial';
      mapCtx.textAlign = 'center';
      mapCtx.fillStyle = '#181e2de8';
      const width = mapCtx.measureText(label).width + 10;
      mapCtx.fillRect(point.x - width / 2, point.y - 23, width, 16);
      mapCtx.fillStyle = '#fff0d3';
      mapCtx.fillText(label, point.x, point.y - 11);
    }
    drawMarkers(mapCtx,project,true);
    const position=player.car?.position||player.position;
    drawPlayer(mapCtx,project(position.x,position.z),player.car?.heading??player.heading,11);
    mapCtx.textAlign='left';mapCtx.fillStyle=INK;mapCtx.font='bold 14px Arial';
    mapCtx.fillText('FOUR DISTRICTS. ONE EVENING.',70,300);
    mapCtx.font='12px Arial';
    DISTRICTS.forEach((district,index)=>{
      const y=332+index*27;
      mapCtx.fillStyle=DISTRICT_COLORS[district.type];
      mapCtx.fillRect(70,y-10,9,9);
      mapCtx.fillStyle=MUTED;
      mapCtx.fillText(`${String(index+1).padStart(2,'0')}  ${district.id} / ${district.type}`,87,y);
    });
    mapCtx.fillStyle=GOLD;mapCtx.fillText('N',1080,592);
    mapCtx.strokeStyle=GOLD;mapCtx.lineWidth=2;mapCtx.beginPath();
    mapCtx.moveTo(1077,611);mapCtx.lineTo(1085,602);mapCtx.lineTo(1093,611);
    mapCtx.moveTo(1085,602);mapCtx.lineTo(1085,640);mapCtx.stroke();
    mapCtx.fillStyle=MUTED;mapCtx.fillText('0                 100 m',1050,704);mapCtx.fillRect(1050,682,97,2);
  }
  function drawStory(progress,cash){
    const list=document.getElementById('story-list');
    list.replaceChildren();
    const heading=document.createElement('h3');heading.textContent='THE DEBT / STORY';list.append(heading);
    const wallet=document.createElement('p');
    wallet.textContent=`$${cash.toLocaleString('en-US')} / ${progress.respect} REP`;list.append(wallet);
    STORY.forEach((job,index)=>{
      const item=document.createElement('p');
      item.className=index<progress.index?'done':index===progress.index?'open':'';
      item.textContent=`${index<progress.index?'✓':index===progress.index?'◆':'○'} ${job.title}`;
      list.append(item);
    });
  }
  return {draw,drawFull,drawStory,connect(state){game=state;}};
}
