# Banana Barrage

A banana-themed 5×4, 1,024-ways tumble slot for Stake Engine. Every tumble doubles the multiplier (up to 32× in the base game, 128× in free spins). There are Wild and Bonus Cannons, Jaynanas free spins, Barrage Spins, Feature Spins and the hidden Banana Banger. Every mode returns 96.00% and has a 10,000× max win.

Version 1.5.0. The art is all drawn in code (SVG and canvas) and the game makes no external requests.

## What's in the repo

| Path | What it is |
|---|---|
| `dist/frontend/` | Upload-ready game for Engine → **Frontend** (`index.html` at the top level) |
| `dist/math/` | `index.json` and the 5 lookup tables for Engine → **Math** |
| `dist/math/books/` | The 5 books (`books_<mode>.jsonl.zst`, 72–93 MB each), split into 26 MB parts for GitHub. Join them with the one command in `JOIN_BOOKS.txt`, then upload them to Engine → **Math** with `dist/math/` |
| `dist/stats.json` | RTP, hit rate, feature and max-win odds and win ranges for every mode |
| `tile/` | Tile art for Engine's Tile Editor (PNG) and its source (`tile.html`, `shoot.py`) |
| `engine.js` | Game rules: reels, ways evaluation, tumbles, cannons, bonuses |
| `book.js` | Turns a played round into the compact event list stored in the books |
| `gen.js` | Generates the books and lookup tables (seeded, so the output is reproducible) |
| `build.js` | Merges the generator output and builds the frontend into `build/` |
| `validate.js` | Checks the math against the Engine format and replays every book |
| `mockrgs.js` | Local RGS (wallet, replay, static files) for playing the built game against the real books |
| `preview_build.py` | Single-file demo build (`build/banana-barrage-preview.html`) |
| `frontend/` | Frontend sources: `game.src.js`, `art.part.js` (symbols), `renderer.js` (reels), `scene.js`, `index.html`, `style.css` |
| `audio/` | Music: base game "Under the Canopy" (`under_the_canopy_source.mp3`, loop in `out/music_canopy.mp3`), bonus loops rendered by `synth.py` |
| `fonts/` | Lilita One and Baloo 2 (SIL OFL) |
| `tests/` | Browser tests (Playwright) against the mock RGS on port 8790 |

## Modes

All modes: 96.00% RTP · 10,000× max win. The max win gets more likely the more a mode costs.

| Mode | Cost | What it does | Max win |
|---|---|---|---|
| `base` | 1× | Standard spin | 1 in 8.3M |
| `feature` | 1.5× | Feature Spins: Jaynanas ~3.3× and Banana Banger ~3× as often | 1 in 4.9M |
| `cannon` | 2× | Cannon Spins switch: the Wild Cannon fires on every spin (3–6 Wilds) | 1 in 4.1M |
| `jaynanas` | 60× | Instant Jaynanas | 1 in 308k |
| `barrage` | 80× | Instant Jaynanas starting at 32× | 1 in 157k |

## What changed in v1.6.1

**No more "$0.00" wins.**
- **The bug:** each tumble win was rounded to the nearest 0.01× of the bet, and the smallest wins were worth less than that. About 27% of symbol wins were stored as 0, so the game showed real winning combinations as "+$0.00". About 6% of base spins showed a win but paid nothing.
- **The fix in the math:** every win is now paid in 0.01× steps with a minimum of 0.01×, so every win shown is a real amount and the wins shown add up exactly to the payout. `validate.js` now fails on any zero win and on wins that don't add up.
- **The fix in the display:** amounts below a cent show as many decimals as they need, so a $0.01 bet's smallest win reads $0.0001. Count-up animations use the final amount's decimals and never show a zero.

**Max win 10,000× (was 50,000×), with a stronger base game.**
- The return that was reserved for wins over 10,000× now goes to everyday wins:
  - Symbol values are doubled.
  - The base-game multiplier caps at 32×; it's 128× in free spins.
  - The Wild Cannon fires on 35% of base spins (was 10%).
  - Cannon Spins drop 6 Wilds on 1 in 3 spins (otherwise 3–5).
- Base game results:
  - A 1–5× win comes about 1 spin in 10 (was 1 in 24).
  - A 5–20× win comes about 1 in 30 (was 1 in 48).
  - Jaynanas comes about 1 in 313 (was 1 in 383).
- Every mode is still 96.00%. Chance of the max win:

  | Mode | Max win |
  |---|---|
  | Base | 1 in 7.6M |
  | Feature Spins | 1 in 4.9M |
  | Cannon Spins | 1 in 4.1M |
  | Jaynanas | 1 in 358k |
  | Barrage Spins | 1 in 174k |
- During free spins the multiplier meter now shows the free-spin cap (it always showed the base cap).

## What changed in v1.6

Visual and UI remake. The math, the game rules and the RGS calls are unchanged from v1.5.

- New dark jungle theme with high-contrast text: white and light mint text on dark green panels, and gold for money, prices and wins. Secondary text is at least 6.5:1 contrast against its panel.
- New layout:
  - A header with the logo and the sound and rules buttons.
  - The multiplier and messages on the left; the reels in the centre.
  - A **Features** panel on the right with the Feature Spins and Cannon Spins switches and the two bonus buys.
  - One bottom bar with balance, bet, spin, autoplay, turbo and win.
  - On phones, everything is stacked in one column and fits without scrolling (checked at 375×667 to 460×900).
- Background, reel panel, pop-ups, big-win screens and bonus intros were all redrawn in the new palette. The multiplier ring changes colour as it climbs.
- Replays hide the Features panel as well as the controls.
- Small popouts use a compact layout: secondary text is hidden and the key numbers are bigger.

## What changed in v1.5

**Math: rounded costs.** Feature Spins 1.5× (was 1.41×), Cannon Spins 2× (was 1.95×), Jaynanas 60× (was 61×), Barrage Spins 80× (was 82×). Every mode still returns 96.00% with a 50,000× max win, and `validate.js` replays every book cleanly. The base game is unchanged (byte-identical book). To keep the costs fair without bending the weights too far:
- Feature Spins: the Bonus Cannon fires on 0.55% of spins (was 0.42%), so Jaynanas start about 1 in 114 spins (was 1 in 136).
- Cannon Spins: the Wild Cannon lands 3, 4 or 5 Wilds, and 6 Wilds 1 time in 14 (was 3–5).
- Jaynanas and Barrage Spins: the lookup tables are refitted to the new costs.

Regenerate with `COSTS='{"feature":1.5,"cannon":2,"jaynanas":60,"barrage":80}' node gen.js build/math`.

**Text.** All player-facing text rewritten in plain, informative language: the multiplier meter ("Next tumble: 2×"), the scatter counter ("Scatters: 2 of 3", "3 scatters · 8 free spins"), win messages ("5 Slices on 4 ways: $0.02"), free-spin intros, and new win-tier names (Nice, Big, Huge, Mega, Epic, Legendary, Ultimate Win). The rules are reorganised with a worked example, a symbol-value table and a mode table that says what each mode does. Social-mode wording is kept throughout.

**UI.**
- Cannon Spins is now a switch like Feature Spins: once it's on, every spin is a Cannon Spin (2× bet) until you turn it off. Only one of the two switches can be on, both lock during autoplay, and neither is remembered between sessions, so the game always opens on normal spins.
- Buy buttons say what you get ("One spin with 3–6 Wilds", "8–15 free spins", "Free spins from 32×").
- Buy windows explain the feature and show the cost, and the Buy button is disabled with a message when the balance is too low.
- With Feature Spins on, the spin button is tagged FEATURE and the bet panel shows the real cost per spin.
- Compact layout for small popouts (under 400 px tall): larger key text, secondary text hidden.
- Balance flashes when it goes up, the win amount pops in, windows animate open, and the spin button glows when it's ready.
- Esc closes windows and skips win screens. Hover states on desktop, and labels on all icon buttons.
- Taller portrait layout so every control stays on screen on phones.

## What changed in v1.4

**Math**
- Max win raised from 5,000× to 50,000× in every mode, with new 5,000–49,999× and 50,000× win tiers that come from both bonuses.
- Better base game: symbol pays are 12% higher and the Wild Cannon fires on 10% of spins (was 7%). The base game now returns about 72% of the 96% on its own, up from about 62%.
- To pay for that, bonuses are rarer in the base game: Jaynanas about 1 in 380 spins (was 1 in 208), Banana Banger about 1 in 68,000 (was 1 in 29,000).
- Buy costs changed: Feature Spins 1.41×, Cannon Spin 1.95×, Jaynanas 61×, Barrage Spins 82×.

**Music:** the base game plays "Under the Canopy" (supplied track). It plays the intro once, then loops 30.5s–136.5s with a crossfade at the seam. Jaynanas and the Banana Banger keep their own loops.

**Win screens:** two new tiers for huge wins: Banana Bonanza! (2,500×+) and Legendary Bunch! (10,000×+).

## What changed in v1.3

**Music:** a new original soundtrack, composed and pre-rendered as three seamless loops that crossfade:
- base game, 100 BPM (replaced in v1.4)
- Jaynanas, 114 BPM
- Banana Banger, 122 BPM

The instruments are steel-pan lead, marimba, ukulele, bass, pad, congas, shaker and drums, with reverb and delay. It's generated by `audio/synth.py` and shipped as `audio/*.mp3`.

**Win screens:**
- Any single spin paying 10× the base bet or more gets a tiered win screen: Nice Win → Big Win → Mega Bunch → Bananas! → Top Banana!
- This works in the base game and on every free spin.
- Each bonus ends with a "Total Win" screen.

**Spin button:** during a bonus, the banana spin button turns into a free-spins counter ("7 SPINS LEFT").

## What changed in v1.2 / v1.2.1

**Art**
- All 11 symbols redrawn with full shading: inner shadows, glossy highlights, faces, and WILD/SCATTER name plates.
- A painted, animated banana-plantation scene, a wooden reel crate and a glossy logo.
- New tile art.

**Animation**
- Canvas reel renderer: spins with motion blur, staggered stops with a bounce, and scatter anticipation.
- Wins pulse, glow and get a light sweep. Tumbles explode, the Wild flips in, and symbols drop with gravity.
- A multiplier orb flies to the badge, and the cannon fires.
- Escalating big-win sequence and a wipe transition into bonuses. Free spins run 25% faster than base spins.

**Review fixes**
- The game opens on `defaultBetLevel`.
- Sub-cent wins show exactly.
- Social mode also switches on via `jurisdiction.socialCasino`.
- XEC shows as SC.
- One button mutes all sound.
- The controls guide covers every button.
- Double-tap zoom is blocked.
- The replay shows the cost multiplier.
- The disclaimer uses the required text, ending "TM and © 2026 Engine."

## Building

You need Node 22.15 or newer (built-in zstd), plus Python 3 with fontTools for the font subsets. Playwright is only needed for the tests and the tile.

```
node gen.js build/math                      # books + lookup tables, about 5 min (ONLY=base,feature limits the modes)
node build.js                               # merge index/stats, build build/frontend
node --max-old-space-size=4000 validate.js build/math   # Engine format check + replay of every book
node --max-old-space-size=5000 mockrgs.js 8790          # http://localhost:8790/?sessionID=x&rgs_url=http://localhost:8790
python3 tests/e2e_fix.py                    # review checks against the mock RGS
python3 preview_build.py                    # single-file demo
python3 tile/shoot.py                       # re-render the tile PNGs
```

The generator is seeded, so `node gen.js` reproduces the books in `dist/math/books/` byte for byte. Their SHA-256 sums are in `dist/math/SHA256SUMS.txt`.
