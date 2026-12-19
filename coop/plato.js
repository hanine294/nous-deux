// ---------- Jeux de plateau chacun son tour, en direct : 4 à la suite, tir à l'arc, foot de table ----------
// Principe anti-décalage : chaque coup est AJOUTÉ à une liste (mv/0, mv/1, …) par celui dont c'est le tour.
// Les deux téléphones rejouent la même liste dans le même ordre : ils voient exactement la même partie.
const INK = '#1d1420', ME = '#ff6b9d', THEM = '#5b8cff';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const oth = (r) => (r === 'a' ? 'b' : 'a');
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
function moveList(api, onMove) {
  let done = 0;
  const pull = () => { const mv = api.g.mv || {}; while (mv[done] != null) { const m = mv[done]; onMove(m, done); done++; } };
  api.onChange(pull); api.every(400, pull);
  return { pull, get n() { return done; }, push: (m) => api.setPath(`mv/${done}`, { ...m, by: api.role }) };
}
const head = (api, extra = '') => `<div class="pl-head"><span class="pl-them">${esc(api.them)} <b id="pl-t">0</b></span><span id="pl-turn" class="pl-turn"></span><span class="pl-me">Toi <b id="pl-m">0</b></span></div>${extra}`;
const finish = (api, winner, txt) => {
  if (!api.host) return;
  const me = api.role;
  const title = api.solo ? (winner === me ? 'Tu as battu Orange ! 🏆' : winner ? 'Orange a gagné ! 😼' : 'Égalité ! 🤝') : winner ? `${winner === 'a' ? '🩷' : '💙'} Victoire !` : 'Égalité ! 🤝';
  api.end({ win: api.solo ? winner === me : true, title, text: txt, winner: winner || '' });
};
const pawDisc = (c, x, y, r, col, paw = true) => {
  c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = Math.max(2, r * 0.14); c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = r * 0.1; c.beginPath(); c.arc(x, y, r * 0.72, 0, 7); c.stroke();
  if (!paw) return;
  c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.ellipse(x, y + r * 0.15, r * 0.25, r * 0.2, 0, 0, 7); c.fill();
  for (const [dx, dy] of [[-0.3, -0.15], [-0.11, -0.33], [0.11, -0.33], [0.3, -0.15]]) { c.beginPath(); c.arc(x + dx * r, y + dy * r, r * 0.09, 0, 7); c.fill(); }
};

// ================= 4 À LA SUITE =================
const C4W = 7, C4H = 6;
function c4win(b, i) {
  const p = b[i]; if (!p) return null; const x = i % C4W, y = Math.floor(i / C4W);
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const line = [i];
    for (const s of [1, -1]) { let k = 1; for (;;) { const nx = x + dx * k * s, ny = y + dy * k * s; if (nx < 0 || ny < 0 || nx >= C4W || ny >= C4H || b[ny * C4W + nx] !== p) break; line.push(ny * C4W + nx); k++; } }
    if (line.length >= 4) return line;
  }
  return null;
}
const c4drop = (b, col) => { for (let y = C4H - 1; y >= 0; y--) if (!b[y * C4W + col]) return y * C4W + col; return -1; };
function c4eval(b, me) {
  let s = 0; const o = oth(me);
  for (let y = 0; y < C4H; y++) if (b[y * C4W + 3] === me) s += 3;
  for (let y = 0; y < C4H; y++) for (let x = 0; x < C4W; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const ex = x + dx * 3, ey = y + dy * 3; if (ex < 0 || ex >= C4W || ey < 0 || ey >= C4H) continue;
    let m = 0, t = 0; for (let k = 0; k < 4; k++) { const v = b[(y + dy * k) * C4W + x + dx * k]; if (v === me) m++; else if (v === o) t++; }
    if (m && t) continue; s += [0, 1, 5, 40, 0][m] - [0, 1, 6, 60, 0][t];
  }
  return s;
}
function c4best(b, me, depth) {
  const order = [3, 2, 4, 1, 5, 0, 6];
  const search = (bd, d, turn, al, be) => {
    let best = turn === me ? -1e9 : 1e9, bc = -1;
    for (const col of order) {
      const i = c4drop(bd, col); if (i < 0) continue;
      bd[i] = turn; const w = c4win(bd, i);
      let v = w ? (turn === me ? 1e6 + d : -1e6 - d) : d <= 1 ? c4eval(bd, me) : search(bd, d - 1, oth(turn), al, be)[0];
      if (!w && bd.every(Boolean)) v = 0;
      bd[i] = null;
      if (turn === me ? v > best : v < best) { best = v; bc = col; }
      if (turn === me) al = Math.max(al, v); else be = Math.min(be, v);
      if (be <= al) break;
    }
    return [bc < 0 ? 0 : best, bc];
  };
  return search(b.slice(), depth, me, -1e9, 1e9)[1];
}
export const four = {
  id: 'four', emoji: '🔴', name: '4 à la suite', desc: 'Chacun son tour, fais tomber tes jetons : aligne-en 4 (ligne, colonne ou diagonale) avant l’autre !',
  chat: ['🤔 Je réfléchis', '😏 Bien joué', '😱 Oh non', '😘 Bisou', '⏳ À toi !', '👍'],
  init: (seed, count) => ({ seed, lvl: Math.min(6, (count || 0) + 1), first: count % 2 ? 'b' : 'a' }),
  run(api) { fourPlay(api, false); }, soloBot(api) { fourPlay(api, true); },
};
function fourPlay(api, ai) {
  const me = api.role, o = oth(me), b = Array(C4W * C4H).fill(null);
  let turn = api.g.first || 'a', over = false, winLine = null, last = -1, drops = [], hover = -1, thinking = false;
  if (!ai) api.root.innerHTML = `<div class="gpanel pl">${head(api)}<div class="pl-wrap"><canvas id="c4" width="700" height="640"></canvas></div><p class="small muted center" id="pl-tip">Touche une colonne pour y faire tomber ton jeton.</p></div>`;
  const cv = ai ? null : api.root.querySelector('#c4'), c = cv?.getContext('2d');
  const CS = 100, TOP = 40;
  const L = moveList(api, (m) => {
    const i = c4drop(b, m.c); if (i < 0) return;
    b[i] = m.by; last = i; drops.push({ i, t: performance.now() }); navigator.vibrate?.(10);
    const w = c4win(b, i);
    if (w) { over = true; winLine = w; finish(api, m.by, '4 jetons alignés ! 🎉'); }
    else if (b.every(Boolean)) { over = true; finish(api, null, 'La grille est pleine : égalité.'); }
    else turn = oth(m.by);
    hud();
  });
  const hud = () => {
    if (ai || !api.root.querySelector('#pl-turn')) return;
    api.root.querySelector('#pl-turn').innerHTML = over ? (winLine ? (b[winLine[0]] === me ? '🎉 Tu as gagné !' : `${esc(api.them)} a gagné`) : 'Égalité') : turn === me ? '<b class="pl-you">C’est ton tour !</b>' : `Au tour de ${esc(api.them)}…`;
  };
  if (ai) {
    api.every(500, () => {
      if (over || turn !== me || thinking) return; thinking = true;
      setTimeout(() => { if (!over && turn === me) { const lv = api.g.lvl || 1; let col = Math.random() < 0.25 - lv * 0.03 ? Math.floor(Math.random() * 7) : c4best(b, me, Math.min(6, 2 + lv)); if (c4drop(b, col) < 0) col = [3, 2, 4, 1, 5, 0, 6].find((x) => c4drop(b, x) >= 0); L.push({ c: col }); } thinking = false; }, 700 + Math.random() * 600);
    });
  } else {
    const colAt = (e) => { const r = cv.getBoundingClientRect(); return clamp(Math.floor(((e.clientX - r.left) / r.width) * C4W), 0, C4W - 1); };
    cv.addEventListener('pointermove', (e) => { hover = colAt(e); });
    cv.addEventListener('pointerleave', () => { hover = -1; });
    cv.addEventListener('pointerup', (e) => { if (over || turn !== me) return; const col = colAt(e); if (c4drop(b, col) < 0) return; turn = null; L.push({ c: col }); });
    const frame = (now) => {
      if (!cv.isConnected) return;
      c.clearRect(0, 0, cv.width, cv.height);
      if (hover >= 0 && turn === me && !over) pawDisc(c, hover * CS + 50, 20, 18, ME);
      c.fillStyle = '#ffd6e5'; c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.roundRect(3, TOP, cv.width - 6, C4H * CS, 26); c.fill(); c.stroke();
      for (let i = 0; i < b.length; i++) {
        const x = (i % C4W) * CS + 50; let y = TOP + Math.floor(i / C4W) * CS + 50;
        c.fillStyle = '#fff8fb'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 38, 0, 7); c.fill(); c.stroke();
        if (!b[i]) continue;
        const d = drops.find((q) => q.i === i); if (d) { const a = Math.min(1, (now - d.t) / 380); y = TOP - 40 + (y - TOP + 40) * (a * a); }
        pawDisc(c, x, y, 36, b[i] === me ? ME : THEM);
        if (i === last && !winLine) { c.strokeStyle = '#ffd23f'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 41, 0, 7); c.stroke(); }
      }
      if (winLine) { const p = winLine.map((i) => [(i % C4W) * CS + 50, TOP + Math.floor(i / C4W) * CS + 50]).sort((u, v) => u[0] - v[0] || u[1] - v[1]); c.strokeStyle = '#ffd23f'; c.lineWidth = 14; c.lineCap = 'round'; c.globalAlpha = 0.5 + 0.4 * Math.sin(now / 150); c.beginPath(); c.moveTo(...p[0]); c.lineTo(...p[p.length - 1]); c.stroke(); c.globalAlpha = 1; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  if (cv) cv.__pl = { b, get turn() { return turn; }, play: (col) => { if (turn === me && !over && c4drop(b, col) >= 0) { turn = null; L.push({ c: col }); return 1; } return 0; } };
  L.pull(); hud();
}

// ================= TIR À L'ARC =================
const AR_SETS = 3, AR_PER = 3, AR_N = AR_SETS * AR_PER * 2;
const AR_R = [118, 96, 78], AR_DRIFT = [26, 40, 54], AR_DIST = [30, 50, 70];
export const archery = {
  id: 'archery', emoji: '🏹', name: 'Le tir à l’arc', desc: 'Chacun son tour : vise, retiens ton souffle et tire. Le vent change à chaque flèche et la cible s’éloigne. 3 volées de 3 flèches.',
  chat: ['🎯 En plein dans le mille', '💨 Quel vent !', '😮 Joli', '😤 Revanche', '😘 Bisou', '👍'],
  init: (seed, count) => { const r = rng(seed); return { seed, lvl: Math.min(6, (count || 0) + 1), first: count % 2 ? 'b' : 'a', wind: Array.from({ length: 40 }, (_, k) => Math.round(((r() * 2 - 1) * [0.45, 0.8, 1][Math.min(2, Math.floor(k / 6))]) * 100) / 100) }; },
  run(api) { archPlay(api, false); }, soloBot(api) { archPlay(api, true); },
};
const arScore = (x, y, set) => { const d = Math.hypot(x, y) / AR_R[Math.min(2, set)]; if (d > 1) return 0; return d < 0.05 ? 10.5 : 10 - Math.floor(d * 10); };
function archPlay(api, ai) {
  const me = api.role, o = oth(me), first = api.g.first || 'a', wind = api.g.wind || [];
  const shooterOf = (n) => (n % 2 === 0 ? first : oth(first));
  const shots = []; let tot = { a: 0, b: 0 }, over = false, fly = null, aim = null, aimStart = 0, sway = { x: 0, y: 0 }, busy = false;
  const setOf = (n) => Math.min(AR_SETS - 1, Math.floor(n / (AR_PER * 2)));
  if (!ai) api.root.innerHTML = `<div class="gpanel pl">${head(api)}<div class="pl-info" id="ar-info"></div><div class="pl-wrap"><canvas id="ar" width="720" height="900"></canvas></div><p class="small muted center">Pose ton doigt et glisse pour viser. Plus tu attends, plus le viseur tremble : relâche pour tirer !</p></div>`;
  const cv = ai ? null : api.root.querySelector('#ar'), c = cv?.getContext('2d');
  const CX = 180, CY = 200; // centre de la cible (unités : 360 × 450)
  const L = moveList(api, (m, n) => {
    const set = setOf(n), s = arScore(m.x, m.y, set);
    shots.push({ n, by: m.by, x: m.x, y: m.y, s, set });
    if (n < AR_N) tot[m.by] += Math.floor(s);
    if (!ai) fly = { x: m.x, y: m.y, t: performance.now(), s, by: m.by };
    navigator.vibrate?.(15);
    check(); hud();
  });
  const check = () => {
    const n = shots.length;
    if (n < AR_N) return;
    if (n === AR_N && tot.a !== tot.b) return end(tot.a > tot.b ? 'a' : 'b', `${tot.a} contre ${tot.b} points.`);
    // égalité : une flèche chacun, la plus proche du centre gagne
    if (n > AR_N && (n - AR_N) % 2 === 0) {
      const pa = shots.slice(-2).find((s) => s.by === 'a'), pb = shots.slice(-2).find((s) => s.by === 'b');
      const da = Math.hypot(pa.x, pa.y), db = Math.hypot(pb.x, pb.y);
      if (Math.abs(da - db) > 0.5) end(da < db ? 'a' : 'b', `Égalité ${tot.a} partout… départagés à la flèche la plus proche du centre !`);
    }
  };
  const end = (w, txt) => { if (over) return; over = true; setTimeout(() => finish(api, w, txt), 1400); };
  const curN = () => shots.length, myTurn = () => !over && shooterOf(curN()) === me && !busy;
  const hud = () => {
    if (ai || !api.root.querySelector('#pl-turn')) return;
    const n = curN(), set = setOf(n), w = wind[n] || 0;
    api.root.querySelector('#pl-m').textContent = tot[me]; api.root.querySelector('#pl-t').textContent = tot[o];
    api.root.querySelector('#pl-turn').innerHTML = over ? 'Fin !' : shooterOf(n) === me ? '<b class="pl-you">À toi de tirer !</b>' : `${esc(api.them)} vise…`;
    const arrow = Math.abs(w) < 0.08 ? 'pas de vent' : `${w < 0 ? '⬅️' : '➡️'} vent ${Math.round(Math.abs(w) * 30)} km/h`;
    api.root.querySelector('#ar-info').textContent = n >= AR_N ? `Départage : la flèche la plus proche du centre · ${arrow}` : `Volée ${set + 1}/${AR_SETS} · ${AR_DIST[set]} m · flèche ${Math.floor((n % (AR_PER * 2)) / 2) + 1}/${AR_PER} · ${arrow}`;
  };
  const swayAt = (now, hold) => { const amp = 3 + Math.max(0, hold - 2.2) * 14 + setOf(curN()) * 1.5; return { x: Math.sin(now / 310) * amp + Math.sin(now / 117) * amp * 0.4, y: Math.cos(now / 270) * amp * 0.8 + Math.sin(now / 143) * amp * 0.3 }; };
  const shoot = () => {
    if (!aim) return; const now = performance.now(), sw = swayAt(now, (now - aimStart) / 1000), n = curN(), set = setOf(n);
    const x = aim.x + sw.x + (wind[n] || 0) * AR_DRIFT[set], y = aim.y + sw.y;
    aim = null; api.setPath(`aim/${me}`, null); busy = true;
    L.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 });
    setTimeout(() => { busy = false; }, 900);
  };
  if (ai) {
    let planned = -1;
    api.every(300, () => {
      const n = curN(); if (over || shooterOf(n) !== me || planned === n) return; planned = n;
      const set = setOf(n), lv = api.g.lvl || 1, err = 26 - lv * 3;
      setTimeout(() => { if (curN() !== n || over) return; const gx = () => (Math.random() + Math.random() + Math.random() - 1.5) * err; L.push({ x: Math.round(gx() * 10) / 10, y: Math.round(gx() * 10) / 10 }); }, 1600 + Math.random() * 1200);
      void set;
    });
  } else {
    let lastAimSend = 0, start = null;
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 360, ((e.clientY - r.top) / r.height) * 450]; };
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (e) => { if (!myTurn()) return; cv.setPointerCapture?.(e.pointerId); start = pt(e); aim = { x: 0, y: 70 }; aimStart = performance.now(); });
    cv.addEventListener('pointermove', (e) => {
      if (!aim || !start) return; const p = pt(e); aim = { x: clamp((p[0] - start[0]) * 0.8, -170, 170), y: clamp(70 + (p[1] - start[1]) * 0.8, -170, 220) };
      if (performance.now() - lastAimSend > 140) { lastAimSend = performance.now(); api.setPath(`aim/${me}`, { x: Math.round(aim.x), y: Math.round(aim.y) }); }
    });
    cv.addEventListener('pointerup', () => { start = null; shoot(); });
    cv.addEventListener('pointercancel', () => { start = null; aim = null; });
    cv.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    let ta = null;
    const frame = (now) => {
      if (!cv.isConnected) return;
      const S = cv.width / 360; c.setTransform(S, 0, 0, S, 0, 0); c.clearRect(0, 0, 360, 450);
      const n = curN(), set = setOf(Math.min(n, AR_N - 1)), R = AR_R[set];
      // décor : ciel, herbe, collines
      c.fillStyle = '#cfeeff'; c.fillRect(0, 0, 360, 450); c.fillStyle = '#b5e3a1'; c.beginPath(); c.moveTo(0, 300); c.quadraticCurveTo(120, 250, 220, 290); c.quadraticCurveTo(300, 320, 360, 280); c.lineTo(360, 450); c.lineTo(0, 450); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      // drapeau du vent
      const w = wind[n] || 0; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(330, 420); c.lineTo(330, 340); c.stroke();
      c.fillStyle = '#ff6b9d'; c.beginPath(); c.moveTo(330, 342); c.lineTo(330 + w * 34, 350 + (1 - Math.abs(w)) * 12 + Math.sin(now / 120) * 2); c.lineTo(330, 362); c.closePath(); c.fill(); c.stroke();
      // cible
      c.fillStyle = '#8a5a35'; c.fillRect(CX - 8, CY + R - 10, 16, 140 - R / 2); c.strokeRect(CX - 8, CY + R - 10, 16, 140 - R / 2);
      const rings = ['#fff', '#fff', '#222', '#222', '#4aa8ff', '#4aa8ff', '#ff5a5a', '#ff5a5a', '#ffd23f', '#ffd23f'];
      for (let k = 0; k < 10; k++) { c.fillStyle = rings[k]; c.strokeStyle = k === 2 || k === 3 ? '#fff' : INK; c.lineWidth = 1.5; c.beginPath(); c.arc(CX, CY, R * (1 - k / 10), 0, 7); c.fill(); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(CX, CY, R, 0, 7); c.stroke();
      c.lineWidth = 1; c.beginPath(); c.arc(CX, CY, R * 0.05, 0, 7); c.stroke();
      // flèches de la volée en cours
      const vol = Math.floor(Math.min(n, AR_N) / (AR_PER * 2));
      for (const s of shots) { if (fly && s.n === shots.length - 1 && now - fly.t < 600) continue; if (s.n < AR_N && Math.floor(s.n / (AR_PER * 2)) !== vol && n < AR_N) continue; if (s.n < AR_N && n >= AR_N) continue; const x = CX + s.x, y = CY + s.y; c.fillStyle = s.by === me ? ME : THEM; c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 5, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 9, y + 12); c.stroke(); }
      // flèche en vol
      if (fly) {
        const a = (now - fly.t) / 600;
        if (a < 1) { const sx = 180, sy = 470, x = sx + (CX + fly.x - sx) * a, y = sy + (CY + fly.y - sy) * a - Math.sin(a * Math.PI) * 60, sc = 1.6 - a; c.save(); c.translate(x, y); c.rotate(Math.atan2(CY + fly.y - sy, CX + fly.x - sx) + Math.PI / 2); c.scale(sc, sc); c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -18); c.lineTo(0, 18); c.stroke(); c.fillStyle = fly.by === me ? ME : THEM; c.beginPath(); c.moveTo(-6, 18); c.lineTo(0, 10); c.lineTo(6, 18); c.lineTo(0, 24); c.fill(); c.stroke(); c.restore(); }
        else if (a < 2.6) { const t = fly.s === 10.5 ? 'X 🎯 10' : fly.s ? `${fly.s}` : 'Raté…'; c.font = 'bold 40px system-ui'; c.textAlign = 'center'; c.lineWidth = 7; c.strokeStyle = INK; c.strokeText(t, CX, 400); c.fillStyle = '#ffd23f'; c.fillText(t, CX, 400); }
        else fly = null;
      }
      // viseur (le mien, ou celui de l'autre qu'on regarde viser)
      let v = null;
      if (aim) { const sw = swayAt(now, (now - aimStart) / 1000); v = { x: aim.x + sw.x, y: aim.y + sw.y, mine: true }; }
      else { const ta2 = api.g.aim?.[o]; if (ta2 && shooterOf(n) === o) { ta = ta ? { x: ta.x + (ta2.x - ta.x) * 0.2, y: ta.y + (ta2.y - ta.y) * 0.2 } : { ...ta2 }; v = { ...ta, mine: false }; } else ta = null; }
      if (v) { const x = CX + v.x, y = CY + v.y; c.strokeStyle = v.mine ? '#c2185b' : '#1d5fbf'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 12, 0, 7); c.moveTo(x - 20, y); c.lineTo(x - 5, y); c.moveTo(x + 5, y); c.lineTo(x + 20, y); c.moveTo(x, y - 20); c.lineTo(x, y - 5); c.moveTo(x, y + 5); c.lineTo(x, y + 20); c.stroke();
        if (v.mine) { const hold = (now - aimStart) / 1000, p = clamp(1 - Math.max(0, hold - 2.2) / 3, 0, 1); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2; c.fillRect(20, 420, 120, 12); c.strokeRect(20, 420, 120, 12); c.fillStyle = p > 0.6 ? '#3cc46a' : p > 0.3 ? '#ffc93c' : '#ff5a5a'; c.fillRect(21, 421, 118 * p, 10); c.fillStyle = INK; c.font = 'bold 11px system-ui'; c.textAlign = 'left'; c.fillText('souffle', 22, 414); } }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  if (cv) cv.__pl = { shots, tot, my: () => myTurn(), fire: (x, y) => { if (!myTurn()) return 0; aim = { x, y }; aimStart = performance.now(); shoot(); return 1; } };
  L.pull(); hud();
}

// ================= FOOT DE TABLE (pions à pichenette) =================
const FW = 360, FH = 560, FGW0 = 118, DR = 24, BR = 13;
// Niveaux du foot : plots, trampolines (rebond fort), boue (ça freine), buts plus petits, plus de buts à marquer
let FL = { gw: FGW0, posts: [], springs: [], mud: [], win: 3 };
function footLayout(seed, lvl) {
  const r = rng(seed), L = { gw: Math.round(Math.max(80, FGW0 - Math.max(0, lvl - 2) * 5)), posts: [], springs: [], mud: [], win: lvl >= 9 ? 5 : lvl >= 5 ? 4 : 3 };
  const FORM = [[180, 470], [96, 395], [264, 395], [180, 90], [96, 165], [264, 165], [180, 280]];
  const ok = (o) => o.k === 'mud' || [o.v, o.m].every(([x, y, rr]) => FORM.every(([fx, fy]) => Math.hypot(fx - x, fy - y) > rr + 42) && [...L.posts, ...L.springs].every(([px, py, pr]) => Math.hypot(px - x, py - y) > pr + rr + 30));
  const side = (fn, n) => { for (let i = 0; i < n; i++) { let o = fn(), t = 0; while (!ok(o) && t++ < 30) o = fn(); if (ok(o)) { L[o.k].push(o.v); L[o.k].push(o.m); } } };
  const np = lvl < 2 ? 0 : Math.min(2, Math.floor(lvl / 3) + 1);
  side(() => { const x = Math.round(70 + r() * 220), y = Math.round(FH / 2 + 60 + r() * 140), rr = Math.round(11 + r() * 7); return { k: 'posts', v: [x, y, rr], m: [FW - x, FH - y, rr] }; }, np);
  if (lvl >= 4) side(() => { const x = Math.round(60 + r() * 240), y = Math.round(FH / 2 + 30 + r() * 80); return { k: 'springs', v: [x, y, 16], m: [FW - x, FH - y, 16] }; }, Math.min(1, Math.floor((lvl - 2) / 2)));
  if (lvl >= 3) side(() => { const x = Math.round(30 + r() * 200), y = Math.round(FH / 2 + 50 + r() * 120), w = Math.round(70 + r() * 60), h = Math.round(40 + r() * 40); return { k: 'mud', v: [x, y, x + w, y + h], m: [FW - x - w, FH - y - h, FW - x, FH - y] }; }, Math.min(1, Math.floor((lvl - 1) / 2)));
  return L;
}
const formation = () => [[180, 470], [96, 395], [264, 395], [180, 90], [96, 165], [264, 165], [180, 280]]; // 0-2 : pions de a, 3-5 : pions de b, 6 : ballon
export const foot = {
  id: 'foot', levels: true, emoji: '⚽', name: 'Le foot de table', desc: 'Chacun son tour : tire en arrière un de tes 3 pions et lâche pour taper le ballon dans le but de l’autre. Le premier à 3 buts gagne. À chaque niveau, de nouveaux obstacles : plots, trampolines, boue, buts plus petits…',
  chat: ['⚽ BUT !', '😮 Quel tir', '🧱 Défense !', '😘 Bisou', '😤 Revanche', '👍'],
  init: (seed, count) => { const lvl = (count || 0) + 1; return { seed, lvl, lay: JSON.stringify(footLayout(seed, lvl)), first: count % 2 ? 'b' : 'a' }; },
  run(api) { footPlay(api, false); }, soloBot(api) { footPlay(api, true); },
};
function fSim(P, steps = 1) { // P : [{x,y,vx,vy,r,m}] ; renvoie 'a'/'b' si but
  for (let s = 0; s < steps; s++) {
    for (const p of P) { p.x += p.vx / 120; p.y += p.vy / 120; let f = p.r === BR ? 0.9915 : 0.987; if (FL.mud.length && FL.mud.some(([x1, y1, x2, y2]) => p.x > x1 && p.x < x2 && p.y > y1 && p.y < y2)) f *= 0.975; p.vx *= f; p.vy *= f; if (p.vx * p.vx + p.vy * p.vy < 36) { p.vx = 0; p.vy = 0; } }
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const A = P[i], B = P[j], dx = B.x - A.x, dy = B.y - A.y, R = A.r + B.r, d2 = dx * dx + dy * dy;
      if (d2 >= R * R || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, ov = R - d, mt = A.m + B.m;
      A.x -= nx * ov * (B.m / mt); A.y -= ny * ov * (B.m / mt); B.x += nx * ov * (A.m / mt); B.y += ny * ov * (A.m / mt);
      const rv = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny; if (rv > 0) continue;
      const jj = (-(1 + 0.9) * rv) / (1 / A.m + 1 / B.m);
      A.vx -= (jj / A.m) * nx; A.vy -= (jj / A.m) * ny; B.vx += (jj / B.m) * nx; B.vy += (jj / B.m) * ny;
    }
    for (const p of P) for (const [list, k] of [[FL.posts, 0.9], [FL.springs, 1.5]]) for (const [ox, oy, orr] of list) {
      const dx = p.x - ox, dy = p.y - oy, d = Math.hypot(dx, dy), R = p.r + orr; if (d >= R || d === 0) continue;
      const nx = dx / d, ny = dy / d; p.x = ox + nx * R; p.y = oy + ny * R; const vn = p.vx * nx + p.vy * ny;
      if (vn < 0) { p.vx -= (1 + k) * vn * nx; p.vy -= (1 + k) * vn * ny; const sp = Math.hypot(p.vx, p.vy); if (sp > 1600) { p.vx *= 1600 / sp; p.vy *= 1600 / sp; } }
    }
    for (const p of P) {
      if (p.x < p.r) { p.x = p.r; p.vx = Math.abs(p.vx) * 0.85; } if (p.x > FW - p.r) { p.x = FW - p.r; p.vx = -Math.abs(p.vx) * 0.85; }
      const mouth = Math.abs(p.x - FW / 2) < FL.gw / 2 - p.r * 0.3;
      if (p.y < p.r && !(mouth && p.r === BR)) { p.y = p.r; p.vy = Math.abs(p.vy) * 0.85; }
      if (p.y > FH - p.r && !(mouth && p.r === BR)) { p.y = FH - p.r; p.vy = -Math.abs(p.vy) * 0.85; }
      if (p.r === BR && p.y < -BR) return 'a';
      if (p.r === BR && p.y > FH + BR) return 'b';
    }
  }
  return null;
}
const fMoving = (P) => P.some((p) => p.vx || p.vy);
function footPlay(api, ai) {
  FL = api.g.lay ? JSON.parse(api.g.lay) : { gw: FGW0, posts: [], springs: [], mud: [], win: 3 };
  const me = api.role, o = oth(me), flip = me === 'b';
  const mk = (pos) => pos.map(([x, y], i) => ({ x, y, vx: 0, vy: 0, r: i === 6 ? BR : DR, m: i === 6 ? 1 : 2.2 }));
  let P = mk(formation()), turn = api.g.first || 'a', score = { a: 0, b: 0 }, over = false, sim = null, pendingRes = {}, drag = null, flash = null, steps = 0;
  const L = moveList(api, (m, n) => {
    // un tir : tout le monde le rejoue (le tireur l'a déjà lancé chez lui)
    if (sim && sim.n === n) return;
    if (n < resDone) return; // résultat déjà appliqué (arrivé avant le coup, ou retour dans la partie)
    P.forEach((p, k) => { const r = (api.g.res?.[n - 1]?.pos) || null; if (r) { p.x = r[k * 2]; p.y = r[k * 2 + 1]; } p.vx = 0; p.vy = 0; });
    P[m.i].vx = m.vx; P[m.i].vy = m.vy; sim = { n, by: m.by, goal: null, t: performance.now() }; turn = null;
  });
  if (!ai) api.root.innerHTML = `<div class="gpanel pl">${head(api)}<div class="pl-wrap"><canvas id="ft" width="720" height="1120"></canvas><div class="hk-msg" id="ft-msg"></div></div><p class="small muted center">Pose le doigt sur un de tes pions roses, tire en arrière et lâche !</p></div>`;
  const cv = ai ? null : api.root.querySelector('#ft'), c = cv?.getContext('2d');
  const toScr = (x, y) => (flip ? [FW - x, FH - y] : [x, y]), fromScr = (x, y) => (flip ? [FW - x, FH - y] : [x, y]);
  const myIdx = me === 'a' ? [0, 1, 2] : [3, 4, 5];
  const say = (t) => { flash = { t, at: performance.now() }; };
  const hud = () => {
    if (ai || !api.root.querySelector('#pl-turn')) return;
    api.root.querySelector('#pl-m').textContent = score[me]; api.root.querySelector('#pl-t').textContent = score[o];
    api.root.querySelector('#pl-turn').innerHTML = over ? 'Fin !' : turn === me ? '<b class="pl-you">À toi de tirer !</b>' : turn ? `Au tour de ${esc(api.them)}…` : '⚽…'
    api.root.querySelector('#pl-turn').innerHTML = `<small>Niveau ${api.g.lvl || 1} · ${FL.win} buts</small><br>` + api.root.querySelector('#pl-turn').innerHTML;
  };
  const applyRes = (n, r) => {
    P.forEach((p, k) => { p.x = r.pos[k * 2]; p.y = r.pos[k * 2 + 1]; p.vx = 0; p.vy = 0; });
    if (r.goal) { score[r.goal]++; say(r.goal === me ? 'BUT ! 🎉' : `But de ${api.them} 😼`); navigator.vibrate?.([40, 30, 40]); }
    turn = r.next; sim = null;
    if (score.a >= FL.win || score.b >= FL.win) { over = true; const w = score.a >= FL.win ? 'a' : 'b'; setTimeout(() => finish(api, w, `${score.a} – ${score.b}`), 1500); }
    hud();
  };
  let resDone = 0;
  const pullRes = () => {
    while (api.g.res?.[resDone] && (!sim || resDone < sim.n || (sim.done && resDone === sim.n))) {
      const r = api.g.res[resDone];
      if (sim && resDone < sim.n) { if (r.goal) score[r.goal]++; resDone++; continue; } // ancien résultat : seul le score compte
      applyRes(resDone, r); resDone++;
    }
    if (sim && sim.n < resDone) { sim = null; hud(); } // sécurité : ce tir est déjà réglé
    // le tireur a quitté l'app avant d'envoyer le résultat : on le calcule nous-mêmes (même calcul des deux côtés)
    if (sim && sim.done && sim.by !== me && !api.g.res?.[sim.n] && performance.now() - sim.doneAt > 6000 && !sim.sent) {
      sim.sent = true; const goal = sim.goal, pos = goal ? formation().flat() : P.flatMap((p) => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]);
      api.setPath(`res/${sim.n}`, { pos, goal: goal || null, next: goal ? oth(goal) : oth(sim.by) });
    }
  };
  api.onChange(pullRes); api.every(300, pullRes);
  const tick = (k) => {
    if (!sim || sim.done) return;
    const g = fSim(P, k);
    if (g) sim.goal = g;
    if (g || !fMoving(P) || performance.now() - sim.t > 9000) {
      sim.done = true; sim.doneAt = performance.now();
      const bl = P[6]; if (!g && Math.abs(bl.x - FW / 2) < FL.gw / 2) { if (bl.y < BR) sim.goal = 'a'; else if (bl.y > FH - BR) sim.goal = 'b'; } // arrêté sur la ligne : il est dedans
      if (sim.by === me) { // c'est moi qui ai tiré : je donne le résultat officiel
        const goal = sim.goal, pos = goal ? formation().flat() : P.flatMap((p) => [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10]);
        api.setPath(`res/${sim.n}`, { pos, goal: goal || null, next: goal ? oth(goal) : oth(me) });
      }
      pullRes();
    }
  };
  const shootWith = (i, vx, vy) => {
    const n = L.n; P.forEach((p) => { p.vx = 0; p.vy = 0; }); P[i].vx = vx; P[i].vy = vy; sim = { n, by: me, goal: null, t: performance.now() }; turn = null;
    L.push({ i, vx: Math.round(vx), vy: Math.round(vy) }); hud();
  };
  if (ai) {
    let pending = null;
    api.every(200, () => tick(24));
    api.every(400, () => {
      if (over || turn !== me || sim || pending) return; const n0 = L.n;
      pending = setTimeout(() => {
        pending = null;
        if (over || turn !== me || sim || L.n !== n0) return;
        const ball = P[6], gy = me === 'a' ? -40 : FH + 40, gx = FW / 2 + (Math.random() - 0.5) * 60;
        const dx = gx - ball.x, dy = gy - ball.y, d = Math.hypot(dx, dy), aimX = ball.x - (dx / d) * (BR + DR - 3), aimY = ball.y - (dy / d) * (BR + DR - 3);
        let best = null; for (const i of myIdx) { const p = P[i], ex = aimX - p.x, ey = aimY - p.y, dd = Math.hypot(ex, ey), dot = (ex * dx + ey * dy) / (dd * d || 1); const sc = dd - dot * 120; if (!best || sc < best.sc) best = { i, ex, ey, dd, sc }; }
        const lv = api.g.lvl || 1, err = (0.22 - lv * 0.025) * (Math.random() - 0.5) * 2, ang = Math.atan2(best.ey, best.ex) + err, pw = clamp(500 + best.dd * 2.2, 600, 1050);
        shootWith(best.i, Math.cos(ang) * pw, Math.sin(ang) * pw);
      }, 1300 + Math.random() * 900);
    });
  } else {
    const pt = (e) => { const r = cv.getBoundingClientRect(); return fromScr(((e.clientX - r.left) / r.width) * FW, ((e.clientY - r.top) / r.height) * FH); };
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (e) => {
      if (over || turn !== me || sim) return; const [x, y] = pt(e);
      let best = null; for (const i of myIdx) { const d = Math.hypot(P[i].x - x, P[i].y - y); if (d < DR + 26 && (!best || d < best.d)) best = { i, d }; }
      if (!best) return; cv.setPointerCapture?.(e.pointerId); drag = { i: best.i, x, y };
    });
    cv.addEventListener('pointermove', (e) => { if (drag) { const [x, y] = pt(e); drag.x = x; drag.y = y; } });
    cv.addEventListener('pointerup', () => {
      if (!drag) return; const p = P[drag.i]; let dx = p.x - drag.x, dy = p.y - drag.y; const d = Math.hypot(dx, dy), i = drag.i; drag = null;
      if (d < 12) return; const L2 = Math.min(d, 120), k = 9.2; dx = (dx / d) * L2 * k; dy = (dy / d) * L2 * k;
      shootWith(i, dx, dy);
    });
    cv.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
    let last = performance.now(), acc = 0;
    const frame = (now) => {
      if (!cv.isConnected) return;
      acc += Math.min(0.1, (now - last) / 1000); last = now;
      const k = Math.floor(acc * 120); acc -= k / 120; if (k) tick(k);
      const S = cv.width / FW; c.setTransform(S, 0, 0, S, 0, 0); c.clearRect(0, 0, FW, FH);
      // terrain
      c.fillStyle = '#9fdc8c'; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.roundRect(3, 3, FW - 6, FH - 6, 24); c.fill(); c.stroke();
      for (let k2 = 0; k2 < 7; k2++) if (k2 % 2) { c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(6, 6 + k2 * (FH - 12) / 7, FW - 12, (FH - 12) / 7); }
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3; c.beginPath(); c.moveTo(6, FH / 2); c.lineTo(FW - 6, FH / 2); c.stroke(); c.beginPath(); c.arc(FW / 2, FH / 2, 50, 0, 7); c.stroke();
      for (const y of [0, FH]) { c.strokeRect(FW / 2 - 90, y === 0 ? 6 : FH - 76, 180, 70); }
      for (const [y, col] of [[0, THEM], [FH, ME]]) { c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 3; c.fillRect(FW / 2 - FL.gw / 2, y === 0 ? 0 : FH - 8, FL.gw, 8); c.strokeRect(FW / 2 - FL.gw / 2, y === 0 ? 0 : FH - 8, FL.gw, 8); }
      for (const [x1, y1, x2, y2] of FL.mud) { const [a1, b1] = toScr(x1, y1), [a2, b2] = toScr(x2, y2); c.fillStyle = '#a7774f'; c.globalAlpha = 0.75; c.beginPath(); c.roundRect(Math.min(a1, a2), Math.min(b1, b2), Math.abs(a2 - a1), Math.abs(b2 - b1), 14); c.fill(); c.globalAlpha = 1; c.fillStyle = '#8a5e3b'; for (let q = 0; q < 6; q++) { c.beginPath(); c.arc(Math.min(a1, a2) + ((q * 37) % Math.abs(a2 - a1)), Math.min(b1, b2) + ((q * 23) % Math.abs(b2 - b1)), 3, 0, 7); c.fill(); } }
      for (const [x0, y0, rr] of FL.posts) { const [x, y] = toScr(x0, y0); c.fillStyle = '#ffb15c'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); c.stroke(); }
      for (const [x0, y0, rr] of FL.springs) { const [x, y] = toScr(x0, y0); c.fillStyle = '#b8a4ff'; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(x, y, rr * 0.55, 0, 7); c.stroke(); }
      // pions + ballon
      P.forEach((p, i) => {
        const [x, y] = toScr(p.x, p.y);
        if (i === 6) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, BR, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.beginPath(); for (let a = 0; a < 5; a++) { const an = a * 1.2566 + 0.3; c.lineTo(x + Math.cos(an) * 5, y + Math.sin(an) * 5); } c.fill(); return; }
        const mine = myIdx.includes(i); pawDisc(c, x, y, DR, mine ? ME : THEM);
        if (mine && turn === me && !sim && !drag) { c.strokeStyle = `rgba(255,210,63,${0.5 + 0.5 * Math.sin(now / 180)})`; c.lineWidth = 4; c.beginPath(); c.arc(x, y, DR + 5, 0, 7); c.stroke(); }
      });
      if (drag) {
        const p = P[drag.i], [x, y] = toScr(p.x, p.y), [hx, hy] = toScr(drag.x, drag.y); let dx = x - hx, dy = y - hy; const d = Math.hypot(dx, dy) || 1, L2 = Math.min(d, 120);
        c.strokeStyle = INK; c.lineWidth = 3; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(x, y); c.lineTo(x + (dx / d) * L2 * 1.6, y + (dy / d) * L2 * 1.6); c.stroke(); c.setLineDash([]);
        const pw = L2 / 120; c.fillStyle = pw > 0.8 ? '#ff5a5a' : pw > 0.45 ? '#ffc93c' : '#3cc46a'; c.beginPath(); c.arc(x + (dx / d) * L2 * 1.6, y + (dy / d) * L2 * 1.6, 7, 0, 7); c.fill(); c.stroke();
      }
      const m = api.root.querySelector('#ft-msg'); if (m) { const on = flash && now - flash.at < 1600; m.textContent = flash?.t || ''; m.classList.toggle('on', !!on); }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  if (cv) cv.__pl = { P, score, get turn() { return turn; }, get sim() { return !!sim; }, myIdx, kick: (i, vx, vy) => { if (over || turn !== me || sim) return 0; shootWith(i, vx, vy); return 1; } };
  pullRes(); L.pull(); pullRes(); hud();
}
