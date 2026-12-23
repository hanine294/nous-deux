// Les mini-jeux d'adresse. lv = niveau du duel (1 → 10) : chaque partie terminée rend la suivante plus dure.
// Les mini-jeux d'adresse. Chaque jeu reçoit env = { root, imgs: { me, pet } } et renvoie le score final.
import { stage, loop, onTap, onDrag, onSwipe, hud, bigText, emoji, rand, clamp, wait, countdown, roundRect, painter } from './engine.js';

const BG = '#fff6f8', INK = '#141014';
const finish = (g, W, H, t, sub) => { g.save(); g.fillStyle = '#ffffffc0'; g.fillRect(0, 0, W, H); g.restore(); bigText(g, W, H, t, sub); return wait(1400); };

// 1. BASKET : un vrai match en 3 quart-temps de 25 s. On glisse pour tirer (direction + force).
// Q1 « Échauffement » : le tireur change de place, de loin = 3 points, vent, panier qui bouge.
// Q2 « Orange défend » : Orange saute pour contrer les tirs : tire quand il est loin !
// Q3 « Double panier » : un 2e panier doré, plus petit, qui vaut double. Le ⏱ en l'air donne +4 s.
// Bonus : swish (sans toucher l'arceau) +1, série de 3 « en feu » +1, ballon doré ×2, tir au buzzer +3.
export async function basket({ root, lv = 1, imgs = {}, rival = null, seed = null }) {
  const { cv, g, W, H } = stage(root);
  // À deux (rival) : même terrain, en même temps. Le ballon de l'autre est dessiné en bleu et les deux ballons peuvent se cogner.
  const RND = seed != null ? seeded('bk' + seed + (rival?.me || '')) : Math.random, rnd = (a, b) => a + RND() * (b - a);
  let gt = 0, ov = null, ovAt = 0, ovSeq = null, bumpCool = 0, sendT = 0;
  const QN = ['Échauffement', 'Orange défend !', 'Double panier !'], QT = 25;
  let q = 0, score = 0, t = QT, ball = null, streak = 0, shots = 0, wind = 0, pop = null, made = 0, banner = 1.6, blocks = 0;
  const R = 18, hoopY0 = H * 0.28;
  const spots = [[W / 2, H - 80, 2], [W * 0.22, H - 95, 2], [W * 0.78, H - 95, 2], [W * 0.15, H - 60, 3], [W * 0.85, H - 60, 3], [W / 2, H - 40, 3]];
  let spot = spots[0], gold = false, clock = null;
  const hoops = [{ x: W / 2, dir: 1, y0: hoopY0, mult: 1, w: () => clamp(96 - (rival ? q * 8 : made * 2) - (lv - 1) * 3, 58, 96) }];
  const hy = (h) => h.y0 + (h.mult === 1 && (rival ? q >= 1 : made >= 8) ? Math.sin((rival ? gt * 1000 : performance.now()) / 700) * 26 : 0);
  const def = { x: W / 2, y: H * 0.56, jump: 0, cool: 0 };
  const nextSpot = () => {
    spot = spots[Math.floor(rnd(0, made < 2 ? 3 : spots.length))]; gold = shots > 0 && shots % 6 === 5;
    wind = made >= 3 || q > 0 ? rnd(-1, 1) * (30 + lv * 10 + made * 4) : 0;
    if (q === 2 && !clock && RND() < 0.35) clock = { x: rnd(60, W - 60), y: rnd(H * 0.4, H * 0.55) };
  };
  const drawHoop = (h) => {
    const y = hy(h), w = h.w(), bw = h.mult > 1 ? 90 : 128;
    roundRect(g, h.x - bw / 2, y - (h.mult > 1 ? 60 : 86), bw, h.mult > 1 ? 60 : 86, 8, h.mult > 1 ? '#fff6cc' : '#fff', INK);
    if (h.mult > 1) { g.fillStyle = '#c99700'; g.font = '900 16px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText('×2', h.x, y - 32); }
    else roundRect(g, h.x - 24, y - 50, 48, 36, 4, null, '#ff7aa2');
    g.strokeStyle = '#ccc'; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { const x = h.x - w / 2 + (i * w) / 4; g.beginPath(); g.moveTo(x, y); g.lineTo(h.x + (x - h.x) * 0.6, y + 34); g.stroke(); }
    g.strokeStyle = h.mult > 1 ? '#e0b400' : streak >= 3 ? '#ff3b1f' : '#ff7a36'; g.lineWidth = 6; g.beginPath(); g.moveTo(h.x - w / 2, y); g.lineTo(h.x + w / 2, y); g.stroke();
  };
  const draw = () => {
    g.fillStyle = '#f7ecff'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#e8d3c0'; g.fillRect(0, H - 120, W, 120);
    g.strokeStyle = '#ffffff90'; g.lineWidth = 3; g.beginPath(); g.arc(W / 2, H + 40, W * 0.55, Math.PI, 2 * Math.PI); g.stroke();
    hoops.forEach(drawHoop);
    if (clock) emoji(g, '⏱️', clock.x, clock.y, 30);
    if (q === 1) { const jy = Math.sin(Math.min(1, def.jump) * Math.PI) * 50; if (imgs.pet?.naturalWidth) g.drawImage(imgs.pet, def.x - 40, def.y - 40 - jy, 80, 80); else emoji(g, '🐱', def.x, def.y - jy, 60); }
    if (wind) { g.fillStyle = '#3b2a35'; g.font = '700 14px system-ui'; g.textAlign = 'center'; g.fillText(`Vent ${wind < 0 ? '←' : '→'} ${Math.round(Math.abs(wind) / 10)}`, W / 2, 52); }
    g.fillStyle = spot[2] === 3 ? '#ffe08a' : '#ffffffaa'; g.beginPath(); g.ellipse(spot[0], spot[1] + 26, 34, 10, 0, 0, 7); g.fill();
    if (!ball) { g.fillStyle = '#3b2a35'; g.font = '800 13px system-ui'; g.textAlign = 'center'; g.fillText(spot[2] === 3 ? '3 points' : '2 points', spot[0], spot[1] + 50); }
    if (rival) { const o2 = otherBall(); if (o2) { g.fillStyle = '#5b8cff'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(o2.x, o2.y, R * 0.92, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(o2.x - R * 0.9, o2.y); g.lineTo(o2.x + R * 0.9, o2.y); g.stroke(); g.fillStyle = '#2c56c9'; g.font = '800 12px system-ui'; g.textAlign = 'center'; g.fillText(rival.name, o2.x, o2.y - R - 6); } }
    const b = ball || { x: spot[0], y: spot[1] }, rr = ball ? R * (1 - Math.min(0.3, ((spot[1] - b.y) / H) * 0.4)) : R;
    g.fillStyle = gold ? '#ffd21f' : '#ff8a3d'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, rr, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(b.x - rr, b.y); g.lineTo(b.x + rr, b.y); g.moveTo(b.x, b.y - rr); g.lineTo(b.x, b.y + rr); g.stroke();
    if (pop && pop.t > 0) { g.globalAlpha = Math.min(1, pop.t * 2); g.fillStyle = pop.c; g.font = '900 26px system-ui'; g.textAlign = 'center'; g.fillText(pop.s, W / 2, hoopY0 - 100 - (1 - pop.t) * 30 + 70); g.globalAlpha = 1; }
    hud(g, W, `🏀 ${score} pts${streak >= 3 ? ' 🔥' : ''}${rival ? ` · ${rival.name} ${ov?.sc ?? 0}` : ''}`, `Q${q + 1} · ⏱ ${Math.max(0, Math.ceil(t))} s`);
    if (banner > 0) { g.fillStyle = '#141014cc'; g.fillRect(0, H * 0.42, W, 64); g.fillStyle = '#fff'; g.font = '900 22px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText(`${q + 1}${q ? 'e' : 'er'} quart-temps : ${QN[q]}`, W / 2, H * 0.42 + 40); }
    if (!ball && shots === 0 && banner <= 0) { g.fillStyle = '#9a8592'; g.font = '600 14px system-ui'; g.textAlign = 'center'; g.fillText('Glisse vers le panier pour tirer', W / 2, H - 10); }
  };
  // le ballon de l'autre : sa dernière position + on le fait voler entre deux envois (même gravité, même vent)
  function otherBall() {
    if (!ov || !ov.on) return null;
    const a = Math.min(0.5, (performance.now() - ovAt) / 1000);
    return { x: ov.x * W + ov.vx * W * a, y: ov.y * H + ov.vy * H * a + 0.5 * H * 1.6 * a * a, vx: ov.vx * W, vy: ov.vy * H + H * 1.6 * a };
  }
  const share = (force) => { if (!rival || (!force && performance.now() - sendT < 110)) return; sendT = performance.now(); rival.send({ on: ball ? 1 : 0, x: ball ? +(ball.x / W).toFixed(4) : 0, y: ball ? +(ball.y / H).toFixed(4) : 0, vx: ball ? +(ball.vx / W).toFixed(4) : 0, vy: ball ? +(ball.vy / H).toFixed(4) : 0, sc: score, q, n: shots }); };
  const readOther = () => { if (!rival) return; const c = rival.get(); if (!c) return; const k = `${c.n}|${c.x}|${c.y}|${c.on}|${c.sc}`; if (k !== ovSeq) { ovSeq = k; ov = c; ovAt = performance.now(); } };
  share(true);
  await countdown(g, W, H, draw);
  onSwipe(cv, (dx, dy, dt) => {
    if (ball || dy > -30 || banner > 0.6) return;
    const p = clamp(-dy / Math.max(dt, 0.08) / 900, 0.6, 1.6), dist = spot[1] - hoopY0;
    ball = { x: spot[0], y: spot[1], vx: dx * 2.2, vy: -Math.sqrt(2 * H * 1.6 * dist) * clamp(Math.sqrt(p) * 1.1, 0.8, 1.35), touched: false, done: false, buzzer: false };
    shots++; share(true);
  });
  const score2 = (h, swish) => {
    let s = spot[2], txt = '';
    if (swish) s += 1;
    streak++; made++;
    if (streak >= 3) s += 1;
    s *= h.mult; if (gold) s *= 2;
    if (ball.buzzer) s += 3;
    score += s;
    txt = `${ball.buzzer ? 'BUZZER ! ' : swish ? 'Swish ! ' : ''}+${s}${streak >= 3 ? ' 🔥' : ''}${h.mult > 1 ? ' (×2)' : ''}`;
    pop = { s: txt, t: 1, c: gold || h.mult > 1 ? '#c99700' : '#ff4f8b' };
  };
  await new Promise((done) => loop((dt) => {
    if (banner > 0) banner -= dt; else t -= dt;
    if (pop) pop.t -= dt;
    gt += dt; readOther(); bumpCool -= dt;
    // à deux : le panier bouge avec le temps (pareil sur les deux téléphones), pas avec tes paniers
    if (rival) for (const h of hoops) { const m = h.w() / 2 + 30, sp = h.mult > 1 ? 0.9 + lv * 0.08 : q === 0 ? 0.25 + lv * 0.05 : 0.45 + lv * 0.07, ph = h.mult > 1 ? 2 : 0; h.x = W / 2 + Math.sin(gt * sp + ph) * (W / 2 - m); }
    else for (const h of hoops) { if (h.mult > 1 || made >= Math.max(0, 3 - lv) || q > 0) { h.x += h.dir * (h.mult > 1 ? 90 + lv * 10 : 40 + made * 6 + (lv - 1) * 12) * dt; const m = h.w() / 2 + 30; if (h.x < m) h.dir = 1; if (h.x > W - m) h.dir = -1; } }
    // Orange le défenseur : il patrouille et saute quand le ballon arrive sur lui
    if (q === 1) {
      def.cool -= dt; def.jump = Math.max(0, def.jump - dt * 1.8);
      const target = ball ? ball.x : hoops[0].x; def.x += clamp(target - def.x, -1, 1) * Math.min(Math.abs(target - def.x), (110 + lv * 12) * dt);
      if (ball && !ball.blocked && ball.vy < 0 && Math.abs(ball.y - def.y) < 90 && Math.abs(ball.x - def.x) < 60 && def.cool <= 0) { def.jump = 1; def.cool = 1.2; }
      const jy = Math.sin(Math.min(1, def.jump) * Math.PI) * 50;
      if (ball && !ball.blocked && def.jump > 0 && Math.hypot(ball.x - def.x, ball.y - (def.y - jy)) < 46) { ball.blocked = true; ball.vy = Math.abs(ball.vy) * 0.4; ball.vx = (ball.x - def.x) * 4; streak = 0; blocks++; pop = { s: 'Contré par Orange ! 😼', t: 1, c: '#e0245e' }; }
    }
    if (ball) {
      const py = ball.y;
      ball.vy += H * 1.6 * dt; ball.vx += wind * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      // les deux ballons se cognent
      const o2 = rival && otherBall();
      if (o2 && bumpCool <= 0) { const dx = ball.x - o2.x, dy = ball.y - o2.y, d = Math.hypot(dx, dy); if (d < R * 1.9 && d > 0.01) { const nx = dx / d, ny = dy / d, rvx = ball.vx - o2.vx, rvy = ball.vy - o2.vy, dot = rvx * nx + rvy * ny; if (dot < 0) { ball.vx -= 1.0 * dot * nx; ball.vy -= 1.0 * dot * ny; } ball.x = o2.x + nx * R * 1.95; ball.y = o2.y + ny * R * 1.95; ball.touched = true; bumpCool = 0.35; if (typeof window !== 'undefined') window.__bkBumps = (window.__bkBumps || 0) + 1; pop = { s: 'Boing ! Vos ballons se cognent 💥', t: 1, c: '#5b8cff' }; navigator.vibrate?.(30); } }
      if (clock && Math.hypot(ball.x - clock.x, ball.y - clock.y) < 34) { t += 4; clock = null; pop = { s: '+4 s ⏱️', t: 0.9, c: '#3d8bff' }; }
      for (const h of hoops) {
        const y = hy(h), w = h.w();
        for (const ex of [h.x - w / 2, h.x + w / 2]) {
          const d = Math.hypot(ball.x - ex, ball.y - y);
          if (d < R + 3 && !ball.done) { const nx = (ball.x - ex) / d, ny = (ball.y - y) / d, dot = ball.vx * nx + ball.vy * ny; if (dot < 0) { ball.vx -= 1.6 * dot * nx; ball.vy -= 1.6 * dot * ny; ball.vx *= 0.75; ball.vy *= 0.75; ball.touched = true; } ball.x = ex + nx * (R + 3); ball.y = y + ny * (R + 3); }
        }
        if (!ball.done && !ball.blocked && ball.vy > 0 && py < y && ball.y >= y && Math.abs(ball.x - h.x) < w / 2 - 6) { ball.done = true; score2(h, !ball.touched && Math.abs(ball.x - h.x) < w / 4); }
      }
      if (ball.y > H + 40 || ball.x < -60 || ball.x > W + 60) { if (!ball.done) { streak = 0; if (!ball.blocked) pop = { s: 'Raté', t: 0.8, c: '#9a8592' }; } ball = null; nextSpot(); }
    }
    if (t <= 0 && ball && !ball.buzzer && q === 2) ball.buzzer = true;
    share(); draw();
    if (t <= 0 && !ball) {
      if (q < 2) { q++; t = QT; banner = 1.8; if (q === 2) hoops.push({ x: W * 0.25, dir: -1, y0: hoopY0 + 70, mult: 2, w: () => clamp(70 - (lv - 1) * 2, 50, 70) }); nextSpot(); return; }
      done(); return false;
    }
  }));
  ball = null; share(true);
  await finish(g, W, H, `${score} point${score > 1 ? 's' : ''} !`, `${made} paniers sur ${shots} tirs${blocks ? ` · ${blocks} contre${blocks > 1 ? 's' : ''} d’Orange` : ''}`);
  return score;
}

// 2. COURSE DE VOITURES : 3 voies, on tape à gauche/droite pour changer de voie. Ça accélère.
// Hasard « avec graine » : les deux téléphones ont exactement les mêmes obstacles
function seeded(str) {
  let h = 1779033703 ^ String(str).length;
  for (const c of String(str)) { h = Math.imul(h ^ c.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
}
export async function race({ root, lv = 1, rival = null, seed = null, solo = false }) {
  // En solo : route sans fin, ça accélère, et le premier choc arrête la partie. Score = distance.
  // Course jusqu'à la ligne d'arrivée (1 500 m). Le plus rapide gagne.
  // Toucher gauche/droite pour changer de voie. Un choc = la voiture ralentit fort (pas éliminé).
  // Flèches vertes = turbo, bidons = nitro (très vite + invincible), flaques d'huile = dérapage.
  const { cv, g, W, H } = stage(root);
  const R = seed ? seeded(seed) : Math.random, LEN = solo ? Infinity : 1500;
  const roadL = W * 0.1, roadW = W * 0.8, lanes = [roadL + roadW / 6, roadL + roadW / 2, roadL + (5 * roadW) / 6];
  let lane = 1, x = lanes[1], dist = 0, v = 0, time = 0, obs = [], road = 0, stun = 0, nitro = 0, boost = 0, skid = 0, done0 = false, nextSpawn = 40, pops = [];
  const vmax0 = 380 + Math.min(15, lv - 1) * 18; let vmax = vmax0, crashed = false;
  const carY = H - 130;
  const car = (cx, cy, col, tilt = 0) => { g.save(); g.translate(cx, cy); g.rotate(tilt); roundRect(g, -22, -38, 44, 76, 12, col, INK); roundRect(g, -15, -24, 30, 18, 5, '#cfe8ff', INK); roundRect(g, -15, 14, 30, 12, 4, '#cfe8ff', INK); g.fillStyle = INK; g.fillRect(-26, -26, 5, 14); g.fillRect(21, -26, 5, 14); g.fillRect(-26, 14, 5, 14); g.fillRect(21, 14, 5, 14); g.restore(); };
  const yOf = (at) => carY - (at - dist) * 10;
  let rv = null, sendT = 0;
  const draw = () => {
    g.fillStyle = '#8fd070'; g.fillRect(0, 0, W, H);
    for (let i = -1; i < 9; i++) { const ty = ((i * 110 + road * 1) % 990 + 990) % 990 - 100; g.fillStyle = '#5fbf6a'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(roadL / 2, ty, 14, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(W - roadL / 2, ty + 55, 14, 0, 7); g.fill(); g.stroke(); }
    g.fillStyle = '#6f727c'; g.fillRect(roadL, 0, roadW, H);
    g.fillStyle = '#fff'; g.fillRect(roadL, 0, 5, H); g.fillRect(roadL + roadW - 5, 0, 5, H);
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([30, 30]); g.lineDashOffset = -road;
    [roadL + roadW / 3, roadL + (2 * roadW) / 3].forEach((lx) => { g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, H); g.stroke(); });
    g.setLineDash([]);
    // ligne d'arrivée
    const fy = yOf(LEN);
    if (!solo && fy > -40 && fy < H + 40) { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#141014' : '#fff'; g.fillRect(roadL + (i * roadW) / 16, fy + j * 12, roadW / 16, 12); } }
    obs.forEach((o) => {
      const y = yOf(o.at); if (y < -80 || y > H + 80) return;
      if (o.k === 'car') { car(o.x, y, o.col); if (o.sw && Math.floor(time * 6) % 2) { g.fillStyle = '#ffb020'; g.beginPath(); g.arc(o.x + (o.sw > o.x ? 20 : -20), y - 34, 5, 0, 7); g.arc(o.x + (o.sw > o.x ? 20 : -20), y + 34, 5, 0, 7); g.fill(); } }
      else if (o.k === 'cone') { g.fillStyle = '#ff8a3d'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(o.x, y - 22); g.lineTo(o.x + 14, y + 14); g.lineTo(o.x - 14, y + 14); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fff'; g.fillRect(o.x - 8, y - 2, 16, 5); }
      else if (o.k === 'oil') { g.fillStyle = '#1d1b2b'; g.beginPath(); g.ellipse(o.x, y, 26, 14, 0.3, 0, 7); g.fill(); g.fillStyle = '#6b5fd6aa'; g.beginPath(); g.ellipse(o.x - 6, y - 3, 8, 4, 0.3, 0, 7); g.fill(); }
      else if (o.k === 'pad' && !o.used) { g.fillStyle = '#3ccf6e'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(o.x - 18, y + 10 - i * 12); g.lineTo(o.x, y - 2 - i * 12); g.lineTo(o.x + 18, y + 10 - i * 12); g.lineTo(o.x + 18, y + 16 - i * 12); g.lineTo(o.x, y + 4 - i * 12); g.lineTo(o.x - 18, y + 16 - i * 12); g.fill(); } }
      else if (o.k === 'nitro' && !o.used) { roundRect(g, o.x - 12, y - 18, 24, 34, 6, '#2a8bd6', INK); g.fillStyle = '#fff'; g.font = '900 11px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText('N2O', o.x, y + 2); }
    });
    if (rv) {
      const ry = clamp(yOf(rv.dist), 70, H + 60), rx = rv.x * W;
      g.save(); g.globalAlpha = 0.85; car(rx, ry, '#5b8cff'); g.restore();
      g.save(); g.font = '800 13px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(rv.fin ? `${rival.name} 🏁` : rival.name, rx, ry - 46); g.restore();
    }
    if (nitro > 0) { g.fillStyle = '#7fd6ff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x - 10 + i * 10, carY + 38); g.lineTo(x - 5 + i * 10, carY + 60 + Math.random() * 20); g.lineTo(x + i * 10, carY + 38); g.fill(); } }
    if (!(stun > 0 && Math.floor(time * 14) % 2)) car(x, carY, '#ff7aa2', skid > 0 ? Math.sin(time * 30) * 0.4 : (lanes[lane] - x) * -0.004);
    pops.forEach((p) => { g.save(); g.globalAlpha = Math.max(0, p.l); g.font = '900 20px ui-rounded, system-ui'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = INK; g.fillStyle = p.c; g.strokeText(p.t, p.x, p.y); g.fillText(p.t, p.x, p.y); g.restore(); });
    if (lv >= 5) { const z = (dist + 100) % 420; if (z > 280) { const k = Math.min(1, (z - 280) / 25, (420 - z) / 25); const fg = g.createLinearGradient(0, 0, 0, carY - 40); fg.addColorStop(0, `rgba(235,238,245,${0.97 * k})`); fg.addColorStop(0.75, `rgba(235,238,245,${0.85 * k})`); fg.addColorStop(1, 'rgba(235,238,245,0)'); g.fillStyle = fg; g.fillRect(0, 0, W, carY - 40); if (k > 0.5) { g.fillStyle = INK; g.font = '800 14px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText('🌫️ Brouillard !', W / 2, 90); } } }
    roundRect(g, 0, 0, W, 62, 0, '#ffffffe0');
    hud(g, W, solo ? `🛣️ ${Math.floor(dist)} m` : `🏁 ${Math.max(0, Math.ceil(LEN - dist))} m`, solo ? `${Math.round(v / 3)} km/h` : `${time.toFixed(1)} s · ${Math.round(v / 3)} km/h`);
    // barre de progression des deux voitures
    if (!solo) { g.fillStyle = '#e8dde3'; g.fillRect(16, 46, W - 32, 6); }
    const dot = (d, c) => { g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.arc(16 + (W - 32) * clamp(d / LEN, 0, 1), 49, 7, 0, 7); g.fill(); g.stroke(); };
    if (rv) dot(rv.dist, '#5b8cff'); if (!solo) dot(dist, '#ff7aa2');
  };
  const share = (force) => { if (rival && (force || performance.now() - sendT > 150)) { sendT = performance.now(); rival.send({ x: +(x / W).toFixed(3), dist: Math.round(dist * 10) / 10, fin: done0 }); } };
  share(true);
  await countdown(g, W, H, draw);
  onTap(cv, (tx) => { if (skid <= 0) lane = clamp(lane + (tx < W / 2 ? -1 : 1), 0, 2); });
  const pop = (t0, c = '#ffd54d') => pops.push({ t: t0, x, y: carY - 70, l: 1, c });
  await new Promise((done) => loop((dt) => {
    if (rival) rv = rival.get();
    time += dt; stun = Math.max(0, stun - dt); nitro = Math.max(0, nitro - dt); boost = Math.max(0, boost - dt); skid = Math.max(0, skid - dt);
    const target = stun > 0 ? vmax * 0.25 : vmax * (nitro > 0 ? 1.6 : boost > 0 ? 1.3 : 1);
    v += (target - v) * Math.min(1, dt * (stun > 0 ? 6 : 0.9));
    dist += (v * dt) / 10; road += v * dt;
    x += (lanes[lane] - x) * Math.min(1, dt * 12);
    // le décor de la piste dépend seulement de la distance : pareil sur les deux téléphones
    while (dist + H / 10 >= nextSpawn && nextSpawn < LEN - 20) {
      const at = nextSpawn, free = Math.floor(R() * 3), dens = 0.45 + Math.min(solo ? 0.42 : 0.3, (lv - 1) * 0.03 + at / 6000);
      [0, 1, 2].forEach((l) => { if (l === free) { const r = R(); if (r < 0.12) obs.push({ k: 'pad', x: lanes[l], at }); else if (r < 0.17) obs.push({ k: 'nitro', x: lanes[l], at }); return; } if (R() < dens) { const r = R(), sw = lv >= 3 && r < 0.55 && R() < Math.min(0.55, (lv - 2) * 0.08); obs.push({ k: r < 0.55 ? 'car' : r < 0.8 ? 'cone' : 'oil', x: lanes[l], at, sw: sw ? lanes[free] : 0, col: ['#6aa9ff', '#ffd54d', '#7fd6c2', '#b388ff'][Math.floor(R() * 4)] }); } });
      nextSpawn += 26 + R() * 14 - Math.min(8, lv);
    }
    // niveau 3+ : des voitures changent de voie au dernier moment (clignotant !) ; elles libèrent leur voie
    for (const o of obs) if (o.sw && dist > o.at - 32) o.x += (o.sw - o.x) * Math.min(1, dt * 5);
    obs = obs.filter((o) => yOf(o.at) < H + 100);
    for (const o of obs) {
      if (o.used || Math.abs(o.x - x) > 34 || Math.abs(yOf(o.at) - carY) > (o.k === 'car' ? 66 : 40)) continue;
      o.used = true;
      if (o.k === 'pad') { boost = 1.6; pop('Turbo !', '#3ccf6e'); }
      else if (o.k === 'nitro') { nitro = 2.5; pop('NITRO !', '#7fd6ff'); }
      else if (nitro > 0) pop('Pouf !');
      else if (o.k === 'oil') { skid = 0.7; lane = clamp(lane + (R() < 0.5 ? -1 : 1), 0, 2); v *= 0.8; pop('Ça glisse !', '#b388ff'); }
      else if (solo) { crashed = true; stun = 1; pop('CRASH !', '#e0245e'); }
      else if (stun <= 0) { stun = 0.9; pop('Bang !', '#e0245e'); }
    }
    pops.forEach((p) => { p.y -= 40 * dt; p.l -= dt * 1.3; }); pops = pops.filter((p) => p.l > 0);
    if (solo) vmax = vmax0 + Math.min(320, dist / 12); // ça accélère petit à petit
    if (dist >= LEN) done0 = true;
    share(done0);
    draw();
    if (done0 || (!solo && time > 150) || crashed) { if (crashed) draw(); done(); return false; }
  }));
  if (solo) { const m = Math.floor(dist); await finish(g, W, H, `${m} m`, 'Boum ! Tu as tenu jusque-là'); return m; }
  const sc = Math.round(time * 10) / 10;
  await finish(g, W, H, done0 ? `${sc.toFixed(1)} s` : 'Trop lent…', done0 ? 'Ligne d\'arrivée franchie !' : '');
  return done0 ? sc : 999;
}

// 3. PARCOURS D'OBSTACLES : on court avec Orange. Droite = sauter (double saut), gauche = glisser.
// Le parcours traverse des zones qui s'enchaînent et deviennent plus dures à chaque tour :
// 🌳 la prairie → 🏙️ les toits (étages, trous entre les immeubles, plateformes) → ⛏️ le souterrain (plafond bas,
// stalactites, lave, chauves-souris) → 🌊 la mer (on nage : droite = monter, gauche = plonger ; méduses, requins, algues).
// 3 vies, pièces, étoile d'invincibilité, bonus à chaque zone franchie.
export async function runner({ root, imgs, lv = 1, startAt = 0 }) {
  const { cv, g, W, H } = stage(root);
  const ground = H * 0.74, px = 86, ZLEN = 150;
  const ZONES = [['prairie', '🌳 La prairie'], ['toits', '🏙️ Les toits'], ['sous', '⛏️ Le souterrain'], ['mer', '🌊 La mer']];
  let y = 0, vy = 0, jumps = 0, slide = 0, speed = 250 + (lv - 1) * 26, dist = startAt, sc = 0, over = false;
  let obs = [], items = [], plats = [], spawn = 1.2, lives = 3, hurt = 0, star = 0, coins = 0, combo = 0, popups = [], t = 0, bonus = 0, lastZone = Math.floor(startAt / ZLEN) % 4, banner = 0;
  const zoneIdx = (d = dist) => Math.floor(d / ZLEN) % 4, lap = () => Math.floor(dist / (ZLEN * 4));
  const zone = () => ZONES[zoneIdx()][0];
  const CEIL = 150; // hauteur du plafond du souterrain
  const SURF = ground - 40; // la mer : on nage entre le fond (y = 0) et la surface
  const tree = (x, s) => { g.fillStyle = '#7a4a2a'; g.fillRect(x - 4 * s, ground - 40 * s, 8 * s, 40 * s); g.fillStyle = '#5fbf6a'; g.beginPath(); g.arc(x, ground - 50 * s, 22 * s, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); };
  const drawObs = (o) => {
    g.lineWidth = 3; g.strokeStyle = INK;
    if (o.k === 'crate') { roundRect(g, o.x - o.w / 2, ground - o.h, o.w, o.h, 4, '#d79a5b', INK); g.beginPath(); g.moveTo(o.x - o.w / 2, ground - o.h); g.lineTo(o.x + o.w / 2, ground); g.moveTo(o.x + o.w / 2, ground - o.h); g.lineTo(o.x - o.w / 2, ground); g.stroke(); }
    else if (o.k === 'spikes' || o.k === 'weed') { g.fillStyle = o.k === 'weed' ? '#3cb371' : '#b8c2cc'; g.beginPath(); const n = Math.round(o.w / 16); for (let i = 0; i < n; i++) { const x0 = o.x - o.w / 2 + i * 16; g.moveTo(x0, ground); g.lineTo(x0 + 8 + (o.k === 'weed' ? Math.sin(t * 3 + i) * 5 : 0), ground - o.h); g.lineTo(x0 + 16, ground); } g.closePath(); g.fill(); g.stroke(); }
    else if (o.k === 'pit' || o.k === 'lava' || o.k === 'gap') { g.fillStyle = o.k === 'lava' ? '#ff5a1f' : o.k === 'gap' ? '#8fb7d9' : '#3b2a35'; g.fillRect(o.x - o.w / 2, ground - 2, o.w, H - ground + 2); if (o.k === 'lava') { g.fillStyle = '#ffd54d'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(o.x - o.w / 3 + i * (o.w / 3), ground + 6 + Math.sin(t * 6 + i) * 3, 4, 0, 7); g.fill(); } } }
    else if (o.k === 'stal') { g.fillStyle = '#8a7a6a'; g.beginPath(); g.moveTo(o.x - o.w / 2, ground - CEIL); g.lineTo(o.x, ground - o.low); g.lineTo(o.x + o.w / 2, ground - CEIL); g.closePath(); g.fill(); g.stroke(); }
    else if (o.k === 'bird' || o.k === 'bat') {
      const by = ground - o.alt, f = Math.sin(t * 18) * 10;
      g.fillStyle = o.k === 'bat' ? '#4a3b5c' : '#ff6b6b'; g.beginPath(); g.ellipse(o.x, by, o.k === 'bat' ? 14 : 20, o.k === 'bat' ? 10 : 13, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = o.k === 'bat' ? '#6b5a80' : '#ffb3b3'; g.beginPath(); g.moveTo(o.x - 4, by - 4); g.lineTo(o.x + 10, by - 16 - f); g.lineTo(o.x + 14, by - 2); g.fill(); g.stroke();
      if (o.k === 'bat') { g.beginPath(); g.moveTo(o.x + 4, by - 4); g.lineTo(o.x - 12, by - 16 - f); g.lineTo(o.x - 14, by - 2); g.fill(); g.stroke(); }
      g.fillStyle = o.k === 'bat' ? '#ffd54d' : INK; g.beginPath(); g.arc(o.x - 7, by - 3, 2.5, 0, 7); g.fill();
    }
    else if (o.k === 'jelly') { const by = ground - o.alt - Math.sin(t * 2 + o.ph) * 40; g.fillStyle = '#ff9be0cc'; g.beginPath(); g.arc(o.x, by, 16, Math.PI, 0); g.lineTo(o.x + 16, by + 4); g.lineTo(o.x - 16, by + 4); g.closePath(); g.fill(); g.stroke(); g.beginPath(); for (let i = -1; i <= 1; i++) { g.moveTo(o.x + i * 8, by + 4); g.lineTo(o.x + i * 8 + Math.sin(t * 5 + i) * 4, by + 24); } g.stroke(); }
    else if (o.k === 'shark') { const by = ground - o.alt; g.fillStyle = '#8fa3b8'; g.beginPath(); g.ellipse(o.x, by, 34, 13, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(o.x, by - 12); g.lineTo(o.x + 10, by - 28); g.lineTo(o.x + 14, by - 11); g.fill(); g.stroke(); g.beginPath(); g.moveTo(o.x + 32, by); g.lineTo(o.x + 46, by - 12); g.lineTo(o.x + 46, by + 12); g.closePath(); g.fill(); g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(o.x - 20, by - 3, 2.5, 0, 7); g.fill(); }
  };
  const altOf = (o) => (o.k === 'jelly' ? o.alt + Math.sin(t * 2 + o.ph) * 40 : o.alt);
  const draw = () => {
    const z = zone();
    if (z === 'prairie') {
      const grad = g.createLinearGradient(0, 0, 0, ground); grad.addColorStop(0, '#bfe6ff'); grad.addColorStop(1, '#eaf7ff'); g.fillStyle = grad; g.fillRect(0, 0, W, H);
      g.fillStyle = '#ffd54d'; g.beginPath(); g.arc(W - 60, 90, 26, 0, 7); g.fill();
      g.fillStyle = '#a8dba0'; for (let i = -1; i < 4; i++) { const hx = i * 180 - ((sc * 0.25) % 180); g.beginPath(); g.ellipse(hx + 90, ground, 120, 70, 0, Math.PI, 0); g.fill(); }
      for (let i = -1; i < 5; i++) tree(i * 120 - ((sc * 0.5) % 120) + 60, 0.8);
      g.fillStyle = '#8fd070'; g.fillRect(0, ground, W, H - ground);
    } else if (z === 'toits') {
      g.fillStyle = '#ffcf9e'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#c9a0d0'; for (let i = -1; i < 7; i++) { const bx = i * 70 - ((sc * 0.25) % 70), bh = 120 + ((i * 53 + Math.floor(sc / 70) * 31) % 90 + 90) % 90; g.fillRect(bx, ground - bh, 56, bh); }
      g.fillStyle = '#7d8590'; g.fillRect(0, ground, W, H - ground);
      g.fillStyle = '#ffe9a8'; for (let i = -1; i < 6; i++) { const wx = i * 64 - ((sc) % 64); g.fillRect(wx + 10, ground + 18, 14, 16); g.fillRect(wx + 36, ground + 18, 14, 16); }
    } else if (z === 'sous') {
      g.fillStyle = '#2b2026'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#5a4637'; g.fillRect(0, 0, W, ground - CEIL); g.fillRect(0, ground, W, H - ground);
      g.fillStyle = '#ffb020'; for (let i = -1; i < 4; i++) { const tx = i * 140 - ((sc * 0.6) % 140) + 70; g.globalAlpha = 0.25; g.beginPath(); g.arc(tx, ground - CEIL + 30, 38, 0, 7); g.fill(); g.globalAlpha = 1; g.fillRect(tx - 2, ground - CEIL + 26, 4, 14); }
      g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, ground - CEIL); g.lineTo(W, ground - CEIL); g.stroke();
    } else {
      const grad = g.createLinearGradient(0, 0, 0, ground); grad.addColorStop(0, '#4fc3f7'); grad.addColorStop(1, '#0d47a1'); g.fillStyle = grad; g.fillRect(0, 0, W, H);
      g.fillStyle = '#bfe6ff'; g.fillRect(0, 0, W, ground - SURF - 2);
      g.fillStyle = '#ffffff55'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc((i * 61 - sc * 0.4) % W + W, (ground - (t * 60 + i * 47) % (SURF)), 4, 0, 7); g.fill(); }
      g.fillStyle = '#e8d29a'; g.fillRect(0, ground, W, H - ground);
    }
    g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, ground); g.lineTo(W, ground); g.stroke();
    plats.forEach((p) => roundRect(g, p.x - p.w / 2, ground - p.h, p.w, 14, 4, '#9aa3ad', INK));
    obs.forEach(drawObs);
    items.forEach((it) => {
      if (it.k === 'coin') { g.fillStyle = '#ffd54d'; g.beginPath(); g.ellipse(it.x, it.y, 10 * Math.abs(Math.cos(t * 4 + it.x / 50)) + 2, 10, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke(); }
      else if (it.k === 'heart') emoji(g, '❤️', it.x, it.y, 26);
      else emoji(g, '⭐', it.x, it.y, 30);
    });
    const swim = zone() === 'mer';
    if (imgs.pet?.naturalWidth) g.drawImage(imgs.pet, px - 74, ground - 44 - (swim ? y : y * 0.85 + Math.abs(Math.sin(t * 10)) * 6), 44, 44);
    if (!(hurt > 0 && Math.floor(t * 12) % 2)) {
      g.save(); if (star > 0) { g.shadowColor = '#ffd54d'; g.shadowBlur = 20; }
      if (swim) { g.translate(px, ground - 40 - y); g.rotate(-0.5 + clamp(vy / 900, -0.4, 0.4)); if (imgs.me?.naturalWidth) g.drawImage(imgs.me, -35, -43, 70, 86); }
      else if (imgs.me?.naturalWidth) slide > 0 ? g.drawImage(imgs.me, px - 40, ground - 46 - y, 80, 46) : g.drawImage(imgs.me, px - 35, ground - 86 - y, 70, 86);
      g.restore();
    }
    popups.forEach((p) => { g.save(); g.globalAlpha = Math.max(0, p.l); g.font = '800 18px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = p.c; g.fillText(p.t, p.x, p.y); g.restore(); });
    if (banner > 0) { g.save(); g.globalAlpha = Math.min(1, banner); roundRect(g, W / 2 - 120, 70, 240, 44, 14, '#fff', INK); g.fillStyle = INK; g.font = '900 19px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText(ZONES[zoneIdx()][1] + (lap() ? ` · tour ${lap() + 1}` : ''), W / 2, 98); g.restore(); }
    roundRect(g, 0, 0, W, 48, 0, '#ffffffd0');
    hud(g, W, `🏃 ${score()} pts`, '❤️'.repeat(lives) + '🤍'.repeat(Math.max(0, 3 - lives)));
    g.save(); g.font = '700 13px ui-rounded, system-ui, sans-serif'; g.fillStyle = '#ffffffd8'; g.textAlign = 'center';
    g.fillText(swim ? '◀ plonger' : '◀ glisser', W * 0.25, H - 16); g.fillText(swim ? 'monter ▶' : 'sauter ▶', W * 0.75, H - 16); g.restore();
  };
  const score = () => Math.floor(dist) + coins * 5 + bonus;
  const pop = (t0, x, y0, c = '#141014') => popups.push({ t: t0, x, y: y0, l: 1, c });
  await countdown(g, W, H, draw);
  onTap(cv, (tx) => {
    if (zone() === 'mer') { vy = tx < W / 2 ? -420 : 420; return; }
    if (tx < W / 2) { if (y === 0 || onPlat) slide = 0.65; else vy = -900; }
    else if (jumps < 2) { vy = jumps ? 560 : 640; jumps++; slide = 0; onPlat = null; }
  });
  let onPlat = null;
  const coinArc = (x, base) => { for (let i = 0; i < 4; i++) items.push({ k: 'coin', x: x + 70 + i * 28, y: ground - base - Math.sin((i / 3) * Math.PI) * 60 }); };
  await new Promise((done) => loop((dt) => {
    t += dt; speed += (6 + lv * 0.6) * dt; const prevD = dist; dist += (speed * dt) / 20; sc += speed * dt;
    banner = Math.max(0, banner - dt);
    if (zoneIdx() !== lastZone) { lastZone = zoneIdx(); bonus += 50; banner = 2.2; spawn = Math.max(spawn, 1.1); pop('+50 zone !', W / 2, 140, '#ff5c8a'); y = Math.min(y, 40); vy = 0; slide = 0; onPlat = null; }
    const z = zone(), hard = Math.min(1, dist / 900 + (lv - 1) * 0.06 + lap() * 0.25);
    // déplacements
    if (z === 'mer') { vy -= 500 * dt; vy *= 0.985; y = clamp(y + vy * dt, 0, SURF - 40); if (y === 0 || y === SURF - 40) vy = 0; jumps = 0; }
    else {
      const prevY = y; vy -= 1750 * dt; y = y + vy * dt;
      if (z === 'sous' && y + (slide > 0 ? 46 : 86) > CEIL) { y = CEIL - (slide > 0 ? 46 : 86); vy = Math.min(0, vy); }
      // atterrir sur une plateforme
      if (vy <= 0) for (const p of plats) if (Math.abs(p.x - px) < p.w / 2 + 10 && prevY >= p.h - 2 && y <= p.h) { y = p.h; vy = 0; jumps = 0; onPlat = p; }
      if (onPlat && (Math.abs(onPlat.x - px) > onPlat.w / 2 + 10)) onPlat = null; // on tombe du bord
      if (onPlat && y <= onPlat.h + 0.5 && vy <= 0) { y = onPlat.h; vy = 0; }
      if (y <= 0) { y = 0; vy = 0; jumps = 0; }
    }
    slide = Math.max(0, slide - dt); hurt = Math.max(0, hurt - dt); star = Math.max(0, star - dt);
    // apparition des obstacles selon la zone
    spawn -= dt;
    const nearEdge = (dist % ZLEN) > ZLEN - 8; // pas d'obstacle juste avant de changer de zone
    if (spawn <= 0 && !nearEdge) {
      const r = Math.random(), x = W + 60;
      if (z === 'prairie') {
        if (r < 0.32) obs.push({ k: 'crate', x, w: 40, h: Math.random() < hard ? 60 : 40 });
        else if (r < 0.52) obs.push({ k: 'spikes', x, w: Math.random() < hard ? 64 : 32, h: 26 });
        else if (r < 0.72) obs.push({ k: 'bird', x, alt: 70 + Math.random() * 10, w: 40 });
        else obs.push({ k: 'pit', x, w: 60 + hard * 40 });
        if (Math.random() < 0.55) coinArc(x, 60);
      } else if (z === 'toits') {
        // trou entre deux immeubles, souvent avec une plateforme en hauteur pour passer (et des pièces dessus)
        if (r < 0.45) { const w = 90 + hard * 60; obs.push({ k: 'gap', x: x + 40, w }); if (Math.random() < 0.7) { plats.push({ x: x + 40, w: 70, h: 95 + Math.random() * 30 }); items.push({ k: 'coin', x: x + 30, y: ground - 140 }, { k: 'coin', x: x + 55, y: ground - 140 }); } }
        else if (r < 0.7) { plats.push({ x, w: 110, h: 90 }, { x: x + 120, w: 90, h: 160 }); obs.push({ k: 'spikes', x: x + 60, w: 96, h: 26 }); items.push({ k: 'coin', x: x + 120, y: ground - 205 }, { k: 'coin', x: x + 145, y: ground - 205 }); }
        else if (r < 0.85) obs.push({ k: 'crate', x, w: 44, h: 70 + hard * 30 });
        else obs.push({ k: 'bird', x, alt: 80, w: 40 });
      } else if (z === 'sous') {
        if (r < 0.35) obs.push({ k: 'stal', x, w: 44, low: 52 });
        else if (r < 0.6) obs.push({ k: 'lava', x, w: 56 + hard * 40 });
        else if (r < 0.82) obs.push({ k: 'bat', x, alt: 70, w: 30 });
        else obs.push({ k: 'crate', x, w: 40, h: 40 });
        if (Math.random() < 0.4) for (let i = 0; i < 4; i++) items.push({ k: 'coin', x: x + 80 + i * 26, y: ground - 20 });
      } else {
        const a = 30 + Math.random() * (SURF - 110);
        if (r < 0.4) obs.push({ k: 'jelly', x, alt: a, w: 32, ph: Math.random() * 6 });
        else if (r < 0.65) obs.push({ k: 'shark', x: x + 40, alt: 30 + Math.random() * (SURF - 110), w: 70, fast: 120 + hard * 120 });
        else obs.push({ k: 'weed', x, w: 48, h: 50 + hard * 60 });
        if (Math.random() < 0.6) for (let i = 0; i < 4; i++) items.push({ k: 'coin', x: x + 80 + i * 26, y: ground - 40 - (a + 60) % (SURF - 80) });
      }
      if (Math.random() < 0.05) items.push({ k: 'star', x: x + 160, y: ground - 120 });
      if (lives < 3 && Math.random() < 0.03) items.push({ k: 'heart', x: x + 120, y: ground - 100 });
      spawn = Math.max(0.55, rand(0.95, 1.6) * clamp(320 / speed, 0.5, 1.15)) * (z === 'toits' ? 1.25 : 1);
    }
    for (const o of obs) o.x -= (speed + (o.fast || 0)) * dt;
    for (const it of items) it.x -= speed * dt;
    for (const p of plats) p.x -= speed * dt;
    obs = obs.filter((o) => o.x > -100); items = items.filter((i) => i.x > -40 && !i.got); plats = plats.filter((p) => p.x > -100);
    popups.forEach((p) => { p.y -= 40 * dt; p.l -= dt * 1.4; }); popups = popups.filter((p) => p.l > 0);
    // ramasser
    const swim = z === 'mer', ph = swim ? 50 : slide > 0 ? 46 : 86, bottom = swim ? ground - 15 - y : ground - y, top = bottom - ph;
    for (const it of items) if (Math.abs(it.x - px) < 26 && it.y > top - 10 && it.y < bottom + 10) {
      it.got = true;
      if (it.k === 'coin') { coins++; combo++; pop(combo >= 4 ? '+5 x4 !' : '+5', it.x, it.y - 10, '#c58a00'); }
      else if (it.k === 'heart') { lives = Math.min(3, lives + 1); pop('+1 vie', px, top - 10, '#e0245e'); }
      else { star = 4; pop('Invincible !', px, top - 10, '#ff5c8a'); }
    }
    // obstacles
    if (hurt <= 0) for (const o of obs) {
      if (o.hit || Math.abs(o.x - px) > o.w / 2 + 16) continue;
      const hb = (bottom - top), feet = ground - bottom; // hauteurs (au-dessus du sol) des pieds et de la tête
      let hit = false;
      if (o.k === 'pit' || o.k === 'lava' || o.k === 'gap') hit = !swim && y < 2 && !onPlat && Math.abs(o.x - px) < o.w / 2 - 10;
      else if (o.k === 'bird' || o.k === 'bat' || o.k === 'jelly' || o.k === 'shark') { const a = altOf(o), rr = o.k === 'shark' ? 12 : 14; hit = feet + hb > a - rr && feet < a + rr && Math.abs(o.x - px) < (o.k === 'shark' ? 40 : o.w / 2 + 10); }
      else if (o.k === 'stal') hit = feet + hb > o.low;
      else hit = feet < o.h - 6;
      if (!hit) continue;
      o.hit = true;
      if (star > 0) { pop('Boum !', o.x, ground - 80, '#ff5c8a'); o.x = -999; continue; }
      lives--; hurt = 1.3; combo = 0; pop('Aïe !', px, top - 10, '#e0245e');
      if (o.k === 'pit' || o.k === 'lava' || o.k === 'gap') { vy = 700; jumps = 1; }
      if (lives <= 0) over = true;
      break;
    }
    draw();
    if (over) { done(); return false; }
  }));
  await finish(g, W, H, `${score()} pts`, `${Math.floor(dist)} m · ${coins} pièces · ${lap() * 4 + zoneIdx()} zone${lap() * 4 + zoneIdx() > 1 ? 's' : ''} franchie${lap() * 4 + zoneIdx() > 1 ? 's' : ''}`);
  return score();
}

// 4. PENALTY : 5 tirs, glisse vers la cage. Le gardien plonge.
export async function penalty({ root, lv = 1 }) {
  const { cv, g, W, H } = stage(root);
  const goal = { x: W * 0.1, y: H * 0.2, w: W * 0.8, h: H * 0.22 };
  let shots = 0, goals = 0, ball = null, keeper = W / 2, kTarget = W / 2, msg = '';
  const draw = () => {
    g.fillStyle = '#8fd17a'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(goal.x, goal.y, goal.w, goal.h);
    g.lineWidth = 1; for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(goal.x + (goal.w * i) / 10, goal.y); g.lineTo(goal.x + (goal.w * i) / 10, goal.y + goal.h); g.stroke(); }
    emoji(g, '🧤', keeper, goal.y + goal.h - 34, 60);
    const b = ball || { x: W / 2, y: H - 110, r: 22 };
    emoji(g, '⚽', b.x, b.y, (b.r || 22) * 2);
    hud(g, W, `⚽ ${goals} / ${shots}`, `Tir ${Math.min(shots + 1, 5)} sur 5`);
    if (msg) bigText(g, W, H, msg);
  };
  await countdown(g, W, H, draw);
  onSwipe(cv, (dx, dy) => {
    if (ball || shots >= 5 || dy > -40) return;
    const tx = W / 2 + dx * 1.6, ty = H - 110 + dy * 1.4;
    ball = { x: W / 2, y: H - 110, sx: W / 2, sy: H - 110, tx, ty, k: 0, r: 22 };
    kTarget = Math.random() < Math.min(0.65, 0.4 + lv * 0.03) ? tx : rand(goal.x + 30, goal.x + goal.w - 30); // le gardien devine parfois
  });
  await new Promise((done) => loop((dt) => {
    keeper += (kTarget - keeper) * Math.min(1, dt * 4);
    if (ball && !ball.done) {
      ball.k = Math.min(1, ball.k + dt * 1.8);
      ball.x = ball.sx + (ball.tx - ball.sx) * ball.k; ball.y = ball.sy + (ball.ty - ball.sy) * ball.k; ball.r = 22 - 8 * ball.k;
      if (ball.k >= 1) {
        ball.done = true; shots++;
        const inGoal = ball.x > goal.x && ball.x < goal.x + goal.w && ball.y > goal.y && ball.y < goal.y + goal.h;
        const saved = Math.abs(ball.x - keeper) < 50;
        if (inGoal && !saved) { goals++; msg = 'BUT ! 🎉'; } else msg = saved && inGoal ? 'Arrêté !' : 'Raté…';
        setTimeout(() => { ball = null; msg = ''; kTarget = W / 2; }, 900);
      }
    }
    draw();
    if (shots >= 5 && !ball) { done(); return false; }
  }));
  await finish(g, W, H, `${goals} but${goals > 1 ? 's' : ''} sur 5`);
  return goals;
}

// 5. BOWLING : 3 lancers. Glisse vers le haut, l'angle compte.
export async function bowling({ root, lv = 1 }) {
  const { cv, g, W, H } = stage(root);
  const laneX = W * 0.2, laneW = W * 0.6;
  const pinsBase = () => { const p = []; const cx = W / 2, top = H * 0.16; [[0], [-1, 1], [-2, 0, 2], [-3, -1, 1, 3]].forEach((row, r) => row.forEach((c) => p.push({ x: cx + c * 16, y: top + (3 - r) * 26, up: true }))); return p; };
  let pins = pinsBase(), throws = 0, total = 0, ball = null, msg = '';
  const draw = () => {
    g.fillStyle = '#3b2a35'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#f2d1a0'; g.fillRect(laneX, 0, laneW, H);
    g.strokeStyle = '#d9b27a'; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(laneX + (laneW * i) / 8, 0); g.lineTo(laneX + (laneW * i) / 8, H); g.stroke(); }
    pins.forEach((p) => p.up ? emoji(g, '🎳', p.x, p.y, 26) : null);
    const b = ball || { x: W / 2, y: H - 80 };
    g.fillStyle = '#6aa9ff'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(b.x, b.y, 18, 0, 7); g.fill(); g.stroke();
    hud(g, W, `🎳 ${total}`, `Lancer ${Math.min(throws + 1, 3)} / 3`);
    if (msg) bigText(g, W, H, msg);
  };
  await countdown(g, W, H, draw);
  onSwipe(cv, (dx, dy) => { if (ball || throws >= 3 || dy > -40) return; ball = { x: W / 2, y: H - 80, vx: (dx / -dy) * 420, vy: -520 }; });
  await new Promise((done) => loop((dt) => {
    if (ball && !ball.done) {
      ball.vx += (ball.wind ??= rand(-1, 1) * (lv - 1) * 22) * dt; // du vent à partir du niveau 2
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.x < laneX + 18 || ball.x > laneX + laneW - 18) { ball.vx = 0; ball.x = clamp(ball.x, laneX + 18, laneX + laneW - 18); }
      pins.forEach((p) => { if (p.up && Math.hypot(p.x - ball.x, p.y - ball.y) < 30) p.up = false; });
      // Réaction en chaîne : une quille tombée peut faire tomber ses voisines
      pins.forEach((p) => { if (!p.up && !p.chain) { p.chain = true; pins.forEach((q) => { if (q.up && Math.hypot(q.x - p.x, q.y - p.y) < 34 && Math.random() < 0.55) q.up = false; }); } });
      if (ball.y < -30) {
        ball.done = true; throws++;
        const down = pins.filter((p) => !p.up).length; total += down;
        msg = down === 10 ? 'STRIKE ! 🎉' : `${down} quille${down > 1 ? 's' : ''}`;
        setTimeout(() => { pins = pinsBase(); ball = null; msg = ''; }, 1000);
      }
    }
    draw();
    if (throws >= 3 && !ball) { done(); return false; }
  }));
  await finish(g, W, H, `${total} quilles`);
  return total;
}

// 6. FLÉCHETTES : le viseur bouge tout seul, tape pour lancer. 5 fléchettes.
const DART_NUM = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const dartBoard = painter('dartboard', (g, cx, cy, R) => {
  g.fillStyle = '#141014'; g.beginPath(); g.arc(cx, cy, R * 1.12, 0, 7); g.fill();
  for (let i = 0; i < 20; i++) {
    const a0 = ((i * 18 - 99) * Math.PI) / 180, a1 = a0 + (18 * Math.PI) / 180;
    const ring = (r0, r1, c) => { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, R * r1, a0, a1); g.arc(cx, cy, R * r0, a1, a0, true); g.closePath(); g.fill(); };
    const light = i % 2 === 0;
    ring(0.11, 0.52, light ? '#fff1d6' : '#2b2b2b'); ring(0.52, 0.6, light ? '#e0245e' : '#2fae5f');
    ring(0.6, 0.9, light ? '#fff1d6' : '#2b2b2b'); ring(0.9, 1, light ? '#e0245e' : '#2fae5f');
    const am = (a0 + a1) / 2; g.fillStyle = '#fff'; g.font = '800 13px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(DART_NUM[i], cx + Math.cos(am) * R * 1.06, cy + Math.sin(am) * R * 1.06);
  }
  g.fillStyle = '#2fae5f'; g.beginPath(); g.arc(cx, cy, R * 0.11, 0, 7); g.fill();
  g.fillStyle = '#e0245e'; g.beginPath(); g.arc(cx, cy, R * 0.05, 0, 7); g.fill();
});
export async function darts({ root, lv = 1 }) {
  // 3 manches de 3 fléchettes. Vraie cible : secteurs 1 à 20, anneau double (x2), triple (x3), centre 25/50.
  // Le viseur tremble : garde le doigt appuyé pour le calmer, relâche pour lancer (trop longtemps = ça retremble !).
  // Manche 2 : du vent. Manche 3 : la cible bouge. Un ballon passe parfois : touche-le pour +30.
  const { cv, g, W, H } = stage(root);
  const NUM = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  const R = Math.min(W * 0.4, H * 0.28); let cx = W / 2; const cy = H * 0.44;
  let t = 0, round = 0, inRound = 0, total = 0, rounds = [0, 0, 0], darts = [], hold = 0, holding = false;
  let aim = { x: cx, y: cy }, wind = 0, balloon = null, pops = [], flying = null, over = false;
  const scoreAt = (x, y) => {
    if (balloon && Math.hypot(x - balloon.x, y - balloon.y) < 22) { balloon = null; return { pts: 30, label: 'Ballon ! +30' }; }
    const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) / R;
    if (d < 0.05) return { pts: 50, label: 'Dans le mille ! 50' };
    if (d < 0.11) return { pts: 25, label: '25' };
    if (d > 1) return { pts: 0, label: 'Raté…' };
    const ang = (Math.atan2(dx, -dy) * 180 / Math.PI + 360 + 9) % 360, n = NUM[Math.floor(ang / 18)];
    if (d > 0.9) return { pts: n * 2, label: `Double ${n} ! ${n * 2}` };
    if (d > 0.52 && d < 0.6) return { pts: n * 3, label: `Triple ${n} ! ${n * 3}` };
    return { pts: n, label: String(n) };
  };
  const board = () => dartBoard(g, cx, cy, R);
  const dart = (x, y, s = 1) => { g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(10, 18); g.stroke(); g.fillStyle = '#ff7aa2'; g.beginPath(); g.moveTo(10, 18); g.lineTo(4, 30); g.lineTo(18, 26); g.closePath(); g.fill(); g.stroke(); g.restore(); };
  const draw = () => {
    g.fillStyle = '#3a5a4c'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#6b4a35'; g.fillRect(0, H * 0.82, W, H * 0.18);
    board();
    darts.forEach((d) => dart(d.x, d.y));
    if (balloon) { g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(balloon.x, balloon.y + 18); g.lineTo(balloon.x, balloon.y + 40); g.stroke(); g.fillStyle = '#ffd54d'; g.beginPath(); g.ellipse(balloon.x, balloon.y, 16, 20, 0, 0, 7); g.fill(); g.lineWidth = 3; g.stroke(); }
    if (flying) dart(flying.x, flying.y, 1 + (1 - flying.p) * 1.5);
    if (wind) { g.fillStyle = '#ffffffd0'; g.font = '800 14px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(`Vent ${wind > 0 ? '→'.repeat(Math.ceil(Math.abs(wind) / 15)) : '←'.repeat(Math.ceil(Math.abs(wind) / 15))}`, W / 2, H * 0.78); }
    // viseur : plus il tremble, plus il est grand
    const wob = wobble();
    g.strokeStyle = holding ? '#7fffb0' : '#ffd54d'; g.lineWidth = 3; g.beginPath(); g.arc(aim.x, aim.y, 10 + wob * 0.25, 0, 7); g.moveTo(aim.x - 22, aim.y); g.lineTo(aim.x + 22, aim.y); g.moveTo(aim.x, aim.y - 22); g.lineTo(aim.x, aim.y + 22); g.stroke();
    if (holding) { g.fillStyle = hold > 1.6 ? '#e0245e' : '#7fffb0'; g.fillRect(W / 2 - 60, H * 0.86, 120 * Math.min(1, hold / 2.2), 8); }
    pops.forEach((p) => { g.save(); g.globalAlpha = Math.max(0, p.l); g.font = '900 22px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = INK; g.fillStyle = '#ffd54d'; g.strokeText(p.t, p.x, p.y); g.fillText(p.t, p.x, p.y); g.restore(); });
    roundRect(g, 0, 0, W, 48, 0, '#ffffffd8');
    hud(g, W, `🎯 ${total} pts`, `Manche ${Math.min(3, round + 1)}/3 · ${'●'.repeat(3 - inRound)}${'○'.repeat(inRound)}`);
    g.save(); g.fillStyle = '#ffffffd0'; g.font = '700 13px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('Appuie pour calmer le viseur, relâche pour lancer', W / 2, H - 18); g.restore();
  };
  // tremblement : grand au départ, il se calme quand on appuie, puis revient si on appuie trop longtemps
  const wobble = () => { const base = R * (0.55 + (lv - 1) * 0.04); if (!holding) return base; const k = hold < 1.2 ? 1 - hold / 1.5 : 0.2 + (hold - 1.2) * 0.9; return base * clamp(k, 0.12, 1.3); };
  await countdown(g, W, H, draw);
  const throwIt = () => {
    holding = false; if (flying || over) return;
    const land = { x: aim.x + wind * 0.9 + rand(-4, 4), y: aim.y + rand(-4, 4) };
    flying = { x: W / 2, y: H * 0.9, tx: land.x, ty: land.y, p: 0 };
  };
  cv.addEventListener('pointerdown', () => { if (!flying && !over) { holding = true; hold = 0; } });
  cv.addEventListener('pointerup', throwIt); cv.addEventListener('pointercancel', throwIt);
  await new Promise((done) => loop((dt) => {
    t += dt * (1 + round * 0.25 + (lv - 1) * 0.08);
    if (holding) hold += dt;
    const wob = wobble();
    aim = { x: cx + Math.sin(t * 2.1) * wob + Math.sin(t * 5.3) * wob * 0.25, y: cy + Math.sin(t * 2.9 + 1) * wob + Math.cos(t * 4.7) * wob * 0.2 };
    if (round === 2) cx = W / 2 + Math.sin(t * 0.9) * W * (0.08 + lv * 0.006);
    if (!balloon && Math.random() < dt * 0.15) balloon = { x: -20, y: rand(cy - R, cy + R * 0.6), v: rand(50, 90) };
    if (balloon) { balloon.x += balloon.v * dt; if (balloon.x > W + 30) balloon = null; }
    pops.forEach((p) => { p.y -= 30 * dt; p.l -= dt * 0.9; }); pops = pops.filter((p) => p.l > 0);
    if (flying) {
      flying.p = Math.min(1, flying.p + dt * 3.2);
      flying.x = W / 2 + (flying.tx - W / 2) * flying.p; flying.y = H * 0.9 + (flying.ty - H * 0.9) * flying.p - Math.sin(flying.p * Math.PI) * 60;
      if (flying.p >= 1) {
        const s = scoreAt(flying.tx, flying.ty); total += s.pts; rounds[round] += s.pts;
        darts.push({ x: flying.tx, y: flying.ty }); pops.push({ t: s.label, x: flying.tx, y: flying.ty - 30, l: 1.3 });
        flying = null; inRound++;
        if (inRound >= 3) {
          round++; inRound = 0;
          if (round >= 3) over = true;
          else { setTimeout(() => (darts = []), 700); wind = round === 1 ? rand(18, 40) * (Math.random() < 0.5 ? -1 : 1) : rand(-20, 20); pops.push({ t: `Manche ${round + 1}${round === 1 ? ' : du vent !' : ' : la cible bouge !'}`, x: W / 2, y: H * 0.72, l: 1.6 }); }
        }
      }
    }
    draw();
    if (over && !pops.length) { done(); return false; }
  }));
  await finish(g, W, H, `${total} points`, `Manches : ${rounds.join(' · ')}`);
  return total;
}

// 7. PÊCHE AVEC ORANGE : glisse Orange pour attraper les poissons, évite les chaussettes. 30 s, 3 vies.
export async function fishing({ root, imgs, lv = 1 }) {
  const { cv, g, W, H } = stage(root);
  let x = W / 2, items = [], t = 30, score = 0, lives = 3, spawn = 0;
  const py = H - 80;
  const draw = () => {
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, '#bfe6ff'); grd.addColorStop(1, '#e9f7ff'); g.fillStyle = grd; g.fillRect(0, 0, W, H);
    items.forEach((it) => emoji(g, it.e, it.x, it.y, 38));
    if (imgs.pet.naturalWidth) g.drawImage(imgs.pet, x - 45, py - 60, 90, 90);
    hud(g, W, `🐟 ${score}   ${'❤️'.repeat(lives)}`, `⏱ ${Math.ceil(t)} s`);
  };
  await countdown(g, W, H, draw);
  onDrag(cv, { down: (tx) => (x = tx), move: (tx) => (x = clamp(tx, 30, W - 30)) });
  await new Promise((done) => loop((dt) => {
    t -= dt; spawn -= dt;
    if (spawn <= 0) { const bad = Math.random() < 0.25 + (30 - t) / 120 + (lv - 1) * 0.02; items.push({ x: rand(30, W - 30), y: -30, v: rand(160, 260) + (30 - t) * 6 + (lv - 1) * 22, bad, e: bad ? '🧦' : Math.random() < 0.15 ? '🐠' : '🐟' }); spawn = rand(0.35, 0.7); }
    items.forEach((it) => (it.y += it.v * dt));
    items = items.filter((it) => {
      if (Math.abs(it.y - (py - 20)) < 30 && Math.abs(it.x - x) < 45) { if (it.bad) lives--; else score += it.e === '🐠' ? 3 : 1; return false; }
      return it.y < H + 30;
    });
    draw();
    if (t <= 0 || lives <= 0) { done(); return false; }
  }));
  await finish(g, W, H, `${score} poisson${score > 1 ? 's' : ''}`, lives <= 0 ? 'Trop de chaussettes !' : 'Orange a bien mangé');
  return score;
}

// 8. TAPE-CŒURS : 30 s. Les cœurs sortent des petits nuages. Enchaîne pour le combo (x2, x3…),
// le gros cœur doré se tape 3 fois, les cœurs brisés et les bombes cassent le combo,
// l'horloge donne +3 s, Orange donne +5. Combo de 12 = « Fièvre d'amour » : tout devient cœur, points doublés.
export async function whack({ root, imgs, lv = 1 }) {
  const { cv, g, W, H } = stage(root);
  const holes = []; const cols = 3, rows = 4, cw = W / cols, top = H * 0.16, ch = (H * 0.76) / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) holes.push({ x: cw * c + cw / 2, y: top + ch * r + ch * 0.6, item: null, ttl: 0, up: 0, hp: 0 });
  let t = 30, T = 0, score = 0, spawn = 0, pops = [], combo = 0, fever = 0, shake = 0;
  const heart = (x, y, s, c) => {
    g.save(); g.translate(x, y); g.scale(s / 40, s / 40); g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(-26, -4, -16, -26, 0, -12); g.bezierCurveTo(16, -26, 26, -4, 0, 14); g.fill(); g.stroke();
    g.fillStyle = '#ffffff90'; g.beginPath(); g.ellipse(-8, -10, 4, 6, -0.5, 0, 7); g.fill(); g.restore();
  };
  const drawItem = (h) => {
    const k = Math.min(1, h.up / 0.12), y = h.y - 30 * k;
    g.save(); g.beginPath(); g.rect(h.x - 50, h.y - 90, 100, 90); g.clip();
    const it = h.item;
    if (it === 'heart') heart(h.x, y, 54, '#ff7aa2');
    else if (it === 'gold') { heart(h.x, y, 64 + (3 - h.hp) * 6, '#ffd54d'); g.fillStyle = INK; g.font = '900 14px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText('x' + h.hp, h.x, y + 2); }
    else if (it === 'broken') { heart(h.x, y, 54, '#8a7a85'); g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(h.x, y - 12); g.lineTo(h.x - 6, y - 2); g.lineTo(h.x + 4, y + 4); g.lineTo(h.x, y + 12); g.stroke(); }
    else if (it === 'bomb') { g.fillStyle = '#2b2b2b'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(h.x, y + 4, 20, 0, 7); g.fill(); g.stroke(); g.strokeStyle = '#c98a4b'; g.beginPath(); g.moveTo(h.x + 10, y - 12); g.quadraticCurveTo(h.x + 20, y - 26, h.x + 26, y - 20); g.stroke(); if (Math.floor(T * 10) % 2) { g.fillStyle = '#ffd54d'; g.beginPath(); g.arc(h.x + 27, y - 21, 5, 0, 7); g.fill(); } }
    else if (it === 'clock') { g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(h.x, y, 20, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(h.x, y); g.lineTo(h.x, y - 12); g.moveTo(h.x, y); g.lineTo(h.x + 9, y); g.stroke(); g.fillStyle = '#2a8bd6'; g.font = '900 12px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText('+3s', h.x, y + 32); }
    else if (it === 'orange' && imgs?.pet?.naturalWidth) g.drawImage(imgs.pet, h.x - 30, y - 34, 60, 60);
    g.restore();
  };
  const draw = () => {
    const sx = shake > 0 ? rand(-6, 6) : 0;
    g.save(); g.translate(sx, 0);
    const grd = g.createLinearGradient(0, 0, 0, H); grd.addColorStop(0, fever > 0 ? '#ff9ec4' : '#bfe6ff'); grd.addColorStop(1, fever > 0 ? '#ffd1e6' : '#ffe1ea');
    g.fillStyle = grd; g.fillRect(-10, 0, W + 20, H);
    holes.forEach((h) => {
      if (h.item) drawItem(h);
      // le petit nuage devant
      g.fillStyle = '#ffffff'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath();
      g.arc(h.x - 26, h.y + 6, 18, Math.PI, 0); g.arc(h.x, h.y - 2, 24, Math.PI, 0); g.arc(h.x + 26, h.y + 6, 18, Math.PI, 0); g.lineTo(h.x + 44, h.y + 18); g.lineTo(h.x - 44, h.y + 18); g.closePath(); g.fill(); g.stroke();
    });
    pops.forEach((p) => { g.save(); g.globalAlpha = Math.max(0, p.life * 1.6); g.fillStyle = p.c; g.font = '900 22px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText(p.t, p.x, p.y); g.restore(); });
    g.restore();
    roundRect(g, 0, 0, W, 48, 0, '#ffffffd8');
    hud(g, W, `💗 ${score}${combo >= 3 ? `  combo x${mult()}` : ''}`, `⏱ ${Math.ceil(t)} s`);
    if (fever > 0) { g.save(); g.font = '900 20px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillStyle = '#e0245e'; g.fillText(`Fièvre d'amour ! ${Math.ceil(fever)}`, W / 2, 72); g.restore(); }
    else { g.fillStyle = '#ffffff90'; g.fillRect(16, 56, W - 32, 8); g.fillStyle = '#ff5c8a'; g.fillRect(16, 56, (W - 32) * Math.min(1, combo / 12), 8); }
  };
  const mult = () => (fever > 0 ? 2 : 1) * (1 + Math.floor(combo / 4));
  const pop = (x, y, txt, c) => pops.push({ x, y, t: txt, c, life: 0.7 });
  await countdown(g, W, H, draw);
  onTap(cv, (tx, ty) => {
    const h = holes.find((h) => h.item && h.up > 0.05 && Math.abs(h.x - tx) < 50 && ty > h.y - 80 && ty < h.y + 20);
    if (!h) { combo = Math.max(0, combo - 1); return; }
    const it = h.item;
    if (it === 'heart') { combo++; const p = mult(); score += p; pop(h.x, h.y - 60, '+' + p, '#e0245e'); h.item = null; }
    else if (it === 'gold') { h.hp--; if (h.hp <= 0) { combo += 2; const p = 5 * mult(); score += p; pop(h.x, h.y - 60, '+' + p, '#c58a00'); h.item = null; } else pop(h.x, h.y - 60, 'encore !', '#c58a00'); }
    else if (it === 'clock') { t += 3; pop(h.x, h.y - 60, '+3 s', '#2a8bd6'); h.item = null; }
    else if (it === 'orange') { combo++; score += 5; pop(h.x, h.y - 60, 'Miaou ! +5', '#ff8a3d'); h.item = null; }
    else { combo = 0; fever = 0; score = Math.max(0, score - (it === 'bomb' ? 3 : 2)); shake = 0.3; pop(h.x, h.y - 60, it === 'bomb' ? 'BOUM -3' : '-2', '#141014'); h.item = null; }
    if (combo >= 12 && fever <= 0) { fever = 5; combo = 4; }
  });
  await new Promise((done) => loop((dt) => {
    t -= dt; T += dt; spawn -= dt; fever = Math.max(0, fever - dt); shake = Math.max(0, shake - dt);
    const el = 30 - t;
    holes.forEach((h) => { if (h.item) { h.up += dt; if ((h.ttl -= dt) <= 0) { if (h.item === 'heart' || h.item === 'gold') combo = Math.max(0, combo - 2); h.item = null; } } });
    pops.forEach((p) => { p.life -= dt; p.y -= 50 * dt; }); pops = pops.filter((p) => p.life > 0);
    if (spawn <= 0) {
      const free = holes.filter((h) => !h.item);
      const n = el > 15 ? 2 : 1;
      for (let i = 0; i < n && free.length; i++) {
        const h = free.splice(Math.floor(rand(0, free.length)), 1)[0];
        const r = Math.random(), bad = 0.18 + (lv - 1) * 0.02 + el / 200;
        h.item = fever > 0 ? 'heart' : r < bad * 0.6 ? 'broken' : r < bad ? 'bomb' : r < bad + 0.08 ? 'gold' : r < bad + 0.12 ? 'clock' : r < bad + 0.16 ? 'orange' : 'heart';
        if (h.item === 'clock' && Math.random() < 0.5) h.item = 'heart';
        h.hp = 3; h.up = 0;
        h.ttl = clamp(1.25 - el * 0.022 - (lv - 1) * 0.05, 0.5, 1.25) + (h.item === 'gold' ? 0.6 : 0);
      }
      spawn = clamp(0.75 - el * 0.015 - (lv - 1) * 0.02, 0.3, 0.75) * (fever > 0 ? 0.5 : 1);
    }
    draw();
    if (t <= 0) { done(); return false; }
  }));
  await finish(g, W, H, `${score} cœurs`, 'Bravo !');
  return score;
}

// 7. TOUR DE GÂTEAU : tape pour poser l'étage. Ce qui dépasse tombe.
// Pose PARFAITE (presque pile) = l'étage reprend un peu de largeur + série. Tous les 5 étages : un étage-cadeau (bougie).
// Plus haut, le vent fait trembler l'étage et la vitesse change en cours de route. Un faux mouvement et c'est fini.
export async function stack({ root, lv = 1 }) {
  const { cv, g, W, H } = stage(root);
  const lh = 28, FL = [['#ffb3c8', 'fraise'], ['#fff1c4', 'vanille'], ['#8b5a3c', 'chocolat'], ['#c9b8ff', 'myrtille'], ['#b8f0e0', 'menthe']];
  const BW = 190 - Math.min(60, Math.max(0, lv - 2) * 5), PERF = Math.max(3, 5 - Math.max(0, lv - 4) * 0.25);
  let layers = [{ x: W / 2 - BW / 2, w: BW }], cur = null, speed = 150 + Math.min(16, lv - 1) * 18, over = false, cam = 0, fall = [], perfect = 0, pts = 0, pop = null, tapLock = false;
  const baseY = H - 70, yOf = (i) => baseY - i * lh + cam;
  const spawn = () => { const w = layers.at(-1).w, left = Math.random() < 0.5; cur = { x: left ? -w * 0.5 : W - w * 0.5, w, dir: left ? 1 : -1, t: 0 }; };
  spawn();
  const draw = () => {
    g.fillStyle = '#fff6f8'; g.fillRect(0, 0, W, H);
    const n = layers.length - 1;
    g.fillStyle = '#ffe7ef'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc((i * 83 + cam * 0.3) % W, 90 + ((i * 47) % 200) + cam * 0.2, 18, 0, 7); g.fill(); }
    roundRect(g, W / 2 - 125, yOf(0) + lh, 250, 14, 7, '#e0d4da', INK);
    layers.forEach((l, i) => {
      const y = yOf(i); if (y > H + 40 || y < -40) return;
      const [c] = FL[i % FL.length];
      roundRect(g, l.x, y, l.w, lh, 6, i && i % 5 === 0 ? '#ffd54d' : c, INK);
      g.fillStyle = '#ffffffaa'; g.fillRect(l.x + 6, y + 6, Math.max(0, l.w - 12), 4); // glaçage
      if (i && i % 5 === 0) { g.fillStyle = '#ff7aa2'; g.fillRect(l.x + l.w / 2 - 3, y - 16, 6, 16); g.fillStyle = '#ffb020'; g.beginPath(); g.ellipse(l.x + l.w / 2, y - 21, 4, 7, 0, 0, 7); g.fill(); }
    });
    const hide = lv >= 7 && layers.length % 6 === 0 && cur && Math.floor(cur.t * 2.2) % 2 === 1;
    if (!over && cur && hide) emoji(g, '🐾', cur.x + cur.w / 2, yOf(layers.length) + lh / 2, 34);
    if (!over && cur && !hide) { const wob = n >= 10 ? Math.sin(performance.now() / 90) * Math.min(4, (n - 9) * 0.6) : 0; roundRect(g, cur.x + wob, yOf(layers.length), cur.w, lh, 6, (layers.length) % 5 === 0 ? '#ffd54d' : FL[layers.length % FL.length][0], INK); }
    fall.forEach((f) => roundRect(g, f.x, f.y, f.w, lh, 6, '#ddd', INK));
    if (n > 0) emoji(g, '🍒', layers.at(-1).x + layers.at(-1).w / 2, yOf(n) - 12, 24);
    if (pop && pop.t > 0) { g.globalAlpha = Math.min(1, pop.t * 2); g.fillStyle = '#ff4f8b'; g.font = '900 24px system-ui'; g.textAlign = 'center'; g.fillText(pop.s, W / 2, 110 - (1 - pop.t) * 20); g.globalAlpha = 1; }
    hud(g, W, `🎂 ${n} étages · ${pts} pts`, perfect >= 2 ? `✨ série ${perfect}` : 'Tape pour poser');
  };
  await countdown(g, W, H, draw);
  onTap(cv, () => {
    if (over || tapLock || !cur) return;
    tapLock = true; setTimeout(() => (tapLock = false), 120);
    const prev = layers.at(-1), n = layers.length;
    const wob = n - 1 >= 10 ? Math.sin(performance.now() / 90) * Math.min(4, (n - 10) * 0.6) : 0, cx = cur.x + wob;
    if (Math.abs(cx - prev.x) <= PERF) {
      // pose parfaite : pile au-dessus, et l'étage regagne un peu de largeur
      perfect++; const w = Math.min(BW, prev.w + (perfect >= 3 ? 10 : 4));
      layers.push({ x: prev.x - (w - prev.w) / 2, w }); pts += 3 + Math.min(5, perfect); pop = { s: perfect >= 3 ? `Parfait ×${perfect} ✨` : 'Parfait !', t: 1 };
      navigator.vibrate?.(20);
    } else {
      const l = Math.max(cx, prev.x), r = Math.min(cx + cur.w, prev.x + prev.w);
      if (r - l <= 4) { over = true; fall.push({ x: cx, w: cur.w, y: yOf(n) }); return; }
      if (cx < prev.x) fall.push({ x: cx, w: prev.x - cx, y: yOf(n) }); else fall.push({ x: prev.x + prev.w, w: cx + cur.w - prev.x - prev.w, y: yOf(n) });
      layers.push({ x: l, w: r - l }); perfect = 0; pts += 1;
    }
    if (layers.length % 5 === 1 && layers.length > 1) { pts += 5; pop = { s: 'Étage cadeau ! +5 🕯️', t: 1.2 }; }
    speed += 10 + (layers.length > 12 ? 4 : 0);
    spawn();
  });
  await new Promise((done) => loop((dt) => {
    if (pop) pop.t -= dt;
    if (!over && cur) {
      cur.t += dt;
      // plus haut : la vitesse change en cours de route
      const v = layers.length > Math.max(2, 8 - Math.max(0, lv - 3)) ? speed * (1 + Math.min(0.5, 0.3 + lv * 0.01) * Math.sin(cur.t * 3.1)) : speed;
      cur.x += cur.dir * v * dt; if (cur.dir < 0 && cur.x < -cur.w * 0.6) cur.dir = 1; if (cur.dir > 0 && cur.x + cur.w > W + cur.w * 0.6) cur.dir = -1;
    }
    fall.forEach((f) => (f.y += 520 * dt)); fall = fall.filter((f) => f.y < H + 40);
    const target = Math.max(0, (layers.length - 9) * lh); cam += (target - cam) * Math.min(1, dt * 4);
    draw();
    if (over && !fall.length) { done(); return false; }
  }));
  const n = layers.length - 1;
  await finish(g, W, H, `${pts} points`, `${n} étage${n > 1 ? 's' : ''}`);
  return pts;
}

// 10. BALLON D'ORANGE : tape pour monter, passe entre les nuages d'orage.
export async function balloon({ root, imgs, lv = 1 }) {
  // Orange monte dans sa montgolfière : on la guide avec le doigt (gauche/droite).
  // Nuages d'orage, oiseaux, coups de vent ; on attrape cœurs, poissons et bouclier. 3 vies.
  const { cv, g, W, H } = stage(root);
  const by = H * 0.68;
  let x = W / 2, tx = W / 2, alt = 0, speed = 120 + (lv - 1) * 12, t = 0, over = false, lives = 3, hurt = 0, shield = 0, pts = 0, wind = 0, windT = 4;
  let things = [], spawn = 0.8, pops = [], flash = 0;
  const balloonAt = (cx, cy) => {
    g.lineWidth = 3; g.strokeStyle = INK;
    g.beginPath(); g.moveTo(cx - 22, cy + 6); g.lineTo(cx - 12, cy + 44); g.moveTo(cx + 22, cy + 6); g.lineTo(cx + 12, cy + 44); g.stroke();
    const grd = g.createLinearGradient(cx - 40, 0, cx + 40, 0); grd.addColorStop(0, '#ff7aa2'); grd.addColorStop(0.5, '#ffd54d'); grd.addColorStop(1, '#ff7aa2');
    g.fillStyle = grd; g.beginPath(); g.ellipse(cx, cy - 30, 40, 46, 0, 0, 7); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(cx, cy - 76); g.lineTo(cx, cy + 14); g.stroke();
    if (imgs.pet?.naturalWidth) g.drawImage(imgs.pet, cx - 26, cy + 2, 52, 52);
    roundRect(g, cx - 18, cy + 42, 36, 22, 5, '#c98a4b', INK);
    if (shield > 0) { g.save(); g.globalAlpha = 0.35 + 0.15 * Math.sin(t * 10); g.fillStyle = '#7fd6ff'; g.beginPath(); g.arc(cx, cy, 72, 0, 7); g.fill(); g.restore(); }
  };
  const cloud = (cx, cy, w, storm) => {
    g.fillStyle = storm ? '#6c7080' : '#ffffff'; g.strokeStyle = INK; g.lineWidth = 3;
    g.beginPath(); g.arc(cx - w * 0.3, cy, w * 0.28, 0, 7); g.arc(cx + w * 0.05, cy - w * 0.12, w * 0.34, 0, 7); g.arc(cx + w * 0.35, cy, w * 0.26, 0, 7); g.fill();
    if (storm && Math.sin(t * 7 + cx) > 0.6) { g.strokeStyle = '#ffd54d'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, cy + 10); g.lineTo(cx - 10, cy + 34); g.lineTo(cx + 6, cy + 34); g.lineTo(cx - 6, cy + 60); g.stroke(); }
  };
  const draw = () => {
    const k = Math.min(1, alt / 900), grd = g.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, k < 0.5 ? '#9fd4ff' : k < 0.85 ? '#7b6fd6' : '#1d1b45'); grd.addColorStop(1, k < 0.5 ? '#e6f6ff' : k < 0.85 ? '#ffc2a8' : '#3a2f78');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    if (k > 0.6) { g.fillStyle = '#fff'; for (let i = 0; i < 24; i++) g.fillRect((i * 83) % W, ((i * 137) + alt * 0.4) % H, 2, 2); }
    // nuages décoratifs lointains
    for (let i = 0; i < 4; i++) { g.save(); g.globalAlpha = 0.35; cloud(((i * 131) % W), ((i * 211 + alt * 0.5) % (H + 120)) - 60, 70, false); g.restore(); }
    if (alt < 60) { g.fillStyle = '#8fd070'; g.fillRect(0, by + 70 + alt * 4, W, H); }
    if (wind) { g.save(); g.globalAlpha = 0.5; g.strokeStyle = '#fff'; g.lineWidth = 3; for (let i = 0; i < 6; i++) { const yy = (i * 120 + t * 60) % H, xx = ((t * 260 * Math.sign(wind) + i * 90) % W + W) % W; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + 40 * Math.sign(wind), yy); g.stroke(); } g.restore(); }
    things.forEach((o) => {
      if (o.k === 'storm') cloud(o.x, o.y, o.w, true);
      else if (o.k === 'bird') { g.fillStyle = '#ff6b6b'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.ellipse(o.x, o.y, 18, 12, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffb3b3'; g.beginPath(); g.moveTo(o.x, o.y - 4); g.lineTo(o.x - 6 * Math.sign(o.vx), o.y - 18 - Math.sin(t * 18) * 8); g.lineTo(o.x + 8, o.y); g.fill(); g.stroke(); }
      else if (o.k === 'heart') emoji(g, '💖', o.x, o.y, 30);
      else if (o.k === 'fish') emoji(g, '🐟', o.x, o.y, 30);
      else if (o.k === 'shield') emoji(g, '🛡️', o.x, o.y, 32);
    });
    if (!(hurt > 0 && Math.floor(t * 12) % 2)) balloonAt(x, by);
    pops.forEach((p) => { g.save(); g.globalAlpha = Math.max(0, p.l); g.font = '800 18px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = p.c; g.fillText(p.t, p.x, p.y); g.restore(); });
    if (flash > 0) { g.save(); g.globalAlpha = flash; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.restore(); }
    roundRect(g, 0, 0, W, 48, 0, '#ffffffd0');
    hud(g, W, `🎈 ${score()} pts`, '❤️'.repeat(lives) + '🤍'.repeat(3 - lives));
    if (alt < 30) { g.save(); g.font = '700 14px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = INK; g.fillText('Glisse ton doigt pour guider Orange', W / 2, H - 20); g.restore(); }
  };
  const score = () => Math.floor(alt / 4) + pts;
  const pop = (txt, px, py, c) => pops.push({ t: txt, x: px, y: py, l: 1, c });
  await countdown(g, W, H, draw);
  onDrag(cv, { down: (px) => (tx = px), move: (px) => (tx = px) });
  await new Promise((done) => loop((dt) => {
    t += dt; speed += (4 + lv * 0.4) * dt; alt += speed * dt / 6;
    hurt = Math.max(0, hurt - dt); shield = Math.max(0, shield - dt); flash = Math.max(0, flash - dt * 3);
    windT -= dt; if (windT <= 0) { wind = alt > 80 && Math.random() < 0.5 ? (Math.random() < 0.5 ? -1 : 1) * (60 + lv * 10) : 0; windT = rand(3, 6); }
    tx = clamp(tx + wind * dt, 40, W - 40);
    x += (tx - x) * Math.min(1, dt * 6) + wind * dt; x = clamp(x, 40, W - 40);
    spawn -= dt;
    if (spawn <= 0) {
      const r = Math.random(), hard = Math.min(1, alt / 1200 + (lv - 1) * 0.07);
      if (r < 0.42 + hard * 0.15) things.push({ k: 'storm', x: rand(40, W - 40), y: -60, w: rand(80, 110 + hard * 40) });
      else if (r < 0.62 && alt > 40) { const left = Math.random() < 0.5; things.push({ k: 'bird', x: left ? -20 : W + 20, y: -20, vx: (left ? 1 : -1) * rand(70, 120 + hard * 80) }); }
      else if (r < 0.86) things.push({ k: 'heart', x: rand(40, W - 40), y: -30 });
      else if (r < 0.95) things.push({ k: 'fish', x: rand(40, W - 40), y: -30 });
      else things.push({ k: 'shield', x: rand(40, W - 40), y: -30 });
      spawn = clamp(rand(0.5, 1.1) * (150 / speed) * 1.4, 0.35, 1.2);
    }
    for (const o of things) { o.y += speed * dt * 1.6; if (o.vx) o.x += o.vx * dt; }
    pops.forEach((p) => { p.y -= 40 * dt; p.l -= dt * 1.4; }); pops = pops.filter((p) => p.l > 0);
    for (const o of things) {
      if (o.done) continue;
      const dx = o.x - x, dy = o.y - (by - 10);
      if (o.k === 'heart' || o.k === 'fish' || o.k === 'shield') {
        if (Math.hypot(dx, dy) < 50) { o.done = true; if (o.k === 'shield') { shield = 5; pop('Bouclier !', x, by - 90, '#2a8bd6'); } else { pts += o.k === 'fish' ? 20 : 10; pop(o.k === 'fish' ? '+20 miam !' : '+10', o.x, o.y, '#e0245e'); } }
      } else if (hurt <= 0 && Math.abs(dx) < (o.k === 'storm' ? o.w * 0.5 : 28) + 26 && Math.abs(dy) < (o.k === 'storm' ? o.w * 0.3 : 18) + 40) {
        o.done = true;
        if (shield > 0) { pop('Paf !', o.x, o.y, '#2a8bd6'); continue; }
        lives--; hurt = 1.4; flash = o.k === 'storm' ? 0.8 : 0.3; pop(o.k === 'storm' ? 'Zap !' : 'Aïe !', x, by - 90, '#e0245e');
        if (lives <= 0) over = true;
      }
    }
    things = things.filter((o) => o.y < H + 80 && o.x > -60 && o.x < W + 60 && !(o.done && o.k !== 'storm' && o.k !== 'bird'));
    draw();
    if (over) { done(); return false; }
  }));
  await finish(g, W, H, `${score()} pts`, `${Math.floor(alt)} m d'altitude`);
  return score();
}

// 11. RÉFLEXE : 5 manches, tape dès que l'écran devient vert. Temps moyen (le plus bas gagne).
export async function reflex({ root, lv = 1 }) {
  const { cv, g, W, H } = stage(root);
  const times = [];
  let state = 'wait', greenAt = 0, resolveTap = null;
  const paint = (c, t, sub) => { g.fillStyle = c; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; bigText(g, W, H, t, sub); hud(g, W, `⚡ Manche ${Math.min(times.length + 1, 5)} / 5`); };
  onTap(cv, () => resolveTap?.());
  for (let i = 0; i < 5; i++) {
    state = 'wait'; paint('#d92b3a', 'Attends…', 'Tape quand ça devient vert');
    let done0 = false;
    const ms0 = rand(1200, 3500), trap = Math.random() < (lv - 1) * 0.08;
    const tt = trap && setTimeout(() => { paint('#ff9f2e', 'Pas encore…', 'Piège ! Attends le vert'); setTimeout(() => state === 'wait' && !done0 && paint('#d92b3a', 'Attends…', 'Tape quand ça devient vert'), 500); }, ms0 * 0.45);
    const early = await Promise.race([wait(ms0).then(() => false), new Promise((r) => (resolveTap = () => r(true)))]);
    clearTimeout(tt); done0 = true;
    if (early) { times.push(1000); paint('#3b2a35', 'Trop tôt ! 😅', '+1 seconde'); await wait(900); continue; }
    state = 'go'; greenAt = performance.now(); paint('#2fbf71', 'TAPE !');
    await new Promise((r) => (resolveTap = r));
    const ms = Math.round(performance.now() - greenAt); times.push(ms);
    paint('#6aa9ff', `${ms} ms`); await wait(800);
  }
  const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
  paint('#fff6f8', ''); await finish(g, W, H, `${avg} ms en moyenne`);
  return avg;
}

// 9. LES SOUVENIRS D'ORANGE : retrouve les paires de cartes. 3 étages de plus en plus grands, 2 min 30 en tout.
// Au début de chaque étage, toutes les cartes se montrent un instant : mémorise ! Paires d'affilée = combo (jusqu'à ×5).
// Cartes spéciales : ⭐ +8 s et prochaine paire ×2 · 🔦 toutes les cartes s'allument un instant · 😼 Orange farceur :
// tant qu'on n'a pas trouvé sa paire, chaque fois qu'on le retourne il échange des cartes cachées (on voit le mouvement).
// Rater une carte dont on avait DÉJÀ vu la paire = -3 (« tu l'avais déjà vue ! »).
export async function memory({ root, lv = 1 }) {
  const { cv, g, W, H } = stage(root);
  const FACES = ['🐟', '🥛', '🧶', '🎾', '🐭', '🦋', '🍓', '🧁', '🌸', '🎈', '🍪', '🧸', '🐦', '🌈', '🍉', '🌙'];
  const SPEC = { star: '⭐', lamp: '🔦', cat: '😼' };
  const GRIDS = [[3, 4], [4, 4], [4, 5]];
  let st = 0, cards = [], open = [], lock = false, pts = 0, combo = 0, best = 0, time = 150, msg = '', msgT = 0, msgC = INK, dbl = false, peek = 0, over = false;
  const say = (t, c = INK) => { msg = t; msgT = 1.8; msgC = c; };
  const L = () => { const [cols, rows] = GRIDS[Math.min(st, 2)], gap = 8, cw = Math.min((W - 24 - (cols - 1) * gap) / cols, (H * 0.74 - (rows - 1) * gap) / rows / 1.25), ch = cw * 1.25; return { cols, rows, cw, ch, gap, ox: (W - cols * cw - (cols - 1) * gap) / 2, oy: H * 0.17 }; };
  const pos = (slot) => { const l = L(); return [l.ox + (slot % l.cols) * (l.cw + l.gap), l.oy + Math.floor(slot / l.cols) * (l.ch + l.gap)]; };
  const build = () => {
    const [cols, rows] = GRIDS[st], pairs = (cols * rows) / 2, sp = ['star'];
    if (st >= 1 || lv >= 2) sp.push('lamp');
    if (st >= 1 || lv >= 4) sp.push('cat');
    const kinds = [...FACES.slice().sort(() => Math.random() - 0.5).slice(0, pairs - sp.length).map((e) => ({ e })), ...sp.map((k) => ({ e: SPEC[k], k }))];
    cards = kinds.flatMap((f) => [{ ...f }, { ...f }]).sort(() => Math.random() - 0.5).map((c, i) => ({ ...c, slot: i, up: false, done: false, seen: false, flip: 1, mv: 1, from: null }));
    open = []; peek = clamp(2.8 - lv * 0.15 - st * 0.3, 1, 2.8);
    say(`Étage ${st + 1} : mémorise !`, '#e0245e');
  };
  const partner = (c) => cards.find((o) => o !== c && o.e === c.e);
  const mischief = () => {
    for (let k = 0; k < (lv >= 6 ? 2 : 1); k++) {
      const hid = cards.filter((c) => !c.up && !c.done).sort(() => Math.random() - 0.5);
      if (hid.length < 2) return;
      const [a, b] = hid;
      a.from = pos(a.slot); b.from = pos(b.slot); a.mv = 0; b.mv = 0; [a.slot, b.slot] = [b.slot, a.slot];
    }
    say('😼 Orange a échangé des cartes !', '#c46a00');
  };
  const draw = () => {
    g.fillStyle = '#fff3e6'; g.fillRect(0, 0, W, H);
    hud(g, W, `🧠 ${pts} pts · étage ${Math.min(st + 1, 3)}/3`, `⏱ ${Math.max(0, Math.ceil(time))} s`);
    g.textAlign = 'center'; g.font = '800 14px ui-rounded, system-ui';
    if (combo > 1) { g.fillStyle = '#e0245e'; g.fillText(`Combo ×${Math.min(combo, 5)}${dbl ? ' · ⭐×2' : ''}`, W / 2, H * 0.17 - 30); }
    else if (dbl) { g.fillStyle = '#c99a00'; g.fillText('⭐ prochaine paire ×2', W / 2, H * 0.17 - 30); }
    if (msgT > 0) { g.globalAlpha = Math.min(1, msgT * 2); g.fillStyle = msgC; g.font = '900 17px ui-rounded, system-ui'; g.fillText(msg, W / 2, H * 0.17 - 10); g.globalAlpha = 1; }
    const l = L();
    for (const c of cards) {
      let [x, y] = pos(c.slot);
      if (c.mv < 1 && c.from) { const e = c.mv * c.mv * (3 - 2 * c.mv); x = c.from[0] + (x - c.from[0]) * e; y = c.from[1] + (y - c.from[1]) * e - Math.sin(Math.PI * c.mv) * 30; }
      const sx = Math.max(0.06, Math.abs(1 - 2 * c.flip)), face = c.flip > 0.5;
      g.save(); g.translate(x + l.cw / 2, y + l.ch / 2); g.scale(sx, 1);
      if (c.done) g.globalAlpha = 0.45;
      if (face) { roundRect(g, -l.cw / 2, -l.ch / 2, l.cw, l.ch, 12, c.done ? '#c9f2c7' : c.k ? '#fff1c4' : '#fff', INK); emoji(g, c.e, 0, 0, l.cw * 0.5); }
      else { roundRect(g, -l.cw / 2, -l.ch / 2, l.cw, l.ch, 12, '#ff9f5a', INK); g.fillStyle = '#ffd2a8'; g.font = `900 ${Math.floor(l.cw * 0.34)}px ui-rounded, system-ui`; g.textBaseline = 'middle'; g.fillText('?', 0, 2); g.textBaseline = 'alphabetic'; }
      g.restore();
    }
    if (peek > 0) { g.fillStyle = INK; g.font = '800 15px ui-rounded, system-ui'; g.fillText(`Regarde bien… ${peek.toFixed(1)} s`, W / 2, H - 18); }
  };
  const resolve = async () => {
    lock = true; const [a, b] = open;
    await wait(380);
    if (a.e === b.e) {
      a.done = b.done = true; combo++; best = Math.max(best, combo);
      let gain = 10 * Math.min(combo, 5); if (dbl) { gain *= 2; dbl = false; }
      pts += gain;
      if (a.k === 'star') { time += 8; dbl = true; say(`⭐ +${gain} · +8 s et prochaine paire ×2 !`, '#c99a00'); }
      else if (a.k === 'lamp') { peek = 1.3; say(`🔦 +${gain} · Tout s’allume !`, '#3d8bff'); }
      else if (a.k === 'cat') { pts += 15; say(`😼 Orange est calmé ! +${gain + 15}`, '#2e9e4f'); }
      else say(combo > 1 ? `Paire ! +${gain} (combo ×${Math.min(combo, 5)})` : `Paire ! +${gain}`, '#2e9e4f');
    } else {
      combo = 0;
      const knew = [a, b].some((c) => { const p = partner(c); return p.seen && p !== a && p !== b && !p.done; });
      if (knew) { pts = Math.max(0, pts - 3); say('Tu l’avais déjà vue ! -3', '#e0245e'); }
      await wait(520);
      a.up = b.up = false;
      if ((a.k === 'cat' || b.k === 'cat')) { await wait(260); mischief(); }
    }
    a.seen = b.seen = true; open = []; lock = false;
    if (cards.every((c) => c.done)) {
      const bonus = 25 * (st + 1); pts += bonus; say(`Étage réussi ! +${bonus}`, '#2e9e4f'); lock = true;
      await wait(1100); st++;
      if (st >= GRIDS.length) { over = true; return; }
      build(); lock = false;
    }
  };
  onTap(cv, (x, y) => {
    if (lock || peek > 0 || over || open.length >= 2) return;
    const l = L();
    const c = cards.find((k) => { const [cx, cy] = pos(k.slot); return !k.done && !k.up && k.mv >= 1 && x > cx && x < cx + l.cw && y > cy && y < cy + l.ch; });
    if (!c) return;
    c.up = true; open.push(c);
    if (open.length === 2) resolve();
  });
  build();
  root.__m = () => ({ cards: cards.map((c) => ({ e: c.e, slot: c.slot, up: c.up, done: c.done, mv: c.mv })), l: L(), st, pts, peek, lock, time, rect: cv.getBoundingClientRect() }); // pour les tests
  await countdown(g, W, H, draw);
  await new Promise((res) => loop((dt) => {
    if (peek > 0) peek = Math.max(0, peek - dt); else if (!over) time -= dt;
    msgT = Math.max(0, msgT - dt);
    for (const c of cards) {
      const want = c.up || c.done || peek > 0 ? 1 : 0;
      c.flip += clamp(want - c.flip, -dt * 5, dt * 5);
      if (c.mv < 1) c.mv = Math.min(1, c.mv + dt * 1.6);
    }
    draw();
    if (over || time <= 0) { res(); return false; }
  }));
  const bonus = over ? Math.floor(Math.max(0, time)) : 0; pts += bonus;
  await finish(g, W, H, `${pts} points`, over ? `+${bonus} pour le temps · combo ×${Math.min(best, 5)}` : `Temps écoulé · étage ${st + 1}`);
  return pts;
}
