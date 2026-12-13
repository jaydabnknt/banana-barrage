# End-to-end check of the built frontend against the local mock RGS, at Stake's standard viewport sizes.
import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = 'http://localhost:8790/'
Q = '?sessionID=test&rgs_url=http://localhost:8790&lang=en&currency=USD&device={d}&social={s}'
SHOTS = sys.argv[1] if len(sys.argv) > 1 else 'shots/'

async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        out = {}
        for name, w, h, dev in [('desktop', 1200, 675, 'desktop'), ('popoutS', 400, 225, 'desktop'), ('mobileM', 375, 667, 'mobile'), ('popoutL', 800, 450, 'desktop')]:
            pg = await b.new_page(viewport={'width': w, 'height': h})
            errs, ext = [], []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'log') else None)
            pg.on('request', lambda r: ext.append(r.url) if not r.url.startswith('http://localhost:8790') and not r.url.startswith('data:') else None)
            await pg.goto(BASE + Q.format(d=dev, s='false'))
            await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'{SHOTS}{name}_idle.png')
            if name == 'desktop':
                await pg.click('#turbo')
                bal0 = await pg.inner_text('.landbal b')
                for i in range(6):
                    await pg.keyboard.press('Space')
                    for _ in range(80):
                        await pg.wait_for_timeout(250)
                        if not await pg.is_disabled('#betUp') or await pg.is_visible('#modal'):
                            break
                        if await pg.is_visible('#over'):
                            await pg.click('#over')
                out['balance_before'] = bal0
                out['balance_after_6'] = await pg.inner_text('.landbal b')
                await pg.screenshot(path=f'{SHOTS}{name}_played.png')
                await pg.click('#infoBtn'); await pg.wait_for_timeout(300)
                await pg.screenshot(path=f'{SHOTS}{name}_rules.png')
                out['rules_has_disclaimer'] = 'Malfunction voids all wins and plays' in await pg.inner_text('#modalB')
                await pg.click('#modalX')
                await pg.click('#buyJay'); await pg.wait_for_timeout(300)
                await pg.screenshot(path=f'{SHOTS}{name}_confirm.png')
                out['buy_needs_confirm'] = await pg.is_visible('#cfYes')
                await pg.click('#cfNo')
                await pg.click('#auto'); await pg.wait_for_timeout(300)
                out['autoplay_needs_confirm'] = await pg.is_visible('#autoGo')
                await pg.click('#autoNo')
            out[name] = {'errors': errs[:5], 'external_requests': ext[:5]}
            await pg.close()
        # social mode wording
        pg = await b.new_page(viewport={'width': 1200, 'height': 675})
        await pg.goto(BASE + Q.format(d='desktop', s='true')); await pg.wait_for_timeout(1000)
        await pg.click('#infoBtn'); await pg.wait_for_timeout(300)
        txt = (await pg.inner_text('#stage')).lower()
        import re
        out['social_restricted_hits'] = sorted(set(re.findall(r'\b(bet|bets|betting|buy|bought|purchase|pays?|paid|cash|money|credit|currency|gamble|wager|stake|profit|deposit|withdraw|paytable)\b', txt)))
        await pg.close()
        # replay mode
        pg = await b.new_page(viewport={'width': 1200, 'height': 675})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(BASE + '?replay=true&rgs_url=http://localhost:8790&game=bb&version=1&mode=jaynanas&event=5&amount=2000000&currency=EUR&lang=de')
        await pg.wait_for_timeout(1200)
        out['replay_cost'] = await pg.inner_text('#replayCost')
        await pg.click('#replayPlay'); await pg.click('#turbo') if await pg.is_visible('#turbo') else None
        for _ in range(240):
            await pg.wait_for_timeout(250)
            if await pg.is_visible('#over'): await pg.click('#over')
            if (await pg.inner_text('#replayResult')).strip(): break
        out['replay_result'] = await pg.inner_text('#replayResult')
        out['replay_again'] = await pg.inner_text('#replayPlay')
        out['replay_errors'] = errs[:3]
        await pg.screenshot(path=f'{SHOTS}replay_done.png')
        await b.close()
        print(json.dumps(out, indent=1))

asyncio.run(run())
