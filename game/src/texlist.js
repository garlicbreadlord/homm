// Texture layers in the order they sit in the texture arrays. m = metres per tile, t = takes a tint.
export const LAYERS=[
['grass_ground',2.5,0],['forest_floor',2.5,0],['dirt',2.5,0],['gravel',2,0],['asphalt',3,0],['sidewalk',3,0],
['clapboard',1.6,1],['shingle_wall',1.8,1],['board_batten',1.6,1],['brick',1.6,1],['stone',2,1],['stucco',2,1],['concrete',2.4,1],['log',1.8,1],['corrugated',1.5,1],['barnwood',2,1],
['roof_asphalt',2,1],['roof_shake',2,1],['roof_metal',2,1],['roof_tile',1.8,1],
['floor_wood',2,1],['plaster',2.5,1],['wallpaper',1.2,1],['tile_white',1.2,1],['tile_checker',1.6,0],['carpet',1.2,1],['ceiling',2.4,1],
['wood_grain',1,1],['wood_worn',1.2,1],['painted_wood',1.2,1],['fabric',.6,1],['leather',.8,1],['metal_brushed',.8,1],['metal_painted',1,1],['rust',1.2,0],['plastic',1,1],['cardboard',1,0],['broken_wood',.6,0],['rug',1.6,0],['books',.8,0],['rubber',.6,1],['paper',.8,1],
['bark_pine',1.4,0],['bark_birch',1.2,0],['rock',1.5,0],['moss',1.2,0]
].map(([n,m,t])=>({n,m,t}));
export const LI=Object.fromEntries(LAYERS.map((l,i)=>[l.n,i]));
