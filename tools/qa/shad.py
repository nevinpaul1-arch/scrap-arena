import asyncio, io, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
OUT=sys.argv[1] if len(sys.argv)>1 else '/home/claude/shots/shad.png'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx=await b.new_context(viewport={'width':858,'height':395}, is_mobile=True, has_touch=True, device_scale_factor=2); pg=await ctx.new_page(); ev=pg.evaluate; tiles=[]
        await pg.goto(URL+'&cartest=cruiser'); await pg.wait_for_function("window.__ct && window.__ct.P", timeout=20000); await pg.wait_for_timeout(1500)
        await ev("document.getElementById('carTest').style.display='none'")
        async def snap(name,x,y,half=80):
            await ev(f"window.__camLock=[{x},{y}]"); await pg.wait_for_timeout(600)
            im=Image.open(io.BytesIO(await pg.screenshot())); w,h=im.size; s=int(h*half/395)
            t=im.crop((w//2-int(s*1.5),h//2-s,w//2+int(s*1.5),h//2+s)); t.thumbnail((450,300)); tiles.append((name,t))
        for i in range(4):
            await ev(f"__sa.setArenaNow({i})"); await pg.wait_for_timeout(900)
            await ev("(()=>{const P=__ct.P;P.x=-500;P.y=-500;})()")
            hz=await ev("(()=>{const h=__sa.haz;return {b:h.barrels.map(o=>[o.x,o.y]),g:__sa.lay.groups.map(g=>[g.k,g.x,g.y])}})()")
            seen=set()
            for k,x,y in hz['g']:
                if k in seen: continue
                seen.add(k); await snap(f'{i} {k}',x,y)
            if hz['b']: await snap(f'{i} barrel',*hz['b'][0],50)
            if i==3: await snap('depot tires',350,330,80); await snap('depot crushed',620,560,80)
        cols=4; W=450; Hh=300; rows=(len(tiles)+cols-1)//cols
        out=Image.new('RGB',(cols*(W+6),rows*(Hh+20)),(25,25,28)); d=ImageDraw.Draw(out)
        for i,(n,t) in enumerate(tiles): x=(i%cols)*(W+6); y=(i//cols)*(Hh+20); out.paste(t,(x,y+18)); d.text((x+4,y+3),n,fill=(255,255,255))
        out.save(OUT); await b.close()
asyncio.run(main())
