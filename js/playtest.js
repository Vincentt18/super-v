// Playtest log: where players get hurt, die and give up, per realm. Kept only on this device.
// Testers can copy the report and send it to you (Settings → Game → Playtest report).
// s: {store, realms (level defs), formatTime(seconds)}
window.createSuperVPlaytest=function(s){
 const CAUSES={hit:'enemy or hazard',fall:'fell',water:'tide',time:'time ran out'};
 const empty=()=>({tries:0,clears:0,quits:0,best:null,events:[]});
 let log=s.store.get('playlog',null);if(!log||log.v!==1)log={v:1,since:Date.now(),realms:[]};
 const realm=i=>log.realms[i]||(log.realms[i]=empty());
 let dirty=false,frozen=false;const save=()=>{if(dirty&&!frozen){s.store.set('playlog',log);dirty=false}};setInterval(save,4000);addEventListener('pagehide',save);
 function start(i){realm(i).tries++;dirty=true}
 // every time Super V loses a heart: x position, cause, and whether it cost a life
 function hurt(i,x,cause,lethal){const r=realm(i);r.events.push([Math.round(x),cause,lethal?1:0]);if(r.events.length>120)r.events.shift();dirty=true}
 function clear(i,time){const r=realm(i);r.clears++;r.best=r.best===null?time:Math.min(r.best,time);dirty=true;save()}
 function quit(i){realm(i).quits++;dirty=true;save()}
 function reset(){log={v:1,since:Date.now(),realms:[]};dirty=true;save()}
 function summary(i){const r=realm(i),deaths=r.events.filter(e=>e[2]),by={};for(const e of r.events)by[e[1]]=(by[e[1]]||0)+1;
  // the 96 px stretch (four tiles) where most hearts are lost
  const bins={};for(const e of r.events){const b=Math.floor(e[0]/96);bins[b]=(bins[b]||0)+1}let hot=null,max=0;for(const [b,n] of Object.entries(bins))if(n>max){max=n;hot=+b}
  return {r,deaths:deaths.length,by,hot:hot===null?null:{from:hot*96,to:hot*96+96,count:max}}}
 function reportText(){
  const lines=[`Super V playtest report · ${new Date().toISOString().slice(0,10)} · logging since ${new Date(log.since).toISOString().slice(0,10)}`];
  s.realms.forEach((def,i)=>{const {r,deaths,by,hot}=summary(i);if(!r.tries&&!r.events.length)return;
   lines.push(`${String(i+1).padStart(2,'0')} ${def.name}: ${r.tries} tries, ${r.clears} clears, ${r.quits} quits, ${deaths} lives lost, best ${r.best===null?'—':s.formatTime(r.best)}`);
   const causes=Object.entries(by).map(([c,n])=>`${CAUSES[c]||c} ${n}`).join(', ');if(causes)lines.push(`   hearts lost: ${causes}`);
   if(hot&&hot.count>=3)lines.push(`   most hits around x ${hot.from}–${hot.to} of ${def.width} (${hot.count})`)});
  if(lines.length===1)lines.push('No story runs logged yet.');
  return lines.join('\n')}
 function panelHTML(){
  const rows=s.realms.map((def,i)=>{const {r,deaths}=summary(i);return `<div class="pt-row"><div class="pt-head"><strong>${String(i+1).padStart(2,'0')} · ${def.name}</strong><small>${r.tries} tries · ${r.clears} clears · ${r.quits} quits · ${deaths} lives lost</small></div><canvas class="pt-strip" data-strip="${i}" width="480" height="26" aria-label="Where hearts were lost in ${def.name}"></canvas></div>`}).join('');
  return `<div class="panel-head"><div><div class="eyebrow">For testing</div><h2>PLAYTEST REPORT</h2></div><button class="close" data-close>✕</button></div><p class="sub">Each strip is a realm from start (left) to goal (right). Dots show where hearts were lost: <b style="color:#ffd36d">●</b> hit, <b style="color:#7fd3ff">■</b> fell or tide, <b style="color:#ff5a7a">▲</b> life lost. Stays on this device until a tester copies it to you.</p>${rows}<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:14px"><button class="btn primary" data-pt-copy>COPY REPORT</button><button class="btn" data-pt-reset>CLEAR LOG</button><button class="btn" data-open-settings>BACK</button></div>`}
 function drawStrips(root){root.querySelectorAll('[data-strip]').forEach(c=>{const i=+c.dataset.strip,def=s.realms[i],g=c.getContext('2d'),{r}=summary(i);
  g.fillStyle='#120f1d';g.fillRect(0,0,c.width,c.height);g.fillStyle='#2a2340';g.fillRect(0,12,c.width,2);
  for(const [x,cause,lethal] of r.events){const px=Math.round(x/def.width*(c.width-6))+3;
   if(lethal){g.fillStyle='#ff5a7a';g.beginPath();g.moveTo(px,4);g.lineTo(px+5,13);g.lineTo(px-5,13);g.fill()}
   else if(cause==='fall'||cause==='water'){g.fillStyle='#7fd3ff';g.fillRect(px-3,16,6,6)}
   else{g.fillStyle='#ffd36d';g.beginPath();g.arc(px,19,3,0,7);g.fill()}}})}
 return {start,hurt,clear,quit,reset,reportText,panelHTML,drawStrips,freeze:()=>{frozen=true}};
};
