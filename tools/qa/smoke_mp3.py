import asyncio, json, time
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
async def page(b,n):
    ctx=await b.new_context(viewport={'width':1000,'height':600}); pg=await ctx.new_page(); pg.errs=[]
    await pg.add_init_script("localStorage.setItem('scrapArenaGarage', JSON.stringify({gp:0, owned:['smoke'], equip:'smoke'}))")
    pg.on('pageerror',lambda e: pg.errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa"); await pg.fill('#pname',n); return pg
VIS="(()=>{const cs=__sa.cars.filter(c=>c.isPlayer&&c!==__sa.me&&!c.dead);return [cs.filter(c=>__sa.hid(c)).length+'/'+cs.length, cs.filter(c=>c.scrT>0).map(c=>c.pname+':'+c.scrT.toFixed(1)).join(' ')]})()"
async def run(kind):
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        h=await page(b,'Host'); g=await page(b,'Guest')
        await h.click('#tOnline'); await h.click('#mpPanel .mpTabs button[data-m=versus]'); await h.click('#mpCreateVs'); await h.wait_for_function("__sa.net.lobby",timeout=8000)
        code=await h.evaluate("__sa.net.room")
        await g.click('#tOnline'); await g.fill('#mpCode',code); await g.click('#mpJoin'); await g.wait_for_timeout(1200)
        await h.click(f'#mpPlayers [data-kind={kind}]'); await h.wait_for_timeout(600)
        await h.click('#mpStart'); await g.wait_for_function("__sa.net.started && __sa.me",timeout=10000); await g.wait_for_timeout(3500)
        # both humans get the smoke mod; guest pops it, then host pops it
        print('mods host view', await h.evaluate("__sa.cars.filter(c=>c.isPlayer).map(c=>c.pname+':'+c.mod).join(' ')"), '| guest me', await g.evaluate("__sa.me.mod"))
        await g.keyboard.press('c'); await g.wait_for_timeout(2500); await h.keyboard.press('c')
        for i in range(22):
            await h.wait_for_timeout(600)
            print(kind, round((i+1)*.6,1), 'host', await h.evaluate(VIS), '| guest', await g.evaluate(VIS))
        print('errs', h.errs[:2], g.errs[:2]); await b.close()
asyncio.run(run('bomb'))
