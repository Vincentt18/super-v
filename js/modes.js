// Game modes: Time Attack (race your ghost), Boss Rush, and the Daily Challenge.
// s: {store, realms (level defs), formatTime(seconds)}
window.createSuperVModes=function(s){
 const TWISTS=[
  {id:'nodash',name:'NO DASH',desc:'Your shadow dash is sealed.'},
  {id:'nobolt',name:'NO BOLTS',desc:'Your shadow bolt is sealed.'},
  {id:'onehp',name:'ONE HEART',desc:'A single hit costs a life.'},
  {id:'swift',name:'SWIFT VEIL',desc:'Everything moves 35% faster.'},
  {id:'moon',name:'LOW GRAVITY',desc:'Jumps float higher and longer.'},
  {id:'rush',name:'HALF TIME',desc:'Half the usual time limit.'}
 ];
 // UTC date, so every player gets the same challenge at the same moment
 function today(){return new Date().toISOString().slice(0,10)}
 function hash(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
 function daily(){const date=today(),h=hash('super-v:'+date);return {date,realm:h%s.realms.length,twist:TWISTS[(h>>>8)%TWISTS.length]}}
 const taBest=i=>s.store.get('taBest'+(i+1),null);
 function loadGhost(i){const g=s.store.get('ghost'+(i+1),null);return g&&Array.isArray(g.frames)?g:null}
 // frames: flat [x,y,face, x,y,face, ...] sampled 30 times a second
 function finishTimeAttack(i,time,frames){const best=taBest(i),record=best===null||time<best;if(record){s.store.set('taBest'+(i+1),time);s.store.set('ghost'+(i+1),{time,frames})}return {record,best:record?time:best,beatGhost:record&&best!==null}}
 function finishBossRush(time){const best=s.store.get('bossRushBest',null),record=best===null||time<best;if(record)s.store.set('bossRushBest',time);return {record,best:record?time:best}}
 function finishDaily(date,time){const d=s.store.get('daily',{}),best=d.date===date?d.best:null,record=best===null||time<best;if(record)s.store.set('daily',{date,best:time});return {record,best:record?time:best}}
 function panelHTML(unlocked,bossBeaten,firstTime){
  const t=s.formatTime,d=daily(),dd=s.store.get('daily',{}),todayBest=dd.date===d.date?dd.best:null;
  const ta=s.realms.map((r,i)=>{const locked=i>unlocked,best=taBest(i);return `<button class="btn mode-realm" data-mode="timeattack" data-realm="${i}" ${locked?'disabled':''}><strong>${String(i+1).padStart(2,'0')} · ${r.name}</strong><small>${locked?'LOCKED':best===null?'No ghost yet':'Ghost '+t(best)}</small></button>`}).join('');
  const rushBest=s.store.get('bossRushBest',null);
  return `<div class="panel-head"><div><div class="eyebrow">New ways to play</div><h2>GAME MODES</h2></div><button class="close" data-close>✕</button></div>${firstTime?`<div class="mode-intro"><strong>Three new ways to play</strong><ul><li><b>Daily Challenge</b> · one realm with a twist, the same for everyone today. Share your time when you finish.</li><li><b>Boss Rush</b> · two knights back to back. Unlocks once you defeat the Shadow Knight in realm 03.</li><li><b>Time Attack</b> · race a ghost of your best run on any realm you have reached.</li></ul><button class="btn" data-intro-ok>GOT IT</button></div>`:''}
  <h3 class="records-sub">Daily Challenge · ${d.date}</h3><p class="sub">Today: <strong>${s.realms[d.realm].name}</strong> with <strong>${d.twist.name}</strong> — ${d.twist.desc} The same challenge for every player today.</p><button class="btn primary" data-mode="daily" style="width:100%">PLAY TODAY'S CHALLENGE <small>${todayBest===null?'Not cleared yet':'Your best today '+t(todayBest)}</small></button>
  <h3 class="records-sub">Boss Rush</h3><p class="sub">Defeat the Shadow Knight, then his ascended form. Three lives.</p><button class="btn" data-mode="bossrush" style="width:100%" ${bossBeaten?'':'disabled'}>${bossBeaten?'ENTER THE GAUNTLET':'🔒 BEAT THE SHADOW KNIGHT (REALM 03) TO UNLOCK'} <small>${rushBest===null?'No record yet':'Best '+t(rushBest)}</small></button>
  <h3 class="records-sub">Time Attack</h3><p class="sub">Race the ghost of your best run. Unlimited lives; every fall costs time.</p><div class="mode-grid">${ta}</div>`
 }
 return {TWISTS,daily,loadGhost,taBest,finishTimeAttack,finishBossRush,finishDaily,panelHTML};
};
