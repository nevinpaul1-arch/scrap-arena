import asyncio, io
from playwright.async_api import async_playwright
from PIL import Image
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
O='/home/claude/outbox/elements-brief/current/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        ctx=await b.new_context(viewport={'width':858,'height':395}, is_mobile=True, has_touch=True, device_scale_factor=3); pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e: errs.append(str(e)))
        ev=pg.evaluate
        async def snap(name, x, y, half=90):
            await ev(f"window.__camLock=[{x},{y}]"); await pg.wait_for_timeout(900)
            im=Image.open(io.BytesIO(await pg.screenshot())); w,h=im.size
            # world->screen scale: measure from VIEW_K; approximate crop as fraction of screen height
            k=await ev("(()=>{const c=document.getElementById('c')||document.querySelector('canvas');return 1})()")
            s=int(h*half/395*1.0*await ev("VIEW_K||1") if False else h*half/395)
            im.crop((w//2-s*2,h//2-s,w//2+s*2,h//2+s)).save(O+name+'.png')
        await pg.goto(URL+'&cartest=cruiser'); await pg.wait_for_function("window.__ct && window.__ct.P", timeout=20000); await pg.wait_for_timeout(2000)
        # zoom 3x
        for _ in range(2): await ev("document.querySelector('[data-ct=zoom]').click()")
        await ev("document.getElementById('carTest').style.display='none'")
        for i,arena in enumerate(['town','junk']):
            await ev(f"__sa.setArenaNow({i})"); await pg.wait_for_timeout(1200)
            await ev("(()=>{const P=__ct.P;P.x=-500;P.y=-500;})()")
            hz=await ev("(()=>{const h=__sa.haz;return {b:h.barrels.map(o=>[o.x,o.y]),o:h.oil.map(o=>[o.x,o.y,o.r]),p:(h.puddles||[]).map(o=>[o.x,o.y]),c:h.crusher&&[h.crusher.x,h.crusher.y]}})()")
            if hz['b']: await snap(f'barrel_{arena}', *hz['b'][0])
            if hz['o']: await snap(f'oil_{arena}', hz['o'][0][0], hz['o'][0][1])
            if hz['p']: await snap(f'puddle_{arena}', *hz['p'][0])
            if hz['c']:
                await snap('crusher_idle', *hz['c'], half=150)
                await ev("__sa.haz.crusher.phase='warn'"); await snap('crusher_warning', *hz['c'], half=150)
        # pickups
        await ev("(()=>{const pk=__sa.pickups; pk.length=0; pk.push({k:'wrench',x:400,y:350,t:0,life:1e9},{k:'armor',x:470,y:350,t:0,life:1e9},{k:'nitro',x:540,y:350,t:0,life:1e9});})()")
        await snap('pickups_repair_armor_nitro', 470, 350, 95)
        # scrap bolts
        await ev("(()=>{const s=__sa.haz.scrap; for(let i=0;i<6;i++) s.push({x:420+i*22,y:360+(i%2)*14,vx:0,vy:0,t:0,life:1e9,rot:i});})()"); await snap('scrap_bolts', 475, 365, 50)
        await ctx.close(); ctx=await b.new_context(viewport={'width':858,'height':395}, is_mobile=True, has_touch=True, device_scale_factor=3); pg=await ctx.new_page(); ev=pg.evaluate
        pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa"); await ev("__sa.startBombSP()")
        await pg.wait_for_function("__sa.bomb.st==='ground'", timeout=20000); await pg.wait_for_timeout(500)
        bx,by=await ev("[__sa.bomb.x,__sa.bomb.y]")
        await snap("bomb_on_ground", bx, by, 30)
        print('errs',errs[:3]); await b.close()
asyncio.run(main())
