import asyncio, json
from playwright.async_api import async_playwright
URL='http://127.0.0.1:8099/dev/'
S='/home/claude/shots/'
def P(*a): print(*a, flush=True)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':844,'height':390}, is_mobile=True, has_touch=True, device_scale_factor=2)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)+' | '+(e.stack or '')[:300]))
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__dr", timeout=30000)
        ev=pg.evaluate
        await ev("localStorage.scrapArenaDeliveryTop='12'; __dr.DR.top=12; __dr.DR.stars={1:[3,14.2],2:[2,22.1],3:[1,40.3],4:[3,25]}; __dr.DR.car='dart'")
        await ev("document.getElementById('tDeliver').click()"); await pg.wait_for_timeout(700); await pg.screenshot(path=S+'d_sheet.png')
        await ev("__dr.startDelivery(7)"); await pg.wait_for_function("__dr.DR.phase==='preview'", timeout=15000); await pg.wait_for_timeout(900)
        await pg.screenshot(path=S+'d_preview.png')
        await ev("__dr.DR.t=0.01"); await pg.wait_for_timeout(1500); await pg.screenshot(path=S+'d_go.png')
        sp=json.loads(await ev("JSON.stringify({b:__dr.DR.spec.blocks.map(b=>b.slice(0,4)), j:__dr.DR.spec.jams.map(j=>j.box), p:__dr.DR.spec.peds.map(p=>p.cw)})"))
        P(sp)
        async def at(x,y,a=0,name='x',wait=900):
            await ev(f"Object.assign(__dr.player,{{x:{x},y:{y},a:{a},vx:0,vy:0,lay:'g'}})"); await pg.wait_for_timeout(wait); await pg.screenshot(path=S+name+'.png')
        bx=sp['b'][0]; await at((bx[0]+bx[2])/2-(0 if bx[2]-bx[0]>bx[3]-bx[1] else 120),(bx[1]+bx[3])/2-(120 if bx[2]-bx[0]>bx[3]-bx[1] else 0),name='d_block')
        jb=sp['j'][0]; await at((jb[0]+jb[2])/2,(jb[1]+jb[3])/2+ (90 if jb[2]-jb[0]>jb[3]-jb[1] else 0), name='d_jam')
        cw=sp['p'][0]; await at((cw['x0']+cw['x1'])/2+60,(cw['y0']+cw['y1'])/2+60, name='d_ped', wait=600)
        # drive the car through the first pedestrian
        r=await ev("(()=>{const pd=__dr.DR.spec&&window.__drh; return 0})()")
        # cop: teleport near the cop and speed
        cop=await ev("(()=>{const c=__dr.cars.find(c=>c.cop);return c?[c.x,c.y]:null})()")
        P('cop',cop)
        if cop:
            await ev(f"Object.assign(__dr.player,{{x:{cop[0]+150},y:{cop[1]},a:0,vx:250,vy:0,lay:'g'}})"); await pg.wait_for_timeout(1200); await pg.screenshot(path=S+'d_cop.png')
            P('cop state', await ev("__dr.cars.filter(c=>c.cop).map(c=>[c.chase.toFixed(1),c.cool.toFixed(1)])"))
        # finish: teleport into each stop
        n=await ev("__dr.DR.pk.length")
        for i in range(n):
            z=await ev(f"__dr.DR.pk[{i}].a.zone"); lay=await ev(f"__dr.DR.pk[{i}].a.lay||'g'")
            await ev(f"Object.assign(__dr.player,{{x:{(z[0]+z[2])/2},y:{(z[1]+z[3])/2},vx:0,vy:0,lay:'{lay}',bustT:0}})"); await pg.wait_for_timeout(1300)
        await pg.wait_for_timeout(500); await pg.screenshot(path=S+'d_done.png')
        await pg.wait_for_function("__dr.state==='over'", timeout=8000); await pg.wait_for_timeout(900); await pg.screenshot(path=S+'d_res.png')
        P('res', await ev("JSON.stringify(__dr.DR.res)"))
        P('btns', await ev("[document.getElementById('goAgain').textContent, document.getElementById('againCont').textContent, document.getElementById('againCont').className]"))
        P('errs', errs[:4]); await b.close()
asyncio.run(main())
