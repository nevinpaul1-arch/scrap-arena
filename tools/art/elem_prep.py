from PIL import Image, ImageFilter
import numpy as np, os, json
S='/home/claude/incoming/elements/'; O='/home/claude/r3d/assets_el/'
def bbox(im): a=np.array(im)[...,3]; ys,xs=np.where(a>40); return [int(xs.min()),int(ys.min()),int(xs.max())+1,int(ys.max())+1]
info={}
def save(im, name, scale=.5):
    im=im.resize((max(1,round(im.width*scale)),max(1,round(im.height*scale))), Image.LANCZOS)
    im.save(O+name+'.webp','WEBP',quality=90,alpha_quality=95,method=6); info[name]={'w':im.width,'h':im.height,'bb':bbox(im)}
for g,files in [('hazards',['barrel','oil_1','oil_2','oil_3','puddle_1','puddle_2','puddle_3','crusher_base','crusher_base_warn','crusher_head','crusher_pillar']),
                ('pickups',['pickup_repair','pickup_armor','pickup_nitro','scrap_1','scrap_2','scrap_3','bomb']),
                ('optional',['spikes','goo','smoke'])]:
    for f in files: save(Image.open(S+f'{g}/{f}.png').convert('RGBA'), f)
# obstacles: same canvas, add the soft drop shadow the old art had baked in, keep 2.5x the old pixel size
for f in sorted(os.listdir(S+'obstacles')):
    if not f.endswith('.png') or f.startswith('elements'): continue
    im=Image.open(S+'obstacles/'+f).convert('RGBA'); W,H=im.size
    a=im.getchannel('A'); base=Image.new('RGBA',(W,H),(0,0,0,0)); L=max(W,H)*.5+H*.5
    def shad(dx,dy,blur,op):
        sh=Image.new('L',(W,H),0); sh.paste(a,(round(dx),round(dy))); sh=sh.filter(ImageFilter.GaussianBlur(max(1,blur))); return sh.point(lambda v:int(v*op))
    from PIL import ImageChops
    m=ImageChops.lighter(shad(L*.07,L*.035,L*.022,.42), shad(L*.012,L*.014,L*.01,.55))   # cast shadow to the right, contact shadow at the base
    base.putalpha(m); base.alpha_composite(im)
    base=base.resize((W//2,H//2),Image.LANCZOS); base.save(O+'obj_'+f[:-4]+'.webp','WEBP',quality=90,alpha_quality=95,method=6)
for k in ['crane','dozer','twin']:
    Image.open(S+f'optional/boss_{k}.png').convert('RGBA').resize((600,375),Image.LANCZOS).save(O+f'boss_{k}.webp','WEBP',quality=90,alpha_quality=95,method=6)
json.dump(info,open(O+'el_meta.json','w'),indent=0)
print({k:v for k,v in info.items() if k in ('barrel','bomb','pickup_repair','scrap_1','crusher_head')})
print('total KB', sum(os.path.getsize(O+f) for f in os.listdir(O))//1024)
