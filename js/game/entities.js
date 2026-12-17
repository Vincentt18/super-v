// Super V: Shadowbound · js/game/entities.js: enemies, the boss, projectiles and pickups.
// The js/game/ files share one global scope and load in order (see index.html): code that runs at load
// may only use names from this file or earlier ones; anything inside a function can use any of them.
'use strict';
// Entities
let enemies=[],items=[],hazards=[],boss=null;
const enemyBehaviors={
 // wisp: drifts, and when you pass beneath it shakes for a moment (the warning), dives to your height, then floats back up
 wisp(e,dt){const sw=e.swoop;
  if(sw){sw.t+=dt;
   if(sw.stage==='wind'){if(sw.t>=.45){sw.stage='dive';sw.t=0}}
   else if(sw.stage==='dive'){e.y+=(sw.ty-e.y)*Math.min(1,dt*7);if(sw.t>=.45){sw.stage='rise';sw.t=0}}
   else{e.y+=(e.baseY-e.y)*Math.min(1,dt*3);if(sw.t>=.8){e.swoop=null;e.swoopCD=2.4}}
   return}
  e.swoopCD=Math.max(0,(e.swoopCD||0)-dt);
  e.x+=e.dir*e.speed*dt;if(e.x<e.min||e.x>e.max){e.x=clamp(e.x,e.min,e.max);e.dir*=-1}
  e.y+=(e.baseY+Math.sin(e.t*3)*18-e.y)*Math.min(1,dt*8);
  const dx=player.x+player.w/2-(e.x+e.w/2),below=player.y-e.y;
  if(!player.dead&&e.swoopCD<=0&&Math.abs(dx)<36&&below>20&&below<130){e.swoop={stage:'wind',t:0,ty:Math.min(player.y+4,level.floor-e.h)};sfx('alert',1.25)}},
 archer(e,dt){e.x+=e.dir*e.speed*dt;if(e.x<e.min||e.x>e.max||!groundAhead(e)){e.x=clamp(e.x,e.min,e.max);e.dir*=-1}e.shot-=dt;if(e.shot<=0&&Math.abs(player.x-e.x)<220&&(!level.vertical||Math.abs(player.y+player.h/2-(e.y+e.h/2))<64)){e.shot=2.2;projectiles.push({x:e.x,y:e.y+10,vx:Math.sign(player.x-e.x)*110,vy:-15,life:2,team:'enemy',type:'arrow'})}},
 // soldier: spots you ahead of it, stops for a beat with a "!" (the warning), then charges until it loses sight of you
 soldier(e,dt){const dx=player.x+player.w/2-(e.x+e.w/2),sees=!e.calm&&!player.dead&&dx*e.dir>0&&Math.abs(dx)<120&&Math.abs(player.y+player.h-(e.y+e.h))<30;
  e.cool=Math.max(0,(e.cool||0)-dt);
  if(e.alert>0){e.alert-=dt;if(e.alert<=0)e.charging=true;return}
  if(!e.charging&&sees&&e.cool<=0){e.alert=.4;sfx('alert');return}
  if(e.charging&&!sees){e.charging=false;e.cool=1.2}
  const ox=e.x;e.x+=e.dir*e.speed*(e.charging?2.3:1)*dt;
  if(e.x<e.min||e.x>e.max||!groundAhead(e)){e.x=e.charging?ox:clamp(e.x,e.min,e.max);if(!e.charging)e.dir*=-1}},
 crawler(e,dt){e.x+=e.dir*e.speed*dt;if(e.x<e.min||e.x>e.max||!groundAhead(e))e.dir*=-1},
 // drowned: lies still on the crypt floor at low tide, then floats up with the water and drifts toward you
 drowned(e,dt){const t=level.tide,up=!!t&&t.state!=='low';e.dormant=!up;
  if(up){const target=t.y-e.h+5+Math.sin(e.t*4)*2;e.y+=(target-e.y)*Math.min(1,dt*3);const dx=player.x-e.x;if(Math.abs(dx)<240&&Math.abs(dx)>4)e.dir=Math.sign(dx);e.x=clamp(e.x+e.dir*e.speed*.85*dt,e.min,e.max)}
  else e.y+=(e.baseY-e.y)*Math.min(1,dt*2.5)}
};
function updateEntities(dt){
 if(player.dead)return;
 for(const e of enemies){
  if(!e.alive||!inCamera(e.x,e.w))continue;
   e.t+=dt;e.hit=Math.max(0,e.hit-dt);
   if(e.riding&&Math.abs(e.y+e.h-e.riding.y)<=2)e.x+=e.riding.deltaX||0;
   else e.riding=null;
   if(!e.riding)e.riding=level.platforms.find(plat=>plat.moving&&Math.abs(e.y+e.h-plat.y)<=2&&e.x+e.w>plat.x&&e.x<plat.x+plat.w)||null;
   enemyBehaviors[e.type](e,dt);
  if(level.theme==='forest'&&level.fogZones.some(z=>e.x>=z.x&&e.x<z.x+z.w))e.speed=e.type==='wisp'?25:28;
  else e.speed=(e.type==='wisp'?34:e.type==='crawler'?26:e.type==='drowned'?32:36)*(level.hard?1.2:1);
  const enemyDx=e.x+e.w/2-(player.x+player.w/2),slashRange=enemyDx*player.face>0&&Math.abs(enemyDx)<38&&Math.abs(e.y-(player.y+12))<28;
  if(player.slash>0&&slashRange&&e.lastSlashSerial!==player.slashSerial){e.lastSlashSerial=player.slashSerial;e.hp--;e.hit=.14;hitStop=Math.max(hitStop,.06);shake=Math.max(shake,2.2);spawnBurst(e.x+e.w/2,e.y+e.h/2,6,'#ffffff');sfx('slash');if(e.hp<=0){e.alive=false;progress.add('enemies');score(120);spawnBurst(e.x,e.y+e.h/2,8,palette.bright)}continue}
  // near: the old generous box, for the player's own stomps and dashes; touching: real overlap with a little leeway, for damage
  if(Math.abs(e.x-player.x)<28&&Math.abs(e.y-player.y)<34){
   if(e.dormant)continue;
   const touching=player.x+player.w>e.x+3&&player.x<e.x+e.w-3&&player.y+player.h>e.y+3&&player.y<e.y+e.h-2;
   if(player.vy>80&&player.y+player.h<e.y+12&&e.type!=='crawler'){e.alive=false;progress.add('enemies');progress.add('stomps');player.vy=-260;player.jumps=1;player.stompCombo++;player.squashX=.85;player.squashY=1.2;hitStop=Math.max(hitStop,.035);score(150+player.stompCombo*25);sfx('stomp',1+Math.min(player.stompCombo,6)*.12);if(player.stompCombo>1)floatText(player.x,player.y-6,'×'+player.stompCombo)}
   else if(player.dash>0){if(e.type==='crawler'||e.lastDashSerial===player.dashSerial)continue;e.lastDashSerial=player.dashSerial;e.hp--;e.hit=.14;hitStop=Math.max(hitStop,.035);if(e.hp<=0){e.alive=false;progress.add('enemies');score(120);spawnBurst(e.x,e.y+e.h/2,8,palette.violet)}}
   else if(e.type==='crawler'&&player.slash>0)continue;
   else if(touching)hurt()
  }
 }
 for(const p of projectiles){
  p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;
  if(p.gravity)p.vy+=p.gravity*dt;
  if(p.team==='player'){
  for(const e of enemies){if(e.alive&&e.type!=='crawler'&&Math.abs(p.x-e.x)<15&&Math.abs(p.y-e.y)<22){e.hp--;e.hit=.14;p.life=0;hitStop=Math.max(hitStop,.035);if(e.hp<=0){e.alive=false;progress.add('enemies');score(125);spawnBurst(e.x,e.y,9,palette.violet)}break}}
   if(p.life>0&&boss&&Math.abs(p.x-bossCenterX())<35&&Math.abs(p.y-boss.y)<50&&boss.boltCD<=0){boss.hp--;boss.boltCD=.38;p.life=0;boss.hit=.13;hitStop=Math.max(hitStop,.045);shake=4}
  }else if(Math.abs(p.x-player.x)<14&&Math.abs(p.y-player.y)<20){p.life=0;hurt()}
 }
 for(let i=projectiles.length-1;i>=0;i--)if(projectiles[i].life<=0)projectiles.splice(i,1);
 for(const it of items){
  if(it.got||Math.abs(player.x-it.x)>=16||Math.abs(player.y-it.y)>=27)continue;
  it.got=true;
  if(it.type==='coin'){coins++;if(!it.bonus)levelCoinCount++;souls++;progress.add('souls');score(100);coinChain=worldFrame-lastCoinFrame<40?Math.min(coinChain+1,7):0;lastCoinFrame=worldFrame;sfx('coin',Math.pow(2,coinChain/6));floatText(it.x,it.y,'+100');if(gsapOK)gsap.fromTo('#coinIcon',{rotation:0},{rotation:360,duration:.3,transformOrigin:'50% 50%'})}
  else if(it.type==='star'){levelStarFound=true;score(1000);toast('SECRET STAR · +1000',true);sfx('power')}
  else{
   if(it.type==='health')player.health=Math.min(maxHealth(),player.health+1);
   if(it.type==='mana')player.mana=Math.min(manaMax(),player.mana+55);
   if(it.type==='form')player.form=8;
   if(it.type==='life')player.lives++;
   score(250);sfx('power');const notices={health:'HEALTH CRYSTAL · +1 HEALTH',mana:'MANA POTION · +55 MANA',form:'SHADOW FORM · 8s INVINCIBLE',life:'1-UP HEART · EXTRA LIFE'};toast(notices[it.type]||'POWER AWAKENED',true)
  }
 }
 for(const h of hazards){h.t+=dt;if(h.life!==undefined)h.life-=dt;if(h.type==='spikes'&&player.x+player.w>h.x&&player.x<h.x+h.w&&player.y+player.h>h.y+h.h-9)hurt();if(h.type==='wave'){h.x+=h.vx*dt;if(player.x+player.w>h.x+2&&player.x<h.x+h.w-2&&player.y+player.h>h.y+4)hurt()}if(h.type==='blade'){h.angle=Math.sin(worldFrame*.025+h.phase)*.85;h.cx=h.anchorX+Math.sin(h.angle)*h.length;h.cy=h.anchorY+Math.cos(h.angle)*h.length;if(Math.abs(player.x+player.w/2-h.cx)<13&&Math.abs(player.y+player.h/2-h.cy)<15)hurt()}if(h.type==='falling'){if(!h.triggered&&Math.abs(player.x-h.x)<55){h.triggered=true;sfx('fall')}if(h.triggered&&!h.rest){h.vy+=480*dt;h.y+=h.vy*dt;if(h.y+h.h>=level.floor){h.y=level.floor-h.h;h.vy=0;h.rest=true;level.solids.push(h);sfx('crumble')}}if(!h.rest&&Math.abs(player.x-h.x)<h.w&&player.y+player.h>h.y&&player.y<h.y+h.h)hurt()}}
 hazards=hazards.filter(h=>h.life===undefined||h.life>0);
 if(boss&&boss.hp>0){
  boss.t+=dt;boss.hit=Math.max(0,boss.hit-dt);boss.boltCD=Math.max(0,boss.boltCD-dt);boss.face=player.x+player.w/2<bossCenterX()?-1:1;
  const phase=boss.hp<=boss.maxHp/2?2:1;if(boss.phase&&phase!==boss.phase){sfx('phase');shake=5}boss.phase=phase;boss.slashCD=Math.max(0,boss.slashCD-dt);
  const bossEngaged=Math.abs(player.x+player.w/2-bossCenterX())<=C.W*.6||boss.windup>0;
  if(bossEngaged&&!boss.seen&&boss.mini){boss.seen=true;boss.intro=1.1;toast('GUARDIAN · '+boss.title,true);sfx('phase')}
  if(boss.intro>0)boss.intro-=dt;
  else if(bossEngaged){boss.seen=true;
   boss.x+=Math.sign(player.x+player.w/2-bossCenterX())*Math.sin(boss.t*1.1)*(boss.phase===2?18:12)*dt;boss.cool-=dt;
   if(boss.windup>0){boss.windup-=dt;if(boss.windup<=0){
    if(boss.pendingPattern===0){const toward=boss.emberFace;for(let i=-1;i<=1;i++)projectiles.push({x:bossCenterX(),y:level.floor-28,vx:toward*(boss.phase===2?175:150)+i*55,vy:-145,gravity:500,life:1.5,team:'enemy',type:'ember'})}
    else if(boss.pendingPattern===1){for(const x of boss.spikeTargets)hazards.push({x,y:level.floor-25,w:20,h:25,type:'spikes',life:.8,t:0});boss.spikeTargets=[]}
    else if(boss.pendingPattern===2){boss.x=boss.teleportTarget-boss.w/2;boss.face=boss.teleportFace;boss.swing=.42;boss.swingHit=false;shake=4;sfx('boss')}
    else{shake=6;sfx('land');sfx('boss');for(const d of [-1,1])hazards.push({type:'wave',x:bossCenterX()-7,y:level.floor-14,w:14,h:14,vx:d*(boss.phase===2?230:200),life:2.6,t:0})}
    boss.cool=((boss.phase===2?.95:1.35)+boss.pendingPattern*.18)*boss.pace;boss.pendingPattern=-1;
  }}else if(boss.cool<=0){
   boss.step=(boss.step+1)%boss.patterns.length;boss.pendingPattern=boss.patterns[boss.step];boss.windup=(boss.phase===2?.38:.58)*(boss.pace<1?.9:1);
   if(boss.pendingPattern===1)boss.spikeTargets=[-1,0,1].map(i=>clamp(player.x+player.w/2-10+i*22,0,level.width-20));
   if(boss.pendingPattern===0)boss.emberFace=boss.face;
   if(boss.pendingPattern===2){boss.teleportFace=player.x+player.w/2<bossCenterX()?-1:1;boss.teleportTarget=clamp(player.x+player.w/2-boss.teleportFace*55,boss.w/2,level.width-boss.w/2)}
   sfx('boss')
   }
  }
  boss.swing=Math.max(0,boss.swing-dt);
  const bossDx=bossCenterX()-(player.x+player.w/2);
  if(boss.swing>0&&!boss.swingHit&&Math.abs(bossDx)<59&&Math.abs(player.y-boss.y)<50){boss.swingHit=true;if(player.dash<=0)hurt()}
  if(Math.abs(bossDx)<39&&Math.abs(player.y-boss.y)<50){
   if(player.slash>0&&bossDx*player.face>0){if(boss.slashCD<=0){boss.hp--;boss.hit=.18;boss.slashCD=.3;hitStop=Math.max(hitStop,.055);shake=5}}
   else if(player.dash<=0&&Math.abs(bossDx)<(boss.w+player.w)/2-2&&player.y+player.h>boss.y+4)hurt()
  }
 }
}
function bossCenterX(){return boss.x+boss.w/2}
function groundAhead(e){const x=e.x+(e.dir>0?e.w+5:-5),y=e.y+e.h+5,hasGround=surfaces=>surfaces.some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h+18);if(hazards.some(h=>h.type==='spikes'&&h.life===undefined&&x>=h.x&&x<=h.x+h.w&&Math.abs(h.y+h.h-(e.y+e.h))<14))return false;return hasGround(level.solids)||hasGround(level.oneways)||hasGround(level.platforms)}
// ? block drops: random in story; in the Daily they follow the date and the block's position, so everyone gets the same
function spawnReward(x,y){const types=['coin','coin','coin','health','mana','form','life'];let roll=Math.random();if(mode.type==='daily'){let h=2166136261;for(const ch of mode.date+':'+x+':'+y)h=Math.imul(h^ch.charCodeAt(0),16777619);roll=(h>>>0)/4294967296}const type=types[Math.floor(roll*types.length)];items.push({x:x+10,y:y-15,type,got:false,bonus:true})}
let scoreValue=0,bestScore=safeStore.get('best',0),coins=0,souls=safeStore.get('souls',0),levelCoinCount=0,levelStarFound=false,levelIndex=0,levelTime=C.LEVEL_TIME,levelElapsed=0,checkpointScore=0,worldFrame=0,lastRunTimeHudTick=-1,lastDashRingFill='';
function score(n){scoreValue+=n;if(scoreValue>bestScore){bestScore=scoreValue;$('#bestScore').textContent=String(bestScore).padStart(6,'0')}if(gsapOK)gsap.fromTo('#score',{scale:1.16},{scale:1,duration:.22,transformOrigin:'left center'})}
function saveRunProgress(){safeStore.set('best',bestScore);safeStore.set('souls',souls)}
function floatText(x,y,text){particles.push({x,y,vx:0,vy:-24,life:.8,max:.8,color:'#ffe29a',size:11,text})}
function particle(x,y,vx,vy,life,color,size=2){if(particles.length>=C.PARTICLE_CAP)particles.shift();particles.push({x,y,vx,vy,life,max:life,color,size})}
function spawnBurst(x,y,n,color){for(let i=0;i<n;i++)particle(x,y,rand(-65,65),rand(-90,30),rand(.2,.6),color,rand(1,3))}
const levelDefs=window.createSuperVLevels(),SECRET=5;
const realmDef=i=>i===SECRET?levelDefs.secret:levelDefs[i];
const secretOpen=()=>progress.isUnlocked('star_seeker')||safeStore.get('secretOpen',false);
