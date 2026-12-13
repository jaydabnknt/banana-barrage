import os
import asyncio
from playwright.async_api import async_playwright
async def run():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1700,'height':1700})
        await pg.goto('file://' + os.path.abspath('tile/tile.html')); await pg.wait_for_timeout(1000)
        await pg.locator('#bgP').screenshot(path='tile/tile_background_portrait_1200x1600.png')
        await pg.locator('#bgL').screenshot(path='tile/tile_background_landscape_1600x1200.png')
        await pg.locator('#fg').screenshot(path='tile/tile_foreground_1200x1200.png', omit_background=True)
        pg2=await b.new_page(viewport={'width':700,'height':900}, device_scale_factor=2)
        await pg2.goto('file://' + os.path.abspath('tile/tile.html')); await pg2.wait_for_timeout(1000)
        await pg2.locator('#preview').screenshot(path='tile/tile_preview_600x800@2x.png')
        await b.close()
asyncio.run(run())
