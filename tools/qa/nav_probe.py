import asyncio
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg=await (await b.new_context(viewport={'width':640,'height':360})).new_page()
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
        await pg.click('#tHide'); await pg.wait_for_timeout(200); await pg.click('#hsBots [data-n="2"]'); await pg.click('#hsGo'); await pg.wait_for_function("__hr.HR.phase==='head'")
        r=await pg.evaluate("""(()=>{ const H=__hr.cars.find(c=>c.hr==='hider'); __hr.setPos(H,420,1850,0,'g'); const S=__hr.cars.find(c=>c.hr==='seeker'); const out={};
          const N=__hr.FDM.nodes; out.near=__hr.fdNearest(420,1850,'g'); out.nearPos=N[out.near];
          for(const [x,y] of [[150,1850],[200,1850],[240,1850],[560,1840],[600,1840],[420,2040],[700,1700]]){ __hr.setPos(S,x,y,0,'g'); out[x+','+y]=[__hr.fdClear(S,420,1850,34), __hr.fdDriveLos(x,y,420,1850)]; }
          return out; })()""")
        print(r); await b.close()
asyncio.run(main())
