// Jeux À DEUX : l'un ne peut pas avancer sans l'autre.
// Chaque jeu : { id, emoji, name, desc, chat, init(seed, roles) -> état de départ, run(api) }.
// api : root, role, host, them, g (état partagé à jour), set(patch), setPath(chemin, valeur), onChange(cb), end(résultat), every(ms, fn)
const INK = '#141014';
import { THEMES, THEME_NAMES, CLUES } from '../wordbank.js';
import { treats } from './treats.js';
import { hockey } from './hockey.js';
import { four, archery, foot } from './plato.js';
import { crossword, spell } from './letters.js';
import { hide } from './hide.js';
import { golf } from './golf.js';
export function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const html = (root, s) => { root.innerHTML = s; return root; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const timerText = (endAt) => `⏱ ${Math.max(0, Math.ceil((endAt - Date.now()) / 1000))} s`;
const shuffle = (a, r) => a.map((v) => [r(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- 1. LE GUIDE ET L'EXPLORATEUR ----------
// Labyrinthe plus grand à chaque partie. L'explorateur ne voit que les cases autour de lui.
// Il faut d'abord ramasser la clé 🔑 pour ouvrir la sortie. Des fantômes 👻 patrouillent : les toucher renvoie au départ.
// Le guide voit tout et peut toucher la carte pour poser un repère ✨ que l'explorateur voit même dans le noir.
const N = 8;
function makeMaze(seed, n = N) {
  const r = rng(seed), walls = Array(n * n).fill(15), seen = new Set([0]), stack = [0]; // bits : 1 haut, 2 droite, 4 bas, 8 gauche
  const dirs = [[0, -1, 1, 4], [1, 0, 2, 8], [0, 1, 4, 1], [-1, 0, 8, 2]];
  while (stack.length) {
    const c = stack.at(-1), x = c % n, y = Math.floor(c / n);
    const opts = dirs.filter(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < n && ny < n && !seen.has(ny * n + nx); });
    if (!opts.length) { stack.pop(); continue; }
    const [dx, dy, b, ob] = opts[Math.floor(r() * opts.length)], k = (y + dy) * n + x + dx;
    walls[c] &= ~b; walls[k] &= ~ob; seen.add(k); stack.push(k);
  }
  // quelques passages en plus : plusieurs chemins possibles (plus dur de s'orienter)
  for (let i = 0; i < n; i++) { const c = Math.floor(r() * n * n), x = c % n; if (x < n - 1 && (walls[c] & 2)) { walls[c] &= ~2; walls[c + 1] &= ~8; } }
  return walls;
}
const mzNext = (walls, n, c) => [[0, -1, 1], [1, 0, 2], [0, 1, 4], [-1, 0, 8]].filter(([, , b]) => !(walls[c] & b)).map(([dx, dy]) => c + dy * n + dx);
function mzFar(walls, n, from) { const d = new Map([[from, 0]]), q = [from]; while (q.length) { const c = q.shift(); for (const k of mzNext(walls, n, c)) if (!d.has(k)) { d.set(k, d.get(c) + 1); q.push(k); } } return d; }
export const maze = {
  id: 'maze', emoji: '🗺️', name: "Le guide et l'explorateur", desc: "L'un voit la carte, l'autre avance dans le noir. Clé, fantômes, repères.",
  chat: ['⬆️', '⬇️', '⬅️', '➡️', '🛑 Stop', '👻 Attention !', '🔑 La clé', '↩️ Reviens', '👍', '❌'],
  init: (seed, count) => {
    const lvl = Math.min(5, count), n = 8 + lvl, walls = makeMaze(seed, n), r = rng(seed + 7);
    const d0 = mzFar(walls, n, 0), far = [...d0.entries()].sort((x, y) => y[1] - x[1]);
    const goal = far[0][0];
    // la clé : loin du départ ET de la sortie
    const dg = mzFar(walls, n, goal), key = [...d0.keys()].filter((c) => c !== goal && c !== 0).sort((x, y) => (Math.min(d0.get(y), dg.get(y)) - Math.min(d0.get(x), dg.get(x))))[0];
    // fantômes : chacun fait des allers-retours sur un bout de couloir
    const ghosts = [];
    for (let i = 0; i < 1 + Math.floor((lvl + 1) / 2); i++) {
      let c = Math.floor(r() * n * n); while (d0.get(c) < 4 || c === goal || c === key) c = Math.floor(r() * n * n);
      const path = [c]; for (let k = 0; k < 4 + Math.floor(r() * 3); k++) { const nx = mzNext(walls, n, path.at(-1)).filter((x) => !path.includes(x)); if (!nx.length) break; path.push(nx[Math.floor(r() * nx.length)]); }
      ghosts.push({ path, speed: 1300 - lvl * 120 - Math.floor(r() * 200) });
    }
    return { n, walls, pos: 0, goal, key, hasKey: 0, ghosts, start: Date.now(), guide: count % 2 ? 'b' : 'a', endAt: Date.now() + (150 + lvl * 15) * 1000, ping: null, oops: 0, lvl: lvl + 1 };
  },
  run(api) {
    const guide = api.g.guide === api.role, n = api.g.n || N;
    html(api.root, `<div class="gpanel mz"><p class="mz-role"><b>${guide ? `🧭 Tu es le guide : tu vois tout. Guide ${esc(api.them)} !` : `🔦 Tu explores dans le noir : écoute ${esc(api.them)} !`}</b></p>
      <div class="mz-hud"><span id="cm-t"></span><span id="cm-k"></span><span id="cm-o"></span></div>
      <canvas width="340" height="340" class="gcanvas mz-cv" id="cm-c"></canvas>
      ${guide ? '<p class="muted small center">Touche la carte pour poser un repère ✨ que l’explorateur voit.</p>' : `<div class="pad mz-pad"><button data-d="0">⬆️</button><div><button data-d="3">⬅️</button><button data-d="1">➡️</button></div><button data-d="2">⬇️</button></div>`}</div>`);
    const cv = api.root.querySelector('#cm-c'), g = cv.getContext('2d'), S = 340 / n;
    const ghostAt = (gh) => { const L = gh.path.length; if (L < 2) return gh.path[0]; const k = Math.floor((Date.now() - api.g.start) / gh.speed) % (2 * L - 2); return gh.path[k < L ? k : 2 * L - 2 - k]; };
    let pos = api.g.pos, last = 0, safeUntil = 0;
    const xy = (c) => [c % n, Math.floor(c / n)];
    const draw = () => {
      const G = api.g, walls = G.walls; if (!walls || !cv.isConnected) return;
      if (!guide) pos = Math.abs(Date.now() - last) < 600 ? pos : G.pos; else pos = G.pos;
      const [px, py] = xy(pos), t = Date.now();
      g.fillStyle = '#efe4d2'; g.fillRect(0, 0, 340, 340);
      for (let c = 0; c < n * n; c++) {
        const [x, y] = xy(c), X = x * S, Y = y * S;
        const near = Math.abs(x - px) <= 1 && Math.abs(y - py) <= 1;
        const visible = guide || near;
        if (!visible) { g.fillStyle = '#1d1726'; g.fillRect(X, Y, S + 0.5, S + 0.5); continue; }
        g.fillStyle = (x + y) % 2 ? '#f6ecdc' : '#efe2cc'; g.fillRect(X, Y, S, S);
        g.strokeStyle = '#5a3d2b'; g.lineWidth = Math.max(3, S * 0.12); g.lineCap = 'round'; g.beginPath();
        const w = walls[c];
        if (w & 1) { g.moveTo(X, Y); g.lineTo(X + S, Y); } if (w & 2) { g.moveTo(X + S, Y); g.lineTo(X + S, Y + S); }
        if (w & 4) { g.moveTo(X, Y + S); g.lineTo(X + S, Y + S); } if (w & 8) { g.moveTo(X, Y); g.lineTo(X, Y + S); }
        g.stroke();
      }
      g.font = `${S * 0.72}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
      const show = (c) => guide || (Math.abs(xy(c)[0] - px) <= 1 && Math.abs(xy(c)[1] - py) <= 1);
      const at = (c, e) => { const [x, y] = xy(c); g.fillText(e, x * S + S / 2, y * S + S / 2 + 1); };
      if (show(G.goal)) at(G.goal, G.hasKey ? '🚪' : '🔒');
      if (!G.hasKey && show(G.key)) at(G.key, '🔑');
      (G.ghosts || []).forEach((gh) => { const c = ghostAt(gh); if (show(c)) { g.globalAlpha = 0.75 + 0.25 * Math.sin(t / 200); at(c, '👻'); g.globalAlpha = 1; } });
      if (G.ping && t - G.ping.at < 4000) { const [x, y] = xy(G.ping.c); g.strokeStyle = '#ffd54d'; g.lineWidth = 4; g.beginPath(); g.arc(x * S + S / 2, y * S + S / 2, S * (0.35 + 0.15 * Math.sin(t / 120)), 0, 7); g.stroke(); at(G.ping.c, '✨'); }
      at(pos, '🐱');
      if (!guide) { // halo de lampe torche
        const grd = g.createRadialGradient(px * S + S / 2, py * S + S / 2, S * 1.3, px * S + S / 2, py * S + S / 2, S * 2.6);
        grd.addColorStop(0, '#00000000'); grd.addColorStop(1, '#00000088'); g.fillStyle = grd; g.fillRect(0, 0, 340, 340);
      }
      api.root.querySelector('#cm-k').textContent = G.hasKey ? '🔑 clé trouvée !' : '🔑 trouve la clé';
      api.root.querySelector('#cm-o').textContent = `👻 touché : ${G.oops || 0}`;
    };
    const move = (d) => {
      const G = api.g, w = G.walls[pos];
      if (w & [1, 2, 4, 8][d]) { navigator.vibrate?.(60); cv.classList.remove('bump'); void cv.offsetWidth; cv.classList.add('bump'); return; }
      const [x, y] = xy(pos), np = (y + [-1, 0, 1, 0][d]) * n + x + [0, 1, 0, -1][d];
      pos = np; last = Date.now(); api.setPath('pos', np);
      if (np === G.key && !G.hasKey) api.setPath('hasKey', 1);
      if (np === G.goal) { if (G.hasKey || np === G.key) api.end({ win: true, text: `Orange est sorti ! 🐟 (${G.oops || 0} fantôme${(G.oops || 0) > 1 ? 's' : ''} touché${(G.oops || 0) > 1 ? 's' : ''})` }); }
      draw();
    };
    api.root.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => move(+b.dataset.d)));
    if (!guide) {
      // glisser sur la carte = avancer aussi
      let s0 = null; cv.style.touchAction = 'none';
      cv.addEventListener('pointerdown', (e) => (s0 = [e.clientX, e.clientY]));
      cv.addEventListener('pointerup', (e) => { if (!s0) return; const dx = e.clientX - s0[0], dy = e.clientY - s0[1]; s0 = null; if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0); });
    } else cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * n), y = Math.floor(((e.clientY - r.top) / r.height) * n); api.setPath('ping', { c: y * n + x, at: Date.now() }); });
    api.onChange(draw); draw();
    api.every(150, () => {
      if (!cv.isConnected) return;
      draw();
      api.root.querySelector('#cm-t').textContent = timerText(api.g.endAt);
      // l'explorateur vérifie lui-même s'il touche un fantôme
      if (!guide && api.g.walls && Date.now() - safeUntil > 0) for (const gh of api.g.ghosts || []) if (ghostAt(gh) === pos && pos !== 0) {
        pos = 0; last = Date.now(); safeUntil = Date.now() + 2000; api.setPath('pos', 0); api.setPath('oops', (api.g.oops || 0) + 1); navigator.vibrate?.(200); break;
      }
      if (api.host && Date.now() > api.g.endAt) api.end({ win: false, text: 'Temps écoulé… Orange est perdu 😿' });
    });
  },
};

// ---------- 2. LES LEVIERS ----------
// Deux couloirs, un pour chacun. Chaque plaque a une COULEUR : elle ouvre la porte de la même couleur chez l'autre.
// 🟡 plaque = ouvert tant qu'on reste dessus, ⏱️ = ouvert 5 s après l'avoir quittée, 🔘 interrupteur = ouvert pour de bon.
// ⚡ les lasers clignotent : passer quand ils sont allumés renvoie au dernier drapeau 🚩. 3 niveaux, de plus en plus longs.
const LV_COL = ['#ff5d73', '#4d9dff', '#3cc47c', '#ffb020', '#a970ff', '#ff7ad9', '#20c4c4', '#9b6b3c'];
function makeLevers(seed, count, level) {
  const r = rng(seed + level * 101); r(); r();
  const gates = 3 + level + Math.min(2, Math.floor(count / 2));
  const L = { a: ['.'], b: ['.'] };
  const floor = (lane, k) => { for (let i = 0; i < k; i++) L[lane].push(level >= 1 && r() < 0.18 + level * 0.1 && L[lane].at(-1) === '.' ? 'L' : '.'); };
  for (let i = 0; i < gates; i++) {
    const owner = i % 2 ? 'b' : 'a', o = owner === 'a' ? 'b' : 'a', id = `${level}x${i}`;
    const kind = r() < 0.2 ? 'S' : r() < 0.45 + level * 0.1 ? 'P' : 'T';
    floor(o, 1 + Math.floor(r() * 2)); L[o].push(kind + id);
    floor(owner, 1 + Math.floor(r() * 2)); L[owner].push('D' + id);
    if (i % 3 === 2) { L.a.push('C'); L.b.push('C'); }
  }
  floor('a', 2); floor('b', 2); L.a.push('F'); L.b.push('F');
  return L;
}
const lvColor = (id) => LV_COL[+String(id).split('x')[1] % LV_COL.length];
export const levers = {
  id: 'levers', emoji: '🚪', name: 'Les leviers', desc: 'Ta plaque de couleur ouvre SA porte de la même couleur, et inversement.',
  chat: ['⏳ Attends', '✅ Vas-y', '🟡 Je suis sur la plaque', '🚪 C\'est ouvert ?', '⚡ Attention laser', '🏃 Dépêche-toi', '👍'],
  init: (seed, count) => ({ seed, count, level: 0, levels: 3, lanes: makeLevers(seed, count, 0), pos: { a: 0, b: 0 }, cp: { a: 0, b: 0 }, start: Date.now(), endAt: Date.now() + 300000, zaps: 0 }),
  run(api) {
    const me = api.role, o = me === 'a' ? 'b' : 'a';
    html(api.root, `<div class="gpanel lv2"><div class="lv-hud"><b id="lv-t"></b><span id="lv-time"></span></div>
      <p class="lv-help">Avance jusqu'au 🏁. Une plaque ouvre la porte <b>de la même couleur</b> dans le couloir de l'autre.</p>
      <div class="lv-lane-name"><span>${esc(api.them)}</span><i id="lv-po"></i></div><div class="lv-lane" id="lv-o"></div>
      <div class="lv-lane-name"><span>Toi</span><i id="lv-pm"></i></div><div class="lv-lane mine" id="lv-m"></div>
      <div id="lv-msg" class="kmsg"></div>
      <div class="row lv-ctrl"><button data-m="-1" class="bigbtn">⬅️</button><button data-m="1" class="bigbtn">➡️</button></div>
      <div class="lv-legend"><span>🟡 reste dessus</span><span>⏱️ ouvert 5 s</span><span>🔘 ouvert pour de bon</span><span>⚡ laser qui clignote</span><span>🚩 sauvegarde</span></div></div>`);
    const lanes = () => api.g.lanes || { a: [], b: [] };
    const laserOn = (i) => Math.floor((Date.now() - api.g.start) / 1400 + i * 0.37) % 2 === 0;
    // minuteries : chacun compte les 5 s avec SA propre horloge, à partir du moment où il voit l'info arriver
    const seenTm = { ...(api.g.tm || {}) }, localTm = {};
    const watchTm = () => { for (const [k, v] of Object.entries(api.g.tm || {})) if (v && seenTm[k] !== v) { seenTm[k] = v; localTm[k] = Date.now() + 5000; } };
    const openSet = () => {
      const g = api.g, L = lanes(), open = new Set(Object.keys(g.sw || {}).filter((k) => g.sw[k]));
      for (const [k, until] of Object.entries(localTm)) if (until > Date.now()) open.add(k);
      for (const r of ['a', 'b']) { const p = r === me ? myPos() : g.pos?.[r]; const c = L[r][p]; if (c && /^[PT]/.test(c)) open.add(c.slice(1)); }
      return open;
    };
    let pos = null, lastMove = 0;
    const myPos = () => (pos != null && Date.now() - lastMove < 1500 ? pos : api.g.pos?.[me] || 0);
    const tile = (c, i, open, who) => {
      let cls = 'lt', ico = '', st = '';
      if (c === 'F') ico = '🏁'; else if (c === 'C') ico = '🚩';
      else if (c === 'L') { const on = laserOn(i); cls += on ? ' laser on' : ' laser'; ico = on ? '⚡' : '·'; }
      else if (c[0] === 'D') { const id = c.slice(1), op = open.has(id); cls += op ? ' door open' : ' door'; st = `--k:${lvColor(id)}`; ico = op ? '' : '🚪'; }
      else { const id = c.slice(1); cls += ' plate'; st = `--k:${lvColor(id)}`; ico = c[0] === 'P' ? '🟡' : c[0] === 'T' ? (localTm[id] > Date.now() ? Math.ceil((localTm[id] - Date.now()) / 1000) : '⏱️') : api.g.sw?.[id] ? '✅' : '🔘'; }
      return `<div class="${cls}" style="${st}">${ico}${who ? `<b class="lv-who">${who}</b>` : ''}</div>`;
    };
    const lane = (r, p) => {
      const L = lanes()[r] || [], open = openSet(), from = Math.max(0, Math.min(L.length - 9, p - 3));
      return L.slice(from, from + 9).map((c, k) => tile(c, from + k, open, from + k === p ? (r === 'a' ? '👧🏾' : '👦🏾') : '')).join('');
    };
    const prog = (r, p) => { const n = (lanes()[r] || []).length - 1; return `${Math.round((p / Math.max(1, n)) * 100)} %`; };
    const draw = () => {
      const g = api.g; if (!api.root.querySelector('#lv-t')) return;
      watchTm();
      api.root.querySelector('#lv-t').textContent = `Niveau ${g.level + 1} / ${g.levels}`;
      api.root.querySelector('#lv-time').textContent = `${timerText(g.endAt)} · ⚡ ${g.zaps || 0}`;
      api.root.querySelector('#lv-m').innerHTML = lane(me, myPos());
      api.root.querySelector('#lv-o').innerHTML = lane(o, g.pos?.[o] || 0);
      api.root.querySelector('#lv-pm').textContent = prog(me, myPos());
      api.root.querySelector('#lv-po').textContent = prog(o, g.pos?.[o] || 0);
    };
    const say = (t) => { const m = api.root.querySelector('#lv-msg'); if (!m) return; m.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => (m.textContent = ''), 2500); };
    let levelSeen = api.g.level;
    api.root.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => {
      const g = api.g, L = lanes()[me], cur = myPos(), dir = +b.dataset.m, np = cur + dir;
      if (np < 0 || np >= L.length) return;
      const c = L[np];
      if (c[0] === 'D' && dir > 0 && !openSet().has(c.slice(1))) { navigator.vibrate?.(60); return say(`Porte fermée ! ${api.them} doit aller sur la plaque de cette couleur.`); }
      const was = L[cur]; if (was && was[0] === 'T') api.setPath(`tm/${was.slice(1)}`, Date.now() + Math.random());
      if (c === 'L' && laserOn(np)) { const back = g.cp?.[me] || 0; pos = back; lastMove = Date.now(); api.setPath(`pos/${me}`, back); api.setPath('zaps', (g.zaps || 0) + 1); navigator.vibrate?.(200); draw(); return say('Zap ⚡ ! Retour au drapeau. Passe quand le laser est éteint.'); }
      if (c[0] === 'S') { api.setPath(`sw/${c.slice(1)}`, 1); say('Interrupteur activé : sa porte est ouverte pour de bon ✅'); }
      if (c[0] === 'P') say(`Reste ici : la porte de ${api.them} est ouverte tant que tu es dessus.`);
      if (c === 'C') api.setPath(`cp/${me}`, np);
      pos = np; lastMove = Date.now(); api.setPath(`pos/${me}`, np); draw();
      if (!checkDone({ ...g.pos, [me]: np }) && np === L.length - 1) say(`Tu es arrivé·e ! Aide ${api.them} à finir.`);
    }));
    // fin du niveau : vérifiée à chaque mouvement ET régulièrement (au cas où la position de l'autre arrive en retard)
    let doneLevel = -1;
    const checkDone = (both) => {
      const g = api.g, La = lanes();
      if (!(both.a === La.a.length - 1 && both.b === La.b.length - 1) || doneLevel === g.level) return false;
      doneLevel = g.level;
      if (g.level + 1 < g.levels) { const lvn = g.level + 1; say('Niveau réussi ! 🎉'); setTimeout(() => { if (api.g.level < lvn) api.set({ level: lvn, lanes: makeLevers(g.seed, g.count, lvn), pos: { a: 0, b: 0 }, cp: { a: 0, b: 0 } }); }, 700); }
      else api.end({ win: true, text: `Vous êtes sortis tous les deux ! 🎉 (${g.zaps || 0} zap${(g.zaps || 0) > 1 ? 's' : ''})` });
      return true;
    };
    api.onChange(() => { if (api.g.level !== levelSeen) { levelSeen = api.g.level; pos = 0; lastMove = 0; say(`Niveau ${levelSeen + 1} !`); } draw(); });
    draw();
    api.every(200, () => { if (!api.root.querySelector('#lv-t')) return; draw(); checkDone({ ...(api.g.pos || {}), [me]: myPos() }); if (api.host && Date.now() > api.g.endAt) api.end({ win: false, text: `Temps écoulé au niveau ${api.g.level + 1}…` }); });
  },
};

// ---------- 3. LE BATEAU : LA RIVIÈRE D'ORANGE ----------
// Un canoë, deux pagaies. Ramer ENSEMBLE fait foncer le bateau. Chacun ne peut tourner que de SON côté.
// 3 étapes : rivière calme, forêt dans le brouillard (un seul voit devant, il guide l'autre), rapides (le courant pousse).
// Il faut atteindre l'île avant la nuit, avec au moins un cœur.
const BT_LANES = 5, BT_GOAL = 4000, BT_STAGES = [[0, 'Rivière calme'], [1300, 'Forêt dans le brouillard'], [2700, 'Les rapides']];
function makeRiver(seed) {
  const r = rng(seed); r(); r();
  const items = [];
  for (let d = 260; d < BT_GOAL - 80; d += 95 + Math.floor(r() * 70)) {
    const st = d < 1300 ? 0 : d < 2700 ? 1 : 2, k = r();
    const lane = Math.floor(r() * BT_LANES);
    if (k < 0.34) items.push({ d, t: 'rock', l: lane });
    else if (k < 0.5) items.push({ d, t: 'log', l: Math.min(BT_LANES - 2, lane) });
    else if (k < 0.62 && st >= 1) items.push({ d, t: 'croc', l: lane });
    else if (k < 0.72) items.push({ d, t: 'swirl', l: lane });
    else if (k < 0.93) items.push({ d, t: 'fish', l: lane });
    else items.push({ d, t: 'heart', l: lane });
    if (st >= 1 && r() < 0.35) items.push({ d: d + 40, t: 'rock', l: (lane + 2 + Math.floor(r() * 2)) % BT_LANES });
  }
  return items;
}
export const boat = {
  id: 'boat', emoji: '🚣', name: "La rivière d'Orange", desc: 'Ramez ensemble pour aller vite. Chacun tourne de son côté. Brouillard, crocodiles, rapides.',
  chat: ['🚣 Rame !', '🤝 Ensemble !', '⬅️ Tourne à gauche', '➡️ Tourne à droite', '🪨 Rocher !', '🐊 Croco !', '🐟 Poisson', '⏳ Attends'],
  init: (seed) => ({ seed, lane: 2, dist: 0, speed: 40, lives: 3, fish: 0, endAt: Date.now() + 130000, row: {}, turn: {}, hits: 0, syncs: 0 }),
  run(api) {
    const me = api.role, side = me === 'a' ? 'gauche' : 'droite';
    html(api.root, `<div class="gpanel bt2"><div class="lv-hud"><b id="bt-st"></b><span id="bt-t"></span></div>
      <div class="bt-hud2"><span id="bt-l"></span><span id="bt-f"></span><span id="bt-p"></span></div>
      <canvas width="300" height="420" class="gcanvas tall bt-cv" id="bt-c"></canvas>
      <div id="bt-msg" class="kmsg"></div>
      <p class="bt-role">Tu as la pagaie de <b>${side}</b> : tu ne peux tourner que vers la ${side}.</p>
      <div class="bt-ctrl">${me === 'a' ? '<button class="bigbtn" id="bt-turn">⬅️</button>' : api.solo ? '<button class="bigbtn" id="bt-turn2">⬅️</button>' : ''}<button class="big bt-row" id="bt-row">🚣 Ramer</button>${me === 'b' ? '<button class="bigbtn" id="bt-turn">➡️</button>' : api.solo ? '<button class="bigbtn" id="bt-turn2">➡️</button>' : ''}</div></div>`);
    api.root.querySelector('#bt-turn2')?.addEventListener('click', () => api.root.dispatchEvent(new CustomEvent('solo-turn', { bubbles: true })));
    const cv = api.root.querySelector('#bt-c'), g = cv.getContext('2d'), W = 300, H = 420, BY = 340;
    const items = makeRiver(api.g.seed), dir = me === 'a' ? -1 : 1;
    const say = (t) => { const m = api.root.querySelector('#bt-msg'); if (!m) return; m.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => (m.textContent = ''), 1800); };
    const cnt = (v) => parseInt(v || '0', 10) || 0;
    let myRow = cnt(api.g.row?.[me]), myTurn = cnt(api.g.turn?.[me]), rowAnim = { a: 0, b: 0 }, seenRow = { ...(api.g.row || {}) };
    // ce que JE fais s'affiche tout de suite chez moi (sans attendre l'aller-retour)
    api.root.querySelector('#bt-row').onclick = () => { myRow++; rowAnim[me] = Date.now(); base = { ...base, dist: distNow(), corr: 0, speed: Math.min(200, base.speed + 18), at: Date.now() }; api.setPath(`row/${me}`, `${myRow}-${Math.random().toString(36).slice(2, 6)}`); };
    api.root.querySelector('#bt-turn').onclick = () => { myTurn++; api.setPath(`turn/${me}`, `${myTurn}-${Math.random().toString(36).slice(2, 6)}`); };
    // le dessin suit la position partagée en douceur (elle arrive par petits paquets)
    // l'autre téléphone n'a pas la même heure : on estime le décalage avec les envois de l'hôte (le plus petit écart vu)
    let off = null; const offs = [];
    let base = { dist: api.g.dist || 0, speed: api.g.speed || 40, at: Date.now() }, shownX = api.g.lane ?? 2, lastFxHit = 0, lastLives = api.g.lives;
    const distNow = () => { const t = (Date.now() - base.at) / 1000; return Math.min(BT_GOAL, base.dist + base.speed * t + (base.corr || 0) * Math.min(1, t / 0.6)); };
    const myLane = () => { const G = api.g; if (api.host) return G.lane; const pend = Math.max(0, myTurn - (G.ack?.[me] || 0)); return Math.max(0, Math.min(BT_LANES - 1, G.lane + dir * pend)); };
    const laneX = (l) => 30 + (l + 0.5) * ((W - 60) / BT_LANES);
    const crocLane = (it, dd) => { const k = Math.floor(dd / 55 + it.d) % 4; return Math.max(0, Math.min(BT_LANES - 1, it.l + [0, 1, 0, -1][k])); };
    const fogFor = (d) => (d > 1300 && d < 2700 ? (Math.floor((d - 1300) / 350) % 2 ? 'b' : 'a') : null);
    const stageOf = (d) => Math.max(0, BT_STAGES.filter((s) => d >= s[0]).length - 1);
    const draw = () => {
      if (!cv.isConnected) return;
      const G = api.g, d = distNow(), now = Date.now(), st = stageOf(d);
      const ml = myLane(); if (Number.isFinite(ml)) shownX += (ml - shownX) * 0.35; if (!Number.isFinite(shownX)) shownX = 2; cv.__d = d; cv.__lane = myLane(); // pour les tests
      // eau
      g.fillStyle = st === 2 ? '#4aa3d8' : st === 1 ? '#5f9fb6' : '#7cc6f2'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#ffffff55'; g.lineWidth = 2;
      for (let i = 0; i < 14; i++) { const y = ((i * 60 + d * 1.2) % (H + 60)) - 30, x = 40 + ((i * 97) % 220); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 10, y - 5, x + 20, y); g.stroke(); }
      // berges et arbres
      g.fillStyle = st === 1 ? '#4f8a4a' : '#8fd06a'; g.fillRect(0, 0, 26, H); g.fillRect(W - 26, 0, 26, H);
      g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.moveTo(26, 0); g.lineTo(26, H); g.moveTo(W - 26, 0); g.lineTo(W - 26, H); g.stroke();
      for (let i = 0; i < 8; i++) { const y = ((i * 70 + d) % (H + 70)) - 35; for (const x of [12, W - 12]) { g.fillStyle = '#2f7a3a'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.stroke(); } }
      // couloirs
      g.setLineDash([6, 10]); g.strokeStyle = '#ffffff40'; g.lineWidth = 2;
      for (let l = 1; l < BT_LANES; l++) { const x = 30 + l * ((W - 60) / BT_LANES); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      g.setLineDash([]);
      // objets
      g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const it of items) {
        if ((G.got || {})[it.d + it.t]) continue;
        const y = BY - (it.d - d); if (y < -40 || y > H + 40) continue;
        const x = laneX(it.t === 'croc' ? crocLane(it, d) : it.l);
        if (it.t === 'rock') { g.fillStyle = '#8b8b95'; g.beginPath(); g.ellipse(x, y, 20, 15, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#ffffff55'; g.beginPath(); g.ellipse(x - 6, y - 5, 6, 3, -0.5, 0, 7); g.fill(); }
        else if (it.t === 'log') { const x2 = laneX(it.l + 1); g.fillStyle = '#9b6b3c'; g.beginPath(); g.roundRect(x - 22, y - 10, x2 - x + 44, 20, 10); g.fill(); g.stroke(); g.beginPath(); g.arc(x2 + 16, y, 7, 0, 7); g.stroke(); }
        else if (it.t === 'swirl') { g.strokeStyle = '#ffffffcc'; g.lineWidth = 3; g.beginPath(); for (let a = 0; a < 12; a += 0.3) { const rr = 2 + a * 1.6, aa = a + now / 200; g.lineTo(x + rr * Math.cos(aa), y + rr * Math.sin(aa) * 0.6); } g.stroke(); g.strokeStyle = INK; }
        else { g.font = '28px system-ui'; g.fillText({ fish: '🐟', heart: '❤️', croc: '🐊' }[it.t], x, y); }
      }
      // île d'arrivée
      const iy = BY - (BT_GOAL - d); if (iy > -80) { g.fillStyle = '#f3d98b'; g.beginPath(); g.ellipse(W / 2, iy - 30, 120, 40, 0, 0, 7); g.fill(); g.stroke(); g.font = '40px system-ui'; g.fillText('🏝️', W / 2, iy - 40); }
      // le canoë
      const bx = laneX(shownX), hitFx = now - lastFxHit < 600;
      g.save(); g.translate(bx, BY); if (hitFx) g.rotate(Math.sin(now / 40) * 0.15);
      g.fillStyle = '#c0703a'; g.beginPath(); g.ellipse(0, 0, 17, 40, 0, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#7a4320'; g.beginPath(); g.ellipse(0, 0, 10, 30, 0, 0, 7); g.fill();
      g.fillStyle = '#9aa0a8'; g.beginPath(); g.arc(0, -16, 7, 0, 7); g.fill(); g.stroke(); // Orange devant
      g.fillStyle = '#5a3a2a'; g.beginPath(); g.arc(0, 2, 7, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(0, 18, 7, 0, 7); g.fill(); g.stroke();
      for (const [r, sx] of [['a', -1], ['b', 1]]) { const k = Math.max(0, 1 - (now - rowAnim[r]) / 400); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(sx * 8, r === 'a' ? 2 : 18); g.lineTo(sx * (26 + 8 * k), (r === 'a' ? 2 : 18) - 14 + 30 * k); g.stroke(); if (k > 0) { g.fillStyle = '#ffffffaa'; g.beginPath(); g.arc(sx * 30, 10, 6 * k + 2, 0, 7); g.fill(); } }
      g.restore(); g.strokeStyle = INK; g.lineWidth = 3;
      // brouillard : seul l'autre voit devant
      const fog = fogFor(d);
      if (fog === me && !api.solo) { const gr = g.createLinearGradient(0, 0, 0, BY - 40); gr.addColorStop(0, '#dfe6ee'); gr.addColorStop(0.85, '#dfe6eef0'); gr.addColorStop(1, '#dfe6ee00'); g.fillStyle = gr; g.fillRect(0, 0, W, BY - 40); g.fillStyle = INK; g.font = 'bold 15px system-ui'; g.fillText(`Brouillard ! ${api.them} voit devant : écoute-le`, W / 2, 40); }
      else if (fog && !api.solo) { g.fillStyle = '#141014aa'; g.font = 'bold 14px system-ui'; g.fillText(`${api.them} est dans le brouillard : guide-le !`, W / 2, 20); }
      if (st === 2) { g.fillStyle = '#ffffff22'; for (let i = 0; i < 6; i++) g.fillRect(30 + ((i * 53 + now / 5) % 240), ((i * 71 + d * 2) % H), 3, 22); }
      // infos
      const q = (s) => api.root.querySelector(s);
      q('#bt-st').textContent = `Étape ${st + 1}/3 · ${BT_STAGES[st][1]}`;
      q('#bt-t').textContent = G.left != null ? `⏱ ${G.left} s` : timerText(G.endAt);
      q('#bt-l').textContent = '❤️'.repeat(Math.max(0, G.lives)) + '🤍'.repeat(Math.max(0, 3 - G.lives));
      q('#bt-f').textContent = `🐟 ${G.fish || 0}`;
      q('#bt-p').textContent = `${Math.round((d / BT_GOAL) * 100)} % · ${Math.round(base.speed)} km/h`;
    };
    api.onChange(() => {
      const G = api.g;
      if (G.dist !== base.dist0 || G.speed !== base.speed0) {
        let age = 0;
        if (!api.host && G.hn) { offs.push(Date.now() - G.hn); if (offs.length > 40) offs.shift(); off = Math.min(...offs); age = Math.max(0, Math.min(1500, Date.now() - (G.hn + off) + 120)); }
        const target = Math.min(BT_GOAL, G.dist + (G.speed * age) / 1000), cur = distNow();
        // on rattrape en douceur au lieu de sauter
        // (sur un téléphone où les envois arrivent par à-coups, ça évitait les sauts : on corrige sur 0,6 s)
        const far = !(Math.abs(target - cur) <= 260) || !Number.isFinite(cur); // (au début, la position peut ne pas être encore arrivée)
        base = { dist: far ? target : cur, corr: far ? 0 : target - cur, speed: G.speed, at: Date.now(), dist0: G.dist, speed0: G.speed };
      }
      for (const r of ['a', 'b']) if (r !== me && G.row?.[r] && G.row[r] !== seenRow[r]) { seenRow[r] = G.row[r]; rowAnim[r] = Date.now(); }
      if (G.lives < lastLives) { lastFxHit = Date.now(); navigator.vibrate?.(150); }
      lastLives = G.lives;
      if (G.fx && G.fx.at !== draw.fxAt) { draw.fxAt = G.fx.at; say(G.fx.t); }
    });
    api.every(40, draw);
    if (!api.host) return;
    // ---- L'hôte fait avancer le bateau et partage le résultat ----
    const done = { row: { a: cnt(api.g.row?.a), b: cnt(api.g.row?.b) }, turn: { a: cnt(api.g.turn?.a), b: cnt(api.g.turn?.b) } }, rowAt = { a: 0, b: 0 }, turnAt = { a: 0, b: 0 }, pending = {};
    let dist = api.g.dist, speed = api.g.speed, lane = api.g.lane, lives = api.g.lives, fish = api.g.fish || 0, got = { ...(api.g.got || {}) }, last = Date.now(), lastSend = 0, slowUntil = 0, pushAt = Date.now(), syncs = 0, hits = 0, fx = null;
    const hitAt = {};
    api.every(100, () => {
      const G = api.g, now = Date.now(), dt = Math.min(0.3, (now - last) / 1000); last = now;
      if (api.root && !cv.isConnected) return;
      // coups de pagaie (on note l'heure où on les voit arriver ici)
      for (const r of ['a', 'b']) {
        // on compte les coups (même si deux arrivent d'un coup, aucun n'est perdu)
        const nr = cnt(G.row?.[r]);
        for (; done.row[r] < nr; done.row[r]++) {
          const o = r === 'a' ? 'b' : 'a';
          if (now - rowAt[o] < 800) { speed = Math.min(280, speed + 55); syncs++; fx = { t: 'Ensemble ! 🚀', at: now }; rowAt[o] = 0; }
          else speed = Math.min(200, speed + 18);
          rowAt[r] = now;
        }
        const nt = cnt(G.turn?.[r]);
        for (; done.turn[r] < nt; done.turn[r]++) { lane = Math.max(0, Math.min(BT_LANES - 1, lane + (r === 'a' ? -1 : 1))); turnAt[r] = now; }
      }
      // courant des rapides : pousse le bateau de temps en temps
      if (dist > 2700 && now - pushAt > 2600) { pushAt = now; const p = Math.random() < 0.5 ? -1 : 1; lane = Math.max(0, Math.min(BT_LANES - 1, lane + p)); fx = { t: `Le courant pousse vers la ${p < 0 ? 'gauche' : 'droite'} 🌊`, at: now }; }
      speed = Math.max(8, speed - 45 * dt);
      if (now < slowUntil) speed = Math.min(speed, 30);
      const prev = dist; dist = Math.min(BT_GOAL, dist + speed * dt);
      for (const it of items) {
        const key = it.d + it.t; if (got[key] || it.d < prev - 12 || it.d > dist + 12) continue;
        const L = it.t === 'croc' ? crocLane(it, dist) : it.l, on = it.t === 'log' ? lane === L || lane === L + 1 : lane === L;
        if (!on) continue;
        if (it.t === 'fish') { got[key] = 1; fish++; fx = { t: '+1 poisson pour Orange 🐟', at: now }; }
        else if (it.t === 'heart') { got[key] = 1; if (lives < 3) lives++; fx = { t: '+1 cœur ❤️', at: now }; }
        else if (it.t === 'swirl') { got[key] = 1; slowUntil = now + 1500; fx = { t: 'Tourbillon ! Ça freine 🌀', at: now }; }
        else if (!hitAt[key] && !pending[key]) pending[key] = { at: now, it, L };
      }
      // un choc n'est compté qu'après 0,7 s : si l'autre avait tourné juste avant (son ordre arrive en retard), on l'annule
      for (const [key, pd] of Object.entries(pending)) {
        if (now - pd.at < 700) continue;
        delete pending[key];
        const away = pd.it.t === 'log' ? lane !== pd.L && lane !== pd.L + 1 : lane !== pd.L;
        if (away && (turnAt.a > pd.at - 700 || turnAt.b > pd.at - 700)) { fx = { t: 'Ouf, évité de justesse ! 😅', at: now }; hitAt[key] = 1; continue; }
        hitAt[key] = 1; lives--; hits++; speed = 30; fx = { t: pd.it.t === 'croc' ? 'Le crocodile ! 🐊' : 'Aïe, on a cogné ! 💥', at: now };
      }
      if (now - lastSend > 150 || fx) { lastSend = now; api.set({ dist, speed, lane, lives, fish, got, syncs, hits, hn: now, ack: { a: done.turn.a, b: done.turn.b }, left: Math.max(0, Math.ceil((G.endAt - now) / 1000)), ...(fx ? { fx } : {}) }); fx = null; }
      if (lives <= 0) api.end({ win: false, text: `Le canoë a chaviré… 🌊 (${fish} poisson${fish > 1 ? 's' : ''} repêché${fish > 1 ? 's' : ''})` });
      else if (dist >= BT_GOAL) api.end({ win: true, text: `Arrivés sur l'île ! 🏝️ ${fish} poisson${fish > 1 ? 's' : ''} pour Orange, ${syncs} coups de pagaie ensemble.` });
      else if (now > G.endAt) api.end({ win: false, text: `La nuit est tombée avant l'île… (${Math.round((dist / BT_GOAL) * 100)} %)` });
    });
  },
};

// ---------- 4. LE DESSIN À QUATRE MAINS ----------
// Une seule feuille pour vous deux. Chacun ne voit que SA MOITIÉ du modèle (gauche ou droite) en pointillés.
// Dessinez ensemble pour reproduire le modèle entier. 3 manches de plus en plus dures, des étoiles à chaque manche.
const arc = (cx, cy, r, a0, a1, n = 24, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + r * Math.cos(a), cy + ry * Math.sin(a)]; });
const PI = Math.PI;
const MODELS = [
  // faciles
  ['un cœur', () => [Array.from({ length: 41 }, (_, i) => { const t = (i / 40) * 2 * PI; return [0.5 + 0.3 * Math.pow(Math.sin(t), 3), 0.48 - (0.24 * Math.cos(t) - 0.09 * Math.cos(2 * t) - 0.04 * Math.cos(3 * t) - 0.02 * Math.cos(4 * t))]; })]],
  ['une étoile', () => [Array.from({ length: 11 }, (_, i) => { const a = -PI / 2 + (i * PI) / 5, r = i % 2 ? 0.15 : 0.36; return [0.5 + r * Math.cos(a), 0.53 + r * Math.sin(a)]; })]],
  ['un soleil', () => [arc(0.5, 0.5, 0.17, 0, 2 * PI), ...Array.from({ length: 8 }, (_, k) => { const a = (k * PI) / 4; return [[0.5 + 0.24 * Math.cos(a), 0.5 + 0.24 * Math.sin(a)], [0.5 + 0.38 * Math.cos(a), 0.5 + 0.38 * Math.sin(a)]]; })]],
  // moyens
  ['une maison', () => [[[0.2, 0.45], [0.2, 0.85], [0.8, 0.85], [0.8, 0.45], [0.2, 0.45]], [[0.12, 0.47], [0.5, 0.15], [0.88, 0.47]], [[0.42, 0.85], [0.42, 0.62], [0.58, 0.62], [0.58, 0.85]], [[0.27, 0.55], [0.36, 0.55], [0.36, 0.64], [0.27, 0.64], [0.27, 0.55]], [[0.64, 0.55], [0.73, 0.55], [0.73, 0.64], [0.64, 0.64], [0.64, 0.55]]]],
  ['un poisson', () => [arc(0.45, 0.5, 0.27, 0, 2 * PI, 30, 0.16), [[0.7, 0.5], [0.88, 0.34], [0.88, 0.66], [0.7, 0.5]], arc(0.3, 0.46, 0.03, 0, 2 * PI, 10), arc(0.48, 0.5, 0.1, -PI / 2, PI / 2, 10)]],
  ['une fleur', () => [arc(0.5, 0.4, 0.08, 0, 2 * PI, 16), ...Array.from({ length: 6 }, (_, k) => { const a = (k * PI) / 3; return arc(0.5 + 0.15 * Math.cos(a), 0.4 + 0.15 * Math.sin(a), 0.07, 0, 2 * PI, 12); }), [[0.5, 0.55], [0.5, 0.9]], arc(0.42, 0.74, 0.08, -PI / 2, PI / 2, 8, 0.04)]],
  // difficiles
  ['la tête d’Orange', () => [arc(0.5, 0.56, 0.3, 0, 2 * PI, 32, 0.26), [[0.25, 0.42], [0.24, 0.12], [0.42, 0.32]], [[0.58, 0.32], [0.76, 0.12], [0.75, 0.42]], arc(0.4, 0.52, 0.05, 0, 2 * PI, 10), arc(0.6, 0.52, 0.05, 0, 2 * PI, 10), arc(0.5, 0.66, 0.06, 0.2, PI - 0.2, 8), [[0.3, 0.62], [0.08, 0.58]], [[0.3, 0.68], [0.08, 0.72]], [[0.7, 0.62], [0.92, 0.58]], [[0.7, 0.68], [0.92, 0.72]]]],
  ['un bateau', () => [[[0.15, 0.62], [0.85, 0.62], [0.72, 0.8], [0.28, 0.8], [0.15, 0.62]], [[0.5, 0.62], [0.5, 0.12]], [[0.5, 0.15], [0.78, 0.55], [0.5, 0.55]], [[0.48, 0.2], [0.25, 0.55], [0.48, 0.55]], arc(0.3, 0.9, 0.08, PI, 2 * PI, 8, 0.03), arc(0.6, 0.9, 0.08, PI, 2 * PI, 8, 0.03)]],
  ['un cadeau', () => [[[0.2, 0.42], [0.8, 0.42], [0.8, 0.88], [0.2, 0.88], [0.2, 0.42]], [[0.15, 0.3], [0.85, 0.3], [0.85, 0.42], [0.15, 0.42], [0.15, 0.3]], [[0.5, 0.3], [0.5, 0.88]], arc(0.4, 0.22, 0.1, 0, 2 * PI, 14, 0.07), arc(0.6, 0.22, 0.1, 0, 2 * PI, 14, 0.07)]],
];
// points régulièrement espacés le long du modèle (pour compter ce qui est déjà dessiné)
function sampleModel(paths, step = 0.025) {
  const out = [];
  for (const p of paths) for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1], [x1, y1] = p[i], n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let k = 0; k < n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
  }
  return out;
}
const SK_COL = { a: '#ff4f8b', b: '#3d8bff' };
const enc36 = (pts) => pts.map(([x, y]) => Math.round(x * 999).toString(36).padStart(2, '0') + Math.round(y * 999).toString(36).padStart(2, '0')).join('');
const dec36 = (s) => { const out = []; for (let i = 0; i + 3 < (s || '').length; i += 4) out.push([parseInt(s.slice(i, i + 2), 36) / 999, parseInt(s.slice(i + 2, i + 4), 36) / 999]); return out; };
export const sketch = {
  id: 'sketch', emoji: '✏️', name: 'Le dessin à quatre mains', desc: 'Une feuille pour deux : chacun voit la moitié du modèle. Dessinez-le en entier ensemble.',
  chat: ['⬅️ Ma moitié est faite', '🎨 À toi !', '⬆️ Plus haut', '⬇️ Plus bas', '🔁 Rejoins mon trait', '✅ Fini', '😂', '👍'],
  init: (seed, count) => {
    const r = rng(seed); r(); r();
    const pick = (from) => from + Math.floor(r() * 3);
    return { round: 0, rounds: 3, models: [pick(0), pick(3), pick(6)], stars: [], phase: 'draw', endAt: Date.now() + 50000, roundAt: Date.now(), done: {} };
  },
  run(api) {
    const me = api.role, o = me === 'a' ? 'b' : 'a';
    html(api.root, `<div class="gpanel sk2"><div class="lv-hud"><b id="sk-r"></b><span id="sk-t"></span></div>
      <p class="sk-help" id="sk-h"></p>
      <div class="sk-wrap"><canvas width="600" height="600" class="sk-cv" id="sk-c"></canvas><div class="sk-half ${me === 'a' ? 'right' : 'left'}"><span>moitié de ${esc(api.them)}</span></div></div>
      <div class="sk-bar"><span class="sk-pc" id="sk-pc"></span><span id="sk-stars"></span></div>
      <div class="row"><button id="sk-undo">↩️ Mon dernier trait</button><button id="sk-done" class="big">✅ On a fini</button></div>
      <div id="sk-msg" class="kmsg"></div></div>`);
    const cv = api.root.querySelector('#sk-c'), g = cv.getContext('2d'), S = 600;
    const say = (t) => { const m = api.root.querySelector('#sk-msg'); if (!m) return; m.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => (m.textContent = ''), 2500); };
    const model = (k) => MODELS[(api.g.models || [0])[k] % MODELS.length];
    let cur = null, curKey = null, n = 0, lastSend = 0;
    const strokes = (round) => {
      const st = api.g.st?.[round] || {}, out = [];
      for (const r of ['a', 'b']) for (const [k, v] of Object.entries(st[r] || {})) if (v) out.push({ r, k, pts: dec36(v) });
      if (cur && curKey) { const i = out.findIndex((x) => x.r === me && x.k === curKey); const s = { r: me, k: curKey, pts: cur }; if (i >= 0) out[i] = s; else out.push(s); }
      return out;
    };
    const score = (round) => {
      const pts = sampleModel(model(round)[1]()), all = strokes(round).flatMap((s) => { const d = []; s.pts.forEach((p, i) => { if (i) { const q = s.pts[i - 1], m = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 0.012); for (let j = 1; j <= m; j++) d.push([q[0] + ((p[0] - q[0]) * j) / m, q[1] + ((p[1] - q[1]) * j) / m]); } else d.push(p); }); return d; });
      if (!all.length) return { cover: 0, out: 0, stars: 0 };
      const cover = pts.filter(([x, y]) => all.some(([a, b]) => Math.abs(a - x) < 0.04 && Math.abs(b - y) < 0.04 && Math.hypot(a - x, b - y) < 0.04)).length / pts.length;
      const out = all.filter(([a, b]) => !pts.some(([x, y]) => Math.hypot(a - x, b - y) < 0.07)).length / all.length;
      const val = cover - out * 0.5, stars = val >= 0.85 ? 3 : val >= 0.68 ? 2 : val >= 0.5 ? 1 : 0;
      return { cover, out, stars };
    };
    const draw = () => {
      if (!cv.isConnected) return;
      const G = api.g, round = G.round || 0, [name, mk] = model(round), paths = mk(), show = G.phase === 'show';
      g.fillStyle = '#fffdf8'; g.fillRect(0, 0, S, S);
      g.strokeStyle = '#f1e6d6'; g.lineWidth = 1; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(i * 50, 0); g.lineTo(i * 50, S); g.moveTo(0, i * 50); g.lineTo(S, i * 50); g.stroke(); }
      // le modèle : seulement ma moitié (ou tout, à la fin de la manche)
      g.save(); g.beginPath(); if (show) g.rect(0, 0, S, S); else g.rect(me === 'a' ? 0 : S / 2, 0, S / 2, S); g.clip();
      g.setLineDash([10, 10]); g.strokeStyle = show ? '#3cc47c' : '#c9b6a2'; g.lineWidth = show ? 8 : 6; g.lineCap = g.lineJoin = 'round';
      for (const p of paths) { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x * S, y * S) : g.moveTo(x * S, y * S))); g.stroke(); }
      g.restore(); g.setLineDash([]);
      // les traits des deux
      for (const s of strokes(round)) {
        g.strokeStyle = SK_COL[s.r]; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.globalAlpha = 0.85; g.beginPath();
        s.pts.forEach(([x, y], i) => (i ? g.lineTo(x * S, y * S) : g.moveTo(x * S, y * S))); if (s.pts.length === 1) g.lineTo(s.pts[0][0] * S + 0.5, s.pts[0][1] * S); g.stroke(); g.globalAlpha = 1;
      }
      // le doigt de l'autre en direct
      const pen = G.pen?.[o]; if (pen && fresh(pen)) { g.fillStyle = SK_COL[o]; g.beginPath(); g.arc(pen.x * S, pen.y * S, 12, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); }
      g.strokeStyle = '#141014'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(S / 2, 0); g.lineTo(S / 2, S); g.stroke(); g.setLineDash([]);
      const sc = score(round), q = (x) => api.root.querySelector(x);
      q('#sk-r').textContent = `Manche ${round + 1}/${G.rounds} · ${name}`;
      q('#sk-t').textContent = show ? 'Résultat' : G.left != null ? `⏱ ${G.left} s` : timerText(G.endAt);
      q('#sk-h').innerHTML = show ? `Voilà le modèle en entier ! ${'⭐'.repeat(G.stars?.[round] || 0) || 'Pas d’étoile cette fois'}` : `Dessinez <b>${name}</b>. Tu vois la moitié <b>${me === 'a' ? 'gauche' : 'droite'}</b>, ${esc(api.them)} voit l'autre. Décrivez-vous votre moitié !`;
      q('#sk-pc').textContent = `Modèle couvert : ${Math.round(sc.cover * 100)} % · traits hors modèle : ${Math.round(sc.out * 100)} %`;
      q('#sk-stars').textContent = (G.stars || []).map((s) => '⭐'.repeat(s) || '·').join(' | ');
      q('#sk-done').textContent = G.done?.[me] ? `⏳ On attend ${api.them}…` : '✅ On a fini';
    };
    const seenPen = new Map();
    const fresh = (pen) => { const s = seenPen.get(o); if (!s || s.v !== pen.at) seenPen.set(o, { v: pen.at, t: Date.now() }); return Date.now() - seenPen.get(o).t < 1500; };
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
    const push = (force) => {
      if (!cur || !curKey) return;
      if (!force && Date.now() - lastSend < 150) return;
      lastSend = Date.now(); api.setPath(`st/${api.g.round || 0}/${me}/${curKey}`, enc36(cur.length > 160 ? cur.filter((_, i) => i % 2 === 0 || i === cur.length - 1) : cur));
      const p = cur.at(-1); api.setPath(`pen/${me}`, { x: p[0], y: p[1], at: Date.now() });
    };
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', (e) => { if (api.g.phase !== 'draw') return; cv.setPointerCapture?.(e.pointerId); cur = [pos(e)]; curKey = `${Date.now().toString(36)}${n++}`; push(true); draw(); });
    cv.addEventListener('pointermove', (e) => { if (!cur) return; const p = pos(e), l = cur.at(-1); if (Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.006) { cur.push(p); push(); draw(); } });
    const up = () => { if (!cur) return; push(true); mine.push(`st/${api.g.round || 0}/${me}/${curKey}`); cur = null; curKey = null; draw(); };
    const mine = [];
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    api.root.querySelector('#sk-undo').onclick = () => { const k = mine.pop(); if (k) { api.setPath(k, null); draw(); } };
    api.root.querySelector('#sk-done').onclick = () => { if (api.g.phase === 'draw') api.setPath(`done/${me}`, (api.g.round || 0) + 1); };
    api.onChange(draw); api.every(120, draw);
    if (!api.host) return;
    // l'hôte gère les manches (temps compté avec SON horloge, et partagé en secondes restantes)
    let endAt = Date.now() + 50000, phase = 'draw', showUntil = 0, sentLeft = null;
    api.every(250, () => {
      if (!cv.isConnected) return;
      const G = api.g, round = G.round || 0, now = Date.now();
      if (phase === 'draw') {
        const left = Math.max(0, Math.ceil((endAt - now) / 1000));
        if (left !== sentLeft) { sentLeft = left; api.setPath('left', left); }
        const bothDone = G.done?.a === round + 1 && G.done?.b === round + 1;
        if (left <= 0 || bothDone) {
          const sc = score(round); phase = 'show'; showUntil = now + 4500;
          api.set({ phase: 'show', stars: [...(G.stars || []), sc.stars].slice(0, round + 1) });
        }
      } else if (now > showUntil) {
        if (round + 1 < G.rounds) { phase = 'draw'; endAt = now + 50000 + round * 10000; sentLeft = null; api.set({ round: round + 1, phase: 'draw', done: { a: 0, b: 0 } }); }
        else { const tot = (G.stars || []).reduce((x, y) => x + y, 0); api.end({ win: tot >= 5, text: `${tot} étoile${tot > 1 ? 's' : ''} sur 9 ${tot >= 5 ? '🎨 Vous êtes de vrais artistes !' : '(il en fallait 5)'}` }); }
      }
    });
  },
};

// ---------- 5. LE COFFRE ----------
// 3 serrures à ouvrir à deux, chacun a ce qui manque à l'autre :
// 1) Le code en fruits : chacun voit 2 chiffres du code en fruits, et la légende qui sert à l'autre.
// 2) Les fils : l'un voit les fils, l'autre a le manuel qui dit lequel couper.
// 3) Les symboles : l'un voit 4 symboles sur la porte, l'autre a les colonnes et le clavier, il faut les taper dans le bon ordre.
// 3 erreurs en tout et c'est perdu. 4 minutes.
const FRUITS = ['🍎', '🍌', '🍇', '🍒', '🍓', '🍍', '🥝', '🍑', '🍋', '🥥'];
const WIRE = { r: ['rouge', '#ff4d4d'], b: ['bleu', '#3d7dff'], j: ['jaune', '#ffd21f'], w: ['blanc', '#ffffff'], n: ['noir', '#222'] };
const cnt = (w, c) => w.filter((x) => x === c).length;
const lastOf = (w, c) => w.lastIndexOf(c), firstOf = (w, c) => w.indexOf(c);
// le manuel : pour chaque nombre de fils, des règles dans l'ordre. La première qui marche donne le fil à couper.
const MANUAL = {
  4: [['S’il y a plus d’un fil rouge, coupe le DERNIER fil rouge.', (w) => (cnt(w, 'r') > 1 ? lastOf(w, 'r') : -1)],
    ['Sinon, si le dernier fil est jaune et qu’il n’y a aucun fil rouge, coupe le PREMIER fil.', (w) => (w[3] === 'j' && !cnt(w, 'r') ? 0 : -1)],
    ['Sinon, s’il y a exactement un fil bleu, coupe le PREMIER fil.', (w) => (cnt(w, 'b') === 1 ? 0 : -1)],
    ['Sinon, s’il y a plus d’un fil jaune, coupe le DERNIER fil.', (w) => (cnt(w, 'j') > 1 ? 3 : -1)],
    ['Sinon, coupe le DEUXIÈME fil.', () => 1]],
  5: [['Si le dernier fil est noir, coupe le QUATRIÈME fil.', (w) => (w[4] === 'n' ? 3 : -1)],
    ['Sinon, s’il y a exactement un fil rouge et plus d’un fil jaune, coupe le PREMIER fil.', (w) => (cnt(w, 'r') === 1 && cnt(w, 'j') > 1 ? 0 : -1)],
    ['Sinon, s’il n’y a aucun fil noir, coupe le DEUXIÈME fil.', (w) => (!cnt(w, 'n') ? 1 : -1)],
    ['Sinon, coupe le PREMIER fil.', () => 0]],
  6: [['S’il n’y a aucun fil jaune, coupe le TROISIÈME fil.', (w) => (!cnt(w, 'j') ? 2 : -1)],
    ['Sinon, s’il y a exactement un fil jaune et plus d’un fil blanc, coupe le QUATRIÈME fil.', (w) => (cnt(w, 'j') === 1 && cnt(w, 'w') > 1 ? 3 : -1)],
    ['Sinon, s’il n’y a aucun fil rouge, coupe le DERNIER fil.', (w) => (!cnt(w, 'r') ? 5 : -1)],
    ['Sinon, coupe le premier fil BLEU (s’il n’y en a pas : le QUATRIÈME fil).', (w) => (cnt(w, 'b') ? firstOf(w, 'b') : 3)]],
};
const wireAnswer = (w) => { for (const [, f] of MANUAL[w.length]) { const k = f(w); if (k >= 0) return k; } return 0; };
const SYMS = ['🌸', '🍀', '🌙', '⭐', '🔥', '💧', '🍄', '🎈', '🐚', '🍒', '⚓', '🎵'];
function makeSymbols(r) {
  for (let t = 0; t < 200; t++) {
    const cols = [0, 1, 2].map(() => shuffle(SYMS, r).slice(0, 6));
    const c = Math.floor(r() * 3), pick = shuffle(cols[c], r).slice(0, 4);
    if (cols.filter((col) => pick.every((s) => col.includes(s))).length === 1) return { cols, pick: shuffle(pick, r), order: cols[c].filter((s) => pick.includes(s)) };
  }
  return null;
}
export const safe = {
  id: 'safe', emoji: '🔐', name: 'Le coffre', desc: '3 serrures : fruits, fils à couper, symboles. Chacun a ce qui manque à l’autre.',
  chat: ['🍎', '🍌', '🍇', '🍒', '🍓', '🍍', '🥝', '🍑', '🍋', '🥥', '✂️ Lequel je coupe ?', '❓ Décris-moi', '✅ Trouvé', '👍'],
  init: (seed) => {
    const r = rng(seed); r(); r();
    const wires = Array.from({ length: 4 + Math.floor(r() * 3) }, () => 'rbjwn'[Math.floor(r() * 5)]);
    return { code: Array.from({ length: 4 }, () => Math.floor(r() * 10)), fruits: shuffle(FRUITS, r), wires, sym: makeSymbols(r), lock: 0, strikes: 0, entry: '', cut: -1, press: '', start: Date.now() };
  },
  run(api) {
    const me = api.role, them = esc(api.them);
    const viewer = { 1: 'a', 2: 'b' }; // qui voit l'objet de la serrure 2 (fils) et 3 (symboles)
    let shownLock = -1, legend = null;
    const say = (t) => { const m = api.root.querySelector('#sf-msg'); if (!m) return; m.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => (m.textContent = ''), 2500); };
    const strike = (why) => { const s = (api.g.strikes || 0) + 1; api.setPath('strikes', s); navigator.vibrate?.(250); say(`${why} (${s}/3 erreurs)`); if (s >= 3) api.end({ win: false, text: 'Trois erreurs… le coffre s’est verrouillé 🔒' }); };
    const next = (lock) => { if (lock >= 2) api.end({ win: true, text: `Le coffre s'ouvre ! 💎 ${api.g.strikes || 0} erreur${(api.g.strikes || 0) > 1 ? 's' : ''}.` }); else { api.set({ lock: lock + 1, entry: '', press: '' }); } };
    const head = () => `<div class="lv-hud"><b>Serrure ${(api.g.lock || 0) + 1}/3</b><span id="sf-t"></span></div><div class="sf-locks">${[0, 1, 2].map((i) => `<span class="${i < api.g.lock ? 'ok' : i === api.g.lock ? 'cur' : ''}">${i < api.g.lock ? '🔓' : '🔒'}</span>`).join('')}</div>`;
    const render = () => {
      const G = api.g, L = G.lock || 0; shownLock = L;
      if (L === 0) {
        const { code, fruits } = G, mine = me === 'a' ? [0, 2] : [1, 3], theirs = me === 'a' ? [1, 3] : [0, 2];
        legend = legend || [...new Set([...theirs.map((i) => code[i]), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => 0.5 - Math.random())])].slice(0, 5).sort((a, b) => a - b);
        html(api.root, `<div class="gpanel sf2">${head()}<p class="sf-help">Le code a 4 chiffres. Tu vois 2 chiffres en fruits, ${them} les 2 autres. Ta légende sert à ${them} !</p>
          <div class="sf-card"><b>Sur le coffre, tu vois</b><div class="sf-fruits">${[0, 1, 2, 3].map((i) => `<span>${mine.includes(i) ? fruits[code[i]] : '❔'}<i>n°${i + 1}</i></span>`).join('')}</div></div>
          <div class="sf-card paper"><b>Ta feuille de légende</b><p>${legend.map((d) => `${fruits[d]} = ${d}`).join(' · ')}</p></div>
          <div class="codebox" id="sf-e"></div><div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✔️'].map((k) => `<button data-k="${k}">${k}</button>`).join('')}</div><div id="sf-msg" class="kmsg"></div></div>`);
        api.root.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
          const k = b.dataset.k; let e = api.g.entry || '';
          if (k === '⌫') e = e.slice(0, -1);
          else if (k === '✔️') { if (e.length < 4) return; if (e === api.g.code.join('')) { say('Clic ! Première serrure ouverte 🔓'); return next(0); } api.setPath('entry', ''); return strike('Mauvais code'); }
          else if (e.length < 4) e += k;
          api.setPath('entry', e);
        }));
      } else if (L === 1) {
        const w = G.wires, sees = viewer[1] === me;
        html(api.root, `<div class="gpanel sf2">${head()}<p class="sf-help">${sees ? `Tu vois les fils. ${them} a le manuel : décris-lui les fils, puis coupe celui qu'il te dit.` : `${them} voit les fils. Toi tu as le manuel : demande-lui combien de fils et leurs couleurs, puis dis-lui lequel couper.`}</p>
          ${sees ? `<div class="sf-wires">${w.map((c, i) => `<button data-w="${i}" class="wire ${G.cut === i ? 'cut' : ''}" style="--c:${WIRE[c][1]}"><span></span><i>${i + 1}</i></button>`).join('')}</div><p class="muted small">Touche un fil pour le couper.</p>`
          : `<div class="sf-card paper manual"><b>📖 Manuel des fils</b>${Object.entries(MANUAL).map(([n, rules]) => `<div><u>${n} fils</u><ol>${rules.map(([t]) => `<li>${t}</li>`).join('')}</ol></div>`).join('')}<p class="small">On compte les fils de haut en bas.</p></div>`}
          <div id="sf-msg" class="kmsg"></div></div>`);
        api.root.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => {
          const i = +b.dataset.w; if (i === wireAnswer(api.g.wires)) { api.setPath('cut', i); say('Bien coupé ! Deuxième serrure ouverte 🔓'); next(1); } else strike('Ce n’était pas le bon fil 💥');
        }));
      } else {
        const S = G.sym, sees = viewer[2] !== me;
        html(api.root, `<div class="gpanel sf2">${head()}<p class="sf-help">${sees ? `Tu vois 4 symboles sur la porte. Décris-les à ${them} : il a les colonnes et le clavier.` : `${them} voit 4 symboles. Une seule colonne de ta feuille contient les 4 : tape-les dans l'ordre de cette colonne (de haut en bas).`}</p>
          ${sees ? `<div class="sf-syms">${S.pick.map((s) => `<span>${s}</span>`).join('')}</div>`
          : `<div class="sf-cols">${S.cols.map((c, i) => `<div><b>${'ABC'[i]}</b>${c.map((s) => `<span>${s}</span>`).join('')}</div>`).join('')}</div>
            <div class="codebox" id="sf-p"></div><div class="keypad sym">${SYMS.map((s) => `<button data-s="${s}">${s}</button>`).join('')}</div>`}
          <div id="sf-msg" class="kmsg"></div></div>`);
        api.root.querySelectorAll('[data-s]').forEach((b) => (b.onclick = () => {
          const p = api.g.press ? api.g.press.split('|') : [];
          const want = api.g.sym.order[p.length];
          if (b.dataset.s !== want) { api.setPath('press', ''); return strike('Mauvais symbole, on recommence la suite'); }
          const np = [...p, b.dataset.s]; api.setPath('press', np.join('|'));
          if (np.length === 4) next(2);
        }));
      }
    };
    let rendered = false;
    const update = () => {
      if (rendered && !api.root.querySelector('.sf2')) return; // la partie est finie : l'écran du résultat a pris la place
      if (!rendered || (api.g.lock || 0) !== shownLock) { rendered = true; render(); }
      const G = api.g, q = (s) => api.root.querySelector(s);
      if (q('#sf-e')) q('#sf-e').textContent = (G.entry || '').padEnd(4, '_').split('').join(' ');
      if (q('#sf-p')) { const p = G.press ? G.press.split('|') : []; q('#sf-p').textContent = [...p, ...Array(4 - p.length).fill('_')].join(' '); }
      if (q('#sf-t')) q('#sf-t').textContent = `${G.left != null ? `⏱ ${G.left} s` : ''} · ❌ ${G.strikes || 0}/3`;
    };
    api.onChange(update); update();
    let endAt = Date.now() + 240000, sent = null;
    api.every(500, () => {
      if (rendered && !api.root.querySelector('.sf2')) return;
      update();
      if (!api.host) return;
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000)); if (left !== sent) { sent = left; api.setPath('left', left); }
      if (left <= 0) api.end({ win: false, text: `Temps écoulé ! Le coffre reste fermé 🔒` });
    });
  },
};

// LA CUISINE D'ORANGE : on prépare à deux les repas d'Orange. Les plats réussis vont dans son garde-manger (« Repas maison »).
// Le CHEF voit les commandes (recettes pour chat) et remplit l'assiette. L'AIDE a le frigo, la planche à découper, 2 poêles et le four.
// États : cru · 🔥 cuit (poêle) · 🔪 haché (planche : 6 coups) · ♨️ au four. Attention : oignon, chocolat et raisin sont dans le frigo… JAMAIS pour Orange !
const K_ING = { '🐟': 'poisson', '🍗': 'poulet', '🥚': 'œuf', '🍚': 'riz', '🥕': 'carotte', '🎃': 'citrouille', '🫛': 'petits pois', '🥛': 'lait chaton', '🫐': 'myrtilles', '🧅': 'oignon', '🍫': 'chocolat', '🍇': 'raisin' };
const K_TOXIC = new Set(['🧅', '🍫', '🍇']);
const K_COOK = new Set(['🐟', '🍗', '🥚', '🍚']); // poêle
const K_CHOP = new Set(['🥕', '🎃', '🫛', '🍗']); // planche
const K_OVEN = new Set(['🎃', '🐟']); // four
const ST = { 0: '', 1: '🔥', 3: '🔪', 4: '♨️' };
const K_RECIPES = [
  { e: '🥣', n: 'Pâtée du chef', items: [['🐟', 1], ['🥕', 3], ['🍚', 1]] },
  { e: '🧆', n: 'Boulettes de poulet', items: [['🍗', 3], ['🥚', 1], ['🫛', 3]] },
  { e: '🍲', n: 'Purée d’automne', items: [['🎃', 4], ['🍗', 1], ['🥛', 0]] },
  { e: '🎂', n: 'Gâteau d’anniversaire', items: [['🐟', 1], ['🥚', 1], ['🫐', 0]] },
  { e: '🍚', n: 'Bol du matin', items: [['🥛', 0], ['🥚', 1], ['🍚', 1]] },
  { e: '🐠', n: 'Poisson au four', items: [['🐟', 4], ['🫛', 3], ['🍚', 1]] },
  { e: '👑', n: 'Festin d’Orange', items: [['🐟', 4], ['🍗', 1], ['🥕', 3], ['🫐', 0]], late: true },
];
const COOK_MS = 4000, BURN_MS = 9000, OVEN_MS = 7000, OVEN_BURN = 15000, CHOPS = 6, PATIENCE = 55000, GAME_MS = 130000;
const kLabel = ([i, c]) => `${i}${ST[c] || ''}`;
export const kitchen = {
  id: 'kitchen', emoji: '🍳', name: 'La cuisine d’Orange', desc: 'Préparez ensemble ses repas : poêles, four, planche à découper… et attention aux aliments interdits !',
  chat: ['🐟', '🍗', '🥚', '🍚', '🥕', '🎃', '🫛', '🥛', '🫐', '🔥 poêle', '🔪 hacher', '♨️ four', '⏩ vite !', '✅', '❌'],
  init: (seed, count) => ({ seed, chef: count % 2 ? 'b' : 'a', startAt: Date.now(), endAt: Date.now() + GAME_MS, orders: {}, counter: {}, pans: {}, plate: {}, done: {}, next: 0, board: {}, oven: {} }),
  run(api) {
    const chef = api.g.chef === api.role;
    const recipeOf = (i) => { const r = rng(api.g.seed + i * 31); r(); r(); const pool = i >= 4 ? K_RECIPES : K_RECIPES.filter((x) => !x.late); return pool[Math.floor(r() * pool.length)]; };
    let uid = 0; const newId = () => `${api.role}${Date.now().toString(36)}${uid++}`;
    html(api.root, `<div class="gpanel kitchen2">
      <p class="ktop"><b>${chef ? `Tu es le chef 👩🏾‍🍳 : tu vois les commandes d’Orange. Dis à ${esc(api.them)} quoi préparer !` : `Tu es l'aide 🧺 : frigo, planche, poêles et four. Écoute ${esc(api.them)} !`}</b></p>
      <p class="muted" id="kt"></p>
      ${chef ? '<div id="ktickets" class="ktickets"></div>' : `<div class="kcard"><b>Frigo</b> <span class="muted small">(touche = sur le comptoir · le bouton choisit où ça va)</span>
          <div class="kmode" id="kmode"><button data-m="0" class="on">Cru</button><button data-m="1">🔥 Poêle</button><button data-m="3">🔪 Planche</button><button data-m="4">♨️ Four</button></div>
          <div id="kfridge" class="kfridge"></div></div>
        <div class="kcard kst"><div><b>Poêles</b><div id="kpans" class="kpans"></div></div><div><b>Planche</b><div id="kboard"></div></div><div><b>Four</b><div id="koven"></div></div></div>`}
      <div class="kcard"><b>Comptoir</b> <span class="muted small">${chef ? '(touche un ingrédient pour le mettre dans l’assiette)' : '(ce que tu as envoyé au chef)'}</span><div id="kcounter" class="kcounter"></div></div>
      ${chef ? '<div class="kcard"><b>L’assiette</b><div id="kplate" class="kplate"></div><button id="ktrash" class="secondary">🗑️ Vider l’assiette</button></div>' : ''}
      <div id="kmsg" class="kmsg"></div></div>`);
    const $r = (q) => api.root.querySelector(q);
    const setH = (el, h) => { if (el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; return true; } return false; };
    let msgT = 0; const say = (t) => { $r('#kmsg').textContent = t; msgT = Date.now(); };
    const live = (o) => Object.entries(o || {}).filter(([, v]) => v && !v.gone);
    // --- aide : frigo, planche, poêles, four ---
    if (!chef) {
      let mode = 0;
      api.root.querySelectorAll('#kmode [data-m]').forEach((b) => (b.onclick = () => { mode = +b.dataset.m; api.root.querySelectorAll('#kmode button').forEach((x) => x.classList.toggle('on', x === b)); }));
      $r('#kfridge').innerHTML = Object.keys(K_ING).map((i) => `<button data-i="${i}"><span>${i}</span><small>${K_ING[i]}</small></button>`).join('');
      api.root.querySelectorAll('#kfridge [data-i]').forEach((b) => (b.onclick = () => {
        const i = b.dataset.i, g = api.g;
        if (mode === 1) {
          if (!K_COOK.has(i)) return say(`${K_ING[i]} ne va pas à la poêle`);
          const free = [0, 1].find((s) => !g.pans?.[s]?.i); if (free == null) return say('Les deux poêles sont prises !');
          api.setPath(`pans/${free}`, { i, at: Date.now() }); return say(`${i} dans la poêle… retire-le quand il est PRÊT !`);
        }
        if (mode === 3) {
          if (!K_CHOP.has(i)) return say(`On ne hache pas ${K_ING[i]}`);
          if (g.board?.i) return say('La planche est déjà prise : finis de hacher !');
          api.setPath('board', { i, n: 0 }); return say(`${i} sur la planche : tape dessus ${CHOPS} fois !`);
        }
        if (mode === 4) {
          if (!K_OVEN.has(i)) return say(`${K_ING[i]} ne va pas au four`);
          if (g.oven?.i) return say('Le four est déjà pris !');
          api.setPath('oven', { i, at: Date.now() }); return say(`${i} au four… sors-le quand il est prêt !`);
        }
        api.setPath(`counter/${newId()}`, { i, c: 0 }); say(`${i} cru envoyé sur le comptoir`);
      }));
    }
    const panState = (p, cook, burn) => { if (!p?.i) return null; const d = Date.now() - p.at; return d < cook ? 'cuit…' : d < burn ? 'prêt' : 'brûlé'; };
    const takeOut = (path, p, st, c) => {
      if (st === 'cuit…') return say('Pas encore prêt, attends un peu…');
      api.setPath(path, { i: '', at: 0 });
      if (st === 'brûlé') { say(`${p.i} a brûlé… à la poubelle 😿`); api.setPath(`counter/${newId()}`, { i: p.i, c: 2, gone: 1 }); }
      else { api.setPath(`counter/${newId()}`, { i: p.i, c }); say(`${p.i}${ST[c]} envoyé au chef !`); }
    };
    const draw = () => {
      const g = api.g, now = Date.now(), dn = live(g.done);
      $r('#kt').textContent = `${timerText(g.endAt)} · servis : ${dn.filter(([, d]) => d.ok).length} · ratés : ${dn.filter(([, d]) => !d.ok).length} · ⭐ ${dn.reduce((a, [, d]) => a + (d.pts || 0), 0)}`;
      if (now - msgT > 2600) $r('#kmsg').textContent = '';
      const counter = live(g.counter).filter(([id]) => !g.plate?.[id]);
      const cChanged = setH($r('#kcounter'), counter.length ? counter.map(([id, v]) => `<button data-c="${id}" class="${v.c === 2 ? 'burnt' : ''}">${v.i}${ST[v.c] ? `<i>${ST[v.c]}</i>` : ''}</button>`).join('') : '<span class="muted small">vide</span>');
      if (chef) {
        if (cChanged) api.root.querySelectorAll('#kcounter [data-c]').forEach((b) => (b.onclick = () => {
          const g = api.g, v = g.counter[b.dataset.c]; if (!v) return;
          if (live(g.plate).length >= 4) return say('L’assiette est pleine (4 ingrédients).');
          api.setPath(`plate/${b.dataset.c}`, { i: v.i, c: v.c });
        }));
        const plate = live(g.plate);
        setH($r('#kplate'), plate.length ? plate.map(([, v]) => `<span class="${v.c === 2 ? 'burnt' : ''}">${v.i}${ST[v.c] ? `<i>${ST[v.c]}</i>` : ''}</span>`).join('') : '<span class="muted small">vide</span>');
        const tickets = live(g.orders).filter(([id]) => !g.done?.[id]);
        const tChanged = setH($r('#ktickets'), tickets.length ? tickets.map(([id, o]) => {
          const rc = recipeOf(+id);
          return `<div class="kticket ${o.hungry ? 'hungry' : ''}" data-t="${id}"><div class="kt-dish">${rc.e}</div><div class="kt-info"><b>${rc.n}${o.hungry ? ' · 😿 très faim ×2' : ''}</b><span>${rc.items.map(kLabel).join(' + ')}</span><div class="kbar"><i></i></div></div><button data-s="${id}">Servir</button></div>`;
        }).join('') : '<p class="muted">Pas de commande… Orange réfléchit 🐱</p>');
        tickets.forEach(([id, o]) => { const el = $r(`[data-t="${id}"]`); if (!el) return; const left = Math.max(0, 1 - (now - o.at) / o.pat); el.querySelector('.kbar i').style.width = Math.round(left * 100) + '%'; el.classList.toggle('hurry', left < 0.3); });
        if (tChanged) api.root.querySelectorAll('#ktickets [data-s]').forEach((b) => (b.onclick = () => {
          const g = api.g, id = b.dataset.s, rc = recipeOf(+id), plate = live(g.plate), o = g.orders?.[id] || {};
          if (!plate.length) return say('L’assiette est vide !');
          const want = rc.items.map(([i, c]) => `${i}${c}`).sort().join(), got = plate.map(([, v]) => `${v.i}${v.c}`).sort().join();
          const toxic = plate.find(([, v]) => K_TOXIC.has(v.i)), burnt = plate.some(([, v]) => v.c === 2), ok = want === got && !burnt && !toxic;
          plate.forEach(([pid]) => api.setPath(`counter/${pid}/gone`, 1));
          api.setPath('plate', {});
          if (toxic) { api.setPath(`done/${id}`, { ok: 0, toxic: 1, at: Date.now() }); return say(`☠️ ${K_ING[toxic[1].i]} ! C’est toxique pour Orange, t’es pas un bon parent ! Commande ratée.`); }
          if (ok) { const left = Math.max(0, 1 - (Date.now() - o.at) / (o.pat || PATIENCE)), pts = (o.hungry ? 2 : 1) * (rc.items.length + (left > 0.5 ? 2 : 1)); api.setPath(`done/${id}`, { ok: 1, pts, at: Date.now() }); say(`${rc.e} servi ! +${pts} ⭐ Orange se régale 😻`); }
          else say(burnt ? 'C’est brûlé ! Orange fait la grimace 🙀' : `Ce n’est pas la bonne recette pour ${rc.e}… regarde bien 🔥 🔪 ♨️ 😾`);
        }));
        $r('#ktrash').onclick = () => { live(api.g.plate).forEach(([pid]) => api.setPath(`counter/${pid}/gone`, 1)); api.setPath('plate', {}); };
      } else {
        const pans = g.pans || {};
        const pChanged = setH($r('#kpans'), [0, 1].map((s) => {
          const p = pans[s], st = panState(p, COOK_MS, BURN_MS);
          if (!st) return '<div class="kpan empty"><span>🍳</span><small>libre</small></div>';
          return `<button class="kpan ${st === 'prêt' ? 'ready' : st === 'brûlé' ? 'burnt' : ''}" data-p="${s}"><span>${p.i}</span><small>${st === 'prêt' ? 'PRÊT !' : st}</small><div class="kbar"><i></i></div></button>`;
        }).join(''));
        [0, 1].forEach((s) => { const p = pans[s], el = $r(`[data-p="${s}"] .kbar i`); if (el && p?.i) el.style.width = Math.round(Math.min(1, (now - p.at) / BURN_MS) * 100) + '%'; });
        if (pChanged) api.root.querySelectorAll('#kpans [data-p]').forEach((b) => (b.onclick = () => { const s = b.dataset.p, p = (api.g.pans || {})[s]; takeOut(`pans/${s}`, p, panState(p, COOK_MS, BURN_MS), 1); }));
        const bd = g.board || {};
        if (setH($r('#kboard'), bd.i ? `<button class="kboard" id="kchop"><span>${bd.i}</span><small>${'🔪'.repeat(Math.min(CHOPS, bd.n || 0))}${'·'.repeat(Math.max(0, CHOPS - (bd.n || 0)))}</small></button>` : '<div class="kboard empty"><span>🪵</span><small>libre</small></div>')) {
          $r('#kchop')?.addEventListener('click', () => { const b2 = api.g.board || {}; if (!b2.i) return; const n = (b2.n || 0) + 1; if (n >= CHOPS) { api.setPath('board', { i: '', n: 0 }); api.setPath(`counter/${newId()}`, { i: b2.i, c: 3 }); say(`${b2.i} haché 🔪 envoyé au chef !`); } else api.setPath('board/n', n); });
        }
        const ov = g.oven || {}, ost = panState(ov, OVEN_MS, OVEN_BURN);
        if (setH($r('#koven'), ost ? `<button class="kpan oven ${ost === 'prêt' ? 'ready' : ost === 'brûlé' ? 'burnt' : ''}" id="kov"><span>${ov.i}</span><small>${ost === 'prêt' ? 'PRÊT !' : ost}</small><div class="kbar"><i></i></div></button>` : '<div class="kpan oven empty"><span>♨️</span><small>libre</small></div>')) {
          $r('#kov')?.addEventListener('click', () => { const o2 = api.g.oven || {}; takeOut('oven', o2, panState(o2, OVEN_MS, OVEN_BURN), 4); });
        }
        const oe = $r('#kov .kbar i'); if (oe && ov.i) oe.style.width = Math.round(Math.min(1, (now - ov.at) / OVEN_BURN) * 100) + '%';
      }
    };
    api.onChange(draw); draw();
    api.every(250, () => {
      draw();
      if (!api.host) return;
      const g = api.g, now = Date.now();
      const open = live(g.orders).filter(([id]) => !g.done?.[id]);
      const last = Math.max(0, ...live(g.orders).map(([, o]) => o.at));
      const gap = Math.max(10000, 17000 - (now - g.startAt) / 12);
      if (open.length < 3 && now < g.endAt - 18000 && (!open.length || now - last > gap)) { const i = g.next || 0, hungry = i > 1 && rng(g.seed + i * 7)() < 0.3; api.setPath(`orders/${i}`, { at: now, pat: hungry ? 35000 : PATIENCE, hungry: hungry ? 1 : 0 }); api.setPath('next', i + 1); }
      for (const [id, o] of open) if (now - o.at > o.pat) api.setPath(`done/${id}`, { ok: 0, at: now });
      if (now > g.endAt) {
        const dn = live(g.done), served = dn.filter(([, d]) => d.ok).length, pts = dn.reduce((a, [, d]) => a + (d.pts || 0), 0), tox = dn.filter(([, d]) => d.toxic).length;
        api.end({ win: served >= 4, meals: Math.min(5, served), text: `${served} plat${served > 1 ? 's' : ''} servi${served > 1 ? 's' : ''} · ⭐ ${pts}${tox ? ` · ☠️ ${tox} plat toxique` : ''} ${served >= 4 ? '🎉 Orange est rassasié !' : '(objectif : 4)'}${served ? ` · ${Math.min(5, served)} repas maison au garde-manger 🥣` : ''}` });
      }
    });
  },
};

// ---------- 7. LE DUO MUSICAL ----------
const NOTES = [261.6, 293.7, 329.6, 392, 440, 523.3];
let actx;
function beep(i) { try { actx = actx || new AudioContext(); const o = actx.createOscillator(), v = actx.createGain(); o.frequency.value = NOTES[i]; o.connect(v); v.connect(actx.destination); v.gain.setValueAtTime(0.2, actx.currentTime); v.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.4); o.start(); o.stop(actx.currentTime + 0.4); } catch {} }
export const music = {
  id: 'music', emoji: '🎵', name: 'Le duo musical', desc: 'Chacun a la moitié des notes : rejouez la mélodie ensemble.',
  chat: ['🎵 À toi', '⏳ Attends', '👍', '😅'],
  init: (seed) => ({ seq: [Math.floor(rng(seed)() * 6)], phase: 'show', step: -1, p: 0, lives: 3, seed }),
  run(api) {
    const own = api.role === 'a' ? [0, 1, 2] : [3, 4, 5];
    const colors = ['#ff7aa2', '#ffb347', '#ffe04d', '#7fd6c2', '#6aa9ff', '#b388ff'];
    html(api.root, `<div class="gpanel"><h3 id="mu-t"></h3><p class="muted" id="mu-s"></p>
      <div class="mpads">${colors.map((c, i) => `<button data-p="${i}" style="background:${c}" ${own.includes(i) ? '' : 'disabled'}>${own.includes(i) ? '🎵' : '🔒'}</button>`).join('')}</div>
      <p class="muted small">Tes notes sont celles avec 🎵. Les autres sont à ${esc(api.them)}.</p></div>`);
    let lastStep = null;
    const draw = () => {
      const { seq, phase, step, p, lives } = api.g;
      api.root.querySelector('#mu-t').textContent = `Mélodie de ${seq.length} note${seq.length > 1 ? 's' : ''} · ${'❤️'.repeat(lives)}`;
      api.root.querySelector('#mu-s').textContent = phase === 'show' ? 'Écoutez bien…' : `À vous ! Note ${p + 1} / ${seq.length} : c'est ${own.includes(seq[p]) ? 'à TOI' : `à ${api.them}`} de jouer`;
      api.root.querySelectorAll('[data-p]').forEach((b) => b.classList.toggle('lit', phase === 'show' && seq[step] === +b.dataset.p));
      if (phase === 'show' && step >= 0 && step !== lastStep) beep(seq[step]);
      lastStep = step;
    };
    api.root.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.p, { seq, phase, p, lives } = api.g;
      if (phase !== 'input') return;
      beep(i);
      if (seq[p] === i) {
        if (p + 1 === seq.length) api.set({ seq: [...seq, Math.floor(Math.random() * 6)], phase: 'show', step: -1, p: 0 });
        else api.setPath('p', p + 1);
      } else {
        api.set({ lives: lives - 1, phase: 'show', step: -1, p: 0 });
        if (lives - 1 <= 0) api.end({ win: seq.length > 5, text: `Mélodie de ${seq.length - 1} notes réussie 🎶` });
      }
    }));
    api.onChange(draw); draw();
    if (!api.host) return;
    // L'hôte joue la mélodie note par note
    let t = 0;
    api.every(450, () => {
      if (api.g.phase !== 'show') { t = 0; return; }
      t++;
      if (t < 2) return;
      const step = t - 2;
      if (step < api.g.seq.length) api.setPath('step', step);
      else api.set({ phase: 'input', step: -1 });
    });
  },
};

// ---------- 8. LE JARDIN D'ORANGE (pas besoin d'être connectés en même temps) ----------
// ---------- 8. MOTS MÊLÉS À DEUX ----------
// Même grille pour les deux. Chacun ne voit que SA moitié de la liste : il faut se parler.
// Chacun voit en direct ce que l'autre est en train de sélectionner. Plus vous jouez, plus c'est dur.
const WS_WORDS = ['CHAT', 'ORANGE', 'AMOUR', 'BISOU', 'CALIN', 'COEUR', 'SOURIRE', 'JOIE', 'DOUDOU', 'CROQUETTE', 'POISSON', 'MIAOU', 'RIRE',
  'BONHEUR', 'ETOILE', 'SOLEIL', 'NUAGE', 'FLEUR', 'CADEAU', 'GATEAU', 'PLAGE', 'VOYAGE', 'DANSE', 'MUSIQUE', 'CINEMA', 'PYJAMA', 'PIZZA',
  'DOUCEUR', 'TENDRESSE', 'MAISON', 'COUSSIN', 'PELOTE', 'MOUSTACHE', 'PATTE', 'SIESTE', 'FRAISE', 'BALADE', 'SECRET', 'FOREVER', 'NOUS'];
const WS_COL = { a: '#ff7aa2', b: '#6aa9ff' };
function makeWordSearch(seed, count) {
  const r = rng(seed), lvl = count || 0;
  r(); r();
  const size = Math.min(13, 10 + Math.floor(lvl * 0.5)), nWords = Math.min(26, 10 + Math.floor(lvl * 1.5));
  const fwd = [[1, 0], [0, 1], [1, 1], [1, -1]], back = [[-1, 0], [0, -1], [-1, -1], [-1, 1]];
  const grid = Array(size * size).fill('');
  const put = (w, dirs) => {
    for (let t = 0; t < 120; t++) {
      // dès le niveau 2, la moitié des mots sont à l'envers ; au niveau 1 un sur cinq
      const [dx, dy] = dirs[Math.floor(r() * dirs.length)];
      const x0 = Math.floor(r() * size), y0 = Math.floor(r() * size), x1 = x0 + dx * (w.length - 1), y1 = y0 + dy * (w.length - 1);
      if (x1 < 0 || y1 < 0 || x1 >= size || y1 >= size) continue;
      let ok = true;
      for (let i = 0; i < w.length; i++) { const c = grid[(y0 + dy * i) * size + x0 + dx * i]; if (c && c !== w[i]) { ok = false; break; } }
      if (!ok) continue;
      for (let i = 0; i < w.length; i++) grid[(y0 + dy * i) * size + x0 + dx * i] = w[i];
      return true;
    }
    return false;
  };
  // un thème différent à chaque partie (20 thèmes, plus de 500 mots)
  const theme = THEME_NAMES[Math.floor(r() * THEME_NAMES.length)];
  const words = [], pool = [...new Set([...shuffle(THEMES[theme], r), ...shuffle(WS_WORDS, r)])].filter((w) => w.length <= size && w.length >= 3);
  const pickDirs = () => (r() < (lvl === 0 ? 0.2 : Math.min(0.7, 0.4 + lvl * 0.03)) ? back : fwd);
  let bonus = null;
  for (const w of pool) {
    if (words.length >= nWords && bonus) break;
    if (words.length < nWords) { if (put(w, pickDirs())) words.push(w); }
    else if (w.length >= 5 && put(w, [...fwd, ...back])) bonus = w;
  }
  // pièges : des débuts de mots (il manque la dernière lettre) cachés ailleurs
  for (const w of words.slice(0, Math.min(words.length, 3 + lvl))) put(w.slice(0, -1), [...fwd, ...back]);
  const AZ = 'ABCDEFGHIJLMNOPRSTUVEAIOUSNRT';
  for (let i = 0; i < grid.length; i++) if (!grid[i]) grid[i] = AZ[Math.floor(r() * AZ.length)];
  const mine = shuffle(words, r);
  const hn = Math.max(1, 3 - Math.floor(lvl / 5));
  return { size, grid: grid.join(''), bonus, lists: { a: mine.filter((_, i) => i % 2 === 0), b: mine.filter((_, i) => i % 2 === 1) }, found: {}, sel: {}, hints: { a: hn, b: hn },
    endAt: Date.now() + Math.round(60 + words.length * Math.max(8.5, 14 - lvl * 0.35)) * 1000, lvl: lvl + 1, theme };
}
const cellsBetween = (size, s, e) => {
  const x0 = s % size, y0 = Math.floor(s / size), x1 = e % size, y1 = Math.floor(e / size);
  const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0), n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  if (!(x0 === x1 || y0 === y1 || Math.abs(x1 - x0) === Math.abs(y1 - y0))) return null;
  return Array.from({ length: n + 1 }, (_, i) => (y0 + dy * i) * size + x0 + dx * i);
};
function findWord(grid, size, w) {
  for (let s = 0; s < size * size; s++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1], [-1, 0], [0, -1], [-1, -1], [-1, 1]]) {
    const x1 = (s % size) + dx * (w.length - 1), y1 = Math.floor(s / size) + dy * (w.length - 1);
    if (x1 < 0 || y1 < 0 || x1 >= size || y1 >= size) continue;
    const e = y1 * size + x1, cells = cellsBetween(size, s, e);
    if (cells && cells.map((i) => grid[i]).join('') === w) return { s, e };
  }
  return null;
}
export const wordsearch = {
  id: 'wordsearch', levels: true, emoji: '🔤', name: 'Mots mêlés à deux', desc: 'Même grille, mais chacun n’a que la moitié de la liste des mots.',
  chat: ['🔍 Cherche !', '👀 Trouvé', '🆘 Aide-moi', '⬆️ En haut', '⬇️ En bas', '👍'],
  init: (seed, count) => makeWordSearch(seed, count),
  run(api) {
    let { size } = api.g; const o = api.role === 'a' ? 'b' : 'a';
    html(api.root, `<div class="gpanel ws"><div class="ws-head"><b id="ws-t"></b><span id="ws-n"></span></div>
      <div class="ws-score"><span style="--c:${WS_COL[api.role]}">Toi <b id="ws-me">0</b></span><span id="ws-bonus"></span><span style="--c:${WS_COL[o]}">${esc(api.them)} <b id="ws-them">0</b></span></div>
      <div class="ws-bar"><p class="small"><b>Tes mots</b> (${esc(api.them)} a les autres) :</p><button class="ws-hint" id="ws-hint">💡 Indice</button></div>
      <div class="ws-list" id="ws-mine"></div>
      <div class="ws-wrap"><div class="ws-grid" style="grid-template-columns:repeat(${size},1fr);grid-template-rows:repeat(${size},1fr)">${[...(api.g.grid || '')].map((c, i) => `<div data-i="${i}">${c}</div>`).join('')}</div>
      <svg class="ws-lines" viewBox="0 0 ${size} ${size}"></svg><div id="ws-msg" class="ws-msg"></div></div>
      <p class="small muted" id="ws-theirs"></p></div>`);
    const grid = api.root.querySelector('.ws-grid'), svg = api.root.querySelector('.ws-lines');
    const all = () => [...(api.g.lists?.a || []), ...(api.g.lists?.b || [])];
    const line = (s, e, col, w, dash) => { const p = (i) => [(i % size) + 0.5, Math.floor(i / size) + 0.5]; const [x0, y0] = p(s), [x1, y1] = p(e);
      return `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity=".45" ${dash ? 'stroke-dasharray=".3 .25"' : ''}/>`; };
    const say = (t) => { const m = api.root.querySelector('#ws-msg'); if (!m) return; m.textContent = t; m.classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => m.classList.remove('on'), 2200); };
    // la grille prend la place qui reste à l'écran : tout tient sans faire défiler (sur iPhone, le défilement faisait « bouger » la grille)
    const panel = api.root.querySelector('.gpanel.ws'), wrap = api.root.querySelector('.ws-wrap');
    const fit = () => {
      if (!wrap.isConnected || start != null) return;
      const cs = getComputedStyle(panel), padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      let other = 0; for (const el of panel.children) if (el !== wrap) other += el.offsetHeight + parseFloat(getComputedStyle(el).marginTop) + parseFloat(getComputedStyle(el).marginBottom);
      const avail = Math.min(380, panel.clientWidth - padX, panel.clientHeight - padY - other - 10), w = Math.max(220, Math.floor(avail));
      if (Math.abs((parseFloat(wrap.style.width) || 0) - w) > 6) wrap.style.width = wrap.style.height = w + 'px';
    };
    const ro = window.ResizeObserver ? new ResizeObserver(() => fit()) : null; ro?.observe(panel);
    let start = null, cur = null, glow = null, ended = false;
    let shown = api.g.grid;
    const draw = () => {
      if (!grid.isConnected) return;
      const g = api.g, found = g.found || {};
      // la grille est arrivée après coup (ou a changé) : on la redessine, sinon on soulignerait une ancienne grille
      if (g.grid && g.grid !== shown && start == null) { shown = g.grid; size = g.size; grid.style.gridTemplateColumns = grid.style.gridTemplateRows = `repeat(${size},1fr)`; grid.innerHTML = [...g.grid].map((c, i) => `<div data-i="${i}">${c}</div>`).join(''); svg.setAttribute('viewBox', `0 0 ${size} ${size}`); }
      const list = all(), nf = list.filter((w) => found[w]).length, tot = list.length;
      api.root.querySelector('#ws-t').textContent = `${g.theme ? `Thème : ${g.theme} · ` : ''}Niv. ${g.lvl || 1} · ${timerText(g.endAt)}`;
      api.root.querySelector('#ws-n').textContent = `${nf} / ${tot} mots`;
      const by = (r) => list.filter((w) => found[w]?.by === r).length;
      api.root.querySelector('#ws-me').textContent = by(api.role);
      api.root.querySelector('#ws-them').textContent = by(o);
      const bf = g.bonus && found[g.bonus];
      api.root.querySelector('#ws-bonus').innerHTML = g.bonus ? (bf ? `⭐ ${g.bonus} (+30 s)` : `⭐ mot secret : ${'_ '.repeat(g.bonus.length)}`) : '';
      let lines = Object.values(found).map((f) => line(f.s, f.e, f.bonus ? '#ffc93c' : WS_COL[f.by], 0.8));
      const ts = g.sel?.[o]; if (ts && Date.now() - ts.at < 3000 && ts.s != null && ts.e != null) lines.push(line(ts.s, ts.e, WS_COL[o], 0.7, true));
      if (start != null && cur != null) lines.push(line(start, cur, WS_COL[api.role], 0.7));
      svg.innerHTML = lines.join('');
      grid.querySelectorAll('.glow').forEach((el) => el.classList.remove('glow'));
      if (glow && Date.now() < glow.until) grid.children[glow.i]?.classList.add('glow');
      api.root.querySelector('#ws-mine').innerHTML = (g.lists?.[api.role] || []).map((w) => `<span class="${found[w] ? 'done' : ''}" style="${found[w] ? `background:${WS_COL[found[w].by]}` : ''}">${w}</span>`).join('');
      const theirsFound = (g.lists?.[o] || []).filter((w) => found[w]);
      if (!fit.done) { fit.done = 1; requestAnimationFrame(fit); }
      api.root.querySelector('#ws-theirs').textContent = `Mots de ${api.them} déjà trouvés : ${theirsFound.length ? theirsFound.join(', ') : 'aucun'}`;
      const h = g.hints?.[api.role] ?? 0, hb = api.root.querySelector('#ws-hint');
      hb.textContent = `💡 Indice (${h}) · -15 s`; hb.disabled = !h;
      if (api.host && !ended && nf === tot && tot) { ended = true; api.end({ win: true, text: `Les ${tot} mots trouvés ensemble ! 🎉${bf ? ' Et le mot secret ⭐ !' : ''}` }); }
      if (api.host && !ended && Date.now() > g.endAt) { ended = true; api.end({ win: nf >= tot * 0.8, text: `${nf} mots sur ${tot} trouvés.` }); }
    };
    // case sous le doigt calculée avec la position (plus fiable sur iPhone que l'élément touché)
    const cellAt = (e) => { const r = grid.getBoundingClientRect(); const x = Math.floor(((e.clientX - r.left) / r.width) * size), y = Math.floor(((e.clientY - r.top) / r.height) * size); if (x < -1 || y < -1 || x > size || y > size) return null; return Math.max(0, Math.min(size - 1, y)) * size + Math.max(0, Math.min(size - 1, x)); };
    let lastSend = 0;
    const send = () => { if (Date.now() - lastSend < 120) return; lastSend = Date.now(); api.setPath(`sel/${api.role}`, { s: start, e: cur, at: Date.now() }); };
    grid.style.touchAction = 'none';
    // pendant qu'on souligne : rien ne défile (ni la page, ni le panneau)
    const lock = (on) => { panel.style.overflow = on ? 'hidden' : ''; };
    const begin = (e) => { const c = cellAt(e); if (c == null) return false; start = cur = c; lock(true); send(); draw(); return true; };
    grid.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; if (begin(e)) grid.setPointerCapture?.(e.pointerId); });
    // le trait suit le doigt en se « collant » à la direction droite la plus proche (même si le doigt tremble ou part un peu de travers)
    const snapAt = (e) => {
      const r = grid.getBoundingClientRect(), cw = r.width / size, ch = r.height / size;
      const fx = (e.clientX - r.left) / cw - 0.5, fy = (e.clientY - r.top) / ch - 0.5, sx = start % size, sy = Math.floor(start / size);
      const dx = fx - sx, dy = fy - sy; if (Math.hypot(dx, dy) < 0.5) return start;
      const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)), ux = Math.round(Math.cos(a * Math.PI / 4)), uy = Math.round(Math.sin(a * Math.PI / 4));
      let n = Math.round(ux && uy ? (Math.abs(dx) + Math.abs(dy)) / 2 : Math.abs(ux ? dx : dy));
      while (n > 0 && (sx + ux * n < 0 || sx + ux * n >= size || sy + uy * n < 0 || sy + uy * n >= size)) n--;
      return (sy + uy * n) * size + sx + ux * n;
    };
    const moveTo = (e) => { if (start == null) return; const c = snapAt(e); if (c != null && c !== cur && (c === start || cellsBetween(size, start, c))) { cur = c; send(); draw(); } };
    grid.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' || start == null) return; e.preventDefault(); moveTo(e); });
    // iPhone : on suit le doigt avec les vrais événements tactiles (iOS peut annuler les « pointer » en plein geste)
    let tid = null;
    const tOf = (e) => [...e.changedTouches].find((t) => t.identifier === tid) || null;
    grid.addEventListener('touchstart', (e) => { e.preventDefault(); if (tid != null && e.touches.length > 1) return; tid = null; const t = e.changedTouches[0]; if (begin(t)) tid = t.identifier; }, { passive: false });
    grid.addEventListener('touchmove', (e) => { e.preventDefault(); const t = tOf(e); if (t) moveTo(t); }, { passive: false });
    const tEnd = (e) => { const t = tOf(e); if (!t) return; e.preventDefault?.(); tid = null; moveTo(t); up(); };
    grid.addEventListener('touchend', tEnd, { passive: false }); grid.addEventListener('touchcancel', (e) => { if (tOf(e)) { tid = null; up(); } });
    const docMove = (e) => { if (!grid.isConnected) return document.removeEventListener('touchmove', docMove); if (start != null) e.preventDefault(); };
    document.addEventListener('touchmove', docMove, { passive: false });
    const up = () => {
      if (start == null) return;
      const g = api.g, cand = [...all(), ...(g.bonus ? [g.bonus] : [])];
      const textOf = (s0, e0) => { const cs = cellsBetween(size, s0, e0); return cs ? cs.map((i) => g.grid[i]).join('') : ''; };
      let txt = textOf(start, cur), rev = [...txt].reverse().join('');
      let w = cand.find((x) => (x === txt || x === rev) && !g.found?.[x]);
      // doigt un peu trop court ou trop long (petites cases) : on essaie une ou deux lettres de plus ou de moins, dans la même direction
      if (!w && cur !== start) {
        const sx = start % size, sy = Math.floor(start / size), cx = cur % size, cy = Math.floor(cur / size), ux = Math.sign(cx - sx), uy = Math.sign(cy - sy), n = Math.max(Math.abs(cx - sx), Math.abs(cy - sy));
        for (const d of [1, -1, 2, -2]) {
          const m = n + d, ex = sx + ux * m, ey = sy + uy * m; if (m < 1 || ex < 0 || ey < 0 || ex >= size || ey >= size) continue;
          const t2 = textOf(start, ey * size + ex), r2 = [...t2].reverse().join(''), hit = cand.find((x) => (x === t2 || x === r2) && !g.found?.[x]);
          if (hit) { w = hit; cur = ey * size + ex; txt = t2; break; }
          // ou bien c'est le départ qui était décalé d'une case
          const bx = sx - ux * d, by = sy - uy * d; if (d > 0 && d < 2 && bx >= 0 && by >= 0 && bx < size && by < size) { const t3 = textOf(by * size + bx, cur), r3 = [...t3].reverse().join(''), h3 = cand.find((x) => (x === t3 || x === r3) && !g.found?.[x]); if (h3) { w = h3; start = by * size + bx; txt = t3; break; } }
        }
      }
      if (w && txt.length > 1) {
        const isBonus = w === g.bonus;
        api.setPath(`found/${w}`, { by: api.role, s: start, e: cur, ...(isBonus ? { bonus: 1 } : {}) });
        if (isBonus) { api.setPath('endAt', g.endAt + 30000); say('⭐ Mot secret trouvé : +30 secondes !'); }
        else if ((g.lists?.[o] || []).includes(w)) say(`Bravo ! C’était un mot de ${api.them} 💕`);
        navigator.vibrate?.(40);
      } else if (txt.length > 2 && all().some((x) => x.startsWith(txt) || x.startsWith(rev))) say('Presque… c’est un piège, il manque une lettre 😼');
      start = cur = null; lock(false); api.setPath(`sel/${api.role}`, null); draw();
    };
    const pUp = (e) => { if (e.pointerType === 'touch') return; up(); };
    grid.addEventListener('pointerup', pUp); grid.addEventListener('pointercancel', pUp);
    const docUp = (e) => { if (!grid.isConnected) return document.removeEventListener('pointerup', docUp); pUp(e); }; document.addEventListener('pointerup', docUp);
    api.root.querySelector('#ws-hint').onclick = () => {
      const g = api.g, h = g.hints?.[api.role] ?? 0; if (!h) return;
      const left = (g.lists?.[api.role] || []).filter((w) => !g.found?.[w]); if (!left.length) return say('Tu as déjà trouvé tous tes mots !');
      const w = left[Math.floor(Math.random() * left.length)];
      const at = findWord(g.grid, size, w); if (!at) return;
      glow = { i: at.s, until: Date.now() + 3000 };
      api.setPath(`hints/${api.role}`, h - 1); api.setPath('endAt', g.endAt - 15000);
      say(`💡 ${w} commence par la lettre qui brille`); draw();
    };
    api.onChange(draw); api.every(500, draw); draw();
  },
  // En solo, Orange cherche ses mots à côté de toi
  soloBot(api) { return wordsearch.bot(api); },
  // Mode essai : le faux copain trouve ses mots petit à petit
  bot(api) {
    let t = 0;
    api.every(1500, () => {
      const g = api.g; if (!g.grid) return;
      t++;
      const left = (g.lists?.[api.role] || []).filter((w) => !g.found?.[w]);
      if (!left.length || t % 6) { if (left.length) api.setPath(`sel/${api.role}`, { s: Math.floor(Math.random() * g.size * g.size), e: Math.floor(Math.random() * g.size), at: Date.now() }); return; }
      const w = left[0], at = findWord(g.grid, g.size, w);
      if (at) api.setPath(`found/${w}`, { by: api.role, s: at.s, e: at.e });
    });
  },
};

export const GARDEN = { id: 'garden', emoji: '🌱', name: "Le potager d'Orange", desc: 'Invitez-vous au jardin : plantez, arrosez et déblayez ensemble en direct (ou chacun quand il veut). Le jardin grandit, les bons fruits nourrissent Orange.', async: true };
export function gardenNow(gd) {
  const now = Date.now(), h = (now - (gd?.updatedAt || now)) / 3.6e6;
  const water = Math.max(0, (gd?.water ?? 70) - 3 * h);
  const bugs = Math.min(5, (gd?.bugs ?? 0) + Math.floor((now - (gd?.bugAt || now)) / (3 * 3.6e6)));
  const healthy = water > 20 && bugs < 3;
  const growth = Math.max(0, (gd?.growth ?? 0) + (healthy ? h : -h / 2));
  const stages = ['🌱', '🌿', '🪴', '🌷', '🌻', '🌳'];
  return { water, bugs, healthy, growth, emoji: stages[Math.min(5, Math.floor(growth / 12))], stage: Math.min(5, Math.floor(growth / 12)) };
}


// ---------- LES MOTS D'ORANGE À DEUX ----------
// Une liste de mots à trouver ensemble, en même temps. Chacun ne voit QUE la moitié des indices :
// l'autre doit te décrire les siens ! Choisis un mot, puis touche les lettres du bas pour remplir les cases.
// Tu vois en direct ce que l'autre est en train d'écrire. Chaque mot trouvé dévoile une lettre du MOT SECRET.
const WD_SECRETS = ['ORANGE', 'AMOUR', 'BISOU', 'CALIN', 'TENDRESSE', 'ENSEMBLE', 'BONHEUR', 'TOUJOURS', 'DOUCEUR', 'COMPLICE'];
function makeWordsDuo(seed, count) {
  const r = rng(seed), lvl = count || 0; r(); r();
  const n = Math.min(18, 8 + Math.floor(lvl * 1.2)), picked = [], used = new Set();
  for (const c of shuffle(CLUES, r)) { if (picked.length >= n) break; const w = c[2]; if (used.has(w) || w.length > 12 || (lvl < 2 && w.length > 9)) continue; used.add(w); picked.push(c); }
  const secret = shuffle(WD_SECRETS.filter((w) => w.length <= picked.length), r)[0];
  return { lvl: lvl + 1, words: picked.map(([e, c, w], i) => ({ e, c, w, own: i % 2 ? 'b' : 'a' })), secret, sol: {}, fill: {}, hints: { a: Math.max(1, 3 - Math.floor(lvl / 5)), b: Math.max(1, 3 - Math.floor(lvl / 5)) }, rev: {}, dur: Math.round(40 + picked.length * Math.max(15, 28 - lvl * 0.8)), pen: 0 };
}
export const wordsduo = {
  id: 'wordsduo', levels: true, emoji: '🔤', name: 'Les mots d’Orange', desc: 'Des mots à trouver ensemble : chacun n’a que la moitié des indices. Mot secret à dévoiler !',
  chat: ['🔤 Ton indice ?', '👀 Je cherche', '✅ Trouvé !', '🆘 Aide-moi', '🔢 Combien de lettres ?', '💡 Ça commence par…', '👍'],
  init: (seed, count) => makeWordsDuo(seed, count),
  run(api) {
    const o = api.role === 'a' ? 'b' : 'a', W = () => api.g.words || [];
    html(api.root, `<div class="gpanel wd"><div class="ws-head"><b id="wd-t"></b><span id="wd-n"></span></div>
      <div class="wd-secret" id="wd-secret"></div>
      <div class="wd-list" id="wd-list"></div>
      <div class="wd-pad" id="wd-pad"></div>
      <div id="wd-msg" class="kmsg"></div></div>`);
    const $r = (q) => api.root.querySelector(q);
    const say = (t) => { const m = $r('#wd-msg'); if (!m) return; m.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => (m.textContent = ''), 2200); };
    let sel = null, cur = [], tiles = [], shake = 0, ended = false;
    const t0 = Date.now(), left = () => t0 + ((api.g.dur || 240) - (api.g.pen || 0)) * 1000 - Date.now(); // compté sur MON horloge (les téléphones n'ont pas la même heure)
    const tilesFor = (i) => { const w = W()[i].w, rr = rng(api.g.lvl * 999 + i * 77 + w.length), extra = Math.min(6, 2 + api.g.lvl); const AZ = 'AEIOURSTLNMCDPBG'; return shuffle([...w, ...Array.from({ length: extra }, () => AZ[Math.floor(rr() * AZ.length)])], rr).map((c) => ({ c, used: false })); };
    const revOf = (i) => api.g.rev?.[i] || 0;
    const pick = (i) => { if (api.g.sol?.[i]) return; sel = i; tiles = tilesFor(i); cur = []; const w = W()[i].w; for (let k = 0; k < revOf(i); k++) { const t = tiles.findIndex((x) => !x.used && x.c === w[k]); if (t >= 0) { tiles[t].used = true; cur.push(t); } } sendFill(); draw(); };
    const sendFill = () => { if (sel != null) api.setPath(`fill/${sel}/${api.role}`, cur.map((t) => tiles[t].c).join('') || ''); };
    const secretLetters = () => { const s = api.g.secret || '', nSol = Object.keys(api.g.sol || {}).length; return [...s].map((c, k) => (k < Math.floor((nSol / Math.max(1, W().length)) * s.length + 1e-9) ? c : '_')); };
    const draw = () => {
      if (!api.root.isConnected || !$r('#wd-t')) return;
      const g = api.g, words = W(), sol = g.sol || {}, nSol = Object.keys(sol).length;
      $r('#wd-t').textContent = `Niv. ${g.lvl || 1} · ⏱ ${Math.max(0, Math.ceil(left() / 1000))} s`;
      $r('#wd-n').textContent = `${nSol} / ${words.length} mots · 💡 ${g.hints?.[api.role] ?? 0}`;
      $r('#wd-secret').innerHTML = `<small>Mot secret</small> ${secretLetters().map((c) => `<b>${c}</b>`).join('')}`;
      const list = words.map((x, i) => {
        const done = sol[i], theirs = g.fill?.[i]?.[o] || '', mine = x.own === api.role, len = x.w.length;
        const boxes = Array.from({ length: len }, (_, k) => {
          const c = done ? x.w[k] : sel === i ? (cur[k] != null ? tiles[cur[k]].c : '') : k < revOf(i) ? x.w[k] : theirs[k] || '';
          const cls = done ? 'ok' : sel === i ? (cur[k] != null ? 'me' : '') : k < revOf(i) ? 'rev' : theirs[k] ? 'them' : '';
          return `<i class="${cls}">${c}</i>`;
        }).join('');
        return `<button class="wd-row ${done ? 'done' : ''} ${sel === i ? 'sel' : ''} ${sel === i && shake > Date.now() ? 'shake' : ''}" data-w="${i}">
          <span class="wd-clue">${mine || done || api.solo ? `${x.e} ${x.c}` : `🔒 Indice chez ${esc(api.them)}`}${done ? ` <em style="color:${WS_COL[done]}">✓ ${done === api.role ? 'toi' : esc(api.them)}</em>` : ''}</span><span class="wd-boxes">${boxes}</span></button>`;
      }).join('');
      if ($r('#wd-list').dataset.h !== list) { $r('#wd-list').dataset.h = list; $r('#wd-list').innerHTML = list; api.root.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => pick(+b.dataset.w))); }
      const pad = sel == null ? '<p class="muted center small">Touche un mot pour l’écrire. Les indices cachés 🔒 : demande à l’autre de te les dire !</p>'
        : `<div class="wd-tiles">${tiles.map((t, k) => `<button data-t="${k}" ${t.used ? 'class="used" disabled' : ''}>${t.c}</button>`).join('')}</div>
          <div class="row"><button class="secondary" data-a="del">⌫ Effacer</button><button class="secondary" data-a="hint" ${(g.hints?.[api.role] ?? 0) ? '' : 'disabled'}>💡 Une lettre (-10 s)</button><button class="secondary" data-a="close">Fermer</button></div>`;
      if ($r('#wd-pad').dataset.h !== pad) { $r('#wd-pad').dataset.h = pad; $r('#wd-pad').innerHTML = pad; bindPad(); }
      if (api.host && !ended && words.length && nSol === words.length) { ended = true; api.end({ win: true, text: `Les ${words.length} mots trouvés ensemble ! Mot secret : ${g.secret} 💞` }); }
      if (api.host && !ended && left() < 0) { ended = true; api.end({ win: nSol >= words.length * 0.7, text: `${nSol} mots sur ${words.length} trouvés. Le mot secret était ${g.secret}.` }); }
    };
    const check = () => {
      const x = W()[sel], got = cur.map((t) => tiles[t].c).join('');
      if (got === x.w) { api.setPath(`sol/${sel}`, api.role); api.setPath(`fill/${sel}/${api.role}`, ''); say(x.own === api.role ? 'Bravo ! ✨' : `Bravo ! C’était un indice de ${api.them} 💕`); navigator.vibrate?.(40); sel = null; draw(); return; }
      shake = Date.now() + 500; say('Pas tout à fait… essaie encore'); setTimeout(() => { const keep = revOf(sel); cur.slice(keep).forEach((t) => (tiles[t].used = false)); cur = cur.slice(0, keep); sendFill(); draw(); }, 550); draw();
    };
    const bindPad = () => {
      api.root.querySelectorAll('#wd-pad [data-t]').forEach((b) => (b.onclick = () => { if (sel == null || api.g.sol?.[sel]) return; const k = +b.dataset.t; if (tiles[k].used || cur.length >= W()[sel].w.length) return; tiles[k].used = true; cur.push(k); sendFill(); draw(); if (cur.length === W()[sel].w.length) check(); }));
      api.root.querySelector('#wd-pad [data-a=del]')?.addEventListener('click', () => { if (cur.length > revOf(sel)) { tiles[cur.pop()].used = false; sendFill(); draw(); } });
      api.root.querySelector('#wd-pad [data-a=close]')?.addEventListener('click', () => { if (sel != null) api.setPath(`fill/${sel}/${api.role}`, ''); sel = null; draw(); });
      api.root.querySelector('#wd-pad [data-a=hint]')?.addEventListener('click', () => {
        const h = api.g.hints?.[api.role] ?? 0; if (!h || sel == null) return;
        const nr = revOf(sel) + 1; if (nr >= W()[sel].w.length) return say('Il ne reste qu’une lettre, tu peux le faire !');
        api.setPath(`hints/${api.role}`, h - 1); api.setPath(`rev/${sel}`, nr); api.setPath('pen', (api.g.pen || 0) + 10);
        const i = sel; setTimeout(() => pick(i), 80); say('💡 Une lettre offerte (-10 s)');
      });
    };
    api.onChange(() => { if (sel != null && api.g.sol?.[sel]) { say(`${api.them} a trouvé ce mot !`); sel = null; } draw(); });
    api.every(500, draw); draw();
  },
  // En solo : tu vois tous les indices, et Orange trouve de temps en temps un de ses mots
  soloBot(api) {
    let t = 0;
    api.every(1000, () => {
      t++; if (t < 20 || t % 18) return;
      const words = api.g.words || [], left = words.map((x, i) => [x, i]).filter(([x, i]) => x.own === api.role && !api.g.sol?.[i]);
      if (left.length > 1) api.setPath(`sol/${left[Math.floor(Math.random() * left.length)][1]}`, api.role);
    });
  },
};

// ---------- LA PÊCHE D'ORANGE (en même temps, à deux) ----------
// Chacun a sa canne et promène son hameçon dans le lac avec le doigt. Quand ça mord : « Mouliner ! » vite.
// La CARPE GÉANTE ne se pêche qu'à deux : quand elle mord, l'autre doit venir mouliner aussi.
// 🐡 poisson-globe : toxique, pas pour Orange ! 👢 vieille botte : rien. Les poissons vont dans le garde-manger d'Orange.
const FISH_KINDS = { n: { e: '🐟', p: 1, f: 1 }, t: { e: '🐠', p: 2, f: 1 }, g: { e: '🐡', p: -2, f: 0 }, j: { e: '👢', p: 0, f: 0 }, big: { e: '🐟', p: 6, f: 3 }, o: { e: '🐙', p: 4, f: 2, hard: 1.6 }, z: { e: '🦑', p: 3, f: 2, hard: 1.3, zig: 1 }, s: { e: '🦀', p: -1, f: 0 } };
const FISH_MS = 120000;
export const fishing = {
  id: 'fishing', levels: true, emoji: '🎣', name: 'La pêche d’Orange', desc: 'Pêchez ensemble, en même temps : chacun sa canne, la carpe géante se tire à deux. À chaque niveau : objectif plus haut, poissons plus rapides, pieuvres et calamars, pêche de nuit…',
  chat: ['🎣 Ça mord !', '🐋 Viens m’aider !', '⬅️ À gauche', '➡️ À droite', '⬇️ Plus profond', '🐡 Attention globe', '👍'],
  init: (seed, count) => ({ seed, lvl: (count || 0) + 1, startAt: Date.now(), endAt: Date.now() + FISH_MS, caught: {}, bite: {}, hook: {}, pull: {} }),
  run(api) {
    const me = api.role, o = me === 'a' ? 'b' : 'a', W = 320, H = 460, WATER = 110;
    html(api.root, `<div class="gpanel fsh"><div class="lv-hud"><b id="fs-st"></b><span id="fs-t"></span></div>
      <canvas width="${W}" height="${H}" class="gcanvas tall fs-cv" id="fs-c"></canvas>
      <div id="fs-msg" class="kmsg"></div>
      <button class="big fs-reel" id="fs-reel">🎣 Mouliner !</button>
      <p class="muted small center">Glisse le doigt dans l’eau pour promener ton hameçon (${me === 'a' ? 'rose' : 'bleu'}). Quand ça mord, mouline vite !</p></div>`);
    const cv = api.root.querySelector('#fs-c'), g = cv.getContext('2d');
    const say = (t) => { const m = api.root.querySelector('#fs-msg'); if (!m) return; m.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => (m.textContent = ''), 1800); };
    let t0 = performance.now(); // chacun compte depuis l'ouverture du jeu chez lui (les 2 horloges des téléphones ne sont pas réglées pareil)
    const el = () => (performance.now() - t0) / 1000;
    // l'hôte donne l'heure du lac chaque seconde : celui qui arrive (ou revient) en retard voit les MÊMES poissons au même endroit
    let lastClk = null;
    if (api.host) api.every(1000, () => api.setPath('clk', Math.round(el() * 10) / 10));
    else api.every(200, () => { const c = api.g.clk; if (c == null || c === lastClk) return; lastClk = c; const target = c + 0.3; if (Math.abs(el() - target) > 1) t0 = performance.now() - target * 1000; });
    // les poissons : même chemin chez les deux (calculé à partir de la graine)
    // niveau : poissons plus rapides, plus de pièges, nouvelles espèces, pêche de nuit, objectif plus haut
    const LV = api.g.lvl || 1, speedK = 1 + Math.min(1.2, (LV - 1) * 0.07), bad = Math.min(0.3, 0.12 + (LV - 1) * 0.015), night = LV >= 4 && LV % 3 !== 2;
    const GOAL = Math.min(api.solo ? 26 : 24, api.solo ? 15 + Math.floor((LV - 1) * 0.6) : 8 + Math.floor((LV - 1) * 0.9)), BITE_R = Math.max(12, 20 - (LV - 1) * 0.6), DECAY = 22 + Math.min(20, (LV - 1) * 1.5);
    const R = rng(api.g.seed), fish = [];
    for (let i = 0; i < 70; i++) {
      const at = i * 1.7 + R() * 1.2, y = WATER + 40 + R() * (H - WATER - 80), dir = R() < 0.5 ? 1 : -1, sp = (30 + R() * 50) * speedK, x = R();
      const k = (i % 14 === 9 || (LV >= 6 && i % 14 === 3)) ? 'big' : x < bad ? 'g' : x < bad + 0.08 ? 'j' : LV >= 3 && x < bad + 0.08 + Math.min(0.08, LV * 0.012) ? 'o' : LV >= 5 && x < bad + 0.18 ? 'z' : LV >= 7 && x < bad + 0.22 ? 's' : x < 0.5 ? 't' : 'n';
      fish.push({ id: i, at, y, dir, sp: k === 'big' ? 22 * speedK : k === 'z' ? sp * 1.4 : sp, k, wob: R() * 6 });
    }
    const posOf = (f, t) => { const dt = t - f.at; if (dt < 0) return null; const x = f.dir > 0 ? -30 + dt * f.sp : W + 30 - dt * f.sp; if (x < -40 || x > W + 40) return null; return [x, f.y + Math.sin(dt * (FISH_KINDS[f.k].zig ? 5 : 2) + f.wob) * (FISH_KINDS[f.k].zig ? 26 : 8)]; };
    let hook = { x: me === 'a' ? W * 0.3 : W * 0.7, y: WATER + 80 }, lastHookSend = 0, reel = null, taps = 0;
    const sendHook = () => { if (Date.now() - lastHookSend < 400) return; lastHookSend = Date.now(); api.setPath(`hook/${me}`, { x: Math.round(hook.x), y: Math.round(hook.y) }); };
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height]; };
    cv.style.touchAction = 'none';
    cv.__f = { fish, el: () => el(), posOf, setHook: (x, y) => { hook = { x, y }; lastHookSend = 0; sendHook(); }, reel: () => reel }; // pour les tests
    const move = (e) => { if (reel) return; const [x, y] = pos(e); hook = { x: clamp(x, 10, W - 10), y: clamp(y, WATER + 10, H - 10) }; sendHook(); };
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); move(e); });
    cv.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'touch') move(e); });
    const caughtBy = (id) => api.g.caught?.[id];
    const biteOf = (id) => api.g.bite?.[id];
    const seenAt = {}; // quand J'AI vu la touche (heure locale)
    const BIG_MS = 12000, bigP = (pu, at) => Math.min(60, (pu.a || 0) * 4) + Math.min(60, (pu.b || 0) * 4) - ((performance.now() - at) / 1000) * 2; // à deux obligatoire : chacun max 60 (15 tapes chacun)
    const big = () => { for (const [id, b] of Object.entries(api.g.bite || {})) { if (!b || caughtBy(id) || fish[id]?.k !== 'big') continue; seenAt[id] ??= performance.now(); if (performance.now() - seenAt[id] < BIG_MS) return { id: +id, ...b }; } return null; };
    api.root.querySelector('#fs-reel').onclick = () => {
      if (reel) { reel.p += fish[reel.id].k === 'big' ? 0 : 14 / (FISH_KINDS[fish[reel.id].k].hard || 1); taps++; if (fish[reel.id].k === 'big') api.setPath(`pull/${reel.id}/${me}`, taps); navigator.vibrate?.(15); return; }
      const bg = big(); if (bg && bg.by !== me) { reel = { id: bg.id, p: 0, at: seenAt[bg.id] ?? performance.now(), help: true }; taps = api.g.pull?.[bg.id]?.[me] || 0; taps++; api.setPath(`pull/${bg.id}/${me}`, taps); say('Tu aides à tirer la carpe ! Mouline vite !'); return; }
      say('Rien au bout de la ligne… promène ton hameçon près d’un poisson');
    };
    const land = (f) => {
      const K = FISH_KINDS[f.k];
      if (caughtBy(f.id)) return;
      api.setPath(`caught/${f.id}`, { by: me, k: f.k });
      say(f.k === 'g' ? '🐡 Poisson-globe : toxique, pas pour Orange ! -2' : f.k === 's' ? '🦀 Un crabe qui pince ! -1' : f.k === 'o' ? '🐙 Une pieuvre ! +4' : f.k === 'z' ? '🦑 Un calamar ! +3' : f.k === 'j' ? '👢 Une vieille botte… raté !' : f.k === 'big' ? '🐟 LA CARPE GÉANTE ! Bravo à vous deux ! +6' : `${K.e} Attrapé ! +${K.p}`);
    };
    const draw = () => {
      if (!cv.isConnected || !api.root.querySelector('#fs-st')) return;
      const t = el(), now = performance.now(), G = api.g;
      // décor
      g.fillStyle = '#bfe6ff'; g.fillRect(0, 0, W, WATER); g.fillStyle = '#8fd070'; g.fillRect(0, WATER - 24, W, 24);
      g.fillStyle = '#ffe14d'; g.beginPath(); g.arc(W - 40, 30, 16, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
      const wg = g.createLinearGradient(0, WATER, 0, H); wg.addColorStop(0, '#5fb6e8'); wg.addColorStop(1, '#2a6fa8'); g.fillStyle = wg; g.fillRect(0, WATER, W, H - WATER);
      g.strokeStyle = '#ffffff40'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { const y = WATER + 20 + i * 45, x = ((i * 70 + t * 20) % (W + 60)) - 30; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 12, y - 5, x + 24, y); g.stroke(); }
      // les deux pêcheurs sur la rive + Orange au milieu avec son seau
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '30px system-ui'; g.fillText('🧍🏾‍♀️', W * 0.18, WATER - 34); g.fillText('🧍🏾‍♂️', W * 0.82, WATER - 34); g.fillText('🐱', W / 2, WATER - 30); g.font = '20px system-ui'; g.fillText('🪣', W / 2 + 24, WATER - 22);
      // poissons
      g.font = '26px system-ui';
      for (const f of fish) {
        if (caughtBy(f.id)) continue;
        const b = biteOf(f.id); let p = posOf(f, t);
        if (b) { const hk = b.by === me ? hook : G.hook?.[b.by]; if (hk) p = [hk.x + Math.sin(now / 80) * 5, hk.y + 12]; }
        if (!p) continue;
        g.save(); g.translate(p[0], p[1]); g.scale(-f.dir, 1); if (f.k === 'big') g.scale(1.9, 1.9); g.fillText(FISH_KINDS[f.k].e, 0, 0); g.restore();
      }
      // lignes et hameçons
      const drawHook = (hk, col, x0) => { if (!hk) return; g.strokeStyle = '#ffffffcc'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, WATER - 60); g.quadraticCurveTo((x0 + hk.x) / 2, WATER - 20, hk.x, hk.y); g.stroke(); g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.arc(hk.x, hk.y + 5, 6, 0, Math.PI); g.stroke(); g.fillStyle = col; g.beginPath(); g.arc(hk.x, hk.y - 6, 5, 0, 7); g.fill(); };
      drawHook(G.hook?.[o], o === 'a' ? '#ff4f8b' : '#3d8bff', o === 'a' ? W * 0.18 : W * 0.82);
      drawHook(hook, me === 'a' ? '#ff4f8b' : '#3d8bff', me === 'a' ? W * 0.18 : W * 0.82);
      if (night) { // pêche de nuit : on ne voit que près des hameçons (lampes)
        g.save(); g.fillStyle = 'rgba(8,16,40,.82)'; g.beginPath(); g.rect(0, WATER, W, H - WATER);
        for (const hk of [hook, G.hook?.[o]]) if (hk) { g.moveTo(hk.x + 72, hk.y); g.arc(hk.x, hk.y, 72, 0, Math.PI * 2, true); }
        g.fill('evenodd'); g.restore(); g.fillStyle = '#fff'; g.font = '12px system-ui'; g.fillText('🌙 Pêche de nuit', 50, WATER + 12);
      }
      // jauge de moulinet
      if (reel) {
        const f = fish[reel.id], bigF = f.k === 'big';
        let p = reel.p;
        if (bigF) p = bigP(G.pull?.[reel.id] || {}, reel.at);
        g.fillStyle = '#ffffffe0'; g.fillRect(20, H - 40, W - 40, 22); g.strokeStyle = INK; g.lineWidth = 2.5; g.strokeRect(20, H - 40, W - 40, 22);
        g.fillStyle = bigF ? '#ffd54d' : '#7be08f'; g.fillRect(22, H - 38, (W - 44) * clamp(p / 100, 0, 1), 18);
        g.fillStyle = INK; g.font = 'bold 13px system-ui'; g.fillText(bigF ? `CARPE GÉANTE À DEUX ! toi ${Math.min(15, G.pull?.[reel.id]?.[me] || 0)}/15 · ${api.them} ${Math.min(15, G.pull?.[reel.id]?.[o] || 0)}/15` : 'Mouline !', W / 2, H - 29);
      }
      const got = Object.values(G.caught || {}), pts = got.reduce((a, c) => a + (FISH_KINDS[c.k]?.p || 0), 0), forO = got.reduce((a, c) => a + (FISH_KINDS[c.k]?.f || 0), 0);
      const q = (s) => api.root.querySelector(s);
      q('#fs-st').textContent = `Niv. ${LV} · 🐟 ${forO}/${GOAL} pour Orange · ${pts} pts`; q('#fs-t').textContent = `⏱ ${Math.max(0, Math.ceil(FISH_MS / 1000 - t))} s`;
      const bg = big(); q('#fs-reel').classList.toggle('pulse', !!reel || !!(bg && bg.by !== me));
      if (bg && bg.by !== me && !reel) say(`🐋 ${api.them} a ferré la carpe géante ! Viens mouliner aussi, vite !`);
    };
    // la logique (chez moi) : touches, moulinet
    api.every(50, () => {
      draw();
      const t = el(), now = performance.now(), G = api.g;
      if (reel) {
        const f = fish[reel.id];
        if (caughtBy(f.id)) { reel = null; return; }
        if (f.k === 'big') {
          const p = bigP(G.pull?.[f.id] || {}, reel.at);
          if (p >= 100) { land(f); reel = null; } // le premier qui voit la jauge pleine la ramène (pour les deux)
          else if (reel.help) { if (!biteOf(f.id) && now - reel.at > 1500) { reel = null; say('La carpe s’est échappée… 😿'); } } // c'est celui qui l'a ferrée qui décide si elle s'échappe
          else if (now - reel.at > BIG_MS) { api.setPath(`bite/${f.id}`, null); reel = null; say('La carpe s’est échappée… il fallait tirer à deux !'); }
          return;
        }
        reel.p -= DECAY * 0.05;
        if (reel.p >= 100) { land(f); reel = null; }
        else if (reel.p < -10 || now - reel.at > 6000) { api.setPath(`bite/${f.id}`, null); reel = null; say('Il s’est décroché… 😿'); }
        return;
      }
      for (const f of fish) {
        if (caughtBy(f.id) || biteOf(f.id)) continue;
        const p = posOf(f, t); if (!p) continue;
        if (Math.hypot(p[0] - hook.x, p[1] - hook.y) < (f.k === 'big' ? 30 : BITE_R)) {
          api.setPath(`bite/${f.id}`, { by: me, seen: Date.now() }); reel = { id: f.id, p: 20, at: now }; taps = 0;
          say(f.k === 'big' ? `🐋 La carpe géante ! Appelle ${api.them} pour tirer à deux !` : 'Ça mord ! Mouline vite !'); navigator.vibrate?.(60);
          break;
        }
      }
    });
    // la fin : l'hôte termine ; si son résultat n'arrive pas (téléphone en veille, réseau…), l'autre termine lui-même
    api.every(500, () => {
      const G = api.g;
      if (el() * 1000 > FISH_MS + (api.host ? 300 : 7000)) {
        const got = Object.values(G.caught || {}), forO = got.reduce((a, c) => a + (FISH_KINDS[c.k]?.f || 0), 0), big = got.filter((c) => c.k === 'big').length, glob = got.filter((c) => c.k === 'g').length;
        const goal = GOAL; api.end({ win: forO >= goal, pantry: forO ? { fish: Math.min(8, forO) } : null, text: `${forO} poisson${forO > 1 ? 's' : ''} pour Orange${big ? ` dont ${big} carpe${big > 1 ? 's' : ''} géante${big > 1 ? 's' : ''} 🐋` : ''}${glob ? ` · ${glob} poisson-globe rejeté 🐡` : ''} ${forO >= goal ? '🎉 Orange va se régaler !' : `(objectif : ${goal})`}${forO ? ` · ${Math.min(8, forO)} poissons au garde-manger` : ''}` });
      }
    });
  },
};

// En solo : Orange rame avec toi (il suit ton rythme) et tourne de son côté quand tu touches son bouton
boat.soloBot = (api, { mate }) => {
  boat.run(api);
  const me = api.role, o = me === 'a' ? 'b' : 'a';
  mate.addEventListener('solo-turn', () => api.root.querySelector('#bt-turn')?.click());
  const num = (v) => parseInt(v || '0', 10) || 0;
  let seen = num(api.g.row?.[o]);
  api.every(60, () => { const n = num(api.g.row?.[o]); if (n > seen) { seen = n; setTimeout(() => api.root.querySelector('#bt-row')?.click(), 60 + Math.random() * 90); } });
};
// En solo : Orange pêche avec sa propre canne, et vient tirer la carpe géante avec toi
fishing.soloBot = (api) => {
  fishing.run(api);
  let target = null, retarget = 0, lastTap = 0, off = [0, 0];
  api.every(150, () => {
    const cv = api.root.querySelector('#fs-c'), f = cv?.__f, btn = api.root.querySelector('#fs-reel'); if (!f || !btn) return;
    const now = Date.now();
    if (f.reel() || btn.classList.contains('pulse')) { if (now - lastTap > 200 + Math.random() * 100) { lastTap = now; btn.click(); } return; }
    if (now > retarget || !target) {
      retarget = now + 5000 + Math.random() * 4000; off = [(Math.random() - 0.5) * 50, (Math.random() - 0.5) * 50];
      const t = f.el() + 1.2, cands = f.fish.filter((x) => x.k !== 'j' && (x.k !== 'g' || Math.random() < 0.15)).map((x) => [x, f.posOf(x, t)]).filter(([, p]) => p && p[0] > 30 && p[0] < 290);
      target = cands.length ? cands[Math.floor(Math.random() * cands.length)][0] : null;
    }
    if (target) { const p = f.posOf(target, f.el() + 0.4); if (p) f.setHook(p[0] + off[0], p[1] + off[1]); else target = null; } // Orange vise approximativement
  });
};


// ---------- DESSINE ET DEVINE EN DIRECT ----------
// Chacun son tour : l'un choisit un mot et dessine, l'autre voit le dessin SE FAIRE en direct et tape ses idées.
// Le dessinateur voit les propositions arriver. Points pour vous deux : plus vite c'est trouvé, plus ça rapporte.
const PD_WORDS = [
  ['chat', 'maison', 'soleil', 'cœur', 'arbre', 'fleur', 'lune', 'poisson', 'ballon', 'glace', 'banane', 'étoile', 'pomme', 'nuage', 'escargot', 'oiseau', 'lit', 'clé', 'pizza', 'cadeau'],
  ['voiture', 'avion', 'plage', 'gâteau', 'guitare', 'bateau', 'pluie', 'couronne', 'chaussure', 'lunettes', 'téléphone', 'montagne', 'parapluie', 'bougie', 'vélo', 'piscine', 'fusée', 'dragon', 'sirène', 'robot'],
  ['bisou', 'câlin', 'vacances', 'cinéma', 'mariage', 'karaoké', 'pique-nique', 'sieste', 'réveil', 'selfie', 'anniversaire', 'dispute', 'rendez-vous', 'feu d’artifice', 'bain moussant', 'petit déjeuner', 'bonhomme de neige', 'lune de miel', 'saint-valentin', 'déménagement'],
];
const PD_COLS = ['#141014', '#ff4f8b', '#3d8bff', '#3cc47c', '#ffb020', '#8b5a3c', '#a970ff', '#ffffff'];
const PD_ROUNDS = 6, PD_DRAW = 80;
const pdPlain = (x) => String(x).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const pdEnc = (st) => `${st.c}${Math.round(st.s).toString(36).padStart(2, '0')}${enc36(st.p)}`;
const pdDec = (x) => ({ c: +x[0], s: parseInt(x.slice(1, 3), 36), p: dec36(x.slice(3)) });
// en solo, Orange dessine ces modèles
const PD_BOT = [['cœur', 0], ['étoile', 1], ['soleil', 2], ['maison', 3], ['poisson', 4], ['fleur', 5], ['chat', 6], ['bateau', 7], ['cadeau', 8]];
export const pictoLive = {
  id: 'pictolive', emoji: '🖍️', name: 'Dessine et devine', desc: 'En direct : l’un dessine, l’autre voit le dessin se faire et devine. Chacun son tour !',
  chat: ['🤔 Indice ?', '🔥 Presque !', '😂', '👀 Je regarde', '⏳ Attends', '👍', '❤️'],
  init: (seed, count) => ({ seed, r: 0, phase: 'pick', first: count % 2 ? 'b' : 'a', score: 0, found: 0 }),
  run(api) {
    const me = api.role, o = me === 'a' ? 'b' : 'a', R = rng(api.g.seed);
    const drawerOf = (r) => (r % 2 === 0 ? api.g.first : api.g.first === 'a' ? 'b' : 'a');
    const picksOf = (r) => { const rr = rng(api.g.seed + r * 7919); rr(); return PD_WORDS.map((l) => l[Math.floor(rr() * l.length)]); };
    html(api.root, `<div class="gpanel pd"><div class="lv-hud"><b id="pd-st"></b><span id="pd-t"></span></div>
      <div id="pd-who" class="pd-who"></div>
      <div id="pd-top"></div>
      <div class="pd-wrap"><canvas width="320" height="320" class="gcanvas pic-cv" id="pd-c"></canvas><div id="pd-over" class="pd-over hidden"></div></div>
      <div id="pd-tools"></div>
      <div id="pd-guesses" class="pd-guesses"></div>
      <div id="pd-msg" class="kmsg"></div></div>`);
    const $r = (q) => api.root.querySelector(q);
    const cv = $r('#pd-c'), g = cv.getContext('2d');
    const say = (t) => { const m = $r('#pd-msg'); if (!m) return; m.textContent = t; clearTimeout(say.t); say.t = setTimeout(() => (m.textContent = ''), 2200); };
    let col = 0, size = 6, cur = null, myStrokes = [], lastCurSend = 0, phaseSeen = {}, ui = '', guessN = 0, lastGuessShown = -1;
    const phaseKey = () => `${api.g.r}:${api.g.phase}`;
    const since = () => { const k = phaseKey(); phaseSeen[k] ??= performance.now(); return (performance.now() - phaseSeen[k]) / 1000; };
    const strokesOf = (r) => Object.entries(api.g.st?.[r] || {}).filter(([, v]) => v).sort((x, y) => +x[0] - +y[0]).map(([, v]) => pdDec(v));
    const paint = () => {
      const r = api.g.r, list = drawerOf(r) === me ? myStrokes : strokesOf(r);
      const c2 = drawerOf(r) === me ? (cur ? [cur] : []) : api.g.ink?.[r] ? [pdDec(api.g.ink[r])] : [];
      g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 320); g.lineCap = g.lineJoin = 'round';
      for (const st of [...list, ...c2]) { g.strokeStyle = PD_COLS[st.c] || INK; g.lineWidth = st.s; g.beginPath(); st.p.forEach(([x, y], i) => (i ? g.lineTo(x * 320, y * 320) : g.moveTo(x * 320, y * 320))); if (st.p.length === 1) g.lineTo(st.p[0][0] * 320 + 0.1, st.p[0][1] * 320); g.stroke(); }
    };
    // dessin (seulement pour le dessinateur, pendant la phase « draw »)
    const canDraw = () => api.g.phase === 'draw' && drawerOf(api.g.r) === me;
    const pos = (e) => { const b = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), Math.max(0, Math.min(1, (e.clientY - b.top) / b.height))]; };
    cv.style.touchAction = 'none';
    const sendCur = (force) => { if (!cur) return; if (!force && Date.now() - lastCurSend < 250) return; lastCurSend = Date.now(); api.setPath(`ink/${api.g.r}`, pdEnc(cur)); };
    cv.addEventListener('pointerdown', (e) => { if (!canDraw()) return; cv.setPointerCapture?.(e.pointerId); cur = { c: col, s: col === 7 ? 22 : size, p: [pos(e)] }; paint(); sendCur(true); });
    cv.addEventListener('pointermove', (e) => { if (!cur) return; const q = pos(e), l = cur.p[cur.p.length - 1]; if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.008) { cur.p.push(q); if (cur.p.length > 140) { endStroke(); cur = { c: col, s: cur.s, p: [q] }; } paint(); sendCur(); } });
    const endStroke = () => { if (!cur) return; const r = api.g.r, k = myStrokes.length; myStrokes.push(cur); api.setPath(`st/${r}/${k}`, pdEnc(cur)); cur = null; api.setPath(`ink/${r}`, null); paint(); };
    cv.addEventListener('pointerup', endStroke); cv.addEventListener('pointercancel', endStroke);
    const toolsHTML = () => `<div class="pic-cols">${PD_COLS.map((c, i) => `<button data-c="${i}" style="--c:${c}" class="${i === col ? 'on' : ''}">${c === '#ffffff' ? '🧽' : ''}</button>`).join('')}</div>
      <div class="row"><button class="secondary" data-a="size">${size === 6 ? '✏️ Fin' : size === 11 ? '🖍️ Moyen' : '🖌️ Gros'}</button><button class="secondary" data-a="undo">↩️ Annuler</button><button class="secondary" data-a="clear">🗑️ Tout effacer</button><button class="secondary" data-a="giveup">🏳️ Passer</button></div>`;
    const bindTools = () => {
      api.root.querySelectorAll('#pd-tools [data-c]').forEach((b) => (b.onclick = () => { col = +b.dataset.c; api.root.querySelectorAll('#pd-tools [data-c]').forEach((x) => x.classList.toggle('on', x === b)); }));
      $r('#pd-tools [data-a=size]').onclick = (e) => { size = size === 6 ? 11 : size === 11 ? 18 : 6; e.currentTarget.textContent = size === 6 ? '✏️ Fin' : size === 11 ? '🖍️ Moyen' : '🖌️ Gros'; };
      $r('#pd-tools [data-a=undo]').onclick = () => { if (!myStrokes.length) return; const k = myStrokes.length - 1; myStrokes.pop(); api.setPath(`st/${api.g.r}/${k}`, null); paint(); };
      $r('#pd-tools [data-a=clear]').onclick = () => { const r = api.g.r; myStrokes.forEach((_, k) => api.setPath(`st/${r}/${k}`, null)); myStrokes = []; paint(); };
      $r('#pd-tools [data-a=giveup]').onclick = () => finishRound(false);
    };
    const finishRound = (ok, left = 0) => {
      const r = api.g.r; if (api.g.phase !== 'draw' || api.g.res?.[r]) return;
      const mult = (api.g.lvl ?? 0) + 1, pts = ok ? Math.round((10 + (left / PD_DRAW) * 20) * mult) : 0;
      api.setPath(`res/${r}`, { ok: ok ? 1 : 0, pts, by: me });
      api.set({ phase: 'res', score: (api.g.score || 0) + pts, found: (api.g.found || 0) + (ok ? 1 : 0) });
    };
    const hintOf = (word, t) => { const letters = [...word], idx = letters.map((c, i) => i).filter((i) => /[a-zà-ÿœ]/i.test(letters[i])), n = Math.min(idx.length - 1, Math.floor(Math.max(0, t - 25) / 15)); const rr = rng(api.g.seed + api.g.r), order = shuffle(idx, rr).slice(0, Math.max(0, n)); return letters.map((c, i) => (/[a-zà-ÿœ]/i.test(c) ? `<span>${order.includes(i) ? esc(c.toUpperCase()) : '_'}</span>` : `<span class="sp">${c === ' ' ? '&nbsp;' : esc(c)}</span>`)).join(''); };
    const tryGuess = () => {
      const inp = $r('#pd-in'); const v = inp?.value || ''; if (!v.trim() || api.g.phase !== 'draw') return;
      inp.value = ''; const r = api.g.r;
      api.setPath(`gs/${r}/${guessN++}`, v.slice(0, 30));
      if (pdPlain(v) === pdPlain(api.g.word)) { navigator.vibrate?.(60); finishRound(true, Math.max(0, PD_DRAW - since())); }
      else { inp.classList.remove('shake'); void inp.offsetWidth; inp.classList.add('shake'); say(`« ${v} » ? Non… encore !`); }
    };
    const render = () => {
      if (!api.root.isConnected || !$r('#pd-st')) return;
      const G = api.g, r = G.r, d = drawerOf(r), iDraw = d === me, them = esc(api.them), phase = G.phase;
      $r('#pd-st').textContent = `Manche ${Math.min(r + 1, PD_ROUNDS)}/${PD_ROUNDS} · ⭐ ${G.score || 0} pts ensemble`;
      $r('#pd-t').textContent = phase === 'draw' ? `⏱ ${Math.max(0, Math.ceil(PD_DRAW - since()))} s` : '';
      $r('#pd-who').innerHTML = phase === 'end' ? '' : iDraw ? `<b class="pd-me">✏️ C’est TOI qui dessines</b><span>${them} devine</span>` : `<b class="pd-them">👀 ${them} dessine</b><span>C’est toi qui devines</span>`;
      let top = '', tools = '', over = '';
      if (phase === 'pick') {
        if (iDraw) top = `<h3>Choisis ton mot 🖍️</h3><div class="pic-pick">${picksOf(r).map((w, i) => `<button data-l="${i}"><b>${['Facile', 'Moyen', 'Difficile'][i]} ×${i + 1}</b><span>« ${esc(w)} »</span></button>`).join('')}</div>`;
        else over = `<div><div class="spinner"></div><b>${them} choisit un mot…</b><small>Prépare-toi à deviner !</small></div>`;
      } else if (phase === 'draw') {
        if (iDraw) { top = `<p class="pd-word">Dessine : <b>« ${esc(G.word)} »</b> <small>×${(G.lvl ?? 0) + 1} · sans écrire de lettres !</small></p>`; tools = toolsHTML(); }
        else top = `<div class="pic-hint">${hintOf(G.word || '', since())}</div><div class="pic-guess"><input class="ginput" id="pd-in" placeholder="Ta réponse…" autocomplete="off" autocapitalize="off"><button class="big" id="pd-ok">OK</button></div>`;
      } else if (phase === 'res') {
        const res = G.res?.[r] || {};
        over = `<div class="pd-res"><b>${res.ok ? `🎉 Trouvé ! +${res.pts} pts` : '😿 Pas trouvé…'}</b><span>C’était « ${esc(G.word || '')} »</span><small>${r + 1 < PD_ROUNDS ? `Manche suivante : ${drawerOf(r + 1) === me ? 'c’est toi qui dessines !' : `${them} dessine.`}` : 'Dernière manche !'}</small></div>`;
      }
      // on ne reconstruit le haut que quand ça change (sinon le champ de réponse perdrait le texte tapé)
      const key = `${r}|${phase}|${iDraw}|${phase === 'draw' && !iDraw ? hintOf(G.word || '', since()) : ''}|${phase === 'pick' && iDraw}`;
      if (key !== ui) {
        const typed = $r('#pd-in')?.value || '', focus = document.activeElement?.id === 'pd-in';
        ui = key; $r('#pd-top').innerHTML = top; $r('#pd-tools').innerHTML = tools; if (tools) bindTools();
        const inp = $r('#pd-in'); if (inp) { inp.value = typed; if (focus) inp.focus(); inp.onkeydown = (e) => { if (e.key === 'Enter') tryGuess(); }; $r('#pd-ok').onclick = tryGuess; }
        api.root.querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => { const l = +b.dataset.l; myStrokes = []; api.set({ word: picksOf(r)[l], lvl: l, phase: 'draw' }); }));
      }
      const ov = $r('#pd-over'); if (ov.dataset.h !== over) { ov.dataset.h = over; ov.innerHTML = over; ov.classList.toggle('hidden', !over); }
      // les propositions de celui qui devine (visibles par les deux)
      const gs = Object.entries(G.gs?.[r] || {}).sort((x, y) => +x[0] - +y[0]).map(([, v]) => v).slice(-5);
      const gh = gs.length && phase !== 'pick' ? `<small>${iDraw ? `${them} propose :` : 'Tes idées :'}</small> ${gs.map((v) => `<span>${esc(v)}</span>`).join('')}` : '';
      const gEl = $r('#pd-guesses'); if (gEl.dataset.h !== gh) { gEl.dataset.h = gh; gEl.innerHTML = gh; if (iDraw && gs.length > lastGuessShown && lastGuessShown >= 0) navigator.vibrate?.(15); lastGuessShown = gs.length; }
      paint();
    };
    api.onChange(render);
    // le dessinateur : fin du temps
    api.every(250, () => { render(); if (api.g.phase === 'draw' && drawerOf(api.g.r) === me && since() > PD_DRAW) finishRound(false); });
    // l'hôte fait avancer les manches
    if (api.host) api.every(400, () => {
      const G = api.g;
      if (G.phase === 'res' && since() > 4) {
        if (G.r + 1 >= PD_ROUNDS) { api.set({ phase: 'end' }); api.end({ win: (G.found || 0) >= 3, text: `${G.found || 0} mot${(G.found || 0) > 1 ? 's' : ''} trouvé${(G.found || 0) > 1 ? 's' : ''} sur ${PD_ROUNDS} · ${G.score || 0} points ensemble ${(G.found || 0) >= 3 ? '🎨💞' : '(il en faut 3)'}` }); }
        else api.set({ r: G.r + 1, phase: 'pick', word: null, lvl: null });
      }
    });
    render();
  },
  // En solo : Orange dessine des modèles pour toi, et devine (plus ou moins bien) les tiens
  soloBot(api) {
    const me = api.role;
    let seen = '', at = 0, k = 0, plan = null, tries = 0;
    const drawerOf = (r) => (r % 2 === 0 ? api.g.first : api.g.first === 'a' ? 'b' : 'a');
    const WRONG = ['un chapeau', 'une patate', 'un nuage', 'un chien', 'une tortue', 'un avion', 'une banane', 'un fantôme', 'une souris'];
    api.every(300, () => {
      const G = api.g, r = G.r, key = `${r}:${G.phase}`;
      if (key !== seen) { seen = key; at = performance.now(); k = 0; tries = 0; plan = null; }
      const t = (performance.now() - at) / 1000;
      if (drawerOf(r) === me) {
        if (G.phase === 'pick' && t > 1.5) { const [w, mi] = PD_BOT[(G.seed + r) % PD_BOT.length]; api.set({ word: w, lvl: mi < 3 ? 0 : mi < 6 ? 1 : 2, phase: 'draw', bm: mi }); }
        if (G.phase === 'draw') {
          plan ??= MODELS[G.bm ?? 0][1]().map((p) => ({ c: 0, s: 6, p }));
          if (k < plan.length && t > 1 + k * 1.6) { api.setPath(`st/${r}/${k}`, pdEnc(plan[k])); k++; }
          if (t > PD_DRAW) { api.setPath(`res/${r}`, { ok: 0, pts: 0, by: me }); api.set({ phase: 'res' }); }
        }
      } else if (G.phase === 'draw' && G.word) {
        const st = Object.keys(G.st?.[r] || {}).length;
        if (st >= 2 && t > 12 + tries * 9 && t < PD_DRAW - 2) {
          tries++;
          const good = Math.random() < 0.18 + tries * 0.12 + Math.min(0.2, st * 0.02);
          api.setPath(`gs/${r}/${tries}`, good ? G.word : WRONG[Math.floor(Math.random() * WRONG.length)]);
          if (good) { const mult = (G.lvl ?? 0) + 1, pts = Math.round((10 + (Math.max(0, PD_DRAW - t) / PD_DRAW) * 20) * mult); api.setPath(`res/${r}`, { ok: 1, pts, by: me }); api.set({ phase: 'res', score: (G.score || 0) + pts, found: (G.found || 0) + 1 }); }
        }
      }
    });
  },
};

export const LIVE_GAMES = [hide, golf, hockey, foot, archery, four, crossword, spell, pictoLive, treats, wordsearch, wordsduo, maze, levers, boat, sketch, safe, fishing];
export const SK_MODELS = MODELS;
export const WIRE_ANSWER = wireAnswer;
