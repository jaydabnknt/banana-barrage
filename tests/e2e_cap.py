# Max-win ending: the bonus "total win" screen is replaced by the MAX WIN screen.
import asyncio, json
from playwright.async_api import async_playwright
H = 'http://localhost:8790'
state = [{'t':'reveal','g':'base','b':['hSiC','CSSf','iCie','heDi','CBiD'],'m':1},
         {'t':'fsTrigger','f':'jaynanas','s':8,'m':1},
         {'t':'fsStart','s':7,'m':1},{'t':'reveal','g':'free','b':['AAAA','AAAA','eeee','ffff','gggg'],'m':1},
         {'t':'spinEnd','n':0,'sw':5000000,'tw':5000000},
         {'t':'fsEnd','f':'jaynanas','fw':5000000,'tw':5000000},{'t':'maxWin','tw':5000000},{'t':'finalWin','a':5000000}]
async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width':1200,'height':675}); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(H + '/?sessionID=t&rgs_url=' + H + '&currency=USD'); await pg.wait_for_timeout(1000)
        await pg.route('**/wallet/play', lambda r: r.fulfill(json={'balance':{'amount':900000000,'currency':'USD'},'round':{'payoutMultiplier':50000,'costMultiplier':1,'active':True,'mode':'base','amount':1000000,'state':state}}))
        await pg.click('#turbo'); await pg.click('#spinBtn'); seen=[]
        for _ in range(600):
            await pg.wait_for_timeout(100)
            if await pg.is_visible('#over'):
                h=(await pg.inner_text('#overH')).replace('\n',' ')
                if not seen or seen[-1]!=h:
                    seen.append(h)
                    if h=='MAX WIN': await pg.wait_for_timeout(2500); await pg.screenshot(path='shots/maxwin14.png')
                if h!='MAX WIN': await pg.click('#over')
            if not await pg.is_disabled('#infoBtn'): break
        print('screens:', seen, 'win:', await pg.inner_text('#win'), 'errors:', errs); await b.close()
asyncio.run(run())
