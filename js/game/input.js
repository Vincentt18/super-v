// Super V: Shadowbound · js/game/input.js: keyboard, controller and touch controls; the sound hookup.
// The js/game/ files share one global scope and load in order (see index.html): code that runs at load
// may only use names from this file or earlier ones; anything inside a function can use any of them.
'use strict';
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
let lastInput=matchMedia('(pointer: coarse)').matches?'touch':'keys';
const PAD_NAMES=['A','B','X','Y','LB','RB','LT','RT','BACK','START','L-STICK','R-STICK','D-PAD ↑','D-PAD ↓','D-PAD ←','D-PAD →','HOME'];
const padLabel=i=>PAD_NAMES[i]||'BUTTON '+i;
let padMap=loadPad(),padRebind=null,padPrev=[];
function loadPad(){const saved=safeStore.get('pad',{})||{},m={};for(const a of PAD_ACTIONS)m[a]=Array.isArray(saved[a])&&saved[a].length?saved[a].slice():PAD_DEFAULTS[a].slice();return m}
function rebindPad(action,idx){const old=padMap[action][0];
 for(const a of PAD_ACTIONS){if(a===action)continue;const i=padMap[a].indexOf(idx);if(i<0)continue;if(i===0&&!padMap[a].includes(old))padMap[a][0]=old;else padMap[a].splice(i,1);if(!padMap[a].length)padMap[a]=[old]}
 padMap[action]=[idx,...padMap[action].slice(1).filter(k=>k!==idx)];safeStore.set('pad',padMap)}
function pollGamepad(){const g=navigator.getGamepads&&navigator.getGamepads()[0],next=new Set();if(!padRebind&&menuNav.pollPad(g,1/60)){gamepadHeld.clear();if(g)for(const a of PAD_ACTIONS)if(padMap[a].some(i=>g.buttons[i]&&g.buttons[i].pressed))gamepadHeld.add(a);gamepadPressed.clear();return}if(g){const now=g.buttons.map(b=>!!(b&&b.pressed));
 if(padRebind){const idx=now.findIndex((p,i)=>p&&!padPrev[i]&&i!==14&&i!==15);padPrev=now;if(idx>=0){const a=padRebind;padRebind=null;rebindPad(a,idx);gamepadPressed.clear();panel('gamepad')}return}
 padPrev=now;for(const a of PAD_ACTIONS)if(padMap[a].some(i=>now[i]))next.add(a);if(next.size)lastInput='pad'}for(const action of next)if(!gamepadHeld.has(action))gamepadPressed.add(action);gamepadHeld.clear();for(const action of next)gamepadHeld.add(action);if(gamepadPressed.has('pause')){if(view==='playing')pauseGame();else if(view==='paused')resumeGame();gamepadPressed.clear()}else if(view!=='playing')gamepadPressed.clear()}
addEventListener('keydown',e=>{if(e.target&&e.target.tagName==='TEXTAREA')return;lastInput='keys';if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(!keys.has(e.code)&&tapKeys.has(e.code))pressed.add(e.code);keys.add(e.code);if(e.code==='F3')debug=!debug;if(actionMap.pause.includes(e.code)){if(view==='playing')pauseGame();else if(view==='paused')resumeGame()}},{passive:false});
addEventListener('keyup',e=>{keys.delete(e.code);if(actionMap.jump.includes(e.code)&&player.vy< -90)player.vy=-90});
function bindTouch(container){container.innerHTML='';const group=document.createElement('div');group.className='touch-group';const dpad=document.createElement('div');dpad.className='touch-dpad';[['left','←','left'],['right','→','right']].forEach(([cls,label,act])=>{const b=document.createElement('button');b.className='touch-btn '+cls;b.textContent=label;b.setAttribute('aria-label',act);bindTouchButton(b,act);dpad.appendChild(b)});const acts=document.createElement('div');acts.className='touch-group';[['A','slash'],['B','bolt'],['✦','dash'],['↑','jump']].forEach(([label,act])=>{const b=document.createElement('button');b.className='touch-btn';b.textContent=label;b.setAttribute('aria-label',act);bindTouchButton(b,act);acts.appendChild(b)});group.append(dpad);container.append(group,acts)}
function bindTouchButton(el,act){const codes={left:'Touch:left',right:'Touch:right',jump:'Touch:jump',slash:'Touch:slash',bolt:'Touch:bolt',dash:'Touch:dash'};el.addEventListener('pointerdown',e=>{e.preventDefault();lastInput='touch';el.setPointerCapture(e.pointerId);touchPointers.set(e.pointerId,codes[act]);keys.add(codes[act]);if(tapActions.has(act))pressed.add(codes[act]);el.classList.add('down');audioWake();if(navigator.vibrate)navigator.vibrate(8)});const release=e=>{const code=touchPointers.get(e.pointerId);if(code){touchPointers.delete(e.pointerId);if(!Array.from(touchPointers.values()).includes(code))keys.delete(code)}el.classList.remove('down')};el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('lostpointercapture',release)}
bindTouch($('#landscapeTouch'));bindTouch($('#portraitTouch'));
// Audio (js/audio.js)
const audio=window.createSuperVAudio({settings,get view(){return view},get boss(){return boss},get level(){return level},get levelIndex(){return levelIndex}});
function audioWake(){audio.wake()}
function sfx(name,pitch){audio.sfx(name,pitch)}
function toggleMute(){settings.sound=!settings.sound;safeStore.set('sound',settings.sound);audio.applyVolume();$('#muteBtn').textContent=settings.sound?'♫':'×';if(settings.sound)audioWake()}
