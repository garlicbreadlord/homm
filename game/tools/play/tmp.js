const T=()=>performance.now();let t=T();const L=lots().find(l=>l.plan==='folk');const B=await visit(L,0,9);await say('visit '+(T()-t|0));t=T();solidAll(B);await say('solid '+(T()-t|0));t=T();const q=flood(B);await say(q.length+' flood '+(T()-t|0));t=T();GAME.step(1/60,300);await say('300 steps '+(T()-t|0));
W.rec={};GAME.step(1/60,100);return W.rec;
