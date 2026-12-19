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
  id: 'spell', levels: true, emoji: '🔤', name: 'La pluie de lettres', desc: 'En même temps, chacun sur sa grille : les lettres tombent, forme des mots pour les faire disparaître avant que ça déborde. À chaque niveau, ça tombe plus vite et la grille démarre plus remplie !',
  chat: ['😱 Ça déborde !', '😮 Joli mot', '🔥 Vite', '😘 Bisou', '😤 Revanche', '👍'],
  init: (seed, count) => ({ seed, lvl: (count || 0) + 1 }),
  run(api) { spPlay(api, false); }, soloBot(api) { spPlay(api, true); },
};
const sTime = () => (typeof window !== 'undefined' && window.__SP_TIME) || S_TIME;
function spPlay(api, ai) {
  const me = api.role, o = oth(me), seq = sLetters(api.g.seed || 1);
  const cols = Array.from({ length: SC }, () => []); let k = 0;
  const LV = api.g.lvl || 1;
  for (; k < Math.min(32, 16 + LV * 2); k++) { const l = seq[k]; if (cols[+l[1]].length < SR - 2) cols[+l[1]].push(l[0]); }
  let score = 0, over = false, ended = false, sel = [], startT = Date.now(), nextDrop = Date.now() + 4000, finAt = 0, lastW = 0, wN = 0, words = 0, best = '';
  const elapsed = () => (Date.now() - startT) / 1000, left = () => Math.max(0, sTime() - elapsed());
  const boardStr = () => { let s = ''; for (let r = SR - 1; r >= 0; r--) for (let c = 0; c < SC; c++) s += cols[c][r] || '-'; return s; };
  const sendBoard = () => api.setPath(`bd/${me}`, boardStr());
  const stop = (why) => { if (over) return; over = true; finAt = Date.now(); sel = []; api.setPath(`sc/${me}`, score); api.setPath(`fin/${me}`, why === 'full' ? 2 : 1); if (!ai) say(why === 'full' ? 'Ta grille déborde ! 😱' : 'Temps écoulé ! ⏱', 3000); render(); };
  const drop = () => {
    const l = seq[k++ % seq.length]; let c = +l[1];
    if (cols[c].length >= SR) { const free = cols.findIndex((x) => x.length < SR); if (free < 0) return stop('full'); c = free; }
    cols[c].push(l[0]); if (cols.every((x) => x.length >= SR)) return stop('full');
    sendBoard(); render();
  };
  const submit = (cells) => {
    const w = cells.map(([c, r]) => cols[c][r]).join('');
    if (w.length < 3 || !isWord(w)) return false;
    const pts = w.split('').reduce((s, l) => s + VAL[l], 0) * (w.length - 2) + (w.length >= 6 ? 20 : 0);
    const byCol = {}; for (const [c, r] of cells) (byCol[c] ||= []).push(r);
    for (const [c, rs] of Object.entries(byCol)) rs.sort((a, b) => b - a).forEach((r) => cols[c].splice(r, 1));
    score += pts; words++; if (w.length > best.length) best = w; wN++;
    api.setPath(`sc/${me}`, score); api.setPath(`w/${me}`, { w, pts, n: wN }); sendBoard();
    if (!ai) say(`${w} +${pts} ${w.length >= 6 ? '🔥' : ''}`);
    return true;
  };
  let msg = '', msgT = 0, render = () => {}; const say = (t, ms = 1600) => { msg = t; msgT = Date.now() + ms; render(); };
  // ---- Orange (solo) cherche des mots dans sa grille ----
  const botFind = () => {
    const BL = wordsByLen(); if (!BL) return null; const all = []; cols.forEach((x, c) => x.forEach((l, r) => all.push([c, r, l])));
    const cc = counts(all.map((x) => x[2]).join('')), lv = api.g.lvl || 1, maxL = Math.min(7, 3 + Math.floor(lv / 2) + (Math.random() < 0.3 ? 1 : 0));
    for (let len = maxL; len >= 3; len--) { const list = BL[len] || []; for (let t = 0; t < 4000; t++) { const w = list[Math.floor(Math.random() * list.length)]; const wc = counts(w); let ok = true; for (let q = 0; q < 26; q++) if (wc[q] > cc[q]) { ok = false; break; } if (!ok) continue; const used = new Set(), cells = []; for (const ch of w) { const x = all.find((a, i) => a[2] === ch && !used.has(i) && (used.add(i), true)); cells.push([x[0], x[1]]); } return cells; } }
    return null;
  };
  let lastFin = 0;
  const tickAll = () => {
    if (!over) { if (Date.now() >= nextDrop) { drop(); const lv = api.g.lvl || 1; nextDrop = Date.now() + Math.max(Math.max(700, 1100 - lv * 20), 3600 - elapsed() * (14 + Math.min(10, lv)) - Math.min(20, lv) * 120); } if (left() <= 0) stop('time'); }
    // fin de partie (c'est l'hôte qui décide)
    if (ended) return; const g = api.g, sm = score, st = g.sc?.[o] || 0;
    const both = (over || g.fin?.[me]) && g.fin?.[o];
    if ((api.host && (both || (finAt && Date.now() - finAt > 8000) || (g.fin?.[o] && left() <= 0))) || (!api.host && !api.solo && finAt && Date.now() - finAt > 12000)) {
      if (!over) return; ended = true; const sa = me === 'a' ? sm : st, sb = me === 'a' ? st : sm;
      const w = sa === sb ? null : sa > sb ? 'a' : 'b';
      finish(api, w, `${sa} – ${sb} points.`);
    }
    if (!ai) { const tw = g.w?.[o]; if (tw && tw.n !== lastFin) { if (lastFin) say(`${api.them} : ${tw.w} +${tw.pts}`); lastFin = tw.n; } render(); }
  };
  if (ai) {
    api.every(300, tickAll);
    api.every(4200, () => { if (over || !DICT) return; const cells = botFind(); if (cells) submit(cells); });
    loadDict(); sendBoard(); return;
  }
  html(api, `<div class="gpanel pl sp">
    <div class="pl-head"><span class="pl-them">${esc(api.them)} <b id="sp-t">0</b></span><span id="sp-time" class="pl-turn"></span><span class="pl-me">Toi <b id="sp-m">0</b></span></div>
    <div class="sp-word" id="sp-word"></div>
    <div class="sp-row"><div class="sp-grid" id="sp-grid"></div></div>
    <div class="cw-btns"><button id="sp-ok" class="big">✅ Valider</button><button id="sp-clr" class="secondary">✖️ Effacer</button></div>
    <div class="tr-foot"><div class="tr-mini"><canvas id="sp-mini" width="60" height="80"></canvas><small>La grille de ${esc(api.them)}</small></div><p class="small muted" id="sp-tip">Touche les lettres dans l’ordre pour écrire un mot (au moins 3 lettres), puis Valider. Plus le mot est long, plus il rapporte !</p></div></div>`);
  const $ = (q) => api.root.querySelector(q), grid = $('#sp-grid'), mini = $('#sp-mini'), mc = mini.getContext('2d');
  let lastH = '';
  render = () => {
    if (!grid.isConnected) return;
    $('#sp-m').textContent = score; $('#sp-t').textContent = api.g.sc?.[o] || 0;
    $('#sp-time').innerHTML = over ? (api.g.fin?.[o] ? 'Fin !' : `On attend ${esc(api.them)}…`) : `<small>Niv. ${LV}</small> ⏱ ${Math.ceil(left())} s`;
    const w = sel.map(([c, r]) => cols[c][r]).join('');
    $('#sp-word').innerHTML = Date.now() < msgT ? `<span class="sp-msg">${esc(msg)}</span>` : w ? `${w} ${w.length >= 3 && DICT ? (isWord(w) ? '✅' : '') : ''}` : (DICT ? '&nbsp;' : '📖 Chargement du dictionnaire…');
    let h = ''; const danger = Math.max(...cols.map((x) => x.length)) >= SR - 1;
    for (let r = SR - 1; r >= 0; r--) for (let c = 0; c < SC; c++) { const l = cols[c][r], si = sel.findIndex(([x, y]) => x === c && y === r); h += l ? `<button data-c="${c}" data-r="${r}" class="sp-l ${si >= 0 ? 'sel' : ''}">${l}<sub>${VAL[l]}</sub>${si >= 0 ? `<i>${si + 1}</i>` : ''}</button>` : `<span class="sp-e"></span>`; }
    if (h !== lastH) { lastH = h; grid.innerHTML = h; grid.classList.toggle('danger', danger); }
    const s = api.g.bd?.[o] || '', m = mini.width / SC; mc.clearRect(0, 0, mini.width, mini.height);
    for (let i = 0; i < SC * SR && i < s.length; i++) { if (s[i] === '-') continue; const x = i % SC, y = Math.floor(i / SC); mc.fillStyle = '#ffe1ec'; mc.strokeStyle = INK; mc.lineWidth = 1; mc.fillRect(x * m + 1, y * m + 1, m - 2, m - 2); mc.strokeRect(x * m + 1, y * m + 1, m - 2, m - 2); mc.fillStyle = INK; mc.font = 'bold 7px system-ui'; mc.textAlign = 'center'; mc.fillText(s[i], x * m + m / 2, y * m + m * 0.68); }
    $('#sp-ok').disabled = over || w.length < 3;
  };
  grid.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (!b || over) return; const c = +b.dataset.c, r = +b.dataset.r, k2 = sel.findIndex(([x, y]) => x === c && y === r); if (k2 >= 0) sel = sel.slice(0, k2); else sel.push([c, r]); render(); });
  $('#sp-ok').onclick = () => { if (over) return; if (submit(sel)) { sel = []; navigator.vibrate?.(25); } else { say('Ce mot n’est pas dans le dictionnaire 🤔'); grid.classList.add('shake'); setTimeout(() => grid.classList.remove('shake'), 400); sel = []; } render(); };
  $('#sp-clr').onclick = () => { sel = []; render(); };
  grid.__sp = { cols, get score() { return score; }, find: () => botFind(), submit: (cells) => submit(cells) };
  api.every(250, tickAll); loadDict().then(render); sendBoard(); render();
}
