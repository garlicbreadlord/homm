// HUD, title screen, creative menu and all input (keyboard, mouse, touch). No three.js here.
// Everything the player does leaves through `hooks`; everything shown is set through the methods below.
import { MAPS, MAP_ID, SPEC, WORLD, chooseMap } from './maps/index.js';
import { worldList, makeWorld, renameWorld, deleteWorld, go, waiting } from './worlds.js';
import { BLANK, CONTROLS, LEVELS } from './graphics.js';
import { pic } from './pics.js';
import './style.css';
import './prints.css';

const SAVE = 'homm-town-ui-2';
// The opening screen is a table with instant photos on it. Sheet of pictures: tools/prints.py; the picture of a map comes from the map menu
const file = n => globalThis.__EMBED?.[`models/${n}.webp`] || `models/${n}.webp`, PRINTS = ['free', 'story', 'royale', 'worlds', 'friends', 'player'];
const shot = n => { const i = PRINTS.indexOf(n); return `<i class="im" style="background-image:url(${file('prints')});background-size:300% 200%;background-position:${i % 3 * 50}% ${(i / 3 | 0) * 100}%"></i>`; };
const mapShot = id => `<i class="im" style="background-image:url(${file('map_' + id)})"><s></s></i>`, HERE = MAPS.find(m => m.id === MAP_ID).name;
const MODES = { free: 'Free play', story: 'Story', flat: 'Flat world', royale: 'Battle royale', friends: 'With friends', player: 'Your player' };
const ic = (d, x = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${x}>${d}</svg>`;
const ICON = {
  jump: ic('<path d="M12 20V5M5.500 11.500 12 5l6.500 6.500"/>'),
  crouch: ic('<path d="M12 4v11M5.500 9.500 12 16l6.500-6.500M5 20h14"/>'),
  use: ic('<path d="M8 12V6.500a1.500 1.500 0 0 1 3 0V11m0-5.500a1.500 1.500 0 0 1 3 0V11m0-4a1.500 1.500 0 0 1 3 0v7.500c0 3.500-2 6-5.500 6-2.800 0-4-1.200-5.200-3.300L4.200 13c-.8-1.500 1-2.600 2.100-1.400L8 13.500"/>'),
  fire: ic('<circle cx="12" cy="12" r="6.500"/><path d="M12 2.500v5M12 16.500v5M2.500 12h5M16.500 12h5"/>'),
  aim: ic('<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><circle cx="12" cy="12" r="1.400" fill="currentColor"/>'),
  light: ic('<path d="M3 9.500h9l4-3v11l-4-3H3zM19 12h3M18.500 7l2-1.500M18.500 17l2 1.500"/>'),
  next: ic('<path d="M5 8h12l-3.500-3.500M19 16H7l3.500 3.500"/>'),
  reload: ic('<path d="M19 12a7 7 0 1 1-2.200-5.100M17.500 3v4.500H13"/>'),
  menu: ic('<path d="M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z"/>'),
  left: ic('<path d="M15 5l-7 7 7 7"/>'), right: ic('<path d="M9 5l7 7-7 7"/>'),
  gas: ic('<path d="M8 3.500h7l2 17H7zM9 8h6.300M8.700 12h7M8.300 16h7.900"/>'),
  brake: ic('<rect x="4" y="6" width="16" height="9" rx="1.500"/><path d="M12 15v5M8 9v3M12 9v3M16 9v3"/>'),
  hand: ic('<circle cx="12" cy="12" r="8"/><path d="M12 8v5M12 15.800v.2"/>'),
  exit: ic('<path d="M10 4H5v16h5M9.500 12H20M16 8l4 4-4 4"/>'),
  horn: ic('<path d="M4 10v4h3l7 4V6l-7 4zM17.500 9a4 4 0 0 1 0 6"/>'),
  camera: ic('<path d="M4 7h4l1.500-2h5L16 7h4v12H4z"/><circle cx="12" cy="13" r="3.500"/>'),
  bolt: ic('<path d="M13 2 6 13.500h5L10.500 22 18 10h-5.500z" fill="currentColor" stroke="none"/>'),
  sound: ic('<path d="M4 9.500v5h3.500l5 4v-13l-5 4z" fill="currentColor" stroke="none"/>'),
  close: ic('<path d="M5 5l14 14M19 5 5 19"/>'),
  search: ic('<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5 5"/>'),
};
const TABS = [['weapons', 'Weapons'], ['vehicles', 'Vehicles'], ['props', 'Furniture'], ['street', 'Street'], ['plants', 'Plants'], ['drugs', 'Drugs'], ['build', 'Building'], ['houses', 'Houses'], ['people', 'People'], ['creatures', 'Creatures'], ['world', 'Weather'], ['graphics', 'Graphics'], ['settings', 'Settings']];
const FORMS = { world: 1, graphics: 1, settings: 1 };
// the thing whose picture stands for a drawer of the toolbox; the first in it when there is none of these
const FACE = { weapons: 'shotgun', vehicles: 'pickup', props: 'f_armchair', street: 's_hydrant', plants: 't_oak', drugs: 'd_joint', build: 'b_win_brick', houses: 'h_craft_bung', people: 'p_walk', creatures: 'cr_deer' };
// How the weapons lie in their drawer. What no list and no rule knows comes under More, so nothing new is ever missing
const RACK = [['Hand tools', 'hands hammer axe crowbar flashlight'], ['Blades', 'sword greatsword katana rapier star'], ['Pistols', 'pistol revolver magnum'], ['Long guns and bow', 'rifle lever sniper shotgun double smg assault bow'], ['Heavy and explosive', 'lmg minigun flamer launcher glauncher grenade'], ['Far-out', 'ray plasma rail tesla saber portal gravity blackhole sofa sky'], ['Magic', 'wand'], ['More', '']].map(([n, l]) => [n, l.split(' ')]);
const rackOf = (it, g) => { const i = RACK.findIndex(([, l]) => l.includes(it.id)); if (i >= 0) return i; const a = it.aka || ''; return /sci-fi/.test(a) ? 5 : /magic|spell/.test(a) ? 6 : /blade|sword/.test(a) ? 1 : g?.melee ? 0 : 7; };
// One plain line on each
const ABOUT = { hands: 'Nothing held. Click to punch, hold for a heavy one', hammer: 'Slow and heavy. Brings walls down', axe: 'Fells trees and splits doors', crowbar: 'Quick in one hand', flashlight: 'Metal, so it also hits', pistol: 'Light and easy to keep on target', revolver: 'Six rounds that hit hard', magnum: 'A big pistol with a big kick', rifle: 'One careful shot at a time', lever: 'Eight rounds, worked by the lever', sniper: 'Looks through a scope. The bullet takes time to arrive and drops', shotgun: 'A wide spread, best up close', double: 'Two barrels and then a reload', smg: 'Small and very fast', assault: 'Steady at any distance', bow: 'Hold to draw, let go to shoot', lmg: 'A long belt and a slow reload', minigun: 'The barrels have to spin up first', flamer: 'A stream of burning fuel. Sets things alight', launcher: 'One rocket, one large hole', glauncher: 'Lobs shells that go off where they land', grenade: 'Goes off a few seconds after the throw',
  ray: 'Turns whatever it finishes off into glowing dust', plasma: 'Fast glowing bolts', rail: 'Hold to charge. Goes through everything until it meets the ground', tesla: 'Lightning that jumps from one to the next', saber: 'Cuts clean through things. R changes its color', portal: 'Left and right click make two doorways that lead to each other', gravity: 'Hold to lift something and carry it. Let go to throw it', blackhole: 'Pulls in everything around it', sofa: 'Fires real furniture', sky: 'Marks a place. Two seconds later a beam comes down', star: 'Thrown, and they stay where they hit', wand: 'Ten spells. R goes to the next one', sword: 'A straight knight\u2019s blade', greatsword: 'Two hands, slow, very heavy', katana: 'Fast and sharp', rapier: 'The longest reach for a light blade' };
// Two things lie in a second drawer as well
const ALSO = { growbox: 'drugs', labtable: 'drugs' }, lies = (i, t) => i.tab === t || ALSO[i.id] === t;
const KIND = { vehicles: 'Put it down outdoors, then press F to get in', props: 'Furniture and things for the house', street: 'For the street or the yard', plants: 'Grows where you put it', build: 'A piece to build with', houses: 'A whole building to walk into', people: 'Somebody for the town', creatures: 'It lives, and it may not like you' };
const about = it => ABOUT[it.id] || (it.drug ? it.d + '. Click to take it' : '') || (it.tab === 'people' ? it.person === 'still' ? 'Stays where you put them' : 'Walks about the town' : /^cr_(deer|doe|rabbit|turkey|boar|horse)/.test(it.id) ? 'An animal of the woods and fields' : it.snap ? 'Snaps to the pieces beside it' : KIND[it.tab] || '');
// How far those reach that do not fire a common bullet (see flame() in shots.js and the rays in bonkers.js), in metres
const FAR = { flamer: 11, tesla: 26, gravity: 34, portal: 160, ray: 260, rail: 420, sky: 420 };
const num = v => v.toLocaleString('en-US');
/** What is true of a weapon, from its row in GUNS and what is left in it: [[what, how much]] */
function facts(id, g, am) {
  if (!g) return []; const o = [], a = am || { c: g.mag, s: g.spare }, most = g.hold || g.shot === 'arrow';
  if (g.dmg) o.push(['Damage', g.pel ? `${g.pel} \u00d7 ${g.dmg}` : (most ? 'up to ' : '') + num(g.dmg)]); else if (g.proj || g.shot === 'shell' || id === 'sky') o.push(['Damage', 'Explosion']);
  if (g.melee) return [...o, ['Reach', `${g.melee} m`]];
  if (g.free) o.push(['Rounds', 'Needs none']); else o.push(['Rounds', g.mag > 1 ? `${num(a.c)} of ${num(g.mag)}` : num(a.c)], ['Spare', num(a.s)], ['Reload', `${g.re} s`]);
  if (!g.hold && !g.free && g.mag > 1) o.push(['Rate', `${num(g.rpm)} a minute`]); if (g.auto) o.push(['Trigger', 'Keeps firing']);
  if (g.shot && g.shot !== 'flame') o.push(['Speed', `${num(g.speed)} m/s`]); else { const far = FAR[id] || (!g.odd && !g.proj && g.far); if (far) o.push(['Range', `${num(far)} m`]); }
  return o;
}
// every key, by what one is doing
const KEYS = [
  ['On foot', [['W A S D', 'Walk'], ['Shift', 'Run'], ['Space', 'Jump, climb, swim up'], ['Space on landing', 'Keep your speed'], ['A or D, and turn', 'Gain speed in the air'], ['Z or Ctrl', 'Crouch'], ['F', 'Use, open, say hello, get in'], ['Left click', 'Use what you hold, punch'], ['Right click', 'Aim'], ['Hold C', 'Zoom, the wheel changes it'], ['R', 'Reload'], ['Q', 'Flashlight'], ['V', 'See yourself']]],
  ['Driving', [['W A S D', 'Drive'], ['Space', 'Handbrake'], ['H', 'Horn'], ['Q', 'Headlights'], ['V', 'Next view'], ['F', 'Get out'], ['Tank', 'Left click cannon, right click gun'], ['Helicopter', 'Space up, Z down']]],
  ['Your things', [['J', 'Notebook'], ['M', 'Town map'], ['I', 'Pockets'], ['K', 'Crafting'], ['O', 'Stash'], ['E or Tab', 'Toolbox'], ['1 to 9', 'Pick a slot']]],
  ['Making things', [['G', 'Creative mode'], ['Space twice', 'Fly, in creative mode'], ['X, U', 'Delete, undo'], ['T', 'Change what you look at'], ['B', 'Spectator mode'], ['/', 'Command line'], ['F3', 'Frame counter'], ['Enter', 'Chat with friends']]]];
const keyList = L => `<dl class="how">${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`, keyPage = () => `<div class="keys">${KEYS.map(([n, L]) => `<section><h3>${n}</h3>${keyList(L)}</section>`).join('')}</div>`;
const TOUCH = [['Left side', 'Drag to move, push far to run'], ['Right side', 'Drag to look'], ['Hand button', 'Use, open, get in'], ['Grid button', 'Item menu'], ['Slots', 'Tap to switch']];
const CODES = { Space: 'jump', KeyC: 'zoom', ControlLeft: 'crouch', ControlRight: 'crouch', ShiftLeft: 'sprint', ShiftRight: 'sprint', KeyF: 'use', KeyQ: 'light', KeyR: 'reload', KeyH: 'horn', KeyV: 'camera', KeyZ: 'crouch' };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class UI {
  constructor(root, hooks = {}) {
    this.root = root; this.h = hooks;
    this.touch = hooks.touch ?? (matchMedia('(pointer: coarse)').matches && navigator.maxTouchPoints > 0);
    this.lookMode = this.touch ? 'touch' : 'lock';   // 'lock' | 'drag' | 'touch'
    this.playing = false; this.menuOpen = false; this.paused = false; this.driving = false;
    this.items = []; this.slots = Array(9).fill(null); this.sel = 0; this.tab = 'weapons';
    this.settings = { quality: 'auto', volume: .8, sens: 1, invert: false, steer: 1, trip: 1, fov: 75, minimap: true, coords: true, bars: true, blood: true, creatures: true, music: true, law: true, fps: false, ...BLANK };
    this.world = { time: 'day', weather: 'clear', fog: 0, slowmo: false, passing: false };
    this.held = new Set(); this.keys = {}; this.move = [0, 0];
    this.load();
    root.classList.add('ui'); root.classList.toggle('is-touch', this.touch);
    root.innerHTML = this.html();
    this.$ = {}; root.querySelectorAll('[data-r]').forEach(e => { this.$[e.dataset.r] = e; });
    this.bindScreens(); this.bindMenu(); this.touch ? this.bindTouch() : this.bindMouse(); this.bindKeys();
    this.drawSlots(); this.syncControls(); this.$.title.hidden = false; root.classList.add('at-title'); this.ready(waiting());
  }

  // ---------- saved state
  load() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE) || '{}');
      for (const k of WORLD ? ['settings'] : ['settings', 'world']) for (const i in this[k]) if (typeof s[k]?.[i] === typeof this[k][i]) this[k][i] = s[k][i];
      if (Array.isArray(s.slots) && !WORLD) this.savedSlots = s.slots.slice(0, 9);
      if (s.seen && typeof s.seen === 'object') this.seen = s.seen;
      if (s.sel >= 0 && s.sel < 9 && !WORLD) this.sel = s.sel | 0;
    } catch { /* storage may be blocked */ }
    this.world.slowmo = false;
  }
  save() {
    try { const was = WORLD && JSON.parse(localStorage.getItem(SAVE) || '{}'); if (was) return localStorage.setItem(SAVE, JSON.stringify({ ...was, settings: this.settings, seen: this.seen })); /* sky and hands belong to the world */ localStorage.setItem(SAVE, JSON.stringify({ settings: this.settings, world: this.world, slots: (this.keep || this.slots).map(i => i && i.id), sel: this.sel, seen: this.seen })); } catch { /* storage may be blocked */ }
  }

  // ---------- markup
  html() {
    const seg = (k, scope, list) => `<div class="seg" role="group">${list.map(([v, n]) => `<button data-set="${scope}.${k}" data-v="${v}">${n}</button>`).join('')}</div>`;
    const range = (k, scope, a, b, st, n) => `<label class="row"><span>${n}</span><input type="range" min="${a}" max="${b}" step="${st}" data-range="${scope}.${k}" aria-label="${n}"><output data-out="${scope}.${k}"></output></label>`;
    const sw = (k, scope, n) => `<label class="row"><span>${n}</span><input type="checkbox" role="switch" data-check="${scope}.${k}"></label>`;
    const tb = (n, cls, label) => `<button class="tb ${cls}" data-b="${n}" aria-label="${label}">${ICON[n]}</button>`;
    return `
<div class="hud" data-r="hud" hidden>
  <div class="hurt" data-r="hurt"></div><div class="from" data-r="from"></div>
  <div class="dot"></div>
  <div class="hit" data-r="hit"><i></i><i></i><i></i><i></i></div>
  <button class="prompt" data-r="prompt" hidden><kbd data-r="pkey"></kbd><span data-r="plabel"></span></button>
  <div class="belt" data-r="belt"><div class="inhand" data-r="inhand"></div>
    <div class="bar"><i><b data-r="bat"></b></i>${ICON.bolt}</div>
    <div class="slots" data-r="slots"></div>
    <div class="bar loud"><i><b data-r="noise"></b></i>${ICON.sound}</div>
  </div>
  <div class="ammo" data-r="ammo" hidden></div>
  <div class="cmode" data-r="cmode" hidden></div><div class="chold" data-r="chold" hidden></div><div class="chold tip" data-r="tip" hidden></div>
  <div class="goal" data-r="goal" hidden><b data-r="gtext"></b><span data-r="ghint"></span></div>
  <div class="dash" data-r="dash" hidden><div class="spd"><b data-r="spd">0</b><span>mph</span></div><div class="rev"><b data-r="rev"></b></div><div class="gear" data-r="gear">P</div></div>
</div>
<div class="toasts" data-r="toasts" role="status"></div>
${this.touch ? `<div class="touch" data-r="touch" hidden>
  <div class="pad" data-r="pad"></div>
  <div class="stick" data-r="stick"><i data-r="nub"></i></div>
  ${tb('menu', 'menu', 'Item menu')}
  <div class="walk">${tb('light', 'light', 'Flashlight')}${tb('reload', 'reload', 'Reload')}${tb('next', 'next', 'Next item')}
    ${tb('fire', 'fire', 'Use tool or place')}${tb('aim', 'aim', 'Aim')}${tb('jump', 'jump', 'Jump')}${tb('crouch', 'crouch', 'Crouch')}${tb('use', 'use', 'Use')}</div>
  <div class="car">${tb('left', 'left', 'Steer left')}${tb('right', 'right', 'Steer right')}${tb('gas', 'gas', 'Gas')}${tb('brake', 'brake', 'Brake or reverse')}
    ${tb('hand', 'hand', 'Handbrake')}${tb('horn', 'horn', 'Horn')}${tb('camera', 'camera', 'Change view')}${tb('light', 'clight', 'Headlights')}${tb('exit', 'exit', 'Get out')}</div>
</div>` : ''}
<div class="menu" data-r="menu" role="dialog" aria-label="Item menu" hidden>
  <div class="card">
    <nav role="tablist" aria-orientation="vertical">${TABS.map(([k, n]) => `<button role="tab" data-tab="${k}">${FORMS[k] ? '' : '<span class="ico"></span>'}<b>${n}</b>${FORMS[k] ? '' : '<small></small>'}</button>`).join('')}</nav>
    <header><label class="find">${ICON.search}<input data-r="q" type="search" placeholder="Search everything" aria-label="Search items" autocomplete="off" spellcheck="false"></label>
      <button class="x" data-r="mclose" aria-label="Close menu">${ICON.close}</button></header>
    <div class="body" data-r="mbody">
      <section data-r="pick"><div class="grid" data-r="grid"></div></section>
      <section data-p="world" class="form" hidden>
        <h3>Time</h3>${seg('time', 'world', [['day', 'Day'], ['morning', 'Morning'], ['dusk', 'Dusk'], ['night', 'Night'], ['dawn', 'Dawn']])}
        <h3>Weather</h3>${seg('weather', 'world', [['clear', 'Clear'], ['rain', 'Rain'], ['snow', 'Snow']])}
        ${range('fog', 'world', 0, 1, .05, 'Fog')}${sw('passing', 'world', 'Time passes, day and night')}${sw('slowmo', 'world', 'Slow motion')}
        <div class="row"><span>Broken walls, doors and glass</span><button class="btn" data-r="repair">Repair town</button></div></section>
      <section data-p="graphics" class="form" hidden>
        <h3>Picture quality</h3>${seg('quality', 'settings', LEVELS)}<p class="gpu" data-r="card"></p>
        ${this.touch ? '' : `<h3>Your own mix. Picking a quality above sets all of these.</h3>
        <div class="row pick"><span>${CONTROLS[0][1]}</span>${seg(CONTROLS[0][0], 'settings', CONTROLS[0][2])}</div>${range('gScale', 'settings', .35, 1.25, .05, 'Picture sharpness')}
        ${CONTROLS.slice(1).map(([k, n, l]) => `<div class="row pick"><span>${n}</span>${seg(k, 'settings', l)}</div>`).join('')}
        <div class="row"><span>See which part slows this computer down</span><button class="btn" data-r="costs">Test it</button></div>`}</section>
      <section data-p="settings" class="form" hidden>
                ${range('volume', 'settings', 0, 1, .05, 'Sound volume')}${range('sens', 'settings', .2, 3, .1, 'Look speed')}${range('steer', 'settings', .5, 2, .1, 'Car steering speed')}${range('fov', 'settings', 60, 100, 1, 'Field of view')}${range('trip', 'settings', 0, 1, .05, 'Picture effects of drugs')}
        ${sw('invert', 'settings', 'Flip up and down look')}${sw('minimap', 'settings', 'Small map in the corner')}${sw('coords', 'settings', 'Coordinates')}${sw('bars', 'settings', 'Health bars')}${sw('blood', 'settings', 'Blood')}${sw('creatures', 'settings', 'Creatures')}${sw('music', 'settings', 'Music')}${sw('law', 'settings', 'Officer Hale comes when people get hurt')}${this.touch ? '' : sw('fps', 'settings', 'Frame counter (F3)')}</section>
    </div>
    <aside data-r="side"></aside>
    <footer><div class="slots big" data-r="mslots"></div>
      <div class="picked"><span data-r="pname"></span><button class="btn main" data-r="place" hidden>Take it out</button></div></footer>
  </div>
</div>
<div class="title table" data-r="title" hidden>
  <div class="scene"><h1>HŌMM TOWN</h1><p class="say1" data-r="tsay">Pick a picture to start</p>
    <button class="print play p-free" data-r="play">${shot('free')}<b>Free play</b></button>
    <button class="print p-story" data-pg="story">${shot('story')}<b>Story</b></button>
    <button class="print p-royale" data-r="royale">${shot('royale')}<b>Battle royale</b></button>
    <button class="print p-worlds" data-pg="worlds">${shot('worlds')}<b>My worlds</b></button>
    ${this.h.friends ? `<button class="print p-friends" data-pg="friends">${shot('friends')}<b>With friends</b></button>` : ''}
    <button class="print p-player" data-r="player">${shot('player')}<b>Your player</b></button>
    <button class="print p-map" data-pg="maps">${mapShot(MAP_ID)}<b>Map: ${HERE}</b></button>
    <button class="note goon" data-r="goon" hidden><b>Continue</b><span data-r="goonT"></span></button>
    <nav class="links" aria-label="More"><button data-r="flat">Flat world</button><button data-r="topts">Settings</button><button data-pg="controls">Controls</button><button data-pg="credits">Credits</button></nav></div>
  <div class="mpage" data-r="mp" hidden><div class="mp"><button class="x" data-r="mpx" aria-label="Back to the table">${ICON.close}</button>
    <section data-mp="story" hidden><h2>The Other Town</h2><p>Wren went out before sunrise and never came back. The town is as sunny as ever, but somebody has been seeing a second one.</p><div class="chs" data-r="chs"><p>The chapters show here as soon as the map has loaded.</p></div></section>
    <section data-mp="worlds" hidden><h2>My worlds</h2><p>Each world is saved by itself. In survival you start with empty hands, in creative you have everything.</p><div data-r="wlist"></div>
      <form class="wnew" data-r="wnew"><h3>New world</h3><label><span>Name</span><input data-r="wname" maxlength="32" autocomplete="off" spellcheck="false" placeholder="Survival world"></label>
        <div class="seg" role="group" aria-label="Kind of world">${[['survival', 'Survival'], ['creative', 'Creative']].map(([v, n], i) => `<button type="button" data-wm="${v}" aria-pressed="${!i}">${n}</button>`).join('')}</div>
        <label><span>Map</span><select data-r="wmap">${MAPS.map(m => `<option value="${m.id}">${m.name}. ${m.about}</option>`).join('')}</select></label><button class="btn main">Create and play</button></form></section>
    <section data-mp="maps" hidden><h2>Pick a map</h2><p>For free play and the battle royale. Another map takes a moment to load.</p><div class="maps">${MAPS.map(m => `<button data-map="${m.id}"${m.id === MAP_ID ? ' class="on" aria-current="true"' : ''}><img src="${(globalThis.__EMBED && globalThis.__EMBED[`models/map_${m.id}.webp`]) || `models/map_${m.id}.webp`}" alt=""><b>${m.name}</b><small>${m.about}</small></button>`).join('')}</div></section>
    <section data-mp="friends" hidden><h2>Play with friends</h2><div data-r="friends"><p>You can join as soon as the map has loaded.</p></div></section>
    <section data-mp="controls" hidden><h2>Controls</h2>${this.touch ? keyList(TOUCH) : keyPage()}</section>
    <section data-mp="credits" hidden><h2>Credits</h2><pre data-r="creds">Loading</pre></section>
  </div></div>
</div>
<div class="ready table" data-r="ready" hidden><button class="print big" data-r="rgo">${mapShot(MAP_ID)}<b data-r="rname"></b></button><div class="lsay"><h2>Click the picture to walk in</h2><p data-r="rtext"></p><button class="note" data-r="rback">Back to the table</button></div></div>
<div class="pause" data-r="pause" hidden><div class="tin"><h2>Paused</h2><nav class="mm" aria-label="Paused"><button class="play" data-r="resume">Keep playing</button><button data-r="opts">Settings</button><button data-r="quit">Main menu</button></nav></div>${this.touch ? '' : keyPage()}</div>
<div class="talk" data-r="talk" hidden><b data-r="who"></b><p data-r="line"></p><i>F</i></div>
<div class="paper" data-r="paper" hidden><div><h3 data-r="ptitle"></h3><p data-r="ptext"></p><i>F to put it away</i></div></div>
<div class="chcard" data-r="chcard" hidden><p data-r="cnum"></p><h2 data-r="cname"></h2></div>
<div class="load table" data-r="load" hidden><div class="print big">${mapShot(MAP_ID)}<b data-r="lname"></b></div><div class="lsay"><h2 data-r="lpc">0%</h2><p data-r="ltext" role="status">Starting</p><button class="note" data-r="lback">Back to the table</button></div></div>
<div class="ghost" data-r="ghost" hidden></div>`;
  }

  // ---------- loading, title, pause
  // The menu is there at once and the map loads behind it: its picture develops meanwhile, on the table and on the page that waits
  setProgress(p, label) {
    p = clamp(p, 0, 1); for (const k of ['title', 'load']) this.$[k].style.setProperty('--dev', p.toFixed(3)); this.$.lpc.textContent = `${Math.round(p * 100)}%`;
    if (label) this.$.ltext.textContent = label;
  }
  // Something was picked before the map is there. The browser hands over the mouse only shortly after a click, so who waited longer clicks once more
  hold(mode, arg, t = performance.now()) { this.want = { mode, arg, t }; this.$.lname.textContent = this.called(mode); this.$.load.hidden = false; }
  called(mode) { return mode === 'world' && WORLD ? WORLD.name : mode === 'free' ? HERE : MODES[mode] || HERE; }
  /** The first call says that the map is there, the later ones come from quitting */
  showTitle() {
    const first = !this.up, w = this.want; this.up = true; this.want = null; this.$.title.hidden = false; this.root.classList.add('at-title'); this.h.onTitle?.(true); if (!first) return;
    for (const p of this.late || []) { const [s, k] = p.split('.'); (s === 'world' ? this.h.onWorld : this.h.onSetting)?.(k, this[s][k]); } this.late = null;
    if (w) { if (w.mode === 'player') this.h.onWardrobe?.('edit'); else if (performance.now() - w.t < 4000) this.start(w.mode, w.arg); else this.ready(w); } this.$.load.hidden = true;
  }
  // ---------- worlds of the player's own (worlds.js)
  // What was picked before the page had to load again. One click is needed: only then may the page have the mouse and make sound
  ready(g) {
    if (!g) { if (WORLD) this.page('worlds'); return; } if (g.page) return this.page(g.page); if (!MODES[g.mode] && !(g.mode === 'world' && WORLD)) return;
    if (!this.up) return this.hold(g.mode, g.arg, -1e9); const own = g.mode === 'world';
    this.$.rname.textContent = this.called(g.mode); this.$.rtext.textContent = own ? `${WORLD.mode === 'creative' ? 'Creative' : 'Survival'}, ${HERE}` : g.mode === 'free' ? '' : HERE; this.$.ready.hidden = false; this.$.rgo.focus();
    this.$.rgo.onclick = () => this.start(g.mode, g.arg); this.$.rback.onclick = () => { this.$.ready.hidden = true; if (own) this.page('worlds'); };
  }
  enterWorld(w) { if (WORLD?.id === w.id) return this.start('world'); if (!go(w.id, { mode: 'world' })) this.toast('This browser keeps nothing between visits, so there can be no worlds here'); }
  bindWorlds() {
    let mode = 'survival'; const f = this.$.wnew, B = [...f.querySelectorAll('[data-wm]')]; this.$.wmap.value = MAP_ID;
    for (const b of B) b.onclick = () => { mode = b.dataset.wm; for (const q of B) q.setAttribute('aria-pressed', q === b); this.$.wname.placeholder = b.textContent + ' world'; };
    f.onsubmit = e => { e.preventDefault(); const w = makeWorld(this.$.wname.value.trim(), mode, this.$.wmap.value); if (w) this.enterWorld(w); else this.toast('This browser keeps nothing between visits, so there can be no worlds here'); };
  }
  drawWorlds() {
    const E = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, but = (x, f, c) => { const b = E('button', c, x); b.type = 'button'; b.onclick = f; return b; };
    const ago = t => { const m = (Date.now() - t) / 6e4; return !t ? 'not played yet' : m < 2 ? 'played just now' : m < 60 ? `played ${m | 0} minutes ago` : m < 1440 ? `played ${Math.round(m / 60)} hour${m < 90 ? '' : 's'} ago` : 'played ' + new Date(t).toLocaleDateString(); };
    this.$.wlist.replaceChildren(...worldList().sort((a, b) => (b.played || b.made) - (a.played || a.made)).map(w => {
      const row = E('div', 'world'), play = but('', () => this.enterWorld(w), 'wplay'), side = E('div', 'wside'); play.append(E('b', '', w.name), E('small', '', `${w.mode === 'creative' ? 'Creative' : 'Survival'}, ${MAPS.find(m => m.id === w.map)?.name || w.map}, ${ago(w.played)}`)); play.setAttribute('aria-label', 'Play ' + w.name);
      const rename = () => { const i = E('input'); i.maxLength = 32; i.value = w.name; i.setAttribute('aria-label', 'New name'); const done = () => { renameWorld(w.id, i.value.trim()); this.drawWorlds(); }; side.replaceChildren(i, but('Save', done)); i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); done(); } else if (e.key === 'Escape') this.drawWorlds(); }; i.focus(); i.select(); };
      const sure = () => { const no = but('Keep it', () => this.drawWorlds()); side.replaceChildren(E('span', '', 'Delete it for good?'), but('Delete', () => { deleteWorld(w.id); if (WORLD?.id === w.id) go(null, { page: 'worlds' }); else this.drawWorlds(); }, 'bad'), no); no.focus(); };
      side.append(but('Rename', rename), but('Delete', sure)); row.append(play, side); return row;
    }));
  }
  bindScreens() {
    this.bindWorlds();
    this.$.play.onclick = () => this.start(); this.$.lback.onclick = () => { this.want = null; this.$.load.hidden = true; };
    this.$.mpx.onclick = () => this.page(null); this.$.mp.onclick = e => { if (e.target === this.$.mp) this.page(null); };
    this.$.resume.onclick = () => this.resume();
    this.$.opts.onclick = () => { this.setPaused(false); this.openMenu('settings'); };
    this.$.player.onclick = () => (this.up ? this.h.onWardrobe?.('edit') : this.hold('player')); this.$.topts.onclick = () => this.openMenu('settings'); if (this.$.costs) this.$.costs.onclick = () => { if (!this.playing) return this.toast('Start playing first, then run the test where it feels slow'); this.closeMenu(); this.h.onCosts?.(); };
    this.$.flat.onclick = () => this.start('flat');
    this.$.royale.onclick = () => this.start('royale');
    this.$.quit.onclick = () => this.toTitle();
    this.$.goon.onclick = () => this.start('story', this.story?.at);
    this.root.querySelectorAll('[data-pg]').forEach(b => { b.onclick = () => { if (b.dataset.pg === 'story' && SPEC && chooseMap('town')) { go(null, { page: 'story' }); return; } this.page(b.dataset.pg); }; }); // the story is set in Hollow Pine
    this.root.querySelectorAll('[data-map]').forEach(b => { b.onclick = () => { if (WORLD) { chooseMap(b.dataset.map); go(null, null); return; } if (b.dataset.map === MAP_ID) return this.page('maps'); if (!chooseMap(b.dataset.map)) return this.toast('This browser keeps nothing between visits, so the map cannot be changed here'); this.save?.(); location.reload(); }; });
  }
  // One page of the main menu beside its list; the same button again closes it
  page(n) {
    const was = this._page; this._page = n = n === was ? null : n; this.$.mp.hidden = !n;
    this.root.querySelectorAll('[data-mp]').forEach(e => { e.hidden = e.dataset.mp !== n; });
    this.root.querySelectorAll('[data-pg]').forEach(b => { b.classList.toggle('on', b.dataset.pg === n); b.setAttribute('aria-expanded', b.dataset.pg === n); });
    if (n === 'worlds') this.drawWorlds(); if (n === 'friends' && WORLD) return go(null, { page: n });
    if (n === 'credits' && !this._cr) { this._cr = 1; fetch('credits.txt').then(r => (r.ok ? r.text() : Promise.reject())).then(t => { this.$.creds.textContent = t; }).catch(() => { this._cr = 0; this.$.creds.textContent = 'The list did not load.'; }); }
    this.h.onPage?.(n);
  }
  /** story: {chapters: [name], open: how many can be started, at: the one to go on with, done} */
  setStory(story) {
    this.story = story; const { chapters, open, at, done } = story; this.$.goon.hidden = !(at > 0); this.$.goonT.textContent = chapters[at] || '';
    this.$.chs.replaceChildren(...chapters.map((c, i) => { const b = document.createElement('button'); b.className = 'ch'; b.disabled = i >= open; b.innerHTML = `<em>${i + 1}</em><span>${i < open ? esc(c) : 'Not reached yet'}</span>`; b.onclick = () => this.start('story', i); return b; }));
    if (done) { const p = document.createElement('p'); p.textContent = 'You have finished the story. Every chapter can be played again.'; this.$.chs.append(p); }
  }
  toTitle() {
    this.sheet?.close();
    this.setPaused(false); this.closeMenu(true); this.playing = false; this.$.hud.hidden = true; if (this.$.touch) this.$.touch.hidden = true; this.$.toasts.replaceChildren(); this.setGoal(null); this.over = null;
    for (const k of ['talk', 'paper', 'chcard']) this.$[k].hidden = true;
    if (document.pointerLockElement) document.exitPointerLock();
    this.h.onQuit?.(); this.showTitle();
  }
  // ---------- story: what to do, who speaks, what is written, and the name of a chapter
  setGoal(text, hint = '') { const g = this.$.goal; g.hidden = !text; if (!text) return; if (this.$.gtext.textContent !== text) { this.$.gtext.textContent = text; this.replay(g, 'new'); } this.$.ghint.textContent = hint; }
  setTalk(who, line) { this.$.talk.hidden = !line; this.$.who.textContent = who || ''; this.$.line.textContent = line || ''; this.root.classList.toggle('talking', !!line); }
  setPaper(title, text) { this.$.paper.hidden = !text; this.$.ptitle.textContent = title || ''; this.$.ptext.textContent = text || ''; }
  card(num, name, ms = 4200) { const c = this.$.chcard; this.$.cnum.textContent = num; this.$.cname.textContent = name; c.hidden = false; this.replay(c, 'on'); clearTimeout(this._card); this._card = setTimeout(() => { c.hidden = true; }, ms); }
  start(mode = 'free', arg) {
    if (WORLD && mode !== 'world' && mode !== 'friends') { go(null, { mode, arg }); return; } // the page still holds somebody's world: load the town as it was
    if (!this.up) return this.hold(mode, arg);
    if (!this.$.ready.hidden) { const e = this.$.ready; e.classList.add('going'); setTimeout(() => { e.classList.remove('going'); }, 420); } // into the picture
    this.$.ready.hidden = true; if (this._page) this.page(null);
    if (this.menuOpen) this.closeMenu(true);
    this.$.load.hidden = true; this.$.title.hidden = true; this.root.classList.remove('at-title'); this.root.classList.toggle('in-royale', mode === 'royale'); this.h.onTitle?.(false); this.playing = true; this.$.hud.hidden = false; document.activeElement?.blur?.();
    if (this.touch) this.$.touch.hidden = false;
    this.h.onPlay?.(mode, arg);
    const it = this.slots[this.sel]; if (it) this.h.onSelect?.(it, this.sel);
    this.tip('start', [['W A S D', 'walk'], ['Shift', 'run'], ['F', 'open, use, drive'], ...(this.limited ? [['M', 'map']] : [['E', 'toolbox']]), ['Q', 'flashlight'], ['Esc', 'all keys']]);
    this.lock();
  }
  setPaused(on) { this.paused = on; this._pt = performance.now(); this.$.pause.hidden = !on; this.root.classList.toggle('is-paused', on); if (on) this.releaseAll(); this.h.onPause?.(on); }
  resume() { this.setPaused(false); this.lock(); }

  // ---------- HUD setters
  bar(e, v) { if (e._v !== (v = Math.round(clamp(v, 0, 1) * 50) / 50)) { e._v = v; e.style.transform = `scaleY(${v})`; } }
  setBattery(v, on = true) { this.bar(this.$.bat, v); if (on !== this._torch) { this._torch = on; this.$.belt.classList.toggle('torch', on); } }
  setNoise(v) { this.bar(this.$.noise, v); }
  setAmmo(clip, spare) {
    const t = clip == null ? '' : spare == null ? `${clip}` : `${clip} / ${spare}`;
    if (t !== this._ammo) { this._ammo = t; const e = this.$.ammo; e.hidden = !t; e.innerHTML = t && `<b>${clip}</b>${spare == null ? '' : ` / ${spare}`}`; e.classList.toggle('out', clip === 0); }
    this.rounds(this.$.slots.children[this.sel], this.slots[this.sel]);
  }
  setPrompt(p) {
    const k = p ? `${p.key}|${p.label}` : '';
    if (k === this._prompt) return; this._prompt = k;
    this.$.prompt.hidden = !p; this.root.classList.toggle('can-use', !!p);
    if (p) { this.$.pkey.textContent = this.touch ? 'Tap' : p.key || 'F'; this.$.plabel.textContent = p.label; }
  }
  setDriving(on, own) { // own: tells its keys itself
    if (on === this.driving) return; this.driving = on; this.releaseAll();
    this.root.classList.toggle('driving', on); this.$.dash.hidden = !on; this.$.belt.hidden = on; if (!on && this.$.tip.dataset.for === 'drive') this.$.tip.hidden = true;
    if (on && own) this.endTip(); else if (on && this.tip('drive', [['W A S D', 'drive'], ['Space', 'handbrake'], ['V', 'next view'], ['H', 'horn'], ['Q', 'lights'], ['F', 'get out']])) { /* shown */ } else if (on) this.endTip();
  }
  setSpeed(mph, gear = 'D', rpm = 0) {
    const s = Math.round(Math.abs(mph)); if (s !== this._spd) this.$.spd.textContent = this._spd = s;
    if (gear !== this._gear) this.$.gear.textContent = this._gear = gear;
    const r = Math.round(clamp(rpm, 0, 1) * 40) / 40; if (r !== this._rev) { this._rev = r; this.$.rev.style.transform = `scaleX(${r})`; }
  }
  replay(e, cls) { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); }
  hitMarker(broke = false) { this.$.hit.classList.toggle('broke', broke); this.replay(this.$.hit, 'on'); }
  /** from: the way the blow came, in radians clockwise from straight ahead */
  damage(v = .5, from) { if (from != null) { this.$.from.style.setProperty('--r', from + 'rad'); this.replay(this.$.from, 'on'); } this.$.hurt.style.setProperty('--a', clamp(v, .15, 1)); this.replay(this.$.hurt, 'on'); }
  subtitle(text, ms = 2600) { // what somebody says
    let e = this._sub; if (!e) { e = this._sub = document.createElement('div'); e.className = 'sub'; e.setAttribute('role', 'status'); this.$.hud.append(e); }
    e.textContent = text; e.classList.add('on'); clearTimeout(this._subT); this._subT = setTimeout(() => e.classList.remove('on'), ms);
  }
  toast(text, ms = 2200) {
    const T = this.$.toasts; let e = [...T.children].find(q => q.textContent === text && !q.classList.contains('gone')); // said again: the one that is up stays longer
    if (!e) { e = document.createElement('div'); e.textContent = text; T.append(e); while (T.children.length > 3) T.firstChild.remove(); }
    clearTimeout(e._t); e._t = setTimeout(() => { e.classList.add('gone'); setTimeout(() => e.remove(), 400); }, ms);
  }

  // ---------- items and slots
  /** items: {id, name, icon: SVG string | canvas | img, tab: 'weapons' | 'vehicles' | 'props'} */
  setItems(items, defaults = []) {
    this.items = items; const by = new Map(items.map(i => [i.id, i]));
    const ids = this.savedSlots?.some(i => by.has(i)) ? this.savedSlots : defaults;
    this.slots = Array.from({ length: 9 }, (_, i) => by.get(ids[i]) || null);
    this.drawSlots(); this.drawGrid();
  }
  // A photograph of the real thing where there is one, or else the picture it brought along
  icon(it) {
    const s = document.createElement('span'); s.className = 'ico'; if (!it) return s; const p = it.tab !== 'people' && pic(it.photo || it.id); if (p) { s.append(p); return s; }
    s.classList.add('drawn'); if (it.lazy) { (this.todo ||= []).push([it, s]); if (this.todo.length === 1) requestAnimationFrame(() => this.drawIcons()); return s; }
    this.fillIcon(it, s); return s;
  }
  // Pictures of toolbox items take a moment each: a few every frame, and only for what is still on the page
  drawIcons() {
    const t = performance.now(); while (this.todo.length && performance.now() - t < 10) { const [it, s] = this.todo.shift(); if (s.isConnected) { this.fillIcon(it, s); it.lazy = 0; } }
    if (this.todo.length) requestAnimationFrame(() => this.drawIcons());
  }
  fillIcon(it, s) {
    if (!it.icon) { s.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 3.500 20 8v8.500L12 21l-8-4.500V8zM4 8l8 4.500L20 8M12 12.500V21"/></svg>'; return; }
    if (typeof it.icon === 'string') s.innerHTML = it.icon;
    else if (it.icon.tagName === 'CANVAS') { const c = document.createElement('canvas'); c.width = it.icon.width; c.height = it.icon.height; c.getContext('2d').drawImage(it.icon, 0, 0); s.append(c); } else s.append(it.icon.cloneNode(true));
  }
  // The nine tiles are made once. Only one whose thing changed gets a new picture, so the wheel costs next to nothing
  tiles(box, big) {
    if (!box.firstChild) box.append(...this.slots.map((_, i) => {
      const b = document.createElement('button'); b.className = 'slot'; b.dataset.slot = i; b.innerHTML = `<span class="ico"></span><em>${i + 1}</em><i class="rd" hidden></i>`; b._it = null;
      if (big) b.onpointerdown = e => { if (b._it) this.dragStart(e, b._it, i); };
      b.onclick = () => { if (!this._dragged) this.selectSlot(i); }; return b;
    }));
    const last = Math.max(1, this.sel, this.slots.reduce((a, s, i) => (s ? i : a), 0));
    [...box.children].forEach((b, i) => {
      const it = this.slots[i] || null, on = i === this.sel; if (it !== b._it) { b._it = it; b.firstChild.replaceWith(this.icon(it)); b.classList.toggle('none', !it); } else if (!it) b.classList.add('none');
      b.classList.toggle('on', on); b.classList.toggle('past', i > last); b.setAttribute('aria-label', `Slot ${i + 1}: ${it ? it.name : 'empty'}`); this.rounds(b, it);
    });
  }
  // What is in the clip, in the corner of a gun's tile
  rounds(b, it) {
    if (!b) return; const g = it?.tab === 'weapons' && this.h.gun?.(it.id), c = !g || g.melee || g.free ? null : (this.h.ammo?.(it.id)?.c ?? g.mag); if (c === b._c) return; b._c = c;
    const e = b.lastChild; e.hidden = c == null; e.textContent = c ?? ''; e.classList.toggle('out', c === 0);
  }
  drawSlots() {
    this.tiles(this.$.slots); this.tiles(this.$.mslots, true); const it = this.slots[this.sel];
    this.$.pname.textContent = it ? it.name : 'Pick an item to put it in this slot';
    this.$.place.hidden = !it || it.tab === 'weapons' || !!it.drug; if (this.menuOpen) { this.marks(); this.show(this.over_ || it, 1); }
  }
  selectSlot(i, quiet) {
    i = (i + 9) % 9; this.sel = i; this.drawSlots(); this.save();
    this.h.onSelect?.(this.slots[i], i);
    if (!quiet && !this.menuOpen) this.inHand(this.slots[i]?.name);
  }
  // The name of what was just taken in hand, over the bar for a moment
  inHand(name) { const e = this.$.inhand; clearTimeout(this._ih); e.classList.toggle('on', !!name); if (!name) return; e.textContent = name; this._ih = setTimeout(() => e.classList.remove('on'), 1300); }
  /** What the creative mode shows: a word at the top, and the keys for the thing in hand */
  setCreative(mode, held) {
    this.$.cmode.textContent = mode; this.$.cmode.hidden = !mode; this.$.chold.hidden = !held;
    if (held) this.$.chold.innerHTML = `<b>${esc(held[0])}</b>${held[1].map(([k, t]) => `<span><kbd>${esc(k)}</kbd>${esc(t)}</span>`).join('')}`;
  }
  /** One line of keys, shown the first time something new begins. True when it was shown */
  tip(id, keys) {
    if (this.touch || this.seen?.[id]) return false; (this.seen ||= {})[id] = 1; this.save();
    const e = this.$.tip; e.innerHTML = keys.map(([k, t]) => `<span><kbd>${esc(k)}</kbd>${esc(t)}</span>`).join(''); e.hidden = false; e.dataset.for = id;
    clearTimeout(this._tip); this._tip = setTimeout(() => { e.hidden = true; }, 9000); return true;
  }
  endTip() { this.$.tip.hidden = true; }
  setMode(m) { this.root.classList.toggle('spectating', m === 'spectator'); }
  cycle(d) { const f = this.slots.map((s, i) => (s ? i : -1)).filter(i => i >= 0); if (f.length) this.selectSlot(f[(Math.max(0, f.indexOf(this.sel)) + d + f.length) % f.length]); }
  putInSlot(it, i) {
    const old = this.slots.findIndex(s => s?.id === it.id); if (old >= 0) this.slots[old] = old === i ? it : this.slots[i];
    this.slots[i] = it; this.selectSlot(i, true);
  }
  tapItem(it) {
    const have = this.slots.findIndex(s => s?.id === it.id); if (have >= 0) return this.selectSlot(have, true);
    const free = this.slots.indexOf(null); this.putInSlot(it, this.slots[this.sel] && free >= 0 ? free : this.sel);
  }
  get held_() { return this.slots[this.sel]; }

  // ---------- creative menu
  bindMenu() {
    const r = this.root;
    r.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { this.$.q.value = ''; this.setTab(b.dataset.tab); }; });
    this.$.q.oninput = () => { if (FORMS[this.tab]) this.setTab(this.last || 'weapons'); else this.drawGrid(); };
    const G = this.$.grid, on = e => e.target.closest?.('.item')?._it, hov = it => { if (this._drag?.on) return; this.over_ = it || null; this.show(it || this.held_); };
    G.onpointerdown = e => { const it = on(e); if (it) this.dragStart(e, it, -1); }; G.onclick = e => { const it = on(e); if (it && !this._dragged) this.tapItem(it); }; G.ondblclick = e => { if (on(e)) this.closeMenu(); };
    G.onpointerover = e => { const it = on(e); if (it && e.pointerType !== 'touch') hov(it); }; G.addEventListener('focusin', e => { const it = on(e); if (it) hov(it); });
    this.$.mslots.onpointerover = e => hov(e.target.closest('.slot')?._it); for (const e of [G, this.$.mslots]) e.onpointerleave = () => hov();
    this.$.mclose.onclick = () => this.closeMenu();
    this.$.menu.onclick = e => { if (e.target === this.$.menu) this.closeMenu(); };
    this.$.place.onclick = () => { const it = this.held_; if (it) { this.closeMenu(); this.selectSlot(this.sel, true); } };
    this.$.repair.onclick = () => { this.h.onWorld?.('repair', true); this.toast('Town repaired'); };
    r.querySelectorAll('[data-set]').forEach(b => { b.onclick = () => this.setVal(b.dataset.set, b.dataset.v); });
    r.querySelectorAll('[data-range]').forEach(e => { e.oninput = () => this.setVal(e.dataset.range, +e.value); });
    r.querySelectorAll('[data-check]').forEach(e => { e.onchange = () => this.setVal(e.dataset.check, e.checked); });
    addEventListener('pointermove', e => this.dragMove(e)); addEventListener('pointerup', e => this.dragEnd(e)); addEventListener('pointercancel', () => this.dragEnd());
  }
  setVal(path, v) {
    const [s, k] = path.split('.'); this[s][k] = v; if (k === 'quality') Object.assign(this.settings, BLANK); this.syncControls(); this.save(); if (!this.up) { (this.late ||= new Set()).add(path); return; } // the game asks for it once it is there
    (s === 'world' ? this.h.onWorld : this.h.onSetting)?.(k, v);
  }
  syncControls() {
    const get = p => { const [s, k] = p.split('.'); return this[s][k] || (k in BLANK ? this.h.picture?.()[k] : this[s][k]); }, r = this.root;
    r.querySelectorAll('[data-set]').forEach(b => b.setAttribute('aria-pressed', String(get(b.dataset.set)) === b.dataset.v));
    r.querySelectorAll('[data-range]').forEach(e => { const v = get(e.dataset.range); e.value = v; e.style.setProperty('--p', `${(v - e.min) / (e.max - e.min) * 100}%`); });
    r.querySelectorAll('[data-out]').forEach(o => { const v = get(o.dataset.out), k = o.dataset.out; o.textContent = k.endsWith('fov') ? `${v}°` : k.endsWith('sens') || k.endsWith('steer') ? `${(+v).toFixed(1)}×` : `${Math.round(v * 100)}%`; });
    r.querySelectorAll('[data-check]').forEach(e => { e.checked = get(e.dataset.check); });
  }
  setTab(t) {
    this.tab = t; const form = !!FORMS[t]; if (!form) this.last = t;
    this.root.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === t));
    this.root.querySelectorAll('[data-p]').forEach(p => { p.hidden = p.dataset.p !== t; }); this.root.classList.toggle('on-form', form);
    this.$.pick.hidden = form; this.$.mbody.scrollTop = 0; if (!form) this.drawGrid();
  }
  // The drawers at the side: a picture of something in each and how much there is
  drawRail() {
    this.root.querySelectorAll('[data-tab]').forEach(b => {
      if (FORMS[b.dataset.tab]) return; const L = this.items.filter(i => lies(i, b.dataset.tab)), it = L.find(i => i.id === FACE[b.dataset.tab]) || L[0]; b.lastChild.textContent = L.length || '';
      if (it && b._it !== it) { b._it = it; b.firstChild.replaceWith(this.icon(it)); }
    });
  }
  drawGrid() {
    const q = this.$.q.value.trim().toLowerCase(), out = [], T = this.tileOf ||= new WeakMap(), groups = [];
    if (q) for (const [k, n] of TABS) groups.push([n, this.items.filter(i => i.tab === k && (i.name + ' ' + (i.aka || '')).toLowerCase().includes(q))]);
    else if (this.tab === 'weapons') { const at = i => { const k = RACK[rackOf(i, this.h.gun?.(i.id))][1].indexOf(i.id); return k < 0 ? 99 : k; }; for (const i of this.items) if (i.tab === 'weapons') { const k = rackOf(i, this.h.gun?.(i.id)); (groups[k] ||= [RACK[k][0], []])[1].push(i); } for (const g of groups) g?.[1].sort((a, b) => at(a) - at(b)); }
    else groups.push(['', this.items.filter(i => lies(i, this.tab))]);
    for (const g of groups) {
      if (!g?.[1].length) continue; if (g[0]) { const h = document.createElement('h3'); h.textContent = g[0]; out.push(h); }
      for (const it of g[1]) {
        let b = T.get(it); if (!b) { b = document.createElement('button'); b.className = 'item'; b._it = it; b.append(this.icon(it)); const n = document.createElement('span'); n.textContent = it.name; b.append(n); T.set(it, b); }
        else if (!b.firstChild.firstChild) b.firstChild.replaceWith(this.icon(it)); // it left the page before its picture was drawn
        out.push(b);
      }
    }
    if (!out.length) { const p = document.createElement('p'); p.textContent = q ? `Nothing called "${this.$.q.value.trim()}"` : 'Nothing here yet'; out.push(p); }
    this.over_ = null; this.$.grid.replaceChildren(...out); this.marks(); this.show(this.held_);
  }
  // Which of the shown things lie in a slot, and in which
  marks() { const at = new Map(this.slots.map((s, i) => [s?.id, i + 1])); for (const b of this.$.grid.children) if (b._it) { const n = at.get(b._it.id); if (n) b.dataset.n = n; else delete b.dataset.n; b.classList.toggle('on', n === this.sel + 1); } }
  // The panel at the side: the thing under the mouse, or else the one in hand
  show(it, again) {
    if (it === this._shown && !again) return; const E = this.$.side, i = it ? this.slots.findIndex(s => s?.id === it.id) : -1, g = it?.tab === 'weapons' && this.h.gun?.(it.id);
    if (it !== this._shown || !E.firstChild) { this._shown = it; E.innerHTML = '<span class="ico"></span><h2></h2><p></p><dl></dl><div class="at"></div>'; if (it) E.firstChild.replaceWith(this.icon(it)); }
    const [, h, p, dl, at] = E.children; h.textContent = it ? it.name : 'Empty slot'; p.textContent = it ? about(it) : 'Pick something from the list';
    dl.innerHTML = facts(it?.id, g, this.h.ammo?.(it?.id)).map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('');
    at.innerHTML = !it ? '' : i >= 0 ? `<b>In slot ${i + 1}</b>` : '<kbd>1</kbd> to <kbd>9</kbd> puts it in that slot';
  }
  dragStart(e, it, from) { this._dragged = false; this._drag = { it, from, x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType === 'touch' }; }
  dragMove(e) {
    const d = this._drag; if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.on) {
      if (Math.hypot(dx, dy) < 9) return;
      d.on = this._dragged = true; this.$.ghost.replaceChildren(this.icon(d.it)); this.$.ghost.hidden = false;
    }
    this.$.ghost.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
    const s = this.slotAt(e); this.$.mslots.querySelectorAll('.slot').forEach((b, i) => b.classList.toggle('over', i === s));
  }
  slotAt(e) { const b = document.elementsFromPoint(e.clientX, e.clientY).find(x => x.dataset?.slot && this.$.mslots.contains(x)); return b ? +b.dataset.slot : -1; }
  dragEnd(e) {
    const d = this._drag; if (!d || (e && e.pointerId !== d.id)) return; this._drag = null; this.$.ghost.hidden = true;
    if (d.on && e) { const s = this.slotAt(e); if (s >= 0) this.putInSlot(d.it, s); else if (d.from >= 0) { this.slots[d.from] = null; this.selectSlot(this.sel, true); } }
    setTimeout(() => { this._dragged = false; }, 0);
  }
  openMenu(tab) {
    const only = !this.playing || !!this.limited; if (this.menuOpen || (!this.playing && tab !== 'settings' && tab !== 'graphics')) return; if (only && tab !== 'graphics') tab = 'settings'; this.root.classList.toggle('only-set', only); this.menuOpen = true; this.releaseAll(); this.$.menu.hidden = false; this.root.classList.add('in-menu');
    this.$.toasts.replaceChildren(); this.setTab(tab || (FORMS[this.tab] && !only ? this.last : this.tab) || 'weapons'); if (!only) { this.drawRail(); this.drawSlots(); } this.h.onMenu?.(true); if (document.pointerLockElement) document.exitPointerLock();
  }
  closeMenu(quiet) {
    if (!this.menuOpen) return; this.menuOpen = false; this.$.menu.hidden = true; this.root.classList.remove('in-menu'); this.$.q.value = ''; this.over_ = null; document.activeElement?.blur?.();
    this.h.onMenu?.(false); if (this.playing && !quiet) this.lock();
  }

  // ---------- input shared by keyboard, mouse and touch
  get live() { return this.playing && !this.menuOpen && !this.paused && !this.over && !this.mapOpen && !this.craftOpen && !this.wardOpen && !this.sheet; }
  btn(name, down) {
    if (down === this.held.has(name) || (down && !this.live)) return;
    down ? this.held.add(name) : this.held.delete(name);
    if (this.h.onBtn?.(name, down)) return;
    if (name === 'next') { if (down) this.cycle(1); return; }
    if (name === 'menu') { if (down) { this.held.delete(name); this.openMenu(); } return; }
    const it = this.held_;
    if (it?.drug && !this.driving && (name === 'fire' || name === 'aim')) { if (down && name === 'fire') this.h.onTake?.(it.drug); return; }
    if (name === 'fire' && !this.driving && it && it.tab !== 'weapons') { if (down) { this.h.onSpawn?.(it); return; } }
    this.h.onButton?.(name, down);
  }
  setMove(x, y) { if (x !== this.move[0] || y !== this.move[1]) { this.move = [x, y]; this.h.onMove?.(x, y); } }
  look(dx, dy) { if (this.live && (dx || dy)) { const s = this.settings.sens * .0022; this.h.onLook?.(dx * s, dy * s * (this.settings.invert ? -1 : 1)); } }
  releaseAll() {
    this.keys = {}; for (const n of [...this.held]) { this.held.delete(n); if (n !== 'next') this.h.onButton?.(n, false); }
    this.touchReset?.(); this.setMove(0, 0);
  }

  bindKeys() {
    const axis = () => {
      const k = this.keys, x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
      this.setMove(x, y);
    };
    addEventListener('keydown', e => {
      if (!this.playing) { if (e.code === 'Escape') { if (this.menuOpen) this.closeMenu(); else if (this._page) this.page(this._page); } else if (e.code === 'Enter' && !this.menuOpen && !this.$.title.hidden && !/BUTTON|INPUT|SELECT/.test(document.activeElement?.tagName)) this.start(); return; }
      const typing = e.target.matches?.('input[type=search]');
      if (this.mapOpen) { if (/^(Escape|KeyM|Tab)$/.test(e.code)) { e.preventDefault(); if (!e.repeat) this.h.onMap?.(false); } return; }
      if (this.sheet) { if (/^(Escape|KeyF|KeyJ|Tab)$/.test(e.code)) { e.preventDefault(); if (!e.repeat) this.sheet.close(); } return; } // something to read in the hand
      if (this.wardOpen) { if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) this.h.onWardrobe?.(null); } return; }
      if (this.craftOpen) { if (/^(Escape|KeyK|Tab)$/.test(e.code)) { e.preventDefault(); if (!e.repeat) this.h.onCraft?.(false); } return; }
      if (e.code === 'KeyK' && !e.repeat && this.live) { e.preventDefault(); this.h.onCraft?.(true); return; }
      if (e.code === 'KeyM' && !e.repeat && this.live) { e.preventDefault(); this.h.onMap?.(true); return; }
      if (e.code === 'KeyJ' && !e.repeat && this.live) { e.preventDefault(); this.h.onNotes?.(); return; }
      if (e.code === 'KeyI' && !e.repeat && this.live) { this.h.onPocket?.(); return; }
      if (!typing && !this.menuOpen && !this.paused && !e.metaKey && this.h.onKey?.(e)) { e.preventDefault(); return; }
      if (this.over) return;
      if (this.limited && !typing && (e.code === 'Tab' || e.code === 'KeyE') && !this.menuOpen) { e.preventDefault(); if (!e.repeat) this.toast(WORLD ? 'There is no toolbox in survival. Press K to make things' : 'The toolbox is for free play'); return; }
      if (e.code === 'Tab' || (e.code === 'KeyE' && !typing)) { e.preventDefault(); if (e.repeat || this.paused || this.over) return; this.menuOpen ? this.closeMenu() : this.openMenu(); return; }
      if (e.code === 'Escape') { if (this.menuOpen) this.closeMenu(); else if (this.paused) { if (!e.repeat && performance.now() - this._pt > 400) this.resume(); } else this.setPaused(true); return; }
      const n = /^Digit([1-9])$/.exec(e.code); if (n && !typing && !this.paused) { e.preventDefault(); if (this.menuOpen && this.over_) this.putInSlot(this.over_, n[1] - 1); else this.selectSlot(n[1] - 1); return; }
      if (!this.live || e.metaKey) return;
      if (/^(Key[WASD]|Arrow)/.test(e.code)) { this.keys[e.code] = 1; axis(); e.preventDefault(); return; }
      const b = CODES[e.code]; if (b) { e.preventDefault(); if (!e.repeat) this.btn(b === 'jump' && this.driving ? 'handbrake' : b, true); }
    });
    addEventListener('keyup', e => {
      if (/^Alt/.test(e.code) && this.live) e.preventDefault(); // Alt with the wheel changes a size and must not open the browser's menu
      if (this.keys[e.code]) { this.keys[e.code] = 0; axis(); }
      const b = CODES[e.code]; if (b) { this.btn(b, false); if (b === 'jump') this.btn('handbrake', false); }
    });
    // Ctrl is crouch and W is forward, which together ask the browser to close the page: let it ask first
    addEventListener('beforeunload', e => { if (this.held.has('crouch') && this.live) { e.preventDefault(); e.returnValue = ''; } });
    addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll(); });
    this.$.prompt.onclick = () => { this.btn('use', true); this.btn('use', false); };
  }

  // ---------- mouse
  target() { return this.h.canvas || this.root; }
  lock() {
    if (this.lookMode !== 'lock') return;
    const no = this._no = () => { if (this._locked) { this.click(); return; } if (this.lookMode === 'lock' && !document.pointerLockElement && this.live) { this.lookMode = 'drag'; this.root.classList.add('drag-look'); this.target().style.cursor = 'grab'; this.toast('Drag to look around, click to fire', 4000); } };
    try {
      const t = this.target(); if (!t.requestPointerLock) return no();
      if (!this._locked) setTimeout(() => { if (!this._locked) no(); }, 900); // some frames neither allow nor refuse
      const p = t.requestPointerLock(); p?.catch?.(() => no());
      // After Escape the browser refuses a new lock for about a second, so a player who had one before is never moved to drag.
    } catch { no(); }
  }
  // The mouse is free although the game runs: say what brings it back, and try once more by itself
  click() {
    if (this._again) return; this._again = setTimeout(() => { this._again = 0; if (!this.live || document.pointerLockElement) return; if (!this._asked) { this._asked = 1; this.toast('Click to look around', 3000); } try { this.target().requestPointerLock()?.catch?.(() => {}); } catch { /* the next click does it */ } }, 1300);
  }
  bindMouse() {
    const B = ['fire', 'camera', 'aim']; let d = null;
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement) { this._locked = true; this._asked = 0; if (this.paused) this.setPaused(false); else if (!this.live) document.exitPointerLock(); } else if (this.live) this.setPaused(true);
    });
    document.addEventListener('pointerlockerror', () => { if (!this._locked) this._no?.(); });
    document.addEventListener('mousemove', e => {
      if (document.pointerLockElement) this.look(e.movementX, e.movementY);
      else if (d) { const x = e.clientX - d.x, y = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.far += Math.abs(x) + Math.abs(y); this.look(x * 1.6, y * 1.6); }
    });
    document.addEventListener('mousedown', e => {
      if (!this.live || e.target.closest?.('button,input,.panel,.menu,.pause,.title')) return;
      if (document.pointerLockElement) return this.btn(B[e.button], true);
      if (this.lookMode === 'lock') return this.lock();
      if (d && d.b === 2 && e.button === 0) return this.btn('fire', true);
      d = { b: e.button, x: e.clientX, y: e.clientY, far: 0, t: performance.now() };
    });
    document.addEventListener('mouseup', e => {
      if (B[e.button]) this.btn(B[e.button], false);
      if (d && d.b === e.button) { if (e.button === 0 && d.far < 6 && performance.now() - d.t < 300) { this.btn('fire', true); setTimeout(() => this.btn('fire', false), 60); } d = null; }
    });
    document.addEventListener('contextmenu', e => { if (this.playing) e.preventDefault(); });
    addEventListener('wheel', e => { if (e.ctrlKey && this.playing) e.preventDefault(); /* Ctrl is crouch: the page must not zoom */ const dy = e.deltaY || e.deltaX; /* with Shift held the browser turns the wheel sideways */ if (this.live && this.held.has('zoom')) { if (dy) this.h.onZoom?.(-Math.sign(dy)); return; } if (this.live && this.h.onWheel?.(e)) return; if (this.live && !this.driving && Math.abs(dy) > 3 && performance.now() - (this._w || 0) > 70) { this._w = performance.now(); this.cycle(Math.sign(dy)); } }, { passive: false });
  }

  // ---------- touch
  bindTouch() {
    const { pad, stick, nub, touch } = this.$, R = 52; let mv = null; const lk = new Map(), car = new Set();
    const cap = (e, el) => { try { el.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } };
    const rest = () => { stick.classList.remove('on'); stick.style.cssText = ''; nub.style.transform = ''; };
    pad.addEventListener('pointerdown', e => {
      if (!this.live) return; cap(e, pad); e.preventDefault();
      if (!this.driving && !mv && e.clientX < innerWidth * .45 && e.clientY > innerHeight * .25) {
        const x = Math.max(R + 14, e.clientX), y = Math.min(innerHeight - R - 14, e.clientY);
        mv = { id: e.pointerId, x, y }; stick.classList.add('on'); stick.style.left = `${x}px`; stick.style.top = `${y}px`;
      } else lk.set(e.pointerId, [e.clientX, e.clientY]);
    });
    const lookBy = e => { const l = lk.get(e.pointerId); if (l) { this.look((e.clientX - l[0]) * 2.1, (e.clientY - l[1]) * 2.1); l[0] = e.clientX; l[1] = e.clientY; } };
    pad.addEventListener('pointermove', e => {
      if (mv?.id !== e.pointerId) return lookBy(e);
      let x = (e.clientX - mv.x) / R, y = (e.clientY - mv.y) / R; const m = Math.hypot(x, y), far = m > 1.25;
      if (m > 1) { x /= m; y /= m; } nub.style.transform = `translate(${x * R}px,${y * R}px)`;
      const dead = m < .12; this.setMove(dead ? 0 : +x.toFixed(2), dead ? 0 : +(-y).toFixed(2)); stick.classList.toggle('run', far); this.btn('sprint', far);
    });
    const end = e => { lk.delete(e.pointerId); if (mv?.id === e.pointerId) { mv = null; rest(); stick.classList.remove('run'); this.btn('sprint', false); this.setMove(0, 0); } };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
    const drive = () => this.setMove((car.has('right') ? 1 : 0) - (car.has('left') ? 1 : 0), (car.has('gas') ? 1 : 0) - (car.has('brake') ? 1 : 0));
    const steer = e => { const b = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.left,.right'); return b?.dataset.b; };
    touch.querySelectorAll('.tb').forEach(b => {
      const n = b.dataset.b, act = { hand: 'handbrake', exit: 'use' }[n] || n, isCar = ['left', 'right', 'gas', 'brake'].includes(n), tog = n === 'crouch' || n === 'aim'; let cur = null;
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); if (!this.live) return; cap(e, b); navigator.vibrate?.(8);
        if (tog) { const on = !this.held.has(n); b.classList.toggle('on', on); return this.btn(n, on); }
        b.classList.add('on'); if (isCar) { cur = n; car.add(n); drive(); } else { if (n === 'fire') lk.set(e.pointerId, [e.clientX, e.clientY]); this.btn(act, true); }
      });
      b.addEventListener('pointermove', e => {
        if (n === 'fire') return lookBy(e);
        if (cur && (n === 'left' || n === 'right')) { const s = steer(e); if (s && s !== cur) { car.delete(cur); car.add(cur = s); drive(); } } // slide between the two arrows
      });
      const up = e => { if (tog) return; b.classList.remove('on'); lk.delete(e.pointerId); if (isCar) { car.delete(cur); cur = null; drive(); } else this.btn(act, false); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    });
    this.touchReset = () => { mv = null; lk.clear(); car.clear(); rest(); touch.querySelectorAll('.on').forEach(x => x.classList.remove('on')); };
    for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());
    touch.addEventListener('touchend', e => e.preventDefault(), { passive: false });
    touch.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  }
}
