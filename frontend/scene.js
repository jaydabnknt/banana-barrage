// Banana Barrage — painted background: sky, sun, drifting clouds, hills, a banana plantation and
// swaying foreground leaves. Built as SVG at load time; all motion is CSS so it stays cheap.
(function () {
  'use strict';
  let uid = 0;
  const id = p => p + (++uid);
  function leaf(len, w, pal, droop = 0) {
    const g = id('lf'), d = `M0 0 C${len * .3} ${-w + droop * .2} ${len * .72} ${-w * .85 + droop * .6} ${len} ${droop} C${len * .72} ${w * .6 + droop * .8} ${len * .3} ${w * .9 + droop * .3} 0 0 Z`;
    const veins = Array.from({ length: 9 }, (_, i) => { const t = (i + 1) / 10, x = len * t, y = droop * t * t; return `M${x} ${y} Q${x + len * .05} ${y - w * .5} ${x + len * .09} ${y - w * .78}M${x} ${y} Q${x + len * .05} ${y + w * .45} ${x + len * .09} ${y + w * .7}`; }).join('');
    return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal[0]}"/><stop offset=".5" stop-color="${pal[1]}"/><stop offset="1" stop-color="${pal[2]}"/></linearGradient></defs>
      <path d="${d}" fill="url(#${g})" stroke="${pal[3]}" stroke-width="${Math.max(1.5, w * .06)}"/>
      <path d="${veins}" stroke="${pal[3]}" stroke-width="${Math.max(1, w * .035)}" fill="none" opacity=".45"/>
      <path d="M0 0 Q${len * .5} ${droop * .3} ${len} ${droop}" stroke="${pal[0]}" stroke-width="${Math.max(2, w * .09)}" fill="none" opacity=".9"/>`;
  }
  function tree(x, y, s, pal, bunch) {
    const trunk = `<path d="M-14 0 C-10 -120 -8 -200 -4 -260 L6 -260 C10 -200 12 -120 16 0 Z" fill="${pal.trunk[0]}" stroke="${pal.trunk[1]}" stroke-width="3"/>
      <path d="M-8 -40 L10 -60 M-8 -110 L10 -130 M-6 -180 L8 -195" stroke="${pal.trunk[1]}" stroke-width="3" opacity=".5"/>`;
    const leaves = [[-160, 210, 46, 60], [-130, 190, 40, 30], [-100, 170, 38, 5], [-60, 180, 40, -20], [-20, 200, 44, 40], [10, 190, 42, 70], [40, 170, 38, 90]]
      .map(([a, len, w, dr]) => `<g transform="translate(0 -258) rotate(${a})">${leaf(len, w, pal.leaf, dr)}</g>`).join('');
    const b = bunch ? `<g transform="translate(6 -236)">${[0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${(i % 3) * 9 - 9}" cy="${Math.floor(i / 3) * 14 + 8}" rx="7" ry="13" fill="${pal.fruit[0]}" stroke="${pal.fruit[1]}" stroke-width="2" transform="rotate(${(i % 3 - 1) * 14})"/>`).join('')}</g>` : '';
    return `<g transform="translate(${x} ${y}) scale(${s})">${trunk}${leaves}${b}</g>`;
  }
  const FAR = { trunk: ['#1d4232', '#132e22'], leaf: ['#2c6248', '#22543c', '#1a4630', '#113424'], fruit: ['#8a7a30', '#5a4e1c'] };
  const MID = { trunk: ['#2e4a1c', '#1a2e0e'], leaf: ['#3d8436', '#2b6a28', '#1c501b', '#0f3410'], fruit: ['#e8b82a', '#7a5000'] };

  function sceneSVG() {
    const W = 1600, H = 900;
    const far = [80, 260, 430, 610, 1010, 1180, 1360, 1530].map((x, i) => tree(x, 610 + (i % 2) * 12, .62 + (i % 3) * .06, FAR, false)).join('');
    const mid = [-20, 170, 360, 1250, 1440, 1620].map((x, i) => tree(x, 700 + (i % 2) * 20, .95 + (i % 3) * .08, MID, true)).join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05141a"/><stop offset=".45" stop-color="#0c3236"/><stop offset=".72" stop-color="#2a4a2a"/><stop offset="1" stop-color="#5a4a1c"/></linearGradient>
        <radialGradient id="sunG"><stop offset="0" stop-color="#fffbe6"/><stop offset=".25" stop-color="#fff2a8" stop-opacity=".95"/><stop offset=".6" stop-color="#ffe27a" stop-opacity=".35"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient>
        <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#143a2c"/><stop offset="1" stop-color="#0f2e22"/></linearGradient>
        <linearGradient id="hill2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0f3322"/><stop offset="1" stop-color="#0b281b"/></linearGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d2a1a"/><stop offset=".35" stop-color="#0a2115"/><stop offset="1" stop-color="#05140c"/></linearGradient>
        <filter id="soft"><feGaussianBlur stdDeviation="2"/></filter>
      </defs>
      <rect width="${W}" height="${H}" fill="url(#skyG)"/>
      <g class="sunrays" style="transform-origin:1180px 200px">${Array.from({ length: 16 }, (_, i) => `<path d="M1180 200 L${1180 + Math.cos(i * Math.PI / 8 - .06) * 1100} ${200 + Math.sin(i * Math.PI / 8 - .06) * 1100} L${1180 + Math.cos(i * Math.PI / 8 + .06) * 1100} ${200 + Math.sin(i * Math.PI / 8 + .06) * 1100} Z" fill="#ffd98a" opacity=".05"/>`).join('')}</g>
      <circle cx="1180" cy="200" r="260" fill="url(#sunG)" opacity=".25"/><circle cx="1180" cy="200" r="62" fill="#ffe9b0" opacity=".35"/>
      ${[[150, 140, 1], [620, 90, .8], [930, 230, .7], [1420, 120, .9]].map(([x, y, s], i) => `<g class="cloud c${i}" transform="translate(${x} ${y}) scale(${s})"><g fill="#1f4a4c" opacity=".55"><ellipse cx="0" cy="0" rx="90" ry="34"/><ellipse cx="-50" cy="8" rx="56" ry="28"/><ellipse cx="55" cy="10" rx="60" ry="26"/><ellipse cx="10" cy="-26" rx="54" ry="38"/></g><ellipse cx="0" cy="22" rx="120" ry="12" fill="#163a3c" opacity=".5"/></g>`).join('')}
      <path d="M0 560 C200 470 380 520 560 480 C760 440 900 520 1080 470 C1260 420 1420 500 1600 450 L1600 900 L0 900 Z" fill="url(#hill1)"/>
      ${far}
      <path d="M0 640 C220 590 420 650 640 610 C860 570 1040 650 1260 610 C1420 585 1520 620 1600 600 L1600 900 L0 900 Z" fill="url(#hill2)"/>
      ${mid}
      <path d="M0 720 C260 690 520 740 800 715 C1080 690 1340 740 1600 710 L1600 900 L0 900 Z" fill="url(#ground)"/>
      <g opacity=".25" fill="#3f8a3a">${Array.from({ length: 60 }, (_, i) => `<path d="M${(i * 137) % 1600} ${760 + (i * 53) % 130} l4 -18 l4 18 Z"/>`).join('')}</g>
    </svg>`;
  }
  function frontLeaf(cls, rot, len, w, droop) {
    const FG = ['#3f8f3a', '#1f5e20', '#0f3a12', '#06200a'];
    return `<div class="fleaf ${cls}"><svg viewBox="-20 -260 ${len + 60} 520" style="transform:rotate(${rot}deg)">${leaf(len, w, FG, droop)}</svg></div>`;
  }
  const el = document.getElementById('scene');
  if (el) {
    el.innerHTML = sceneSVG() +
      frontLeaf('bl', -28, 520, 120, 60) + frontLeaf('br', -152, 520, 120, -60) +
      frontLeaf('tl', 28, 460, 105, -40) + frontLeaf('tr', 152, 460, 105, 40);
  }
})();
