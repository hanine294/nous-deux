// ---------- LE HOCKEY D'ORANGE ----------
// Hockey sur table face à face, en direct. Chacun voit SON but en bas de son écran.
// Pour qu'il n'y ait jamais de dispute ni de décalage gênant :
//  - chacun calcule lui-même SA moitié de table (son poussoir, le palet quand il est chez lui, les buts qu'il encaisse) ;
//  - quand le palet passe la ligne du milieu, celui qui l'avait l'« envoie » à l'autre (position + vitesse) ;
//  - pendant que le palet est chez l'autre, on le voit avancer grâce à ses petits envois réguliers.
// Clés : pk/{role} = palet {n (numéro), o (qui l'a), x, y, vx, vy, gd (doré), gb (doré pour qui)}
//        m/{role} = poussoir {x, y, r}  ·  pts/{role} = buts marqués PAR ce joueur (écrit par l'autre)  ·  st/{role} = étoile bonus
const W = 360, H = 620, PR = 17, MR0 = 30, GW0 = 130, WIN = 7;
function rng(seed) { let x = (seed >>> 0) || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }
// Niveaux : plots, plots qui bougent, zones de neige (le palet ralentit), but plus petit, palet plus rapide
function makeLayout(seed, lvl) {
  const r = rng(seed), L = { bumps: [], movers: [], snow: [], gw: Math.round(Math.max(92, GW0 - Math.max(0, lvl - 3) * 5)) };
  const nb = lvl < 3 ? 0 : Math.min(2, Math.floor((lvl - 1) / 3));
  for (let i = 0; i < nb; i++) L.bumps.push([Math.round(60 + r() * 240), Math.round(H / 2 + 70 + r() * 150), Math.round(12 + r() * 8)]);
  if (lvl >= 5) for (let i = 0; i < Math.min(1, Math.floor((lvl - 3) / 2)); i++) L.movers.push([Math.round(H / 2 + 60 + r() * 120), Math.round(50 + r() * 90), Math.round((0.8 + r() * (0.6 + lvl * 0.05)) * 100) / 100, 14]);
  if (lvl >= 4) for (let i = 0; i < Math.min(1, Math.floor((lvl - 2) / 2)); i++) { const x = 40 + r() * 200, y = H / 2 + 40 + r() * 160; L.snow.push([Math.round(x), Math.round(y), Math.round(x + 70 + r() * 50), Math.round(y + 40 + r() * 40)]); }
  return L;
}
const INK = '#1d1420';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const hockey = {
  id: 'hockey', levels: true, emoji: '🏒', name: 'Le hockey d’Orange', desc: 'Face à face en direct : chacun défend son but avec son poussoir. Étoiles bonus, palet doré… Le premier à 7 gagne !',
  chat: ['😼 Trop fort', '😱 Non !', '🔥 Attention', '😘 Bisou', '😤 Revanche', '👍'],
  init: (seed, count) => {
    const first = count % 2 ? 'b' : 'a';
    const lvl = (count || 0) + 1;
    return { seed, lvl, lay: JSON.stringify(makeLayout(seed, lvl)), pts: { a: 0, b: 0 }, pk: { [first]: { n: 1, o: first, x: W / 2, y: first === 'a' ? H * 0.72 : H * 0.28, vx: 0, vy: 0 } } };
  },
  run(api) { play(api, false); },
  soloBot(api) { play(api, true); },
};

function play(api, ai) {
  const me = api.role, o = me === 'a' ? 'b' : 'a', flip = me === 'b';
  const mine = (y) => (me === 'a' ? y > H / 2 : y < H / 2); // ce point est-il dans MA moitié ?
  const myGoalY = me === 'a' ? H : 0, dirToMe = me === 'a' ? 1 : -1;
  const lvl = api.g.lvl || 1, LAY = api.g.lay ? JSON.parse(api.g.lay) : { bumps: [], movers: [], snow: [], gw: GW0 }, GW = LAY.gw || GW0;
  // les obstacles existent dans les deux moitiés (en miroir)
  const BUMPS = [...LAY.bumps, ...LAY.bumps.map(([x, y, r]) => [W - x, H - y, r])];
  const SNOW = [...LAY.snow, ...LAY.snow.map(([x1, y1, x2, y2]) => [W - x2, H - y2, W - x1, H - y1])];
  const movers = () => { const t = Date.now() / 1000; return LAY.movers.flatMap(([y, amp, spd, r], i) => { const x = W / 2 + Math.sin(t * spd + i * 2) * (W / 2 - 40) * Math.min(1, amp / 100 + 0.4); return [[x, y, r], [W - x, H - y, r]]; }); };
  let puck = { x: W / 2, y: H / 2, vx: 0, vy: 0, gd: 0, gb: '' }, owner = null, curN = 0, curR = '', off = { x: 0, y: 0 };
  const mal = { x: W / 2, y: me === 'a' ? H - 70 : 70, vx: 0, vy: 0, r: MR0 }, tgt = { x: mal.x, y: mal.y };
  const them = { x: W / 2, y: me === 'a' ? 70 : H - 70, r: MR0 }, themT = { ...them };
  let bigUntil = 0, star = null, nextStar = performance.now() + 9000 + Math.random() * 6000;
  let lastSnap = 0, lastMal = 0, lastMalSent = '', ended = false, startT = performance.now(), msg = '', msgUntil = 0, lastPts = { ...(api.g.pts || {}) };
  const sparks = [];
  let retreatUntil = 0, lastClaim = 0;

  if (!ai) api.root.innerHTML = `<div class="gpanel hk">
      <div class="hk-score"><span class="hk-them">${esc(api.them)} <b id="hk-t">0</b></span><small>Niveau ${lvl} · Premier à ${WIN}</small><span class="hk-me">Toi <b id="hk-m">0</b></span></div>
      <div class="hk-wrap"><canvas id="hk-c" width="${W * 2}" height="${H * 2}"></canvas><div class="hk-msg" id="hk-msg"></div></div>
      <p class="small muted center">Glisse ton doigt pour bouger ton poussoir 🩷. Touche une ⭐ avec le palet pour un bonus !</p></div>`;
  else api.root.innerHTML = '<canvas id="hk-c" width="10" height="10"></canvas>';
  const cv = api.root.querySelector('#hk-c'), c = cv.getContext('2d');
  const say = (t, ms = 1600) => { msg = t; msgUntil = performance.now() + ms; };
  const toScr = (x, y) => (flip ? [W - x, H - y] : [x, y]);
  const fromScr = (x, y) => (flip ? [W - x, H - y] : [x, y]);

  // ---- palet : appliquer ce qui arrive ----
  const takeState = (p, smooth) => {
    if (smooth) { off.x += puck.x - p.x; off.y += puck.y - p.y; if (Math.hypot(off.x, off.y) > 140) off = { x: 0, y: 0 }; }
    puck = { x: p.x, y: p.y, vx: p.vx || 0, vy: p.vy || 0, gd: p.gd || 0, gb: p.gb || '' };
  };
  const pull = () => {
    // ordre total (numéro, puis rôle) : en cas d'égalité, les deux téléphones choisissent le même message
    const pa = api.g.pk?.a, pb = api.g.pk?.b, p = (pb?.n || 0) >= (pa?.n || 0) && pb ? pb : pa, pr = p === pb ? 'b' : 'a';
    if (!p || !(p.n > curN || (p.n === curN && pr > curR))) return;
    curR = pr;
    if (p.o === me && owner === me) { curN = p.n; return; } // déjà à moi (je l'ai pris en premier) : je garde mon palet
    curN = p.n; const was = owner; owner = p.o;
    takeState(p, was !== null);
  };
  const send = (newOwner) => {
    curN++; curR = me; owner = newOwner;
    api.setPath(`pk/${me}`, { n: curN, o: newOwner, x: Math.round(puck.x * 10) / 10, y: Math.round(puck.y * 10) / 10, vx: Math.round(puck.vx), vy: Math.round(puck.vy), gd: puck.gd, gb: puck.gb });
    lastSnap = performance.now();
  };

  // ---- physique (même calcul chez les deux) ----
  const MAXV = 1500 + Math.min(20, lvl) * 60;
  const walls = (p, isOwner) => {
    if (p.x < PR) { p.x = PR; p.vx = Math.abs(p.vx) * 0.9; }
    if (p.x > W - PR) { p.x = W - PR; p.vx = -Math.abs(p.vx) * 0.9; }
    const inMouth = Math.abs(p.x - W / 2) < GW / 2 - PR * 0.4;
    for (const [edge, s] of [[PR, 1], [H - PR, -1]]) {
      const past = s > 0 ? p.y < edge : p.y > edge;
      if (!past) continue;
      if (inMouth) { if ((s > 0 ? p.y < -PR : p.y > H + PR) && !isOwner) p.y = s > 0 ? -PR : H + PR; continue; }
      p.y = edge; p.vy = s * Math.abs(p.vy) * 0.9;
    }
  };
  const hit = (p, m, mv) => {
    const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy), R = PR + m.r;
    if (d >= R || d === 0) return false;
    const nx = dx / d, ny = dy / d; p.x = m.x + nx * R; p.y = m.y + ny * R;
    const rvx = p.vx - mv.vx, rvy = p.vy - mv.vy, vn = rvx * nx + rvy * ny;
    if (vn < 0) { p.vx -= 1.85 * vn * nx; p.vy -= 1.85 * vn * ny; }
    const sp = Math.hypot(p.vx, p.vy); if (sp > MAXV) { p.vx *= MAXV / sp; p.vy *= MAXV / sp; }
    return true;
  };
  // palet coincé entre le poussoir et un bord/un coin : il glisse et s'échappe (sinon il reste collé)
  const unpin = () => {
    const d = Math.hypot(puck.x - mal.x, puck.y - mal.y);
    if (d > PR + mal.r - 2) return;
    const sx = puck.x < W / 2 ? 1 : -1, sy = puck.y < H / 2 ? 1 : -1;
    const atX = puck.x <= PR + 1 || puck.x >= W - PR - 1, atY = puck.y <= PR + 1 || puck.y >= H - PR - 1;
    let ex = atX ? 0 : sx * 0.3, ey = atY ? 0 : sy;
    if (atX && atY) { ex = sx; ey = 0; if (Math.abs(mal.x - puck.x) > Math.abs(mal.y - puck.y)) { ex = 0; ey = sy; } }
    else if (atX) ey = Math.sign(puck.y - mal.y) || sy; else if (atY) ex = Math.sign(puck.x - mal.x) || sx;
    const n = Math.hypot(ex, ey) || 1; puck.vx = (ex / n) * 480; puck.vy = (ey / n) * 480;
    // le poussoir ne peut pas rester sur le palet : on l'écarte
    const R = PR + mal.r + 1, ux = (mal.x - puck.x) / (d || 1), uy = (mal.y - puck.y) / (d || 1);
    mal.x = clamp(puck.x + (d ? ux : -sx) * R, mal.r, W - mal.r); mal.y = clamp(puck.y + (d ? uy : -sy) * R, yMin, yMax);
    retreatUntil = performance.now() + 700;
  };
  let midT = 0;
  const stepPuck = (dt) => {
    const isOwner = owner === me;
    puck.x += puck.vx * dt; puck.y += puck.vy * dt;
    const f = Math.exp(-0.28 * dt); puck.vx *= f; puck.vy *= f;
    walls(puck, isOwner);
    if (isOwner) {
      for (const [bx, by, br] of [...BUMPS, ...movers()]) { const dx = puck.x - bx, dy = puck.y - by, d = Math.hypot(dx, dy); if (d < PR + br && d > 0) { const nx = dx / d, ny = dy / d; puck.x = bx + nx * (PR + br); puck.y = by + ny * (PR + br); const vn = puck.vx * nx + puck.vy * ny; if (vn < 0) { puck.vx -= 1.9 * vn * nx; puck.vy -= 1.9 * vn * ny; } if (performance.now() - lastSnap > 70) send(me); } }
      // palet arrêté pile sur la ligne du milieu : il glisse doucement vers mon camp (sinon personne ne peut le jouer)
      if (Math.abs(puck.y - H / 2) < PR + 3 && Math.hypot(puck.vx, puck.vy) < 20) { midT += dt; if (midT > 0.8) { puck.vy = dirToMe * 140; midT = 0; send(me); } } else midT = 0;
      if (SNOW.some(([x1, y1, x2, y2]) => puck.x > x1 && puck.x < x2 && puck.y > y1 && puck.y < y2)) { const f2 = Math.exp(-2.2 * dt); puck.vx *= f2; puck.vy *= f2; }
      if (hit(puck, mal, mal) && (walls(puck, isOwner), unpin(), true)) { navigator.vibrate?.(12); if (performance.now() - lastSnap > 70) send(me); for (let k = 0; k < 5; k++) sparks.push({ x: puck.x, y: puck.y, a: Math.random() * 7, t: performance.now() }); }
      // étoile bonus touchée par le palet
      if (star && Math.hypot(puck.x - star.x, puck.y - star.y) < PR + 16) {
        if (star.k === 'big') { bigUntil = performance.now() + 9000; say('⭐ Poussoir géant !'); }
        else { puck.gd = 1; puck.gb = me; say('⭐ Palet doré : ton prochain but compte double !', 2200); }
        star = null; api.setPath(`st/${me}`, null); send(me);
      }
      // but encaissé (le palet est entré dans MON but)
      if (me === 'a' ? puck.y > H + PR * 0.2 : puck.y < -PR * 0.2) return goal();
      // le palet part chez l'autre
      if (!mine(puck.y) && puck.vy * dirToMe < 0) send(o);
    } else {
      // chez l'autre : on attend son envoi, le palet ne rentre pas chez moi tout seul
      // le palet arrive chez moi : je le prends tout de suite (sans attendre le message de l'autre, qui a du retard)
      if (mine(puck.y) && owner === o) {
        if (puck.vy * dirToMe > 0 && performance.now() - lastClaim > 600) { lastClaim = performance.now(); send(me); return; }
        puck.y = H / 2 - dirToMe * 0.5; puck.vy *= 0.2;
      }
      if (owner === o && (me === 'a' ? puck.y < -PR : puck.y > H + PR)) { puck.vx = 0; puck.vy = 0; }
    }
  };
  const goal = () => {
    const sc = o, add = puck.gd && puck.gb === o ? 2 : 1, now = (api.g.pts?.[sc] || 0) + add;
    api.setPath(`pts/${sc}`, now);
    puck = { x: W / 2, y: me === 'a' ? H * 0.72 : H * 0.28, vx: 0, vy: 0, gd: 0, gb: '' }; off = { x: 0, y: 0 };
    send(me); // je reprends le palet pour l'engagement
  };

  // ---- poussoir ----
  const yMin = me === 'a' ? H / 2 + MR0 - 4 : MR0, yMax = me === 'a' ? H - MR0 : H / 2 - MR0 + 4;
  const moveMal = (dt) => {
    mal.r = performance.now() < bigUntil ? MR0 * 1.45 : MR0;
    const tx = clamp(tgt.x, mal.r, W - mal.r), ty = clamp(tgt.y, yMin, yMax);
    const max = (ai ? 520 + lvl * 70 : 4000) * dt;
    let dx = tx - mal.x, dy = ty - mal.y; const d = Math.hypot(dx, dy); if (d > max) { dx *= max / d; dy *= max / d; }
    mal.vx = dx / Math.max(dt, 1e-3); mal.vy = dy / Math.max(dt, 1e-3); mal.x += dx; mal.y += dy;
  };
  if (!ai) {
    const at = (e) => { const r = cv.getBoundingClientRect(); return fromScr(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H - 18 * (flip ? -1 : 1)); };
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture?.(e.pointerId); [tgt.x, tgt.y] = at(e); });
    cv.addEventListener('pointermove', (e) => { [tgt.x, tgt.y] = at(e); });
    cv.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  }
  // Orange (en solo) : défend son but, puis frappe vers le tien
  let aiJit = 0, stuckT = 0, lastP = { x: 0, y: 0 };
  const think = () => {
    const homeY = myGoalY === 0 ? 80 : H - 80, oppGoal = { x: W / 2, y: H - myGoalY };
    if (owner === me && mine(puck.y)) {
      const towardMe = puck.vy * dirToMe > 0 ? 0 : 1;
      const dx = oppGoal.x - puck.x, dy = oppGoal.y - puck.y, d = Math.hypot(dx, dy) || 1;
      const behind = { x: puck.x - (dx / d) * (PR + MR0 + 4), y: puck.y - (dy / d) * (PR + MR0 + 4) };
      const close = Math.hypot(mal.x - behind.x, mal.y - behind.y) < 20 || Math.hypot(puck.vx, puck.vy) > 500;
      // palet coincé (coin, bord, derrière le poussoir) : on ne peut pas se placer derrière → on fonce dessus
      const reach = Math.hypot(clamp(behind.x, mal.r, W - mal.r) - behind.x, clamp(behind.y, yMin, yMax) - behind.y) > 4;
      if (Math.hypot(puck.x - lastP.x, puck.y - lastP.y) < 2.5) { stuckT += 1 / 60; } else stuckT = 0;
      lastP = { x: puck.x, y: puck.y };
      if (performance.now() < retreatUntil || (stuckT > 1.4 && stuckT < 2.3)) { tgt.x = W / 2 + (W / 2 - puck.x) * 0.3; tgt.y = H / 2 + dirToMe * H * 0.22; } // on recule pour reprendre de l'élan
      else if (reach || stuckT >= 2.3) {
        const ex = puck.x - mal.x, ey = puck.y - mal.y, ed = Math.hypot(ex, ey) || 1;
        tgt.x = puck.x + (ex / ed) * 40; tgt.y = puck.y + (ey / ed) * 40;
        if (stuckT > 3.6) stuckT = 0;
      } else if (close || towardMe) { tgt.x = puck.x + (dx / d) * 30 + aiJit; tgt.y = puck.y + (dy / d) * 30; }
      else { tgt.x = behind.x; tgt.y = behind.y; }
    } else { stuckT = 0; tgt.x = clamp(W / 2 + (puck.x - W / 2) * 0.6 + aiJit, W / 2 - GW / 2, W / 2 + GW / 2); tgt.y = homeY; }
  };

  // ---- dessin ----
  const draw = (now) => {
    const S = cv.width / W; c.setTransform(S, 0, 0, S, 0, 0); c.clearRect(0, 0, W, H);
    c.fillStyle = '#e9f7ff'; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); c.roundRect(3, 3, W - 6, H - 6, 34); c.fill(); c.stroke();
    // lignes
    c.strokeStyle = '#ff9fc0'; c.lineWidth = 4; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(10, H / 2); c.lineTo(W - 10, H / 2); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(W / 2, H / 2, 52, 0, 7); c.stroke();
    // empreinte de patte au centre
    c.fillStyle = 'rgba(255,159,192,.55)'; c.beginPath(); c.ellipse(W / 2, H / 2 + 8, 15, 12, 0, 0, 7); c.fill();
    for (const [dx, dy] of [[-17, -10], [-6, -20], [6, -20], [17, -10]]) { c.beginPath(); c.ellipse(W / 2 + dx, H / 2 + dy, 5.5, 7, 0, 0, 7); c.fill(); }
    // buts (le mien en bas, celui de l'autre en haut)
    for (const [y, col] of [[0, '#5b8cff'], [H, '#ff6b9d']]) {
      c.fillStyle = INK; c.fillRect(W / 2 - GW / 2, y === 0 ? 0 : H - 9, GW, 9);
      c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(W / 2, y, GW / 2 + 12, y === 0 ? 0 : Math.PI, y === 0 ? Math.PI : 2 * Math.PI); c.stroke();
    }
    // étoiles (la mienne et celle de l'autre)
    const drawStar = (s) => { if (!s) return; const [x, y] = toScr(s.x, s.y); c.save(); c.translate(x, y); c.rotate(now / 700); c.fillStyle = '#ffd23f'; c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath();
      for (let k = 0; k < 10; k++) { const r = k % 2 ? 7 : 16, a = (k * Math.PI) / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.restore(); };
    for (const [x1, y1, x2, y2] of SNOW) { const [a1, b1] = toScr(x1, y1), [a2, b2] = toScr(x2, y2); c.fillStyle = 'rgba(255,255,255,.85)'; c.strokeStyle = '#9ccbe8'; c.lineWidth = 2; c.beginPath(); c.roundRect(Math.min(a1, a2), Math.min(b1, b2), Math.abs(a2 - a1), Math.abs(b2 - b1), 16); c.fill(); c.stroke(); c.fillStyle = '#9ccbe8'; c.font = '14px sans-serif'; c.textAlign = 'center'; c.fillText('❄', (a1 + a2) / 2, (b1 + b2) / 2 + 5); }
    for (const [x0, y0, br] of [...BUMPS, ...movers()]) { const [x, y] = toScr(x0, y0); c.fillStyle = '#ffb15c'; c.strokeStyle = INK; c.lineWidth = 3.5; c.beginPath(); c.arc(x, y, br, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#fff8'; c.beginPath(); c.arc(x - br * 0.3, y - br * 0.3, br * 0.3, 0, 7); c.fill(); }
    drawStar(star); drawStar(api.g.st?.[o]);
    // poussoirs
    const drawMal = (m, col) => { const [x, y] = toScr(m.x, m.y); c.fillStyle = col; c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(x, y, m.r, 0, 7); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.arc(x, y, m.r * 0.55, 0, 7); c.fill(); c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(x, y, m.r * 0.28, 0, 7); c.fill(); c.stroke(); };
    drawMal(them, '#5b8cff'); drawMal(mal, '#ff6b9d');
    // palet
    const [px, py] = toScr(puck.x + off.x, puck.y + off.y);
    c.fillStyle = puck.gd ? '#ffc93c' : INK; c.strokeStyle = puck.gd ? INK : '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(px, py, PR, 0, 7); c.fill(); c.stroke();
    c.fillStyle = puck.gd ? INK : '#fff'; c.beginPath(); c.ellipse(px, py + 3, 5, 4, 0, 0, 7); c.fill();
    for (const [dx, dy] of [[-6, -3], [-2, -7], [2, -7], [6, -3]]) { c.beginPath(); c.arc(px + dx, py + dy, 1.8, 0, 7); c.fill(); }
    for (let k = sparks.length - 1; k >= 0; k--) { const s = sparks[k], a = (now - s.t) / 300; if (a > 1) { sparks.splice(k, 1); continue; } const [sx, sy] = toScr(s.x + Math.cos(s.a) * a * 30, s.y + Math.sin(s.a) * a * 30); c.fillStyle = `rgba(255,107,157,${1 - a})`; c.beginPath(); c.arc(sx, sy, 3.5, 0, 7); c.fill(); }
    // départ
    const cd = 3 - (now - startT) / 1000;
    if (cd > 0) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(0, H / 2 - 50, W, 100); c.fillStyle = INK; c.font = 'bold 64px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(Math.ceil(cd), W / 2, H / 2); }
  };

  // ---- boucle ----
  let last = performance.now(), acc = 0;
  if (!ai) cv.__hk = { tgt, mal, me, get puck() { return puck; }, get owner() { return owner; }, get pts() { return api.g.pts; }, get pk() { return api.g.pk; }, get curN() { return curN; } };
  if (ai) globalThis.__hkAI = { get puck() { return puck; }, get owner() { return owner; }, get mal() { return mal; }, place(x, y) { puck = { x, y, vx: 0, vy: 0, gd: 0, gb: '' }; send(me); } };
  const loop = (now) => {
    if (!cv.isConnected || ended) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    pull();
    if (ai && Math.random() < 0.03) aiJit = (Math.random() - 0.5) * (60 - lvl * 5);
    if (ai) think();
    const go = now - startT > 3000;
    acc += dt;
    while (acc >= 1 / 120) { acc -= 1 / 120; moveMal(1 / 120); if (go) stepPuck(1 / 120); }
    const k = Math.exp(-9 * dt); off.x *= k; off.y *= k;
    const tm = api.g.m?.[o]; if (tm) { themT.x = tm.x; themT.y = tm.y; themT.r = tm.r || MR0; }
    const kk = 1 - Math.exp(-14 * dt); them.x += (themT.x - them.x) * kk; them.y += (themT.y - them.y) * kk; them.r = themT.r;
    // envois
    if (now - lastMal > 90) { lastMal = now; const s = `${Math.round(mal.x)},${Math.round(mal.y)},${Math.round(mal.r)}`; if (s !== lastMalSent) { lastMalSent = s; api.setPath(`m/${me}`, { x: Math.round(mal.x), y: Math.round(mal.y), r: Math.round(mal.r) }); } }
    if (owner === me && now - lastSnap > 160 && (Math.abs(puck.vx) + Math.abs(puck.vy) > 5)) send(me);
    // étoile bonus dans ma moitié
    if (go && !star && now > nextStar) { star = { x: 50 + Math.random() * (W - 100), y: me === 'a' ? H / 2 + 60 + Math.random() * (H / 2 - 150) : 90 + Math.random() * (H / 2 - 150), k: Math.random() < 0.5 ? 'big' : 'gold', until: now + 9000 }; api.setPath(`st/${me}`, { x: Math.round(star.x), y: Math.round(star.y) }); }
    if (star && now > star.until) { star = null; api.setPath(`st/${me}`, null); nextStar = now + 10000 + Math.random() * 8000; }
    if (!star && nextStar < now - 1) nextStar = now + 10000 + Math.random() * 8000;
    if (!ai && cv.offsetParent !== null) draw(now);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);

  // ---- score, fin ----
  const info = () => {
    if (ended) return;
    const p = api.g.pts || {}, pm = p[me] || 0, pt = p[o] || 0;
    if (!ai) {
      api.root.querySelector('#hk-m').textContent = pm; api.root.querySelector('#hk-t').textContent = pt;
      if (pm > (lastPts[me] || 0)) { say(pm - (lastPts[me] || 0) > 1 ? 'BUT DOUBLE ! 🎉🎉' : 'BUT ! 🎉'); navigator.vibrate?.([40, 30, 40]); }
      else if (pt > (lastPts[o] || 0)) say(`But de ${api.them} 😼`);
      const m = api.root.querySelector('#hk-msg'); m.textContent = msg; m.classList.toggle('on', performance.now() < msgUntil);
    }
    lastPts = { [me]: pm, [o]: pt };
    if (pm >= WIN || pt >= WIN) {
      const wa = (p.a || 0) >= WIN, name = (r) => (r === me ? 'Toi' : api.them);
      const winner = wa ? 'a' : 'b', sa = p.a || 0, sb = p.b || 0;
      if (api.solo && !api.host) return; // en solo, c'est mon écran qui termine
      ended = true;
      const title = api.solo ? (winner === me ? 'Tu as battu Orange ! 🏆' : 'Orange a gagné ! 😼') : `${winner === 'a' ? '🩷' : '💙'} Victoire !`;
      api.end({ win: api.solo ? winner === me : true, title, text: api.solo ? `${Math.max(sa, sb)} à ${Math.min(sa, sb)}.` : `Score final : ${sa} – ${sb}.`, winner });
    }
  };
  api.onChange(() => pull());
  api.every(150, info);
  pull();
}
