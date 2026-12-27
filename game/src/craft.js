// Crafting (K): everything that can be picked up counts as one or two materials, and a recipe asks for materials.
// Also what people and creatures sometimes leave behind when they fall.
import * as THREE from 'three';
import {pic} from './pics.js';
import './pockets.css';
const V3=THREE.Vector3,R=Math.random,pick=a=>a[R()*a.length|0];
export const MATS={wood:'Wood',cloth:'Cloth',metal:'Metal',paper:'Paper',glass:'Glass',plastic:'Plastic',food:'Food',chem:'Chemicals',fire:'Fire',bone:'Claw and bone',silk:'Silk',feather:'Feathers',essence:'Shadow essence',weed:'Weed'};
const OF={cloth:'socks shirt jeans*2 towel*2 cloth sponge shoes bandage hide*2 rope*3',metal:'cutlery spatula opener pan*3 pot*3 tray*2 can keys coins watch wrench*2 screwdriver*2 pliers*2 nails*2 tuna scrap*2',paper:'letters cards photo notebook*2 folder book*3 paper cereal cash',glass:'glassw jar beer bulb glasses mugs bowls plates',plastic:'pens tape*2 soda',food:'flour*2 milk eggs*2 cheese butter apple lettuce leftovers*2 pie*3 meat*3 fish*2',chem:'pills cleaner*2 soap toothpaste battery*2',fire:'matches lighter*2 candle',wood:'wood*2',bone:'claw*2 antler*3',silk:'silk*2',feather:'feather',essence:'essence',weed:'weed'};
export const WORTH={};for(const m in OF)for(const s of OF[m].split(' ')){const[id,n]=s.split('*');WORTH[id]=[m,+(n||1)];}
// Where to look for each, shown while something is short
const WHERE={wood:'trees, with an axe',cloth:'dressers and wardrobes',metal:'tool chests, kitchen cupboards',paper:'desks, filing cabinets',glass:'kitchen cupboards',plastic:'desks, fridges',food:'fridges, shops, or hunt and fish',chem:'bathrooms, under sinks',fire:'kitchen drawers',feather:'wild turkeys in the woods',bone:'deer antlers, hounds and big creatures',silk:'Weavers',essence:'Shadow Realm creatures',weed:'grows wild at the edge of the woods'};
// Photographs (pics.js): the usual thing for each material, and what each recipe makes, best first
const MPIC={wood:'i_wood',cloth:'i_cloth',metal:'i_scrap',paper:'i_notebook',glass:'i_glassw',plastic:'i_tape',food:'i_apple',chem:'i_cleaner',fire:'i_matches',bone:'i_claw',silk:'i_silk',feather:'i_feather',essence:'i_essence',weed:'i_weed'};
const RPIC={meal:['i_pot'],roast:['i_meat'],bullets:['i_ammo_pistol'],shells:['i_ammo_shotgun'],rifle:['i_ammo_rifle'],arrows:['i_arrows','bow'],arrows2:['i_arrows2','i_feather','bow'],campfire:['s_campfire'],crate:['crate'],growbox:['growbox'],labtable:['labtable'],charm:['i_essence'],tonic:['i_beer']};
const photo=r=>{for(const id of RPIC[r.id]||[r.item?'i_'+r.item:r.gun]){const p=pic(id);if(p)return p;}return null;};
const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};
export const RECIPES=[
  {id:'bandage',n:'Bandage',d:'Press H to put it on when you are hurt',need:{cloth:2},item:'bandage'},
  {id:'meal',n:'Hot meal',d:'Restores your health right now',need:{food:3,fire:1},do:(W,c)=>{W.player.hp=1;c.say('That was good. You feel fine again');W.sfxRaw.play('cloth',{});}},
  {id:'roast',n:'Hunter\'s roast',d:'Blows hurt half as much for two minutes',need:{food:6,fire:1},do:(W,c)=>{W.player.hp=1;W.player.tough=W.t+120;c.say('A proper meal. You feel hard to knock over');W.sfxRaw.play('cloth',{});}},
  {id:'battery',n:'Batteries',d:'For the flashlight',need:{metal:1,chem:2},item:'battery'},
  {id:'bullets',n:'Pistol rounds',d:'24 rounds, fits the magnum and SMG too',need:{metal:2,chem:1},item:'ammo_pistol'},
  {id:'shells',n:'Shotgun shells',d:'8 shells',need:{metal:1,paper:1,chem:1},item:'ammo_shotgun'},
  {id:'rifle',n:'Rifle rounds',d:'Rifles, sniper and machine gun',need:{metal:3,chem:2},item:'ammo_rifle'},
  {id:'arrows',n:'Arrows',d:'8 arrows for the bow',need:{wood:2,metal:1},ammo:['bow',8]},
  {id:'arrows2',n:'Feathered arrows',d:'16 arrows for the bow',need:{wood:2,feather:2},ammo:['bow',16]},
  {id:'grenade',n:'Grenades',d:'Two of them',need:{metal:3,chem:2,fire:1},ammo:['grenade',2],gun:'grenade'},
  {id:'axe',n:'Axe',d:'Chops down trees',need:{wood:2,metal:3},gun:'axe'},
  {id:'crowbar',n:'Crowbar',d:'Quick, and opens most things',need:{metal:4},gun:'crowbar'},
  {id:'hammer',n:'Sledgehammer',d:'Goes through walls',need:{wood:2,metal:6},gun:'hammer'},
  {id:'bow',n:'Bow',d:'Silent, with eight arrows',need:{wood:4,cloth:2},gun:'bow',ammo:['bow',8]},
  {id:'campfire',n:'Campfire',d:'Set down in front of you',need:{wood:3,fire:1},place:'campfire'},
  {id:'crate',n:'Wooden crate',d:'To climb on or hide behind',need:{wood:4},place:'crate'},
  {id:'joint',n:'Joint',d:'Press O for your stash',need:{weed:1,paper:1},item:'joint'},
  {id:'dust',n:'Realm dust',d:'One foot on the other side. Press O for your stash',need:{essence:1,glass:1},item:'dust'},
  {id:'growbox',n:'Grow box',d:'For seeds of your own. Set down in front of you',need:{wood:4},place:'growbox'},
  {id:'labtable',n:'Lab table',d:'Turns Frostcap, Moonpetal and Snowleaf into something else',need:{wood:2,metal:3,glass:2},place:'labtable'},
  {id:'charm',n:'Shadow charm',d:'Creatures ignore you for one minute',need:{essence:2,silk:1},do:(W,c)=>{if(W.creatures)W.creatures.calm=Math.max(W.creatures.calm||0,W.t+60);c.say('The creatures cannot see you for a minute');}},
  {id:'tonic',n:'Bone tonic',d:'Run faster for a minute and a half',need:{bone:2,food:1,essence:1},do:(W,c)=>{W.player.swift=W.t+90;c.say('You feel light on your feet');}}
];
const DROPS={stalker:['cloth','cloth','essence'],wormqueen:['hide','hide','claw','essence'],sandworm:['hide','hide','claw'],zombie:['cloth','cloth','scrap'],walker:['cloth','claw','essence'],hound:['claw','claw','hide'],wraith:['essence','essence','cloth'],lurker:['essence','claw'],weaver:['silk','silk','claw'],warden:['wood','wood','essence'],dragger:['hide','claw'],watcher:['essence','glasses'],brute:['hide','hide','claw'],leviathan:['hide','claw','essence']};
const POCKET=['cash','cash','cash','keys','watch','photo','matches','lighter','bandage','ammo_pistol','glasses','cards','pills','battery','apple','coins'];
export class Craft{
  constructor(W,api){this.W=W;this.api=api;this.on=false;const root=W.ui?.root;if(!root?.nodeType)return;const e=this.el=document.createElement('div');e.className='craft';e.hidden=true;e.innerHTML='<header><h2>Crafting</h2><button type="button">Close</button></header><p></p><div class="stock"></div><div class="cards"></div>';root.append(e);e.querySelector('button').onclick=()=>this.toggle(false);
    e.onclick=x=>{const b=x.target.closest?.('[data-r]');if(b)this.make(RECIPES[+b.dataset.r]);};}
  say(t){this.api.say(t);}
  stock(){const s={};for(const[id,n]of this.W.store.pocket){const w=WORTH[id];if(w)s[w[0]]=(s[w[0]]||0)+w[1]*n;}return s;}
  can(r,s=this.stock()){return Object.entries(r.need).every(([m,n])=>(s[m]||0)>=n);}
  // Small things go first, so that nothing big is wasted on a small need
  spend(m,n){const P=this.W.store,L=[...P.pocket].filter(([id])=>WORTH[id]?.[0]===m).sort((a,b)=>WORTH[a[0]][1]-WORTH[b[0]][1]);while(n>0&&L.length){const i=L.findIndex(l=>WORTH[l[0]][1]>=n),l=n<=1&&i>=0?L[i]:L[0];P.add(l[0],-1);n-=WORTH[l[0]][1];if(--l[1]<=0)L.splice(L.indexOf(l),1);}}
  make(r){const W=this.W;if(!r)return false;if(!this.can(r)){W.sfx.play('ui_tick');return false;}for(const m in r.need)this.spend(m,r.need[m]);W.log.push(['craft',r.id]);W.sfxRaw.play('cloth',{v:1.5});W.sfxRaw.play(r.need.metal?'metal_can':'pickup',{v:.8});
    if(r.item==='bandage'||r.item==='battery'){W.store.add(r.item);this.say(r.n+' made');}else if(r.item)W.store.give(r.item);if(r.ammo)this.api.ammo(...r.ammo);if(r.gun)this.api.gun(r.gun);if(r.ammo||r.gun)this.say(r.n+' made');
    if(r.place){this.toggle(false);const it=W.creative?.items.find(i=>i.id===r.place||new RegExp('^'+r.place+'$','i').test(i.name)||new RegExp(r.place,'i').test(i.id));if(it)W.creative.spawn(it,1);this.say(r.n+' set down');}
    r.do?.(W,this);if(this.on)this.draw(r);return true;}
  // One card: what it makes, and each material as have/need. made: this one has just been made
  card(r,i,ok,s,made){const b=mk('button',made?'made':''),t=mk('span','t'),n=mk('span','need'),p=photo(r),f=mk('span','ph'),lack=Object.keys(r.need).filter(m=>(s[m]||0)<r.need[m]);b.type='button';b.dataset.r=i;b.disabled=!ok;if(p)f.append(p);else b.classList.add('bare');
    for(const m in r.need){const q=mk('em',(s[m]||0)>=r.need[m]?'ok':'',MATS[m]+' ');q.append(mk('b','',`${Math.min(s[m]||0,99)}/${r.need[m]}`));n.append(q);}t.append(mk('strong','',r.n),mk('small','',r.d),n);b.append(f,t);if(lack.length)b.append(mk('small','where',lack.map(m=>`${MATS[m]}: ${WHERE[m]}`).join('. ')));return b;}
  draw(made){const s=this.stock(),have=Object.keys(MATS).filter(m=>s[m]),q=c=>this.el.querySelector(c),p=q('p'),C=q('.cards'),y=C.scrollTop,at=document.activeElement?.dataset?.r;p.hidden=have.length>0;p.textContent=have.length?'':'Your pockets are empty. Search drawers and cupboards, chop trees, and pick up what creatures drop.';
    q('.stock').hidden=!have.length;q('.stock').replaceChildren(...have.map(m=>{const e=mk('div'),i=pic(MPIC[m]);if(i)e.append(i);e.append(mk('b','',s[m]),mk('span','',MATS[m]));return e;}));
    const L=[[],[]];RECIPES.forEach((r,i)=>{const ok=this.can(r,s);L[ok?0:1].push(this.card(r,i,ok,s,r===made));});C.replaceChildren(...L.flatMap((l,i)=>{if(!l.length)return[];const g=mk('div','set');g.append(...l);return[mk('h3','',i?'Not enough for these yet':'You can make'),g];}));
    if(made){C.scrollTop=y;if(at!=null)C.querySelector(`[data-r="${at}"]:enabled`)?.focus({preventScroll:true});}else C.scrollTop=0;}
  toggle(on=!this.on){if(!this.el||on===this.on)return;const ui=this.W.ui;this.on=ui.craftOpen=on;this.el.hidden=!on;ui.releaseAll();ui.root.classList.toggle('in-map',on);this.W.sfxRaw?.play('book_touch');if(on){this.draw();document.exitPointerLock?.();}else ui.lock?.();}
  // ---- what is left behind, sometimes
  drop(ids,p){for(const id of ids)this.W.store.toss(id,p,1.6);this.W.log.push(['drop',...ids]);}
  creature(c){if(R()<.5)this.drop(R()<.3?[pick(DROPS[c.kind]||['essence']),pick(DROPS[c.kind]||['essence'])]:[pick(DROPS[c.kind]||['essence'])],new V3(c.x,c.y+.7,c.z));}
  person(p){if(p.net||p.me||p.fighter||R()>.4)return;this.drop(R()<.25?[pick(POCKET),pick(POCKET)]:[pick(POCKET)],new V3(p.pos.x,p.pos.y+.9,p.pos.z));}
}
