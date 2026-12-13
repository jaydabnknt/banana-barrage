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
