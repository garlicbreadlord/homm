// Drawers, cupboards, fridges and ovens that open, what lies in them, the pocket it goes to, and the flashlight battery.
// Furniture marks its moving fronts (st, sk in furniture.js). An inside is built only while a front is open: a drawer gets a
// bottom and sides, a cupboard swaps its solid body for a hollow one. What is in it follows from the house and the front, so it
// is always the same; what was opened or taken is kept with the lot.
import * as THREE from 'three';
import {F} from './lod.js';
import {GONE} from './prims.js';
import {pic} from './pics.js';
import './pockets.css';
const V3=THREE.Vector3,M4=THREE.Matrix4,PI=Math.PI,H2=PI/2,UP=new V3(0,1,0),AX=new V3(1,0,0),v0=new V3(),v1=new V3(),v2=new V3(),q0=new THREE.Quaternion(),e0=new THREE.Euler(),m0=new M4(),m1=new M4(),m2=new M4();
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t<.5?4*t*t*t:1-(2-2*t)**3/2;
const dice=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);h>>>=0;return()=>{h=Math.imul(h^h>>>15,1|h)+0x6D2B79F5|0;return((h^h>>>14)>>>0)/4294967296;};};
let nth=0;const pick=(r,a)=>a[r()*a.length|0];

// ---- small things. n name, s size, g(r) its pieces [shape, material, colour, w,h,d, x,y,z, extra] with y the underside
const CLOTH=['#3c4c62','#7a3f34','#e4e0d4','#5e6b5a','#8a5a70','#b8a070','#2c2f36','#5c7a84','#a8583c','#d0d4d8'],LAY=[0,0,H2],box=(m,c,w,h,d,x=0,y=0,z=0,o)=>['box',m,c,w,h,d,x,y,z,o],rod=(m,c,dia,l,x,y,z)=>['cyl',m,c,dia,l,dia,x,y+dia/2-l/2,z,{r:LAY}],can=(c,dia,h,lb=2)=>[['cyl','metal_painted',c,dia,h,dia,0,0,0,{lb}],['cyl','metal_brushed','#c8cacb',dia*.96,.004,dia*.96,0,h,0]];
const carton=(c,band,s)=>[box('paper',c,s[0],s[1],s[2],0,0,0,{b:.002}),box('paper',band,s[0]+.001,s[1]*.45,s[2]+.001,0,s[1]*.28,0,{b:.001}),box('paper','#f2ead6',s[0]*.5,.0012,s[2]*.5,0,s[1],0,{b:0,lb:9})];
const I={
 ammo_pistol:{n:'Pistol ammo',s:[.115,.052,.085],snd:'metal',g:()=>carton('#c9b27a','#8a2a22',[.115,.052,.085])},
 ammo_shotgun:{n:'Shotgun shells',s:[.125,.07,.1],snd:'metal',g:()=>[...carton('#b8322a','#e8dcc0',[.095,.07,.1]).map(p=>(p[6]-=.012,p)),['cyl','plastic','#b8281c',.02,.05,.02,.05,.007,.02],['cyl','metal_brushed','#c8a850',.021,.014,.021,.05,0,.02]]},
 ammo_rifle:{n:'Rifle ammo',s:[.14,.042,.085],snd:'metal',g:()=>carton('#4c6a4a','#e0c070',[.14,.042,.085])},
 ammo_revolver:{n:'Revolver ammo',s:[.12,.045,.08],snd:'metal',g:()=>carton('#34507a','#d8d4c8',[.12,.045,.08])},
 battery:{n:'Batteries',s:[.125,.034,.075],snd:'metal',g:()=>[-.018,.018].flatMap(z=>[rod('plastic','#1c1c1e',.033,.07,-.02,0,z),rod('metal_brushed','#c07a3a',.0335,.036,.033,0,z),rod('metal_brushed','#d8d8d4',.012,.006,.054,.01,z)])},
 bandage:{n:'Bandage',s:[.1,.055,.07],snd:'fabric',g:()=>[box('paper','#f4f2ec',.1,.05,.07,0,0,0,{b:.003}),box('paper','#c02a24',.034,.0015,.011,0,.05,0,{b:0}),box('paper','#c02a24',.011,.0015,.034,0,.0502,0,{b:0}),box('paper','#c02a24',.03,.01,.0712,0,.02,0,{b:0})]},
 keys:{n:'Keys',s:[.08,.012,.06],snd:'metal',g:r=>[['cyl','metal_brushed','#b8b8b4',.026,.003,.026,-.022,.002,0],box('metal_brushed','#c8a850',.05,.003,.009,.02,.003,.008,{r:[0,.3,0]}),box('metal_brushed','#a8a8a6',.046,.003,.009,.018,.005,-.01,{r:[0,-.35,0]}),box('plastic',pick(r,CLOTH),.022,.006,.03,-.045,.001,.008)]},
 cash:{n:'Cash',s:[.156,.012,.067],snd:'paper',g:()=>[box('paper','#8a9a78',.156,.009,.066,0,0,0,{b:.001,lb:9}),box('paper','#e8e0c8',.022,.0105,.0675,0,0,0,{b:0})]},
 coins:{n:'Coins',s:[.07,.012,.06],snd:'metal',g:()=>[[0,0,'#c8a850'],[.024,.01,'#c0c2c2'],[-.02,.014,'#b87a48'],[.006,-.022,'#c0c2c2'],[-.012,-.01,'#b87a48']].map(([x,z,c],i)=>['cyl','metal_brushed',c,.021,.0022,.021,x,i*.0018,z])},
 matches:{n:'Matches',s:[.056,.016,.036],snd:'paper',g:()=>[box('paper','#b83228',.054,.014,.035,0,0,0,{b:.001}),box('paper','#e8c868',.036,.0008,.024,0,.014,0,{b:0}),box('paper','#4a3428',.0545,.009,.0355,0,.0025,0,{b:0})]},
 lighter:{n:'Lighter',s:[.08,.014,.026],snd:'plastic',g:r=>[box('plastic',pick(r,['#c83a2a','#2c6aa0','#3a8a4a','#e0b43a']),.06,.012,.024,-.008,0,0,{b:.004}),box('metal_brushed','#c8cacb',.016,.013,.022,.03,0,0)]},
 pens:{n:'Pens',s:[.15,.012,.05],snd:'plastic',g:()=>[['#20407a',-.014],['#a82a22',.002],['#d8a83a',.016]].map(([c,z],i)=>rod(i>1?'wood_grain':'plastic',c,.008,.14,i*.006-.004,0,z))},
 notebook:{n:'Notebook',s:[.15,.014,.21],snd:'paper',g:r=>[box('paper','#ece6d4',.142,.011,.202,.002,.001,0,{b:0}),box('leather',pick(r,CLOTH),.15,.002,.21,0,.012,0,{b:.001}),box('leather','#33302c',.006,.014,.21,-.073,0,0)]},
 letters:{n:'Old letters',s:[.2,.018,.12],snd:'paper',g:()=>[box('paper','#ece4d0',.19,.004,.11,0,0,0,{b:0}),box('paper','#d8c8a8',.18,.004,.11,.006,.004,.004,{b:0,r:[0,.12,0]}),box('paper','#f0ece0',.19,.004,.1,-.003,.008,0,{b:0,r:[0,-.07,0]}),box('fabric','#a83a34',.008,.0135,.112,.02,0,0,{b:0})]},
 folder:{n:'Papers',s:[.31,.02,.24],snd:'paper',g:r=>[box('paper',pick(r,['#d8b878','#c8a868','#a8b8a0','#c89888']),.31,.004,.235,0,0,0,{b:.001}),box('paper','#f2efe6',.28,.008,.215,0,.004,.004,{b:0}),box('paper','#dcbc7c',.31,.003,.225,0,.012,.006,{b:.001,lb:9})]},
 photo:{n:'Photograph',s:[.13,.012,.1],snd:'paper',g:()=>[box('wood_grain','#4a3222',.13,.01,.1),box('paper','#e8e0cc',.108,.001,.078,0,.01,0,{b:0,lb:8+16*3})]},
 cards:{n:'Playing cards',s:[.065,.02,.09],snd:'paper',g:()=>[box('paper','#f0ece0',.063,.018,.088,0,0,0,{b:.002}),box('paper','#a82a2a',.05,.001,.074,0,.018,0,{b:0,lb:9})]},
 watch:{n:'Wristwatch',s:[.12,.014,.036],snd:'metal',g:()=>[box('leather','#4a2e1e',.12,.004,.02,0,0,0,{b:.001}),['cyl','metal_brushed','#d0b060',.036,.009,.036,0,.002,0],['cyl','paper','#f4f0e4',.029,.0015,.029,0,.011,0]]},
 glasses:{n:'Glasses',s:[.135,.03,.05],snd:'plastic',g:()=>[-1,1].flatMap(s=>[box('plastic','#2a2220',.056,.034,.005,s*.034,0,.02,{b:.002}),box('glass','#a8bcc4',.046,.026,.006,s*.034,.004,.02),box('plastic','#2a2220',.004,.006,.045,s*.064,.018,0)])},
 socks:{n:'Socks',s:[.12,.055,.085],snd:'fabric',g:r=>{const c=pick(r,CLOTH);return[['sph','fabric',c,.1,.055,.075,-.008,0,0,{b:.02}],['sph','fabric',c,.07,.05,.07,.032,.003,.004,{b:.02}],box('fabric','#e8e4da',.016,.03,.05,.052,.014,0,{b:.006})];}},
 shirt:{n:'Folded shirt',s:[.24,.038,.29],snd:'fabric',g:r=>{const c=pick(r,CLOTH);return[box('fabric',c,.235,.03,.285,0,0,0,{b:.013}),box('fabric',c,.12,.012,.05,0,.026,-.105,{b:.005}),box('fabric',c,.008,.004,.2,0,.0295,.02,{b:.001}),...[0,1,2].map(i=>['cyl','plastic','#f0ece0',.009,.002,.009,0,.033,-.05+i*.06])];}},
 jeans:{n:'Folded jeans',s:[.24,.05,.3],snd:'fabric',g:()=>[box('fabric','#3c5070',.235,.024,.295,0,0,0,{b:.01}),box('fabric','#44597c',.23,.024,.28,.002,.023,.004,{b:.01}),box('leather','#8a5a34',.05,.0015,.035,.07,.047,-.1,{b:0})]},
 towel:{n:'Towel',s:[.26,.06,.2],snd:'fabric',g:r=>{const c=pick(r,['#e8e4da','#a8c4c8','#d8b0a0','#b8c8a8','#e0d0a8']);return[box('linen',c,.25,.028,.19,0,0,0,{b:.013}),box('linen',c,.25,.028,.185,0,.028,.002,{b:.013})];}},
 shoes:{n:'Shoes',s:[.22,.1,.29],snd:'rubber',g:r=>{const c=pick(r,['#2a2420','#5a3a26','#3a4a5c','#e4e0d8']);return[-1,1].flatMap(s=>[box('rubber','#1e1c1a',.085,.018,.27,s*.052,0,0,{b:.008}),box('leather',c,.08,.05,.26,s*.052,.016,0,{b:.022}),box('leather',c,.076,.075,.11,s*.052,.02,-.075,{b:.022})]);}},
 cutlery:{n:'Cutlery',s:[.2,.012,.09],snd:'metal',g:()=>[-.032,-.004,.022].flatMap((z,i)=>[box('metal_brushed','#d4d6d6',.11,.003,.008,-.04,.001,z,{b:.001}),i===1?box('metal_brushed','#dcdede',.09,.0025,.017,.055,.001,z,{b:.001}):i?['sph','metal_brushed','#d4d6d6',.052,.008,.034,.04,0,z]:box('metal_brushed','#d4d6d6',.06,.003,.022,.045,.001,z,{b:.001})])},
 spatula:{n:'Spatula',s:[.29,.014,.075],snd:'metal',g:()=>[box('wood_grain','#7a5030',.15,.014,.02,-.065,0,0,{b:.005}),box('metal_brushed','#c0c2c2',.1,.003,.012,.05,.004,0),box('metal_brushed','#c8caca',.085,.002,.07,.1,.002,0,{b:.001})]},
 opener:{n:'Tin opener',s:[.17,.02,.05],snd:'metal',g:()=>[box('plastic','#b8322a',.11,.014,.014,-.03,0,-.012,{b:.005}),box('plastic','#b8322a',.11,.014,.014,-.03,0,.012,{b:.005}),['cyl','metal_brushed','#c0c2c2',.036,.012,.036,.045,.002,0]]},
 cloth:{n:'Tea towel',s:[.2,.026,.16],snd:'fabric',g:r=>[box('linen',pick(r,['#e8e4da','#b8554a','#5a7a94','#c8b48a']),.2,.024,.16,0,0,0,{b:.009,lb:4})]},
 can:{n:'Tinned food',s:[.078,.112,.078],snd:'metal',g:r=>can(pick(r,['#b8382e','#e0b43a','#2f6f4a','#d9722b','#2c5a9c']),.076,.108)},
 tuna:{n:'Tuna',s:[.085,.04,.085],snd:'metal',g:()=>can('#2c6a9c',.085,.036)},
 jar:{n:'Jam',s:[.07,.1,.07],snd:'glass',g:r=>[['cyl','plastic',pick(r,['#8a1c24','#c8742a','#5a2440']),.066,.085,.066,0,0,0,{lb:18}],['cyl','metal_painted','#e0b43a',.068,.016,.068,0,.084,0]]},
 cereal:{n:'Cereal',s:[.19,.27,.06],snd:'paper',g:r=>[box('paper',pick(r,['#d9722b','#b8382e','#2c5a9c','#e0b43a']),.19,.27,.058,0,0,0,{b:.002,lb:1})]},
 flour:{n:'Flour',s:[.11,.17,.08],snd:'paper',g:()=>[box('paper','#ece4d0',.11,.165,.078,0,0,0,{b:.008,lb:1})]},
 plates:{n:'Plate',s:[.22,.075,.22],snd:'ceramic',g:()=>[0,1,2,3].map(i=>['cyl','plastic','#eae7de',.215,.012,.215,0,i*.017,0])},
 bowls:{n:'Bowl',s:[.16,.09,.16],snd:'ceramic',g:r=>{const c=pick(r,['#e8e0cc','#7a9aa8','#c4ccd0']);return[0,1].map(i=>['cone','plastic',c,.155,.06,.155,0,i*.025,0,{r:[PI,0,0]}]);}},
 mugs:{n:'Mug',s:[.11,.09,.08],snd:'ceramic',g:r=>{const c=pick(r,['#e8e4da','#b8382e','#2c5a9c','#3a6a5a','#e0b43a']);return[['cyl','plastic',c,.078,.088,.078,-.008,0,0],['cyl','plastic','#3a2a20',.066,.001,.066,-.008,.0875,0],box('plastic',c,.026,.052,.011,.04,.018,0,{b:.005})];}},
 glassw:{n:'Glass',s:[.07,.12,.07],snd:'glass',g:()=>[['cyl','metal_brushed','#cfdde2',.066,.118,.066,0,0,0]]},
 pan:{n:'Frying pan',s:[.4,.06,.25],snd:'metal',g:()=>[['cyl','metal_painted','#232323',.24,.045,.24,-.075,0,0],['cyl','metal_painted','#3a3a3a',.215,.001,.215,-.075,.0452,0],box('plastic','#1a1a1a',.17,.016,.024,.12,.028,0,{b:.006})]},
 pot:{n:'Pot',s:[.28,.15,.22],snd:'metal',g:()=>[['cyl','metal_brushed','#b8babb',.21,.12,.21,0,0,0],['cyl','metal_brushed','#c8cacb',.216,.01,.216,0,.12,0],['sph','plastic','#1c1c1c',.03,.022,.03,0,.128,0],...[-1,1].map(s=>box('plastic','#1c1c1c',.034,.012,.05,s*.12,.09,0,{b:.004}))]},
 tray:{n:'Baking tray',s:[.4,.02,.3],snd:'metal',g:()=>[box('metal_painted','#3a3a3c',.4,.004,.3),...[-1,1].map(s=>box('metal_painted','#444446',.4,.016,.006,0,0,s*.147)),...[-1,1].map(s=>box('metal_painted','#444446',.006,.016,.3,s*.197,0,0))]},
 pie:{n:'Apple pie',s:[.23,.05,.23],snd:'ceramic',g:()=>[['cone','plastic','#c8caca',.23,.035,.23,0,0,0,{r:[PI,0,0]}],['cyl','leather','#c88a42',.205,.012,.205,0,.031,0],...[0,1].map(i=>box('leather','#a86a2c',.16,.003,.014,0,.043,0,{r:[0,.4+i*H2,0]}))]},
 cleaner:{n:'Cleaning spray',s:[.09,.24,.06],snd:'plastic',g:r=>{const c=pick(r,['#3a8ac0','#e0b43a','#5aa04a']);return[box('plastic',c,.08,.16,.05,0,0,0,{b:.014,lb:18}),['cyl','plastic','#f0f0ec',.026,.04,.026,0,.16,0],box('plastic','#d83a2a',.075,.03,.026,.012,.2,0,{b:.006})];}},
 sponge:{n:'Sponge',s:[.1,.032,.065],snd:'fabric',g:()=>[box('fabric','#e8c840',.1,.022,.065,0,0,0,{b:.004}),box('carpet','#3a7a44',.1,.008,.065,0,.022,0,{b:.002})]},
 soap:{n:'Soap',s:[.085,.03,.055],snd:'plastic',g:r=>[box('plastic',pick(r,['#f0e0c8','#b8d8c8','#e8c0c8']),.085,.028,.055,0,0,0,{b:.012})]},
 paper:{n:'Toilet paper',s:[.11,.1,.11],snd:'paper',g:()=>[['cyl','linen','#f4f2ec',.108,.1,.108,0,0,0],['cyl','cardboard','#b89868',.04,.001,.04,0,.1,0]]},
 pills:{n:'Pills',s:[.045,.08,.045],snd:'plastic',g:()=>[['cyl','plastic','#c8702a',.042,.06,.042,0,0,0,{lb:18}],['cyl','plastic','#f0f0ec',.045,.018,.045,0,.06,0]]},
 toothpaste:{n:'Toothpaste',s:[.16,.03,.04],snd:'plastic',g:()=>[box('plastic','#f0f0ec',.12,.022,.036,-.015,0,0,{b:.009}),box('plastic','#c8322a',.12,.0225,.012,-.015,0,0,{b:.004}),rod('plastic','#2c5a9c',.022,.024,.058,0,0)]},
 milk:{n:'Milk',s:[.08,.23,.08],snd:'paper',g:()=>[box('paper','#f2f2ee',.078,.18,.078,0,0,0,{b:.002}),box('paper','#2c6ab0',.0785,.06,.0785,0,.04,0,{b:.001}),['wedge','paper','#f2f2ee',.04,.04,.078,.02,.18,0],['wedge','paper','#f2f2ee',.04,.04,.078,-.02,.18,0,{r:[0,PI,0]}],box('paper','#2c6ab0',.006,.014,.078,0,.215,0)]},
 eggs:{n:'Eggs',s:[.24,.07,.11],snd:'paper',g:()=>[box('cardboard','#c8c0b0',.235,.04,.105,0,0,0,{b:.006}),...Array.from({length:12},(_,i)=>['sph','plastic',i%3?'#e8d0b0':'#f0e4d0',.034,.044,.034,-.095+(i%6)*.038,.026,i<6?-.022:.022])]},
 cheese:{n:'Cheese',s:[.13,.055,.09],snd:'plastic',g:()=>[['wedge','plastic','#e8b440',.12,.05,.08,0,0,0]]},
 butter:{n:'Butter',s:[.12,.04,.065],snd:'paper',g:()=>[box('paper','#e8dca0',.115,.038,.062,0,0,0,{b:.003,lb:1})]},
 soda:{n:'Soda',s:[.066,.122,.066],snd:'metal',g:r=>can(pick(r,['#c0281e','#2c5ab0','#2f8a4a','#e08a2a']),.064,.12,18)},
 beer:{n:'Bottle',s:[.06,.21,.06],snd:'glass',g:()=>[['cyl','plastic','#5a3414',.058,.14,.058,0,0,0,{lb:18}],['cone','plastic','#5a3414',.056,.035,.056,0,.14,0],['cyl','plastic','#5a3414',.026,.05,.026,0,.16,0],['cyl','metal_brushed','#d0b050',.028,.008,.028,0,.206,0]]},
 apple:{n:'Apple',s:[.075,.08,.075],snd:'plastic',g:r=>[['sph','plastic',pick(r,['#b8281c','#8aa83a','#d8a040']),.074,.07,.074,0,0,0],['cyl','wood_grain','#4a3222',.005,.018,.005,0,.062,0]]},
 lettuce:{n:'Lettuce',s:[.15,.12,.14],snd:'foliage',g:()=>[['sph','moss','#8ab850',.14,.11,.13,0,0,0],['sph','moss','#a4c868',.1,.09,.13,.02,.02,.01]]},
 leftovers:{n:'Leftovers',s:[.17,.07,.12],snd:'plastic',g:r=>[box('plastic','#d8dedc',.165,.05,.115,0,0,0,{b:.008}),box('plastic',pick(r,['#3a7ab0','#b83a30','#3a8a5a']),.17,.014,.12,0,.05,0,{b:.005})]},
 wrench:{n:'Wrench',s:[.22,.014,.05],snd:'metal',g:()=>[box('metal_brushed','#b0b4b6',.17,.009,.02,-.015,0,0,{b:.003}),box('metal_brushed','#b0b4b6',.045,.012,.014,.085,0,.015,{b:.003,r:[0,.25,0]}),box('metal_brushed','#b0b4b6',.045,.012,.014,.085,0,-.015,{b:.003,r:[0,.25,0]}),['cyl','metal_brushed','#a0a4a6',.036,.011,.036,-.1,0,0]]},
 screwdriver:{n:'Screwdriver',s:[.22,.03,.032],snd:'metal',g:r=>[rod('plastic',pick(r,['#d8a020','#b8281c','#2c5a9c']),.03,.095,-.06,0,0),rod('metal_brushed','#c0c4c6',.007,.12,.047,.011,0)]},
 pliers:{n:'Pliers',s:[.19,.02,.06],snd:'metal',g:()=>[box('rubber','#b8281c',.115,.014,.014,-.035,0,.016,{b:.006,r:[0,.12,0]}),box('rubber','#b8281c',.115,.014,.014,-.035,0,-.016,{b:.006,r:[0,-.12,0]}),box('metal_brushed','#8a8e90',.06,.012,.024,.05,.001,0,{b:.004})]},
 tape:{n:'Tape',s:[.11,.048,.11],snd:'plastic',g:()=>[['cyl','plastic','#8a8e90',.105,.046,.105,0,0,0],['cyl','cardboard','#b09060',.07,.0005,.07,0,.046,0]]},
 nails:{n:'Box of nails',s:[.09,.04,.07],snd:'metal',g:()=>[box('cardboard','#d8c8a0',.09,.03,.07,0,0,0,{b:.002}),...[0,1,2,3,4].map(i=>rod('metal_brushed','#9a9ea0',.004,.055,(i%2)*.012-.006,.03+(i%2)*.003,-.02+i*.01))]},
 rope:{n:'Rope',s:[.2,.06,.2],snd:'fabric',g:()=>[0,1,2].map(i=>['cyl','linen','#b89a68',.19-i*.006,.018,.19-i*.006,0,i*.018,0,{b:.008}])},
 candle:{n:'Candle',s:[.17,.026,.03],snd:'plastic',g:()=>[rod('plastic','#ece2c8',.022,.15,0,0,0),rod('fabric','#3a3430',.003,.014,.08,.009,0)]},
 bulb:{n:'Light bulb',s:[.07,.07,.12],snd:'glass',g:()=>[['sph','plastic','#f4f0e4',.06,.06,.06,0,0,.015],['cyl','metal_brushed','#c0b078',.028,.032,.028,0,.014,-.035,{r:[H2,0,0]}]]},
 wood:{n:'Wood',s:[.42,.13,.13],snd:'wood',g:()=>[rod('wood_worn','#8a673f',.12,.4,0,0,0),rod('wood_grain','#d8b078',.104,.408,0,.008,0)]},
 scrap:{n:'Scrap metal',s:[.16,.04,.12],snd:'metal',g:()=>[box('metal_brushed','#8a8e90',.15,.006,.08,0,0,0,{b:.001,r:[0,.3,.1]}),box('metal_brushed','#7a6a5a',.1,.012,.03,.01,.012,.02,{b:.001,r:[0,-.5,0]})]},
 claw:{n:'Claw',s:[.15,.03,.05],snd:'wood',g:()=>[rod('plastic','#2a2420',.028,.07,-.035,0,0),rod('plastic','#1c1816',.018,.06,.02,.004,.008,{r:[0,-.35,0]})]},
 hide:{n:'Thick hide',s:[.36,.13,.14],snd:'fabric',g:()=>[rod('fabric','#b08a5e',.118,.17,-.082,0,0),rod('fabric','#a07a50',.126,.17,.08,0,.003),...[-.169,.167].map(x=>rod('fabric','#d9c8a8',.104,.006,x,.007,.001)),...[-.171,.169].map(x=>rod('fabric','#6b4f36',.06,.006,x,.029,.001)),...[-.17,.172-.0005].map(x=>rod('fabric','#d9c8a8',.026,.008,x,.046,.001)),box('fabric','#8f7050',.33,.012,.06,0,0,.062,{b:.004,r:[0,.03,0]}),...[-.075,.085].map(x=>rod('linen','#cdbb94',.132,.012,x,-.003,.002))]},
 meat:{n:'Raw meat',s:[.2,.05,.14],snd:'fabric',g:()=>[['sph','plastic','#8e2f2a',.19,.045,.13,0,0,0],['sph','plastic','#d8c0a8',.2,.03,.05,0,.008,-.045],['cyl','plastic','#eadfcb',.03,.05,.03,.05,.001,.01]]},
 fish:{n:'Fish',s:[.3,.05,.1],snd:'fabric',g:()=>[['sph','plastic','#77804e',.22,.045,.085,-.02,0,0],['sph','plastic','#d6d2b4',.19,.03,.06,-.02,-.001,.012],box('plastic','#5f683e',.06,.012,.085,.115,.016,0,{b:.003}),['sph','plastic','#101010',.012,.012,.012,-.1,.034,.012]]},
 antler:{n:'Antler',s:[.36,.05,.16],snd:'wood',g:()=>[rod('wood_grain','#a08058',.026,.34,0,0,0),rod('wood_grain','#b09468',.018,.13,.04,.006,.05,{}),...[[-.06,.9],[.05,.8],[.13,.7]].map(([x,a])=>box('wood_grain','#b89c70',.12,.014,.016,x,.006,.045,{r:[0,a,0],b:.004}))]},
 feather:{n:'Feathers',s:[.2,.012,.08],snd:'fabric',g:()=>[-.02,.012].map((z,i)=>box('fabric',i?'#4a3626':'#7a5c40',.19,.003,.028,0,i*.004,z,{r:[0,i*.3-.1,0],b:.001}))},
 silk:{n:'Weaver silk',s:[.12,.08,.12],snd:'fabric',g:()=>[['cyl','linen','#e4e2dc',.11,.07,.11,0,0,0,{b:.02}],['cyl','linen','#d4d2cc',.118,.03,.118,0,.02,0]]},
 essence:{n:'Shadow essence',s:[.07,.12,.07],snd:'glass',g:()=>[['sph','plastic','#6a3ad0',.068,.075,.068,0,0,0,{e:2.4}],['cyl','plastic','#2a2230',.026,.034,.026,0,.068,0],['cyl','wood_grain','#6a4a2c',.022,.016,.022,0,.1,0]]},
 weed:{n:'Weed',s:[.09,.06,.07],snd:'foliage',g:()=>[['sph','moss','#7f9a52',.07,.05,.05,0,0,0],['sph','moss','#94a85e',.05,.05,.045,.022,.008,.012],['sph','moss','#6d8a48',.045,.04,.045,-.026,.004,-.01]]},
 shrooms:{n:'Shrooms',s:[.1,.07,.08],snd:'foliage',g:()=>[[-.025,.055,0],[.018,.07,.014],[.03,.045,-.02]].flatMap(([x,h,z])=>[['cyl','plastic','#e4dcc8',.012,h,.012,x,0,z],['sph','leather','#a8703c',.042,.026,.042,x,h-.012,z]])},
 petal:{n:'Moonpetals',s:[.09,.03,.08],snd:'foliage',g:()=>[0,1,2,3].map(i=>['sph','fabric',i%2?'#8a6ae0':'#b4a4f4',.05,.008,.026,Math.sin(i*1.6)*.02,i*.005,Math.cos(i*1.6)*.02,{r:[0,i*1.6,0]}])},
 snowleaf:{n:'Snowleaf',s:[.1,.03,.08],snd:'foliage',g:()=>[0,1,2,3].map(i=>['sph','moss',i%2?'#7d9c86':'#dfe8e0',.055,.006,.03,Math.sin(i*1.7)*.022,i*.005,Math.cos(i*1.7)*.02,{r:[0,i*1.1,0]}])},
 frost:{n:'Frostcap crystals',s:[.08,.05,.07],snd:'glass',g:()=>[0,1,2,3].map(i=>box('plastic',i%2?'#8fd4ff':'#c4ebff',.014,.045-i*.006,.014,Math.sin(i*1.7)*.02,0,Math.cos(i*1.7)*.018,{r:[.3*Math.sin(i),i,.35*Math.cos(i*2)],e:.3,b:.002}))},
 seed_weed:{n:'Weed seeds',s:[.06,.012,.08],snd:'paper',g:()=>[box('paper','#e6dcc2',.055,.006,.078,0,0,0,{b:.001}),box('paper','#5f8a3e',.04,.0065,.04,0,0,.005,{b:0})]},
 seed_shroom:{n:'Shroom spores',s:[.06,.012,.08],snd:'paper',g:()=>[box('paper','#e6dcc2',.055,.006,.078,0,0,0,{b:.001}),box('paper','#a8703c',.04,.0065,.04,0,0,.005,{b:0})]},
 seed_moon:{n:'Moonpetal seeds',s:[.06,.012,.08],snd:'paper',g:()=>[box('paper','#e6dcc2',.055,.006,.078,0,0,0,{b:.001}),box('paper','#8a6ae0',.04,.0065,.04,0,0,.005,{b:0})]},
 seed_snow:{n:'Snowleaf seeds',s:[.06,.012,.08],snd:'paper',g:()=>[box('paper','#e6dcc2',.055,.006,.078,0,0,0,{b:.001}),box('paper','#c4d8cc',.04,.0065,.04,0,0,.005,{b:0})]},
 seed_frost:{n:'Frostcap seeds',s:[.06,.012,.08],snd:'paper',g:()=>[box('paper','#e6dcc2',.055,.006,.078,0,0,0,{b:.001}),box('paper','#6ac0f0',.04,.0065,.04,0,0,.005,{b:0})]},
 joint:{n:'Joint',s:[.09,.012,.012],snd:'paper',g:()=>[rod('paper','#ece6d6',.01,.085,0,0,0)]},
 lsd:{n:'LSD',s:[.04,.006,.04],snd:'paper',g:()=>[box('paper','#f0ece0',.03,.002,.03,0,0,0,{b:0}),box('paper','#a24cff',.018,.0024,.018,0,0,0,{b:0,r:[0,.78,0]})]},
 meth:{n:'Meth',s:[.05,.02,.06],snd:'plastic',g:()=>[box('plastic','#9fd8f8',.044,.012,.05,0,0,0,{b:.004}),box('plastic','#2c6ab0',.044,.013,.005,0,0,-.024,{b:0})]},
 coke:{n:'Coke',s:[.04,.012,.05],snd:'paper',g:()=>[box('paper','#f4f4f0',.036,.008,.048,0,0,0,{b:.002})]},
 dust:{n:'Realm dust',s:[.022,.055,.022],snd:'glass',g:()=>[['cyl','plastic','#7a3ad8',.018,.036,.018,0,0,0,{e:1.4}],['cyl','wood_grain','#a07a4c',.012,.012,.012,0,.036,0]]},
 book:{n:'Book',s:[.14,.03,.2],snd:'paper',g:r=>[box('paper','#ece6d4',.13,.024,.192,.003,.003,0,{b:0}),...[0,.0265].map(y=>box('leather',I.book.c=y?I.book.c:pick(r,CLOTH),.14,.003,.2,0,y,0,{b:.001})),box('leather',I.book.c,.004,.0295,.2,-.069,0,0)]}
};
export const NAME=id=>I[id].n;
// What each piece of furniture holds: likeliest first, a number is its weight. sh: shelves, n: how many things
const AMMO={ammo_pistol:2.2,ammo_shotgun:1.4,ammo_rifle:.9,ammo_revolver:.9},JUNK={battery:2.4,keys:1,coins:1,matches:1.2,lighter:.7,cash:.8,pens:1,cards:.7,candle:.6,letters:.8,...AMMO};
const HOLD={
 dresser:{n:[4,7],w:{socks:6,shirt:4,jeans:2.4,watch:.8,cash:.8,photo:.6,battery:1.2,ammo_pistol:1.3,ammo_shotgun:.6,letters:.6}},
 side:{n:[4,7],w:{...JUNK,glasses:1.6,watch:1.4,pills:1.2,book:1,photo:.8,bandage:1,notebook:.6}},
 desk:{n:[4,7],w:{...JUNK,pens:3,notebook:2.4,letters:2,folder:1.4,photo:.6,glasses:.6,tape:.8}},
 counter:{n:[5,8],w:{cutlery:7,spatula:2.4,opener:1.6,cloth:2.2,matches:1.4,battery:1.6,tape:.6,candle:.7}},
 cupboard:{sh:2,n:[6,10],w:{pan:1.6,pot:2,bowls:1.4,plates:1.4,flour:1.6,cereal:1.6,can:3,jar:1.5,tray:.8}},
 upper:{sh:2,n:[7,12],w:{plates:2.4,bowls:2,mugs:4,glassw:3,can:2,jar:1.4,cereal:1.2,tuna:1}},
 sink:{sh:1,n:[4,7],w:{cleaner:4,sponge:2.4,cloth:1.6,bulb:1,battery:1,pot:.6}},
 vanity:{sh:1,n:[4,7],w:{paper:4,towel:1.6,cleaner:1.4,soap:1.6,bandage:1.8,toothpaste:1}},
 medcab:{sh:3,n:[6,10],w:{pills:5,bandage:3.4,toothpaste:2,soap:1.5,glasses:.5}},
 cabinet:{sh:2,n:[6,9],w:{plates:2.6,bowls:2,glassw:2.4,cards:1,candle:1.2,beer:1.4,cloth:1,photo:.6,ammo_shotgun:.9,battery:.9}},
 tv:{sh:1,n:[3,6],w:{book:2.4,cards:1.6,battery:2,photo:1,candle:.8,letters:.8}},
 wardrobe:{sh:1,n:[4,7],hang:1,w:{shoes:4,shirt:2,towel:1.2,ammo_rifle:1.4,ammo_shotgun:1.4,rope:.4,battery:.6}},
 lockers:{sh:2,n:[2,5],w:{shoes:1.6,book:2.4,shirt:1.4,towel:1,soda:1.2,ammo_pistol:.6,battery:.8,keys:.6}},
 fridge:{sh:3,n:[9,15],w:{milk:2.2,eggs:1.4,cheese:1.4,butter:1.4,soda:3,beer:2.4,apple:2.2,lettuce:1.2,leftovers:2,jar:1.8}},
 freezer:{sh:1,n:[3,6],w:{leftovers:3,butter:1,cereal:0,flour:.6}},
 stove:{sh:2,n:[1,3],w:{tray:2,pie:1.6,pan:1,pot:.8}},
 toolchest:{n:[4,7],w:{wrench:4,screwdriver:4,pliers:3,tape:1.6,nails:2,battery:1.6,rope:.3,ammo_shotgun:.7,ammo_rifle:.7,bulb:.6}},
 filecab:{n:[4,6],w:{folder:6,letters:2,notebook:1.4,keys:.6,battery:.8,ammo_revolver:.7,cash:.4}},
 till:{n:[6,8],w:{cash:5,coins:4,keys:.6,ammo_revolver:.5}}
};
HOLD.island=HOLD.cupboard;HOLD.hutch=HOLD.cabinet;
const WHAT={dresser:'drawer',side:'drawer',desk:'desk drawer',counter:'drawer',sink:'drawer',cupboard:'cupboard',upper:'cupboard',vanity:'bathroom cupboard',medcab:'medicine cabinet',cabinet:'sideboard',hutch:'cupboard',tv:'TV cabinet',wardrobe:'wardrobe',lockers:'locker',fridge:'fridge',freezer:'freezer',stove:'oven',toolchest:'tool drawer',filecab:'file drawer',till:'cash register',island:'cupboard'};
const ALSO={counter:[['cutlery',.8]],fridge:[['bottle_clink',.6]],upper:[['dish_clink',.6]],hutch:[['dish_clink',.6]],cabinet:[['dish_clink',.5]],toolchest:[['metal_can',.4]],wardrobe:[['hangers',.8]],dresser:[['cloth',2]],till:[['bell',.4]]};
const GIVE={ammo_pistol:[['pistol',24],['magnum',7],['smg',30]],ammo_shotgun:[['shotgun',8],['double',6]],ammo_rifle:[['rifle',10],['sniper',5],['lever',8],['assault',30],['lmg',50]],ammo_revolver:['revolver',12]};

export class Storage{
  // o: addAmmo(id,n), say(text)
  constructor(W,o){this.W=W;this.o=o;this.live=[];this.pocket=new Map([['battery',1]]);this.cash=0;this.t=0;this.n=0;this.fresh=new Map();this.hud();}

  // ---- which fronts a building has. Kept with the plan, since every house of a plan has the same ones
  fronts(B){const keep=B.t||B.rec||B;if(keep.fronts)return keep.fronts;const by=new Map();for(let i=0;i<B.ps.length;i++){const p=B.ps[i];if(!p.st)continue;const k=p.grp+'|'+p.st;let a=by.get(k);if(!a)by.set(k,a={k,grp:p.grp,st:p.st,f:-1,parts:[],body:-1});a.parts.push(i);if(p.sk)a.f=i;}
    const out=[];for(const a of by.values()){if(a.f<0)continue;const p=B.ps[a.f],L=a.L=mat(p),V=L.clone().invert();a.mv=p.sk.k;a.hinge=p.sk.h;let best=0; // the solid body right behind the front
      for(const i of B.grp[a.grp]){const q=B.ps[i];if(i===a.f||q.k!=='box'||q.st||q.nocol)continue;v0.set(...q.p).applyMatrix4(V);const s=q.s,vol=s[0]*s[1]*s[2];if(Math.abs(v0.x)<s[0]/2+.01&&Math.abs(v0.y)<s[1]/2+.01&&v0.z<0&&v0.z+s[2]/2>-.12&&vol>best){best=vol;a.body=i;a.bp=v0.toArray();}}
      if(a.body<0)continue;const b=B.ps[a.body].s;a.zf=a.bp[2]+b[2]/2;a.D=b[2]-.03;let kd=p.fk;if(kd==='counter'&&a.mv==='door')kd='cupboard';if(kd==='sink')kd=a.mv==='drawer'?'counter':'sink';if(kd==='fridge'&&a.st==='f1')kd='freezer';if(a.st==='till')kd='till';if(kd==='night')kd='side';a.kd=HOLD[kd]?kd:'side';a.s=p.s;a.i=out.length;out.push(a);}
    return keep.fronts=out;}
  has(B,grp){return this.fronts(B).some(a=>a.grp===grp);}
  // What the lot remembers: {key:{o open, t:{index:1} taken, x emptied}}
  // A thing from the toolbox gets a new site each time it is changed, so its drawers belong to the thing itself
  id(B,a){const T=B.thing;return T?(T.bk||(T.bk='t'+(++nth)))+'|'+a.st:a.k;}
  mem(B,k){const S=B.L?B.L.sv:B.thing||B.rec||B,m=S.box||(S.box={});return k?m[k]||(m[k]={o:0,t:{},x:0}):m;}
  opened(B){return B.sto||(B.sto=new Map());}

  // ---- what lies in it: [{id,x,y,z,yaw}] in the front's own frame, y the underside
  things(B,a){const r=dice((B.thing?'':B.key||'')+this.id(B,a)),H=HOLD[a.kd],[w,h]=a.s,out=[],sum=Object.values(H.w).reduce((x,y)=>x+y,0),draw=()=>{let q=r()*sum;for(const k in H.w)if((q-=H.w[k])<0)return k;return Object.keys(H.w)[0];};const cnt={};let n=H.n[0]+r()*(H.n[1]-H.n[0]+1)|0;
    const row=(y,z0,z1,x0,x1,hm,max)=>{let x=x0,c=0;for(let k=0;k<max*7&&c<max;k++){const id=draw(),I_=I[id];if((cnt[id]||0)>=(H.w[id]>=3?4:H.w[id]>=2?2:1))continue;let[sx,sy,sz]=I_.s,yaw=(r()-.5)*.3;const turn=sx>z1-z0&&sz<=z1-z0?0:sz>z1-z0&&sx<=z1-z0;if(turn){[sx,sz]=[sz,sx];yaw+=H2;}if(sy>hm||sz>z1-z0||x+sx>x1)continue;const gap=r()*.03+.006,sl=Math.max(0,z1-z0-sz);out.push({id,x:x+sx/2,y,z:z1-sz/2-sl*r(),yaw:sz>(z1-z0)*.8?yaw-(yaw>1?yaw-H2:yaw)*.8:yaw,r:r()});x+=sx+gap;c++;cnt[id]=(cnt[id]||0)+1;}return c;};
    if(a.mv==='drawer'){const W=w-.07,D=a.D-.05,y=-h/2+.02,zf=a.zf-.02,hm=Math.max(.05,h*.9),rows=D>.3?2:1,d=D/rows;for(let i=0;i<rows&&n>0;i++)n-=row(y,zf-d*(i+1)+.004,zf-d*i-.004,-W/2,W/2,hm,Math.ceil(n/(rows-i)));}
    else{const S=this.shelves(a),thin=a.D<.15,W=w-(thin?.05:.08),zf=a.zf-(thin?.002:.03),D=a.D-(thin?.004:.06);S.forEach((s,i)=>{const m=Math.ceil(n/(S.length-i)),d=Math.min(D,.34);n-=row(s.y,zf-d,zf,-W/2,W/2,s.h-.01,m);});}
    if(a.kd==='till')out.forEach((o,i)=>{o.yaw=0;});return out;}
  // Heights of the shelves inside a cupboard
  shelves(a){const[,h]=a.s,H=HOLD[a.kd],lo=-h/2+.024,hi=h/2-.02,n=H.sh||1;if(a.kd==='wardrobe')return[{y:lo,h:.32}];if(a.kd==='lockers')return[{y:lo,h:.5},{y:hi-.36,h:.33}];return Array.from({length:n},(_,i)=>({y:lo+(hi-lo)/n*i,h:(hi-lo)/n-.014}));}

  // ---- building an inside. A thing is {h, L place in the front's frame, s}
  piece(u,q,rides,o={}){const[k,m,c,sx,sy,sz,x,y,z,e]=q,L=new M4();if(e?.r)L.makeRotationFromEuler(e0.set(...e.r,'YXZ'));L.setPosition(x,y+sy/2,z);if(o.at)L.premultiply(o.at);const p={k,m,c,s:[sx,sy,sz],in:u.B.isProp?0:1,b:Math.min(.004,sx*.2,sy*.3,sz*.2),...e};if(m==='glass')p.m='metal_brushed';
    const w=m0.multiplyMatrices(u.a.L,L);p.p=[w.elements[12],w.elements[13],w.elements[14]];p.r=u.B.ps[u.a.f].r;const t={h:this.W.prims.one(p),L,s:p.s,rides,p};this.n++;u.list.push(t);return t;}
  open(B,a,now){const W=this.W,m=this.mem(B,this.id(B,a)),U=this.opened(B);let u=U.get(a.k);if(!u){const fe=B.ent(a.f);u={B,a,m,list:[],items:[],t:0,to:1,M0:fe.wm,inv:fe.wm.clone().invert(),M:new M4(),IM:new M4(),orig:a.parts.map(i=>({e:B.ent(i),d:this.raw(B.ent(i))}))};U.set(a.k,u);this.live.push(u);this.fill(u);}
    u.to=1;m.o=1;if(now)u.t=1;this.pose(u);W.prims.fresh=1;return u;}
  raw(e){const h=e.h;return h?h.b.d.slice(h.i*F,h.i*F+16):null;}
  fill(u){const{a,B}=u,[w,h,t]=a.s,body=B.ps[a.body],zf=a.zf,D=a.D,P=(...q)=>this.piece(u,q,1),S=(...q)=>this.piece(u,q,0);
    if(a.mv==='drawer'){const metal=/metal/.test(body.m),bm=metal?'metal_painted':'wood_grain',bc=a.kd==='till'?'#2c2a28':metal?'#8a8e8c':'#c8a878',W=w-.045,H=Math.min(h*.72,h-.03),y=-h/2+.008,z=zf-.004-D/2;
      P('box',bm,bc,W,.01,D,0,y,z,{b:.001});for(const s of[-1,1])P('box',bm,bc,.012,H,D,s*(W/2-.006),y,z,{b:.002});P('box',bm,bc,W,H,.012,0,y,z-D/2+.006,{b:.002});P('box',bm,bc,W,H,.008,0,y,-t/2-.004,{b:.001});
      S('box','plastic','#0e0c0b',w-.012,h-.012,.003,0,-h/2+.006,zf+.0005,{b:0});if(a.kd==='till')for(const x of[-.09,0,.09])P('box','plastic','#3a3836',.004,.03,D-.06,x,y+.01,z,{b:0});
      u.reach=D*.74;}
    else{this.hollow(B,a);const W=w-.03,z=zf-D/2,fr=/fridge|freezer/.test(a.kd),ov=a.kd==='stove',lc=fr?'#f4f6f6':ov?'#26282a':null;
      if(lc){const m='metal_painted';S('box',m,lc,W,h-.02,.004,0,-h/2+.01,zf-D+.004,{b:0});for(const s of[-1,1])S('box',m,lc,.004,h-.02,D,s*(W/2-.001),-h/2+.01,z,{b:0});for(const y of[-h/2+.011,h/2-.016])S('box',m,lc,W,.004,D,0,y,z,{b:0});}
      if(fr)S('box','plastic','#fff6e0',.12,.02,.05,0,h/2-.04,zf-.08,{e:5,b:.004});
      const sh=this.shelves(a);sh.forEach((s,i)=>{if(!i&&!ov)return;const y=s.y-.012;if(fr||ov){for(let k=0;k<7;k++)S('box','metal_brushed','#c8cccc',W-.012,.005,.005,0,y+.005,zf-.03-k*(D-.06)/6,{b:0});for(const x of[-W/2+.02,W/2-.02,0])S('box','metal_brushed','#c8cccc',.006,.005,D-.05,x,y,z,{b:0});}else S('box',body.m,body.c,W,.012,D-.02,0,y,z-.008,{b:.001});});
      if(a.kd==='wardrobe'){S('cyl','metal_brushed','#b8b8b4',.022,W,.022,0,h*.42-W/2,z,{r:LAY});const r=dice(a.k+B.key);for(let i=0,n=4+r()*4|0;i<n;i++){const x=-W/2+.05+i*(W-.1)/n+r()*.02,l=.6+r()*.4,c=pick(r,CLOTH);S('box','fabric',c,.045,l,.4,x,h*.42-.06-l,z,{b:.02,r:[0,(r()-.5)*.14,0]});S('box','fabric',c,.055,.1,.3,x,h*.42-.1,z,{b:.025});S('cyl','metal_brushed','#a8a8a6',.004,.05,.004,x,h*.42-.045,z);}}
      u.reach=0;}
    const list=this.things(B,a);list.forEach((o,i)=>{if(!u.m.t[i]&&!u.m.x)this.lay(u,o,i,a.mv==='drawer'?1:0);});}
  shapeOf(o){const r=dice(o.id+o.r);return I[o.id].g(r);}
  lay(u,o,i,rides){const at=new M4().makeRotationY(o.yaw).setPosition(o.x,o.y,o.z),s=I[o.id].s,it={id:o.id,i,rides,at,inv:at.clone().invert(),s,parts:[]};for(const q of this.shapeOf(o))it.parts.push(this.piece(u,q,rides,{at}));u.items.push(it);}
  // Swaps the solid body of a cupboard for walls around the spaces behind its doors. Seen from outside nothing changes
  hollow(B,a){const X=B.hol||(B.hol=new Map()),k=a.grp+'|'+a.body;let o=X.get(k);if(o){o.n++;return;}const e=B.ent(a.body),b=B.ps[a.body],h=e.h;if(!h)return;o={n:1,e,d:this.raw(e),l:[]};X.set(k,o);h.b.d.set(GONE,h.i*F);this.W.prims.put(h,0,16);
    const L=mat(b),iv=L.clone().invert(),[bw,bh,bd]=b.s,T=.016;let holes=this.fronts(B).filter(c=>c.grp===a.grp&&c.body===a.body&&c.mv!=='drawer').map(c=>{v0.set(0,0,0).applyMatrix4(c.L).applyMatrix4(iv);const f=v0.z>=0?1:-1;return{x0:Math.max(-bw/2+T,v0.x-c.s[0]/2+.01),x1:Math.min(bw/2-T,v0.x+c.s[0]/2-.01),y0:Math.max(-bh/2+T,v0.y-c.s[1]/2+.01),y1:Math.min(bh/2-T,v0.y+c.s[1]/2-.01),f};}).filter(c=>c.x1>c.x0&&c.y1>c.y0);
    const f=holes[0]?.f||1,put=(x0,x1,y0,y1,z0=-bd/2,z1=bd/2)=>{if(x1-x0<.001||y1-y0<.001)return;const l=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],p={...b,k:'box',s:[x1-x0,y1-y0,z1-z0],b:.002,st:undefined};v0.set(...l).applyMatrix4(L);p.p=v0.toArray();const hh=this.W.prims.one(p);m1.makeTranslation(...l).premultiply(L).premultiply(B.xf).scale(v1.set(...p.s));this.W.prims.setMatrix(hh,m1);o.l.push(hh);this.n++;};
    const zb=-f*bd/2,back=[Math.min(zb,zb+f*.02),Math.max(zb,zb+f*.02)];put(-bw/2,bw/2,-bh/2,bh/2,...back);const z0=f>0?-bd/2+.02:-bd/2,z1=f>0?bd/2:bd/2-.02;
    const rows=[];holes.sort((p,q)=>p.y0-q.y0||p.x0-q.x0);for(const c of holes){const R=rows.find(R=>Math.abs(R.y0-c.y0)<.02);if(R){R.c.push(c);R.y1=Math.max(R.y1,c.y1);}else rows.push({y0:c.y0,y1:c.y1,c:[c]});}
    let y=-bh/2;for(const R of rows){put(-bw/2,bw/2,y,R.y0,z0,z1);let x=-bw/2;R.c.sort((p,q)=>p.x0-q.x0);for(const c of R.c){put(x,c.x0,R.y0,R.y1,z0,z1);x=c.x1;}put(x,bw/2,R.y0,R.y1,z0,z1);y=R.y1;}put(-bw/2,bw/2,y,bh/2,z0,z1);}
  solidAgain(B,a){const k=a.grp+'|'+a.body,o=B.hol?.get(k);if(!o||--o.n>0)return;B.hol.delete(k);for(const h of o.l){this.W.prims.remove(h);this.n--;}const h=o.e.h;if(h&&!o.e.gone_){h.b.d.set(o.d,h.i*F);this.W.prims.put(h,0,16);}}
  // Where everything is at the moment
  pose(u){const{a}=u,[w,h,t]=a.s,k=u.k=ease(clamp(u.t)),T=m1.identity();if(a.mv==='drawer')T.makeTranslation(0,0,u.reach*k);else if(a.mv==='flap'){T.makeTranslation(0,-h/2,-t/2).multiply(m2.makeRotationX(k*1.5)).multiply(m2.makeTranslation(0,h/2,t/2));}
    else{const x=a.hinge*w/2,s=a.hinge>0?1:-1;T.makeTranslation(x,0,t/2).multiply(m2.makeRotationY(s*k*1.85)).multiply(m2.makeTranslation(-x,0,-t/2));}
    u.M.multiplyMatrices(u.M0,T);u.IM.copy(u.M).invert();const pr=this.W.prims,D=m2.multiplyMatrices(u.M,u.inv).clone();
    for(const o of u.orig){const hh=o.e.h;if(!hh||o.e.dead)continue;pr.setMatrix(hh,m1.multiplyMatrices(D,o.e.wm).scale(v0.set(...o.e.p.s)));}
    for(const q of u.list){if(!q.rides&&q.set)continue;q.set=1;pr.setMatrix(q.h,m1.multiplyMatrices(q.rides?u.M:u.M0,q.L).scale(v0.set(...q.s)));}}
  // Puts a front back as it was built and removes its inside
  shut(u){for(const o of u.orig){const h=o.e.h;if(h&&o.d&&!o.gone){h.b.d.set(o.d,h.i*F);this.W.prims.put(h,0,16);}}for(const q of u.list){this.W.prims.remove(q.h);this.n--;}u.list.length=u.items.length=0;if(u.a.mv!=='drawer')this.solidAgain(u.B,u.a);u.B.sto?.delete(u.a.k);const i=this.live.indexOf(u);if(i>=0)this.live.splice(i,1);this.W.prims.fresh=1;}

  // ---- every frame
  update(dt){const W=this.W;for(let i=this.live.length-1;i>=0;i--){const u=this.live[i],B=u.B;if(B.out||!B.isProp&&B.inner!==2){this.shut(u);if(!B.sto?.size)B.look=0;continue;}
      const go=u.to?1:0;if(u.t===go)continue;const sp=u.a.mv==='drawer'?2.1:1.7;u.t=u.t<go?Math.min(1,u.t+dt*sp):Math.max(0,u.t-dt*sp*1.15);this.pose(u);if(!u.to&&u.t===0){this.sound(u,0);this.shut(u);}else if(u.t===1)W.prims.fresh=1;}
    if((this.t-=dt)<0){this.t=.3;for(const B of W.near||[]){if(!B.isProp&&B.inner!==2||B.isProp&&!B.ps.length){B.look=0;continue;}if(B.look)continue;B.look=1;const S=B.L?B.L.sv.box:(B.thing||B.rec)?.box;if(!S)continue;for(const a of this.fronts(B))if(S[this.id(B,a)]?.o&&!this.dead(B,a))this.open(B,a,1);}}
    this.gauge(dt);}
  dead(B,a){return B.isDead(a.f)||B.isDead(a.body);}
  sound(u,on){const W=this.W,a=u.a,c=v0.setFromMatrixPosition(u.M0),p=[c.x,c.y,c.z],S=W.sfxRaw,play=(n,o)=>S.play(n,{p,...o}),metal=/metal/.test(u.B.ps[a.f].m);W.log.push(['storage',on?'open':'close',a.kd]);
    if(/fridge|freezer/.test(a.kd))play(on?'fridge_open':'fridge_close');else if(a.kd==='filecab')play(on?'file_cabinet':'drawer_close');else if(a.kd==='till')play(on?'register':'drawer_close');else if(a.kd==='wardrobe')play(on?'wardrobe_open':'door_latch');else if(a.mv==='drawer'){play(on?'drawer_open':'drawer_close',{rate:metal?1.25:1});if(metal)S.touch('metal',{p,v:.7});}
    else if(a.kd==='stove'||a.kd==='lockers')play(on?'door_metal_close':'door_metal_close',{v:.35,rate:1.5});else{if(on)play('door_latch',{v:.5,rate:1.4});else S.touch(u.B.ps[a.f].snd||'wood',{p,v:1.1});}
    if(on&&!u.m.x)for(const[n,v]of ALSO[a.kd]||[])W.delay.push([.28,()=>play(n,{v:v*.8})]);}
  // The register itself works its cash drawer
  till(u){if(u.t!=='register'||!u.grp||!u.B)return false;const a=this.fronts(u.B).find(a=>a.grp===u.grp&&a.kd==='till');if(!a||this.dead(u.B,a))return false;this.toggle(u.B,a);return true;}
  toggle(B,a){const u=B.sto?.get(a.k);if(u&&u.to){u.to=0;u.m.o=0;if(u.a.mv==='drawer')this.W.sfxRaw.play('drawer_open',{p:v0.setFromMatrixPosition(u.M0).toArray(),v:.5,rate:1.15});return;}this.sound(this.open(B,a),1);}

  // ---- what the player looks at: a thing in an open drawer, or a front. h: what the look ray hits anyway
  find(o,d,h){const lim=Math.min(2.3,h?h.t:2.3);let b=null;
    for(const u of this.live){if(u.t<.6||!u.to)continue;v0.setFromMatrixPosition(u.M0);if(v0.distanceToSquared(o)>9)continue;const own=h?.e?.B===u.B&&h.e.p?.grp===u.a.grp;for(const it of u.items){const R=m1.copy(it.rides?u.IM:u.inv).premultiply(it.inv),t=hit(R,o,d,it.s,.014,1);if(t!=null&&t<lim+(own?.7:.04)&&(!b||t<b.t))b={t,label:'Take '+NAME(it.id).toLowerCase(),act:()=>this.take(u,it),item:1};}}
    if(b)return b;
    for(const B of this.W.near||[]){if(!B.isProp&&B.inner!==2)continue;const q=B.local(o);for(const a of this.fronts(B)){const e=a.L.elements,x=e[12]-q[0],y=e[13]-q[1],z=e[14]-q[2];if(x*x+y*y+z*z>7||this.dead(B,a))continue;const u=B.sto?.get(a.k),own=h?.e?.B===B&&h.e.p?.grp===a.grp;let R;if(u)R=m1.copy(u.IM);else R=m1.copy(a.V||(a.V=a.L.clone().invert())).multiply(m2.copy(B.xf).invert());
        let t=hit(R,o,d,a.s,.02);if(u&&u.to){const D=a.D,s=a.mv==='drawer'?[a.s[0],a.s[1],D]:null,c=s?hit(m1.premultiply(m2.makeTranslation(0,0,D/2)),o,d,s,.01):hit(m1.copy(u.inv).premultiply(m2.makeTranslation(0,0,D/2)),o,d,[a.s[0],a.s[1],D],0);if(c!=null&&(t==null||c<t))t=c;}
        if(t!=null&&t<lim+(own?.3:.03)&&(!b||t<b.t))b={t,label:(u&&u.to?'Close ':'Open ')+(WHAT[a.kd]||'drawer'),act:()=>this.toggle(B,a),a,B};}}
    if(!b&&h?.e?.t==='piece'&&h.e.p.grp&&h.t<2.3){ // on the edge or the frame between two fronts: the nearest one is meant
      const B=h.e.B;let bd=.22;if(B.isProp||B.inner===2)for(const a of this.fronts(B)){if(a.grp!==h.e.p.grp||this.dead(B,a))continue;const R=m1.copy(a.V||(a.V=a.L.clone().invert())).multiply(m2.copy(B.xf).invert());if(v1.copy(o).applyMatrix4(R).z<.1)continue;v1.copy(h.p).applyMatrix4(R);const D=Math.hypot(Math.max(0,Math.abs(v1.x)-a.s[0]/2),Math.max(0,Math.abs(v1.y)-a.s[1]/2),Math.max(0,Math.abs(v1.z)-.05));if(D<bd){bd=D;const u=B.sto?.get(a.k);b={t:h.t,label:(u&&u.to?'Close ':'Open ')+(WHAT[a.kd]||'drawer'),act:()=>this.toggle(B,a),a,B};}}}
    return b;}
  // Furniture from the toolbox that was set loose and has come to rest: it is stood still again and opened
  still(h){const T=h.e.thing,W=this.W;if(!T?.ps||h.t>2.3)return null;const p=T.ps.find(p=>p.sk);if(!p)return null;const v=h.e.body?.linvel();if(!v||Math.abs(v.x)+Math.abs(v.y)+Math.abs(v.z)>.4)return null;return{label:'Open '+(WHAT[p.fk]||'drawer'),act:()=>{const o=W.cam.getWorldPosition(new V3()),d=W.cam.getWorldDirection(new V3());W.creative.free(T,0);if(!T.B)return;if(!W.near.includes(T.B))W.near.push(T.B);const F_=this.fronts(T.B),r=this.find(o,d,W.phys.ray(o,d,2.6,null));if(r?.B===T.B)r.act();else if(F_[0])this.toggle(T.B,F_[0]);}};}
  loose(e){return{label:'Take '+NAME(e.item).toLowerCase(),act:()=>{const D=this.W.des,i=D.live.indexOf(e);if(i>=0)D.drop(i);this.give(e.item,e.p0);}};}
  take(u,it){const i=u.items.indexOf(it);if(i<0)return;u.items.splice(i,1);u.m.t[it.i]=1;const c=v0.setFromMatrixPosition(it.parts[0].h?m1.multiplyMatrices(it.rides?u.M:u.M0,it.at):u.M).toArray();for(const q of it.parts){this.W.prims.remove(q.h);this.n--;u.list.splice(u.list.indexOf(q),1);}this.W.prims.fresh=1;this.give(it.id,c);}
  give(id,p){const W=this.W,S=W.sfxRaw,x=I[id];W.log.push(['take',id]);S.play('cloth',{p,v:2.2});S.play('pickup',{p});S.touch(x.snd||'plastic',{p,v:1,size:Math.max(...x.s)});
    const g=GIVE[id];let say='';if(g){const L=Array.isArray(g[0])?g:[g];for(const[k,c]of L)this.o.addAmmo(k,c);say=`${x.n} +${L[0][1]}`;this.got(id,L[0][1]);}
    else if(id==='battery'){this.add(id);say='Batteries';if(W.bat<.6)this.reload(1),say='Fresh batteries in the flashlight';}
    else if(id==='bandage'){this.add(id);say='Bandage. Press H to put it on';}
    else if(id==='cash'||id==='coins'){const n=id==='cash'?[5,10,12,20,25,40][Math.random()*6|0]:1;this.cash+=n;say=`$${n}`;this.got('cash',n);}
    else{this.add(id);say=x.n;}
    this.o.say(say);this.list(4);}
  add(id,n=1){if(n>0)this.got(id,n);const c=(this.pocket.get(id)||0)+n;c>0?this.pocket.set(id,c):this.pocket.delete(id);}

  // ---- breaking: the front is put back, and what was inside falls out
  broke(e){const B=e.B,g=e.p.grp;if(!g||!B.ps.some)return;const F_=this.fronts(B);if(!F_.length)return;for(const a of F_){if(a.grp!==g)continue;const id=this.id(B,a),m=this.mem(B)[id];if(m?.x)continue;const M=this.mem(B,id),u=B.sto?.get(a.k),k=u?.k||0;const rest=this.things(B,a).filter((o,i)=>!M.t[i]);
      const at=u?u.M.clone():m1.multiplyMatrices(B.xf,a.L).clone();if(u)this.shut(u);if(this.quiet){M.o=0;continue;}M.x=1;M.o=0;this.spill(rest,at,k,a);}}
  spill(rest,at,k,a){const W=this.W,D=W.des;if(W.t-(this.st||0)>1){this.st=W.t;this.sn=0;}for(const o of rest){if((this.sn=(this.sn||0)+1)>14||D.live.length>D.max*.8)return;const s=I[o.id].s,L=new M4().makeRotationY(o.yaw).setPosition(o.x*.8,o.y+s[1]/2,.05+(o.z-a.zf)*.3+Math.random()*.1),w=at.clone().multiply(L),pos=new V3(),q=new THREE.Quaternion();w.decompose(pos,q,v2);
      const parts=this.shapeOf(o).map(([kk,m,c,sx,sy,sz,x,y,z,e])=>{const O=new M4();if(e?.r)O.makeRotationFromEuler(e0.set(...e.r,'YXZ'));O.setPosition(x,y+sy/2-s[1]/2,z);const p={k:kk,m:m==='glass'?'metal_brushed':m,c,s:[sx,sy,sz],p:[x,y,z],in:1,b:Math.min(.004,sx*.2,sy*.3,sz*.2),...e};return{h:W.prims.one(p),s:p.s,o:O};});
      const mass=Math.max(.08,s[0]*s[1]*s[2]*500),d={t:'debris',p:{snd:I[o.id].snd||'plastic',s,k:'box'},parts,mass,snd:I[o.id].snd||'plastic',age:0,quiet:0,size:Math.max(...s),item:o.id};const f=v0.set(0,0,1).transformDirection(at);d.body=W.phys.dynamic(pos,q,[{k:'box',s:s.map(v=>Math.max(.02,v))}],mass,d,{vel:{x:f.x*(.6+Math.random()),y:.6+Math.random(),z:f.z*(.6+Math.random())},ang:{x:Math.random()*4-2,y:Math.random()*4-2,z:Math.random()*4-2}});D.live.push(d);D.sync(d);}}
  // One thing dropped in the world at p, thrown gently any which way
  toss(id,p,v=1){const a=Math.random()*6.283,at=new M4().makeRotationY(a).setPosition(p.x,p.y,p.z);this.st=-9;this.spill([{id,x:0,y:0,z:0,yaw:a,r:Math.random()}],at,0,{zf:0});const d=this.W.des.live.at(-1);if(d?.item===id&&v!==1)d.body.setLinvel({x:Math.cos(a)*v*.6,y:v,z:Math.sin(a)*v*.6},true);return d;}
  ids(){return Object.keys(I);}
  kind(id){return I[id];}
  reset(){while(this.live.length)this.shut(this.live[0]);for(const L of this.W.stream.lots)L.sv.box=null;for(const B of this.W.buildings){B.look=0;if(B.rec)B.rec.box=null;}}

  // ---- flashlight battery: twelve minutes, dim for the last one and a half
  reload(q){const W=this.W;if(!this.pocket.get('battery'))return false;this.add('battery',-1);W.bat=1;if(!q)this.o.say('New batteries in the flashlight');W.sfxRaw.play('battery_in');W.log.push(['battery']);return true;}
  torch(){const W=this.W;if(!W.torch&&!this.free&&(W.bat??1)<=0&&!this.reload()){W.sfxRaw.play('light_switch');this.o.say('The batteries are empty. Look for more in drawers.');return false;}return true;}
  get free(){const C=this.W.creative;return!!(C===1||C?.on||C?.spec);} // batteries last for ever in creative mode
  light(){const b=this.free?1:this.W.bat??1;if(b>.125)return 1;const k=.22+.78*(b/.125);return b<.04&&Math.sin(this.W.t*23)*Math.sin(this.W.t*7.1)>.55?k*.35:k;}
  gauge(dt){const W=this.W;W.bat??=1;if(this.free)W.bat=Math.max(W.bat,1);else if(W.torch&&!W.drive&&W.play&&!W.paused){W.bat=Math.max(0,W.bat-dt/720);if(W.bat<=0&&!this.reload()){W.torch=false;W.sfxRaw.play('flashlight');this.o.say('The flashlight went out: the batteries are empty.');}}
    const E=this.el;if(!E)return;const on=!!W.torch&&!W.drive,n=Math.ceil(W.bat*5-.02),s=on?n+'|'+(this.pocket.get('battery')||0)+(this.free?'c':''):'';if(s!==this.gs){this.gs=s;E.g.hidden=!on;if(on){E.c.forEach((c,i)=>c.className=i<n?'on':'');E.g.classList.toggle('low',n<=1);E.x.textContent=this.free?'∞':'×'+(this.pocket.get('battery')||0);}}
    if(E.till&&performance.now()>E.till){E.till=0;E.l.classList.remove('on');}}
  hud(){const root=this.W.ui?.root;if(!root?.nodeType)return;const g=document.createElement('div');g.className='batt';g.hidden=true;g.innerHTML='<span><i></i><i></i><i></i><i></i><i></i></span><em></em>';const l=document.createElement('div');l.className='pocket';(this.W.ui.$.hud||root).append(g,l);this.el={g,c:[...g.querySelectorAll('i')],x:g.querySelector('em'),l,till:0,all:0};}
  // What was just taken, for the mark on its tile: id -> [when, how many]
  got(id,n){const t=performance.now(),o=this.fresh.get(id);this.fresh.set(id,[t,n+(o&&t-o[0]<900?o[1]:0)]);}
  // The pocket: everything in it with the I key, or for a moment what was just taken and the newest things
  list(sec){const E=this.el;if(!E)return;const now=performance.now(),open=E.till>now,P=[...this.pocket],MOST=this.pocket.size>12?8:12;if(sec===undefined){if(open&&(E.all||!E.more)){E.till=0;E.l.classList.remove('on');return;}sec=12;E.all=1;}else if(!open)E.all=0;
    for(const[k,o]of this.fresh)if(now-o[0]>1200)this.fresh.delete(k);const F_=this.fresh,ammo=[...F_].filter(([k])=>GIVE[k]).map(([k,o])=>[k,'+'+o[1]]);let L=E.all?P:P.reverse().sort((a,b)=>F_.has(b[0])-F_.has(a[0])).slice(0,MOST-ammo.length);E.more=P.length-L.length;L=[...ammo,...L];
    const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;},head=mk('header'),grid=mk('ul'),c=F_.get('cash')?.[1]||F_.get('coins')?.[1];
    // as many columns as it takes to stay above the battery; only a very full pocket gets the low tiles
    const room=innerHeight-250-62-54,n=L.length,big=innerHeight>950,fit=h=>Math.max(1,room/h|0);let h=big?96:80,cols=Math.max(4,Math.ceil(n/fit(h)));if(cols>(big?6:5)){h=big?80:64;cols=Math.max(big?6:5,Math.ceil(n/fit(h)));}if(cols>9)cols=Math.ceil(n/fit(h=46));if(!E.all)cols=4;
    head.append(mk('b','','Pockets'));if(this.cash||!n)head.append(mk('strong',c?'new':'',this.cash?'$'+this.cash+(c?`  +$${c}`:''):'Empty'));grid.style.setProperty('--n',Math.min(cols,Math.max(n,this.cash?2:1)));grid.style.setProperty('--h',h-6+'px');
    grid.append(...L.map(([k,v])=>{const e=mk('li',F_.has(k)?'new':''),p=pic('i_'+k);if(p)e.append(p);else e.classList.add('bare');e.append(mk('em','',NAME(k)));if(v!==1)e.append(mk('b','',v));return e;}));
    E.l.replaceChildren(head,...(n?[grid]:[]),...(E.more?[mk('small','',`and ${E.more} more: press I`)]:[]));E.l.classList.add('on');E.till=Math.max(E.all&&open?E.till:0,now+sec*1000);}
}
function mat(p){const r=p.r||[0,0,0];return new M4().makeRotationFromEuler(e0.set(r[0],r[1],r[2],'YXZ')).setPosition(...p.p);}
// Distance along the ray (world) to a box of size s around the origin of frame R (world to local); up: the box stands on the origin
function hit(R,o,d,s,pad,up){v1.copy(o).applyMatrix4(R);v2.copy(d).transformDirection(R);if(up)v1.y-=s[1]/2;let a=0,b=9;for(const[k,i]of[['x',0],['y',1],['z',2]]){const h=s[i]/2+pad,p=v1[k],q=v2[k];if(Math.abs(q)<1e-7){if(Math.abs(p)>h)return null;continue;}let t0=(-h-p)/q,t1=(h-p)/q;if(t0>t1)[t0,t1]=[t1,t0];if(t0>a)a=t0;if(t1<b)b=t1;if(a>b)return null;}return a;}
