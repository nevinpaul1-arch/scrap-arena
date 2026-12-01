import asyncio, io
from playwright.async_api import async_playwright
from PIL import Image
async def shot(b, f, x, y):
    ctx=await b.new_context(viewport={'width':852,'height':393}, is_mobile=True, has_touch=True, device_scale_factor=3); pg=await ctx.new_page()
    await pg.goto(f'file:///home/claude/{f}?api=http://127.0.0.1:8787'); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
    await pg.evaluate("document.querySelector('#newsCard .nwX') && document.querySelector('#newsCard .nwX').click()")
    await pg.evaluate("document.getElementById('tHide').click()"); await pg.wait_for_timeout(300); await pg.evaluate("document.querySelector('#hsBots [data-n=\"1\"]').click(); document.getElementById('hsGo').click()")
    await pg.wait_for_function("__hr.HR.phase==='head'"); await pg.evaluate(f"window.__simK=0.0001; const H=__hr.cars.find(c=>c.hr==='hider'); __hr.setPos(H,{x},{y},0,'g')"); await pg.wait_for_timeout(1500)
    im=Image.open(io.BytesIO(await pg.screenshot())); await ctx.close(); return im
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for nm,(x,y) in {'shops':(1500,1700),'docks':(1580,420),'scrap':(600,1760)}.items():
            a=await shot(b,'s1.html',x,y); c=await shot(b,'car-smash.html',x,y)
            w,h=a.size; box=(int(w*.2),int(h*.12),int(w*.62),int(h*.62))
            A=a.crop(box); C=c.crop(box); out=Image.new('RGB',(A.width,A.height*2+12)); out.paste(A,(0,0)); out.paste(C,(0,A.height+12)); out.save(f'/home/claude/shots/sharp_{nm}.png')
        await b.close()
asyncio.run(main())
