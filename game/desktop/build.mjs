// node desktop/build.mjs [--linux] [--no-setup] [--small]   Turns the current game into a Windows app, in game/dist-desktop (git ignores it).
// Needs: npm ci in game/ and in game/desktop/, and makensis (apt-get install nsis) for the setup file. See README.md here.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild'; import { createPackage } from '@electron/asar'; import * as ResEdit from 'resedit';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..'), out = path.join(root, 'dist-desktop'), dist = path.join(root, 'dist'), linux = process.argv.includes('--linux');
const ELECTRON = '45.8.2', SUMS = { win32: '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3', linux: 'fac4e412c83c71d4fe78c098aba46486db84e76e7511bce28dfe914ee2c737a3' }; // from the release's SHASUMS256.txt
const run = (c, a, o = {}) => { const r = spawnSync(c, a, { stdio: 'inherit', ...o }); if (r.status !== 0) throw new Error(`${c} failed: ${r.error?.message || r.status}`); };
const stop = t => { console.error(t); process.exit(1); };

// ---- the game itself, built fresh
const pd = path.join(root, 'private'), need = ['people.bin', 'names.json', ...[...'cnmh'].map(k => `people_${k}.webp`), ...[...'012345678'].map(i => `face_${i}.webp`)].filter(f => !fs.existsSync(path.join(pd, f)));
if (need.length && !process.env.NO_FACES) stop(`game/private lacks ${need.join(', ')}. See README.md here, or set NO_FACES=1 to build without the friends.`);
run('node', [path.join(root, 'tools', 'build.mjs')]);

// ---- the hooks page.js and main.cjs rely on; a change in the game that moves one must not pass unnoticed
{ const ui = fs.readFileSync(path.join(root, 'src', 'ui.js'), 'utf8'), js = fs.readFileSync(path.join(dist, 'app.js'), 'utf8');
  const gone = ['class="links"', 'data-r="quit"', 'data-p="graphics"', 'data-mp="friends"', 'data-pg="friends"', 'data-r="friends"'].filter(h => !ui.includes(h)); if (!js.includes('W_')) gone.push('W_'); if (gone.length) stop(`The game no longer has ${gone.join(', ')}. Bring desktop/page.js up to date.`); }

const stage = path.join(out, 'stage'), g = path.join(stage, 'game'); fs.rmSync(stage, { recursive: true, force: true }); fs.mkdirSync(g, { recursive: true });
fs.cpSync(dist, g, { recursive: true, filter: f => path.basename(f) !== '.cache' });
for (const f of ['main.cjs', 'preload.cjs', 'icon.png']) fs.copyFileSync(path.join(here, f), path.join(stage, f));
await esbuild.build({ entryPoints: [path.join(here, 'page.js')], outfile: path.join(g, 'desktop.js'), bundle: true, format: 'esm', target: 'es2022', legalComments: 'inline' });
{ // the only servers the app may reach: the library's own list of relays, and those that tell a PC its address from outside
  const { defaultRelayUrls } = await import('trystero'), core = fs.readFileSync(fileURLToPath(import.meta.resolve('@trystero-p2p/core')).replace(/index\.mjs$/, 'peer.mjs'), 'utf8'), stun = ['stun.l.google.com', 'stun1.l.google.com', 'stun2.l.google.com', 'stun.cloudflare.com'];
  if (!/alloc\(3, .*l\.google\.com:19302.*stun\.cloudflare\.com:3478/.test(core)) stop('Trystero has other STUN servers now. Bring the list in build.mjs up to date.');
  fs.writeFileSync(path.join(stage, 'hosts.json'), JSON.stringify({ relays: defaultRelayUrls.map(u => new URL(u).hostname), stun })); }
{ let h = fs.readFileSync(path.join(g, 'index.html'), 'utf8'); const swap = (a, b) => { if (!h.includes(a)) stop(`index.html no longer says: ${a}`); h = h.replace(a, () => b); };
  swap('<script type="module" src="app.js"></script>', '<script type="module" src="app.js"></script>\n<script type="module" src="desktop.js"></script>');
  swap('close other tabs and apps, then open the page again.', 'close other apps, then open the game again.');
  swap('This browser could not start 3D graphics (WebGL 2).', 'Windows could not start 3D graphics. Updating the graphics driver usually fixes this.');
  swap('The game did not arrive. Check the connection.', 'Some of the game files are missing. Install the game again.');
  fs.writeFileSync(path.join(g, 'index.html'), h); }
const count = spawnSync('git', ['rev-list', '--count', 'HEAD'], { cwd: root, encoding: 'utf8' }).stdout.trim() || '0', VER = `1.0.${count}`;
fs.writeFileSync(path.join(stage, 'package.json'), JSON.stringify({ name: 'homm-town', productName: 'HOMM Town', version: VER, main: 'main.cjs' }));

// ---- Electron, checked against its published sum
const os = linux ? 'linux' : 'win32', zip = path.join(out, `electron-v${ELECTRON}-${os}-x64.zip`), sum = () => crypto.createHash('sha256').update(fs.readFileSync(zip)).digest('hex');
if (!fs.existsSync(zip) || sum() !== SUMS[os]) run('curl', ['-fsSL', '--retry', '3', '-o', zip, `https://github.com/electron/electron/releases/download/v${ELECTRON}/electron-v${ELECTRON}-${os}-x64.zip`]);
if (sum() !== SUMS[os]) stop('The Electron download does not match its published sum.');
const appDir = path.join(out, linux ? 'linux' : 'HOMM Town'); fs.rmSync(appDir, { recursive: true, force: true }); fs.mkdirSync(appDir); run('unzip', ['-q', zip, '-d', appDir]);
fs.rmSync(path.join(appDir, 'resources', 'default_app.asar'), { force: true }); for (const f of fs.readdirSync(path.join(appDir, 'locales'))) if (f !== 'en-US.pak') fs.rmSync(path.join(appDir, 'locales', f));
fs.renameSync(path.join(appDir, 'LICENSE'), path.join(appDir, 'LICENSE.electron.txt'));
await createPackage(stage, path.join(appDir, 'resources', 'app.asar'));
if (linux) { console.log('Linux copy for testing:', appDir); process.exit(0); }

// ---- the program's name, icon and version
{ const from = path.join(appDir, 'electron.exe'), exe = ResEdit.NtExecutable.from(fs.readFileSync(from), { ignoreCert: true }), res = ResEdit.NtExecutableResource.from(exe), ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(here, 'icon.ico')));
  for (const i of ResEdit.Resource.IconGroupEntry.fromEntries(res.entries)) ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, i.id, i.lang, ico.icons.map(x => x.data));
  const v = ResEdit.Resource.VersionInfo.fromEntries(res.entries)[0], n = VER.split('.').map(Number); v.setFileVersion(...n, 0); v.setProductVersion(...n, 0);
  const lang = v.getAllLanguagesForStringValues()[0] || { lang: 1033, codepage: 1200 }; v.setStringValues(lang, { ProductName: 'HOMM Town', FileDescription: 'HOMM Town', CompanyName: 'HOMM', InternalName: 'HOMM Town', OriginalFilename: 'HOMM Town.exe', LegalCopyright: '' }); v.outputToResourceEntries(res.entries);
  res.outputResource(exe); fs.writeFileSync(path.join(appDir, 'HOMM Town.exe'), Buffer.from(exe.generate())); fs.rmSync(from); }

// ---- one setup file
if (!process.argv.includes('--no-setup')) { const list = path.join(out, 'files.nsh'), setup = path.join(out, 'HOMM-Town-Setup.exe');
  fs.writeFileSync(list, fs.readdirSync(appDir, { withFileTypes: true }).filter(e => e.isFile()).map(e => `Delete "$INSTDIR\\${e.name}"`).join('\n') + '\n');
  run('makensis', ['-V2', ...(process.argv.includes('--small') ? ['-DSMALL'] : []), `-DOUT=${setup}`, `-DAPP=${appDir}`, `-DHERE=${here}`, `-DLIST=${list}`, `-DVER=${VER}`, path.join(here, 'installer.nsi')]); console.log('Setup:', setup, (fs.statSync(setup).size / 1e6).toFixed(1), 'MB, version', VER); }
