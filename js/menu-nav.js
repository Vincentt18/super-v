// Menu navigation with a controller (d-pad / left stick, A to select, B to go back)
// and with the keyboard (arrow keys, Enter, Esc). Works on every menu screen.
// s: {$, getView(), back(), start()}
window.createSuperVMenuNav=function(s){
 const SCREENS=['#endingScreen','#panelScreen','#pauseScreen','#resultScreen','#titleScreen'];
 let held=null,holdTime=0,prevButtons=[],lastSelector=null,usingPad=false;
 function activeScreen(){for(const sel of SCREENS){const el=s.$(sel);if(el&&!el.classList.contains('hidden'))return el}return null}
 function visible(el){if(el.disabled||el.hidden)return false;const r=el.getBoundingClientRect();if(!r.width||!r.height)return false;let n=el;while(n&&n!==document.body){if(n.hidden||getComputedStyle(n).display==='none'||getComputedStyle(n).visibility==='hidden')return false;n=n.parentElement}return true}
 function items(){const root=activeScreen();if(!root)return [];return [...root.querySelectorAll('button,textarea,[tabindex="0"]')].filter(visible)}
 function current(){const list=items(),a=document.activeElement;return list.includes(a)?a:null}
 // a stable selector for the focused button, so focus survives a panel redraw
 function selectorFor(el){if(el.id)return '#'+el.id;const d=[...el.attributes].filter(a=>a.name.startsWith('data-'));return d.length?d.map(a=>a.value===''?`[${a.name}]`:`[${a.name}="${CSS.escape(a.value)}"]`).join(''):null}
 function focus(el,show){if(!el)return;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'});document.body.classList.toggle('nav-visible',!!show);lastSelector=selectorFor(el)}
 function first(){const list=items();return list.find(b=>b.classList.contains('tab')&&b.classList.contains('on'))||list.find(b=>b.classList.contains('primary'))||list.find(b=>!b.classList.contains('close'))||list[0]}
 function move(dir){
  const list=items();if(!list.length)return;const from=current();if(!from){focus(first(),true);return}
  const a=from.getBoundingClientRect(),ax=a.left+a.width/2,ay=a.top+a.height/2;let best=null,bestScore=Infinity;
  for(const el of list){if(el===from)continue;const b=el.getBoundingClientRect(),bx=b.left+b.width/2,by=b.top+b.height/2,dx=bx-ax,dy=by-ay;
   const along=dir==='left'?-dx:dir==='right'?dx:dir==='up'?-dy:dy,across=dir==='left'||dir==='right'?Math.abs(dy):Math.abs(dx);
   if(along<=4)continue;const score=along+across*.6;if(score<bestScore){bestScore=score;best=el}}
  if(!best){// wrap around, but only within the same column (up/down) or row (left/right)
   const vertical=dir==='up'||dir==='down',line=list.filter(el=>{const b=el.getBoundingClientRect();return vertical?b.left<a.right&&b.right>a.left:b.top<a.bottom&&b.bottom>a.top});
   const sorted=line.sort((p,q)=>{const r1=p.getBoundingClientRect(),r2=q.getBoundingClientRect();return vertical?r1.top-r2.top:r1.left-r2.left});best=dir==='down'||dir==='right'?sorted[0]:sorted[sorted.length-1];if(best===from)best=null}
  if(!best)return;
  focus(best,true);if(s.onMove)s.onMove()}
 function activate(){const el=current();if(!el){focus(first(),true);return}const sel=selectorFor(el);el.click();
  // panels redraw after most clicks: put focus back on the same control
  setTimeout(()=>{const root=activeScreen();if(!root)return;const again=sel&&root.querySelector(sel);if(again&&visible(again))focus(again,true);else if(!current())focus(first(),true)},30)}
 function refocus(){if(s.getView()==='playing'||current())return;const root=activeScreen();if(!root)return;const again=lastSelector&&root.querySelector(lastSelector);focus(again&&visible(again)?again:first(),usingPad)}
 // called every frame with the first gamepad (or null); returns true when the menu used the input
 function pollPad(g,dt){
  if(!g||s.getView()==='playing'||!activeScreen()){held=null;prevButtons=g?g.buttons.map(b=>!!(b&&b.pressed)):[];return false}
  const now=g.buttons.map(b=>!!(b&&b.pressed)),edge=i=>now[i]&&!prevButtons[i];
  const ax=g.axes[0]||0,ay=g.axes[1]||0;
  const dir=now[12]||ay<-.55?'up':now[13]||ay>.55?'down':now[14]||ax<-.55?'left':now[15]||ax>.55?'right':null;
  if(dir){if(dir!==held){held=dir;holdTime=-.32;usingPad=true;move(dir)}else{holdTime+=dt;if(holdTime>=.13){holdTime=0;move(dir)}}}else held=null;
  if(edge(0)){usingPad=true;activate()}
  if(edge(1)){usingPad=true;s.back()}
  if(edge(9)&&s.start)s.start()
  prevButtons=now;return true}
 addEventListener('keydown',e=>{
  if(s.getView()==='playing'||!activeScreen()||e.defaultPrevented&&e.code!=='Space'&&!e.code.startsWith('Arrow'))return;
  if(document.activeElement&&document.activeElement.tagName==='TEXTAREA')return;
  const dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[e.code];
  if(dir){e.preventDefault();usingPad=false;move(dir)}
  else if((e.code==='Enter'||e.code==='NumpadEnter'||e.code==='Space')&&current()){e.preventDefault();activate()}
  else if(e.code==='Escape'||e.code==='Backspace'){if(s.getView()!=='paused'||!s.$('#panelScreen').classList.contains('hidden')){e.preventDefault();s.back()}}
 });
 addEventListener('pointerdown',()=>document.body.classList.remove('nav-visible'));
 return {pollPad,move,activate,refocus,focusFirst:()=>focus(first(),usingPad)};
};
