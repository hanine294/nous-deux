// ---------- LES PIÈCES D'ORANGE ----------
// Chambre (dodo), véto, cuisine : des étapes qu'on fait ensemble en direct (on voit le doigt de l'autre, ses gestes comptent).
// Salle de jeux, parc, album : chacun peut y aller quand il veut, tout est partagé.
// X = petite boîte à outils donnée par app.js (couple, store, Orange, journal…)
const INK = '#141014';
const S = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const place = (svg, x, y, w, h) => svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hourNow = () => new Date().getHours();
export const isNight = () => { const h = hourNow(); return h >= 19 || h < 6; };
export function nextMorning() { const d = new Date(); if (d.getHours() >= 6) d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); return d.getTime(); }

// ----- petits dessins des outils -----
const TOOL = {
  blanket: `<path d="M-30 -14 h60 v28 h-60 z" fill="#8fb8ff" ${S()}/><path d="M-30 -2 h60 M-30 8 h60" stroke="#fff" stroke-width="3"/>`,
  thermo: `<rect x="-24" y="-5" width="44" height="10" rx="5" fill="#fff" ${S(2.5)}/><circle cx="22" cy="0" r="7" fill="#ff4d4d" ${S(2.5)}/>`,
  syringe: `<rect x="-26" y="-7" width="36" height="14" rx="3" fill="#e8f6ff" ${S(2.5)}/><rect x="-24" y="-5" width="18" height="10" fill="#ff9fb8"/><path d="M10 0 h16 M-26 -10 v20 M-34 0 h8" ${S(2.5)}/>`,
  compress: `<rect x="-24" y="-12" width="48" height="24" rx="8" fill="#bfe7ff" ${S()}/><path d="M-12 -4 l6 6 M4 -6 l6 6" stroke="#fff" stroke-width="3"/>`,
  tweezers: `<path d="M-26 -3 l46 -2 M-26 3 l46 2" ${S(3.5)}/><circle cx="-26" cy="0" r="4" fill="#c9ccd6" ${S(2)}/>`,
  spray: `<rect x="-10" y="-12" width="20" height="30" rx="5" fill="#9be7c4" ${S()}/><rect x="-6" y="-22" width="12" height="10" fill="#fff" ${S(2.5)}/><path d="M6 -20 h8" ${S(2.5)}/>`,
  band: `<rect x="-24" y="-8" width="48" height="16" rx="8" fill="#ffd6a5" ${S(2.5)}/><rect x="-8" y="-6" width="16" height="12" fill="#f4b183"/>`,
  tissue: `<path d="M-18 -14 h36 l-4 28 h-28 z" fill="#fff" ${S()}/><path d="M-8 -14 q8 -10 16 0" fill="#fff" ${S(2.5)}/>`,
  spoon: `<ellipse cx="14" cy="0" rx="12" ry="8" fill="#e8eaf0" ${S(2.5)}/><ellipse cx="14" cy="0" rx="7" ry="4" fill="#ff8fab"/><path d="M2 0 h-28" ${S(4)}/>`,
  stetho: `<path d="M-20 -16 q0 26 18 26 q18 0 18 -26" fill="none" ${S(3)}/><path d="M-2 10 v10" ${S(3)}/><circle cx="-2" cy="24" r="7" fill="#c9ccd6" ${S(2.5)}/>`,
  fish: `<path d="M-20 0 q12 -14 28 0 q-16 14 -28 0 z" fill="#6aa9ff" ${S(2.5)}/><path d="M8 0 l12 -9 v18 z" fill="#6aa9ff" ${S(2.5)}/>`,
  carrot: `<path d="M-18 -6 l34 6 l-34 6 z" fill="#ff9f43" ${S(2.5)}/><path d="M-18 -4 l-8 -8 M-18 0 l-10 0 M-18 4 l-8 8" stroke="#5fb36d" stroke-width="3" stroke-linecap="round"/>`,
  chicken: `<ellipse cx="4" cy="0" rx="16" ry="11" fill="#f2c38b" ${S(2.5)}/><path d="M-12 2 l-12 4 M-24 2 l0 8" ${S(3)}/>`,
  courgette: `<ellipse cx="0" cy="0" rx="22" ry="7" fill="#5fb36d" ${S(2.5)}/><path d="M20 -2 l6 -4" ${S(2.5)}/>`,
  milk: `<path d="M-12 -18 h24 l4 10 v26 h-32 v-26 z" fill="#fff" ${S()}/><rect x="-12" y="-2" width="24" height="10" fill="#8fb8ff"/>`,
  rice: `<path d="M-18 -8 h36 l-6 22 h-24 z" fill="#fff8e6" ${S(2.5)}/><circle cx="-6" cy="-10" r="3" fill="#fff" ${S(1.5)}/><circle cx="4" cy="-12" r="3" fill="#fff" ${S(1.5)}/>`,
  choco: `<rect x="-18" y="-12" width="36" height="24" rx="3" fill="#6b3e26" ${S(2.5)}/><path d="M-6 -12 v24 M6 -12 v24 M-18 0 h36" stroke="#4a2a18" stroke-width="2"/>`,
  onion: `<path d="M0 -18 q18 14 0 32 q-18 -18 0 -32 z" fill="#d9a7e8" ${S(2.5)}/><path d="M0 -18 v-6" ${S(2.5)}/>`,
  grape: `${[[-6, -8], [6, -8], [0, 2], [-10, 2], [10, 2], [-4, 12], [6, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#8e5cc9" ${S(2)}/>`).join('')}`,
  bowl: `<path d="M-24 -6 h48 q-4 20 -24 20 q-20 0 -24 -20 z" fill="#ff8fab" ${S(2.5)}/><ellipse cx="0" cy="-6" rx="24" ry="5" fill="#f3c88b" ${S(2)}/>`,
  bottle: `<rect x="-10" y="-14" width="20" height="30" rx="6" fill="#fff" ${S(2.5)}/><path d="M-6 -14 l2 -10 h8 l2 10" fill="#ffd6e5" ${S(2.5)}/><rect x="-10" y="2" width="20" height="14" fill="#f3f0e6"/>`,
  hand: `<path d="M-14 10 q-6 -16 4 -24 q4 -4 8 2 q2 -8 8 -6 q6 2 4 10 q8 -2 8 6 q0 18 -18 22 q-12 0 -14 -10z" fill="#e0a98a" ${S(2.5)}/>`,
  book: `<path d="M-22 -14 h20 q4 0 4 4 v26 q0 -4 -4 -4 h-20 z M22 -14 h-20 q-4 0 -4 4 v26 q0 -4 4 -4 h20 z" fill="#ffd166" ${S(2.5)}/>`,
};
const tool = (k, sc = 1) => `<svg viewBox="-40 -40 80 80" width="${56 * sc}" height="${56 * sc}">${TOOL[k] || ''}</svg>`;

// ================= MOTEUR D'ÉTAPES À DEUX =================
// cfg : { id, steps:[{type:'drag'|'rub'|'hold'|'tap'|'heat', label, tool, target:[x,y,r] ou (st)=>[x,y,r], need, wiggle, decoys }], scene(st), onDone(both, st), intro }
function stepRoom(X, root, cfg) {
  const me = X.me.role, o = X.other(me), live = () => X.live[cfg.id] || {};
  const present = (r) => r === me || X.couple.test || X.fresh(cfg.id + 'h' + r, live().here?.[r], 6000);
  const both = () => present(o);
  const L0 = live();
  if (!present(o) || !L0.run || L0.done === L0.run || L0.kind !== cfg.kind) X.store.liveSet(X.me.code, cfg.id, { run: Date.now(), kind: cfg.kind, here: { [me]: Date.now() }, ...(cfg.initLive?.() || {}) });
  const here = () => X.store.liveSet(X.me.code, `${cfg.id}/here/${me}`, Date.now());
  here();
  const timers = [setInterval(here, 2000)];
  const mine = {}; let sendT = 0;
  const prog = (i) => (live().p?.[i]?.a || 0) + (live().p?.[i]?.b || 0) + 0;
  const myProg = (i) => Math.max(mine[i] || 0, live().p?.[i]?.[me] || 0);
  const total = (i) => (live().p?.[i]?.[o] || 0) + myProg(i);
  const stepIndex = () => { for (let i = 0; i < cfg.steps.length; i++) if (total(i) < (cfg.steps[i].need || 1)) return i; return cfg.steps.length; };
  const add = (i, v, now) => { mine[i] = Math.min((cfg.steps[i].need || 1) * 2, myProg(i) + v); if (now || Date.now() - sendT > 300) { sendT = Date.now(); X.store.liveSet(X.me.code, `${cfg.id}/p/${i}/${me}`, Math.round(mine[i] * 10) / 10); } };
  const flush = () => { for (const i in mine) X.store.liveSet(X.me.code, `${cfg.id}/p/${i}/${me}`, Math.round(mine[i] * 10) / 10); };
  root.innerHTML = `<div class="rm"><p class="rm-step" id="rm-step"></p><div class="rm-prog"><i id="rm-bar"></i></div>
    <div class="rm-stage" id="rm-stage"><div id="rm-scene"></div><div class="rm-drag hidden" id="rm-drag"></div>
      <div class="cursor other hidden" id="rm-cur"><i></i><span>${esc(X.nameOf(o))}</span></div></div>
    <div class="rm-tray" id="rm-tray"></div><div id="rm-extra"></div><p class="muted small center" id="rm-who"></p></div>`;
  const stage = root.querySelector('#rm-stage'), sceneEl = root.querySelector('#rm-scene'), dragEl = root.querySelector('#rm-drag');
  let msg = '', msgT = 0, holding = false, holdStart = 0, drag = null, rubLast = null, lastScene = '', heatT = 0, heldOrange = false, wig = 0;
  const say = (t) => { msg = t; msgT = Date.now() + 2200; };
  const toS = (e) => { const r = stage.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 360, ((e.clientY - r.top) / r.height) * 300]; };
  const tgt = (st, i) => { const s = cfg.steps[i]; const t = typeof s.target === 'function' ? s.target(st) : s.target; return [t[0] + (s.wiggle ? wig : 0), t[1], t[2]]; };
  const partnerHolds = () => X.fresh(cfg.id + 'hold' + o, live().hold?.[o], 1300);
  const state = () => ({ step: stepIndex(), total, both: both(), L: live(), wig, heat: heatT, holding, me, o, say });
  const cur = (x, y) => { if (Date.now() - (cur.t || 0) < 140) return; cur.t = Date.now(); X.store.liveSet(X.me.code, `${cfg.id}/cur/${me}`, { x: Math.round(x), y: Math.round(y), at: Date.now() }); };
  // gestes
  stage.addEventListener('pointerdown', (e) => {
    const st = state(), i = st.step; if (i >= cfg.steps.length || cfg.blocked?.(st)) return;
    const s = cfg.steps[i], [x, y] = toS(e), [tx, ty, tr] = tgt(st, i), near = Math.hypot(x - tx, y - ty) < tr + 18;
    stage.setPointerCapture(e.pointerId); cur(x, y);
    if (s.type === 'tap' && near) { add(i, 1, true); navigator.vibrate?.(12); s.onTap?.(st); }
    if (s.type === 'hold' && near) { holding = true; holdStart = performance.now(); }
    if (s.type === 'heat' && near) { holding = true; }
    if (s.type === 'rub') rubLast = [x, y];
    if (s.type === 'drag' && s.from) { const [fx, fy, fr] = typeof s.from === 'function' ? s.from(st) : s.from; if (Math.hypot(x - fx, y - fy) < fr) startDrag(s.tool, x, y, e); }
  });
  stage.addEventListener('pointermove', (e) => {
    const [x, y] = toS(e); if (e.buttons || drag) cur(x, y);
    if (drag) { drag.x = x; drag.y = y; posDrag(); return; }
    const st = state(), i = st.step; if (i >= cfg.steps.length) return; const s = cfg.steps[i];
    if (s.type === 'rub' && rubLast && e.buttons) { const [tx, ty, tr] = tgt(st, i); const d = Math.hypot(x - rubLast[0], y - rubLast[1]); rubLast = [x, y]; if (Math.hypot(x - tx, y - ty) < tr + 10) add(i, d / 12); }
    if ((s.type === 'hold' || s.type === 'heat') && holding) { const [tx, ty, tr] = tgt(st, i); if (Math.hypot(x - tx, y - ty) > tr + 30) holding = false; }
  });
  const up = (e) => {
    holding = false; rubLast = null; flush();
    if (!drag) return;
    const st = state(), i = st.step, s = cfg.steps[i], [x, y] = [drag.x, drag.y], k = drag.k; drag = null; dragEl.classList.add('hidden');
    if (i >= cfg.steps.length) return;
    const [tx, ty, tr] = tgt(st, i);
    if (Math.hypot(x - tx, y - ty) < tr + 22) {
      if (k !== s.tool) { say(s.decoyMsg?.(k) || 'Pas ça !'); navigator.vibrate?.([40, 30, 40]); return; }
      if (s.wiggle && !partnerHolds() && !heldOrange && Math.abs(wig) > 14) { say(`${X.petName()} bouge trop ! ${both() ? `Demande à ${X.nameOf(o)} de le tenir 🤲` : 'Vise quand il ne bouge pas'}`); return; }
      add(i, s.need || 1, true); navigator.vibrate?.(15); s.onDrop?.(st);
    }
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  function startDrag(k, x, y) { drag = { k, x, y }; dragEl.innerHTML = tool(k, 1.1); dragEl.classList.remove('hidden'); posDrag(); }
  function posDrag() { if (!drag) return; dragEl.style.left = (drag.x / 360) * 100 + '%'; dragEl.style.top = (drag.y / 300) * 100 + '%'; }
  // le plateau d'outils (on les fait glisser sur la scène)
  const tray = root.querySelector('#rm-tray');
  const trayFor = (i) => { const s = cfg.steps[i]; if (!s || s.type !== 'drag' || s.from) return []; return [s.tool, ...(s.decoys || [])]; };
  let trayKey = '';
  const drawTray = (i) => {
    const items = trayFor(i), key = items.join(',') + '|' + i;
    if (key === trayKey) return; trayKey = key;
    const order = items.slice().sort((a, b) => (a + i).localeCompare(b + i));
    tray.innerHTML = order.map((k) => `<div class="rm-tool" data-k="${k}">${tool(k)}</div>`).join('');
    tray.querySelectorAll('.rm-tool').forEach((el) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); const r = stage.getBoundingClientRect(); startDrag(el.dataset.k, ((e.clientX - r.left) / r.width) * 360, ((e.clientY - r.top) / r.height) * 300); }));
  };
  document.addEventListener('pointermove', (e) => { if (drag && !stage.contains(e.target)) { const [x, y] = toS(e); drag.x = x; drag.y = y; posDrag(); cur(x, y); } });
  document.addEventListener('pointerup', (e) => { if (drag) { const [x, y] = toS(e); drag.x = x; drag.y = y; up(e); } });
  // « Tenir Orange » (pour les étapes où il gigote)
  const extra = root.querySelector('#rm-extra');
  // boucle
  let last = performance.now(), saved = false;
  timers.push(setInterval(() => {
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    const st = state(), i = st.step, s = cfg.steps[i];
    // Orange gigote (moins si quelqu'un le tient, pas du tout si c'est l'autre)
    const held = partnerHolds() || heldOrange;
    wig = s?.wiggle ? (held ? 0 : Math.sin(now / 260) * (both() ? 34 : 22) * (Math.sin(now / 1300) > -0.3 ? 1 : 0.15)) : 0;
    if (s && holding && s.type === 'hold') add(i, dt * 10);
    if (s && s.type === 'heat') {
      const zone = s.zone || [60, 80], inZ = heatT >= zone[0] && heatT <= zone[1];
      heatT = clamp(heatT + (holding ? 14 : inZ ? -1.5 : -5) * dt, 0, 100);
      if (heatT > 94 && !msgT) say('Trop chaud ! Lâche et attends que ça refroidisse 🔥');
      if (heatT >= zone[0] && heatT <= zone[1]) add(i, dt * 10);
    }
    if (heldOrange) X.store.liveSet(X.me.code, `${cfg.id}/hold/${me}`, Date.now());
    if (msgT && Date.now() > msgT) msgT = 0;
    // dessin
    const sc = cfg.scene(st);
    if (sc !== lastScene) { lastScene = sc; sceneEl.innerHTML = sc; }
    const n = cfg.steps.length;
    root.querySelector('#rm-step').textContent = msgT ? msg : i < n ? `${i + 1}/${n} · ${typeof s.label === 'function' ? s.label(st) : s.label}` : (cfg.doneText?.(st) || 'Bravo ! 💕');
    root.querySelector('#rm-bar').style.width = (i < n ? Math.min(100, (total(i) / (s.need || 1)) * 100) : 100) + '%';
    drawTray(i);
    const ex = i < n && s.wiggle ? `<button class="secondary rm-holdbtn${heldOrange ? ' on' : ''}" id="rm-hold">🤲 ${heldOrange ? 'Je le tiens !' : `Tenir ${esc(X.petName())}`}</button>` : (cfg.extra?.(st) || '');
    if (extra.dataset.h !== ex) { extra.dataset.h = ex; extra.innerHTML = ex; const hb = extra.querySelector('#rm-hold'); if (hb) { const on = (v) => (e) => { e.preventDefault(); heldOrange = v; }; hb.addEventListener('pointerdown', on(true)); hb.addEventListener('pointerup', on(false)); hb.addEventListener('pointerleave', on(false)); } cfg.bindExtra?.(extra, st); }
    root.querySelector('#rm-who').textContent = both() ? `${X.nameOf(o)} est là avec toi : ses gestes comptent aussi 💞` : `Tu peux le faire seul(e), ou attendre ${X.nameOf(o)} (c'est mieux à deux).`;
    const c = live().cur?.[o], co = root.querySelector('#rm-cur');
    if (c && X.fresh(cfg.id + 'c', c.at, 2000)) { co.classList.remove('hidden'); co.style.left = (c.x / 360) * 100 + '%'; co.style.top = (c.y / 300) * 100 + '%'; } else co.classList.add('hidden');
    // fini : on enregistre une seule fois (a s'il est là, sinon celui qui est là)
    const L = live();
    if (i >= n && !saved && L.done !== L.run && (me === 'a' || !present('a') || X.couple.test)) { saved = true; X.store.liveSet(X.me.code, `${cfg.id}/done`, L.run); cfg.onDone(both(), st); }
  }, 60));
  root.__rm = { state, cfg };
  return { close: () => { timers.forEach(clearInterval); flush(); X.store.liveSet(X.me.code, `${cfg.id}/here/${me}`, 0); }, state };
}

// ================= LA CHAMBRE : LE DODO =================
const STORIES = [
  'Il était une fois un petit chat gris qui comptait les étoiles… une, deux, trois… et à la dixième, il dormait déjà.',
  'Ce soir, la lune a gardé un coussin tout doux pour Orange. Elle l’attend derrière les nuages.',
  'Dans le pays des pelotes, tout est rose et moelleux. On y va en fermant les yeux, et on revient au réveil.',
  'Maman et Papa ont soufflé un bisou sur la fenêtre. Il va voler toute la nuit au-dessus d’Orange.',
];
function bedScene(X, st, info) {
  const lampOn = st.step < 5, night = isNight(), step = st.step;
  const p = X.couple.pet, look = X.petLook(p);
  const inBed = step >= 1, asleep = step >= 5;
  const pet = X.petSVG({ ...look, scale: 1, hungry: false, dirt: 0, hearts: st.holding && step === 2, mood: step >= 2 ? 'happy' : look.mood, asleep, tired: !asleep, awake: !asleep });
  const wall = asleep ? '#2b2f5c' : night ? '#5b5f9a' : '#ffe6c7';
  return `<svg viewBox="0 0 360 300" class="rm-svg">
    <rect width="360" height="200" fill="${wall}"/><rect y="200" width="360" height="100" fill="${asleep ? '#3a335a' : '#c99b6e'}"/><line x1="0" y1="200" x2="360" y2="200" ${S()}/>
    <rect x="30" y="40" width="80" height="70" rx="8" fill="${night || asleep ? '#1d2050' : '#bfe6ff'}" ${S()}/><line x1="70" y1="40" x2="70" y2="110" ${S(2)}/>
    ${night || asleep ? `<circle cx="92" cy="62" r="11" fill="#fff3a8"/><circle cx="97" cy="58" r="10" fill="#1d2050"/><circle cx="48" cy="58" r="2" fill="#fff"/><circle cx="58" cy="90" r="1.6" fill="#fff"/><circle cx="84" cy="96" r="2" fill="#fff"/>` : '<circle cx="90" cy="62" r="12" fill="#ffd23f"/>'}
    <ellipse cx="90" cy="262" rx="70" ry="18" fill="${asleep ? '#5a4a8a' : '#ff9fb8'}" ${S(2.5)}/>
    <rect x="186" y="150" width="14" height="80" rx="5" fill="#ff8fab" ${S()}/><rect x="190" y="196" width="156" height="36" rx="8" fill="#fff" ${S()}/><rect x="186" y="226" width="164" height="14" rx="5" fill="#ff8fab" ${S()}/>
    <ellipse cx="224" cy="192" rx="24" ry="11" fill="#fff" ${S(2.5)}/>
    ${inBed ? place(pet, 210, 120, 100, 100) : place(pet, 40, 170, 110, 110)}
    ${step >= 2 ? `<path d="M206 200 q70 -14 140 0 v30 h-140 z" fill="#8fb8ff" ${S()}/><path d="M206 212 q70 -12 140 0" stroke="#fff" stroke-width="3" fill="none"/>` : ''}
    <rect x="128" y="176" width="44" height="54" rx="4" fill="#b9825a" ${S()}/><line x1="128" y1="200" x2="172" y2="200" ${S(2)}/>
    <g transform="translate(150 186)">${step < 4 ? TOOL.book.replace(/ fill="#ffd166"/g, ' fill="#ffd166" transform="scale(.6)"') : ''}</g>
    <path d="M150 176 v-30" ${S(3)}/><path d="M134 148 l6 -26 h20 l6 26 z" fill="${lampOn ? '#ffe9a8' : '#8a7fa8'}" ${S()}/>
    ${lampOn ? '<circle cx="150" cy="150" r="48" fill="#fff3a8" opacity=".25"/>' : ''}
    ${asleep ? '<rect width="360" height="300" fill="#0b0d2a" opacity=".35"/><text x="300" y="110" font-size="26" fill="#fff" font-family="sans-serif">z</text><text x="318" y="86" font-size="18" fill="#fff" font-family="sans-serif">z</text>' : ''}
    ${info || ''}</svg>`;
}
export function openBedroom(X, root) {
  const p = X.couple.pet, s = X.petNow(p), pn = X.petName();
  if (s.asleep) {
    const until = new Date(p.sleepUntil);
    root.innerHTML = `<div class="rm"><div class="rm-stage">${bedScene(X, { step: 5, holding: false })}</div>
      <p class="center">😴 <b>${esc(pn)} dort</b> jusqu’à ${until.getHours()}h${String(until.getMinutes()).padStart(2, '0')}. Chut…</p>
      <button class="secondary" id="bd-wake">Le réveiller doucement</button></div>`;
    root.querySelector('#bd-wake').onclick = () => { X.store.updateCouple(X.me.code, { pet: { sleepUntil: Date.now(), energy: Math.round(s.energy), energyAt: Date.now() } }); X.addLog(`a réveillé ${pn} ☀️`); X.close(); };
    return { close() {} };
  }
  if (s.energy > 70 && !isNight()) {
    root.innerHTML = `<div class="rm"><div class="rm-stage">${bedScene(X, { step: 0, holding: false })}</div>
      <p class="center"><b>${esc(pn)} n’a pas sommeil</b> (énergie ${Math.round(s.energy)} %).</p><p class="muted center small">Quand il bâille et se frotte les yeux (énergie sous 70 %, ou le soir après 19 h), reviens le coucher.</p></div>`;
    return { close() {} };
  }
  const story = STORIES[Math.floor(Date.now() / 864e5) % STORIES.length];
  return stepRoom(X, root, {
    id: 'bed', kind: 'bed',
    steps: [
      { type: 'drag', tool: 'pet', from: [95, 225, 50], target: [265, 200, 60], label: `Porte ${pn} dans son lit (fais-le glisser)` },
      { type: 'drag', tool: 'blanket', target: [270, 210, 60], label: 'Borde-le avec sa couverture' },
      { type: 'hold', target: [260, 175, 50], need: 40, label: (st) => `Fais-lui un câlin : garde ton doigt sur lui ${st.both ? '(à deux ça va 2× plus vite)' : ''}` },
      { type: 'tap', target: [150, 186, 26], need: 1, label: 'Lis-lui une histoire (touche le livre)' },
      { type: 'tap', target: [150, 136, 28], need: 1, label: (st) => `« ${story} » Maintenant, éteins la lampe 🌙` },
    ],
    scene: (st) => bedScene(X, st),
    doneText: (st) => `Bonne nuit ${pn} 🌙 ${st.both ? 'Couché à deux : il va faire de beaux rêves 💕' : ''}`,
    onDone: (both) => {
      const night = isNight(), cur = X.petNow(X.couple.pet);
      const until = night ? nextMorning() : Date.now() + 45 * 60e3;
      X.store.updateCouple(X.me.code, { pet: { sleepUntil: until, energy: night ? 100 : Math.min(100, Math.round(cur.energy) + 40), energyAt: until, dream: both ? new Date().toLocaleDateString('sv-SE') : null } });
      X.petSet({ joy: cur.joy + 10 });
      X.addLog(`a couché ${pn} ${night ? 'pour la nuit 🌙' : 'pour une sieste 😴'}${both ? ` avec ${X.nameOf(X.other(X.me.role))} 💕` : ''}`);
      X.giveLove(X.me.role, both ? 6 : 4); if (both) X.giveLove(X.other(X.me.role), 6);
    },
  });
}
// petit hack : pour l'étape « porter Orange », l'outil qu'on fait glisser est Orange lui-même
TOOL.pet = `<g transform="translate(-36 -40) scale(.36)"><ellipse cx="100" cy="160" rx="40" ry="30" fill="#a9abb4" ${S(5)}/><ellipse cx="100" cy="98" rx="56" ry="50" fill="#b3b5be" ${S(5)}/><path d="M56 74 L50 26 L90 50 z M144 74 L150 26 L110 50 z" fill="#a9abb4" ${S(5)}/><path d="M70 100 q10 8 20 0 M110 100 q10 8 20 0" fill="none" ${S(4)}/></g>`;

// ================= CHEZ LE VÉTO =================
const ILL = {
  fever: { name: 'de la fièvre 🤒', steps: [
    { type: 'hold', target: (st) => [180 + st.wig, 172, 34], need: 30, label: 'Garde le thermomètre sous sa langue (doigt sur sa bouche)' },
    { type: 'drag', tool: 'syringe', target: (st) => [180, 172, 34], wiggle: true, decoys: ['spray'], label: 'Donne-lui le médicament (seringue vers sa bouche)' },
    { type: 'drag', tool: 'compress', target: (st) => [180, 128, 36], wiggle: true, label: 'Pose la compresse froide sur son front' },
  ] },
  thorn: { name: 'une épine dans la patte 🌵', steps: [
    { type: 'drag', tool: 'tweezers', target: [212, 248, 30], wiggle: true, decoys: ['spoon'], label: 'Enlève l’épine avec la pince (il faut le tenir !)' },
    { type: 'tap', target: [212, 248, 34], need: 3, label: 'Désinfecte : touche 3 fois sa patte (pschitt !)' },
    { type: 'drag', tool: 'band', target: [212, 248, 34], label: 'Mets un joli pansement' },
  ] },
  sneeze: { name: 'un gros rhume 🤧', steps: [
    { type: 'rub', target: [180, 160, 30], need: 30, label: 'Mouche-le : frotte doucement son nez' },
    { type: 'drag', tool: 'spoon', target: [180, 172, 34], wiggle: true, decoys: ['tweezers'], label: 'Une cuillère de sirop (il n’aime pas ça…)' },
    { type: 'drag', tool: 'blanket', target: [180, 210, 50], label: 'Enroule-le dans une couverture chaude' },
  ] },
  check: { name: '', steps: [
    { type: 'hold', target: [180, 205, 34], need: 25, label: 'Check-up : écoute son cœur avec le stéthoscope (doigt sur sa poitrine)' },
  ] },
};
function vetScene(X, st, kind) {
  const p = X.couple.pet, look = X.petLook(p), done = st.step >= ILL[kind].steps.length;
  const sick = done ? (kind === 'thorn' ? 'band' : '') : kind === 'check' ? '' : kind;
  const pet = X.petSVG({ ...look, scale: 1, hungry: false, dirt: 0, sick, mood: done ? 'happy' : 'ok', hearts: done, awake: true, asleep: false, tired: false });
  return `<svg viewBox="0 0 360 300" class="rm-svg"><rect width="360" height="200" fill="#dff6f2"/><rect y="200" width="360" height="100" fill="#cfe3ea"/><line x1="0" y1="200" x2="360" y2="200" ${S()}/>
    <g transform="translate(300 50)"><rect x="-22" y="-22" width="44" height="44" rx="8" fill="#fff" ${S()}/><path d="M-6 -14 h12 v8 h8 v12 h-8 v8 h-12 v-8 h-8 v-12 h8 z" fill="#ff5c6a"/></g>
    <rect x="20" y="40" width="70" height="90" rx="6" fill="#fff" ${S()}/><path d="M30 60 h50 M30 76 h40 M30 92 h46" stroke="#9fb3c8" stroke-width="4" stroke-linecap="round"/>
    <rect x="90" y="252" width="180" height="16" rx="6" fill="#9fb3c8" ${S()}/><path d="M110 268 v26 M250 268 v26" ${S(5)}/>
    ${place(pet, 120 + st.wig, 100, 120, 160)}
    ${kind === 'thorn' && st.step === 0 ? `<path d="M${212 + st.wig} 246 l14 -10" stroke="#3a7a3a" stroke-width="4" stroke-linecap="round"/>` : ''}
    ${st.holding && kind === 'fever' && st.step === 0 ? `<g transform="translate(${190 + st.wig} 172) rotate(-20)">${TOOL.thermo}</g><text x="250" y="140" font-size="18" font-weight="900" fill="#ff4d4d" font-family="sans-serif">39,${Math.floor(Date.now() / 300) % 10}°</text>` : ''}
    ${st.holding && kind === 'check' ? `<g transform="translate(${180 + st.wig} 205)">${TOOL.stetho}</g><text x="240" y="150" font-size="18" fill="#ff5c8a" font-family="sans-serif">♥ boum boum</text>` : ''}
    ${(st.L.hold?.[st.o] && Date.now() - 0 > 0) ? '' : ''}
  </svg>`;
}
export function openVet(X, root) {
  const p = X.couple.pet, pn = X.petName(), today = new Date().toLocaleDateString('sv-SE');
  const kind = p.sick?.k || (p.checkDay === today ? null : 'check');
  if (!kind) { root.innerHTML = `<div class="rm"><div class="rm-stage">${vetScene(X, { step: 1, wig: 0, L: {}, holding: false }, 'check')}</div><p class="center"><b>${esc(pn)} est en pleine forme 💪</b></p><p class="muted center small">Le check-up du jour est fait. Si un jour il est malade, vous le verrez tout de suite (et il vous le dira).</p></div>`; return { close() {} }; }
  return stepRoom(X, root, {
    id: 'vet', kind,
    steps: ILL[kind].steps.map((s) => ({ ...s, decoyMsg: () => 'Pas cet outil-là ! 😅' })),
    scene: (st) => vetScene(X, st, kind),
    doneText: () => (kind === 'check' ? `Cœur en pleine forme ❤️ ${pn} est en bonne santé !` : `${pn} est soigné ! 🩺 Il vous fait un gros câlin.`),
    onDone: (both) => {
      if (kind === 'check') { X.store.updateCouple(X.me.code, { pet: { checkDay: today } }); X.giveLove(X.me.role, 1); X.addLog(`a fait le check-up de ${pn} 🩺`); return; }
      X.store.updateCouple(X.me.code, { pet: { sick: null, healedDay: today, band: kind === 'thorn' ? today : null } });
      const s = X.petNow(X.couple.pet); X.petSet({ joy: s.joy + 15 });
      X.addLog(`a soigné ${pn} chez le véto 🩺${both ? ` avec ${X.nameOf(X.other(X.me.role))}` : ''}`);
      X.giveLove(X.me.role, both ? 7 : 5); if (both) X.giveLove(X.other(X.me.role), 7);
    },
  });
}

// ================= LA CUISINE D'ORANGE =================
const RECIPES = [
  { id: 'fish', name: 'Pâtée de poisson', ing: ['fish', 'carrot'], zone: [58, 78], food: 45 },
  { id: 'chick', name: 'Purée poulet-courgette', ing: ['chicken', 'courgette', 'rice'], zone: [62, 80], food: 50 },
  { id: 'milk', name: 'Biberon de lait tiède', ing: ['milk'], zone: [40, 58], food: 35, bottle: true },
];
const BAD = { choco: 'Du chocolat ?! ☠️ C’est un poison pour les chats !', onion: 'De l’oignon ?! ☠️ Très dangereux pour Orange !', grape: 'Du raisin ?! ☠️ Jamais pour un chat !' };
function kitchenScene(X, st, R) {
  const look = X.petLook(X.couple.pet), n = R.ing.length, served = st.step >= n + 3;
  const pet = X.petSVG({ ...look, scale: 1, hungry: !served, dirt: 0, mood: served ? 'happy' : look.mood, hearts: served, awake: true, asleep: false, tired: false });
  const inBowl = R.ing.filter((_, i) => st.total(i) >= 1);
  const mixed = st.step > n, temp = st.heat;
  return `<svg viewBox="0 0 360 300" class="rm-svg"><rect width="360" height="190" fill="#fff3c4"/><rect y="190" width="360" height="110" fill="#e8d2b0"/><line x1="0" y1="190" x2="360" y2="190" ${S()}/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${i * 45}" y="0" width="45" height="22" fill="${i % 2 ? '#ff9fb8' : '#fff'}"/>`).join('')}
    <rect x="20" y="130" width="200" height="60" fill="#c99b6e" ${S()}/><rect x="14" y="122" width="212" height="12" rx="4" fill="#a8774f" ${S()}/>
    <g transform="translate(80 112)"><path d="M-34 -10 h68 q-6 30 -34 30 q-28 0 -34 -30 z" fill="${R.bottle ? '#fff' : '#ff8fab'}" ${S()}/>
      ${inBowl.map((k, i) => `<g transform="translate(${(i - (inBowl.length - 1) / 2) * 22} -14) scale(.55)">${TOOL[k]}</g>`).join('')}
      ${mixed ? `<ellipse cx="0" cy="-10" rx="32" ry="7" fill="${R.id === 'milk' ? '#fffaf0' : R.id === 'fish' ? '#f3b07a' : '#e9d27a'}" ${S(2)}/>` : ''}</g>
    <rect x="150" y="96" width="60" height="26" rx="4" fill="#3b3550" ${S()}/><circle cx="168" cy="109" r="8" fill="${st.holding && st.step === n + 1 ? '#ff5c3a' : '#6b6580'}"/><circle cx="192" cy="109" r="8" fill="#6b6580"/>
    ${st.step === n + 1 ? `<rect x="236" y="40" width="20" height="120" rx="10" fill="#fff" ${S(2.5)}/><rect x="238" y="${40 + 120 - temp * 1.2}" width="16" height="${temp * 1.2}" rx="8" fill="${temp > 94 ? '#ff3a3a' : temp >= R.zone[0] && temp <= R.zone[1] ? '#5fd38a' : '#ffb36b'}"/><rect x="232" y="${40 + 120 - R.zone[1] * 1.2}" width="28" height="${(R.zone[1] - R.zone[0]) * 1.2}" fill="none" stroke="#2e9a5a" stroke-width="2.5" stroke-dasharray="4 3"/>` : ''}
    ${place(pet, 250, 170, 110, 120)}<ellipse cx="300" cy="288" rx="30" ry="6" fill="#ff9f68" ${S(2)}/>
  </svg>`;
}
export function openKitchen(X, root) {
  const pn = X.petName(), L = X.live.kitchen || {};
  const pick = (id) => run(id);
  let inner = null;
  const run = (id) => {
    const R = RECIPES.find((r) => r.id === id) || RECIPES[0], n = R.ing.length;
    const decoys = ['choco', 'onion', 'grape'];
    inner = stepRoom(X, root, {
      id: 'kitchen', kind: 'k' + R.id, initLive: () => ({ recipe: R.id }),
      steps: [
        ...R.ing.map((k, i) => ({ type: 'drag', tool: k, target: [80, 100, 46], decoys: [...decoys.slice(i % 3, i % 3 + 2), ...R.ing.filter((x) => x !== k)], label: `${R.name} : mets l’ingrédient ${i + 1}/${n} dans ${R.bottle ? 'le biberon' : 'le bol'}` })),
        { type: 'rub', target: [80, 100, 46], need: 35, label: R.bottle ? 'Secoue le biberon (frotte dessus)' : 'Mélange bien (tourne ton doigt dans le bol)' },
        { type: 'heat', target: [180, 109, 36], need: 25, zone: R.zone, label: 'Fais chauffer : garde ton doigt sur la plaque jusqu’à la zone verte, puis lâche' },
        { type: 'drag', tool: R.bottle ? 'bottle' : 'bowl', target: [300, 240, 50], label: `Sers ${pn} !` },
      ].map((s) => ({ ...s, decoyMsg: (k) => BAD[k] || 'Ça va après !' })),
      scene: (st) => kitchenScene(X, st, R),
      doneText: () => `Miam ! ${pn} adore ta cuisine 😻`,
      onDone: (both) => {
        const s = X.petNow(X.couple.pet);
        if (s.asleep) { X.store.updateCouple(X.me.code, { pantry: { homemeal: (X.couple.pantry?.homemeal || 0) + 1 } }); X.addLog(`a cuisiné « ${R.name} » (gardé au garde-manger, ${pn} dort) 🍲`); }
        else { X.petSet({ food: s.food + R.food, joy: s.joy + 6 }, 3); X.addLog(`a cuisiné « ${R.name} » pour ${pn} 🍲${both ? ` avec ${X.nameOf(X.other(X.me.role))}` : ''}`); X.markCare?.('fed'); }
        X.giveLove(X.me.role, both ? 5 : 3); if (both) X.giveLove(X.other(X.me.role), 5);
      },
    });
  };
  const o = X.other(X.me.role);
  const active = () => { const l = X.live.kitchen || {}; return X.fresh('kitchenh' + o, l.here?.[o], 6000) && l.recipe && l.done !== l.run ? l.recipe : null; };
  let watch = null;
  if (active()) { run(active()); return { close: () => inner?.close() }; }
  watch = setInterval(() => { const r = active(); if (r && !inner) { clearInterval(watch); X.toast?.(`${X.nameOf(o)} cuisine déjà : tu l’aides !`); run(r); } }, 500);
  root.innerHTML = `<div class="rm"><h3 class="center">Qu’est-ce qu’on prépare pour ${esc(pn)} ?</h3><div class="rm-menu">${RECIPES.map((r) => `<button class="rm-recipe" data-r="${r.id}"><span>${r.ing.map((k) => tool(k, 0.6)).join('')}</span><b>${r.name}</b></button>`).join('')}</div>
    <p class="muted small center">Attention : des aliments dangereux pour les chats se cachent dans les ingrédients ! ☠️</p></div>`;
  root.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { clearInterval(watch); pick(b.dataset.r); }));
  return { close: () => { clearInterval(watch); inner?.close(); } };
}

// ================= LA SALLE DE JEUX =================
export const TOYS = [
  { id: 'box', name: 'Boîte en carton', price: 5, joy: 6, anim: 'hop', svg: `<path d="M-30 0 v-40 h60 v40 z" fill="#d6a86b" ${S()}/><path d="M-30 -40 l-10 -12 h30 l10 12 M30 -40 l10 -12 h-30" fill="#c4935a" ${S()}/>` },
  { id: 'bell', name: 'Balle à grelot', price: 12, joy: 8, anim: 'roll', svg: `<circle cx="0" cy="-16" r="16" fill="#ffd23f" ${S()}/><path d="M-16 -16 h32 M0 -32 v32" stroke="#e0a800" stroke-width="2.5"/><circle cx="0" cy="-8" r="3" fill="${INK}"/>` },
  { id: 'yarn', name: 'Pelote de laine', price: 15, joy: 9, anim: 'roll', svg: `<circle cx="0" cy="-18" r="18" fill="#ff8fab" ${S()}/><path d="M-14 -28 q14 10 28 0 M-17 -16 q17 10 34 0 M-12 -6 q12 6 24 0" stroke="#d65c82" stroke-width="2.5" fill="none"/><path d="M18 -10 q14 8 22 10" stroke="#ff8fab" stroke-width="3" fill="none"/>` },
  { id: 'mouse', name: 'Souris mécanique', price: 20, joy: 10, anim: 'pounce', svg: `<ellipse cx="0" cy="-10" rx="20" ry="11" fill="#b8bac2" ${S()}/><circle cx="-14" cy="-20" r="6" fill="#ffc9d6" ${S(2)}/><circle cx="-20" cy="-10" r="2" fill="${INK}"/><path d="M20 -8 q14 4 18 -6" ${S(2.5)} fill="none"/><path d="M4 -22 v-6 h6" ${S(2.5)} fill="none"/>` },
  { id: 'plush', name: 'Poisson en peluche', price: 25, joy: 10, anim: 'hug', svg: `<path d="M-30 -14 q20 -24 44 0 q-24 24 -44 0 z" fill="#6aa9ff" ${S()}/><path d="M14 -14 l18 -14 v28 z" fill="#6aa9ff" ${S()}/><circle cx="-18" cy="-18" r="3" fill="${INK}"/>` },
  { id: 'wand', name: 'Canne à plumes', price: 30, joy: 12, anim: 'jump', svg: `<path d="M-30 0 q20 -50 40 -60" ${S(3)} fill="none"/><path d="M10 -60 q14 -4 18 8 q-12 4 -18 -8 z M10 -60 q4 -14 16 -12 q-4 12 -16 12 z" fill="#ff7a9a" ${S(2)}/>` },
  { id: 'tunnel', name: 'Tunnel', price: 45, joy: 13, anim: 'tunnel', svg: `<path d="M-44 0 v-26 q0 -16 16 -16 h56 q16 0 16 16 v26 z" fill="#9be7c4" ${S()}/><ellipse cx="-36" cy="-18" rx="10" ry="18" fill="#3b5a4a" ${S()}/><path d="M-20 -42 v42 M0 -42 v42 M20 -42 v42" stroke="#6cc79f" stroke-width="3"/>` },
  { id: 'tree', name: 'Arbre à chat', price: 80, joy: 16, anim: 'climb', svg: `<rect x="-36" y="-8" width="72" height="8" rx="3" fill="#c99b6e" ${S()}/><rect x="-6" y="-110" width="12" height="102" fill="#e8d2b0" ${S()}/><path d="M-6 -100 h12 M-6 -84 h12 M-6 -68 h12 M-6 -52 h12 M-6 -36 h12 M-6 -20 h12" stroke="#c9a46a" stroke-width="2"/><rect x="-30" y="-64" width="34" height="10" rx="3" fill="#b8a4ff" ${S(2.5)}/><ellipse cx="0" cy="-114" rx="30" ry="9" fill="#ff9fb8" ${S()}/>` },
];
const TOY_SLOT = { box: [70, 270], bell: [150, 280], yarn: [205, 282], mouse: [260, 282], plush: [120, 236], wand: [40, 230], tunnel: [300, 244], tree: [320, 200] };
export function openPlayroom(X, root) {
  const pn = X.petName(), me = X.me.role, o = X.other(me);
  let anim = null, last = '';
  const timers = [];
  const here = () => X.store.liveSet(X.me.code, `play/here/${me}`, Date.now()); here(); timers.push(setInterval(here, 2500));
  root.innerHTML = `<div class="rm"><div class="rm-stage" id="pr-stage"></div><p class="rm-step" id="pr-msg">Touche un jouet pour jouer avec ${esc(pn)} !</p><h3>La boutique de jouets</h3><div id="pr-shop" class="pr-shop"></div><p class="muted small center" id="pr-who"></p></div>`;
  const draw = () => {
    const c = X.couple, toys = c.toys || {}, s = X.petNow(c.pet), look = X.petLook(c.pet);
    const a = anim && Date.now() < anim.until ? anim : null; if (!a) anim = null;
    const [px, py] = a ? TOY_SLOT[a.id] : [180, 250];
    const dy = a ? { hop: -30, jump: -70, climb: -130, pounce: -20, roll: -6, hug: 0, tunnel: 0 }[a.anim] * Math.abs(Math.sin((Date.now() - a.at) / 220)) : 0;
    const pet = X.petSVG({ ...look, scale: 0.9, hearts: !!a, mood: a ? 'happy' : look.mood, awake: true });
    const sc = `<svg viewBox="0 0 360 300" class="rm-svg"><rect width="360" height="200" fill="#e5e0ff"/><rect y="200" width="360" height="100" fill="#ffd6a5"/><line x1="0" y1="200" x2="360" y2="200" ${S()}/>
      ${[30, 90, 150, 210, 270, 330].map((x, i) => `<circle cx="${x}" cy="${40 + (i % 2) * 20}" r="6" fill="${['#ff8fab', '#ffd23f', '#6aa9ff'][i % 3]}"/>`).join('')}
      <path d="M0 30 Q90 60 180 30 T360 30" stroke="#ff8fab" stroke-width="3" fill="none"/>
      ${TOYS.filter((t) => toys[t.id]).map((t) => { const [x, y] = TOY_SLOT[t.id]; const cool = (c.toyAt?.[t.id] || 0) > Date.now() - 36e5; return `<g class="pr-toy${cool ? ' cool' : ''}" data-t="${t.id}" transform="translate(${x} ${y}) scale(${t.id === 'tree' ? 1.05 : 0.9})">${t.svg}</g>`; }).join('')}
      ${s.asleep ? '' : place(pet, px - 50 + (a?.anim === 'tunnel' ? Math.sin((Date.now() - a.at) / 300) * 40 : 0), py - 100 + dy, 100, 100)}
      ${s.asleep ? '<text x="180" y="150" text-anchor="middle" font-size="16" font-weight="800" fill="#5b4b8a" font-family="sans-serif">Chut… il dort 😴</text>' : ''}</svg>`;
    if (sc !== last) { last = sc; root.querySelector('#pr-stage').innerHTML = sc; root.querySelectorAll('.pr-toy').forEach((g) => g.addEventListener('click', () => play(g.dataset.t))); }
    const shop = TOYS.filter((t) => !toys[t.id]).map((t) => `<button class="pr-item" data-b="${t.id}"><svg viewBox="-50 -120 100 130" width="54" height="60">${t.svg}</svg><b>${t.name}</b><span>${t.price} pièces</span></button>`).join('') || '<p class="muted center">Vous avez tous les jouets ! 🎉</p>';
    const sh = root.querySelector('#pr-shop'); if (sh.dataset.h !== shop) { sh.dataset.h = shop; sh.innerHTML = shop; sh.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => buy(b.dataset.b))); }
    const together = X.couple.test || X.fresh('playh' + o, X.live.play?.here?.[o], 6000);
    root.querySelector('#pr-who').textContent = together ? `${X.nameOf(o)} est dans la salle de jeux avec toi : ${pn} est deux fois plus content !` : `Tu as ${X.coins(me)} pièces. Les jouets achetés sont pour vous deux.`;
  };
  const buy = (id) => {
    const t = TOYS.find((x) => x.id === id); if (!t) return;
    if (X.coins(me) < t.price) return X.toast(`Il te faut ${t.price} pièces (tu en as ${X.coins(me)}). Gagne-en dans les jeux !`);
    X.store.updateCouple(X.me.code, { toys: { [id]: { by: me, at: Date.now() } }, coins: { [me]: X.coins(me) - t.price } });
    X.addLog(`a acheté « ${t.name} » pour ${pn} 🧸`); X.toast(`${t.name} ajouté à la salle de jeux !`);
  };
  const play = (id) => {
    const t = TOYS.find((x) => x.id === id), c = X.couple, s = X.petNow(c.pet);
    if (s.asleep) return X.toast(`Chut ! ${pn} dort 😴`);
    anim = { id, anim: t.anim, at: Date.now(), until: Date.now() + 2600 };
    const cool = (c.toyAt?.[id] || 0) > Date.now() - 36e5;
    const msg = root.querySelector('#pr-msg');
    if (cool) { msg.textContent = `${pn} s’amuse encore un peu avec, mais il préfère un autre jouet (revenez dans 1 h).`; X.petSet({ joy: s.joy + 1 }); return; }
    const together = X.couple.test || X.fresh('playh' + o, X.live.play?.here?.[o], 6000), gain = t.joy * (together ? 2 : 1);
    X.store.updateCouple(X.me.code, { toyAt: { [id]: Date.now() } });
    X.petSet({ joy: s.joy + gain, energy: Math.max(0, s.energy - 4) }); X.giveLove(me, together ? 3 : 2);
    X.addLog(`a joué avec ${pn} (${t.name.toLowerCase()}) 🧸`);
    msg.textContent = `${pn} adore ${t.name.toLowerCase()} ! Joie +${gain}`; navigator.vibrate?.(15);
  };
  timers.push(setInterval(draw, 80)); draw();
  return { close: () => { timers.forEach(clearInterval); X.store.liveSet(X.me.code, `play/here/${me}`, 0); } };
}

// ================= LE PARC : LA PROMENADE =================
export function openPark(X, root) {
  const pn = X.petName(), me = X.me.role, o = X.other(me), s0 = X.petNow(X.couple.pet);
  if (s0.asleep) { root.innerHTML = `<div class="rm"><p class="center">😴 ${esc(pn)} dort. On se promènera à son réveil !</p></div>`; return { close() {} }; }
  if (s0.energy < 15) { root.innerHTML = `<div class="rm"><p class="center">🥱 ${esc(pn)} est trop fatigué pour marcher. Couche-le d’abord dans sa chambre !</p></div>`; return { close() {} }; }
  const W = 360, H = 260, GY = 214, T = 45;
  root.innerHTML = `<div class="rm"><p class="rm-step" id="pk-msg">Touche l’écran pour sauter les flaques et les branches. Touche les papillons 🦋 pour qu’il les chasse !</p>
    <div class="pk-wrap"><canvas id="pk" width="${W * 2}" height="${H * 2}"></canvas></div><p class="center" id="pk-score"></p><div class="center"><button class="big hidden" id="pk-again">🌳 Encore une balade</button></div><p class="muted small center" id="pk-who"></p></div>`;
  const cv = root.querySelector('#pk'), c = cv.getContext('2d');
  const look = X.petLook(X.couple.pet), imgs = { walk: X.svgImage(X.petSVG({ ...look, scale: 1, awake: true, hungry: false, dirt: 0, mood: 'happy' })) };
  // même balade pour les deux si on part ensemble : la graine est partagée
  const L = X.live.park || {}, together0 = X.fresh('parkh' + o, L.here?.[o], 6000);
  const seed = together0 && L.seed && Date.now() - (L.t0 || 0) < 60000 ? L.seed : Math.floor(Math.random() * 1e9);
  if (!together0 || !L.seed) X.store.liveSet(X.me.code, 'park/seed', seed), X.store.liveSet(X.me.code, 'park/t0', Date.now());
  let r = seed >>> 0 || 1; const rnd = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296);
  const items = []; for (let x = 420; x < 270 * T + 600; x += 70 + rnd() * 110) { const k = rnd(); items.push({ x, k: k < 0.28 ? 'puddle' : k < 0.45 ? 'branch' : k < 0.68 ? 'fly' : k < 0.86 ? 'flower' : 'coin', y: 0, got: false, ph: rnd() * 6 }); }
  const sc = { fly: 0, flower: 0, coin: 0, puddle: 0, branch: 0 };
  let wx = 0, vy = 0, py = 0, t = 0, over = false, pounce = 0, lastT = performance.now(), stumble = 0;
  const timers = [];
  const here = () => X.store.liveSet(X.me.code, `park/here/${me}`, Date.now()); here(); timers.push(setInterval(() => { here(); X.store.liveSet(X.me.code, `park/sc/${me}`, { ...sc, at: Date.now() }); }, 1500));
  const jump = () => { if (py === 0 && !over) vy = -430; };
  cv.addEventListener('pointerdown', (e) => {
    const rc = cv.getBoundingClientRect(), x = ((e.clientX - rc.left) / rc.width) * W, y = ((e.clientY - rc.top) / rc.height) * H;
    const f = items.find((it) => it.k === 'fly' && !it.got && Math.hypot(it.x - wx - x, flyY(it) - y) < 34);
    if (f) { f.got = true; sc.fly++; pounce = 0.5; navigator.vibrate?.(12); return; }
    jump();
  });
  const flyY = (it) => 110 + Math.sin(t * 3 + it.ph) * 30;
  const step = (now) => {
    if (!cv.isConnected) return;
    const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    if (!over) {
      t += dt; const speed = (150 + t * 2.2) * (stumble > 0 ? 0.4 : 1); wx += speed * dt; stumble -= dt; pounce -= dt;
      vy += 1250 * dt; py = Math.min(0, py + vy * dt); if (py === 0) vy = 0;
      for (const it of items) {
        if (it.got) continue; const sx = it.x - wx;
        if (sx < 60 || sx > 110) continue;
        if (it.k === 'puddle' && py > -12) { it.got = true; sc.puddle++; X.toast?.('Splash ! 💦'); navigator.vibrate?.(30); }
        if (it.k === 'branch' && py > -18) { it.got = true; sc.branch++; stumble = 0.8; }
        if (it.k === 'flower') { it.got = true; sc.flower++; }
        if (it.k === 'coin' && py < -30) { it.got = true; sc.coin++; navigator.vibrate?.(8); }
      }
      if (t >= T) { over = true; py = 0; vy = 0; try { finish(); } catch (e) { console.warn(e); } }
    }
    // dessin
    c.setTransform(2, 0, 0, 2, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, '#bfe6ff'); g.addColorStop(1, '#eaf7ff'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = '#9fd89a'; for (let i = -1; i < 5; i++) { const x = i * 140 - ((wx * 0.3) % 140); c.beginPath(); c.ellipse(x + 70, GY, 90, 50, 0, Math.PI, 0); c.fill(); }
    c.fillStyle = '#7fc77a'; c.fillRect(0, GY, W, H - GY); c.fillStyle = '#e8d2b0'; c.fillRect(0, GY + 8, W, 22); c.strokeStyle = INK; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, GY + 8); c.lineTo(W, GY + 8); c.moveTo(0, GY + 30); c.lineTo(W, GY + 30); c.stroke();
    for (let i = -1; i < 6; i++) { const x = i * 90 - ((wx * 0.6) % 90); c.fillStyle = '#a8774f'; c.fillRect(x + 40, GY - 50, 10, 50); c.fillStyle = '#5fb36d'; c.beginPath(); c.arc(x + 45, GY - 62, 26, 0, 7); c.fill(); c.stroke(); }
    for (const it of items) {
      const x = it.x - wx; if (x < -40 || x > W + 40 || (it.got && it.k !== 'puddle')) continue;
      c.lineWidth = 2.5; c.strokeStyle = INK;
      if (it.k === 'puddle') { c.fillStyle = '#6cc4ff'; c.beginPath(); c.ellipse(x, GY + 18, 30, 7, 0, 0, 7); c.fill(); c.stroke(); }
      if (it.k === 'branch') { c.fillStyle = '#8b5e3c'; c.beginPath(); c.roundRect(x - 26, GY + 4, 52, 12, 6); c.fill(); c.stroke(); }
      if (it.k === 'flower') { c.fillStyle = '#ff8fab'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 7, GY - 8 + Math.sin(k * 1.26) * 7, 5, 0, 7); c.fill(); } c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, GY - 8, 4, 0, 7); c.fill(); c.strokeStyle = '#3a7a3a'; c.beginPath(); c.moveTo(x, GY - 2); c.lineTo(x, GY + 8); c.stroke(); }
      if (it.k === 'coin') { c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(x, GY - 70, 10, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#e0a800'; c.font = '900 11px sans-serif'; c.textAlign = 'center'; c.fillText('€', x, GY - 66); }
      if (it.k === 'fly') { const y = flyY(it), w = Math.abs(Math.sin(t * 14 + it.ph)) * 12 + 3; c.fillStyle = '#b8a4ff'; c.beginPath(); c.ellipse(x - 5, y, w, 9, -0.4, 0, 7); c.ellipse(x + 5, y, w, 9, 0.4, 0, 7); c.fill(); c.stroke(); c.fillStyle = INK; c.fillRect(x - 1.5, y - 7, 3, 14); }
    }
    const bob = py === 0 ? Math.abs(Math.sin(t * 9)) * 4 : 0, ph = pounce > 0 ? -30 * Math.sin(pounce * 6) : 0;
    if (imgs.walk.complete) c.drawImage(imgs.walk, 40, GY - 82 + py - bob + ph, 84, 84);
    c.strokeStyle = '#ff6b9d'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(90, GY - 40 + py); c.quadraticCurveTo(140, GY - 120, 150, 0); c.stroke();
    c.fillStyle = INK; c.font = '800 14px ui-rounded, system-ui'; c.textAlign = 'left'; c.fillText(`⏱ ${Math.max(0, Math.ceil(T - t))} s`, 8, 18);
    if (over) { // écran de fin bien visible
      c.fillStyle = 'rgba(255,255,255,.82)'; c.beginPath(); c.roundRect(W / 2 - 130, 40, 260, 92, 18); c.fill(); c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
      c.fillStyle = INK; c.textAlign = 'center'; c.font = '900 20px ui-rounded, system-ui'; c.fillText('Fin de la balade ! 🌳', W / 2, 74);
      c.font = '800 15px ui-rounded, system-ui'; c.fillText(`🦋 ${sc.fly}   🌼 ${sc.flower}   🪙 ${sc.coin * 2}`, W / 2, 104);
      const hb = (now / 400) % 3; c.fillStyle = '#ff6b9d'; c.font = '20px sans-serif'; c.fillText('💗', 82, GY - 92 - hb * 8);
    }
    root.querySelector('#pk-score').textContent = `🦋 ${sc.fly}   🌼 ${sc.flower}   🪙 ${sc.coin * 2}   💦 ${sc.puddle}`;
    const ps = X.live.park?.sc?.[o], tog = X.fresh('parkh' + o, X.live.park?.here?.[o], 6000);
    root.querySelector('#pk-who').textContent = tog ? `${X.nameOf(o)} se promène aussi en ce moment${ps ? ` : 🦋 ${ps.fly} 🌼 ${ps.flower} 🪙 ${ps.coin}` : ''} 💞` : `Promène-le en même temps que ${X.nameOf(o)} : balade en amoureux = bonus !`;
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  root.querySelector('#pk-again').onclick = () => { timers.forEach(clearInterval); X.store.liveSet(X.me.code, `park/here/${me}`, 0); root.innerHTML = ''; const h = openPark(X, root); closeInner = h.close; };
  let closeInner = null;
  function finish() {
    const s = X.petNow(X.couple.pet), tog = X.fresh('parkh' + o, X.live.park?.here?.[o], 8000);
    const coins = sc.coin * 2;
    X.petSet({ joy: s.joy + 10 + sc.fly * 2 + (tog ? 6 : 0), clean: s.clean - sc.puddle * 8, energy: Math.max(0, s.energy - 12) }, 2);
    if (coins) X.store.updateCouple(X.me.code, { coins: { [me]: X.coins(me) + coins } });
    X.giveLove(me, tog ? 5 : 3);
    X.addLog(`a promené ${pn} au parc 🌳 (🦋 ${sc.fly}, 🌼 ${sc.flower})${tog ? ` en même temps que ${X.nameOf(o)} 💞` : ''}`);
    root.querySelector('#pk-again')?.classList.remove('hidden');
    root.querySelector('#pk-msg').innerHTML = `<b>Fin de la balade !</b> ${pn} a chassé ${sc.fly} papillon${sc.fly > 1 ? 's' : ''}, ramassé ${sc.flower} fleur${sc.flower > 1 ? 's' : ''}${coins ? ` et trouvé ${coins} pièces` : ''}.${sc.puddle ? ` Il s’est un peu sali (${sc.puddle} flaque${sc.puddle > 1 ? 's' : ''}).` : ''}${tog ? ' Balade en amoureux : bonus de joie 💞' : ''}`;
  }
  return { close: () => { if (closeInner) return closeInner(); timers.forEach(clearInterval); X.store.liveSet(X.me.code, `park/here/${me}`, 0); } };
}

// ================= L'ALBUM PHOTO =================
const BGS = [
  { id: 'room', n: 'Sa chambre', svg: `<rect width="200" height="200" fill="#ffe3ea"/><rect y="150" width="200" height="50" fill="#e7c39b"/><rect x="20" y="30" width="50" height="40" rx="5" fill="#bfe6ff" ${S(2.5)}/>` },
  { id: 'garden', n: 'Le jardin', svg: `<rect width="200" height="200" fill="#bfe6ff"/><rect y="140" width="200" height="60" fill="#7fd37a"/>${[20, 60, 150, 180].map((x) => `<circle cx="${x}" cy="150" r="6" fill="#ff8fab"/>`).join('')}<circle cx="170" cy="36" r="16" fill="#ffd23f"/>` },
  { id: 'beach', n: 'La plage', svg: `<rect width="200" height="200" fill="#a9e2ff"/><rect y="110" width="200" height="40" fill="#4fb3e8"/><rect y="150" width="200" height="50" fill="#f6dfa4"/><circle cx="40" cy="40" r="16" fill="#ffd23f"/>` },
  { id: 'snow', n: 'La neige', svg: `<rect width="200" height="200" fill="#cfe2ff"/><rect y="150" width="200" height="50" fill="#fff"/>${[[20, 30], [70, 60], [120, 20], [170, 70], [40, 100], [150, 120]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('')}` },
  { id: 'night', n: 'Les étoiles', svg: `<rect width="200" height="200" fill="#1d2050"/><rect y="155" width="200" height="45" fill="#3a335a"/>${[[20, 30], [70, 60], [120, 20], [170, 70], [40, 100], [150, 110], [100, 80]].map(([x, y]) => `<path d="M${x} ${y - 5} l1.5 3.5 l3.5 1.5 l-3.5 1.5 l-1.5 3.5 l-1.5 -3.5 l-3.5 -1.5 l3.5 -1.5 z" fill="#fff3a8"/>`).join('')}<circle cx="160" cy="34" r="12" fill="#fff3a8"/>` },
];
const FRAMES = [
  { id: 'none', n: 'Sans' },
  { id: 'hearts', n: 'Cœurs', svg: [[14, 14], [186, 14], [14, 186], [186, 186], [100, 10]].map(([x, y]) => `<path d="M${x} ${y + 4} c-8 -8 -16 0 -8 8 l8 8 l8 -8 c8 -8 0 -16 -8 -8z" fill="#ff5c8a" ${S(1.5)}/>`).join('') },
  { id: 'stars', n: 'Étoiles', svg: [[16, 16], [184, 16], [16, 184], [184, 184]].map(([x, y]) => `<path d="M${x} ${y - 10} l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" fill="#ffd23f" ${S(1.5)}/>`).join('') },
  { id: 'flowers', n: 'Fleurs', svg: [[18, 18], [182, 18], [18, 182], [182, 182]].map(([x, y]) => `${[0, 1, 2, 3, 4].map((k) => `<circle cx="${x + Math.cos(k * 1.26) * 7}" cy="${y + Math.sin(k * 1.26) * 7}" r="5" fill="#b8a4ff"/>`).join('')}<circle cx="${x}" cy="${y}" r="4" fill="#ffd23f"/>`).join('') },
];
const POSES = [['happy', 'Sourire'], ['ok', 'Normal'], ['sleepy', 'Endormi'], ['love', 'Amoureux']];
export function photoSVG(X, ph) {
  const bg = BGS.find((b) => b.id === ph.bg) || BGS[0], fr = FRAMES.find((f) => f.id === ph.fr), ppl = ph.people || [];
  const pet = X.petSVG({ stage: ph.stage ?? 0, outfit: ph.outfit, scale: 0.9, mood: ph.pose === 'love' ? 'happy' : ph.pose === 'sleepy' ? 'ok' : ph.pose, asleep: ph.pose === 'sleepy', hearts: ph.pose === 'love', awake: ph.pose !== 'sleepy', dirt: 0, hungry: false });
  const person = (m, x, y, h) => place(X.personSVG(m, m.mood ?? 0), x, y, h * 0.645, h);
  const body = !ppl.length ? place(pet, 20, 30, 160, 160)
    : ppl.length === 1 ? person(ppl[0], 6, 26, 168) + place(pet, 92, 86, 110, 110)
      : person(ppl[0], -6, 30, 160) + person(ppl[1], 103, 30, 160) + place(pet, 50, 104, 100, 100);
  return `<svg viewBox="0 0 200 200">${bg.svg}${body}${fr?.svg || ''}</svg>`;
}
export function openAlbum(X, root) {
  const pn = X.petName(), me = X.me.role, o = X.other(me), day = new Date().toLocaleDateString('sv-SE');
  let ph = { bg: 'room', fr: 'hearts', pose: 'happy', who: 'pet' }, mode = 'shoot';
  const timers = [];
  // Qui peut poser avec Orange ? Son parent préféré du jour. Les photos à 3 : si le parent préféré dit oui.
  const rights = () => {
    const fav = X.favOfDay(), mine = fav === me || fav === 'both', p3 = X.couple.photo3?.[day] || {};
    return { fav, mine, trio: mine || !!p3.ok, asked: p3.ask === me && !p3.ok && !p3.no, refused: p3.ask === me && p3.no, theyAsk: p3.ask === o && !p3.ok && !p3.no };
  };
  const draw = () => {
    const c = X.couple, p = c.pet, s = X.petNow(p), R = rights();
    if (ph.who === 'me' && !R.mine) ph.who = 'pet';
    if (ph.who === 'trio' && !R.trio) ph.who = 'pet';
    const mm = (r) => ({ ...c.members[r], mood: ph.pose === 'sleepy' ? 2 : 0 });
    const people = ph.who === 'me' ? [mm(me)] : ph.who === 'trio' ? [mm('a'), mm('b')] : [];
    const cur = { ...ph, stage: s.stageIndex, outfit: p.outfit, people };
    const favName = R.fav === 'both' ? 'vous deux' : R.fav ? X.nameOf(R.fav) : null;
    const whoRow = `<p class="al-lab">Sur la photo</p><div class="al-row">
        <button class="${ph.who === 'pet' ? 'on' : ''}" data-who="pet">${esc(pn)} seul</button>
        <button class="${ph.who === 'me' ? 'on' : ''} ${R.mine ? '' : 'lock'}" data-who="me">${R.mine ? '' : '🔒 '}Moi + ${esc(pn)}</button>
        <button class="${ph.who === 'trio' ? 'on' : ''} ${R.trio ? '' : 'lock'}" data-who="trio">${R.trio ? '' : '🔒 '}Nous 3</button></div>
      <p class="muted small">${R.mine ? `Tu es ${R.fav === 'both' ? 'à égalité avec ' + esc(X.nameOf(o)) + ' comme' : 'le'} parent préféré de ${esc(pn)} aujourd’hui 🏆 : il pose avec toi${R.fav === 'both' ? '' : ', et tu décides pour les photos à 3'}.`
        : favName ? `Aujourd’hui le parent préféré de ${esc(pn)}, c’est ${esc(favName)} : lui seul peut poser avec lui. Pour une photo à 3, il faut sa permission.` : `Pas encore de parent préféré aujourd’hui : occupe-toi de ${esc(pn)} pour le devenir !`}
        ${R.theyAsk ? `<br><b>${esc(X.nameOf(o))} demande une photo à 3 :</b> <button class="mini" id="al-yes">Accepter</button> <button class="mini secondary" id="al-no">Refuser</button>` : ''}
        ${!R.mine && R.fav && !R.trio ? (R.asked ? `<br>⏳ Demande envoyée à ${esc(X.nameOf(o))}…` : R.refused ? `<br>${esc(X.nameOf(o))} a dit non pour aujourd’hui 😢` : `<br><button class="mini" id="al-ask">📩 Demander une photo à 3</button>`) : ''}</p>`;
    if (mode === 'shoot') {
      root.innerHTML = `<div class="rm"><div class="al-photo" id="al-prev">${photoSVG(X, cur)}</div>${whoRow}
        <p class="al-lab">Le décor</p><div class="al-row">${BGS.map((b) => `<button class="${ph.bg === b.id ? 'on' : ''}" data-bg="${b.id}">${b.n}</button>`).join('')}</div>
        <p class="al-lab">La pose</p><div class="al-row">${POSES.map(([k, n]) => `<button class="${ph.pose === k ? 'on' : ''}" data-po="${k}">${n}</button>`).join('')}</div>
        <p class="al-lab">Le cadre</p><div class="al-row">${FRAMES.map((f) => `<button class="${ph.fr === f.id ? 'on' : ''}" data-fr="${f.id}">${f.n}</button>`).join('')}</div>
        <button class="big" id="al-snap">📸 Prendre la photo</button><button class="secondary" id="al-see">📖 Voir l’album (${Object.keys(c.album || {}).length})</button>
        <p class="muted small center">Ses habits du moment apparaissent sur la photo : habille-le avant dans la garde-robe !</p></div>`;
      root.querySelectorAll('[data-bg]').forEach((b) => (b.onclick = () => { ph.bg = b.dataset.bg; draw(); }));
      root.querySelectorAll('[data-who]').forEach((b) => (b.onclick = () => { const k = b.dataset.who, R2 = rights(); if (k === 'me' && !R2.mine) return X.toast(`Seul le parent préféré du jour peut poser avec ${pn} 🏆`); if (k === 'trio' && !R2.trio) return X.toast(R2.fav ? `Il faut la permission de ${X.nameOf(o)} (parent préféré du jour)` : 'Il faut d’abord un parent préféré du jour'); ph.who = k; draw(); }));
      root.querySelector('#al-ask')?.addEventListener('click', () => { X.store.updateCouple(X.me.code, { photo3: { [day]: { ask: me, at: Date.now(), ok: null, no: null } } }); X.pushOther('📸 Photo à 3 ?', `${X.nameOf(me)} veut faire une photo avec toi et ${pn}. Tu acceptes ?`, 'photo3'); X.toast('Demande envoyée 📩'); setTimeout(draw, 400); });
      root.querySelector('#al-yes')?.addEventListener('click', () => { X.store.updateCouple(X.me.code, { photo3: { [day]: { ok: true } } }); X.pushOther('📸 C’est oui !', `Tu peux faire la photo à 3 avec ${pn} 💞`, 'photo3'); setTimeout(draw, 400); });
      root.querySelector('#al-no')?.addEventListener('click', () => { X.store.updateCouple(X.me.code, { photo3: { [day]: { no: true } } }); setTimeout(draw, 400); });
      root.querySelectorAll('[data-po]').forEach((b) => (b.onclick = () => { ph.pose = b.dataset.po; draw(); }));
      root.querySelectorAll('[data-fr]').forEach((b) => (b.onclick = () => { ph.fr = b.dataset.fr; draw(); }));
      root.querySelector('#al-see').onclick = () => { mode = 'album'; draw(); };
      root.querySelector('#al-snap').onclick = async () => {
        const cap = await X.ask('Une petite légende pour cette photo ? (facultatif)', '');
        const id = Date.now().toString(36), album = X.couple.album || {};
        const ids = Object.keys(album).sort(); const del = ids.length >= 80 ? { [ids[0]]: null } : {};
        X.store.updateCouple(X.me.code, { album: { ...del, [id]: { ...cur, by: me, at: Date.now(), cap: (cap || '').slice(0, 60) } } });
        const prev = root.querySelector('#al-prev'); prev.classList.add('flash'); navigator.vibrate?.(20);
        const d = new Date().toLocaleDateString('sv-SE'); if (X.couple.photoDay?.[me] !== d) { X.giveLove(me, 2); X.store.updateCouple(X.me.code, { photoDay: { [me]: d } }); }
        X.addLog(`a pris ${pn} en photo 📸`); X.toast('Photo ajoutée à l’album ! 📸');
        setTimeout(() => { mode = 'album'; draw(); }, 700);
      };
    } else {
      const list = Object.entries(c.album || {}).filter(([, v]) => v).sort((a, b) => b[1].at - a[1].at);
      root.innerHTML = `<div class="rm"><button class="secondary" id="al-back">📸 Prendre une nouvelle photo</button>
        ${list.length ? `<div class="al-grid">${list.map(([id, v]) => `<figure class="al-item" data-id="${id}"><div class="al-photo small">${photoSVG(X, v)}</div><figcaption>${v.cap ? `« ${esc(v.cap)} »<br>` : ''}<span class="muted">${esc(X.nameOf(v.by))} · ${new Date(v.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}</span></figcaption></figure>`).join('')}</div><p class="muted small center">Touche 2 fois une de tes photos pour la supprimer.</p>` : '<p class="center muted">Pas encore de photo. Prends la première !</p>'}</div>`;
      root.querySelector('#al-back').onclick = () => { mode = 'shoot'; draw(); };
      root.querySelectorAll('.al-item').forEach((f) => (f.ondblclick = () => { const v = (X.couple.album || {})[f.dataset.id]; if (v?.by !== me) return X.toast('Tu peux supprimer seulement tes photos.'); X.store.updateCouple(X.me.code, { album: { [f.dataset.id]: null } }); f.remove(); }));
    }
  };
  draw();
  // la réponse de l'autre (permission) arrive pendant qu'on est dans l'album
  let lastR = JSON.stringify(rights());
  timers.push(setInterval(() => { const r = JSON.stringify(rights()); if (r !== lastR && mode === 'shoot') { lastR = r; draw(); } }, 1000));
  return { close() { timers.forEach(clearInterval); } };
}

// ----- les vignettes des pièces (petits dessins) -----
export const ROOM_ICONS = {
  bed: `<svg viewBox="0 0 60 50"><rect x="6" y="22" width="48" height="14" rx="4" fill="#fff" ${S(2.5)}/><rect x="4" y="12" width="6" height="30" rx="2" fill="#ff8fab" ${S(2.5)}/><path d="M18 26 q18 -6 36 0 v10 h-36z" fill="#8fb8ff" ${S(2.5)}/><circle cx="48" cy="10" r="5" fill="#fff3a8" ${S(2)}/></svg>`,
  vet: `<svg viewBox="0 0 60 50"><rect x="14" y="8" width="32" height="32" rx="7" fill="#fff" ${S(2.5)}/><path d="M26 14 h8 v6 h6 v8 h-6 v6 h-8 v-6 h-6 v-8 h6z" fill="#ff5c6a"/></svg>`,
  kitchen: `<svg viewBox="0 0 60 50"><path d="M12 20 h36 q-2 18 -18 18 q-16 0 -18 -18z" fill="#ff8fab" ${S(2.5)}/><path d="M22 14 q2 -6 0 -10 M30 14 q2 -6 0 -10 M38 14 q2 -6 0 -10" stroke="#9fb3c8" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`,
  play: `<svg viewBox="0 0 60 50"><circle cx="22" cy="28" r="12" fill="#ff8fab" ${S(2.5)}/><path d="M12 22 q10 6 20 0 M11 30 q11 6 22 0" stroke="#d65c82" stroke-width="2" fill="none"/><circle cx="44" cy="32" r="8" fill="#ffd23f" ${S(2.5)}/></svg>`,
  park: `<svg viewBox="0 0 60 50"><rect x="27" y="26" width="6" height="18" fill="#a8774f" ${S(2)}/><circle cx="30" cy="20" r="14" fill="#5fb36d" ${S(2.5)}/><path d="M4 44 h52" ${S(2.5)}/></svg>`,
  album: `<svg viewBox="0 0 60 50"><rect x="8" y="14" width="44" height="28" rx="5" fill="#b8a4ff" ${S(2.5)}/><circle cx="30" cy="28" r="9" fill="#fff" ${S(2.5)}/><circle cx="30" cy="28" r="4" fill="#5b8cff"/><rect x="14" y="9" width="12" height="6" rx="2" fill="#b8a4ff" ${S(2)}/></svg>`,
};
