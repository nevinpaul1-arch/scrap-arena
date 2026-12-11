import asyncio, json
from playwright.async_api import async_playwright
S='/home/claude/shots/'
def P(*a): print(*a, flush=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':844,'height':390}, is_mobile=True, has_touch=True, device_scale_factor=2)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)+(e.stack or '')[:200]))
        await pg.goto('http://127.0.0.1:8099/dev/'); await pg.wait_for_function("!document.getElementById('go').disabled && window.__dr", timeout=30000); ev=pg.evaluate
        await ev("localStorage.scrapArenaDeliveryTop='30'; __dr.DR.top=30")
        await ev("__dr.startDelivery(6)"); await pg.wait_for_function("__dr.DR.phase==='preview'", timeout=15000); await ev("__dr.DR.t=0.01"); await pg.wait_for_timeout(500)
        pat=await ev("__dr.DR.pat"); P('best', await ev("__dr.DR.spec.best"), 'patience', pat)
        # deliver the first one quickly, then move the clock through the moods
        z=await ev("__dr.DR.pk[0].a.zone"); lay=await ev("__dr.DR.pk[0].a.lay||'g'"); await ev(f"Object.assign(__dr.player,{{x:{(z[0]+z[2])/2},y:{(z[1]+z[3])/2},vx:0,vy:0,lay:'{lay}'}})"); await pg.wait_for_timeout(1300)
        await ev("Object.assign(__dr.player,{x:1375,y:1290,vx:0,vy:0,lay:'g'})"); P("fines", await ev("__dr.DR.fines"))
        for name,t in [('happy',pat['t3']-2),('ok',pat['t2']-.5),('annoyed',(pat['t2']+pat['t1'])/2),('angry',pat['cancel']-4)]:
            await ev(f"__dr.DR.clock={t}"); await pg.wait_for_timeout(350)
            await pg.screenshot(path=S+f'c_{name}.png', clip={'x':0,'y':0,'width':844,'height':120})
            P(name, await ev("[...document.querySelectorAll('#drPk .cust')].map(e=>e.className.replace('cust ','')).join(' ')"))
        await pg.wait_for_function("__dr.state==='over'", timeout=12000); await pg.wait_for_timeout(600)
        r=json.loads(await ev("JSON.stringify(__dr.DR.res)")); P('result', r['why'], r['cancel'], 'stars', r['stars'], 'top', await ev("__dr.DR.top"))
        P('title', await ev("document.querySelector('#card h1').textContent"), '|', await ev("document.getElementById('againCont').classList.contains('hidden')"), await ev("document.getElementById('goAgain').textContent"))
        await pg.screenshot(path=S+'c_cancel.png')
        # parking: level with both deck stops, park on the ground next to the ramp
        await ev("__dr.startDelivery(15)"); await pg.wait_for_function("__dr.DR.phase==='preview'", timeout=15000); await ev("__dr.DR.t=0.01"); await pg.wait_for_timeout(500)
        await ev("Object.assign(__dr.player,{x:2700,y:1450,a:-1.57,vx:0,vy:0,lay:'g'})"); await pg.wait_for_timeout(900); await pg.screenshot(path=S+'c_park_ground.png')
        await ev("Object.assign(__dr.player,{x:2700,y:960,a:3.14,vx:0,vy:0,lay:'u'})"); await pg.wait_for_timeout(900); await pg.screenshot(path=S+'c_park_roof.png')
        P('errs', errs[:3]); await b.close()
asyncio.run(main())
