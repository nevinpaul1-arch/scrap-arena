import asyncio, json, sys
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8099/dev/'
LV=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else [1,2,3,4,5,6,7,8,9,10,11,12]
CLEAN=(sys.argv[2]=='clean') if len(sys.argv)>2 else True
CAR=sys.argv[3] if len(sys.argv)>3 else 'dart'
def P(*a): print(*a, flush=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':844,'height':390}, device_scale_factor=1)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)+' | '+(e.stack or '')[:300]))
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__dr", timeout=30000)
        ev=pg.evaluate
        await ev(f"localStorage.scrapArenaDeliveryTop='99'; __dr.DR.top=99; __dr.DR.car='{CAR}'; window.__drAuto=true")
        for L in LV:
            await ev(f"__dr.startDelivery({L})")
            await pg.wait_for_function("__dr.DR.phase==='preview'", timeout=15000)
            if CLEAN: await ev("__dr.cars.splice(0, __dr.cars.length, ...__dr.cars.filter(c=>!c.traffic)); window.__drPedsOff=1")
            await ev("__dr.DR.t=0.01")
            try:
                await pg.wait_for_function("__dr.DR.phase==='done'||__dr.DR.phase==='over'||__dr.DR.clock>150", timeout=120000, polling=500)
            except Exception as e: P('timeout', L)
            r=await ev("[__dr.DR.phase, +__dr.DR.clock.toFixed(1), __dr.DR.final, __dr.DR.spec.best, __dr.DR.done, __dr.DR.pk.length, __dr.DR.fines, __dr.player.lost, Math.round(__dr.player.x), Math.round(__dr.player.y)]")
            P(L, r, "diff", round((r[2] or r[1])-r[3],1), "turn", await ev("+__dr.drProfile(__dr.DR.spec.line, __dr.drTuneFor({spd:6,hnd:0})).turn.toFixed(2)"))
        P('errs', errs[:4]); await b.close()
asyncio.run(main())
