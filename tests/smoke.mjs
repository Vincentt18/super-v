// Smoke test for Super V: Shadowbound.
// Run with: npm test   (needs Node 22+ and Chrome or Edge; set CHROME_PATH if it is not found)
// Serves the game over http, drives headless Chrome at three screen sizes and checks:
//  - the page loads with no script errors, console errors or missing files
//  - every realm starts and shows the right label
//  - the HUD row keeps the same width while playing and after quitting and replaying
//  - HUD boxes do not overlap each other or cut off their text
//  - the settings panel fits on screen, and the HUD Layout options change the HUD
//  - the web app manifest, its icons and the offline service worker work
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {extname, join, normalize, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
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
const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--window-size=1280,720', ...ciFlags, 'about:blank'], {stdio: 'ignore'});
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

const hudState = `(() => {
  const rect = el => el.getBoundingClientRect(), visible = el => el && !el.hidden && getComputedStyle(el).display !== 'none';
  const left = document.querySelector('.hud-top>.hud-box'), row = document.querySelector('.hud-right'), actions = document.querySelector('.hud-actions'), hint = document.querySelector('#hudHint');
  const hit = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const boxes = [...row.children].filter(visible);
  return {label: document.querySelector('#levelLabel').textContent, width: Math.round(rect(row).width),
    spire: document.querySelector('#hud').classList.contains('spire'),
    overlap: [hit(rect(left), rect(row)) && 'score box / top row', hit(rect(left), rect(actions)) && 'score box / pause buttons', hit(rect(row), rect(actions)) && 'top row / pause buttons', hint.textContent.trim() && hit(rect(hint), rect(actions)) && 'hint / pause buttons'].filter(Boolean),
    cut: boxes.filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent.trim().slice(0, 14)),
    shown: boxes.map(b => b.querySelector('.hud-label').textContent)};
})()`;
const startRealm = async index => {
  await click('#levelBtn'); await sleep(350);
  await click(`[data-level="${index}"]`); await sleep(1300);
};
const quit = async () => { await click('#pauseBtn'); await sleep(250); await click('#quitBtn'); await sleep(600); };

const views = [
  {name: 'desktop 1280x720', width: 1280, height: 720, touch: false},
  {name: 'phone landscape 844x390', width: 844, height: 390, touch: true},
  {name: 'phone portrait 390x844', width: 390, height: 844, touch: true},
];
const realmNames = ['01', '02', '03', '04', '05'];

try {
  // first visit: clean storage, unlock every realm for testing
  await load();
  await js(`localStorage.clear(); localStorage.setItem('superV.unlocked', '4'); sessionStorage.setItem('superV.allowPortrait', '1')`);

  for (const view of views) {
    await send('Emulation.setDeviceMetricsOverride', {width: view.width, height: view.height, deviceScaleFactor: 1, mobile: view.touch});
    await send('Emulation.setTouchEmulationEnabled', {enabled: view.touch, maxTouchPoints: view.touch ? 5 : 1});
    problems = [];
    await js(`localStorage.removeItem('superV.visited')`);
    await send('Page.navigate', {url: base}); await sleep(400);
    const early = await js(`!!document.querySelector('#loader:not(.done)')`);
    await sleep(1300);
    const tapShown = await js(`!!document.querySelector('#loaderTap:not([hidden])')`);
    if (view.touch) {
      check(early && tapShown, `${view.name}: loading screen shows, then asks to tap to play`);
      await js(`document.querySelector('#loader').click()`); await sleep(750);
    } else {
      await sleep(700);
      check(early && !tapShown, `${view.name}: loading screen shows, then opens the game by itself`);
    }
    check(await js(`!document.querySelector('#loader')`), `${view.name}: loading screen is gone`);
    check(problems.length === 0, `${view.name}: page loads cleanly`, problems.join(' | '));

    for (let i = 0; i < 5; i++) {
      problems = [];
      await startRealm(i);
      const samples = [];
      for (let s = 0; s < 8; s++) { samples.push(await js(hudState)); await sleep(60); }
      const first = samples[0];
      check(first.label.startsWith(realmNames[i]), `${view.name}: realm ${i + 1} starts`, first.label);
      check(samples.every(s => s.width === first.width), `${view.name}: realm ${i + 1} HUD row keeps its width`, samples.map(s => s.width).join(','));
      check(samples.every(s => s.spire === (i === 3)), `${view.name}: realm ${i + 1} uses the ${i === 3 ? 'Spire' : 'normal'} HUD layout`);
      check(first.overlap.length === 0, `${view.name}: realm ${i + 1} HUD does not overlap`, first.overlap.join(', '));
      check(first.cut.length === 0, `${view.name}: realm ${i + 1} HUD text is not cut off`, first.cut.join(', '));
      if (i === 0) {
        const ui = await js(`(() => { const shown = el => !!el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
          const touch = document.querySelector(${view.width > view.height ? "'#landscapeTouch'" : "'#portraitTouch'"});
          return {hudFullscreen: shown(document.querySelector('#hudFullscreenBtn')), cornerFullscreen: shown(document.querySelector('#fullscreenBtn')),
            leftJump: !!touch.querySelector('.touch-dpad [aria-label=jump]'), rightJump: !!touch.querySelector('.touch-group:last-child [aria-label=jump]')}; })()`);
        check(ui.hudFullscreen && !ui.cornerFullscreen, `${view.name}: fullscreen button sits with pause and music while playing`, JSON.stringify(ui));
        if (view.touch) check(!ui.leftJump && ui.rightJump, `${view.name}: jump button only on the right side`, JSON.stringify(ui));
      }
      await quit();
      if (i === 0) {
        await startRealm(0);
        const again = await js(hudState);
        check(again.width === first.width, `${view.name}: HUD row is the same width after quitting and replaying`, `${first.width} then ${again.width}`);
        await quit();
      }
      check(problems.length === 0, `${view.name}: realm ${i + 1} plays with no errors`, problems.join(' | '));
    }

    check(await js(`getComputedStyle(document.querySelector('#fullscreenBtn')).display !== 'none'`), `${view.name}: fullscreen button shows on the title screen`);
    await click('#settingsBtn'); await sleep(400);
    const fits = await js(`(() => { const panel = document.querySelector('#panelContent'), done = [...panel.querySelectorAll('[data-close]')].pop();
      done.scrollIntoView({block: 'nearest'}); const p = panel.getBoundingClientRect(), d = done.getBoundingClientRect();
      return d.top >= Math.max(p.top, 0) - 1 && d.bottom <= Math.min(p.bottom, innerHeight) + 1; })()`);
    check(fits, `${view.name}: settings panel DONE button can be reached`);
    await click('[data-close]'); await sleep(300);
  }

  // HUD Layout options and the hard-mode-only run timer, on desktop
  await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await send('Emulation.setTouchEmulationEnabled', {enabled: false, maxTouchPoints: 1});
  await load();
  await startRealm(0);
  let hud = await js(hudState);
  check(!hud.shown.includes('Run'), 'run timer is hidden outside hard mode', hud.shown.join(','));
  await quit();
  const hudOption = async (key, times = 1) => { for (let n = 0; n < times; n++) { await click(`[data-hud="${key}"]`); await sleep(150); } };
  await click('#settingsBtn'); await sleep(300); await click('[data-tab="display"]'); await sleep(200); await click('[data-open-hud]'); await sleep(300);
  check(await js(`!!document.querySelector('[data-hud="size"]')`), 'Settings opens the HUD Layout panel');
  await hudOption('time'); await hudOption('dashText'); await hudOption('run'); await hudOption('size'); await hudOption('opacity', 2);
  const choices = await js(`[...document.querySelectorAll('[data-hud]')].map(b => b.dataset.hud + '=' + b.textContent).join(' ')`);
  await click('[data-close]'); await sleep(300);
  await startRealm(0);
  hud = await js(hudState);
  const look = await js(`(() => { const row = document.querySelector('.hud-right'), box = document.querySelector('.hud-lives'); return {zoom: getComputedStyle(row).zoom, alpha: getComputedStyle(box).opacity, dashText: getComputedStyle(document.querySelector('#dashStatus')).display}; })()`);
  check(hud.shown.join(',') === 'Lives,Run,Dash' && look.dashText === 'none', 'HUD Layout: hiding Time and dash text and showing the run timer works', hud.shown.join(',') + ' | ' + choices);
  check(Math.abs(look.zoom - 1.15) < .01 && Math.abs(look.alpha - .45) < .01 && hud.overlap.length === 0, 'HUD Layout: Large size and See-through apply with no overlap', JSON.stringify(look));
  await quit();
  await send('Page.reload'); await sleep(1700); await js(`document.querySelector('#loader')?.click()`); await sleep(750);
  await startRealm(0);
  check((await js(hudState)).shown.join(',') === 'Lives,Run,Dash', 'HUD Layout choices are remembered after reloading');
  await quit();
  await click('#settingsBtn'); await sleep(300); await click('[data-tab="display"]'); await sleep(200); await click('[data-open-hud]'); await sleep(300); await click('[data-hud-reset]'); await sleep(300); await click('[data-close]'); await sleep(300);
  await startRealm(0);
  check((await js(hudState)).shown.join(',') === 'Lives,Time,Dash', 'HUD Layout RESET restores the default HUD');
  await quit();

  // music volume setting cycles and is remembered
  await click('#settingsBtn'); await sleep(300);
  const volumes = [];
  const masters = [];
  for (let n = 0; n < 4; n++) { volumes.push(await js(`document.querySelector('[data-volume="music"]').textContent`)); await click('[data-volume="music"]'); await sleep(200); }
  for (let n = 0; n < 4; n++) { masters.push(await js(`document.querySelector('[data-volume="master"]').textContent`)); await click('[data-volume="master"]'); await sleep(200); }
  const savedVolume = await js(`localStorage.getItem('superV.musicVolume')`), savedMaster = await js(`localStorage.getItem('superV.masterVolume')`);
  await click('[data-close]'); await sleep(300);
  check(volumes.join(',') === 'HIGH,MAX,LOW,MEDIUM' && savedVolume === '"high"', 'Music volume setting cycles Low/Medium/High/Max and is saved', volumes.join(',') + ' saved ' + savedVolume);
  check(masters.join(',') === 'HIGH,MAX,LOW,MEDIUM' && savedMaster === '"high"', 'Master volume setting cycles Low/Medium/High/Max and is saved', masters.join(',') + ' saved ' + savedMaster);

  // keyboard controls: rebind jump to U
  problems = [];
  await click('#settingsBtn'); await sleep(300); await click('[data-tab="controls"]'); await sleep(200); await click('[data-open-controls]'); await sleep(300);
  await click('[data-rebind="jump"]'); await sleep(150);
  const waiting = await js(`document.querySelector('[data-rebind="jump"]').textContent`);
  await send('Input.dispatchKeyEvent', {type: 'keyDown', code: 'KeyU', key: 'u', windowsVirtualKeyCode: 85}); await send('Input.dispatchKeyEvent', {type: 'keyUp', code: 'KeyU', key: 'u', windowsVirtualKeyCode: 85}); await sleep(200);
  const bound = await js(`document.querySelector('[data-rebind="jump"]').textContent`);
  await click('[data-close]'); await sleep(300);
  const keyline = await js(`document.querySelector('#keyline').textContent`);
  await startRealm(0); await sleep(300);
  const hint = await js(`document.querySelector('#hudHint').textContent`);
  await quit();
  check(waiting.includes('PRESS') && bound === 'U' && keyline.includes('U') && hint.startsWith('U jump'), 'Keyboard controls: jump can be moved to U and the hints follow', JSON.stringify({waiting, bound, keyline, hint}));
  await click('#settingsBtn'); await sleep(300); await click('[data-tab="controls"]'); await sleep(200); await click('[data-open-controls]'); await sleep(300); await click('[data-keys-reset]'); await sleep(200);
  check(await js(`document.querySelector('[data-rebind="jump"]').textContent`) === 'SPACE', 'Keyboard controls RESET restores Space for jump');
  await click('[data-close]'); await sleep(300);

  // game modes
  const startMode = async sel => { await click('#modesBtn'); await sleep(350); await click(sel); await sleep(1300); return js(hudState); };
  let m = await startMode('[data-mode="daily"]'); await quit();
  check(m.label.startsWith('DAILY'), 'Daily challenge starts', m.label);
  m = await startMode('[data-mode="bossrush"]');
  const lives = await js(`document.querySelector('#lives').textContent`); await quit();
  check(m.label.startsWith('BOSS RUSH'), 'Boss Rush starts', m.label + ' ' + lives);
  m = await startMode('[data-mode="timeattack"][data-realm="0"]');
  const taLives = await js(`document.querySelector('#lives').textContent`); await quit();
  check(m.label.startsWith('TIME ATTACK') && taLives.includes('∞'), 'Time Attack starts with unlimited lives', m.label + ' ' + taLives);
  check(problems.length === 0, 'game modes run with no errors', problems.join(' | '));

  // records
  await click('#recordsBtn'); await sleep(300);
  const rec = await js(`({ach: document.querySelectorAll('#panelContent .achievement').length, stats: document.querySelectorAll('#panelContent .stat').length, jumps: document.querySelector('#panelContent').textContent})`);
  await click('[data-close]'); await sleep(300);
  check(rec.ach === 17 && rec.stats >= 6, 'Records shows stats and 17 achievements', JSON.stringify({ach: rec.ach, stats: rec.stats}));

  // wardrobe, controller and touch settings, modes intro
  await click('#recordsBtn'); await sleep(300);
  const modeStats = await js(`document.querySelector('#panelContent').textContent.includes('Best Boss Rush')`);
  await click('[data-open-wardrobe]'); await sleep(300);
  const looks = await js(`({all: document.querySelectorAll('[data-look]').length, worn: document.querySelectorAll('.look.on').length})`);
  await click('[data-close]'); await sleep(300);
  check(modeStats && looks.all === 13 && looks.worn === 2, 'Records splits stats by mode and opens the Wardrobe', JSON.stringify({modeStats, looks}));
  await click('#settingsBtn'); await sleep(300); await click('[data-tab="controls"]'); await sleep(200); await click('[data-open-gamepad]'); await sleep(300);
  const pad = await js(`[...document.querySelectorAll('[data-padbind]')].map(b => b.textContent).join(',')`);
  await click('[data-open-settings]'); await sleep(200); await click('[data-open-touch]'); await sleep(300);
  await click('[data-touch="size"]'); await sleep(150); await click('[data-touch="height"]'); await sleep(150);
  const touchVars = await js(`[getComputedStyle(document.body).getPropertyValue('--touch-zoom'), getComputedStyle(document.body).getPropertyValue('--touch-lift')].join(' ')`);
  await click('[data-touch-reset]'); await sleep(150); await click('[data-close]'); await sleep(300);
  check(pad === 'A,X,B,Y,START', 'Controller panel lists the default buttons', pad);
  check(touchVars === '1.15 36px', 'Touch controls size and height settings apply', touchVars);
  await js(`localStorage.removeItem('superV.modesIntro')`);
  await click('#modesBtn'); await sleep(300);
  const introShown = await js(`!!document.querySelector('.mode-intro')`);
  await click('[data-intro-ok]'); await sleep(200);
  const introGone = await js(`!document.querySelector('.mode-intro')`);
  await click('[data-close]'); await sleep(300);
  check(introShown && introGone, 'Game Modes explains the modes the first time, until dismissed');

  // settings tabs, graphics, high contrast, save codes, playtest report
  await click('#settingsBtn'); await sleep(300);
  const tabs = await js(`[...document.querySelectorAll('[data-tab]')].map(t => t.textContent).join(',')`);
  await click('[data-tab="display"]'); await sleep(200);
  const gfx0 = await js(`document.querySelector('[data-gfx]').textContent`); await click('[data-gfx]'); await sleep(150); await click('[data-gfx]'); await sleep(150);
  const lite = await js(`document.body.classList.contains('gfx-lite') && document.querySelector('#game').width === 480`);
  await click('[data-gfx]'); await sleep(150);
  check(tabs === 'AUDIO,CONTROLS,DISPLAY,GAME' && gfx0.startsWith('AUTO') && lite, 'Settings has four tabs, and Graphics: Lite applies', JSON.stringify({tabs, gfx0, lite}));
  await click('[data-tab="game"]'); await sleep(200); await click('[data-open-save]'); await sleep(300);
  const code = await js(`document.querySelector('#saveOut').value`);
  await js(`localStorage.setItem('superV.unlocked', '0')`);
  await js(`document.querySelector('#saveIn').value = 'not a code'`); await click('[data-save-load]'); await sleep(100);
  const badMsg = await js(`document.querySelector('#saveMsg').classList.contains('bad')`);
  await js(`document.querySelector('#saveIn').value = ${JSON.stringify('')} + document.querySelector('#saveOut').value`); await click('[data-save-load]'); await sleep(100); await click('[data-save-load]'); await sleep(2400);
  const restored = await js(`localStorage.getItem('superV.unlocked')`);
  check(code.startsWith('SV1-') && badMsg && restored === '4', 'Save code rejects a bad code and restores progress from a good one', JSON.stringify({start: code.slice(0, 6), badMsg, restored}));
  await click('#settingsBtn'); await sleep(300); await click('[data-tab="game"]'); await sleep(200); await click('[data-open-playtest]'); await sleep(300);
  const strips = await js(`document.querySelectorAll('[data-strip]').length`);
  await click('[data-close]'); await sleep(300);
  check(strips === 5, 'Playtest report shows a strip for each realm', String(strips));

  // arrow keys and Enter move through menus; Esc goes back
  await js(`document.activeElement && document.activeElement.blur()`);
  for (let n = 0; n < 2; n++) { await send('Input.dispatchKeyEvent', {type: 'keyDown', code: 'ArrowDown', key: 'ArrowDown', windowsVirtualKeyCode: 40}); await send('Input.dispatchKeyEvent', {type: 'keyUp', code: 'ArrowDown', key: 'ArrowDown'}); await sleep(150); }
  const navFocus = await js(`document.activeElement.id`);
  await send('Input.dispatchKeyEvent', {type: 'keyDown', code: 'Enter', key: 'Enter', windowsVirtualKeyCode: 13}); await send('Input.dispatchKeyEvent', {type: 'keyUp', code: 'Enter', key: 'Enter'}); await sleep(300);
  const opened = await js(`!document.querySelector('#panelScreen').classList.contains('hidden')`);
  await send('Input.dispatchKeyEvent', {type: 'keyDown', code: 'Escape', key: 'Escape', windowsVirtualKeyCode: 27}); await send('Input.dispatchKeyEvent', {type: 'keyUp', code: 'Escape', key: 'Escape'}); await sleep(300);
  const closed = await js(`document.querySelector('#panelScreen').classList.contains('hidden')`);
  check(navFocus === 'modesBtn' && opened && closed, 'Menus work with arrow keys, Enter and Esc', JSON.stringify({navFocus, opened, closed}));

  // the secret realm stays hidden until all five stars are found; text size applies
  await click('#levelBtn'); await sleep(300);
  const secretBefore = await js(`document.querySelectorAll('.secret-card').length`);
  await click('[data-close]'); await sleep(200);
  await js(`localStorage.setItem('superV.secretOpen', 'true')`);
  await click('#levelBtn'); await sleep(300);
  const secretAfter = await js(`document.querySelectorAll('.secret-card').length`);
  await click('[data-level="5"]'); await sleep(1300);
  const secretLabel = await js(`document.querySelector('#levelLabel').textContent`);
  await quit(); await js(`localStorage.removeItem('superV.secretOpen')`);
  check(secretBefore === 0 && secretAfter === 1 && secretLabel.startsWith('06'), 'Secret realm is hidden, then opens and plays', JSON.stringify({secretBefore, secretAfter, secretLabel}));
  await click('#settingsBtn'); await sleep(300); await click('[data-tab="display"]'); await sleep(200); await click('[data-text-size]'); await sleep(200);
  const zoom = await js(`getComputedStyle(document.querySelector('#panelContent>*')).zoom`);
  await click('[data-text-size]'); await sleep(150); await click('[data-text-size]'); await sleep(150); await click('[data-close]'); await sleep(300);
  check(Math.abs(zoom - 1.15) < .01, 'Text size: Large enlarges menus', String(zoom));

  // the game code is split into ordered files that share one scope
  const split = await js(`({files: [...document.querySelectorAll('script[src^="js/game/"]')].map(s => s.getAttribute('src').slice(8, -3)).join(','), shared: typeof buildLevel === 'function' && typeof settings === 'object' && typeof frame === 'function'})`);
  check(split.files === 'config,input,physics,entities,levels,ui,panels,loop,main' && split.shared, 'game code loads from js/game/ in order and shares one scope', JSON.stringify(split));

  // assist mode: more hearts, no timer, slower speed; assisted clears do not save records
  await click('#settingsBtn'); await sleep(300); await click('[data-tab="game"]'); await sleep(200); await click('[data-open-assist]'); await sleep(250);
  await click('[data-assist="hearts"]'); await sleep(120); await click('[data-assist="timer"]'); await sleep(120); await click('[data-assist="speed"]'); await sleep(120);
  const assistPanel = await js(`({speed: document.querySelector('[data-assist="speed"]').textContent, hearts: document.querySelector('[data-assist="hearts"]').textContent, saved: localStorage.getItem('superV.assist')})`);
  await click('[data-close]'); await sleep(250);
  await js(`localStorage.setItem('superV.grade1', '"B"'); localStorage.setItem('superV.realmTime1', '99')`);
  await startRealm(0); await sleep(1200);
  const assisted = await js(`({badge: document.querySelector('#hud').classList.contains('assist') && getComputedStyle(document.querySelector('.hud-top>.hud-box'), '::after').content, timer: document.querySelector('#timer').textContent, hearts: maxHealth(), health: player.health, flagged: levelAssisted})`);
  await js(`nextLevel()`); await sleep(400);
  const assistedClear = await js(`({grade: localStorage.getItem('superV.grade1'), time: localStorage.getItem('superV.realmTime1'), text: document.querySelector('#resultText').textContent})`);
  await click('#resultTitleBtn'); await sleep(400);
  await click('#settingsBtn'); await sleep(300); await click('[data-tab="game"]'); await sleep(200); await click('[data-open-assist]'); await sleep(250); await click('[data-assist-reset]'); await sleep(150); await click('[data-close]'); await sleep(250);
  const assistOff = await js(`JSON.parse(localStorage.getItem('superV.assist'))`);
  check(assistPanel.speed === '85%' && assistPanel.hearts === 'ON' && /"timer":true/.test(assistPanel.saved), 'Assist mode panel toggles speed, hearts and timer and saves them', JSON.stringify(assistPanel));
  check(assisted.badge === '"ASSIST"' && assisted.timer === '∞' && assisted.hearts === 5 && assisted.health === 5 && assisted.flagged, 'Assist mode: 5 hearts, no time limit, marked ASSIST in the HUD', JSON.stringify(assisted));
  check(assistedClear.grade === '"B"' && assistedClear.time === '99' && /Assist on/.test(assistedClear.text), 'Assisted clears do not overwrite grades or best times', JSON.stringify(assistedClear));
  check(assistOff.speed === 1 && !assistOff.hearts && !assistOff.timer, 'Assist mode ALL OFF resets every assist', JSON.stringify(assistOff));

  // tutorial signposts in realm 1 name the button for the device in use
  await startRealm(0); await sleep(300);
  const signs = await js(`(async () => {
    player.x = 3 * 24; player.y = level.floor - player.h; await new Promise(r => setTimeout(r, 900));
    const near = signAlpha[0], keyLabel = actLabel('jump');
    lastInput = 'pad'; const padText = SIGNS[0].text(actLabel)[0];
    lastInput = 'touch'; const touchText = SIGNS[4].text(actLabel)[1];
    lastInput = 'keys'; return {active: signsActive(), near, keyLabel, padText, touchText};
  })()`, true);
  await quit();
  await startRealm(1); await sleep(300);
  const signsElsewhere = await js(`signsActive()`); await quit();
  check(signs.active && signs.near > .5 && signs.keyLabel === 'SPACE' && signs.padText === 'A JUMP' && signs.touchText.includes('A SLASH') && !signsElsewhere, 'Realm 1 tutorial signs appear near the player, follow the input device, and stay out of other realms', JSON.stringify({...signs, signsElsewhere}));

  // Flooded Crypt tide hint
  await startRealm(4); await sleep(300);
  const tideHint = await js(`document.querySelector('#hudHint').textContent`); await quit();
  check(/Flooded Crypt|TIDE/.test(tideHint), 'Flooded Crypt shows the tide hint', tideHint);

  // returning players get a short loading screen
  await send('Page.navigate', {url: base}); await sleep(900);
  check(await js(`!document.querySelector('#loader:not(.done)')`), 'returning players skip most of the loading screen');

  // install button: hidden until the browser offers installing
  await load();
  const installBefore = await js(`document.querySelector('#installBtn').hidden`);
  const installAfter = await js(`(() => { const e = new Event('beforeinstallprompt'); e.prompt = () => { window.__prompted = true }; e.userChoice = Promise.resolve({outcome: 'accepted'}); dispatchEvent(e); return !document.querySelector('#installBtn').hidden; })()`);
  await click('#installBtn'); await sleep(200);
  const prompted = await js(`window.__prompted === true`);
  check(installAfter && prompted, 'install button shows when the browser offers installing, and opens the prompt', JSON.stringify({installBefore, installAfter, prompted}));

  // phone held upright: asks to rotate, pauses, and "Play in portrait" resumes
  await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 1, mobile: true});
  await send('Emulation.setTouchEmulationEnabled', {enabled: true, maxTouchPoints: 5});
  await js(`sessionStorage.removeItem('superV.allowPortrait')`);
  await load();
  await startRealm(0);
  const asked = await js(`!document.querySelector('#rotateHint').hidden && !document.querySelector('#pauseScreen').classList.contains('hidden')`);
  await click('#rotateSkip'); await sleep(300);
  const resumed = await js(`document.querySelector('#rotateHint').hidden && document.querySelector('#pauseScreen').classList.contains('hidden')`);
  check(asked && resumed, 'phone held upright: game pauses and asks to rotate; "Play in portrait" resumes', JSON.stringify({asked, resumed}));
  await quit();
  await send('Emulation.setDeviceMetricsOverride', {width: 1280, height: 720, deviceScaleFactor: 1, mobile: false});
  await send('Emulation.setTouchEmulationEnabled', {enabled: false, maxTouchPoints: 1});

  // manifest, icons, offline support
  const manifest = await js(`fetch(document.querySelector('link[rel=manifest]').href).then(r => r.json())`, true);
  check(manifest.name && manifest.icons?.some(i => i.sizes === '512x512') && manifest.icons?.some(i => i.sizes === '192x192'), 'manifest has a name and 192 and 512 px icons');
  const icons = await js(`Promise.all(${JSON.stringify(manifest.icons.map(i => i.src).concat('assets/icon-180.png'))}.map(src => new Promise(r => { const im = new Image(); im.onload = () => r(src + ':' + im.naturalWidth); im.onerror = () => r(src + ':missing'); im.src = src; })))`, true);
  check(icons.every(i => !i.endsWith('missing')), 'all icons load', icons.join(', '));
  const sw = await js(`Promise.race([navigator.serviceWorker.ready.then(r => !!r.active), new Promise(r => setTimeout(() => r(false), 6000))])`, true);
  check(sw, 'offline service worker installs');
  if (sw) {
    await load();
    await send('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1});
    await send('Page.navigate', {url: base}); await sleep(2600);
    const offline = await js(`!!document.querySelector('#playBtn') && document.querySelector('.hero img').naturalWidth > 0`).catch(() => false);
    check(offline, 'game opens with no network connection');
    await send('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1});
  }
} catch (error) {
  check(false, 'test run finished', error.message);
} finally {
  ws.close(); proc.kill(); server.close();
  await sleep(300);
  try { rmSync(profile, {recursive: true, force: true}); } catch {}
}

const failed = results.filter(r => !r.ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
