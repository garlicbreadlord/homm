// What a full Main Street of people costs a step and a picture.
const M=W.people;GAME.teleport(0,8,0);step(900);let a=0,b=0,n=600,mx=0;for(let i=0;i<n;i++){let t=performance.now();M.update(1/60);const u=performance.now()-t;a+=u;mx=Math.max(mx,u);t=performance.now();M.draw();b+=performance.now()-t;}
const r={...M.stats(),step_ms:+(a/n).toFixed(3),worst_ms:+mx.toFixed(2),draw_ms:+(b/n).toFixed(3)};for(const q of M.list.slice(0,6))q.fall({x:2,y:2,z:0});let t=performance.now();step(120);r.with_six_falling=+((performance.now()-t)/120).toFixed(2);return r;
