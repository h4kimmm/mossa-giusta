{
// ============ Utilità ============
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IT = { N: 'C', B: 'A', R: 'T', Q: 'D', K: 'R' };
const itSan = s => s ? s.replace(/[NBRQK]/g, c => IT[c]) : '';
const fromIt = s => s.replace(/(^|\s|\.)([CATDR])(?=[a-h1-8x])/g, (m, a, c) => a + ({ C: 'N', A: 'B', T: 'R', D: 'Q', R: 'K' }[c])).replace(/=([CATD])/g, (m, c) => '=' + ({ C: 'N', A: 'B', T: 'R', D: 'Q' }[c]));
const key = fen => fen.split(' ').slice(0, 4).join(' ');
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const DAY = 864e5;
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const wp = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
const score = l => l.mate != null ? (l.mate > 0 ? 10000 - l.mate : -10000 - l.mate) : l.cp;   // punto di vista del Bianco
const wpOf = s => Math.abs(s) >= 9000 ? (s > 0 ? 100 : 0) : wp(s);
function fmt(l) {
  if (!l) return '';
  if (l.mate != null) return (l.mate > 0 ? '#' : '#-') + Math.abs(l.mate);
  const v = l.cp / 100; return (v > 0 ? '+' : '') + v.toFixed(2);
}
function uciMove(c, u) { return c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || 'q' }); }
function pvSan(fen, pv, n = 8) {
  const c = new Chess(fen); const out = []; const fw = fen.split(' ');
  let num = +fw[5], white = fw[1] === 'w';
  for (const u of pv.slice(0, n)) {
    const m = uciMove(c, u); if (!m) break;
    out.push((white ? num + '. ' : (out.length ? '' : num + '… ')) + itSan(m.san));
    if (!white) num++; white = !white;
  }
  return out.join(' ');
}
function sanToUci(fen, san) { const c = new Chess(fen); const m = c.move(san, { sloppy: true }); return m ? m.from + m.to + (m.promotion || '') : null; }

// ============ Salvataggio ============
let S;
try { S = JSON.parse(localStorage.getItem('mossagiusta.v1') || 'null'); } catch (e) { S = null; }
S = Object.assign({ games: [], puz: {}, ops: {}, mine: [], eg: {}, lvl: 3, color: 'w', day: {}, cur: null }, S || {});
function save() { try { localStorage.setItem('mossagiusta.v1', JSON.stringify(S)); } catch (e) {} }
function dayStat(k, inc) { const d = today(); if (!S.day[d]) S.day = { [d]: {} }; if (inc) { S.day[d][k] = (S.day[d][k] || 0) + inc; save(); } return S.day[d][k] || 0; }

// ============ Motore Stockfish ============
class Engine {
  constructor(url) {
    this.ok = false; this.cur = null; this.next = null; this.opt = {}; this.listeners = [];
    this.readyP = new Promise(r => this._r = r);
    try {
      this.w = new Worker(url);
      this.w.onmessage = e => this.line(String(e.data));
      this.w.onerror = () => this.status('error');
      this.send('uci');
    } catch (e) { this.status('error'); }
  }
  status(s) { this.state = s; this.listeners.forEach(f => f(s)); }
  send(c) { this.w && this.w.postMessage(c); }
  line(l) {
    if (l === 'uciok') { this.send('setoption name Hash value 32'); this.send('isready'); return; }
    if (l === 'readyok') { if (!this.ok) { this.ok = true; this._r(); this.status('ready'); } this.pump(); return; }
    const j = this.cur; if (!j) return;
    if (l.startsWith('info') && l.includes(' pv ') && l.includes(' score ')) {
      const t = l.split(' '); const g = k => t[t.indexOf(k) + 1];
      const sign = j.turn === 'w' ? 1 : -1;
      const mp = l.includes(' multipv ') ? +g('multipv') : 1;
      const ln = { depth: +g('depth'), pv: t.slice(t.indexOf('pv') + 1) };
      if (g('score') === 'mate') ln.mate = sign * +t[t.indexOf('score') + 2]; else ln.cp = sign * +t[t.indexOf('score') + 2];
      if (ln.mate === 0) ln.mate = j.turn === 'w' ? -0.0001 : 0.0001;
      j.res.lines[mp - 1] = ln; j.res.depth = ln.depth;
      if (j.onInfo) j.onInfo(j.res);
    } else if (l.startsWith('bestmove')) {
      j.res.best = l.split(' ')[1]; j.res.cancelled = !!j.stopping; this.cur = null; j.resolve(j.res); this.pump();
    }
  }
  setopt(n, v) { if (this.opt[n] !== v) { this.opt[n] = v; this.send('setoption name ' + n + ' value ' + v); } }
  pump() {
    if (this.cur || !this.next || !this.ok) return;
    const j = this.cur = this.next; this.next = null;
    this.setopt('MultiPV', j.o.multipv || 1); this.setopt('Skill Level', j.o.skill ?? 20);
    this.send('position fen ' + j.fen);
    let go = 'go'; if (j.o.depth) go += ' depth ' + j.o.depth; if (j.o.movetime) go += ' movetime ' + j.o.movetime; if (go === 'go') go += ' depth 14';
    this.send(go);
  }
  run(fen, o = {}) {
    return new Promise(resolve => {
      const j = { fen, o, resolve, onInfo: o.onInfo, turn: fen.split(' ')[1], res: { lines: [], best: null, fen } };
      if (this.next) this.next.resolve({ lines: [], cancelled: true, fen: this.next.fen });
      this.next = j;
      if (this.cur) { if (!this.cur.stopping) { this.cur.stopping = true; this.send('stop'); } } else this.pump();
    });
  }
  stop() {
    if (this.next) { this.next.resolve({ lines: [], cancelled: true }); this.next = null; }
    if (this.cur && !this.cur.stopping) { this.cur.stopping = true; this.send('stop'); }
  }
}
const engine = new Engine('stockfish-19-lite-single.js');
engine.listeners.push(s => { $('engHome').textContent = s === 'ready' ? 'Stockfish 19 è pronto nel tuo browser.' : 'Il motore non si è caricato: prova con un browser aggiornato (Chrome, Edge, Firefox o Safari).'; });

// ============ Aspetto: temi, pezzi, suoni ============
const UI = {
  s: Object.assign({ ui: 'auto', board: 'legno', pieces: 'cburnett', coords: true, anim: true, sound: true, snd: 'legno' }, (() => { try { return JSON.parse(localStorage.getItem('mossagiusta.ui') || '{}'); } catch (e) { return {}; } })()),
  UIS: [['auto', 'Automatico', ['#0e1014', '#171a21', '#ff6b3d']], ['notte', 'Notte', ['#0e1014', '#171a21', '#ff6b3d']], ['chiaro', 'Chiaro', ['#f4f5f8', '#ffffff', '#e8552b']], ['legno', 'Legno', ['#fbf8f3', '#3a281b', '#c8432c']], ['oceano', 'Oceano', ['#081521', '#0f2335', '#2ec4b6']], ['carbone', 'Carbone', ['#000000', '#111111', '#facc15']]],
  BOARDS: [['legno', 'Legno', '#f0d9b5', '#b58863'], ['verde', 'Verde', '#eeeed2', '#769656'], ['blu', 'Blu', '#dee3e6', '#8ca2ad'], ['marmo', 'Marmo', '#e8e8e8', '#a3a3a3'], ['corallo', 'Corallo', '#f5e3d7', '#d98c74'], ['viola', 'Viola', '#ece4f2', '#9a7fb3'], ['menta', 'Menta', '#e6f2ea', '#7fae94'], ['torneo', 'Torneo', '#f2f2e6', '#4d7a5a'], ['notte', 'Notte', '#9fa8b8', '#4b5568']],
  PIECES: [['cburnett', 'Classico'], ['merida', 'Merida'], ['staunty', 'Staunty'], ['maestro', 'Maestro'], ['california', 'California'], ['chessnut', 'Chessnut'], ['fantasy', 'Fantasy'], ['celtic', 'Celtico'], ['spatial', 'Spaziale'], ['pixel', 'Pixel'], ['shapes', 'Forme']],
  init() {
    $('openSet').onclick = () => this.open(); $('openMenu').onclick = () => this.open(); $('closeSet').onclick = () => this.close(); $('scrim').onclick = () => this.close();
    addEventListener('keydown', e => { if (e.key === 'Escape') this.close(); });
    $('setUi').innerHTML = this.UIS.map(([k, n, c]) => `<button class="opt" data-k="${k}"><span class="ui" style="background:${c[0]}"><b style="background:${c[1]};height:70%"></b><b style="background:${c[2]};height:40%"></b><b style="background:${c[1]};height:90%"></b></span>${n}</button>`).join('');
    $('setBoard').innerHTML = this.BOARDS.map(([k, n, a, b]) => `<button class="opt" data-k="${k}"><span class="mini">${[a, b, a, b, b, a, b, a].map(c => `<i style="background:${c}"></i>`).join('')}</span>${n}</button>`).join('');
    $('setPieces').innerHTML = this.PIECES.map(([k, n]) => `<button class="opt pv-${k}" data-k="${k}"><span class="pcs"><span><i class="pc wN"></i></span><span><i class="pc bK"></i></span></span>${n}</button>`).join('');
    $('setUi').onclick = e => { const b = e.target.closest('[data-k]'); if (b) this.put('ui', b.dataset.k); };
    $('setBoard').onclick = e => { const b = e.target.closest('[data-k]'); if (b) this.put('board', b.dataset.k); };
    $('setPieces').onclick = e => { const b = e.target.closest('[data-k]'); if (b) this.put('pieces', b.dataset.k); };
    for (const k of ['coords', 'anim', 'sound']) { const el = $('set' + k[0].toUpperCase() + k.slice(1)); el.checked = this.s[k]; el.onchange = () => this.put(k, el.checked); }
    $('setSnd').value = this.s.snd; $('setSnd').onchange = () => { this.put('snd', $('setSnd').value); sfx('move'); };
    new MutationObserver(() => { if (this.s.ui === 'auto') this.apply(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    this.apply();
  },
  put(k, v) { this.s[k] = v; try { localStorage.setItem('mossagiusta.ui', JSON.stringify(this.s)); } catch (e) {} this.apply(); },
  apply() {
    const r = document.documentElement, s = this.s;
    let ui = s.ui; if (ui === 'auto') ui = r.dataset.theme === 'light' || (!r.dataset.theme && matchMedia('(prefers-color-scheme: light)').matches) ? 'chiaro' : 'notte';
    if (ui === 'notte') delete r.dataset.ui; else r.dataset.ui = ui;
    if (s.board === 'legno') delete r.dataset.board; else r.dataset.board = s.board;
    const href = 'pieces/' + s.pieces + '.css'; if ($('pieceCss').getAttribute('href') !== href) $('pieceCss').setAttribute('href', href);
    document.body.classList.toggle('nocoords', !s.coords);
    for (const [id, k] of [['setUi', 'ui'], ['setBoard', 'board'], ['setPieces', 'pieces']]) $(id).querySelectorAll('[data-k]').forEach(b => b.classList.toggle('on', b.dataset.k === s[k]));
  },
  open() { $('drawer').classList.add('open'); $('scrim').classList.add('open'); },
  close() { $('drawer').classList.remove('open'); $('scrim').classList.remove('open'); }
};
let actx = null;
addEventListener('pointerdown', () => { try { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch (e) {} }, { once: false, passive: true });
function sfx(kind) {
  if (!UI.s.sound || !actx || actx.state !== 'running') return;
  try {
    const soft = UI.s.snd === 'morbido', out = actx.createGain(); out.gain.value = soft ? .55 : .8; out.connect(actx.destination);
    // colpo di legno: tonfo grave + risonanze brevi + piccolo clic
    const knock = (t, k) => {
      const o = actx.createOscillator(), g = actx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime((soft ? 150 : 210) * k, t); o.frequency.exponentialRampToValueAtTime((soft ? 85 : 115) * k, t + .045);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.9, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + (soft ? .13 : .09));
      o.connect(g).connect(out); o.start(t); o.stop(t + .16);
      for (const [f, a, d] of soft ? [[480, .14, .05], [1040, .05, .03]] : [[640, .22, .05], [1380, .1, .03], [2350, .04, .018]]) {
        const m = actx.createOscillator(), mg = actx.createGain(); m.frequency.value = f * k;
        mg.gain.setValueAtTime(a, t); mg.gain.exponentialRampToValueAtTime(.0001, t + d); m.connect(mg).connect(out); m.start(t); m.stop(t + d + .02);
      }
      const n = actx.createBuffer(1, Math.floor(actx.sampleRate * .012), actx.sampleRate), nd = n.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * (1 - i / nd.length) ** 2;
      const src = actx.createBufferSource(), bp = actx.createBiquadFilter(), ng = actx.createGain(); src.buffer = n; bp.type = 'bandpass'; bp.frequency.value = soft ? 1600 : 2600; bp.Q.value = 1.1; ng.gain.value = soft ? .12 : .28;
      src.connect(bp).connect(ng).connect(out); src.start(t);
    };
    const t = actx.currentTime + .005;
    if (kind === 'cap') { knock(t, 1.08); knock(t + .045, .92); } else knock(t, 1);
    if (kind === 'check') { const b = actx.createOscillator(), bg = actx.createGain(); b.type = 'triangle'; b.frequency.value = 1320; bg.gain.setValueAtTime(.0001, t + .03); bg.gain.exponentialRampToValueAtTime(.08, t + .04); bg.gain.exponentialRampToValueAtTime(.0001, t + .4); b.connect(bg).connect(out); b.start(t + .03); b.stop(t + .45); }
  } catch (e) {}
}

// ============ Le mie partite: import da Chess.com e Lichess ============
const Gm = {
  d: (() => { try { return JSON.parse(localStorage.getItem('mossagiusta.games') || 'null'); } catch (e) { return null; } })() || { cc: '', li: '', games: [], at: 0 },
  f: 'all',
  init() {
    $('gCc').value = this.d.cc; $('gLi').value = this.d.li;
    $('gSync').onclick = () => this.sync(true);
    $('gFilter').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; this.f = b.dataset.f; $('gFilter').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.render(); };
    $('gList').addEventListener('click', e => { const b = e.target.closest('[data-g]'); if (!b) return; const g = this.d.games.find(x => x.id === b.dataset.g); if (!g) return; $('aPgn').value = g.pgn; $('aMe').value = g.me; if (An.loadPgn(g.pgn, g.me)) { An.ext = g.acc ? { ...g.acc, src: g.src === 'cc' ? 'Chess.com' : 'Lichess' } : null; location.hash = 'analisi'; setTimeout(() => An.analyse(), 80); } });
  },
  save() { try { localStorage.setItem('mossagiusta.games', JSON.stringify(this.d)); } catch (e) {} },
  show() { this.render(); if ((this.d.cc || this.d.li) && Date.now() - this.d.at > 5 * 60e3) this.sync(false); },
  err(m) { $('gErr').hidden = !m; $('gErr').textContent = m || ''; },
  async getJson(url, nd) {
    const r = await fetch(url, nd ? { headers: { Accept: 'application/x-ndjson' } } : {});
    if (r.status === 404) throw new Error('404'); if (!r.ok) throw new Error('http ' + r.status);
    if (nd) return (await r.text()).split('\n').filter(Boolean).map(l => JSON.parse(l));
    return r.json();
  },
  async sync(manual) {
    const cc = $('gCc').value.trim(), li = $('gLi').value.trim();
    if (!/^[\w-]{0,40}$/.test(cc) || !/^[\w-]{0,40}$/.test(li)) return this.err('Il nome utente contiene caratteri non validi.');
    if (!cc && !li) return this.err('Inserisci almeno un nome utente.');
    this.err(''); $('gSync').disabled = true; $('gWhen').textContent = 'Scarico le partite…';
    const out = []; const errs = [];
    if (cc) try {
      const a = await this.getJson('https://api.chess.com/pub/player/' + encodeURIComponent(cc.toLowerCase()) + '/games/archives');
      for (const u of (a.archives || []).slice(-3).reverse()) {
        if (!/^https:\/\/api\.chess\.com\/pub\/player\//.test(u)) continue;
        const m = await this.getJson(u);
        for (const g of m.games || []) { if (g.rules !== 'chess' || !g.pgn) continue; out.push(this.fromCc(g, cc)); }
      }
    } catch (e) { errs.push(e.message === '404' ? `Utente Chess.com «${cc}» non trovato.` : 'Chess.com non risponde.'); this.net = this.net || e instanceof TypeError; }
    if (li) try {
      const gs = await this.getJson('https://lichess.org/api/games/user/' + encodeURIComponent(li) + '?max=60&pgnInJson=true&opening=true&accuracy=true', true);
      for (const g of gs) if (g.variant === 'standard' && g.pgn) out.push(this.fromLi(g, li));
    } catch (e) { errs.push(e.message === '404' ? `Utente Lichess «${li}» non trovato.` : 'Lichess non risponde.'); this.net = this.net || e instanceof TypeError; }
    $('gSync').disabled = false;
    if (this.net && !out.length) { this.net = false; $('gWhen').textContent = ''; return this.err('Non riesco a collegarmi a Chess.com o Lichess da qui. L\'import automatico funziona nella versione del sito su GitHub Pages; in questa versione puoi incollare il PGN in Analisi.'); }
    this.net = false;
    if (errs.length) this.err(errs.join(' '));
    if (out.length || !errs.length) { out.sort((a, b) => b.t - a.t); this.d = { cc, li, games: out.slice(0, 150), at: Date.now() }; this.save(); }
    this.render();
  },
  ccRes(g) { return g.white.result === 'win' ? '1-0' : g.black.result === 'win' ? '0-1' : '1/2-1/2'; },
  fromCc(g, me) {
    const meW = g.white.username.toLowerCase() === me.toLowerCase(); const eco = (g.pgn.match(/\[ECOUrl "[^"]*\/openings\/([^"]+)"\]/) || [])[1];
    return { src: 'cc', id: 'cc' + (g.uuid || g.end_time), url: String(g.url || ''), pgn: g.pgn, t: g.end_time * 1000, tc: g.time_class, w: { n: g.white.username, r: g.white.rating }, b: { n: g.black.username, r: g.black.rating }, res: this.ccRes(g), me: meW ? 'w' : 'b', acc: g.accuracies ? { w: g.accuracies.white, b: g.accuracies.black } : null, op: eco ? this.ccOp(eco) : '' };
  },
  ccOp(slug) { return decodeURIComponent(slug).replace(/-?\d+\.+.*$/, '').replace(/\.+$/, '').replace(/-/g, ' ').trim(); },
  fromLi(g, me) {
    const P = g.players, nm = p => (p.user && p.user.name) || (p.aiLevel ? 'Stockfish ' + p.aiLevel : 'Anonimo');
    const meW = nm(P.white).toLowerCase() === me.toLowerCase();
    return { src: 'li', id: 'li' + g.id, url: 'https://lichess.org/' + g.id, pgn: g.pgn, t: g.lastMoveAt || g.createdAt, tc: g.speed === 'correspondence' ? 'daily' : g.speed === 'ultraBullet' ? 'bullet' : g.speed, w: { n: nm(P.white), r: P.white.rating }, b: { n: nm(P.black), r: P.black.rating }, res: g.winner === 'white' ? '1-0' : g.winner === 'black' ? '0-1' : '1/2-1/2', me: meW ? 'w' : 'b', acc: P.white.analysis ? { w: P.white.analysis.accuracy, b: P.black.analysis && P.black.analysis.accuracy } : null, op: g.opening ? g.opening.name : '' };
  },
  score(g) { return g.res === '1/2-1/2' ? .5 : (g.res === '1-0') === (g.me === 'w') ? 1 : 0; },
  render() {
    const d = this.d; $('gWhen').textContent = d.at ? 'Aggiornato ' + new Date(d.at).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';
    const gs = d.games.filter(g => this.f === 'all' || g.tc === this.f);
    if (!d.games.length) { $('gStats').hidden = true; return; }
    $('gList').innerHTML = gs.length ? gs.slice(0, 60).map(g => {
      const sc = this.score(g), opp = g.me === 'w' ? g.b : g.w, mine = g.me === 'w' ? g.w : g.b;
      const acc = g.acc && g.acc[g.me] != null ? ' · precisione ' + Number(g.acc[g.me]).toFixed(1) + '%' : '';
      return `<div class="game"><div class="res ${sc === 1 ? 'w' : sc === 0 ? 'l' : 'd'}">${sc === 1 ? 'V' : sc === 0 ? 'P' : '½'}</div>
        <div><div class="who">${g.me === 'w' ? '○' : '●'} contro ${esc(opp.n)} (${esc(opp.r || '?')})</div>
        <div class="meta">${esc(new Date(g.t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }))} · ${esc(g.tc || '')} · ${g.src === 'cc' ? 'Chess.com' : 'Lichess'}${esc(acc)}${g.op ? ' · ' + esc(g.op) : ''}</div></div>
        <div class="act"><button class="pri" data-g="${esc(g.id)}">Analizza</button></div></div>`;
    }).join('') : '<p class="mute">Nessuna partita in questa cadenza.</p>';
    // statistiche
    const W = gs.filter(g => this.score(g) === 1).length, D = gs.filter(g => this.score(g) === .5).length, L = gs.length - W - D;
    const col = c => { const x = gs.filter(g => g.me === c); return x.length ? Math.round(x.reduce((a, g) => a + this.score(g), 0) / x.length * 100) + '%' : '–'; };
    const rt = {}; for (const g of d.games) { const k = (g.src === 'cc' ? 'Chess.com ' : 'Lichess ') + g.tc; if (!(k in rt)) rt[k] = (g.me === 'w' ? g.w : g.b).r; }
    const ops = {}; for (const g of gs) if (g.op) { const k = g.op.split(':')[0].trim(); (ops[k] = ops[k] || []).push(this.score(g)); }
    const top = Object.entries(ops).sort((a, b) => b[1].length - a[1].length).slice(0, 6);
    $('gStats').hidden = false;
    $('gStats').innerHTML = `<h3>Statistiche (${gs.length} partite)</h3>
      <div class="statrow"><div class="card"><div class="small mute">Vinte</div><div class="big" style="color:var(--best)">${W}</div></div><div class="card"><div class="small mute">Patte</div><div class="big" style="color:var(--mute)">${D}</div></div><div class="card"><div class="small mute">Perse</div><div class="big" style="color:var(--blun)">${L}</div></div></div>
      <p class="small" style="margin-top:12px">Punteggio col Bianco <b>${col('w')}</b> · col Nero <b>${col('b')}</b></p>
      <p class="small mute" style="margin:6px 0 4px">Punteggio attuale</p><div class="row">${Object.entries(rt).map(([k, v]) => `<span class="tag" style="background:var(--chip);color:var(--ink)">${esc(k)}: ${esc(v || '?')}</span>`).join('')}</div>
      ${top.length ? `<p class="small mute" style="margin:12px 0 4px">Le tue aperture più giocate</p>${top.map(([k, a]) => { const p = Math.round(a.reduce((x, y) => x + y, 0) / a.length * 100); return `<div class="small" style="margin:6px 0"><div class="row" style="justify-content:space-between"><span>${esc(k)}</span><span class="mute">${a.length} partite · ${p}%</span></div><div class="prog"><b style="width:${p}%;background:${p >= 50 ? 'var(--best)' : 'var(--blun)'}"></b></div></div>`; }).join('')}` : ''}`;
  }
};

// ============ Scacchiera ============
const PIECE = p => (p.color) + p.type.toUpperCase();
class Board {
  constructor(el, o = {}) {
    this.el = el; el.classList.add('board'); this.o = o; this.orient = 'w'; this.fen = START; this.sel = null; this.arrows = []; this.last = null; this.hint = null;
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('pointermove', e => this.move(e));
    el.addEventListener('pointerup', e => this.up(e));
    el.addEventListener('pointercancel', () => this.cancelDrag());
    this.set(START);
  }
  set(fen, o = {}) {
    const prev = this.c, nl = o.last;
    this.anim = null;
    if (prev && nl && fen !== this.fen && prev.get(nl[0]) && !new Chess(fen).get(nl[0])) {
      if (UI.s.anim && !this.noAnim) this.anim = nl;
      const cnt = c => c.board().flat().filter(Boolean).length; const nc = new Chess(fen);
      sfx(nc.in_check() ? 'check' : cnt(nc) < cnt(prev) ? 'cap' : 'move');
    }
    this.noAnim = false;
    this.fen = fen; this.c = new Chess(fen); this.last = o.last !== undefined ? o.last : this.last; this.arrows = o.arrows || []; this.sel = null; this.hint = o.hint || null;
    this.legal = this.c.moves({ verbose: true }); this.render();
  }
  flip(c) { this.orient = c || (this.orient === 'w' ? 'b' : 'w'); this.render(); }
  sqAt(r, f) { return this.orient === 'w' ? 'abcdefgh'[f] + (8 - r) : 'abcdefgh'[7 - f] + (r + 1); }
  xy(sq) { const f = sq.charCodeAt(0) - 97, r = +sq[1]; return this.orient === 'w' ? [f, 8 - r] : [7 - f, r - 1]; }
  canMove() { const t = this.c.turn(); return this.o.canMove ? this.o.canMove(t) : true; }
  render() {
    const dests = this.sel ? this.legal.filter(m => m.from === this.sel).map(m => m.to) : [];
    const chk = this.c.in_check() ? this.findKing(this.c.turn()) : null;
    let h = '';
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const sq = this.sqAt(r, f), p = this.c.get(sq), dark = (r + f) % 2 === 1;
      let cls = 'sq' + (dark ? ' d' : '');
      if (this.last && (this.last[0] === sq || this.last[1] === sq)) cls += ' last';
      if (this.sel === sq) cls += ' sel';
      if (chk === sq) cls += ' chk';
      if (dests.includes(sq)) cls += p ? ' cap' : ' dot';
      if (this.hint === sq) cls += ' hintsq';
      h += `<div class="${cls}" data-sq="${sq}">`;
      if (f === 0) h += `<span class="co r">${sq[1]}</span>`;
      if (r === 7) h += `<span class="co f">${sq[0]}</span>`;
      if (p) h += `<div class="pc ${PIECE(p)}"></div>`;
      h += '</div>';
    }
    if (this.arrows.length) {
      h += '<svg viewBox="0 0 800 800"><defs>' + ['g', 'b', 'r', 'y'].map(k => `<marker id="ah${k}${this.uid()}" markerWidth="4" markerHeight="4" refX="2.2" refY="2" orient="auto"><path d="M0,0 L4,2 L0,4z" fill="${ARC[k]}"/></marker>`).join('') + '</defs>';
      for (const a of this.arrows) {
        const [x1, y1] = this.xy(a.from), [x2, y2] = this.xy(a.to);
        const cx1 = x1 * 100 + 50, cy1 = y1 * 100 + 50, cx2 = x2 * 100 + 50, cy2 = y2 * 100 + 50;
        const len = Math.hypot(cx2 - cx1, cy2 - cy1), k = (len - 34) / len;
        h += `<line x1="${cx1}" y1="${cy1}" x2="${cx1 + (cx2 - cx1) * k}" y2="${cy1 + (cy2 - cy1) * k}" stroke="${ARC[a.c || 'g']}" stroke-width="${a.w || 15}" stroke-linecap="round" opacity=".82" marker-end="url(#ah${a.c || 'g'}${this.uid()})"/>`;
      }
      h += '</svg>';
    }
    this.el.innerHTML = h;
    if (this.anim) {
      const [f, t] = this.anim; this.anim = null; const pc = this.el.querySelector(`[data-sq="${t}"] .pc`);
      if (pc) { const [x1, y1] = this.xy(f), [x2, y2] = this.xy(t); pc.style.transform = `translate(${(x1 - x2) * 100}%,${(y1 - y2) * 100}%)`; pc.style.zIndex = 3;
        requestAnimationFrame(() => requestAnimationFrame(() => { pc.classList.add('mv'); pc.style.transform = ''; })); }
    }
  }
  uid() { return this._uid || (this._uid = Math.random().toString(36).slice(2, 7)); }
  findKing(col) { for (const m of 'abcdefgh') for (let r = 1; r <= 8; r++) { const p = this.c.get(m + r); if (p && p.type === 'k' && p.color === col) return m + r; } }
  sqFromEvent(e) {
    const b = this.el.getBoundingClientRect(); const f = Math.floor((e.clientX - b.left) / b.width * 8), r = Math.floor((e.clientY - b.top) / b.height * 8);
    if (f < 0 || f > 7 || r < 0 || r > 7) return null; return this.sqAt(r, f);
  }
  down(e) {
    if (e.button > 0 || this.promoOpen) return;
    const sq = this.sqFromEvent(e); if (!sq) return;
    const p = this.c.get(sq);
    if (this.sel && this.sel !== sq && this.legal.some(m => m.from === this.sel && m.to === sq)) { this.try(this.sel, sq); return; }
    if (p && p.color === this.c.turn() && this.canMove() && this.legal.some(m => m.from === sq)) {
      this.wasSel = this.sel === sq; this.sel = sq; this.render();
      this.drag = { sq, x: e.clientX, y: e.clientY, moved: false, piece: PIECE(p) };
      this.el.setPointerCapture(e.pointerId);
    } else if (this.sel) { this.sel = null; this.render(); }
  }
  move(e) {
    const d = this.drag; if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return;
    const b = this.el.getBoundingClientRect();
    if (!d.moved) {
      d.moved = true; d.g = document.createElement('div'); d.g.className = 'ghost pc ' + d.piece; d.g.style.width = d.g.style.height = b.width / 8 + 'px'; d.g.style.inset = 'auto';
      this.el.appendChild(d.g); const orig = this.el.querySelector(`[data-sq="${d.sq}"] .pc`); orig && orig.classList.add('drag');
    }
    d.g.style.left = (e.clientX - b.left) + 'px'; d.g.style.top = (e.clientY - b.top) + 'px';
  }
  up(e) {
    const d = this.drag; if (!d) return; this.drag = null;
    if (d.moved) {
      d.g.remove(); const to = this.sqFromEvent(e);
      if (to && to !== d.sq && this.legal.some(m => m.from === d.sq && m.to === to)) { this.noAnim = true; this.try(d.sq, to); return; }
      this.render();
    } else if (this.wasSel) { this.sel = null; this.render(); }
  }
  cancelDrag() { if (this.drag && this.drag.g) this.drag.g.remove(); this.drag = null; this.render(); }
  async try(from, to) {
    const ms = this.legal.filter(m => m.from === from && m.to === to); if (!ms.length) return;
    let promo;
    if (ms[0].promotion) { promo = await this.askPromo(this.c.turn()); if (!promo) { this.sel = null; this.render(); return; } }
    this.sel = null;
    if (this.o.onMove) this.o.onMove(from, to, promo); else this.render();
  }
  askPromo(col) {
    return new Promise(res => {
      this.promoOpen = true; const d = document.createElement('div'); d.className = 'promo';
      d.innerHTML = '<div>' + ['q', 'r', 'b', 'n'].map(p => `<button data-p="${p}" aria-label="${{ q: 'Donna', r: 'Torre', b: 'Alfiere', n: 'Cavallo' }[p]}"><span class="pc ${col}${p.toUpperCase()}"></span></button>`).join('') + '</div>';
      d.addEventListener('pointerdown', e => { e.stopPropagation(); const b = e.target.closest('button'); this.promoOpen = false; d.remove(); res(b ? b.dataset.p : null); });
      this.el.appendChild(d);
    });
  }
  flash(ok) { const c = ok ? 'ok' : 'shake'; this.el.classList.remove(c); void this.el.offsetWidth; this.el.classList.add(c); setTimeout(() => this.el.classList.remove(c), ok ? 700 : 400); }
}
const ARC = { g: '#15803d', b: '#2563eb', r: '#dc2626', y: '#d4a017' };

function setEvBar(el, l, turnFen) {
  if (!l) return; const s = score(l); const w = wpOf(s);
  el.querySelector('b').style.height = w + '%';
  const t = el.querySelector('span'); if (t) { t.textContent = fmt(l).replace('+', ''); t.style.top = w > 50 ? 'auto' : '2px'; t.style.bottom = w > 50 ? '2px' : 'auto'; t.style.color = w > 50 ? '#555' : '#ccc'; }
}

// ============ Riconoscimento aperture ============
const BOOK = new Map();
for (const o of OPENINGS) for (const l of o.lines) {
  const c = new Chess(); let ply = 0;
  for (const m of l.moves.split(' ')) { c.move(m); ply++; const k = key(c.fen()); const e = BOOK.get(k) || { ply, list: [] }; e.list.push({ o, l }); BOOK.set(k, e); }
}
const GEN_SAN = {
  'e4': 'Apertura di Pedone di Re', 'd4': 'Apertura di Pedone di Donna', 'c4': 'Apertura Inglese', 'Nf3': 'Apertura Réti', 'f4': 'Apertura Bird',
  'e4 e5': 'Partita Aperta', 'e4 e5 Nf3': 'Partita Aperta', 'e4 e5 Nf3 Nc6': 'Partita Aperta', 'e4 e5 Nf3 d6': 'Difesa Philidor', 'e4 e5 Nf3 Nf6': 'Difesa Petrov',
  'e4 e5 Nf3 Nc6 Bc4': 'Partita Italiana', 'e4 e5 Nf3 Nc6 Bc4 Bc5': 'Partita Italiana: Giuoco Piano', 'e4 e5 Nf3 Nc6 Bc4 Nf6': 'Difesa dei Due Cavalli',
  'e4 e5 Nf3 Nc6 Bb5': 'Partita Spagnola', 'e4 e5 Nf3 Nc6 d4': 'Partita Scozzese', 'e4 e5 Nf3 Nc6 Nc3 Nf6': 'Partita dei Quattro Cavalli',
  'e4 e5 Bc4': "Apertura d'Alfiere", 'e4 e5 Nc3': 'Partita Viennese', 'e4 e5 f4': 'Gambetto di Re', 'e4 e5 d4': 'Partita del Centro', 'e4 e5 Nf3 f6': 'Difesa Damiano',
  'e4 c5': 'Difesa Siciliana', 'e4 c5 Nf3': 'Difesa Siciliana', 'e4 c5 c3': 'Siciliana Alapin', 'e4 c5 Nc3': 'Siciliana Chiusa', 'e4 c5 d4': 'Gambetto Morra',
  'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3': 'Siciliana aperta', 'e4 c5 Nf3 Nc6': 'Difesa Siciliana', 'e4 c5 Nf3 e6': 'Difesa Siciliana',
  'e4 e6': 'Difesa Francese', 'e4 c6': 'Difesa Caro-Kann', 'e4 d5': 'Difesa Scandinava', 'e4 Nf6': 'Difesa Alekhine', 'e4 d6': 'Difesa Pirc', 'e4 g6': 'Difesa Moderna',
  'e4 e6 d4 d5': 'Difesa Francese', 'e4 c6 d4 d5': 'Difesa Caro-Kann',
  'd4 d5': 'Partita di Donna', 'd4 d5 c4': 'Gambetto di Donna', 'd4 d5 c4 e6': 'Gambetto di Donna Rifiutato', 'd4 d5 c4 c6': 'Difesa Slava', 'd4 d5 c4 dxc4': 'Gambetto di Donna Accettato',
  'd4 d5 Bf4': 'Sistema Londra', 'd4 Nf6 Bf4': 'Sistema Londra', 'd4 d5 Nf3': 'Partita di Donna', 'd4 Nf6': 'Difesa Indiana', 'd4 Nf6 c4': 'Difesa Indiana',
  'd4 Nf6 c4 g6': 'Difesa Est-Indiana', 'd4 Nf6 c4 e6': 'Difesa Indiana', 'd4 Nf6 c4 e6 Nc3 Bb4': 'Difesa Nimzo-Indiana', 'd4 Nf6 c4 e6 Nf3 b6': 'Difesa Ovest-Indiana',
  'd4 Nf6 c4 g6 Nc3 d5': 'Difesa Grünfeld', 'd4 Nf6 c4 c5': 'Difesa Benoni', 'd4 Nf6 c4 e5': 'Gambetto Budapest', 'd4 f5': 'Difesa Olandese', 'd4 e5': 'Gambetto Englund',
  'f4 e5': 'Gambetto From', 'c4 e5': 'Apertura Inglese', 'c4 Nf6': 'Apertura Inglese', 'c4 c5': 'Apertura Inglese simmetrica'
};
const GEN = new Map();
for (const [s, n] of Object.entries(GEN_SAN)) { const c = new Chess(); if (s.split(' ').every(m => c.move(m))) GEN.set(key(c.fen()), n); }
function nameAt(fen) {
  const b = BOOK.get(key(fen));
  if (b) {
    const os = new Set(b.list.map(x => x.o)); const ls = new Set(b.list.map(x => x.l));
    if (os.size === 1) { const o = b.list[0].o; return ls.size === 1 ? o.name + ': ' + b.list[0].l.name : o.name; }
  }
  return GEN.get(key(fen)) || null;
}
function openingName(fens) { let best = null; for (const f of fens) { const n = nameAt(f); if (n) best = n; } return best; }

// ============ Router ============
const views = ['home', 'gioca', 'analisi', 'partite', 'aperture', 'teoria', 'tattiche', 'finali', 'impara'];
function route() {
  let v = location.hash.slice(1); const th = v.startsWith('teoria-') ? v.slice(7) : null; if (th) v = 'teoria'; if (!views.includes(v)) v = 'home';
  views.forEach(x => $('v-' + x).classList.toggle('cur', x === v));
  document.querySelectorAll('#nav a, #tabbar a').forEach(a => a.classList.toggle('cur', a.getAttribute('href') === '#' + v || a.dataset.v === v));
  $('openMenu').classList.toggle('cur', ['aperture', 'teoria', 'tattiche', 'finali', 'impara'].includes(v)); UI.close();
  if (v === 'teoria') Th.show(th || 'siciliana');
  if (!An.running) engine.stop();
  const fn = { partite: () => Gm.show(), home: Home.show, gioca: Play.show, analisi: An.show, aperture: Op.show, tattiche: Tac.show, finali: Fin.show }[v];
  fn && fn(); window.scrollTo(0, 0);
}

// ============ HOME ============
const Home = {
  init() {
    const b = new Board($('heroBoard'), { canMove: () => false });
    const c = new Chess(); 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#'.split(' ').forEach(m => c.move(m));
    b.set(c.fen(), { last: ['d1', 'd8'] });
  },
  show() {
    const solved = Object.values(S.puz).filter(x => x === 1).length;
    const total = TRAPS.length + MATES.length + S.mine.length;
    $('stPuz').textContent = solved; $('stPuz2').textContent = 'su ' + total + ' esercizi disponibili';
    const lines = OPENINGS.flatMap(o => o.lines); const learned = lines.filter(l => (S.ops[l.id] || {}).box >= 3).length;
    const due = lines.filter(l => S.ops[l.id] && S.ops[l.id].due <= Date.now()).length;
    $('stOp').textContent = learned; $('stOp2').textContent = 'su ' + lines.length + (due ? ' · ' + due + ' da ripassare oggi' : '');
    const g = S.games; const W = g.filter(x => x.r === 1).length, D = g.filter(x => x.r === .5).length, L = g.filter(x => x.r === 0).length;
    $('stGames').textContent = g.length; $('stGames2').textContent = g.length ? `${W} vinte · ${D} patte · ${L} perse` : 'Inizia dal livello 3 o 4';
    const items = [
      ['Risolvi 5 tattiche (' + Math.min(5, dayStat('puz')) + '/5)', dayStat('puz') >= 5, '#tattiche'],
      ['Ripassa una variante d\'apertura', dayStat('op') >= 1, '#aperture'],
      ['Gioca una partita contro Stockfish', dayStat('game') >= 1, '#gioca'],
      ['Analizza la partita e salva i tuoi errori', dayStat('an') >= 1, '#analisi'],
      ['Allena un finale', dayStat('eg') >= 1, '#finali']
    ];
    $('plan').innerHTML = items.map(([t, d, h]) => `<li class="${d ? 'done' : ''}"><a href="${h}">${esc(t)}</a></li>`).join('');
  }
};

// ============ GIOCA ============
const LEVELS = [
  { n: 'Principiante', elo: '~600', skill: 0, depth: 1, ms: 50 },
  { n: 'Novizio', elo: '~900', skill: 2, depth: 2, ms: 100 },
  { n: 'Dilettante', elo: '~1100', skill: 4, depth: 4, ms: 150 },
  { n: 'Giocatore di circolo', elo: '~1400', skill: 7, depth: 6, ms: 250 },
  { n: 'Esperto', elo: '~1700', skill: 10, depth: 8, ms: 400 },
  { n: 'Candidato maestro', elo: '~2000', skill: 14, depth: 11, ms: 600 },
  { n: 'Maestro', elo: '~2300', skill: 17, depth: 14, ms: 900 },
  { n: 'Stockfish al massimo', elo: '3000+', skill: 20, depth: 22, ms: 1500 }
];
const Play = {
  init() {
    $('pLevel').innerHTML = LEVELS.map((l, i) => `<option value="${i}">${i + 1}. ${l.n} (${l.elo})</option>`).join('');
    $('pLevel').value = S.lvl; this.color = S.color;
    this.b = new Board($('pBoard'), { canMove: t => !this.over && t === this.me && !this.thinking, onMove: (f, t, p) => this.user(f, t, p) });
    $('pColor').addEventListener('click', e => { const c = e.target.dataset.c; if (c) { this.color = c; this.colBtns(); } });
    $('pNew').onclick = () => this.newGame();
    $('pUndo').onclick = () => this.undo();
    $('pHint').onclick = () => this.hint();
    $('pFlip').onclick = () => this.b.flip();
    $('pResign').onclick = () => { if (!this.over && this.g.history().length) this.finish(0, 'Hai abbandonato.'); };
    $('pAnalyze').onclick = () => { An.loadPgn(this.pgn(), this.me); location.hash = 'analisi'; };
    $('pShowEv').onchange = () => { $('pEv').hidden = !$('pShowEv').checked; this.evalNow(); };
    $('pMoves').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { An.loadPgn(this.pgn(), this.me, +b.dataset.i); location.hash = 'analisi'; } });
    this.colBtns();
    if (S.cur && S.cur.moves) { this.start(S.cur.me, S.cur.lvl, S.cur.moves, S.cur.over); } else this.start('w', S.lvl, []);
  },
  colBtns() { document.querySelectorAll('#pColor [data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === this.color)); },
  newGame() {
    S.lvl = +$('pLevel').value; S.color = this.color;
    const me = this.color === 'r' ? (Math.random() < .5 ? 'w' : 'b') : this.color;
    this.start(me, S.lvl, []);
  },
  start(me, lvl, moves, over) {
    engine.stop(); this.tok = (this.tok || 0) + 1; this.thinking = false;
    this.me = me; this.lvl = lvl; this.g = new Chess(); moves.forEach(m => this.g.move(m)); this.over = !!over; this.counted = !!over;
    this.b.flip(me); this.sync(); this.persist();
    if (this.over) $('pStatus').textContent = 'Partita finita. Puoi analizzarla o iniziarne una nuova.';
    if (!this.over && this.g.turn() !== me) this.engineMove();
  },
  persist() { S.cur = { me: this.me, lvl: this.lvl, moves: this.g.history(), over: this.over }; save(); },
  pgn() {
    const lv = LEVELS[this.lvl]; const h = this.g.history(); const c = new Chess();
    c.header('Event', 'Mossa Giusta', 'White', this.me === 'w' ? 'Tu' : 'Stockfish ' + (this.lvl + 1), 'Black', this.me === 'b' ? 'Tu' : 'Stockfish ' + (this.lvl + 1));
    h.forEach(m => c.move(m)); return c.pgn();
  },
  sync() {
    const h = this.g.history({ verbose: true }); const lm = h[h.length - 1];
    this.b.set(this.g.fen(), { last: lm ? [lm.from, lm.to] : null });
    let rows = ''; for (let i = 0; i < h.length; i += 2) rows += `<span class="n">${i / 2 + 1}.</span><button data-i="${i + 1}">${esc(itSan(h[i].san))}</button>` + (h[i + 1] ? `<button data-i="${i + 2}">${esc(itSan(h[i + 1].san))}</button>` : '<span></span>');
    $('pMoves').innerHTML = rows || '<span></span><span class="mute small" style="grid-column:span 2">Nessuna mossa ancora</span>'; $('pMoves').scrollTop = 1e6;
    const fens = []; const c = new Chess(); h.forEach(m => { c.move(m.san); fens.push(c.fen()); });
    const on = openingName(fens); $('pOpening').textContent = on ? 'Apertura: ' + on : (h.length ? ' ' : 'Livello ' + (this.lvl + 1) + ': ' + LEVELS[this.lvl].n);
    if (!this.over) {
      if (this.g.game_over()) this.checkEnd();
      else $('pStatus').textContent = this.g.turn() === this.me ? (this.g.in_check() ? 'Sei sotto scacco! Tocca a te' : 'Tocca a te') : 'Stockfish sta pensando…';
    }
    $('pUndo').disabled = this.over || h.length < 1; $('pHint').disabled = this.over; $('pResign').disabled = this.over || !h.length;
    this.evalNow();
  },
  evalNow() {
    if (!$('pShowEv').checked || this.thinking) return;
    if (this.g.game_over()) return;
    const tok = this.tok; engine.run(this.g.fen(), { depth: 12 }).then(r => { if (tok === this.tok && r.lines[0]) setEvBar($('pEv'), r.lines[0]); });
  },
  user(f, t, p) {
    if (this.over) return;
    const m = this.g.move({ from: f, to: t, promotion: p }); if (!m) return;
    this.sync(); this.persist();
    if (!this.over && !this.g.game_over()) this.engineMove();
  },
  engineMove() {
    const tok = ++this.tok; this.thinking = true; $('pStatus').textContent = 'Stockfish sta pensando…';
    const lv = LEVELS[this.lvl];
    setTimeout(() => engine.run(this.g.fen(), { skill: lv.skill, depth: lv.depth, movetime: lv.ms }).then(r => {
      if (tok !== this.tok) return; this.thinking = false;
      if (!r.best || r.best === '(none)') return this.sync();
      uciMove(this.g, r.best); this.sync(); this.persist();
    }), 250);
  },
  checkEnd() {
    const g = this.g;
    if (g.in_checkmate()) return this.finish(g.turn() === this.me ? 0 : 1, g.turn() === this.me ? 'Scacco matto: ha vinto Stockfish.' : 'Scacco matto! Hai vinto!');
    if (g.in_stalemate()) return this.finish(.5, 'Patta per stallo.');
    if (g.in_threefold_repetition()) return this.finish(.5, 'Patta per triplice ripetizione.');
    if (g.insufficient_material()) return this.finish(.5, 'Patta per materiale insufficiente.');
    if (g.in_draw()) return this.finish(.5, 'Patta (regola delle 50 mosse).');
  },
  finish(r, msg) {
    this.over = true; this.tok++; engine.stop(); this.thinking = false;
    $('pStatus').textContent = msg + ' Analizzala per scoprire dove migliorare.';
    if (!this.counted) { this.counted = true; S.games.push({ r, lvl: this.lvl, d: Date.now(), pgn: this.pgn() }); S.games = S.games.slice(-50); dayStat('game', 1); }
    this.persist(); $('pUndo').disabled = $('pHint').disabled = $('pResign').disabled = true;
  },
  undo() {
    if (this.over) return; this.tok++; engine.stop(); this.thinking = false;
    this.g.undo(); if (this.g.turn() !== this.me) this.g.undo();
    this.sync(); this.persist(); if (this.g.turn() !== this.me) this.engineMove();
  },
  hint() {
    if (this.over || this.g.turn() !== this.me) return;
    const tok = this.tok; $('pStatus').textContent = 'Cerco la mossa migliore…';
    engine.run(this.g.fen(), { depth: 14 }).then(r => {
      if (tok !== this.tok || !r.best) return; const h = this.g.history({ verbose: true }); const lm = h[h.length - 1];
      this.b.set(this.g.fen(), { last: lm ? [lm.from, lm.to] : null, arrows: [{ from: r.best.slice(0, 2), to: r.best.slice(2, 4), c: 'g' }] });
      const c = new Chess(this.g.fen()); const m = uciMove(c, r.best); $('pStatus').textContent = 'Suggerimento: ' + itSan(m.san);
    });
  },
  show() { Play.sync(); if (!Play.over && !Play.g.game_over() && Play.g.turn() !== Play.me) Play.engineMove(); }
};

// ============ ANALISI ============
const CLS = {
  book: ['Teoria', ''], best: ['Migliore', '★'], excellent: ['Ottima', '!'], good: ['Buona', ''],
  inaccuracy: ['Imprecisione', '?!'], mistake: ['Errore', '?'], blunder: ['Errore grave', '??']
};
const SAMPLE = `[Event "Parigi, Opera"]
[Site "Parigi"]
[Date "1858.??.??"]
[White "Paul Morphy"]
[Black "Duca di Brunswick e Conte Isouard"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`;
const An = {
  init() {
    this.b = new Board($('aBoard'), { onMove: (f, t, p) => this.user(f, t, p) });
    this.reset(START);
    $('aFirst').onclick = () => this.go(0); $('aPrev').onclick = () => this.go(this.ix - 1);
    $('aNext').onclick = () => this.go(this.ix + 1); $('aLast').onclick = () => this.go(this.len() - 1);
    $('aFlip').onclick = () => { this.b.flip(); this.draw(); };
    $('aBack').onclick = () => { this.v = null; this.go(this.base); };
    $('aRun').onclick = () => { if (this.loadPgn($('aPgn').value.trim(), $('aMe').value || null)) this.analyse(); };
    $('aSample').onclick = () => { $('aPgn').value = SAMPLE; this.loadPgn(SAMPLE, null); this.analyse(); };
    $('aLastGame').onclick = () => { const g = S.games[S.games.length - 1]; const pgn = g ? g.pgn : (S.cur && S.cur.moves.length ? Play.pgn() : ''); if (!pgn) return this.err('Non hai ancora giocato partite contro Stockfish.'); $('aPgn').value = pgn; this.loadPgn(pgn, Play.me); this.analyse(); };
    $('aFile').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { $('aPgn').value = t; if (this.loadPgn(t, $('aMe').value || null)) this.analyse(); }); };
    $('aLoadFen').onclick = () => { const f = $('aFen').value.trim(); const v = new Chess().validate_fen(f); if (!v.valid) return this.err('FEN non valida: ' + v.error); this.reset(f); };
    $('aReset').onclick = () => { $('aPgn').value = ''; this.reset(START); };
    $('aLive').onchange = () => this.live();
    $('aMoves').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { this.v = null; this.go(+b.dataset.i); } });
    $('aGraph').addEventListener('click', e => { if (!this.rep) return; const r = $('aGraph').getBoundingClientRect(); this.v = null; this.go(Math.round((e.clientX - r.left) / r.width * (this.pos.length - 1))); });
    $('aLines').addEventListener('click', e => { const d = e.target.closest('[data-u]'); if (d) this.user(d.dataset.u.slice(0, 2), d.dataset.u.slice(2, 4), d.dataset.u[4]); });
    document.addEventListener('keydown', e => {
      if (!$('v-analisi').classList.contains('cur') || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
      if (e.key === 'ArrowLeft') { this.go(this.ix - 1); e.preventDefault(); } if (e.key === 'ArrowRight') { this.go(this.ix + 1); e.preventDefault(); }
    });
    new ResizeObserver(() => this.graph()).observe($('aGraph'));
  },
  err(m) { $('aErr').hidden = !m; $('aErr').textContent = m || ''; },
  reset(fen) {
    this.atok = (this.atok || 0) + 1; this.pos = [{ fen }]; this.rep = null; this.v = null; this.ix = 0; this.hdr = {}; this.me = null;
    $('aSummary').hidden = true; $('aProg').hidden = true; this.err(''); this.go(0);
  },
  loadPgn(pgn, me, ix) {
    this.err('');
    if (!pgn) { this.err('Incolla prima il PGN di una partita.'); return false; }
    let c = new Chess(); let ok = c.load_pgn(pgn, { sloppy: true });
    if (!ok) { c = new Chess(); ok = c.load_pgn(fromIt(pgn), { sloppy: true }); }
    if (!ok) {   // solo mosse, senza intestazioni
      c = new Chess(); const toks = fromIt(pgn).replace(/\{[^}]*\}|\([^)]*\)|\$\d+|\d+\.(\.\.)?|1-0|0-1|1\/2-1\/2|\*/g, ' ').split(/\s+/).filter(Boolean);
      ok = toks.length > 0 && toks.every(t => c.move(t, { sloppy: true }));
    }
    if (!ok) { this.err('Non riesco a leggere questo PGN. Controlla che le mosse siano complete e corrette.'); return false; }
    const hdr = c.header(); const hist = c.history({ verbose: true });
    const start = hdr.FEN || START; const g = new Chess(start);
    this.reset(start); this.hdr = hdr; this.me = me || null; this.ext = null;
    for (const m of hist) { g.move(m.san); this.pos.push({ fen: g.fen(), san: m.san, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to }); }
    if (me) this.b.flip(me);
    this.go(ix != null ? ix : 0); this.list(); return true;
  },
  len() { return this.v ? this.v.moves.length + 1 : this.pos.length; },
  cur() { return this.v ? (this.vix === 0 ? this.pos[this.base] : this.v.moves[this.vix - 1]) : this.pos[this.ix]; },
  go(i) {
    if (this.v) { this.vix = Math.max(0, Math.min(this.v.moves.length, i)); if (this.vix === 0) { this.v = null; this.ix = this.base; } }
    else this.ix = Math.max(0, Math.min(this.pos.length - 1, i));
    this.draw(); this.live();
  },
  user(f, t, p) {
    const cur = this.cur(); const c = new Chess(cur.fen); const m = c.move({ from: f, to: t, promotion: p }); if (!m) return;
    const node = { fen: c.fen(), san: m.san, uci: m.from + m.to + (m.promotion || ''), from: m.from, to: m.to };
    if (!this.v) {
      const nx = this.pos[this.ix + 1];
      if (nx && nx.uci === node.uci) return this.go(this.ix + 1);
      if (!nx && !this.rep) { this.pos.push(node); this.list(); return this.go(this.ix + 1); }
      this.v = { moves: [node] }; this.base = this.ix; this.vix = 1;
    } else { this.v.moves.splice(this.vix); this.v.moves.push(node); this.vix = this.v.moves.length; }
    this.draw(); this.live();
  },
  draw() {
    const n = this.cur(); const arrows = [];
    const r = !this.v && this.rep && this.ix > 0 ? this.rep[this.ix] : null;
    if (r && r.bestUci && r.bestUci !== n.uci && !['book', 'best'].includes(r.cls)) arrows.push({ from: r.bestUci.slice(0, 2), to: r.bestUci.slice(2, 4), c: 'g' });
    this.b.set(n.fen, { last: n.from ? [n.from, n.to] : null, arrows });
    $('aBack').hidden = !this.v;
    document.querySelectorAll('#aMoves button').forEach(b => b.classList.toggle('cur', !this.v && +b.dataset.i === this.ix));
    const cb = document.querySelector('#aMoves button.cur'); if (cb) { const box = $('aMoves'); const t = cb.offsetTop - box.offsetTop; if (t < box.scrollTop || t > box.scrollTop + box.clientHeight - 30) box.scrollTop = t - 60; }
    this.info(); this.graph();
    if (!this.v && this.ev && this.ev[this.ix]) setEvBar($('aEv'), this.ev[this.ix]);
  },
  info() {
    const el = $('aMoveInfo');
    if (this.v) { el.innerHTML = '<b>Variante:</b> ' + esc(this.v.moves.slice(0, this.vix).map(m => itSan(m.san)).join(' ')) + ' <span class="mute">(non fa parte della partita)</span>'; return; }
    if (this.ix === 0) { el.innerHTML = this.pos.length > 1 ? '<span class="mute">Posizione iniziale. Usa le frecce o clicca una mossa.</span>' : '<span class="mute">Muovi i pezzi per esplorare, oppure carica una partita.</span>'; return; }
    const p = this.pos[this.ix]; const num = this.moveNum(this.ix);
    if (!this.rep) { el.innerHTML = `<b>${esc(num + itSan(p.san))}</b>`; return; }
    const r = this.rep[this.ix]; const [lab, sym] = CLS[r.cls];
    let h = `<div class="row"><b style="font-size:17px">${esc(num + itSan(p.san) + sym)}</b><span class="tag c-${r.cls}">${lab}</span><span class="mute">${esc(fmt(this.ev[this.ix - 1]))} → ${esc(fmt(this.ev[this.ix]))}</span></div>`;
    if (r.bestSan && !['book', 'best'].includes(r.cls)) h += `<p style="margin:6px 0 0">La mossa migliore era <b>${esc(itSan(r.bestSan))}</b> (${esc(fmt(this.ev[this.ix - 1]))}). Linea: <span class="mute">${esc(r.line)}</span></p>`;
    if (r.cls === 'book') h += `<p style="margin:6px 0 0" class="mute">Mossa di teoria${nameAt(p.fen) ? ': ' + esc(nameAt(p.fen)) : ''}.</p>`;
    el.innerHTML = h;
  },
  moveNum(i) { const f = this.pos[0].fen.split(' '); const startW = f[1] === 'w'; const ply = i - 1 + (startW ? 0 : 1); const n = +f[5] + Math.floor(ply / 2); return n + (ply % 2 === 0 ? '. ' : '… '); },
  list() {
    const p = this.pos; const f0 = p[0].fen.split(' '); let h = '';
    let i = 1; if (f0[1] === 'b' && p.length > 1) { h += `<span class="n">${f0[5]}.</span><span></span>${this.mbtn(1)}`; i = 2; }
    let n = +f0[5] + (f0[1] === 'b' ? 1 : 0);
    for (; i < p.length; i += 2, n++) h += `<span class="n">${n}.</span>${this.mbtn(i)}${p[i + 1] ? this.mbtn(i + 1) : '<span></span>'}`;
    $('aMoves').innerHTML = h; this.draw();
  },
  mbtn(i) {
    const r = this.rep && this.rep[i]; const sym = r ? CLS[r.cls][1] : '';
    const dot = r && ['inaccuracy', 'mistake', 'blunder'].includes(r.cls) ? `<span class="tag c-${r.cls}">${sym}</span>` : (r && r.cls === 'book' ? '<span class="tag c-book">T</span>' : '');
    return `<button data-i="${i}">${esc(itSan(this.pos[i].san))}${dot}</button>`;
  },
  async analyse() {
    const tok = ++this.atok; const depth = +$('aDepth').value; const n = this.pos.length;
    this.ev = []; this.best = []; this.rep = null; $('aProg').hidden = false; $('aSummary').hidden = true; this.running = true;
    for (let i = 0; i < n; i++) {
      $('aProg').querySelector('b').style.width = (i / n * 100) + '%'; $('aProgTxt').textContent = `Analisi della posizione ${i + 1} di ${n}…`;
      const c = new Chess(this.pos[i].fen);
      if (c.in_checkmate()) { this.ev[i] = { mate: c.turn() === 'w' ? -0.0001 : 0.0001 }; continue; }
      if (c.in_draw() || c.in_stalemate()) { this.ev[i] = { cp: 0 }; continue; }
      const r = await engine.run(this.pos[i].fen, { depth });
      if (tok !== this.atok) { this.running = false; return; }
      if (r.cancelled) { i--; await new Promise(z => setTimeout(z, 400)); continue; }
      this.ev[i] = r.lines[0] || { cp: 0 }; this.best[i] = r.lines[0] ? r.lines[0].pv : [];
    }
    this.running = false; $('aProg').hidden = true; this.report(); dayStat('an', 1); this.live();
  },
  report() {
    const rep = [null]; const acc = { w: [], b: [] }; const cnt = { w: {}, b: {} };
    for (let i = 1; i < this.pos.length; i++) {
      const prev = this.pos[i - 1]; const mover = prev.fen.split(' ')[1]; const sg = mover === 'w' ? 1 : -1;
      const before = mover === 'w' ? wpOf(score(this.ev[i - 1])) : 100 - wpOf(score(this.ev[i - 1]));
      const after = mover === 'w' ? wpOf(score(this.ev[i])) : 100 - wpOf(score(this.ev[i]));
      const loss = Math.max(0, before - after);
      const bestUci = (this.best[i - 1] || [])[0];
      let cls;
      if (BOOK.has(key(this.pos[i].fen)) && i <= 30) cls = 'book';
      else if (bestUci === this.pos[i].uci) cls = 'best';
      else cls = loss < 2 ? 'excellent' : loss < 5 ? 'good' : loss < 10 ? 'inaccuracy' : loss < 15 ? 'mistake' : 'blunder';
      // un "errore grave" in una posizione già persa o ancora vinta conta meno
      if (cls === 'blunder' && (before < 8 || after > 92)) cls = 'mistake';
      const r = { cls, loss, bestUci };
      if (bestUci) { const c = new Chess(prev.fen); const m = uciMove(c, bestUci); r.bestSan = m && m.san; r.line = pvSan(prev.fen, this.best[i - 1], 7); }
      rep.push(r);
      acc[mover].push(after >= before ? 100 : Math.max(0, Math.min(100, 103.1668100711649 * Math.exp(-0.04354415386753951 * (before - after)) - 3.166924740191411 + 1)));
      cnt[mover][cls] = (cnt[mover][cls] || 0) + 1;
    }
    this.rep = rep;
    // precisione della partita con il metodo di Lichess: media pesata sulla volatilità + media armonica
    const wps = this.pos.map((p, i) => wpOf(score(this.ev[i])));
    const ws = Math.max(2, Math.min(8, Math.floor((wps.length - 1) / 10)));
    const wins = []; for (let k = 0; k < Math.min(ws, wps.length) - 2; k++) wins.push(wps.slice(0, ws));
    for (let k = 0; k + ws <= wps.length; k++) wins.push(wps.slice(k, k + ws));
    const sd = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); };
    const wts = wins.map(w => Math.max(.5, Math.min(12, sd(w))));
    const per = { w: [], b: [] }; let mi = { w: 0, b: 0 };
    for (let i = 1; i < this.pos.length; i++) { const c = this.pos[i - 1].fen.split(' ')[1]; per[c].push([acc[c][mi[c]++], wts[i - 1] ?? 1]); }
    const avg = c => { const a = per[c]; if (!a.length) return '–'; const wm = a.reduce((x, [v, w]) => x + v * w, 0) / a.reduce((x, [, w]) => x + w, 0); const hm = a.length / a.reduce((x, [v]) => x + 1 / Math.max(v, .01), 0); return ((wm + hm) / 2).toFixed(1); };
    const W = this.hdr.White || 'Bianco', B = this.hdr.Black || 'Nero';
    const on = openingName(this.pos.map(p => p.fen));
    const rows = ['book', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder'].map(k => `<tr><td><span class="tag c-${k}">${CLS[k][0]}</span></td><td>${cnt.w[k] || 0}</td><td>${cnt.b[k] || 0}</td></tr>`).join('');
    let h = `<h3>Resoconto</h3>${on ? `<p class="small mute">Apertura: ${esc(on)}</p>` : ''}
      <div class="acc"><div class="card"><div class="small mute">${esc(W)}</div><div class="big">${avg('w')}%</div><div class="small mute">precisione${this.ext && this.ext.w != null ? ' · ' + esc(this.ext.src) + ' ' + esc(Number(this.ext.w).toFixed(1)) + '%' : ''}</div></div>
      <div class="card"><div class="small mute">${esc(B)}</div><div class="big">${avg('b')}%</div><div class="small mute">precisione${this.ext && this.ext.b != null ? ' · ' + esc(this.ext.src) + ' ' + esc(Number(this.ext.b).toFixed(1)) + '%' : ''}</div></div></div>
      <table class="cnt" style="margin-top:10px"><tr><td></td><td class="small mute">Bianco</td><td class="small mute">Nero</td></tr>${rows}</table>`;
    const mineCnt = this.me ? rep.filter((r, i) => r && ['mistake', 'blunder'].includes(r.cls) && this.pos[i - 1].fen.split(' ')[1] === this.me && r.bestSan).length : 0;
    if (this.me) h += `<div class="row" style="margin-top:10px"><button id="aSaveMine" class="pri" ${mineCnt ? '' : 'disabled'}>Salva i miei ${mineCnt} errori come esercizi</button></div>`;
    else h += `<p class="small mute" style="margin-top:10px">Scegli «Io giocavo…» prima di analizzare per trasformare i tuoi errori in esercizi.</p>`;
    $('aSummary').innerHTML = h; $('aSummary').hidden = false;
    const sb = $('aSaveMine'); if (sb) sb.onclick = () => {
      let added = 0;
      rep.forEach((r, i) => {
        if (!r || !['mistake', 'blunder'].includes(r.cls) || this.pos[i - 1].fen.split(' ')[1] !== this.me || !r.bestSan) return;
        const fen = this.pos[i - 1].fen; if (S.mine.some(m => m.fen === fen)) return;
        S.mine.push({ id: 'my-' + Date.now().toString(36) + i, fen, sol: r.bestSan, played: this.pos[i].san, name: (W + ' – ' + B).slice(0, 60), mv: this.moveNum(i) + itSan(this.pos[i].san) }); added++;
      });
      S.mine = S.mine.slice(-200); save(); sb.textContent = added ? `Aggiunti ${added} esercizi in Tattiche → I miei errori` : 'Esercizi già salvati'; sb.disabled = true;
    };
    this.list();
  },
  graph() {
    const svg = $('aGraph'); const W = svg.clientWidth || 300, H = 120; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (!this.rep || !this.ev) { svg.innerHTML = `<text x="${W / 2}" y="${H / 2 + 5}" text-anchor="middle" fill="#aaa" font-size="13">Il grafico appare dopo l'analisi</text>`; return; }
    const n = this.pos.length; const X = i => n > 1 ? i / (n - 1) * W : 0; const Y = i => H - wpOf(score(this.ev[i])) / 100 * H;
    let d = `M0,${H} `; for (let i = 0; i < n; i++) d += `L${X(i).toFixed(1)},${Y(i).toFixed(1)} `; d += `L${W},${H}Z`;
    let h = `<path d="${d}" fill="#f4f1ea"/><line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#888" stroke-dasharray="3 3"/>`;
    this.rep.forEach((r, i) => { if (r && ['mistake', 'blunder', 'inaccuracy'].includes(r.cls)) h += `<circle cx="${X(i)}" cy="${Y(i)}" r="4" style="fill:var(--${r.cls === 'blunder' ? 'blun' : r.cls === 'mistake' ? 'mist' : 'inacc'})" stroke="#222"/>`; });
    if (!this.v) h += `<line x1="${X(this.ix)}" x2="${X(this.ix)}" y1="0" y2="${H}" style="stroke:var(--acc)" stroke-width="2"/>`;
    svg.innerHTML = h;
  },
  live() {
    const n = this.cur(); const tok = this.ltok = (this.ltok || 0) + 1;
    if (!$('aLive').checked || !$('v-analisi').classList.contains('cur') || (!$('aProg').hidden)) { if ($('aProg').hidden) $('aLines').innerHTML = ''; return; }
    const c = new Chess(n.fen);
    if (c.game_over()) { $('aLines').innerHTML = `<div>${c.in_checkmate() ? 'Scacco matto' : 'Patta'}</div>`; return; }
    engine.run(n.fen, {
      depth: 20, multipv: 3, onInfo: r => {
        if (tok !== this.ltok) return;
        $('aLines').innerHTML = `<p class="engst">Stockfish 19 · profondità ${r.depth}</p>` + r.lines.filter(Boolean).map(l => `<div data-u="${esc(l.pv[0])}" style="cursor:pointer"><b>${esc(fmt(l))}</b> ${esc(pvSan(n.fen, l.pv, 8))}</div>`).join('');
        if (r.lines[0] && (this.v || !this.rep)) setEvBar($('aEv'), r.lines[0]);
      }
    });
  },
  show() { An.draw(); An.live(); }
};

// ============ APERTURE ============
const INTERVALS = [0, 1, 3, 7, 14, 30];
const Op = {
  init() {
    this.b = new Board($('oBoard'), { canMove: t => this.mode === 'train' && t === this.side && !this.wait, onMove: (f, t, p) => this.user(f, t, p) });
    this.mode = null;
    $('oSearch').oninput = () => this.list();
    $('oList').addEventListener('click', e => {
      const b = e.target.closest('button[data-l]'); if (!b) return;
      this.open(b.dataset.l, b.dataset.m);
    });
    $('oPrev').onclick = () => this.step(-1); $('oNext').onclick = () => this.step(1);
    $('oRestart').onclick = () => this.open(this.line.id, this.mode);
    $('oTrain').onclick = () => this.open(this.line.id, 'train');
    $('oHint').onclick = () => { const m = this.expected(); if (m) { this.hinted = true; this.b.set(this.c.fen(), { last: this.b.last, hint: m.from }); } };
    $('oShow').onclick = () => { const m = this.expected(); if (m) { this.errors++; this.b.set(this.c.fen(), { last: this.b.last, arrows: [{ from: m.from, to: m.to, c: 'b' }] }); $('oStatus').textContent = 'La mossa è ' + itSan(m.san) + ': giocala sulla scacchiera'; } };
    $('oDue').onclick = () => this.due();
    this.list(); this.ctrl();
  },
  find(id) { for (const o of OPENINGS) for (const l of o.lines) if (l.id === id) return { o, l }; },
  meter(id) { const b = (S.ops[id] || {}).box || 0; return '<span class="meter" title="Livello ' + b + ' di 5">' + [1, 2, 3, 4, 5].map(i => `<i class="${i <= b ? 'f' : ''}"></i>`).join('') + '</span>'; },
  list() {
    const q = $('oSearch').value.trim().toLowerCase(); let h = '';
    for (const g of Object.keys(OPENING_GROUPS)) {
      const os = OPENINGS.filter(o => o.group === g && (!q || (o.name + ' ' + o.lines.map(l => l.name).join(' ') + ' ' + o.eco).toLowerCase().includes(q)));
      if (!os.length) continue;
      h += `<div class="grp">${OPENING_GROUPS[g]}</div>`;
      for (const o of os) {
        const done = o.lines.filter(l => (S.ops[l.id] || {}).box >= 3).length;
        h += `<details ${this.openId === o.id || q ? 'open' : ''} data-o="${o.id}"><summary><span>${esc(o.name)} <span class="mute small">${esc(o.eco)}</span></span><span class="small mute">${done}/${o.lines.length}</span></summary>
          <p class="small">${esc(o.desc)}</p><ul class="small">${o.ideas.map(i => `<li>${esc(i)}</li>`).join('')}</ul>
          ${o.lines.map(l => `<div class="line"><div><b>${esc(l.name)}</b> ${this.meter(l.id)}<div class="small mute">${esc(l.moves.split(' ').length)} semimosse</div></div><div class="row"><button data-l="${l.id}" data-m="study">Studia</button><button data-l="${l.id}" data-m="train" class="pri">Allenati</button></div></div>`).join('')}
        </details>`;
      }
    }
    $('oList').innerHTML = h || '<p class="mute">Nessuna apertura trovata.</p>';
    $('oList').querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => { if (d.open) this.openId = d.dataset.o; }));
  },
  open(id, mode) {
    const f = this.find(id); if (!f) return;
    this.o = f.o; this.line = f.l; this.mode = mode; this.side = f.o.group === 'w' ? 'w' : 'b'; this.openId = f.o.id;
    this.mv = f.l.moves.split(' '); this.c = new Chess(); this.i = 0; this.errors = 0; this.hinted = false; this.wait = false; this.tok = (this.tok || 0) + 1;
    this.b.flip(this.side);
    $('oNote').innerHTML = `<b>${esc(f.o.name)}: ${esc(f.l.name)}</b><br>${esc(f.l.note)}`; $('oCom').hidden = true;
    this.sync(); this.ctrl();
    if (mode === 'train') { $('oStatus').textContent = 'Gioca le mosse del ' + (this.side === 'w' ? 'Bianco' : 'Nero') + ' a memoria'; this.auto(); }
    else $('oStatus').textContent = 'Studio: usa › per avanzare';
    if (innerWidth < 920) $('oBoard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  ctrl() {
    const t = this.mode === 'train', s = this.mode === 'study';
    $('oPrev').hidden = $('oNext').hidden = !s; $('oTrain').hidden = !s;
    $('oHint').hidden = $('oShow').hidden = !t; $('oRestart').hidden = !this.mode;
  },
  expected() { if (this.mode !== 'train' || this.i >= this.mv.length) return null; const c = new Chess(this.c.fen()); return c.move(this.mv[this.i]); },
  sync() {
    const h = this.c.history({ verbose: true }); const lm = h[h.length - 1];
    this.b.set(this.c.fen(), { last: lm ? [lm.from, lm.to] : null });
    let rows = ''; const show = this.mode === 'study' ? this.mv : this.mv.slice(0, this.i);
    for (let k = 0; k < show.length; k += 2) rows += `<span class="n">${k / 2 + 1}.</span><button data-k="${k + 1}" class="${k + 1 === this.i ? 'cur' : ''}">${esc(itSan(show[k]))}</button>` + (show[k + 1] ? `<button data-k="${k + 2}" class="${k + 2 === this.i ? 'cur' : ''}">${esc(itSan(show[k + 1]))}</button>` : '<span></span>');
    $('oMoves').innerHTML = rows;
    $('oMoves').onclick = e => { const b = e.target.closest('button'); if (b && this.mode === 'study') this.jump(+b.dataset.k); };
  },
  jump(k) { this.c = new Chess(); for (let j = 0; j < k; j++) this.c.move(this.mv[j]); this.i = k; this.sync(); this.comment(); },
  comment() {
    const n = this.line && this.line.notes && this.line.notes[this.i]; const show = n && (this.mode === 'study' || this.mode === 'end' || this.mode === 'train');
    $('oCom').hidden = !show; if (show) $('oCom').textContent = n;
  },
  step(d) { if (this.mode !== 'study') return; this.jump(Math.max(0, Math.min(this.mv.length, this.i + d))); if (this.i === this.mv.length) $('oStatus').textContent = 'Fine della linea. Ora prova ad allenarti!'; else $('oStatus').textContent = 'Studio: mossa ' + this.i + ' di ' + this.mv.length; },
  auto() {
    if (this.i >= this.mv.length) return this.done();
    if (this.c.turn() !== this.side) {
      this.wait = true; const tok = this.tok;
      setTimeout(() => { if (tok !== this.tok) return; this.c.move(this.mv[this.i]); this.i++; this.wait = false; this.sync(); this.comment(); this.auto(); }, 450);
    }
  },
  user(f, t, p) {
    const exp = this.expected(); if (!exp) return;
    if (exp.from === f && exp.to === t) {
      this.c.move(this.mv[this.i]); this.i++; this.hinted = false; this.sync(); this.comment();
      $('oStatus').textContent = 'Giusto! ' + itSan(exp.san); this.auto();
    } else {
      this.errors++; this.b.flash(false); this.b.set(this.c.fen(), { last: this.b.last });
      const c = new Chess(this.c.fen()); const m = c.move({ from: f, to: t, promotion: p || 'q' });
      $('oStatus').textContent = (m ? itSan(m.san) + ' non è la mossa del repertorio.' : 'Mossa non valida.') + ' Riprova o chiedi un suggerimento.';
    }
  },
  done() {
    const id = this.line.id; const st = S.ops[id] || { box: 0, due: 0, n: 0 };
    st.n++; if (this.errors === 0) st.box = Math.min(5, st.box + 1); else st.box = Math.max(0, st.box - 1);
    st.due = Date.now() + (this.errors ? 0 : INTERVALS[st.box] * DAY); S.ops[id] = st; dayStat('op', 1); save();
    this.b.flash(true);
    $('oStatus').textContent = this.errors ? `Linea completata con ${this.errors} ${this.errors === 1 ? "errore" : "errori"}: la ripasserai presto.` : `Perfetto, nessun errore! Prossimo ripasso tra ${INTERVALS[st.box]} giorni.`;
    this.mode = 'end'; this.list();
    $('oTrain').hidden = false; $('oHint').hidden = $('oShow').hidden = true;
  },
  due() {
    const lines = OPENINGS.flatMap(o => o.lines);
    const dueL = lines.filter(l => S.ops[l.id] && S.ops[l.id].due <= Date.now()).sort((a, b) => S.ops[a.id].due - S.ops[b.id].due);
    const next = dueL[0] || lines.find(l => !S.ops[l.id]);
    if (!next) { $('oStatus').textContent = 'Hai ripassato tutto per oggi. Ottimo lavoro!'; return; }
    this.open(next.id, S.ops[next.id] ? 'train' : 'study');
    if (!S.ops[next.id]) $('oStatus').textContent = 'Nuova variante: studiala, poi premi «Allenati su questa linea»';
  },
  show() { Op.list(); }
};

// ============ TEORIA ============
const Th = {
  init() {
    this.b = new Board($('thBoard'), { canMove: () => false });
    $('thTree').addEventListener('click', e => { const b = e.target.closest('button[data-l]'); if (!b) return; const id = b.dataset.l, m = b.dataset.m; location.hash = 'aperture'; setTimeout(() => Op.open(id, m), 60); });
    $('thToc').addEventListener('click', e => { const a = e.target.closest('a[data-to]'); if (a) { e.preventDefault(); $(a.dataset.to).scrollIntoView({ behavior: 'smooth' }); } });
  },
  preview(mv) { const m = mv.split(' '); const st = Math.max(0, Math.min(8, m.length - 8)); return (st ? '… ' : '') + m.slice(st, st + 10).map((x, j) => { const i = st + j; return (i % 2 ? (j ? '' : (i - 1) / 2 + 1 + '… ') : i / 2 + 1 + '.') + itSan(x); }).join(' ') + (m.length > st + 10 ? ' …' : ''); },
  show(k) {
    const t = THEORY[k] || THEORY.siciliana; this.k = k;
    document.querySelectorAll('#thTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === k));
    $('thTitle').textContent = t.title; $('thLead').textContent = t.lead;
    const c = new Chess(t.fen); this.b.flip(k === 'siciliana' ? 'b' : 'w'); this.b.set(t.fen, { last: null });
    const here = '#teoria-' + k;
    $('thToc').innerHTML = t.sections.map((s, i) => `<a href="${here}" data-to="th-${i}">${esc(s.h)}</a>`).join('') + `<a href="${here}" data-to="thTree">Varianti</a><a href="${here}" data-to="th-partite">Partite</a>`;
    // i testi delle sezioni sono contenuti statici del sito (contengono <b>)
    $('thBody').innerHTML = t.sections.map((s, i) => `<h2 id="th-${i}">${esc(s.h)}</h2>` + (s.p || []).map(p => `<p>${p}</p>`).join('') + (s.list ? '<ul>' + s.list.map(l => `<li>${l}</li>`).join('') + '</ul>' : '')).join('');
    $('thTree').innerHTML = t.tree.map(g => `<div class="card"><h3>${esc(g.h)}</h3>${g.ids.map(id => { const f = Op.find(id); if (!f) return ''; return `<div class="line"><div><b>${esc(f.l.name)}</b> ${Op.meter(id)}<div class="small" style="opacity:.8">${esc(this.preview(f.l.moves))}</div></div><div class="row"><button data-l="${id}" data-m="study">Studia</button><button data-l="${id}" data-m="train" class="pri">Allenati</button></div></div>`; }).join('')}</div>`).join('');
    $('thGames').innerHTML = t.games.map(g => `<li>${esc(g)}</li>`).join('');
  }
};

// ============ TATTICHE ============
const PUZ = () => {
  const out = [];
  for (const t of TRAPS) { const c = new Chess(); const mv = t.moves.split(' '); const pre = []; for (let i = 0; i < t.start; i++) { pre.push(c.move(mv[i])); } out.push({ id: t.id, kind: 'trap', name: t.name, theme: t.theme, fen: c.fen(), sol: mv.slice(t.start), explain: t.explain, last: pre[pre.length - 1], pre: pre.map(m => m.san) }); }
  for (const m of MATES) out.push({ id: m.id, kind: 'mate', name: m.name, theme: m.theme, fen: m.fen, sol: m.sol.split(' '), explain: m.explain });
  for (const m of S.mine) out.push({ id: m.id, kind: 'mine', name: 'Dalla tua partita: ' + m.mv, theme: 'Trova la mossa migliore', fen: m.fen, sol: [m.sol], explain: `In partita hai giocato ${itSan(m.played)}. ${m.name}`, single: true });
  return out;
};
const Tac = {
  init() {
    this.f = 'all';
    this.b = new Board($('tBoard'), { canMove: t => this.p && !this.done && t === this.side && !this.wait, onMove: (f, t, p) => this.user(f, t, p) });
    $('tFilter').addEventListener('click', e => { const f = e.target.dataset.f; if (f) { this.f = f; this.list(); const first = this.set()[0]; if (first) this.load(first.id); else this.empty(); } });
    $('tList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.load(b.dataset.id); });
    $('tNext').onclick = () => this.next(); $('tRetry').onclick = () => this.load(this.p.id);
    $('tHint').onclick = () => { if (!this.p || this.done) return; const m = this.exp(); this.hinted = true; this.b.set(this.c.fen(), { last: this.b.last, hint: m.from }); $('tStatus').textContent = 'Il pezzo da muovere è evidenziato'; };
    $('tSol').onclick = () => this.solution();
  },
  set() { const all = PUZ(); return this.f === 'all' ? all : all.filter(p => p.kind === this.f); },
  list() {
    const s = this.set(); document.querySelectorAll('#tFilter button').forEach(b => b.classList.toggle('on', b.dataset.f === this.f));
    $('tList').innerHTML = s.map(p => `<button data-id="${esc(p.id)}" class="${S.puz[p.id] === 1 ? 'solved' : S.puz[p.id] === 0 ? 'failed' : ''}">${esc(p.name)}</button>`).join('');
    $('tCount').textContent = s.length ? `${s.filter(p => S.puz[p.id] === 1).length} risolti su ${s.length}` : (this.f === 'mine' ? 'Ancora nessun errore salvato: analizza una tua partita e premi «Salva i miei errori come esercizi».' : '');
  },
  empty() { this.p = null; $('tTitle').textContent = 'Nessun esercizio'; $('tStatus').textContent = ''; $('tCtx').textContent = ''; $('tFb').innerHTML = ''; $('tTheme').textContent = ''; this.b.set(START, { last: null }); },
  load(id) {
    const p = PUZ().find(x => x.id === id); if (!p) return;
    this.p = p; this.c = new Chess(p.fen); this.side = this.c.turn(); this.k = 0; this.done = false; this.fail = false; this.hinted = false; this.wait = false; this.tok = (this.tok || 0) + 1;
    this.b.flip(this.side); this.b.set(p.fen, { last: p.last ? [p.last.from, p.last.to] : null });
    $('tTitle').textContent = p.name; $('tTheme').textContent = p.theme;
    $('tStatus').textContent = 'Tocca al ' + (this.side === 'w' ? 'Bianco' : 'Nero') + ': ' + (p.kind === 'mine' ? 'trova la mossa migliore' : p.theme.startsWith('Matto') ? 'trova il matto' : 'trova la mossa vincente');
    $('tCtx').textContent = p.pre ? 'Mosse giocate: ' + p.pre.map((s, i) => (i % 2 === 0 ? (i / 2 + 1) + '. ' : '') + itSan(s)).join(' ') : '';
    $('tFb').innerHTML = ''; this.list();
  },
  exp() { const c = new Chess(this.c.fen()); return c.move(this.p.sol[this.k]); },
  async user(f, t, p) {
    const exp = this.exp(); const c = new Chess(this.c.fen()); const m = c.move({ from: f, to: t, promotion: p }); if (!m) return;
    let ok = exp && exp.from === f && exp.to === t && (!exp.promotion || exp.promotion === m.promotion);
    if (!ok && c.in_checkmate()) { this.c = c; this.b.set(c.fen(), { last: [f, t] }); return this.win('Scacco matto! Anche questa soluzione funziona.'); }
    if (!ok) {
      // controlla con il motore se la mossa è altrettanto forte
      this.wait = true; $('tStatus').textContent = 'Controllo la tua mossa…';
      const tok = this.tok;
      const a = await engine.run(c.fen(), { depth: 13 });
      const r2 = await engine.run(this.c.fen(), { depth: 13 });
      if (tok !== this.tok) return; this.wait = false;
      const sg = this.side === 'w' ? 1 : -1; const mine = a.lines[0] ? sg * score(a.lines[0]) : -1e9; const top = r2.lines[0] ? sg * score(r2.lines[0]) : 0;
      if (a.lines[0] && (mine >= 9000 && top >= 9000 || (top < 9000 && mine >= top - 40 && mine > 150))) { this.c = c; this.b.set(c.fen(), { last: [f, t] }); return this.win('Corretto! Anche ' + itSan(m.san) + ' vince.'); }
      this.fail = true; S.puz[this.p.id] = S.puz[this.p.id] === 1 ? 1 : 0; save();
      this.b.flash(false); this.b.set(this.c.fen(), { last: this.b.last });
      $('tStatus').textContent = itSan(m.san) + ' non è la soluzione. Riprova!'; $('tFb').innerHTML = ''; this.list(); return;
    }
    this.c.move(this.p.sol[this.k]); this.k++; this.b.set(this.c.fen(), { last: [f, t] });
    if (this.k >= this.p.sol.length || this.p.single) return this.win('Esatto!');
    $('tStatus').textContent = 'Giusto! Continua…';
    this.wait = true; const tok = this.tok;
    setTimeout(() => { if (tok !== this.tok) return; const r = this.c.move(this.p.sol[this.k]); this.k++; this.wait = false; this.b.set(this.c.fen(), { last: [r.from, r.to] }); if (this.k >= this.p.sol.length) this.win('Esatto!'); }, 500);
  },
  win(msg) {
    this.done = true; this.b.flash(true);
    if (!this.fail && !this.hinted) { if (S.puz[this.p.id] !== 1) dayStat('puz', 1); S.puz[this.p.id] = 1; }
    save(); $('tStatus').textContent = msg;
    $('tFb').innerHTML = `<div class="fb ok">${esc(this.p.explain || 'Ben fatto.')}</div>`; this.list();
  },
  solution() {
    if (!this.p) return; this.tok++; this.done = true; this.fail = true; if (S.puz[this.p.id] !== 1) S.puz[this.p.id] = 0; save();
    const c = new Chess(this.p.fen); const ms = this.p.sol.map(s => c.move(s)); const lm = ms[ms.length - 1];
    this.b.set(c.fen(), { last: [lm.from, lm.to] });
    $('tStatus').textContent = 'Soluzione: ' + ms.map(m => itSan(m.san)).join(' ');
    $('tFb').innerHTML = `<div class="fb info">${esc(this.p.explain)}</div>`; this.list();
  },
  next() {
    const s = this.set(); if (!s.length) return;
    const i = this.p ? s.findIndex(x => x.id === this.p.id) : -1;
    const rest = s.slice(i + 1).concat(s.slice(0, i + 1)); const n = rest.find(x => S.puz[x.id] !== 1) || rest[0]; this.load(n.id);
  },
  show() { Tac.list(); if (!Tac.p) Tac.next(); }
};

// ============ FINALI ============
const Fin = {
  init() {
    this.b = new Board($('fBoard'), { canMove: t => this.e && !this.over && t === this.e.side && !this.wait, onMove: (f, t, p) => this.user(f, t, p) });
    $('fList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.load(b.dataset.id); });
    $('fRestart').onclick = () => this.e && this.load(this.e.id);
    $('fUndo').onclick = () => { if (!this.e || this.wait || this.c.history().length < 2) return; this.tok++; this.over = false; this.c.undo(); this.c.undo(); this.sync(); $('fStatus').textContent = 'Mossa annullata: tocca a te'; };
    $('fHint').onclick = () => { if (!this.e || this.over || this.wait) return; const tok = this.tok; engine.run(this.c.fen(), { depth: 18 }).then(r => { if (tok === this.tok && r.best) this.b.set(this.c.fen(), { last: this.b.last, arrows: [{ from: r.best.slice(0, 2), to: r.best.slice(2, 4) }] }); }); };
    this.list(); this.load(ENDGAMES[0].id);
  },
  list() { $('fList').innerHTML = ENDGAMES.map(e => `<div class="line"><div><b>${esc(e.name)}</b><div class="small mute">${e.goal === 'mate' ? 'Dai scacco matto' : e.goal === 'promote' ? 'Promuovi il pedone' : 'Ottieni la patta'} · giochi col ${e.side === 'w' ? 'Bianco' : 'Nero'}</div></div><div class="row">${S.eg[e.id] ? '<span class="tag c-best">Completato</span>' : ''}<button data-id="${e.id}">Gioca</button></div></div>`).join(''); },
  load(id) {
    this.e = ENDGAMES.find(x => x.id === id); this.c = new Chess(this.e.fen); this.over = false; this.wait = false; this.tok = (this.tok || 0) + 1; this.myMoves = 0;
    this.b.flip(this.e.side); $('fTitle').textContent = this.e.name; $('fTip').textContent = this.e.tip;
    this.sync(); $('fStatus').textContent = this.goalText();
    if (this.c.turn() !== this.e.side) this.reply();
  },
  goalText() { return this.e.goal === 'mate' ? 'Obiettivo: dai scacco matto' : this.e.goal === 'promote' ? 'Obiettivo: porta il pedone a promozione' : 'Obiettivo: resisti 30 mosse o ottieni la patta'; },
  sync() { const h = this.c.history({ verbose: true }); const lm = h[h.length - 1]; this.b.set(this.c.fen(), { last: lm ? [lm.from, lm.to] : null }); },
  user(f, t, p) {
    const m = this.c.move({ from: f, to: t, promotion: p }); if (!m) return; this.myMoves++; this.sync();
    if (this.check(m)) return; this.reply();
  },
  reply() {
    this.wait = true; const tok = this.tok; $('fStatus').textContent = 'Stockfish risponde…';
    engine.run(this.c.fen(), { depth: 18, movetime: 700 }).then(r => {
      if (tok !== this.tok) return; this.wait = false; if (!r.best || r.best === '(none)') return;
      const m = uciMove(this.c, r.best); this.sync(); if (!this.check(m)) $('fStatus').textContent = this.goalText() + ' · tocca a te';
    });
  },
  check(m) {
    const c = this.c, e = this.e, mine = m.color === e.side;
    const end = (ok, msg) => { this.over = true; $('fStatus').textContent = msg; if (ok) { S.eg[e.id] = 1; dayStat('eg', 1); save(); this.list(); this.b.flash(true); } return true; };
    if (c.in_checkmate()) return mine && e.goal === 'mate' ? end(true, 'Scacco matto! Finale completato.') : end(false, 'Hai preso matto. Riprova!');
    if (c.in_draw() || c.in_stalemate()) return e.goal === 'draw' ? end(true, 'Patta ottenuta: difesa perfetta!') : end(false, c.in_stalemate() ? 'Stallo! È patta: attento a lasciare sempre una casa al re avversario.' : 'È patta. Riprova!');
    if (m.promotion) return mine && e.goal === 'promote' ? end(true, 'Pedone promosso: finale vinto!') : e.goal === 'draw' ? end(false, "L'avversario ha promosso. Riprova!") : false;
    if (e.goal === 'promote' && !c.board().flat().some(p => p && p.type === 'p' && p.color === e.side)) return end(false, 'Hai perso il pedone. Riprova!');
    if (e.goal === 'draw' && this.myMoves >= 30) return end(true, 'Hai resistito 30 mosse: patta tenuta!');
    return false;
  },
  show() { const f = Fin; if (f.e && !f.over && f.c.turn() !== f.e.side) f.reply(); }
};

// ============ Impara: indice ============
document.querySelector('#v-impara .toc').addEventListener('click', e => { const a = e.target.closest('a[data-to]'); if (a) { e.preventDefault(); $(a.dataset.to).scrollIntoView({ behavior: 'smooth' }); } });

// ============ Avvio ============
UI.init(); Gm.init(); Home.init(); Play.init(); An.init(); Op.init(); Th.init(); Tac.init(); Fin.init();
addEventListener('hashchange', route); route();
if ('serviceWorker' in navigator && /github\.io$|localhost/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
addEventListener('claude:export', e => e.detail.setRows && e.detail.setRows('#oList', OPENINGS.flatMap(o => o.lines.map(l => ({ Apertura: o.name, Variante: l.name, Mosse: l.moves })))));
}
