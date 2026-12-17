// Super V: Shadowbound · js/game/config.js: settings, graphics quality and shared helpers.
// The js/game/ files share one global scope and load in order (see index.html): code that runs at load
// may only use names from this file or earlier ones; anything inside a function can use any of them.
'use strict';
// Config
const GAME_URL=(document.querySelector('meta[property="og:url"]')||{}).content||location.href.split('#')[0];
const C={W:480,H:270,TILE:24,GRAVITY:920,WALK:150,RUN:220,JUMP:340,COYOTE:.105,BUFFER:.13,MANA_MAX:100,BOLT_COST:22,DASH_CD:.75,INVULN:.9,LEVEL_TIME:200,PARTICLE_CAP:180,SOUL_LIFE_COST:8,MAX_BONUS_LIVES:2};
const $=s=>document.querySelector(s), canvas=$('#game'),ctx=canvas.getContext('2d',{alpha:false}), touchPointers=new Map();
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let gsapOK=window.gsap&&!reduced;
const safeStore={get(k,d){try{const v=localStorage.getItem('superV.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('superV.'+k,JSON.stringify(v))}catch(e){if(typeof toast==='function')toast('Progress could not be saved on this browser.')}}};
const settings={sound:safeStore.get('sound',true),music:safeStore.get('music',true),left:safeStore.get('left',false),reduce:reduced||safeStore.get('reduce',false),hard:safeStore.get('hard',false)};
settings.contrast=safeStore.get('contrast',false);settings.signs=safeStore.get('signs',true);settings.assist=Object.assign({speed:1,hearts:false,timer:false,tide:false,invincible:false},safeStore.get('assist',{}));settings.textSize=safeStore.get('textSize','normal');settings.gfx=safeStore.get('gfx','auto');settings.musicVolume=safeStore.get('musicVolume','high');settings.masterVolume=safeStore.get('masterVolume','high');
// Soul Shop upgrades: bought with souls, kept forever, story mode only (so Daily times stay comparable)
const UPGRADES=[{id:'mana',name:'DEEP WELL',desc:'+10 max mana',costs:[20,40]},{id:'dash',name:'QUICK SHADOW',desc:'Dash recharges 0.1 s faster',costs:[25,50]},{id:'heart',name:'IRON HEART',desc:'+1 heart',costs:[60]}];
const upgrades=Object.assign({mana:0,dash:0,heart:0},safeStore.get('upgrades',{}));
settings.useUpgrades=safeStore.get('useUpgrades',true);
function upgradeLevel(k){return mode.type==='story'&&settings.useUpgrades?upgrades[k]||0:0}
function manaMax(){return C.MANA_MAX+10*upgradeLevel('mana')}
function dashCooldown(){return C.DASH_CD-.1*upgradeLevel('dash')}
// Realm medals: three per realm, each pays MEDAL_SOULS once
// medals earned across all six realms (five story realms and the secret one)
// medals are kept per realm: 'medals1'… for normal clears and 'medalsHard1'… for hard ones, which count separately
function medalKey(i,hard){return (hard?'medalsHard':'medals')+i}
function medalCount(hard=false){let n=0;for(let i=1;i<=6;i++)n+=Object.values(safeStore.get(medalKey(i,hard),{})).filter(Boolean).length;return n}
// hard layouts are longer and busier, so their par is 15% looser
function parTime(realm,hard){return hard?Math.round(realm.par*1.15):realm.par}
// Dash trails: cosmetic colours for the dash afterimage, bought with souls once the upgrades are done
const TRAILS=[{id:'violet',name:'VIOLET',color:'#a78bfa',cost:0},{id:'gold',name:'GILDED',color:'#f4ce69',cost:30},{id:'ember',name:'EMBER',color:'#ff8a3d',cost:30},{id:'frost',name:'FROST',color:'#9dd8ff',cost:30},{id:'prism',name:'PRISM',color:'prism',cost:60}];
const trails=Object.assign({owned:['violet'],wear:'violet'},safeStore.get('trails',{}));
function trailColor(age){const t=TRAILS.find(x=>x.id===trails.wear)||TRAILS[0];return t.color==='prism'?`hsl(${(age*360+worldFrame*6)%360},90%,70%)`:t.color}
const MEDAL_TOTAL=18,MEDALS=[{id:'untouched',name:'NO HIT',desc:'Clear without losing a heart'},{id:'souls',name:'ALL SOULS',desc:'Collect every soul in the realm'},{id:'par',name:'PAR',desc:'Beat the par time'}],MEDAL_SOULS=5;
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
const ASSIST_SPEEDS=[[1,'100%'],[.85,'85%'],[.7,'70%']];
const assistOn=k=>mode.type==='story'&&(k?(k==='speed'?settings.assist.speed<1:!!settings.assist[k]):settings.assist.speed<1||['hearts','timer','tide','invincible'].some(x=>settings.assist[x]));
let levelAssisted=false;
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
