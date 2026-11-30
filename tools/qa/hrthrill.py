import asyncio, json
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
S='/home/claude/shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        ctx=await b.new_context(viewport={'width':858,'height':395}, is_mobile=True, has_touch=True, device_scale_factor=2)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); ev=pg.evaluate
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
        await ev("document.getElementById('tHide').click()"); await pg.wait_for_timeout(500); await ev("document.getElementById('hsGo').click()")
        await pg.wait_for_function("__hr.HR.phase==='hunt'", timeout=25000)
        fdm=await ev("(()=>{const cv=window.FDMAP?FDMAP.covers:null;return null})()")
        # find a ground roof cover from the map data via the dev hook
        cover=await ev("(()=>{const m=__hr.FDM||null; return m?m.covers.find(c=>!c.deck).r:null})()")
        print('cover', cover)
        me=await ev("[__hr.player.x,__hr.player.y]")
        def setsk(x,y): return ev(f"(()=>{{const s=__hr.cars.filter(c=>c.hr==='seeker'); s.forEach((c,i)=>{{ __hr.setPos(c, {x}+i*900, {y}+i*500, 0); c.vx=c.vy=0; }});}})()")
        # park the hider inside the cover, seekers far away
        cx=(cover[0]+cover[2])/2; cy=(cover[1]+cover[3])/2
        await ev(f"(()=>{{const P=__hr.player; __hr.setPos(P,{cx},{cy},0); P.vx=P.vy=0;}})()")
        await setsk(cx+1200, cy+900); await pg.wait_for_timeout(500)
        far=await ev("[document.getElementById('hrSeen').textContent, +getComputedStyle(document.getElementById('hrDanger')).opacity]")
        # seeker sweeps past at ~110 while the hider is under the roof (out of sight), then leaves
        for k in range(14):
            await ev(f"(()=>{{const P=__hr.player; __hr.setPos(P,{cx},{cy},0); P.vx=P.vy=0;}})()")
            await setsk(cx-300+k*45, cy+110) if k<12 else await setsk(cx+900, cy+700)
            await pg.wait_for_timeout(90)
            if k==6:
                near=await ev("[document.getElementById('hrSeen').textContent, +getComputedStyle(document.getElementById('hrDanger')).opacity]"); await pg.screenshot(path=S+'hr_thrill_near.png')
        await pg.wait_for_timeout(400)
        cc=await ev("__hr.HRX ? __hr.HRX.cc : null")
        # out in the open with a seeker close and in sight
        await ev(f"(()=>{{const P=__hr.player; __hr.setPos(P,1375,1290,0); P.vx=P.vy=0;}})()"); await setsk(1375+150, 1290); await pg.wait_for_timeout(300)
        open_=await ev("[document.getElementById('hrSeen').textContent, +getComputedStyle(document.getElementById('hrDanger')).opacity]")
        await pg.screenshot(path=S+'hr_thrill_seen.png')
        print('far:',far,' near (hidden):',near,' close calls:',cc,' open+near:',open_)
        print('errs',errs[:3]); await b.close()
asyncio.run(main())
