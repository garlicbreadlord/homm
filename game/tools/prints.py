#!/usr/bin/env python3
"""The pictures of the opening screen: python3 tools/prints.py SHOTS_DIR
One sheet with the prints on the table (assets/icons/prints.webp, 3 x 2, in the order of PRINTS in src/ui.js) and the table itself
(assets/icons/table.webp, from "oak_veneer_01" of polyhaven.com, CC0). Shots come from the built game without the private faces."""
import sys
from PIL import Image, ImageEnhance
from pathlib import Path
src, out = Path(sys.argv[1]), Path(__file__).parent.parent / 'assets/icons'
W, H = 640, 572
#        file, middle of the crop (0..1), share of the height
SHOTS = [('free', .5, .5, 1), ('story', .5, .5, 1), ('royale', .5, .5, 1), ('worlds', .5, .5, 1), ('friends', .5, .5, 1), ('player', .5, .42, .62)]
sheet = Image.new('RGB', (W * 3, H * 2))
for i, (n, x, y, k) in enumerate(SHOTS):
    im = Image.open(src / f'{n}.jpg').convert('RGB'); h = im.height * k; w = h * W / H
    l = min(max(0, im.width * x - w / 2), im.width - w); t = min(max(0, im.height * y - h / 2), im.height - h)
    sheet.paste(im.crop((int(l), int(t), int(l + w), int(t + h))).resize((W, H), Image.LANCZOS), (i % 3 * W, i // 3 * H))
sheet.save(out / 'prints.webp', quality=82, method=6)
if (src / 'table.jpg').exists():
    t = Image.open(src / 'table.jpg').convert('RGB'); r, g, b = t.split()
    t = Image.merge('RGB', (r.point(lambda v: min(255, int(v * 1.4))), g.point(lambda v: min(255, int(v * 1.33))), b.point(lambda v: min(255, int(v * 1.22)))))
    ImageEnhance.Contrast(t).enhance(.78).save(out / 'table.webp', quality=72, method=6)
