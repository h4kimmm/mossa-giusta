// ============ Allenamento: puzzle, errori, visione ============
S.pz = Object.assign({ r: 1200, n: 0, hist: [], seen: {}, daily: {}, rush: {}, theme: 'all' }, S.pz || {});
S.vis = Object.assign({ best: {}, line: 0 }, S.vis || {});
S.scanned = S.scanned || {};
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uciOf = m => m.from + m.to + (m.promotion || '');
const fmtTime = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function dayKey(d) { return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

// temi dei puzzle (dal database di lichess) in italiano
const THEMES = {
  mate: 'Matto', mateIn1: 'Matto in 1', mateIn2: 'Matto in 2', mateIn3: 'Matto in 3', mateIn4: 'Matto in 4', mateIn5: 'Matto in 5 o più',
  fork: 'Forchetta', pin: 'Inchiodatura', skewer: 'Infilata', discoveredAttack: 'Attacco di scoperta', doubleCheck: 'Scacco doppio',
  sacrifice: 'Sacrificio', hangingPiece: 'Pezzo in presa', trappedPiece: 'Pezzo intrappolato', deflection: 'Deviazione', attraction: 'Attrazione',
  interference: 'Interferenza', clearance: 'Sgombero', xRayAttack: 'Attacco ai raggi X', zugzwang: 'Zugzwang', quietMove: 'Mossa tranquilla',
  intermezzo: 'Mossa intermedia', advancedPawn: 'Pedone avanzato', promotion: 'Promozione', underPromotion: 'Sottopromozione',
  capturingDefender: 'Eliminazione del difensore', backRankMate: 'Matto sulla traversa', smotheredMate: 'Matto affogato',
  anastasiaMate: 'Matto di Anastasia', arabianMate: 'Matto arabo', hookMate: 'Matto a uncino', bodenMate: 'Matto di Boden',
  doubleBishopMate: 'Matto dei due alfieri', dovetailMate: 'Matto a coda di rondine', exposedKing: 'Re esposto',
  kingsideAttack: "Attacco all'arrocco", queensideAttack: 'Attacco sul lato di donna', defensiveMove: 'Mossa difensiva',
  endgame: 'Finale', middlegame: 'Mediogioco', opening: 'Apertura', rookEndgame: 'Finale di torri', pawnEndgame: 'Finale di pedoni',
  bishopEndgame: "Finale d'alfieri", knightEndgame: 'Finale di cavalli', queenEndgame: 'Finale di donne', queenRookEndgame: 'Finale di donna e torre',
  enPassant: 'En passant', castling: 'Arrocco', attackingF2F7: 'Attacco su f2/f7', crushing: 'Vantaggio decisivo', advantage: 'Vantaggio', equality: 'Salvare la partita',
  oneMove: 'Una mossa', short: 'Breve', long: 'Lungo', veryLong: 'Molto lungo'
};
const THEME_TIP = {
  fork: 'Forchetta: un solo pezzo attacca due bersagli insieme e l\'avversario può salvarne solo uno.',
  pin: 'Inchiodatura: il pezzo attaccato non può muoversi senza scoprire un pezzo più importante dietro di sé.',
  skewer: 'Infilata: attacchi un pezzo importante che, spostandosi, lascia scoperto quello che sta dietro.',
  discoveredAttack: 'Attacco di scoperta: muovendo un pezzo apri la linea a un altro pezzo che attacca.',
  doubleCheck: 'Scacco doppio: due pezzi danno scacco insieme e l\'unica difesa è muovere il re.',
  sacrifice: 'Sacrificio: si dà del materiale per ottenere qualcosa di più grande, spesso il matto o un pezzo in più.',
  hangingPiece: 'Pezzo in presa: un pezzo avversario non è difeso, basta catturarlo.',
  trappedPiece: 'Pezzo intrappolato: un pezzo non ha case sicure dove scappare e viene catturato.',
  deflection: 'Deviazione: costringi un pezzo difensore ad allontanarsi da ciò che proteggeva.',
  attraction: 'Attrazione: con un sacrificio attiri un pezzo (spesso il re) su una casa dove subisce una tattica.',
  capturingDefender: 'Eliminazione del difensore: catturi il pezzo che difendeva qualcos\'altro.',
  backRankMate: 'Matto sulla traversa: il re è chiuso dai suoi pedoni e una torre o la donna danno matto sull\'ultima riga.',
  smotheredMate: 'Matto affogato: il re è circondato dai suoi pezzi e un cavallo dà matto.',
  intermezzo: 'Mossa intermedia: invece della mossa attesa, prima una minaccia più forte.',
  quietMove: 'Mossa tranquilla: non cattura e non dà scacco, ma prepara una minaccia imparabile.',
  zugzwang: 'Zugzwang: l\'avversario è costretto a muovere e qualsiasi mossa peggiora la sua posizione.',
  promotion: 'Promozione: il pedone arriva in fondo e diventa una donna.',
  advancedPawn: 'Pedone avanzato: un pedone vicino alla promozione decide la partita.',
  defensiveMove: 'Mossa difensiva: l\'unica mossa che evita di perdere materiale o la partita.',
  xRayAttack: 'Raggi X: un pezzo attacca o difende attraverso un altro pezzo.',
  interference: 'Interferenza: metti un pezzo tra un pezzo avversario e la casa che difende.',
  clearance: 'Sgombero: liberi una casa o una linea per un altro tuo pezzo.',
  exposedKing: 'Re esposto: il re avversario senza protezione viene attaccato.'
};
const ZFILTERS = [['all', 'Tutti i temi'], ['mate', 'Matto'], ['fork', 'Forchetta'], ['pin', 'Inchiodatura'], ['skewer', 'Infilata'], ['discoveredAttack', 'Scoperta'], ['sacrifice', 'Sacrificio'], ['hangingPiece', 'Pezzo in presa'], ['defensiveMove', 'Difesa'], ['endgame', 'Finale'], ['opening', 'Apertura']];

// ============ PUZZLE ============
const PZ = {
  mode: 'train', list: null,
  init() {
    this.b = new Board($('zBoard'), { canMove: t => this.p && !this.done && !this.wait && t === this.side, onMove: (f, t, p) => this.user(f, t, p) });
    $('zMode').addEventListener('click', e => { const m = e.target.closest('[data-m]'); if (m) this.setMode(m.dataset.m); });
    $('zNext').onclick = () => this.next();
    $('zHint').onclick = () => this.hint();
    $('zSol').onclick = () => this.solution();
    $('zRetry').onclick = () => this.retry();
    $('zSide').addEventListener('click', e => {
      const t = e.target.closest('[data-th]'); if (t) { S.pz.theme = t.dataset.th; save(); this.side_(); this.next(); return; }
      const r = e.target.closest('[data-rush]'); if (r) { this.rushStart(r.dataset.rush); return; }
      const v = e.target.closest('[data-pid]'); if (v) { this.review(v.dataset.pid); return; }
      if (e.target.id === 'zRushAgain') this.side_();
    });
  },
  async load() {
    if (this.list) return this.list;
    if (!this.loading) this.loading = fetch('puzzles.csv').then(r => { if (!r.ok) throw new Error(); return r.text(); }).then(t => {
      this.list = t.trim().split('\n').map(l => { const [id, fen, moves, rating, themes] = l.split(','); return { id, fen, moves: moves.split(' '), rating: +rating, themes: (themes || '').split(' ').filter(Boolean) }; });
      this.byId = new Map(this.list.map(p => [p.id, p])); return this.list;
    });
    return this.loading;
  },
  async show() {
    this.setMode(this.mode, true);
  },
  hide() { if (this.rush && this.rush.on) this.rushEnd(true); },
  async setMode(m, keep) {
    if (this.rush && this.rush.on && m !== 'rush') this.rushEnd(true);
    const changed = this.mode !== m; this.mode = m;
    document.querySelectorAll('#zMode button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
    $('zHead').hidden = m === 'rush'; $('zRushBar').hidden = true;
    try { await this.load(); } catch (e) { $('zStatus').textContent = 'Non riesco a caricare i puzzle. Ricarica la pagina.'; return; }
    this.head(); this.side_();
    if (m === 'train' && (changed || !this.p || this.p.daily)) this.next();
    if (m === 'daily') this.daily();
    if (m === 'rush' && !(this.rush && this.rush.on)) this.rushIdle();
  },
  head() {
    $('zRating').textContent = Math.round(S.pz.r);
    const h = S.pz.hist; const svg = $('zSpark');
    if (h.length < 2) { svg.innerHTML = ''; return; }
    const pts = h.slice(-40); const mn = Math.min(...pts) - 10, mx = Math.max(...pts) + 10;
    svg.innerHTML = `<polyline fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round" points="${pts.map((v, i) => (i / (pts.length - 1) * 160).toFixed(1) + ',' + (46 - (v - mn) / (mx - mn) * 44).toFixed(1)).join(' ')}"/>`;
  },
  side_() {
    const m = this.mode; let h = '';
    if (m === 'train') {
      h = `<h3>Scegli un tema</h3><div class="pchips">${ZFILTERS.map(([k, n]) => `<button data-th="${k}" class="${S.pz.theme === k ? 'on' : ''}">${n}</button>`).join('')}</div>
        <p class="small mute" style="margin-top:12px">I puzzle vengono scelti vicino al tuo punteggio: se risolvi sale, se sbagli scende. Con il suggerimento il puzzle non conta. Hai risolto ${S.pz.n} puzzle valutati.</p>`;
    } else if (m === 'daily') {
      const days = []; const d = new Date(); for (let i = 6; i >= 0; i--) { const x = new Date(d - i * DAY); days.push([x, S.pz.daily[dayKey(x)]]); }
      h = `<h3>La tua serie: ${this.streak()} ${this.streak() === 1 ? 'giorno' : 'giorni'}</h3><div class="week">${days.map(([x, v]) => `<div class="${v === 1 ? 'ok' : v === 0 ? 'no' : ''}"><span>${x.toLocaleDateString('it-IT', { weekday: 'short' })}</span><b>${v === 1 ? '✓' : v === 0 ? '✗' : x.getDate()}</b></div>`).join('')}</div>
        <p class="small mute" style="margin-top:12px">Ogni giorno un puzzle nuovo, uguale per tutti. Risolvilo al primo tentativo per allungare la serie.</p>`;
    } else {
      const r = S.pz.rush;
      h = `<h3>Puzzle Rush</h3><p class="small mute">Risolvi più puzzle che puoi: si parte facili e la difficoltà sale. Tre errori e la partita finisce.</p>
        <div class="rushopts"><button data-rush="r3" class="pri"><b>3 minuti</b><span>Record: ${r.r3 || 0}</span></button><button data-rush="r5"><b>5 minuti</b><span>Record: ${r.r5 || 0}</span></button><button data-rush="sv"><b>Sopravvivenza</b><span>Record: ${r.sv || 0}</span></button></div>`;
      if (this.rush && this.rush.done) h += this.rushSummary();
    }
    $('zSide').innerHTML = h;
  },
  streak() { let n = 0; const d = new Date(); let i = S.pz.daily[dayKey(d)] === 1 ? 0 : 1; for (; ; i++) { if (S.pz.daily[dayKey(new Date(d - i * DAY))] === 1) n++; else break; } return n; },
  pick(target, filter, used) {
    const L = this.list; let w = 60;
    while (w < 3000) {
      const c = L.filter(p => Math.abs(p.rating - target) <= w && !used[p.id] && (!filter || filter(p)));
      if (c.length) return c[Math.floor(Math.random() * c.length)];
      w *= 2;
    }
    return L[Math.floor(Math.random() * L.length)];
  },
  next() {
    if (!this.list) return;
    if (this.mode === 'daily') return this.daily();
    if (this.mode === 'rush') { if (this.rush && this.rush.on) this.rushNext(); return; }
    const th = S.pz.theme; const f = th === 'all' ? null : th === 'mate' ? p => p.themes.some(t => t.startsWith('mate')) : p => p.themes.includes(th);
    const p = this.pick(S.pz.r + 30, f, S.pz.seen);
    this.start(p, { rated: true });
  },
  daily() {
    const pool = this.list.filter(p => p.rating >= 1300 && p.rating <= 2000);
    const k = dayKey(new Date()); const p = pool[hashStr('mossa-giusta-' + k) % pool.length];
    const st = S.pz.daily[k];
    this.start(p, { rated: st === undefined && !S.pz.seen[p.id], daily: true });
    if (st !== undefined) { $('zStatus').textContent = st === 1 ? 'Hai già risolto il puzzle di oggi. Torna domani!' : 'Il puzzle di oggi non è andato: riprova pure, ma la serie riparte domani.'; }
  },
  review(id) { const p = this.byId.get(id); if (p) this.start(p, { rated: false, review: true }); },
  start(p, o = {}) {
    this.p = p; this.o = o; this.rated = false; this.tok = (this.tok || 0) + 1; this.done = false; this.failed = false; this.hinted = false; this.wait = true; this.k = 0;
    this.c = new Chess(p.fen); this.side = this.c.turn() === 'w' ? 'b' : 'w';
    this.b.flip(this.side); this.b.set(p.fen, { last: null });
    $('zFb').innerHTML = ''; $('zStatus').textContent = '';
    $('zInfo').textContent = this.mode === 'rush' ? '' : `Puzzle ${o.daily ? 'del giorno' : '#' + p.id} · difficoltà ${p.rating}${o.rated ? '' : ' · non valutato'}`;
    this.btns();
    const tok = this.tok;
    setTimeout(() => {
      if (tok !== this.tok) return;
      const m = uciMove(this.c, p.moves[0]); this.k = 1; this.wait = false;
      this.b.set(this.c.fen(), { last: [m.from, m.to] });
      $('zStatus').textContent = 'Tocca al ' + (this.side === 'w' ? 'Bianco' : 'Nero') + ': trova la mossa migliore';
    }, this.mode === 'rush' ? 350 : 650);
  },
  btns() {
    const r = this.mode === 'rush' && this.rush && this.rush.on;
    $('zHint').hidden = r || this.done; $('zSol').hidden = r || this.done; $('zRetry').hidden = r || !this.done || !this.failed; $('zNext').hidden = r;
    $('zNext').textContent = this.mode === 'daily' ? 'Allenati con altri puzzle' : 'Prossimo puzzle';
  },
  user(f, t, pr) {
    const exp = this.p.moves[this.k]; const c = new Chess(this.c.fen()); const m = c.move({ from: f, to: t, promotion: pr }); if (!m) return;
    const ok = uciOf(m) === exp || (exp && exp.length === 4 && m.from + m.to === exp) || c.in_checkmate();
    if (!ok) return this.wrong(m);
    this.c = c; this.k++; this.b.set(c.fen(), { last: [f, t] });
    if (this.k >= this.p.moves.length || c.in_checkmate()) return this.solved();
    this.wait = true; const tok = this.tok;
    $('zStatus').textContent = 'Giusto! Continua…';
    setTimeout(() => { if (tok !== this.tok) return; const r = uciMove(this.c, this.p.moves[this.k]); this.k++; this.wait = false; this.b.set(this.c.fen(), { last: [r.from, r.to] }); }, 380);
  },
  rate(win) {
    if (!this.o.rated || this.rated) return; this.rated = true;
    const E = 1 / (1 + Math.pow(10, (this.p.rating - S.pz.r) / 400)); const K = S.pz.n < 15 ? 48 : S.pz.n < 50 ? 32 : 22;
    const d = Math.round(K * ((win ? 1 : 0) - E)); S.pz.r = Math.max(400, S.pz.r + d); S.pz.n++;
    S.pz.hist.push(Math.round(S.pz.r)); S.pz.hist = S.pz.hist.slice(-200); S.pz.seen[this.p.id] = win ? 1 : 0;
    const keys = Object.keys(S.pz.seen); if (keys.length > 3000) keys.slice(0, 500).forEach(k => delete S.pz.seen[k]);
    if (this.o.daily) S.pz.daily[dayKey(new Date())] = win ? 1 : 0;
    save(); this.head();
    $('zDelta').innerHTML = `<span style="color:var(--${d >= 0 ? 'best' : 'blun'});font-weight:700">${d >= 0 ? '+' : ''}${d}</span>`;
  },
  wrong(m) {
    if (this.mode === 'rush' && this.rush && this.rush.on) { this.b.flash(false); return this.rushResult(false); }
    this.failed = true; this.b.flash(false); this.b.set(this.c.fen(), { last: this.b.last });
    if (!this.hinted) this.rate(false); else if (this.o.daily && S.pz.daily[dayKey(new Date())] === undefined) { S.pz.daily[dayKey(new Date())] = 0; save(); }
    $('zStatus').textContent = itSan(m.san) + ' non è la mossa giusta. Riprova o guarda la soluzione.';
    $('zRetry').hidden = true;
  },
  solved() {
    this.done = true; this.wait = false; this.b.flash(true);
    if (this.mode === 'rush' && this.rush && this.rush.on) return this.rushResult(true);
    if (!this.failed && !this.hinted) { this.rate(true); dayStat('puz', 1); }
    else if (this.o.daily && this.hinted && S.pz.daily[dayKey(new Date())] === undefined) { S.pz.daily[dayKey(new Date())] = 0; save(); }
    $('zStatus').textContent = this.failed ? 'Risolto, ma non al primo tentativo.' : this.hinted ? 'Risolto con il suggerimento.' : 'Esatto, puzzle risolto!';
    this.explain(); this.btns(); this.side_();
  },
  explain() {
    const p = this.p; const c = new Chess(p.fen); uciMove(c, p.moves[0]); const fen = c.fen();
    const key = p.moves[1]; let d = [];
    try { d = XP.describe(fen, key); } catch (e) {}
    const line = []; const c2 = new Chess(p.fen); p.moves.forEach((u, i) => { const m = uciMove(c2, u); if (i > 0) line.push(itSan(m.san)); });
    const th = p.themes.filter(t => THEMES[t] && !['short', 'long', 'veryLong', 'oneMove', 'crushing', 'advantage', 'middlegame'].includes(t));
    const tip = p.themes.map(t => THEME_TIP[t]).find(Boolean);
    $('zFb').innerHTML = `<div class="fb ok">Soluzione: ${esc(line.join(' '))}</div>
      <p class="explain"><b>In parole semplici:</b> ${esc(XP.san(fen, key))} ${esc(d.length ? d.slice(0, 2).join(' e ') : 'è la mossa che sfrutta la posizione')}.${tip ? ' ' + esc(tip) : ''}</p>
      ${th.length ? `<div class="row">${th.map(t => `<span class="tag" style="background:var(--chip);color:var(--ink)">${esc(THEMES[t])}</span>`).join('')}</div>` : ''}`;
  },
  hint() {
    if (!this.p || this.done || this.wait) return; this.hinted = true;
    const u = this.p.moves[this.k]; this.b.set(this.c.fen(), { last: this.b.last, hint: u.slice(0, 2) });
    $('zStatus').textContent = 'Il pezzo da muovere è evidenziato (il puzzle non conta per il punteggio)';
  },
  solution() {
    if (!this.p || this.done) return; this.tok++;
    if (!this.hinted && !this.failed) this.rate(false);
    else if (this.o.daily && S.pz.daily[dayKey(new Date())] === undefined) { S.pz.daily[dayKey(new Date())] = 0; save(); }
    this.failed = true; this.done = true; this.wait = false;
    const c = new Chess(this.p.fen); let m; this.p.moves.forEach(u => { m = uciMove(c, u); });
    this.b.set(c.fen(), { last: [m.from, m.to] }); $('zStatus').textContent = 'Ecco la soluzione.';
    this.explain(); this.btns(); this.side_();
  },
  retry() { if (this.p) { const o = { ...this.o, rated: false }; this.start(this.p, o); } },

  // ---- Puzzle Rush ----
  rushIdle() { this.p = null; this.tok++; this.b.set(START, { last: null }); $('zStatus').textContent = 'Scegli una modalità per iniziare la Rush.'; $('zInfo').textContent = ''; $('zFb').innerHTML = ''; ['zHint', 'zSol', 'zRetry', 'zNext'].forEach(i => $(i).hidden = true); },
  rushStart(kind) {
    clearInterval(this.timer);
    this.rush = { on: true, kind, t: kind === 'r3' ? 180 : kind === 'r5' ? 300 : 0, score: 0, strikes: 0, used: {}, done: false, log: [], start: Date.now() };
    $('zRushBar').hidden = false; $('zTime').parentElement.hidden = kind === 'sv';
    this.rushBar(); this.side_();
    $('zSide').innerHTML = `<h3>Rush in corso</h3><p class="small mute">${kind === 'sv' ? 'Sopravvivenza: nessun limite di tempo, tre errori e finisce.' : 'Hai ' + (kind === 'r3' ? '3' : '5') + ' minuti. Tre errori e finisce.'}</p><div class="pchips" id="zLog"></div><div class="row" style="margin-top:10px"><button id="zQuit">Termina</button></div>`;
    $('zQuit').onclick = () => this.rushEnd(false);
    if (this.rush.t) this.timer = setInterval(() => { const left = this.rush.t - (Date.now() - this.rush.start) / 1000; $('zTime').textContent = fmtTime(Math.max(0, left)); $('zTime').classList.toggle('low', left < 20); if (left <= 0) this.rushEnd(false); }, 250);
    this.rushNext();
  },
  rushBar() { const r = this.rush; $('zScore').textContent = r.score; $('zTime').textContent = fmtTime(r.t); document.querySelectorAll('#zStrikes i').forEach((i, k) => i.classList.toggle('x', k < r.strikes)); },
  rushNext() {
    const r = this.rush; const n = r.log.length;
    const target = r.kind === 'sv' ? 600 + n * 55 : 600 + n * (r.kind === 'r3' ? 60 : 45);
    const p = this.pick(target, null, r.used); r.used[p.id] = 1; this.start(p, { rated: false });
  },
  rushResult(ok) {
    const r = this.rush; if (!r || !r.on) return; this.tok++;
    r.log.push({ id: this.p.id, ok, rating: this.p.rating });
    if (ok) r.score++; else r.strikes++;
    this.rushBar();
    const lg = $('zLog'); if (lg) lg.innerHTML = r.log.map(x => `<button class="${x.ok ? 'solved' : 'failed'}" disabled>${x.rating}</button>`).join('');
    $('zStatus').textContent = ok ? 'Giusto!' : 'Sbagliato!';
    if (r.strikes >= 3) return setTimeout(() => this.rushEnd(false), 500);
    setTimeout(() => { if (this.rush === r && r.on) this.rushNext(); }, ok ? 350 : 700);
  },
  rushEnd(silent) {
    const r = this.rush; if (!r || !r.on) return; r.on = false; r.done = true; clearInterval(this.timer); this.tok++; this.done = true;
    const prev = S.pz.rush[r.kind] || 0; r.record = r.score > prev; if (r.record) { S.pz.rush[r.kind] = r.score; } save();
    if (r.score) dayStat('puz', Math.min(5, r.score));
    if (silent) return;
    $('zStatus').textContent = `Fine! Hai risolto ${r.score} puzzle${r.record ? ': nuovo record!' : '.'}`;
    $('zRushBar').hidden = true; this.side_(); this.btns(); ['zHint', 'zSol', 'zRetry', 'zNext'].forEach(i => $(i).hidden = true);
    if (this.p) { const c = new Chess(this.p.fen); let m; this.p.moves.forEach(u => { m = uciMove(c, u); }); }
  },
  rushSummary() {
    const r = this.rush; const best = r.log.filter(x => x.ok).reduce((a, x) => Math.max(a, x.rating), 0);
    return `<div class="fb ${r.record ? 'ok' : 'info'}" style="margin-top:14px">Punteggio: ${r.score}${r.record ? ' · nuovo record!' : ''}${best ? ' · puzzle più difficile risolto: ' + best : ''}</div>
      <p class="small mute">Tocca un puzzle per rivederlo con calma.</p><div class="pchips">${r.log.map(x => `<button class="${x.ok ? 'solved' : 'failed'}" data-pid="${esc(x.id)}">${x.rating}</button>`).join('')}</div>`;
  }
};

// ============ ERRORI ============
const PHASE = { apertura: 'Apertura', mediogioco: 'Mediogioco', finale: 'Finale' };
const CAT_TIP = {
  hang: 'Prima di ogni mossa chiediti: quali miei pezzi sono attaccati? Sono difesi abbastanza? Dove può catturare l\'avversario dopo la mia mossa?',
  tactic: 'Ti sfuggono le tattiche dell\'avversario: forchette, inchiodature e scoperte. Prima di muovere guarda tutti i suoi scacchi, catture e minacce. Allenati con i puzzle a tema.',
  allowmate: 'Prima di muovere controlla sempre gli scacchi che può dare l\'avversario, soprattutto sulla tua ultima traversa e intorno al tuo re.',
  missmate: 'Cerca sempre prima gli scacchi: spesso c\'è un matto. Allenati con i puzzle «Matto».',
  misstactic: 'Ti sfuggono occasioni per vincere materiale. Ad ogni mossa cerca catture, scacchi e attacchi doppi: i puzzle quotidiani sono l\'allenamento giusto.',
  pos: 'Molti errori sono di posizione: sviluppa i pezzi, arrocca presto, non indebolire i pedoni del re. Ripassa i principi in «Impara».'
};
const ER = {
  init() {
    this.b = new Board($('eBoard'), { canMove: t => this.e && !this.done && !this.wait && t === this.side, onMove: (f, t, p) => this.user(f, t, p) });
    $('eNext').onclick = () => this.next(true);
    $('eHint').onclick = () => { if (!this.e || this.done) return; this.hinted = true; this.b.set(this.e.fen, { hint: this.e.solUci.slice(0, 2), last: null }); $('eStatus').textContent = 'Il pezzo da muovere è evidenziato'; };
    $('eSol').onclick = () => this.solution();
    $('eScan').onclick = () => this.scan();
    $('eStop').onclick = () => { this.stopScan = true; };
    $('eWeak').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) { this.only = this.only === b.dataset.cat ? null : b.dataset.cat; this.stats(); this.next(true); } });
    for (const m of S.mine) this.norm(m);
  },
  norm(m) {
    if (m.box == null) m.box = 0; if (m.due == null) m.due = 0;
    if (!m.solUci) m.solUci = sanToUci(m.fen, m.sol) || '';
    if (!m.phase) m.phase = this.phase(m.fen);
    if (!m.cat) m.cat = 'pos';
    return m;
  },
  phase(fen) {
    const c = new Chess(fen); const n = +fen.split(' ')[5]; if (n <= 12) return 'apertura';
    let mat = 0; c.board().flat().forEach(p => { if (p && !['p', 'k'].includes(p.type)) mat += { n: 3, b: 3, r: 5, q: 9 }[p.type]; });
    return mat <= 26 ? 'finale' : 'mediogioco';
  },
  // crea gli esercizi dagli errori di una partita analizzata
  collect(pos, ev, best, me, label, src) {
    let added = 0;
    for (let i = 1; i < pos.length; i++) {
      const prev = pos[i - 1]; const mover = prev.fen.split(' ')[1]; if (mover !== me || !ev[i - 1] || !ev[i]) continue;
      const b = mover === 'w' ? wpOf(score(ev[i - 1])) : 100 - wpOf(score(ev[i - 1]));
      const a = mover === 'w' ? wpOf(score(ev[i])) : 100 - wpOf(score(ev[i]));
      const loss = b - a; const bestUci = (best[i - 1] || [])[0];
      if (loss < 10 || !bestUci || bestUci === pos[i].uci || b < 12 || a > 88 || (BOOK.has(key(pos[i].fen)) && i <= 30)) continue;
      if (S.mine.some(m => m.fen === prev.fen)) continue;
      let why = { text: '', cat: 'pos' }; try { why = XP.move(prev.fen, pos[i].uci, { bestPv: best[i - 1], replyPv: best[i], evB: ev[i - 1], evA: ev[i], cls: loss >= 15 ? 'blunder' : 'mistake' }); } catch (e) {}
      const f = prev.fen.split(' '); const num = +f[5] + (f[1] === 'w' ? '. ' : '… ');
      const bs = (() => { const c = new Chess(prev.fen); const m = uciMove(c, bestUci); return m && m.san; })(); if (!bs) continue;
      S.mine.push(this.norm({ id: 'my-' + Date.now().toString(36) + '-' + i + '-' + Math.random().toString(36).slice(2, 5), fen: prev.fen, sol: bs, solUci: bestUci, played: pos[i].san, playedUci: pos[i].uci, name: label, mv: num + itSan(pos[i].san), loss: Math.round(loss), cat: why.cat, why: why.text, t: Date.now(), src, box: 0, due: 0 }));
      added++;
    }
    if (S.mine.length > 400) S.mine = S.mine.slice(-400);
    save(); return added;
  },
  fromAnalysis(an) {
    if (!an.me || !an.ev) return 0;
    const W = an.hdr.White || 'Bianco', B = an.hdr.Black || 'Nero';
    return this.collect(an.pos, an.ev, an.best, an.me, (W + ' – ' + B).slice(0, 60), 'analisi');
  },
  due() { const now = Date.now(); return S.mine.filter(m => m.due <= now && (!this.only || m.cat === this.only)); },
  show() { this.stats(); if (!this.e) this.next(false); this.scanInfo(); },
  hide() {},
  stats() {
    const all = S.mine; const now = Date.now();
    $('eDue').textContent = all.filter(m => m.due <= now).length; $('eLearn').textContent = all.filter(m => m.box >= 3).length; $('eTot').textContent = all.length;
    if (!all.length) { $('eWeak').innerHTML = '<p class="mute">Qui vedrai in che tipo di errori cadi più spesso, appena avrai qualche partita analizzata.</p>'; return; }
    const by = (k) => { const o = {}; all.forEach(m => { o[m[k]] = (o[m[k]] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
    const cats = by('cat'); const ph = by('phase'); const mx = cats[0][1];
    const top = cats[0][0];
    $('eWeak').innerHTML = cats.map(([k, n]) => `<button class="wbar ${this.only === k ? 'on' : ''}" data-cat="${esc(k)}"><span>${esc(XP.CAT[k] || k)}</span><span class="mute">${n}</span><i style="width:${n / mx * 100}%"></i></button>`).join('')
      + `<p class="small mute" style="margin:10px 0 4px">Per fase della partita</p><div class="row">${ph.map(([k, n]) => `<span class="tag" style="background:var(--chip);color:var(--ink)">${esc(PHASE[k] || k)}: ${n}</span>`).join('')}</div>`
      + (CAT_TIP[top] ? `<div class="fb info" style="font-weight:500">${esc(CAT_TIP[top])}${['tactic', 'missmate', 'misstactic'].includes(top) ? ' <a href="#puzzle">Vai ai puzzle</a>' : top === 'pos' ? ' <a href="#impara">Vai a Impara</a>' : ''}</div>` : '')
      + (this.only ? `<p class="small mute">Stai ripassando solo: ${esc(XP.CAT[this.only] || this.only)}. Tocca di nuovo la barra per vederli tutti.</p>` : '');
  },
  next(force) {
    const d = this.due().filter(m => !this.e || m.id !== this.e.id || this.due().length === 1).sort((a, b) => a.due - b.due || a.box - b.box);
    let e = d[0];
    if (!e && force && S.mine.length) { const pool = S.mine.filter(m => !this.only || m.cat === this.only); e = pool[Math.floor(Math.random() * pool.length)]; this.extra = true; } else this.extra = false;
    if (!e) return this.empty();
    this.load(e);
  },
  empty() {
    this.e = null; this.b.set(START, { last: null });
    $('eTitle').textContent = 'Allenamento dai tuoi errori'; $('eTag').textContent = ''; $('eTag').className = 'tag';
    $('eStatus').textContent = S.mine.length ? 'Hai ripassato tutti gli errori di oggi!' : 'Ancora nessun errore da ripassare';
    $('eCtx').textContent = S.mine.length ? 'Torna domani per il prossimo ripasso, oppure premi «Prossimo errore» per allenarti comunque.' : 'Importa le tue partite in «Partite» e premi «Analizza le mie ultime partite» qui sotto.';
    $('eFb').innerHTML = ''; $('eHint').hidden = $('eSol').hidden = true; $('eNext').hidden = !S.mine.length;
  },
  load(e) {
    this.e = e; this.c = new Chess(e.fen); this.side = this.c.turn(); this.done = false; this.fail = false; this.hinted = false; this.wait = false; this.tok = (this.tok || 0) + 1;
    this.b.flip(this.side); this.b.set(e.fen, { last: null });
    $('eTitle').textContent = 'Trova una mossa migliore'; $('eTag').textContent = PHASE[e.phase] || ''; $('eTag').className = 'tag c-book';
    $('eStatus').textContent = `In partita hai giocato ${itSan(e.played)}: c'era di meglio.`;
    $('eCtx').textContent = `${e.name} · mossa ${e.mv}${e.t ? ' · ' + new Date(e.t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) : ''}${this.extra ? ' · ripasso extra' : ''}`;
    $('eFb').innerHTML = ''; $('eHint').hidden = $('eSol').hidden = false; $('eNext').hidden = false;
  },
  async user(f, t, p) {
    const e = this.e; const c = new Chess(e.fen); const m = c.move({ from: f, to: t, promotion: p }); if (!m) return;
    if (uciOf(m) === e.solUci || m.san === e.sol || c.in_checkmate()) { this.b.set(c.fen(), { last: [f, t] }); return this.right(m, false); }
    if (uciOf(m) === e.playedUci || m.san === e.played) { this.b.flash(false); this.miss(); $('eStatus').textContent = 'È la stessa mossa che hai giocato in partita. Cerca ancora!'; return; }
    this.wait = true; $('eStatus').textContent = 'Controllo la tua mossa…'; const tok = this.tok;
    const a = await engine.run(c.fen(), { depth: 13 }); const r = await engine.run(e.fen, { depth: 13 });
    if (tok !== this.tok) return; this.wait = false;
    if (a.cancelled || r.cancelled) { $('eStatus').textContent = 'Il motore era occupato: riprova la mossa.'; return; }
    const sg = this.side === 'w' ? 1 : -1; const mine = a.lines[0] ? sg * score(a.lines[0]) : -1e9; const top = r.lines[0] ? sg * score(r.lines[0]) : 0;
    const wm = wpOf(mine), wt = wpOf(top);
    if ((mine >= 9000 && top >= 9000) || wt - wm < 3) { this.b.set(c.fen(), { last: [f, t] }); return this.right(m, true); }
    this.b.flash(false); this.miss(); this.b.set(e.fen, { last: null });
    $('eStatus').textContent = itSan(m.san) + ' non basta. Riprova!';
  },
  miss() { if (this.fail) return; this.fail = true; const e = this.e; e.box = 0; e.due = Date.now() + 10 * 60e3; save(); this.stats(); },
  right(m, alt) {
    const e = this.e; this.done = true; this.b.flash(true);
    if (!this.fail && !this.hinted) { e.box = Math.min(5, e.box + 1); e.due = Date.now() + INTERVALS[e.box] * DAY - 3600e3; S.puz[e.id] = 1; dayStat('err', 1); }
    else { e.box = 0; e.due = Date.now() + 10 * 60e3; }
    save(); this.stats();
    $('eStatus').textContent = (alt ? 'Corretto! Anche ' + itSan(m.san) + ' va bene.' : 'Esatto!') + (this.fail || this.hinted ? ' Lo rivedrai tra poco.' : e.box >= 3 ? ' Questo errore è quasi imparato.' : ` Prossimo ripasso tra ${INTERVALS[e.box]} ${INTERVALS[e.box] === 1 ? 'giorno' : 'giorni'}.`);
    this.why(alt);
    $('eHint').hidden = $('eSol').hidden = true;
  },
  why(alt) {
    const e = this.e; $('eFb').innerHTML = `<div class="fb ok">La mossa migliore era ${esc(itSan(e.sol))}.</div>${e.why ? `<p class="explain"><b>Perché la tua mossa in partita era un errore:</b> ${esc(e.why)}</p>` : ''}`;
  },
  solution() {
    if (!this.e || this.done) return; this.tok++; this.miss(); this.done = true;
    const c = new Chess(this.e.fen); const m = c.move(this.e.sol, { sloppy: true });
    this.b.set(this.e.fen, { last: null, arrows: m ? [{ from: m.from, to: m.to, c: 'g' }] : [] });
    $('eStatus').textContent = 'Ecco la mossa giusta: lo rivedrai tra poco.'; this.why(); $('eHint').hidden = $('eSol').hidden = true;
  },
  // ---- analisi automatica delle partite ----
  sources() {
    const out = [];
    for (const g of (Gm.d.games || [])) out.push({ id: g.id, pgn: g.pgn, me: g.me, label: `${g.w.n} – ${g.b.n}`, src: g.src === 'cc' ? 'Chess.com' : 'Lichess', t: g.t });
    for (const g of S.games) { const me = /\[White "Tu"\]/.test(g.pgn) ? 'w' : /\[Black "Tu"\]/.test(g.pgn) ? 'b' : null; if (me) out.push({ id: 'sf' + g.d, pgn: g.pgn, me, label: 'Tu contro Stockfish ' + (g.lvl + 1), src: 'Mossa Giusta', t: g.d }); }
    return out.sort((a, b) => b.t - a.t);
  },
  scanInfo() {
    if (this.scanning) return;
    const src = this.sources(); const todo = src.filter(g => !S.scanned[g.id]).length;
    $('eScanTxt').textContent = src.length ? `${src.length} partite disponibili, ${todo} ancora da analizzare.` : 'Nessuna partita ancora: importale da Chess.com o Lichess in «Partite», oppure gioca contro Stockfish.';
    $('eScan').disabled = !todo;
  },
  async scan() {
    const todo = this.sources().filter(g => !S.scanned[g.id]).slice(0, 5); if (!todo.length) return;
    this.scanning = true; this.stopScan = false; $('eScan').hidden = true; $('eStop').hidden = false; $('eProg').hidden = false;
    let added = 0, done = 0;
    for (const g of todo) {
      if (this.stopScan) break;
      const c = new Chess(); if (!c.load_pgn(g.pgn, { sloppy: true })) { S.scanned[g.id] = 1; continue; }
      const hist = c.history({ verbose: true }); const start = c.header().FEN || START; const r = new Chess(start);
      const pos = [{ fen: start }]; for (const m of hist) { r.move(m.san); pos.push({ fen: r.fen(), san: m.san, uci: uciOf(m) }); }
      const ev = [], best = [];
      for (let i = 0; i < pos.length; i++) {
        if (this.stopScan) break;
        while (!$('v-errori').classList.contains('cur') && !this.stopScan) { $('eScanTxt').textContent = 'In pausa: torna su questa pagina per continuare.'; await sleep(600); }
        $('eProg').querySelector('b').style.width = ((done + i / pos.length) / todo.length * 100) + '%';
        $('eScanTxt').textContent = `Partita ${done + 1} di ${todo.length} (${g.label}): mossa ${Math.ceil(i / 2)} di ${Math.ceil((pos.length - 1) / 2)}…`;
        const cc = new Chess(pos[i].fen);
        if (cc.in_checkmate()) { ev[i] = { mate: cc.turn() === 'w' ? -0.0001 : 0.0001 }; continue; }
        if (cc.game_over()) { ev[i] = { cp: 0 }; continue; }
        const res = await engine.run(pos[i].fen, { depth: 11 });
        if (res.cancelled) { i--; await sleep(300); continue; }
        ev[i] = res.lines[0] || { cp: 0 }; best[i] = res.lines[0] ? res.lines[0].pv : [];
      }
      if (this.stopScan) break;
      added += this.collect(pos, ev, best, g.me, g.label.slice(0, 60), g.src);
      S.scanned[g.id] = 1; save(); done++;
    }
    this.scanning = false; $('eScan').hidden = false; $('eStop').hidden = true; $('eProg').hidden = true;
    this.scanInfo(); $('eScanTxt').textContent = `Analizzate ${done} partite: ${added} nuovi errori da ripassare. ` + $('eScanTxt').textContent;
    this.stats(); if (!this.e || this.done) this.next(false);
  }
};

// ============ VISIONE ============
const FILES = 'abcdefgh';
const randSq = () => FILES[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8));
const isLight = sq => (sq.charCodeAt(0) - 97 + +sq[1]) % 2 === 1;
const EMPTY = '8/8/8/8/8/8/8/8 w - - 0 1';
const VS = {
  mode: 'coord', sub: 'find', orient: 'w', lineN: 4, blindVis: 'hide', blindLvl: 2,
  init() {
    this.b = new Board($('vBoard'), {
      onSquare: sq => this.square(sq),
      canMove: t => this.mode === 'blind' && this.g && !this.over && !this.thinking && t === this.me,
      onMove: (f, t, p) => this.blindUser(f, t, p)
    });
    $('vMode').addEventListener('click', e => { const m = e.target.closest('[data-m]'); if (m) this.setMode(m.dataset.m); });
    $('vPanel').addEventListener('click', e => this.click(e));
    $('vPanel').addEventListener('change', e => this.change(e));
    document.addEventListener('keydown', e => this.key(e));
  },
  show() { this.setMode(this.mode); },
  hide() { this.stopRound(); this.tok = (this.tok || 0) + 1; },
  setMode(m) {
    this.stopRound(); this.mode = m; this.tok = (this.tok || 0) + 1;
    document.querySelectorAll('#vMode button').forEach(b => b.classList.toggle('on', b.dataset.m === m));
    this.b.o.onSquare = (m === 'blind') ? null : sq => this.square(sq);
    this.b.el.classList.toggle('nocoords', m === 'coord' || m === 'color');
    this.b.el.classList.remove('blind', 'blind-opp');
    $('vBoard').hidden = m === 'color'; $('vBig').hidden = m !== 'color';
    const tips = {
      coord: 'Conoscere a memoria le coordinate ti fa leggere più in fretta libri, analisi e commenti, e calcolare le varianti senza perderti. Prova a superare 20 case giuste in 30 secondi.',
      color: 'Sapere di che colore è una casa senza guardare aiuta a vedere subito le diagonali degli alfieri e i salti del cavallo (il cavallo cambia sempre colore).',
      line: 'Calcolare significa vedere la scacchiera qualche mossa più avanti senza muovere i pezzi. Leggi le mosse, immaginale, poi rispondi. Aumenta il numero di mosse quando diventa facile.',
      blind: 'Giocare alla cieca è l\'allenamento più completo per la visualizzazione. Inizia con un livello facile e sbircia quando ti perdi. Scrivi le mosse in italiano (Cf3, Ac4, O-O) o in inglese (Nf3), oppure tocca le case.'
    };
    $('vTip').innerHTML = `<h3>A cosa serve</h3><p class="mute">${tips[m]}</p>`;
    ({ coord: () => this.coordIdle(), color: () => this.colorIdle(), line: () => this.lineNew(), blind: () => this.blindIdle() })[m]();
  },
  stopRound() { clearInterval(this.timer); this.round = null; },
  // ---- coordinate ----
  coordIdle() {
    this.b.flip(this.orient === 'b' ? 'b' : 'w'); this.b.set(EMPTY, { last: null });
    const bk = k => S.vis.best[k] || 0;
    $('vPanel').innerHTML = `<div class="row"><span class="small mute">Esercizio</span><div class="seg" data-g="sub"><button data-sub="find" class="${this.sub === 'find' ? 'on' : ''}">Trova la casa</button><button data-sub="name" class="${this.sub === 'name' ? 'on' : ''}">Nomina la casa</button></div></div>
      <div class="row" style="margin-top:8px"><span class="small mute">Lato</span><div class="seg"><button data-or="w" class="${this.orient === 'w' ? 'on' : ''}">Bianco</button><button data-or="b" class="${this.orient === 'b' ? 'on' : ''}">Nero</button><button data-or="r" class="${this.orient === 'r' ? 'on' : ''}">Casuale</button></div></div>
      <div class="vtarget" id="vTarget">${this.sub === 'find' ? 'Tocca la casa indicata' : 'Che casa è quella evidenziata?'}</div>
      <div id="vChoices" class="vchoices"></div>
      <div class="row" style="justify-content:space-between"><button class="pri" data-act="go">Inizia (30 secondi)</button><span class="small mute">Record: ${bk(this.sub + '-' + this.orient)}</span></div>
      <div class="rushbar" id="vBar" hidden><div><div class="small mute">Tempo</div><div class="zr" id="vTime">0:30</div></div><div><div class="small mute">Giuste</div><div class="zr" id="vOk">0</div></div><div><div class="small mute">Sbagliate</div><div class="zr" id="vNo">0</div></div></div>`;
  },
  coordGo() {
    const o = this.orient === 'r' ? (Math.random() < .5 ? 'w' : 'b') : this.orient; this.b.flip(o);
    this.round = { kind: 'coord', ok: 0, no: 0, start: Date.now(), len: 30 };
    $('vBar').hidden = false; document.querySelector('[data-act="go"]').hidden = true;
    this.timer = setInterval(() => this.tick(), 200); this.coordNext();
  },
  coordNext() {
    const r = this.round; let t; do { t = randSq(); } while (t === r.t); r.t = t;
    if (this.sub === 'find') { $('vTarget').innerHTML = `<b>${t}</b>`; this.b.set(EMPTY, { last: null }); $('vChoices').innerHTML = ''; }
    else {
      $('vTarget').innerHTML = 'Che casa è?'; this.b.set(EMPTY, { last: null, marks: { [t]: 'target' } });
      const opts = new Set([t]); while (opts.size < 4) { const f = Math.random() < .5; const x = f ? FILES[Math.floor(Math.random() * 8)] + t[1] : t[0] + (1 + Math.floor(Math.random() * 8)); if (Math.random() < .3) opts.add(randSq()); else opts.add(x); }
      $('vChoices').innerHTML = [...opts].sort(() => Math.random() - .5).map((s, i) => `<button data-pick="${s}"><small>${i + 1}</small> ${s}</button>`).join('');
    }
  },
  coordAnswer(sq) {
    const r = this.round; if (!r || r.kind !== 'coord') return;
    const ok = sq === r.t; ok ? r.ok++ : r.no++;
    $('vOk').textContent = r.ok; $('vNo').textContent = r.no;
    if (this.sub === 'find') { this.b.set(EMPTY, { last: null, marks: ok ? { [sq]: 'ok' } : { [sq]: 'no', [r.t]: 'ok' } }); }
    else { this.b.set(EMPTY, { last: null, marks: { [r.t]: ok ? 'ok' : 'no' } }); document.querySelectorAll('#vChoices button').forEach(b => { if (b.dataset.pick === r.t) b.classList.add('good'); else if (b.dataset.pick === sq) b.classList.add('bad'); }); }
    sfx(ok ? 'move' : 'cap');
    const tok = this.tok; setTimeout(() => { if (this.round === r && tok === this.tok) this.coordNext(); }, ok ? 220 : 650);
  },
  tick() {
    const r = this.round; if (!r) return; const left = r.len - (Date.now() - r.start) / 1000;
    const el = $('vTime'); if (el) { el.textContent = fmtTime(Math.max(0, Math.ceil(left))); el.classList.toggle('low', left < 6); }
    if (left <= 0) this.endRound();
  },
  endRound() {
    const r = this.round; if (!r) return; clearInterval(this.timer); this.round = null;
    const k = r.kind === 'coord' ? this.sub + '-' + this.orient : 'color'; const prev = S.vis.best[k] || 0; const net = r.ok;
    const rec = net > prev; if (rec) S.vis.best[k] = net; save(); dayStat('vis', 1);
    const msg = `Tempo scaduto: ${r.ok} giuste e ${r.no} sbagliate${rec ? '. Nuovo record!' : '. Record: ' + prev + '.'}`;
    if (r.kind === 'coord') { this.coordIdle(); $('vTarget').innerHTML = `<span class="small">${esc(msg)}</span>`; }
    else { this.colorIdle(); $('vCTarget').innerHTML = `<span class="small">${esc(msg)}</span>`; }
  },
  // ---- colore delle case ----
  colorIdle() {
    $('vBig').innerHTML = '<div class="bigsq" id="vBigSq">?</div>';
    $('vPanel').innerHTML = `<div class="vtarget" id="vCTarget">Di che colore è la casa? Rispondi senza guardare la scacchiera.</div>
      <div class="vchoices two"><button data-col="l" class="lightbtn">Chiara <small>←</small></button><button data-col="d" class="darkbtn">Scura <small>→</small></button></div>
      <div class="row" style="justify-content:space-between"><button class="pri" data-act="cgo">Inizia (30 secondi)</button><span class="small mute">Record: ${S.vis.best.color || 0}</span></div>
      <div class="rushbar" id="vBar" hidden><div><div class="small mute">Tempo</div><div class="zr" id="vTime">0:30</div></div><div><div class="small mute">Giuste</div><div class="zr" id="vOk">0</div></div><div><div class="small mute">Sbagliate</div><div class="zr" id="vNo">0</div></div></div>`;
  },
  colorGo() {
    this.round = { kind: 'color', ok: 0, no: 0, start: Date.now(), len: 30 };
    $('vBar').hidden = false; document.querySelector('[data-act="cgo"]').hidden = true;
    this.timer = setInterval(() => this.tick(), 200); this.colorNext();
  },
  colorNext() { const r = this.round; let t; do { t = randSq(); } while (t === r.t); r.t = t; $('vBigSq').textContent = t; $('vBigSq').className = 'bigsq'; $('vCTarget').textContent = 'Di che colore è?'; },
  colorAnswer(c) {
    const r = this.round; if (!r || r.kind !== 'color' || r.lock) return;
    const ok = (c === 'l') === isLight(r.t); ok ? r.ok++ : r.no++; $('vOk').textContent = r.ok; $('vNo').textContent = r.no;
    $('vBigSq').className = 'bigsq ' + (isLight(r.t) ? 'l' : 'd') + (ok ? '' : ' wrong'); r.lock = true; sfx(ok ? 'move' : 'cap');
    setTimeout(() => { r.lock = false; if (this.round === r) this.colorNext(); }, ok ? 250 : 700);
  },
  // ---- segui la linea ----
  lineNew() {
    const N = this.lineN; const lines = OPENINGS.flatMap(o => o.lines).filter(l => l.moves.split(' ').length >= N + 2);
    const l = lines[Math.floor(Math.random() * lines.length)]; const mv = l.moves.split(' ');
    const s = Math.floor(Math.random() * Math.min(mv.length - N, 10)); const c = new Chess(); for (let i = 0; i < s; i++) c.move(mv[i]);
    const fen0 = c.fen(); const track = {}; const seq = [];
    for (let i = s; i < s + N; i++) { const m = c.move(mv[i]); if (!m) break; seq.push(m); }
    // scegli un pezzo che si è mosso e non è stato catturato: segui il suo percorso
    const paths = []; for (const m of seq) { let p = paths.find(x => x.cur === m.from && x.color === m.color); if (!p) { p = { start: m.from, cur: m.from, color: m.color, piece: m.piece, n: 0 }; paths.push(p); } p.cur = m.to; p.n++; if (m.flags.includes('k') || m.flags.includes('q')) p.castle = true; for (const q of paths) if (q !== p && q.cur === m.to) q.dead = true; }
    const cand = paths.filter(p => !p.dead && !p.castle); if (!cand.length) return this.lineNew();
    cand.sort((a, b) => b.n - a.n || (b.piece !== 'p') - (a.piece !== 'p')); const q = Math.random() < .6 ? cand[0] : cand[Math.floor(Math.random() * cand.length)];
    const f0 = fen0.split(' '); let num = +f0[5]; let white = f0[1] === 'w'; const txt = [];
    seq.forEach((m, i) => { txt.push((white ? num + '. ' : (i === 0 ? num + '… ' : '')) + itSan(m.san)); if (!white) num++; white = !white; });
    this.line = { fen0, fen1: c.fen(), q, seq, done: false };
    this.b.flip(f0[1]); this.b.set(fen0, { last: null });
    $('vPanel').innerHTML = `<div class="row"><span class="small mute">Mosse da immaginare</span><div class="seg">${[2, 4, 6, 8].map(n => `<button data-n="${n}" class="${n === N ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <p class="small mute" style="margin-top:10px">Dalla posizione sulla scacchiera, immagina queste mosse senza toccare i pezzi:</p>
      <div class="vline">${esc(txt.join(' '))}</div>
      <div class="vtarget" id="vQ">Dove si trova adesso ${esc(XP.DEF[q.piece])} ${q.color === 'w' ? 'bianco' : 'nero'} che all'inizio era in <b>${q.start}</b>? Tocca la casa.</div>
      <div id="vLFb"></div>
      <div class="row" style="justify-content:space-between"><button data-act="lnext" class="pri">Nuova linea</button><span class="small mute">Serie: ${this.lineStreak || 0} · record: ${S.vis.line || 0}</span></div>`;
  },
  lineAnswer(sq) {
    const L = this.line; if (!L || L.done) return; L.done = true;
    const ok = sq === L.q.cur; this.lineStreak = ok ? (this.lineStreak || 0) + 1 : 0;
    if (this.lineStreak > (S.vis.line || 0)) S.vis.line = this.lineStreak; save(); dayStat('vis', 1);
    const lm = L.seq[L.seq.length - 1];
    this.b.set(L.fen1, { last: [lm.from, lm.to], marks: ok ? { [sq]: 'ok' } : { [sq]: 'no', [L.q.cur]: 'ok' }, arrows: [{ from: L.q.start, to: L.q.cur, c: ok ? 'g' : 'b' }] });
    $('vLFb').innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}">${ok ? 'Giusto!' : `No: ${esc(XP.DEF[L.q.piece])} è in ${L.q.cur}.`} Ecco la posizione finale.</div>`;
    const s = $('vPanel').querySelector('.row:last-child .small'); if (s) s.textContent = `Serie: ${this.lineStreak} · record: ${S.vis.line || 0}`;
  },
  // ---- alla cieca ----
  blindIdle() {
    $('vPanel').innerHTML = `<label class="small mute">Livello di Stockfish</label><select id="vLvl" style="width:100%;margin:4px 0 10px">${LEVELS.slice(0, 6).map((l, i) => `<option value="${i}" ${i === this.blindLvl ? 'selected' : ''}>${i + 1}. ${l.n} (${l.elo})</option>`).join('')}</select>
      <div class="row"><span class="small mute">Pezzi</span><div class="seg"><button data-vis="hide" class="${this.blindVis === 'hide' ? 'on' : ''}">Tutti nascosti</button><button data-vis="opp" class="${this.blindVis === 'opp' ? 'on' : ''}">Nascondi gli avversari</button><button data-vis="show" class="${this.blindVis === 'show' ? 'on' : ''}">Visibili</button></div></div>
      <div class="row" style="margin-top:10px"><button data-bc="w" class="pri">Gioca col Bianco</button><button data-bc="b">Gioca col Nero</button></div>
      <div id="vGame" hidden>
        <div class="status" id="vBStatus" style="margin-top:12px"></div>
        <form id="vForm" class="row" style="margin-top:8px"><input type="text" id="vIn" placeholder="La tua mossa, es. e4, Cf3, O-O" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1"><button class="pri">Muovi</button></form>
        <div class="small" id="vBErr" style="color:var(--blun);min-height:1.2em"></div>
        <div class="vline" id="vBMoves"></div>
        <div class="row"><button data-act="peek">Sbircia 3 secondi</button><button data-act="bres">Abbandona</button><span class="small mute" id="vPeeks"></span></div>
      </div>`;
    $('vPanel').querySelector('#vForm') && ($('vForm').onsubmit = e => { e.preventDefault(); this.blindText(); });
    this.blindApplyVis(); if (!this.g) { this.b.flip('w'); this.b.set(START, { last: null }); }
    if (this.g && !this.over) { $('vGame').hidden = false; this.blindSync(); }
  },
  blindApplyVis() { const v = this.mode === 'blind' && this.g && !this.over ? this.blindVis : 'show'; this.b.el.classList.toggle('blind', v === 'hide'); this.b.el.classList.toggle('blind-opp', v === 'opp'); this.b.el.classList.toggle('blind-w', this.me === 'b'); },
  blindStart(col) {
    this.blindLvl = +$('vLvl').value; this.me = col; this.g = new Chess(); this.over = false; this.peeks = 0; this.tok = (this.tok || 0) + 1; this.thinking = false;
    this.b.flip(col); $('vGame').hidden = false; this.blindApplyVis(); this.blindSync();
    if (col === 'b') this.blindEngine();
  },
  blindSync(last) {
    const h = this.g.history({ verbose: true }); const lm = h[h.length - 1];
    this.b.set(this.g.fen(), { last: lm ? [lm.from, lm.to] : null });
    let t = ''; h.forEach((m, i) => { t += (i % 2 === 0 ? (i / 2 + 1) + '. ' : '') + itSan(m.san) + ' '; });
    $('vBMoves').textContent = t || 'Nessuna mossa ancora.';
    $('vPeeks').textContent = this.peeks ? `Hai sbirciato ${this.peeks} ${this.peeks === 1 ? 'volta' : 'volte'}` : '';
    const g = this.g;
    if (g.game_over()) {
      this.over = true; this.blindApplyVis();
      $('vBStatus').textContent = g.in_checkmate() ? (g.turn() === this.me ? 'Scacco matto: ha vinto Stockfish.' : 'Scacco matto! Hai vinto alla cieca!') : 'Patta.';
      dayStat('vis', 1); return;
    }
    $('vBStatus').textContent = this.thinking ? 'Stockfish sta pensando…' : (lm && lm.color !== this.me ? `Stockfish ha giocato ${itSan(lm.san)}. ` : '') + (g.in_check() ? 'Sei sotto scacco! ' : '') + 'Tocca a te.';
  },
  blindText() {
    if (!this.g || this.over || this.thinking || this.g.turn() !== this.me) return;
    const raw = $('vIn').value.trim(); if (!raw) return;
    const m = this.g.move(fromIt(raw).replace(/0/g, 'O'), { sloppy: true }) || this.g.move(raw, { sloppy: true });
    if (!m) { $('vBErr').textContent = `«${raw}» non è una mossa legale in questa posizione.`; return; }
    $('vBErr').textContent = ''; $('vIn').value = ''; this.blindAfter();
  },
  blindUser(f, t, p) { if (!this.g || this.over) return; const m = this.g.move({ from: f, to: t, promotion: p }); if (!m) return; $('vBErr').textContent = ''; this.blindAfter(); },
  blindAfter() { this.blindSync(); if (!this.over) this.blindEngine(); },
  blindEngine() {
    const tok = ++this.tok; this.thinking = true; this.blindSync(); const lv = LEVELS[this.blindLvl];
    setTimeout(() => engine.run(this.g.fen(), { skill: lv.skill, depth: lv.depth, movetime: lv.ms }).then(r => {
      if (tok !== this.tok) return; this.thinking = false;
      if (r.cancelled || !r.best || r.best === '(none)') { if (r.cancelled && this.mode === 'blind') return this.blindEngine(); return this.blindSync(); }
      uciMove(this.g, r.best); this.blindSync(); const i = $('vIn'); if (i && matchMedia('(pointer:fine)').matches) i.focus();
    }), 300);
  },
  // ---- eventi ----
  square(sq) {
    if (this.mode === 'coord' && this.sub === 'find') this.coordAnswer(sq);
    if (this.mode === 'line') this.lineAnswer(sq);
  },
  click(e) {
    const t = e.target.closest('button'); if (!t) return; const d = t.dataset;
    if (d.sub) { this.sub = d.sub; this.stopRound(); this.coordIdle(); }
    if (d.or) { this.orient = d.or; this.stopRound(); this.coordIdle(); }
    if (d.act === 'go') this.coordGo();
    if (d.pick) this.coordAnswer(d.pick);
    if (d.act === 'cgo') this.colorGo();
    if (d.col) this.colorAnswer(d.col);
    if (d.n) { this.lineN = +d.n; this.lineNew(); }
    if (d.act === 'lnext') this.lineNew();
    if (d.vis) { this.blindVis = d.vis; this.blindIdle(); }
    if (d.bc) this.blindStart(d.bc);
    if (d.act === 'peek' && this.g && !this.over) { this.peeks++; this.b.el.classList.remove('blind', 'blind-opp'); $('vPeeks').textContent = `Hai sbirciato ${this.peeks} ${this.peeks === 1 ? 'volta' : 'volte'}`; const tok = this.tok; setTimeout(() => { if (this.mode === 'blind') this.blindApplyVis(); }, 3000); }
    if (d.act === 'bres' && this.g && !this.over) { this.over = true; this.tok++; this.thinking = false; this.blindApplyVis(); $('vBStatus').textContent = 'Hai abbandonato. Ecco la posizione.'; }
  },
  change() {},
  key(e) {
    if (!$('v-visione').classList.contains('cur') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    if (this.mode === 'color' && this.round) { if (e.key === 'ArrowLeft') { this.colorAnswer('l'); e.preventDefault(); } if (e.key === 'ArrowRight') { this.colorAnswer('d'); e.preventDefault(); } }
    if (this.mode === 'coord' && this.sub === 'name' && this.round && /^[1-4]$/.test(e.key)) { const b = document.querySelectorAll('#vChoices button')[+e.key - 1]; if (b) this.coordAnswer(b.dataset.pick); }
  }
};

// ============ Home: nuove schede ============
const _homeShow = Home.show;
Home.show = function () {
  _homeShow.call(Home);
  const dk = dayKey(new Date()); const dd = S.pz.daily[dk]; const due = S.mine.filter(m => (m.due || 0) <= Date.now()).length;
  const items = [
    ['Risolvi il puzzle del giorno', dd !== undefined, '#puzzle'],
    ['Risolvi 5 puzzle (' + Math.min(5, dayStat('puz')) + '/5)', dayStat('puz') >= 5, '#puzzle'],
    [due ? `Ripassa i tuoi errori (${due} da ripassare)` : 'Ripassa i tuoi errori', due === 0 && S.mine.length > 0 || dayStat('err') >= 3, '#errori'],
    ['Ripassa una variante d\'apertura', dayStat('op') >= 1, '#aperture'],
    ['Gioca una partita contro Stockfish', dayStat('game') >= 1, '#gioca'],
    ['Allena la visualizzazione', dayStat('vis') >= 1, '#visione']
  ];
  $('plan').innerHTML = items.map(([t, d, h]) => `<li class="${d ? 'done' : ''}"><a href="${h}">${esc(t)}</a></li>`).join('');
  $('stPuz').textContent = Math.round(S.pz.r); $('stPuz').previousElementSibling.textContent = 'Punteggio tattico';
  $('stPuz2').textContent = `${S.pz.n} puzzle valutati · serie del giorno: ${PZ.streak()}`;
};

// ============ Avvio ============
UI.init(); Gm.init(); Home.init(); Play.init(); An.init(); Op.init(); Th.init(); Tac.init(); Fin.init(); PZ.init(); ER.init(); VS.init();
addEventListener('hashchange', route); route();
if ('serviceWorker' in navigator && /github\.io$|localhost/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
addEventListener('claude:export', e => e.detail.setRows && e.detail.setRows('#oList', OPENINGS.flatMap(o => o.lines.map(l => ({ Apertura: o.name, Variante: l.name, Mosse: l.moves })))));
