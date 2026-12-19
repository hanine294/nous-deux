// ---------- LE MINI-GOLF D'ORANGE ----------
// Chacun son tour sur le même parcours, en direct. Les deux balles sont sur le terrain.
// Anti-décalage : chaque tir est ajouté à la liste mv/n (angle, force, et le moment du moulin). Les deux téléphones
// calculent EXACTEMENT le même trajet avec le même code ; le tireur écrit en plus le point d'arrivée res/n qui fait foi.
const INK = '#1d1420', ME = '#ff6b9d', THEM = '#5b8cff';
const W = 360, H = 560, BR = 7, HR = 11, DT = 1 / 120, MAXS = 8, HOLES = 6;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const oth = (r) => (r === 'a' ? 'b' : 'a');
const rect = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2]];
// Les trous : contour, murs intérieurs, bumpers, sable, eau, pentes, moulins
const COURSE = [
  { n: 'Tout droit', out: rect(100, 40, 260, 520), tee: [180, 470], hole: [180, 95], par: 2 },
  { n: 'Le virage', out: [[60, 40], [300, 40], [300, 180], [170, 180], [170, 520], [60, 520]], tee: [115, 470], hole: [250, 100], par: 3 },
  { n: 'Les champignons', out: rect(70, 40, 290, 520), bump: [[130, 290, 22], [230, 290, 22], [180, 200, 20]], tee: [180, 480], hole: [180, 85], par: 3 },
  { n: 'La mare', out: rect(60, 40, 300, 520), sand: [[150, 240, 300, 300]], water: [[60, 320, 190, 380]], tee: [240, 480], hole: [110, 90], par: 3 },
  { n: 'Le moulin', out: rect(100, 40, 260, 520), walls: [[[100, 290], [128, 290]], [[232, 290], [260, 290]]], mill: [[180, 290, 66, 1.7]], tee: [180, 480], hole: [180, 90], par: 3 },
  { n: 'Le zigzag', out: rect(60, 40, 300, 520), walls: [[[60, 370], [235, 370]], [[125, 210], [300, 210]]], slope: [[60, 210, 300, 370, -70, 0]], tee: [90, 480], hole: [90, 100], par: 4 },
  { n: 'Le pont', out: rect(50, 40, 310, 520), water: [[50, 230, 150, 300], [210, 230, 310, 300]], walls: [[[150, 230], [150, 300]], [[210, 230], [210, 300]]], bump: [[180, 170, 16]], tee: [180, 480], hole: [180, 80], par: 3 },
  { n: 'Les deux moulins', out: rect(90, 40, 270, 520), walls: [[[90, 360], [118, 360]], [[242, 360], [270, 360]], [[90, 200], [118, 200]], [[242, 200], [270, 200]]], mill: [[180, 360, 62, 1.9], [180, 200, 62, -2.3]], slope: [[90, 60, 270, 150, 0, 60]], tee: [180, 490], hole: [180, 85], par: 4 },
  { n: 'L’entonnoir', out: [[40, 40], [320, 40], [320, 330], [210, 440], [210, 520], [150, 520], [150, 440], [40, 330]], bump: [[110, 150, 18], [250, 150, 18]], sand: [[150, 60, 210, 110]], water: [[150, 250, 210, 300]], mill: [[180, 380, 30, 2.6]], tee: [180, 490], hole: [180, 80], par: 4 },
];
// ---------- PARCOURS CRÉÉS À L'INFINI ----------
// Un trou est fabriqué à partir d'une graine et d'une difficulté d ; on vérifie qu'Orange arrive à le finir.
function rng(seed) { let x = (seed >>> 0) || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }
const R1 = (v) => Math.round(v);
const NAMES = ['Le petit pont', 'La colline', 'Les cailloux', 'Le serpent', 'La forêt', 'Le labyrinthe', 'Les tourbillons', 'Le marais', 'La cascade', 'Le château', 'Le grand huit', 'Les dunes', 'Le volcan', 'L’île', 'La piste d’Orange', 'Les champignons géants', 'Le jardin secret', 'La tempête'];
function shapeOf(r, d) {
  const kinds = ['rect', 'L', 'zig', 'funnel', 'S', 'U'].slice(0, 2 + Math.min(4, Math.floor(d / 2)));
  const k = kinds[Math.floor(r() * kinds.length)], w = Math.max(110, 200 - d * 9 + r() * 30);
  const flip = r() < 0.5, fx = (x) => (flip ? W - x : x);
  const mk = (pts) => pts.map(([x, y]) => [R1(fx(x)), R1(y)]);
  if (k === 'rect') { const x1 = 180 - w / 2, x2 = 180 + w / 2; return { k, out: mk(rect(x1, 40, x2, 520)), tee: [fx(180), 480], hole: [fx(180 + (r() - 0.5) * (w - 60)), 85], walls: [] }; }
  if (k === 'L') { const cw = Math.max(90, w * 0.7); return { k, out: mk([[50, 40], [310, 40], [310, 40 + cw], [50 + cw, 40 + cw], [50 + cw, 520], [50, 520]]), tee: [fx(50 + cw / 2), 480], hole: [fx(270), 40 + cw / 2], walls: [] }; }
  if (k === 'zig') { const n = 1 + Math.min(3, Math.floor(d / 4)), out = rect(50, 40, 310, 520), walls = [], gap = Math.max(70, 120 - d * 3);
    for (let i = 0; i < n; i++) { const y = 520 - ((i + 1) * 480) / (n + 1), left = i % 2 === 0; walls.push(left ? [[50, y], [310 - gap, y]] : [[50 + gap, y], [310, y]]); }
    return { k, out: mk(out), tee: [fx(n % 2 ? 280 : 80), 485], hole: [fx(n % 2 ? 80 : 280), 80], walls: walls.map((w2) => mk(w2)), lanes: n }; }
  if (k === 'funnel') { const nw = Math.max(70, 120 - d * 3); return { k, out: mk([[40, 40], [320, 40], [320, 300], [180 + nw / 2, 380], [180 + nw / 2, 520], [180 - nw / 2, 520], [180 - nw / 2, 380], [40, 300]]), tee: [fx(180), 490], hole: [fx(60 + r() * 240), 80], walls: [] }; }
  if (k === 'S') { const cw = Math.max(90, w * 0.6); return { k, out: mk([[40, 520], [40 + cw, 520], [40 + cw, 330 + cw / 2], [320, 330 + cw / 2], [320, 40], [320 - cw, 40], [320 - cw, 230 - cw / 2], [40, 230 - cw / 2]]), tee: [fx(40 + cw / 2), 490], hole: [fx(320 - cw / 2), 75], walls: [[[40 + cw, 330 + cw / 2], [40 + cw, 330 + cw / 2]]].slice(0, 0) }; }
  // U : on monte à gauche, on redescend à droite
  const cw = Math.max(90, w * 0.55); return { k, out: mk([[40, 40], [320, 40], [320, 520], [320 - cw, 520], [320 - cw, 40 + cw], [40 + cw, 40 + cw], [40 + cw, 520], [40, 520]]), tee: [fx(40 + cw / 2), 490], hole: [fx(320 - cw / 2), 480], walls: [] };
}
// point dans le polygone ?
function inPoly(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; }
function genHole(seed, d) {
  const r = rng(seed), sh = shapeOf(r, d), h = { n: NAMES[seed % NAMES.length], out: sh.out, tee: sh.tee.map(R1), hole: sh.hole.map(R1), walls: sh.walls || [], bump: [], sand: [], water: [], slope: [], mill: [], gen: 1 };
  const free = (x, y, m = 40) => inPoly(x, y, h.out) && Math.hypot(x - h.tee[0], y - h.tee[1]) > m + 15 && Math.hypot(x - h.hole[0], y - h.hole[1]) > m && [[0, 0], [m * 0.6, 0], [-m * 0.6, 0], [0, m * 0.6], [0, -m * 0.6]].every(([a, b]) => inPoly(x + a, y + b, h.out));
  const spot = (m) => { for (let t = 0; t < 40; t++) { const x = 50 + r() * 260, y = 60 + r() * 420; if (free(x, y, m)) return [R1(x), R1(y)]; } return null; };
  const n = Math.min(9, 1 + Math.floor(d * 0.8));
  const pool = ['bump', 'bump', 'sand'];
  if (d >= 2) pool.push('slope', 'sand'); if (d >= 3) pool.push('water', 'bump'); if (d >= 4) pool.push('mill', 'water'); if (d >= 6) pool.push('mill', 'slope', 'water');
  for (let i = 0; i < n; i++) {
    const k = pool[Math.floor(r() * pool.length)];
    if (k === 'bump') { const p = spot(34); if (p) h.bump.push([p[0], p[1], R1(13 + r() * 10)]); }
    if (k === 'sand') { const p = spot(45); if (p) { const ww = 50 + r() * 50, hh = 30 + r() * 30; h.sand.push([R1(p[0] - ww / 2), R1(p[1] - hh / 2), R1(p[0] + ww / 2), R1(p[1] + hh / 2)]); } }
    if (k === 'water') { const p = spot(50); if (p) { const ww = 40 + r() * Math.min(70, 30 + d * 6), hh = 26 + r() * 30; h.water.push([R1(p[0] - ww / 2), R1(p[1] - hh / 2), R1(p[0] + ww / 2), R1(p[1] + hh / 2)]); } }
    if (k === 'slope') { const p = spot(55); if (p) { const ww = 80 + r() * 80, hh = 60 + r() * 60, a = r() * Math.PI * 2, f = 40 + Math.min(70, d * 7); h.slope.push([R1(p[0] - ww / 2), R1(p[1] - hh / 2), R1(p[0] + ww / 2), R1(p[1] + hh / 2), R1(Math.cos(a) * f), R1(Math.sin(a) * f)]); } }
    if (k === 'mill') { const p = spot(55); if (p) h.mill.push([p[0], p[1], R1(28 + r() * 22), Math.round((1.4 + r() * (1 + d * 0.12)) * (r() < 0.5 ? -1 : 1) * 100) / 100]); }
  }
  return h;
}
// Orange essaie le trou : si elle le finit en peu de coups, il est gardé ; le par vient de là
function solveHole(h, seed) {
  const r = rng(seed ^ 0x5bd1e995);
  let x = h.tee[0], y = h.tee[1];
  for (let k = 1; k <= 7; k++) {
    const base = Math.atan2(h.hole[1] - y, h.hole[0] - x); let best = null;
    for (let i = 0; i < 46; i++) {
      const a = i < 16 ? base + (r() - 0.5) * 0.6 : r() * Math.PI * 2, pw = 140 + r() * 620;
      const s = simShot(h, x, y, a, pw, 0);
      if (s.in) return k;
      const dd = Math.hypot(s.x - h.hole[0], s.y - h.hole[1]) + (s.water ? 999 : 0) - (s.water ? 0 : Math.hypot(x - h.hole[0], y - h.hole[1]) * 0);
      if (!best || dd < best.d) best = { d: dd, x: s.x, y: s.y };
    }
    if (best.d >= 999) return 0; x = best.x; y = best.y;
  }
  return 0;
}
export function makeCourse(seed, lvl) {
  const r = rng(seed), n = Math.min(9, 6 + Math.floor((lvl - 1) / 3)), out = [];
  for (let i = 0; i < n; i++) {
    if (lvl <= 2 && i < 3 && r() < 0.6) { out.push(Math.min(COURSE.length - 1, i + lvl - 1)); continue; }
    const d = Math.max(1, lvl * 0.7 + i * 0.45);
    let ok = null;
    for (let t = 0; t < 10 && !ok; t++) { const sd = Math.floor(r() * 1e9 / NAMES.length) * NAMES.length + ((Math.floor(seed / 7) + i * 5) % NAMES.length), h = genHole(sd, d), k = solveHole(h, sd); if (k && k <= 6) { h.par = Math.max(2, Math.min(5, k + (d > 6 ? 0 : 1))); ok = h; } }
    out.push(ok || Math.min(COURSE.length - 1, 2 + (i % (COURSE.length - 2))));
  }
  return out;
}
const holeOf = (spec, list) => (typeof spec === 'number' ? COURSE[spec] : spec);
function segsOf(h) {
  const s = [], o = h.out; for (let i = 0; i < o.length; i++) s.push([o[i], o[(i + 1) % o.length]]);
  return s.concat(h.walls || []);
}
const inR = (x, y, r) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
function collideSeg(b, a, c, rest = 0.78) {
  const ex = c[0] - a[0], ey = c[1] - a[1], L2 = ex * ex + ey * ey;
  let t = ((b.x - a[0]) * ex + (b.y - a[1]) * ey) / L2; t = Math.max(0, Math.min(1, t));
  const px = a[0] + ex * t, py = a[1] + ey * t, dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
  if (d >= BR || d === 0) return false;
  const nx = dx / d, ny = dy / d; b.x = px + nx * BR; b.y = py + ny * BR;
  const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + rest) * vn * nx; b.vy -= (1 + rest) * vn * ny; }
  return true;
}
// Simulation d'un tir : renvoie le chemin (pour l'animation) et l'arrivée
export function simShot(hi, x, y, ang, pow, ph) {
  const h = typeof hi === 'number' ? COURSE[hi] : hi, segs = segsOf(h), b = { x, y, vx: Math.cos(ang) * pow, vy: Math.sin(ang) * pow };
  const path = [[x, y]]; let t = ph || 0, water = false, sunk = false;
  for (let step = 0; step < 120 * 14; step++) {
    t += DT;
    const sand = (h.sand || []).some((r) => inR(b.x, b.y, r));
    for (const s of h.slope || []) if (inR(b.x, b.y, s)) { b.vx += s[4] * DT; b.vy += s[5] * DT; }
    const sp = Math.hypot(b.vx, b.vy), dec = (sand ? 520 : 70) * DT + sp * (sand ? 3.2 : 0.55) * DT;
    if (sp > 0) { const k = Math.max(0, sp - dec) / sp; b.vx *= k; b.vy *= k; }
    b.x += b.vx * DT; b.y += b.vy * DT;
    for (const s of segs) collideSeg(b, s[0], s[1]);
    for (const m of h.mill || []) { const a = m[3] * t, c = Math.cos(a), si = Math.sin(a); collideSeg(b, [m[0] - c * m[2], m[1] - si * m[2]], [m[0] + c * m[2], m[1] + si * m[2]], 0.9); }
    for (const [cx, cy, r] of h.bump || []) { const dx = b.x - cx, dy = b.y - cy, d = Math.hypot(dx, dy); if (d < r + BR && d > 0) { const nx = dx / d, ny = dy / d; b.x = cx + nx * (r + BR); b.y = cy + ny * (r + BR); const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 2.15 * vn * nx; b.vy -= 2.15 * vn * ny; } } }
    if ((h.water || []).some((r) => inR(b.x, b.y, r))) { water = true; path.push([b.x, b.y]); break; }
    const dh = Math.hypot(b.x - h.hole[0], b.y - h.hole[1]), sp2 = Math.hypot(b.vx, b.vy);
    if (dh < HR - 2 && sp2 < 420) { sunk = true; path.push([h.hole[0], h.hole[1]]); break; }
    if (dh < HR + 4 && sp2 >= 420) { b.vx += (h.hole[0] - b.x) * 2; b.vy += (h.hole[1] - b.y) * 2; } // la balle frôle le trou
    if (step % 4 === 0) path.push([b.x, b.y]);
    if (sp2 < 6) break;
  }
  return { path, x: water ? x : b.x, y: water ? y : b.y, in: sunk, water };
}

export const golf = {
  id: 'golf', levels: true, emoji: '⛳', name: 'Le mini-golf d’Orange',
  desc: 'Chacun son tour sur le même parcours : moulins, bumpers, sable, mare… des parcours nouveaux à chaque partie, de plus en plus durs à chaque niveau. Le moins de coups gagne !',
  chat: ['⛳ Joli coup', '😱 Dans l’eau !', '😏 Trop facile', '😘 Bisou', '⏳ À toi', '👍'],
  init: (seed, count) => { const lvl = (count || 0) + 1, holes = makeCourse(seed, lvl); return { seed, lvl, first: count % 2 ? 'b' : 'a', course: JSON.stringify(holes) }; },
  run(api) { play(api, false); },
  soloBot(api) { play(api, true); },
};

function play(api, ai) {
  const me = api.role, o = oth(me), g0 = api.g, holes = g0.course ? JSON.parse(g0.course) : g0.holes || [0, 1, 2, 3, 4, 5], HO = (i) => holeOf(holes[i]);
  // état rejoué
  let hole = 0, balls = null, turn = g0.first || 'a', strokes = [], over = false, done = 0, anim = null, msg = '', msgT = 0, aim = null, busy = false;
  const startHole = (i, first) => { hole = i; const t = HO(i).tee; balls = { a: { x: t[0] - 9, y: t[1], in: false, s: 0 }, b: { x: t[0] + 9, y: t[1], in: false, s: 0 } }; turn = first; };
  startHole(0, g0.first || 'a');
  const total = (r) => strokes.reduce((a, h) => a + (h?.[r] || 0), 0);
  const apply = (m, n) => {
    if (m.h !== hole || over) return;
    const bl = balls[m.by]; if (bl.in) return;
    const r = simShot(holes[hole], bl.x, bl.y, m.a, m.p, m.ph);
    const res = (api.g.res || {})[n];
    const fin = res ? { ...r, x: res.x, y: res.y, in: !!res.in, water: !!res.w } : r;
    if (!res && m.by === me) api.setPath(`res/${n}`, { x: Math.round(r.x * 100) / 100, y: Math.round(r.y * 100) / 100, in: r.in ? 1 : 0, w: r.water ? 1 : 0 });
    if (!ai) anim = { path: r.path, by: m.by, i: 0 };
    quietUntil = performance.now() + (r.path.length / 2) * 17 + 700;
    bl.x = fin.x; bl.y = fin.y; bl.s += 1 + (fin.water ? 1 : 0); if (fin.in) bl.in = true;
    if (!bl.in && bl.s >= MAXS) { bl.in = true; bl.s = MAXS; bl.max = true; }
    if (!ai) { msg = fin.in ? (bl.s === 1 ? 'Trou en un ! 🏆' : m.by === me ? 'Dans le trou ! 🎉' : `${esc(api.them)} est dans le trou`) : fin.water ? 'Plouf ! +1 coup 💦' : bl.max ? 'Trop de coups : balle ramassée' : ''; msgT = msg ? 2 : 0; }
    const ot = oth(m.by);
    if (balls.a.in && balls.b.in) {
      strokes[hole] = { a: balls.a.s, b: balls.b.s };
      if (hole + 1 >= holes.length) { over = true; endGame(); }
      else { const first = balls.a.s === balls.b.s ? ot : balls.a.s < balls.b.s ? 'a' : 'b'; const nx = hole + 1; setTimeout(() => {}, 0); pendingHole = { i: nx, first, at: performance.now() + (ai ? 0 : 1600) }; }
    } else turn = balls[ot].in ? m.by : ot;
    hud();
  };
  let pendingHole = null, quietUntil = 0;
  let pulling = false;
  const pull = () => {
    if (pulling) return; pulling = true;
    try {
      const mv = api.g.mv || {};
      while (mv[done] != null) {
        if (pendingHole) { startHole(pendingHole.i, pendingHole.first); pendingHole = null; }
        const n = done++; apply(mv[n], n);
      }
    } finally { pulling = false; }
    if (pendingHole && performance.now() >= Math.max(pendingHole.at, ai ? quietUntil : 0) && !anim) { startHole(pendingHole.i, pendingHole.first); pendingHole = null; hud(); }
  };
  const shoot = (a, p) => { if (over || turn !== me || pendingHole || busy) return; busy = true; turn = null; api.setPath(`mv/${done}`, { h: hole, by: me, a: Math.round(a * 1e4) / 1e4, p: Math.round(p), ph: Math.round(((Date.now() / 1000) % 60) * 100) / 100 }); setTimeout(() => (busy = false), 300); };
  function endGame() {
    if (!api.host) return;
    const ta = total('a'), tb = total('b'), w = ta === tb ? null : ta < tb ? 'a' : 'b';
    const title = api.solo ? (w === me ? 'Tu as battu Orange ! 🏆' : w ? 'Orange a gagné ! 😼' : 'Égalité ! 🤝') : w ? `${w === 'a' ? '🩷' : '💙'} Victoire !` : 'Égalité ! 🤝';
    setTimeout(() => api.end({ win: api.solo ? w === me : true, title, text: `Coups au total : ${ta} – ${tb} (le moins gagne)`, winner: w || '' }), 1800);
  }
  // ----- Orange vise -----
  if (ai) {
    let th = false;
    api.every(500, () => {
      pull();
      if (over || turn !== me || th || pendingHole || performance.now() < quietUntil) return; th = true;
      setTimeout(() => {
        const bl = balls[me], h = HO(hole), base = Math.atan2(h.hole[1] - bl.y, h.hole[0] - bl.x), lv = api.g.lvl || 1;
        let best = null;
        for (let i = 0; i < 70; i++) {
          const a = i < 20 ? base + (Math.random() - 0.5) * 0.5 : Math.random() * Math.PI * 2, p = 120 + Math.random() * 640;
          const r = simShot(holes[hole], bl.x, bl.y, a, p, (Date.now() / 1000) % 60);
          const d = r.in ? -100 : Math.hypot(r.x - h.hole[0], r.y - h.hole[1]) + (r.water ? 400 : 0);
          if (!best || d < best.d) best = { a, p, d };
        }
        const noise = Math.max(0.02, 0.12 - lv * 0.012);
        shoot(best.a + (Math.random() - 0.5) * noise, best.p * (1 + (Math.random() - 0.5) * noise));
        th = false;
      }, 900 + Math.random() * 700);
    });
    api.onChange(pull); pull(); return;
  }
  // ----- écran -----
  api.root.innerHTML = `<div class="gpanel pl"><div class="pl-head"><span class="pl-them">${esc(api.them)} <b id="pl-t">0</b></span><span id="pl-turn" class="pl-turn"></span><span class="pl-me">Toi <b id="pl-m">0</b></span></div>
    <div class="pl-wrap"><canvas id="gf" width="${W * 2}" height="${H * 2}"></canvas></div><p class="small muted center" id="gf-tip">Tire ton doigt en arrière depuis ta balle rose, comme un lance-pierre, puis lâche.</p></div>`;
  const cv = api.root.querySelector('#gf'), c = cv.getContext('2d');
  function hud() {
    if (!api.root.querySelector('#pl-turn')) return;
    api.root.querySelector('#pl-m').textContent = total(me) + (balls && !strokes[hole] ? balls[me].s : 0);
    api.root.querySelector('#pl-t').textContent = total(o) + (balls && !strokes[hole] ? balls[o].s : 0);
    const h = HO(hole);
    api.root.querySelector('#pl-turn').innerHTML = over ? 'Partie finie !' : `Niveau ${api.g.lvl || 1} · Trou ${hole + 1}/${holes.length} · ${h.n} (par ${h.par})<br>${pendingHole ? 'Trou suivant…' : turn === me ? '<b class="pl-you">À toi de tirer !</b>' : `Au tour de ${esc(api.them)}…`}`;
  }
  const P = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
  cv.addEventListener('pointerdown', (e) => { if (turn !== me || over || anim || pendingHole) return; cv.setPointerCapture(e.pointerId); const p = P(e); aim = { sx: p[0], sy: p[1], x: p[0], y: p[1] }; });
  cv.addEventListener('pointermove', (e) => { if (!aim) return; const p = P(e); aim.x = p[0]; aim.y = p[1]; });
  const release = () => { if (!aim) return; const dx = aim.sx - aim.x, dy = aim.sy - aim.y, d = Math.hypot(dx, dy); aim = null; if (d < 12) return; shoot(Math.atan2(dy, dx), Math.min(780, d * 6)); navigator.vibrate?.(12); };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', () => (aim = null));
  const drawBall = (x, y, col) => { c.fillStyle = '#0003'; c.beginPath(); c.ellipse(x + 2, y + 3, BR, BR * 0.7, 0, 0, 7); c.fill(); c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, BR, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff9'; c.beginPath(); c.arc(x - 2, y - 2, 2.2, 0, 7); c.fill(); };
  function frame(now) {
    if (!cv.isConnected) return;
    pull();
    const h = HO(hole), t = (Date.now() / 1000) % 60;
    c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, W, H);
    c.fillStyle = '#cfeec0'; c.fillRect(0, 0, W, H);
    // gazon
    c.save(); c.beginPath(); h.out.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fillStyle = '#7fd37a'; c.fill(); c.clip();
    for (let y = 0; y < H; y += 40) { c.fillStyle = '#76ca71'; c.fillRect(0, y, W, 20); }
    for (const s of h.slope || []) { c.fillStyle = '#6fbf6a'; c.fillRect(s[0], s[1], s[2] - s[0], s[3] - s[1]); c.strokeStyle = '#ffffff99'; c.lineWidth = 3; const ang = Math.atan2(s[5], s[4]); for (let x = s[0] + 25; x < s[2]; x += 50) for (let y = s[1] + 25; y < s[3]; y += 50) { c.save(); c.translate(x, y); c.rotate(ang); c.beginPath(); c.moveTo(-9, -6); c.lineTo(3, 0); c.lineTo(-9, 6); c.stroke(); c.restore(); } }
    for (const r of h.sand || []) { c.fillStyle = '#f3dc9b'; c.beginPath(); c.roundRect(r[0], r[1], r[2] - r[0], r[3] - r[1], 14); c.fill(); c.fillStyle = '#d9bd72'; for (let i = 0; i < 25; i++) c.fillRect(r[0] + ((i * 37) % (r[2] - r[0])), r[1] + ((i * 23) % (r[3] - r[1])), 2, 2); }
    for (const r of h.water || []) { c.fillStyle = '#6cc4ff'; c.beginPath(); c.roundRect(r[0], r[1], r[2] - r[0], r[3] - r[1], 10); c.fill(); c.strokeStyle = '#ffffffaa'; c.lineWidth = 2; for (let y = r[1] + 12; y < r[3]; y += 16) { c.beginPath(); for (let x = r[0] + 6; x < r[2] - 6; x += 4) c.lineTo(x, y + Math.sin(x / 8 + now / 300) * 2); c.stroke(); } }
    c.restore();
    c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); h.out.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.stroke();
    c.strokeStyle = '#a0643c'; c.lineWidth = 7; c.beginPath(); h.out.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.stroke();
    for (const [a, b] of h.walls || []) { c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 9; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); c.strokeStyle = '#c98a5a'; c.lineWidth = 5; c.stroke(); }
    for (const [x, y, r] of h.bump || []) { c.fillStyle = '#ff8fab'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff'; for (const [dx, dy] of [[-0.4, -0.3], [0.3, -0.4], [0, 0.35]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, r * 0.17, 0, 7); c.fill(); } }
    // trou + drapeau
    c.fillStyle = INK; c.beginPath(); c.arc(h.hole[0], h.hole[1], HR, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(h.hole[0], h.hole[1]); c.lineTo(h.hole[0], h.hole[1] - 40); c.stroke();
    c.fillStyle = ME; c.beginPath(); c.moveTo(h.hole[0], h.hole[1] - 40); c.lineTo(h.hole[0] + 22, h.hole[1] - 33); c.lineTo(h.hole[0], h.hole[1] - 26); c.closePath(); c.fill(); c.stroke();
    // balles
    let ax = null;
    if (anim) { const p = anim.path[Math.min(anim.path.length - 1, Math.floor(anim.i))]; ax = { by: anim.by, x: p[0], y: p[1] }; anim.i += 2; if (anim.i >= anim.path.length + 6) { anim = null; hud(); } }
    for (const r of [o, me]) { const b = balls[r]; if (!b) continue; if (ax && ax.by === r) { drawBall(ax.x, ax.y, r === me ? ME : THEM); continue; } if (b.in) continue; drawBall(b.x, b.y, r === me ? ME : THEM); if (turn === r && !anim && !pendingHole) { c.strokeStyle = r === me ? ME : THEM; c.lineWidth = 2; c.globalAlpha = 0.5 + 0.4 * Math.sin(now / 200); c.beginPath(); c.arc(b.x, b.y, BR + 6, 0, 7); c.stroke(); c.globalAlpha = 1; } }
    // moulins (avec le temps de la simulation pendant un tir)
    for (const m of h.mill || []) { const tt = anim ? (api.g.mv?.[done - 1]?.ph || 0) + anim.i * 4 * DT : t, a = m[3] * tt, cc = Math.cos(a), ss = Math.sin(a); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 10; c.beginPath(); c.moveTo(m[0] - cc * m[2], m[1] - ss * m[2]); c.lineTo(m[0] + cc * m[2], m[1] + ss * m[2]); c.stroke(); c.strokeStyle = '#ffd23f'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#ff7a9a'; c.beginPath(); c.arc(m[0], m[1], 7, 0, 7); c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); }
    // visée
    if (aim && balls[me]) { const b = balls[me], dx = aim.sx - aim.x, dy = aim.sy - aim.y, d = Math.min(130, Math.hypot(dx, dy)), a = Math.atan2(dy, dx); c.setLineDash([6, 6]); c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(b.x + Math.cos(a) * d * 1.2, b.y + Math.sin(a) * d * 1.2); c.stroke(); c.setLineDash([]); const pw = d / 130; c.fillStyle = `hsl(${120 - pw * 120},80%,55%)`; c.fillRect(10, H - 22, pw * 120, 12); c.strokeRect(10, H - 22, 120, 12); }
    if (msgT > 0) { msgT -= 1 / 60; c.font = '900 22px ui-rounded, system-ui'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = INK; c.strokeText(msg, W / 2, H / 2); c.fillStyle = '#fff'; c.fillText(msg, W / 2, H / 2); }
    requestAnimationFrame(frame);
  }
  cv.__gf = { get target() { return HO(hole).hole; }, get balls() { return balls; }, get turn() { return turn; }, get hole() { return hole; }, get over() { return over; }, get strokes() { return strokes; }, get busy() { return !!anim || !!pendingHole; }, shoot, holes };
  api.onChange(pull); api.every(400, () => { pull(); hud(); });
  hud(); requestAnimationFrame(frame);
}
