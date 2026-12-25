// Bandages are put on by hand: only when asked, only with time, and shooting or running keeps the bandage in the pocket
const B=W.band,S=W.store,bad=[],out=[],ok=(n,v)=>{if(!v)bad.push(n);},set=(hp,n)=>{P.hp=hp;S.pocket.set('bandage',n);if(!n)S.pocket.delete('bandage');P.hurtT=0;};
W.play=true;W.god=false;W.people.on=false;W.creatures.max=0;W.trig=0;W.in.sprint=false;W.in.my=0;step(5);const press=()=>W.ui.h.onButton('horn',true);
set(.3,0);S.give('bandage',[P.p.x,P.p.y,P.p.z]);ok('picking up heals',P.hp<.35);ok('goes in the pocket',B.count===1);
set(.2,1);step(120);ok('used by itself',B.count===1&&P.hp<.3);
set(1,1);ok('starts unhurt',!B.start());set(.3,0);ok('starts without one',!B.start());
set(.3,2);press();ok('H starts it',B.on);step(100);ok('too soon',B.on&&P.hp<.4);step(90);out.push('hp after '+P.hp.toFixed(2));ok('heals',!B.on&&P.hp>.85);ok('uses one',B.count===1);
set(.3,1);press();step(40);W.trig=1;step(2);W.trig=0;ok('shooting stops it',!B.on&&B.count===1);
press();step(40);W.in.sprint=true;W.in.my=1;step(2);W.in.sprint=false;W.in.my=0;ok('running stops it',!B.on&&B.count===1);
set(.2,0);P.hurtT=9;step(600);out.push('by itself '+P.hp.toFixed(2));ok('closes by itself to half',P.hp>.48&&P.hp<.52);
return{out,bad};
