// Banana Barrage — Stake Engine math package generator.
// Produces, per bet mode: books_<mode>.jsonl.zst (id, events, payoutMultiplier) and
// lookUpTable_<mode>_0.csv (id, weight, payoutMultiplier), plus index.json and stats.json.
// payoutMultiplier is an integer in hundredths of the base bet (1150 = 11.5x).
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const E = require('./engine.js');
const C = E.CFG, ROWS = E.ROWS, REELS = E.REELS;

const OUT = process.argv[2] || 'math_out';
const TARGET_RTP = 0.96;
const W_TOTAL = 1e15;
const SCALE_N = +(process.env.SCALE_N || 1); // fraction of book counts, for quick test runs

// --- seeded PRNG (sfc32) so a package can be regenerated exactly ---
function sfc32(a, b, c, d) {
  return function () {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    let t = (a + b) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); d = (d + 1) | 0; t = (t + d) | 0; c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}
function rngFor(name) { let h = 2166136261; for (const ch of 'banana-barrage-v1:' + name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); const r = sfc32(h, h ^ 0x9e3779b9, h ^ 0x85ebca6b, h ^ 0xc2b2ae35); for (let i = 0; i < 20; i++) r(); return r; }


function binomTailGE(n, p, k0) { let s = 0, c = 1; for (let k = 0; k <= n; k++) { if (k > 0) c = c * (n - k + 1) / k; if (k >= k0) s += c * Math.pow(p, k) * Math.pow(1 - p, n - k); } return s; }

const { toBook, featureNameOf } = require('./book.js')(E);

// ---------- mode definitions ----------
const pS = w => w[E.S] / w.reduce((a, b) => a + b, 0);
const BASE_MODES = [
  { name: 'base', play: 'spin', N: 250000, bangerN: 15000, weights: () => C.weightsBase, pBC: () => C.bonusCannon, megaMass: 1 / 1000000, capMass: 1 / 8000000 },
  { name: 'feature', play: 'boost', N: 250000, bangerN: 15000, weights: () => C.weightsBoost, pBC: () => C.bonusCannonBoost, megaMass: 1 / 400000, capMass: 1 / 5000000 },
  { name: 'cannon', play: 'cannon', N: 200000, bangerN: 10000, weights: () => C.weightsBase, pBC: () => C.bonusCannon, megaMass: 1 / 350000, capMass: 1 / 4000000 },
];
// Max win gets more likely the more a mode costs: base < Feature Spins < Cannon Spin < Jaynanas < Barrage Spins.
const BUY_MODES = [
  { name: 'jaynanas', play: 'bonus', N: 100000, bigN: 3000, megaMass: 1 / 40000, capMass: 1 / 300000 },
  { name: 'barrage', play: 'super', N: 100000, bigN: 3000, megaMass: 1 / 25000, capMass: 1 / 150000 },
];
// Symbol mixes for the rare strata (same rules, richer reels; probability is set by the lookup table).
const RICH_FS = [6, 7, 8, 9, 1, 1, 1, 1, 1, 1.6, 0.45];        // 400-5,000x
const MEGA_FS = [8, 8, 8, 8, 0.5, 0.5, 0.5, 0.5, 0.5, 1.4, 0.9]; // 5,000-49,999x free spins
const MEGA_BANGER = [8, 8, 8, 8, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 0.9]; // 5,000-49,999x Banana Banger
const CAP_FS = [10, 6, 4, 3, 0.3, 0.3, 0.3, 0.3, 0.3, 2, 0.9];  // 50,000x
const CAP_BANGER = [10, 6, 4, 3, 0.2, 0.2, 0.2, 0.2, 0.2, 2.5, 0.9];
const GAP_MASS = 1 / 30000, BIG_MASS = 1 / 50000, BIG_MIN = 1000, MEGA_MIN = 5000;
const MEGA_N = 2000, CAP_N = 300;

// Draw rounds with temporarily swapped reel weights until test(r) passes.
function richDraw(rng, play, force, key, wts, test) {
  return () => { const keep = C[key]; C[key] = wts; try { for (;;) { const r = E.playRound(rng, play, force); if (test(r)) return r; } } finally { C[key] = keep; } };
}
const isMega = r => r.rawWin < C.maxWin && r.win >= MEGA_MIN, isCap = r => r.rawWin >= C.maxWin;

// Each stratum: { label, mass, n, next() } — rounds are produced one at a time and streamed to disk.
function strataBase(m) {
  const rng = rngFor(m.name);
  const pBanger = (1 - m.pBC()) * binomTailGE(REELS * ROWS, pS(m.weights()), C.secretTrigger);
  const N = Math.round(m.N * SCALE_N), NB = Math.round(m.bangerN * SCALE_N);
  const NG = Math.max(20, Math.round(3000 * SCALE_N)), NM = Math.max(20, Math.round(MEGA_N * SCALE_N)), NC = Math.max(10, Math.round(CAP_N * SCALE_N));
  // Extra big Jaynanas rounds (Bonus Cannon + premium-heavy free spins) fill the 400-999x range,
  // so the win distribution has no gaps between ordinary wins and the Banana Banger.
  const gapFill = richDraw(rng, m.play, 'fs', 'weightsFS', RICH_FS, r => r.feature && r.feature.type === 'fs' && r.win >= 400 && r.win < 1000);
  // Mega and max wins come from both bonuses: alternate Banana Banger and Jaynanas rounds.
  const alt = (a, b) => { let i = 0; return () => (i++ % 2 ? b() : a()); };
  const mega = alt(richDraw(rng, m.play, 'banger', 'weightsSecret', MEGA_BANGER, isMega), richDraw(rng, m.play, 'fs', 'weightsFS', MEGA_FS, r => r.feature && r.feature.type === 'fs' && isMega(r)));
  const cap = alt(richDraw(rng, m.play, 'banger', 'weightsSecret', CAP_BANGER, isCap), richDraw(rng, m.play, 'fs', 'weightsFS', CAP_FS, r => r.feature && r.feature.type === 'fs' && isCap(r)));
  return [
    { label: 'natural', mass: 1 - pBanger - GAP_MASS - m.megaMass - m.capMass, n: N, next: () => { for (;;) { const r = E.playRound(rng, m.play); if (!(r.feature && r.feature.type === 'secret')) return r; } } },
    { label: 'banger', mass: pBanger, n: NB, next: () => E.playRound(rng, m.play, 'banger') },
    { label: 'bigwin', mass: GAP_MASS, n: NG, next: gapFill },
    { label: 'mega', mass: m.megaMass, n: NM, next: mega },
    { label: 'wincap', mass: m.capMass, n: NC, next: cap },
  ];
}

function strataBuy(m) {
  const rng = rngFor(m.name);
  const N = Math.round(m.N * SCALE_N), NB = Math.max(20, Math.round(m.bigN * SCALE_N)), NM = Math.max(20, Math.round(MEGA_N * SCALE_N)), NC = Math.max(10, Math.round(CAP_N * SCALE_N));
  return [
    { label: 'natural', mass: 1 - BIG_MASS - m.megaMass - m.capMass, n: N, next: () => E.playRound(rng, m.play) },
    { label: 'bigwin', mass: BIG_MASS, n: NB, next: richDraw(rng, m.play, undefined, 'weightsFS', RICH_FS, r => r.win >= BIG_MIN && r.win < MEGA_MIN) },
    { label: 'mega', mass: m.megaMass, n: NM, next: richDraw(rng, m.play, undefined, 'weightsFS', MEGA_FS, isMega) },
    { label: 'wincap', mass: m.capMass, n: NC, next: richDraw(rng, m.play, undefined, 'weightsFS', CAP_FS, isCap) },
  ];
}

async function buildMode(m, strata, costFn) {
  const evFile = path.join(OUT, `books_${m.name}.jsonl.zst`);
  const total = strata.reduce((a, s) => a + s.n, 0);
  const x = new Int32Array(total), st = new Uint8Array(total), feat = new Uint8Array(total);
  const z = zlib.createZstdCompress({ params: { [zlib.constants.ZSTD_c_compressionLevel]: 12, [zlib.constants.ZSTD_c_checksumFlag]: 1 } });
  const o = fs.createWriteStream(evFile); z.pipe(o);
  const done = new Promise((res, rej) => { o.on('finish', res); o.on('error', rej); });
  let id = 0;
  for (let si = 0; si < strata.length; si++) {
    const s = strata[si];
    for (let k = 0; k < s.n; k++) {
      const r = s.next(); const b = toBook(r, featureNameOf(r, m.play));
      x[id] = b.payoutMultiplier; st[id] = si; feat[id] = !r.feature ? 0 : r.feature.type === 'secret' ? 2 : 1;
      if (!z.write(JSON.stringify({ id: id + 1, events: b.events, payoutMultiplier: b.payoutMultiplier }) + '\n')) await new Promise(r2 => z.once('drain', r2));
      id++;
    }
  }
  z.end(); await done;
  const w = new Float64Array(total); for (let i = 0; i < total; i++) w[i] = strata[st[i]].mass / strata[st[i]].n;
  let sumW = 0, R = 0; for (let i = 0; i < total; i++) { sumW += w[i]; R += w[i] * x[i]; }
  const ev = R / sumW / 100, cost = costFn(ev);
  // Minimal-change RTP fit: shift mass between "winning" and "non-winning" rounds by one factor.
  const T = TARGET_RTP * cost * 100; let Rn = 0, Rg = 0, Pg = 0;
  const g = i => (m.buy ? x[i] >= cost * 100 : x[i] > 0);
  for (let i = 0; i < total; i++) { const wi = w[i] / sumW; Rn += wi * x[i]; if (g(i)) { Rg += wi * x[i]; Pg += wi; } }
  const theta = (T - Rn) / (Rg - T * Pg);
  if (!(1 + theta > 0.5 && 1 + theta < 2)) throw new Error(`${m.name}: RTP fit factor out of range (${theta})`);
  let sumF = 0; for (let i = 0; i < total; i++) { w[i] *= (1 + theta * (g(i) ? 1 : 0)); sumF += w[i]; }
  const wint = new Array(total); for (let i = 0; i < total; i++) wint[i] = Math.max(1, Math.round(w[i] / sumF * W_TOTAL));
  const lines = []; for (let i = 0; i < total; i++) lines.push(`${i + 1},${wint[i]},${x[i]}`);
  fs.writeFileSync(path.join(OUT, `lookUpTable_${m.name}_0.csv`), lines.join('\n') + '\n');
  return { wint, x, feat, cost, rawEv: ev, theta, n: total };
}

function stats(name, mode) {
  const W = mode.wint.reduce((a, b) => a + b, 0); let rtp = 0, hit = 0, m2 = 0, maxX = 0, pMax = 0, nz = 0, fsP = 0, ban = 0;
  for (let i = 0; i < mode.n; i++) { const p = mode.wint[i] / W, xb = mode.x[i] / 100; rtp += p * xb; m2 += p * xb * xb; if (xb > 0) hit += p; if (mode.x[i] > maxX) maxX = mode.x[i]; if (mode.wint[i] > 0) nz++; if (mode.feat[i] === 1) fsP += p; if (mode.feat[i] === 2) ban += p; }
  for (let i = 0; i < mode.n; i++) if (mode.x[i] === maxX) pMax += mode.wint[i] / W;
  const ranges = [[0, 0], [0.01, 1], [1, 5], [5, 20], [20, 100], [100, 500], [500, 1000], [1000, 2500], [2500, 5000], [5000, 10000], [10000, 25000], [25000, 49999.99], [50000, 50000]];
  const hist = ranges.map(([a, b]) => { let p = 0; for (let i = 0; i < mode.n; i++) { const xb = mode.x[i] / 100; if (xb >= a && xb <= b) p += mode.wint[i] / W; } return { range: a === b ? `${a}x` : `${a}-${b}x`, oneIn: p ? Math.round(1 / p) : null }; });
  return { mode: name, cost: mode.cost, books: mode.n, nonZeroWeight: nz, rtp: +(rtp / mode.cost).toFixed(6), hitRate: +hit.toFixed(4), oneInHit: +(1 / hit).toFixed(2), stdDevPerCost: +(Math.sqrt(m2 - rtp * rtp) / mode.cost).toFixed(3), maxWinX: maxX / 100, maxWinOneIn: Math.round(1 / pMax), featureOneIn: fsP ? Math.round(1 / fsP) : null, bangerOneIn: ban ? Math.round(1 / ban) : null, rawRtpBeforeFit: +(mode.rawEv / mode.cost).toFixed(4), fitFactor: +(1 + mode.theta).toFixed(4), winRanges: hist };
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const nice = (v, step) => Math.round(v / step) * step;
  const COSTS = JSON.parse(process.env.COSTS || '{}');
  const index = { modes: [] }, allStats = [];
  const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
  for (const m of [...BASE_MODES, ...BUY_MODES.map(b => Object.assign({ buy: true }, b))].filter(m => !ONLY || ONLY.includes(m.name))) {
    const t0 = Date.now();
    const strata = m.buy ? strataBuy(m) : strataBase(m);
    const mode = await buildMode(m, strata, ev => m.name === 'base' ? 1 : (COSTS[m.name] || +nice(ev / TARGET_RTP, ev / TARGET_RTP > 10 ? 1 : 0.01).toFixed(2)));
    index.modes.push({ name: m.name, cost: mode.cost, events: `books_${m.name}.jsonl.zst`, weights: `lookUpTable_${m.name}_0.csv` });
    const st = stats(m.name, mode); allStats.push(st);
    console.log(JSON.stringify({ mode: m.name, cost: st.cost, rtp: st.rtp, raw: st.rawRtpBeforeFit, fit: st.fitFactor, hit: st.oneInHit, maxWin: st.maxWinX, maxOneIn: st.maxWinOneIn, featureOneIn: st.featureOneIn, bangerOneIn: st.bangerOneIn, secs: Math.round((Date.now() - t0) / 1000) }));
  }
  const tag = ONLY ? '_' + ONLY.join('_') : '';
  fs.writeFileSync(path.join(OUT, ONLY ? `index${tag}.part.json` : 'index.json'), JSON.stringify(index, null, 2));
  fs.writeFileSync(path.join(OUT, '..', `stats${tag}.json`), JSON.stringify({ target: TARGET_RTP, modes: allStats, config: { scale: C.scale, maxWin: C.maxWin, multCaps: [C.multCap, C.multCapFS, C.multCapSecret] } }, null, 2));
})();
