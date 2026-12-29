// Banana Barrage — Engine frontend.
// The frontend is an animation layer only: every outcome comes from the RGS (/wallet/play) as a
// list of book events. Without an rgs_url it runs as a clearly labelled offline preview.
(function () {
  'use strict';
  const E = window.BananaEngine, CFG = window.BB_CONFIG, ROWS = 4, REELS = 5;
  const $ = id => document.getElementById(id);
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- launch parameters ---------------- */
  const Q = new URLSearchParams(location.search);
  const URLP = {
    sessionID: Q.get('sessionID') || '', rgs: Q.get('rgs_url') || '', lang: Q.get('lang') || 'en', currency: Q.get('currency') || '',
    device: Q.get('device') || '', social: Q.get('social') === 'true', demo: Q.get('demo') === 'true',
    replay: Q.get('replay') === 'true', game: Q.get('game') || '', version: Q.get('version') || '', mode: Q.get('mode') || '', event: Q.get('event') || '', amount: Number(Q.get('amount')) || 0,
  };
  const RGS = URLP.rgs ? (/^https?:\/\//.test(URLP.rgs) ? URLP.rgs : 'https://' + URLP.rgs).replace(/\/+$/, '') : '';
  // Offline preview only when asked for (?preview=true, or the single-file preview build). A missing
  // rgs_url is an error, never a silent fallback to demo credits.
  const PREVIEW = !RGS && (Q.get('preview') === 'true' || window.BB_PREVIEW === true);
  let SOCIAL = URLP.social;
  const API_MULT = 1e6;

  /* ---------------- text (English; social mode swaps restricted words) ---------------- */
  const TXT = {
    balance: ['Balance', 'Balance'], betLabel: ['Bet', 'Play amount'], spinCost: ['Spin costs {a}', 'Spin uses {a}'],
    ripeness: ['Multiplier', 'Multiplier'], doubles: ['Doubles every tumble', 'Doubles every tumble'],
    nextMult: ['Next tumble: {m}×', 'Next tumble: {m}×'], maxMult: ['Maximum reached', 'Maximum reached'],
    featName: ['Feature Spins', 'Feature Spins'], cannonName: ['Cannon Spins', 'Cannon Spins'], jayName: ['Jaynanas', 'Jaynanas'], barrageName: ['Barrage Spins', 'Barrage Spins'],
    canOff: ['Off · {c}× bet per spin for {w} Wilds on every spin', 'Off · {c}× play amount per spin for {w} Wilds on every spin'],
    canOn: ['On · {a} per spin · {w} Wilds on every spin', 'On · {a} per spin · {w} Wilds on every spin'],
    jayDesc: ['{s} free spins', '{s} free spins'], barrageDesc: ['Free spins from {m}×', 'Free spins from {m}×'],
    featOff: ['Off · {c}× bet per spin for free spins about {x}× as often', 'Off · {c}× play amount per spin for free spins about {x}× as often'],
    featOn: ['On · {a} per spin · free spins about {x}× as often', 'On · {a} per spin · free spins about {x}× as often'],
    tapSpin: ['Press Spin or the spacebar to play.', 'Press Spin or the spacebar to play.'],
    noWin: ['No win this spin.', 'No win this spin.'], noWinFs: ['No win on this free spin.', 'No win on this free spin.'],
    roundWon: ['You won {a} ({x}× your bet)', 'You won {a} ({x}× your play amount)'],
    replayTitle: ['Replay', 'Replay'], replayPlay: ['Play replay', 'Play replay'], replayAgain: ['Watch again', 'Watch again'],
    replayCost: ['{m} · {c}× · Bet {a} · Real cost {r}', '{m} · {c}× · Play amount {a} · Real amount {r}'],
    replayResult: ['Result: {x}× · won {a}', 'Result: {x}× · won {a}'],
    confirmBuyH: ['Buy {n}', 'Play {n}'],
    confirmCost: ['Cost: {a} ({c}× your {b} bet)', 'Amount: {a} ({c}× your {b} play amount)'],
    confirmYes: ['Buy for {a}', 'Play for {a}'], cancel: ['Cancel', 'Cancel'],
    autoH: ['Autoplay', 'Autoplay'], autoBody: ['Choose how many spins to play automatically at {a} each. Autoplay stops when a bonus starts, when your balance runs low, or when you press Spin.', 'Choose how many spins to play automatically at {a} each. Autoplay stops when a bonus starts, when your balance runs low, or when you press Spin.'],
    autoStart: ['Start autoplay', 'Start autoplay'], autoLeft: ['Autoplay: {n} spins left', 'Autoplay: {n} spins left'],
    insufficient: ['Your balance is too low for this. Lower the bet or add funds.', 'Your balance is too low for this. Lower the play amount or get coins.'],
    errH: ['Something went wrong', 'Something went wrong'], errConnect: ['Could not connect to the game server. Check your connection and reload the game.', 'Could not connect to the game server. Check your connection and reload the game.'], errSession: ['Your session has expired. Reload the game to continue.', 'Your session has expired. Reload the game to continue.'],
    errGeneric: ['The game server could not complete the request ({c}). Reload the game to finish any unfinished round.', 'The game server could not complete the request ({c}). Reload the game to finish any unfinished round.'],
    resume: ['Finishing your last round…', 'Finishing your last round…'],
    preview: ['Offline preview · demo credits · not connected to the RGS', 'Offline preview · demo coins · not connected to the server'],
    rulesH: ['Game rules', 'Game rules'],
    scBase: ['Scatters: {n} of 3', 'Scatters: {n} of 3'], scAward: ['{n} scatters · {s} free spins', '{n} scatters · {s} free spins'], scBanger: ['{n} scatters · Banana Banger', '{n} scatters · Banana Banger'],
    scFree: ['Scatters: {n}', 'Scatters: {n}'], scPlus: ['{n} scatters · +{s} free spins', '{n} scatters · +{s} free spins'],
    spinsLeft: ['{f} · {n} spins left', '{f} · {n} spins left'], dropped: ['A Scatter landed in the tumble', 'A Scatter landed in the tumble'],
    wildCannon: ['Wild Cannon: {n} Wild{s} added', 'Wild Cannon: {n} Wild{s} added'], bonusCannon: ['Bonus Cannon: Scatters added', 'Bonus Cannon: Scatters added'],
    winLine: ['{k} {sym} on {w} way{ws}: {a}', '{k} {sym} on {w} way{ws}: {a}'], moreWins: [' (+{n} more)', ' (+{n} more)'],
    fsIntro: ['{n} free spins · the multiplier carries over between spins', '{n} free spins · the multiplier carries over between spins'],
    fsIntroStart: ['{n} free spins · multiplier starts at {m}× and carries over', '{n} free spins · multiplier starts at {m}× and carries over'],
    bangerIntro: ['{n} free spins from {m}× · pays at least {min}×', '{n} free spins from {m}× · wins at least {min}×'],
    plusSpins: ['+{n} FREE SPINS', '+{n} FREE SPINS'], guarantee: ['MINIMUM WIN<br>RAISED TO {min}×', 'MINIMUM WIN<br>RAISED TO {min}×'],
    spinWin: ['Spin win', 'Spin win'], fsWin: ['Free spin win', 'Free spin win'], totalWin: ['TOTAL WIN', 'TOTAL WIN'],
  };
  const t = (k, v = {}) => (TXT[k] ? TXT[k][SOCIAL ? 1 : 0] : k).replace(/\{(\w+)\}/g, (_, n) => v[n] ?? '');
  const applyTexts = () => document.querySelectorAll('[data-t]').forEach(el => { el.textContent = t(el.dataset.t); });
  applyTexts();

  /* ---------------- money ---------------- */
  const CUR = { USD: ['$', 2], CAD: ['CA$', 2], JPY: ['¥', 0], EUR: ['€', 2], RUB: ['₽', 2], CNY: ['CN¥', 2], PHP: ['₱', 2], INR: ['₹', 2], IDR: ['Rp', 0], KRW: ['₩', 0], BRL: ['R$', 2], MXN: ['MX$', 2], DKK: ['KR', 2, 1], PLN: ['zł', 2, 1], VND: ['₫', 0, 1], TRY: ['₺', 2], CLP: ['CLP', 0, 1], ARS: ['ARS', 2, 1], PEN: ['S/', 2, 1], XGC: ['GC', 2, 1], XSC: ['SC', 2, 1], XEC: ['SC', 2, 1], BTC: ['BTC', 6, 1] };
  let currency = URLP.currency || 'USD';
  // Amounts are shown exactly: the currency's usual decimals, plus extra digits only when a value
  // (e.g. a sub-cent win) can't be shown exactly with them. exact=false is for count-up animations.
  // Decimals needed to show an amount exactly: the currency's usual ones, more for sub-cent amounts (up to 6).
  function decsFor(apiAmount) {
    const m = CUR[currency] || [currency, 2, 1]; let d = m[1];
    while (d < 6 && apiAmount % Math.round(API_MULT / 10 ** d) !== 0) d++;
    return d;
  }
  // money(a) shows a exactly. money(a, target) is for count-up frames: it uses the target's decimals,
  // so a sub-cent win counts up as $0.0001, $0.0002 … instead of sitting on $0.00.
  function money(apiAmount, target) {
    const m = CUR[currency] || [currency, 2, 1], d = decsFor(target == null ? apiAmount : target);
    const s = (apiAmount / API_MULT).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    return m[2] ? `${s} ${m[0]}` : `${m[0]}${s}`;
  }
  // A count-up frame: blank until the value is above zero at the target's decimals, so no win ever reads 0.00.
  const moneyFrame = (apiAmount, target) => { const step = API_MULT / 10 ** decsFor(target); return apiAmount >= step / 2 ? money(apiAmount, target) : ''; };
  const xFmt = x => (+x).toLocaleString('en-US', { maximumFractionDigits: 2 });

  /* ---------------- symbol art ---------------- */
  // Symbol artwork (original). Every shape goes through vol(): a gradient body, a soft core shadow on the
// lower edge, a light rim on the upper edge, a glossy highlight and an outline, which gives a lit 3D look.
  const OUT = '#3b1f0b';
  let VUID = 0;
  function vol(d, pal, o = {}) {
    const id = 'bb' + (++VUID), [hi, mid, lo] = pal;
    const spec = o.spec ? `<ellipse cx="${o.spec[0]}" cy="${o.spec[1]}" rx="${o.spec[2]}" ry="${o.spec[3]}" transform="rotate(${o.spec[4] || 0} ${o.spec[0]} ${o.spec[1]})" fill="#fff" opacity="${o.specA ?? .75}" filter="url(#${id}s)"/>` : '';
    return `<defs><linearGradient id="${id}g" x1="${o.gx1 ?? .1}" y1="${o.gy1 ?? 0}" x2="${o.gx2 ?? .7}" y2="${o.gy2 ?? 1}"><stop offset="0" stop-color="${hi}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
      <clipPath id="${id}c"><path d="${d}"/></clipPath>
      <filter id="${id}b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${o.blur ?? 2.6}"/></filter>
      <filter id="${id}s" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${o.sblur ?? 1.4}"/></filter></defs>
      <path d="${d}" fill="url(#${id}g)"/>
      <g clip-path="url(#${id}c)">
        <path d="M-60 -60 H160 V160 H-60 Z ${d}" fill-rule="evenodd" fill="${o.core || lo}" opacity="${o.ca ?? .9}" filter="url(#${id}b)" transform="translate(${-(o.cx ?? 3)} ${-(o.cy ?? 4)})"/>
        <path d="M-60 -60 H160 V160 H-60 Z ${d}" fill-rule="evenodd" fill="#fff" opacity="${o.ra ?? .7}" filter="url(#${id}s)" transform="translate(${o.rx ?? 1.6} ${o.ry ?? 2})"/>
        ${spec}${o.inner || ''}
      </g>
      <path d="${d}" fill="none" stroke="${o.ol || OUT}" stroke-width="${o.ow ?? 2.6}" stroke-linejoin="round" stroke-linecap="round"/>`;
  }
  const PAL = {
    yellow: ['#fff6b0', '#ffd21f', '#d08a00'], gold: ['#fffbd6', '#ffc61a', '#a95f00'], green: ['#e4f9a8', '#93cc3e', '#3f6e14'],
    choc: ['#b37446', '#5c3316', '#24110a'], cream: ['#fffdf4', '#fff0c4', '#d6b373'], pink: ['#ffe0ea', '#ff8db0', '#c63c69'],
    glass: ['#f2fdff', '#9adcf6', '#2f8ec0'], red: ['#ffb0a4', '#e8243a', '#7d0815'], bread: ['#f0bd7a', '#b9732b', '#5f3410'],
    wood: ['#f6dcae', '#d6a062', '#8e5a2a'], leaf: ['#d8f7a0', '#6fbf3a', '#2f6a17'], sail: ['#ffffff', '#f3efe6', '#b9b0a0'], sailR: ['#ffc2b6', '#ff5b3a', '#a3200c'],
    blue: ['#cdeeff', '#3aa7e0', '#11577d'], purple: ['#e9d7ff', '#9b6cff', '#4b2aa0'],
  };
  const BAN = 'M20 30 C18 62 46 86 82 76 C86 75 87 70 83 69 C54 72 34 56 30 30 C29 25 21 25 20 30 Z';
  function banana(fill, extra = '') {   // simple flat banana (spin button, particles)
    return `<g ${extra}><path d="${BAN}" fill="${fill}" stroke="${OUT}" stroke-width="3.5" stroke-linejoin="round"/><path d="M24 29 L22 17 L30 16 L30 28" fill="#7aa83a" stroke="${OUT}" stroke-width="3.5" stroke-linejoin="round"/><path d="M83 69 C88 71 88 75 84 76" stroke="${OUT}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M29 42 C35 60 52 70 72 71" stroke="rgba(255,255,255,.6)" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
  }
  function banana3d(pal, extra = '', o = {}) {
    return `<g ${extra}>${vol('M24 29 L22 15 Q26 12 31 15 L31 28 Z', PAL.leaf, { cw: 4, rw: 2, blur: 1.2, ow: 2.4 })}
      ${vol(BAN, pal, Object.assign({ spec: [36, 50, 3.2, 11, -38], cw: 10, rw: 5 }, o))}
      <path d="M26 40 C30 60 50 73 79 72" fill="none" stroke="${pal[2]}" stroke-width="2" opacity=".35" stroke-linecap="round"/>
      ${vol('M82 68.5 C88 70 89 75 84 77 C83 74 83 71 82 68.5 Z', PAL.choc, { cw: 3, rw: 1.5, blur: .8, ow: 2.2 })}</g>`;
  }
  function eyes(x, y, mood, sc = 1) {
    const e = (ex) => `<ellipse cx="${ex}" cy="${y}" rx="${4.2 * sc}" ry="${5.2 * sc}" fill="#fff" stroke="${OUT}" stroke-width="1.6"/>
      <ellipse cx="${ex + .8 * sc}" cy="${y + 1 * sc}" rx="${2.5 * sc}" ry="${3.2 * sc}" fill="#2a1408"/><circle cx="${ex + 1.7 * sc}" cy="${y - .5 * sc}" r="${1 * sc}" fill="#fff"/>`;
    const brows = mood === 'grump' ? `<path d="M${x - 12 * sc} ${y - 8 * sc} L${x - 3 * sc} ${y - 4.5 * sc} M${x + 12 * sc} ${y - 8 * sc} L${x + 3 * sc} ${y - 4.5 * sc}" stroke="${OUT}" stroke-width="2.6" stroke-linecap="round"/>` : '';
    const mouth = mood === 'grump'
      ? `<path d="M${x - 5 * sc} ${y + 12 * sc} Q${x} ${y + 7 * sc} ${x + 5 * sc} ${y + 12 * sc}" stroke="${OUT}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
      : `<path d="M${x - 6 * sc} ${y + 8 * sc} Q${x} ${y + 15 * sc} ${x + 6 * sc} ${y + 8 * sc} Z" fill="#8a1d2c" stroke="${OUT}" stroke-width="1.8" stroke-linejoin="round"/><path d="M${x - 3 * sc} ${y + 11.5 * sc} Q${x} ${y + 13.5 * sc} ${x + 3 * sc} ${y + 11.5 * sc}" fill="#ff8fa3"/>
         <ellipse cx="${x - 11 * sc}" cy="${y + 7 * sc}" rx="${3 * sc}" ry="${2 * sc}" fill="#ff7f8f" opacity=".55"/><ellipse cx="${x + 11 * sc}" cy="${y + 7 * sc}" rx="${3 * sc}" ry="${2 * sc}" fill="#ff7f8f" opacity=".55"/>`;
    return e(x - 6.5 * sc) + e(x + 6.5 * sc) + brows + mouth;
  }
  const SPARK = (x, y, r) => `<path d="M${x} ${y - r} Q${x + r * .15} ${y - r * .15} ${x + r} ${y} Q${x + r * .15} ${y + r * .15} ${x} ${y + r} Q${x - r * .15} ${y + r * .15} ${x - r} ${y} Q${x - r * .15} ${y - r * .15} ${x} ${y - r} Z" fill="#fffbe0" stroke="#ffb300" stroke-width="1"/>`;
  function sliceDisc(cx, cy, r) {
    const seeds = [0, 1, 2, 3, 4].map(i => { const a = i * 1.2566 - 1.57, x = cx + Math.cos(a) * r * .33, y = cy + Math.sin(a) * r * .33; return `<ellipse cx="${x}" cy="${y}" rx="${r * .07}" ry="${r * .14}" fill="#7a4f22" transform="rotate(${i * 72} ${x} ${y})"/>`; }).join('');
    const c = (rr) => `M${cx - rr} ${cy} a${rr} ${rr} 0 1 0 ${rr * 2} 0 a${rr} ${rr} 0 1 0 ${-rr * 2} 0 Z`;
    return vol(c(r), PAL.yellow, { cw: r * .3, rw: r * .15, blur: r * .08, ow: 2.4 }) + vol(c(r * .8), PAL.cream, { cw: r * .25, rw: r * .1, blur: r * .1, ow: 0, spec: [cx - r * .35, cy - r * .35, r * .2, r * .12, -40], inner: seeds });
  }
  const DROP = (x, y, w, h, pal) => vol(`M${x} ${y} Q${x + w / 2} ${y + h * 1.6} ${x + w} ${y} Z`, pal, { cw: 2, rw: 1, blur: .6, ow: 1.8 });
  const scoop = (x, y, r, pal) => vol(`M${x - r} ${y + r * .3} Q${x - r * 1.05} ${y - r * 1.05} ${x} ${y - r} Q${x + r * 1.05} ${y - r * 1.05} ${x + r} ${y + r * .3} Q${x + r * .5} ${y + r * .55} ${x} ${y + r * .35} Q${x - r * .5} ${y + r * .55} ${x - r} ${y + r * .3} Z`, pal, { spec: [x - r * .35, y - r * .45, r * .25, r * .15, -30], cw: r * .5, rw: r * .25, blur: r * .14 });

  const ART = [
    // 0 Crown Banana (top symbol)
    `${banana3d(PAL.gold, '', { spec: [34, 48, 3.5, 13, -38] })}
     ${vol('M42 30 L44 11 L53 22 L61 7 L68 22 L79 12 L79 33 Q61 38 42 30 Z', PAL.gold, { cw: 5, rw: 3, blur: 1.4, spec: [52, 16, 2, 4, 20] })}
     ${vol('M40.5 30 Q61 39 80.5 33 L80 38 Q61 44 40 35 Z', PAL.red, { cw: 3, rw: 1.5, blur: .8, ow: 2 })}
     ${vol('M57 26 m-4.5 0 a4.5 4.5 0 1 0 9 0 a4.5 4.5 0 1 0 -9 0', PAL.blue, { cw: 2, rw: 1.5, blur: .8, ow: 1.8, spec: [55.5, 24.5, 1.2, 1, 0] })}
     <circle cx="44" cy="11" r="2.6" fill="#ff5b6e" stroke="${OUT}" stroke-width="1.4"/><circle cx="61" cy="7" r="2.6" fill="#7fe0ff" stroke="${OUT}" stroke-width="1.4"/><circle cx="79" cy="12" r="2.6" fill="#ff5b6e" stroke="${OUT}" stroke-width="1.4"/>
     ${eyes(47, 57, 'happy', .95)}${SPARK(14, 74, 7)}${SPARK(88, 44, 5.5)}${SPARK(70, 88, 4)}`,
    // 1 Bunch
    `${vol('M18 20 Q22 12 30 14 Q34 18 31 24 Q26 27 18 20 Z', PAL.choc, { cw: 3, rw: 2, blur: 1 })}
     ${banana3d(['#f4ffb0', '#d7e84a', '#8ea218'], 'transform="rotate(-30 26 22)"')}
     ${banana3d(PAL.yellow, 'transform="rotate(-12 26 22)"')}
     ${banana3d(['#fff8c0', '#ffd84a', '#d99100'], 'transform="rotate(6 26 22)"')}
     ${banana3d(['#fffad0', '#ffe066', '#e0a000'], 'transform="rotate(24 26 22)"')}
     ${vol('M17 19 Q24 10 33 15 L31 22 Q24 18 19 24 Z', PAL.leaf, { cw: 3, rw: 2, blur: 1, ow: 2.2 })}`,
    // 2 Banana Split
    `${vol('M8 56 Q50 102 92 56 Q50 66 8 56 Z', PAL.glass, { cw: 7, rw: 4, spec: [30, 68, 10, 2.4, 18], specA: .9 })}
     ${vol('M10 56 C22 44 38 48 50 54 C40 58 22 60 10 56 Z', PAL.yellow, { cw: 4, rw: 2, blur: 1.2 })}
     ${vol('M90 56 C78 44 62 48 50 54 C60 58 78 60 90 56 Z', PAL.yellow, { cw: 4, rw: 2, blur: 1.2 })}
     ${scoop(30, 46, 12, PAL.pink)}${scoop(70, 46, 12, PAL.choc)}${scoop(50, 40, 13.5, PAL.cream)}
     ${DROP(26, 52, 5, 6, PAL.pink)}${DROP(72, 52, 5, 7, PAL.choc)}
     ${vol('M41 30 Q50 18 59 30 Q55 27 50 30 Q45 27 41 30 Z', PAL.cream, { cw: 3, rw: 2, blur: 1 })}
     <path d="M50 22 C51 14 57 9 63 8" stroke="${OUT}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
     ${vol('M50 22 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0', PAL.red, { cw: 4, rw: 2, blur: 1, spec: [47.5, 19.5, 2, 1.4, -30], specA: .95 })}
     <g stroke-linecap="round" stroke-width="2.6"><path d="M38 35 L41 37" stroke="#4cc3ff"/><path d="M58 33 L61 31" stroke="#ff5b8a"/><path d="M24 42 L27 41" stroke="#ffd21f"/><path d="M73 40 L75 43" stroke="#7be36a"/><path d="M49 35 L52 34" stroke="#b07bff"/></g>`,
    // 3 Peely (peeled banana character)
    `${vol('M50 8 C39 8 35 21 35 36 L37 64 L63 64 L65 36 C65 21 61 8 50 8 Z', PAL.cream, { spec: [44, 22, 3, 9, -8], cw: 8 })}
     ${vol('M37 56 C26 60 13 73 11 90 C22 84 32 77 42 66 Z', PAL.yellow, { cw: 6, rw: 3, blur: 1.6 })}
     ${vol('M63 56 C74 60 87 73 89 90 C78 84 68 77 58 66 Z', PAL.yellow, { cw: 6, rw: 3, blur: 1.6 })}
     ${vol('M37 60 L40 94 L60 94 L63 60 Q50 66 37 60 Z', PAL.yellow, { cw: 6, rw: 3, blur: 1.6, spec: [44, 76, 2, 8, 0] })}
     ${vol('M45 90 L55 90 L54 98 L46 98 Z', PAL.choc, { cw: 2, rw: 1, blur: .6, ow: 2 })}
     ${eyes(50, 32, 'happy', .95)}`,
    // 4 Choco Pop
    `${vol('M45 70 L55 70 L55 96 Q50 99 45 96 Z', PAL.wood, { cw: 3, rw: 2, blur: 1, ow: 2.2 })}
     ${vol('M35 30 C35 12 65 12 65 30 L65 66 C65 78 35 78 35 66 Z', PAL.yellow, { spec: [42, 52, 2.5, 8, 0], cw: 8 })}
     ${vol('M35 30 C35 12 65 12 65 30 L65 48 C61 55 58 45 54 52 C50 59 47 46 43 54 C39 58 37 49 35 51 Z', PAL.choc, { spec: [42, 24, 3, 7, -10], specA: .8, cw: 7 })}
     <g stroke-linecap="round" stroke-width="3"><path d="M41 25 L45 23" stroke="#ff5b8a"/><path d="M52 21 L55 25" stroke="#4cc3ff"/><path d="M58 31 L61 29" stroke="#ffd21f"/><path d="M43 37 L46 39" stroke="#7be36a"/><path d="M54 37 L57 35" stroke="#fff"/><path d="M48 30 L51 31" stroke="#b07bff"/><path d="M39 45 L41 43" stroke="#ff5b8a"/><path d="M58 42 L60 44" stroke="#4cc3ff"/></g>`,
    // 5 Milkshake
    `${vol('M60 2 L66 4 L57 42 L51 40 Z', PAL.sailR, { cw: 2, rw: 1.5, blur: .7, ow: 2, inner: '<path d="M62 6 L54 38" stroke="#fff" stroke-width="2.2" stroke-dasharray="3 3"/>' })}
     ${vol('M26 36 L33 93 L67 93 L74 36 Z', ['#fffbe0', '#ffe27a', '#d9a520'], { spec: [36, 60, 2.5, 16, -5], specA: .85, cw: 9, inner: '<path d="M27 46 L73 46" stroke="#fff6c8" stroke-width="3" opacity=".8"/>' })}
     ${vol('M24 38 C20 27 33 21 38 28 C41 16 59 16 62 28 C67 21 80 27 76 38 Q50 44 24 38 Z', PAL.cream, { cw: 4, rw: 2, blur: 1.2, spec: [42, 25, 3, 2, -10] })}
     ${vol('M50 30 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0', PAL.red, { cw: 2, rw: 1, blur: .6, ow: 1.8, spec: [48.5, 28.5, 1.2, 1, 0] })}
     ${sliceDisc(76, 38, 11)}`,
    // 6 Banana Bread
    `${vol('M10 52 C10 30 90 30 90 52 L86 88 Q50 94 14 88 Z', PAL.bread, { spec: [30, 44, 10, 3, -6], specA: .5, cw: 10 })}
     ${vol('M13 52 C16 38 84 38 87 52 Q50 46 13 52 Z', ['#9c5a1e', '#6f3c11', '#3d1f07'], { cw: 3, rw: 2, blur: 1.2, ow: 2 })}
     <path d="M26 68 Q36 64 46 69 M54 74 Q64 70 74 75 M22 80 Q30 77 38 81" stroke="#7a4310" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".7"/>
     <g fill="#5f2f0c"><circle cx="34" cy="76" r="1.6"/><circle cx="62" cy="64" r="1.6"/><circle cx="70" cy="84" r="1.6"/><circle cx="45" cy="84" r="1.4"/></g>
     ${sliceDisc(30, 40, 11)}${sliceDisc(52, 35, 11.5)}${sliceDisc(73, 40, 11)}`,
    // 7 Green Grump (unripe, grumpy)
    `${banana3d(PAL.green, '', { spec: [35, 49, 3, 11, -38] })}${eyes(45, 58, 'grump', .95)}
     <path d="M70 34 q4 -6 2 -12 M76 36 q6 -4 7 -10" stroke="#5a8c22" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".8"/>`,
    // 8 Slices
    `${sliceDisc(34, 64, 23)}${sliceDisc(66, 58, 23)}${sliceDisc(50, 33, 21)}`,
    // 9 Wild Peel
    `${vol('M50 10 C42 26 42 42 50 56 C58 42 58 26 50 10 Z', PAL.yellow, { cw: 5, rw: 2.5, blur: 1.3, spec: [47, 28, 1.6, 8, 0] })}
     ${vol('M50 55 C37 47 19 44 7 49 C20 58 36 61 50 58 Z', PAL.yellow, { cw: 5, rw: 2.5, blur: 1.3 })}
     ${vol('M50 55 C63 47 81 44 93 49 C80 58 64 61 50 58 Z', PAL.yellow, { cw: 5, rw: 2.5, blur: 1.3 })}
     ${vol('M50 55 C44 66 34 72 24 74 C34 76 46 70 52 60 Z', ['#fff6b0', '#f2c21a', '#b07800'], { cw: 4, rw: 2, blur: 1.1 })}
     ${vol('M50 55 C56 66 66 72 76 74 C66 76 54 70 48 60 Z', ['#fff6b0', '#f2c21a', '#b07800'], { cw: 4, rw: 2, blur: 1.1 })}
     ${vol('M45 56 Q50 50 55 56 Q50 61 45 56 Z', PAL.choc, { cw: 2, rw: 1, blur: .6, ow: 1.8 })}
     ${SPARK(16, 30, 6)}${SPARK(84, 26, 5)}`,
    // 10 Scatter: Banana Boat
    `<path d="M50 4 L50 54" stroke="${OUT}" stroke-width="4" stroke-linecap="round"/><path d="M50 4 L50 54" stroke="#9a6532" stroke-width="2" stroke-linecap="round"/>
     ${vol('M53 7 C66 18 74 34 77 50 L53 50 Z', PAL.sail, { cw: 6, rw: 3, blur: 1.6, inner: '<path d="M56 22 L70 22 M55 36 L75 36" stroke="#ff5b3a" stroke-width="3" opacity=".8"/>' })}
     ${vol('M47 12 C38 24 31 37 28 50 L47 50 Z', PAL.sailR, { cw: 6, rw: 3, blur: 1.6 })}
     ${vol('M50 4 L60 8 L50 12 Z', PAL.blue, { cw: 2, rw: 1, blur: .6, ow: 1.6 })}
     ${vol('M6 52 C14 76 86 76 94 52 C72 60 28 60 6 52 Z', PAL.yellow, { spec: [30, 61, 12, 2.2, 6], cw: 8 })}
     ${vol('M6 52 C3 46 0 47 1 52 C2 56 5 55 6 52 Z', PAL.choc, { cw: 2, rw: 1, blur: .6, ow: 1.8 })}
     <path d="M4 80 Q14 73 24 80 T44 80 T64 80 T84 80 T98 78" stroke="#1f7fc0" stroke-width="4" fill="none" stroke-linecap="round"/>
     <path d="M10 86 Q20 80 30 86 T50 86 T70 86 T90 86" stroke="#8fdcff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>`,
  ];
  const LABEL = { 9: { text: 'WILD', fill: ['#d6ff9e', '#46c21a'], plate: ['#2a3d10', '#16220a'] }, 10: { text: 'SCATTER', fill: ['#ffffff', '#ffe0ea'], plate: ['#ff4f7e', '#b0164a'] } };

  const NAMES = ['Crown Banana', 'Bunch', 'Banana Split', 'Peely', 'Choco Pop', 'Milkshake', 'Banana Bread', 'Green Grump', 'Slices', 'Wild Peel', 'Scatter'];
  const PLURAL = ['Crown Bananas', 'Bunches', 'Banana Splits', 'Peelys', 'Choco Pops', 'Milkshakes', 'Banana Breads', 'Green Grumps', 'Slices', 'Wild Peels', 'Scatters'];
  const SYMI = { H1: 0, H2: 1, H3: 2, H4: 3, L1: 4, L2: 5, L3: 6, L4: 7, L5: 8, W: 9, S: 10 };
  let uid = 0;
  const plateSVG = s => LABEL[s] ? `<rect x="6" y="${s === 9 ? 74 : 82}" width="88" height="22" rx="9" fill="${LABEL[s].plate[0]}" stroke="#3b1f0b" stroke-width="2.5"/><text x="50" y="${s === 9 ? 91 : 99}" text-anchor="middle" font-family="Lilita One, Arial Black, sans-serif" font-size="${s === 9 ? 18 : 15}" fill="${LABEL[s].fill[0]}" stroke="#3b1f0b" stroke-width="2" paint-order="stroke" letter-spacing="1">${LABEL[s].text}</text>` : '';
  const svg = (s, id) => `<svg viewBox="-4 -4 108 108" aria-label="${NAMES[s]}">${ART[s]}${plateSVG(s)}</svg>`;
  $('spinBtn').innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${banana('#ffe14d', 'transform="translate(2 4)"')}</svg>`;
  $('spinBtn').setAttribute('aria-label', 'Spin');

  /* ---------------- layout: scale a fixed stage to the viewport ---------------- */
  const stage = $('stage');
  function layout() {
    const vw = innerWidth, vh = innerHeight;
    const land = vw / vh >= 1.0;
    stage.classList.toggle('land', land); stage.classList.toggle('port', !land); stage.classList.toggle('mini', land && vh < 400);
    const W = land ? 1280 : 460, H = land ? 720 : 1050;
    const s = Math.min(vw / W, vh / H);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
    sizeCanvas(fx); sizeCanvas(amb);
    if (typeof R !== 'undefined') requestAnimationFrame(() => R.resize());
  }

  /* ---------------- reels (canvas renderer) ---------------- */
  let turbo = false;
  let pace = 1;  // free spins run a bit quicker than the base game
  const T = ms => (RM ? ms * 0.3 : turbo ? ms * 0.45 : ms) * pace;
  const wait = ms => new Promise(r => setTimeout(r, T(ms)));
  const posIdx = ([r, y]) => r * ROWS + y;
  const idxBoard = b => b.map(col => col.map(n => SYMI[n]));
  let board = null;
  const R = BBReels.create($('reels'), {
    speed: () => (RM ? 0.3 : turbo ? 0.45 : 1) * pace,
    onReelStop: (r, col) => { SND.sfx('land', r); if (col && col.includes(10)) SND.sfx('scatter', col.filter(x => x === 10).length + r); },
    onAnticipation: r => SND.sfx('riser', r),
    onExplode: (p, tex) => explodeCell(p, tex),
  });
  // Symbol textures: every symbol is rendered once from its artwork into a high-resolution bitmap.
  function loadTextures() {
    return Promise.all(ART.map((_, s) => new Promise(res => {
      const img = new Image(), S = 320, c = document.createElement('canvas'); c.width = c.height = S;
      img.onload = () => { const x = c.getContext('2d'); x.drawImage(img, 0, 0, S, S); if (LABEL[s]) drawPlate(x, s, S); res(c); };
      img.onerror = () => res(c);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 108 108" width="${S}" height="${S}">${ART[s]}</svg>`);
    }))).then(t => R.setTextures(t));
  }
  // WILD / SCATTER name plates, drawn with the game font (SVG images cannot use page fonts)
  function drawPlate(x, s, S) {
    const L = LABEL[s], k = S / 108, w = 90 * k, h = 24 * k, px = (S - w) / 2, py = (s === 9 ? 76 : 83) * k;
    const g = x.createLinearGradient(0, py, 0, py + h); g.addColorStop(0, L.plate[0]); g.addColorStop(1, L.plate[1]);
    x.fillStyle = g; x.strokeStyle = '#3b1f0b'; x.lineWidth = 3 * k;
    x.beginPath(); x.roundRect ? x.roundRect(px, py, w, h, 10 * k) : x.rect(px, py, w, h); x.fill(); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(px + 6 * k, py + 3 * k, w - 12 * k, h * .28);
    x.font = `${Math.round((s === 9 ? 19 : 16) * k)}px "Lilita One", "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 4 * k; x.lineJoin = 'round'; x.strokeText(L.text, S / 2, py + h / 2 + k);
    const tg = x.createLinearGradient(0, py, 0, py + h); tg.addColorStop(0, L.fill[0]); tg.addColorStop(1, L.fill[1]);
    x.fillStyle = tg; x.fillText(L.text, S / 2, py + h / 2 + k);
  }
  function paintBoard(b) { R.setBoard(idxBoard(b)); }
  async function landBoard(b, gameType) {
    SND.sfx('whoosh');
    await R.spin(idxBoard(b), { turbo: turbo || RM, anticipation: gameType === 'basegame' });
  }
  async function tumble(hit, wildPos, newSymbols) {
    const w = posIdx(wildPos);
    SND.sfx('pop');
    const next = [];
    for (let r = 0; r < REELS; r++) {
      const kept = [];
      for (let y = 0; y < ROWS; y++) { const p = r * ROWS + y; if (p === w) kept.push('W'); else if (!hit.includes(p)) kept.push(board[r][y]); }
      next.push(newSymbols[r].concat(kept));
    }
    await R.tumble(hit, w, newSymbols.map(c => c.map(n => SYMI[n])), idxBoard(next));
    board = next;
    return w;
  }
  // a glowing orb flies from the new Wild to the multiplier badge
  function orbToBadge(p) {
    return new Promise(res => {
      if (RM) return res();
      const a = R.cellRect(p), b = $('badge').getBoundingClientRect();
      const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, x1 = b.left + b.width / 2, y1 = b.top + b.height / 2;
      spawn({ t: 'orb', x: x0, y: y0, x0, y0, x1, y1, k: 0, dk: 1 / T(34), r: Math.max(8, a.width * .16), life: 999, g: 0, vx: 0, vy: 0, rot: 0, vr: 0, done: res });
    });
  }
  function explodeCell(p, tex) {
    const rc = R.cellRect(p), n = 3, sz = rc.width / n, k = Math.max(.4, rc.width / 90);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = rc.left + (i + .5) * sz, y = rc.top + (j + .5) * sz, a = Math.atan2(j - 1, i - 1 || .3), v = (3 + Math.random() * 4) * k;
      spawn({ t: 'frag', img: tex, sx: i * tex.width / n, sy: j * tex.height / n, sw: tex.width / n, sh: tex.height / n, x, y, w: sz, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4 * k, g: .35 * k, rot: 0, vr: (Math.random() - .5) * .4, life: 40 + Math.random() * 15 });
    }
    burstRect(rc, 8);
  }

  /* ---------------- multiplier ---------------- */
  const RIPE_COLS = ['#8be66a', '#b5e04a', '#dfe23a', '#ffd21f', '#ffb81a', '#ff9a1a', '#ff7a2a', '#ff5a3c', '#ff3d6e'];
  // The multiplier cap depends on where we are: 32x in the base game, 128x in free spins.
  let multTop = E.CFG.multCap;
  const setMultTop = gt => { multTop = gt === 'basegame' ? E.CFG.multCap : gt === 'banger' ? E.CFG.multCapSecret : E.CFG.multCapFS; };
  function setMult(m, pop) {
    const lv = Math.log2(m), top = Math.log2(multTop);
    $('badge').textContent = m + '×';
    $('badge').style.setProperty('--mcol', RIPE_COLS[Math.min(RIPE_COLS.length - 1, Math.round(lv))]);
    $('fill').style.width = (lv / top * 100) + '%';
    $('ripeLab').textContent = m >= multTop ? t('maxMult') : t('nextMult', { m: m * 2 });
    if (pop) { const b = $('badge'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); SND.sfx('mult', lv); }
  }

  /* ---------------- scatter counter ---------------- */
  let lastBoats = 0, bangerHit = false;
  function boatCheck(gameType, fresh) {
    const list = []; for (let p = 0; p < REELS * ROWS; p++) if (R.symAt(p) === 10) list.push(p);
    const n = list.length, paid = gameType === 'basegame', el = $('boats');
    const award = paid ? E.fsCount(n) : (n >= 3 ? (gameType === 'banger' ? E.CFG.secretRetrigger : E.CFG.fsRetrigger) : 0);
    $('boatsTxt').textContent = paid && bangerHit ? t('scBanger', { n }) : award ? (paid ? t('scAward', { n, s: award }) : t('scPlus', { n, s: award })) : paid ? t('scBase', { n }) : t('scFree', { n });
    el.classList.toggle('hot', !!award); el.classList.toggle('near', n === 2);
    if (fresh && n > lastBoats) { list.forEach(p => { if (fresh.has(p)) burstRect(R.cellRect(p), 12); }); }
    lastBoats = n;
    return n;
  }

  /* ---------------- particles ---------------- */
  const fx = $('fx'), fctx = fx.getContext('2d'), amb = $('amb'), actx = amb.getContext('2d');
  let parts = [], raf = 0; const dpr = Math.min(2, devicePixelRatio || 1);
  function sizeCanvas(c) { c.width = innerWidth * dpr; c.height = innerHeight * dpr; }
  function drawSlice(ctx, x, y, r, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#ffd21f'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff4cf'; ctx.beginPath(); ctx.arc(0, 0, r * .78, 0, 7); ctx.fill();
    ctx.fillStyle = '#8a6234';
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; ctx.beginPath(); ctx.ellipse(Math.cos(a) * r * .3, Math.sin(a) * r * .3, r * .06, r * .1, a, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  function drawMini(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s / 50, s / 50); ctx.translate(-50, -50);
    ctx.fillStyle = '#ffd21f'; ctx.strokeStyle = OUT; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(20, 30); ctx.bezierCurveTo(18, 62, 46, 86, 82, 76); ctx.bezierCurveTo(86, 75, 87, 70, 83, 69); ctx.bezierCurveTo(54, 72, 34, 56, 30, 30); ctx.bezierCurveTo(29, 25, 21, 25, 20, 30); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function tick() {
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 60);
    for (const p of parts) {
      p.vy += p.g; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
      fctx.globalAlpha = Math.min(1, p.life / 20);
      if (p.t === 'orb') {
        p.k = Math.min(1, p.k + p.dk); const e = p.k * p.k * (3 - 2 * p.k), arc = Math.sin(p.k * Math.PI) * 80;
        p.x = p.x0 + (p.x1 - p.x0) * e; p.y = p.y0 + (p.y1 - p.y0) * e - arc; p.life = p.k >= 1 ? 0 : 999;
        (p.trail = p.trail || []).push([p.x, p.y]); if (p.trail.length > 14) p.trail.shift();
        p.trail.forEach(([tx, ty], i) => { fctx.globalAlpha = i / p.trail.length * .6; fctx.fillStyle = '#fff3a0'; fctx.beginPath(); fctx.arc(tx, ty, p.r * i / p.trail.length, 0, 7); fctx.fill(); });
        fctx.globalAlpha = 1; const g = fctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2); g.addColorStop(0, '#fffde0'); g.addColorStop(.4, '#ffd21f'); g.addColorStop(1, 'rgba(255,160,0,0)');
        fctx.fillStyle = g; fctx.beginPath(); fctx.arc(p.x, p.y, p.r * 2, 0, 7); fctx.fill();
        if (p.k >= 1 && p.done) { p.done(); p.done = null; }
        continue;
      }
      if (p.t === 'frag') { fctx.save(); fctx.translate(p.x, p.y); fctx.rotate(p.rot); fctx.drawImage(p.img, p.sx, p.sy, p.sw, p.sh, -p.w / 2, -p.w / 2, p.w, p.w); fctx.restore(); continue; }
      if (p.t === 'slice') drawSlice(fctx, p.x, p.y, p.r, p.rot); else if (p.t === 'nana') drawMini(fctx, p.x, p.y, p.r, p.rot);
      else { fctx.fillStyle = p.c; fctx.beginPath(); fctx.arc(p.x, p.y, p.r, 0, 7); fctx.fill(); }
    }
    fctx.globalAlpha = 1;
    raf = parts.length ? requestAnimationFrame(tick) : 0;
  }
  function spawn(p) { if (RM || parts.length > 400) return; parts.push(p); if (!raf) raf = requestAnimationFrame(tick); }
  function burstAt(el, n) { burstRect(el.getBoundingClientRect(), n); }
  function burstRect(b, n) {
    const x = b.left + b.width / 2, y = b.top + b.height / 2, k = Math.max(.4, b.width / 90);
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (2 + Math.random() * 5) * k;
      spawn({ t: i % 3 ? 'dot' : 'slice', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3 * k, g: .28 * k, r: (i % 3 ? 3 + Math.random() * 3 : 7 + Math.random() * 5) * k, rot: Math.random() * 6, vr: (Math.random() - .5) * .3, life: 45 + Math.random() * 25, c: ['#ffd21f', '#ff5b3a', '#fff4cf', '#8cc63f'][i % 4] }); }
  }
  let rainTimer = 0;
  function rain(n, dur) {
    clearInterval(rainTimer); let k = 0; const sz = Math.max(.5, Math.min(innerWidth, innerHeight) / 700);
    rainTimer = setInterval(() => {
      for (let i = 0; i < n; i++) spawn({ t: Math.random() < .5 ? 'nana' : 'slice', x: Math.random() * innerWidth, y: -40, vx: (Math.random() - .5) * 2, vy: 2 + Math.random() * 3, g: .12, r: (12 + Math.random() * 14) * sz, rot: Math.random() * 6, vr: (Math.random() - .5) * .2, life: 400 });
      if (++k * 120 > dur) clearInterval(rainTimer);
    }, 120);
  }
  function shot(b) {
    const m = $('cannon').hidden ? $('crate').getBoundingClientRect() : $('cannon').querySelector('.muzzle').getBoundingClientRect();
    const sx = m.left + m.width / 2, sy = m.top + m.height / 2, tx = b.left + b.width / 2, ty = b.top + b.height / 2, f = 22;
    spawn({ t: 'nana', x: sx, y: sy, vx: (tx - sx) / f, vy: (ty - sy) / f - 3.3, g: .3, r: Math.max(10, b.width / 4), rot: 0, vr: .5, life: f });
  }
  // the cannon slides in beside the reels, recoils on every shot, then slides away
  async function cannonIn(wild) {
    const c = $('cannon'); c.classList.toggle('scatter', !wild); c.hidden = false; c.classList.remove('out'); void c.offsetWidth; c.classList.add('in');
    $('crate').classList.remove('shake'); void $('crate').offsetWidth; $('crate').classList.add('shake');
    await wait(360);
  }
  function cannonFire() { const c = $('cannon'); c.classList.remove('fire'); void c.offsetWidth; c.classList.add('fire'); SND.sfx('cannon'); const r = c.querySelector('.muzzle').getBoundingClientRect(); burstRect(r, 6); }
  function cannonOut() { const c = $('cannon'); c.classList.remove('in'); c.classList.add('out'); setTimeout(() => { c.hidden = true; }, T(400)); }
  const drift = Array.from({ length: 9 }, () => ({ x: Math.random(), y: Math.random(), r: 14 + Math.random() * 26, s: .00025 + Math.random() * .0004, rot: Math.random() * 6, vr: (Math.random() - .5) * .006, k: Math.random() < .5 }));
  function ambTick() {
    actx.setTransform(dpr, 0, 0, dpr, 0, 0); actx.clearRect(0, 0, innerWidth, innerHeight); actx.globalAlpha = .35;
    for (const d of drift) { d.y += d.s; d.rot += d.vr; if (d.y > 1.1) { d.y = -.1; d.x = Math.random(); }
      const x = d.x * innerWidth, y = d.y * innerHeight; d.k ? drawSlice(actx, x, y, d.r, d.rot) : drawMini(actx, x, y, d.r * 1.4, d.rot); }
    if (!RM) requestAnimationFrame(ambTick);
  }

  /* ---------------- sound: original procedural soundtrack + effects (Web Audio) ---------------- */
  const SND = (() => {
    let ctx = null, master, musicG, sfxG, noiseBuf, musicOn = true, sfxOn = true, timer = 0, step = 0, nextT = 0, mood = 'base';
    try { const s = JSON.parse(localStorage.getItem('bb-snd') || '{}'); if (s.m === false) musicOn = false; if (s.s === false) sfxOn = false; } catch (e) {}
    const save = () => { try { localStorage.setItem('bb-snd', JSON.stringify({ m: musicOn, s: sfxOn })); } catch (e) {} };
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    const MUSIC_VOL = .42, tracks = {}, played = {}; let cur = null, fallback = false;
    // Soundtrack: base game "Under the Canopy" plus Jaynanas and Banana Banger loops, crossfading on mood changes.
    // Each track plays from its start the first time, then loops between loopStart and loopEnd.
    function loadTracks() {
      const M = window.BB_MUSIC || {}, keys = Object.keys(M);
      if (!keys.length) return startFallback();
      // data: URLs (single-file preview) are decoded directly, since some hosts block fetch() of data: URLs
      const bytes = u => u.startsWith('data:') ? Promise.resolve().then(() => { const b = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; }) : fetch(u).then(r => r.arrayBuffer());
      keys.forEach(k => bytes(M[k].url).then(b => new Promise((ok, bad) => ctx.decodeAudioData(b, ok, bad)))
        .then(buf => { tracks[k] = { buf, m: M[k] }; if (k === mood && !cur) playMood(k); })
        .catch(() => { if (k === 'base') startFallback(); }));
    }
    function startFallback() { if (fallback) return; fallback = true; nextT = ctx.currentTime + .1; timer = setInterval(schedule, 25); }
    function playMood(k) {
      const tr = tracks[k] || tracks.base; if (!tr || fallback) return;
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = tr.buf; src.loop = true; src.loopStart = tr.m.loopStart; src.loopEnd = tr.m.loopEnd;
      g.gain.value = 0; src.connect(g); g.connect(musicG); src.start(0, played[k] ? tr.m.loopStart : 0); played[k] = 1;
      g.gain.setTargetAtTime(1, ctx.currentTime, cur ? .35 : .8);
      if (cur) { const old = cur; old.g.gain.setTargetAtTime(0, ctx.currentTime, .25); setTimeout(() => { try { old.src.stop(); } catch (e) {} }, 2500); }
      cur = { src, g, k };
    }
    function init() {
      if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = .8; master.connect(ctx.destination);
      const comp = ctx.createDynamicsCompressor(); comp.connect(master);
      musicG = ctx.createGain(); musicG.gain.value = musicOn ? MUSIC_VOL : 0; musicG.connect(comp);
      sfxG = ctx.createGain(); sfxG.gain.value = .55; sfxG.connect(comp); master.gain.value = sfxOn ? .8 : 0;
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      loadTracks();
    }
    function tone(dest, t0, f, dur, type, vol, opts = {}) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0);
      if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t0 + dur);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + (opts.a || .005)); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + .02);
    }
    function steel(dest, t0, m, vol) { const f = mtof(m); tone(dest, t0, f, .45, 'sine', vol); tone(dest, t0, f * 2.01, .25, 'sine', vol * .35); tone(dest, t0, f * 3.98, .12, 'sine', vol * .12); }
    function noise(dest, t0, dur, vol, freq, q = 1, type = 'highpass') {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t0, Math.random() * .5); s.stop(t0 + dur + .02);
    }
    // 4-bar calypso loop in F: F – Dm – Bb – C. Melody, offbeat marimba chords, syncopated bass, shaker.
    const CH = [[65, 69, 72], [62, 65, 69], [58, 62, 65], [60, 64, 67]], BASS = [41, 38, 34, 36];
    const MEL = [[[0, 72], [3, 74], [6, 72], [8, 69], [10, 72], [12, 77], [14, 76]], [[0, 74], [2, 72], [4, 69], [6, 65], [8, 69], [11, 72], [14, 74]], [[0, 70], [3, 74], [6, 77], [8, 74], [10, 70], [12, 74], [14, 72]], [[0, 72], [2, 76], [4, 79], [6, 76], [8, 72], [10, 67], [12, 72]]];
    const MEL2 = [[[0, 77], [2, 76], [4, 77], [7, 81], [10, 79], [12, 77], [14, 74]], [[0, 74], [3, 77], [6, 81], [8, 79], [10, 77], [12, 74], [14, 72]], [[0, 74], [2, 77], [4, 82], [7, 81], [10, 77], [12, 74], [14, 70]], [[0, 72], [3, 76], [6, 79], [8, 84], [10, 79], [12, 76], [14, 79]]];
    function schedule() {
      if (!ctx) return;
      const bpm = mood === 'base' ? 108 : mood === 'banger' ? 132 : 122, sp = 60 / bpm / 4, tr = mood === 'banger' ? 2 : 0;
      while (nextT < ctx.currentTime + .12) {
        if (musicOn) {
          const bar = Math.floor(step / 16) % 4, s = step % 16, t0 = nextT, swing = s % 2 ? sp * .12 : 0, tt = t0 + swing;
          if ([0, 3, 6, 8, 11, 14].includes(s)) tone(musicG, tt, mtof(BASS[bar] + tr + (s === 6 || s === 14 ? 7 : 0)), sp * 2.2, 'triangle', .5);
          if ([2, 6, 10, 14].includes(s)) CH[bar].forEach(m => tone(musicG, tt, mtof(m + tr), sp * 1.6, 'triangle', .07));
          const mel = (mood !== 'base' && Math.floor(step / 64) % 2 ? MEL2 : MEL)[bar];
          mel.forEach(([st, m]) => { if (st === s) steel(musicG, tt, m + tr, .16); });
          if (mood !== 'base' && s % 4 === 2) steel(musicG, tt, CH[bar][(s / 4 | 0) % 3] + 12 + tr, .05);
          noise(musicG, tt, .04, s % 4 === 2 ? .09 : .045, 7000);
          if (s % 8 === 0) tone(musicG, tt, 120, .18, 'sine', .55, { slide: 45 });
          if (s % 8 === 4) noise(musicG, tt, .1, .12, 1800, 2, 'bandpass');
        }
        nextT += sp; step++;
      }
    }
    function sfx(name, arg = 0) {
      if (!ctx || !sfxOn) return; const t0 = ctx.currentTime + .01;
      switch (name) {
        case 'whoosh': noise(sfxG, t0, .25, .25, 900, .7, 'bandpass'); break;
        case 'land': tone(sfxG, t0, 180 - arg * 12, .09, 'sine', .35, { slide: 70 }); break;
        case 'win': [0, 4, 7, 12].forEach((d, i) => steel(sfxG, t0 + i * .06, 72 + d + Math.min(arg, 6), .22)); break;
        case 'pop': noise(sfxG, t0, .08, .25, 2500); tone(sfxG, t0, 600, .1, 'sine', .2, { slide: 1400 }); break;
        case 'mult': tone(sfxG, t0, 300 + arg * 70, .25, 'square', .07, { slide: 600 + arg * 120 }); break;
        case 'scatter': [0, 7, 12].forEach((d, i) => steel(sfxG, t0 + i * .08, 79 + d + arg, .25)); break;
        case 'cannon': tone(sfxG, t0, 140, .5, 'sine', .7, { slide: 35 }); noise(sfxG, t0, .4, .5, 400, .8, 'lowpass'); break;
        case 'fanfare': [[0, 72], [.12, 76], [.24, 79], [.36, 84], [.56, 79], [.68, 84]].forEach(([d, m]) => { steel(sfxG, t0 + d, m, .3); tone(sfxG, t0 + d, mtof(m - 12), .3, 'triangle', .12); }); break;
        case 'tick': tone(sfxG, t0, 1200, .03, 'sine', .08); break;
        case 'riser': tone(sfxG, t0, 220 + arg * 40, 1.2, 'sawtooth', .05, { slide: 880 + arg * 80, a: .9 }); noise(sfxG, t0, 1.2, .05, 3000 + arg * 500, 3, 'bandpass'); break;
        case 'boom': tone(sfxG, t0, 90, .35, 'sine', .6, { slide: 40 }); noise(sfxG, t0, .25, .35, 900, .7, 'lowpass'); break;
        case 'click': tone(sfxG, t0, 700, .05, 'sine', .12); break;
      }
    }
    return {
      init, sfx, setMood: m => { if (m === mood) return; mood = m; if (ctx) playMood(m); },
      get musicOn() { return musicOn; }, get sfxOn() { return sfxOn; },
      toggleMusic() { musicOn = !musicOn; if (musicG) musicG.gain.setTargetAtTime(musicOn ? MUSIC_VOL : 0, ctx.currentTime, .05); save(); },
      toggleSfx() { sfxOn = !sfxOn; if (master) master.gain.setTargetAtTime(sfxOn ? .8 : 0, ctx.currentTime, .05); save(); },
    };
  })();
  const NOTE_ICON = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V5l11-2v13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><circle cx="6" cy="18" r="3" fill="currentColor"/><circle cx="17" cy="16" r="3" fill="currentColor"/>${on ? '' : '<path d="M3 3l18 18" stroke="#ff3d3d" stroke-width="3"/>'}</svg>`;
  const SPK_ICON = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${on ? '<path d="M16 8c1.5 1.2 1.5 6.8 0 8M19 5c3 3 3 11 0 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' : '<path d="M3 3l18 18" stroke="#ff3d3d" stroke-width="3"/>'}</svg>`;
  function soundButtons() {
    $('musicBtn').innerHTML = NOTE_ICON(SND.musicOn); $('musicBtn').classList.toggle('off', !SND.musicOn); $('musicBtn').setAttribute('aria-label', SND.musicOn ? 'Music on' : 'Music off');
    $('sfxBtn').innerHTML = SPK_ICON(SND.sfxOn); $('sfxBtn').classList.toggle('off', !SND.sfxOn); $('sfxBtn').setAttribute('aria-label', SND.sfxOn ? 'All sound on' : 'All sound off'); $('musicBtn').disabled = !SND.sfxOn;
  }
  addEventListener('pointerdown', () => SND.init(), { capture: true });
  addEventListener('keydown', () => SND.init(), { capture: true });

  /* ---------------- UI helpers ---------------- */
  function countUp(el, fromApi, toApi, ms) {
    return new Promise(res => {
      if (RM || ms <= 0 || toApi <= fromApi) { el.textContent = money(toApi); return res(); }
      const t0 = performance.now(), d = T(ms); let last = 0;
      const f = now => { const k = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = k < 1 ? moneyFrame(Math.round(fromApi + (toApi - fromApi) * e), toApi) : money(toApi); if (now - last > 90) { SND.sfx('tick'); last = now; } k < 1 ? requestAnimationFrame(f) : res(); };
      requestAnimationFrame(f);
    });
  }
  async function banner(html, ms) { $('bannerTxt').innerHTML = html; $('banner').hidden = false; await wait(ms); $('banner').hidden = true; }
  function overlay(h, amountApi, sub, gold, ms, kind) {
    return new Promise(async res => {
      const o = $('over'); o.className = 'over' + (gold ? ' gold' : '') + (kind ? ' ' + kind : '');
      $('overH').innerHTML = h; $('overP').textContent = sub || '';
      $('overA').textContent = ''; o.hidden = false;
      let done = false; const close = () => { if (done) return; done = true; o.hidden = true; o.onclick = null; res(); };
      o.onclick = close;
      if (amountApi != null) await countUp($('overA'), 0, amountApi, Math.min(4000, 1200 + amountApi / Math.max(1, betApi()) * 6));
      setTimeout(close, T(ms || 1800));
    });
  }
  // Big wins count up through escalating tiers, with a banana fountain; a tap jumps to the end.
  const TIERS = [[10, 'NICE WIN'], [20, 'BIG WIN'], [50, 'HUGE WIN'], [150, 'MEGA WIN'], [500, 'EPIC WIN'], [2500, 'LEGENDARY<br>WIN'], [10000, 'ULTIMATE<br>WIN']];
  function fountain(n) {
    const sz = Math.max(.5, Math.min(innerWidth, innerHeight) / 700);
    // two fountains from the bottom corners arc over the sides, keeping the amount readable
    for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1; spawn({ t: Math.random() < .55 ? 'nana' : 'slice', x: innerWidth / 2 + side * innerWidth * (.32 + Math.random() * .12), y: innerHeight + 30, vx: side * (1 + Math.random() * 4) * sz, vy: -(13 + Math.random() * 7) * sz, g: .34 * sz, r: (10 + Math.random() * 12) * sz, rot: Math.random() * 6, vr: (Math.random() - .5) * .3, life: 200 }); }
  }
  function bigWin(payApi, x, o = {}) {
    return new Promise(res => {
      const top = TIERS.filter(([m]) => x >= m).length - 1;
      const el = $('over'); el.className = 'over win' + (o.gold ? ' gold' : '');
      const titleAt = i => o.title || TIERS[Math.max(0, i)][1];
      let tier = 0; $('overH').innerHTML = titleAt(0); $('overP').textContent = (o.sub ? o.sub + ' · ' : '') + xFmt(x) + '×'; $('overA').textContent = '';
      el.hidden = false; SND.sfx('fanfare');
      const D = RM ? 300 : T(Math.min(11000, 1800 + Math.max(0, top) * 1500)), t0 = performance.now(); let done = false, fTimer = 0;
      const finish = () => {
        if (done) return; done = true; clearInterval(fTimer);
        $('overA').textContent = money(payApi); $('overH').innerHTML = titleAt(top);
        setTimeout(() => { el.hidden = true; el.onclick = null; res(); }, T(1500));
      };
      el.onclick = () => { if (!done) finish(); else { el.hidden = true; el.onclick = null; res(); } };
      fTimer = setInterval(() => fountain(2 + tier), 130);
      const step = now => {
        if (done) return;
        const k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 2.2), cur = payApi * e;
        $('overA').textContent = moneyFrame(Math.round(cur), payApi);
        const curX = x * e;
        if (!o.title && tier < top && curX >= TIERS[tier + 1][0]) {
          tier++; const h = $('overH'); h.innerHTML = TIERS[tier][1]; h.classList.remove('bump'); void h.offsetWidth; h.classList.add('bump');
          SND.sfx('fanfare'); rain(2 + tier, 900);
        }
        if (Math.floor(now / 70) !== Math.floor((now - 16) / 70)) SND.sfx('tick');
        k < 1 ? requestAnimationFrame(step) : finish();
      };
      requestAnimationFrame(step);
    });
  }
  let closeModal = null;
  function modal(title, html, onClose, wide) {
    $('modalH').textContent = title; $('modalB').innerHTML = html; $('modal').hidden = false; $('modal').classList.toggle('wide', !!wide);
    const sh = $('modal').querySelector('.sheet'); sh.classList.remove('in'); void sh.offsetWidth; sh.classList.add('in');
    const close = () => { $('modal').hidden = true; $('modalX').onclick = null; closeModal = null; onClose && onClose(); };
    $('modalX').onclick = close; closeModal = close; return close;
  }
  function confirmBox(title, html, yes, onYes) {
    const close = modal(title, `<div class="confirm">${html}<div class="row"><button class="btn" id="cfYes">${yes}</button><button class="btn ghost" id="cfNo">${t('cancel')}</button></div></div>`);
    $('cfYes').onclick = () => { close(); onYes(); }; $('cfNo').onclick = close; $('cfYes').focus();
  }
  function showError(e) {
    auto = 0; updateAuto();
    const code = (e && (e.code || e.error)) || 'ERR_GEN';
    const msg = code === 'ERR_IPB' ? t('insufficient') : (code === 'ERR_IS' || code === 'ERR_ATE') ? t('errSession') : (code === 'ERR_NETWORK' || code === 'ERR_NO_RGS') ? t('errConnect') : t('errGeneric', { c: code });
    modal(t('errH'), `<p>${msg}</p>`);
  }

  /* ---------------- RGS client (or offline preview) ---------------- */
  async function http(path, body) {
    let res, data = {};
    if (!RGS) throw { code: 'ERR_NO_RGS' };
    try { res = await fetch(RGS + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : { method: 'GET' }); }
    catch (e) { throw { code: 'ERR_NETWORK' }; }
    try { data = await res.json(); } catch (e) {}
    if (!res.ok || data.error) throw { code: data.error || 'HTTP_' + res.status, message: data.message };
    return data;
  }
  const PreviewRGS = (() => {
    let bal = 1000 * API_MULT, active = null;
    try { const v = +sessionStorage.getItem('bb-preview-bal'); if (v > 0) bal = v; } catch (e) {}
    const keep = () => { try { sessionStorage.setItem('bb-preview-bal', bal); } catch (e) {} };
    const PLAY = { base: 'spin', feature: 'boost', cannon: 'cannon', jaynanas: 'bonus', barrage: 'super' };
    return {
      authenticate: async () => ({ balance: { amount: bal, currency: 'USD' }, config: { minBet: 100000, maxBet: 1000000000, stepBet: 10000, defaultBetLevel: 1000000, betLevels: [100000, 200000, 500000, 1000000, 2000000, 5000000, 10000000, 20000000, 50000000, 100000000], jurisdiction: {} }, round: null }),
      play: async ({ amount, mode }) => {
        const cost = Math.round(amount * CFG.modes[mode].cost); if (cost > bal) throw { code: 'ERR_IPB' };
        bal -= cost; keep();
        const r = E.playRound(Math.random, PLAY[mode]); const b = BananaBooks.toBook(r, BananaBooks.featureNameOf(r, PLAY[mode]));
        active = { amount, payoutMultiplier: b.payoutMultiplier / 100 };
        return { balance: { amount: bal, currency: 'USD' }, round: { payoutMultiplier: b.payoutMultiplier / 100, costMultiplier: CFG.modes[mode].cost, state: b.events, active: b.payoutMultiplier > 0, mode, amount } };
      },
      endRound: async () => { if (active) { bal += Math.round(active.amount * active.payoutMultiplier); active = null; keep(); } return { balance: { amount: bal, currency: 'USD' } }; },
    };
  })();
  const API = PREVIEW ? PreviewRGS : {
    authenticate: () => http('/wallet/authenticate', { sessionID: URLP.sessionID, language: URLP.lang }),
    play: ({ amount, mode }) => http('/wallet/play', { sessionID: URLP.sessionID, amount, mode, currency }),
    endRound: () => http('/wallet/end-round', { sessionID: URLP.sessionID }),
    replay: () => http(`/bet/replay/${encodeURIComponent(URLP.game)}/${encodeURIComponent(URLP.version)}/${encodeURIComponent(URLP.mode)}/${encodeURIComponent(URLP.event)}`),
  };

  /* ---------------- game state ---------------- */
  let balance = 0, betLevels = [], betIdx = 0, jur = {}, busy = false, auto = 0, spinMode = 'base', minRoundMs = 0;
  const betApi = () => betLevels[betIdx] || 0;
  const costOf = mode => CFG.modes[mode].cost;
  const MODE_TITLE = { base: 'Base spin', feature: TXT.featName[0], cannon: TXT.cannonName[0], jaynanas: TXT.jayName[0], barrage: TXT.barrageName[0] };
  let shownBal = null;
  function showBalance() {
    const up = shownBal != null && balance > shownBal; shownBal = balance;
    document.querySelectorAll('.balTxt').forEach(el => { el.textContent = money(balance); if (up) { el.classList.remove('up'); void el.offsetWidth; el.classList.add('up'); } });
  }
  function ui() {
    showBalance();
    $('betTxt').textContent = money(betApi());
    $('pJay').textContent = money(betApi() * costOf('jaynanas')); $('pBarrage').textContent = money(betApi() * costOf('barrage'));
    $('dJay').textContent = t('jayDesc', { s: Object.values(E.CFG.fsAward).join('–').replace(/–\d+–/, '–') }); $('dBarrage').textContent = t('barrageDesc', { m: E.CFG.superStartMult });
    $('betSub').textContent = spinMode !== 'base' ? t('spinCost', { a: money(Math.round(betApi() * costOf(spinMode))) }) : t('betLabel');
    $('feat').setAttribute('aria-pressed', spinMode === 'feature'); $('canT').setAttribute('aria-pressed', spinMode === 'cannon'); $('turbo').setAttribute('aria-pressed', turbo);
    const x = CFG.featureBoost;
    $('featD').textContent = spinMode === 'feature' ? t('featOn', { a: money(Math.round(betApi() * costOf('feature'))), x }) : t('featOff', { c: costOf('feature'), x });
    $('canD').textContent = spinMode === 'cannon' ? t('canOn', { a: money(Math.round(betApi() * costOf('cannon'))), w: '3–6' }) : t('canOff', { c: costOf('cannon'), w: '3–6' });
    $('spinBtn').classList.toggle('feat', spinMode === 'feature'); $('spinBtn').classList.toggle('can', spinMode === 'cannon');
    soundButtons();
  }
  function lock(b) {
    busy = b;
    ['betUp', 'betDown', 'buyJay', 'buyBarrage', 'feat', 'canT', 'auto', 'infoBtn'].forEach(id => { $(id).disabled = b; });
    $('spinBtn').disabled = b && !auto;
    $('feat').disabled = $('canT').disabled = b || !!auto; // the spin mode can't change during autoplay
    $('spinBtn').classList.toggle('stop', !!auto); $('spinBtn').classList.toggle('busy', b);
    if (!b) {
      $('betDown').disabled = betIdx <= 0; $('betUp').disabled = betIdx >= betLevels.length - 1;
      const noBuy = !!jur.disabledBuyFeature;
      $('buys').hidden = noBuy; $('feat').hidden = noBuy; $('canT').hidden = noBuy;
      $('auto').hidden = !!jur.disabledAutoplay; $('turbo').hidden = !!jur.disabledTurbo;
    }
  }
  function updateAuto() { $('auto').setAttribute('aria-pressed', !!auto); $('spinBtn').classList.toggle('stop', !!auto); if (!busy) lock(false); }

  /* ---------------- playing a round from book events ---------------- */
  const FEATURE_LABEL = { jaynanas: 'Jaynanas', barrage: 'Barrage Spins', banger: 'Banana Banger' };
  const SPIN_ICON = `<svg viewBox="0 0 100 100" aria-hidden="true">${banana('#ffe14d', 'transform="translate(2 4)"')}</svg>`;
  // During a bonus the big spin button shows how many free spins are left; null puts the banana back.
  function spinCounter(n, pop) {
    const b = $('spinBtn');
    if (n == null) { b.classList.remove('fs'); b.innerHTML = SPIN_ICON; b.setAttribute('aria-label', 'Spin'); return; }
    b.classList.add('fs'); b.innerHTML = `<span class="fsn">${n}</span><span class="fsl">${n === 1 ? 'SPIN<br>LEFT' : 'SPINS<br>LEFT'}</span>`;
    b.setAttribute('aria-label', `${n} free spins left`);
    if (pop) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); }
  }
  // Book format v2 is compact (see book.js); expand each event into the named fields used below.
  const CODE_NAME = { A: 'H1', B: 'H2', C: 'H3', D: 'H4', e: 'L1', f: 'L2', g: 'L3', h: 'L4', i: 'L5', W: 'W', S: 'S' };
  const reel = s => [...s].map(c => CODE_NAME[c]);
  const cell = n => [Math.floor(n / ROWS), n % ROWS];
  const GT = { base: 'basegame', free: 'freegame', banger: 'banger' };
  function norm(e) {
    if (e.type) return e;
    switch (e.t) {
      case 'reveal': return { type: 'reveal', gameType: GT[e.g], board: e.b.map(reel), mult: e.m };
      case 'wildCannon': case 'bonusCannon': return { type: e.t, positions: e.p.map(cell), board: e.b.map(reel) };
      case 'bangerLanded': return { type: 'bangerLanded', scatters: e.n };
      case 'win': return { type: 'tumbleWin', mult: e.m, wins: e.w.map(([sy, k, ways, win]) => ({ symbol: CODE_NAME[sy], kind: k, ways, win })), positions: e.p.map(cell), wildPos: cell(e.x), totalWin: e.tw };
      case 'tumble': return { type: 'tumble', newSymbols: e.n.map(reel), wildPos: cell(e.x), mult: e.m };
      case 'spinEnd': return { type: 'spinEnd', scatters: e.n, spinWin: e.sw, totalWin: e.tw };
      case 'fsTrigger': return { type: 'freeSpinTrigger', feature: e.f, totalSpins: e.s, startMult: e.m };
      case 'fsStart': return { type: 'freeSpinStart', spinsLeft: e.s, mult: e.m };
      case 'fsRetrigger': return { type: 'freeSpinRetrigger', added: e.a, spinsLeft: e.s };
      case 'bangerGuarantee': return { type: 'bangerGuarantee', featureWin: e.fw, totalWin: e.tw };
      case 'fsEnd': return { type: 'freeSpinEnd', feature: e.f, featureWin: e.fw, totalWin: e.tw };
      case 'maxWin': return { type: 'maxWin', totalWin: e.tw };
      case 'finalWin': return { type: 'finalWin', amount: e.a };
    }
    return { type: 'unknown' };
  }
  async function playEvents(events, amountApi) {
    const toApi = hundredths => Math.round(hundredths / 100 * amountApi);
    let hitNow = [], featureName = null, gameType = 'basegame', shownWin = 0, maxShown = false;
    const setWin = async (h, ms = 450) => { const v = toApi(h); if (v !== shownWin) { await countUp($('win'), shownWin, v, ms); shownWin = v; } };
    const capped = events.some(e => (e.t || e.type) === 'maxWin'); // the MAX WIN screen replaces the bonus total screen
    pace = 1; spinCounter(null);
    $('win').textContent = ''; $('msg').textContent = ''; setMultTop('basegame'); setMult(1, false);
    for (const rawEv of events) {
      const ev = norm(rawEv);
      switch (ev.type) {
        case 'reveal': {
          gameType = ev.gameType; setMultTop(gameType); board = ev.board.map(c => c.slice()); setMult(ev.mult, false); if (gameType === 'basegame') bangerHit = false;
          lastBoats = 0; await landBoard(board, gameType); boatCheck(gameType, new Set(Array.from({ length: REELS * ROWS }, (_, i) => i)));
          break;
        }
        case 'wildCannon': case 'bonusCannon': {
          const wild = ev.type === 'wildCannon';
          $('msg').textContent = wild ? t('wildCannon', { n: ev.positions.length, s: ev.positions.length > 1 ? 's' : '' }) : t('bonusCannon');
          $('crate').classList.remove('shake'); void $('crate').offsetWidth; $('crate').classList.add('shake'); SND.sfx('cannon');
          await cannonIn(wild);
          for (const pos of ev.positions) { const p = posIdx(pos); cannonFire(); shot(R.cellRect(p)); await wait(170); SND.sfx('boom'); R.hitCell(p, wild ? 9 : 10); burstRect(R.cellRect(p), 10); await wait(120); }
          cannonOut();
          board = ev.board.map(c => c.slice()); boatCheck(gameType, wild ? null : new Set(ev.positions.map(posIdx)));
          await wait(380); break;
        }
        case 'bangerLanded': { bangerHit = true; boatCheck('basegame'); $('crate').classList.remove('shake'); void $('crate').offsetWidth; $('crate').classList.add('shake'); rain(3, 900); SND.sfx('fanfare'); await banner('BANANA<br>BANGER!', 1500); break; }
        case 'tumbleWin': {
          hitNow = ev.positions.map(posIdx); R.setHits(hitNow, '+' + money(toApi(ev.wins.reduce((a, w) => a + w.win, 0))));
          const best = ev.wins.slice().sort((a, b) => b.win - a.win)[0];
          $('msg').textContent = t('winLine', { k: best.kind, sym: PLURAL[SYMI[best.symbol]], w: best.ways, ws: best.ways > 1 ? 's' : '', a: money(toApi(best.win)) }) + (ev.wins.length > 1 ? t('moreWins', { n: ev.wins.length - 1 }) : '');
          SND.sfx('win', Math.log2(ev.mult)); setWin(ev.totalWin, 500);
          await wait(700); break;
        }
        case 'tumble': {
          const before = lastBoats;
          const wcell = await tumble(hitNow, ev.wildPos, ev.newSymbols);
          const fresh = new Set(); ev.newSymbols.forEach((col, r) => col.forEach((_, y) => fresh.add(r * ROWS + y)));
          if (boatCheck(gameType, fresh) > before) { $('msg').textContent = t('dropped'); await wait(420); }
          await orbToBadge(wcell); setMult(ev.mult, true); await wait(120); break;
        }
        case 'spinEnd': {
          if (!ev.spinWin && gameType === 'basegame') $('msg').textContent = t('noWin'); else if (!ev.spinWin) $('msg').textContent = t('noWinFs');
          await setWin(ev.totalWin);
          if (ev.spinWin >= 1000) { R.clearHits(); await bigWin(toApi(ev.spinWin), ev.spinWin / 100, { sub: gameType === 'basegame' ? t('spinWin') : t('fsWin'), gold: gameType === 'banger' }); }
          if (lastBoats >= 3) await wait(800);
          break;
        }
        case 'freeSpinTrigger': {
          featureName = ev.feature; auto = 0; updateAuto(); pace = 0.75;
          const secret = ev.feature === 'banger';
          SND.setMood(secret ? 'banger' : 'bonus'); SND.sfx('fanfare'); rain(secret ? 4 : 2, secret ? 2500 : 1200);
          const intro = secret ? t('bangerIntro', { n: ev.totalSpins, m: ev.startMult, min: E.CFG.secretMin.toLocaleString('en-US') }) : ev.startMult > 1 ? t('fsIntroStart', { n: ev.totalSpins, m: ev.startMult }) : t('fsIntro', { n: ev.totalSpins });
          await overlay(FEATURE_LABEL[ev.feature].toUpperCase().replace(' ', '<br>'), null, intro, secret, secret ? 3200 : 2600, 'wipe');
          $('fsbar').hidden = false; $('fsbar').classList.toggle('secret', secret);
          $('fsLeft').textContent = t('spinsLeft', { f: FEATURE_LABEL[ev.feature], n: ev.totalSpins }); $('fsWin').textContent = ''; spinCounter(ev.totalSpins);
          break;
        }
        case 'freeSpinStart': { $('fsLeft').textContent = t('spinsLeft', { f: FEATURE_LABEL[featureName], n: ev.spinsLeft }); spinCounter(ev.spinsLeft); break; }
        case 'freeSpinRetrigger': { rain(2, 600); SND.sfx('scatter', 5); spinCounter(ev.spinsLeft, true); await banner(t('plusSpins', { n: ev.added }), 1300); $('fsLeft').textContent = t('spinsLeft', { f: FEATURE_LABEL[featureName], n: ev.spinsLeft }); break; }
        case 'bangerGuarantee': { await banner(t('guarantee', { min: E.CFG.secretMin.toLocaleString('en-US') }), 1800); await setWin(ev.totalWin, 900); break; }
        case 'freeSpinEnd': {
          $('fsWin').textContent = money(toApi(ev.featureWin)); spinCounter(null);
          if (!capped) { rain(3, 1500); await bigWin(toApi(ev.featureWin), ev.featureWin / 100, { title: `${FEATURE_LABEL[ev.feature].toUpperCase().replace(' ', '<br>')}<br><small>${t('totalWin')}</small>`, gold: ev.feature === 'banger' }); }
          $('fsbar').hidden = true; $('fsbar').classList.remove('secret'); SND.setMood('base'); setMultTop('basegame'); setMult(1, false); pace = 1;
          break;
        }
        case 'maxWin': { rain(5, 4000); await bigWin(toApi(ev.totalWin), ev.totalWin / 100, { title: 'MAX WIN', gold: true }); maxShown = true; break; }
        case 'finalWin': {
          const pay = toApi(ev.amount), x = ev.amount / 100;
          $('win').textContent = pay ? money(pay) : ''; shownWin = pay;
          if (pay) { $('msg').textContent = t('roundWon', { a: money(pay), x: xFmt(x) }); const w = $('win'); w.classList.remove('pop'); void w.offsetWidth; w.classList.add('pop'); }
          break;
        }
      }
    }
  }

  async function round(mode) {
    if (busy) return false;
    const amount = betApi(), cost = Math.round(amount * costOf(mode));
    if (balance < cost) { auto = 0; updateAuto(); modal(t('errH'), `<p>${t('insufficient')}</p>`); return false; }
    lock(true); const t0 = performance.now();
    $('spinBtn').classList.remove('go'); void $('spinBtn').offsetWidth; $('spinBtn').classList.add('go'); SND.sfx('click');
    let data;
    try { data = await API.play({ amount, mode }); }
    catch (e) { lock(false); showError(e); return false; }
    if (data.balance) { balance = data.balance.amount; showBalance(); }
    const rnd = data.round || {};
    try { await playEvents(rnd.state || [], amount); } catch (e) { /* animation problems never block settlement */ }
    if ((rnd.payoutMultiplier || 0) > 0) {
      try { const end = await API.endRound(); if (end.balance) balance = end.balance.amount; }
      catch (e) { lock(false); showError(e); return false; }
    }
    const left = minRoundMs - (performance.now() - t0); if (left > 0) await new Promise(r => setTimeout(r, left));
    showBalance(); lock(false); ui();
    return true;
  }

  async function autoLoop() {
    while (auto > 0) {
      $('msg').textContent = t('autoLeft', { n: auto });
      const ok = await round(spinMode); if (!ok) break;
      if (auto > 0) auto--;
      if (auto > 0) await wait(300);
    }
    auto = 0; updateAuto();
  }
  function openAuto() {
    let n = 10;
    const close = modal(t('autoH'), `<div class="confirm"><p>${t('autoBody', { a: money(Math.round(betApi() * costOf(spinMode))) })}</p><div class="row" id="autoN">${[10, 25, 50, 100].map(v => `<button class="btn ghost${v === n ? ' sel' : ''}" data-n="${v}">${v}</button>`).join('')}</div><div class="row"><button class="btn" id="autoGo">${t('autoStart')}</button><button class="btn ghost" id="autoNo">${t('cancel')}</button></div></div>`);
    $('autoN').querySelectorAll('button').forEach(b => b.onclick = () => { n = +b.dataset.n; $('autoN').querySelectorAll('button').forEach(x => x.classList.toggle('sel', x === b)); });
    $('autoGo').onclick = () => { close(); auto = n; updateAuto(); autoLoop(); };
    $('autoNo').onclick = close;
  }
  const BUY_INFO = {
    jaynanas: () => `Starts Jaynanas straight away: the reels land 3, 4 or 5 Scatters for ${Object.values(E.CFG.fsAward).join(', ').replace(/, (\d+)$/, ' or $1')} free spins. The multiplier carries over from spin to spin and never resets.`,
    barrage: () => `Starts Jaynanas straight away with the multiplier already at ${E.CFG.superStartMult}×. It still doubles after every tumble, up to ${E.CFG.multCapFS}×.`,
  };
  function buy(mode) {
    const cost = Math.round(betApi() * costOf(mode)), a = money(cost);
    const body = `<p>${BUY_INFO[mode]()}</p><p class="cost">${t('confirmCost', { a, c: costOf(mode), b: money(betApi()) })}</p>${balance < cost ? `<p class="warn">${t('insufficient')}</p>` : ''}`;
    confirmBox(t('confirmBuyH', { n: MODE_TITLE[mode] }), body, t('confirmYes', { a }), () => round(mode));
    if (balance < cost) $('cfYes').disabled = true;
  }

  /* ---------------- rules / info ---------------- */
  function rulesHtml() {
    const C = E.CFG, so = SOCIAL;
    const pays = so ? 'wins' : 'pays', bet = so ? 'play amount' : 'bet', buyW = so ? 'Play' : 'Buy', paid = so ? 'won' : 'paid';
    const v = (s, k) => +(C.pays[s][k] * C.scale).toFixed(5);
    const rows = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(s => `<tr><td><span class="sym">${svg(s)}<b>${NAMES[s]}</b></span></td><td>${v(s, 0)}×</td><td>${v(s, 1)}×</td><td>${v(s, 2)}×</td></tr>`).join('');
    const ex = { ways: 2, mult: 4 }, exVal = v(0, 0), exWin = +(exVal * ex.ways * ex.mult).toFixed(5), exPaid = Math.max(1, Math.round(exWin * 100)) / 100;
    const award = Object.entries(C.fsAward).map(([n, f]) => `${n} Scatters: ${f} free spins`).join(' · ');
    const MODE_DESC = {
      base: 'A normal spin.',
      feature: `Every spin ${so ? 'uses' : 'costs'} ${costOf('feature')}× ${bet}. Scatters land more often and the Bonus Cannon fires about ${+(C.bonusCannonBoost / C.bonusCannon).toFixed(1)}× as often, so Jaynanas start about ${CFG.featureBoost}× as often and the Banana Banger about ${CFG.bangerBoost}× as often. Turned on and off with the Feature Spins switch.`,
      cannon: `Every spin ${so ? 'uses' : 'costs'} ${costOf('cannon')}× ${bet}, and the Wild Cannon fires on every spin, landing 3 to 6 Wild Peels. Turned on and off with the Cannon Spins switch.`,
      jaynanas: `Starts Jaynanas straight away with 3, 4 or 5 Scatters.`,
      barrage: `Starts Jaynanas straight away with the multiplier at ${C.superStartMult}×.`,
    };
    const modes = Object.entries(CFG.modes).map(([k, m]) => `<tr><td><b>${MODE_TITLE[k]}</b><br><small>${MODE_DESC[k]}</small></td><td>${m.cost}×</td><td>${(m.rtp * 100).toFixed(2)}%</td><td>${m.maxWin.toLocaleString('en-US')}×</td></tr>`).join('');
    return `
      <p class="lead">Banana Barrage is a 5-reel, 4-row game with 1,024 ways to win. Winning symbols tumble away, one of them turns into a Wild, and the win multiplier doubles with every tumble.</p>
      <h3>How wins work</h3>
      <p>A win is the same symbol on adjacent reels, starting from the leftmost reel, in any row. Each different path through those symbols counts as one way. A win ${pays} the symbol's value × the number of ways × your ${bet} × the current multiplier. Each win is rounded to the nearest 0.01× your ${bet} and is never less than 0.01× your ${bet}, so every win is a real amount. Each symbol ${pays} only its highest win, and wins on different symbols are added together.</p>
      <p class="ex">Example: 3 Crown Bananas on ${ex.ways} ways with the multiplier at ${ex.mult}× ${pays} ${exVal} × ${ex.ways} × ${ex.mult} = ${exWin}×, rounded to ${exPaid}× your ${bet}.</p>
      <h3>Symbol values</h3>
      <p class="tiny2">Values are × your ${bet}, for one way at a 1× multiplier.</p>
      <table class="pt"><tr><th>Symbol</th><th>3 in a row</th><th>4 in a row</th><th>5 in a row</th></tr>${rows}</table>
      <div class="ptspecial">
        <div>${svg(9)}<p><b>Wild Peel</b>: stands in for every symbol except the Scatter.</p></div>
        <div>${svg(10)}<p><b>Scatter</b>: 3 or more anywhere on the reels start Jaynanas free spins.</p></div>
      </div>
      <h3>Tumbles and Wilds</h3>
      <p>After a win, the winning symbols are removed and new symbols drop in from above. One of the removed positions becomes a Wild Peel before the refill. Tumbles keep going until a drop has no wins.</p>
      <h3>Multiplier</h3>
      <p>The multiplier starts at 1× and doubles after every tumble: 1×, 2×, 4×, 8× and so on, up to ${C.multCap}× in the base game and ${C.multCapFS}× in free spins. In the base game it goes back to 1× at the start of each spin. If a spin starts a bonus, the multiplier reached on that spin carries into the bonus, and during free spins it never resets.</p>
      <h3>Cannons</h3>
      <p><b>Wild Cannon:</b> can fire on any spin and adds 1 to 5 Wild Peels to the reels before they ${so ? 'are counted' : 'pay'}.</p>
      <p><b>Bonus Cannon:</b> can fire on base game spins and adds Scatters until there are 3, 4 or 5 on the reels, starting Jaynanas.</p>
      <h3>Jaynanas (free spins)</h3>
      <p>${award}. Scatters count whenever they land, including during tumbles, so the number of free spins can go up during the triggering spin. During Jaynanas, 3 or more Scatters on one spin add ${C.fsRetrigger} more free spins. The multiplier carries over from spin to spin.</p>
      <h3>Banana Banger</h3>
      <p>If 4 or more Scatters land on the first drop of a spin, without help from tumbles or the Bonus Cannon, the Banana Banger starts instead of Jaynanas: ${C.secretSpins} free spins with the multiplier starting at ${C.secretStartMult}× (or higher, if the spin had already reached more), on reels with more top symbols and more Wilds. 3 or more Scatters add ${C.secretRetrigger} more free spins. The Banana Banger always ${pays} at least ${C.secretMin.toLocaleString('en-US')}× your ${bet}. It can start from a normal spin, Feature Spins or Cannon Spins, but not from Jaynanas or Barrage Spins.</p>
      <h3>Game modes</h3>
      <table class="modes"><tr><th>Mode</th><th>${so ? 'Amount' : 'Cost'}</th><th>RTP</th><th>Max win</th></tr>${modes}</table>
      <p>${so ? 'Amounts' : 'Costs'} are multiples of your ${bet}. The maximum win is ${C.maxWin.toLocaleString('en-US')}× your ${bet} in every mode. When it is reached, the round ends straight away and the maximum is ${paid}. Amounts on screen are rounded to the smallest unit shown; the result from the game server is final.</p>
      <h3>Controls</h3>
      <ul class="ctl">
        <li><b>Spin</b> (the big banana button) or <b>spacebar</b>: play one spin. During autoplay it stops autoplay.</li>
        <li><b>− / +</b>: lower or raise your ${bet}.</li>
        <li><b>∞</b>: autoplay. Opens a window where you choose how many spins to play.</li>
        <li><b>»</b>: turbo. Faster animations; it doesn't change results.</li>
        <li><b>Feature Spins switch</b>: turns Feature Spins on or off. While it's on, each spin ${so ? 'uses' : 'costs'} ${costOf('feature')}× your ${bet}.</li>
        <li><b>Cannon Spins switch</b>: turns Cannon Spins on or off. While it's on, each spin ${so ? 'uses' : 'costs'} ${costOf('cannon')}× your ${bet}. Only one of the two switches can be on at a time.</li>
        <li><b>Jaynanas, Barrage Spins</b>: ${buyW.toLowerCase()} that bonus. A window shows what you get and the ${so ? 'amount' : 'cost'} before anything is played.</li>
        <li><b>Note icon</b>: music on or off.</li>
        <li><b>Speaker icon</b>: all sound on or off (music and effects).</li>
        <li><b>i</b>: these rules.</li>
        <li><b>×</b> or <b>Esc</b>: close a window.</li>
        <li><b>Win screens</b>: tap, or press the spacebar or Esc, to skip ahead.</li>
        <li>In a replay, <b>Play replay</b> starts the round and <b>Watch again</b> plays it again.</li>
      </ul>
      <div class="disclaimer">Malfunction voids all wins and plays. A consistent internet connection is required. In the event of a disconnection, reload the game to finish any uncompleted rounds. The expected return is calculated over many plays. The game display is not representative of any physical device and is for illustrative purposes only. Winnings are settled according to the amount received from the Remote Game Server and not from events within the web browser. TM and © 2026 Engine.</div>
      <p class="tiny">Banana Barrage v${CFG.version}</p>`;
  }

  /* ---------------- controls ---------------- */
  $('spinBtn').onclick = () => { if (auto) { auto = 0; updateAuto(); return; } round(spinMode); };
  $('auto').onclick = () => { if (auto) { auto = 0; updateAuto(); } else openAuto(); };
  $('turbo').onclick = () => { turbo = !turbo; ui(); };
  // Feature Spins and Cannon Spins are switches: the chosen mode is used for every spin until it is turned off. Only one can be on.
  const setMode = m => { spinMode = spinMode === m ? 'base' : m; SND.sfx('click'); ui(); };
  $('feat').onclick = () => setMode('feature');
  $('canT').onclick = () => setMode('cannon');
  $('buyJay').onclick = () => buy('jaynanas');
  $('buyBarrage').onclick = () => buy('barrage');
  $('betUp').onclick = () => { betIdx = Math.min(betLevels.length - 1, betIdx + 1); ui(); lock(false); };
  $('betDown').onclick = () => { betIdx = Math.max(0, betIdx - 1); ui(); lock(false); };
  $('musicBtn').onclick = () => { SND.init(); SND.toggleMusic(); soundButtons(); };
  $('sfxBtn').onclick = () => { SND.init(); SND.toggleSfx(); soundButtons(); };
  $('infoBtn').onclick = () => modal(t('rulesH'), rulesHtml(), null, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (closeModal) { e.preventDefault(); closeModal(); } else if (!$('over').hidden) $('over').click(); return; }
    if (e.code !== 'Space' || jur.disabledSpacebar || URLP.replay) return;
    if (!$('modal').hidden || e.repeat) return;
    if (['BUTTON', 'INPUT'].includes(document.activeElement && document.activeElement.tagName) && document.activeElement !== $('spinBtn')) document.activeElement.blur();
    e.preventDefault();
    if (!$('over').hidden) { $('over').click(); return; }
    if (auto) { auto = 0; updateAuto(); return; }
    if (!busy) round(spinMode);
  });

  /* ---------------- start ---------------- */
  function pickBet(targetApi) { let best = 0; betLevels.forEach((v, i) => { if (Math.abs(v - targetApi) < Math.abs(betLevels[best] - targetApi)) best = i; }); return best; }
  const START_BOARD = [['H1', 'L1', 'H2', 'L2'], ['L3', 'H1', 'W', 'H3'], ['H4', 'L4', 'H1', 'S'], ['H2', 'L5', 'H4', 'L1'], ['S', 'H3', 'L2', 'H1']];

  async function startReplay() {
    $('controls').hidden = true; $('features').hidden = true; $('replaybar').hidden = false;
    $('replayPlay').textContent = t('replayPlay'); $('replayPlay').disabled = true;
    currency = URLP.currency || currency;
    const amount = URLP.amount || API_MULT;
    let data;
    try { data = await API.replay(); } catch (e) { $('replayCost').textContent = 'This replay could not be loaded. Check the link and try again.'; return; }
    const r = data.round || data;
    const costMult = r.costMultiplier || (CFG.modes[URLP.mode] ? CFG.modes[URLP.mode].cost : 1);
    $('replayCost').textContent = t('replayCost', { m: MODE_TITLE[URLP.mode] || URLP.mode, c: +costMult, a: money(amount), r: money(Math.round(amount * costMult)) });
    balance = 0; document.querySelectorAll('.balance').forEach(el => { el.hidden = true; });
    const play = async () => {
      $('replayPlay').disabled = true; $('replayResult').textContent = '';
      await playEvents(r.state || [], amount);
      $('replayResult').textContent = t('replayResult', { x: xFmt(r.payoutMultiplier || 0), a: money(Math.round(amount * (r.payoutMultiplier || 0))) });
      $('replayPlay').textContent = t('replayAgain'); $('replayPlay').disabled = false;
    };
    $('replayPlay').onclick = play; $('replayPlay').disabled = false;
  }

  async function start() {
    layout(); addEventListener('resize', layout);
    if (!RM) requestAnimationFrame(ambTick); else ambTick();
    await loadTextures(); R.start();
    board = START_BOARD; paintBoard(board); setMult(1, false); boatCheck('basegame'); soundButtons();
    $('loading').hidden = true;
    if (URLP.replay) return startReplay();
    let auth;
    try { auth = await API.authenticate(); } catch (e) { lock(true); showError(e); return; }
    balance = auth.balance ? auth.balance.amount : 0; currency = (auth.balance && auth.balance.currency) || currency;
    const cfg = auth.config || {};
    jur = cfg.jurisdiction || {}; if (jur.socialCasino) { SOCIAL = true; applyTexts(); } const mrd = +jur.minimumRoundDuration || 0; minRoundMs = mrd > 0 && mrd <= 60 ? mrd * 1000 : mrd;
    betLevels = (cfg.betLevels && cfg.betLevels.length ? cfg.betLevels : [cfg.minBet || 100000]).slice().sort((a, b) => a - b);
    betIdx = pickBet(cfg.defaultBetLevel || betLevels[0]);
    $('msg').textContent = PREVIEW ? t('preview') : t('tapSpin');
    ui(); lock(false);
    // Resume an unfinished round: show it, then settle it.
    const rnd = auth.round;
    if (rnd && rnd.active && rnd.state && rnd.state.length) {
      if (rnd.amount) betIdx = pickBet(rnd.amount);
      lock(true); $('msg').textContent = t('resume'); ui();
      try { await playEvents(rnd.state, rnd.amount || betApi()); } catch (e) {}
      try { const end = await API.endRound(); if (end.balance) balance = end.balance.amount; } catch (e) { showError(e); }
      lock(false); ui();
    }
  }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(start, start);
})();
