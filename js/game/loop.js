// Super V: Shadowbound · js/game/loop.js: the fixed-step update, tutorial signs and drawing.
// The js/game/ files share one global scope and load in order (see index.html): code that runs at load
// may only use names from this file or earlier ones; anything inside a function can use any of them.
'use strict';
// Game Loop
function update(dt){
 worldFrame++;if(view!=='playing')return;
 levelElapsed+=dt;if(assistOn())levelAssisted=true;if(!assistOn('timer'))levelTime=Math.max(0,levelTime-dt);runePulse=Math.max(0,runePulse-dt);
 for(const plat of level.platforms)if(plat.moving){plat.prevX=plat.x;plat.x=plat.homeX+Math.sin(worldFrame*.025+plat.phase)*32;plat.deltaX=plat.x-plat.prevX}
 // runes are in route order; passing one anchors your checkpoint there
 let newRune=null;
 for(const r of level.runes){if(r.active)continue;const reached=level.vertical?Math.abs(player.x+player.w/2-r.x)<24&&Math.abs(player.y+player.h-(r.baseY-9))<20:player.x>=r.x;if(reached){r.active=true;newRune=r}}
 if(newRune){level.checkpointActive=true;level.checkpoint=level.vertical?newRune.x+6:newRune.x-10;level.checkpointY=level.vertical?newRune.baseY-9-player.h:level.floor-player.h;toast('RUNE CHECKPOINT · Progress anchored',true);sfx('checkpoint')}
 if(player.respawnPending){
  player.deathTimer-=dt;
  if(player.deathTimer<=0){
   player.respawnPending=false;player.dead=false;player.health=maxHealth();if(level.tide)tideToLow();player.x=level.checkpoint;player.y=level.checkpointY-2;
   player.vx=0;player.vy=0;player.onGround=false;player.jumps=0;player.riding=null;player.invuln=1.1;
   runePulse=.75;sfx('checkpoint');toast('RUNE RESPAWN · SOUL RESTORED',true)
  }
 }
 movePlayer(dt);
 updateTide(dt);recordGhost();progress.add('playTime',dt);
 for(const tile of level.crumbleTiles){
  if(tile.gone)continue;
  const standing=player.onGround&&player.x+player.w>tile.x&&player.x<tile.x+tile.w&&Math.abs(player.y+player.h-tile.y)<2;
  tile.timer=standing?tile.timer+dt:0;
  if(tile.timer>=.55){tile.gone=true;level.solids=level.solids.filter(r=>r!==tile);level.floorSegments=level.floorSegments.filter(r=>r!==tile);level.gaps.push({x:tile.x,w:tile.w});player.onGround=false;player.vy=1;bakeStaticLevel();sfx('crumble')}
 }
 updateEntities(dt);
 if(mode.nextBossIn>0){mode.nextBossIn-=dt;if(mode.nextBossIn<=0){boss=makeBoss({hp:20,cool:.8,pace:.8,title:'ASCENDED KNIGHT',quake:true});sfx('phase');shake=6;toast('ASCENDED KNIGHT · Faster and stronger',true)}}
 if(level.spireChase&&level.spireChase.active&&!player.dead){
  const chase=level.spireChase;chase.remaining-=dt;chase.voidY-=chase.speed*dt;
  if(chase.remaining<=0||player.y+player.h>=chase.voidY)resetSpireChase()
 }
 updateCamera(dt);
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;if(p.life<=0)particles.splice(i,1)}
 for(let i=afterimages.length-1;i>=0;i--){afterimages[i].life-=dt;if(afterimages[i].life<=0)afterimages.splice(i,1)}
 if(levelTime<=0&&!player.dead){hurt(false,'time');if(!player.dead)levelTime=baseLevelTime()}
 if(boss&&boss.hp<=0&&!boss.dying){boss.dying=true;boss.deathTimer=.6;boss.deathParticleTimer=0;boss.swing=0;sfx('death')}
 if(boss&&boss.dying){
  boss.deathTimer-=dt;boss.deathParticleTimer-=dt;
  if(boss.deathParticleTimer<=0&&boss.deathTimer>0){spawnBurst(boss.x+boss.w/2,level.floor-36,4,palette.violet);boss.deathParticleTimer=.07}
  if(boss.deathTimer<=0&&boss.mini){score(1000);spawnBurst(boss.x+boss.w/2,level.floor-40,30,palette.violet);boss=null;flash=settings.reduce?.15:.4;flashColor='#ffffff';shake=Math.max(shake,6);progress.add('enemies');toast('GUARDIAN FALLS · The way is open',true)}
  else if(boss.deathTimer<=0){score(2500);spawnBurst(boss.x+boss.w/2,level.floor-40,45,palette.violet);boss=null;slow=.25;setTimeout(()=>slow=1,950);flash=settings.reduce?.25:.75;flashColor='#ffffff';shake=Math.max(shake,8);progress.add('bosses');if(mode.type==='bossrush')bossRushNext();else if(!safeStore.get('bossRushHint',false)){safeStore.set('bossRushHint',true);setTimeout(()=>toast('BOSS RUSH UNLOCKED · find it in Game Modes',true),900)}if(mode.type==='story')safeStore.set('unlocked',Math.max(safeStore.get('unlocked',0),2))}
 }
 const reachedGoal=level.vertical?Math.abs(player.x+player.w/2-level.goalX)<20&&Math.abs(player.y+player.h/2-level.goalY)<26:player.x>level.goal;
 if(!player.dead&&reachedGoal){
  if(boss){player.x=level.goal;if(boss.hp>0)toast(boss.mini?'The guardian bars the way.':'The knight still stands.')}
  else if(level.vertical&&!(level.spireChase&&level.spireChase.active))beginSpireChase();
  else nextLevel()
 }
 updateHUD()
}
// Tutorial signposts: realm 1 only. Each bubble names the button for the device the player is using right now.
const TOUCH_LABELS={jump:'↑',slash:'A',bolt:'B',dash:'✦',left:'←',right:'→'};
function actLabel(a){return lastInput==='pad'?padLabel(padMap[a][0]):lastInput==='touch'?TOUCH_LABELS[a]:primaryKey(a)}
const SIGNS=[
 {col:3,text:k=>[`${k('jump')} JUMP`,`${k('jump')} AGAIN IN THE AIR TO DOUBLE JUMP`]},
 {col:6,text:()=>['SPIKES HURT','JUMP OVER THEM']},
 {col:10,text:k=>[`JUMP AND ${k('slash')} SLASH CRACKED BLOCKS`,'? BLOCKS HIDE SOULS']},
 {col:14,text:()=>['LAND ON A SOLDIER TO STOMP IT','CHAIN STOMPS FOR A COMBO']},
 {col:18,text:k=>['CRAWLERS ARE SPIKY',`DON'T STOMP · ${k('slash')} SLASH THEM`]},
 {col:24,text:()=>['TOUCH THE RUNE','IT SAVES YOUR CHECKPOINT']},
 {col:26,text:k=>[`${k('dash')} DASH ACROSS WIDE GAPS`,'THE RING ON THE HUD SHOWS WHEN IT IS READY']},
 {col:30,text:k=>[`${k('bolt')} SHADOW BOLT HITS FROM AFAR`,'IT COSTS MANA · ARCHERS AHEAD']},
 {col:45,text:()=>['! MEANS A SOLDIER SEES YOU','IT CHARGES NEXT · JUMP AND STOMP IT']}
];
const signAlpha=SIGNS.map(()=>0);
function signsActive(){return settings.signs&&mode.type==='story'&&levelIndex===0&&view!=='title'}
function drawSigns(){
 if(!signsActive())return;
 const px=player.x+player.w/2;let near=-1,best=58;
 SIGNS.forEach((sg,i)=>{const d=Math.abs(sg.col*C.TILE+12-px);if(d<best){best=d;near=i}});
 ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
 SIGNS.forEach((sg,i)=>{
  signAlpha[i]+=((i===near&&!player.dead?1:0)-signAlpha[i])*(settings.reduce?1:.14);
  const sx=Math.round(sg.col*C.TILE+12-camera.x),fy=Math.round(level.floor-camera.y);
  if(sx<-120||sx>C.W+120)return;
  ctx.fillStyle='#5b4330';ctx.fillRect(sx-1,fy-16,3,16);
  ctx.fillStyle=i===near?'#c9a36a':'#8a6a45';ctx.fillRect(sx-7,fy-22,15,9);
  ctx.fillStyle='#2a1c12';ctx.font='700 7px system-ui';ctx.fillText('?',sx+.5,fy-17.5);
  const a=signAlpha[i];if(a<.03)return;
  const lines=sg.text(actLabel);ctx.font='700 8px system-ui';
  const w=Math.ceil(Math.max(...lines.map(l=>ctx.measureText(l).width)))+14,h=lines.length*11+8;
  const bx=clamp(sx-w/2,4,C.W-w-4),by=fy-30-h-(1-a)*4;
  ctx.globalAlpha=a;ctx.fillStyle='rgba(14,9,28,.9)';ctx.fillRect(bx,by,w,h);
  ctx.strokeStyle=settings.contrast?'#ffe66d':'#a78bfa';ctx.lineWidth=1;ctx.strokeRect(bx+.5,by+.5,w-1,h-1);
  ctx.fillStyle='rgba(14,9,28,.9)';ctx.fillRect(clamp(sx-3,bx+3,bx+w-9),by+h,6,4);
  lines.forEach((l,j)=>{ctx.fillStyle=j?'#c4b5fd':'#fff7d6';ctx.fillText(l,bx+w/2,by+9+j*11)});
  ctx.globalAlpha=1;
 });
 ctx.restore();
}
function draw(){ctx.save();if(shake>0){ctx.translate(rand(-shake,shake),rand(-shake,shake));shake*=.84;if(shake<.15)shake=0}drawLevel();drawSigns();drawGhost();for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;if(p.text){ctx.font='bold '+p.size+'px system-ui';ctx.fillText(p.text,p.x-camera.x,p.y-camera.y)}else ctx.fillRect(p.x-camera.x,p.y-camera.y,p.size,p.size)}ctx.globalAlpha=1;
 afterimages.forEach(a=>{ctx.globalAlpha=a.life*1.7;ctx.fillStyle='#a78bfa';ctx.fillRect(a.x-camera.x,a.y-camera.y,player.w,player.h)});ctx.globalAlpha=1;
 if(debug){ctx.strokeStyle='#62f8e9';ctx.lineWidth=1;ctx.strokeRect(player.x-camera.x,player.y-camera.y,player.w,player.h);enemies.forEach(e=>e.alive&&ctx.strokeRect(e.x-camera.x,e.y-camera.y,e.w,e.h));ctx.fillStyle='#fff';ctx.font='10px monospace';ctx.fillText('FPS '+fps+' · x '+Math.round(player.x)+' · entities '+(enemies.length+projectiles.length),8,258)}
 ctx.restore();
 // full-screen flash: red when hurt, white on the final boss blow
 if(flash>.01){ctx.globalAlpha=Math.min(1,flash);ctx.fillStyle=flashColor;ctx.fillRect(0,0,C.W,C.H);ctx.globalAlpha=1;flash*=.86}else flash=0}
function frame(ts){requestAnimationFrame(frame);pollGamepad();const delta=Math.min(.1,(ts-last)/1000||0);last=ts;watchPerf(delta);if(view==='paused'||view==='result')drawPortraits();fpsClock+=delta;frames++;if(fpsClock>=.5){fps= Math.round(frames/fpsClock);frames=0;fpsClock=0}if(view==='playing'){acc+=delta*slow*(mode.twist==='swift'?1.35:1)*(assistOn('speed')?settings.assist.speed:1);let steps=0;while(acc>=1/60&&steps<6){if(hitStop>0)hitStop=Math.max(0,hitStop-1/60);else update(1/60);acc-=1/60;steps++}if(steps>=6)acc=0}else acc=0;draw()}
function resize(){const dpr=liteActive?1:Math.min(devicePixelRatio||1,2),w=Math.round(C.W*dpr),h=Math.round(C.H*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,100));document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='playing')pauseGame()});
