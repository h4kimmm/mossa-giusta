// ============ Spiegazioni delle mosse in parole semplici ============
// Euristiche sopra chess.js e le linee di Stockfish: materiale, pezzi in presa, forchette, matti, sviluppo, sicurezza del re.
const XP = (() => {
  const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const DEF = { p: 'il pedone', n: 'il cavallo', b: "l'alfiere", r: 'la torre', q: 'la donna', k: 'il re' };
  const IND = { p: 'un pedone', n: 'un cavallo', b: 'un alfiere', r: 'una torre', q: 'la donna', k: 'il re' };
  const SU = { p: 'sul pedone', n: 'sul cavallo', b: "sull'alfiere", r: 'sulla torre', q: 'sulla donna', k: 'sul re' };
  const NM = { p: 'pedone', n: 'cavallo', b: 'alfiere', r: 'torre', q: 'donna', k: 're' };
  const sqi = s => [s.charCodeAt(0) - 97, +s[1] - 1];
  const sqn = (f, r) => 'abcdefgh'[f] + (r + 1);
  const on = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
  const it = s => (typeof itSan === 'function' ? itSan(s) : s);

  // case attaccate dal pezzo in sq (compresa la prima casa occupata su ogni linea)
  function attacksFrom(c, sq) {
    const p = c.get(sq); if (!p) return [];
    const [f, r] = sqi(sq); const out = [];
    const ray = (df, dr, slide) => { let x = f + df, y = r + dr; while (on(x, y)) { const s = sqn(x, y); out.push(s); if (!slide || c.get(s)) break; x += df; y += dr; } };
    if (p.type === 'p') { const d = p.color === 'w' ? 1 : -1; [[-1, d], [1, d]].forEach(([a, b]) => on(f + a, r + b) && out.push(sqn(f + a, r + b))); }
    if (p.type === 'n') [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([a, b]) => ray(a, b, false));
    if (p.type === 'k') [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => ray(a, b, false));
    if (p.type === 'b' || p.type === 'q') [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => ray(a, b, true));
    if (p.type === 'r' || p.type === 'q') [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => ray(a, b, true));
    return out;
  }
  function squares(c) { const out = []; for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const s = sqn(f, r); const p = c.get(s); if (p) out.push([s, p]); } return out; }
  function attackers(c, sq, color) { return squares(c).filter(([s, p]) => p.color === color && attacksFrom(c, s).includes(sq)).map(([s, p]) => ({ sq: s, p })); }
  function material(c, col) { return squares(c).reduce((a, [, p]) => a + (p.color === col ? VAL[p.type] : -VAL[p.type]), 0); }
  // un pezzo è "in presa" se attaccato e non difeso, oppure attaccato da un pezzo di valore minore
  function hanging(c, sq) {
    const p = c.get(sq); if (!p || p.type === 'k') return false;
    const opp = p.color === 'w' ? 'b' : 'w'; const att = attackers(c, sq, opp); if (!att.length) return false;
    const def = attackers(c, sq, p.color);
    return !def.length || att.some(a => VAL[a.p.type] < VAL[p.type]);
  }
  function play(fen, ucis) {
    const c = new Chess(fen); const ms = [];
    for (const u of ucis) { if (!u) break; const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); if (!m) break; ms.push(m); }
    return { c, ms };
  }
  // materiale alla fine della linea, fermandosi in un momento "tranquillo" (la mossa dopo non è una cattura)
  function lineMat(fen, ucis, col, max = 8) {
    const c = new Chess(fen); const base = material(c, col); let best = base, ms = [], lost = [], won = [];
    const seq = ucis.slice(0, max); let lastQuiet = { v: base, lost: [], won: [], n: 0 };
    for (let i = 0; i < seq.length; i++) {
      const u = seq[i]; const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); if (!m) break; ms.push(m);
      if (m.captured) (m.color === col ? won : lost).push(m.captured);
      if (m.promotion) (m.color === col ? won : lost).push('promo');
      const next = seq[i + 1]; const nm = next && new Chess(c.fen()).move({ from: next.slice(0, 2), to: next.slice(2, 4), promotion: next[4] || 'q' });
      if (!nm || !nm.captured) lastQuiet = { v: material(c, col), lost: lost.slice(), won: won.slice(), n: i + 1 };
    }
    return { delta: lastQuiet.v - base, lost: lastQuiet.lost, won: lastQuiet.won, ms, n: lastQuiet.n };
  }
  // pezzi che il pezzo appena mosso attacca insieme (forchetta)
  function fork(c, sq) {
    const p = c.get(sq); if (!p) return null;
    const opp = p.color === 'w' ? 'b' : 'w';
    const t = attacksFrom(c, sq).map(s => [s, c.get(s)]).filter(([s, q]) => q && q.color === opp && (q.type === 'k' || (VAL[q.type] > VAL[p.type]) || (VAL[q.type] >= 3 && !attackers(c, s, opp).length)));
    if (t.length < 2) return null;
    if (hanging(c, sq) && !t.some(([, q]) => q.type === 'k')) return null;
    return t;
  }
  function netText(list) {
    const cnt = {}; list.forEach(t => { if (t !== 'promo') cnt[t] = (cnt[t] || 0) + 1; });
    const order = ['q', 'r', 'b', 'n', 'p'];
    const parts = order.filter(t => cnt[t]).map(t => cnt[t] === 1 ? IND[t] : cnt[t] + ' ' + { p: 'pedoni', n: 'cavalli', b: 'alfieri', r: 'torri', q: 'donne' }[t]);
    return parts.length ? parts.join(' e ') : 'materiale';
  }
  // cosa perde / guadagna in pezzi netti (dopo le compensazioni)
  function netLoss(lost, won) {
    const L = lost.filter(x => x !== 'promo').slice(), W = won.filter(x => x !== 'promo').slice();
    for (let i = L.length - 1; i >= 0; i--) { const j = W.findIndex(w => VAL[w] === VAL[L[i]]); if (j >= 0) { W.splice(j, 1); L.splice(i, 1); } }
    return { L, W };
  }
  const isMate = l => l && l.mate != null && Math.abs(l.mate) >= 1;
  const mateFor = (l, col) => l && l.mate != null && (col === 'w' ? l.mate > 0 : l.mate < 0) ? Math.round(Math.abs(l.mate)) : 0;

  // caratteristiche di una mossa, in parole
  function describe(fen, uci, opts = {}) {
    const c = new Chess(fen); const col = c.turn(); const opp = col === 'w' ? 'b' : 'w';
    const fullmove = +fen.split(' ')[5];
    const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }); if (!m) return [];
    const out = [];
    if (c.in_checkmate()) return ['dà scacco matto'];
    if (m.flags.includes('k') || m.flags.includes('q')) out.push('arrocca e mette al sicuro il re');
    if (m.promotion) out.push('promuove il pedone a ' + NM[m.promotion]);
    if (m.captured) {
      const before = new Chess(fen); const def = attackers(before, m.to, opp).length;
      if (!def) out.push('cattura ' + DEF[m.captured] + ' indifeso');
      else if (VAL[m.captured] > VAL[m.piece]) out.push('cattura ' + DEF[m.captured] + ' con un pezzo di valore minore');
      else out.push('cattura ' + DEF[m.captured]);
    }
    if (c.in_check()) out.push('dà scacco');
    const fk = fork(c, m.to);
    if (fk) out.push('fa una forchetta ' + fk.map(([s, q]) => SU[q.type] + ' in ' + s).join(' e '));
    else if (!m.captured) {
      // minaccia: attacca un pezzo che non è difeso o vale di più
      const th = attacksFrom(c, m.to).map(s => [s, c.get(s)]).filter(([s, q]) => q && q.color === opp && q.type !== 'k' && (VAL[q.type] > VAL[m.piece] || !attackers(c, s, opp).length));
      if (th.length && !hanging(c, m.to)) out.push('attacca ' + DEF[th[0][1].type] + ' in ' + th[0][0]);
    }
    const homeRank = col === 'w' ? '1' : '8';
    if ((m.piece === 'n' || m.piece === 'b') && m.from[1] === homeRank && fullmove <= 15 && !m.captured) out.push('sviluppa ' + DEF[m.piece]);
    if (m.piece === 'p' && ['d', 'e'].includes(m.to[0]) && ['4', '5'].includes(m.to[1]) && fullmove <= 12 && !m.captured) out.push('occupa il centro');
    if (m.piece === 'p' && !m.promotion) {
      const [f, r] = sqi(m.to); let passed = true; const d = col === 'w' ? 1 : -1;
      for (let y = r + d; y >= 0 && y < 8; y += d) for (let x = f - 1; x <= f + 1; x++) if (on(x, y)) { const q = c.get(sqn(x, y)); if (q && q.type === 'p' && q.color === opp) passed = false; }
      if (passed && (col === 'w' ? r >= 4 : r <= 3)) out.push('spinge un pedone passato');
    }
    if (m.piece === 'r' && !m.captured) {
      const f = m.to[0]; let open = true; for (let y = 1; y <= 8; y++) { const q = c.get(f + y); if (q && q.type === 'p' && q.color === col) open = false; }
      if (open) out.push('mette la torre su una colonna aperta');
    }
    if (!out.length && m.piece === 'k' && fullmove > 30) out.push('attiva il re nel finale');
    if (!out.length && opts.fallback) {
      const before = new Chess(fen); const was = hanging(before, m.from);
      if (was && !hanging(c, m.to)) out.push('mette in salvo ' + DEF[m.piece] + ' che era attaccato');
      else out.push(m.piece === 'p' ? 'migliora la struttura dei pedoni' : 'migliora la posizione ' + ({ n: 'del cavallo', b: "dell'alfiere", r: 'della torre', q: 'della donna', k: 'del re' }[m.piece]));
    }
    return out;
  }
  const joinIt = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
  const san = (fen, u) => { const c = new Chess(fen); const m = u && c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); return m ? it(m.san) : '?'; };
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;

  // difetti tipici della mossa giocata (posizionali)
  function flaws(fen, uci) {
    const c = new Chess(fen); const col = c.turn(); const fullmove = +fen.split(' ')[5];
    const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }); if (!m) return [];
    const out = [];
    const castle = fen.split(' ')[2];
    if (m.piece === 'k' && !m.flags.includes('k') && !m.flags.includes('q') && fullmove <= 20 && (col === 'w' ? /[KQ]/ : /[kq]/).test(castle)) out.push('muovi il re e perdi il diritto di arroccare');
    if (m.piece === 'q' && fullmove <= 6 && !m.captured) out.push('la donna esce troppo presto e può diventare un bersaglio');
    if (m.piece === 'p' && fullmove <= 25) {
      const k = squares(new Chess(fen)).find(([, p]) => p.type === 'k' && p.color === col);
      if (k && (k[0][0] === 'g' || k[0][0] === 'h' || k[0][0] === 'b' || k[0][0] === 'a' || k[0][0] === 'c') && Math.abs(m.from.charCodeAt(0) - k[0].charCodeAt(0)) <= 1 && !m.captured) out.push('indebolisci i pedoni davanti al tuo re');
      else if (['a', 'h'].includes(m.from[0]) && fullmove <= 10) out.push('spingi un pedone laterale invece di sviluppare i pezzi');
    }
    return out;
  }

  // Spiegazione completa di una mossa giocata in partita.
  // ctx: { bestPv: pv dalla posizione prima, replyPv: pv dalla posizione dopo, evB / evA: valutazioni (punto di vista del Bianco), cls }
  function move(fen, uci, ctx = {}) {
    const c0 = new Chess(fen); const col = c0.turn(); const opp = col === 'w' ? 'b' : 'w';
    const { c: c1, ms } = play(fen, [uci]); const m = ms[0]; if (!m) return { text: '', cat: '' };
    const best = (ctx.bestPv || [])[0]; const good = ['book', 'best', 'excellent', 'good'].includes(ctx.cls) || best === uci;
    const reply = ctx.replyPv || [];
    if (c1.in_checkmate()) return { text: 'Scacco matto! La partita è finita.', cat: 'mate' };
    if (ctx.cls === 'book') {
      const d = describe(fen, uci); return { text: 'Mossa di teoria' + (d.length ? ': ' + joinIt(d) + '.' : ', giocata spesso dai maestri in questa posizione.'), cat: 'book' };
    }
    const mB = mateFor(ctx.evB, col), mA = mateFor(ctx.evA, col), oA = mateFor(ctx.evA, opp), oB = mateFor(ctx.evB, opp);
    if (good) {
      const d = describe(fen, uci, { fallback: true });
      let t = (best === uci ? 'La mossa migliore' : 'Buona mossa') + ': ' + joinIt(d) + '.';
      if (mA) t += ` Adesso hai un matto in ${mA}.`;
      else { const g = lineMat(c1.fen(), reply, col, 7); const nl = netLoss(g.lost, g.won); if (g.delta >= 2 && nl.W.length) t += ` Nelle mosse seguenti vinci ${netText(nl.W)}.`; }
      return { text: t, cat: 'good' };
    }
    const S = []; let cat = 'pos';
    const bSan = best ? san(fen, best) : null;
    // 1. matti
    if (oA && !oB) { S.push(`Questa mossa permette all'avversario di dare scacco matto in ${oA}${reply[0] ? ', a cominciare da ' + san(c1.fen(), reply[0]) : ''}.`); cat = 'allowmate'; }
    if (mB && !mA) { S.push(`Avevi uno scacco matto in ${mB}${bSan ? ' che iniziava con ' + bSan : ''}.`); if (cat === 'pos') cat = 'missmate'; }
    // 2. materiale perso dopo la risposta dell'avversario
    if (cat !== 'allowmate' && reply.length) {
      const all = [uci, ...reply];
      const g = lineMat(fen, all, col, 8); const nl = netLoss(g.lost, g.won);
      const before = lineMat(fen, (ctx.bestPv || []), col, 8);
      if (g.delta <= -1 && g.delta < before.delta - 0.5) {
        const r0 = reply[0]; const { c: c2, ms: ms2 } = play(c1.fen(), [r0]); const rm = ms2[0];
        const what = nl.L.length ? netText(nl.L) : 'materiale';
        if (rm && rm.captured && rm.to === m.to && (hanging(c1, m.to))) {
          const att = attackers(c1, m.to, opp); const low = att.find(a => VAL[a.p.type] < VAL[m.piece]);
          S.push(cap(DEF[m.piece]) + ' in ' + m.to + (low ? ' può essere catturato da ' + IND[low.p.type] : ' resta senza difesa') + `: l'avversario risponde ${it(rm.san)} e perdi ${what}.`);
          cat = 'hang';
        } else if (rm && fork(c2, rm.to)) {
          const fk = fork(c2, rm.to);
          S.push(`Dopo ${it(rm.san)} l'avversario fa una forchetta ${fk.map(([s, q]) => SU[q.type] + ' in ' + s).join(' e ')} e perdi ${what}.`);
          cat = 'tactic';
        } else if (rm && rm.captured) {
          const tgt = c1.get(rm.to);
          const wasAttacked = tgt && attackers(c0, rm.to, opp).length > 0 && hanging(c0, rm.to);
          if (wasAttacked) S.push(`${cap(DEF[rm.captured])} in ${rm.to} era già attaccato e non l'hai protetto: dopo ${it(rm.san)} perdi ${what}.`);
          else S.push(`La tua mossa lascia ${DEF[rm.captured]} in ${rm.to} senza difesa: dopo ${it(rm.san)} perdi ${what}.`);
          cat = 'hang';
        } else {
          const line = g.ms.slice(1, 1 + Math.max(2, g.n)).map(x => it(x.san)).join(' ');
          S.push(`L'avversario ha una tattica: ${line}, e perdi ${what}.`);
          cat = 'tactic';
        }
      }
    }
    // 3. cosa offriva la mossa migliore
    if (best && cat !== 'missmate') {
      const g = lineMat(fen, ctx.bestPv, col, 8); const nl = netLoss(g.lost, g.won);
      const d = describe(fen, best);
      if (g.delta >= 2 && nl.W.length && cat === 'pos') {
        S.push(`Con ${bSan} potevi vincere ${netText(nl.W)}${d.length ? ' (' + d[0] + ')' : ''}.`); cat = 'misstactic';
      } else if (d.length) S.push(`Era meglio ${bSan}, che ${joinIt(d.slice(0, 2))}.`);
      else S.push(`Era meglio ${bSan}.`);
    }
    if (cat === 'pos') {
      const f = flaws(fen, uci);
      if (f.length) S.unshift('Con questa mossa ' + f[0] + '.');
      else if (ctx.evB && ctx.evA) { const wb = words(ctx.evB, col), wa = words(ctx.evA, col); S.unshift(wb === wa ? `Non perdi materiale, ma la valutazione scende da ${pawns(ctx.evB, col)} a ${pawns(ctx.evA, col)}.` : `Non perdi materiale subito, ma la posizione peggiora: prima ${wb}, dopo ${wa}.`); }
    }
    return { text: S.join(' '), cat };
  }

  const pawns = (l, col) => { if (l.mate != null) return 'matto'; const v = (col === 'w' ? 1 : -1) * l.cp / 100; return (v > 0 ? '+' : '') + v.toFixed(1); };
  // valutazione in parole, dal punto di vista di col
  function words(l, col) {
    if (!l) return '';
    if (l.mate != null) { const n = Math.round(Math.abs(l.mate)); const mine = (l.mate > 0) === (col === 'w'); return mine ? (n ? `hai un matto in ${n}` : 'hai dato matto') : (n ? `subisci un matto in ${n}` : 'hai subito matto'); }
    const v = (col === 'w' ? 1 : -1) * l.cp; const a = Math.abs(v);
    if (a < 35) return 'posizione pari';
    const who = v > 0 ? 'sei' : "l'avversario è";
    if (a < 100) return who + ' leggermente meglio';
    if (a < 250) return who + ' in chiaro vantaggio';
    return who + ' in vantaggio decisivo';
  }
  // idea della mossa consigliata dal motore (per analisi dal vivo e suggerimenti)
  function idea(fen, pv) {
    if (!pv || !pv[0]) return '';
    const col = fen.split(' ')[1]; const d = describe(fen, pv[0], { fallback: true });
    const g = lineMat(fen, pv, col, 8); const nl = netLoss(g.lost, g.won);
    let t = san(fen, pv[0]) + ' ' + joinIt(d.slice(0, 2));
    if (g.delta >= 2 && nl.W.length) t += ` e alla fine della linea vince ${netText(nl.W)}`;
    else if (g.delta <= -2 && nl.L.length) t += `: sacrifica ${netText(nl.L)} per l'iniziativa`;
    return t + '.';
  }
  const CAT = { hang: 'Pezzi lasciati in presa', tactic: 'Tattiche dell\'avversario non viste', allowmate: 'Matti subiti non visti', missmate: 'Matti non sfruttati', misstactic: 'Occasioni tattiche mancate', pos: 'Errori di posizione', good: 'Buone mosse', book: 'Teoria', mate: 'Matto' };
  return { move, idea, describe, words, attacksFrom, attackers, hanging, material, CAT, DEF, NM, san };
})();
