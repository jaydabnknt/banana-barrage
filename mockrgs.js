// Local stand-in for the Stake Engine RGS, for testing only: serves the frontend and answers
// /wallet/authenticate, /wallet/play, /wallet/end-round and /bet/replay from the real math files.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const PORT = +(process.argv[2] || 8787), MATH = 'build/math', FRONT = 'build/frontend';
const index = JSON.parse(fs.readFileSync(path.join(MATH, 'index.json')));
const modes = {};
fs.mkdirSync('tmp', { recursive: true });
// Books are large: decompress each mode to disk once and read single lines by offset.
function bookReader(file) {
  const raw = path.join('tmp', path.basename(file, '.zst'));
  if (!fs.existsSync(raw)) {
    const fd0 = fs.openSync(raw + '.part', 'w'); const z = zlib.zstdDecompressSync(fs.readFileSync(file), { maxOutputLength: 2 ** 32 - 1 }); fs.writeSync(fd0, z); fs.closeSync(fd0); fs.renameSync(raw + '.part', raw);
  }
  const fd = fs.openSync(raw, 'r'), size = fs.fstatSync(fd).size, offs = [0], buf = Buffer.alloc(1 << 24);
  for (let pos = 0; pos < size;) { const n = fs.readSync(fd, buf, 0, buf.length, pos); for (let i = 0; i < n; i++) if (buf[i] === 10) offs.push(pos + i + 1); pos += n; }
  return { length: offs.length - 1, get(i) { const len = offs[i + 1] - offs[i] - 1; const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, offs[i]); return b.toString(); } };
}
for (const m of index.modes) {
  const books = bookReader(path.join(MATH, m.events));
  const rows = fs.readFileSync(path.join(MATH, m.weights), 'utf8').trim().split('\n').map(l => l.split(',').map(Number));
  const cum = []; let t = 0; for (const r of rows) { t += r[1]; cum.push(t); }
  modes[m.name] = { cost: m.cost, books, cum, total: t };
  console.log('loaded', m.name, books.length);
}
let balance = 1000 * 1e6, active = null;
const levels = [100000, 200000, 400000, 600000, 800000, 1000000, 2000000, 5000000, 10000000, 20000000, 50000000, 100000000, 500000000, 1000000000];
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' }); res.end(JSON.stringify(obj)); };
const pick = m => { const r = Math.random() * m.total; let lo = 0, hi = m.cum.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (m.cum[mid] > r) hi = mid; else lo = mid + 1; } return JSON.parse(m.books.get(lo)); };
const FORCE = process.env.FORCE ? JSON.parse(process.env.FORCE) : null; // e.g. {"mode":"base","id":123}
http.createServer((req, res) => {
  if (req.method === 'OPTIONS') return send(res, 200, {});
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    const b = body ? JSON.parse(body) : {};
    const u = req.url.split('?')[0];
    if (u === '/wallet/authenticate') return send(res, 200, { balance: { amount: balance, currency: 'USD' }, config: { gameID: 'banana-barrage', minBet: 100000, maxBet: 1000000000, stepBet: 10000, defaultBetLevel: 1000000, betLevels: levels, betModes: {}, jurisdiction: { socialCasino: false, disabledAutoplay: false, disabledTurbo: false, minimumRoundDuration: 0 } }, round: active });
    if (u === '/wallet/play') {
      const m = modes[b.mode]; if (!m || !levels.includes(b.amount)) return send(res, 400, { error: 'ERR_VAL', message: 'bad mode or amount' });
      const cost = Math.round(b.amount * m.cost); if (cost > balance) return send(res, 400, { error: 'ERR_IPB', message: 'Insufficient balance' });
      if (active && active.active) return send(res, 400, { error: 'ERR_VAL', message: 'round still active' });
      balance -= cost;
      const book = FORCE && FORCE.mode === b.mode ? JSON.parse(m.books.get(FORCE.id - 1)) : pick(m);
      active = { betID: Date.now(), amount: b.amount, payout: Math.round(b.amount * book.payoutMultiplier / 100), payoutMultiplier: book.payoutMultiplier / 100, costMultiplier: m.cost, active: book.payoutMultiplier > 0, state: book.events, mode: b.mode, event: null, bookId: book.id };
      const out = { balance: { amount: balance, currency: 'USD' }, round: active };
      if (!active.active) active = null;
      return send(res, 200, out);
    }
    if (u === '/wallet/end-round') { if (active) { balance += active.payout; active = null; } return send(res, 200, { balance: { amount: balance, currency: 'USD' } }); }
    const rp = u.match(/^\/bet\/replay\/([^/]+)\/([^/]+)\/([^/]+)\/([^/]+)$/);
    if (rp) { const m = modes[rp[3]]; const book = m && (+rp[4] >= 1 && +rp[4] <= m.books.length ? JSON.parse(m.books.get(+rp[4] - 1)) : null); if (!book) return send(res, 404, { error: 'NOT_FOUND' }); return send(res, 200, { payoutMultiplier: book.payoutMultiplier / 100, costMultiplier: m.cost, state: book.events }); }
    // static frontend
    const f = path.join(FRONT, u === '/' ? 'index.html' : decodeURIComponent(u));
    if (!f.startsWith(FRONT) || !fs.existsSync(f)) { res.writeHead(404); return res.end('not found'); }
    const ext = path.extname(f); res.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf' }[ext] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
}).listen(PORT, () => console.log('mock RGS on', PORT));
