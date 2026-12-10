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
        await ev("localStorage.scrapArenaDeliveryTop='12'; __dr.DR.top=12; __dr.DR.car='dart'")
        await ev("__dr.startDelivery(6)"); await pg.wait_for_function("__dr.DR.phase==='preview'", timeout=15000); await ev("__dr.DR.t=0.01"); await pg.wait_for_timeout(600)
        # pedestrian: put the car 120 units before a walker, moving at it
        ped=await ev("(()=>{const p=__dr.DRH.peds[0];p.st='walk';p.t=.5;p.spd=0.001;const c=p.cw;return [c.x0+(c.x1-c.x0)*.5,c.y0+(c.y1-c.y0)*.5, c.x1-c.x0, c.y1-c.y0]})()")
        P('ped at', ped)
        horiz = abs(ped[3])>abs(ped[2])   # walker crosses in y -> road runs in x
        if horiz: await ev(f"Object.assign(__dr.player,{{x:{ped[0]-110},y:{ped[1]},a:0,vx:230,vy:0,lay:'g'}})")
        else: await ev(f"Object.assign(__dr.player,{{x:{ped[0]},y:{ped[1]-110},a:Math.PI/2,vx:0,vy:230,lay:'g'}})")
        await pg.wait_for_timeout(260); await pg.screenshot(path=S+'d_pedhit.png')
        await pg.wait_for_timeout(500); await pg.screenshot(path=S+'d_peddown.png')
        P('ped result', await ev("[__dr.DR.peds, +__dr.DR.fines.toFixed(1), __dr.DRH.peds[0].st, +__dr.DR.clock.toFixed(1)]"))
        # cop: no cooldown, put the car 200 away moving past it
        cop=await ev("(()=>{const c=__dr.cars.find(c=>c.cop);c.cool=0;return [c.x,c.y,c.a]})()")
        P('cop', cop)
        await ev(f"Object.assign(__dr.player,{{x:{cop[0]}+Math.cos({cop[2]})*170,y:{cop[1]}+Math.sin({cop[2]})*170,a:{cop[2]},vx:Math.cos({cop[2]})*220,vy:Math.sin({cop[2]})*220,lay:'g'}})")
        await pg.wait_for_timeout(700); await pg.screenshot(path=S+'d_cop.png')
        P('chase', await ev("__dr.cars.filter(c=>c.cop).map(c=>[+c.chase.toFixed(1),+c.cool.toFixed(1),Math.round(Math.hypot(c.x-__dr.player.x,c.y-__dr.player.y))])"))
        # sit still: should get caught
        await ev("window.__hold=setInterval(()=>{const p=__dr.player;p.vx*=.5;p.vy*=.5},50)")
        try: await pg.wait_for_function("__dr.player.bustT>0", timeout=8000); P('BUSTED', await ev("[__dr.DR.busts, +__dr.player.bustT.toFixed(1)]")); await pg.wait_for_timeout(300); await pg.screenshot(path=S+'d_bust.png')
        except Exception: P('not caught', await ev("__dr.cars.filter(c=>c.cop).map(c=>[+c.chase.toFixed(1),Math.round(Math.hypot(c.x-__dr.player.x,c.y-__dr.player.y)), c.lay])"))
        await ev("clearInterval(window.__hold)")
        await pg.wait_for_timeout(3200)
        P('after hold', await ev("[+(__dr.player.bustT||0).toFixed(1), __dr.cars.filter(c=>c.cop).map(c=>[+c.chase.toFixed(1),+c.cool.toFixed(1),+c.hold.toFixed(1)])]"))
        P('errs', errs[:4]); await b.close()
asyncio.run(main())
