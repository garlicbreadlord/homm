// node tools/add_music.mjs   Puts the pieces in assets/music behind the recorded sounds (assets/sounds/sounds.bin) and into src/recorded.js.
// May be run again at any time: a piece that is there already is replaced. tools/pack_sounds.py calls it when it is done.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), bin = path.join(root, 'assets/sounds/sounds.bin'), src = path.join(root, 'src/recorded.js');
const GAIN = { black_sun: .5 }; // as loud as the wind over there, no louder
let t = fs.readFileSync(src, 'utf8'); const get = k => JSON.parse(new RegExp(`${k}=(\\{.*?\\});`).exec(t)[1]), REC = get('REC'), NEW = get('NEW');
for (const k in GAIN) { delete REC[k]; delete NEW[k]; } const end = Math.max(...Object.values(REC).flatMap(v => v.filter((_, i) => i % 2 === 0).map((a, i) => a + v[i * 2 + 1]))); let out = fs.readFileSync(bin).subarray(0, end);
for (const k in GAIN) { const d = fs.readFileSync(path.join(root, 'assets/music', k + '.ogg')); REC[k] = [out.length, d.length]; NEW[k] = [GAIN[k], 3, 0]; out = Buffer.concat([out, d]); }
for (const [k, o] of [['REC', REC], ['NEW', NEW]]) t = t.replace(new RegExp(`${k}=\\{.*?\\};`), () => `${k}=${JSON.stringify(o)};`);
fs.writeFileSync(bin, out); fs.writeFileSync(src, t); console.log(Object.keys(GAIN).join(', '), 'at', end, 'of', out.length);
