// Ending: a dawn scene over the realms, a short epilogue, rolling credits and the final tally.
// s: {mount (element), drawSprite(ctx, opts), reduce(), author}
window.createSuperVEnding=function(s){
 const EPILOGUE=['The tide falls quiet. The void sleeps.','Five realms remember the light.','But the shadow you carry is yours now.','And it will answer when you call.'];
 const CREDITS=[['SUPER V: SHADOWBOUND',''],['Created by',s.author],['Design · code · levels · music','Made from scratch, no engine'],['Original soundtrack','Slowed phonk, synthesized live in your browser'],['Animation','GSAP by GreenSock'],['Playtesters','Everyone who fell into the void so you didn’t have to'],['And you','For walking all five realms']];
 let el=null,raf=0;
 function build(){
  el=document.createElement('div');el.className='ending';el.id='endingScreen';el.setAttribute('role','dialog');el.setAttribute('aria-label','Ending');
  el.innerHTML=`<canvas class="ending-scene" width="480" height="270" aria-hidden="true"></canvas><div class="ending-text" aria-live="polite"></div><div class="ending-roll"><div class="ending-credits"></div></div><div class="ending-final" hidden></div><button class="ending-skip btn">SKIP ›</button>`;
  s.mount.appendChild(el);return el}
 function drawScene(g,t){
  const W=480,H=270,dawn=Math.min(1,t/14);
  const sky=g.createLinearGradient(0,0,0,H);sky.addColorStop(0,mix('#0b0820','#2b1f52',dawn));sky.addColorStop(.55,mix('#1d1236','#c0607a',dawn));sky.addColorStop(1,mix('#2a1838','#ffb27a',dawn));g.fillStyle=sky;g.fillRect(0,0,W,H);
  // sun
  const sunY=232-dawn*70;g.fillStyle='#ffd9a0';g.globalAlpha=.35;g.beginPath();g.arc(330,sunY,34,0,7);g.fill();g.globalAlpha=1;g.fillStyle='#fff1d6';g.beginPath();g.arc(330,sunY,20,0,7);g.fill();
  // distant spire and castle silhouettes
  g.fillStyle=mix('#140d26','#3a2648',dawn);g.fillRect(70,92,16,140);g.fillRect(64,86,28,10);g.fillRect(74,62,8,26);g.fillRect(150,150,70,80);for(let x=150;x<220;x+=12)g.fillRect(x,142,7,9);g.fillRect(196,118,14,34);
  // water far away, catching the light
  g.fillStyle=mix('#10223a','#e88f7a',dawn*.8);g.globalAlpha=.6;for(let i=0;i<6;i++)g.fillRect(240+i*30+Math.sin(t*1.5+i)*4,226+i%2*4,18,1);g.globalAlpha=1;
  // foreground cliff
  g.fillStyle='#0d0a17';g.beginPath();g.moveTo(0,H);g.lineTo(0,214);g.lineTo(150,206);g.lineTo(196,214);g.lineTo(232,236);g.lineTo(232,H);g.fill();g.fillStyle='#231a36';g.fillRect(0,212,196,3);
  // souls rising
  for(let i=0;i<14;i++){const px=(i*67+t*9)%480,py=250-((t*18+i*41)%240);g.globalAlpha=.25+.5*Math.abs(Math.sin(t+i));g.fillStyle=i%3?'#c4b5fd':'#ffe29a';g.fillRect(px,py,2,2)}g.globalAlpha=1;
  // Super V on the cliff edge, cape in the wind
  s.drawSprite(g,{x:168,y:209,scale:1.25,face:1,frame:Math.floor(t*60),pose:'idle'})}
 function mix(a,b,t){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),x=p(a),y=p(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*t).toString(16).padStart(2,'0')).join('')}
 function play(stats){return new Promise(done=>{
  const root=build(),scene=root.querySelector('canvas'),g=scene.getContext('2d'),text=root.querySelector('.ending-text'),roll=root.querySelector('.ending-roll'),credits=root.querySelector('.ending-credits'),final=root.querySelector('.ending-final'),skip=root.querySelector('.ending-skip');
  g.imageSmoothingEnabled=false;const fast=s.reduce();
  credits.innerHTML=CREDITS.map(([a,b])=>`<div class="credit"><small>${a}</small><strong>${b}</strong></div>`).join('');
  final.innerHTML=`<div class="eyebrow" style="justify-content:center">The legend so far</div><h2 class="result-title">THE END</h2><div class="ending-stats">${stats.map(([k,v])=>`<div><b>${v}</b><span>${k}</span></div>`).join('')}</div><p class="sub">Hard mode is now open. The realms remember a stronger you.</p><button class="btn primary ending-continue">CONTINUE</button>`;
  const start=performance.now();let stage=0,finished=false;
  const loop=now=>{const t=(now-start)/1000;drawScene(g,fast?14:t);raf=requestAnimationFrame(loop)};raf=requestAnimationFrame(loop);
  const timers=[];const at=(ms,fn)=>timers.push(setTimeout(fn,fast?Math.min(ms,400):ms));
  EPILOGUE.forEach((line,i)=>at(1200+i*2600,()=>{text.textContent=line;text.classList.remove('show');void text.offsetWidth;text.classList.add('show')}));
  const showCredits=()=>{if(stage>=1)return;stage=1;text.classList.remove('show');roll.classList.add('rolling');if(fast)roll.classList.add('instant')};
  const showFinal=()=>{if(stage>=2)return;stage=2;roll.classList.remove('rolling');roll.hidden=true;text.hidden=true;skip.hidden=true;final.hidden=false;const b=final.querySelector('.ending-continue');b.onclick=finish;b.focus()};
  at(1200+EPILOGUE.length*2600,showCredits);at(1200+EPILOGUE.length*2600+17000,showFinal);
  roll.addEventListener('animationend',showFinal);
  skip.onclick=()=>{if(stage===0)showCredits();else showFinal()};skip.focus();
  function finish(){if(finished)return;finished=true;timers.forEach(clearTimeout);cancelAnimationFrame(raf);root.classList.add('leaving');setTimeout(()=>{root.remove();el=null;done()},fast?0:500)}
 })}
 return {play,isOpen:()=>!!el};
};
