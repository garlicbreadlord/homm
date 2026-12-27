(()=>{const row=(L,t)=>({cam:[0,1.7,-6.4],at:[0,.95,0],fov:34,people:L.map((A,i)=>({x:(i-(L.length-1)/2)*1.35,z:0,yaw:.45,act:{t,...A},by:A.by}))});
return [
['a1',row([{k:'sweep'},{k:'shovel'},{k:'guitar'},{k:'drum',by:['taiko',-.25,-.5]},{k:'handdrum',by:['handdrum',-.18,-.36]}],1.1)],
['a2',row([{k:'flute'},{k:'clap'},{k:'pray'},{k:'drink'},{k:'phone'}],1.0)],
['a3',row([{k:'photo'},{k:'carry'},{k:'fish'},{k:'juggle'},{k:'dance'}],2.3)],
['a4',row([{k:'dance',v:1},{k:'dance',v:2},{k:'taichi'},{k:'warm'},{k:'paint',by:['easel',-.35,-.75]}],2.3)],
['a5',row([{k:'toss',u:.5,has:1},{k:'toss',u:.9},{k:'toss',g:1},{k:'cheer'},{k:'sell'},{k:'lean'}],2.3)]]})()