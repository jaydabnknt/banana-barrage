// Checks a math folder against the Stake Engine upload format and replays every book's events
// the way the frontend does, to catch inconsistent boards or totals.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const readline = require('readline');
const DIR = process.argv[2] || 'build/math';
const ROWS = 4, REELS = 5, SYMS = new Set(['H1', 'H2', 'H3', 'H4', 'L1', 'L2', 'L3', 'L4', 'L5', 'W', 'S']);
const fail = [];
const err = (m, s) => { if (fail.length < 30) fail.push(`${m}: ${s}`); };

(async () => {
  const index = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json')));
  if (!Array.isArray(index.modes) || !index.modes.length) throw new Error('index.json has no modes');
  for (const m of index.modes) {
    for (const k of ['name', 'cost', 'events', 'weights']) if (m[k] === undefined) err(m.name, `index missing ${k}`);
    if (typeof m.cost !== 'number') err(m.name, 'cost is not a number');
    const lut = fs.readFileSync(path.join(DIR, m.weights), 'utf8').trim().split('\n').map(l => l.split(','));
    const W = new Map(); let sumW = 0n, sumWX = 0n;
    lut.forEach((r, i) => {
      if (r.length !== 3 || !r.every(v => /^\d+$/.test(v))) err(m.name, `csv row ${i + 1} not 3 uint values`);
      const id = +r[0], w = BigInt(r[1]), x = BigInt(r[2]);
      if (id !== i + 1) err(m.name, `csv id ${id} at row ${i + 1}`);
      if (w > 18446744073709551615n) err(m.name, 'weight exceeds uint64');
      W.set(id, x); sumW += w; sumWX += w * x;
    });
    let n = 0, maxX = 0, bad = 0, maxLine = 0, rawBytes = 0;
    const rl = readline.createInterface({ input: fs.createReadStream(path.join(DIR, m.events)).pipe(zlib.createZstdDecompress()), crlfDelay: Infinity });
    for await (const line of rl) {
      if (!line) continue; n++; rawBytes += line.length + 1;
      const b = JSON.parse(line);
      if (typeof b.id !== 'number' || !Array.isArray(b.events) || !Number.isInteger(b.payoutMultiplier)) { err(m.name, `book ${n} missing id/events/payoutMultiplier`); continue; }
      if (b.id !== n) err(m.name, `book id ${b.id} at line ${n}`);
      if (W.get(b.id) !== BigInt(b.payoutMultiplier)) err(m.name, `book ${b.id} payout ${b.payoutMultiplier} != csv ${W.get(b.id)}`);
      if (b.payoutMultiplier > maxX) maxX = b.payoutMultiplier;
      // replay events like the frontend (format v2)
      let board = null, hit = null, lastTotal = 0;
      const CODES = new Set('ABCDefghiWS');
      const okBoard = bb => Array.isArray(bb) && bb.length === REELS && bb.every(c => typeof c === 'string' && c.length === ROWS && [...c].every(ch => CODES.has(ch)));
      for (const e of b.events) {
        if (e.t === 'reveal' || e.t === 'wildCannon' || e.t === 'bonusCannon') {
          if (!okBoard(e.b)) { err(m.name, `book ${b.id} bad board`); bad++; } board = e.b.map(c => [...c]);
        } else if (e.t === 'win') {
          hit = e.p;
          for (const p of e.p) if (board[Math.floor(p / ROWS)][p % ROWS] === 'S') { err(m.name, `book ${b.id} scatter in win`); bad++; }
          if (!e.p.includes(e.x)) { err(m.name, `book ${b.id} wild not on a winning cell`); bad++; }
          if (e.tw < lastTotal) { err(m.name, `book ${b.id} total went down`); bad++; }
          // every win shown must be a real amount (at least 0.01x) and the wins shown must add up to the running total
          let sum = 0; for (const w of e.w) { if (!Number.isInteger(w[3]) || w[3] < 1) { err(m.name, `book ${b.id} shows a win of ${w[3] / 100}x`); bad++; } sum += w[3]; }
          if (e.tw !== Math.min(lastTotal + sum, 1000000)) { err(m.name, `book ${b.id} wins shown (${lastTotal}+${sum}) != total ${e.tw}`); bad++; }
          lastTotal = e.tw;
        } else if (e.t === 'tumble') {
          const next = [];
          for (let r = 0; r < REELS; r++) {
            const kept = []; for (let y = 0; y < ROWS; y++) { const p = r * ROWS + y; if (p === e.x) kept.push('W'); else if (!hit.includes(p)) kept.push(board[r][y]); }
            const col = [...e.n[r]].concat(kept); if (col.length !== ROWS) { err(m.name, `book ${b.id} reel ${r} has ${col.length} after tumble`); bad++; }
            next.push(col);
          }
          board = next;
        } else if (e.t === 'bangerGuarantee') { lastTotal = e.tw;
        } else if (e.t === 'finalWin') {
          if (e.a !== lastTotal) { err(m.name, `book ${b.id} payout ${e.a} != wins shown ${lastTotal}`); bad++; }
          if (e.a !== b.payoutMultiplier) { err(m.name, `book ${b.id} finalWin ${e.a} != payout ${b.payoutMultiplier}`); bad++; }
        }
      }
      if (line.length > maxLine) maxLine = line.length;
      if (!b.events.length || b.events[b.events.length - 1].t !== 'finalWin') { err(m.name, `book ${b.id} does not end with finalWin`); bad++; }
    }
    if (n !== lut.length) err(m.name, `books ${n} vs csv rows ${lut.length}`);
    const rtp = Number(sumWX * 1000000n / sumW) / 1e6 / 100 / m.cost;
    console.log(`${m.name.padEnd(9)} books ${String(n).padStart(7)}  cost ${String(m.cost).padStart(6)}  RTP ${(rtp * 100).toFixed(3)}%  max ${maxX / 100}x  event errors ${bad}  zst ${(fs.statSync(path.join(DIR, m.events)).size / 1e6).toFixed(1)}MB  unpacked ${(rawBytes / 1e6).toFixed(0)}MB  longest line ${maxLine}`);
  }
  console.log(fail.length ? 'FAIL\n' + fail.join('\n') : 'OK — all files match the Stake Engine format and every book replays cleanly');
  process.exit(fail.length ? 1 : 0);
})();
