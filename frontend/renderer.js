// Banana Barrage — canvas reel renderer: spinning reels with motion blur, staggered stops with bounce,
// scatter anticipation, win highlights with shine, exploding pops, gravity drops and cannon hits.
// Pure presentation: it only animates the board the game hands it.
(function (root) {
  'use strict';
  const REELS = 5, ROWS = 4;
  const SCALE = [1.2, 1.12, 1.14, 1.14, 1.14, 1.12, 1.1, 1.2, 1.1, 1.16, 1.14]; // per-symbol fill of the cell
  const ease = {
    outBack: (t, s = 1.4) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2),
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inQuad: t => t * t,
    outBounce: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; },
    outElastic: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI / 3)) + 1,
  };

  function create(canvas, opt) {
    const ctx = canvas.getContext('2d');
    const speedK = () => (opt.speed ? opt.speed() : 1);
    let W = 0, H = 0, cw = 0, ch = 0, gap = 6, pad = 8, dpr = 1;
    let tex = [];                       // symbol textures (canvas or image), index 0..10
    let cells = [];                     // per position: {s, y, sc, sx, rot, a, flash, hit, dim}
    const reels = [];                   // per reel spin state
    let tweens = [];
    let hits = new Set(), hitT0 = 0, labels = [], rings = [], glowReels = new Set();
    let raf = 0, last = performance.now(), clock = 0;

    for (let p = 0; p < REELS * ROWS; p++) cells.push({ s: 0, y: 0, sc: 1, sx: 1, rot: 0, a: 1, flash: 0, dim: 0 });
    for (let r = 0; r < REELS; r++) reels.push({ state: 'idle', off: 0, speed: 0, strip: [], land: 0, landY: 0 });

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const cssW = canvas.offsetWidth, cssH = canvas.offsetHeight;
      if (!cssW || !cssH) return;
      const k = rect.width / cssW;                       // stage scale
      dpr = Math.min(3, (window.devicePixelRatio || 1) * k);
      canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
      W = cssW; H = cssH;
      gap = W * 0.008; pad = W * 0.012;
      cw = (W - pad * 2 - gap * (REELS - 1)) / REELS; ch = (H - pad * 2 - gap * (ROWS - 1)) / ROWS;
    }
    const cx = r => pad + r * (cw + gap) + cw / 2;
    const cy = y => pad + y * (ch + gap) + ch / 2;
    const step = () => ch + gap;

    // page-space rectangle of a cell (for particles and flying effects on the page canvas)
    function cellRect(p) {
      const r = Math.floor(p / ROWS), y = p % ROWS, b = canvas.getBoundingClientRect(), k = b.width / W;
      return { left: b.left + (cx(r) - cw / 2) * k, top: b.top + (cy(y) - ch / 2) * k, width: cw * k, height: ch * k };
    }

    function tween(obj, props, dur, e = ease.outCubic, delay = 0) {
      return new Promise(res => {
        const from = {}; for (const k in props) from[k] = obj[k];
        tweens.push({ obj, from, to: props, t0: clock + delay * speedK(), dur: Math.max(1, dur * speedK()), e, res });
      });
    }

    function randSym() { const w = [6, 7, 8, 9, 10, 10, 11, 11, 11, 1, 1]; let x = Math.random() * 85; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x < 0) return i; } return 8; }

    /* ---------------- drawing ---------------- */
    function drawBackground() {
      // reel window: deep warm panel with lanes and soft inner shadow for depth
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#5a3517'); g.addColorStop(.5, '#6e4220'); g.addColorStop(1, '#4a2b12');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (let r = 0; r < REELS; r++) {
        const x = cx(r) - cw / 2 - gap / 2;
        const lg = ctx.createLinearGradient(x, 0, x + cw + gap, 0);
        lg.addColorStop(0, 'rgba(255,220,140,0.05)'); lg.addColorStop(.5, 'rgba(255,230,160,0.13)'); lg.addColorStop(1, 'rgba(255,220,140,0.05)');
        ctx.fillStyle = lg; ctx.fillRect(x, 0, cw + gap, H);
        if (glowReels.has(r)) {
          const a = .35 + .25 * Math.sin(clock / 90);
          ctx.fillStyle = `rgba(80,200,255,${a * .35})`; ctx.fillRect(x, 0, cw + gap, H);
          ctx.strokeStyle = `rgba(140,230,255,${a + .3})`; ctx.lineWidth = 4; ctx.strokeRect(x + 2, 2, cw + gap - 4, H - 4);
        }
        if (r > 0) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x - 1, 0, 2, H); }
      }
    }
    function drawInnerShadow() {
      let g = ctx.createLinearGradient(0, 0, 0, H * .14); g.addColorStop(0, 'rgba(20,8,0,.55)'); g.addColorStop(1, 'rgba(20,8,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * .14);
      g = ctx.createLinearGradient(0, H, 0, H * .86); g.addColorStop(0, 'rgba(20,8,0,.55)'); g.addColorStop(1, 'rgba(20,8,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, H * .86, W, H * .14);
    }

    function drawSymbol(s, x, y, o = {}) {
      const t = tex[s]; if (!t) return;
      const size = Math.min(cw, ch) * (o.size || 1) * (SCALE[s] || 1);
      ctx.save();
      ctx.translate(x, y);
      if (o.rot) ctx.rotate(o.rot);
      ctx.scale((o.sc || 1) * (o.sx || 1), (o.sc || 1) * (o.sy || 1));
      ctx.globalAlpha = o.a ?? 1;
      if (s === 10 && !o.blur) { // scatter: spinning sun-burst behind the boat
        ctx.save(); ctx.rotate(clock / 1400);
        for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.fillStyle = i % 2 ? 'rgba(120,220,255,.55)' : 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(size * .62, -size * .1); ctx.lineTo(size * .62, size * .1); ctx.closePath(); ctx.fill(); }
        ctx.restore();
        const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, size * .5); rg.addColorStop(0, 'rgba(160,235,255,.75)'); rg.addColorStop(1, 'rgba(160,235,255,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, size * .5, 0, 7); ctx.fill();
      }
      if (s === 9 && !o.blur) {
        const rg = ctx.createRadialGradient(0, 0, 0, 0, 0, size * .55); rg.addColorStop(0, `rgba(170,255,120,${.55 + .2 * Math.sin(clock / 220)})`); rg.addColorStop(1, 'rgba(170,255,120,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, 0, size * .55, 0, 7); ctx.fill();
      }
      if (o.glow) { ctx.shadowColor = o.glowColor || '#ffd21f'; ctx.shadowBlur = size * .22 * o.glow; }
      else if (!o.blur) { ctx.shadowColor = 'rgba(30,12,0,.45)'; ctx.shadowBlur = size * .06; ctx.shadowOffsetY = size * .04; }
      ctx.drawImage(t, -size / 2, -size / 2, size, size);
      ctx.shadowColor = 'transparent';
      if (o.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (o.a ?? 1) * o.flash; ctx.drawImage(t, -size / 2, -size / 2, size, size); ctx.globalCompositeOperation = 'source-over'; }
      if (o.shine != null) drawShine(t, size, o.shine);
      ctx.restore();
    }
    // diagonal light sweep masked to the symbol's own shape
    const shineC = document.createElement('canvas'), shineX = shineC.getContext('2d');
    function drawShine(t, size, k) {
      const S = Math.ceil(size * dpr); if (S < 4) return;
      if (shineC.width !== S) { shineC.width = S; shineC.height = S; }
      shineX.clearRect(0, 0, S, S); shineX.globalCompositeOperation = 'source-over'; shineX.drawImage(t, 0, 0, S, S);
      shineX.globalCompositeOperation = 'source-in';
      const x = (k * 2.2 - .6) * S, g = shineX.createLinearGradient(x - S * .25, 0, x + S * .25, S * .5);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,240,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      shineX.fillStyle = g; shineX.fillRect(0, 0, S, S);
      ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(shineC, -size / 2, -size / 2, size, size); ctx.globalCompositeOperation = 'source-over';
    }

    function frame(now) {
      const dt = Math.min(50, now - last); last = now; clock += dt;
      // tweens
      tweens = tweens.filter(tw => {
        if (clock < tw.t0) return true;
        const k = Math.min(1, (clock - tw.t0) / tw.dur), e = tw.e(k);
        for (const p in tw.to) tw.obj[p] = tw.from[p] + (tw.to[p] - tw.from[p]) * e;
        if (k >= 1) { tw.res(); return false; }
        return true;
      });
      if (!W) resize();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      drawBackground();
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();
      const hitPulse = hits.size ? Math.sin((clock - hitT0) / 140) : 0;
      for (let r = 0; r < REELS; r++) {
        const R = reels[r];
        if (R.state === 'spin' || R.state === 'land') {
          R.off += R.speed * dt / 1000;
          const st = step();
          if (R.state === 'spin') {
            const base = Math.floor(R.off), frac = R.off - base;
            for (let i = -1; i <= ROWS; i++) {
              const s = R.strip[((base - i) % R.strip.length + R.strip.length) % R.strip.length];
              const y = cy(i) + frac * st;
              for (let gh = 2; gh >= 0; gh--) drawSymbol(s, cx(r), y - gh * st * .16 * Math.min(1, R.speed / 20), { a: gh ? .22 : .9, sy: 1.12, blur: true });
            }
          } else { // landing: the final symbols slide in on top of the strip and settle with a bounce
            const by = R.landY;
            for (let i = 1; i <= 3; i++) { const s = R.strip[i % R.strip.length]; drawSymbol(s, cx(r), cy(-i) + by * st, { a: .9, sy: 1.06, blur: true }); }
            for (let y = 0; y < ROWS; y++) { const c = cells[r * ROWS + y]; drawSymbol(c.s, cx(r), cy(y) + by * st, {}); }
          }
          continue;
        }
        for (let y = 0; y < ROWS; y++) {
          const p = r * ROWS + y, c = cells[p], isHit = hits.has(p);
          if (c.a <= 0.01) continue;
          const o = { sc: c.sc * (isHit ? 1 + .07 * (hitPulse * .5 + .5) : 1), sx: c.sx, rot: c.rot + (isHit ? .05 * hitPulse : 0), a: c.a * (1 - c.dim * .55), flash: c.flash };
          if (isHit) { o.glow = 1 + .4 * hitPulse; o.shine = ((clock - hitT0) % 1200) / 1200; }
          else if (c.s === 0 && !hits.size && ((clock + p * 997) % 5200) < 900) o.shine = ((clock + p * 997) % 5200) / 900; // idle shine on the top symbol
          drawSymbol(c.s, cx(r), cy(y) + c.y * step(), o);
        }
      }
      // shock rings and floating win labels
      rings = rings.filter(g => { const k = (clock - g.t0) / g.dur; if (k >= 1) return false; ctx.strokeStyle = `rgba(${g.c},${1 - k})`; ctx.lineWidth = 6 * (1 - k) + 1; ctx.beginPath(); ctx.arc(g.x, g.y, g.r0 + (g.r1 - g.r0) * ease.outCubic(k), 0, 7); ctx.stroke(); return true; });
      ctx.restore();
      drawInnerShadow();
      labels = labels.filter(l => {
        const k = (clock - l.t0) / l.dur; if (k >= 1) return false;
        const a = k < .15 ? k / .15 : k > .75 ? (1 - k) / .25 : 1, s = k < .15 ? ease.outBack(k / .15) : 1;
        ctx.save(); ctx.translate(l.x, l.y - k * ch * .35); ctx.scale(s, s); ctx.globalAlpha = a;
        ctx.font = `${Math.round(ch * .32)}px "Lilita One", "Arial Black", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = ch * .07; ctx.strokeStyle = '#3a2313'; ctx.lineJoin = 'round'; ctx.strokeText(l.text, 0, 0);
        const g = ctx.createLinearGradient(0, -ch * .15, 0, ch * .15); g.addColorStop(0, '#fff6b0'); g.addColorStop(1, '#ffb800');
        ctx.fillStyle = g; ctx.fillText(l.text, 0, 0); ctx.restore(); return true;
      });
      raf = requestAnimationFrame(frame);
    }

    /* ---------------- public API ---------------- */
    function setBoard(b) { b.forEach((col, r) => col.forEach((s, y) => { Object.assign(cells[r * ROWS + y], { s, y: 0, sc: 1, sx: 1, rot: 0, a: 1, flash: 0, dim: 0 }); })); }

    // Spin all reels and stop them one by one on board b. scatterAt(r) tells how many scatters are on reels < r,
    // so reels can slow down for anticipation when a bonus is one scatter away.
    async function spin(b, o = {}) {
      clearHits();
      const turbo = o.turbo, base = turbo ? 260 : 520, gapT = turbo ? 90 : 170;
      for (let r = 0; r < REELS; r++) {
        const R = reels[r]; R.strip = Array.from({ length: 24 }, randSym); R.off = 0; R.speed = 0; R.state = 'spin';
        tween(R, { speed: turbo ? 34 : 26 }, 260, ease.inQuad, r * 40);
      }
      let tStop = base;
      const done = [];
      let scat = 0;
      for (let r = 0; r < REELS; r++) {
        const antic = o.anticipation && scat >= 2 && r >= 2;
        if (antic) { tStop += turbo ? 500 : 1250; }
        else tStop += gapT;
        done.push(stopReel(r, b[r], tStop * speedK(), antic, o));
        scat += b[r].filter(s => s === 10).length;
      }
      await Promise.all(done);
      glowReels.clear();
    }
    function stopReel(r, col, at, antic, o) {
      return new Promise(res => {
        const R = reels[r];
        if (antic) setTimeout(() => { glowReels.add(r); opt.onAnticipation && opt.onAnticipation(r); }, Math.max(0, at - 1250 * speedK()));
        setTimeout(async () => {
          col.forEach((s, y) => Object.assign(cells[r * ROWS + y], { s, y: 0, sc: 1, sx: 1, rot: 0, a: 1, flash: 0, dim: 0 }));
          R.state = 'land'; R.landY = -(ROWS + 0.6); R.speed = 0;
          await tween(R, { landY: 0 }, o.turbo ? 200 : 330, t => ease.outBack(t, 1.6));
          R.state = 'idle'; glowReels.delete(r);
          opt.onReelStop && opt.onReelStop(r, col);
          res();
        }, at);
      });
    }

    function setHits(list, label) {
      hits = new Set(list); hitT0 = clock;
      cells.forEach((c, p) => tween(c, { dim: hits.has(p) ? 0 : 1 }, 200));
      if (label && list.length) {
        let sx = 0, sy = 0; list.forEach(p => { sx += cx(Math.floor(p / ROWS)); sy += cy(p % ROWS); });
        labels.push({ text: label, x: sx / list.length, y: sy / list.length, t0: clock, dur: 1400 * speedK() });
      }
    }
    function clearHits() { hits = new Set(); cells.forEach(c => tween(c, { dim: 0 }, 160)); }

    // Pop the winning cells (one becomes a Wild), then drop the survivors and the new symbols into place.
    async function tumble(hit, wildP, newSyms, nextBoard) {
      const hs = hits; hits = new Set();
      cells.forEach(c => tween(c, { dim: 0 }, 120));
      const pops = [];
      for (const p of hit) {
        const c = cells[p];
        if (p === wildP) continue;
        pops.push(tween(c, { sc: 1.28, flash: .9 }, 110, ease.outCubic).then(() => {
          opt.onExplode && opt.onExplode(p, tex[c.s]);
          c.a = 0; c.flash = 0;
        }));
      }
      // the wild: flip over with a flash and shock ring
      const w = cells[wildP];
      pops.push((async () => {
        await tween(w, { sx: 0, flash: .7 }, 140, ease.inQuad);
        w.s = 9;
        rings.push({ x: cx(Math.floor(wildP / ROWS)), y: cy(wildP % ROWS), r0: cw * .2, r1: cw * .9, t0: clock, dur: 520 * speedK(), c: '170,255,120' });
        await tween(w, { sx: 1, flash: 0 }, 300, ease.outElastic);
      })());
      await Promise.all(pops);
      // gravity
      const falls = [];
      for (let r = 0; r < REELS; r++) {
        const keptRows = [];
        for (let y = 0; y < ROWS; y++) { const p = r * ROWS + y; if (p === wildP || !hit.includes(p)) keptRows.push(y); }
        const d = newSyms[r].length;
        for (let y = 0; y < ROWS; y++) {
          const c = cells[r * ROWS + y];
          const shift = y < d ? d + 0.5 : y - keptRows[y - d];
          Object.assign(c, { s: nextBoard[r][y], a: 1, sc: 1, sx: 1, rot: 0, flash: 0, dim: 0, y: -shift });
          if (shift > 0) falls.push(tween(c, { y: 0 }, 260 + shift * 70, ease.outBounce, r * 35 + (ROWS - y) * 18));
        }
        if (falls.length) setTimeout(() => opt.onReelStop && opt.onReelStop(r, null), (300 + r * 35) * speedK());
      }
      await Promise.all(falls);
    }

    // A cannon shot lands on cell p and turns it into symbol s.
    async function hitCell(p, s) {
      const c = cells[p];
      rings.push({ x: cx(Math.floor(p / ROWS)), y: cy(p % ROWS), r0: cw * .1, r1: cw * 1.1, t0: clock, dur: 600 * speedK(), c: s === 10 ? '140,230,255' : '170,255,120' });
      c.s = s; c.sc = 1.6; c.flash = 1; c.rot = -.3;
      await tween(c, { sc: 1, flash: 0, rot: 0 }, 420, ease.outElastic);
    }

    function setTextures(t) { tex = t; }
    function symAt(p) { return cells[p].s; }
    function start() { resize(); if (!raf) raf = requestAnimationFrame(frame); }
    return { start, resize, setTextures, setBoard, spin, setHits, clearHits, tumble, hitCell, cellRect, symAt, REELS, ROWS };
  }
  root.BBReels = { create };
})(this);
