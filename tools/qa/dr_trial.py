import asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8099/dev/'
S='/home/claude/shots/'
def P(*a): print(*a, flush=True)
ok=[]
def check(name, cond): ok.append((name, bool(cond))); P(('PASS ' if cond else 'FAIL ')+name)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':844,'height':390}, is_mobile=True, has_touch=True, device_scale_factor=2)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)+' | '+(e.stack or '')[:300]))
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__dr", timeout=30000); ev=pg.evaluate
        # old player: cleared 5 levels under the memory rules
        await ev("localStorage.scrapArenaDeliveryBest=JSON.stringify({w:5,p:3}); localStorage.scrapArenaDeliveryTop='6'; localStorage.scrapArenaDeliveryRetry='6'")
        await pg.reload(); await pg.wait_for_function("!document.getElementById('go').disabled && window.__dr", timeout=30000)
        await ev("document.getElementById('tDeliver').click()"); await pg.wait_for_timeout(500)
        chips=await ev("[...document.querySelectorAll('#dsLv button')].map(b=>b.textContent+(b.disabled?'x':''))")
        check('old progress kept: levels 1-6 open, 7 locked', chips[5]=='6' and chips[6].endswith('x'))
        check('level info line', 'Level 6' in await ev("document.getElementById('dsLvInfo').textContent"))
        s1=await ev("JSON.stringify(__dr.drSpec(5).stops.map(a=>a.id))")
        await ev("delete __dr.DR.specs"); s2=await ev("JSON.stringify(__dr.drSpec(5).stops.map(a=>a.id))")
        check('level layout is fixed (same stops each time)', s1==s2)
        gp0=await ev("JSON.parse(localStorage.scrapArenaGarage||'{}').gp||0")
        async def drop(i, extra=0):
            z=await ev(f"__dr.DR.pk[{i}].a.zone"); lay=await ev(f"__dr.DR.pk[{i}].a.lay||'g'")
            if extra: await ev(f"__dr.DR.clock+={extra}")
            await ev(f"Object.assign(__dr.player,{{x:{(z[0]+z[2])/2},y:{(z[1]+z[3])/2},vx:0,vy:0,lay:'{lay}'}})"); await pg.wait_for_timeout(1250)
        await ev("document.querySelector('[data-dlv=\"1\"]').click()"); await pg.click('#dsGo')
        await pg.wait_for_function("__dr.DR.phase==='preview'", timeout=15000)
        check('preview label', 'GET SET' in await ev("document.getElementById('drTime').textContent"))
        await pg.wait_for_function("__dr.DR.phase==='drive'", timeout=20000); await pg.wait_for_timeout(700)
        await pg.screenshot(path=S+'t_drive.png')
        check('clock counts up', await ev("__dr.DR.clock")>0.3)
        await drop(0); await drop(1)
        check('done after last drop', await ev("__dr.DR.phase")=='done')
        await pg.wait_for_function("__dr.state==='over'", timeout=8000); await pg.wait_for_timeout(700)
        r=json.loads(await ev("JSON.stringify(__dr.DR.res)")); P(r)
        check('3 stars for a fast run', r['stars']==3)
        check('pay: 2 drops x5 + 3 new stars x5', r['earn']==25 and r['bank']-r['old']==25)
        check('stars saved', json.loads(await ev("localStorage.scrapArenaDeliveryStars"))['1'][0]==3)
        btn=await ev("[document.getElementById('goAgain').textContent, document.getElementById('againCont').textContent, document.getElementById('againCont').classList.contains('hidden')]")
        check('Retry + Next buttons', btn[0]=='↻ Retry level 1' and btn[1]=='▶ Level 2' and not btn[2])
        await pg.screenshot(path=S+'t_res1.png')
        # replay level 1 slowly -> 1 star, keeps 3 stars + best time, replay pay
        await pg.click('#goAgain'); await pg.wait_for_function("__dr.DR.phase==='drive'", timeout=20000)
        check('retry plays level 1', await ev("__dr.DR.wave")==1)
        await drop(0); await drop(1, extra=40)
        await pg.wait_for_function("__dr.state==='over'", timeout=8000); await pg.wait_for_timeout(400)
        r=json.loads(await ev("JSON.stringify(__dr.DR.res)")); P(r)
        st=json.loads(await ev("localStorage.scrapArenaDeliveryStars"))['1']
        check('slow run = 1 star, record kept', r['stars']==1 and st[0]==3 and st[1]<20 and r['newStars']==0)
        check('replay pays 1 GP a drop', r['earn']==2)
        # next level, then wreck with damage
        await pg.click('#againCont'); await pg.wait_for_function("__dr.DR.phase==='drive'", timeout=20000)
        check('next goes to level 2', await ev("__dr.DR.wave")==2)
        await ev("(()=>{const pl=__dr.player; pl.parts.hood=false; pl.parts.trunk=false; pl.lost=2; pl._key=''; pl.dead=true;})()")
        await pg.wait_for_function("__dr.state==='over'", timeout=8000); await pg.wait_for_timeout(400)
        r=json.loads(await ev("JSON.stringify(__dr.DR.res)")); P(r)
        check('wreck: no stars, repairs charged', r['why']=='wreck' and r['stars']==0 and r['charge']==4)
        check('wreck: Retry only', await ev("document.getElementById('againCont').classList.contains('hidden')") and 'level 2' in await ev("document.getElementById('goAgain').textContent"))
        await pg.screenshot(path=S+'t_wreck.png')
        # R restarts the same level
        await pg.click('#goAgain'); await pg.wait_for_function("__dr.DR.phase==='drive'", timeout=20000)
        await pg.keyboard.press('KeyR'); await pg.wait_for_timeout(600)
        check('R restarts same level', await ev("__dr.DR.wave")==2 and await ev("__dr.DR.phase") in ('load','preview'))
        # sheet shows stars
        await ev("document.getElementById('pmMenu') && document.getElementById('pmMenu').click()"); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await ev("__dr.DR.phase!=='over' && __dr.drSettle('quit')"); await pg.wait_for_timeout(1200)
        await ev("document.getElementById('goHome').click()"); await pg.wait_for_timeout(500)
        await ev("document.getElementById('tDeliver').click()"); await pg.wait_for_timeout(500)
        check('sheet shows stars on level 1', '★★★' in await ev("document.querySelector('[data-dlv=\"1\"]').textContent"))
        await pg.screenshot(path=S+'t_sheet.png')
        P('errs', errs[:4])
        P('RESULT', sum(1 for n,c in ok if c), '/', len(ok))
        await b.close()
asyncio.run(main())
