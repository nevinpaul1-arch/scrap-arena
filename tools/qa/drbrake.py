import asyncio
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        ctx=await b.new_context(viewport={'width':858,'height':395}, is_mobile=True, has_touch=True, device_scale_factor=2); pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e))); ev=pg.evaluate
        await pg.goto(URL); await pg.wait_for_function("window.__sa")
        print('label', await ev("document.getElementById('bDrift').textContent"))
        await ev("__dr.startDelivery(1)"); await pg.wait_for_function("__dr.DR.phase==='drive'", timeout=20000)
        # brake held from 140 units/s: time to stop
        await ev("(()=>{const P=__dr.player;P.x=700;P.y=1650;P.a=0;P.vx=140;P.vy=0;})()")
        await pg.keyboard.down('Space'); await pg.wait_for_timeout(600)
        r=await ev("[Math.hypot(__dr.player.vx,__dr.player.vy)|0]"); await pg.wait_for_timeout(800)
        r2=await ev("[Math.round(__dr.player.x),Math.hypot(__dr.player.vx,__dr.player.vy)|0]")
        # press the stick backwards while braking: must not reverse
        await pg.keyboard.down('ArrowDown'); await pg.wait_for_timeout(700); r3=await ev("[Math.round(__dr.player.x),Math.hypot(__dr.player.vx,__dr.player.vy)|0]"); await pg.keyboard.up('ArrowDown')
        await pg.keyboard.up('Space')
        print('brake from 140: speed after .6s', r, ' after 1.4s x/speed', r2, ' holding brake+reverse .7s', r3)
        # auto-brake in a live zone: roll in at 90 with no input
        z=await ev("__dr.DR.pk[0].a.zone"); cx=(z[0]+z[2])/2; cy=(z[1]+z[3])/2; lay=await ev("__dr.DR.pk[0].a.lay||'g'")
        await ev(f"(()=>{{const P=__dr.player;P.x={cx}-30;P.y={cy};P.a=0;P.vx=90;P.vy=0;P.lay='{lay}';}})()")
        t=[]; 
        for i in range(10):
            await pg.wait_for_timeout(150); t.append(await ev("[Math.round(__dr.player.x),Math.hypot(__dr.player.vx,__dr.player.vy)|0,__dr.DR.done]"))
        print('roll-in, no input:', t)
        # outside zones, letting go coasts as before (no auto-brake)
        await ev("(()=>{const P=__dr.player;P.x=700;P.y=1650;P.a=0;P.vx=100;P.vy=0;P.lay='g';})()"); await pg.wait_for_timeout(500)
        print('coast outside zone after .5s', await ev("Math.hypot(__dr.player.vx,__dr.player.vy)|0"))
        print('errs',errs[:3]); await b.close()
asyncio.run(main())
