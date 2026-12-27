// xvfb-run -a -s "-screen 0 960x540x24" node desktop/worlds.mjs [out-folder]   My worlds in the Linux copy: each world outlives quitting at once, closing the window and the loss of Chromium's storage, and a deleted one stays deleted.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { _electron } = createRequire('/opt/node22/lib/node_modules/')('playwright'), root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = process.argv[2] || path.join(root, '.shots'); fs.mkdirSync(out, { recursive: true });
const data = fs.mkdtempSync(path.join(os.tmpdir(), 'homm-')); let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
const ready = async p => { await p.waitForSelector('#app-quit', { state: 'attached', timeout: 240000 }); await p.evaluate(() => { W_.hold = 1; }); };
async function start() {
  const app = await _electron.launch({ executablePath: process.env.APP || path.join(root, 'dist-desktop', 'linux', 'electron'), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'], env: { ...process.env, HOMM_DATA: data }, timeout: 60000 }), p = await app.firstWindow(); p.setDefaultTimeout(60000);
  p.on('dialog', () => {}); p.on('pageerror', e => ok('no page error', false, String(e.stack).slice(0, 300)));
  await p.addInitScript(k => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ settings: { quality: 'min' } })); }, 'homm-town-ui-2'); await p.reload({ waitUntil: 'commit' }); await ready(p); return { app, p };
}
// a click that loads the page again
const again = async (p, f) => { await p.evaluate(() => { window.OLD = 1; }); await f(); for (let i = 0; i < 300 && await p.evaluate(() => window.OLD).catch(() => 1); i++) await new Promise(r => setTimeout(r, 100)); await ready(p); };
const make = async (p, name, mode, map) => { await p.evaluate(() => { W_.ui.toTitle(); W_.ui._page !== 'worlds' && W_.ui.page('worlds'); }); await p.fill('[data-r=wname]', name); await p.click(`[data-wm=${mode}]`); await p.selectOption('[data-r=wmap]', map); await again(p, () => p.click('[data-r=wnew] .btn.main')); await p.click('[data-r=rgo]'); };
const end = async (app, f) => { const g = new Promise(r => { const t = setTimeout(() => r(false), 20000); app.process().once('exit', () => { clearTimeout(t); r(true); }); }); f().catch(() => {}); return g; };
const file = () => JSON.parse(fs.readFileSync(path.join(data, 'saves.json'), 'utf8')), wipe = () => fs.rmSync(path.join(data, 'Local Storage'), { recursive: true, force: true });
const open = async (p, name) => { await p.evaluate(() => { W_.ui.toTitle(); W_.ui._page !== 'worlds' && W_.ui.page('worlds'); }); const b = p.locator('.world', { hasText: name }).locator('.wplay'); if (await p.evaluate(n => window.__WORLD?.name === n, name)) await b.click(); else await again(p, () => b.click()); };
const look = p => p.evaluate(() => ({ name: window.__WORLD?.name, map: window.__MAP, wood: W_.store.pocket.get('wood'), cash: W_.store.cash, x: W_.player.p.x }));

let id, x;
{ const { app, p } = await start(); await make(p, 'First', 'survival', 'town');
  [id, x] = await p.evaluate(() => { const W = W_, s = W.town.spawn; W.store.pocket.set('wood', 5); W.store.cash = 42; GAME.teleport(s.x + 11, s.z + 7, 1); GAME.step(1 / 60, 5); return [W.worlds.id, W.player.p.x]; });
  ok('quits out of a world', await end(app, () => p.evaluate(() => document.querySelector('#app-quit2').click()))); const f = file(); ok('its last seconds are in the app\'s own file', /First/.test(f['homm-worlds']) && Math.abs(JSON.parse(f['homm-w-' + id]).p[0] - x) < .1, Object.keys(f).join()); }
wipe();
{ const { app, p } = await start(); await open(p, 'First'); let s = await look(p); ok('the world is back without the browser storage', s.name === 'First' && s.wood === 5 && s.cash === 42 && Math.abs(s.x - x) < .5, JSON.stringify(s));
  await make(p, 'Second', 'creative', 'medieval'); s = await look(p); ok('a second one on another map', s.name === 'Second' && s.map === 'medieval' && !s.wood, JSON.stringify(s));
  const x2 = await p.evaluate(() => { const s = W_.town.spawn; GAME.teleport(s.x + 6, s.z + 3, 1); GAME.step(1 / 60, 5); return W_.player.p.x; });
  ok('closing the window ends the app', await end(app, () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close()))); const f = file(), w = JSON.parse(f['homm-worlds']).find(w => w.name === 'Second'); ok('and saves the open world', w && Math.abs(JSON.parse(f['homm-w-' + w.id] || '{"p":[1e9]}').p[0] - x2) < .1); }
{ const { app, p } = await start(); await p.evaluate(() => { W_.ui.toTitle(); W_.ui._page !== 'worlds' && W_.ui.page('worlds'); }); ok('both are in the list', await p.locator('.world').count() === 2); await p.screenshot({ path: path.join(out, 'worlds.png') });
  await p.locator('.world', { hasText: 'First' }).locator('.wside button').nth(1).click(); await p.locator('.wside .bad').click(); ok('deleted', await p.locator('.world').count() === 1);
  await again(p, () => p.evaluate(() => { W_.ui.toTitle(); document.querySelector('[data-r=play]').click(); })); ok('free play has no world', await p.evaluate(() => !W_.worlds && !window.__WORLD));
  await end(app, () => p.evaluate(() => document.querySelector('#app-quit').click())); ok('nothing of it is left in the file', !Object.entries(file()).some(([k, v]) => k.includes(id) || v.includes(id))); }
wipe();
{ const { app, p } = await start(); await p.evaluate(() => { W_.ui.toTitle(); W_.ui._page !== 'worlds' && W_.ui.page('worlds'); }); ok('it stays deleted, the other one stays', (await p.locator('.world b').allTextContents()).join() === 'Second'); await end(app, () => p.evaluate(() => document.querySelector('#app-quit').click())); }
fs.rmSync(data, { recursive: true, force: true }); console.log(bad ? bad + ' failed' : 'all good'); process.exit(bad ? 1 : 0);
