// xvfb-run -a -s "-screen 0 960x540x24" node desktop/check.mjs [out-folder]   Plays the Linux copy (build.mjs --linux): menus, saving, quitting, full screen, no internet.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { _electron } = createRequire('/opt/node22/lib/node_modules/')('playwright'), root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = process.argv[2] || path.join(root, '.shots'); fs.mkdirSync(out, { recursive: true });
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'homm-')); let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
async function start() {
  const t = Date.now(), app = await _electron.launch({ executablePath: path.join(root, 'dist-desktop', 'linux', 'electron'), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], env: { ...process.env, HOMM_DATA: data }, timeout: 60000 }), p = await app.firstWindow(), log = [];
  p.on('console', m => { if (m.type() === 'error') log.push(m.text().slice(0, 300)); }); p.on('pageerror', e => log.push(String(e.stack).slice(0, 400)));
  p.on('dialog', () => {}); // main.cjs answers these
  await p.waitForSelector('#app-quit', { state: 'attached', timeout: 240000 }); await p.evaluate(() => { W_.hold = 1; }); console.log('ready in', ((Date.now() - t) / 1000).toFixed(1), 's'); return { app, p, log };
}
const shot = (p, n) => p.screenshot({ path: path.join(out, n + '.png'), timeout: 60000 }).catch(e => console.log('no picture', n, e.message.slice(0, 80)));
const gone = app => new Promise(r => { const t = setTimeout(() => r(false), 15000); app.process().once('exit', () => { clearTimeout(t); r(true); }); });
{ const { app, p, log } = await start();
  ok('starts full screen', await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen())); await shot(p, 'menu');
  await p.evaluate(() => document.querySelector('[data-pg=friends]').click()); ok('friends page says so', /does not work in the Windows app yet/.test(await p.textContent('section[data-mp=friends]')) && !(await p.$('section[data-mp=friends] button'))); await shot(p, 'friends');
  await p.evaluate(() => { document.querySelector('[data-pg=credits]').click(); }); await p.waitForTimeout(600); ok('credits load', (await p.textContent('[data-r=creds]')).length > 300);
  await p.evaluate(() => { document.querySelector('[data-pg=credits]').click(); document.querySelector('[data-r=topts]').click(); }); await shot(p, 'settings'); console.log('graphics:', await p.textContent('#app-gpu'));
  ok('slow graphics are noticed', !!(await p.$('#app-soft')));
  await p.evaluate(() => { const r = document.querySelector('[data-range="settings.fov"]'); r.value = 91; for (const e of ['input', 'change']) r.dispatchEvent(new Event(e, { bubbles: true })); document.querySelector('[data-r=mclose]').click(); });
  ok('internet is blocked', await p.evaluate(() => fetch('https://example.com/').then(() => false, () => true))); ok('files outside the game are not served', await p.evaluate(() => fetch('game://town/..%2f..%2fmain.cjs').then(r => !r.ok, () => true)));
  await p.evaluate(() => document.querySelector('.play[data-r=play]').click()); await p.evaluate(() => { W_.hold = 0; }); await p.waitForTimeout(6000); ok('free play runs', await p.evaluate(() => W_.play && W_.ui.playing)); await p.evaluate(() => { W_.hold = 1; }); await shot(p, 'play');
  await p.evaluate(() => { W_.hold = 1; W_.story.save = { at: 2, open: 3, done: false }; W_.story.keep(); W_.ui.setPaused(true); }); await shot(p, 'pause');
  await p.evaluate(() => { W_.ui.setPaused(false); W_.ui.held.add('crouch'); }); // crouched: the game would ask first in a browser
  const end = gone(app); p.evaluate(() => document.querySelector('#app-quit2').click()).catch(() => {}); ok('Quit game closes the app', await end); console.log(log.length ? 'errors:\n' + [...new Set(log)].slice(0, 8).join('\n') : 'no errors'); }
{ const { app, p } = await start(); const s = await p.evaluate(() => ({ fov: W_.ui.settings.fov, at: W_.story.save.at, go: !document.querySelector('[data-r=goon]').hidden })); ok('settings and story are kept', s.fov === 91 && s.at === 2 && s.go, JSON.stringify(s)); await shot(p, 'menu2');
  await p.evaluate(() => desktop.setFull(false)); await p.waitForTimeout(1500); ok('window mode', !(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen()))); ok('and it is remembered', JSON.parse(fs.readFileSync(path.join(data, 'window.json'))).full === false);
  const end = gone(app); p.evaluate(() => document.querySelector('#app-quit').click()).catch(() => {}); ok('quits from the main menu', await end); }
fs.rmSync(data, { recursive: true, force: true }); console.log(bad ? bad + ' failed' : 'all good'); process.exit(bad ? 1 : 0);
