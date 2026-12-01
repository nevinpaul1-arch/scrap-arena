import asyncio, sys
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx=await b.new_context(viewport={'width':858,'height':395}, is_mobile=True, has_touch=True, device_scale_factor=2); pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
        await pg.evaluate("document.querySelector('#newsCard .nwX') && document.querySelector('#newsCard .nwX').click()")
        await pg.evaluate("document.getElementById('tHide').click()"); await pg.wait_for_timeout(300); await pg.evaluate("document.querySelector('#hsBots [data-n=\"2\"]').click(); document.getElementById('hsGo').click()")
        await pg.wait_for_function("__hr.HR.phase==='head'")
        await pg.evaluate("window.H=__hr.cars.find(c=>c.hr==='hider'); __hr.setPos(H,420,1850,0,'g');")
        shots=0; seen=set()
        for i in range(400):
            await pg.wait_for_timeout(150)
            st=await pg.evaluate("(()=>{const s=__hr.cars.filter(c=>c.hr==='seeker').map(c=>[Math.round(Math.hypot(c.x-H.x,c.y-H.y)),c.hb.mode,+(c.hb.spot||0).toFixed(2),+(c.vis??1).toFixed(2)]); return [__hr.HR.phase, s, document.getElementById('hrSeen').textContent]})()")
            if st[0]!='hunt' and st[0]!='head': break
            near=min(x[0] for x in st[1])
            key=(st[1][0][1],st[1][1][1], near<300)
            if near<380 and key not in seen and shots<4:
                seen.add(key); shots+=1; await pg.screenshot(path=f'/home/claude/shots/hrspot_{shots}.jpg',type='jpeg',quality=80); print('shot',shots,st)
        print('end',st,'errs',errs[:3]); await b.close()
asyncio.run(main())
