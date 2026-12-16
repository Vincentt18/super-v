// Lifetime stats and achievements.
// s: {store, realmCount, onUnlock(achievement)}
window.createSuperVProgress=function(s){
 const ACHIEVEMENTS=[
  {id:'first_light',name:'First Light',desc:'Clear the Ruined Dungeon.'},
  {id:'knightfall',name:'Knightfall',desc:'Defeat the Shadow Knight.'},
  {id:'void_runner',name:'Void Runner',desc:'Escape the Veil Spire without the void catching you.'},
  {id:'tidewalker',name:'Tidewalker',desc:'Clear the Flooded Crypt.'},
  {id:'untouchable',name:'Untouchable',desc:'Clear any realm without taking damage.'},
  {id:'swift_shadow',name:'Swift Shadow',desc:'Clear any realm in under 45 seconds.'},
  {id:'s_rank',name:'Flawless Form',desc:'Earn an S grade.'},
  {id:'legend',name:'Legend of the Veil',desc:'Earn an S grade on every realm.'},
  {id:'star_seeker',name:'Star Seeker',desc:'Find every hidden star.'},
  {id:'soul_collector',name:'Soul Collector',desc:'Collect 250 souls in total.'},
  {id:'slayer',name:'Shadow Slayer',desc:'Defeat 50 enemies in total.'},
  {id:'hard_steel',name:'Hard Steel',desc:'Clear a realm in hard mode.'},
  {id:'gauntlet',name:'Gauntlet',desc:'Finish Boss Rush.'},
  {id:'ghost_buster',name:'Ghost Buster',desc:'Beat your own Time Attack ghost.'},
  {id:'daily_devotion',name:'Daily Devotion',desc:'Complete a Daily Challenge.'}
 ];
 const STATS=[['souls','Souls collected'],['enemies','Enemies defeated'],['bosses','Bosses defeated'],['realms','Realms cleared'],['deaths','Lives lost'],['jumps','Jumps'],['dashes','Shadow dashes'],['playTime','Time played']];
 const stats=Object.assign(Object.fromEntries(STATS.map(([k])=>[k,0])),s.store.get('stats',{}));
 const unlocked=s.store.get('achievements',{});
 let dirty=false;
 function flush(){if(dirty){s.store.set('stats',stats);dirty=false}}
 setInterval(flush,5000);addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 function unlock(id){if(unlocked[id])return;const a=ACHIEVEMENTS.find(x=>x.id===id);if(!a)return;unlocked[id]=Date.now();s.store.set('achievements',unlocked);s.onUnlock(a)}
 function check(){if(stats.souls>=250)unlock('soul_collector');if(stats.enemies>=50)unlock('slayer');if(stats.bosses>=1)unlock('knightfall')}
 function add(key,n=1){stats[key]=(stats[key]||0)+n;dirty=true;if(key!=='playTime'&&key!=='jumps'&&key!=='dashes')check()}
 function allRealms(test){for(let i=1;i<=s.realmCount;i++)if(!test(i))return false;return true}
 // info: {index, grade, hard, time, damage, voidCaught, mode}
 function realmCleared(info){
  add('realms');
  if(info.index===0)unlock('first_light');
  if(info.index===3&&!info.voidCaught)unlock('void_runner');
  if(info.index===4)unlock('tidewalker');
  if(info.damage===0)unlock('untouchable');
  if(info.time<45)unlock('swift_shadow');
  if(info.hard)unlock('hard_steel');
  if(info.grade==='S')unlock('s_rank');
  if(allRealms(i=>s.store.get('grade'+i,'')==='S'))unlock('legend');
  if(allRealms(i=>{const r=s.store.get('realmStats'+i,null);return !!(r&&r.star)}))unlock('star_seeker');
  flush()
 }
 function starsFound(){let n=0;for(let i=1;i<=s.realmCount;i++){const r=s.store.get('realmStats'+i,null);if(r&&r.star)n++}return n}
 function formatPlayTime(sec){const m=Math.floor(sec/60),h=Math.floor(m/60);return h?`${h}h ${m%60}m`:`${m}m ${Math.floor(sec%60)}s`}
 function panelHTML(){
  flush();
  const done=ACHIEVEMENTS.filter(a=>unlocked[a.id]).length;
  const rows=STATS.map(([k,label])=>`<div class="stat"><b>${k==='playTime'?formatPlayTime(stats[k]):Math.floor(stats[k])}</b><span>${label}</span></div>`).join('')+`<div class="stat"><b>${starsFound()} / ${s.realmCount}</b><span>Hidden stars</span></div>`;
  const list=ACHIEVEMENTS.map(a=>`<div class="achievement${unlocked[a.id]?' got':''}"><i aria-hidden="true">${unlocked[a.id]?'★':'☆'}</i><span><strong>${a.name}</strong><small>${a.desc}</small></span></div>`).join('');
  return `<div class="panel-head"><div><div class="eyebrow">Your legend so far</div><h2>RECORDS</h2></div><button class="close" data-close>✕</button></div><div class="stat-grid">${rows}</div><h3 class="records-sub">Achievements · ${done} / ${ACHIEVEMENTS.length}</h3><div class="achievement-list">${list}</div><button class="btn" data-close style="margin-top:14px;width:100%">DONE</button>`
 }
 return {add,unlock,realmCleared,flush,panelHTML,ACHIEVEMENTS,isUnlocked:id=>!!unlocked[id]};
};
