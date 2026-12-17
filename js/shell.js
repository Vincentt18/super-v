// Loading screen, landscape on phones, and the Install · Play offline button.
// s: {$, store, settings, get view, get gsapOK, pauseGame, resumeGame, audioWake, panel, toast}
window.createSuperVShell=function(s){
 const {$}=s;
 const isTouch=matchMedia('(hover:none) and (pointer:coarse)').matches,portraitMQ=matchMedia('(orientation: portrait)');
 const isStandalone=()=>matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches||navigator.standalone===true;
 let pausedForRotate=false,installPrompt=null;
 function allowPortrait(){try{return sessionStorage.getItem('superV.allowPortrait')==='1'}catch(e){return false}}
 async function enterLandscape(){if(!isTouch)return;const wrap=$('#gameWrap');
  try{if(!isStandalone()&&!document.fullscreenElement&&wrap.requestFullscreen)await wrap.requestFullscreen({navigationUI:'hide'})}catch(e){}
  try{if(screen.orientation&&screen.orientation.lock)await screen.orientation.lock('landscape')}catch(e){}
  checkRotate()}
 function checkRotate(){if(!isTouch)return;const view=s.view,show=portraitMQ.matches&&!allowPortrait()&&(view==='playing'||(pausedForRotate&&view==='paused'));
  $('#rotateHint').hidden=!show;if(show&&view==='playing'){s.pauseGame();pausedForRotate=true}
  if(!show&&pausedForRotate){pausedForRotate=false;if(s.view==='paused')s.resumeGame()}}
 portraitMQ.addEventListener('change',checkRotate);
 $('#rotateSkip').onclick=()=>{try{sessionStorage.setItem('superV.allowPortrait','1')}catch(e){}checkRotate()};
 function hideLoader(){const loader=$('#loader');if(!loader||loader.classList.contains('done'))return;loader.classList.add('done');setTimeout(()=>loader.remove(),700);
  if(s.gsapOK&&s.view==='title'){gsap.fromTo('#titleScreen h1',{y:-24,opacity:0},{y:0,opacity:1,duration:.8,ease:'bounce.out'});gsap.fromTo('.hero img',{x:25,opacity:0},{x:0,opacity:1,duration:1.1,delay:.18,ease:'power2.out'})}}
 // The first visit shows the full intro animation; returning players get in as soon as the game is ready.
 const returning=s.store.get('visited',false);
 function finishLoading(){s.store.set('visited',true);const minimum=s.settings.reduce?0:returning?350:1300;
  setTimeout(()=>{if(!isTouch){hideLoader();return}
   $('#loaderTap').hidden=false;$('#loaderStatus').textContent=isStandalone()?'Ready':'Best played in landscape';
   $('#loader').onclick=()=>{s.audioWake();enterLandscape();hideLoader()}},Math.max(0,minimum-performance.now()))}
 if(document.readyState==='complete')finishLoading();else addEventListener('load',finishLoading,{once:true});
 const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 function updateInstallBtn(){$('#installBtn').hidden=isStandalone()||!/^https?:$/.test(location.protocol)||!(installPrompt||isIOS)}
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;updateInstallBtn()});
 addEventListener('appinstalled',()=>{installPrompt=null;updateInstallBtn();s.toast('INSTALLED · Super V now plays offline',true)});
 // browsers only allow the install prompt after a real click or tap (not a controller button), so keep the offer if it is refused
 $('#installBtn').onclick=async()=>{if(installPrompt){const prompt=installPrompt;try{await prompt.prompt()}catch(e){s.toast('Click or tap Install to add Super V to this device');return}installPrompt=null;try{await prompt.userChoice}catch(e){}updateInstallBtn()}else if(isIOS)s.panel('install')};
 updateInstallBtn();
 return {isTouch,wantsLandscape(){return isTouch&&portraitMQ.matches&&!allowPortrait()},enterLandscape,checkRotate};
};
