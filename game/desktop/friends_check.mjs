// xvfb-run -a -s "-screen 0 960x540x24" node desktop/friends_check.mjs [out-folder]   Two Linux copies (build.mjs --linux) meet in a room over a relay of this test's own.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { relay } from './relay.mjs';
const { _electron } = createRequire('/opt/node22/lib/node_modules/')('playwright'), root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), out = process.argv[2] || path.join(root, '.shots'); fs.mkdirSync(out, { recursive: true });
const R = await relay(), dirs = []; let bad = 0; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); }, t0 = Date.now();
async function start(name) {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'homm-')); dirs.push(data);
  const app = await _electron.launch({ executablePath: process.env.APP || path.join(root, 'dist-desktop', 'linux', 'electron'), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', ...(process.env.NOMDNS ? ['--disable-features=WebRtcHideLocalIpsWithMdns'] : [])], env: { ...process.env, HOMM_DATA: data, HOMM_RELAY: R.url }, timeout: 60000 }), p = await app.firstWindow(), log = [];
  p.on('console', m => { if (/error|warning/.test(m.type())) log.push(m.text().slice(0, 300)); }); p.on('pageerror', e => log.push(String(e.stack).slice(0, 400))); p.on('dialog', () => {});
  await p.addInitScript(k => { if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify({ settings: { quality: 'min' } })); }, 'homm-town-ui-2'); await p.reload({ waitUntil: 'commit' });
  await p.waitForSelector('#app-quit', { state: 'attached', timeout: 280000 }); await p.evaluate(() => { W_.hold = 1; }); return { app, p, log, name };
}
const L = await Promise.all([start('Ann'), start('Bob')]), [A, B] = L; console.log('both ready in', ((Date.now() - t0) / 1000).toFixed(0), 's');
ok('nothing is contacted before somebody joins', R.seen.length === 0);
for (const q of L) await q.p.evaluate(n => { document.querySelector('[data-pg=friends]').click(); const i = document.querySelectorAll('section[data-mp=friends] input'); i[0].value = n; i[1].value = 'maple-lantern-4821'; }, q.name);
await A.p.screenshot({ path: path.join(out, 'friends.png'), timeout: 60000 }).catch(() => {});
await Promise.all(L.map(q => q.p.evaluate(() => { W_.hold = 0; [...document.querySelectorAll('section[data-mp=friends] button')].find(b => /Join/.test(b.textContent)).click(); })));
const met = q => q.p.waitForFunction(() => W_.net?.peers.size === 1, null, { timeout: 90000 }).then(() => 1, () => 0), m = await Promise.all(L.map(met)); ok('they see each other', m[0] && m[1], await A.p.evaluate(() => [...W_.net.peers.values()].map(p => p.name).join() || document.querySelector('.fmsg')?.textContent));
if (m[0] && m[1]) {
  await B.p.evaluate(() => { const P = W_.player.p; P.x += 3; W_.net.say('m', 'hello from Bob'); }); const at = await B.p.evaluate(() => W_.player.p.x);
  ok('moving and chat arrive', await A.p.waitForFunction(x => { const q = [...W_.net.peers.values()][0]; return Math.abs(q.buf.at(-1).x - x) < 1.5 && /hello from Bob/.test(document.querySelector('.chatlog')?.textContent || ''); }, at, { timeout: 60000 }).then(() => 1, () => 0));
  const key = await B.p.evaluate(() => { const b = W_.buildings.find(b => !b.isProp && b.ready && /^L\d+$/.test(b.key)), i = b.ps.findIndex((p, i) => p.sup === 'wall' && !b.isDead(i)); W_.des.gone(b.ent(i)); return b.key + ':' + i; });
  ok('what one breaks is broken for the other', await A.p.waitForFunction(k => W_.net.known.has(k), key, { timeout: 60000 }).then(() => 1, () => 0), key);
  await A.p.screenshot({ path: path.join(out, 'friends_in.png'), timeout: 60000 }).catch(() => {});
  await B.p.evaluate(() => W_.net.leave()); ok('leaving is noticed', await A.p.waitForFunction(() => W_.net.peers.size === 0, null, { timeout: 60000 }).then(() => 1, () => 0));
}
for (const q of L) { console.log(q.name, [...new Set(q.log)].slice(0, 5).join('\n') || 'no errors'); await q.app.evaluate(({ app }) => app.exit(0)).catch(() => {}); }
R.close(); for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); console.log(bad ? bad + ' failed' : 'all good'); process.exit(bad ? 1 : 0);
