// ---------- Jeux de lettres : « Les mots croisés d'Orange » (chacun son tour) et « La pluie de lettres » (en même temps) ----------
const INK = '#1d1420', ME = '#ff6b9d', THEM = '#5b8cff';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const oth = (r) => (r === 'a' ? 'b' : 'a');
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export const VAL = { A: 1, E: 1, I: 1, L: 1, N: 1, O: 1, R: 1, S: 1, T: 1, U: 1, D: 2, G: 2, M: 2, B: 3, C: 3, P: 3, F: 4, H: 4, V: 4, J: 8, Q: 8, K: 10, W: 10, X: 10, Y: 10, Z: 10 };
const FREQ = { A: 9, B: 2, C: 2, D: 3, E: 15, F: 2, G: 2, H: 2, I: 8, J: 1, K: 1, L: 5, M: 3, N: 6, O: 6, P: 2, Q: 1, R: 6, S: 6, T: 6, U: 6, V: 2, W: 1, X: 1, Y: 1, Z: 1 };

// ---- dictionnaire (chargé une seule fois) ----
let DICT = null, DICTP = null;
export function loadDict() {
  if (DICT) return Promise.resolve(DICT);
  return (DICTP ||= fetch(new URL('../data/mots-fr.txt', import.meta.url)).then((r) => r.text()).then((t) => (DICT = new Set(t.split('\n')))).catch(() => { DICTP = null; return null; }));
}
const isWord = (w) => !!DICT && DICT.has(w);
let BYLEN = null;
const wordsByLen = () => { if (BYLEN || !DICT) return BYLEN; BYLEN = {}; for (const w of DICT) if (w.length <= 8) (BYLEN[w.length] ||= []).push(w); return BYLEN; };
const counts = (s) => { const c = new Int8Array(26); for (let i = 0; i < s.length; i++) c[s.charCodeAt(i) - 65]++; return c; };
const html = (api, s) => { api.root.innerHTML = s; };
const finish = (api, winner, txt) => {
  if (!api.host) return;
  const me = api.role;
  const title = api.solo ? (winner === me ? 'Tu as battu Orange ! 🏆' : winner ? 'Orange a gagné ! 😼' : 'Égalité ! 🤝') : winner ? `${winner === 'a' ? '🩷' : '💙'} Victoire !` : 'Égalité ! 🤝';
  api.end({ win: api.solo ? winner === me : true, title, text: txt, winner: winner || '' });
};
function moveList(api, onMove) {
  let done = 0;
  const pull = () => { const mv = api.g.mv || {}; while (mv[done] != null) { const m = mv[done]; onMove(m, done); done++; } };
  api.onChange(pull); api.every(400, pull);
  return { pull, get n() { return done; }, push: (m) => api.setPath(`mv/${done}`, { ...m, by: api.role }) };
}

// ================= LES MOTS CROISÉS D'ORANGE =================
const N = 11, CTR = 60;
const PREM = { '0,0': 'MT', '0,5': 'MT', '1,1': 'MD', '3,3': 'MD', '1,4': 'LT', '4,4': 'LT', '0,3': 'LD', '2,4': 'LD', '3,5': 'LD', '2,2': 'LD' };
const premAt = (i) => { if (i === CTR) return 'MD'; const x = i % N, y = Math.floor(i / N), a = Math.min(x, N - 1 - x), b = Math.min(y, N - 1 - y); return PREM[`${Math.min(a, b)},${Math.max(a, b)}`] || ''; };
const PCOL = { MT: '#ff7a59', MD: '#ffb3c8', LT: '#5b8cff', LD: '#bfe0ff' };
function makeBag(seed) {
  const r = rng(seed), bag = [];
  for (const [l, n] of Object.entries(FREQ)) for (let k = 0; k < Math.max(1, Math.round(n * 0.72)); k++) bag.push(l);
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  return bag.join('');
}
// les mots formés par une pose ; renvoie { ok, err, words:[{w,pts}], score }
function evalPlace(board, place) {
  if (!place.length) return { ok: false, err: '' };
  const B = board.slice(); for (const [i, l] of place) { if (B[i]) return { ok: false, err: 'Case déjà prise' }; B[i] = l; }
  const xs = place.map(([i]) => i % N), ys = place.map(([i]) => Math.floor(i / N));
  const row = ys.every((y) => y === ys[0]), col = xs.every((x) => x === xs[0]);
  if (!row && !col) return { ok: false, err: 'Les lettres doivent être sur une même ligne' };
  const step = row ? 1 : N, idx = place.map(([i]) => i).sort((a, b) => a - b);
  for (let i = idx[0]; i <= idx[idx.length - 1]; i += step) if (!B[i]) return { ok: false, err: 'Il ne faut pas de trou dans le mot' };
  const empty = board.every((c) => !c), isNew = new Set(idx);
  if (empty && !isNew.has(CTR)) return { ok: false, err: 'Le premier mot doit passer par l’étoile du milieu' };
  const wordAt = (i0, st) => {
    const ok = (i, j) => j >= 0 && j < N * N && (st !== 1 || Math.floor(i / N) === Math.floor(j / N));
    let s = i0; while (ok(s, s - st) && B[s - st]) s -= st;
    let e = i0; while (ok(e, e + st) && B[e + st]) e += st;
    if (s === e) return null;
    let w = '', sum = 0, mul = 1, old = false;
    for (let i = s; i <= e; i += st) { const l = B[i]; w += l; let v = VAL[l] || 0; if (isNew.has(i)) { const p = premAt(i); if (p === 'LD') v *= 2; if (p === 'LT') v *= 3; if (p === 'MD') mul *= 2; if (p === 'MT') mul *= 3; } else old = true; sum += v; }
    return { w, pts: sum * mul, s, e, old };
  };
  let dir = place.length > 1 ? step : 1, main = wordAt(idx[0], dir);
  if (!main && place.length === 1) { dir = N; main = wordAt(idx[0], N); }
  if (!main) return { ok: false, err: 'Il faut au moins 2 lettres' };
  const words = [main], cross = dir === 1 ? N : 1;
  for (const i of idx) { const cw = wordAt(i, cross); if (cw) words.push(cw); }
  if (!empty && !words.some((w) => w.old)) return { ok: false, err: 'Le mot doit toucher une lettre déjà posée' };
  const bad = words.filter((w) => !isWord(w.w));
  let score = words.reduce((s, w) => s + w.pts, 0); if (place.length === 7) score += 50;
  return { ok: !bad.length, err: bad.length ? `« ${bad.map((w) => w.w).join(', ')} » n’est pas dans le dictionnaire` : '', words, score };
}
export const crossword = {
  id: 'crossword', emoji: '🔠', name: 'Les mots croisés d’Orange', desc: 'Chacun son tour, pose tes lettres pour former des mots sur le plateau. Cases bonus, mots qui se croisent : le plus gros score gagne !',
  chat: ['🤔 Je cherche…', '😮 Joli mot', '😏 Pas mal', '😘 Bisou', '⏳ À toi !', '👍'],
  init: (seed, count) => ({ seed, lvl: Math.min(6, (count || 0) + 1), first: count % 2 ? 'b' : 'a', bag: makeBag(seed) }),
  run(api) { cwPlay(api, false); }, soloBot(api) { cwPlay(api, true); },
};
function cwPlay(api, ai) {
  const me = api.role, o = oth(me), bag = api.g.bag || makeBag(api.g.seed || 1), first = api.g.first || 'a';
  const board = Array(N * N).fill(''), rack = { [first]: bag.slice(0, 7).split(''), [oth(first)]: bag.slice(7, 14).split('') };
  let render = () => {}, ptr = 14, extra = '', turn = first, score = { a: 0, b: 0 }, passes = 0, over = false, lastMove = null, pending = [], sel = null, myOrder = null;
  const left = () => bag.length + extra.length - ptr;
  const draw = (r, k) => { const src = bag + extra; while (k-- > 0 && ptr < src.length) rack[r].push(src[ptr++]); };
  const L = moveList(api, (m) => {
    const r = m.by; lastMove = { by: r, w: '', pts: 0, cells: [] };
    if (m.t) {
      const ev = evalPlace(board, m.t);
      for (const [i, l] of m.t) { board[i] = l; const k = rack[r].indexOf(l); if (k >= 0) rack[r].splice(k, 1); }
      score[r] += ev.score || 0; lastMove = { by: r, w: ev.words?.[0]?.w || '', pts: ev.score || 0, cells: m.t.map(([i]) => i) };
      draw(r, m.t.length); passes = 0;
      if (!rack[r].length && left() <= 0) { const bonus = rack[oth(r)].reduce((s, l) => s + VAL[l], 0); score[r] += bonus; score[oth(r)] -= bonus; return endGame('Toutes les lettres ont été posées !'); }
    } else if (m.swap) { extra += rack[r].join(''); const k = rack[r].length; rack[r] = []; draw(r, k); passes++; lastMove.swap = 1; }
    else { passes++; lastMove.pass = 1; }
    if (r === me) { pending = []; myOrder = null; }
    if (passes >= 4) { for (const x of ['a', 'b']) score[x] -= rack[x].reduce((s, l) => s + VAL[l], 0); return endGame('Plus personne ne pouvait jouer.'); }
    turn = oth(r); render();
  });
  const endGame = (why) => { over = true; render(); const w = score.a === score.b ? null : score.a > score.b ? 'a' : 'b'; setTimeout(() => finish(api, w, `${why} ${score.a} – ${score.b}.`), 1500); };
  // ---- Orange joue (solo) ----
  const botMove = () => {
    const BL = wordsByLen(); if (!BL) return null;
    const rk = rack[me].join(''), rc = counts(rk), empty = board.every((c) => !c), lv = api.g.lvl || 1, found = [];
    const lines = []; for (let k = 0; k < N; k++) { lines.push(Array.from({ length: N }, (_, j) => k * N + j)); lines.push(Array.from({ length: N }, (_, j) => j * N + k)); }
    for (const line of lines) {
      const lineL = line.map((i) => board[i]).join(''), lc = counts(lineL.replace(/[^A-Z]/g, '')), cap = new Int8Array(26); for (let q = 0; q < 26; q++) cap[q] = rc[q] + lc[q];
      if (empty && !line.includes(CTR)) continue;
      if (!empty && !line.some((i, j) => board[i] || board[line[j - 1]] || board[line[j + 1]] || board[i - N] || board[i + N] || board[i - 1] || board[i + 1])) continue;
      for (let len = 2; len <= Math.min(8, rk.length + 4); len++) for (const w of BL[len] || []) {
        let ok = true; const wc = counts(w); for (let q = 0; q < 26; q++) if (wc[q] > cap[q]) { ok = false; break; } if (!ok) continue;
        for (let st = 0; st + len <= N; st++) {
          if (st > 0 && board[line[st - 1]]) continue; if (st + len < N && board[line[st + len]]) continue;
          const place = [], need = new Int8Array(26); let fit = true;
          for (let j = 0; j < len; j++) { const c = board[line[st + j]]; if (c) { if (c !== w[j]) { fit = false; break; } } else { place.push([line[st + j], w[j]]); need[w.charCodeAt(j) - 65]++; } }
          if (!fit || !place.length) continue; for (let q = 0; q < 26; q++) if (need[q] > rc[q]) { fit = false; break; } if (!fit) continue;
          const ev = evalPlace(board, place); if (ev.ok) found.push([ev.score, place]);
        }
        if (found.length > 4000) break;
      }
    }
    if (!found.length) return null;
    found.sort((a, b) => b[0] - a[0]);
    const pick = Math.min(found.length - 1, Math.floor(Math.random() * Math.max(1, 12 - lv * 2)));
    return found[pick][1];
  };
  if (ai) {
    let busy = false;
    api.every(600, () => {
      if (over || turn !== me || busy || !DICT) return; busy = true; const n0 = L.n;
      setTimeout(() => { if (!over && turn === me && L.n === n0) { const p = botMove(); if (p) L.push({ t: p }); else if (left() >= 7) L.push({ swap: 1 }); else L.push({ pass: 1 }); } busy = false; }, 1200);
    });
    loadDict(); L.pull(); return;
  }
  html(api, `<div class="gpanel pl cw">
    <div class="pl-head"><span class="pl-them">${esc(api.them)} <b id="cw-t">0</b></span><span id="cw-turn" class="pl-turn"></span><span class="pl-me">Toi <b id="cw-m">0</b></span></div>
    <div class="cw-last" id="cw-last"></div>
    <div class="cw-board" id="cw-board"></div>
    <div class="cw-rack" id="cw-rack"></div>
    <div class="cw-prev" id="cw-prev"></div>
    <div class="cw-btns"><button id="cw-play" class="big">✅ Jouer</button><button id="cw-back" class="secondary">↩️</button><button id="cw-mix" class="secondary">🔀</button><button id="cw-swap" class="secondary">🔁 Échanger</button><button id="cw-pass" class="secondary">⏭️</button></div>
    <p class="small muted center" id="cw-bag"></p></div>`);
  const $ = (q) => api.root.querySelector(q);
  const bd = $('#cw-board');
  bd.innerHTML = board.map((_, i) => `<div data-i="${i}" class="cw-c ${premAt(i)}" style="${premAt(i) ? `background:${PCOL[premAt(i)]}` : ''}">${i === CTR ? '⭐' : premAt(i) ? `<small>${premAt(i)}</small>` : ''}</div>`).join('');
  const myRack = () => { const base = rack[me].slice(); for (const [, l] of pending) { const k = base.indexOf(l); if (k >= 0) base.splice(k, 1); } if (!myOrder || myOrder.length !== rack[me].length) myOrder = rack[me].slice(); const out = []; const rest = base.slice(); for (const l of myOrder) { const k = rest.indexOf(l); if (k >= 0) { out.push(l); rest.splice(k, 1); } } return out.concat(rest); };
  render = () => {
    if (!bd.isConnected) return;
    $('#cw-m').textContent = score[me]; $('#cw-t').textContent = score[o];
    $('#cw-turn').innerHTML = over ? 'Fin !' : turn === me ? '<b class="pl-you">À toi de jouer !</b>' : `${esc(api.them)} réfléchit…`;
    const lm = lastMove; $('#cw-last').innerHTML = !lm ? '' : `${lm.by === me ? 'Tu as' : `${esc(api.them)} a`} ${lm.swap ? 'échangé ses lettres' : lm.pass ? 'passé son tour' : `joué <b>${lm.w}</b> (+${lm.pts})`}`;
    const pend = new Map(pending);
    bd.querySelectorAll('.cw-c').forEach((el, i) => {
      const l = board[i] || pend.get(i) || '';
      const cls = `cw-c ${premAt(i)}${l ? ' tile' : ''}${pend.has(i) ? ' pend' : ''}${lm?.cells?.includes(i) ? ' last' : ''}`;
      const h = l ? `${l}<sub>${VAL[l]}</sub>` : i === CTR ? '⭐' : premAt(i) ? `<small>${premAt(i)}</small>` : '';
      if (el.className !== cls) el.className = cls; if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; }
      el.style.background = l ? '' : premAt(i) ? PCOL[premAt(i)] : '';
    });
    const rk = myRack();
    $('#cw-rack').innerHTML = rk.map((l, k) => `<button data-k="${k}" class="cw-t ${sel === k ? 'sel' : ''}">${l}<sub>${VAL[l]}</sub></button>`).join('');
    $('#cw-rack').querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { sel = sel === +b.dataset.k ? null : +b.dataset.k; render(); }));
    const mine = turn === me && !over;
    const ev = pending.length ? evalPlace(board, pending) : null;
    $('#cw-prev').innerHTML = !DICT ? '📖 Chargement du dictionnaire…' : !ev ? (mine ? 'Touche une lettre, puis une case.' : '') : ev.ok ? `✅ ${ev.words.map((w) => w.w).join(', ')} · <b>+${ev.score}</b>` : `❌ ${esc(ev.err)}`;
    $('#cw-play').disabled = !mine || !ev?.ok; $('#cw-swap').disabled = !mine || left() < 7 || pending.length > 0; $('#cw-pass').disabled = !mine;
    $('#cw-play').textContent = ev?.ok ? `✅ Jouer +${ev.score}` : '✅ Jouer';
    $('#cw-bag').textContent = `${Math.max(0, left())} lettres dans le sac`;
  };
  bd.addEventListener('click', (e) => {
    const el = e.target.closest('[data-i]'); if (!el || over || turn !== me) return; const i = +el.dataset.i;
    const pk = pending.findIndex(([j]) => j === i);
    if (pk >= 0) { pending.splice(pk, 1); sel = null; return render(); }
    if (board[i] || sel == null) return;
    const rk = myRack(); pending.push([i, rk[sel]]); sel = null; render();
  });
  $('#cw-back').onclick = () => { pending = []; sel = null; render(); };
  $('#cw-mix').onclick = () => { myOrder = rack[me].slice().sort(() => Math.random() - 0.5); render(); };
  $('#cw-play').onclick = () => { const ev = evalPlace(board, pending); if (!ev.ok || turn !== me) return; turn = null; L.push({ t: pending.slice() }); render(); };
  $('#cw-swap').onclick = () => { if (turn !== me || left() < 7) return; turn = null; L.push({ swap: 1 }); render(); };
  $('#cw-pass').onclick = () => { if (turn !== me) return; turn = null; L.push({ pass: 1 }); render(); };
  bd.__cw = { board, rack, get turn() { return turn; }, score, get pending() { return pending; }, place: (p) => { pending = p; render(); return evalPlace(board, p); }, play: () => $('#cw-play').click(), bot: () => botMove(), pass: () => $('#cw-pass').click() };
  loadDict().then(render); L.pull(); render();
}

// ================= LA PLUIE DE LETTRES =================
const SC = 6, SR = 8, S_TIME = 150;
const sLetters = (seed) => { const r = rng(seed), pool = Object.entries(FREQ).flatMap(([l, n]) => Array(n).fill(l)), out = []; let v = 0; for (let k = 0; k < 400; k++) { let l = pool[Math.floor(r() * pool.length)]; const vow = 'AEIOU'.includes(l); if (!vow && k - v > 2) { l = 'AEIOUAEE'[Math.floor(r() * 8)]; } if ('AEIOU'.includes(l)) v = k; out.push(l + Math.floor(r() * SC)); } return out; };
export const spell = {
  id: 'spell', levels: true, emoji: '🔤', name: 'La pluie de lettres', desc: 'Un seul tableau pour vous deux, en direct : les lettres tombent, chacun forme des mots avec et tu vois en temps réel les lettres que l’autre choisit. Atteignez l’objectif ensemble avant la fin, sans que ça déborde !',
  chat: ['😱 Ça déborde !', '😮 Joli mot', '🔥 Vite', '😘 Bisou', '🙏 Laisse-moi ce E', '👍'],
  init: (seed, count) => ({ seed, lvl: (count || 0) + 1 }),
  run(api) { spPlay(api, false); }, soloBot(api) { spPlay(api, true); },
};
const sTime = () => (typeof window !== 'undefined' && window.__SP_TIME) || S_TIME;
// Un seul tableau partagé. C'est l'hôte qui le tient (chutes, mots acceptés, points) ; l'autre envoie ses mots en demande.
// Chaque lettre a un numéro : on choisit des numéros, pas des cases (les cases bougent quand les lettres tombent).
const spTarget = (lv) => Math.min(700, 90 + (lv - 1) * 25);
function spPlay(api, ai) {
  const me = api.role, o = oth(me), seed = api.g.seed || 1, seq = sLetters(seed), LV = api.g.lvl || 1, TARGET = spTarget(LV);
  const L = (id) => seq[id % seq.length][0], gold = (id) => LV >= 2 && ((id * 7 + seed) % 13 === 0);
  const enc = (cs) => cs.map((c) => c.join('.')).join('|');
  const dec = (s) => { const out = (s || '').split('|').map((c) => (c ? c.split('.').map(Number) : [])); while (out.length < SC) out.push([]); return out.slice(0, SC); };
  let cols = Array.from({ length: SC }, () => []), k = 0;
  if (api.host && api.g.bd != null && api.g.k) { cols = dec(api.g.bd); k = api.g.k; } // on revient dans une partie en cours
  else if (api.host) { for (; k < Math.min(30, 18 + LV * 2); k++) { const c = +seq[k][1]; if (cols[c].length < SR - 3) cols[c].push(k); } api.setPath('bd', enc(cols)); api.setPath('k', k); api.setPath('t0', Date.now()); }
  const board = () => (api.host ? cols : dec(api.g.bd));
  const ids = () => new Set(board().flat());
  let sel = [], ended = false, msg = '', msgT = 0, render = () => {}, rqN = 0;
  const say = (t, ms = 1700) => { msg = t; msgT = Date.now() + ms; render(); };
  const startT = Date.now(), elapsed = () => (Date.now() - (api.g.t0 || startT)) / 1000, left = () => Math.max(0, sTime() - elapsed());
  const scoreOf = (r) => api.g.sc?.[r] || 0, total = () => scoreOf('a') + scoreOf('b');
  const sendSel = () => api.setPath(`sel/${me}`, sel.join('.'));
  const ptsOf = (idl) => { const w = idl.map(L).join(''); let p = idl.reduce((t, id) => t + VAL[L(id)], 0) * (w.length - 2) + (w.length >= 6 ? 20 : 0); if (idl.some(gold)) p *= 2; return p; };
  // ---- côté hôte : chutes, mots, fin ----
  let nextDrop = Date.now() + 3500, lastWordAt = { a: 0, b: 0 }, done = { a: 0, b: 0 };
  if (api.host) { const rs = api.g.rs?.[o] || {}; while (rs[done[o]] != null) done[o]++; }
  const hostAccept = (r, idl) => {
    const have = ids(); if (idl.length < 3 || idl.some((id) => !have.has(id)) || new Set(idl).size !== idl.length) return { ok: 0, why: 'gone' };
    const w = idl.map(L).join(''); if (!isWord(w)) return { ok: 0, why: 'dict', w };
    let pts = ptsOf(idl);
    for (const c of cols) for (const id of idl) { const j = c.indexOf(id); if (j >= 0) c.splice(j, 1); }
    const now = Date.now(), duo = now - lastWordAt[oth(r)] < 4000 && lastWordAt[oth(r)] > lastWordAt[r];
    lastWordAt[r] = now;
    api.setPath(`sc/${r}`, scoreOf(r) + pts + (duo ? 10 : 0)); if (duo) api.setPath(`sc/${oth(r)}`, scoreOf(oth(r)) + 10);
    api.setPath(`wl/${r}`, [api.g.wl?.[r], w].filter(Boolean).join(','));
    api.setPath('bd', enc(cols)); api.setPath('last', { r, w, pts, duo: duo ? 1 : 0, n: (api.g.last?.n || 0) + 1, gold: idl.some(gold) ? 1 : 0 });
    return { ok: 1, w, pts, duo: duo ? 1 : 0 };
  };
  const hostTick = () => {
    if (ended) return;
    // demandes de l'autre
    const rq = api.g.rq?.[o] || {};
    while (rq[done[o]] != null) { const n = done[o]++; const res = hostAccept(o, String(rq[n]).split('.').filter(Boolean).map(Number)); api.setPath(`rs/${o}/${n}`, res); }
    if (Date.now() >= nextDrop) {
      const id = k++; let c = +seq[id % seq.length][1];
      if (cols[c].length >= SR) { c = cols.findIndex((x) => x.length < SR); }
      if (c < 0) return hostEnd('full');
      cols[c].push(id); api.setPath('bd', enc(cols)); api.setPath('k', k);
      if (cols.every((x) => x.length >= SR)) return hostEnd('full');
      nextDrop = Date.now() + Math.max(Math.max(450, 750 - LV * 15), 2300 - elapsed() * (10 + Math.min(10, LV)) - Math.min(20, LV) * 70);
    }
    if (left() <= 0) hostEnd('time');
  };
  const hostEnd = (why) => {
    if (ended) return; ended = true;
    const t = total(), sa = scoreOf('a'), sb = scoreOf('b'), win = why !== 'full' && t >= TARGET;
    const who = api.solo ? (me === 'a' ? [sa, sb] : [sb, sa]) : null;
    api.end({ win, title: win ? 'Objectif atteint ensemble ! 🎉' : why === 'full' ? 'Le tableau a débordé ! 😱' : 'Pas assez de points… 💪',
      text: api.solo ? `${t} / ${TARGET} points (toi ${who[0]}, ${api.them} ${who[1]}).` : `${t} / ${TARGET} points (🩷 ${sa} · 💙 ${sb}).` });
  };
  // ---- envoyer un mot ----
  const submit = (idl) => {
    const w = idl.map(L).join('');
    if (w.length < 3) return false;
    if (DICT && !isWord(w)) { if (!ai) { say('Ce mot n’est pas dans le dictionnaire 🤔'); shake(); } return false; }
    if (api.host) { const res = hostAccept(me, idl); feedback(res); return !!res.ok; }
    api.setPath(`rq/${me}/${rqN++}`, idl.join('.')); return true;
  };
  let seenRs = 0;
  const feedback = (res) => { if (ai || !res) return; if (res.ok) { say(`${res.w} +${res.pts}${res.duo ? ' · 💞 Mot à deux +10 !' : ''}`); navigator.vibrate?.(25); } else if (res.why === 'gone') { say(`Trop tard, ${api.them} a pris une de ces lettres 😼`); shake(); } else { say('Ce mot n’est pas dans le dictionnaire 🤔'); shake(); } };
  let shake = () => {};
  let lastSeen = 0;
  const tickAll = () => {
    if (api.host) hostTick();
    if (!api.host) { const rs = api.g.rs?.[me] || {}; while (rs[seenRs] != null) feedback(rs[seenRs++]); }
    // mes lettres choisies qui ont disparu (prises par l'autre) : on les retire
    const have = ids(); if (sel.some((id) => !have.has(id))) { sel = sel.filter((id) => have.has(id)); sendSel(); }
    const la = api.g.last; if (!ai && la && la.n !== lastSeen) { if (lastSeen && la.r !== me) say(`${api.them} : ${la.w} +${la.pts}${la.duo ? ' · 💞 Mot à deux !' : ''}`); lastSeen = la.n; }
    render();
  };
  // ---- Orange (solo) cherche des mots dans le même tableau, en évitant tes lettres ----
  const botFind = () => {
    const BL = wordsByLen(); if (!BL) return null; const mine = new Set(String(api.g.sel?.[o] || '').split('.').filter(Boolean).map(Number));
    const all = board().flat().filter((id) => !mine.has(id)), cc = counts(all.map(L).join('')), maxL = Math.min(7, 3 + Math.floor(LV / 2) + (Math.random() < 0.3 ? 1 : 0));
    for (let len = maxL; len >= 3; len--) { const list = BL[len] || []; for (let t = 0; t < 3000; t++) { const w = list[Math.floor(Math.random() * list.length)]; const wc = counts(w); let ok = true; for (let q = 0; q < 26; q++) if (wc[q] > cc[q]) { ok = false; break; } if (!ok) continue; const used = new Set(); return [...w].map((ch) => { const id = all.find((x) => L(x) === ch && !used.has(x)); used.add(id); return id; }); } }
    return null;
  };
  if (ai) {
    api.every(300, tickAll);
    let plan = null;
    api.every(Math.max(2600, 4600 - LV * 80), () => {
      if (!DICT || left() <= 0) return;
      if (plan) { const have = ids(); if (plan.every((id) => have.has(id))) submit(plan); sel = []; sendSel(); plan = null; return; }
      plan = botFind(); if (plan) { sel = plan.slice(); sendSel(); }
    });
    loadDict(); return;
  }
  html(api, `<div class="gpanel pl sp">
    <div class="pl-head"><span class="pl-them">${esc(api.them)} <b id="sp-t">0</b></span><span id="sp-time" class="pl-turn"></span><span class="pl-me">Toi <b id="sp-m">0</b></span></div>
    <div class="sp-goal"><div class="sp-bar"><i id="sp-bar"></i></div><small id="sp-goal"></small></div>
    <div class="sp-word" id="sp-word"></div>
    <div class="sp-row"><div class="sp-grid" id="sp-grid"></div></div>
    <div class="cw-btns"><button id="sp-ok" class="big">✅ Valider</button><button id="sp-clr" class="secondary">✖️ Effacer</button></div>
    <div class="sp-found"><div><b style="color:${ME}">Tes mots</b><div id="sp-wm" class="sp-wl"></div></div><div><b style="color:${THEM}">Mots de ${esc(api.them)}</b><div id="sp-wt" class="sp-wl"></div></div></div>
    <p class="small muted" id="sp-tip">Un seul tableau pour vous deux. Touche les lettres dans l’ordre (au moins 3), puis Valider. <b style="color:${THEM}">En bleu</b> : les lettres que ${esc(api.them)} est en train de choisir. ⭐ = points ×2. Deux mots à moins de 4 s d’écart = 💞 +10 chacun !</p></div>`);
  const $ = (q) => api.root.querySelector(q), grid = $('#sp-grid');
  shake = () => { grid.classList.add('shake'); setTimeout(() => grid.classList.remove('shake'), 400); };
  let lastH = '';
  render = () => {
    if (!grid.isConnected) return;
    $('#sp-m').textContent = scoreOf(me); $('#sp-t').textContent = scoreOf(o);
    const t = total(); $('#sp-bar').style.width = Math.min(100, (t / TARGET) * 100) + '%'; $('#sp-goal').textContent = `Ensemble : ${t} / ${TARGET} points`;
    $('#sp-time').innerHTML = `<small>Niv. ${LV}</small> ⏱ ${Math.ceil(left())} s`;
    const w = sel.map(L).join('');
    $('#sp-word').innerHTML = Date.now() < msgT ? `<span class="sp-msg">${esc(msg)}</span>` : w ? `${w} ${w.length >= 3 && DICT ? (isWord(w) ? '✅' : '') : ''}` : (DICT ? '&nbsp;' : '📖 Chargement du dictionnaire…');
    const cs = board(), theirs = String(api.g.sel?.[o] || '').split('.').filter(Boolean).map(Number);
    let h = ''; const danger = Math.max(...cs.map((x) => x.length)) >= SR - 1;
    for (let r = SR - 1; r >= 0; r--) for (let c = 0; c < SC; c++) {
      const id = cs[c][r]; if (id == null) { h += '<span class="sp-e"></span>'; continue; }
      const l = L(id), si = sel.indexOf(id), ti = theirs.indexOf(id);
      h += `<button data-id="${id}" class="sp-l ${si >= 0 ? 'sel' : ''} ${ti >= 0 ? 'them' : ''} ${gold(id) ? 'gold' : ''}">${l}<sub>${VAL[l]}</sub>${si >= 0 ? `<i>${si + 1}</i>` : ''}${ti >= 0 ? `<em>${ti + 1}</em>` : ''}</button>`;
    }
    if (h !== lastH) { lastH = h; grid.innerHTML = h; grid.classList.toggle('danger', danger); }
    const wl = (r) => String(api.g.wl?.[r] || '').split(',').filter(Boolean).reverse().map((x) => `<span>${esc(x)}</span>`).join('') || '<small class="muted">aucun</small>';
    const hm = wl(me), ht = wl(o); if ($('#sp-wm').innerHTML !== hm) $('#sp-wm').innerHTML = hm; if ($('#sp-wt').innerHTML !== ht) $('#sp-wt').innerHTML = ht;
    $('#sp-ok').disabled = left() <= 0 || w.length < 3;
  };
  grid.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b || left() <= 0) return; const id = +b.dataset.id, j = sel.indexOf(id); if (j >= 0) sel = sel.slice(0, j); else sel.push(id); sendSel(); render(); });
  $('#sp-ok').onclick = () => { if (left() <= 0) return; submit(sel); sel = []; sendSel(); render(); };
  $('#sp-clr').onclick = () => { sel = []; sendSel(); render(); };
  grid.__sp = { get cols() { return board(); }, L, get score() { return scoreOf(me); }, total, find: () => botFind(), pick: (idl) => { sel = idl.slice(); sendSel(); render(); }, submit: (idl) => { const r = submit(idl); sel = []; sendSel(); return r; } };
  api.onChange(() => render());
  api.every(200, tickAll); loadDict().then(render); render();
}
