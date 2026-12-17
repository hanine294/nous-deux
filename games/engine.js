// Outils communs aux mini-jeux : toile plein écran, boucle d'animation, gestes, petits dessins.
export function stage(root) {
  const cv = document.createElement('canvas');
  root.appendChild(cv);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = root.clientWidth, H = root.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  cv.style.touchAction = 'none';
  let g = cv.getContext('2d'); g.scale(dpr, dpr);
  if (REC) { REC.W = W; REC.H = H; g = recorded(g); }
  return { cv, g, W, H };
}

// ---------- Enregistrement de l'écran (pour que l'autre regarde la partie en direct) ----------
// On note chaque ordre de dessin, puis l'autre téléphone les redessine sur sa propre toile.
let REC = null;
export function startRecording() { REC = { ops: [], last: null, lastAt: 0, W: 0, H: 0, grads: 0, seq: 0 }; return REC; }
export function stopRecording() { REC = null; }
const SKIP = new Set(['measureText', 'getImageData', 'isPointInPath', 'getLineDash', 'getTransform', 'scale', 'setTransform', 'resetTransform']);
const r1 = (v) => (typeof v === 'number' ? (Math.abs(v) < 10 ? Math.round(v * 100) / 100 : Math.round(v)) : v);
// noms courts pour que chaque image soit petite (elle passe plus vite)
const NAMES = ['fillRect', 'beginPath', 'arc', 'fill', 'stroke', 'moveTo', 'lineTo', 'fillText', 'save', 'restore', 'ellipse', 'closePath', 'roundRect', 'drawImage', 'translate', 'rotate', 'strokeText', 'rect', 'clip', 'setLineDash', 'bezierCurveTo', 'quadraticCurveTo', 'strokeRect', 'clearRect', 'arcTo'];
const CODE = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const enc = (v) => (v && typeof v === 'object' ? (v._k ? { i: v._k } : v._g != null ? { g: v._g } : Array.isArray(v) ? v.map(r1) : null) : r1(v));
// Un dessin lourd mais toujours pareil (ex. la cible des fléchettes) : on envoie juste son nom
const PAINTERS = {};
export function painter(name, fn) {
  PAINTERS[name] = fn;
  return (g, ...args) => { const raw = g.__raw; if (raw && REC) { REC.ops.push(['P', name, ...args.map(r1)]); return fn(raw, ...args); } return fn(g, ...args); };
}
function recorded(g) {
  return new Proxy(g, {
    get(t, p) {
      if (p === '__raw') return t;
      const v = t[p];
      if (typeof v !== 'function') return v;
      if (SKIP.has(p)) return v.bind(t);
      return (...a) => {
        const out = t[p](...a);
        const R = REC; if (!R) return out;
        if (p === 'createLinearGradient' || p === 'createRadialGradient') {
          const id = out._g = R.grads++;
          R.ops.push(['G', id, p, ...a.map(r1)]);
          const add = out.addColorStop.bind(out);
          out.addColorStop = (o, c) => { REC?.ops.push(['S', id, r1(o), c]); add(o, c); };
        } else {
          // un fond opaque qui couvre tout l'écran = une nouvelle image
          if ((p === 'clearRect' || (p === 'fillRect' && !String(t.fillStyle).startsWith('rgba'))) && a[0] <= 0 && a[1] <= 0 && a[2] >= R.W && a[3] >= R.H) R.ops = keepState(R.ops);
          R.ops.push([CODE[p] ?? p, ...a.map(enc)]);
        }
        return out;
      };
    },
    set(t, p, v) {
      t[p] = v; const R = REC; if (!R) return true;
      const e = enc(v), k = JSON.stringify(e);
      // même réglage que juste avant dans cette image : inutile de le renvoyer
      if (R.cur?.[p] === k && R.curOps === R.ops) return true;
      if (R.curOps !== R.ops) { R.cur = {}; R.curOps = R.ops; }
      R.cur[p] = k; R.ops.push(['=', p, e]); return true;
    },
  });
}
// Nouvelle image : on jette les dessins d'avant, mais on garde les réglages (couleurs, dégradés…)
function keepState(ops) {
  const last = {}, out = [];
  for (const op of ops) { if (op[0] === 'G' || op[0] === 'S') out.push(op); else if (op[0] === '=') last[op[1]] = op; }
  return out.concat(Object.values(last));
}
function frameStart() { if (REC) { REC.ops = []; } }
function frameEnd() { if (REC) { REC.last = REC.ops; REC.ops = REC.ops.slice(); REC.lastAt = performance.now(); REC.seq++; } }
// Ce qu'on envoie : la dernière image complète, ou ce qui est dessiné hors animation (compte à rebours, fin)
export function recFrame() {
  if (!REC) return null;
  const loose = performance.now() - REC.lastAt > 200;
  const ops = loose ? REC.ops.slice(-1500) : REC.last;
  return ops ? { W: REC.W, H: REC.H, ops } : null;
}
// Rejouer une image reçue sur une toile
export function replay(cv, f, imgs) {
  if (!f?.ops) return;
  const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const g = cv.getContext('2d'), k = Math.min(W / f.W, H / f.H), grads = {};
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fff6f8'; g.fillRect(0, 0, cv.width, cv.height);
  g.setTransform(dpr * k, 0, 0, dpr * k, dpr * (W - f.W * k) / 2, dpr * (H - f.H * k) / 2);
  g.save(); g.beginPath(); g.rect(0, 0, f.W, f.H); g.clip();
  const dec = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? (v.i ? imgs[v.i] : v.g != null ? grads[v.g] : v) : v);
  for (const op0 of f.ops) {
    const op = typeof op0[0] === 'number' ? [NAMES[op0[0]], ...op0.slice(1)] : op0;
    try {
      if (op[0] === '=') g[op[1]] = dec(op[2]);
      else if (op[0] === 'G') grads[op[1]] = g[op[2]](...op.slice(3));
      else if (op[0] === 'S') grads[op[1]]?.addColorStop(op[2], op[3]);
      else if (op[0] === 'P') { g.save(); PAINTERS[op[1]]?.(g, ...op.slice(2)); g.restore(); }
      else if (op[0] === 'drawImage') { const im = dec(op[1]); if (im?.complete) g.drawImage(im, ...op.slice(2)); }
      else if (typeof g[op[0]] === 'function') g[op[0]](...op.slice(1).map(dec));
    } catch { /* un ordre inconnu : on passe */ }
  }
  g.restore();
}

export function loop(step) {
  let last = performance.now(), stopped = false;
  const f = (t) => {
    if (stopped) return;
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    frameStart();
    const r = step(dt); frameEnd();
    if (r === false) { stopped = true; return; }
    requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
  return () => (stopped = true);
}

const pos = (cv, e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
export function onTap(cv, cb) { cv.addEventListener('pointerdown', (e) => cb(...pos(cv, e))); }
export function onDrag(cv, { down, move, up }) {
  let on = false;
  cv.addEventListener('pointerdown', (e) => { on = true; cv.setPointerCapture(e.pointerId); down?.(...pos(cv, e)); });
  cv.addEventListener('pointermove', (e) => on && move?.(...pos(cv, e)));
  const end = (e) => { if (on) { on = false; up?.(...pos(cv, e)); } };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
}
// Glisser : renvoie le vecteur entre le début et la fin du geste
export function onSwipe(cv, cb) {
  let s = null;
  onDrag(cv, { down: (x, y) => (s = { x, y, t: performance.now() }), up: (x, y) => s && cb(x - s.x, y - s.y, (performance.now() - s.t) / 1000, s.x, s.y) });
}

export function hud(g, W, left, right) {
  g.save(); g.font = '700 18px ui-rounded, system-ui, sans-serif'; g.fillStyle = '#3b2a35'; g.textBaseline = 'top';
  g.textAlign = 'left'; g.fillText(left, 16, 14);
  if (right) { g.textAlign = 'right'; g.fillText(right, W - 16, 14); }
  g.restore();
}
export function bigText(g, W, H, t, sub) {
  g.save(); g.textAlign = 'center'; g.fillStyle = '#3b2a35';
  g.font = '800 30px ui-rounded, system-ui, sans-serif'; g.fillText(t, W / 2, H / 2 - 10);
  if (sub) { g.font = '600 16px ui-rounded, system-ui, sans-serif'; g.fillStyle = '#9a8592'; g.fillText(sub, W / 2, H / 2 + 22); }
  g.restore();
}
export function emoji(g, e, x, y, size) {
  g.save(); g.font = `${size}px system-ui, "Apple Color Emoji", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(e, x, y); g.restore();
}
export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Petit compte à rebours 3-2-1 avant de jouer
export async function countdown(g, W, H, draw) {
  for (const n of ['3', '2', '1', 'Go !']) {
    frameStart(); draw?.(); g.save(); g.fillStyle = '#ffffffb0'; g.fillRect(0, 0, W, H); g.restore();
    bigText(g, W, H, n); await wait(650);
  }
}

export function svgImage(svg) {
  const img = new Image();
  if (!svg.includes('xmlns=')) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  return img;
}
export function tagImage(img, k) { img._k = k; return img;
}
export function roundRect(g, x, y, w, h, r, fill, stroke) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 3; g.stroke(); }
}
