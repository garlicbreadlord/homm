// The town's building plans. A plan is one fixed layout; lots reuse it with their own colours.
import {makeBuilding} from './buildings.js';
import {URBAN_PLANS} from './urban.js';
import {DOCK_PLANS} from './docks.js';
import {CASTLE_PLANS} from './castle.js';
// colours are written as paint-chart values; the textures darken a tint by about a third, so the big surfaces are lifted a little
const lift=(c,k,g)=>{const v=[0,2,4].map(i=>parseInt(c.substr(i,2),16)/255),l=v[0]*.3+v[1]*.59+v[2]*.11;return'#'+v.map(x=>Math.round(Math.min(1,(x+(l-x)*g)*k)*255).toString(16).padStart(2,'0')).join('')};
const pal=(...a)=>a.map(s=>{const[wall,trim,door,roof,accent]=s.split(' ');return{wall:lift(wall,1.12,.14),trim:'#'+trim,door:lift(door,1.15,.05),roof:lift(roof,1.12,.1),accent:lift(accent,1.12,.08)}});
// wall trim door roof accent (shutters, awnings, timber)
const C={
 clap:pal('f0ede4 fbfaf6 23405e 56585c 23405e','c9d3d6 fbfaf6 8c2f28 4e5054 3a4a56','e8d9a4 fbfaf6 2c4a3a 5e5a54 2c4a3a','8fa39a f4f1e6 7a3a2a 52544f 3c4c44','b9c4a8 f8f6ee 5a3a28 5c5a52 4c5a40','d9cfbf f9f7f0 2a2c30 4c4a4a 2a2c30','7f95a8 f6f5f0 d8a838 494c52 2c3a48','f3f1ea f3f1ea b03a2e 6a5a4c 2a2c30'),
 farm:pal('f4f2ec fbfaf6 23262a 4a4d50 23262a','f1eee4 fbfaf6 8c2f28 7a7e80 5a3a28','d8d4c4 f8f6ee 2c4a3a 4f5356 2c4a3a','9a4a3a f4efe2 2a2c30 6a6e70 f4efe2','c4cbc4 fafaf4 6a4a30 55585a 3a4438','e9dcb4 fbfaf6 2a4a5e 5c5f62 2a4a5e'),
 vict:pal('7d9c94 f6efdc 8a3a2c 54565a c98a54','9c5a4c f4ead8 2e3e34 4e4c50 e4d4b4','d8c58c f7f3e6 7a2e24 5c5650 5a7058','8a92b0 f6f4ee d8b060 50525a 4a4a70','e6dccb f9f7f0 3a5a62 56544f 7f9a94','9aae86 f7f3e4 6a2f3a 55574f 8a4a4a'),
 craft:pal('7c8668 efe4cb 7a4426 57534c 8a5a34','8a7454 f1e8d4 2e4a40 4c4a46 5a3c26','5f7480 f0eadb a8562e 4e5052 7a4e30','a98f6a f3ecdc 5a2e22 5a554c 5c3e28','6e4f3c ece0c8 9a6a30 4b4844 4a3222','b7ab8c f4eee0 34483c 5e5a50 6a4a30'),
 brick:pal('b08474 f6f3ea 24382c 5c5c5e 24382c','a87a6c f3efe4 1e2e44 4e4f52 1e2e44','c09c88 f7f4ec 2a2a2c 64605a 3a3432','947066 efe9dc b8903a 4a4a4e e4dcc8','c9b096 f7f4ec 5a2e24 5e5a56 5a4a3c','d8d2c6 fbfaf6 7a2e28 5a5c60 4a565e'),
 ranch:pal('b8a690 f6f3ea 2c4a3a 5e5e5c 2c4a3a','c7b69a f8f5ec 8a3a28 5a5650 5a4634','9fae9c f6f4ec 6a3a26 55574f 3c4c40','d8c9a8 faf8f0 2a4a5a 625c52 2a4a5a','a89a8c f6f3ec c07a2c 4e4e50 3a3634','8d9ba6 f8f6f0 e0a83a 53565a 34424e'),
 stucco:pal('efe4cf 6a4830 5a3520 b5694a 6a4830','e8d2a8 f8f4e8 3a5a52 b26444 3a5a52','f3ede0 5a3c28 2a4a5e a85c40 2a4a5e','dcb896 f9f2e4 6a2e22 b06a4c 7a4a30','e3dccd 4a3a2e 7a3a24 a4624a 4a3a2e','f0dcc4 f9f4ea 4a5a3a b87050 5a6a48'),
 tudor:pal('efe7d6 5a3e2a 5a3520 58544e 4a3222','e6d8ba 4a3424 7a2e22 4e4a46 3e2a1c','f3eee2 3c3028 2e4a40 5a5a5c 2e261f','e2d6c0 5c4030 34424e 625850 4c3424'),
 mod:pal('f2f0ea 2a2c2e c8782c 6a6c6e a8784c','b9b4a8 2c2c2c 8a3a28 5c5e60 8a5e3c','8d8f8c f0eee6 d8a030 56585a 6a4a34','e4dcc8 3a3430 2e5a62 66625c 9a6a44','6f7a78 f0ece2 d06a34 4c5052 a87c50'),
 barn:pal('a4483a f2ece0 a4483a 7a7e80 f2ece0','8a3c32 f0e8d8 8a3c32 5a5c5e f0e8d8','a89c8c e8e0d0 7a6a58 8a8478 e8e0d0','f0ece2 8a3c32 8a3c32 6a6e70 8a3c32'),
 log:pal('b08050 5a3a24 3a5a40 5c6a54 5a3a24','96683e 4a3020 8a2e24 5a5c5e 4a3020','c29a68 6a4a30 2e4a5a 6a4a3c 6a4a30','8a6444 e8dcc4 6a2a20 4c5a50 4a3424'),
 cott:pal('f0e8d4 fbf8f0 5a7a6a 6a5a4c 5a7a6a','e8c8b0 fbf8f0 3a5a72 5c5450 3a5a72','c8d6d0 fbf9f2 c05a3c 60605e 6a8078','f2ecc8 fdfbf4 9a3a34 6a6058 9a3a34','d4c4d4 fbf9f4 5a4a6a 5a585c 6a5a7a','f6f3ea fbfaf6 d09a34 726a60 7a94a0'),
 shop:pal('aa8070 e8e0d0 2a3432 5c5c5e 2f6f4a','98766a efe8da 2c3a4a 525254 8a2f2a','c4b8a4 f4efe4 3a2c24 5e5c58 2c5a72','866a62 e4dac4 20302a 4c4a4a 9a6a30','d6cdbc f8f5ec 5a2a24 605e5a 5a3a5c','b89a8a f2ecdf 26343c 56585a 3a5a3a'),
 shopw:pal('e8e2d0 fbf8f0 2a4a5e 5c5c5e 2f6a72','7f9a94 f4efe0 7a3426 55575a b8503a','c9b48c f8f3e4 2c4236 5a564e 3a6a4a','4f6a72 efe8d6 c8923a 4c4e52 7a3a34','c4b094 fbf5ea 3a3a44 56524e 7a2e34'),
 bank:pal('ddd6c6 f6f3ea 2a3a34 6a6a68 2a4a3e','cfc6b4 f4efe2 5a2e24 5e5c58 5a2e2c','e4dccb faf7ee 1e2e44 646464 2a3e5a','c9c6be f3f1ea 3a2a20 5a5a5c 4a3a2c'),
 // the city: soot-dark and sand-coloured brick, limestone, painted stucco
 brickc:pal('9c5e4c d8cfba 24382c 4c4c4e 24504a','b58a62 e4dac4 2a3a4a 5a5a5c 7a2e28','7c4a40 cfc6b4 1e2a34 48484a 2c4a6a','c4a888 efe8d8 3a2a24 5c5a56 3a5a3c','a8705a e0d6c2 5a2a24 525254 8a5a24','8a6a5c d8cfba 2a3432 4e4c4a 5a2c40'),
 limestone:pal('d2c8b2 e8e2d2 2a3432 5c5c5e 2a4a5a','bfb6a4 e4dccb 24382c 58585a 6a2a26','dcd4c2 f0eadc 3a2c24 626260 2c5046','b0aaa0 dcd6c8 23323e 505254 8a6a2c'),
 stuccoc:pal('d8c4a0 f2ead8 3a5a52 5c5a56 8a3a2a','b8c0b4 f0ece0 5a3426 56585a 2c5a5e','e0d4c0 f6f0e2 2c4236 5e5c58 b07a2a','c89a80 f0e6d4 2a3a4a 5a5654 2c4a3a'),
  // lime plaster between dark timbers
 medi:pal('e6dcc4 4b3626 5b4028 a8583c 7a2a22','dccba6 4b3626 5b4028 c2a468 2f4a6a','efe9da 3e2c20 4a3420 62666a 5f6b4a','d8c0a0 5a4230 5b4028 9a5038 7a2a22','cfc3aa 4b3626 4a3420 7d6a54 3f5566'),
 civic:pal('aa7e70 f4f0e6 2a3a4a 5a5a5c 2a3a4a','d8d0c0 fbf9f2 6a2a24 585a5e 4a5a4a','b89c88 f7f3e8 24382c 545456 24382c','efece2 fbfaf6 7a2e28 5c5e62 3a4a5a')
};
const garage=(s,at,w,d,o={})=>({s,at,w,d,k:'garage',...o});
const H={
 // ---- Victorian
 vic_gable:{t:'victorian',p:'vict',w:9,h:{n:'Queen Anne',plan:'side',W:7.6,D:11.4,F:2.95,st:{m:'clapboard',win:'one',gm:'shingle_wall',rk:'roof_asphalt',b:.6},roof:{type:'gable',ax:'z',p:1.05,e:.4,ro:.4,vent:'win'},porch:{x0:-3.6,x1:3.6,dp:2.1,style:'turned',p:.3,srail:1},bays:[{s:'x0',at:1.2,w:2.7,d:.85,fl:2,canted:1,p:.8}],back:'deck'}},
 vic_tower:{t:'victorian',p:'vict',w:6,h:{n:'Turret Victorian',plan:'two',W:10,D:9.6,F:3,st:{m:'clapboard',m2:'shingle_wall',win:'one',b:.65},roof:{type:'hip',p:.85,e:.45},bays:[{s:'z1',at:-3.3,w:2.9,d:1.1,fl:2,canted:1,p:1.9}],wings:[{s:'x1',at:-1.6,w:4.4,d:2.2,k:'sun',fl:2,k2:'study',roof:{p:1,vent:'win'}}],porch:{x0:-1.5,x1:4.9,dp:2.2,style:'turned',p:.28,srail:1},chim:{x:-2,z:-1.5}}},
 vic_ell:{t:'victorian',p:'vict',w:8,h:{n:'Gable-front Victorian',plan:'two',W:9.4,D:8.6,F:2.9,st:{m:'clapboard',win:'one',gm:'shingle_wall',b:.6},roof:{type:'gable',ax:'x',p:.9,e:.4,ro:.4,vent:'round'},wings:[{s:'z1',at:-3,w:3.4,d:2.4,k:'study',fl:2,k2:'dress',roof:{p:1.1,vent:'win'}}],porch:{x0:-1.2,x1:4.6,dp:2,style:'turned',p:.28,srail:1},chim:{x:2.2,z:-.8}}},
 folk:{t:'victorian',p:'vict',w:9,h:{n:'Folk Victorian',plan:'tiny',W:8.2,D:8.8,st:{m:'clapboard',win:'one',gm:'shingle_wall',b:.5},roof:{type:'gable',ax:'z',p:1,e:.4,ro:.4,vent:'round'},porch:{x0:-4.1,x1:4.1,dp:2,style:'turned',p:.3},wings:[{s:'x0',at:-2.4,w:3.7,d:3.8,k:'suite',roof:{p:.8,vent:'louver'}}]}},
 // ---- Craftsman
 craft_bung:{t:'craftsman',p:'craft',w:14,h:{n:'Craftsman bungalow',plan:'bung',W:9,D:12.4,st:{m:'shingle_wall',win:'craft',fwin:'pair',b:.6},roof:{type:'gable',ax:'z',p:.5,e:.6,ro:.7,brk:1,vent:'louver'},porch:{x0:-4.3,x1:2.2,dp:2.5,style:'taper',yb:3.15,gable:{p:.5,brk:1,vent:'louver'}},chim:{s:'x0',at:3.4}}},
 craft_side:{t:'craftsman',p:'craft',w:12,h:{n:'Airplane bungalow',plan:'one',W:11,D:9.6,st:{m:'shingle_wall',win:'craft',fwin:'pair',b:.6},roof:{type:'gable',ax:'x',p:.55,e:.65,ro:.7,brk:1,vent:'louver'},porch:{x0:-5,x1:5,dp:2.4,style:'taper'},dorm:[{at:0,w:3.4,ww:2.4,n:3,sb:1.1,shed:1,h:1,p:.14}],chim:{s:'x0',at:2.2}}},
 craft_clip:{t:'craftsman',p:'craft',w:9,h:{n:'Prairie bungalow',plan:'one2',W:10,D:9.4,st:{m:'clapboard',gm:'shingle_wall',win:'craft',fwin:'pair',b:.6},roof:{type:'hip',p:.5,e:.7},porch:{x0:-4.6,x1:1.6,dp:2.3,style:'taper',pm:['brick','#ac8576']},dorm:[{at:.2,w:2.2,ww:1.5,n:2,sb:1,h:1.05,p:.5}],chim:{x:2.6,z:-1}}},
 foursq:{t:'craftsman',p:'clap',w:12,h:{n:'American Foursquare',plan:'two',W:9.4,D:9.4,F:2.85,st:{m:'clapboard',m2:'shingle_wall',win:'one',b:.6},roof:{type:'hip',p:.62,e:.7},porch:{x0:-4.6,x1:4.6,dp:2.4,style:'square',p:.24},dorm:[{at:0,w:2.4,ww:1.6,n:2,sb:1.3,h:1.1,p:.6}],chim:{x:-3,z:-2}}},
 craft_two:{t:'craftsman',p:'craft',w:9,h:{n:'Craftsman two-storey',plan:'side',W:8.2,D:10.8,st:{m:'clapboard',m2:'shingle_wall',win:'craft',b:.55},roof:{type:'gable',ax:'z',p:.55,e:.6,ro:.7,brk:1,vent:'louver'},porch:{x0:-4,x1:4,dp:2.3,style:'taper',pm:['stone','#a8a094']},wings:[garage('x0',-2.2,6.2,4,{roof:{p:.5,ax:'x'}})]}},
 // ---- Ranch and midcentury
 ranch_long:{t:'ranch',p:'ranch',w:14,h:{n:'Ranch',plan:'long',W:14,D:8.4,st:{m:'brick',win:'grid',fwin:'picture',shut:1,b:.3},roof:{type:'gable',ax:'x',p:.4,e:.55,ro:.4,vent:'louver'},wings:[garage('x0',-.6,6.4,6,{roof:{ax:'x',p:.4}})],entry:{w:2.4},chim:{x:1.6,z:-1.2},back:'deck'}},
 ranch_hip:{t:'ranch',p:'ranch',w:13,h:{n:'Hip-roof ranch',plan:'long',W:13.4,D:8.6,st:{m:'clapboard',win:'one',fwin:'picture',shut:1,b:.35},roof:{type:'hip',p:.42,e:.6},wings:[{s:'z1',at:4.3,w:4.6,d:2.4,k:'study',roof:{type:'hip'}}],entry:{w:2.2},back:'deck'}},
 ranch_ell:{t:'ranch',p:'ranch',w:13,h:{n:'L-shaped ranch',plan:'long',W:14,D:8.4,st:{m:'board_batten',win:'grid',fwin:'picture',b:.3},roof:{type:'gable',ax:'x',p:.42,e:.55,ro:.45,vent:'louver'},wings:[garage('z1',-4.3,5.4,5.6,{roof:{p:.42}})],porch:{x0:-1.65,x1:5.6,dp:1.6,style:'square',rail:0}}},
 ranch_small:{t:'ranch',p:'ranch',w:12,h:{n:'Starter ranch',plan:'one',W:10.4,D:8.4,st:{m:'clapboard',win:'grid',fwin:'picture',shut:1,b:.35},roof:{type:'gable',ax:'x',p:.42,e:.5,ro:.35,vent:'louver'},wings:[garage('x0',-.9,6.2,3.8,{roof:{ax:'x',p:.42}})],entry:{style:'hood'}}},
 mid_low:{t:'modern',p:'mod',w:8,h:{n:'Mid-century',plan:'open',W:12.6,D:8.6,st:{m:'board_batten',win:'picture',fwin:'picture',plain:1,b:.25},roof:{type:'gable',ax:'x',p:.2,e:.95,ro:.8},chim:{s:'x1',at:1.8,m:['stone','#b0a898']},wings:[garage('x0',-1,6,5.6,{roof:{ax:'x',p:.2}})],entry:{style:'slab'}}},
 mid_butterfly:{t:'modern',p:'mod',w:6,h:{n:'Clerestory modern',plan:'open',W:12,D:8.8,st:{m:'board_batten',win:'ribbon',fwin:'picture',plain:1,b:.25},roof:{type:'shed',hi:'z1',p:.17,e:.5,ro:.6,over:.9,cler:1},wings:[{s:'x1',at:-2,w:4.4,d:3.6,k:'suite',roof:{type:'flat'}}],entry:{style:'slab'}}},
 modern_box:{t:'modern',p:'mod',w:6,h:{n:'International modern',plan:'two',W:10,D:8.6,F:3,st:{m:'stucco',m2:'board_batten',c2:'@accent',win:'ribbon',fwin:'picture',plain:1,b:.25,rk:'roof_metal'},roof:{type:'flat',h:.45},wings:[garage('x1',.6,6.2,5.4)],entry:{style:'slab'}}},
 modern_shed:{t:'modern',p:'mod',w:6,h:{n:'Contemporary',plan:'two',W:10.4,D:8.8,F:2.95,st:{m:'board_batten',win:'picture',plain:1,b:.25,rk:'roof_metal'},roof:{type:'shed',hi:'x0',p:.2,e:.6,ro:.6,over:.7},wings:[garage('x1',.2,6.4,5.6,{roof:{type:'shed',p:.16}})],entry:{style:'slab'},chim:{s:'x0',at:-2,m:['stone','#a49c90']}}},
 // ---- Mountain cabins and the lodge (Stillwater Pass)
 cab_loft:{t:'cabin',p:'log',w:9,h:{n:'Chalet',plan:'two',W:9.6,D:8.8,F:2.75,st:{m:'log',m2:'board_batten',win:'grid',shut:1,b:.6,rk:'roof_shake',gm:'board_batten'},roof:{type:'gable',ax:'z',p:.62,e:.9,ro:1.1,vent:'win'},porch:{x0:-4.6,x1:4.6,dp:2.2,style:'timber'},chim:{s:'x1',at:-1,m:['stone','#9a948a']}}},
 cab_low:{t:'cabin',p:'log',w:10,h:{n:'Trapper cabin',plan:'one',W:9.4,D:8.4,st:{m:'log',win:'grid',b:.45,rk:'roof_shake',gm:'log'},roof:{type:'gable',ax:'z',p:.78,e:.7,ro:.9},porch:{x0:-4.4,x1:4.4,dp:2.1,style:'timber'},chim:{s:'x0',at:-1,m:['stone','#8f8a82']}}},
 cab_wide:{t:'cabin',p:'log',w:8,h:{n:'Hunting cabin',plan:'one',W:11,D:8.6,st:{m:'log',win:'grid',b:.5,rk:'roof_metal',gm:'board_batten'},roof:{type:'gable',ax:'x',p:.8,e:.6,ro:.7},wings:[garage('x1',.3,6.2,5.8,{roof:{ax:'x',p:.8}})],entry:{style:'hood'},chim:{s:'x0',at:0,m:['stone','#a09a90']}}},
 cab_shake:{t:'cabin',p:'log',w:8,h:{n:'Ski cabin',plan:'two',W:8.8,D:8.4,F:2.7,st:{m:'shingle_wall',win:'grid',shut:1,b:.6,rk:'roof_metal'},roof:{type:'gable',ax:'z',p:1.15,e:.6,ro:.8,vent:'win'},entry:{style:'hood'},chim:{s:'x1',at:.4,m:['stone','#a8a49a']}}},
 lodge_log:{t:'lodge',p:'log',w:6,h:{n:'Pass Lodge',plan:'two',W:13,D:10,F:3.1,st:{m:'log',win:'picture',fwin:'picture',b:.7,rk:'roof_shake',gm:'log'},roof:{type:'gable',ax:'x',p:.7,e:.9,ro:.9,vent:'win'},porch:{x0:-6.3,x1:6.3,dp:2.8,style:'timber'},wings:[{s:'x0',at:-.6,w:6,d:6.4,k:'sun',roof:{ax:'x',p:.7}}],chim:{s:'x1',at:0,m:['stone','#9a948a']}}},
 // ---- Colonial
 col_center:{t:'colonial',p:'clap',w:12,h:{n:'Center-hall Colonial',plan:'two',W:11,D:8.6,F:2.85,st:{m:'clapboard',win:'six',shut:1,b:.5},roof:{type:'gable',ax:'x',p:.62,e:.35,ro:.25,ret:1,vent:'win'},entry:{style:'pediment'},chim:{s:'x0',at:0},back:'deck'}},
 col_garage:{t:'colonial',p:'clap',w:12,h:{n:'Garrison Colonial',plan:'two',W:10.4,D:8.4,st:{m:'clapboard',win:'grid',shut:1,b:.45},roof:{type:'gable',ax:'x',p:.6,e:.4,ro:.3,vent:'louver'},entry:{style:'portico',w:2.2,dp:1.5},wings:[garage('x1',-.6,6.4,6,{roof:{ax:'x',p:.6}})],chim:{x:-3,z:-1}}},
 col_brick:{t:'colonial',p:'brick',w:10,h:{n:'Brick Georgian',plan:'two',W:11.4,D:9,F:3,st:{m:'brick',win:'six',shut:1,b:.55},roof:{type:'hip',p:.6,e:.45},entry:{style:'portico',w:2.4,dp:1.6},chim:{s:'x1',at:-.4},wings:[{s:'x0',at:-.8,w:4.6,d:3.4,k:'sun',roof:{type:'flat',h:.5}}]}},
 col_porch:{t:'colonial',p:'clap',w:9,h:{n:'Southern Colonial',plan:'two',W:11,D:8.6,F:3,st:{m:'clapboard',win:'grid',shut:1,b:.6},roof:{type:'gable',ax:'x',p:.62,e:.4,ro:.35,ret:1,vent:'round'},porch:{x0:-5.4,x1:5.4,dp:2.3,style:'round',p:.22},chim:{s:'x1',at:-1.2}}},
 col_side:{t:'colonial',p:'brick',w:9,h:{n:'Side-hall Colonial',plan:'side',W:8.2,D:10.2,F:2.9,st:{m:'brick',win:'grid',shut:1,b:.5},roof:{type:'gable',ax:'x',p:.6,e:.35,ro:.25,vent:'louver'},entry:{style:'pediment'},chim:{s:'x0',at:-1}}},
 dutch:{t:'colonial',p:'clap',w:9,h:{n:'Dutch Colonial',plan:'two',W:10.4,D:8.6,F:2.7,st:{m:'clapboard',win:'grid',shut:1,b:.5,gm:'shingle_wall'},roof:{type:'gambrel',ax:'x',e:.35,ro:.35,vent:'win'},entry:{style:'hood'},wings:[{s:'x0',at:-.4,w:4.8,d:3.2,k:'sun',roof:{ax:'x',p:.4}}],chim:{s:'x1',at:-.6}}},
 // ---- Cape and cottage
 cape:{t:'cottage',p:'clap',w:14,h:{n:'Cape Cod',plan:'one',W:10.6,D:8.8,st:{m:'shingle_wall',win:'grid',shut:1,b:.4},roof:{type:'gable',ax:'x',p:.95,e:.3,ro:.25,vent:'win'},dorm:[{at:-2.9,w:1.6},{at:2.9,w:1.6}],entry:{style:'pediment'},chim:{x:0,z:-.6}}},
 cape_garage:{t:'cottage',p:'clap',w:12,h:{n:'Cape with garage',plan:'one2',W:10.4,D:9,st:{m:'clapboard',win:'grid',shut:1,b:.4},roof:{type:'gable',ax:'x',p:.9,e:.35,ro:.3,vent:'win'},dorm:[{at:-3.2,w:1.5},{at:0,w:1.5},{at:3.2,w:1.5}],entry:{style:'hood'},wings:[garage('x0',-1.2,6,4,{roof:{ax:'x',p:.75}})],chim:{x:1.4,z:-.6}}},
 cot_story:{t:'cottage',p:'cott',w:10,h:{n:'Storybook cottage',plan:'one',W:9.6,D:8.4,st:{m:'stucco',gm:'stucco',win:'case',wbox:1,b:.35,rk:'roof_shake'},roof:{type:'gable',ax:'x',p:1,e:.35,ro:.3,vent:'win'},wings:[{s:'z1',at:-3.15,w:3,d:2.4,k:'study',roof:{p:1.25,vent:'win'}}],entry:{style:'hood'},chim:{s:'x0',at:-1.6,m:['stone','#b0a898']}}},
 cot_tiny:{t:'cottage',p:'cott',w:14,h:{n:'Cottage',plan:'tiny',W:7.4,D:8,st:{m:'clapboard',win:'grid',wbox:1,b:.4},roof:{type:'gable',ax:'z',p:.85,e:.4,ro:.35,vent:'win'},porch:{x0:-3.5,x1:3.5,dp:1.8,style:'square',p:.3}}},
 cot_hip:{t:'cottage',p:'cott',w:12,h:{n:'Hipped cottage',plan:'tiny',W:8,D:8.6,st:{m:'shingle_wall',win:'one',b:.45},roof:{type:'hip',p:.7,e:.5},porch:{x0:-3,x1:2.2,dp:1.9,style:'square',yb:2.95,gable:{p:.7,vent:'louver'}},chim:{x:1.2,z:-1.4}}},
 cot_ell:{t:'cottage',p:'cott',w:11,h:{n:'Garden cottage',plan:'one2',W:9.4,D:8.4,st:{m:'board_batten',win:'grid',wbox:1,shut:1,b:.4},roof:{type:'gable',ax:'x',p:.8,e:.4,ro:.35,vent:'round'},wings:[{s:'z1',at:3,w:3.4,d:2.1,k:'dress',roof:{p:.95,vent:'round'}}],porch:{x0:-4.5,x1:1.1,dp:2,style:'square'}}},
 // ---- Farm
 farm_classic:{t:'farm',p:'farm',w:8,h:{n:'Farmhouse',plan:'two',W:10.6,D:8.6,F:2.85,st:{m:'board_batten',win:'grid',b:.55,rk:'roof_metal'},roof:{type:'gable',ax:'x',p:.8,e:.45,ro:.45,vent:'win'},porch:{x0:-5.2,x1:5.2,dp:2.5,style:'square',p:.25},wings:[{s:'z0',at:-2.8,w:4.6,d:4,k:'suite',roof:{p:.6}}],chim:{s:'x1',at:-1}}},
 farm_gable:{t:'farm',p:'farm',w:9,h:{n:'Modern farmhouse',plan:'two',W:10,D:8.6,F:2.9,st:{m:'board_batten',win:'grid',sash:'#2a2c2e',b:.45,rk:'roof_metal'},roof:{type:'gable',ax:'x',p:.75,e:.4,ro:.4,vent:'louver'},wings:[{s:'z1',at:-3.1,w:3.7,d:2.6,k:'study',fl:2,k2:'dress',roof:{p:.95,vent:'louver'}},garage('x1',.2,6.6,6,{roof:{p:.75,ax:'x'}})],porch:{x0:-1.1,x1:4.9,dp:2.2,style:'square',p:.24}}},
 farm_long:{t:'farm',p:'farm',w:7,h:{n:'Prairie farmhouse',plan:'long',W:13,D:8.6,st:{m:'clapboard',win:'grid',b:.55,rk:'roof_metal'},roof:{type:'gable',ax:'x',p:.6,e:.45,ro:.4,vent:'louver'},porch:{x0:-6.3,x1:6.3,dp:2.4,style:'square'},dorm:[{at:-3,w:1.7},{at:3,w:1.7}],chim:{x:.4,z:-1}}},
 log_cabin:{t:'farm',p:'log',w:6,h:{n:'Log cabin',plan:'one',W:10,D:8.6,st:{m:'log',win:'grid',b:.5,rk:'roof_metal',gm:'log'},roof:{type:'gable',ax:'x',p:.65,e:.55,ro:.6},porch:{x0:-4.9,x1:4.9,dp:2.3,style:'timber'},chim:{s:'x0',at:0,m:['stone','#9a948a']}}},
 // ---- Stucco and Tudor
 spanish:{t:'cottage',p:'stucco',w:7,h:{n:'Spanish bungalow',plan:'open',W:11,D:8.8,st:{m:'stucco',win:'case',b:.35,rk:'roof_tile'},roof:{type:'gable',ax:'x',p:.36,e:.45,ro:.3},wings:[{s:'z1',at:3.4,w:3.8,d:2.6,k:'study',roof:{p:.4}}],porch:{x0:-5.3,x1:1.2,dp:2.2,style:'timber',rail:0},chim:{s:'x0',at:-1.5,m:['stucco','#efe4cf']}}},
 medit:{t:'colonial',p:'stucco',w:6,h:{n:'Mediterranean',plan:'two',W:10.6,D:9,F:2.95,st:{m:'stucco',win:'case',shut:1,b:.4,rk:'roof_tile'},roof:{type:'hip',p:.4,e:.6},entry:{style:'portico',w:2.4,dp:1.6},wings:[garage('x1',-.8,6.2,5.6,{roof:{type:'hip',p:.4,ax:'x'}})]}},
 tudor:{t:'colonial',p:'tudor',w:8,h:{n:'Tudor',plan:'two',W:10.4,D:8.8,F:2.8,st:{m:'brick',c:'#a88074',m2:'stucco',c2:'@wall',gm:'stucco',win:'case',b:.45,rk:'roof_shake'},roof:{type:'gable',ax:'x',p:1.05,e:.35,ro:.3,timber:1},wings:[{s:'z1',at:-3.1,w:3.9,d:1.9,k:'study',fl:2,k2:'dress',roof:{p:1.25,timber:1}}],entry:{style:'hood'},chim:{s:'x0',at:-2.4}}},
 // ---- Split and family homes
 split:{t:'ranch',p:'ranch',w:11,h:{n:'Family two-storey',plan:'two',W:9.8,D:8.4,st:{m:'clapboard',win:'one',fwin:'pair',b:.35},roof:{type:'gable',ax:'x',p:.48,e:.5,ro:.35,vent:'louver'},wings:[garage('z1',3,3.8,3.8,{roof:{p:.5}})],entry:{style:'plain'}}},
 fam_gables:{t:'colonial',p:'brick',w:11,h:{n:'Neo-traditional',plan:'two',W:11,D:9,F:2.9,st:{m:'brick',m2:'clapboard',win:'grid',shut:1,b:.4},roof:{type:'hip',p:.75,e:.45},wings:[{s:'z1',at:-3.4,w:4,d:1.9,k:'study',fl:2,k2:'dress',roof:{p:.95,vent:'louver'}},garage('x1',.4,6.6,6,{roof:{ax:'x',p:.7}})],entry:{style:'portico',w:2.2,dp:1.5}}},
 fam_side:{t:'colonial',p:'clap',w:12,h:{n:'Narrow-lot family home',plan:'side',W:8,D:11,st:{m:'clapboard',gm:'shingle_wall',win:'grid',shut:1,b:.45},roof:{type:'gable',ax:'z',p:.7,e:.4,ro:.4,vent:'louver'},porch:{x0:-3.8,x1:3.8,dp:1.9,style:'square'},wings:[garage('x0',-2.4,6,4,{roof:{ax:'x',p:.6}})]}}
};
const W=(type,style,o={})=>({type,style,...o});
const O={
 row_brown:[['row'],'brick',5,W('row','brown')],row_greek:[['row'],'brick',5,W('row','greek')],row_federal:[['row'],'brick',5,W('row','federal')],row_ital:[['row'],'brick',5,W('row','italianate')],
 ...Object.fromEntries('grocery diner gas hardware bar books laundry thrift pharmacy police workshop church barn townhall school firestation library cafe bakery bank postoffice motel clinic cinema barber florist bandstand shed'.split(' ').map(k=>[k,[[k],k==='barn'?'barn':k==='church'?'farm':/cafe|bakery|florist|barber|books|thrift|hardware|motel|laundry|diner|gas/.test(k)?'shopw':k==='bank'?'bank':/townhall|school|firestation|library|bank|postoffice|police|clinic/.test(k)?'civic':/shed|bandstand/.test(k)?'farm':'shop',1,W(k)]]))
};
// footprints with porches, steps and decks; written by tools/plan_ext.mjs
const E={
 vic_gable:{e:{x0:-4.65,x1:3.8,z0:-9.34,z1:8.73},front:2.2},
 vic_tower:{e:{x0:-5,x1:7.2,z0:-8.72,z1:8.23},front:0.05},
 vic_ell:{e:{x0:-4.7,x1:4.7,z0:-7.94,z1:7.23},front:0.05},
 folk:{e:{x0:-7.9,x1:4.1,z0:-8.04,z1:7.33},front:-0.25},
 craft_bung:{e:{x0:-5.13,x1:4.5,z0:-9.84,z1:9.63},front:-0.75},
 craft_side:{e:{x0:-6.13,x1:5.5,z0:-8.44,z1:8.13},front:-0.7},
 craft_clip:{e:{x0:-5,x1:5,z0:-8.34,z1:7.93},front:-1.6},
 foursq:{e:{x0:-4.7,x1:4.7,z0:-8.34,z1:8.03},front:0.05},
 craft_two:{e:{x0:-8.1,x1:4.1,z0:-9.04,z1:8.63},front:2.5,gar:{x:-6.1,z:0.9,w:2.6,side:"z1"}},
 ranch_long:{e:{x0:-13,x1:7,z0:-7.56,z1:6},front:-0.8,gar:{x:-10,z:2.6,w:4.88,side:"z1"}},
 ranch_hip:{e:{x0:-6.7,x1:6.7,z0:-7.66,z1:6.7},front:-0.71},
 ranch_ell:{e:{x0:-7,x1:7,z0:-7.56,z1:9.8},front:-0.8,gar:{x:-4.3,z:9.8,w:4.88,side:"z1"}},
 ranch_small:{e:{x0:-9,x1:5.2,z0:-7.56,z1:6},front:-0.7,gar:{x:-7.1,z:2.2,w:2.6,side:"z1"}},
 mid_low:{e:{x0:-11.9,x1:6.93,z0:-7.6,z1:5.9},front:0.05,gar:{x:-9.1,z:2,w:4.88,side:"z1"}},
 mid_butterfly:{e:{x0:-6,x1:9.6,z0:-7.7,z1:6},front:0.05},
 modern_box:{e:{x0:-5,x1:10.4,z0:-7.6,z1:5.9},front:0.05,gar:{x:7.7,z:3.7,w:4.88,side:"z1"}},
 modern_shed:{e:{x0:-5.83,x1:10.8,z0:-7.7,z1:6},front:0.05,gar:{x:8,z:3.4,w:4.88,side:"z1"}},
 cab_loft:{e:{x0:-4.8,x1:5.43,z0:-8.04,z1:7.53},front:0.05},
 cab_low:{e:{x0:-5.33,x1:4.7,z0:-7.84,z1:6.93},front:-0.7},
 cab_wide:{e:{x0:-6.13,x1:11.3,z0:-7.94,z1:6.4},front:-0.7,gar:{x:8.4,z:3.4,w:4.88,side:"z1"}},
 cab_shake:{e:{x0:-4.4,x1:5.03,z0:-7.84,z1:6.3},front:0.05},
 lodge_log:{e:{x0:-12.9,x1:7.13,z0:-8.92,z1:9.03},front:0.05},
 col_center:{e:{x0:-6.13,x1:5.5,z0:-7.94,z1:6.4},front:0.05},
 col_garage:{e:{x0:-5.2,x1:11.2,z0:-7.84,z1:6.3},front:0.05,gar:{x:8.2,z:2.6,w:4.88,side:"z1"}},
 col_brick:{e:{x0:-9.1,x1:6.33,z0:-8.14,z1:7},front:0.05},
 col_porch:{e:{x0:-5.5,x1:6.13,z0:-7.94,z1:7.53},front:0.05},
 col_side:{e:{x0:-4.73,x1:4.1,z0:-8.74,z1:7.2},front:2.5},
 dutch:{e:{x0:-8.4,x1:5.83,z0:-7.94,z1:6.4},front:0.05},
 cape:{e:{x0:-5.3,x1:5.3,z0:-7.76,z1:6.2},front:-0.7},
 cape_garage:{e:{x0:-9.2,x1:5.2,z0:-7.86,z1:6.3},front:-1.6,gar:{x:-7.2,z:1.8,w:2.6,side:"z1"}},
 cot_story:{e:{x0:-5.43,x1:4.8,z0:-7.56,z1:6.6},front:-0.7},
 cot_tiny:{e:{x0:-3.7,x1:3.7,z0:-7.36,z1:6.43},front:-0.25},
 cot_hip:{e:{x0:-4,x1:4,z0:-7.94,z1:6.83},front:-0.25},
 cot_ell:{e:{x0:-4.7,x1:4.7,z0:-7.56,z1:6.83},front:-1.6},
 farm_classic:{e:{x0:-5.3,x1:5.93,z0:-8.3,z1:7.73},front:0.05},
 farm_gable:{e:{x0:-5,x1:11,z0:-7.94,z1:7.13},front:0.05,gar:{x:8,z:3.5,w:4.88,side:"z1"}},
 farm_long:{e:{x0:-6.5,x1:6.5,z0:-7.94,z1:7.63},front:-0.65},
 log_cabin:{e:{x0:-5.63,x1:5,z0:-7.94,z1:7.53},front:-0.7},
 spanish:{e:{x0:-6.13,x1:5.5,z0:-7.76,z1:7.23},front:0.05},
 medit:{e:{x0:-5.3,x1:10.9,z0:-7.86,z1:6.7},front:0.05,gar:{x:8.1,z:2.3,w:4.88,side:"z1"}},
 tudor:{e:{x0:-5.83,x1:5.2,z0:-8.04,z1:6.3},front:0.05},
 split:{e:{x0:-4.9,x1:4.9,z0:-7.56,z1:8},front:0.05,gar:{x:3,z:8,w:2.6,side:"z1"}},
 fam_gables:{e:{x0:-5.5,x1:11.5,z0:-7.86,z1:6.6},front:0.05,gar:{x:8.5,z:3.7,w:4.88,side:"z1"}},
 fam_side:{e:{x0:-8,x1:4,z0:-9.14,z1:8.03},front:2.4,gar:{x:-6,z:0.6,w:2.6,side:"z1"}},
 row_brown:{e:{x0:-3.1,x1:3.1,z0:-8.1,z1:8.8},front:1.75},
 row_greek:{e:{x0:-3.1,x1:3.1,z0:-8.1,z1:8.2},front:1.75},
 row_federal:{e:{x0:-3.1,x1:3.1,z0:-8.1,z1:8.2},front:1.75},
 row_ital:{e:{x0:-3.1,x1:3.1,z0:-8.1,z1:8.8},front:1.75},
 grocery:{e:{x0:-7.5,x1:7.5,z0:-8.2,z1:7.3},front:0},
 diner:{e:{x0:-7.5,x1:7.5,z0:-5.95,z1:5.05},front:0},
 gas:{e:{x0:-5.1,x1:5.1,z0:-5.2,z1:14.3},front:0},
 hardware:{e:{x0:-6,x1:6,z0:-7.2,z1:6.3},front:0},
 bar:{e:{x0:-5.5,x1:5.5,z0:-7.2,z1:6.3},front:0},
 books:{e:{x0:-4.5,x1:4.5,z0:-6.7,z1:5.8},front:0},
 laundry:{e:{x0:-4.75,x1:4.75,z0:-6.7,z1:5.8},front:0},
 thrift:{e:{x0:-5,x1:5,z0:-7.2,z1:6.3},front:0},
 pharmacy:{e:{x0:-5.25,x1:5.25,z0:-6.95,z1:6.05},front:0},
 police:{e:{x0:-7,x1:7,z0:-6.7,z1:5.8},front:-3},
 workshop:{e:{x0:-6,x1:6,z0:-5.5,z1:5.8},front:-1.9},
 church:{e:{x0:-5,x1:5,z0:-10.7,z1:9.9},front:0},
 barn:{e:{x0:-6,x1:6,z0:-8,z1:8},front:0},
 townhall:{e:{x0:-10.1,x1:8.5,z0:-8.9,z1:10.7},front:0},
 school:{e:{x0:-14.2,x1:14.2,z0:-6.5,z1:9.9},front:-2.5},
 firestation:{e:{x0:-8,x1:10.5,z0:-7,z1:7.8},front:-0.6,gar:{x:-2.9,z:7,w:8.5,side:"z1"}},
 library:{e:{x0:-8,x1:8,z0:-9.12,z1:11.2},front:0},
 cafe:{e:{x0:-4.5,x1:4.5,z0:-6.7,z1:5.8},front:-2.6},
 bakery:{e:{x0:-4,x1:4,z0:-6.7,z1:5.8},front:0},
 bank:{e:{x0:-6,x1:6,z0:-7.7,z1:6.8},front:0},
 postoffice:{e:{x0:-6,x1:9,z0:-6.45,z1:6.4},front:0},
 motel:{e:{x0:-16.4,x1:13.5,z0:-3.6,z1:5.2},front:-12.4},
 clinic:{e:{x0:-7.5,x1:7.5,z0:-6.7,z1:5.8},front:-3.4},
 cinema:{e:{x0:-7.6,x1:7.6,z0:-12.2,z1:13.5},front:0},
 barber:{e:{x0:-3.3,x1:3.3,z0:-5.95,z1:5.05},front:1.9},
 florist:{e:{x0:-3.8,x1:3.8,z0:-5.95,z1:6.2},front:0},
 bandstand:{e:{x0:-3.7,x1:3.7,z0:-3.7,z1:4.6},front:0},
 shed:{e:{x0:-1.7,x1:1.7,z0:-1.4,z1:1.7},front:0},
 wu_deli:{e:{x0:-6.5,x1:6.5,z0:-9.45,z1:8.85},front:1.45},
 wu_pizza:{e:{x0:-5.5,x1:5.5,z0:-8.95,z1:8.35},front:1.45},
 wu_records:{e:{x0:-6,x1:6,z0:-9.45,z1:8.85},front:1.45},
 wu_clothes:{e:{x0:-7,x1:7,z0:-9.45,z1:8.85},front:1.45},
 wu_pawn:{e:{x0:-5.25,x1:5.25,z0:-8.95,z1:8.35},front:1.45},
 wu_noodle:{e:{x0:-5.5,x1:5.5,z0:-8.95,z1:8.35},front:1.45},
 wu_tools:{e:{x0:-6.5,x1:6.5,z0:-9.45,z1:8.85},front:1.45},
 wu_flats:{e:{x0:-7,x1:7,z0:-9.45,z1:8.85},front:-5.45},
 tw_glass:{e:{x0:-11.3,x1:11.3,z0:-11,z1:12.4},front:0},
 tw_deco:{e:{x0:-10.3,x1:10.3,z0:-10,z1:11.4},front:0},
 tw_conc:{e:{x0:-10.8,x1:10.8,z0:-10,z1:11.4},front:0},
 tw_hotel:{e:{x0:-9.3,x1:9.3,z0:-10,z1:11.4},front:0},
 parking_garage:{e:{x0:-15,x1:15,z0:-16,z1:16.3},front:0},
 site_frame:{e:{x0:-9,x1:14.4,z0:-9,z1:9.3},front:0},
 lookout:{e:{x0:-3.1,x1:3.1,z0:-3.3,z1:3.3},front:0},
 hr_walk:{e:{x0:-6.05,x1:6.05,z0:-9.45,z1:9.9},front:-3.75},
 hr_narrow:{e:{x0:-5.05,x1:5.05,z0:-9.45,z1:9.9},front:-2.75},
 hr_sliver:{e:{x0:-4.05,x1:4.05,z0:-8.45,z1:8.9},front:-1.75},
 hr_loft:{e:{x0:-7.05,x1:7.05,z0:-9.95,z1:10.4},front:-4.75},
 hr_apt:{e:{x0:-9.05,x1:9.05,z0:-9.95,z1:10.4},front:0},
 hr_pre:{e:{x0:-10.05,x1:10.05,z0:-9.95,z1:10.4},front:0},
 hr_proj:{e:{x0:-12.05,x1:12.05,z0:-8.95,z1:9.4},front:0},
 hr_conc:{e:{x0:-10.05,x1:10.05,z0:-9.95,z1:10.4},front:0},
 hr_white:{e:{x0:-10.05,x1:10.05,z0:-9.95,z1:10.4},front:0},
 hr_deco:{e:{x0:-11.05,x1:11.05,z0:-10.95,z1:11.4},front:0},
 hr_bronze:{e:{x0:-9.05,x1:9.05,z0:-9.95,z1:10.4},front:0},
 hr_glass:{e:{x0:-11.05,x1:11.05,z0:-10.95,z1:11.4},front:0},
 ship_star:{e:{x0:-42.3,x1:42.2,z0:-7.4,z1:12.2},front:-21},
 quay_crane:{e:{x0:-9.3,x1:9.3,z0:-5.2,z1:5.2},front:0},
 wh_grey:{e:{x0:-13.1,x1:13.1,z0:-9.5,z1:9.5},front:-6.7},
 wh_blue:{e:{x0:-13.1,x1:13.1,z0:-9.5,z1:9.5},front:-6.7},
 wh_red:{e:{x0:-13.1,x1:13.1,z0:-9.5,z1:9.5},front:-6.7},
 light_tower:{e:{x0:-4.6,x1:4.6,z0:-4.6,z1:4.7},front:0},
 cas_corner:{e:{x0:-5,x1:5,z0:-5,z1:5},front:0},
 cas_wall_n:{e:{x0:-27,x1:27,z0:-2.1,z1:2.9},front:0},
 cas_wall_s:{e:{x0:-9.5,x1:9.5,z0:-2.1,z1:1.6},front:0},
 cas_wall_e:{e:{x0:-22,x1:22,z0:-2.1,z1:2.9},front:0},
 cas_gate:{e:{x0:-8.2,x1:8.2,z0:-4.5,z1:7.5},front:0},
 cas_keep:{e:{x0:-10,x1:10,z0:-8.6,z1:8.6},front:0},
 cas_hall:{e:{x0:-11.35,x1:11.35,z0:-5.6,z1:5.6},front:0},
 smithy_m:{e:{x0:-5.4,x1:5.4,z0:-3.7,z1:4.4},front:0},
 church_m:{e:{x0:-5.4,x1:5.4,z0:-10.3,z1:12.7},front:0},
 stable_m:{e:{x0:-8.4,x1:8.4,z0:-4,z1:4.7},front:0},
 barn_m:{e:{x0:-8.8,x1:8.8,z0:-5.5,z1:5.5},front:0},
 windmill_m:{e:{x0:-4.2,x1:4.2,z0:-4.2,z1:5.1},front:0},
 th_cot:{e:{x0:-4.05,x1:4.05,z0:-3.8,z1:3.3},front:1.33},
 th_long:{e:{x0:-5.65,x1:5.65,z0:-3.9,z1:3.4},front:-0.6},
 th_two:{e:{x0:-3.85,x1:3.85,z0:-4.7,z1:4.7},front:1.26},
 th_wide:{e:{x0:-5.05,x1:5.05,z0:-4.5,z1:4.45},front:0},
 th_tall:{e:{x0:-3.25,x1:3.25,z0:-5.1,z1:5.3},front:1.04},
 th_bake:{e:{x0:-4.15,x1:4.15,z0:-4.6,z1:4.55},front:1.37},
 tavern_m:{e:{x0:-6.65,x1:6.65,z0:-5.2,z1:5.25},front:0},
 barracks:{e:{x0:-6.85,x1:6.85,z0:-4,z1:3.5},front:-0.6}
};
// how the back yard is reached: a cedar, grey or painted deck, a roofed one, or a paved terrace
const BK={foursq:{cover:1,dc:'#8c8880'},farm_classic:{cover:1,dc:'#8c8880'},col_center:{cover:1},col_porch:{cover:1,dc:'#9a9288'},tudor:{back:'patio'},medit:{back:'patio'},spanish:{back:'patio'},mid_low:{back:'patio'},mid_butterfly:{back:'patio'},modern_box:{back:'patio'},modern_shed:{dc:'#6a625a'},ranch_long:{back:'patio'},ranch_hip:{back:'patio'},ranch_small:{dc:'#8c8880'},ranch_ell:{dc:'#a87a5a'},split:{back:'patio'},col_brick:{back:'patio'},col_garage:{dc:'#8c8880'},cape:{dc:'#938e84'},cot_story:{back:'patio'},cot_ell:{dc:'#cfcac0'},craft_side:{dc:'#7a5a44'},craft_clip:{dc:'#8c8880'},vic_ell:{dc:'#8c8880'},folk:{dc:'#cfcac0'},fam_side:{dc:'#8c8880'},dutch:{dc:'#8c8880'},farm_gable:{cover:1,dc:'#938e84'},farm_long:{dc:'#8c8880'},log_cabin:{dc:'#7a5a40'}};
for(const k in BK)Object.assign(H[k].h,BK[k]);
const EX=k=>E[k]||{e:{x0:-6,x1:6,z0:-6,z1:7},front:0};
export const PLANS={};
for(const k in H){const q=H[k],x=EX(k);PLANS[k]={spec:{type:'house',h:q.h},e:x.e,front:x.front,gar:x.gar||null,area:[q.t],w:q.w,pals:C[q.p]}}
for(const k in O){const[t,p,w,spec]=O[k],x=EX(k),main=!/row|barn|shed|church/.test(k);PLANS[k]={spec,e:x.e,front:x.front,gar:x.gar||null,area:main?['main',...t]:t,w,pals:C[p]}}
for(const[k,area,p]of[...URBAN_PLANS,...DOCK_PLANS,...CASTLE_PLANS]){const x=EX(k);PLANS[k]={spec:{type:'urban',style:k},e:x.e,front:x.front,gar:null,area,w:10,pals:C[p]}}
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
const rng=s=>()=>((s=Math.imul(s^s>>>15,1|s)+0x6D2B79F5|0),((s^s>>>14)>>>0)/4294967296);
// The same key always gives the same geometry; pal only changes colours. mirror flips it left to right.
export function buildPlan(key,pal,id=key,o={}){const p=PLANS[key];if(!p)throw new Error('unknown plan '+key);
  const b=makeBuilding({...p.spec,id,pal:pal||p.pals[0],rng:rng(hash(key)),no:100+hash(id)%890,...o,...(o.mirror&&p.spec.h?{h:{...p.spec.h,mirror:!p.spec.h.mirror}}:{})});b.plan=key;return b}
