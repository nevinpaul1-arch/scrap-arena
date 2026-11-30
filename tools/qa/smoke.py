import asyncio, json
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await (await b.new_context(viewport={'width':858,'height':395})).new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e))); ev=pg.evaluate
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
        await ev("__sa.startBombSP()"); await pg.wait_for_timeout(3500)
        await ev("for (const c of __sa.cars) if (c.isPlayer) { c.mod='smoke'; c.modCd=0; }")
        await pg.keyboard.press('c')
        out=[]
        for i in range(24):
            await pg.wait_for_timeout(500)
            out.append(await ev("(()=>{const cs=__sa.cars.filter(c=>c.isPlayer&&c!==__sa.player);return [cs.filter(c=>__sa.hid(c)).length, cs.filter(c=>c.scrT>0).length, cs.map(c=>+__sa.fade(c).toFixed(2)).join(','), __sa.player.scrT>0?1:0]})()"))
        for i,o in enumerate(out): print(i*.5+.5, o)
        print('errs', errs[:3]); await b.close()
asyncio.run(main())
