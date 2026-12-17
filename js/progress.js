// Lifetime stats and achievements.
// s: {store, realmCount, formatTime(seconds), onUnlock(achievement, rewardName)}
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
  {id:'daily_devotion',name:'Daily Devotion',desc:'Complete a Daily Challenge.'},
  {id:'void_walker',name:'Void Walker',desc:'Conquer the secret realm.'},
  {id:'medal_master',name:'Medal Master',desc:'Earn all 18 realm medals.'}
 ];
 const STATS=[['souls','Souls collected'],['enemies','Enemies defeated'],['bosses','Bosses defeated'],['guardians','Guardians defeated'],['stomps','Enemies stomped'],['soulsSpent','Souls spent'],['realms','Story realms cleared'],['deaths','Lives lost'],['jumps','Jumps'],['dashes','Shadow dashes'],['playTime','Time played'],['dailies','Dailies completed'],['timeAttacks','Time Attack runs'],['bossRushes','Boss Rush clears']];
 const STORY_STATS=['realms','souls','soulsSpent','enemies','stomps','guardians','bosses','deaths','jumps','dashes','playTime'];
 // Wardrobe: cape and aura colours, unlocked by achievements
 const CAPES=[
  {id:'shadow',name:'Shadow',cape:'#171522',trim:'#33283e'},
  {id:'crimson',name:'Crimson',cape:'#5c1428',trim:'#b0344f',need:'knightfall'},
  {id:'tide',name:'Deep Tide',cape:'#124049',trim:'#2c8d94',need:'tidewalker'},
  {id:'frost',name:'Frost',cape:'#2c3f5c',trim:'#9dbde6',need:'gauntlet'},
  {id:'royal',name:'Royal Gold',cape:'#4a3510',trim:'#e0b440',need:'legend'},
  {id:'starlight',name:'Starlight',cape:'#1d1b4a',trim:'#f4ce69',need:'medal_master'}
 ];
 const AURAS=[
  {id:'violet',name:'Violet',flame:'#8b35d8',glow:'#bd63ff',slash:'#e3c9ff',slashGlow:'#a78bfa'},
  {id:'ember',name:'Ember',flame:'#e07a20',glow:'#ffb347',slash:'#ffe2b8',slashGlow:'#ff9f3f',need:'star_seeker'},
  {id:'sea',name:'Sea Glass',flame:'#22a8b0',glow:'#5ff2ee',slash:'#c8fffb',slashGlow:'#3fd2d8',need:'daily_devotion'},
  {id:'blood',name:'Blood Moon',flame:'#c0263f',glow:'#ff5a7a',slash:'#ffc2cc',slashGlow:'#ff4d6d',need:'untouchable'},
  {id:'spectral',name:'Spectral',flame:'#b8c4ff',glow:'#ffffff',slash:'#ffffff',slashGlow:'#c9d2ff',need:'ghost_buster'},
  {id:'verdant',name:'Verdant',flame:'#2fa860',glow:'#7dffb0',slash:'#d4ffe6',slashGlow:'#3ccf7a',need:'slayer'},
  {id:'abyss',name:'Abyss',flame:'#1a0630',glow:'#c48bff',slash:'#f0d9ff',slashGlow:'#9d4dff',need:'void_walker'}
 ];
 const stats=Object.assign(Object.fromEntries(STATS.map(([k])=>[k,0])),s.store.get('stats',{}));
 const unlocked=s.store.get('achievements',{});
 let dirty=false,frozen=false;
 function flush(){if(dirty&&!frozen){s.store.set('stats',stats);dirty=false}}
 setInterval(flush,5000);addEventListener('pagehide',flush);document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
 function rewardFor(id){const r=CAPES.find(c=>c.need===id)||AURAS.find(c=>c.need===id);return r?r.name+(CAPES.includes(r)?' cape':' aura'):''}
 function unlock(id){if(unlocked[id])return;const a=ACHIEVEMENTS.find(x=>x.id===id);if(!a)return;unlocked[id]=Date.now();s.store.set('achievements',unlocked);s.onUnlock(a,rewardFor(id))}
 const owned=item=>!item.need||!!unlocked[item.need];
 function look(){const w=s.store.get('look',{})||{};const cape=CAPES.find(c=>c.id===w.cape&&owned(c))||CAPES[0],aura=AURAS.find(c=>c.id===w.aura&&owned(c))||AURAS[0];return Object.assign({},cape,aura)}
 function wear(kind,id){const w=Object.assign({},s.store.get('look',{}));w[kind]=id;s.store.set('look',w)}
 function wardrobeHTML(){const w=look(),item=(kind,x,swatch)=>{const ok=owned(x),on=(kind==='cape'?w.cape===x.cape&&w.trim===x.trim:w.flame===x.flame)&&ok,need=x.need&&ACHIEVEMENTS.find(a=>a.id===x.need);return `<button class="btn look${on?' on':''}" data-look="${kind}" data-id="${x.id}" ${ok?'':'disabled'} aria-pressed="${on}"><i style="background:${swatch}"></i><span>${x.name}<small>${ok?(on?'WEARING':'Tap to wear'):'🔒 '+need.name}</small></span></button>`};
  return `<div class="panel-head"><div><div class="eyebrow">Earned in battle</div><h2>WARDROBE</h2></div><button class="close" data-close>✕</button></div><p class="sub">Achievements unlock new colours for Super V. Your choice shows in every realm.</p><h3 class="records-sub">Cape</h3><div class="look-grid">${CAPES.map(c=>item('cape',c,`linear-gradient(135deg,${c.cape} 50%,${c.trim} 50%)`)).join('')}</div><h3 class="records-sub">Shadow aura · flame and slash</h3><div class="look-grid">${AURAS.map(a=>item('aura',a,`radial-gradient(circle,${a.slash} 0 25%,${a.flame} 60%)`)).join('')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button class="btn" data-open-records>RECORDS</button><button class="btn" data-close>DONE</button></div>`}
 function check(){if(stats.souls>=250)unlock('soul_collector');if(stats.enemies>=50)unlock('slayer');if(stats.bosses>=1)unlock('knightfall')}
 function add(key,n=1){stats[key]=(stats[key]||0)+n;dirty=true;if(key!=='playTime'&&key!=='jumps'&&key!=='dashes')check()}
 function allRealms(test){for(let i=1;i<=s.realmCount;i++)if(!test(i))return false;return true}
 // info: {index, grade, hard, time, damage, voidCaught, mode}
 function realmCleared(info){
  add(info.mode==='story'?'realms':info.mode==='daily'?'dailies':info.mode==='timeattack'?'timeAttacks':'bossRushes');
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
  const label=Object.fromEntries(STATS),cell=(value,text)=>`<div class="stat"><b>${value}</b><span>${text}</span></div>`,num=k=>cell(k==='playTime'?formatPlayTime(stats[k]):Math.floor(stats[k]||0),label[k]);
  const rush=s.store.get('gauntletBest',null),daily=s.store.get('daily',{});let taCount=0;for(let i=1;i<=s.realmCount;i++)if(s.store.get('taBest'+i,null)!==null)taCount++;
  const rows=`<h3 class="records-sub">Story</h3><div class="stat-grid">${STORY_STATS.map(num).join('')}${cell(starsFound()+' / '+s.realmCount,'Hidden stars')}${s.medals?cell(s.medals(false)+' / 18','Realm medals')+(s.store.get('hardUnlocked',false)?cell(s.medals(true)+' / 18','Hard medals'):''):''}</div><h3 class="records-sub">Game modes</h3><div class="stat-grid">${num('dailies')}${cell(daily.date&&daily.best!=null?s.formatTime(daily.best):'—','Last daily best ('+(daily.date||'none')+')')}${num('bossRushes')}${cell(rush===null?'—':s.formatTime(rush),'Best Boss Rush')}${num('timeAttacks')}${cell(taCount+' / '+s.realmCount,'Realms with a ghost')}</div>`;
  const list=ACHIEVEMENTS.map(a=>`<div class="achievement${unlocked[a.id]?' got':''}"><i aria-hidden="true">${unlocked[a.id]?'★':'☆'}</i><span><strong>${a.name}</strong><small>${a.desc}</small></span></div>`).join('');
  return `<div class="panel-head"><div><div class="eyebrow">Your legend so far</div><h2>RECORDS</h2></div><button class="close" data-close>✕</button></div>${rows}<h3 class="records-sub">Achievements · ${done} / ${ACHIEVEMENTS.length}</h3><div class="achievement-list">${list}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px"><button class="btn primary" data-open-wardrobe>WARDROBE</button><button class="btn" data-close>DONE</button></div>`
 }
 return {add,unlock,realmCleared,flush,panelHTML,wardrobeHTML,look,wear,ACHIEVEMENTS,isUnlocked:id=>!!unlocked[id],stats:()=>Object.assign({},stats),freeze:()=>{frozen=true},unlockedCount:()=>ACHIEVEMENTS.filter(a=>unlocked[a.id]).length};
};
