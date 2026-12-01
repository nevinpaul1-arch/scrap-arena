import asyncio, sys
from playwright.async_api import async_playwright
from PIL import Image
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
SP=[('scrap',600,1720,0,'g'),('shops',1500,1700,0,'g'),('garage_inside',2597,420,1.57,'g'),('staging',1450,1200,0,'g'),('deck_top',2700,1050,0,'u'),('rail',600,420,0,'g'),('wash_tanks',2700,1800,0,'g'),('containers',600,1100,0,'g')]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx=await b.new_context(viewport={'width':858,'height':395}, is_mobile=True, has_touch=True, device_scale_factor=2); pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
        await pg.evaluate("document.querySelector('#newsCard .nwX') && document.querySelector('#newsCard .nwX').click()")
        await pg.evaluate("document.getElementById('tHide').click()"); await pg.wait_for_timeout(300); await pg.evaluate("document.querySelector('#hsBots [data-n=\"1\"]').click(); document.getElementById('hsGo').click()")
        await pg.wait_for_function("__hr.HR.phase==='head'")
        await pg.evaluate("window.H=__hr.cars.find(c=>c.hr==='hider'); window.__simK=0.0001")
        for n,x,y,a,l in SP:
            await pg.evaluate(f"__hr.setPos(H,{x},{y},{a},'{l}')"); await pg.wait_for_timeout(900)
            await pg.screenshot(path=f'/home/claude/shots/fd_{n}.jpg',type='jpeg',quality=80)
        print('errs',errs[:3]); await b.close()
        ims=[Image.open(f'/home/claude/shots/fd_{n[0]}.jpg') for n in SP]; w,h=ims[0].size
        out=Image.new('RGB',(w*2,h*4))
        for i,im in enumerate(ims): out.paste(im,((i%2)*w,(i//2)*h))
        out.thumbnail((2400,2400)); out.save('/home/claude/shots/fd_new_ingame.jpg',quality=82)
asyncio.run(main())
