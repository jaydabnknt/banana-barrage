// Banana Barrage — book builder: turns an engine round into compact Engine book events.
// Format v2 (compact). Symbols are single characters: A B C D = H1..H4 (premiums),
// e f g h i = L1..L5, W = Wild Peel, S = Scatter. A board is 5 strings (one per reel, top to bottom).
// Positions are cell numbers: reel * 4 + row. Money values are hundredths of the base bet.
//   reveal      {t, g: 'base'|'free'|'banger', b: board, m: multiplier}
//   wildCannon  {t, p: cells, b: board after}      bonusCannon {t, p, b}
//   bangerLanded{t, n: scatters}
//   win         {t, m, w: [[symbol, reels, ways, win]], p: winning cells, x: cell that becomes Wild, tw: round total so far}
//   tumble      {t, n: new symbols per reel (dropped in from the top), x, m: multiplier after the tumble}
//   spinEnd     {t, n: scatters on board, sw: spin win, tw}
//   fsTrigger   {t, f: 'jaynanas'|'barrage'|'banger', s: spins, m: start multiplier}
//   fsStart     {t, s: spins left after this one, m}   fsRetrigger {t, a: added, s: spins left}
//   bangerGuarantee {t, fw, tw}   fsEnd {t, f, fw: feature win, tw}   maxWin {t, tw}   finalWin {t, a: payout}
(function (root) {
  function make(E) {
    const C = E.CFG, ROWS = E.ROWS;
    const CODE = 'ABCDefghiWS';
    const B = g => g.map(col => col.map(s => CODE[s]).join(''));
    const h = x => Math.round(x * 100);
    function toBook(round, featureName) {
      const ev = []; const push = e => ev.push(e);
      let cum = 0; const tot = () => h(Math.min(cum, C.maxWin));
      const capFor = gt => gt === 'banger' ? C.multCapSecret : gt === 'free' ? C.multCapFS : C.multCap;

      function spinEvents(res, g, startMult) {
        const cap = capFor(g);
        push({ t: 'reveal', g, b: B(res.preCannon), m: startMult });
        if (res.wildCannon) {
          const gr = res.preCannon.map(c => c.slice()); res.wildCannon.forEach(p => { gr[Math.floor(p / ROWS)][p % ROWS] = E.W; });
          push({ t: 'wildCannon', p: res.wildCannon, b: B(gr) });
        }
        if (res.bonusCannon) push({ t: 'bonusCannon', p: res.bonusCannon, b: B(res.initial) });
        if (g === 'base' && !res.bonusCannon && res.initialScatters >= C.secretTrigger && featureName === 'banger') push({ t: 'bangerLanded', n: res.initialScatters });
        for (const st of res.steps) {
          cum += st.stepWin;
          push({ t: 'win', m: st.mult, w: st.wins.map(w => [CODE[w.sym], w.len, w.ways, h(w.amount * st.mult)]), p: st.hit, x: st.wildPos, tw: tot() });
          push({ t: 'tumble', n: st.next.map((col, r) => col.slice(0, st.dropped[r]).map(s => CODE[s]).join('')), x: st.wildPos, m: Math.min(st.mult * 2, cap) });
        }
        push({ t: 'spinEnd', n: res.scatters, sw: h(res.win), tw: tot() });
      }

      spinEvents(round.base, 'base', 1);
      const f = round.feature;
      if (f) {
        const g = f.type === 'secret' ? 'banger' : 'free';
        push({ t: 'fsTrigger', f: featureName, s: f.award, m: f.startMult });
        let left = f.award, featureWin = 0, mult = f.startMult;
        f.spins.forEach(sp => {
          left--;
          push({ t: 'fsStart', s: left, m: mult });
          spinEvents(sp.res, g, mult);
          featureWin += sp.res.win; mult = sp.res.endMult;
          if (sp.added) { left += sp.added; push({ t: 'fsRetrigger', a: sp.added, s: left }); }
        });
        if (round.topUp > 0) { cum += round.topUp; featureWin += round.topUp; push({ t: 'bangerGuarantee', fw: h(C.secretMin), tw: tot() }); }
        push({ t: 'fsEnd', f: featureName, fw: h(Math.min(featureWin, C.maxWin)), tw: tot() });
      }
      const payout = h(round.win);
      if (round.rawWin >= C.maxWin) push({ t: 'maxWin', tw: payout });
      push({ t: 'finalWin', a: payout });
      return { events: ev, payoutMultiplier: payout };
    }

    function featureNameOf(round, mode) {
      if (!round.feature) return null;
      if (round.feature.type === 'secret') return 'banger';
      return mode === 'super' ? 'barrage' : 'jaynanas';
    }
    return { toBook, featureNameOf, CODE };
  }
  if (typeof module !== 'undefined') module.exports = make; else root.BananaBooks = make(root.BananaEngine);
})(this);
