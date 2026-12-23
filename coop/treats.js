// ---------- LES FRIANDISES D'ORANGE ----------
// Jeu d'alignement (3 pareilles ou plus) à deux, EN MÊME TEMPS.
// Pour qu'il n'y ait jamais de décalage : chacun a SA grille (même grille de départ grâce à la graine),
// on ne partage que des compteurs (chacun écrit seulement ses propres clés) :
//   col/{role}  = friandises récoltées par ce joueur  ·  sc/{role} = son score
//   bd/{role}   = sa grille en petit (aperçu chez l'autre)  ·  gift/{role} = cadeau envoyé à l'autre
//   fin/{role}  = son temps est fini
// La commande d'Orange (objectif) se remplit avec la récolte des DEUX.
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

const N = 8, NT = 6, TIME0 = 110;
const TIME = () => (typeof window !== 'undefined' && window.__TR_TIME) || TIME0;
const NAMES = ['poissons', 'biscuits', 'pelotes', 'gouttes de lait', 'cœurs', 'souris'];
const ONE = ['poisson', 'biscuit', 'pelote', 'goutte de lait', 'cœur', 'souris'];
const COL = ['#ff9a3c', '#d59a5a', '#5b8cff', '#fbf7ee', '#ff6b9d', '#a9a9b8'];
const INK = '#1d1420';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- dessins des friandises (contours noirs, couleurs plates) ----
function shape(c, t, x, y, r) {
  c.lineWidth = Math.max(1.5, r * 0.12); c.strokeStyle = INK; c.lineJoin = 'round'; c.lineCap = 'round';
  c.fillStyle = COL[t]; c.beginPath();
  if (t === 0) { // poisson
    c.ellipse(x - r * 0.1, y, r * 0.68, r * 0.48, 0, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x + r * 0.5, y); c.lineTo(x + r * 0.95, y - r * 0.42); c.lineTo(x + r * 0.95, y + r * 0.42); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = INK; c.beginPath(); c.arc(x - r * 0.42, y - r * 0.1, r * 0.1, 0, 7); c.fill();
    c.beginPath(); c.arc(x + r * 0.05, y, r * 0.28, -1, 1); c.stroke();
  } else if (t === 1) { // biscuit
    c.beginPath(); c.roundRect(x - r * 0.72, y - r * 0.72, r * 1.44, r * 1.44, r * 0.35); c.fill(); c.stroke();
    c.fillStyle = '#7a4a22';
    for (const [dx, dy] of [[-0.35, -0.3], [0.3, -0.35], [0, 0.05], [-0.3, 0.38], [0.35, 0.3]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, r * 0.1, 0, 7); c.fill(); }
  } else if (t === 2) { // pelote de laine
    c.arc(x, y, r * 0.75, 0, 7); c.fill(); c.stroke();
    c.lineWidth = Math.max(1, r * 0.07);
    for (const k of [-0.35, 0, 0.35]) { c.beginPath(); c.ellipse(x + k * r * 0.3, y, r * 0.25 + Math.abs(k) * r, r * 0.7, 0.6, -1.2, 1.2); c.stroke(); }
    c.lineWidth = Math.max(1.5, r * 0.1); c.beginPath(); c.moveTo(x + r * 0.55, y + r * 0.5); c.quadraticCurveTo(x + r, y + r * 0.6, x + r * 0.85, y + r * 0.95); c.stroke();
  } else if (t === 3) { // goutte de lait
    c.moveTo(x, y - r * 0.85); c.bezierCurveTo(x + r * 0.2, y - r * 0.4, x + r * 0.72, y, x + r * 0.7, y + r * 0.3);
    c.arc(x, y + r * 0.3, r * 0.7, 0, Math.PI); c.bezierCurveTo(x - r * 0.72, y, x - r * 0.2, y - r * 0.4, x, y - r * 0.85); c.fill(); c.stroke();
    c.fillStyle = '#bfe0ff'; c.beginPath(); c.ellipse(x - r * 0.3, y + r * 0.25, r * 0.12, r * 0.22, 0.3, 0, 7); c.fill();
  } else if (t === 4) { // cœur
    c.moveTo(x, y + r * 0.75); c.bezierCurveTo(x - r * 1.1, y, x - r * 0.55, y - r * 0.95, x, y - r * 0.35);
    c.bezierCurveTo(x + r * 0.55, y - r * 0.95, x + r * 1.1, y, x, y + r * 0.75); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x - r * 0.38, y - r * 0.3, r * 0.12, r * 0.18, -0.6, 0, 7); c.fill();
  } else { // souris en peluche
    for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * 0.45, y - r * 0.5, r * 0.26, 0, 7); c.fillStyle = '#ffb3c8'; c.fill(); c.stroke(); }
    c.fillStyle = COL[5]; c.beginPath(); c.ellipse(x, y + r * 0.08, r * 0.7, r * 0.58, 0, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(x + r * 0.65, y + r * 0.3); c.quadraticCurveTo(x + r * 1.05, y + r * 0.5, x + r * 0.8, y + r * 0.85); c.stroke();
    c.fillStyle = INK; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * r * 0.22, y - r * 0.02, r * 0.08, 0, 7); c.fill(); }
    c.fillStyle = '#ff6b9d'; c.beginPath(); c.arc(x, y + r * 0.2, r * 0.09, 0, 7); c.fill();
  }
}
function treat(c, cell, x, y, r, now) {
  if (!cell) return;
  if (cell.sp === 'c') { // pelote arc-en-ciel
    const k = now / 600;
    for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.78, k + i * Math.PI / 3, k + (i + 1) * Math.PI / 3); c.closePath(); c.fillStyle = COL[i]; c.fill(); }
    c.lineWidth = Math.max(1.5, r * 0.12); c.strokeStyle = INK; c.beginPath(); c.arc(x, y, r * 0.78, 0, 7); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r * 0.22, 0, 7); c.fill(); c.stroke();
    return;
  }
  if (cell.sp === 'b') { // emballée : halo doré
    c.fillStyle = 'rgba(255,214,70,.55)'; c.beginPath(); c.arc(x, y, r * 0.98, 0, 7); c.fill();
    c.strokeStyle = '#e0a800'; c.lineWidth = r * 0.12; c.setLineDash([r * 0.25, r * 0.18]); c.lineDashOffset = -now / 60; c.stroke(); c.setLineDash([]);
  }
  shape(c, cell.t, x, y, r * 0.86);
  if (cell.sp === 'h' || cell.sp === 'v') { // rayée : flèches blanches
    c.save(); c.translate(x, y); if (cell.sp === 'v') c.rotate(Math.PI / 2);
    c.strokeStyle = '#fff'; c.lineWidth = r * 0.16; c.beginPath(); c.moveTo(-r * 0.75, 0); c.lineTo(r * 0.75, 0); c.stroke();
    c.strokeStyle = INK; c.lineWidth = r * 0.06; c.beginPath(); c.moveTo(-r * 0.75, 0); c.lineTo(r * 0.75, 0);
    c.moveTo(-r * 0.55, -r * 0.2); c.lineTo(-r * 0.8, 0); c.lineTo(-r * 0.55, r * 0.2); c.moveTo(r * 0.55, -r * 0.2); c.lineTo(r * 0.8, 0); c.lineTo(r * 0.55, r * 0.2); c.stroke();
    c.restore();
  }
}

// ---- logique de la grille ----
const rc = (i) => [i % N, Math.floor(i / N)];
const adj = (a, b) => { const [ax, ay] = rc(a), [bx, by] = rc(b); return Math.abs(ax - bx) + Math.abs(ay - by) === 1; };
function runs(b) {
  const out = [];
  for (const dir of ['h', 'v']) for (let l = 0; l < N; l++) {
    let s = 0;
    for (let k = 1; k <= N; k++) {
      const at = (q) => (dir === 'h' ? l * N + q : q * N + l);
      const t0 = b[at(s)]?.sp === 'c' ? -1 : b[at(s)]?.t, tk = k < N ? (b[at(k)]?.sp === 'c' ? -1 : b[at(k)]?.t) : -2;
      if (k < N && tk === t0 && t0 >= 0) continue;
      if (k - s >= 3 && t0 >= 0) out.push({ dir, cells: Array.from({ length: k - s }, (_, q) => at(s + q)), t: t0 });
      s = k;
    }
  }
  return out;
}
function findMove(b) {
  for (let i = 0; i < N * N; i++) for (const j of [i + 1, i + N]) {
    if (j >= N * N || (j === i + 1 && i % N === N - 1) || !b[i] || !b[j]) continue;
    if (b[i].sp === 'c' || b[j].sp === 'c') return [i, j];
    [b[i], b[j]] = [b[j], b[i]]; const ok = runs(b).length > 0; [b[i], b[j]] = [b[j], b[i]];
    if (ok) return [i, j];
  }
  return null;
}
const hasMove = (b) => !!findMove(b);
function fresh(r, b, i) { // une friandise qui ne fait pas d'alignement tout de suite
  for (let tries = 0; tries < 20; tries++) {
    const t = Math.floor(r() * NT), [x, y] = rc(i);
    const L = x >= 2 && b[i - 1]?.t === t && b[i - 2]?.t === t, U = y >= 2 && b[i - N]?.t === t && b[i - 2 * N]?.t === t;
    if (!L && !U) return { t };
  }
  return { t: Math.floor(r() * NT) };
}
export function treatsInit(seed, count) {
  const r = rng(seed), lvl = Math.min(10, (count || 0) + 1);
  let b; do { b = []; for (let i = 0; i < N * N; i++) b[i] = fresh(r, b, i); } while (!hasMove(b));
  const ice = Array(N * N).fill(0), nIce = Math.min(24, 6 + lvl * 2);
  for (let k = 0; k < nIce; k++) { const i = Math.floor(r() * N * N); ice[i] = Math.min(lvl >= 4 ? 2 : 1, ice[i] + 1); }
  const iceTot = ice.reduce((s, v) => s + v, 0);
  const types = [0, 1, 2, 3, 4, 5].sort(() => r() - 0.5).slice(0, 3);
  const need = Object.fromEntries(types.map((t) => [t, 26 + lvl * 6]));
  need.ice = Math.round(iceTot * 1.5);
  return { seed, lvl, start: b.map((c) => c.t).join(''), ice: ice.join(''), need };
}

// ---- un seul plateau pour les deux : c'est l'hôte qui le tient ----
// g.bd = le plateau (2 caractères par case : type + spéciale), g.ice = la glace, g.bv = numéro de version
// L'autre envoie ses échanges en demande : rq/{role}/{n} = "i.j" ; sel/{role} = la case qu'il touche (vue en direct)
const encB = (b) => b.map((z) => (z ? `${z.t}${z.sp || '-'}` : '--')).join('');
const decB = (s) => Array.from({ length: N * N }, (_, i) => { const t = s?.[i * 2], sp = s?.[i * 2 + 1]; return t == null || t === '-' ? null : { t: +t, ...(sp && sp !== '-' ? { sp } : {}) }; });

export const treats = {
  id: 'treats', emoji: '🍬', name: 'Les friandises d’Orange', desc: 'Un seul plateau pour vous deux, en direct : alignez 3 friandises pareilles, tu vois où l’autre touche et ses coups arrivent chez toi. Remplissez ensemble la commande d’Orange !',
  chat: ['💝 Merci !', '🔥 Combo !', '🐟 Je fais les poissons', '🧊 Je casse la glace', '⏳ Vite !', '👍'],
  init: (seed, count) => treatsInit(seed, count),
  run(api) { trPlay(api, false); },
  soloBot(api) { trPlay(api, true); },
};

function trPlay(api, ai) {
  const me = api.role, o = me === 'a' ? 'b' : 'a', G0 = api.g, host = !!api.host;
  const r = rng((G0.seed || 1) + 7);
  let b, ice;
  if (host && G0.bd && G0.bv) { b = decB(G0.bd); ice = [...(G0.ice2 || G0.ice)].map(Number); } // on revient dans une partie en cours
  else if (host) { b = [...G0.start].map((t) => ({ t: +t })); ice = [...G0.ice].map(Number); }
  else { b = G0.bd ? decB(G0.bd) : [...(G0.start || '')].map((t) => ({ t: +t })); ice = [...(G0.ice2 || G0.ice || '')].map(Number); }
  const need = G0.need || {}, needKeys = Object.keys(need);
  let bv = G0.bv || 0, busy = false, over = false, ended = false, sel = null, drag = null, hint = null, lastAct = Date.now(), finAt = 0;
  const vis = b.map(() => ({ ox: 0, oy: 0, s: 1 })), pops = [], floats = [];
  const t0 = () => api.g.t0 || startLocal, startLocal = Date.now();
  const left = () => Math.max(0, TIME() - (Date.now() - t0()) / 1000);
  const total = (k) => (api.g.col?.a?.[k] || 0) + (api.g.col?.b?.[k] || 0);
  const alive = () => ai || !!cv?.isConnected;
  let say = () => {}, cv = null;
  // ---------- côté hôte : le plateau, les coups des deux, les points ----------
  const col = { a: { ...(G0.col?.a || {}) }, b: { ...(G0.col?.b || {}) } }, score = { a: G0.sc?.a || 0, b: G0.sc?.b || 0 };
  let lastMoveAt = { a: 0, b: 0 };
  const publish = () => { bv++; api.set({ bd: encB(b), ice2: ice.join(''), bv, col: { a: { ...col.a }, b: { ...col.b } }, sc: { ...score } }); };
  if (host && !G0.bv) { api.setPath('t0', Date.now()); publish(); }
  const expand = (set) => {
    const q = [...set];
    while (q.length) {
      const i = q.pop(), cell = b[i]; if (!cell?.sp || cell.done) continue;
      cell.done = 1; const [x, y] = rc(i); let add = [];
      if (cell.sp === 'h') add = Array.from({ length: N }, (_, k) => y * N + k);
      else if (cell.sp === 'v') add = Array.from({ length: N }, (_, k) => k * N + x);
      else if (cell.sp === 'b') for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < N && ny < N) add.push(ny * N + nx); }
      else if (cell.sp === 'c') { const cnt = Array(NT).fill(0); b.forEach((z) => z && z.sp !== 'c' && cnt[z.t]++); const t = cnt.indexOf(Math.max(...cnt)); b.forEach((z, k) => z?.t === t && add.push(k)); }
      for (const k of add) if (!set.has(k) && b[k]) { set.add(k); q.push(k); }
    }
  };
  const CS = 80;
  const crush = (who, set, make, chain) => {
    expand(set);
    let n = 0;
    for (const i of set) {
      const cell = b[i]; if (!cell) continue;
      if (cell.sp !== 'c') { col[who][cell.t] = (col[who][cell.t] || 0) + 1; n++; }
      if (ice[i]) { ice[i]--; col[who].ice = (col[who].ice || 0) + 1; }
      const [x, y] = rc(i); pops.push({ x: (x + 0.5) * CS, y: (y + 0.5) * CS, col: COL[cell.t] || '#fff', at: performance.now() });
      b[i] = null;
    }
    for (const [i, cell] of make) { b[i] = cell; vis[i] = { ox: 0, oy: 0, s: 1.4 }; }
    const pts = n * 10 * chain + make.size * 30;
    score[who] += pts;
    if (set.size) { const [x, y] = rc([...set][0]); floats.push({ x: (x + 0.5) * CS, y: (y + 0.5) * CS, t: `+${pts}`, at: performance.now(), who }); }
    return n;
  };
  const fall = () => {
    for (let x = 0; x < N; x++) {
      let w = N - 1;
      for (let y = N - 1; y >= 0; y--) { const i = y * N + x; if (b[i]) { if (w !== y) { const j = w * N + x; b[j] = b[i]; b[i] = null; vis[j] = { ox: 0, oy: -(w - y), s: 1 }; } w--; } }
      for (let y = w; y >= 0; y--) { const i = y * N + x; b[i] = fresh(r, b, i); vis[i] = { ox: 0, oy: -(w + 1), s: 1 }; }
    }
  };
  const settled = async () => { if (ai) return; for (let k = 0; k < 40; k++) { if (vis.every((v) => !v.ox && !v.oy)) return; await sleep(25); } vis.forEach((v) => { v.ox = v.oy = 0; }); };
  const findAll = (swap) => {
    const rs = runs(b), set = new Set(), make = new Map(), cnt = new Map();
    for (const ru of rs) ru.cells.forEach((i) => { set.add(i); cnt.set(i, (cnt.get(i) || 0) + 1); });
    for (const ru of rs) {
      const pos = ru.cells.find((i) => swap?.includes(i)) ?? ru.cells[Math.floor(ru.cells.length / 2)];
      const cross = ru.cells.find((i) => cnt.get(i) > 1);
      if (ru.cells.length >= 5) make.set(pos, { t: ru.t, sp: 'c' });
      else if (cross != null && !make.has(cross)) make.set(cross, { t: ru.t, sp: 'b' });
      else if (ru.cells.length === 4 && !make.has(pos)) make.set(pos, { t: ru.t, sp: ru.dir === 'h' ? 'v' : 'h' });
    }
    return { set, make };
  };
  const resolve = async (who, swap, pre) => {
    let chain = 0;
    if (pre) { chain = 1; crush(who, pre, new Map(), 1); publish(); await sleep(180); fall(); publish(); await settled(); }
    for (;;) {
      const { set, make } = findAll(swap); swap = null;
      if (!set.size) break;
      chain++;
      crush(who, set, make, chain);
      if (chain >= 2) api.setPath('fx', { t: `${who === 'a' ? '🩷' : '💙'} Combo ×${chain} !`, at: Date.now() });
      publish(); await sleep(180); fall(); publish(); await settled();
    }
    // les deux ont joué à moins de 4 s d'écart : bonus « à deux »
    const now = Date.now(), ow = who === 'a' ? 'b' : 'a';
    if (now - lastMoveAt[ow] < 4000 && lastMoveAt[ow] > lastMoveAt[who]) { score.a += 25; score.b += 25; api.setPath('fx', { t: '💞 Coup à deux ! +25 chacun', at: now }); }
    lastMoveAt[who] = now;
    if (!hasMove(b)) { api.setPath('fx', { t: 'Plus de coup possible : on mélange ! 🔀', at: now }); shuffle(); }
    publish();
  };
  const shuffle = () => {
    let k = 0;
    do { const all = b.filter(Boolean); for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; } b.splice(0, b.length, ...all); k++; } while ((runs(b).length || !hasMove(b)) && k < 50);
    if (runs(b).length || !hasMove(b)) for (let i = 0; i < N * N; i++) if (b[i].sp !== 'c') b[i] = fresh(r, b, i);
    vis.forEach((v) => { v.s = 0.3; }); hint = null;
  };
  // un échange (de moi ou de l'autre) : seul l'hôte le joue vraiment
  const hostSwap = async (who, i, j) => {
    if (over || !adj(i, j) || !b[i] || !b[j]) return false;
    const [ix, iy] = rc(i), [jx, jy] = rc(j);
    const anim = () => { vis[i] = { ox: jx - ix, oy: jy - iy, s: 1 }; vis[j] = { ox: ix - jx, oy: iy - jy, s: 1 }; };
    [b[i], b[j]] = [b[j], b[i]]; anim(); await settled();
    const A = b[i], B = b[j];
    if (A.sp === 'c' || B.sp === 'c') {
      const set = new Set([i, j]);
      if (A.sp === 'c' && B.sp === 'c') b.forEach((_, k) => set.add(k));
      else { const t = (A.sp === 'c' ? B : A).t; b.forEach((z, k) => z && z.sp !== 'c' && z.t === t && set.add(k)); }
      [i, j].forEach((k) => { if (b[k].sp === 'c') b[k].done = 1; });
      api.setPath('fx', { t: 'Pelote arc-en-ciel ! 🌈', at: Date.now() });
      await resolve(who, null, set); return true;
    }
    if (A.sp && B.sp) { const set = new Set([i, j]); A.sp = 'h'; B.sp = 'v'; api.setPath('fx', { t: 'Double spéciale ! 💥', at: Date.now() }); await resolve(who, null, set); return true; }
    if (!runs(b).length) { [b[i], b[j]] = [b[j], b[i]]; anim(); await settled(); publish(); return false; }
    await resolve(who, [i, j]); return true;
  };
  // file d'attente : un coup à la fois, dans l'ordre d'arrivée
  const queue = []; let qBusy = false, doneRq = 0;
  if (host) { const rq = G0.rq?.[o] || {}; while (rq[doneRq] != null) doneRq++; }
  const runQueue = async () => {
    if (qBusy) return; qBusy = true; busy = true;
    try { while (queue.length) { const [who, i, j] = queue.shift(); const ok = await hostSwap(who, i, j); if (!ok && who !== me) api.setPath(`no/${who}`, Date.now()); } }
    finally { qBusy = false; busy = false; }
  };
  const hostPull = () => { const rq = api.g.rq?.[o] || {}; while (rq[doneRq] != null) { const [i, j] = String(rq[doneRq++]).split('.').map(Number); queue.push([o, i, j]); } if (queue.length) runQueue(); };
  // ---------- côté invité : le plateau suit celui de l'hôte ----------
  let rqN = Object.keys(G0.rq?.[me] || {}).length, waitUntil = 0;
  const follow = () => {
    const g = api.g; if (host || !g.bd || g.bv === bv) return;
    const nb = decB(g.bd);
    for (let k = 0; k < N * N; k++) {
      const a0 = b[k], a1 = nb[k];
      if ((a0?.t !== a1?.t || a0?.sp !== a1?.sp)) { if (a0 && !ai) { const [x, y] = rc(k); pops.push({ x: (x + 0.5) * CS, y: (y + 0.5) * CS, col: COL[a0.t] || '#fff', at: performance.now() }); } vis[k] = { ox: 0, oy: 0, s: 0.35 }; }
    }
    b.splice(0, b.length, ...nb); ice = [...(g.ice2 || g.ice || '')].map(Number); bv = g.bv; waitUntil = 0; hint = null;
  };
  const askSwap = (i, j) => {
    if (over || !adj(i, j) || !b[i] || !b[j]) return;
    lastAct = Date.now(); hint = null; sel = null; api.setPath(`sel/${me}`, -1);
    if (host) { queue.push([me, i, j]); runQueue(); return; }
    // on montre tout de suite l'échange chez soi, l'hôte confirme (ou annule) juste après
    const [ix, iy] = rc(i), [jx, jy] = rc(j); [b[i], b[j]] = [b[j], b[i]]; vis[i] = { ox: jx - ix, oy: jy - iy, s: 1 }; vis[j] = { ox: ix - jx, oy: iy - jy, s: 1 };
    waitUntil = Date.now() + 2500; api.setPath(`rq/${me}/${rqN++}`, `${i}.${j}`);
  };
  // ---------- Orange (solo) joue sur le même plateau ----------
  if (ai) {
    api.every(2600, () => { follow(); if (left() <= 0 || waitUntil > Date.now()) return; const mv = findMove(b); if (!mv) return; api.setPath(`sel/${me}`, mv[0]); setTimeout(() => askSwap(mv[0], mv[1]), 700); });
    api.onChange(follow); return;
  }
  api.root.innerHTML = `<div class="gpanel tr">
    <div class="tr-head"><b id="tr-time">⏱ ${TIME()} s</b><span>Niv. ${G0.lvl || 1}</span><span class="tr-sc">Toi <b id="tr-me">0</b> · ${esc(api.them)} <b id="tr-them">0</b></span></div>
    <div class="tr-order" id="tr-order"></div>
    <div class="tr-wrap"><canvas id="tr-c" width="640" height="640"></canvas><div class="tr-msg" id="tr-msg"></div></div>
    <p class="small muted" id="tr-tip">Un seul plateau pour vous deux ! Fais glisser une friandise vers sa voisine. <b style="color:#5b8cff">Le carré bleu</b> = là où ${esc(api.them)} touche. 4 alignées = rayée, en L = emballée, 5 = pelote arc-en-ciel. Jouez à moins de 4 s d’écart = 💞 coup à deux !</p></div>`;
  cv = api.root.querySelector('#tr-c'); const c = cv.getContext('2d');
  say = (t, ms = 2000) => { const m = api.root.querySelector('#tr-msg'); if (!m) return; m.textContent = t; m.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => m.classList.remove('on'), ms); };
  const cellAt = (e) => { const rr = cv.getBoundingClientRect(); const x = Math.floor(((e.clientX - rr.left) / rr.width) * N), y = Math.floor(((e.clientY - rr.top) / rr.height) * N); return x >= 0 && y >= 0 && x < N && y < N ? y * N + x : null; };
  const blocked = () => over || (!host && waitUntil > Date.now());
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', (e) => {
    if (blocked()) return; const i = cellAt(e); if (i == null) return;
    cv.setPointerCapture?.(e.pointerId);
    if (sel != null && sel !== i && adj(sel, i)) { const s0 = sel; sel = null; return askSwap(s0, i); }
    sel = i; drag = { i, x: e.clientX, y: e.clientY }; api.setPath(`sel/${me}`, i);
  });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return; const rr = cv.getBoundingClientRect(), cw = rr.width / N;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) < cw * 0.35) return;
    const [x, y] = rc(drag.i); let tx = x, ty = y;
    if (Math.abs(dx) > Math.abs(dy)) tx += Math.sign(dx); else ty += Math.sign(dy);
    const i = drag.i; drag = null;
    if (tx >= 0 && ty >= 0 && tx < N && ty < N) askSwap(i, ty * N + tx);
  });
  const up = () => { drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  let lastFrame = performance.now();
  const frame = (now) => {
    if (!alive()) return;
    if (!host && waitUntil && Date.now() > waitUntil) { waitUntil = 0; bv = -1; follow(); } // pas de réponse : on se recale sur le plateau partagé
    const dt = Math.min(0.05, (now - lastFrame) / 1000); lastFrame = now;
    c.clearRect(0, 0, cv.width, cv.height);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x; c.fillStyle = (x + y) % 2 ? '#fff4e8' : '#ffe9d6'; c.fillRect(x * CS, y * CS, CS, CS);
      if (ice[i]) { c.fillStyle = ice[i] > 1 ? 'rgba(120,190,255,.75)' : 'rgba(160,215,255,.55)'; c.fillRect(x * CS + 2, y * CS + 2, CS - 4, CS - 4);
        c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(x * CS + 10, y * CS + CS - 14); c.lineTo(x * CS + 26, y * CS + 12); if (ice[i] > 1) { c.moveTo(x * CS + CS - 12, y * CS + 16); c.lineTo(x * CS + CS - 26, y * CS + CS - 10); } c.stroke(); }
    }
    if (!busy && !over && Date.now() - lastAct > 7000) { hint ||= findMove(b); if (hint) for (const k of hint) { const [x, y] = rc(k); c.strokeStyle = `rgba(255,193,7,${0.5 + 0.5 * Math.sin(now / 150)})`; c.lineWidth = 5; c.strokeRect(x * CS + 4, y * CS + 4, CS - 8, CS - 8); } }
    const ts = api.g.sel?.[o]; if (ts != null && ts >= 0) { const [x, y] = rc(ts); c.strokeStyle = '#5b8cff'; c.lineWidth = 6; c.setLineDash([10, 6]); c.strokeRect(x * CS + 5, y * CS + 5, CS - 10, CS - 10); c.setLineDash([]); }
    if (sel != null) { const [x, y] = rc(sel); c.strokeStyle = '#ff6b9d'; c.lineWidth = 5; c.strokeRect(x * CS + 3, y * CS + 3, CS - 6, CS - 6); }
    const sp = 11 * dt;
    for (let i = 0; i < N * N; i++) {
      const v = vis[i];
      if (v.ox) v.ox = Math.abs(v.ox) <= sp ? 0 : v.ox - Math.sign(v.ox) * sp;
      if (v.oy) v.oy = Math.abs(v.oy) <= sp * 1.4 ? 0 : v.oy - Math.sign(v.oy) * sp * 1.4;
      if (v.s !== 1) v.s += (1 - v.s) * Math.min(1, dt * 8);
      if (Math.abs(v.s - 1) < 0.02) v.s = 1;
      const [x, y] = rc(i);
      treat(c, b[i], (x + 0.5 + v.ox) * CS, (y + 0.5 + v.oy) * CS, (CS / 2) * 0.9 * v.s, now);
    }
    for (let k = pops.length - 1; k >= 0; k--) {
      const p = pops[k], a = (now - p.at) / 350; if (a >= 1) { pops.splice(k, 1); continue; }
      c.globalAlpha = 1 - a; c.strokeStyle = p.col; c.lineWidth = 6; c.beginPath(); c.arc(p.x, p.y, CS * (0.3 + a * 0.6), 0, 7); c.stroke();
      for (let s = 0; s < 6; s++) { const an = s * 1.05; c.fillStyle = p.col; c.beginPath(); c.arc(p.x + Math.cos(an) * CS * a * 0.8, p.y + Math.sin(an) * CS * a * 0.8, 5, 0, 7); c.fill(); }
      c.globalAlpha = 1;
    }
    for (let k = floats.length - 1; k >= 0; k--) {
      const f = floats[k], a = (now - f.at) / 900; if (a >= 1) { floats.splice(k, 1); continue; }
      c.globalAlpha = 1 - a; c.font = 'bold 34px system-ui'; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = INK; c.strokeText(f.t, f.x, f.y - a * 50); c.fillStyle = f.who && f.who !== me ? '#8fb3ff' : '#ffd23f'; c.fillText(f.t, f.x, f.y - a * 50); c.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  cv.__tr = { b, get ice() { return ice; }, move: () => findMove(b), swap: (i, j) => askSwap(i, j), get busy() { return busy || waitUntil > Date.now(); }, get score() { return api.g.sc?.[me] || 0; }, get board() { return encB(b); }, get bv() { return bv; } }; // (pour les tests)
  const ICON = (k) => { const cv2 = document.createElement('canvas'); cv2.width = cv2.height = 44; const x = cv2.getContext('2d');
    if (k === 'ice') { x.fillStyle = 'rgba(140,200,255,.9)'; x.fillRect(4, 4, 36, 36); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(12, 32); x.lineTo(28, 10); x.stroke(); x.strokeStyle = INK; x.lineWidth = 2; x.strokeRect(4, 4, 36, 36); }
    else shape(x, +k, 22, 22, 18); return cv2.toDataURL(); };
  const icons = Object.fromEntries(needKeys.map((k) => [k, ICON(k)]));
  let orderHtml = '', lastFx = api.g.fx?.at || 0, lastNo = api.g.no?.[me] || 0;
  const info = () => {
    if (!alive()) return;
    const g = api.g;
    if (host) hostPull(); else follow();
    if (g.fx && g.fx.at !== lastFx) { lastFx = g.fx.at; say(g.fx.t, 1500); }
    if (g.no?.[me] && g.no[me] !== lastNo) { lastNo = g.no[me]; say('Oups, ça ne fait pas d’alignement (ou le plateau a bougé) 😼', 1500); navigator.vibrate?.(15); }
    api.root.querySelector('#tr-time').textContent = over ? '⏱ fini' : `⏱ ${Math.ceil(left())} s`;
    api.root.querySelector('#tr-me').textContent = g.sc?.[me] || 0;
    api.root.querySelector('#tr-them').textContent = g.sc?.[o] || 0;
    const h = needKeys.map((k) => { const have = Math.min(need[k], total(k)), mine = g.col?.[me]?.[k] || 0, p = Math.round((have / need[k]) * 100);
      return `<div class="tr-goal ${have >= need[k] ? 'ok' : ''}" title="${k === 'ice' ? 'glaçons cassés' : NAMES[k]}"><img src="${icons[k]}" alt=""><b>${have}/${need[k]}</b><i style="--p:${p}%"></i><small>toi ${mine}</small></div>`; }).join('');
    if (h !== orderHtml) { orderHtml = h; api.root.querySelector('#tr-order').innerHTML = `<p class="small"><b>La commande d’Orange</b> (ensemble) :</p><div class="tr-goals">${h}</div>`; }
    const done = needKeys.every((k) => total(k) >= need[k]);
    if (!over && left() <= 0) { over = true; finAt = Date.now(); sel = null; say('Temps écoulé ! ⏱', 3000); }
    if (ended || !host) return;
    const sumTxt = () => `${(g.sc?.a || 0) + (g.sc?.b || 0)} points à vous deux.`;
    if (done && !qBusy) { ended = true; api.end({ win: true, text: `La commande d’Orange est complète ! 🎉 ${sumTxt()} Orange reçoit un poisson 🐟`, pantry: { fish: 1 } }); return; }
    if (over && !qBusy && Date.now() - finAt > 1500) { ended = true; const pct = Math.round(needKeys.reduce((s, k) => s + Math.min(1, total(k) / need[k]), 0) / needKeys.length * 100); api.end({ win: false, text: `Commande remplie à ${pct} %. ${sumTxt()}` }); }
  };
  api.onChange(() => info());
  api.every(250, info);
  info();
}
