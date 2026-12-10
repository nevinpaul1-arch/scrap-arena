import asyncio
from playwright.async_api import async_playwright
VP=[(844,390),(740,330),(932,430),(667,375),(800,300)]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome'); bad=0; n=0
        for (w,h) in VP:
            ctx=await b.new_context(viewport={'width':w,'height':h}, is_mobile=True, has_touch=True, device_scale_factor=2)
            pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto('http://127.0.0.1:8099/dev/'); await pg.wait_for_function("!document.getElementById('go').disabled && window.__dr", timeout=30000); ev=pg.evaluate
            await ev("localStorage.scrapArenaDeliveryTop='30'; __dr.DR.top=30")
            for L in [1,2,3,4,6,9,12,15]:
                await ev(f"__dr.startDelivery({L})"); await pg.wait_for_function("__dr.DR.phase==='preview'", timeout=15000); await pg.wait_for_timeout(900)
                bx=await ev("__dr.previewBoxes()"); n+=1
                out=[x for x in bx if x[0]<0 or x[2]>w or x[1]<98 or x[3]>h]
                if out: bad+=1; print('CUT', (w,h), L, out)
                if (w,h)==(800,300) and L in (2,15): await pg.screenshot(path=f'/home/claude/shots/fit_{w}x{h}_L{L}.png')
            if errs: print('errs', errs[:2])
            await ctx.close()
        print('previews checked', n, 'with something cut', bad); await b.close()
asyncio.run(main())
