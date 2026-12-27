// node desktop/faces.mjs   Pictures of the nine friends for the toolbox, into game/private (git-ignored). Needs private/people* and a finished tools/build.mjs.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'faces-')), js = path.join(tmp, 'v.js');
fs.writeFileSync(js, `[0,1,2,3,4,5,6,7,8].map(i=>['face_'+i,{cam:[-.28,1.66,-1.35],at:[0,1.62,0],fov:20,people:[{x:0,z:0,yaw:0,look:{who:i,tall:1},time:1}]}])`);
const go = (c, a, e = {}) => { const r = spawnSync(c, a, { stdio: 'inherit', env: { ...process.env, ...e } }); if (r.status !== 0) process.exit(1); };
go('node', [path.join(root, 'tools', 'figure.mjs'), tmp, js, '320', '320'], { ALPHA: '1' });
// tools/figure.mjs leaves people out when their shader does not compile: then nothing is saved, and desktop/build.mjs stops for the missing pictures
go('python3', ['-I', '-c', `import sys, os
from PIL import Image
src, out = sys.argv[1:]
for i in range(9):
    if os.path.exists(f"{out}/face_{i}.webp"): os.remove(f"{out}/face_{i}.webp")
pics = [Image.open(f"{src}/face_{i}.png").convert("RGBA").resize((160, 160), Image.LANCZOS) for i in range(9)]
bad = [i for i, p in enumerate(pics) if p.getchannel("A").resize((1, 1), Image.BOX).getpixel((0, 0)) < 40]
if bad: sys.exit(f"empty face pictures: {bad}")
for i, p in enumerate(pics): p.save(f"{out}/face_{i}.webp", quality=84)`, tmp, path.join(root, 'private')]);
fs.rmSync(tmp, { recursive: true });
