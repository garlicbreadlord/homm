// Texture layers in the order they sit in the texture arrays. m = metres per tile, t = takes a tint.
// assets/tex/macro.webp is extra: broad, medium and fine variation in R, G, B around 0.5, to hide repeats.
export const LAYERS=[
['grass_ground',2.5,0],['forest_floor',2.5,0],['dirt',2.5,0],['gravel',2,0],['asphalt',2,0],['sidewalk',3,0],
['clapboard',1.6,1],['shingle_wall',1.8,1],['board_batten',1.6,1],['brick',2,1],['stone',1.52,1],['stucco',2,1],['concrete',2,1],['log',1.8,1],['corrugated',1.5,1],['barnwood',2,1],
['roof_asphalt',2,1],['roof_shake',3,1],['roof_metal',2,1],['roof_tile',1.8,1],
['floor_wood',1.87,1],['plaster',2.5,1],['wallpaper',.62,1],['tile_white',.9,1],['tile_checker',1.6,0],['carpet',1.2,1],['ceiling',2.4,1],
['wood_grain',1,1],['wood_worn',1.2,1],['painted_wood',1.2,1],['fabric',.6,1],['leather',.8,1],['metal_brushed',.8,1],['metal_painted',1,1],['rust',1.2,0],['plastic',1,1],['cardboard',1,0],['broken_wood',.6,0],['rug',1.6,0],['books',.8,0],['rubber',.6,1],['paper',.8,1],
['bark_pine',1.4,0],['bark_birch',1.2,0],['rock',1.5,0],['moss',1.2,0],
// added for daylight
['painted_worn',1.2,1],['ceiling_tile',2.4,1],['vinyl',1.6,1],['slate',2.5,1],['cedar',1.6,1],['cinder',1.6,1],['marble',1.6,1],['granite',.8,1],['butcher',1,1],['stainless',.8,1],['wicker',.45,1],['linen',.4,1],['road_paint',2,1],['litter',2,0]
].map(([n,m,t])=>({n,m,t}));
export const LI=Object.fromEntries(LAYERS.map((l,i)=>[l.n,i]));
// Straw roofs and rice-straw mats lie in the place of two layers that the maps with such houses do not use (SPEC.swap in maps/, assets.js)
LI.thatch=LI.vinyl;LI.tatami=LI.cedar;LI.cobble=LI.log;
