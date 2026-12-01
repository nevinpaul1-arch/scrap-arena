import asyncio
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx=await b.new_context(viewport={'width':858,'height':395}, is_mobile=True, has_touch=True, device_scale_factor=2)
        await ctx.add_init_script("window.__vib=[]; Object.defineProperty(navigator,'vibrate',{value:(p)=>{__vib.push(JSON.stringify(p));return true;},configurable:true});")
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
        await pg.evaluate("document.getElementById('go').click()"); await pg.wait_for_timeout(600); await pg.evaluate("document.getElementById('selGo').click()")
        await pg.wait_for_timeout(16000)
        v=await pg.evaluate("__vib"); print('vibrations in 16s of waves:', len(v), v[:8])
        await pg.evaluate("document.getElementById('pauseBtn').click()"); await pg.wait_for_timeout(400)
        t1=await pg.evaluate("document.getElementById('pmHap').textContent"); await pg.evaluate("document.getElementById('pmHap').click()"); t2=await pg.evaluate("document.getElementById('pmHap').textContent")
        await pg.screenshot(path='/home/claude/shots/pause_hap.jpg',type='jpeg',quality=80)
        await pg.evaluate("document.getElementById('pmHap').click()"); n=await pg.evaluate("__vib.length")
        print('toggle', t1, '->', t2, '| stored', await pg.evaluate("localStorage.getItem('scrapArenaHaptics')"), '| buzz on re-enable', n>len(v), 'errs', errs[:2]); await b.close()
asyncio.run(main())
