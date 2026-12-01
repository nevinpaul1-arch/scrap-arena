# park the hider in OPEN spots; log every seeker pass: did a clear, close pass turn into a chase?
import asyncio, json, sys
from playwright.async_api import async_playwright
URL='file:///home/claude/car-smash.html?api=http://127.0.0.1:8787'
SPOTS={'road_w':(600,715,0),'road_se':(2700,1485,0),'scrap_open':(720,1790,0),'rail_open':(600,580,0),'docks_apron':(1500,540,0),'cont_open':(560,1120,0),'market_st':(1650,1490,0),'repair_front':(2650,640,0)}
LOG="""
window.__lg={pass:[],stuck:0,minLos:1e9,far:0,samples:0}; window.__st={};
setInterval(()=>{ const HR=__hr.HR; if(HR.phase!=='hunt') return; const H=__hr.cars.find(c=>c.hr==='hider');
 for(const c of __hr.cars){ if(c.hr!=='seeker') continue; const d=Math.hypot(c.x-H.x,c.y-H.y), los=__hr.fdSees(c,H), sp=Math.hypot(c.vx,c.vy), m=c.hb?c.hb.mode:'';
  const st=__st[c.id]||(__st[c.id]={slow:0,near:false,chased:false,minD:1e9});
  st.slow = sp<20 ? st.slow+.1 : 0; if(st.slow>3){__lg.stuck++; st.slow=-99;}
  if(d<300 && los){ st.near=true; st.minD=Math.min(st.minD,d); if(m==='chase') st.chased=true; }
  else if(st.near && d>420){ __lg.pass.push([Math.round(st.minD),st.chased,+HR.clock.toFixed(1)]); st.near=false; st.chased=false; st.minD=1e9; }
  if(m==='chase') st.chased=true;
 } __lg.samples++; },100);
"""
async def run(b, spot, nb):
    ctx=await b.new_context(viewport={'width':640,'height':360}, device_scale_factor=1); pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_function("!document.getElementById('go').disabled && window.__sa")
    await pg.click('#tHide'); await pg.wait_for_timeout(200); await pg.click(f'#hsBots [data-n="{nb}"]'); await pg.wait_for_timeout(100); await pg.click('#hsGo'); await pg.wait_for_function("__hr.HR.phase==='head'")
    s=SPOTS[spot]
    await pg.evaluate(f"window.__simK=2; window.H=__hr.cars.find(c=>c.hr==='hider'); __hr.setPos(H,{s[0]},{s[1]},{s[2]},'g');"+LOG)
    await pg.wait_for_function("__hr.HR.phase==='end'||__hr.HR.phase==='final'||__hr.state==='over'", timeout=300000, polling=500)
    r=await pg.evaluate("[Object.values(__hr.HR.res).map(x=>[+x.t.toFixed(1),x.caught])[0], __lg.pass, __lg.stuck]")
    await ctx.close(); return r+[errs[:2]]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        spots=sys.argv[1].split(',') if len(sys.argv)>1 else list(SPOTS)
        nb=int(sys.argv[2]) if len(sys.argv)>2 else 2
        for i in range(0,len(spots),4):
            res=await asyncio.gather(*[run(b, s, nb) for s in spots[i:i+4]])
            for s,r in zip(spots[i:i+4],res): print(nb,'bots', s, 'result',r[0],'passes(minD,chased,t)',r[1],'stuck',r[2], r[3], flush=True)
        await b.close()
asyncio.run(main())
