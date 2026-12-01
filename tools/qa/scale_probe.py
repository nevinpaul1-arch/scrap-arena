import asyncio
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        ctx=await b.new_context(viewport={'width':852,'height':393}, is_mobile=True, has_touch=True, device_scale_factor=3); pg=await ctx.new_page()
        await ctx.add_init_script("const _d=CanvasRenderingContext2D.prototype.drawImage; window.__sc=[]; CanvasRenderingContext2D.prototype.drawImage=function(im,...a){ if(this.canvas.id==='c'||this.canvas===document.querySelector('canvas')){ if(a.length===4 && im.width>1500 && __sc.length<4){ const t=this.getTransform(); __sc.push([im.width,im.height,a[2],t.a,t.d,this.imageSmoothingEnabled,this.imageSmoothingQuality,this.canvas.width,this.canvas.height]); } } return _d.call(this,im,...a); }")
        await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
        await pg.evaluate("document.querySelector('#newsCard .nwX') && document.querySelector('#newsCard .nwX').click()")
        await pg.evaluate("document.getElementById('tHide').click()"); await pg.wait_for_timeout(300); await pg.evaluate("document.querySelector('#hsBots [data-n=\"1\"]').click(); document.getElementById('hsGo').click()")
        await pg.wait_for_timeout(2500); await pg.evaluate("window.__sc=[]"); await pg.wait_for_timeout(500)
        r=await pg.evaluate("__sc"); print('[imgW,imgH,drawW(world),scaleX,scaleY,smoothing,quality,canvasW,canvasH]'); [print(x) for x in r]
        await b.close()
asyncio.run(main())
