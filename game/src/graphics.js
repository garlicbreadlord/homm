// The picture settings. A quality level is a preset: a value for each control below. Whatever the player sets by hand wins over
// the preset, also while Auto moves between presets, until a level is picked again.
export const LEVELS=[['auto','Auto'],['min','Ultra low'],['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra']];
const ONOFF=[['off','Off'],['on','On']];
// setting name, title, choices, what to expect
export const CONTROLS=[
  ['gShadow','Shadows',[['off','Off'],['low','Low'],['high','High'],['ultra','Ultra']]],
  ['gSmooth','Smooth edges',[['0','Off'],['1','Quick'],['2','Better'],['4','Best']]],
  ['gPlants','Grass and trees',[['min','Fewest'],['low','Fewer'],['high','Full']]],
  ['gFar','Detail in the distance',[['low','Less'],['high','Full']]],
  ['gPeople','People and cars up close',[['low','Simple'],['high','Detailed']]],
  ['gFine','Dirt, wear and fine surfaces',ONOFF],
  ['gGlow','Glow and light in the air',ONOFF],
  ['gShade','Soft shade in corners',ONOFF],
  ['gMirror','Floors that mirror the room',ONOFF],
  ['gHold','Less sharp when the card is late',ONOFF]]; // the resolution gives way before the picture stutters (adapt.js)
export const MAP={off:0,low:1024,high:2048,ultra:4096}; // shadow map size
const P=(gShadow,gSmooth,gPlants,gFar,gPeople,gFine,gGlow,gShade,gHold,gMirror)=>({gShadow,gSmooth,gPlants,gFar,gPeople,gFine,gGlow,gShade,gHold,gMirror});
const RES={min:.5,low:.7,medium:.85,high:1,ultra:1.25};
// fx: how far Auto has stepped down, 0 to 4
export function preset(level,fx=0){
  const least=level==='min'||fx>3,few=least||level==='low'||fx>2,o=P(level==='ultra'?'ultra':few?'low':'high',few||level==='medium'?'1':level==='ultra'?'4':level==='high'?['4','2','2','2'][fx]:'2',least?'min':few?'low':'high',few?'low':'high',least?'low':'high',few?'off':'on',least?'off':'on',level==='ultra'||level==='high'&&fx<2?'on':'off',level==='ultra'||level==='high'?'off':'on',level==='ultra'?'on':'off');
  o.gScale=RES[level]||1;return o;}
// The preset with the player's own choices on top; '' and 0 follow the preset
export function picture(level,fx,set){const o=preset(level,fx);for(const k in o){const v=set?.[k];if(k==='gScale'?v>0:CONTROLS.some(c=>c[0]===k&&c[2].some(x=>x[0]===v)))o[k]=v;}return o;}
export const BLANK=Object.fromEntries([...CONTROLS.map(c=>[c[0],'']),['gScale',0]]);
