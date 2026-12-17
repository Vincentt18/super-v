// Super V: Shadowbound · js/game/levels.js: building realms, grades, the spire escape, the tide and the camera.
// The js/game/ files share one global scope and load in order (see index.html): code that runs at load
// may only use names from this file or earlier ones; anything inside a function can use any of them.
'use strict';
// Playtest log (js/playtest.js) and save codes (js/save.js)
const playtest=window.createSuperVPlaytest({store:safeStore,realms:levelDefs,formatTime:formatRunTime}),saves=window.createSuperVSave();
let level={};
function buildLevel(index){
 levelIndex=index===SECRET?SECRET:clamp(index,0,levelDefs.length-1);const hardMode=mode.type==='story'&&settings.hard&&safeStore.get('hardUnlocked',false);
 const d=realmDef(levelIndex),map=hardMode&&d.hardMap?d.hardMap:d.map,cols=Math.max(...map.map(row=>row.length));
 level={...d,width:cols*C.TILE,height:map.length*C.TILE,hard:hardMode,solids:[],oneways:[],platforms:[],gaps:[],floorSegments:[],questionBlocks:[],crackedBlocks:[],crumbleTiles:[],fogZones:[],windZones:[],runes:[],checkpoint:55,checkpointY:d.floor-player.h,checkpointActive:false,goal:cols*C.TILE-72,goalX:cols*C.TILE-60,goalY:d.floor-player.h,spireChase:null,tide:d.tide?{clock:-3,low:d.floor+30,high:d.floor-48,y:d.floor+30,state:'low',warning:false,countdown:0}:null};levelDamage=0;levelVoidCaught=false;ghostRec=[];
 enemies=[];items=[];hazards=[];projectiles.length=0;boss=null;
 const ground=map[map.length-1]||'';
 for(let c=0;c<cols;c++){const ch=ground[c]||'.',x=c*C.TILE; if(ch==='#'||ch==='~'){const tile={x,y:level.floor,w:C.TILE,h:90,kind:'floor',crumble:ch==='~',timer:0};level.floorSegments.push(tile);level.solids.push(tile);if(tile.crumble)level.crumbleTiles.push(tile)}else level.gaps.push({x,w:C.TILE})}
 for(let r=0;r<map.length-1;r++)for(let col=0;col<map[r].length;col++){
  const ch=map[r][col],x=col*C.TILE,y=r*C.TILE-12;
  if(ch==='.'||ch==='#'||ch==='~')continue;
  if(ch==='='){const tile={x,y:y+14,w:C.TILE,h:10};level.oneways.push(tile);level.platforms.push(tile);continue}
  if(ch==='M'){const plat={x,y:y+14,w:72,h:9,moving:true,homeX:x,prevX:x,deltaX:0,phase:col*.7};level.platforms.push(plat);continue}
  if(ch==='Q'){level.questionBlocks.push({x,y,w:C.TILE,h:C.TILE,kind:'question',question:true,used:false});continue}
  if(ch==='X'){const block={x,y,w:C.TILE,h:C.TILE,kind:'cracked'};level.crackedBlocks.push(block);level.solids.push(block);continue}
  if(ch==='^'){hazards.push({x,y:y+10,w:C.TILE,h:18,type:'spikes',t:0});continue}
  if(ch==='D'){hazards.push({x,y:y-12,w:20,h:22,type:'falling',triggered:false,rest:false,vy:0});continue}
  if(ch==='B'){hazards.push({x,y,anchorX:x+12,anchorY:y+8,length:62,angle:0,phase:col*.31,type:'blade',t:0});continue}
  if(ch==='f'){level.fogZones.push({x,w:5*C.TILE});continue}
  if(ch==='R'){level.runes.push({x:x+(level.vertical?36:12),baseY:y+(level.vertical?23:24),active:false});continue}
  // > and <: a crosswind (4 tiles wide, 2.5 high, from this tile) blowing right or left
  if(ch==='>'||ch==='<'){level.windZones.push({x,y:r*C.TILE,w:4*C.TILE,h:2.5*C.TILE,force:ch==='>'?175:-190});continue}
  if(ch==='G'){level.goal=x;level.goalX=x+12;level.goalY=y+12;continue}
  if(ch==='U'){enemies.push({x,y:level.floor-20,w:17,h:22,type:'drowned',dir:-1,speed:32*(hardMode?1.2:1),min:x-110,max:x+110,t:0,baseY:level.floor-20,alive:true,hp:2,hit:0,dormant:true});continue}
  // s: a calm soldier that never charges (the tutorial's first enemy)
  if(ch==='S'||ch==='s'||ch==='W'||ch==='C'||ch==='A'){
   const type={S:'soldier',s:'soldier',W:'wisp',C:'crawler',A:'archer'}[ch],enemyY=type==='wisp'?y:level.vertical?y+14-25:level.floor-25;
   if(level.vertical&&(type==='soldier'||type==='archer')){const support={x,y:y+14,w:C.TILE,h:10};level.oneways.push(support);level.platforms.push(support)}
   enemies.push({x,y:enemyY,w:type==='crawler'?20:type==='wisp'?15:17,h:type==='wisp'?17:25,type,dir:col%2?1:-1,speed:(type==='wisp'?34:type==='crawler'?26:36)*(hardMode?1.2:1),min:x-3*C.TILE,max:x+3*C.TILE,t:0,baseY:enemyY,shot:1.2,alive:true,hp:type==='wisp'?1:hardMode?3:2,hit:0,calm:ch==='s'});continue
  }
  const itemType={o:'coin','*':'star',H:'health',N:'mana',F:'form',L:'life'}[ch];
  if(itemType)items.push({x:x+12,y:y+12,type:itemType,got:false,hidden:itemType==='star'});
 }
 if(!level.runes.length)level.runes.push({x:cols*C.TILE*.45,baseY:d.floor,active:false});
 level.runes.sort((a,b)=>level.vertical?b.baseY-a.baseY:a.x-b.x);
 for(const block of level.questionBlocks)level.solids.push(block);
 level.coinTotal=items.filter(it=>it.type==='coin').length;
 level.arenaX=level.goal-105;
 if(d.boss)boss=makeBoss(hardMode?{hp:18,cool:.9,quake:true}:{hp:12,cool:1.25});
 else if(d.guardian)boss=makeBoss({...d.guardian,mini:true,hp:Math.ceil(d.guardian.hp*(hardMode?1.5:1)),cool:d.guardian.cool*(hardMode?.85:1)});
 bakeStaticLevel();
 player.x=45;player.y=level.floor-player.h;player.vx=0;player.vy=0;player.health=maxHealth();player.dead=false;player.respawnPending=false;player.invuln=.7;player.mana=Math.max(player.mana,55);player.jumps=0;player.form=0;player.squashX=1;player.squashY=1;
 levelTime=baseLevelTime();levelElapsed=0;levelAssisted=false;lastRunTimeHudTick=-1;lastDashRingFill='';camera.x=0;camera.y=level.vertical?Math.max(0,level.height-C.H):0;checkpointScore=scoreValue;levelCoinCount=0;levelStarFound=false;audio.resetMusic();
 toast(`REALM ${index+1} · ${d.name}`);updateHUD()
}
// patterns: 0 ember, 1 spikes, 2 shift (teleport and slash), 3 quake. The knight uses them all in order; guardians (mini) use a few.
function makeBoss(o){const patterns=o.patterns||(o.quake?[0,1,2,3]:[0,1,2]);return {x:level.arenaX,y:level.floor-56,w:38,h:56,hp:o.hp,maxHp:o.hp,t:0,cool:o.cool,pace:o.pace||1,quake:patterns.includes(3),title:o.title||'SHADOW KNIGHT',mini:!!o.mini,hue:o.hue||0,patterns,step:o.mini?-1:2,face:-1,hit:0,slashCD:0,boltCD:0,windup:0,pendingPattern:-1,spikeTargets:[],teleportTarget:0,teleportFace:-1,swing:0,swingHit:false}}
function bakeStaticLevel(){const layer=document.createElement('canvas');layer.width=level.width;layer.height=Math.max(C.H,level.height);const c=layer.getContext('2d');
 for(const g of level.gaps){c.fillStyle='#07070c';c.fillRect(g.x,level.floor,g.w,100);for(let x=g.x;x<g.x+g.w;x+=8){c.fillStyle='#7d56ab';c.fillRect(x,level.floor,4,2)}}
 for(const r of level.floorSegments){c.fillStyle=r.crumble?'#382b43':level.theme==='forest'?'#172d2c':level.theme==='crypt'?'#132430':level.theme==='void'?'#1d1030':'#211b2c';c.fillRect(r.x,r.y,r.w,r.h);for(let x=Math.floor(r.x/24)*24;x<r.x+r.w;x+=24){c.fillStyle=r.crumble?'#96617a':'#342947';c.fillRect(x,r.y,23,4);c.fillStyle='#171421';c.fillRect(x+2,r.y+7,2,7);c.fillRect(x+15,r.y+12,5,2);if(r.crumble){c.strokeStyle='#e99aa6';c.beginPath();c.moveTo(x+7,r.y+5);c.lineTo(x+13,r.y+14);c.lineTo(x+10,r.y+21);c.stroke()}}}
 for(const p of level.platforms){if(p.moving)continue;c.fillStyle='#3d3150';c.fillRect(p.x,p.y,p.w,p.h);c.fillStyle='#a78bfa';c.fillRect(p.x,p.y,p.w,2);c.fillStyle='#171421';for(let x=p.x+8;x<p.x+p.w;x+=19)c.fillRect(x,p.y+5,3,3)}
 for(const q of level.questionBlocks){c.fillStyle=q.used?'#393044':'#443157';c.fillRect(q.x,q.y,q.w,q.h);c.strokeStyle='#c2a3ff';c.strokeRect(q.x+.5,q.y+.5,q.w-1,q.h-1);c.fillStyle=q.used?'#8f819d':'#f0d7ff';c.font='bold 17px sans-serif';c.fillText(q.used?'·':'?',q.x+5,q.y+19)}
 for(const b of level.crackedBlocks){c.fillStyle='#302838';c.fillRect(b.x,b.y,b.w,b.h);c.strokeStyle='#bd91ff';c.strokeRect(b.x+.5,b.y+.5,b.w-1,b.h-1);c.strokeStyle='#8c6ba9';c.beginPath();c.moveTo(b.x+5,b.y+4);c.lineTo(b.x+12,b.y+12);c.lineTo(b.x+8,b.y+19);c.stroke()}
 level.staticLayer=layer}
function realmGrade(){
 const total=Math.max(1,level.coinTotal||0),ratio=levelCoinCount/total;
 const left=levelTime/baseLevelTime(),grade=left>=.43&&ratio>=.55&&levelStarFound?'S':left>=.19&&ratio>=.3?'A':'B';
 if(levelAssisted)return {grade,ratio,bestTime:levelElapsed,assisted:true};
 const key='grade'+(levelIndex+1),statsKey='realmStats'+(levelIndex+1),old=safeStore.get(key,''),oldStats=safeStore.get(statsKey,null);const rank={B:1,A:2,S:3};
 const betterGrade=!old||rank[grade]>(rank[old]||0);
 const betterRun=grade===old&&(!oldStats||levelCoinCount>oldStats.coins||levelStarFound&&!oldStats.star);
 if(betterGrade||betterRun){safeStore.set(key,grade);safeStore.set(statsKey,{grade,coins:levelCoinCount,total:level.coinTotal,star:levelStarFound})}
 const timeKey='realmTime'+(level.hard?'Hard':'')+(levelIndex+1),oldTime=safeStore.get(timeKey,null),bestTime=oldTime===null?levelElapsed:Math.min(oldTime,levelElapsed);
 safeStore.set(timeKey,bestTime);
 return {grade,ratio,bestTime}
}
function formatRunTime(seconds){const whole=Math.floor(seconds),hundredths=Math.floor((seconds-whole)*100);return `${String(Math.floor(whole/60)).padStart(2,'0')}:${String(whole%60).padStart(2,'0')}.${String(hundredths).padStart(2,'0')}`}
function renderGrade(result){
 const report=$('#resultReport');report.hidden=false;
 $('#gradeLetter').textContent=result.grade;
 $('#gradeStar').textContent=levelStarFound?'★':'☆';
 $('#gradeCoinFill').style.width=`${Math.round(Math.min(1,result.ratio)*100)}%`;
 $('#gradeCoinLabel').textContent=`${levelCoinCount} / ${level.coinTotal} souls`;
}
function nextLevel(){
 if(mode.type!=='story'){finishMode();return}
 const result=realmGrade();if(!levelAssisted)progress.realmCleared({index:levelIndex,grade:result.grade,hard:level.hard,time:levelElapsed,damage:levelDamage,voidCaught:levelVoidCaught,mode:'story'});playtest.clear(levelIndex,levelElapsed);score(assistOn('timer')?0:Math.max(0,Math.floor(levelTime))*10);
 // this realm's score becomes souls for the Soul Shop: one per 1,000 points
 const scoreSouls=Math.floor(Math.max(0,scoreValue-checkpointScore)/1000);souls+=scoreSouls;
 // medals: earned in any unassisted story clear; hard clears fill a separate set. Each new one pays souls once
 const key=medalKey(levelIndex+1,level.hard),medals=safeStore.get(key,{}),newMedals=[];
 if(!levelAssisted){const got={untouched:levelDamage===0,souls:levelCoinCount>=level.coinTotal,par:levelElapsed<=parTime(level,level.hard)};for(const m of MEDALS)if(got[m.id]&&!medals[m.id]){medals[m.id]=true;newMedals.push(m.name);souls+=MEDAL_SOULS}if(newMedals.length){safeStore.set(key,medals);if(medalCount()>=MEDAL_TOTAL)progress.unlock('medal_master')}}
 const medalNote=newMedals.length?` · New ${level.hard?'hard ':''}medal${newMedals.length>1?'s':''}: ${newMedals.join(', ')} (+${newMedals.length*MEDAL_SOULS} souls)`:'';
 const resultNote=medalNote+(scoreSouls?` · +${scoreSouls} soul${scoreSouls>1?'s':''} from score`:'')+(levelAssisted?' · Assist on: records not saved.':'');
 saveRunProgress();
 if(levelIndex===SECRET){if(!levelAssisted)progress.unlock('void_walker');renderGrade(result);showResult('VOID CONQUERED',`The sanctum falls silent · ${formatRunTime(levelElapsed)} · ${level.hard?'Hard best':'Best'} ${formatRunTime(result.bestTime)}. Every shadow answers to you now.${resultNote}`,true);sfx('win');return}
 safeStore.set('unlocked',Math.max(safeStore.get('unlocked',0),levelIndex+1));
 if(levelIndex<levelDefs.length-1){view='result';$('#hud').classList.remove('active');$('#resultTitle').textContent='REALM CLEARED';$('#resultText').textContent=`Realm time ${formatRunTime(levelElapsed)} · ${level.hard?'Hard best':'Best'} ${formatRunTime(result.bestTime)} · ${assistOn('timer')?'No time limit':Math.ceil(levelTime)+' seconds remain'}.${resultNote}`;$('#resultEyebrow').textContent='A new path opens';renderGrade(result);$('#resultNext').textContent='NEXT REALM';$('#resultNext').onclick=()=>{buildLevel(levelIndex+1);playtest.start(levelIndex);view='playing';$('#hud').classList.add('active');showScreen('titleScreen');$('#titleScreen').classList.add('hidden')};showScreen('resultScreen');if(gsapOK)gsap.fromTo('#resultScreen .panel',{scale:.82,opacity:0},{scale:1,opacity:1,duration:.55,ease:'elastic.out(1,.7)'})}
 else{safeStore.set('unlocked',levelDefs.length);safeStore.set('hardUnlocked',true);const victory=()=>{renderGrade(result);showResult('VICTORY',`All realms restored · Final score ${String(scoreValue).padStart(6,'0')}. ${level.name} ${formatRunTime(levelElapsed)} · ${level.hard?'Hard best':'Best'} ${formatRunTime(result.bestTime)}.${resultNote}`,true);sfx('win')};playEnding(victory)}
}
function beginSpireChase(){
 // The summit portal collapses: a four-ledge escape route opens across the top of the spire toward a new portal on the far left.
 const sourceX=level.goalX,sourceY=level.goalY;
 const escapePlatforms=[{x:404,y:44,w:72},{x:276,y:60,w:64},{x:150,y:40,w:64},{x:12,y:50,w:88}].map(p=>({...p,h:10,temporary:true}));
 level.spireChase={active:true,sourceX,sourceY,escapePlatforms,voidY:player.y+player.h+110,remaining:16,speed:level.hard?30:24,startY:player.y};
 level.platforms.push(...escapePlatforms);
 level.checkpoint=sourceX-48;level.checkpointY=player.y;level.checkpointActive=true;
 level.goalX=56;level.goalY=32;
 toast('THE SPIRE BREAKS · Run left before the void rises',true);sfx('phase')
}
function resetSpireChase(){
 const chase=level.spireChase;if(!chase||!chase.active)return;
 chase.active=false;levelVoidCaught=true;level.platforms=level.platforms.filter(p=>!chase.escapePlatforms.includes(p));
 level.goalX=chase.sourceX;level.goalY=chase.sourceY;
 player.x=chase.sourceX-42;player.y=chase.startY;player.vx=0;player.vy=0;player.onGround=true;player.jumps=0;player.riding=null;
 toast('THE VOID TAKES YOU · Touch the portal to try again',true);
 hurt(true)
}
// Flooded Crypt tide: low → rising → high → falling, telegraphed by a countdown and a high-water mark
function tideTiming(){const t={L:level.tideLow?(level.hard?4.5:level.tideLow):level.hard?5:7,R:1.6,H:3.2,F:1.6};t.P=t.L+t.R+t.H+t.F;return t}
function updateTide(dt){const t=level.tide;if(!t)return;const {L,R,H,P}=tideTiming();t.clock+=dt;const c=Math.max(0,t.clock),ph=c%P;let state,y;
 if(t.clock<0||ph<L){state='low';y=t.low}else if(ph<L+R){state='rising';y=lerp(t.low,t.high,(ph-L)/R)}else if(ph<L+R+H){state='high';y=t.high}else{state='falling';y=lerp(t.high,t.low,(ph-L-R-H)/(P-L-R-H))}
 t.warning=state==='low'&&t.clock>=0&&ph>L-2.5;t.countdown=t.warning?Math.ceil(L-ph):0;
 if(state!==t.state){if(state==='rising'){sfx('tide');toast(level.theme==='void'?'THE VOID SWELLS · Get above it':'HIGH TIDE · Get above the water',true)}t.state=state}
 t.y=y;
 // remember the last ledge that stays dry at high tide, so the water can send you back there
 if(player.onGround&&!player.dead&&!(player.riding&&player.riding.moving)&&player.y+player.h<=t.high-6)t.safe={x:player.x,y:player.y};
 if(!player.dead&&player.y+player.h>y+4)waterHit()}
function waterHit(){if(assistOn('tide'))return;const spot=level.tide.safe;hurt(true,'water');if(player.dead||!spot)return;player.x=spot.x;player.y=spot.y;player.vx=0;player.vy=0;player.riding=null;player.invuln=1.2;toast('The tide drags you back to dry stone')}
function tideToLow(){const t=level.tide;if(!t)return;const {P}=tideTiming();t.clock=Math.max(0,Math.ceil(t.clock/P)*P);t.y=t.low;t.state='low';t.warning=false}
function recordGhost(){if(mode.type!=='timeattack')return;const index=Math.floor(levelElapsed*30);while(ghostRec.length/3<=index)ghostRec.push(Math.round(player.x),Math.round(player.y),player.face)}
function drawGhost(){if(!ghost||mode.type!=='timeattack'||view==='title')return;const f=ghost.frames,i=Math.min(Math.floor(levelElapsed*30),f.length/3-1)*3;if(i<0)return;
 const x=f[i]-camera.x+player.w/2,y=f[i+1]-camera.y,face=f[i+2]||1;ctx.save();ctx.globalAlpha=.4;ctx.fillStyle='#c4b5fd';ctx.shadowColor='#a78bfa';ctx.shadowBlur=10;ctx.translate(x,y);
 ctx.save();ctx.scale(face,1);ctx.fillRect(-6,9,12,13);ctx.fillRect(-5,-2,10,10);ctx.fillRect(-6,22,5,7);ctx.fillRect(1,22,5,7);ctx.restore();ctx.globalAlpha=.75;ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.fillText('GHOST',0,-6);ctx.restore()}
// Boss Rush: the three guardians, then the knight and his ascended form, all in the castle arena
const RUSH_FOES=[0,1,4].map(i=>({...levelDefs[i].guardian,mini:true})).concat([{hp:12,cool:1.25},{hp:20,cool:.8,pace:.8,title:'ASCENDED KNIGHT',quake:true}]);
function rushFoe(round){const f=RUSH_FOES[round-1];return f.title||'SHADOW KNIGHT'}
function spawnRushFoe(){boss=makeBoss(RUSH_FOES[mode.round-1]);sfx('phase');shake=6;if(!boss.mini)toast(boss.title+' · Fight '+mode.round+' of '+RUSH_FOES.length,true)}
function setupBossRush(){enemies=[];hazards=[];items=[];boss=makeBoss(RUSH_FOES[0]);player.x=level.arenaX-290;player.y=level.floor-player.h;level.checkpoint=player.x;level.checkpointY=level.floor-player.h;level.checkpointActive=true;level.goal=level.width+200;camera.x=clamp(player.x-170,0,Math.max(0,level.width-C.W))}
// between fights you get one point of health back, never a life
function bossRushNext(){if(mode.round<RUSH_FOES.length){mode.round++;mode.nextBossIn=1.6;player.health=Math.min(maxHealth(),player.health+1);toast(mode.round===RUSH_FOES.length?'THE KNIGHT RISES AGAIN':'NEXT · '+rushFoe(mode.round),true)}else finishMode()}
// Camera
const camera={x:0,y:0};function updateCamera(dt){const ease=1-Math.pow(.0005,dt),target=clamp(player.x-170+player.face*24,0,Math.max(0,level.width-C.W));camera.x=lerp(camera.x,target,ease);if(level.vertical){const topY=level.spireChase&&level.spireChase.active?-60:0,targetY=clamp(player.y+player.h/2-C.H*.55,topY,Math.max(0,level.height-C.H));camera.y=lerp(camera.y,targetY,ease)}else camera.y=lerp(camera.y,0,ease)}
