// Super V: Shadowbound · js/game/ui.js: HUD, results, sharing and every menu panel.
// The js/game/ files share one global scope and load in order (see index.html): code that runs at load
// may only use names from this file or earlier ones; anything inside a function can use any of them.
'use strict';
// Rendering
let lookColors=null;
const renderer=window.createSuperVRenderer({C,ctx,palette,get look(){return lookColors},get contrast(){return settings.contrast},get level(){return level},get camera(){return camera},get player(){return player},get worldFrame(){return worldFrame},get runePulse(){return runePulse},get items(){return items},get enemies(){return enemies},get boss(){return boss},get hazards(){return hazards},get projectiles(){return projectiles}});
function inCamera(x,w=0){return renderer.inCamera(x,w)}
function drawLevel(){renderer.drawLevel()}
// UI
function toast(text,announce=false){const el=$('#toast');el.textContent=text;el.classList.add('show');if(announce){const live=$('#announcer');live.textContent='';requestAnimationFrame(()=>live.textContent=text)}clearTimeout(toastClock);toastClock=setTimeout(()=>el.classList.remove('show'),2100)}
function setHUDText(selector,value){const el=$(selector),text=String(value);if(el.textContent!==text)el.textContent=text}
function updateHUD(){
 if(!level.name)return;
 $('#hud').classList.toggle('spire',!!level.vertical);
 $('#hud').classList.toggle('hard',!!level.hard);
 $('#hud').classList.toggle('assist',assistOn());
 setHUDText('#score',String(scoreValue).padStart(6,'0'));
 // story: this realm's souls against its total, and a par clock that greys out once par is missed (the medal trackers)
 const medalRun=mode.type==='story'&&!levelAssisted,par=parTime(level,level.hard);
 setHUDText('#coins',mode.type==='story'?levelCoinCount+'/'+level.coinTotal:coins);$('#coins').classList.toggle('medal-done',medalRun&&levelCoinCount>=level.coinTotal);
 const parMissed=!medalRun||levelElapsed>par;setHUDText('#parClock',mode.type==='story'&&par?(parMissed?'PAR MISSED':'PAR '+formatRunTime(Math.max(0,par-levelElapsed)).slice(0,5)):'');$('#parClock').classList.toggle('par-missed',parMissed);
 setHUDText('#lives',mode.type==='timeattack'?'∞':player.lives>4?'♥×'+player.lives:'♥'.repeat(Math.max(0,player.lives)));
 setHUDText('#timer',assistOn('timer')?'∞':Math.ceil(levelTime));
 const runTick=Math.floor(levelElapsed*10);
 if(runTick!==lastRunTimeHudTick){setHUDText('#runTimer',formatRunTime(levelElapsed));lastRunTimeHudTick=runTick}
 setHUDText('#levelLabel',(mode.type==='story'?String(levelIndex+1).padStart(2,'0'):{timeattack:'TIME ATTACK',bossrush:'BOSS RUSH '+mode.round+'/'+RUSH_FOES.length,daily:'DAILY'}[mode.type])+' / '+(mode.type==='bossrush'?rushFoe(mode.round):level.name));
 $('#spireHeightBox').hidden=!level.vertical;
 if(level.vertical){const height=clamp((level.floor-(player.y+player.h/2))/(level.floor-level.goalY)*100,0,100);setHUDText('#spireHeight','▲ '+Math.round(height)+'%')}
 $('#healthBar').style.width=(player.health/maxHealth()*100)+'%';
 $('#manaBar').style.width=(player.mana/manaMax()*100)+'%';
 setHUDText('#formStatus',player.form>0?'SHADOW FORM · '+player.form.toFixed(1)+'s':'');
 setHUDText('#dashStatus',player.dashCD>0?player.dashCD.toFixed(1)+'s':'READY');
 const charge=clamp(1-player.dashCD/dashCooldown(),0,1)*100,dashRing=$('#dashRing').style;
 const dashBackground=`conic-gradient(#c4b5fd ${charge}%,#ffffff22 0)`;
 if(lastDashRingFill!==dashBackground){dashRing.background=dashBackground;lastDashRingFill=dashBackground}
 const hint=$('#hudHint');
 // a guardian's bar shows once you reach it; in the crypt the tide warning stays on the same line
 if(boss&&boss.hp>0&&(!boss.mini||boss.seen)){const t=level.tide,phase=(boss.phase===2?' · ENRAGED':'')+(t?t.warning?' · TIDE IN '+t.countdown:t.state!=='low'?' · HIGH TIDE':'':'');const html=boss.title+phase+' <span class="bar boss" style="display:inline-block;vertical-align:middle"><i style="width:'+(boss.hp/boss.maxHp*100)+'%"></i></span>';if(hint.innerHTML!==html)hint.innerHTML=html}
 else setHUDText('#hudHint',level.spireChase&&level.spireChase.active?'THE VOID RISES · Run left to the portal':level.tide?(level.theme==='void'?(level.tide.warning?'THE VOID SWELLS IN '+level.tide.countdown:level.tide.state==='low'?'Void Sanctum · stay high when the void swells':'THE VOID SWELLS · stay above it'):level.tide.warning?'THE TIDE RISES IN '+level.tide.countdown:level.tide.state==='low'?'Flooded Crypt · reach a high ledge before the tide':'HIGH TIDE · stay above the water'):level.vertical?'Ascend the Veil Spire · beware the wind':mode.type==='daily'?'DAILY · '+mode.twistName:mode.type==='timeattack'?(ghost?'GHOST BEST '+formatRunTime(ghost.time):'TIME ATTACK · first run sets your ghost'):levelIndex===0&&player.x<250?controlHint:'')
}
// Animated pixel-art Super V on the pause and result screens (the same sprite as in game)
function drawPortraits(){portraitFrame++;document.querySelectorAll('.screen:not(.hidden) .pixel-portrait').forEach(c=>{const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;
 const bg=g.createRadialGradient(42,36,4,42,42,46);bg.addColorStop(0,'#3a2a60');bg.addColorStop(1,'#0e0b18');g.fillStyle=bg;g.fillRect(0,0,84,84);
 for(let i=0;i<6;i++){const y=(80-((portraitFrame*.4+i*15)%80)),x=12+i*12;g.globalAlpha=.4;g.fillStyle='#c4b5fd';g.fillRect(x,y,2,2)}g.globalAlpha=1;
 const win=view==='result'&&resultWin,pose=win&&portraitFrame%100<14?'slash':'idle';renderer.drawSprite(g,{x:40,y:72,scale:2,face:1,frame:portraitFrame,pose})})}
function showScreen(name){['titleScreen','panelScreen','pauseScreen','resultScreen'].forEach(id=>$('#'+id).classList.toggle('hidden',id!==name));setTimeout(()=>menuNav.refocus(),0)}
function menuBack(){if(ending.isOpen())return;if(!$('#panelScreen').classList.contains('hidden')){const c=$('#panelContent'),b=c.querySelector('[data-open-settings]')||[...c.querySelectorAll('[data-close]')].pop();if(b)b.click();setTimeout(()=>menuNav.refocus(),0);return}if(view==='paused')resumeGame()}
function startGame(which=0){startRun({type:'story',realm:which})}
function startRun(m){clearTimeout(gameOverTimer);pressed.clear();$('#resultShare').hidden=true;audioWake();if(shell.wantsLandscape())shell.enterLandscape();
 mode=Object.assign({},m);if(mode.type==='bossrush'){mode.realm=2;mode.round=1;mode.nextBossIn=0}
 scoreValue=0;coins=0;
 if(mode.type==='story'){player.lives=3+Math.min(2,safeStore.get('bonusLives',0));safeStore.set('bonusLives',0)}else player.lives=mode.type==='timeattack'?99:3;
 player.mana=manaMax();ghost=mode.type==='timeattack'?modes.loadGhost(mode.realm):null;buildLevel(mode.realm);if(mode.type==='story')playtest.start(mode.realm);player.health=maxHealth();
 if(mode.type==='bossrush')setupBossRush();
 view='playing';$('#hud').classList.add('active');showScreen('titleScreen');$('#titleScreen').classList.add('hidden');if(gsapOK)gsap.fromTo('#hud',{opacity:0},{opacity:1,duration:.5});
 if(mode.type!=='story')toast(mode.type==='timeattack'?(ghost?'TIME ATTACK · Beat your ghost: '+formatRunTime(ghost.time):'TIME ATTACK · This run becomes your ghost'):mode.type==='bossrush'?'BOSS RUSH · Five foes stand in your way':'DAILY · '+mode.twistName+' · '+mode.twistDesc,true);
 shell.checkRotate()}
function modeFailed(){
 resultWin=false;
 let title,text,eyebrow;
 if(mode.type==='daily'){title='DAILY FAILED';text=`${mode.twistName} · ${level.name} · fell after ${formatRunTime(levelElapsed)} · try again`;eyebrow='Daily Challenge · '+mode.date}
 else if(mode.type==='bossrush'){title='GAUNTLET LOST';text=`Fell to the ${rushFoe(mode.round).toLowerCase().replace(/\b\w/g,c=>c.toUpperCase())} · fight ${mode.round} of ${RUSH_FOES.length} · ${formatRunTime(levelElapsed)} · try again`;eyebrow='Boss Rush'}
 else{title='TIME ATTACK';text=`${level.name} · run ended at ${formatRunTime(levelElapsed)} · try again`;eyebrow='Race your shadow'}
 showModeResult(title,text,eyebrow);if(mode.type==='daily')offerShare(false)}
function shareText(cleared){const st=modes.streak().count;return `Super V Daily ${mode.date} · ${mode.twistName.toLowerCase().replace(/\b\w/g,c=>c.toUpperCase())} · ${cleared?formatRunTime(levelElapsed)+(levelDamage===0?' ⭐':''):'❌ fell in '+formatRunTime(levelElapsed)}${st>=2?' · 🔥'+st:''}\n${GAME_URL}`}
function offerShare(cleared){const b=$('#resultShare');b.hidden=false;b.textContent='SHARE RESULT';b.onclick=()=>shareResult(shareText(cleared))}
async function shareResult(text){
 if(shell.isTouch&&navigator.share){try{await navigator.share({text});return}catch(e){if(e&&e.name==='AbortError')return}}
 let ok=false;try{await navigator.clipboard.writeText(text);ok=true}catch{const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{ok=document.execCommand('copy')}catch{}t.remove()}
 toast(ok?'Copied · paste it anywhere to share':'Could not copy here',true);if(ok)$('#resultShare').textContent='COPIED ✓'}
function finishMode(){
 resultWin=true;
 const time=levelElapsed;saveRunProgress();progress.realmCleared({index:levelIndex,grade:null,hard:false,time,damage:levelDamage,voidCaught:levelVoidCaught,mode:mode.type});
 let title,text,eyebrow;
 if(mode.type==='timeattack'){const r=modes.finishTimeAttack(levelIndex,time,ghostRec);if(r.beatGhost)progress.unlock('ghost_buster');title=r.record?'NEW RECORD':'TIME ATTACK';text=`${level.name} · ${formatRunTime(time)} · Best ${formatRunTime(r.best)}${r.record?' · Your ghost will race this run.':''}`;eyebrow='Race your shadow'}
 else if(mode.type==='bossrush'){const r=modes.finishBossRush(time);progress.unlock('gauntlet');title='GAUNTLET CLEARED';text=`All five foes have fallen · ${formatRunTime(time)} · Best ${formatRunTime(r.best)}`;eyebrow=r.record?'New Boss Rush record':'Boss Rush'}
 else{const r=modes.finishDaily(mode.date,time);progress.unlock('daily_devotion');title='DAILY CLEARED';text=`${level.name} · ${mode.twistName} · ${formatRunTime(time)} · Best today ${formatRunTime(r.best)}${r.streak>=2?` · 🔥 ${r.streak}-day streak`:''}`;eyebrow=r.record?'New best today':'Daily Challenge'}
 sfx('win');showModeResult(title,text,eyebrow);if(mode.type==='daily')offerShare(true)}
function showModeResult(title,text,eyebrow){view='result';$('#resultShare').hidden=true;$('#hud').classList.remove('active');$('#resultTitle').textContent=title;$('#resultText').textContent=text;$('#resultReport').hidden=true;$('#resultEyebrow').textContent=eyebrow;$('#resultNext').textContent='TRY AGAIN';const again=Object.assign({},mode);$('#resultNext').onclick=()=>startRun(again);showScreen('resultScreen');if(gsapOK)gsap.fromTo('#resultScreen .panel',{scale:.82,opacity:0},{scale:1,opacity:1,duration:.55,ease:'elastic.out(1,.7)'})}
function playEnding(then){view='ending';$('#hud').classList.remove('active');progress.flush();const st=progress.stats();
 ending.play([['Final score',String(scoreValue).padStart(6,'0')],['Souls collected',Math.floor(st.souls)],['Enemies defeated',Math.floor(st.enemies)],['Lives lost',Math.floor(st.deaths)],['Achievements',progress.unlockedCount()+' / '+progress.ACHIEVEMENTS.length],['Time played',Math.max(1,Math.round(st.playTime/60))+' min']]).then(then)}
function pauseGame(){if(view!=='playing')return;pressed.clear();view='paused';showScreen('pauseScreen')}
function resumeGame(){if(view!=='paused'&&view!=='playing')return;pressed.clear();view='playing';showScreen('titleScreen');$('#titleScreen').classList.add('hidden')}
function showResult(title,text,victory){resultWin=!!victory;$('#resultShare').hidden=true;if(mode.type!=='story'&&!victory){modeFailed();return}saveRunProgress();view='result';$('#hud').classList.remove('active');$('#bestScore').textContent=String(bestScore).padStart(6,'0');$('#resultTitle').textContent=title;$('#resultText').textContent=text;$('#resultReport').hidden=!victory;$('#resultEyebrow').textContent=victory?'A legend written in violet':'The shadows claim their due';const secretRun=levelIndex===SECRET;$('#resultNext').textContent=victory&&!secretRun&&levelIndex<levelDefs.length-1?'NEXT REALM':secretRun?'TRY AGAIN':'PLAY AGAIN';$('#resultNext').onclick=()=>{if(victory&&!secretRun&&levelIndex<levelDefs.length-1){buildLevel(levelIndex+1);playtest.start(levelIndex);resumeGame()}else startGame(secretRun?SECRET:0)};showScreen('resultScreen');if(gsapOK)gsap.fromTo('#resultScreen .panel',{scale:.82,opacity:0},{scale:1,opacity:1,duration:.55,ease:'elastic.out(1,.7)'})}
function setTitle(){$('#medalCount').textContent=medalCount()+' / '+MEDAL_TOTAL+(safeStore.get('hardUnlocked',false)?' · HARD '+medalCount(true)+' / '+MEDAL_TOTAL:'');if((view==='paused'||view==='playing')&&mode.type==='story')playtest.quit(levelIndex);clearTimeout(gameOverTimer);saveRunProgress();pressed.clear();view='title';$('#hud').classList.remove('active');showScreen('titleScreen');if(gsapOK){gsap.fromTo('#titleScreen h1',{y:-24,opacity:0},{y:0,opacity:1,duration:.8,ease:'bounce.out'});gsap.to('#playBtn',{scale:1.025,duration:.8,yoyo:true,repeat:-1,ease:'sine.inOut'})}}
