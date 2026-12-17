// Jeux « face à face » en direct : chacun a un rôle différent au même moment.
import { stage, loop, onTap, roundRect, rand, clamp, wait } from './engine.js';
const INK = '#141014';

// PENALTY À DEUX : l'un tire, l'autre est gardien, puis on échange. 5 tirs chacun, puis mort subite si égalité.
// Tireur : 1) touche la cage où tu vises, 2) arrête la jauge de puissance (vert = parfait, rouge = au-dessus de la barre !).
// Gardien : touche où tu plonges (haut ou bas compte : un plongeon en bas n'arrête pas une lucarne).
// Chacun envoie UN seul choix par tir ; les deux téléphones calculent le même résultat → aucun aller-retour, aucun blocage.
export async function penaltyVersus({ root, me, other, first, names, imgs, get, set, alive, test }) {
  const { cv, g, W, H } = stage(root);
  const gx = W * 0.1, gw = W * 0.8, gy = H * 0.2, gh = H * 0.2, ground = gy + gh;
  const toX = (x) => gx + gw / 2 + (x * gw) / 2, toY = (h) => ground - h * gh;
  const goals = { [me]: 0, [other]: 0 }, shots = { [me]: [], [other]: [] };
  const PICK = 5;
  let st = { k: 0, phase: 'wait', aim: null, pow: 0, powOn: false, sent: false, res: null, anim: 0, msg: '', left: PICK, big: '' };
  const shooterOf = (k) => (k % 2 === 0 ? first : first === me ? other : me);
  // le résultat ne dépend que des deux choix : les deux téléphones trouvent exactement le même
  const resolve = (sp, kp) => {
    const p = sp.p ?? 0.5, over = p > 0.85 ? (p - 0.85) * 3.2 : 0;
    const x = sp.x, h = sp.h + over;
    const miss = Math.abs(x) > 1 || h > 1;
    const reach = 0.42 - p * 0.16; // plus c'est fort, plus c'est dur à arrêter
    const saved = !miss && Math.abs(x - kp.x) < reach && Math.abs(h - (kp.h ?? 0.3)) < 0.62;
    return { x: clamp(x, -1.15, 1.15), h: clamp(h, 0, 1.25), kx: kp.x, kh: kp.h ?? 0.3, p, miss, saved, goal: !miss && !saved };
  };
  const draw = () => {
    const S = shooterOf(st.k), K = S === me ? other : me, iShoot = S === me;
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#86c768' : '#8fd070'; g.fillRect(0, (i * H) / 8, W, H / 8 + 1); }
    g.fillStyle = '#bfe6ff'; g.fillRect(0, 0, W, gy - 20);
    g.strokeStyle = '#ffffff99'; g.lineWidth = 2;
    for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(gx + (i * gw) / 10, gy); g.lineTo(gx + (i * gw) / 10, ground); g.stroke(); }
    for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(gx, gy + (i * gh) / 4); g.lineTo(gx + gw, gy + (i * gh) / 4); g.stroke(); }
    g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(gx, gy, gw, gh); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(gx, gy, gw, gh);
    g.strokeStyle = '#ffffffa0'; g.lineWidth = 3; g.strokeRect(gx - 30, ground, gw + 60, H * 0.12);
    // gardien
    let kx = 0, ky = 0, rot = 0;
    if (st.res) { const p = Math.min(1, st.anim / 0.4); kx = st.res.kx * p; ky = -(st.res.kh - 0.3) * gh * 0.8 * p; rot = Math.abs(st.res.kx) < 0.15 ? 0 : Math.sign(st.res.kx) * p * 1.2; }
    else if (!iShoot && st.aim) { kx = st.aim.x; }
    const kImg = imgs[K];
    g.save(); g.translate(toX(kx), ground - 10 + ky); g.rotate(rot); if (kImg?.naturalWidth) g.drawImage(kImg, -38, -100, 76, 100); g.restore();
    if (!iShoot && st.aim && !st.res) { g.strokeStyle = '#3d8bff'; g.lineWidth = 4; g.beginPath(); g.arc(toX(st.aim.x), toY(st.aim.h), 22, 0, 7); g.stroke(); }
    // ballon
    let bx = W / 2, byy = H * 0.8, bs = 30;
    if (st.res) { const p = Math.min(1, st.anim / (0.55 - st.res.p * 0.25)); const ex = toX(st.res.x), ey = toY(st.res.h); bx = W / 2 + (ex - W / 2) * p; byy = H * 0.8 + (ey - H * 0.8) * p - Math.sin(p * Math.PI) * 30; bs = 30 - 12 * p; if (st.res.saved && p >= 1) { bx = toX(st.res.kx) + 34 * Math.sign(st.res.x || 1); byy = ground + 30; } }
    g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(bx, byy, bs / 2, 0, 7); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(bx, byy, bs / 6, 0, 7); g.fill();
    if (iShoot && st.aim && !st.res) { const ax = toX(st.aim.x), ay = toY(st.aim.h); g.strokeStyle = '#ff2d6f'; g.lineWidth = 4; g.beginPath(); g.arc(ax, ay, 16, 0, 7); g.moveTo(ax - 24, ay); g.lineTo(ax + 24, ay); g.moveTo(ax, ay - 24); g.lineTo(ax, ay + 24); g.stroke(); }
    // jauge de puissance du tireur
    if (iShoot && st.aim && !st.sent && st.phase === 'pick') {
      const bw = W - 80, x0 = 40, y0 = H * 0.62;
      roundRect(g, x0, y0, bw, 26, 13, '#fff', INK);
      g.fillStyle = '#ffe08a'; g.fillRect(x0 + bw * 0.35, y0 + 4, bw * 0.3, 18); g.fillStyle = '#7be08f'; g.fillRect(x0 + bw * 0.65, y0 + 4, bw * 0.2, 18); g.fillStyle = '#ff9a9a'; g.fillRect(x0 + bw * 0.85, y0 + 4, bw * 0.15 - 4, 18);
      g.fillStyle = INK; g.fillRect(x0 + bw * st.pow - 3, y0 - 6, 6, 38);
      g.font = '800 13px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText('Touche pour frapper ! (vert = parfait)', W / 2, y0 + 48);
    }
    // bandeau
    roundRect(g, 0, 0, W, 52, 0, '#ffffffe0');
    g.fillStyle = INK; g.font = '800 16px ui-rounded, system-ui, sans-serif'; g.textBaseline = 'middle';
    g.textAlign = 'left'; g.fillText(`${names[me]} ${goals[me]}`, 14, 18); g.textAlign = 'right'; g.fillText(`${goals[other]} ${names[other]}`, W - 14, 18);
    g.textAlign = 'center'; g.font = '600 12px ui-rounded, system-ui, sans-serif'; g.fillText(st.k >= 10 ? `Mort subite · tir ${st.k + 1}` : `Tir ${st.k + 1} / 10`, W / 2, 18);
    const dots = (r, x0, dir) => shots[r].forEach((v, i) => { g.fillStyle = v ? '#3ccf6e' : '#e0245e'; g.beginPath(); g.arc(x0 + dir * i * 13, 40, 5, 0, 7); g.fill(); });
    dots(me, 20, 1); dots(other, W - 20, -1);
    const tip = st.msg || (st.phase === 'pick' ? (iShoot ? (st.sent ? 'Tir parti ! On attend le gardien…' : st.aim ? 'Arrête la jauge au bon moment !' : 'À toi de tirer : touche la cage où tu vises') : (st.sent ? 'Plongeon choisi !' : `${names[S]} va tirer : touche où tu plonges (haut ou bas) !`)) : '');
    roundRect(g, 14, H - 84, W - 28, 64, 18, '#ffffffe8', INK);
    g.fillStyle = INK; g.font = '800 15px ui-rounded, system-ui, sans-serif'; g.fillText(tip, W / 2, H - 60, W - 50);
    if (st.phase === 'pick' && !st.sent) { g.fillStyle = st.left < 1.5 ? '#e0245e' : '#ff7aa2'; g.fillRect(30, H - 36, (W - 60) * clamp(st.left / PICK, 0, 1), 8); }
    if (st.big) { g.save(); g.font = '900 44px ui-rounded, system-ui, sans-serif'; g.lineWidth = 8; g.strokeStyle = INK; g.fillStyle = st.bigC; g.strokeText(st.big, W / 2, H * 0.55); g.fillText(st.big, W / 2, H * 0.55); g.restore(); }
    g.textBaseline = 'alphabetic';
  };
  let dir = 1;
  const stop = loop((dt) => {
    if (st.res) st.anim += dt;
    if (st.phase === 'pick') { st.left -= dt; if (st.powOn && !st.sent) { st.pow += dir * dt * 1.25; if (st.pow > 1) { st.pow = 1; dir = -1; } if (st.pow < 0) { st.pow = 0; dir = 1; } } }
    draw(); return alive() ? undefined : false;
  });
  const send = () => {
    if (st.sent) return; st.sent = true;
    const S = shooterOf(st.k), mine = S === me ? { x: +st.aim.x.toFixed(3), h: +st.aim.h.toFixed(3), p: +st.pow.toFixed(3) } : { x: +st.aim.x.toFixed(3), h: +st.aim.h.toFixed(3) };
    st.choice = mine; set(`k${st.k}/${me}`, mine);
  };
  onTap(cv, (x, y) => {
    if (st.phase !== 'pick' || st.sent) return;
    const S = shooterOf(st.k);
    if (S === me && st.aim) return send(); // 2e touche : la puissance
    if (y < gy - 40 || y > ground + 50) return;
    const px = clamp((x - (gx + gw / 2)) / (gw / 2), -1.15, 1.15), ph = clamp((ground - y) / gh, 0, 1.1);
    if (S === me) { st.aim = { x: px, h: ph }; st.pow = 0; dir = 1; st.powOn = true; }
    else { st.aim = { x: clamp(px, -0.95, 0.95), h: clamp(ph, 0, 1) }; send(); }
  });
  try {
    for (let k = 0; ; k++) {
      if (k >= 10 && k % 2 === 0 && goals[me] !== goals[other]) break; // après 5 tirs chacun (ou une paire de mort subite)
      if (k >= 30) break;
      const S = shooterOf(k), K = S === me ? other : me;
      st = { ...st, k, phase: 'pick', aim: null, pow: 0, powOn: false, sent: false, choice: null, res: null, anim: 0, msg: '', left: PICK, big: '' };
      // mon choix (ou un choix par défaut si le temps est écoulé)
      while (alive() && !st.sent && st.left > 0) await wait(50);
      if (!alive()) return null;
      if (!st.sent) {
        if (S === me) { if (!st.aim) st.aim = { x: rand(-0.4, 0.4), h: rand(0.1, 0.4) }; if (!st.powOn) st.pow = 0.45; }
        else st.aim = { x: 0, h: 0.3 };
        send();
      }
      // le choix de l'autre
      let theirs = null; const t0 = Date.now();
      if (test) { await wait(300); theirs = S === me ? { x: rand(-0.9, 0.9), h: rand(0, 0.9) } : { x: rand(-1, 1), h: rand(0, 0.9), p: rand(0.3, 1) }; }
      else while (alive() && !(theirs = get(`k${k}/${other}`)) && Date.now() - t0 < 20000) await wait(60);
      if (!alive()) return null;
      if (!theirs) return null; // l'autre est parti
      st.phase = 'show';
      const res = S === me ? resolve(st.choice, theirs) : resolve(theirs, st.choice);
      st.res = res; st.anim = 0; (root.__pen ||= []).push([k, S, res.goal, JSON.stringify(st.choice), JSON.stringify(theirs)]); // pour les tests
      await wait(600);
      if (res.goal) goals[S]++;
      shots[S].push(res.goal);
      const corner = res.goal && Math.abs(res.x) > 0.7 && res.h > 0.65;
      st.big = res.goal ? (corner ? 'LUCARNE !' : 'BUT !') : res.miss ? (res.h > 1 ? 'AU-DESSUS !' : 'À CÔTÉ !') : 'ARRÊTÉ !';
      st.bigC = res.goal ? '#ffd54d' : res.miss ? '#ffffff' : '#7fd6ff';
      st.msg = res.goal ? `${names[S]} marque !` : res.miss ? `${names[S]} rate la cage…` : `${names[K]} arrête le tir ! 🧤`;
      await wait(1300);
    }
  } finally { stop(); }
  return { mine: goals[me], theirs: goals[other] };
}
