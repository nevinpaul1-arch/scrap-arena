import asyncio
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        # returning player
        ctx=await b.new_context(viewport={'width':858,'height':395}, is_mobile=True, has_touch=True, device_scale_factor=3); pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.add_init_script("if(!sessionStorage.s){sessionStorage.s=1;localStorage.setItem('scrapArenaName','Nev');localStorage.setItem('scrapArenaMaxWave','4');}")
        await pg.goto(URL); await pg.wait_for_function("window.__sa"); await pg.wait_for_timeout(2200)
        shown=await pg.evaluate("!!document.getElementById('newsCard')"); await pg.screenshot(path='/home/claude/shots/news.png')
        await pg.tap('.nwX'); await pg.wait_for_timeout(300); gone=await pg.evaluate("!document.getElementById('newsCard')")
        await pg.reload(); await pg.wait_for_function("window.__sa"); await pg.wait_for_timeout(2200); again=await pg.evaluate("!!document.getElementById('newsCard')")
        print('returning: shown', shown, 'closed by X', gone, 'shown again after reload', again)
        await ctx.close()
        # brand-new player
        ctx=await b.new_context(viewport={'width':858,'height':395}); pg=await ctx.new_page()
        await pg.goto(URL); await pg.wait_for_function("window.__sa"); await pg.wait_for_timeout(2200)
        print('new player shown', await pg.evaluate("!!document.getElementById('newsCard')"), 'marked seen', await pg.evaluate("localStorage.scrapArenaNews"))
        print('errs',errs[:3]); await b.close()
asyncio.run(main())
