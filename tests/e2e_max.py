import asyncio, json, urllib.request
from playwright.async_api import async_playwright
H='http://localhost:8790'
async def forced(pg, mode, bid, cost):
    async def h(route):
        d=json.loads(urllib.request.urlopen(f'{H}/bet/replay/x/1/{mode}/{bid}').read())
        await route.fulfill(json={'balance':{'amount':900000000,'currency':'USD'},'round':{'payoutMultiplier':d['payoutMultiplier'],'costMultiplier':cost,'active':d['payoutMultiplier']>0,'mode':mode,'amount':1000000,'state':d['state']}})
    await pg.route('**/wallet/play', h)
async def watch(pg, label):
    log=[]; counters=set(); shot=False
    for _ in range(8000):
        await pg.wait_for_timeout(150)
        if 'fs' in (await pg.get_attribute('#spinBtn','class') or ''):
            counters.add((await pg.inner_text('#spinBtn')).replace('\n',' '))
            if not shot: await pg.wait_for_timeout(300); await pg.screenshot(path=f'shots/w_{label}_counter.png'); shot=True
        if await pg.is_visible('#over'):
            h=(await pg.inner_text('#overH')).replace('\n',' '); p=await pg.inner_text('#overP')
            if not log or log[-1][0]!=h: log.append((h,p))
            await pg.wait_for_timeout(1200); 
            if await pg.is_visible('#over'): await pg.click('#over'); await pg.wait_for_timeout(200)
            if await pg.is_visible('#over'): await pg.click('#over')
        if not await pg.is_disabled('#infoBtn'): break
    return log, sorted(counters), (await pg.get_attribute('#spinBtn','class'))
async def run():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg=await b.new_page(viewport={'width':1200,'height':675}); errs=[]; mp3=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('response', lambda r: mp3.append((r.url.split('/')[-1], r.status)) if r.url.endswith('.mp3') else None)
        await pg.goto(H+'/?sessionID=t&rgs_url='+H+'&currency=USD'); await pg.wait_for_timeout(1200)
        await pg.click('#turbo'); await forced(pg,'base',270001,1); await pg.click('#spinBtn')
        print('base 10x+ spin:', await watch(pg,'base'))
        await pg.unroute('**/wallet/play'); await forced(pg,'barrage',105001,82)
        await pg.click('#buyBarrage'); await pg.click('#cfYes')
        log, counters, cls = await watch(pg,'jay')
        print('jaynanas screens:', log); print('counter texts:', counters[:6], '... spin button after:', cls)
        print('mp3 responses:', mp3, 'errors:', errs)
        await b.close()
asyncio.run(run())
