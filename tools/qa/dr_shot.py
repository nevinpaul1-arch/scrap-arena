import asyncio
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx=await b.new_context(viewport={'width':858,'height':395}, is_mobile=True, has_touch=True, device_scale_factor=2); pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
        await pg.evaluate("document.querySelector('#newsCard .nwX') && document.querySelector('#newsCard .nwX').click()")
        await pg.evaluate("document.getElementById('tDeliver').click()"); await pg.wait_for_timeout(500); await pg.evaluate("document.getElementById('dsGo').click()"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/home/claude/shots/dr_preview.jpg',type='jpeg',quality=80)
        await pg.wait_for_timeout(9000); await pg.screenshot(path='/home/claude/shots/dr_drive.jpg',type='jpeg',quality=80)
        print('errs',errs[:3]); await b.close()
asyncio.run(main())
