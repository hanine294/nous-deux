// ACTIVITÉS AVEC ORANGE : des petits jeux pour s'occuper de lui (en plus de la balle).
// Chaque activité reçoit { root, img(mood) } et renvoie { score, text } ; c'est l'app qui donne la joie, l'amour, la saleté…
import { stage, loop, onTap, onDrag, onSwipe, roundRect, emoji, rand, clamp, wait } from './engine.js';

const INK = '#141014';
const pill = (g, x, y, w, t, col = INK) => { roundRect(g, x, y, w, 34, 12, '#fff', INK); g.fillStyle = col; g.font = '800 15px ui-rounded, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + w / 2, y + 18); g.textBaseline = 'alphabetic'; };
const big = (g, W, y, t, col = '#fff') => { g.textAlign = 'center'; g.font = '900 24px ui-rounded, system-ui'; g.lineWidth = 5; g.strokeStyle = INK; g.strokeText(t, W / 2, y); g.fillStyle = col; g.fillText(t, W / 2, y); };
const pet = (g, im, x, yb, s, o = {}) => {
  if (!im?.complete || !im.naturalWidth) return;
  g.save(); g.translate(x, yb - s / 2); if (o.rot) g.rotate(o.rot); g.scale((o.flip ? -1 : 1) * (o.sx || 1), o.sy || 1);
  g.drawImage(im, -s / 2, -s / 2, s, s); g.restore();
};
const endCard = async (g, W, H, t, sub) => {
  g.fillStyle = '#ffffffc8'; g.fillRect(0, 0, W, H);
  g.fillStyle = INK; g.textAlign = 'center'; g.font = '900 26px ui-rounded, system-ui'; g.fillText(t, W / 2, H / 2 - 10);
  g.font = '700 15px ui-rounded, system-ui'; g.fillText(sub, W / 2, H / 2 + 20);
  await wait(1900);
};

// 1. CÂLINS : trouve l'endroit où Orange adore être caressé (il change à chaque manche). Ventre et queue = il griffe !
async function cuddle({ root, img, alive }) {
  const { cv, g, W, H } = stage(root);
  const s = Math.min(W * 0.8, H * 0.5), cx = W / 2, top = H * 0.2, Z = {
    tête: [0.5, 0.42], oreilles: [0.27, 0.34], 'joue gauche': [0.31, 0.62], 'joue droite': [0.69, 0.62], menton: [0.5, 0.73] };
  const TRAPS = { ventre: [0.5, 0.9], queue: [0.86, 0.8] };
  const at = (z) => [cx - s / 2 + z[0] * s, top + z[1] * s];
  const names = Object.keys(Z);
  let fav = names[Math.floor(Math.random() * names.length)], meter = 0, round = 0, time = 45, hearts = 3, msg = 'Caresse Orange avec ton doigt', msgT = 3, hot = 0, last = null, trapT = 0, purr = 0, sad = 0;
  const parts = [];
  onDrag(cv, {
    down: (x, y) => (last = { x, y, t: performance.now() }),
    move: (x, y) => {
      const now = performance.now(), dt = Math.max(1, now - last.t) / 1000, sp = Math.hypot(x - last.x, y - last.y) / dt; last = { x, y, t: now };
      if (x < cx - s / 2 || x > cx + s / 2 || y < top || y > top + s) return;
      const trap = Object.values(TRAPS).some((z) => { const [tx, ty] = at(z); return Math.hypot(x - tx, y - ty) < s * 0.08; });
      if (trap) { trapT += dt; if (trapT > 0.35) { trapT = 0; hearts--; sad = 0.9; meter = Math.max(0, meter - 20); msg = 'Griffé ! Pas là ! 😾'; msgT = 1.4; } return; }
      trapT = 0;
      if (sp > 2600) { meter = Math.max(0, meter - 4 * dt * 10); msg = 'Doucement…'; msgT = 0.8; return; }
      const [fx, fy] = at(Z[fav]), d = Math.hypot(x - fx, y - fy), close = clamp(1 - d / (s * 0.45), 0, 1);
      hot = close; meter += close * close * 60 * dt * (sp > 40 ? 1 : 0.3);
      if (close > 0.6 && Math.random() < 0.3) parts.push({ x, y, vy: -60, t: 1 });
    },
    up: () => (hot = 0),
  });
  await new Promise((res) => loop((dt) => {
    if (!alive()) { res(); return false; }
    time -= dt; msgT -= dt; purr = Math.max(0, purr - dt); sad = Math.max(0, sad - dt);
    if (meter >= 100) { round++; meter = 0; purr = 1.5; msg = `Rrrr ! Il adore la ${fav} 💞`; msgT = 1.6; const o = fav; while (fav === o) fav = names[Math.floor(Math.random() * names.length)]; }
    g.clearRect(0, 0, W, H);
    pill(g, 10, 10, 130, `💞 ${round} câlin${round > 1 ? 's' : ''}`); pill(g, W - 130, 10, 120, `${'♥'.repeat(Math.max(0, hearts))} ${Math.ceil(time)} s`, '#e0245e');
    const wob = purr > 0 ? Math.sin(purr * 40) * 0.02 : 0;
    pet(g, img(sad > 0 ? 'sad' : hot > 0.5 || purr > 0 ? 'happy' : 'ok'), cx, top + s, s, { sx: 1 + wob, sy: 1 - wob });
    // la jauge de ronron
    roundRect(g, 30, top + s + 20, W - 60, 22, 11, '#fff', INK); if (meter > 1) roundRect(g, 30, top + s + 20, (W - 60) * Math.min(1, meter / 100), 22, 11, '#ff7aa2', INK);
    g.fillStyle = INK; g.font = '800 13px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText('Ronron', W / 2, top + s + 36);
    g.font = '800 16px ui-rounded, system-ui'; g.fillStyle = hot > 0.7 ? '#e0245e' : hot > 0.35 ? '#ff8a3d' : '#3d8bff';
    g.fillText(hot > 0.7 ? '🔥 Brûlant ! Il adore' : hot > 0.35 ? '🙂 Tiède…' : hot > 0 ? '❄️ Froid' : '', W / 2, top + s + 70);
    for (const p of parts) { p.y += p.vy * dt; p.t -= dt; emoji(g, '💗', p.x, p.y, 18); } while (parts.length && parts[0].t <= 0) parts.shift();
    if (msgT > 0) big(g, W, top - 14, msg);
    if (time <= 0 || hearts <= 0) { res(); return false; }
  }));
  if (!alive()) return null;
  await endCard(g, W, H, `${round} câlin${round > 1 ? 's' : ''} réussi${round > 1 ? 's' : ''} !`, round ? 'Orange ronronne de bonheur' : 'Orange boude un peu…');
  return { score: round, text: `a fait des câlins à Orange (${round} ronron${round > 1 ? 's' : ''}) 🤗` };
}

// 2. CACHE-CACHE : Orange se cache dans un carton, les cartons se mélangent. Où est-il ?
async function hide({ root, img, alive }) {
  const { cv, g, W, H } = stage(root);
  let round = 0, found = 0, boxes = [], phase = 'show', msg = '', pick = null, tailT = 0, swap = null;
  const by = H * 0.62, bw = () => Math.min(90, (W - 30) / boxes.length - 12);
  const xOf = (slot) => { const n = boxes.length, w = bw(); return (W - n * w - (n - 1) * 12) / 2 + slot * (w + 12); };
  const draw = () => {
    g.clearRect(0, 0, W, H);
    pill(g, 10, 10, 150, `🔎 Trouvé ${found} / ${round}`); pill(g, W - 110, 10, 100, `Manche ${Math.min(round + 1, 8)}/8`);
    const w = bw();
    for (const b of boxes) {
      let x = xOf(b.slot), y = by;
      if (swap && (b === swap.a || b === swap.b)) { const e = swap.t * swap.t * (3 - 2 * swap.t), from = xOf(b === swap.a ? swap.b.slot : swap.a.slot); x = from + (x - from) * e; y -= Math.sin(Math.PI * swap.t) * (b === swap.a ? 40 : -20); }
      const open = phase === 'show' || (phase === 'reveal' && (b.cat || b === pick));
      if (open && b.cat) pet(g, img(phase === 'reveal' && pick === b ? 'happy' : 'ok'), x + w / 2, y + 6, w * 1.15);
      if (!open && b.cat && tailT > 0) { g.strokeStyle = '#8b8f98'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + w - 6, y + w * 0.5); g.quadraticCurveTo(x + w + 18, y + w * 0.3, x + w + 8, y + w * 0.05); g.stroke(); }
      const lid = open ? -w * 0.55 : 0;
      roundRect(g, x, y, w, w * 0.9, 6, '#d9a066', INK);
      g.strokeStyle = '#a8743f'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + w / 2, y + 4); g.lineTo(x + w / 2, y + w * 0.85); g.stroke();
      roundRect(g, x - 4, y - 10 + lid, w + 8, 14, 4, '#c98a52', INK);
    }
    if (msg) big(g, W, H * 0.3, msg);
  };
  onTap(cv, (x, y) => {
    if (phase !== 'pick') return;
    const w = bw(); const b = boxes.find((k) => x > xOf(k.slot) && x < xOf(k.slot) + w && y > by - 20 && y < by + w); if (!b) return;
    pick = b; phase = 'reveal';
  });
  const stopDraw = loop((dt) => { if (!alive()) return false; tailT = Math.max(0, tailT - dt); draw(); });
  for (round = 0; round < 8 && alive(); ) {
    const n = round < 3 ? 3 : round < 6 ? 4 : 5;
    boxes = Array.from({ length: n }, (_, i) => ({ slot: i, cat: false })); boxes[Math.floor(Math.random() * n)].cat = true;
    phase = 'show'; msg = 'Orange se cache…'; await wait(1100); msg = ''; phase = 'shuffle';
    const swaps = 3 + round * 2, dur = clamp(0.55 - round * 0.05, 0.22, 0.55);
    for (let k = 0; k < swaps && alive(); k++) {
      const a = boxes[Math.floor(Math.random() * n)]; let b = a; while (b === a) b = boxes[Math.floor(Math.random() * n)];
      [a.slot, b.slot] = [b.slot, a.slot]; swap = { a, b, t: 0 };
      if (round >= 4 && k === Math.floor(swaps / 2)) tailT = 0.35; // un petit bout de queue dépasse : indice !
      const t0 = performance.now(); while ((swap.t = Math.min(1, (performance.now() - t0) / 1000 / dur)) < 1) await wait(16);
      swap = null;
    }
    phase = 'pick'; msg = 'Où est Orange ?';
    while (phase === 'pick' && alive()) await wait(50);
    msg = pick?.cat ? ['Trouvé ! 😻', 'Coucou !', 'Bien vu !'][round % 3] : 'Raté, il était là !';
    if (pick?.cat) found++;
    round++; await wait(1100); pick = null;
  }
  stopDraw();
  if (!alive()) return null;
  await endCard(g, W, H, `Trouvé ${found} fois sur 8`, found >= 6 ? 'Tu as des yeux de lynx !' : 'Orange est un pro de la cachette');
  return { score: found, text: `a joué à cache-cache avec Orange (trouvé ${found}/8) 📦` };
}

// 3. BULLES : touche les bulles, Orange saute pour les éclater. 🐟 = +3, ✨ dorée = points ×2, 🧼 = le lave un peu, ⛈️ = aïe !
async function bubbles({ root, img, alive }) {
  const { cv, g, W, H } = stage(root);
  const floor = H - 30, ps = 96;
  let time = 40, pts = 0, hearts = 3, gold = 0, soap = 0, combo = 0, lastPop = 0, px = W / 2, jump = 0, jx = W / 2, spawn = 0, msg = '', msgT = 0;
  const bs = [], pops = [];
  const KIND = [['n', 70], ['fish', 12], ['gold', 6], ['soap', 7], ['storm', 5]];
  const pickKind = () => { let r = Math.random() * 100; for (const [k, w] of KIND) if ((r -= w) < 0) return k; return 'n'; };
  onTap(cv, (x, y) => {
    for (let i = bs.length - 1; i >= 0; i--) {
      const b = bs[i], bx = b.dx ?? b.x; if (Math.hypot(x - bx, y - b.y) > b.r + 12) continue;
      bs.splice(i, 1); jx = bx; jump = 1; pops.push({ x: bx, y: b.y, t: 0.4, k: b.k });
      const now = performance.now(); combo = now - lastPop < 1200 ? combo + 1 : 1; lastPop = now;
      if (b.k === 'storm') { hearts--; combo = 0; msg = 'Aïe, l’orage ! ⛈️'; msgT = 1; return; }
      let v = b.k === 'fish' ? 3 : 1; if (b.k === 'gold') { gold = 5; msg = '✨ Points ×2 !'; msgT = 1; }
      if (b.k === 'soap') { soap++; msg = '🧼 Tout propre !'; msgT = 0.8; }
      v *= gold > 0 ? 2 : 1; v += combo >= 5 ? 1 : 0; pts += v;
      return;
    }
  });
  await new Promise((res) => loop((dt) => {
    if (!alive()) { res(); return false; }
    time -= dt; gold = Math.max(0, gold - dt); msgT -= dt; jump = Math.max(0, jump - dt * 2.2);
    px += (jx - px) * Math.min(1, dt * 10);
    if ((spawn -= dt) <= 0) { spawn = clamp(0.75 - (40 - time) * 0.01, 0.35, 0.75); const r = rand(18, 30); bs.push({ x: rand(r + 6, W - r - 6), y: H + r, r, vy: rand(55, 95) + (40 - time) * 1.5, ph: rand(0, 6), k: pickKind() }); }
    g.clearRect(0, 0, W, H);
    for (let i = bs.length - 1; i >= 0; i--) {
      const b = bs[i]; b.y -= b.vy * dt; b.ph += dt * 2; const x = b.x + Math.sin(b.ph) * 10;
      if (b.y < -40) { bs.splice(i, 1); continue; }
      g.beginPath(); g.arc(x, b.y, b.r, 0, 7);
      g.fillStyle = b.k === 'storm' ? '#4b4f63cc' : b.k === 'gold' ? '#ffd54daa' : b.k === 'soap' ? '#c9f0ffaa' : '#bfe6ff66'; g.fill();
      g.strokeStyle = b.k === 'storm' ? '#22252f' : '#6aa9ff'; g.lineWidth = 2.5; g.stroke();
      g.beginPath(); g.arc(x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.2, 0, 7); g.fillStyle = '#ffffffcc'; g.fill();
      if (b.k !== 'n') emoji(g, { fish: '🐟', gold: '✨', soap: '🧼', storm: '⛈️' }[b.k], x, b.y, b.r);
      b.dx = x;
    }
    for (const p of pops) { p.t -= dt; g.strokeStyle = '#6aa9ff'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { const a = k * 1.05, d = (0.4 - p.t) * 90; g.beginPath(); g.moveTo(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d); g.lineTo(p.x + Math.cos(a) * (d + 6), p.y + Math.sin(a) * (d + 6)); g.stroke(); } }
    while (pops.length && pops[0].t <= 0) pops.shift();
    const jy = Math.sin(Math.min(1, jump) * Math.PI) * H * 0.35;
    pet(g, img(hearts < 3 && msgT > 0 && msg.includes('orage') ? 'sad' : jump > 0 ? 'happy' : 'ok'), px, floor - jy, ps, { flip: jx < px });
    pill(g, 10, 10, 140, `🫧 ${pts} pts${gold > 0 ? ' ×2' : ''}`); pill(g, W - 130, 10, 120, `${'♥'.repeat(Math.max(0, hearts))} ${Math.ceil(time)} s`, '#e0245e');
    if (combo >= 5 && performance.now() - lastPop < 1200) { g.fillStyle = '#e0245e'; g.font = '900 15px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText(`Combo ${combo} !`, W / 2, 64); }
    if (msgT > 0) big(g, W, H * 0.25, msg);
    if (time <= 0 || hearts <= 0) { res(); return false; }
  }));
  if (!alive()) return null;
  await endCard(g, W, H, `${pts} points de bulles !`, soap ? `Et Orange est un peu plus propre (${soap} 🧼)` : 'Orange adore les bulles');
  return { score: pts, soap, text: `a fait des bulles avec Orange (${pts} pts) 🫧` };
}

// 4. DRESSAGE : un ordre s'affiche, fais le bon geste avant la fin du temps. « Bouge pas ! » = ne touche à rien.
async function tricks({ root, img, alive }) {
  const { cv, g, W, H } = stage(root);
  const CMD = [['Saute !', '⬆️', 'up'], ['Assis !', '⬇️', 'down'], ['Roule !', '➡️', 'right'], ['Tourne !', '⬅️', 'left'], ['Donne la patte !', '👆', 'tap']];
  let ok = 0, lives = 3, combo = 0, pts = 0, cur = null, left = 0, anim = null, animT = 0, msg = '', msgT = 0, n = 0; const learned = {};
  const s = Math.min(W * 0.6, H * 0.4), cx = W / 2, base = H * 0.78;
  const answer = (got) => {
    if (!cur || cur.done) return;
    cur.done = true;
    if (got === cur.k) { learned[got] = (learned[got] || 0) + 1; ok++; combo++; pts += 10 + Math.min(combo, 10) * 2; anim = got; animT = 0.7; msg = combo >= 3 ? `Bravo ! Combo ${combo}` : 'Bravo !'; }
    else { lives--; combo = 0; anim = 'no'; animT = 0.7; msg = cur.k === 'wait' ? 'Il fallait attendre…' : got === 'late' ? 'Trop lent !' : 'Pas ce geste !'; }
    msgT = 0.9;
  };
  onSwipe(cv, (dx, dy) => {
    if (Math.hypot(dx, dy) < 25) return answer('tap');
    answer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
  });
  const next = () => {
    n++; const lim = clamp(2.4 - n * 0.06, 0.95, 2.4);
    if (n > 3 && Math.random() < 0.15) cur = { t: 'Bouge pas !', e: '✋', k: 'wait', lim: 1.3, done: false };
    else { const c = CMD[Math.floor(Math.random() * (n < 4 ? 2 : n < 8 ? 4 : 5))]; cur = { t: c[0], e: c[1], k: c[2], lim, done: false }; }
    left = cur.lim;
  };
  await wait(400); next();
  await new Promise((res) => loop((dt) => {
    if (!alive()) { res(); return false; }
    msgT -= dt; animT = Math.max(0, animT - dt);
    if (cur && !cur.done) { left -= dt; if (left <= 0) { if (cur.k === 'wait') { cur.done = true; ok++; combo++; pts += 15; msg = 'Sage comme une image 😇'; msgT = 0.9; anim = 'down'; animT = 0.5; } else answer('late'); } }
    if (cur?.done && animT <= 0 && msgT <= 0) { if (lives <= 0 || n >= 30) { res(); return false; } next(); }
    g.clearRect(0, 0, W, H);
    pill(g, 10, 10, 140, `🎓 ${pts} pts`); pill(g, W - 120, 10, 110, `${'♥'.repeat(Math.max(0, lives))}${'♡'.repeat(Math.max(0, 3 - lives))} ${n}/30`, '#e0245e');
    // l'ordre
    if (cur && !cur.done) {
      roundRect(g, 30, 60, W - 60, 90, 18, cur.k === 'wait' ? '#ffe3e3' : '#fff', INK);
      emoji(g, cur.e, cx, 92, 34); g.fillStyle = cur.k === 'wait' ? '#e0245e' : INK; g.font = '900 20px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText(cur.t, cx, 136);
      roundRect(g, 30, 156, (W - 60) * Math.max(0, left / cur.lim), 8, 4, left / cur.lim < 0.3 ? '#e0245e' : '#2e9e4f', null);
    }
    // Orange fait le tour
    const p = 1 - animT / 0.7, o = {}; let y = base;
    if (anim === 'up' && animT > 0) y -= Math.sin(p * Math.PI) * 110;
    if (anim === 'down' && animT > 0) { o.sy = 0.8; o.sx = 1.1; }
    if (anim === 'right' && animT > 0) o.rot = p * Math.PI * 2;
    if (anim === 'left' && animT > 0) o.flip = p > 0.25 && p < 0.75;
    if (anim === 'tap' && animT > 0) o.rot = Math.sin(p * 12) * 0.12;
    if (anim === 'no' && animT > 0) o.rot = Math.sin(p * 20) * 0.05;
    pet(g, img(anim === 'no' && animT > 0 ? 'sad' : animT > 0 ? 'happy' : 'ok'), cx, y, s, o);
    if (anim === 'tap' && animT > 0) emoji(g, '🐾', cx + s * 0.4, y - s * 0.3, 34);
    if (msgT > 0) big(g, W, H * 0.33, msg, msg.startsWith('Bravo') || msg.startsWith('Sage') ? '#fff' : '#ffb3b3');
    g.fillStyle = '#7a6672'; g.font = '700 13px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText('Glisse ⬆️⬇️⬅️➡️ ou touche 👆', cx, H - 12);
  }));
  if (!alive()) return null;
  await endCard(g, W, H, `${ok} tours réussis · ${pts} pts`, ok >= 15 ? 'Orange est un vrai champion !' : 'Orange apprend vite avec toi');
  return { score: ok, learned, text: `a appris des tours à Orange (${ok} réussis) 🎓` };
}

// 5. LE POINT ROUGE : promène le point rouge, Orange le suit. Fais-lui attraper les étoiles, évite les vases !
async function laser({ root, img, alive }) {
  const { cv, g, W, H } = stage(root);
  const ps = 74;
  let dot = null, ox = W / 2, oy = H * 0.7, vx = 0, vy = 0, flip = false, time = 35, pts = 0, broke = 0, msg = 'Pose ton doigt : le point rouge !', msgT = 2.5, happy = 0;
  const area = () => [rand(40, W - 40), rand(H * 0.22, H - 50)];
  const stars = [], vases = [];
  const far = (p) => Math.hypot(p[0] - ox, p[1] - oy) > 120 && vases.every((v) => Math.hypot(v.x - p[0], v.y - p[1]) > 70);
  const addStar = () => { let p = area(), k = 0; while (!far(p) && k++ < 20) p = area(); stars.push({ x: p[0], y: p[1], gold: Math.random() < 0.15, t: 0 }); };
  for (let i = 0; i < 3; i++) { let p = area(), k = 0; while (Math.hypot(p[0] - ox, p[1] - oy) < 140 && k++ < 20) p = area(); vases.push({ x: p[0], y: p[1], broken: 0 }); }
  for (let i = 0; i < 3; i++) addStar();
  onDrag(cv, { down: (x, y) => (dot = { x, y }), move: (x, y) => (dot = { x, y }), up: () => (dot = null) });
  await new Promise((res) => loop((dt) => {
    if (!alive()) { res(); return false; }
    time -= dt; msgT -= dt; happy = Math.max(0, happy - dt);
    if (dot) { const dx = dot.x - ox, dy = dot.y - oy, d = Math.hypot(dx, dy) || 1, sp = Math.min(330, 80 + d * 2.2); vx += ((dx / d) * sp - vx) * Math.min(1, dt * 4); vy += ((dy / d) * sp - vy) * Math.min(1, dt * 4); if (d < 10) { vx *= 0.8; vy *= 0.8; } }
    else { vx *= 1 - Math.min(1, dt * 3); vy *= 1 - Math.min(1, dt * 3); }
    ox = clamp(ox + vx * dt, ps / 2, W - ps / 2); oy = clamp(oy + vy * dt, H * 0.18, H - 10); if (Math.abs(vx) > 20) flip = vx < 0;
    for (let i = stars.length - 1; i >= 0; i--) { const s = stars[i]; s.t += dt; if (Math.hypot(s.x - ox, s.y - (oy - ps / 2)) < 40) { pts += s.gold ? 3 : 1; happy = 0.5; stars.splice(i, 1); addStar(); if (s.gold) { msg = '🌟 +3 !'; msgT = 0.8; } } }
    for (const v of vases) {
      v.broken = Math.max(0, v.broken - dt);
      if (!v.broken && Math.hypot(v.x - ox, v.y - (oy - ps / 3)) < 38) { v.broken = 1.2; broke++; pts = Math.max(0, pts - 2); msg = 'Oups, le vase ! -2'; msgT = 1; }
      if (v.broken > 0 && v.broken < 0.05) { let p = area(), k = 0; while (!far(p) && k++ < 20) p = area(); v.x = p[0]; v.y = p[1]; v.broken = 0; }
    }
    g.clearRect(0, 0, W, H);
    for (const v of vases) emoji(g, v.broken ? '💥' : '🏺', v.x, v.y, 38);
    for (const s of stars) emoji(g, s.gold ? '🌟' : '⭐', s.x, s.y + Math.sin(s.t * 4) * 4, s.gold ? 34 : 28);
    pet(g, img(happy > 0 ? 'happy' : msgT > 0 && msg.includes('vase') ? 'sad' : 'ok'), ox, oy, ps, { flip });
    if (dot) { g.beginPath(); g.arc(dot.x, dot.y, 9, 0, 7); g.fillStyle = '#ff1f3d'; g.fill(); g.beginPath(); g.arc(dot.x, dot.y, 16, 0, 7); g.fillStyle = '#ff1f3d33'; g.fill(); }
    pill(g, 10, 10, 130, `⭐ ${pts} pts`); pill(g, W - 100, 10, 90, `⏱ ${Math.ceil(time)} s`);
    if (msgT > 0) big(g, W, H * 0.15 + 14, msg);
    if (time <= 0) { res(); return false; }
  }));
  if (!alive()) return null;
  await endCard(g, W, H, `${pts} étoiles attrapées !`, broke ? `et ${broke} vase${broke > 1 ? 's' : ''} cassé${broke > 1 ? 's' : ''}… 🙈` : 'Et aucun vase cassé, bravo !');
  return { score: pts, text: `a joué au point rouge avec Orange (${pts} ⭐) 🔴` };
}

// Les activités. joy/clean/love : ce que ça change chez Orange selon le score.
export const ACTIVITIES = [
  { id: 'ball', emoji: '🎾', name: 'La balle', desc: 'Déplace Orange pour attraper la balle. Il se salit en courant !' },
  { id: 'cuddle', emoji: '🤗', name: 'Câlins', desc: 'Trouve l’endroit où il adore les caresses… mais pas le ventre !', play: cuddle, joy: (s) => 10 + s * 8, clean: () => 0, love: (s) => 2 + s * 2 },
  { id: 'hide', emoji: '📦', name: 'Cache-cache', desc: 'Orange se cache dans un carton, les cartons se mélangent : où est-il ?', play: hide, joy: (s) => 8 + s * 3, clean: () => -5, love: (s) => 1 + Math.floor(s / 2) },
  { id: 'bubbles', emoji: '🫧', name: 'Les bulles', desc: 'Touche les bulles, il saute pour les éclater. Attention aux bulles d’orage !', play: bubbles, joy: (s) => 8 + s, clean: (s, r) => (r.soap || 0) * 6 - 4, love: (s) => 1 + Math.floor(s / 12) },
  { id: 'tricks', emoji: '🎓', name: 'Dressage', desc: 'Apprends-lui des tours : un geste par ordre, de plus en plus vite.', play: tricks, joy: (s) => 6 + s * 2, clean: () => 0, love: (s) => 1 + Math.floor(s / 4) },
  { id: 'laser', emoji: '🔴', name: 'Le point rouge', desc: 'Il suit le point rouge : fais-lui attraper les étoiles sans casser les vases.', play: laser, joy: (s) => 8 + s * 2, clean: () => -12, love: (s) => 1 + Math.floor(s / 5) },
];
