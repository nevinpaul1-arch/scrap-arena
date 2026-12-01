import asyncio, json, sys
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
x,y=[float(v) for v in sys.argv[1].split(',')]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await (await b.new_context(viewport={'width':640,'height':360})).new_page()
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
        await pg.click('#tHide'); await pg.wait_for_timeout(200); await pg.click('#hsBots [data-n="2"]'); await pg.click('#hsGo'); await pg.wait_for_function("__hr.HR.phase==='head'")
        await pg.evaluate(f"window.__simK=2; window.H=__hr.cars.find(c=>c.hr==='hider'); __hr.setPos(H,{x},{y},0,'g'); window.__tr=[]; setInterval(()=>{{ if(__hr.HR.phase!=='hunt')return; for(const c of __hr.cars) if(c.hr==='seeker'){{ const d=Math.hypot(c.x-H.x,c.y-H.y); if(d<500||c.hb.mode==='chase') __tr.push([+__hr.HR.clock.toFixed(1),c.id,Math.round(c.x),Math.round(c.y),Math.round(d),__hr.fdSees(c,H)?1:0,c.hb.mode,+(c.hb.spot||0).toFixed(2),c.hb.goal,c.hb.path?c.hb.path.length:-1,c.hb.pi,Math.round(Math.hypot(c.vx,c.vy))]); }} }},250)")
        await pg.wait_for_function("__hr.HR.phase==='end'", timeout=300000, polling=500)
        tr=await pg.evaluate("__tr"); print(await pg.evaluate("Object.values(__hr.HR.res)[0]"))
        for r in tr: print(r)
        await b.close()
asyncio.run(main())
