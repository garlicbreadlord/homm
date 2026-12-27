# python3 tools/pack_pics.py in-dir     in-dir/<tab>/<id>.png, made by tools/pics.mjs, become assets/icons/icons_<sheet>.webp, four sheets
# in all, and src/piclist.js, which says where each one lies. Sheets that in-dir has nothing for stay as they were.
# With --add the pictures go behind (or in place of) what the sheets already hold, so that new things need no new photographs of the old ones.
import sys,os,glob,json,re
from PIL import Image
root=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');src=sys.argv[1];out=os.path.join(root,'assets','icons');js=os.path.join(root,'src','piclist.js');os.makedirs(out,exist_ok=True)
S=json.loads(re.search(r'SHEETS=(\{.*\});',open(js).read(),re.S).group(1)) if os.path.exists(js) else {}
# A page on claude.ai holds 512 files in all, so there are four sheets and no more
SHEET={'weapons':'weapons','vehicles':'vehicles','props':'home','pocket':'home','build':'home','street':'world','plants':'world','houses':'world','creatures':'world'}
for sheet in sorted(set(SHEET.values())):
    L=[f for d,s in SHEET.items() if s==sheet for f in sorted(glob.glob(os.path.join(src,d,'*.png')))]
    if not L:continue
    if '--add' in sys.argv and sheet in S:
        o=S[sheet];w,h=(320,240) if sheet in('weapons','vehicles') else (192,144);n=o['cols'];ids=o['ids'];new=[os.path.basename(f)[:-4] for f in L];ids+=[i for i in new if i not in ids];rows=-(-len(ids)//n);f=os.path.join(out,'icons_'+sheet+'.webp');A=Image.new('RGBA',(n*w,rows*h));A.paste(Image.open(f).convert('RGBA'),(0,0))
        for p,i in zip(L,new):
            k=ids.index(i);A.paste((0,0,0,0),(k%n*w,k//n*h,k%n*w+w,k//n*h+h));A.paste(Image.open(p).convert('RGBa').resize((w-4,h-4),Image.LANCZOS).convert('RGBA'),(k%n*w+2,k//n*h+2))
        A.save(f,quality=88,method=6,alpha_quality=92);o['rows']=rows;print(sheet,'+',len(L),A.size,os.path.getsize(f)//1024,'KB');continue
    big=sheet in('weapons','vehicles');w,h=(320,240) if big else (192,144);cols=max(1,min(len(L),4096//w,round((len(L)*.75)**.5+.5)));A=Image.new('RGBA',(cols*w,-(-len(L)//cols)*h))
    for i,f in enumerate(L):
        im=Image.open(f).convert('RGBa').resize((w-4,h-4),Image.LANCZOS).convert('RGBA');A.paste(im,(i%cols*w+2,i//cols*h+2))
    f=os.path.join(out,'icons_'+sheet+'.webp');A.save(f,quality=84,method=6,alpha_quality=90);S[sheet]={'cols':cols,'rows':-(-len(L)//cols),'ids':[os.path.basename(f)[:-4] for f in L]};print(sheet,len(L),A.size,os.path.getsize(f)//1024,'KB')
open(js,'w').write('// Written by tools/pack_pics.py: which photograph lies where in assets/icons/icons_<sheet>.webp\nexport const SHEETS='+json.dumps(S,separators=(',',':'))+';\n')
