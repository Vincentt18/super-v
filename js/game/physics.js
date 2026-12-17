// Super V: Shadowbound · js/game/physics.js: player movement, damage and game-mode rules.
// The js/game/ files share one global scope and load in order (see index.html): code that runs at load
// may only use names from this file or earlier ones; anything inside a function can use any of them.
'use strict';
// Physics
const player={x:44,y:150,w:15,h:29,vx:0,vy:0,face:1,onGround:false,coyote:0,jumpBuffer:0,jumps:0,health:3,lives:3,mana:100,invuln:0,dash:0,dashCD:0,dashSerial:0,slash:0,slashCD:0,slashSerial:0,anim:0,form:0,stompCombo:0,dead:false,respawnPending:false,deathTimer:0,squashX:1,squashY:1};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,rand=(a,b)=>a+Math.random()*(b-a);
function movePlayer(dt){if(view!=='playing'||player.dead)return;const p=player;if(p.riding)p.x+=p.riding.deltaX||0;p.riding=null;const axis=(down('right')?1:0)-(down('left')?1:0),max=down('run')?C.RUN:C.WALK;
 if(axis){p.vx+=axis*1100*dt;p.face=axis}else p.vx*=Math.pow(.001,dt);
 const wind=level.windZones.find(z=>p.x+p.w>z.x&&p.x<z.x+z.w&&p.y+p.h>z.y&&p.y<z.y+z.h);
 if(wind)p.vx+=wind.force*dt;
 p.vx=clamp(p.vx,-max,max);
 if(tapped('jump'))p.jumpBuffer=C.BUFFER;else p.jumpBuffer=Math.max(0,p.jumpBuffer-dt);
 p.coyote=p.onGround?C.COYOTE:Math.max(0,p.coyote-dt);
 if(p.jumpBuffer>0&&(p.coyote>0||p.jumps<2)){p.vy=-C.JUMP;p.onGround=false;p.coyote=0;p.jumpBuffer=0;p.jumps++;p.squashX=.84;p.squashY=1.2;sfx('jump');progress.add('jumps');spawnBurst(p.x+p.w/2,p.y+p.h,6,palette.bright)}
 if(!down('jump')&&p.vy< -90)p.vy=-90;
 if(tapped('slash')&&p.slashCD<=0){p.slash=.18;p.slashCD=.34;p.slashSerial++;sfx('slash');for(let i=0;i<5;i++)particle(p.x+p.w/2+p.face*14,p.y+13,rand(-30,60),rand(-100,30),.22,palette.bright,2);for(let i=level.crackedBlocks.length-1;i>=0;i--){const b=level.crackedBlocks[i];if((p.x+p.w/2-b.x-b.w/2)*p.face>=-4&&(p.x+p.w/2-b.x-b.w/2)*p.face<30&&Math.abs(p.y+p.h/2-b.y-b.h/2)<30){level.crackedBlocks.splice(i,1);level.solids=level.solids.filter(r=>r!==b);score(75);spawnBurst(b.x+b.w/2,b.y+b.h/2,8,palette.bright);bakeStaticLevel()}}}
 if(tapped('bolt')&&p.mana>=C.BOLT_COST&&mode.twist!=='nobolt'){p.mana-=C.BOLT_COST;projectiles.push({x:p.x+p.w/2+p.face*8,y:p.y+13,vx:p.face*270,vy:0,life:1.4,team:'player',type:'bolt'});sfx('bolt')}
 if(tapped('dash')&&p.dashCD<=0&&mode.twist!=='nodash'){p.dash=.16;p.dashCD=dashCooldown();p.dashSerial++;p.invuln=Math.max(p.invuln,.23);p.vx=p.face*430;p.vy=0;sfx('dash');progress.add('dashes');shake=Math.max(shake,2)}
 p.dash=Math.max(0,p.dash-dt);p.dashCD=Math.max(0,p.dashCD-dt);p.slash=Math.max(0,p.slash-dt);p.slashCD=Math.max(0,p.slashCD-dt);p.invuln=Math.max(0,p.invuln-dt);
 const oldForm=p.form;p.form=Math.max(0,p.form-dt);if(oldForm>0&&p.form===0){sfx('formEnd');spawnBurst(p.x+p.w/2,p.y+12,12,palette.violet)}
 const inFog=level.theme==='forest'&&level.fogZones.some(z=>p.x+p.w/2>=z.x&&p.x+p.w/2<z.x+z.w);p.mana=Math.min(manaMax(),p.mana+(inFog?3:8)*dt);p.anim+=dt*(Math.abs(p.vx)>.5?12:3);
 if(p.dash<=0)p.vy=Math.min(560,p.vy+gravity()*dt);
 const wasGrounded=p.onGround,oldY=p.y,fallSpeed=p.vy;p.x+=p.vx*dt;collideX(p);p.y+=p.vy*dt;p.onGround=false;collideY(p,oldY);
 for(const plat of level.platforms){if(p.vy>=0&&oldY+p.h<=plat.y+3&&p.y+p.h>=plat.y&&p.x+p.w>plat.x&&p.x<plat.x+plat.w){p.y=plat.y-p.h;p.vy=0;p.onGround=true;p.jumps=0;p.riding=plat}}
 if(!wasGrounded&&p.onGround){p.stompCombo=0;const heavy=fallSpeed>400;p.squashX=heavy?1.3:1.22;p.squashY=heavy?.7:.76;
  for(let i=0;i<(heavy?10:6);i++){const d=i%2?1:-1;particle(p.x+p.w/2+d*rand(2,8),p.y+p.h-1,d*rand(30,heavy?115:60),rand(-34,-6),rand(.2,.4),'#b7a5ce',rand(1,heavy?3:2))}
  if(heavy){shake=Math.max(shake,1.6);sfx('land')}}
 if(p.onGround&&Math.abs(p.vx)>180&&(dustClock-=dt)<=0){dustClock=.09;particle(p.x+p.w/2-p.face*6,p.y+p.h-1,-p.face*rand(10,40),rand(-24,-6),.3,'#8f82a8',2)}
 p.squashX=lerp(p.squashX,1,Math.min(1,dt*10));p.squashY=lerp(p.squashY,1,Math.min(1,dt*10));p.x=clamp(p.x,0,level.width-p.w);
 if(p.dash>0)afterimages.push({x:p.x,y:p.y,face:p.face,life:.2});
 if(p.y>level.floor+100){hurt(true)}
}
function collideX(o){for(const r of level.solids){if(o.x<r.x+r.w&&o.x+o.w>r.x&&o.y<r.y+r.h&&o.y+o.h>r.y){if(o.vx>0)o.x=r.x-o.w;else if(o.vx<0)o.x=r.x+r.w;o.vx=0}}}
function collideY(o,oldY){for(const r of level.solids){if(o.x<r.x+r.w&&o.x+o.w>r.x&&o.y<r.y+r.h&&o.y+o.h>r.y){if(o.vy>0){o.y=r.y-o.h;o.onGround=true;o.jumps=0}else if(o.vy<0){o.y=r.y+r.h;if(r.question&&!r.used){r.used=true;spawnReward(r.x,r.y);score(100);bakeStaticLevel()}}o.vy=0}}
 for(const r of level.oneways){if(o.vy>=0&&oldY+o.h<=r.y&&o.y+o.h>=r.y&&o.x<r.x+r.w&&o.x+o.w>r.x){o.y=r.y-o.h;o.vy=0;o.onGround=true;o.jumps=0}}}
function hurt(fall=false,cause){
 if(player.dead||!fall&&(player.invuln>0||player.form>0))return;
 if(assistOn('invincible')){if(fall){player.x=level.checkpoint;player.y=level.checkpointY-2;player.vx=0;player.vy=0;player.riding=null;player.invuln=.9;if(level.tide)tideToLow()}return}
 levelDamage++;
 if(mode.type==='story')playtest.hurt(levelIndex,player.x,cause||(fall?'fall':'hit'),player.health<=1);
 flash=settings.reduce?.12:.3;flashColor='#ff2a4d';
 player.health--;player.invuln=.9;player.vy=fall?0:-180;player.vx=fall?0:-player.face*125;player.squashX=.8;player.squashY=1.18;hitStop=Math.max(hitStop,.045);sfx('hit');shake=6;
 if(player.health<=0){
  player.lives--;progress.add('deaths');player.dead=true;player.health=0;player.respawnPending=player.lives>0;player.deathTimer=.4;
  spawnBurst(player.x+player.w/2,player.y+player.h/2,24,palette.violet);sfx('death');
  if(player.respawnPending)toast('A rune catches your fading soul.');
  else gameOverTimer=setTimeout(()=>showResult('GAME OVER',`Soul score ${String(scoreValue).padStart(6,'0')} · Your legend will continue.`,false),550)
 }else if(fall){player.x=level.checkpoint;player.y=level.checkpointY-2;player.riding=null;if(level.tide)tideToLow()}
}
// Game modes and twists
let gameOverTimer=0,mode={type:'story'},levelDamage=0,levelVoidCaught=false,ghostRec=[],ghost=null;
function maxHealth(){return mode.twist==='onehp'?1:assistOn('hearts')?5:3+upgradeLevel('heart')}
function gravity(){return mode.twist==='moon'?C.GRAVITY*.62:C.GRAVITY}
function baseLevelTime(){return Math.round(C.LEVEL_TIME*(level.hard?.8:1)*(mode.twist==='rush'?.5:1))}
