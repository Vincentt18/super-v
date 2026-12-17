// Gameplay checks in headless Chrome: realm contents, guardians, enemy reactions, runes, medals, the Soul Shop and Boss Rush.
// Run with npm test (after the smoke test) or on its own: node tests/gameplay.mjs. Set CHROME_PATH if Chrome is not found.
// It drives the real game through its globals and fast-forwards with direct state changes, so it takes about two minutes.
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {extname, join, normalize, resolve, sep} from 'node:path';
import {dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const check = (ok, name, detail = '') => { results.push({ok, name, detail}); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${!ok && detail ? '  ->  ' + detail : ''}`); };

// ---------- static server ----------
const types = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json', '.json': 'application/json'};
const server = createServer((req, res) => {
  let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(root, path));
  if (!file.startsWith(root + sep) || !existsSync(file)) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, {'content-type': types[extname(file)] || 'application/octet-stream'});
  res.end(readFileSync(file));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

// ---------- browser ----------
const candidates = [process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].filter(Boolean);
const chrome = candidates.find(p => existsSync(p));
if (!chrome) { console.error('Chrome or Edge not found. Set CHROME_PATH to its executable.'); process.exit(2); }
const profile = mkdtempSync(join(tmpdir(), 'superv-test-'));
// CI runners (GitHub Actions) block Chrome's sandbox, so it is turned off there only
const ciFlags = process.env.CI ? ['--no-sandbox', '--disable-dev-shm-usage'] : [];
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1280,720', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', ...ciFlags, 'about:blank'], {stdio: 'ignore'});
let port;
for (let i = 0; i < 80 && !port; i++) { await sleep(150); try { port = readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
if (!port) { console.error('Could not start the browser.'); proc.kill(); process.exit(2); }
let targets;
for (let i = 0; i < 40; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.some(t => t.type === 'page')) break; } catch {} await sleep(150); }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);
let msgId = 0; const pending = new Map(); let problems = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result || m.error); pending.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') problems.push('script error: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') problems.push('console.error: ' + m.params.args.map(a => a.value ?? a.description).join(' '));
  if (m.method === 'Network.loadingFailed' && !m.params.canceled) problems.push('load failed: ' + m.params.errorText);
  if (m.method === 'Network.responseReceived' && m.params.response.status >= 400) problems.push(`HTTP ${m.params.response.status}: ${m.params.response.url}`);
};
const send = (method, params = {}) => new Promise(r => { const i = ++msgId; pending.set(i, r); ws.send(JSON.stringify({id: i, method, params})); });
const js = async (expr, awaitPromise = false) => {
  const r = await send('Runtime.evaluate', {expression: expr, returnByValue: true, awaitPromise});
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result?.value;
};
const load = async () => { await send('Page.navigate', {url: base}); await sleep(1700); await js(`document.querySelector('#loader')?.click()`); await sleep(750); };
const click = sel => js(`document.querySelector(${JSON.stringify(sel)}).click()`);
await send('Runtime.enable'); await send('Network.enable'); await send('Page.enable');

const poll = async (expr, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await js(expr)) return true; await sleep(60); } return false; };
await load();
const story = async (i, hard = false) => { await js(`settings.hard=${hard};safeStore.set('hardUnlocked',${hard});startGame(${i})`); await sleep(400); };

// A. what each realm contains
const expect = [['RUINED DUNGEON','GATE WARDEN'],['SHADOW FOREST','THORN WARDEN'],['CURSED CASTLE','SHADOW KNIGHT'],['VEIL SPIRE',null],['FLOODED CRYPT','DROWNED WARDEN']];
for (let i = 0; i < 5; i++) {
  await story(i);
  const s = await js(`({name:level.name,runes:level.runes.length,boss:boss&&boss.title,mini:boss&&boss.mini,wind:level.windZones.length,time:Math.ceil(levelTime),hint:document.querySelector('#hudHint').textContent})`);
  check(s.name === expect[i][0] && s.runes === 2 && s.boss === expect[i][1], `realm ${i+1}: two runes and the right boss`, JSON.stringify(s));
  if (i === 3) check(s.wind === 3, 'spire: three wind zones from the map', s.wind);
  check(s.time === 200, `realm ${i+1}: 200 s timer`, s.time);
  if (s.mini) check(!s.hint.includes(s.boss), `realm ${i+1}: guardian bar hidden at the start`, s.hint);
}
// B. guardian fights: only their own patterns, bar appears on arrival, kill does not count as a boss, realm clears
for (const [i, pats] of [[0,[2,0]],[1,[1,0]],[4,[0,3,2]]]) {
  await story(i);
  const bosses0 = await js(`progress.stats?progress.stats().bosses:null`);
  await js(`player.form=999;player.x=level.arenaX-150;player.y=level.floor-player.h;window.__seen=new Set();window.__iv=setInterval(()=>{if(boss&&boss.pendingPattern>=0)__seen.add(boss.pendingPattern)},20)`);
  await poll(`__seen.size>=2`, 15000);
  const st = await js(`({seen:[...__seen].sort(),bseen:boss&&boss.seen,hint:document.querySelector('#hudHint').textContent,alive:player.form>0&&!player.dead})`);
  check(st.seen.length > 0 && st.seen.every(p => pats.includes(p)), `realm ${i+1}: guardian only uses its patterns`, JSON.stringify(st));
  check(st.bseen && /WARDEN/.test(st.hint), `realm ${i+1}: guardian bar shows on arrival`, st.hint);
  await js(`clearInterval(__iv);boss.hp=0`);
  check(await poll(`boss===null`, 5000), `realm ${i+1}: guardian dies`);
  const bosses1 = await js(`progress.stats?progress.stats().bosses:null`);
  check(bosses0 === bosses1, `realm ${i+1}: guardian is not counted as a boss`, `${bosses0} -> ${bosses1}`);
  await js(`player.x=level.goal+4;player.y=level.floor-player.h`);
  check(await poll(`!document.querySelector('#resultScreen').classList.contains('hidden')||!!document.querySelector('.ending')`), `realm ${i+1}: clears after the guardian`);
}
// C. tide note during the crypt fight
await story(4);
await js(`player.form=999;player.x=level.arenaX-150;player.y=level.floor-player.h`);
check(await poll(`/WARDEN.*(TIDE IN|HIGH TIDE)/.test(document.querySelector('#hudHint').textContent)`, 16000), 'crypt: tide warning shows next to the guardian bar');
// D. runes in order
await story(0);
const r = await js(`level.runes.map(r=>r.x)`);
await js(`player.x=${r[0]}+2`); await poll(`level.runes[0].active`);
const c1 = await js(`level.checkpoint`);
await js(`player.x=${r[1]}+2;player.y=level.floor-player.h`); await poll(`level.runes[1].active`);
const c2 = await js(`level.checkpoint`);
check(Math.abs(c1 - (r[0]-10)) < 1 && Math.abs(c2 - (r[1]-10)) < 1, 'runes: second rune moves the checkpoint forward', JSON.stringify({r, c1, c2}));
// E. soldier spots, warns, charges
await story(0);
const sol = await js(`(()=>{const i=enemies.findIndex(e=>e.type==='soldier'&&!e.calm);const e=enemies[i];player.form=999;player.x=e.x+e.dir*90;player.y=level.floor-player.h;player.face=-e.dir;return i})()`);
check(await poll(`enemies[${sol}].alert>0`, 2000), 'soldier: stops with a warning when it sees you');
check(await poll(`enemies[${sol}].charging`, 2000), 'soldier: then charges');
// F. wisp dives when you pass beneath
await story(1);
const wi = await js(`(()=>{const i=enemies.findIndex(e=>e.type==='wisp');const e=enemies[i];player.form=999;camera.x=Math.max(0,e.x-200);player.x=e.x;player.y=level.floor-player.h;window.__y0=e.y;return i})()`);
check(await poll(`!!enemies[${wi}].swoop`, 2000), 'wisp: starts a swoop when you are beneath');
check(await poll(`enemies[${wi}].y>__y0+25`, 2500), 'wisp: dives toward you');
// G. hard mode: every realm builds, and no walker spawns on spikes
for (let i = 0; i < 5; i++) {
  await story(i, true);
  const stuck = await js(`enemies.filter(e=>['soldier','crawler','archer'].includes(e.type)&&hazards.some(h=>h.type==='spikes'&&e.x+e.w>h.x&&e.x<h.x+h.w&&Math.abs(h.y+h.h-(e.y+e.h))<14)).map(e=>e.type+'@'+Math.round(e.x/24))`);
  check(stuck.length === 0, `hard realm ${i+1}: no enemy spawns on spikes`, stuck.join(','));
  await sleep(1500);
}
// normal maps too
for (let i = 0; i < 5; i++) { await story(i); const stuck = await js(`enemies.filter(e=>['soldier','crawler','archer'].includes(e.type)&&hazards.some(h=>h.type==='spikes'&&e.x+e.w>h.x&&e.x<h.x+h.w&&Math.abs(h.y+h.h-(e.y+e.h))<14)).map(e=>e.type+'@'+Math.round(e.x/24))`); check(stuck.length === 0, `realm ${i+1}: no enemy spawns on spikes`, stuck.join(',')); }

// H. 1.8 follow-ups
await story(0);
const calm = await js(`(()=>{const e=enemies.find(e=>e.type==='soldier'&&e.calm);if(!e)return 'none';player.form=999;player.x=e.x+e.dir*90;player.y=level.floor-player.h;player.face=-e.dir;return enemies.indexOf(e)})()`);
check(calm !== 'none', 'realm 1: first soldier is calm');
await sleep(1500);
check(await js(`!enemies[${calm}].alert&&!enemies[${calm}].charging`), 'realm 1: calm soldier never charges');
check(await js(`SIGNS.some(s=>s.text(()=>'').join(' ').includes('SOLDIER SEES YOU'))`), 'realm 1: a sign teaches the charge');
// guardian intro
await js(`player.form=999;player.x=level.arenaX-150;player.y=level.floor-player.h`);
check(await poll(`boss&&boss.intro>0`, 3000), 'guardian: intro beat starts on arrival');
check(await js(`/GUARDIAN · GATE WARDEN/.test(document.querySelector('#toast').textContent)`), 'guardian: name card shows');
check(await js(`boss.pendingPattern<0`), 'guardian: does not attack during the intro');
await js(`boss.hp=0`); await poll(`boss===null`, 5000);
// score into souls (medals already held, so only score souls are paid)
await js(`safeStore.set('medals1',{untouched:true,souls:true,par:true})`);
const before = await js(`souls`);
const realmScore = await js(`scoreValue-checkpointScore`);
await js(`player.x=level.goal+4;player.y=level.floor-player.h`);
await poll(`!document.querySelector('#resultScreen').classList.contains('hidden')`);
const after = await js(`({souls,text:document.querySelector('#resultText').textContent,score:scoreValue-checkpointScore})`);
check(after.souls - before === Math.floor(after.score / 1000) && after.souls > before && /soul.* from score/.test(after.text), 'clearing a realm turns its score into souls', JSON.stringify({before, realmScore, ...after}));
check(await js(`/1,000 points/.test((panel('how'),document.querySelector('#panelContent').textContent))`), 'How to Play explains score to souls');


// I. Soul Shop upgrades
await js(`setTitle();souls=200;safeStore.set('souls',200);panel('levels')`); await sleep(300);
check(await js(`!!document.querySelector('#panelContent [data-open-shop]')&&document.querySelectorAll('#panelContent .level-medals').length>=5`), 'level select: shop button and a medal row on each realm');
await click('#panelContent [data-open-shop]'); await sleep(300);
check(await js(`document.querySelectorAll('[data-upgrade]').length===3`), 'shop: three upgrades listed');
await click('[data-upgrade="mana"]'); await sleep(200); await click('[data-upgrade="mana"]'); await sleep(200); await click('[data-upgrade="mana"]'); await sleep(200);
await click('[data-upgrade="heart"]'); await sleep(200); await click('[data-upgrade="dash"]'); await sleep(200);
const up = await js(`({u:safeStore.get('upgrades',{}),souls,maxed:document.querySelector('[data-upgrade="mana"]').disabled})`);
check(up.u.mana === 2 && up.u.heart === 1 && up.u.dash === 1 && up.souls === 200 - 20 - 40 - 60 - 25 && up.maxed, 'shop: buying charges souls and stops at max', JSON.stringify(up));
await story(0);
const eff = await js(`({hp:maxHealth(),mana:manaMax(),dash:dashCooldown(),bar:document.querySelector('#manaBar').style.width})`);
check(eff.hp === 4 && eff.mana === 120 && Math.abs(eff.dash - .65) < 1e-9 && eff.bar === '100%', 'upgrades apply in story', JSON.stringify(eff));
await js(`startRun({type:'daily',realm:0,date:'2026-12-17',twist:'none',twistName:'X',twistDesc:'Y'})`); await sleep(300);
const eff2 = await js(`({hp:maxHealth(),mana:manaMax(),dash:dashCooldown()})`);
check(eff2.hp === 3 && eff2.mana === 100 && Math.abs(eff2.dash - .75) < 1e-9, 'upgrades do not apply in the Daily', JSON.stringify(eff2));
// J. medals
await js(`localStorage.removeItem('superV.medals1');localStorage.removeItem('superV.medals2')`);
await story(0);
const m0 = await js(`souls`);
await js(`boss=null;levelDamage=0;levelCoinCount=level.coinTotal;levelElapsed=40;player.x=level.goal+4;player.y=level.floor-player.h`);
await poll(`!document.querySelector('#resultScreen').classList.contains('hidden')`);
const m1 = await js(`({m:safeStore.get('medals1',{}),souls,text:document.querySelector('#resultText').textContent})`);
check(m1.m.untouched && m1.m.souls && m1.m.par && /New medals: NO HIT, ALL SOULS, PAR \(\+15 souls\)/.test(m1.text), 'medals: a perfect clear earns all three and says so', JSON.stringify(m1));
check(m1.souls - m0 >= 15, 'medals: pay 15 souls', `${m0} -> ${m1.souls}`);
await story(0);
const m2s = await js(`souls`);
await js(`boss=null;levelDamage=0;levelCoinCount=level.coinTotal;levelElapsed=40;player.x=level.goal+4;player.y=level.floor-player.h`);
await poll(`!document.querySelector('#resultScreen').classList.contains('hidden')`);
check(await js(`!/New medal/.test(document.querySelector('#resultText').textContent)`), 'medals: pay only once');
await story(1);
await js(`boss=null;levelDamage=2;levelCoinCount=0;levelElapsed=500;player.x=level.goal+4;player.y=level.floor-player.h`);
await poll(`!document.querySelector('#resultScreen').classList.contains('hidden')`);
check(await js(`Object.keys(safeStore.get('medals2',{})).length===0`), 'medals: a sloppy clear earns none');
await js(`setTitle();panel('levels')`); await sleep(300);
check(await js(`document.querySelectorAll('#panelContent .level-card')[0].querySelectorAll('.medal.on').length===3&&document.querySelectorAll('#panelContent .level-card')[1].querySelectorAll('.medal.on').length===0`), 'level select: shows earned medals');


// K. small additions: upgrades switch, title medal count, Medal Master
await js(`upgrades.heart=1;upgrades.mana=2;settings.useUpgrades=false;safeStore.set('useUpgrades',false)`); await story(0);
const off = await js(`({hp:maxHealth(),mana:manaMax()})`);
check(off.hp === 3 && off.mana === 100, 'upgrades switch: off means base stats', JSON.stringify(off));
await js(`setTitle();panel('shop')`); await sleep(300);
check(await js(`/switched off/.test(document.querySelector('#panelContent').textContent)`), 'shop says upgrades are off');
await js(`settings.useUpgrades=true;safeStore.set('useUpgrades',true)`); await story(0);
check(await js(`maxHealth()===4&&manaMax()===120`), 'upgrades switch: back on restores them');
await js(`setTitle();settingsTab='game';panel('settings')`); await sleep(300);
check(await js(`!!document.querySelector('[data-setting="useUpgrades"]')`), 'Settings → Game has the upgrades switch');
await js(`for(let i=1;i<=6;i++)safeStore.set('medals'+i,{untouched:true,souls:true,par:true});safeStore.set('medals1',{untouched:true,souls:true});setTitle()`); await sleep(200);
check(await js(`document.querySelector('#medalCount').textContent==='17 / 18'`), 'title shows the medal count', await js(`document.querySelector('#medalCount').textContent`));
check(await js(`!progress.isUnlocked('medal_master')`), 'Medal Master not yet at 17');
await story(0);
await js(`boss=null;levelDamage=0;levelCoinCount=level.coinTotal;levelElapsed=40;player.x=level.goal+4;player.y=level.floor-player.h`);
await poll(`!document.querySelector('#resultScreen').classList.contains('hidden')`);
check(await js(`progress.isUnlocked('medal_master')`), 'Medal Master unlocks with the 18th medal');
await js(`setTitle()`); await sleep(200);
check(await js(`document.querySelector('#medalCount').textContent==='18 / 18'`), 'title count updates after a clear');

// L. HUD medal trackers
await js(`localStorage.removeItem('superV.medals1')`);
await story(0);
const hud0 = await js(`({coins:document.querySelector('#coins').textContent,par:document.querySelector('#parClock').textContent,total:level.coinTotal,missed:document.querySelector('#parClock').classList.contains('par-missed')})`);
check(hud0.coins === '0/' + hud0.total && /^PAR 01:(20|19)$/.test(hud0.par) && !hud0.missed, 'HUD: realm souls and par clock in story', JSON.stringify(hud0));
await js(`levelCoinCount=level.coinTotal;levelElapsed=81;updateHUD()`);
const hud1 = await js(`({done:document.querySelector('#coins').classList.contains('medal-done'),missed:document.querySelector('#parClock').textContent==='PAR MISSED'})`);
check(hud1.done && hud1.missed, 'HUD: souls tick when complete, par greys out when missed', JSON.stringify(hud1));
await js(`startRun({type:'daily',realm:0,date:'2026-12-17',twist:'none',twistName:'X',twistDesc:'Y'})`); await sleep(300);
check(await js(`document.querySelector('#parClock').textContent===''&&!/\\//.test(document.querySelector('#coins').textContent)`), 'HUD: modes show no par clock and the plain soul count');

// M. hard-mode medals
await js(`localStorage.removeItem('superV.medalsHard1');safeStore.set('medals1',{})`);
await story(0, true);
check(await js(`level.hard&&parTime(level,true)===92`), 'hard medals: par is 15% looser (80 s → 92 s)');
await js(`boss=null;levelDamage=0;levelCoinCount=level.coinTotal;levelElapsed=90;player.x=level.goal+4;player.y=level.floor-player.h`);
await poll(`!document.querySelector('#resultScreen').classList.contains('hidden')`);
const hm = await js(`({hard:safeStore.get('medalsHard1',{}),normal:safeStore.get('medals1',{}),text:document.querySelector('#resultText').textContent})`);
check(hm.hard.untouched && hm.hard.souls && hm.hard.par && Object.keys(hm.normal).length === 0 && /New hard medals/.test(hm.text), 'hard medals: a hard clear fills the hard set only', JSON.stringify(hm));
await js(`settings.hard=false;setTitle();panel('levels')`); await sleep(300);
check(await js(`document.querySelectorAll('#panelContent .level-card')[0].querySelectorAll('.level-medals.hard .medal.on').length===3`), 'level select: hard medal row shows');
check(await js(`/HARD 3 \\/ 18/.test(document.querySelector('#medalCount').textContent)`), 'title: hard medal count', await js(`document.querySelector('#medalCount').textContent`));

// N. Boss Rush: five fights in order
await js(`setTitle();startRun({type:'bossrush'})`); await sleep(400);
const order = [];
for (let round = 1; round <= 5; round++) {
  await poll(`boss&&boss.hp>0&&mode.round===${round}`, 4000);
  order.push(await js(`boss.title`));
  await js(`player.form=999;player.health=1;boss.hp=0`);
  if (round < 5) { await poll(`mode.round===${round + 1}`, 3000); check(await js(`player.health===2`), `boss rush: one health back after fight ${round}`); }
}
check(order.join(',') === 'GATE WARDEN,THORN WARDEN,DROWNED WARDEN,SHADOW KNIGHT,ASCENDED KNIGHT', 'boss rush: three guardians then two knights', order.join(','));
check(await poll(`!document.querySelector('#resultScreen').classList.contains('hidden')`, 4000) && await js(`/GAUNTLET CLEARED/.test(document.querySelector('#resultTitle').textContent)&&safeStore.get('gauntletBest',null)!==null`), 'boss rush: clearing all five saves a best time');

// O. dash trails and stats
await js(`setTitle();souls=100;safeStore.set('souls',100);panel('shop')`); await sleep(300);
check(await js(`document.querySelectorAll('[data-trail]').length===5`), 'shop: five dash trails');
await click('[data-trail="gold"]'); await sleep(200);
const tr = await js(`({souls,t:safeStore.get('trails',{}),c:trailColor(.1)})`);
check(tr.souls === 70 && tr.t.owned.includes('gold') && tr.t.wear === 'gold' && tr.c === '#f4ce69', 'trails: buying one costs souls and wears it', JSON.stringify(tr));
await click('[data-trail="violet"]'); await sleep(200); await click('[data-trail="gold"]'); await sleep(200);
check(await js(`souls===70&&trails.wear==='gold'`), 'trails: switching back to an owned trail is free');
await story(0);
const st0 = await js(`progress.stats().stomps`);
await js(`(()=>{const e=enemies.find(e=>e.type==='soldier');player.form=0;player.invuln=5;player.x=e.x;player.y=e.y-player.h-4;player.vy=220})()`);
check(await poll(`progress.stats().stomps>${st0}`, 1500), 'stats: stomps are counted');
await js(`safeStore.set('hardUnlocked',true);setTitle();panel('records')`); await sleep(300);
const rec = await js(`document.querySelector('#panelContent').textContent`);
check(/Enemies stomped/.test(rec) && /Souls spent/.test(rec) && /Guardians defeated/.test(rec) && /Realm medals/.test(rec) && /Hard medals/.test(rec), 'records: new stats listed');
check(await js(`progress.stats().soulsSpent>=145+30&&progress.stats().guardians>=6`), 'stats: souls spent and guardians add up', JSON.stringify(await js(`progress.stats()`)));

check(problems.length === 0, 'no script errors', problems.join(' | '));
console.log(`\n${results.filter(r => r.ok).length} passed, ${results.filter(r => !r.ok).length} failed`);
ws.close(); proc.kill(); server.close(); try { rmSync(profile, {recursive: true, force: true}); } catch {}
process.exit(results.some(r => !r.ok) ? 1 : 0);
