# Targeted re-checks for the self-check fixes, using request interception against the mock RGS.
import asyncio, json
from playwright.async_api import async_playwright
H = 'http://localhost:8790'
U = H + '/?sessionID=t&rgs_url=' + H + '&lang=en&currency=USD&device=desktop'
out = {}

async def idle(pg, n=600):
    for _ in range(n):
        await pg.wait_for_timeout(200)
        if await pg.is_visible('#over'): await pg.click('#over')
        if not await pg.is_disabled('#infoBtn'): return

async def run():
    async with async_playwright() as p:
        b = await p.chromium.launch()

        # [242] bet config from authenticate + a saved bet must not override the default
        pg = await b.new_page(viewport={'width': 1024, 'height': 576})
        await pg.goto(U); await pg.wait_for_timeout(800)
        await pg.evaluate("localStorage.setItem('bb-bet', JSON.stringify({amount: 50000000}))")
        async def auth_rewrite(route):
            r = await route.fetch(); d = await r.json()
            d['config'].update({'minBet': 1000000, 'maxBet': 2000000, 'stepBet': 250000, 'defaultBetLevel': 1500000, 'betLevels': [1000000, 1250000, 1500000, 2000000]})
            await route.fulfill(response=r, json=d)
        await pg.route('**/wallet/authenticate', auth_rewrite)
        await pg.reload(); await pg.wait_for_timeout(1000)
        opens = await pg.inner_text('#betTxt')
        for _ in range(6):
            if not await pg.is_disabled('#betUp'): await pg.click('#betUp')
        top = await pg.inner_text('#betTxt'); up_disabled = await pg.is_disabled('#betUp')
        for _ in range(6):
            if not await pg.is_disabled('#betDown'): await pg.click('#betDown')
        bottom = await pg.inner_text('#betTxt')
        out['242'] = {'opens_on': opens, 'top': top, 'up_disabled_at_top': up_disabled, 'bottom': bottom}
        await pg.screenshot(path='shots/fix_laptop.png'); await pg.close()

        # [273] sub-cent win display + [221] end-round only for paying rounds
        pg = await b.new_page(viewport={'width': 1200, 'height': 675})
        calls = []
        pg.on('request', lambda r: calls.append(r.url.split('/wallet/')[-1]) if '/wallet/' in r.url else None)
        tiny = {'balance': {'amount': 999900000, 'currency': 'USD'}, 'round': {'payoutMultiplier': 0.01, 'costMultiplier': 1, 'active': True, 'mode': 'base', 'amount': 100000,
                'state': [{'t': 'reveal', 'g': 'base', 'b': ['eiBh', 'ifCi', 'iBfi', 'hCee', 'hAgh'], 'm': 1}, {'t': 'spinEnd', 'n': 0, 'sw': 1, 'tw': 1}, {'t': 'finalWin', 'a': 1}]}}
        await pg.goto(U); await pg.wait_for_timeout(800)
        while not await pg.is_disabled('#betDown'): await pg.click('#betDown')
        await pg.route('**/wallet/play', lambda route: route.fulfill(json=tiny))
        await pg.click('#turbo'); await pg.click('#spinBtn'); await idle(pg)
        out['273'] = {'bet': await pg.inner_text('#betTxt'), 'win_shown': await pg.inner_text('#win'), 'msg': await pg.inner_text('#msg')}
        await pg.unroute('**/wallet/play')
        calls.clear(); plays = []
        async def watch(route):
            r = await route.fetch(); d = await r.json(); plays.append(d['round']['payoutMultiplier']); await route.fulfill(response=r, json=d)
        await pg.route('**/wallet/play', watch)
        for _ in range(8):
            await pg.click('#spinBtn'); await idle(pg)
        seq = [c for c in calls if c in ('play', 'end-round')]
        bad = []; pi = 0
        for i, c in enumerate(seq):
            if c == 'play':
                nxt = seq[i + 1] if i + 1 < len(seq) else None
                if plays[pi] > 0 and nxt != 'end-round': bad.append(f'win {plays[pi]} without end-round')
                if plays[pi] == 0 and nxt == 'end-round': bad.append('end-round after 0x')
                pi += 1
        out['221'] = {'payouts': plays, 'sequence': seq, 'problems': bad}

        # [107] speaker mutes all, music button follows
        await pg.click('#sfxBtn')
        out['107'] = {'speaker_label': await pg.get_attribute('#sfxBtn', 'aria-label'), 'music_btn_disabled': await pg.is_disabled('#musicBtn')}
        await pg.click('#sfxBtn')
        # [235] guide text
        await pg.click('#infoBtn'); txt = await pg.inner_text('#modalB'); await pg.click('#modalX')
        out['235'] = all(k in txt for k in ['×: closes', 'Win screens', 'Play again', 'all sound on or off'])
        out['185_disclaimer_unchanged'] = 'TM and © 2026 Engine' in txt
        await pg.close()

        # [77] socialCasino flag from authenticate switches wording, [78] XEC shows SC
        pg = await b.new_page(viewport={'width': 1200, 'height': 675})
        async def social(route):
            r = await route.fetch(); d = await r.json(); d['config']['jurisdiction']['socialCasino'] = True; d['balance']['currency'] = 'XEC'
            await route.fulfill(response=r, json=d)
        await pg.route('**/wallet/authenticate', social)
        await pg.goto(H + '/?sessionID=t&rgs_url=' + H + '&lang=en&currency=XEC&device=desktop'); await pg.wait_for_timeout(1000)
        out['77_78'] = {'bet_label': await pg.inner_text('.bet .tiny'), 'balance': await pg.inner_text('.landbal b'), 'feature_text': await pg.inner_text('#featD'), 'has_dollar': '$' in await pg.inner_text('#stage')}
        await pg.close()

        # [223] viewport
        pg = await b.new_page(); await pg.goto(U)
        out['223'] = await pg.get_attribute('meta[name=viewport]', 'content'); await pg.close()

        # [174] + [243] replay at popout S
        pg = await b.new_page(viewport={'width': 400, 'height': 225})
        wallet = []; pg.on('request', lambda r: wallet.append(r.url) if '/wallet/' in r.url else None)
        await pg.goto(H + '/?replay=true&rgs_url=' + H + '&game=bb&version=1&mode=barrage&event=7&amount=1000000&currency=XSC&lang=fr&social=true')
        await pg.wait_for_timeout(1200)
        cost = await pg.inner_text('#replayCost')
        await pg.screenshot(path='shots/fix_replay_popoutS_start.png')
        await pg.click('#replayPlay')
        for _ in range(900):
            await pg.wait_for_timeout(200)
            if await pg.is_visible('#over'): await pg.click('#over')
            if (await pg.inner_text('#replayResult')).strip(): break
        await pg.screenshot(path='shots/fix_replay_popoutS_end.png')
        out['174_243'] = {'cost_line': cost, 'result': await pg.inner_text('#replayResult'), 'again': await pg.inner_text('#replayPlay'), 'wallet_calls': wallet}
        await b.close()
    print(json.dumps(out, indent=1, ensure_ascii=False))
asyncio.run(run())
