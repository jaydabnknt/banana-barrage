// Banana Barrage — math engine v2 (shared by simulator and game page)
(function (root) {
  const ROWS = 4, REELS = 5;
  const W = 9, S = 10;
  // 0 Crown Banana, 1 Bunch, 2 Banana Split, 3 Peeled Banana, 4 Choco Pop, 5 Milkshake, 6 Banana Bread, 7 Green Banana, 8 Slices, 9 Wild Peel, 10 Banana Boat scatter
  const CFG = {
    scale: 0.0224,
    buy: { cannon: 2, bonus: 60, super: 80 },
    boostCost: 1.5,
    pays: [
      [0.5, 1.5, 5],
      [0.4, 1.0, 3],
      [0.3, 0.75, 2],
      [0.25, 0.5, 1.5],
      [0.1, 0.25, 0.6],
      [0.1, 0.25, 0.6],
      [0.05, 0.15, 0.4],
      [0.05, 0.15, 0.4],
      [0.05, 0.15, 0.4],
    ],
    weightsBase:  [6, 7, 8, 9, 10, 10, 11, 11, 11, 0.45, 0.64],
    weightsBoost: [6, 7, 8, 9, 10, 10, 11, 11, 11, 0.45, 0.84],
    weightsFS:    [6, 7, 8, 9, 10, 10, 11, 11, 11, 0.7, 0.45],
    weightsSecret:[6, 7, 8, 9, 1, 1, 1, 1, 1, 1.6, 0.45],
    wildCannonBase: 0.35,
    cannonSix: 1 / 3,      // Cannon Spins: chance the shot drops 6 Wilds (otherwise 3-5)
    wildCannonFS: 0.14,
    bonusCannon: 0.0011,
    bonusCannonBoost: 0.0055,
    multCap: 32,
    multCapFS: 128,
    multCapSecret: 128,
    maxWin: 10000,
    fsAward: { 3: 8, 4: 10, 5: 15 },
    fsRetrigger: 5,
    superStartMult: 32,
    secretTrigger: 4,      // 4+ Boats on the first landing of a paid spin, no tumbles, no Bonus Cannon
    secretSpins: 15,
    secretStartMult: 32,
    secretRetrigger: 3,
    secretMin: 1000,
  };

  function makeDraw(weights) {
    const total = weights.reduce((a, b) => a + b, 0);
    return (rng) => {
      let r = rng() * total;
      for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return i; }
      return weights.length - 1;
    };
  }

  // grid[reel][row], row 0 = top
  function newGrid(draw, rng) {
    const g = [];
    for (let r = 0; r < REELS; r++) { g.push([]); for (let y = 0; y < ROWS; y++) g[r].push(draw(rng)); }
    return g;
  }

  function evaluate(g) {
    const wins = [];
    let total = 0;
    const hit = new Set();
    for (let s = 0; s < 9; s++) {
      let ways = 1, len = 0;
      const pos = [];
      for (let r = 0; r < REELS; r++) {
        let c = 0;
        for (let y = 0; y < ROWS; y++) if (g[r][y] === s || g[r][y] === W) { c++; pos.push(r * ROWS + y); }
        if (!c) break;
        ways *= c; len++;
      }
      if (len >= 3) {
        const amt = CFG.pays[s][len - 3] * ways * CFG.scale;
        total += amt;
        pos.forEach(p => hit.add(p));
        wins.push({ sym: s, len, ways, amount: amt, positions: pos });
      }
    }
    return { wins, total, hit: [...hit] };
  }

  function countScatters(g) {
    let n = 0;
    for (let r = 0; r < REELS; r++) for (let y = 0; y < ROWS; y++) if (g[r][y] === S) n++;
    return n;
  }

  function randomCells(g, n, rng, avoid) {
    const free = [];
    for (let r = 0; r < REELS; r++) for (let y = 0; y < ROWS; y++) if (!avoid.includes(g[r][y])) free.push(r * ROWS + y);
    const out = [];
    while (out.length < n && free.length) out.push(free.splice(Math.floor(rng() * free.length), 1)[0]);
    return out;
  }

  // kind: 'base' | 'boost' | 'fs' | 'secret'
  function spin(rng, opts) {
    const kind = opts.kind || 'base';
    const weights = { base: CFG.weightsBase, boost: CFG.weightsBoost, fs: CFG.weightsFS, secret: CFG.weightsSecret }[kind];
    const cap = kind === 'fs' ? CFG.multCapFS : kind === 'secret' ? CFG.multCapSecret : CFG.multCap;
    const paid = kind === 'base' || kind === 'boost';
    const draw = makeDraw(weights);
    let g;
    if (opts.condScatters) {
      // Board conditioned on at least opts.condScatters Scatters (exact conditional distribution).
      const total = weights.reduce((a, b) => a + b, 0), p = weights[S] / total, n = REELS * ROWS;
      const pk = []; let C = 1;
      for (let k = 0; k <= n; k++) { if (k > 0) C = C * (n - k + 1) / k; pk.push(k >= opts.condScatters ? C * Math.pow(p, k) * Math.pow(1 - p, n - k) : 0); }
      const pkTot = pk.reduce((a, b) => a + b, 0); let r = rng() * pkTot, k = opts.condScatters;
      for (let i = 0; i <= n; i++) { r -= pk[i]; if (r < 0) { k = i; break; } }
      const noS = weights.slice(); noS[S] = 0; const drawNoS = makeDraw(noS);
      g = newGrid(drawNoS, rng);
      const cells = []; for (let i = 0; i < n; i++) cells.push(i);
      for (let i = 0; i < k; i++) { const j = i + Math.floor(rng() * (n - i)); [cells[i], cells[j]] = [cells[j], cells[i]]; const q = cells[i]; g[Math.floor(q / ROWS)][q % ROWS] = S; }
    } else g = newGrid(draw, rng);
    const res = { kind, wildCannon: null, bonusCannon: null, steps: [], win: 0, preCannon: g.map(c => c.slice()) };

    if (opts.forceWildCannon || rng() < (paid ? CFG.wildCannonBase : CFG.wildCannonFS)) {
      const n = opts.forceWildCannon ? (rng() < CFG.cannonSix ? 6 : 3 + Math.floor(rng() * 3)) : [1, 1, 2, 2, 3, 4, 5][Math.floor(rng() * 7)];
      const cells = randomCells(g, n, rng, [S, W]);
      cells.forEach(p => { g[Math.floor(p / ROWS)][p % ROWS] = W; });
      res.wildCannon = cells;
    }
    if (paid && !opts.condScatters && !opts.noBonusCannon && (opts.forceScatters || rng() < (kind === 'boost' ? CFG.bonusCannonBoost : CFG.bonusCannon))) {
      const target = opts.forceScatters || [3, 3, 3, 3, 3, 3, 3, 4, 4, 5][Math.floor(rng() * 10)];
      const have = countScatters(g);
      if (have < target) {
        const cells = randomCells(g, target - have, rng, [S, W]);
        cells.forEach(p => { g[Math.floor(p / ROWS)][p % ROWS] = S; });
        res.bonusCannon = cells;
      }
    }
    res.initial = g.map(c => c.slice());
    res.initialScatters = countScatters(g);

    let mult = opts.mult || 1;
    let guard = 0;
    while (guard++ < 60) {
      const ev = evaluate(g);
      if (!ev.total) break;
      // Every win is paid in whole hundredths of the bet (Engine pays in 0.01× steps), never less than 0.01×,
      // so each win shown is a real amount and the wins shown always add up to the round's payout.
      let stepH = 0;
      ev.wins.forEach(w => { w.paidH = Math.max(1, Math.round(w.amount * mult * 100)); stepH += w.paidH; });
      const stepWin = stepH / 100;
      res.win += stepWin;
      const wildPos = ev.hit[Math.floor(rng() * ev.hit.length)];
      const next = [];
      const dropped = [];
      for (let r = 0; r < REELS; r++) {
        const keep = [];
        for (let y = 0; y < ROWS; y++) {
          const p = r * ROWS + y;
          if (p === wildPos) keep.push(W);
          else if (!ev.hit.includes(p)) keep.push(g[r][y]);
        }
        const fresh = [];
        while (fresh.length + keep.length < ROWS) fresh.push(draw(rng));
        dropped.push(fresh.length);
        next.push(fresh.concat(keep));
      }
      res.steps.push({ grid: g.map(c => c.slice()), wins: ev.wins, hit: ev.hit, wildPos, mult, stepWin, next: next.map(c => c.slice()), dropped });
      mult = Math.min(mult * 2, cap);
      g = next;
    }
    res.final = g;
    res.endMult = mult;
    res.scatters = countScatters(g);
    return res;
  }

  function fsCount(n) {
    if (n >= 5) return CFG.fsAward[5];
    return CFG.fsAward[n] || 0;
  }

  // A full round. mode: 'spin' | 'boost' | 'cannon' | 'bonus' | 'super'
  // Returns a script the UI animates: { base, feature: null | {type, award, startMult, spins:[{res, added}]}, rawWin, topUp, win }
  function playRound(rng, mode, force) {
    const opts = { kind: mode === 'boost' ? 'boost' : 'base' };
    if (mode === 'cannon') opts.forceWildCannon = true;
    if (mode === 'bonus' || mode === 'super') opts.forceScatters = [3, 3, 3, 3, 3, 3, 4, 4, 5][Math.floor(rng() * 9)];
    if (force === 'banger') opts.condScatters = CFG.secretTrigger;
    if (force === 'fs') opts.forceScatters = [3, 3, 3, 3, 3, 3, 4, 4, 5][Math.floor(rng() * 9)];
    const base = spin(rng, opts);
    const out = { mode, base, feature: null, rawWin: base.win, topUp: 0 };
    const canSecret = mode === 'spin' || mode === 'boost' || mode === 'cannon';
    const carried = base.steps.length ? base.endMult : 1;

    if (canSecret && !base.bonusCannon && base.initialScatters >= CFG.secretTrigger) {
      let mult = Math.max(carried, CFG.secretStartMult), left = CFG.secretSpins;
      const f = { type: 'secret', award: left, startMult: mult, spins: [] };
      let fw = 0;
      while (left > 0 && out.rawWin < CFG.maxWin) {
        left--;
        const r = spin(rng, { kind: 'secret', mult });
        mult = r.endMult; fw += r.win; out.rawWin += r.win;
        const added = r.scatters >= 3 && out.rawWin < CFG.maxWin ? CFG.secretRetrigger : 0; // no retrigger once the max win ends the round
        left += added;
        f.spins.push({ res: r, added });
      }
      if (fw < CFG.secretMin) { out.topUp = CFG.secretMin - fw; out.rawWin += out.topUp; }
      out.feature = f;
    } else {
      const n = fsCount(base.scatters);
      if (n) {
        let mult = carried;
        if (mode === 'super') mult = Math.max(mult, CFG.superStartMult);
        let left = n;
        const f = { type: 'fs', award: n, startMult: mult, spins: [] };
        while (left > 0 && out.rawWin < CFG.maxWin) {
          left--;
          const r = spin(rng, { kind: 'fs', mult });
          mult = r.endMult; out.rawWin += r.win;
          const added = r.scatters >= 3 && out.rawWin < CFG.maxWin ? CFG.fsRetrigger : 0; // no retrigger once the max win ends the round
          left += added;
          f.spins.push({ res: r, added });
        }
        out.feature = f;
      }
    }
    out.win = Math.min(out.rawWin, CFG.maxWin);
    out.cost = mode === 'spin' ? 1 : mode === 'boost' ? CFG.boostCost : CFG.buy[mode];
    return out;
  }

  const api = { CFG, ROWS, REELS, W, S, spin, evaluate, fsCount, playRound };
  if (typeof module !== 'undefined') module.exports = api; else root.BananaEngine = api;
})(this);
