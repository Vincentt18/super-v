// Super V: Shadowbound: game loop, physics, enemies, boss, levels, HUD and menus.
// The other files in js/ are created from here with window.createSuperV...(shared state).
(()=>{'use strict';
// Config
const GAME_URL=(document.querySelector('meta[property="og:url"]')||{}).content||location.href.split('#')[0];
const C={W:480,H:270,TILE:24,GRAVITY:920,WALK:150,RUN:220,JUMP:340,COYOTE:.105,BUFFER:.13,MANA_MAX:100,BOLT_COST:22,DASH_CD:.75,INVULN:.9,LEVEL_TIME:150,PARTICLE_CAP:180,SOUL_LIFE_COST:8,MAX_BONUS_LIVES:2};
const $=s=>document.querySelector(s), canvas=$('#game'),ctx=canvas.getContext('2d',{alpha:false}), touchPointers=new Map();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let gsapOK=window.gsap&&!reduced;
const safeStore={get(k,d){try{const v=localStorage.getItem('superV.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('superV.'+k,JSON.stringify(v))}catch(e){toast('Progress could not be saved on this browser.')}}};
const settings={sound:safeStore.get('sound',true),music:safeStore.get('music',true),left:safeStore.get('left',false),reduce:reduced||safeStore.get('reduce',false),hard:safeStore.get('hard',false)};
settings.contrast=safeStore.get('contrast',false);settings.textSize=safeStore.get('textSize','normal');settings.gfx=safeStore.get('gfx','auto');settings.musicVolume=safeStore.get('musicVolume','high');settings.masterVolume=safeStore.get('masterVolume','high');
const HUD_DEFAULTS={size:'normal',opacity:'solid',lives:true,time:true,run:'hard',dash:true,dashText:true,height:true};
const HUD_CHOICES={size:[['small','SMALL'],['normal','NORMAL'],['large','LARGE']],opacity:[['solid','SOLID'],['faded','FADED'],['clear','SEE-THROUGH']],run:[['hard','HARD MODE'],['always','ALWAYS'],['off','OFF']]};
settings.hud=Object.assign({},HUD_DEFAULTS,safeStore.get('compact',false)?{time:false,run:'off',dashText:false}:{},safeStore.get('hud',{}));
const TOUCH_DEFAULTS={size:'normal',opacity:'solid',height:'low',spread:'edge'};
const TOUCH_CHOICES={size:[['small','SMALL',.85],['normal','NORMAL',1],['large','LARGE',1.15],['xl','X-LARGE',1.3]],opacity:[['solid','SOLID',1],['soft','SOFT',.75],['faint','FAINT',.5]],height:[['low','LOW',0],['middle','MIDDLE',36],['high','HIGH',72]],spread:[['edge','AT THE EDGES',0],['in','MOVED IN',40],['center','NEAR CENTRE',90]]};
settings.touch=Object.assign({},TOUCH_DEFAULTS,safeStore.get('touch',{}));
function touchValue(k){const list=TOUCH_CHOICES[k];return (list.find(o=>o[0]===settings.touch[k])||list[0])[2]}
function applyTouch(){const b=document.body.style;b.setProperty('--touch-zoom',touchValue('size'));b.setProperty('--touch-alpha',touchValue('opacity'));b.setProperty('--touch-lift',touchValue('height')+'px');b.setProperty('--touch-inset',touchValue('spread')+'px')}
applyTouch();
const TEXT_SIZES=[['normal','NORMAL',1,1],['large','LARGE',1.15,1.25],['xl','X-LARGE',1.3,1.5]];
function applyTextSize(){const t=TEXT_SIZES.find(x=>x[0]===settings.textSize)||TEXT_SIZES[0];document.body.style.setProperty('--panel-zoom',t[2]);document.body.style.setProperty('--text-zoom',t[3])}
applyTextSize();
function applyHUD(){const h=settings.hud,b=document.body;
 b.style.setProperty('--hud-zoom',{small:.85,normal:1,large:1.15}[h.size]||1);b.style.setProperty('--hud-alpha',{solid:1,faded:.72,clear:.45}[h.opacity]||1);
 b.classList.toggle('hud-size-large',h.size==='large');
 [['lives','hud-hide-lives'],['time','hud-hide-time'],['dash','hud-hide-dash'],['dashText','hud-hide-dashtext'],['height','hud-hide-height']].forEach(([k,c])=>b.classList.toggle(c,!h[k]));
 b.classList.toggle('hud-run-always',h.run==='always');b.classList.toggle('hud-run-off',h.run==='off')}

document.documentElement.classList.toggle('reduce-motion',settings.reduce);
let view='title',last=0,acc=0,frames=0,fps=60,fpsClock=0,debug=false,shake=0,slow=1,uiScore=0,toastClock=0,hitStop=0,runePulse=0;
let flash=0,flashColor='#fff',coinChain=0,lastCoinFrame=-99,dustClock=0,portraitFrame=0,resultWin=false,settingsTab='audio';
// Graphics: Auto switches to Lite (no glow, fewer particles, 1x resolution) if the game can't hold about 50 fps while playing
const GFX_LABEL={auto:'AUTO',high:'HIGH',lite:'LITE'};let liteActive=false,perfTime=0,perfFrames=0,slowWindows=0;
function setLite(on){if(on===liteActive)return;liteActive=on;if(on)Object.defineProperty(ctx,'shadowBlur',{configurable:true,get(){return 0},set(){}});else delete ctx.shadowBlur;C.PARTICLE_CAP=on?70:180;document.body.classList.toggle('gfx-lite',on);resize()}
function applyGfx(){setLite(settings.gfx==='lite');slowWindows=0;perfTime=0;perfFrames=0}
// checks every 2 seconds of play; two slow checks in a row (under ~50 fps) switch to Lite
function watchPerf(delta){if(settings.gfx!=='auto'||liteActive||view!=='playing')return;perfTime+=delta;perfFrames++;if(perfTime<2)return;const fpsNow=perfFrames/perfTime;perfTime=0;perfFrames=0;slowWindows=fpsNow<50?slowWindows+1:0;if(slowWindows>=2){setLite(true);toast('Lite graphics on for smoother play · Settings → Display')}}
const keys=new Set(),pressed=new Set(),gamepadPressed=new Set(),gamepadHeld=new Set(),particles=[],projectiles=[],afterimages=[];
// Assets
const heroArt=new Image();heroArt.src='assets/super-v.webp';
const palette={bg:'#090811',coat:'#1a1a2e',black:'#0b0b12',violet:'#8b5cf6',bright:'#c4b5fd',skin:'#e8b79a',gold:'#ffd36d',cyan:'#55e9f2',red:'#ff647c'};
// Input
// Keyboard controls: each action has a primary key the player can change (Settings → Keyboard controls).
const DEFAULT_KEYS={left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],jump:['Space','KeyW','ArrowUp'],run:['ShiftLeft','ShiftRight'],slash:['KeyJ'],bolt:['KeyK'],dash:['KeyL'],pause:['KeyP','Escape']};
const ACTION_NAMES={left:'Move left',right:'Move right',jump:'Jump',run:'Run (hold)',slash:'Dagger slash',bolt:'Shadow bolt',dash:'Shadow dash',pause:'Pause'};
const tapActions=new Set(['jump','slash','bolt','dash']);
let actionMap={},tapKeys=new Set(),rebindAction=null,controlHint='';
function keyLabel(code){const named={Space:'SPACE',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',ShiftLeft:'L-SHIFT',ShiftRight:'R-SHIFT',ControlLeft:'L-CTRL',ControlRight:'R-CTRL',AltLeft:'L-ALT',AltRight:'R-ALT',Enter:'ENTER',Escape:'ESC',Tab:'TAB',Backspace:'BKSP',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`'};if(named[code])return named[code];if(/^Key[A-Z]$/.test(code))return code.slice(3);if(/^Digit\d$/.test(code))return code.slice(5);if(/^Numpad/.test(code))return 'NUM '+code.slice(6);return code.replace(/([a-z])([A-Z])/g,'$1 $2').toUpperCase()}
const primaryKey=action=>keyLabel(actionMap[action][0]);
function savedKeys(){const out={};for(const a in DEFAULT_KEYS)out[a]=actionMap[a].filter(k=>!k.startsWith('Touch:'));return out}
function applyKeys(map){actionMap={};for(const a in DEFAULT_KEYS){actionMap[a]=[...(Array.isArray(map[a])&&map[a].length?map[a]:DEFAULT_KEYS[a]),'Touch:'+a]}if(!actionMap.pause.includes('Escape'))actionMap.pause.push('Escape');tapKeys=new Set([...actionMap.jump,...actionMap.slash,...actionMap.bolt,...actionMap.dash]);refreshKeyHints()}
// give an action a new primary key; an action that already used that key takes over the old one
function rebind(action,code){const map=savedKeys(),old=map[action][0];
 for(const a in map){if(a===action)continue;const i=map[a].indexOf(code);if(i<0)continue;if(i===0&&!map[a].includes(old))map[a][0]=old;else map[a].splice(i,1);if(!map[a].length)map[a]=[old]}
 map[action]=[code,...map[action].slice(1).filter(k=>k!==code)];safeStore.set('keys',map);applyKeys(map)}
function refreshKeyHints(){controlHint=`${primaryKey('jump')} jump · ${primaryKey('slash')} slash · ${primaryKey('bolt')} shadow bolt · ${primaryKey('dash')} dash`;const line=$('#keyline');if(line)line.innerHTML=`<kbd>${primaryKey('left')} / ${primaryKey('right')}</kbd><kbd>${primaryKey('jump')}</kbd> MOVE & JUMP <span style="margin-left:7px"><kbd>${primaryKey('slash')}</kbd> <kbd>${primaryKey('bolt')}</kbd> <kbd>${primaryKey('dash')}</kbd> ARTS</span>`}
applyKeys(safeStore.get('keys',{})||{});
// while waiting for a new key, the next key press is captured here and goes nowhere else
addEventListener('keydown',e=>{if(padRebind&&e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();padRebind=null;panel('gamepad');return}if(!rebindAction)return;e.preventDefault();e.stopImmediatePropagation();const action=rebindAction;rebindAction=null;if(e.code!=='Escape'&&e.code!=='F3')rebind(action,e.code);panel('controls')},true);
function down(action){return actionMap[action].some(k=>keys.has(k))||gamepadAction(action)}
function tapped(action){return actionMap[action].some(k=>pressed.delete(k))||gamepadPressed.delete(action)}
function gamepadAction(a){const g=navigator.getGamepads&&navigator.getGamepads()[0];if(!g)return false;const i={jump:0,bolt:1,slash:2,dash:3,pause:9}[a],dpad={left:14,right:15,jump:12}[a];return i!==undefined&&!!(g.buttons[i]&&g.buttons[i].pressed)||dpad!==undefined&&!!(g.buttons[dpad]&&g.buttons[dpad].pressed)||a==='left'&&g.axes[0]<-.35||a==='right'&&g.axes[0]>.35}
// Controller buttons (standard layout). Movement stays on the stick and d-pad left/right.
const PAD_DEFAULTS={jump:[0,12],slash:[2],bolt:[1],dash:[3],pause:[9]},PAD_ACTIONS=Object.keys(PAD_DEFAULTS);
const PAD_NAMES=['A','B','X','Y','LB','RB','LT','RT','BACK','START','L-STICK','R-STICK','D-PAD ↑','D-PAD ↓','D-PAD ←','D-PAD →','HOME'];
const padLabel=i=>PAD_NAMES[i]||'BUTTON '+i;
let padMap=loadPad(),padRebind=null,padPrev=[];
function loadPad(){const saved=safeStore.get('pad',{})||{},m={};for(const a of PAD_ACTIONS)m[a]=Array.isArray(saved[a])&&saved[a].length?saved[a].slice():PAD_DEFAULTS[a].slice();return m}
function rebindPad(action,idx){const old=padMap[action][0];
 for(const a of PAD_ACTIONS){if(a===action)continue;const i=padMap[a].indexOf(idx);if(i<0)continue;if(i===0&&!padMap[a].includes(old))padMap[a][0]=old;else padMap[a].splice(i,1);if(!padMap[a].length)padMap[a]=[old]}
 padMap[action]=[idx,...padMap[action].slice(1).filter(k=>k!==idx)];safeStore.set('pad',padMap)}
function pollGamepad(){const g=navigator.getGamepads&&navigator.getGamepads()[0],next=new Set();if(!padRebind&&menuNav.pollPad(g,1/60)){gamepadHeld.clear();if(g)for(const a of PAD_ACTIONS)if(padMap[a].some(i=>g.buttons[i]&&g.buttons[i].pressed))gamepadHeld.add(a);gamepadPressed.clear();return}if(g){const now=g.buttons.map(b=>!!(b&&b.pressed));
 if(padRebind){const idx=now.findIndex((p,i)=>p&&!padPrev[i]&&i!==14&&i!==15);padPrev=now;if(idx>=0){const a=padRebind;padRebind=null;rebindPad(a,idx);gamepadPressed.clear();panel('gamepad')}return}
 padPrev=now;for(const a of PAD_ACTIONS)if(padMap[a].some(i=>now[i]))next.add(a)}for(const action of next)if(!gamepadHeld.has(action))gamepadPressed.add(action);gamepadHeld.clear();for(const action of next)gamepadHeld.add(action);if(gamepadPressed.has('pause')){if(view==='playing')pauseGame();else if(view==='paused')resumeGame();gamepadPressed.clear()}else if(view!=='playing')gamepadPressed.clear()}
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='TEXTAREA')return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(!keys.has(e.code)&&tapKeys.has(e.code))pressed.add(e.code);keys.add(e.code);if(e.code==='F3')debug=!debug;if(actionMap.pause.includes(e.code)){if(view==='playing')pauseGame();else if(view==='paused')resumeGame()}},{passive:false});
addEventListener('keyup',e=>{keys.delete(e.code);if(actionMap.jump.includes(e.code)&&player.vy< -90)player.vy=-90});
function bindTouch(container){container.innerHTML='';const group=document.createElement('div');group.className='touch-group';const dpad=document.createElement('div');dpad.className='touch-dpad';[['left','←','left'],['right','→','right']].forEach(([cls,label,act])=>{const b=document.createElement('button');b.className='touch-btn '+cls;b.textContent=label;b.setAttribute('aria-label',act);bindTouchButton(b,act);dpad.appendChild(b)});const acts=document.createElement('div');acts.className='touch-group';[['A','slash'],['B','bolt'],['✦','dash'],['↑','jump']].forEach(([label,act])=>{const b=document.createElement('button');b.className='touch-btn';b.textContent=label;b.setAttribute('aria-label',act);bindTouchButton(b,act);acts.appendChild(b)});group.append(dpad);container.append(group,acts)}
function bindTouchButton(el,act){const codes={left:'Touch:left',right:'Touch:right',jump:'Touch:jump',slash:'Touch:slash',bolt:'Touch:bolt',dash:'Touch:dash'};el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);touchPointers.set(e.pointerId,codes[act]);keys.add(codes[act]);if(tapActions.has(act))pressed.add(codes[act]);el.classList.add('down');audioWake();if(navigator.vibrate)navigator.vibrate(8)});const release=e=>{const code=touchPointers.get(e.pointerId);if(code){touchPointers.delete(e.pointerId);if(!Array.from(touchPointers.values()).includes(code))keys.delete(code)}el.classList.remove('down')};el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release)}
bindTouch($('#landscapeTouch'));bindTouch($('#portraitTouch'));
// Audio (js/audio.js)
const audio=window.createSuperVAudio({settings,get view(){return view},get boss(){return boss},get level(){return level},get levelIndex(){return levelIndex}});
function audioWake(){audio.wake()}
function sfx(name,pitch){audio.sfx(name,pitch)}
function toggleMute(){settings.sound=!settings.sound;safeStore.set('sound',settings.sound);audio.applyVolume();$('#muteBtn').textContent=settings.sound?'♫':'×';if(settings.sound)audioWake()}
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
 if(tapped('dash')&&p.dashCD<=0&&mode.twist!=='nodash'){p.dash=.16;p.dashCD=C.DASH_CD;p.dashSerial++;p.invuln=Math.max(p.invuln,.23);p.vx=p.face*430;p.vy=0;sfx('dash');progress.add('dashes');shake=Math.max(shake,2)}
 p.dash=Math.max(0,p.dash-dt);p.dashCD=Math.max(0,p.dashCD-dt);p.slash=Math.max(0,p.slash-dt);p.slashCD=Math.max(0,p.slashCD-dt);p.invuln=Math.max(0,p.invuln-dt);
 const oldForm=p.form;p.form=Math.max(0,p.form-dt);if(oldForm>0&&p.form===0){sfx('formEnd');spawnBurst(p.x+p.w/2,p.y+12,12,palette.violet)}
 const inFog=level.theme==='forest'&&level.fogZones.some(z=>p.x+p.w/2>=z.x&&p.x+p.w/2<z.x+z.w);p.mana=Math.min(C.MANA_MAX,p.mana+(inFog?3:8)*dt);p.anim+=dt*(Math.abs(p.vx)>.5?12:3);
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
 levelDamage++;
 if(mode.type==='story')playtest.hurt(levelIndex,player.x,cause||(fall?'fall':'hit'),player.health<=1);
 flash=settings.reduce?.12:.3;flashColor='#ff2a4d';
 player.health--;player.invuln=.9;player.vy=fall?0:-180;player.vx=fall?0:-player.face*125;player.squashX=.8;player.squashY=1.18;hitStop=Math.max(hitStop,.045);sfx('hit');shake=6;
 if(player.health<=0){
  player.lives--;progress.add('deaths');player.dead=true;player.health=0;player.respawnPending=player.lives>0;player.deathTimer=.4;
  spawnBurst(player.x+player.w/2,player.y+player.h/2,24,palette.violet);sfx('death');
  if(player.respawnPending)toast('A rune catches your fading soul.');
  else setTimeout(()=>showResult('GAME OVER',`Soul score ${String(scoreValue).padStart(6,'0')} · Your legend will continue.`,false),550)
 }else if(fall){player.x=level.checkpoint;player.y=level.checkpointY-2;player.riding=null;if(level.tide)tideToLow()}
}
// Game modes and twists
let mode={type:'story'},levelDamage=0,levelVoidCaught=false,ghostRec=[],ghost=null;
function maxHealth(){return mode.twist==='onehp'?1:3}
function gravity(){return mode.twist==='moon'?C.GRAVITY*.62:C.GRAVITY}
function baseLevelTime(){return Math.round(C.LEVEL_TIME*(level.hard?.8:1)*(mode.twist==='rush'?.5:1))}
// Entities
let enemies=[],items=[],hazards=[],boss=null;
const enemyBehaviors={
 wisp(e,dt){e.x+=e.dir*e.speed*dt;if(e.x<e.min||e.x>e.max){e.x=clamp(e.x,e.min,e.max);e.dir*=-1}e.y=e.baseY+Math.sin(e.t*3)*18},
 archer(e,dt){e.x+=e.dir*e.speed*dt;if(e.x<e.min||e.x>e.max||!groundAhead(e)){e.x=clamp(e.x,e.min,e.max);e.dir*=-1}e.shot-=dt;if(e.shot<=0&&Math.abs(player.x-e.x)<220&&(!level.vertical||Math.abs(player.y+player.h/2-(e.y+e.h/2))<64)){e.shot=2.2;projectiles.push({x:e.x,y:e.y+10,vx:Math.sign(player.x-e.x)*110,vy:-15,life:2,team:'enemy',type:'arrow'})}},
 soldier(e,dt){e.x+=e.dir*e.speed*dt;if(e.x<e.min||e.x>e.max||!groundAhead(e))e.dir*=-1},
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
  if(Math.abs(e.x-player.x)<28&&Math.abs(e.y-player.y)<34){
   if(e.dormant)continue;
   if(player.vy>80&&player.y+player.h<e.y+12&&e.type!=='crawler'){e.alive=false;progress.add('enemies');player.vy=-260;player.jumps=1;player.stompCombo++;player.squashX=.85;player.squashY=1.2;hitStop=Math.max(hitStop,.035);score(150+player.stompCombo*25);sfx('stomp',1+Math.min(player.stompCombo,6)*.12);if(player.stompCombo>1)floatText(player.x,player.y-6,'×'+player.stompCombo)}
   else if(player.dash>0){if(e.type==='crawler'||e.lastDashSerial===player.dashSerial)continue;e.lastDashSerial=player.dashSerial;e.hp--;e.hit=.14;hitStop=Math.max(hitStop,.035);if(e.hp<=0){e.alive=false;progress.add('enemies');score(120);spawnBurst(e.x,e.y+e.h/2,8,palette.violet)}}
   else if(e.type==='crawler'&&player.slash>0)continue;
   else hurt()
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
  if(it.type==='coin'){coins++;levelCoinCount++;souls++;progress.add('souls');score(100);coinChain=worldFrame-lastCoinFrame<40?Math.min(coinChain+1,7):0;lastCoinFrame=worldFrame;sfx('coin',Math.pow(2,coinChain/6));floatText(it.x,it.y,'+100');if(gsapOK)gsap.fromTo('#coinIcon',{rotation:0},{rotation:360,duration:.3,transformOrigin:'50% 50%'})}
  else if(it.type==='star'){levelStarFound=true;score(1000);toast('SECRET STAR · +1000',true);sfx('power')}
  else{
   if(it.type==='health')player.health=Math.min(maxHealth(),player.health+1);
   if(it.type==='mana')player.mana=Math.min(100,player.mana+55);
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
  if(bossEngaged){
   boss.x+=Math.sign(player.x+player.w/2-bossCenterX())*Math.sin(boss.t*1.1)*(boss.phase===2?18:12)*dt;boss.cool-=dt;
   if(boss.windup>0){boss.windup-=dt;if(boss.windup<=0){
    if(boss.pendingPattern===0){const toward=boss.emberFace;for(let i=-1;i<=1;i++)projectiles.push({x:bossCenterX(),y:level.floor-28,vx:toward*(boss.phase===2?175:150)+i*55,vy:-145,gravity:500,life:1.5,team:'enemy',type:'ember'})}
    else if(boss.pendingPattern===1){for(const x of boss.spikeTargets)hazards.push({x,y:level.floor-25,w:20,h:25,type:'spikes',life:.8,t:0});boss.spikeTargets=[]}
    else if(boss.pendingPattern===2){boss.x=boss.teleportTarget-boss.w/2;boss.face=boss.teleportFace;boss.swing=.42;boss.swingHit=false;shake=4;sfx('boss')}
    else{shake=6;sfx('land');sfx('boss');for(const d of [-1,1])hazards.push({type:'wave',x:bossCenterX()-7,y:level.floor-14,w:14,h:14,vx:d*(boss.phase===2?230:200),life:2.6,t:0})}
    boss.cool=((boss.phase===2?.95:1.35)+boss.pendingPattern*.18)*boss.pace;boss.pendingPattern=-1;
  }}else if(boss.cool<=0){
   boss.pattern=(boss.pattern+1)%(boss.quake?4:3);boss.pendingPattern=boss.pattern;boss.windup=(boss.phase===2?.38:.58)*(boss.pace<1?.9:1);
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
   else if(player.dash<=0)hurt()
  }
 }
}
function bossCenterX(){return boss.x+boss.w/2}
function groundAhead(e){const x=e.x+(e.dir>0?e.w+5:-5),y=e.y+e.h+5,hasGround=surfaces=>surfaces.some(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h+18);return hasGround(level.solids)||hasGround(level.oneways)||hasGround(level.platforms)}
function spawnReward(x,y){const types=['coin','coin','coin','health','mana','form','life'];const type=types[Math.floor(Math.random()*types.length)];items.push({x:x+10,y:y-15,type,got:false})}
let scoreValue=0,bestScore=safeStore.get('best',0),coins=0,souls=safeStore.get('souls',0),levelCoinCount=0,levelStarFound=false,levelIndex=0,levelTime=C.LEVEL_TIME,levelElapsed=0,checkpointScore=0,worldFrame=0,lastRunTimeHudTick=-1,lastDashRingFill='';
function score(n){scoreValue+=n;if(scoreValue>bestScore){bestScore=scoreValue;$('#bestScore').textContent=String(bestScore).padStart(6,'0')}if(gsapOK)gsap.fromTo('#score',{scale:1.16},{scale:1,duration:.22,transformOrigin:'left center'})}
function saveRunProgress(){safeStore.set('best',bestScore);safeStore.set('souls',souls)}
function floatText(x,y,text){particles.push({x,y,vx:0,vy:-24,life:.8,max:.8,color:'#ffe29a',size:11,text})}
function particle(x,y,vx,vy,life,color,size=2){if(particles.length>=C.PARTICLE_CAP)particles.shift();particles.push({x,y,vx,vy,life,max:life,color,size})}
function spawnBurst(x,y,n,color){for(let i=0;i<n;i++)particle(x,y,rand(-65,65),rand(-90,30),rand(.2,.6),color,rand(1,3))}
const levelDefs=window.createSuperVLevels(),SECRET=5;
const realmDef=i=>i===SECRET?levelDefs.secret:levelDefs[i];
const secretOpen=()=>progress.isUnlocked('star_seeker')||safeStore.get('secretOpen',false);
// Playtest log (js/playtest.js) and save codes (js/save.js)
const playtest=window.createSuperVPlaytest({store:safeStore,realms:levelDefs,formatTime:formatRunTime}),saves=window.createSuperVSave();
let level={};
function buildLevel(index){
 levelIndex=index===SECRET?SECRET:clamp(index,0,levelDefs.length-1);const hardMode=mode.type==='story'&&settings.hard&&safeStore.get('hardUnlocked',false);
 const d=realmDef(levelIndex),map=hardMode&&d.hardMap?d.hardMap:d.map,cols=Math.max(...map.map(row=>row.length));
 level={...d,width:cols*C.TILE,height:map.length*C.TILE,hard:hardMode,solids:[],oneways:[],platforms:[],gaps:[],floorSegments:[],questionBlocks:[],crackedBlocks:[],crumbleTiles:[],fogZones:[],windZones:d.vertical?[{x:5*C.TILE,y:10*C.TILE,w:4*C.TILE,h:2.5*C.TILE,force:175},{x:18*C.TILE,y:5*C.TILE,w:4*C.TILE,h:2.5*C.TILE,force:-190}]:[],checkpoint:55,checkpointY:d.floor-player.h,checkpointActive:false,runeX:cols*C.TILE*.45,runeBaseY:d.floor,goal:cols*C.TILE-72,goalX:cols*C.TILE-60,goalY:d.floor-player.h,spireChase:null,tide:d.tide?{clock:-3,low:d.floor+30,high:d.floor-48,y:d.floor+30,state:'low',warning:false,countdown:0}:null};levelDamage=0;levelVoidCaught=false;ghostRec=[];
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
  if(ch==='R'){level.runeX=x+(level.vertical?36:12);level.runeBaseY=y+(level.vertical?23:24);continue}
  if(ch==='G'){level.goal=x;level.goalX=x+12;level.goalY=y+12;continue}
  if(ch==='U'){enemies.push({x,y:level.floor-20,w:17,h:22,type:'drowned',dir:-1,speed:32*(hardMode?1.2:1),min:x-110,max:x+110,t:0,baseY:level.floor-20,alive:true,hp:2,hit:0,dormant:true});continue}
  if(ch==='S'||ch==='W'||ch==='C'||ch==='A'){
   const type={S:'soldier',W:'wisp',C:'crawler',A:'archer'}[ch],enemyY=type==='wisp'?y:level.vertical?y+14-25:level.floor-25;
   if(level.vertical&&(type==='soldier'||type==='archer')){const support={x,y:y+14,w:C.TILE,h:10};level.oneways.push(support);level.platforms.push(support)}
   enemies.push({x,y:enemyY,w:type==='crawler'?20:type==='wisp'?15:17,h:type==='wisp'?17:25,type,dir:col%2?1:-1,speed:(type==='wisp'?34:type==='crawler'?26:36)*(hardMode?1.2:1),min:x-34,max:x+40,t:0,baseY:enemyY,shot:1.2,alive:true,hp:type==='wisp'?1:hardMode?3:2,hit:0});continue
  }
  const itemType={o:'coin','*':'star',H:'health',N:'mana',F:'form',L:'life'}[ch];
  if(itemType)items.push({x:x+12,y:y+12,type:itemType,got:false,hidden:itemType==='star'});
 }
 for(const block of level.questionBlocks)level.solids.push(block);
 level.coinTotal=items.filter(it=>it.type==='coin').length;
 level.arenaX=level.goal-105;
 if(d.boss)boss=makeBoss(hardMode?{hp:18,cool:.9,quake:true}:{hp:12,cool:1.25});
 bakeStaticLevel();
 player.x=45;player.y=level.floor-player.h;player.vx=0;player.vy=0;player.health=maxHealth();player.dead=false;player.respawnPending=false;player.invuln=.7;player.mana=Math.max(player.mana,55);player.jumps=0;player.form=0;player.squashX=1;player.squashY=1;
 levelTime=baseLevelTime();levelElapsed=0;lastRunTimeHudTick=-1;lastDashRingFill='';camera.x=0;camera.y=level.vertical?Math.max(0,level.height-C.H):0;checkpointScore=scoreValue;levelCoinCount=0;levelStarFound=false;audio.resetMusic();
 toast(`REALM ${index+1} · ${d.name}`);updateHUD()
}
function makeBoss(o){return {x:level.arenaX,y:level.floor-56,w:38,h:56,hp:o.hp,maxHp:o.hp,t:0,cool:o.cool,pace:o.pace||1,quake:!!o.quake,title:o.title||'SHADOW KNIGHT',pattern:2,face:-1,hit:0,slashCD:0,boltCD:0,windup:0,pendingPattern:-1,spikeTargets:[],teleportTarget:0,teleportFace:-1,swing:0,swingHit:false}}
function bakeStaticLevel(){const layer=document.createElement('canvas');layer.width=level.width;layer.height=Math.max(C.H,level.height);const c=layer.getContext('2d');
 for(const g of level.gaps){c.fillStyle='#07070c';c.fillRect(g.x,level.floor,g.w,100);for(let x=g.x;x<g.x+g.w;x+=8){c.fillStyle='#7d56ab';c.fillRect(x,level.floor,4,2)}}
 for(const r of level.floorSegments){c.fillStyle=r.crumble?'#382b43':level.theme==='forest'?'#172d2c':level.theme==='crypt'?'#132430':level.theme==='void'?'#1d1030':'#211b2c';c.fillRect(r.x,r.y,r.w,r.h);for(let x=Math.floor(r.x/24)*24;x<r.x+r.w;x+=24){c.fillStyle=r.crumble?'#96617a':'#342947';c.fillRect(x,r.y,23,4);c.fillStyle='#171421';c.fillRect(x+2,r.y+7,2,7);c.fillRect(x+15,r.y+12,5,2);if(r.crumble){c.strokeStyle='#e99aa6';c.beginPath();c.moveTo(x+7,r.y+5);c.lineTo(x+13,r.y+14);c.lineTo(x+10,r.y+21);c.stroke()}}}
 for(const p of level.platforms){if(p.moving)continue;c.fillStyle='#3d3150';c.fillRect(p.x,p.y,p.w,p.h);c.fillStyle='#a78bfa';c.fillRect(p.x,p.y,p.w,2);c.fillStyle='#171421';for(let x=p.x+8;x<p.x+p.w;x+=19)c.fillRect(x,p.y+5,3,3)}
 for(const q of level.questionBlocks){c.fillStyle=q.used?'#393044':'#443157';c.fillRect(q.x,q.y,q.w,q.h);c.strokeStyle='#c2a3ff';c.strokeRect(q.x+.5,q.y+.5,q.w-1,q.h-1);c.fillStyle=q.used?'#8f819d':'#f0d7ff';c.font='bold 17px sans-serif';c.fillText(q.used?'·':'?',q.x+5,q.y+19)}
 for(const b of level.crackedBlocks){c.fillStyle='#302838';c.fillRect(b.x,b.y,b.w,b.h);c.strokeStyle='#bd91ff';c.strokeRect(b.x+.5,b.y+.5,b.w-1,b.h-1);c.strokeStyle='#8c6ba9';c.beginPath();c.moveTo(b.x+5,b.y+4);c.lineTo(b.x+12,b.y+12);c.lineTo(b.x+8,b.y+19);c.stroke()}
 level.staticLayer=layer}
function realmGrade(){
 const total=Math.max(1,level.coinTotal||0),ratio=levelCoinCount/total;
 const grade=levelTime>=65&&ratio>=.55&&levelStarFound?'S':levelTime>=28&&ratio>=.3?'A':'B';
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
 $('#gradeCoinFill').style.width=`${Math.round(result.ratio*100)}%`;
 $('#gradeCoinLabel').textContent=`${levelCoinCount} / ${level.coinTotal} souls`;
}
function nextLevel(){
 if(mode.type!=='story'){finishMode();return}
 const result=realmGrade();progress.realmCleared({index:levelIndex,grade:result.grade,hard:level.hard,time:levelElapsed,damage:levelDamage,voidCaught:levelVoidCaught,mode:'story'});playtest.clear(levelIndex,levelElapsed);score(Math.max(0,Math.floor(levelTime))*10);
 saveRunProgress();
 if(levelIndex===SECRET){progress.unlock('void_walker');renderGrade(result);showResult('VOID CONQUERED',`The sanctum falls silent · ${formatRunTime(levelElapsed)} · ${level.hard?'Hard best':'Best'} ${formatRunTime(result.bestTime)}. Every shadow answers to you now.`,true);sfx('win');return}
 safeStore.set('unlocked',Math.max(safeStore.get('unlocked',0),levelIndex+1));
 if(levelIndex<levelDefs.length-1){view='result';$('#hud').classList.remove('active');$('#resultTitle').textContent='REALM CLEARED';$('#resultText').textContent=`Realm time ${formatRunTime(levelElapsed)} · ${level.hard?'Hard best':'Best'} ${formatRunTime(result.bestTime)} · ${Math.ceil(levelTime)} seconds remain.`;$('#resultEyebrow').textContent='A new path opens';renderGrade(result);$('#resultNext').textContent='NEXT REALM';$('#resultNext').onclick=()=>{buildLevel(levelIndex+1);playtest.start(levelIndex);view='playing';$('#hud').classList.add('active');showScreen('titleScreen');$('#titleScreen').classList.add('hidden')};showScreen('resultScreen');if(gsapOK)gsap.fromTo('#resultScreen .panel',{scale:.82,opacity:0},{scale:1,opacity:1,duration:.55,ease:'elastic.out(1,.7)'})}
 else{safeStore.set('unlocked',levelDefs.length);safeStore.set('hardUnlocked',true);const victory=()=>{renderGrade(result);showResult('VICTORY',`All realms restored · Final score ${String(scoreValue).padStart(6,'0')}. ${level.name} ${formatRunTime(levelElapsed)} · ${level.hard?'Hard best':'Best'} ${formatRunTime(result.bestTime)}.`,true);sfx('win')};playEnding(victory)}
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
function waterHit(){const spot=level.tide.safe;hurt(true,'water');if(player.dead||!spot)return;player.x=spot.x;player.y=spot.y;player.vx=0;player.vy=0;player.riding=null;player.invuln=1.2;toast('The tide drags you back to dry stone')}
function tideToLow(){const t=level.tide;if(!t)return;const {P}=tideTiming();t.clock=Math.max(0,Math.ceil(t.clock/P)*P);t.y=t.low;t.state='low';t.warning=false}
function recordGhost(){if(mode.type!=='timeattack')return;const index=Math.floor(levelElapsed*30);while(ghostRec.length/3<=index)ghostRec.push(Math.round(player.x),Math.round(player.y),player.face)}
function drawGhost(){if(!ghost||mode.type!=='timeattack'||view==='title')return;const f=ghost.frames,i=Math.min(Math.floor(levelElapsed*30),f.length/3-1)*3;if(i<0)return;
 const x=f[i]-camera.x+player.w/2,y=f[i+1]-camera.y,face=f[i+2]||1;ctx.save();ctx.globalAlpha=.4;ctx.fillStyle='#c4b5fd';ctx.shadowColor='#a78bfa';ctx.shadowBlur=10;ctx.translate(x,y);
 ctx.save();ctx.scale(face,1);ctx.fillRect(-6,9,12,13);ctx.fillRect(-5,-2,10,10);ctx.fillRect(-6,22,5,7);ctx.fillRect(1,22,5,7);ctx.restore();ctx.globalAlpha=.75;ctx.font='bold 7px sans-serif';ctx.textAlign='center';ctx.fillText('GHOST',0,-6);ctx.restore()}
function setupBossRush(){enemies=[];hazards=[];items=[];player.x=level.arenaX-290;player.y=level.floor-player.h;level.checkpoint=player.x;level.checkpointY=level.floor-player.h;level.checkpointActive=true;level.goal=level.width+200;camera.x=clamp(player.x-170,0,Math.max(0,level.width-C.W))}
function bossRushNext(){if(mode.round===1){mode.round=2;mode.nextBossIn=1.6;toast('THE KNIGHT RISES AGAIN',true)}else finishMode()}
// Camera
const camera={x:0,y:0};function updateCamera(dt){const ease=1-Math.pow(.0005,dt),target=clamp(player.x-170+player.face*24,0,Math.max(0,level.width-C.W));camera.x=lerp(camera.x,target,ease);if(level.vertical){const topY=level.spireChase&&level.spireChase.active?-60:0,targetY=clamp(player.y+player.h/2-C.H*.55,topY,Math.max(0,level.height-C.H));camera.y=lerp(camera.y,targetY,ease)}else camera.y=lerp(camera.y,0,ease)}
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
 setHUDText('#score',String(scoreValue).padStart(6,'0'));
 setHUDText('#coins',coins);
 setHUDText('#lives',mode.type==='timeattack'?'∞':player.lives>4?'♥×'+player.lives:'♥'.repeat(Math.max(0,player.lives)));
 setHUDText('#timer',Math.ceil(levelTime));
 const runTick=Math.floor(levelElapsed*10);
 if(runTick!==lastRunTimeHudTick){setHUDText('#runTimer',formatRunTime(levelElapsed));lastRunTimeHudTick=runTick}
 setHUDText('#levelLabel',(mode.type==='story'?String(levelIndex+1).padStart(2,'0'):{timeattack:'TIME ATTACK',bossrush:'BOSS RUSH',daily:'DAILY'}[mode.type])+' / '+level.name);
 $('#spireHeightBox').hidden=!level.vertical;
 if(level.vertical){const height=clamp((level.floor-(player.y+player.h/2))/(level.floor-level.goalY)*100,0,100);setHUDText('#spireHeight','▲ '+Math.round(height)+'%')}
 $('#healthBar').style.width=(player.health/maxHealth()*100)+'%';
 $('#manaBar').style.width=player.mana+'%';
 setHUDText('#formStatus',player.form>0?'SHADOW FORM · '+player.form.toFixed(1)+'s':'');
 setHUDText('#dashStatus',player.dashCD>0?player.dashCD.toFixed(1)+'s':'READY');
 const charge=clamp(1-player.dashCD/C.DASH_CD,0,1)*100,dashRing=$('#dashRing').style;
 const dashBackground=`conic-gradient(#c4b5fd ${charge}%,#ffffff22 0)`;
 if(lastDashRingFill!==dashBackground){dashRing.background=dashBackground;lastDashRingFill=dashBackground}
 const hint=$('#hudHint');
 if(boss&&boss.hp>0){const phase=boss.phase===2?' · ENRAGED':'';const html=boss.title+phase+' <span class="bar boss" style="display:inline-block;vertical-align:middle"><i style="width:'+(boss.hp/boss.maxHp*100)+'%"></i></span>';if(hint.innerHTML!==html)hint.innerHTML=html}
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
function startRun(m){pressed.clear();$('#resultShare').hidden=true;audioWake();if(shell.wantsLandscape())shell.enterLandscape();
 mode=Object.assign({},m);if(mode.type==='bossrush'){mode.realm=2;mode.round=1;mode.nextBossIn=0}
 scoreValue=0;coins=0;
 if(mode.type==='story'){player.lives=3+Math.min(2,safeStore.get('bonusLives',0));safeStore.set('bonusLives',0)}else player.lives=mode.type==='timeattack'?99:3;
 player.mana=100;ghost=mode.type==='timeattack'?modes.loadGhost(mode.realm):null;buildLevel(mode.realm);if(mode.type==='story')playtest.start(mode.realm);player.health=maxHealth();
 if(mode.type==='bossrush')setupBossRush();
 view='playing';$('#hud').classList.add('active');showScreen('titleScreen');$('#titleScreen').classList.add('hidden');if(gsapOK)gsap.fromTo('#hud',{opacity:0},{opacity:1,duration:.5});
 if(mode.type!=='story')toast(mode.type==='timeattack'?(ghost?'TIME ATTACK · Beat your ghost: '+formatRunTime(ghost.time):'TIME ATTACK · This run becomes your ghost'):mode.type==='bossrush'?'BOSS RUSH · Two knights stand in your way':'DAILY · '+mode.twistName+' · '+mode.twistDesc,true);
 shell.checkRotate()}
function modeFailed(){
 resultWin=false;
 let title,text,eyebrow;
 if(mode.type==='daily'){title='DAILY FAILED';text=`${mode.twistName} · ${level.name} · fell after ${formatRunTime(levelElapsed)} · try again`;eyebrow='Daily Challenge · '+mode.date}
 else if(mode.type==='bossrush'){title='GAUNTLET LOST';text=`${mode.round===2?'The Ascended Knight':'The Shadow Knight'} stands · ${formatRunTime(levelElapsed)} · try again`;eyebrow='Boss Rush'}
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
 else if(mode.type==='bossrush'){const r=modes.finishBossRush(time);progress.unlock('gauntlet');title='GAUNTLET CLEARED';text=`Both knights have fallen · ${formatRunTime(time)} · Best ${formatRunTime(r.best)}`;eyebrow=r.record?'New Boss Rush record':'Boss Rush'}
 else{const r=modes.finishDaily(mode.date,time);progress.unlock('daily_devotion');title='DAILY CLEARED';text=`${level.name} · ${mode.twistName} · ${formatRunTime(time)} · Best today ${formatRunTime(r.best)}${r.streak>=2?` · 🔥 ${r.streak}-day streak`:''}`;eyebrow=r.record?'New best today':'Daily Challenge'}
 sfx('win');showModeResult(title,text,eyebrow);if(mode.type==='daily')offerShare(true)}
function showModeResult(title,text,eyebrow){view='result';$('#resultShare').hidden=true;$('#hud').classList.remove('active');$('#resultTitle').textContent=title;$('#resultText').textContent=text;$('#resultReport').hidden=true;$('#resultEyebrow').textContent=eyebrow;$('#resultNext').textContent='TRY AGAIN';const again=Object.assign({},mode);$('#resultNext').onclick=()=>startRun(again);showScreen('resultScreen');if(gsapOK)gsap.fromTo('#resultScreen .panel',{scale:.82,opacity:0},{scale:1,opacity:1,duration:.55,ease:'elastic.out(1,.7)'})}
function playEnding(then){view='ending';$('#hud').classList.remove('active');progress.flush();const st=progress.stats();
 ending.play([['Final score',String(scoreValue).padStart(6,'0')],['Souls collected',Math.floor(st.souls)],['Enemies defeated',Math.floor(st.enemies)],['Lives lost',Math.floor(st.deaths)],['Achievements',progress.unlockedCount()+' / '+progress.ACHIEVEMENTS.length],['Time played',Math.max(1,Math.round(st.playTime/60))+' min']]).then(then)}
function pauseGame(){if(view!=='playing')return;pressed.clear();view='paused';showScreen('pauseScreen')}
function resumeGame(){if(view!=='paused'&&view!=='playing')return;pressed.clear();view='playing';showScreen('titleScreen');$('#titleScreen').classList.add('hidden')}
function showResult(title,text,victory){resultWin=!!victory;$('#resultShare').hidden=true;if(mode.type!=='story'&&!victory){modeFailed();return}saveRunProgress();view='result';$('#hud').classList.remove('active');$('#bestScore').textContent=String(bestScore).padStart(6,'0');$('#resultTitle').textContent=title;$('#resultText').textContent=text;$('#resultReport').hidden=!victory;$('#resultEyebrow').textContent=victory?'A legend written in violet':'The shadows claim their due';const secretRun=levelIndex===SECRET;$('#resultNext').textContent=victory&&!secretRun&&levelIndex<levelDefs.length-1?'NEXT REALM':secretRun?'TRY AGAIN':'PLAY AGAIN';$('#resultNext').onclick=()=>{if(victory&&!secretRun&&levelIndex<levelDefs.length-1){buildLevel(levelIndex+1);playtest.start(levelIndex);resumeGame()}else startGame(secretRun?SECRET:0)};showScreen('resultScreen');if(gsapOK)gsap.fromTo('#resultScreen .panel',{scale:.82,opacity:0},{scale:1,opacity:1,duration:.55,ease:'elastic.out(1,.7)'})}
function panel(kind){const content=$('#panelContent');let html='';if(kind!=='controls')rebindAction=null;if(kind!=='gamepad')padRebind=null;if(kind==='how')html=`<div class="panel-head"><div><div class="eyebrow">Field notes</div><h2>HOW TO PLAY</h2></div><button class="close" data-close>✕</button></div><p class="sub">A short guide for surviving the Veil.</p><div class="rows"><div class="row"><span>Move / run</span><span>${primaryKey('left')} ${primaryKey('right')} or ← → · hold ${primaryKey('run')}</span></div><div class="row"><span>Jump / double jump</span><span>${primaryKey('jump')} · tap again in air</span></div><div class="row"><span>Dagger slash</span><span>${primaryKey('slash')} · break cracked runes</span></div><div class="row"><span>Shadow bolt</span><span>${primaryKey('bolt')} · spends 22 mana</span></div><div class="row"><span>Shadow dash</span><span>${primaryKey('dash')} · brief invulnerability</span></div><div class="row"><span>Pause / debug</span><span>${primaryKey('pause')} or Esc · F3 hitboxes</span></div></div><p class="sub" style="margin:15px 0 0">Stomp most enemies to bounce. Crawlers need a slash. Find each hidden star and track your realm best times. Spire winds push sideways; its summit portal triggers a rising-void escape. In the Flooded Crypt, reach a high ledge before the tide comes in. Change keys in Settings → Keyboard controls.</p>`;
 if(kind==='settings'){const tab=(id,label)=>`<button class="tab${settingsTab===id?' on':''}" role="tab" aria-selected="${settingsTab===id}" data-tab="${id}">${label}</button>`,open=(label,attr)=>`<div class="row"><span>${label}</span><button class="toggle choice" ${attr}>CUSTOMIZE ›</button></div>`;
  const body={audio:settingRow('sound','Sound',settings.sound)+volumeRow('master','Master volume',audio.MASTER_LEVELS)+settingRow('music','Music',settings.music)+volumeRow('music','Music volume',audio.MUSIC_LEVELS),
   controls:open('Keyboard keys','data-open-controls')+open('Controller buttons','data-open-gamepad')+open('Touch buttons','data-open-touch')+settingRow('left','Left-handed touch layout',settings.left),
   display:`<div class="row"><span>Text size<small class="key-extra">Menus, hints and messages</small></span><button class="toggle choice" data-text-size aria-label="Change text size">${(TEXT_SIZES.find(x=>x[0]===settings.textSize)||TEXT_SIZES[0])[1]}</button></div>`+open('HUD layout','data-open-hud')+settingRow('contrast','High-contrast warnings',settings.contrast)+settingRow('reduce','Reduced motion',settings.reduce)+`<div class="row"><span>Graphics<small class="key-extra">Lite turns off glow for slower phones</small></span><button class="toggle choice" data-gfx aria-label="Change graphics quality">${GFX_LABEL[settings.gfx]}${settings.gfx==='auto'&&liteActive?' · LITE':''}</button></div>`,
   game:(safeStore.get('hardUnlocked',false)?settingRow('hard','Hard mode',settings.hard):'<div class="row"><span>Hard mode</span><span>Clear all realms to unlock</span></div>')+open('Save data · backup or move device','data-open-save')+open('Playtest report','data-open-playtest')}[settingsTab];
  html=`<div class="panel-head"><div><div class="eyebrow">Make it yours</div><h2>SETTINGS</h2></div><button class="close" data-close>✕</button></div><div class="tabs" role="tablist" aria-label="Settings sections">${tab('audio','AUDIO')}${tab('controls','CONTROLS')}${tab('display','DISPLAY')}${tab('game','GAME')}</div><div class="rows">${body}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button class="btn" data-open-shop>SOUL SHOP · ${souls} SOULS</button><button class="btn" data-close>DONE</button></div>`}
 if(kind==='save')html=`<div class="panel-head"><div><div class="eyebrow">Keep your legend</div><h2>SAVE DATA</h2></div><button class="close" data-close>✕</button></div><p class="sub">Copy this code to back up your progress or move it to another browser or device. Paste a code below to load it. Time Attack ghosts stay on this device; best times travel.</p><textarea class="save-code" id="saveOut" readonly rows="4" aria-label="Your save code">${saves.exportCode()}</textarea><button class="btn primary" data-save-copy style="width:100%;margin:8px 0 14px">COPY MY SAVE CODE</button><textarea class="save-code" id="saveIn" rows="3" placeholder="Paste a save code here (it starts with SV1-)" aria-label="Paste a save code"></textarea><p class="sub save-msg" id="saveMsg" role="status"></p><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn" data-save-load>LOAD CODE</button><button class="btn" data-open-settings>BACK</button></div>`;
 if(kind==='playtest')html=playtest.panelHTML();
 if(kind==='shop'){const bonusLives=Math.min(2,safeStore.get('bonusLives',0)),atCap=bonusLives>=2;html=`<div class="panel-head"><div><div class="eyebrow">Spend your collected souls</div><h2>SOUL SHOP</h2></div><button class="close" data-close>✕</button></div><p class="sub">Wallet: <strong style="color:#f4ce69">${souls} souls</strong>. One extra starting life costs ${C.SOUL_LIFE_COST} souls. Maximum bonus: 2 lives.</p><button class="btn primary" data-buy-life ${souls<C.SOUL_LIFE_COST||atCap?'disabled':''}>${atCap?'LIFE BONUS LIMIT REACHED':`BUY +1 STARTING LIFE · ${C.SOUL_LIFE_COST} SOULS`}</button><div class="screen-footer"><span>Next run bonus</span><strong>${bonusLives} / 2 lives</strong></div>`}
 if(kind==='levels'){const unlocked=safeStore.get('unlocked',0);html=`<div class="panel-head"><div><div class="eyebrow">Choose your realm</div><h2>LEVEL SELECT</h2></div><button class="close" data-close>✕</button></div><p class="sub">Clear a realm to unlock the path ahead.</p><div class="level-grid">${levelCards(unlocked)}${secretCard()}</div>`}
 if(kind==='hud'){const h=settings.hud,choice=(k,label)=>{const opt=HUD_CHOICES[k].find(o=>o[0]===h[k])||HUD_CHOICES[k][0];return `<div class="row"><span>${label}</span><button class="toggle choice" data-hud="${k}" aria-label="Change ${label}">${opt[1]}</button></div>`},flag=(k,label)=>`<div class="row"><span>${label}</span><button class="toggle" data-hud="${k}" aria-label="Toggle ${label}">${h[k]?'SHOW':'HIDE'}</button></div>`;
  html=`<div class="panel-head"><div><div class="eyebrow">Make it yours</div><h2>HUD LAYOUT</h2></div><button class="close" data-close>✕</button></div><p class="sub">Changes apply straight away. Health, mana and score always show.</p><div class="rows">${choice('size','Size')}${choice('opacity','Transparency')}${flag('lives','Lives')}${flag('time','Time limit')}${choice('run','Run timer (wide screens)')}${flag('dash','Dash meter')}${flag('dashText','Dash countdown text')}${flag('height','Spire height')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button class="btn" data-hud-reset>RESET</button><button class="btn" data-open-settings>BACK</button></div>`}
 if(kind==='controls'){const own=savedKeys();html=`<div class="panel-head"><div><div class="eyebrow">Make it yours</div><h2>CONTROLS</h2></div><button class="close" data-close>✕</button></div><p class="sub">Choose an action, then press its new key. Esc cancels. Gamepad and touch controls stay the same.</p><div class="rows">${Object.keys(DEFAULT_KEYS).map(a=>{const extra=own[a].slice(1).map(keyLabel).join(' · ');return `<div class="row"><span>${ACTION_NAMES[a]}${extra?`<small class="key-extra">also ${extra}</small>`:''}</span><button class="toggle choice" data-rebind="${a}" aria-label="Change key for ${ACTION_NAMES[a]}">${rebindAction===a?'PRESS A KEY…':keyLabel(own[a][0])}</button></div>`}).join('')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button class="btn" data-keys-reset>RESET</button><button class="btn" data-open-settings>BACK</button></div>`}
 if(kind==='gamepad'){const pad=navigator.getGamepads&&navigator.getGamepads()[0];html=`<div class="panel-head"><div><div class="eyebrow">Make it yours</div><h2>CONTROLLER</h2></div><button class="close" data-close>✕</button></div><p class="sub">${pad?'Connected: '+pad.id.replace(/\s*\(.*$/,'').slice(0,40)+'.':'No controller found. Connect one and press any button.'} Choose an action, then press its new button. Move with the left stick or d-pad.</p><div class="rows">${PAD_ACTIONS.map(a=>{const extra=padMap[a].slice(1).map(padLabel).join(' · ');return `<div class="row"><span>${ACTION_NAMES[a]}${extra?`<small class="key-extra">also ${extra}</small>`:''}</span><button class="toggle choice" data-padbind="${a}" aria-label="Change button for ${ACTION_NAMES[a]}">${padRebind===a?'PRESS A BUTTON…':padLabel(padMap[a][0])}</button></div>`}).join('')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button class="btn" data-pad-reset>RESET</button><button class="btn" data-open-settings>BACK</button></div>`}
 if(kind==='touch'){const choice=(k,label)=>{const o=TOUCH_CHOICES[k].find(o=>o[0]===settings.touch[k])||TOUCH_CHOICES[k][0];return `<div class="row"><span>${label}</span><button class="toggle choice" data-touch="${k}" aria-label="Change ${label}">${o[1]}</button></div>`};html=`<div class="panel-head"><div><div class="eyebrow">Make it yours</div><h2>TOUCH CONTROLS</h2></div><button class="close" data-close>✕</button></div><p class="sub">For phones and tablets. Changes show on the buttons below this panel, and in game.</p><div class="rows">${choice('size','Button size')}${choice('opacity','Transparency')}${choice('height','Height')}${choice('spread','Position')}${settingRow('left','Left-handed layout',settings.left)}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button class="btn" data-touch-reset>RESET</button><button class="btn" data-open-settings>BACK</button></div>`}
 if(kind==='wardrobe')html=progress.wardrobeHTML();
 if(kind==='modes')html=modes.panelHTML(safeStore.get('unlocked',0),progress.isUnlocked('knightfall')||safeStore.get('unlocked',0)>=3,!safeStore.get('modesIntro',false));
 if(kind==='records')html=progress.panelHTML();
 if(kind==='install')html=`<div class="panel-head"><div><div class="eyebrow">Play offline</div><h2>INSTALL SUPER V</h2></div><button class="close" data-close>✕</button></div><p class="sub">Add the game to your home screen. It opens full screen and plays with no connection.</p><div class="rows"><div class="row"><span>1. Tap the Share button in Safari</span><span>⬆︎</span></div><div class="row"><span>2. Choose “Add to Home Screen”</span><span>＋</span></div><div class="row"><span>3. Open Super V from your home screen</span><span>▶</span></div></div><button class="btn" data-close style="margin-top:14px;width:100%">GOT IT</button>`;
 content.innerHTML=html;if(kind==='playtest')playtest.drawStrips(content);showScreen('panelScreen');content.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>{rebindAction=null;showScreen(view==='title'?'titleScreen':'pauseScreen')});content.querySelectorAll('[data-open-shop]').forEach(b=>b.onclick=()=>panel('shop'));content.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{if(!b.disabled)startGame(+b.dataset.level)});content.querySelectorAll('[data-buy-life]').forEach(b=>b.onclick=()=>{const bonusLives=safeStore.get('bonusLives',0);if(souls<C.SOUL_LIFE_COST||bonusLives>=2)return;souls-=C.SOUL_LIFE_COST;safeStore.set('souls',souls);safeStore.set('bonusLives',bonusLives+1);panel('shop')});content.querySelectorAll('[data-volume]').forEach(b=>b.onclick=()=>{const key=b.dataset.volume+'Volume',list=(b.dataset.volume==='master'?audio.MASTER_LEVELS:audio.MUSIC_LEVELS).map(l=>l[0]);settings[key]=list[(list.indexOf(settings[key])+1)%list.length];safeStore.set(key,settings[key]);audioWake();audio.applyVolume();panel('settings')});
 content.querySelectorAll('[data-open-controls]').forEach(b=>b.onclick=()=>panel('controls'));
 content.querySelectorAll('[data-open-gamepad]').forEach(b=>b.onclick=()=>panel('gamepad'));
 content.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{settingsTab=b.dataset.tab;panel('settings')});
 content.querySelectorAll('[data-text-size]').forEach(b=>b.onclick=()=>{const list=TEXT_SIZES.map(x=>x[0]);settings.textSize=list[(list.indexOf(settings.textSize)+1)%list.length];safeStore.set('textSize',settings.textSize);applyTextSize();panel('settings')});
 content.querySelectorAll('[data-gfx]').forEach(b=>b.onclick=()=>{const list=['auto','high','lite'];settings.gfx=list[(list.indexOf(settings.gfx)+1)%list.length];safeStore.set('gfx',settings.gfx);applyGfx();panel('settings')});
 content.querySelectorAll('[data-open-save]').forEach(b=>b.onclick=()=>panel('save'));
 content.querySelectorAll('[data-open-playtest]').forEach(b=>b.onclick=()=>panel('playtest'));
 content.querySelectorAll('[data-save-copy]').forEach(b=>b.onclick=async()=>{const ok=await copyText($('#saveOut').value);b.textContent=ok?'COPIED ✓ · KEEP IT SOMEWHERE SAFE':'SELECT THE CODE AND COPY IT';if(!ok){$('#saveOut').focus();$('#saveOut').select()}});
 content.querySelectorAll('[data-save-load]').forEach(b=>b.onclick=()=>{const msg=$('#saveMsg'),code=$('#saveIn').value,r=saves.parse(code);if(!r.ok){msg.textContent=r.msg;msg.classList.add('bad');delete b.dataset.confirm;b.textContent='LOAD CODE';return}
  if(!b.dataset.confirm){b.dataset.confirm='1';msg.classList.remove('bad');msg.textContent=`Valid code${r.time?' from '+new Date(r.time).toLocaleDateString():''}: ${r.count} saved items, realms unlocked up to ${String(Math.min(levelDefs.length,(+r.unlocked||0)+1)).padStart(2,'0')}. Loading replaces the progress on this device. Press again to confirm.`;b.textContent='CONFIRM · REPLACE MY SAVE';return}
  progress.freeze();playtest.freeze();saves.importCode(code);msg.textContent='Save loaded. Restarting…';setTimeout(()=>location.reload(),500)});
 content.querySelectorAll('[data-pt-copy]').forEach(b=>b.onclick=async()=>{const ok=await copyText(playtest.reportText());b.textContent=ok?'COPIED ✓':'COPY FAILED'});
 content.querySelectorAll('[data-pt-reset]').forEach(b=>b.onclick=()=>{if(!b.dataset.confirm){b.dataset.confirm='1';b.textContent='SURE? TAP AGAIN';return}playtest.reset();panel('playtest')});
 content.querySelectorAll('[data-padbind]').forEach(b=>b.onclick=()=>{padRebind=b.dataset.padbind;const g=navigator.getGamepads&&navigator.getGamepads()[0];padPrev=g?g.buttons.map(x=>!!(x&&x.pressed)):[];panel('gamepad')});
 content.querySelectorAll('[data-pad-reset]').forEach(b=>b.onclick=()=>{safeStore.set('pad',{});padMap=loadPad();panel('gamepad')});
 content.querySelectorAll('[data-open-touch]').forEach(b=>b.onclick=()=>panel('touch'));
 content.querySelectorAll('[data-touch]').forEach(b=>b.onclick=()=>{const k=b.dataset.touch,list=TOUCH_CHOICES[k].map(o=>o[0]);settings.touch[k]=list[(list.indexOf(settings.touch[k])+1)%list.length];safeStore.set('touch',settings.touch);applyTouch();panel('touch')});
 content.querySelectorAll('[data-touch-reset]').forEach(b=>b.onclick=()=>{settings.touch=Object.assign({},TOUCH_DEFAULTS);safeStore.set('touch',settings.touch);applyTouch();panel('touch')});
 content.querySelectorAll('[data-open-wardrobe]').forEach(b=>b.onclick=()=>panel('wardrobe'));
 content.querySelectorAll('[data-open-records]').forEach(b=>b.onclick=()=>panel('records'));
 content.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>{if(b.disabled)return;progress.wear(b.dataset.look,b.dataset.id);lookColors=progress.look();panel('wardrobe')});
 content.querySelectorAll('[data-intro-ok]').forEach(b=>b.onclick=()=>{safeStore.set('modesIntro',true);panel('modes')});
 content.querySelectorAll('[data-rebind]').forEach(b=>b.onclick=()=>{rebindAction=b.dataset.rebind;panel('controls')});
 content.querySelectorAll('[data-keys-reset]').forEach(b=>b.onclick=()=>{safeStore.set('keys',{});applyKeys({});panel('controls')});
 content.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{if(b.disabled)return;const t=b.dataset.mode;if(t==='timeattack')startRun({type:'timeattack',realm:+b.dataset.realm});else if(t==='bossrush')startRun({type:'bossrush'});else{const d=modes.daily();startRun({type:'daily',realm:d.realm,date:d.date,twist:d.twist.id,twistName:d.twist.name,twistDesc:d.twist.desc})}});
 content.querySelectorAll('[data-open-hud]').forEach(b=>b.onclick=()=>panel('hud'));content.querySelectorAll('[data-open-settings]').forEach(b=>b.onclick=()=>panel('settings'));
 content.querySelectorAll('[data-hud]').forEach(b=>b.onclick=()=>{const k=b.dataset.hud,h=settings.hud;if(HUD_CHOICES[k]){const list=HUD_CHOICES[k].map(o=>o[0]);h[k]=list[(list.indexOf(h[k])+1)%list.length]}else h[k]=!h[k];safeStore.set('hud',h);applyHUD();panel('hud')});
 content.querySelectorAll('[data-hud-reset]').forEach(b=>b.onclick=()=>{settings.hud=Object.assign({},HUD_DEFAULTS);safeStore.set('hud',settings.hud);applyHUD();panel('hud')});
 content.querySelectorAll('[data-setting]').forEach(b=>b.onclick=()=>{const key=b.dataset.setting;settings[key]=!settings[key];safeStore.set(key,settings[key]);if(key==='left'){const direction=settings.left?'row-reverse':'row';$('#landscapeTouch').style.flexDirection=direction;$('#portraitTouch').style.flexDirection=direction}if(key==='reduce'){gsapOK=!!window.gsap&&!settings.reduce;document.documentElement.classList.toggle('reduce-motion',settings.reduce);if(window.gsap)settings.reduce?gsap.globalTimeline.pause():gsap.globalTimeline.play()}if(key==='sound'){audio.applyVolume();$('#muteBtn').textContent=settings.sound?'♫':'×'}if(key==='music'&&settings.music)audioWake();panel($('#panelContent [data-touch]')?'touch':'settings')})}
async function copyText(text){try{await navigator.clipboard.writeText(text);return true}catch{const t=document.createElement('textarea');t.value=text;t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();return ok}}
function volumeRow(key,label,levels){return `<div class="row"><span>${label}</span><button class="toggle choice" data-volume="${key}" aria-label="Change ${label}">${(levels.find(l=>l[0]===settings[key+'Volume'])||levels[2])[1]}</button></div>`}
function settingRow(key,label,on){return `<div class="row"><span>${label}</span><button class="toggle" data-setting="${key}" aria-label="Toggle ${label}">${on?'ON':'OFF'}</button></div>`}
function levelCards(unlocked){
 const descriptions=['Ruins stir beneath the stone.','The lost forest swallows the light.','The shadow knight awaits.','Climb the moving platforms and pierce the clouds.','Below the spire, the tide remembers.'];
 return levelDefs.map((realm,i)=>{
  const grade=safeStore.get('grade'+(i+1),'—'),stats=safeStore.get('realmStats'+(i+1),null);
  const total=stats?stats.total:(realm.map.join('').match(/o/g)||[]).length,ratio=stats?Math.round(stats.coins/Math.max(1,total)*100):0;
  const star=stats&&stats.star?'★':'☆';
  const bestTime=safeStore.get('realmTime'+(i+1),null),hardTime=safeStore.get('realmTimeHard'+(i+1),null);
  return `<button class="btn level-card" data-level="${i}" ${i>unlocked?'disabled':''} style="${i>unlocked?'opacity:.45;cursor:not-allowed':''}"><span class="eyebrow">REALM 0${i+1}</span><strong>${realm.name}</strong><small>${descriptions[i]}</small><span class="level-best"><b class="level-grade">${grade==='—'?'☆':grade}</b> ${star} · ${stats?stats.coins:0}/${total} souls</span><span class="level-best">Best time · ${bestTime===null?'--:--.--':formatRunTime(bestTime)}${hardTime===null?'':` · Hard ${formatRunTime(hardTime)}`}</span><span class="level-meter"><i style="width:${ratio}%"></i></span><span style="font-size:10px;color:#c4b5fd">${i>unlocked?'LOCKED':'ENTER →'}</span></button>`
 }).join('')
}// the secret sixth realm's card appears once all five hidden stars are found
function secretCard(){if(!secretOpen())return '';const grade=safeStore.get('grade6','—'),best=safeStore.get('realmTime6',null);return `<button class="btn level-card secret-card" data-level="${SECRET}"><span class="eyebrow">SECRET REALM</span><strong>${levelDefs.secret.name}</strong><small>Where every realm's shadow gathers.</small><span class="level-best"><b class="level-grade">${grade==='—'?'☆':grade}</b> · Best time · ${best===null?'--:--.--':formatRunTime(best)}</span><span style="font-size:10px;color:#e0b3ff">ENTER THE VOID →</span></button>`}

function setTitle(){if((view==='paused'||view==='playing')&&mode.type==='story')playtest.quit(levelIndex);saveRunProgress();pressed.clear();view='title';$('#hud').classList.remove('active');showScreen('titleScreen');if(gsapOK){gsap.fromTo('#titleScreen h1',{y:-24,opacity:0},{y:0,opacity:1,duration:.8,ease:'bounce.out'});gsap.to('#playBtn',{scale:1.025,duration:.8,yoyo:true,repeat:-1,ease:'sine.inOut'})}}
// Game Loop
function update(dt){
 worldFrame++;if(view!=='playing')return;
 levelElapsed+=dt;levelTime=Math.max(0,levelTime-dt);runePulse=Math.max(0,runePulse-dt);
 for(const plat of level.platforms)if(plat.moving){plat.prevX=plat.x;plat.x=plat.homeX+Math.sin(worldFrame*.025+plat.phase)*32;plat.deltaX=plat.x-plat.prevX}
 const reachedRune=level.vertical?Math.abs(player.x+player.w/2-level.runeX)<24&&Math.abs(player.y+player.h-(level.runeBaseY-9))<20:player.x>=level.runeX;
 if(!level.checkpointActive&&reachedRune){level.checkpointActive=true;level.checkpoint=level.vertical?level.runeX+6:level.runeX-10;level.checkpointY=level.vertical?level.runeBaseY-9-player.h:level.floor-player.h;toast('RUNE CHECKPOINT · Progress anchored',true);sfx('checkpoint')}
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
  if(boss.deathTimer<=0){score(2500);spawnBurst(boss.x+boss.w/2,level.floor-40,45,palette.violet);boss=null;slow=.25;setTimeout(()=>slow=1,950);flash=settings.reduce?.25:.75;flashColor='#ffffff';shake=Math.max(shake,8);progress.add('bosses');if(mode.type==='bossrush')bossRushNext();else if(!safeStore.get('bossRushHint',false)){safeStore.set('bossRushHint',true);setTimeout(()=>toast('BOSS RUSH UNLOCKED · find it in Game Modes',true),900)}safeStore.set('unlocked',Math.max(safeStore.get('unlocked',0),2))}
 }
 const reachedGoal=level.vertical?Math.abs(player.x+player.w/2-level.goalX)<20&&Math.abs(player.y+player.h/2-level.goalY)<26:player.x>level.goal;
 if(!player.dead&&reachedGoal){
  if(boss){player.x=level.goal;if(boss.hp>0)toast('The knight still stands.')}
  else if(level.vertical&&!(level.spireChase&&level.spireChase.active))beginSpireChase();
  else nextLevel()
 }
 updateHUD()
}
function draw(){ctx.save();if(shake>0){ctx.translate(rand(-shake,shake),rand(-shake,shake));shake*=.84;if(shake<.15)shake=0}drawLevel();drawGhost();for(const p of particles){ctx.globalAlpha=clamp(p.life/p.max,0,1);ctx.fillStyle=p.color;if(p.text){ctx.font='bold '+p.size+'px system-ui';ctx.fillText(p.text,p.x-camera.x,p.y-camera.y)}else ctx.fillRect(p.x-camera.x,p.y-camera.y,p.size,p.size)}ctx.globalAlpha=1;
 afterimages.forEach(a=>{ctx.globalAlpha=a.life*1.7;ctx.fillStyle='#a78bfa';ctx.fillRect(a.x-camera.x,a.y-camera.y,player.w,player.h)});ctx.globalAlpha=1;
 if(debug){ctx.strokeStyle='#62f8e9';ctx.lineWidth=1;ctx.strokeRect(player.x-camera.x,player.y-camera.y,player.w,player.h);enemies.forEach(e=>e.alive&&ctx.strokeRect(e.x-camera.x,e.y-camera.y,e.w,e.h));ctx.fillStyle='#fff';ctx.font='10px monospace';ctx.fillText('FPS '+fps+' · x '+Math.round(player.x)+' · entities '+(enemies.length+projectiles.length),8,258)}
 ctx.restore();
 // full-screen flash: red when hurt, white on the final boss blow
 if(flash>.01){ctx.globalAlpha=Math.min(1,flash);ctx.fillStyle=flashColor;ctx.fillRect(0,0,C.W,C.H);ctx.globalAlpha=1;flash*=.86}else flash=0}
function frame(ts){requestAnimationFrame(frame);pollGamepad();const delta=Math.min(.1,(ts-last)/1000||0);last=ts;watchPerf(delta);if(view==='paused'||view==='result')drawPortraits();fpsClock+=delta;frames++;if(fpsClock>=.5){fps= Math.round(frames/fpsClock);frames=0;fpsClock=0}if(view==='playing'){acc+=delta*slow*(mode.twist==='swift'?1.35:1);let steps=0;while(acc>=1/60&&steps<6){if(hitStop>0)hitStop=Math.max(0,hitStop-1/60);else update(1/60);acc-=1/60;steps++}if(steps>=6)acc=0}else acc=0;draw()}
function resize(){const dpr=liteActive?1:Math.min(devicePixelRatio||1,2),w=Math.round(C.W*dpr),h=Math.round(C.H*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.imageSmoothingEnabled=false}
addEventListener('resize',resize);addEventListener('orientationchange',()=>setTimeout(resize,100));document.addEventListener('visibilitychange',()=>{if(document.hidden&&view==='playing')pauseGame()});
// Menus & controls
$('#playBtn').onclick=()=>startGame(Math.min(safeStore.get('unlocked',0),levelDefs.length-1));$('#howBtn').onclick=()=>panel('how');$('#settingsBtn').onclick=()=>{settingsTab='audio';panel('settings')};$('#levelBtn').onclick=()=>panel('levels');$('#modesBtn').onclick=()=>panel('modes');$('#recordsBtn').onclick=()=>panel('records');
$('#pauseBtn').onclick=pauseGame;$('#muteBtn').onclick=toggleMute;$('#resumeBtn').onclick=resumeGame;$('#pauseSettingsBtn').onclick=()=>{settingsTab='audio';panel('settings')};$('#quitBtn').onclick=setTitle;$('#resultTitleBtn').onclick=setTitle;
$('#fullscreenBtn').onclick=$('#hudFullscreenBtn').onclick=async()=>{try{if(!document.fullscreenElement)await $('#gameWrap').requestFullscreen();else await document.exitFullscreen()}catch(e){toast('Fullscreen is not available here.')}};
$('#panelScreen').addEventListener('click',e=>{if(e.target.id==='panelScreen'&&view==='title')showScreen('titleScreen')});
applyHUD();
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
if(settings.left){document.body.classList.add('left-handed');$('#landscapeTouch').style.flexDirection='row-reverse';$('#portraitTouch').style.flexDirection='row-reverse'}
// Loading screen, landscape on phones, install button (js/shell.js)
const shell=window.createSuperVShell({$,store:safeStore,settings,get view(){return view},get gsapOK(){return gsapOK},pauseGame,resumeGame,audioWake,panel,toast});
// Stats and achievements (js/progress.js), game modes (js/modes.js)
const progress=window.createSuperVProgress({store:safeStore,realmCount:levelDefs.length,formatTime:formatRunTime,onUnlock(a,reward){toast('ACHIEVEMENT · '+a.name.toUpperCase()+(reward?' · '+reward+' unlocked':''),true);sfx('achievement');if(a.id==='star_seeker'){safeStore.set('secretOpen',true);setTimeout(()=>toast('A HIDDEN DOOR OPENS · find it in Level Select',true),2800)}lookColors=progress.look()}});
lookColors=progress.look();
const modes=window.createSuperVModes({store:safeStore,realms:levelDefs,formatTime:formatRunTime});
// Controller and arrow-key menus (js/menu-nav.js), ending and credits (js/ending.js)
const menuNav=window.createSuperVMenuNav({$,getView:()=>view,back:menuBack,start(){if(view==='paused')resumeGame()}});
const ending=window.createSuperVEnding({mount:$('#gameWrap'),drawSprite:renderer.drawSprite,reduce:()=>settings.reduce,author:'VINCENZO'});
applyGfx();
if(gsapOK){gsap.fromTo('.hero img',{x:25,opacity:0},{x:0,opacity:1,duration:1.1,delay:.18,ease:'power2.out'});gsap.to('.hero img',{y:-7,duration:2.5,yoyo:true,repeat:-1,ease:'sine.inOut'})}
resize();$('#bestScore').textContent=String(bestScore).padStart(6,'0');buildLevel(0);$('#toast').classList.remove('show');setTitle();requestAnimationFrame(frame);
})();
