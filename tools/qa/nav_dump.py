import asyncio, json
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await (await b.new_context(viewport={'width':640,'height':360})).new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
        r=await pg.evaluate("(()=>{const F=__hr.FDM; return {n:F.nodes, nb:F.nodes.findIndex(n=>n[4]===1)}})()")
        e=await pg.evaluate("(()=>{ return 0 })()")
        json.dump(r,open('/tmp/nav.json','w')); print('nodes',len(r['n']),'first extra',r['nb'],'errs',errs); await b.close()
asyncio.run(main())
