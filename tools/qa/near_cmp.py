import asyncio
from playwright.async_api import async_playwright
async def get(b,f):
    pg=await (await b.new_context(viewport={'width':640,'height':360})).new_page()
    await pg.goto(f'file:///home/claude/{f}?api=http://127.0.0.1:8787'); await pg.wait_for_function("!document.getElementById('go').disabled && window.__hr")
    return await pg.evaluate("(()=>{const r=[]; for(let x=20;x<3300;x+=37) for(let y=20;y<2200;y+=41){ r.push(__hr.near(x,y,'g')); r.push(__hr.near(x,y,'u')); } return r;})()")
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        a=await get(b,'old.html'); n=await get(b,'car-smash.html')
        diff=sum(1 for x,y in zip(a,n) if x!=y); print('points',len(a),'different nearest nodes',diff); await b.close()
asyncio.run(main())
