// ---------- LE CACHE-CACHE D'ORANGE ----------
// Une maison dessinée, plusieurs pièces, plein de cachettes. Chacun son tour : l'un se cache, l'autre cherche.
// Plus la partie avance, plus la maison a de pièces et de cachettes.
// Anti-décalage : chaque manche k a UN seul « chef » par information :
//   - celui qui se cache écrit sa cachette h/k (et son déplacement mv/k) et le temps de cachette restant hs/k ;
//   - celui qui cherche ajoute ses gestes à la liste a/k/n (aller dans une pièce, fouiller, flair d'Orange),
//     écrit son temps restant tl/k et décide seul du résultat res/k. Les deux téléphones rejouent la même liste.
const INK = '#1d1420';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const oth = (r) => (r === 'a' ? 'b' : 'a');
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const S = (w) => `stroke="${INK}" stroke-width="${w || 3}" stroke-linejoin="round" stroke-linecap="round"`;

// ----- Les meubles (dessinés, posés sur le sol : (0,0) = milieu du bas, ~100 de large) -----
const F = {
  armoire: ['dans l’armoire', `<rect x="-38" y="-118" width="76" height="118" rx="5" fill="#b9825a" ${S()}/><line x1="0" y1="-112" x2="0" y2="-6" ${S(2.5)}/><circle cx="-6" cy="-60" r="3" fill="${INK}"/><circle cx="6" cy="-60" r="3" fill="${INK}"/><rect x="-42" y="-124" width="84" height="9" rx="3" fill="#9a6a47" ${S()}/>`],
  canape: ['sous le canapé', `<rect x="-52" y="-56" width="104" height="34" rx="12" fill="#e2788f" ${S()}/><rect x="-58" y="-36" width="116" height="26" rx="10" fill="#f08fa4" ${S()}/><rect x="-62" y="-44" width="16" height="34" rx="7" fill="#e2788f" ${S()}/><rect x="46" y="-44" width="16" height="34" rx="7" fill="#e2788f" ${S()}/><path d="M-50 -10 v8 M50 -10 v8" ${S()}/>`],
  lit: ['sous le lit', `<rect x="-56" y="-70" width="16" height="66" rx="4" fill="#c99b6e" ${S()}/><rect x="-50" y="-36" width="110" height="24" rx="6" fill="#fff" ${S()}/><rect x="-14" y="-40" width="74" height="30" rx="8" fill="#8fb8ff" ${S()}/><ellipse cx="-30" cy="-42" rx="15" ry="8" fill="#fff" ${S(2.5)}/><path d="M-50 -12 v10 M56 -12 v10" ${S()}/>`],
  rideau: ['derrière le rideau', `<line x1="-46" y1="-122" x2="46" y2="-122" ${S(4)}/><path d="M-44 -120 q6 60 -2 118 h34 q-10 -60 0 -118 z" fill="#9fd3a8" ${S()}/><path d="M44 -120 q-6 60 2 118 h-34 q10 -60 0 -118 z" fill="#9fd3a8" ${S()}/><path d="M-30 -110 q4 50 -2 100 M30 -110 q-4 50 2 100" stroke="#6aa877" stroke-width="2" fill="none"/>`],
  baignoire: ['dans la baignoire', `<path d="M-58 -44 h116 v12 q0 30 -30 30 h-56 q-30 0 -30 -30 z" fill="#fff" ${S()}/><path d="M40 -44 v-34 q0 -10 10 -10 h6" fill="none" ${S()}/><ellipse cx="-20" cy="-46" rx="12" ry="5" fill="#cfe9ff" ${S(2)}/><ellipse cx="10" cy="-47" rx="16" ry="6" fill="#cfe9ff" ${S(2)}/><path d="M-40 -2 l-4 6 M40 -2 l4 6" ${S()}/>`],
  carton: ['dans le gros carton', `<rect x="-40" y="-60" width="80" height="60" rx="3" fill="#d6a86b" ${S()}/><path d="M-40 -60 l-12 -14 h40 l12 14 M40 -60 l12 -14 h-40" fill="#c4935a" ${S()}/><rect x="-12" y="-44" width="24" height="10" fill="#f3e2c3" ${S(2)}/>`],
  plante: ['derrière la grande plante', `<path d="M-22 0 l-6 -40 h56 l-6 40 z" fill="#d9774f" ${S()}/><path d="M0 -40 q-40 -30 -34 -86 q24 30 30 86 M0 -40 q10 -60 36 -84 q6 50 -30 84 M0 -40 q-4 -50 4 -100 q18 46 -2 100" fill="#5fb36d" ${S()}/>`],
  panier: ['dans le panier à linge', `<path d="M-34 0 l-6 -62 h80 l-6 62 z" fill="#e8c27a" ${S()}/><path d="M-36 -40 h72 M-35 -20 h70" stroke="#b98d3f" stroke-width="3"/><path d="M-30 -62 q10 -16 24 -4 q12 -14 26 0 q8 -10 18 4" fill="#ffb3c7" ${S(2.5)}/>`],
  coffre: ['dans le coffre à jouets', `<rect x="-46" y="-50" width="92" height="50" rx="5" fill="#7fb7e6" ${S()}/><path d="M-48 -50 q48 -34 96 0 z" fill="#5c9bd1" ${S()}/><circle cx="-20" cy="-26" r="7" fill="#ffd23f" ${S(2)}/><rect x="10" y="-34" width="16" height="16" fill="#ff7a9a" ${S(2)}/>`],
  table: ['sous la table (avec la nappe)', `<path d="M-56 -66 h112 l6 56 h-124 z" fill="#fff" ${S()}/><path d="M-50 -10 l4 -10 M-30 -10 l4 -12 M-6 -10 l2 -12 M18 -10 l2 -12 M42 -10 l4 -12" stroke="#ff8fab" stroke-width="3"/><rect x="-56" y="-72" width="112" height="8" rx="3" fill="#b9825a" ${S()}/><path d="M-12 -72 v-16 h24 v16" fill="#ffe082" ${S(2.5)}/>`],
  placard: ['dans le placard sous l’évier', `<rect x="-50" y="-66" width="100" height="66" rx="4" fill="#fff3d6" ${S()}/><rect x="-56" y="-74" width="112" height="10" rx="3" fill="#9fb3c8" ${S()}/><line x1="0" y1="-62" x2="0" y2="-4" ${S(2.5)}/><circle cx="-8" cy="-34" r="3" fill="${INK}"/><circle cx="8" cy="-34" r="3" fill="${INK}"/><path d="M-14 -74 v-14 q0 -8 10 -8 h10" fill="none" ${S()}/>`],
  machine: ['derrière la machine à laver', `<rect x="-36" y="-80" width="72" height="80" rx="6" fill="#f4f6fa" ${S()}/><line x1="-36" y1="-64" x2="36" y2="-64" ${S(2.5)}/><circle cx="0" cy="-32" r="22" fill="#bfe1ff" ${S()}/><circle cx="0" cy="-32" r="14" fill="#9fd0ff" ${S(2)}/><circle cx="20" cy="-72" r="3" fill="${INK}"/>`],
  bureau: ['sous le bureau', `<rect x="-58" y="-70" width="116" height="10" rx="3" fill="#a8774f" ${S()}/><rect x="20" y="-60" width="34" height="60" fill="#c99b6e" ${S()}/><line x1="-52" y1="-60" x2="-52" y2="0" ${S(4)}/><line x1="20" y1="-40" x2="54" y2="-40" ${S(2)}/><rect x="-36" y="-104" width="40" height="30" rx="3" fill="#3b3550" ${S()}/><rect x="-22" y="-74" width="12" height="4" fill="${INK}"/>`],
  cheminee: ['dans la cheminée', `<rect x="-52" y="-96" width="104" height="96" fill="#d97b5f" ${S()}/><rect x="-58" y="-104" width="116" height="12" rx="3" fill="#a9573f" ${S()}/><path d="M-30 0 v-50 q30 -24 60 0 v50 z" fill="#3b2a2a" ${S()}/><path d="M-12 -4 q-8 -16 6 -26 q-2 12 8 10 q6 -10 2 -20 q16 14 6 36 z" fill="#ffb347"/>`],
  coussins: ['sous la pile de coussins', `<ellipse cx="-20" cy="-14" rx="34" ry="15" fill="#ffd166" ${S()}/><ellipse cx="22" cy="-16" rx="32" ry="16" fill="#9be7c4" ${S()}/><ellipse cx="0" cy="-36" rx="30" ry="14" fill="#ff9fb8" ${S()}/><ellipse cx="4" cy="-56" rx="22" ry="11" fill="#b8a4ff" ${S()}/>`],
  tente: ['dans la tente à jouets', `<path d="M-50 0 l50 -96 l50 96 z" fill="#ffcf5c" ${S()}/><path d="M-50 0 l50 -96" stroke="#ff7a9a" stroke-width="8"/><path d="M-14 0 l14 -40 l14 40 z" fill="#5a3d55" ${S()}/><path d="M0 -96 v-14 l14 6 l-14 6" fill="#ff7a9a" ${S(2)}/>`],
  malle: ['dans la vieille malle', `<rect x="-48" y="-50" width="96" height="50" rx="4" fill="#8b5e3c" ${S()}/><path d="M-50 -50 q50 -30 100 0 z" fill="#6f4a2f" ${S()}/><rect x="-8" y="-46" width="16" height="16" rx="2" fill="#ffd23f" ${S(2)}/><path d="M-30 -50 v50 M30 -50 v50" stroke="#c9a46a" stroke-width="4"/>`],
  tapis: ['dans le tapis roulé', `<rect x="-56" y="-30" width="112" height="28" rx="14" fill="#c75b7a" ${S()}/><ellipse cx="56" cy="-16" rx="10" ry="14" fill="#e88aa5" ${S()}/><path d="M48 -16 a6 6 0 1 1 8 0" fill="none" ${S(2)}/><path d="M-40 -30 v28 M-20 -30 v28 M0 -30 v28 M20 -30 v28" stroke="#ffd1dc" stroke-width="3"/>`],
  voiture: ['derrière la voiture', `<path d="M-62 -22 q0 -22 22 -24 l14 -26 h50 l18 26 q20 2 20 24 v10 h-124 z" fill="#ff8a65" ${S()}/><path d="M-20 -46 l10 -20 h18 v20 z M14 -46 v-20 h12 l12 20 z" fill="#cfe9ff" ${S(2.5)}/><circle cx="-34" cy="-10" r="12" fill="#3b3550" ${S()}/><circle cx="36" cy="-10" r="12" fill="#3b3550" ${S()}/>`],
  tonneau: ['dans le tonneau', `<path d="M-30 0 q-10 -40 0 -80 h60 q10 40 0 80 z" fill="#b07a4a" ${S()}/><path d="M-34 -20 h68 M-36 -60 h72" stroke="#5e5e6e" stroke-width="5"/><ellipse cx="0" cy="-80" rx="30" ry="6" fill="#8a5a33" ${S(2.5)}/>`],
  niche: ['dans le panier d’Orange', `<ellipse cx="0" cy="-14" rx="50" ry="16" fill="#ff9f68" ${S()}/><ellipse cx="0" cy="-20" rx="36" ry="9" fill="#ffe0c2" ${S(2.5)}/><circle cx="26" cy="-34" r="7" fill="#ff7a9a" ${S(2)}/>`],
  etagere: ['derrière la bibliothèque', `<rect x="-44" y="-124" width="88" height="124" rx="3" fill="#a8774f" ${S()}/><path d="M-44 -84 h88 M-44 -44 h88" ${S(3)}/><rect x="-36" y="-118" width="10" height="32" fill="#ff8fab" ${S(2)}/><rect x="-24" y="-112" width="10" height="26" fill="#8fb8ff" ${S(2)}/><rect x="10" y="-78" width="12" height="32" fill="#ffd166" ${S(2)}/><rect x="-30" y="-38" width="30" height="36" fill="#9be7c4" ${S(2)}/>`],
};
const ROOMS = [
  { n: 'Salon', wall: '#ffe3ea', floor: '#e7c39b', items: ['canape', 'rideau', 'plante', 'cheminee', 'coussins', 'etagere'] },
  { n: 'Cuisine', wall: '#fff3c4', floor: '#d6e4f0', items: ['placard', 'table', 'carton', 'rideau', 'machine', 'tonneau'] },
  { n: 'Chambre', wall: '#e5e0ff', floor: '#d9b48f', items: ['lit', 'armoire', 'coffre', 'rideau', 'panier', 'tente'] },
  { n: 'Salle de bain', wall: '#d8f3ff', floor: '#f4f4f4', items: ['baignoire', 'panier', 'rideau', 'placard', 'machine', 'armoire'] },
  { n: 'Bureau', wall: '#e4f5e1', floor: '#caa27c', items: ['bureau', 'armoire', 'carton', 'plante', 'rideau', 'etagere'] },
  { n: 'Grenier', wall: '#f1e2cf', floor: '#b88a62', items: ['malle', 'carton', 'tapis', 'armoire', 'coussins', 'tonneau'] },
  { n: 'Garage', wall: '#e3e6ea', floor: '#a9adb5', items: ['voiture', 'carton', 'tonneau', 'bureau', 'tapis', 'armoire'] },
  { n: 'Véranda', wall: '#e9ffe6', floor: '#e0c9a6', items: ['plante', 'canape', 'tente', 'coussins', 'niche', 'panier'] },
];
const SLOT = [[62, 178], [180, 178], [298, 178], [62, 258], [180, 258], [298, 258]]; // emplacements dans la pièce
const MANCHES = 6;

// Maison de la manche k : 3 pièces au début, puis ça grandit (et encore plus après plusieurs parties)
function house(g, k) {
  const r = rng((g.seed || 1) + k * 7919), base = Math.min(2, Math.floor((g.lvl - 1) / 2));
  const nR = Math.min(8, 3 + Math.floor(k / 2) + base), nS = Math.min(6, 3 + Math.floor((k + 1) / 2) + (g.lvl >= 4 ? 1 : 0));
  const order = [0, ...shuffle([1, 2, 3, 4, 5, 6, 7], r)].slice(0, nR);
  const rooms = order.map((ri) => { const R = ROOMS[ri]; return { ...R, spots: shuffle(R.items, r).slice(0, nS) }; });
  const total = nR * nS;
  return { rooms, total, seekT: Math.round(14 + total * 1.25), hideT: 10 + nR * 2, flairs: nR >= 5 ? 2 : 1 };
}

export const hide = {
  id: 'hide', emoji: '🙈', name: 'Le cache-cache d’Orange',
  desc: 'Chacun son tour : l’un se cache dans la maison, l’autre cherche avant la fin du temps. À chaque manche, la maison grandit : plus de pièces, plus de cachettes !',
  chat: ['🙈 Je suis bien caché(e)', '👀 Je te trouve…', '🔥 Tu chauffes', '❄️ Tu gèles', '😘 Bisou', '😂'],
  init: (seed, count) => ({ seed, lvl: Math.min(8, (count || 0) + 1), first: count % 2 ? 'b' : 'a' }),
  run(api) { play(api, false); },
  soloBot(api) { play(api, true); },
};

function play(api, ai) {
  const me = api.role, o = oth(me), g0 = api.g;
  const hiderOf = (k) => (k % 2 === 0 ? g0.first || 'a' : oth(g0.first || 'a'));
  const nm = (r) => (r === me ? 'Toi' : esc(api.them));
  let k = -1, H = null, phase = '', busy = false, view = 0, viewManual = false, moveMode = false, sel = null;
  let st = null; // état de la manche rejoué depuis la liste
  let hideStart = 0, seekStart = 0, nextAt = 0, lastTl = { v: null, at: 0 }, sentRes = false, myIdx = 0, botT = 0, lastNoise = 0;
  const G = () => api.g || {};
  const at = (key) => (G()[key] || {})[k];
  const totals = () => { const t = { a: 0, b: 0 }; const res = G().res || {}; for (let i = 0; i < MANCHES; i++) if (res[i]) t[res[i].to] += res[i].pts || 0; return t; };

  if (!ai) {
    api.root.innerHTML = `<div class="gpanel hd">
      <div class="pl-head"><span class="pl-them">${esc(api.them)} <b id="hd-t">0</b></span><span id="hd-round" class="pl-turn"></span><span class="pl-me">Toi <b id="hd-m">0</b></span></div>
      <div id="hd-info" class="hd-info"></div><div class="hd-bar"><i id="hd-bar"></i></div>
      <div id="hd-rooms" class="hd-rooms"></div>
      <div id="hd-scene" class="hd-scene"></div>
      <div id="hd-act" class="hd-act"></div></div>`;
  }
  const $ = (s) => api.root.querySelector(s);

  // ----- rejouer la manche : gestes du chercheur + déplacements de celui qui se cache -----
  const replay = () => {
    const acts = at('a') || {}, h = at('h'), mv = at('mv');
    const s = { room: 0, opened: {}, flairs: 0, flairMsg: '', hidden: h ? { r: h.r, s: h.s } : null, moved: false, n: 0, noise: null };
    for (let i = 0; acts[i] != null; i++) {
      const a = acts[i]; s.n = i + 1;
      if (mv && mv.n === i && !s.moved) { s.hidden = { r: mv.r, s: mv.s }; s.moved = true; s.noise = { r: mv.r, i }; }
      if (a.t === 'go') s.room = a.r;
      else if (a.t === 'op') s.opened[`${a.r}-${a.s}`] = 1;
      else if (a.t === 'fl') { s.flairs++; s.flairMsg = flairText(s, a.r); }
    }
    if (mv && !s.moved && mv.n >= s.n) { s.hidden = { r: mv.r, s: mv.s }; s.moved = true; s.noise = { r: mv.r, i: s.n }; }
    return s;
  };
  const flairText = (s, r) => { if (!s.hidden) return ''; const d = Math.abs(s.hidden.r - r); return d === 0 ? '🔥 Orange renifle… c’est TOUT PRÈS, dans cette pièce !' : d === 1 ? '♨️ Orange remue la queue… c’est dans une pièce à côté.' : '❄️ Orange bâille… c’est loin d’ici.'; };
  const push = (a) => { const n = Math.max(myIdx, st ? st.n : 0); myIdx = n + 1; api.setPath(`a/${k}/${n}`, a); };

  // ----- début de manche -----
  const startManche = (nk) => {
    k = nk; H = house(G(), k); phase = 'hide'; busy = false; viewManual = false; moveMode = false; sel = null; sentRes = false; myIdx = 0; view = 0;
    hideStart = Date.now(); seekStart = 0; lastTl = { v: null, at: Date.now() }; lastNoise = 0; botT = Date.now() + 1500 + Math.random() * 2500;
    if (hiderOf(k) === me) { view = 0; sel = null; }
    if (!ai) navigator.vibrate?.(20);
  };

  let ticking = false;
  const tick = () => { if (ticking) return; ticking = true; try { tick0(); } finally { ticking = false; } };
  const tick0 = () => {
    const g = G(), res = g.res || {};
    // quelle manche ? la première sans résultat (on laisse 3,5 s pour voir le résultat de la précédente)
    let nk = 0; while (nk < MANCHES && res[nk]) nk++;
    if (phase === 'end') { draw(); return; }
    if (k >= 0 && res[k] && phase !== 'result') { phase = 'result'; nextAt = Date.now() + 3800; if (!ai) navigator.vibrate?.([30, 40, 30]); }
    if (phase === 'result' && Date.now() < nextAt) { draw(); return; }
    if (nk >= MANCHES) { phase = 'end'; if (api.host) finishGame(totals()); draw(); return; }
    if (nk !== k) startManche(nk);
    st = replay();
    const hider = hiderOf(k), seeker = oth(hider);
    if (at('h') && phase === 'hide') { phase = 'seek'; seekStart = Date.now(); view = hider === me ? at('h').r : 0; }
    const now = Date.now();
    if (phase === 'hide' && hider === me) {
      const left = Math.max(0, H.hideT - (now - hideStart) / 1000);
      if (now - (tick.hs || 0) > 900) { tick.hs = now; api.setPath(`hs/${k}`, Math.ceil(left)); }
      if (ai && now > botT) { const r = 1 + Math.floor(Math.random() * (H.rooms.length - 1)); confirmHide(r, Math.floor(Math.random() * H.rooms[r].spots.length)); }
      else if (left <= 0) { const p = sel || { r: Math.floor(Math.random() * H.rooms.length), s: 0 }; if (!sel) p.s = Math.floor(Math.random() * H.rooms[p.r].spots.length); confirmHide(p.r, p.s); }
    }
    if (phase === 'seek') {
      if (seeker === me) {
        const left = Math.max(0, H.seekT - (now - seekStart) / 1000);
        if (now - (tick.tl || 0) > 900) { tick.tl = now; api.setPath(`tl/${k}`, Math.ceil(left)); }
        if (!sentRes) {
          const hp = st.hidden, found = hp && st.opened[`${hp.r}-${hp.s}`];
          if (found) { sentRes = true; api.setPath(`res/${k}`, { found: 1, to: me, pts: 10 + Math.ceil(left / 2), r: hp.r, s: hp.s, sec: Math.round((now - seekStart) / 1000) }); }
          else if (left <= 0) { sentRes = true; api.setPath(`res/${k}`, { found: 0, to: hider, pts: 25, r: hp?.r ?? 0, s: hp?.s ?? 0 }); }
        }
        if (st.noise && !lastNoise && !ai) { lastNoise = 1; toastIn(`💨 Tu entends un bruit vers : ${H.rooms[st.noise.r].n} !`); }
        if (ai) botSeek(now, left);
      } else {
        const v = at('tl'); if (v !== lastTl.v) lastTl = { v, at: now };
        // secours : si le chercheur ne donne plus de nouvelles bien après la fin, la manche se termine
        if (!sentRes && now - seekStart > (H.seekT + 12) * 1000 && now - lastTl.at > 10000) { sentRes = true; api.setPath(`res/${k}`, { found: 0, to: me, pts: 25, r: st.hidden?.r ?? 0, s: st.hidden?.s ?? 0 }); }
        if (ai) botHide(now);
      }
    }
    draw();
  };

  const confirmHide = (r, s) => { if (phase !== 'hide' || hiderOf(k) !== me || at('h')) return; api.setPath(`h/${k}`, { r, s }); };

  // ----- Orange (mode solo) -----
  function botHide(now) {
    if (st.moved || now < botT + 6000) return;
    const left = at('tl') ?? H.seekT;
    if (left > H.seekT * 0.25 && left < H.seekT * 0.6 && Math.random() < 0.04 && st.room !== st.hidden.r) doMove(true);
  }
  function botSeek(now, left) {
    if (busy || now < botT) return;
    botT = now + 900 + Math.random() * 700 - Math.min(300, (G().lvl || 1) * 40);
    const R = st.room, closed = (r) => H.rooms[r].spots.map((_, i) => i).filter((i) => !st.opened[`${r}-${i}`]);
    if (st.noise && !botSeek.heard?.[k]) { (botSeek.heard ||= {})[k] = 1; if (st.noise.r !== R) return push({ t: 'go', r: st.noise.r }); }
    if (st.flairs < H.flairs && !(botSeek.fl ||= {})[`${k}-${R}`] && Math.random() < 0.5) { botSeek.fl[`${k}-${R}`] = 1; return push({ t: 'fl', r: R }); }
    const cold = st.flairMsg.startsWith('❄️');
    if (closed(R).length && !(cold && st.flairs && botSeek.fl[`${k}-${R}`])) { const c = closed(R); return push({ t: 'op', r: R, s: c[Math.floor(Math.random() * c.length)] }); }
    const cand = H.rooms.map((_, i) => i).filter((i) => i !== R && closed(i).length);
    if (cand.length) push({ t: 'go', r: cand[Math.floor(Math.random() * cand.length)] });
  }

  // ----- gestes du joueur -----
  const doMove = (auto) => {
    if (st.moved || phase !== 'seek' || hiderOf(k) !== me) return;
    if (auto) { const cand = []; H.rooms.forEach((R, r) => R.spots.forEach((_, s) => { if (r !== st.room && !st.opened[`${r}-${s}`] && !(r === st.hidden.r && s === st.hidden.s)) cand.push({ r, s }); })); if (!cand.length) return; const p = cand[Math.floor(Math.random() * cand.length)]; api.setPath(`mv/${k}`, { ...p, n: st.n }); return; }
    moveMode = !moveMode; draw();
  };
  const tapSpot = (r, s) => {
    if (busy) return;
    const hider = hiderOf(k);
    if (phase === 'hide' && hider === me) { sel = { r, s }; draw(); return; }
    if (phase === 'seek' && hider === me && moveMode) {
      if (st.moved) return;
      if (r === st.room) return toastIn('Pas dans la pièce où l’autre cherche, on te verrait ! 😱');
      if (st.opened[`${r}-${s}`]) return toastIn('Déjà fouillé ici, choisis une autre cachette.');
      moveMode = false; api.setPath(`mv/${k}`, { r, s, n: st.n }); navigator.vibrate?.(15); return;
    }
    if (phase === 'seek' && hider !== me) {
      if (r !== st.room || st.opened[`${r}-${s}`]) return;
      busy = true; const el = $(`[data-spot="${r}-${s}"]`); el?.classList.add('hd-shake'); navigator.vibrate?.(10);
      setTimeout(() => { busy = false; push({ t: 'op', r, s }); }, 600);
    }
  };
  const goRoom = (r) => {
    const hider = hiderOf(k);
    if (phase === 'seek' && hider !== me) { if (busy || r === st.room) return; busy = true; view = r; draw(); setTimeout(() => { busy = false; push({ t: 'go', r }); }, 450); return; }
    view = r; viewManual = true; draw();
  };
  const useFlair = () => { if (busy || phase !== 'seek' || hiderOf(k) === me || st.flairs >= H.flairs) return; push({ t: 'fl', r: st.room }); };

  let toastT = 0, toastMsg = '';
  const toastIn = (t) => { toastMsg = t; toastT = Date.now() + 2600; draw(); };

  // ----- dessin -----
  let lastHtml = '';
  function scene(r, opts) {
    const R = H.rooms[r];
    const items = R.spots.map((id, s) => {
      const [x, y] = SLOT[s]; const sc = y < 200 ? 0.82 : 1; const key = `${r}-${s}`;
      const op = opts.opened[key], mine = opts.mine && opts.mine.r === r && opts.mine.s === s, pick = opts.pick && opts.pick.r === r && opts.pick.s === s;
      return `<g class="hd-spot${op ? ' op' : ''}${opts.click ? ' tap' : ''}${mine || pick ? ' mine' : ''}" data-spot="${key}" transform="translate(${x} ${y}) scale(${sc})">
        <ellipse cx="0" cy="2" rx="56" ry="7" fill="#0002"/>${F[id][1]}
        ${op && !opts.foundAt?.[key] ? '<g class="dust"><circle cx="-18" cy="-60" r="9" fill="#ddd"/><circle cx="0" cy="-70" r="12" fill="#e6e6e6"/><circle cx="18" cy="-60" r="9" fill="#ddd"/></g>' : ''}
        ${mine || pick ? `<g transform="translate(0 -${y < 200 ? 140 : 120})"><path d="M0 0 l-9 -14 h18 z" fill="#ff6b9d" ${S(2)}/></g>` : ''}</g>`;
    }).join('');
    return `<svg viewBox="0 0 360 280" class="hd-svg"><rect width="360" height="150" fill="${R.wall}"/><rect y="150" width="360" height="130" fill="${R.floor}"/>
      <line x1="0" y1="150" x2="360" y2="150" ${S(3)}/><rect x="150" y="30" width="60" height="44" rx="6" fill="#bfe6ff" ${S(3)}/><line x1="180" y1="30" x2="180" y2="74" ${S(2)}/>${items}</svg>`;
  }
  function draw() {
    if (ai || !$('#hd-info')) return;
    const t = totals(); $('#hd-m').textContent = t[me]; $('#hd-t').textContent = t[o];
    if (phase === 'end') return;
    const hider = hiderOf(k), iHide = hider === me, g = G(), now = Date.now();
    $('#hd-round').innerHTML = `Manche ${Math.min(MANCHES, k + 1)}/${MANCHES} · ${H.rooms.length} pièces`;
    let info = '', bar = 0, rooms = '', act = '', sc = '';
    const tabs = (mark) => H.rooms.map((R, r) => `<button class="hd-room${r === view ? ' on' : ''}" data-room="${r}">${esc(R.n)}${mark(r)}</button>`).join('');
    if (phase === 'result') {
      const res = (g.res || {})[k] || {}, R = H.rooms[res.r] || H.rooms[0], where = `${F[R.spots[res.s]]?.[0] || ''} (${R.n})`;
      info = res.found ? (res.to === me ? `🎉 Trouvé(e) ${where} en ${res.sec} s ! +${res.pts}` : `😱 ${nm(res.to)} t’a trouvé(e) ${where} ! +${res.pts} pour ${nm(res.to)}`)
        : res.to === me ? `😎 Pas trouvé(e) ! Tu étais ${where}. +25` : `⏰ Temps écoulé ! ${esc(api.them)} était ${where}. +25 pour ${esc(api.them)}`;
      view = res.r ?? 0; rooms = tabs(() => '');
      sc = scene(view, { opened: st?.opened || {}, foundAt: { [`${res.r}-${res.s}`]: 1 }, mine: null }) + `<div class="hd-pop" style="left:${(SLOT[res.s || 0][0] / 360) * 100}%;top:${(SLOT[res.s || 0][1] / 280) * 100 - 30}%">${api.avatar?.(hider) || ''}</div>`;
      act = k + 1 < MANCHES ? `<p class="muted small center">Manche suivante : ${house(g, k + 1).rooms.length} pièces, encore plus de cachettes…</p>` : '';
    } else if (phase === 'hide') {
      if (iHide) {
        const left = Math.max(0, H.hideT - (now - hideStart) / 1000); bar = left / H.hideT;
        info = `🙈 <b>Cache-toi !</b> ${Math.ceil(left)} s · ${esc(api.them)} compte…`;
        rooms = tabs((r) => (sel && sel.r === r ? ' 📍' : ''));
        sc = scene(view, { opened: {}, pick: sel, click: true });
        act = `<button class="big" id="hd-ok" ${sel ? '' : 'disabled'}>${sel ? `Je me cache ${F[H.rooms[sel.r].spots[sel.s]][0]} !` : 'Touche une cachette'}</button>`;
      } else {
        const left = at('hs') ?? H.hideT; bar = left / H.hideT;
        info = `🙉 <b>Ferme les yeux !</b> ${esc(api.them)} se cache… ${left}`;
        rooms = tabs(() => ''); sc = `<div class="hd-count"><div class="hd-num">${left}</div><p>${H.rooms.length} pièces · ${H.total} cachettes</p></div>`;
      }
    } else if (phase === 'seek') {
      const left = iHide ? at('tl') ?? H.seekT : Math.max(0, Math.ceil(H.seekT - (now - seekStart) / 1000)); bar = left / H.seekT;
      if (iHide) {
        if (!viewManual && st.hidden) view = st.hidden.r;
        info = moveMode ? '🏃 Touche ta nouvelle cachette (pas dans sa pièce)' : `🤫 ${esc(api.them)} te cherche… ${left} s`;
        rooms = tabs((r) => (r === st.room ? ' 👀' : '') + (st.hidden && r === st.hidden.r ? ' 🙈' : ''));
        sc = scene(view, { opened: st.opened, mine: st.hidden, click: moveMode });
        act = `<button class="secondary" id="hd-move" ${st.moved ? 'disabled' : ''}>${st.moved ? 'Tu as déjà bougé' : moveMode ? 'Annuler' : '🏃 Changer de cachette (1 fois, ça fait du bruit !)'}</button>`;
        if (st.room === st.hidden?.r) info += ' · <b class="hd-hot">${esc(api.them)} est dans ta pièce ! 😰</b>';
      } else {
        view = busy ? view : st.room;
        info = `🔎 <b>Cherche !</b> ${left} s · ${Object.keys(st.opened).length}/${H.total} fouillées`;
        rooms = tabs((r) => (r === st.room ? ' 📍' : ''));
        sc = scene(view, { opened: st.opened, click: true });
        act = `<button class="secondary" id="hd-flair" ${st.flairs >= H.flairs ? 'disabled' : ''}>🐾 Flair d’Orange (${H.flairs - st.flairs})</button>${st.flairMsg ? `<p class="hd-flairmsg">${st.flairMsg}</p>` : ''}`;
      }
    }
    if (now < toastT) act += `<p class="hd-toast">${esc(toastMsg)}</p>`;
    const html = info + '|' + rooms + '|' + sc + '|' + act;
    $('#hd-bar').style.width = `${Math.max(0, Math.min(1, bar)) * 100}%`;
    if (html === lastHtml) return; lastHtml = html;
    $('#hd-info').innerHTML = info; $('#hd-rooms').innerHTML = rooms; $('#hd-scene').innerHTML = sc; $('#hd-act').innerHTML = act;
    $('#hd-rooms').querySelectorAll('[data-room]').forEach((b) => (b.onclick = () => goRoom(+b.dataset.room)));
    $('#hd-scene').querySelectorAll('.hd-spot.tap').forEach((el) => el.addEventListener('pointerup', () => { const [r, s] = el.dataset.spot.split('-').map(Number); tapSpot(r, s); }));
    $('#hd-ok')?.addEventListener('click', () => sel && confirmHide(sel.r, sel.s));
    $('#hd-move')?.addEventListener('click', () => doMove(false));
    $('#hd-flair')?.addEventListener('click', useFlair);
  }
  function finishGame(t) {
    const w = t.a === t.b ? null : t.a > t.b ? 'a' : 'b';
    const title = api.solo ? (w === me ? 'Tu as battu Orange ! 🏆' : w ? 'Orange a gagné ! 😼' : 'Égalité ! 🤝') : w ? `${w === 'a' ? '🩷' : '💙'} Victoire !` : 'Égalité ! 🤝';
    api.end({ win: api.solo ? w === me : true, title, text: `Score final : ${t.a} – ${t.b}`, winner: w || '' });
  }
  api.onChange(tick); api.every(250, tick);
  if (!ai) api.root.__hd = { get st() { return st; }, get k() { return k; }, get phase() { return phase; }, get H() { return H; }, tapSpot, goRoom, useFlair, confirmHide, doMove };
  tick();
}
