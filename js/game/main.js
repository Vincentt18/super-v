// Super V: Shadowbound · js/game/main.js: menu buttons and start-up (runs last).
// The js/game/ files share one global scope and load in order (see index.html): code that runs at load
// may only use names from this file or earlier ones; anything inside a function can use any of them.
'use strict';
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
const progress=window.createSuperVProgress({store:safeStore,realmCount:levelDefs.length,formatTime:formatRunTime,medals:medalCount,onUnlock(a,reward){toast('ACHIEVEMENT · '+a.name.toUpperCase()+(reward?' · '+reward+' unlocked':''),true);sfx('achievement');if(a.id==='star_seeker'){safeStore.set('secretOpen',true);setTimeout(()=>toast('A HIDDEN DOOR OPENS · find it in Level Select',true),2800)}lookColors=progress.look()}});
lookColors=progress.look();
const modes=window.createSuperVModes({store:safeStore,realms:levelDefs,formatTime:formatRunTime});
// Controller and arrow-key menus (js/menu-nav.js), ending and credits (js/ending.js)
const menuNav=window.createSuperVMenuNav({$,getView:()=>view,back:menuBack,start(){if(view==='paused')resumeGame()}});
const ending=window.createSuperVEnding({mount:$('#gameWrap'),drawSprite:renderer.drawSprite,reduce:()=>settings.reduce,author:'VINCENZO'});
applyGfx();
if(gsapOK){gsap.fromTo('.hero img',{x:25,opacity:0},{x:0,opacity:1,duration:1.1,delay:.18,ease:'power2.out'});gsap.to('.hero img',{y:-7,duration:2.5,yoyo:true,repeat:-1,ease:'sine.inOut'})}
resize();$('#bestScore').textContent=String(bestScore).padStart(6,'0');buildLevel(0);$('#toast').classList.remove('show');setTitle();requestAnimationFrame(frame);
