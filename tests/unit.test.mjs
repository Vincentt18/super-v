// Fast unit tests for the game's pure modules (no browser needed): run with `node --test tests/`.
// Each module is a plain browser script that sets window.createSuperV*; we load it into a small sandbox.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);

function sandbox() {
  const data = new Map();
  const localStorage = {
    get length() { return data.size; },
    key: i => [...data.keys()][i] ?? null,
    getItem: k => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k),
    clear: () => data.clear()
  };
  const ctx = {
    localStorage, TextEncoder, TextDecoder, btoa, atob, console, Math, JSON, Date,
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0,
    addEventListener() {}, removeEventListener() {},
    document: {addEventListener() {}, hidden: false}
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  const load = (...files) => { for (const f of files) vm.runInContext(readFileSync(new URL(f, root), 'utf8'), ctx, {filename: f}); return ctx; };
  // the same JSON-in-localStorage wrapper the game uses
  const store = {
    get(k, d) { const v = localStorage.getItem('superV.' + k); return v === null ? d : JSON.parse(v); },
    set(k, v) { localStorage.setItem('superV.' + k, JSON.stringify(v)); }
  };
  return {ctx, load, store, localStorage};
}
const fmt = t => t.toFixed(2);

// ---------- level data ----------
test('every realm map is rectangular, has one goal and a matching hard remix', () => {
  const {load} = sandbox();
  const defs = load('js/level-data.js').createSuperVLevels();
  assert.equal(defs.length, 5);
  for (const d of [...defs, defs.secret]) {
    const w = d.map[0].length;
    assert.ok(d.map.every(r => r.length === w), `${d.name}: rows differ in length`);
    assert.equal(d.map.join('').split('G').length - 1, 1, `${d.name}: needs exactly one goal`);
    assert.equal(d.width, w * 24, `${d.name}: width should be columns × tile`);
    if (d.hardMap) {
      assert.equal(d.hardMap.length, d.map.length, `${d.name}: hard map height`);
      assert.ok(d.hardMap.every(r => r.length === w), `${d.name}: hard map width`);
    }
  }
  defs.forEach((d, i) => assert.ok(d.hardMap, `realm ${i + 1} has no hard remix`));
});

test('the secret realm is the void sanctum and stays out of the story list', () => {
  const {load} = sandbox();
  const defs = load('js/level-data.js').createSuperVLevels();
  assert.equal(defs.secret.name, 'VOID SANCTUM');
  assert.equal(defs.secret.theme, 'void');
  assert.ok(defs.secret.tide && defs.secret.tideLow < 13, 'void tide should be faster than the crypt');
  assert.ok(!defs.includes(defs.secret));
});

test('tide realms keep dry ledges above the high-water line (row 7 or higher)', () => {
  const {load} = sandbox();
  const defs = load('js/level-data.js').createSuperVLevels();
  for (const d of [defs[4], defs.secret]) {
    const safe = d.map.slice(0, 8).join('').split('').filter(c => c === '=').length;
    assert.ok(safe >= 6, `${d.name}: only ${safe} ledge tiles above the tide`);
  }
});

// ---------- save codes ----------
test('save codes round-trip all progress except ghosts', () => {
  const {load, localStorage} = sandbox();
  const saves = load('js/save.js').createSuperVSave();
  localStorage.setItem('superV.unlocked', '3');
  localStorage.setItem('superV.grade1', '"S"');
  localStorage.setItem('superV.ghost1', '{"frames":[1,2,3]}');
  localStorage.setItem('other.key', 'x');
  const code = saves.exportCode();
  assert.ok(code.startsWith('SV1-'));
  const parsed = saves.parse(code);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.unlocked, 3);
  assert.deepEqual(Object.keys(parsed.data).sort(), ['grade1', 'unlocked']);

  localStorage.setItem('superV.unlocked', '0');
  localStorage.setItem('superV.junk', '1');
  const r = saves.importCode(code);
  assert.equal(r.ok, true);
  assert.equal(localStorage.getItem('superV.unlocked'), '3');
  assert.equal(localStorage.getItem('superV.junk'), null, 'old keys are cleared on import');
  assert.equal(localStorage.getItem('superV.ghost1'), '{"frames":[1,2,3]}', 'ghosts stay on the device');
  assert.equal(localStorage.getItem('other.key'), 'x', 'other sites’ keys are untouched');
});

test('save codes survive line breaks and spaces when pasted', () => {
  const {load, localStorage} = sandbox();
  const saves = load('js/save.js').createSuperVSave();
  localStorage.setItem('superV.name', '"Shadow ✦ V"');
  const code = saves.exportCode();
  const messy = '  ' + code.replace(/(.{10})/g, '$1 \n') + '\n';
  assert.equal(saves.parse(messy).ok, true);
  assert.equal(saves.parse(messy).data.name, '"Shadow ✦ V"');
});

test('bad save codes are refused with a message', () => {
  const {load, localStorage} = sandbox();
  const saves = load('js/save.js').createSuperVSave();
  localStorage.setItem('superV.unlocked', '2');
  for (const bad of ['', 'hello', 'SV1-', 'SV1-!!!notbase64', 'SV1-' + btoa('{"v":2,"d":{}}'), 'SV1-' + btoa('{"v":1,"d":{"a":5}}')]) {
    const r = saves.importCode(bad);
    assert.equal(r.ok, false, `accepted ${JSON.stringify(bad)}`);
    assert.ok(r.msg.length > 10);
  }
  assert.equal(localStorage.getItem('superV.unlocked'), '2', 'a refused code changes nothing');
});

// ---------- daily challenge and streaks ----------
function makeModes() {
  const sb = sandbox();
  const realms = sb.load('js/level-data.js').createSuperVLevels();
  const modes = sb.load('js/modes.js').createSuperVModes({store: sb.store, realms, formatTime: fmt});
  return {modes, store: sb.store, realms};
}

test('the daily challenge is the same for everyone on the same day', () => {
  const a = makeModes(), b = makeModes();
  const da = a.modes.daily(), db = b.modes.daily();
  assert.deepEqual({...da, twist: da.twist.id}, {...db, twist: db.twist.id});
  assert.match(da.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(da.realm >= 0 && da.realm < a.realms.length);
  assert.ok(da.twist.id && da.twist.name);
});

test('daily streak counts consecutive days across month and year ends', () => {
  const {modes} = makeModes();
  assert.equal(modes.finishDaily('2026-12-30', 50).streak, 1);
  assert.equal(modes.finishDaily('2026-12-31', 48).streak, 2);
  assert.equal(modes.finishDaily('2027-01-01', 47).streak, 3, 'year boundary');
  assert.equal(modes.finishDaily('2027-01-01', 40).streak, 3, 'same day twice does not double count');
  assert.equal(modes.finishDaily('2027-01-31', 45).streak, 1, 'a gap resets the streak');
  assert.equal(modes.finishDaily('2027-02-01', 45).streak, 2, 'month boundary');
  assert.equal(modes.finishDaily('2028-02-28', 45).streak, 1);
  assert.equal(modes.finishDaily('2028-02-29', 45).streak, 2, 'leap day');
  assert.equal(modes.finishDaily('2028-03-01', 45).streak, 3);
});

test('daily best time keeps the fastest clear of the day only', () => {
  const {modes} = makeModes();
  let r = modes.finishDaily('2026-12-17', 60);
  assert.deepEqual([r.record, r.best], [true, 60]);
  r = modes.finishDaily('2026-12-17', 70);
  assert.deepEqual([r.record, r.best], [false, 60]);
  r = modes.finishDaily('2026-12-17', 55);
  assert.deepEqual([r.record, r.best], [true, 55]);
  r = modes.finishDaily('2026-12-18', 90);
  assert.deepEqual([r.record, r.best], [true, 90], 'a new day starts fresh');
});

test('time attack and boss rush keep personal bests and ghosts', () => {
  const {modes, store} = makeModes();
  assert.equal(modes.finishTimeAttack(0, 40, [1, 2, 1]).record, true);
  const slower = modes.finishTimeAttack(0, 45, [9]);
  assert.deepEqual([slower.record, slower.best], [false, 40]);
  const faster = modes.finishTimeAttack(0, 38, [3, 4, 1]);
  assert.deepEqual([faster.record, faster.beatGhost], [true, true]);
  assert.deepEqual([...modes.loadGhost(0).frames], [3, 4, 1]);
  assert.equal(store.get('taBest1'), 38);
  assert.equal(modes.finishBossRush(120).record, true);
  assert.equal(modes.finishBossRush(130).best, 120);
});

// ---------- achievements ----------
function makeProgress() {
  const sb = sandbox();
  const unlocked = [];
  const progress = sb.load('js/progress.js').createSuperVProgress({store: sb.store, realmCount: 5, formatTime: fmt, onUnlock: a => unlocked.push(a.id)});
  return {progress, unlocked, store: sb.store};
}

test('clearing realms counts the right stat for each mode', () => {
  const {progress} = makeProgress();
  progress.realmCleared({index: 1, grade: 'B', hard: false, time: 90, damage: 2, voidCaught: false, mode: 'story'});
  progress.realmCleared({index: 1, grade: null, hard: false, time: 90, damage: 2, voidCaught: false, mode: 'daily'});
  progress.realmCleared({index: 1, grade: null, hard: false, time: 90, damage: 2, voidCaught: false, mode: 'timeattack'});
  const s = progress.stats();
  assert.equal(s.realms, 1);
  assert.equal(s.dailies, 1);
  assert.equal(s.timeAttacks, 1);
});

test('achievements unlock once, from the right conditions', () => {
  const {progress, unlocked} = makeProgress();
  progress.realmCleared({index: 0, grade: 'S', hard: false, time: 40, damage: 0, voidCaught: false, mode: 'story'});
  for (const id of ['first_light', 'untouchable', 'swift_shadow', 's_rank']) assert.ok(progress.isUnlocked(id), id);
  assert.ok(!progress.isUnlocked('hard_steel'));
  assert.ok(!progress.isUnlocked('void_runner'));
  progress.realmCleared({index: 0, grade: 'S', hard: false, time: 40, damage: 0, voidCaught: false, mode: 'story'});
  assert.equal(unlocked.filter(id => id === 'first_light').length, 1, 'no double unlock');
  progress.realmCleared({index: 3, grade: 'B', hard: false, time: 99, damage: 3, voidCaught: true, mode: 'story'});
  assert.ok(!progress.isUnlocked('void_runner'), 'the void caught you');
  assert.equal(progress.unlockedCount(), unlocked.length);
});

// ---------- playtest log ----------
test('the playtest report summarises tries, clears and causes', () => {
  const sb = sandbox();
  const realms = sb.load('js/level-data.js').createSuperVLevels();
  const pt = sb.load('js/playtest.js').createSuperVPlaytest({store: sb.store, realms, formatTime: fmt});
  assert.match(pt.reportText(), /No story runs logged yet/);
  pt.start(0); pt.start(0);
  for (let i = 0; i < 4; i++) pt.hurt(0, 300 + i, 'hit', i === 3);
  pt.hurt(0, 900, 'fall', false);
  pt.clear(0, 72.5);
  const text = pt.reportText();
  assert.match(text, /01 RUINED DUNGEON: 2 tries, 1 clears, 0 quits, 1 lives lost, best 72\.50/);
  assert.match(text, /enemy or hazard 4/);
  assert.match(text, /fell 1/);
  assert.match(text, /most hits around x 288–384/);
  assert.equal(sb.store.get('playlog').realms[0].clears, 1, 'a clear is saved straight away');
});

// ---------- tide timing (js/game/levels.js) ----------
// The game files share one scope, so we lift just the tide functions out and give them stand-ins for the rest.
function topLevelFunction(source, name) {
  const start = source.indexOf(`\nfunction ${name}(`);
  assert.ok(start >= 0, `${name} not found`);
  let depth = 0, i = source.indexOf('{', start);
  for (; i < source.length; i++) { if (source[i] === '{') depth++; else if (source[i] === '}' && --depth === 0) break; }
  return source.slice(start + 1, i + 1);
}
function tideSandbox(levelProps = {}, assist = false) {
  const src = readFileSync(new URL('js/game/levels.js', root), 'utf8');
  const calls = {hurt: [], toast: [], sfx: []};
  const ctx = {
    Math, calls,
    level: {theme: 'crypt', hard: false, tide: {clock: -2, low: 228, high: 180, y: 228, state: 'low', safe: {x: 300, y: 150}}, ...levelProps},
    player: {x: 500, y: 120, h: 25, onGround: false, dead: false, riding: null},
    lerp: (a, b, t) => a + (b - a) * t,
    sfx: n => calls.sfx.push(n), toast: t => calls.toast.push(t),
    hurt: (fall, cause) => calls.hurt.push([fall, cause]),
    assistOn: k => assist && k === 'tide'
  };
  vm.createContext(ctx);
  vm.runInContext(['tideTiming', 'updateTide', 'waterHit', 'tideToLow'].map(n => topLevelFunction(src, n)).join('\n') + '\nthis.api={tideTiming,updateTide,tideToLow};', ctx);
  return ctx;
}

test('tide cycle lengths: crypt, hard crypt, void and hard void', () => {
  const cycle = props => tideSandbox(props).api.tideTiming();
  assert.equal(cycle({}).L, 7);
  assert.equal(cycle({hard: true}).L, 5);
  assert.equal(cycle({tideLow: 5.5}).L, 5.5);
  assert.equal(cycle({tideLow: 5.5, hard: true}).L, 4.5);
  const t = cycle({});
  assert.ok(Math.abs(t.P - (7 + 1.6 + 3.2 + 1.6)) < 1e-9);
});

test('the tide goes low → warning → rising → high → falling → low', () => {
  const sb = tideSandbox();
  const {api, level, calls} = sb;
  sb.player.y = 120; // well above the water the whole time
  const at = time => { level.tide.clock = time - 1 / 60; api.updateTide(1 / 60); return {...level.tide}; };
  assert.equal(at(-1).state, 'low', 'grace period before the first cycle');
  assert.equal(at(2).warning, false);
  const warn = at(5);
  assert.deepEqual([warn.state, warn.warning, warn.countdown], ['low', true, 2]);
  const rising = at(7.8);
  assert.equal(rising.state, 'rising');
  assert.ok(rising.y < 228 && rising.y > 180);
  assert.deepEqual(calls.sfx, ['tide']);
  assert.match(calls.toast[0], /HIGH TIDE/);
  assert.deepEqual([at(9).state, at(9).y], ['high', 180]);
  assert.equal(at(12.6).state, 'falling');
  assert.deepEqual([at(13.5).state, at(13.5).y], ['low', 228], 'next cycle');
  assert.equal(calls.hurt.length, 0);
});

test('the void announces itself differently', () => {
  const sb = tideSandbox({theme: 'void', tideLow: 5.5});
  sb.level.tide.clock = 6; sb.api.updateTide(1 / 60);
  assert.match(sb.calls.toast[0], /VOID SWELLS/);
});

test('caught by high water: lose a heart and wash back to the last dry ledge', () => {
  const sb = tideSandbox();
  Object.assign(sb.player, {y: 170, x: 900});
  sb.level.tide.clock = 9; sb.api.updateTide(1 / 60);
  assert.deepEqual(sb.calls.hurt, [[true, 'water']]);
  assert.deepEqual([sb.player.x, sb.player.y], [300, 150]);
});

test('assist mode makes the tide harmless', () => {
  const sb = tideSandbox({}, true);
  Object.assign(sb.player, {y: 170, x: 900});
  sb.level.tide.clock = 9; sb.api.updateTide(1 / 60);
  assert.equal(sb.calls.hurt.length, 0);
  assert.equal(sb.player.x, 900);
});

test('after a fall the tide resets to the start of the next low phase', () => {
  const sb = tideSandbox();
  sb.level.tide.clock = 9.3; sb.level.tide.state = 'high';
  sb.api.tideToLow();
  assert.ok(Math.abs(sb.level.tide.clock - 13.4) < 1e-9);
  assert.deepEqual([sb.level.tide.state, sb.level.tide.y], ['low', 228]);
});
