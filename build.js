// Assembles the upload-ready package: build/math (Engine math files) and build/frontend (static game).
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const VERSION = '1.5.0';
const ORDER = ['base', 'feature', 'cannon', 'jaynanas', 'barrage'];
const M = 'build/math', F = 'build/frontend';

// --- merge index + stats from the generator runs ---
const parts = fs.readdirSync(M).filter(f => f.endsWith('.part.json'));
const byName = new Map();
if (fs.existsSync(path.join(M, 'index.json'))) for (const m of JSON.parse(fs.readFileSync(path.join(M, 'index.json'))).modes) byName.set(m.name, m);
for (const p of parts) { for (const m of JSON.parse(fs.readFileSync(path.join(M, p))).modes) byName.set(m.name, m); fs.unlinkSync(path.join(M, p)); }
let modes = [...byName.values()];
modes.sort((a, b) => ORDER.indexOf(a.name) - ORDER.indexOf(b.name));
fs.writeFileSync(path.join(M, 'index.json'), JSON.stringify({ modes }, null, 2) + '\n');
const sBy = new Map();
if (fs.existsSync('build/stats.json')) for (const m of JSON.parse(fs.readFileSync('build/stats.json')).modes) sBy.set(m.mode, m);
for (const f of fs.readdirSync('build').filter(f => /^stats.*\.json$/.test(f) && f !== 'stats.json')) { for (const m of JSON.parse(fs.readFileSync(path.join('build', f))).modes) sBy.set(m.mode, m); fs.unlinkSync(path.join('build', f)); }
let stats = [...sBy.values()];
stats.sort((a, b) => ORDER.indexOf(a.mode) - ORDER.indexOf(b.mode));
fs.writeFileSync('build/stats.json', JSON.stringify({ target: 0.96, modes: stats }, null, 2) + '\n');
const S = Object.fromEntries(stats.map(s => [s.mode, s]));

// --- frontend ---
fs.rmSync(F, { recursive: true, force: true }); fs.mkdirSync(path.join(F, 'fonts'), { recursive: true });
const cfg = {
  version: VERSION,
  modes: Object.fromEntries(modes.map(m => [m.name, { cost: m.cost, rtp: S[m.name].rtp, maxWin: S[m.name].maxWinX }])),
  featureBoost: +(S.base.featureOneIn / S.feature.featureOneIn).toFixed(1),
  bangerBoost: +(S.base.bangerOneIn / S.feature.bangerOneIn).toFixed(1),
};
// soundtrack: three pre-rendered loops (see audio/synth.py)
fs.mkdirSync(path.join(F, 'audio'), { recursive: true });
const loops = JSON.parse(fs.readFileSync('audio/out/music.json', 'utf8'));
const music = {};
// base game: "Under the Canopy" (supplied track), intro once, then a seamless loop with a baked crossfade
loops.base = { file: 'music_canopy.mp3', loopStart: 30.538095, loopEnd: 136.452063 };
for (const k of Object.keys(loops)) { const file = loops[k].file || `music_${k}.mp3`; fs.copyFileSync(`audio/out/${file}`, path.join(F, `audio/${file}`)); music[k] = { url: `audio/${file}`, loopStart: loops[k].loopStart, loopEnd: loops[k].loopEnd }; }
fs.writeFileSync(path.join(F, 'config.js'), `// Generated from the math package. Do not edit by hand.\nwindow.BB_CONFIG = ${JSON.stringify(cfg, null, 2)};\nwindow.BB_MUSIC = ${JSON.stringify(music, null, 2)};\n`);
const art = fs.readFileSync('frontend/art.part.js', 'utf8');
const src = fs.readFileSync('frontend/game.src.js', 'utf8').replace('/*ART*/', () => art);
fs.writeFileSync(path.join(F, 'game.js'), src);
for (const f of ['index.html', 'style.css', 'renderer.js', 'scene.js']) fs.copyFileSync(path.join('frontend', f), path.join(F, f));
fs.copyFileSync('engine.js', path.join(F, 'engine.js'));
fs.copyFileSync('book.js', path.join(F, 'book.js'));
fs.copyFileSync('frontend/renderer.js', path.join(F, 'renderer.js'));
// fonts: latin subsets of the two OFL faces, shipped with their licences
const sub = (src, out) => execSync(`python3 -m fontTools.subset "${src}" --output-file="${out}" --unicodes="U+0020-007E,U+00A0-00FF,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026,U+20AC,U+20B9,U+20A9,U+20B1,U+20BA,U+20BD,U+20AB,U+00D7,U+2212,U+221E,U+00BB,U+00A9,U+2122,U+0142" --layout-features='*' 2>&1`);
sub('fonts/LilitaOne-Regular.ttf', path.join(F, 'fonts/LilitaOne-Regular.ttf'));
sub('fonts/Baloo2[wght].ttf', path.join(F, 'fonts/Baloo2-wght.ttf'));
fs.copyFileSync('fonts/OFL-LilitaOne.txt', path.join(F, 'fonts/OFL-LilitaOne.txt'));
fs.copyFileSync('fonts/OFL-Baloo2.txt', path.join(F, 'fonts/OFL-Baloo2.txt'));
console.log(JSON.stringify(cfg));
for (const f of fs.readdirSync(F)) { const st = fs.statSync(path.join(F, f)); if (st.isFile()) console.log(f, st.size); }
