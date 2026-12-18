<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script>
{
const $=i=>document.getElementById(i);
const O='#ffc79a',K='#000',Wh='#fff';
const steps=['Home','Address','Homes','Design','Price'];
const ids=['hero','s1','s2','s3','s6','sw','sh'];
const styles={brown:{n:'Brownstone'}};
const RS={
 greek:{n:'Greek Revival',d:'Flat roof, dentiled cornice, columned doorway. 1830s Manhattan.',fl:3,base:.6,mat:'brick',fc:'#8b3a2b',tc:'#f4f2ec',dc:'#1a1a1a',roof:'flat',cor:'dentil',win:'lintel',door:{ped:1,tran:1}},
 federal:{n:'Federal',d:'Brick, pitched roof with dormers, fanlight door. Early 1800s.',fl:2,base:.6,mat:'brick',fc:'#a65a48',tc:'#f4f2ec',dc:'#24382c',roof:'pitch',cor:'simple',win:'lintel',door:{fan:1}},
 brown:{n:'Brownstone',d:'High stoop, arched windows, bracketed cornice. The Brooklyn classic.',fl:3,base:1.7,mat:'stone',fc:'#6b4636',tc:'#3b2a1e',dc:'#8a5a33',roof:'flat',cor:'bracket',win:'arch',door:{arch:1},fence:1},
 italianate:{n:'Italianate',d:'Tall arched windows with hoods, corner quoins, heavy brackets.',fl:3,base:1.4,mat:'brick',fc:'#b8946a',tc:'#f4f2ec',dc:'#5a3520',roof:'flat',cor:'bracket',win:'arch',hood:1,quoin:1,door:{arch:1},fence:1},
 empire:{n:'Second Empire',d:'A slate mansard roof with dormers on a brick house.',fl:2,base:.9,mat:'brick',fc:'#8b3a2b',tc:'#e9dfc5',dc:'#1a1a1a',roof:'mansard',cor:'simple',win:'lintel',door:{tran:1}},
 roman:{n:'Romanesque Revival',d:'Rough stone, deep round arches and a rounded bay.',fl:3,base:1.2,mat:'rough',fc:'#8c5a43',tc:'#3b2a1e',dc:'#5a3520',roof:'flat',cor:'simple',win:'arch',bay:'round',door:{arch:1}},
 queen:{n:'Queen Anne',d:'A square bay, mixed colors and a gable on top.',fl:3,base:1,mat:'brick',fc:'#94523f',tc:'#e9dfc5',dc:'#24382c',roof:'gable',gh:3,win:'lintel',bay:'square',door:{tran:1}},
 gothic:{n:'Gothic Revival',d:'Pointed-arch windows and a crenellated parapet.',fl:3,base:.8,mat:'stone',fc:'#b9b1a0',tc:'#5a4632',dc:'#5e1f1c',roof:'flat',cor:'cren',win:'point',door:{point:1}},
 colonial:{n:'Colonial Revival',d:'Symmetrical red brick with black shutters and a pedimented door.',fl:3,base:.6,mat:'brick',fc:'#a65a48',tc:'#f4f2ec',dc:'#1a1a1a',roof:'flat',cor:'dentil',win:'lintel',shut:1,door:{ped:1}},
 deco:{n:'Art Deco',d:'Vertical piers, dark spandrels and a stepped parapet.',fl:4,base:0,mat:'stone',fc:'#e2d6bd',tc:'#2c2c2c',dc:'#c49a4a',roof:'flat',cor:'deco',win:'rect',door:{tran:1}},
 tudor:{n:'Tudor',d:'Steep front gable, half-timbering, leaded casements.',fl:2,base:.2,mat:'stucco',fc:'#ece2c6',tc:'#3b2a1e',dc:'#8a5a33',roof:'gable',gh:4.2,win:'case',door:{arch:1},timber:1},
 dutch:{n:'Dutch Colonial',d:'A stepped gable facing the street, like old New Amsterdam.',fl:3,base:.4,mat:'brick',fc:'#7d3527',tc:'#f4f2ec',dc:'#24382c',roof:'step',win:'lintel',shut:1,door:{}},
 modern:{n:'Modernist',d:'Smooth render, ribbon windows, no ornament.',fl:3,base:0,mat:'stucco',fc:'#f2f0ea',tc:'#1a1a1a',dc:'#1a1a1a',roof:'flat',cor:'coping',win:'ribbon',door:{}},
 mcm:{n:'Mid-century modern',d:'White brick, long glass bands, wood slats and a bright door.',fl:2,base:0,mat:'brick',fc:'#ebe6dc',tc:'#2c2c2c',dc:'#ff6a00',roof:'flat',cor:'coping',win:'ribbon',slats:1,door:{}},
 contemp:{n:'Contemporary',d:'Warm wood cladding, black frames, big glass.',fl:3,base:0,mat:'wood',fc:'#8a5a33',tc:'#1a1a1a',dc:'#1a1a1a',roof:'flat',cor:'coping',win:'ribbon',door:{glass:1}},
 brut:{n:'Brutalist',d:'Board-formed concrete, deep window boxes, heavy roof slab.',fl:3,base:0,mat:'concrete',fc:'#8d8f8f',tc:'#8d8f8f',dc:'#1a1a1a',roof:'flat',cor:'slab',win:'deep',door:{}},
 fairy:{n:'Fairy tale',d:'Steep gable, round window, turret and a crooked chimney.',fl:2,base:.2,mat:'stucco',fc:'#e6cf86',tc:'#f4f2ec',dc:'#9c2a22',roof:'gable',gh:5.6,win:'arch',door:{arch:1},turret:1}
};
const SS={
 trad:{n:'Traditional two-story',d:'The classic family home: lap siding, shutters, a covered entry and an attached two-car garage.',fl:2,base:.4,mat:'vinyl',fc:'#c9c4b5',tc:'#f4f2ec',dc:'#22304a',rc:'#3a3a3c',rk:'ashingle',roof:'gable',p:.6,o:.35,win:'grid',shut:1,garage:1},
 midcentury:{n:'Mid-century modern',d:'Low roof with deep eaves, walls of glass, a stone chimney and a carport.',fl:1,base:.3,mat:'wood',fc:'#7a5236',tc:'#f2efe6',dc:'#e07a2a',rc:'#2c2c2e',roof:'gable',p:.18,o:1.4,win:'picture',carport:1,chim:'side'},
 ranch:{n:'Ranch',d:'One long story, a low hip roof and an attached garage.',fl:1,base:.3,mat:'brick',fc:'#a65a48',tc:'#f4f2ec',dc:'#24382c',rc:'#4b4c50',roof:'hip',p:.35,o:.5,win:'grid',shut:1,garage:1,chim:'brick'},
 craftsman:{n:'Craftsman bungalow',d:'Shingles, a deep porch on tapered columns, low gables.',fl:1,base:.6,mat:'shingle',fc:'#6f7d63',tc:'#e9dfc5',dc:'#8a5a33',rc:'#3f3a35',roof:'gable',p:.45,o:.9,win:'grid',porch:'full',cross:1,taper:1},
 cape:{n:'Cape Cod',d:'A steep roof with dormers, white clapboard and shutters.',fl:1,base:.4,mat:'wood',fc:'#f2f0ea',tc:'#f4f2ec',dc:'#22304a',rc:'#4b4c50',roof:'gable',p:1,o:.3,win:'grid',shut:1,dorm:2,chim:'brick'},
 colonial:{n:'Colonial',d:'Two stories, perfectly symmetrical, with shutters and a pediment door.',fl:2,base:.4,mat:'wood',fc:'#e6cf86',tc:'#f4f2ec',dc:'#1a1a1a',rc:'#3a3a3a',roof:'gable',p:.55,o:.3,win:'grid',shut:1,chim:'ends',door:{ped:1}},
 dutchc:{n:'Dutch Colonial',d:'A barn-like gambrel roof with a long shed dormer.',fl:1,base:.4,mat:'wood',fc:'#8d9aa3',tc:'#f4f2ec',dc:'#9c2a22',rc:'#3a3a3a',roof:'gambrel',o:.3,win:'grid',shut:1},
 victorian:{n:'Victorian',d:'A painted lady with a turret, a cross gable and a big porch.',fl:2,base:.6,mat:'shingle',fc:'#3f6f6a',tc:'#f2e6c8',dc:'#7a2e24',rc:'#3c3c40',roof:'gable',p:.9,o:.4,win:'grid',turret:1,cross:1,porch:'full'},
 tudor:{n:'Tudor',d:'Steep cross gables, white stucco and dark half-timbering.',fl:2,base:.3,mat:'stucco',fc:'#f1ece0',tc:'#4a3426',dc:'#5a3520',rc:'#3c3c40',roof:'gable',p:1.1,o:.3,win:'case',cross:1,timber:1,chim:'brick',door:{arch:1}},
 spanish:{n:'Spanish Colonial',d:'White stucco, a red tile roof and an arched loggia.',fl:1,base:.2,mat:'stucco',fc:'#f1e8d8',tc:'#5a3520',dc:'#5a3520',rc:'#b5653d',rk:'tile',roof:'hip',p:.3,o:.5,win:'arch',loggia:1,door:{arch:1}},
 medit:{n:'Mediterranean',d:'Two-story stucco with a tile hip roof, arches and a balcony.',fl:2,base:.2,mat:'stucco',fc:'#e8cfa5',tc:'#f4f2ec',dc:'#5a3520',rc:'#b5653d',rk:'tile',roof:'hip',p:.35,o:.6,win:'arch',bal:1,door:{arch:1}},
 farm:{n:'Modern farmhouse',d:'White board and batten, black windows, a metal roof and a big porch.',fl:2,base:.5,mat:'board',fc:'#f4f2ec',tc:'#1a1a1a',dc:'#1a1a1a',rc:'#2c2c2e',rk:'metal',roof:'gable',p:.9,o:.4,win:'grid',porch:'full',chim:'brick'},
 prairie:{n:'Prairie',d:'Strong horizontal lines, a low hip roof and very deep overhangs.',fl:2,base:.3,mat:'stucco',fc:'#d9c3a0',tc:'#5a3520',dc:'#5a3520',rc:'#4b4c50',roof:'hip',p:.2,o:1.6,win:'ribbon',band:1},
 intl:{n:'International style',d:'A white box with a flat roof, ribbon windows and a roof terrace.',fl:2,base:.2,mat:'stucco',fc:'#f2f0ea',tc:'#1a1a1a',dc:'#1a1a1a',roof:'flat',o:.2,win:'ribbon',rail:1},
 contemp:{n:'Contemporary',d:'Wood and dark metal under one sloped shed roof.',fl:2,base:.2,mat:'wood',fc:'#a0714a',tc:'#1a1a1a',dc:'#1a1a1a',rc:'#2c2c2e',rk:'metal',roof:'shed',p:.15,o:.6,win:'picture'},
 log:{n:'Log cabin',d:'Round logs, a stone chimney and a front porch.',fl:1,base:.5,mat:'log',fc:'#8a5a33',tc:'#5a3520',dc:'#5a3520',rc:'#4a5040',roof:'gable',p:.6,o:.7,win:'grid',porch:'full',chim:'side'},
 french:{n:'French provincial',d:'Limestone walls, a tall steep hip roof, dormers and shutters.',fl:2,base:.4,mat:'stone',fc:'#d8cdb5',tc:'#f4f2ec',dc:'#3c4d63',rc:'#3c3c40',roof:'hip',p:1.1,o:.3,win:'grid',shut:1,dorm:3},
 cottage:{n:'Storybook cottage',d:'A swooping steep gable, a round door and a crooked chimney.',fl:1,base:.3,mat:'stucco',fc:'#e6cf86',tc:'#5a3520',dc:'#9c2a22',rc:'#5a4632',roof:'gable',p:1.3,o:.4,win:'case',cross:1,round:1,chim:'crook',door:{arch:1}},
 brutal:{n:'Brutalist',d:'Board-formed concrete, deep window boxes and a heavy roof slab.',fl:2,base:.2,mat:'concrete',fc:'#8d8f8f',tc:'#8d8f8f',dc:'#1a1a1a',roof:'flat',o:1.2,win:'deep'}
};
const MATS={brick:'Brick',stone:'Brownstone',limestone:'Limestone',rough:'Rough-cut stone',field:'Fieldstone',stucco:'Stucco',concrete:'Board-formed concrete',wood:'Clapboard',vinyl:'Lap siding',board:'Board and batten',shingle:'Cedar shingles',log:'Logs',panel:'Fiber cement panels',metalc:'Metal panels'};
const MATK={limestone:'stone',metalc:'metal'};
const RMATS={slate:'Slate',ashingle:'Asphalt shingles',shake:'Cedar shakes',metal:'Standing-seam metal',tile:'Clay tile'};
const WX={summer:['Summer day','#8fd0ff','#6fbf5a'],spring:['Spring day','#bfe6ff','#f2b8c6'],fall:['Fall day','#ffd2a8','#d9822b'],winter:['Winter day','#dfe9f1','#9a8f80'],snow:['Snowy day','#e8edf2','#ffffff'],rain:['Rainy day','#9aa3ab','#5d7386']};
const RECS={
 trad:[['vinyl','wood','brick','board'],['ashingle','metal','shake'],['#c9c4b5','#f2f0ea','#8d9aa3','#d8cdb5','#6f7d63'],['#f4f2ec','#e9dfc5'],['#22304a','#1a1a1a','#9c2a22','#24382c']],
 greek:[['brick','stone','limestone'],0,['#8b3a2b','#a65a48','#7d3527','#d8cdb5'],['#f4f2ec','#e9dfc5','#1a1a1a'],['#1a1a1a','#24382c','#5e1f1c']],
 federal:[['brick','wood','stucco'],['slate','ashingle','shake'],['#a65a48','#8b3a2b','#b8946a','#f2f0ea'],['#f4f2ec','#e9dfc5'],['#24382c','#1a1a1a','#9c2a22','#22304a']],
 brown:[['stone','brick','limestone'],0,['#6b4636','#5d3f30','#7a5236','#8c5a43'],['#3b2a1e','#1a1a1a','#5a4632'],['#8a5a33','#3b2a1e','#1a1a1a']],
 italianate:[['brick','stone','stucco'],0,['#b8946a','#8b3a2b','#d8cdb5','#6b4636'],['#f4f2ec','#e9dfc5','#3b2a1e'],['#5a3520','#1a1a1a','#24382c']],
 empire:[['brick','stone','stucco'],['slate','metal'],['#8b3a2b','#d8cdb5','#5d7386','#ece2c6'],['#e9dfc5','#f4f2ec','#1a1a1a'],['#1a1a1a','#5e1f1c','#22304a']],
 roman:[['rough','stone','brick'],0,['#8c5a43','#8a6a4a','#6b4636','#a65a48'],['#3b2a1e','#5a4632'],['#5a3520','#3b2a1e']],
 queen:[['brick','shingle','wood'],['slate','ashingle','shake'],['#94523f','#3f6f6a','#c99a2e','#8c7fa6'],['#e9dfc5','#f4f2ec','#5e1f1c'],['#24382c','#7a2e24','#c99a2e']],
 gothic:[['limestone','stone','rough'],0,['#b9b1a0','#8d8f8f','#d8cdb5'],['#5a4632','#3b2a1e'],['#5e1f1c','#3b2a1e']],
 colonial:[['brick','wood'],0,['#a65a48','#8b3a2b','#f2f0ea'],['#f4f2ec'],['#1a1a1a','#24382c','#22304a']],
 deco:[['limestone','stucco','brick'],0,['#e2d6bd','#d8cdb5','#ece2c6','#8d8f8f'],['#2c2c2c','#c49a4a'],['#c49a4a','#1a1a1a']],
 tudor:[['stucco','brick'],['slate','shake'],['#ece2c6','#f2f0ea','#e6cf86'],['#3b2a1e','#1a1a1a'],['#8a5a33','#3b2a1e']],
 dutch:[['brick'],['slate','ashingle'],['#7d3527','#8b3a2b','#a65a48'],['#f4f2ec'],['#24382c','#9c2a22','#1a1a1a']],
 modern:[['stucco','concrete','panel','metalc'],0,['#f2f0ea','#8d8f8f','#3a3a3a'],['#1a1a1a','#8d8f8f'],['#1a1a1a','#ff6a00']],
 mcm:[['brick','panel','wood','stucco'],0,['#ebe6dc','#f2f0ea','#3a3a3a'],['#2c2c2c','#5a4632'],['#ff6a00','#2f6f6a','#e0b43a']],
 contemp:[['wood','panel','metalc','concrete'],0,['#8a5a33','#7a5236','#3a3a3a','#8d8f8f'],['#1a1a1a'],['#1a1a1a','#8a5a33']],
 brut:[['concrete'],0,['#8d8f8f','#a8a49b','#6f7172'],['#8d8f8f'],['#1a1a1a']],
 fairy:[['stucco','field','shingle'],['shake','slate','tile'],['#e6cf86','#ece2c6','#d9a99b'],['#f4f2ec','#5a3520'],['#9c2a22','#2f6f6a','#e0b43a']],
 midcentury:[['wood','board','panel','brick','field'],['ashingle','metal'],['#7a5236','#a0714a','#3a3a3a','#ece2c6'],['#f2efe6','#1a1a1a'],['#e07a2a','#2f6f6a','#e0b43a','#c99a2e']],
 ranch:[['brick','vinyl','wood','field'],['ashingle','metal'],['#a65a48','#b8946a','#f2f0ea','#8d9aa3'],['#f4f2ec'],['#24382c','#22304a','#9c2a22']],
 craftsman:[['shingle','wood','board'],['ashingle','shake'],['#6f7d63','#8a6a4a','#5d7386','#c99a2e'],['#e9dfc5','#f4f2ec'],['#8a5a33','#5e1f1c']],
 cape:[['wood','shingle','vinyl'],['ashingle','shake'],['#f2f0ea','#8d9aa3','#d9c3a0'],['#f4f2ec'],['#22304a','#9c2a22','#1a1a1a']],
 colonial2:[['wood','vinyl','brick'],['ashingle','slate'],['#e6cf86','#f2f0ea','#8d9aa3','#a65a48'],['#f4f2ec'],['#1a1a1a','#24382c','#22304a']],
 dutchc:[['wood','shingle','vinyl'],['ashingle','shake'],['#8d9aa3','#f2f0ea','#e6cf86'],['#f4f2ec'],['#9c2a22','#1a1a1a']],
 victorian:[['shingle','wood'],['slate','ashingle'],['#3f6f6a','#8c7fa6','#c99a2e','#d9a99b'],['#f2e6c8','#f4f2ec','#7a2e24'],['#7a2e24','#24382c','#c99a2e']],
 tudor2:[['stucco','brick','field'],['slate','shake'],['#f1ece0','#ece2c6','#e6dcc8'],['#4a3426','#3b2a1e','#1a1a1a'],['#5a3520','#3b2a1e']],
 spanish:[['stucco'],['tile'],['#f1e8d8','#ece2c6','#e8cfa5'],['#5a3520','#2f6f6a'],['#5a3520','#2f6f6a']],
 medit:[['stucco','limestone'],['tile'],['#e8cfa5','#f1e8d8','#d9a99b'],['#f4f2ec','#5a3520'],['#5a3520','#22304a']],
 farm:[['board','wood','vinyl'],['metal','ashingle'],['#f4f2ec','#3a3a3a','#8d9aa3'],['#1a1a1a','#f4f2ec'],['#1a1a1a','#8a5a33']],
 prairie:[['stucco','brick','wood'],['ashingle','tile'],['#d9c3a0','#b8946a','#ece2c6'],['#5a4632','#3b2a1e'],['#5a3520']],
 intl:[['stucco','panel','concrete'],0,['#f2f0ea','#ece2c6'],['#1a1a1a'],['#1a1a1a','#ff6a00']],
 contemp2:[['wood','panel','metalc','board'],['metal'],['#a0714a','#3a3a3a','#8d8f8f'],['#1a1a1a'],['#1a1a1a','#8a5a33']],
 log:[['log'],['metal','shake','ashingle'],['#8a5a33','#a0714a','#6b4a2f'],['#5a3520'],['#5a3520','#9c2a22']],
 french:[['limestone','stucco','brick'],['slate'],['#d8cdb5','#ece2c6','#f2f0ea'],['#f4f2ec'],['#3c4d63','#24382c','#1a1a1a']],
 cottage:[['stucco','field','brick'],['shake','slate'],['#e6cf86','#ece2c6','#d9a99b'],['#5a3520','#f4f2ec'],['#9c2a22','#2f6f6a']],
 brutal:[['concrete'],0,['#8d8f8f','#a8a49b'],['#8d8f8f'],['#1a1a1a']]};
Object.assign(SS,{
 georgian:{...SS.colonial,n:'Georgian',d:'Red brick, a hipped roof and a centered door. Formal and timeless.',mat:'brick',fc:'#9a4a38',tc:'#f4f2ec',dc:'#1a1a1a',roof:'hip',shut:0},
 greekrev:{...SS.colonial,n:'Greek Revival',d:'Crisp white clapboard, wide trim and a bold front door. Classic New England.',fc:'#f4f2ec',tc:'#f4f2ec',dc:'#1a1a1a'},
 shinglest:{...SS.cape,n:'Shingle style',d:'Weathered cedar shingles and white trim, like a summer house by the sea.',mat:'shingle',fc:'#9a8a74',tc:'#f4f2ec',dc:'#2b4a6f'},
 coastal:{...SS.cape,n:'Coastal cottage',d:'Soft blue siding, white trim and a sunny door. Small and cheerful.',mat:'vinyl',fc:'#a9c4d6',tc:'#f4f2ec',dc:'#e0b43a'}});
Object.assign(RECS,{georgian2:RECS.colonial2,greekrev2:RECS.colonial2,shinglest2:RECS.cape2||RECS.cape,coastal2:RECS.cape2||RECS.cape});
const rec=(t,k)=>RECS[t==='sub'&&RECS[k+'2']?k+'2':k]||RECS.brown;
const IWCOL=[['Warm white','#f4efe6'],['Bright white','#fbfbf8'],['Greige','#d9d2c5'],['Sage','#c9d3c0'],['Pale blue','#d6e2ea'],['Blush','#ecd9d2'],['Butter','#f1e6c2'],['Clay','#c98f72'],['Olive','#8c8a5a'],['Navy','#2f3c55'],['Forest','#33463a'],['Charcoal','#45474a']];
const IFCOL=[['Walnut','#5a3a24'],['Oak','#b08a5e'],['Light oak','#d8c3a0'],['Teak','#8a5a36'],['Ebony','#2e2620'],['Whitewash','#e6dfd2'],['Gray oak','#9a948a'],['Concrete','#9b9893']];
const FCOL=[['Red brick','#8b3a2b'],['Rose brick','#a65a48'],['Tan','#b8946a'],['Brownstone','#6b4636'],['Limestone','#d8cdb5'],['Cream','#ece2c6'],['White','#f2f0ea'],['Gray','#8d8f8f'],['Charcoal','#3a3a3a'],['Black','#1e1e1e'],['Navy','#2c3a4f'],['Slate blue','#5d7386'],['Teal','#3f6f6a'],['Sage','#8a9a7b'],['Olive','#6b6b3a'],['Butter','#e6cf86'],['Mustard','#c99a2e'],['Blush','#d9a99b'],['Barn red','#8f2f24'],['Orange','#e8792e'],['Walnut','#7a5236'],['Lavender','#8c7fa6']];
const TCOL=[['White','#f4f2ec'],['Cream','#e9dfc5'],['Black','#1a1a1a'],['Bronze','#5a4632'],['Dark green','#24382c'],['Gray','#8d8f8f'],['Oxblood','#5e1f1c'],['Dark brown','#3b2a1e'],['Navy','#22304a'],['Teal','#2f6f6a'],['Gold','#c49a4a'],['Orange','#ff6a00']];
const DCOL=[...TCOL,['Oak','#8a5a33'],['Red','#9c2a22'],['Blue','#2b4a6f'],['Yellow','#e0b43a']];
const RCOL=[['Slate','#4b4c50'],['Charcoal','#2c2c2e'],['Weathered wood','#6f6457'],['Terracotta','#b5653d'],['Copper green','#5f8f7e'],['Red','#7a2e24'],['Black','#161616'],['Tan','#a08a6c'],['Blue','#3c4d63'],['Moss','#4a5040']];
const THEMES={
 mcm:{n:'Mid-century modern',floor:'#8a5a36',wall:'#f3eee4',wood:'#5a3520',metal:'#c49a4a',fabric:'#d39a2c',accent:'#2f6f6a',cab:'#2f6f6a',top:'#ece9e2',rug:'#e9e1cf',shade:'#f4f1ea',pot:'#b5653d',v:{sofa:0,armchair:0,dining:2,coffee:0,side:1,chair:1,floorlamp:0,tablelamp:0,pendant:2,bed:0,plant:0,rug:0}},
 scandi:{n:'Scandinavian',floor:'#d8c3a0',wall:'#fafafa',wood:'#c49a64',metal:'#222222',fabric:'#d9d6cf',accent:'#93a38a',cab:'#f1efe9',top:'#c49a64',rug:'#efece6',shade:'#f4f1ea',pot:'#f1efe9',v:{sofa:1,armchair:1,dining:1,coffee:2,side:1,chair:0,floorlamp:1,tablelamp:1,pendant:0,bed:1,plant:1,rug:1}},
 industrial:{n:'Industrial loft',floor:'#7b7a77',fk:'concrete',wall:'#c9c4bd',wood:'#5a3a24',metal:'#1d1d1d',fabric:'#6b4a2f',accent:'#3a3a3a',cab:'#2b2b2b',top:'#8d8f8f',rug:'#5d5752',shade:'#1f1f1f',pot:'#9a9894',v:{sofa:3,armchair:1,dining:0,coffee:1,side:0,chair:0,floorlamp:2,tablelamp:1,pendant:0,bed:0,plant:1,rug:0}},
 traditional:{n:'Traditional',floor:'#5c3a22',wall:'#e8dcc4',wood:'#4a2a18',metal:'#b08d57',fabric:'#25344f',accent:'#8f3b22',cab:'#f1efe9',top:'#3a3a3a',rug:'#7a2e24',shade:'#efe4cc',pot:'#f1efe9',v:{sofa:2,armchair:2,dining:0,coffee:1,side:0,chair:2,floorlamp:2,tablelamp:1,pendant:1,bed:2,plant:0,rug:0}},
 japandi:{n:'Japandi',floor:'#c9ad85',wall:'#efe9df',wood:'#8a6a4a',metal:'#2a2a2a',fabric:'#bfb5a5',accent:'#3a3a3a',cab:'#d8cbb5',top:'#3a3a3a',rug:'#d9d0c1',shade:'#f4f1ea',pot:'#3a3a3a',v:{sofa:1,armchair:1,dining:1,coffee:2,side:1,chair:0,floorlamp:2,tablelamp:2,pendant:1,bed:0,plant:1,rug:1}},
 boho:{n:'Bohemian',floor:'#a0714a',wall:'#efe2cc',wood:'#7a4b2a',metal:'#b08d57',fabric:'#b5523b',accent:'#2b6e5a',cab:'#2b6e5a',top:'#ece9e2',rug:'#9c4a2e',shade:'#e6cf86',pot:'#b5653d',v:{sofa:0,armchair:2,dining:1,coffee:2,side:1,chair:2,floorlamp:1,tablelamp:2,pendant:1,bed:1,plant:2,rug:1}},
 base:{n:'Base materials',floor:'#c4beb3',fk:'flat',wall:'#efeeea',wood:'#1d1d1d',metal:'#1d1d1d',fabric:'#f4f4f2',accent:'#f4f4f2',cab:'#f4f4f2',top:'#1d1d1d',rug:'#9a9894',shade:'#ffffff',pot:'#f4f4f2',v:{sofa:1,armchair:1,dining:0,coffee:1,side:0,chair:0,floorlamp:2,tablelamp:1,pendant:0,bed:0,plant:1,rug:0}}
};
const PAL={
 fabric:[['Mustard','#d39a2c'],['Teal','#2f6f6a'],['Orange','#d9622b'],['Olive','#6b6b3a'],['Cream','#e9e1cf'],['Charcoal','#3a3a3a'],['Rust','#8f3b22'],['Navy','#25344f'],['Blush','#d8a7a0'],['Sage','#93a38a'],['Cognac','#8a4f2a'],['White','#f4f4f2']],
 wood:[['Walnut','#5a3520'],['Teak','#8a5a33'],['Oak','#c49a64'],['Cherry','#7a3826'],['White','#f1efe9'],['Black','#1f1f1f'],['Teal','#2f6f6a'],['Orange','#d9622b']],
 cab:[['White','#f1efe9'],['Teal','#2f6f6a'],['Sage','#93a38a'],['Navy','#25344f'],['Black','#2b2b2b'],['Walnut','#5a3520'],['Oak','#c49a64'],['Terracotta','#b5653d']],
 shade:[['Linen','#f4f1ea'],['Brass','#c49a4a'],['Black','#1f1f1f'],['Orange','#ff6a00'],['Teal','#2f6f6a'],['Red','#9c2a22']],
 pot:[['Terracotta','#b5653d'],['White','#f1efe9'],['Black','#2b2b2b'],['Concrete','#9a9894'],['Teal','#2f6f6a']],
 rug:[['Cream','#e9e1cf'],['Rust','#9c4a2e'],['Gray','#9a9894'],['Navy','#25344f'],['Mustard','#d39a2c'],['Sage','#93a38a']],
 white:[['White','#f4f2ee'],['Black','#2b2b2b'],['Pink','#d8a7a0'],['Mint','#a9c9b6']]
};
const ROLE={elevator:'white',sofa:'fabric',armchair:'fabric',dining:'wood',coffee:'wood',side:'wood',chair:'wood',floorlamp:'shade',tablelamp:'shade',pendant:'shade',bed:'fabric',night:'wood',counter:'cab',island:'cab',credenza:'wood',shelf:'wood',plant:'pot',rug:'rug',tub:'white',toilet:'white',vanity:'cab',desk:'wood'};
const TROLE={armchair:'accent'};
const NAMES={sofa:'Sofa',armchair:'Armchair',dining:'Dining table',coffee:'Coffee table',side:'Side table',chair:'Chair',floorlamp:'Floor lamp',tablelamp:'Table lamp',pendant:'Pendant light',bed:'Bed',night:'Nightstand',counter:'Kitchen counter',island:'Kitchen island',credenza:'Credenza',shelf:'Bookshelf',plant:'Plant',rug:'Rug',tub:'Bathtub',toilet:'Toilet',vanity:'Vanity',desk:'Desk',elevator:'Home elevator'};
const P2=Math.PI/2,PI=Math.PI;
const DEFF={
 row:[['art',2.75,-3.2,0,-P2],['art',-1.88,-7,0,P2],['plant',2.35,-8.65,0],['art',1.05,-4.96,1,0],['art',1.05,-11.74,1,0],['plant',-1.3,-11.4,1],['art',-2.75,-7.5,2,P2],['art',1.05,-11.74,2,0],['rug',.5,-3,0],['sofa',.5,-4.4,0],['coffee',.5,-3,0],['armchair',-1.3,-2.6,0,P2],['armchair',2.3,-2.4,0,-P2],['side',2.3,-4.45,0],['tablelamp',2.3,-4.45,0,0,.58],['floorlamp',-1.55,-4.5,0],['credenza',-2.55,-2.5,0,P2],['tv',-2.72,-2.5,0,P2],['plant',2.35,-.65,0],
  ['dining',.45,-6.9,0],['chair',-.1,-6.3,0,PI],['chair',1,-6.3,0,PI],['chair',-.1,-7.5,0],['chair',1,-7.5,0],['pendant',.45,-6.9,0],
  ['counter',1.6,-11.48,0],['counter',2.48,-9.6,0,-P2],['island',.35,-9.5,0],['pendant',-.15,-9.5,0],['pendant',.85,-9.5,0],['plant',-1.5,-8.6,0],
  ['bed',1.05,-3.85,1],['night',-.3,-4.7,1],['night',2.4,-4.7,1],['tablelamp',-.3,-4.7,1,0,.62],['tablelamp',2.4,-4.7,1,0,.62],['rug',1.05,-2.6,1],['armchair',2.25,-.9,1,-2.3],['plant',-.3,-.6,1],
  ['desk',-1.75,-.6,1,PI],['chair',-1.75,-1.2,1],['shelf',-2.62,-3,1,P2],['tablelamp',-2.2,-.6,1,0,.76],
  ['tub',1.95,-7.1,1],['vanity',.35,-5.3,1,PI],['toilet',1.35,-5.32,1,PI],
  ['bed',1.05,-10.7,1],['night',-.3,-11.55,1],['night',2.4,-11.55,1],['tablelamp',-.3,-11.55,1,0,.62],['tablelamp',2.4,-11.55,1,0,.62],['credenza',1.05,-7.85,1,PI],['floorlamp',-.35,-8.05,1,PI],['plant',-2.4,-11.4,1],
  ['desk',1.05,-.6,2,PI],['chair',1.05,-1.2,2],['shelf',2.62,-2.8,2,-P2],['armchair',-.1,-3.6,2,P2*.5],['floorlamp',-.3,-4.5,2],['rug',1,-2.8,2],['record',2.55,-4.0,2,-P2],['plant',2.45,-5.15,2],['tablelamp',.6,-.6,2,0,.76],
  ['bed',1.05,-10.7,2,0],['night',-.3,-11.55,2],['night',2.4,-11.55,2],['tablelamp',-.3,-11.55,2,0,.62],['tablelamp',2.4,-11.55,2,0,.62],['armchair',2.2,-8.2,2,-2.4],['shelf',-2.62,-3,2,P2],['plant',-2.4,-11.4,2],['sofa',1.05,-7.0,2,0],['side',2.45,-6.4,2]],
 sub2:[['art',-5.74,-4.6,0,P2],['art',5.74,-1.6,0,-P2],['plant',-.6,-8.4,0],['art',-3.1,-4.18,1,0],['art',-3.1,-8.72,1,0],['art',5.74,-3.5,1,-P2],['rug',-2.4,-2.6,0],['sofa',-2.4,-3.9,0],['coffee',-2.4,-2.6,0],['armchair',-4.5,-2.4,0,P2],['armchair',-.3,-2.4,0,-P2],['floorlamp',-4.6,-4,0],['credenza',-5.55,-2.4,0,P2],['tv',-5.72,-2.4,0,P2],['plant',-5.4,-.6,0],['plant',1.05,-.6,0],
  ['counter',-4.5,-8.48,0],['counter',-2.2,-8.48,0],['island',-3.3,-6.6,0],['pendant',-3.8,-6.6,0],['pendant',-2.8,-6.6,0],
  ['dining',4.1,-7,0],['chair',3.55,-6.4,0,PI],['chair',4.65,-6.4,0,PI],['chair',3.55,-7.6,0],['chair',4.65,-7.6,0],['pendant',4.1,-7,0],
  ['armchair',3.4,-2.2,0,.5],['armchair',4.9,-2.2,0,-.5],['side',4.15,-1.6,0],['tablelamp',4.15,-1.6,0,0,.58],['shelf',5.62,-3.6,0,-P2],['rug',4.1,-2.4,0],['record',5.55,-1.7,0,-P2],
  ['bed',-3.1,-3.12,1],['night',-4.3,-3.95,1],['night',-1.9,-3.95,1],['tablelamp',-4.3,-3.95,1,0,.62],['tablelamp',-1.9,-3.95,1,0,.62],['plant',-5.4,-.6,1],
  ['tub',-4.85,-5.55,1],['vanity',-1.2,-4.5,1,PI],['toilet',-2.1,-4.52,1,PI],
  ['bed',-3.1,-7.66,1],['night',-4.3,-8.5,1],['night',-1.9,-8.5,1],['tablelamp',-4.3,-8.5,1,0,.62],['tablelamp',-1.9,-8.5,1,0,.62],['desk',-3.1,-6.4,1,PI],
  ['bed',4.68,-3.5,1,-P2],['night',5.35,-2.2,1],['night',5.35,-4.8,1],['tablelamp',5.35,-2.2,1,0,.62],['tablelamp',5.35,-4.8,1,0,.62],['armchair',3.2,-7.6,1,P2*.6],['floorlamp',3.0,-8.4,1],['rug',4.3,-3.5,1],['plant',2.9,-.6,1],['shelf',.9,-8.55,1,0]],
 sub:[['art',-5.74,-4.6,0,P2],['art',3.7,-4.48,0,0],['art',3.7,-8.72,0,0],['plant',-.6,-8.4,0],['plant',1.1,-4.2,0],['rug',-2.4,-2.6,0],['sofa',-2.4,-3.9,0],['coffee',-2.4,-2.6,0],['armchair',-4.5,-2.4,0,P2],['armchair',-.3,-2.4,0,-P2],['floorlamp',-4.6,-4,0],['credenza',-5.55,-2.4,0,P2],['tv',-5.72,-2.4,0,P2],['side',-.5,-3.9,0],['tablelamp',-.5,-3.9,0,0,.58],['plant',1.05,-.7,0],['plant',-5.4,-.6,0],
  ['counter',-4.5,-8.48,0],['counter',-2.2,-8.48,0],['island',-3.3,-6.6,0],['pendant',-3.8,-6.6,0],['pendant',-2.8,-6.6,0],
  ['dining',-.25,-6.5,0,P2],['chair',-.85,-6,0,P2],['chair',-.85,-7,0,P2],['chair',.35,-6,0,-P2],['chair',.35,-7,0,-P2],['pendant',-.25,-6.5,0],
  ['bed',3,-3.4,0],['night',1.95,-4.25,0],['tablelamp',1.95,-4.25,0,0,.62],['tub',5.35,-3.6,0,P2],['vanity',4.5,-4.24,0],['toilet',4.6,-2.55,0,PI],['rug',3,-2,0],['record',3.7,-.4,0,PI],['plant',5.4,-.6,0],['shelf',5.62,-1.6,0,-P2],
  ['bed',3.7,-7.72,0],['night',2.5,-8.55,0],['night',4.9,-8.55,0],['tablelamp',2.5,-8.55,0,0,.62],['tablelamp',4.9,-8.55,0,0,.62],['desk',5.45,-5.5,0,-P2],['chair',4.85,-5.5,0,P2],['floorlamp',5.45,-4.85,0,PI]]
};
let S={where:'out',step:0,addr:'',type:'row',style:'brown',mat:'stone',fc:'#6b4636',tc:'#3b2a1e',dc:'#8a5a33',rc:'#4b4c50',rm:'slate',gr:1,sh:0,sun:15,nm:'',em:'',ist:'mcm',m4:'tour',wx:'summer',warm:2900,bright:1,lampOn:1,hw:1,hd:1.15,lw:20,fy:-5,by:8,v:9,dw:'right',ds:'concrete',furn:{}};
const SD=()=>S.type==='row'?RS:SS;
const FIN=[['Walnut','#5a3520'],['Teak','#8a5a33'],['Oak','#c49a64'],['Black','#1f1f1f'],['White','#f1efe9'],['Brass','#c49a4a'],['Chrome','#c8ccd0']];
