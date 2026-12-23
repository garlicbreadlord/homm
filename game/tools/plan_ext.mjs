// Measures every plan and writes the footprint table into src/plans.js. Run after changing a plan.
import fs from 'node:fs';import {PLANS,buildPlan} from '../src/plans.js';
const f=new URL('../src/plans.js',import.meta.url),r=v=>+v.toFixed(2),out=[];
for(const k in PLANS){const b=buildPlan(k),e=b.ext;out.push(` ${k}:${JSON.stringify({e:{x0:r(e.x0),x1:r(e.x1),z0:r(e.z0),z1:r(e.z1)},front:r(b.front||0),...(b.gar?{gar:{x:r(b.gar.x),z:r(b.gar.z),w:b.gar.w,side:b.gar.side}}:{})}).replace(/"([a-z]\w*)":/g,'$1:')}`)}
fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/const E=\{[\s\S]*?\};\nconst EX/,'const E={\n'+out.join(',\n')+'\n};\nconst EX'));
