# Assembles ../index.html from the parts in this folder. Run: python3 src/asm.py
import os
d=os.path.dirname(os.path.abspath(__file__))+'/'
r=lambda f:open(d+f).read()
parts=['head.part','html.part', 'data.js', 'svg.part', 'core.js', 'build.js', 'furn.js', 'furn_extra.js', 'furn_extra2.js', 'art.js', 'decor.js', 'lived.js', 'yard.js', 'builder.js', 'land.js','world.js', 'ui.js', 'draw.js', 'loader.js', 'partpop.js', 'walls.js', 'overview.js', 'addr.js', 'extra.js', 'pages.js']
out=''.join(r(f) for f in parts)
open(d+'../index.html','w').write(out)
print(len(out),'bytes written to index.html')
