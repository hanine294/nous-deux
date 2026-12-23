// Couche de synchronisation : Firebase si configuré, sinon "mode démo" local
// (le mode démo simule les deux téléphones avec deux onglets du même navigateur).
import { firebaseConfig } from './firebase-config.js';

const FB = 'https://www.gstatic.com/firebasejs/11.0.2/';
let db = null, fs = null, rtdb = null, rt = null;

export let mode = firebaseConfig ? 'firebase' : 'demo';
// Mode « claude » : l'app tourne dans sa page Claude, les données partagées vont dans la base de la page
// (db) et le direct passe par le salon de la page (room). Aucun compte Firebase à créer.
let cdb = null, croom = null;
const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);

export async function init() {
  if (mode !== 'firebase' && window.claude?.use) {
    cdb = await withTimeout(window.claude.use('db').catch(() => null), 12000);
    if (cdb) {
      mode = 'claude';
      croom = await withTimeout(window.claude.use('room').catch(() => null), 8000);
    }
    return;
  }
  if (mode !== 'firebase') return;
  const { initializeApp } = await import(FB + 'firebase-app.js');
  fs = await import(FB + 'firebase-firestore.js');
  const app = initializeApp(firebaseConfig);
  db = fs.getFirestore(app);
  // Base "temps réel" pour les jeux à deux (beaucoup de petites mises à jour par seconde)
  rt = await import(FB + 'firebase-database.js');
  rtdb = rt.getDatabase(app);
}

// ---------- Mode démo ----------
const chan = 'BroadcastChannel' in self ? new BroadcastChannel('couple-demo') : null;
const listeners = new Set();
const key = (code) => 'demo_couple_' + code;
const demoGet = (code) => JSON.parse(localStorage.getItem(key(code)) || 'null');
function demoSet(code, data) {
  localStorage.setItem(key(code), JSON.stringify(data));
  chan?.postMessage(code);
  listeners.forEach((l) => l(code));
}
chan && (chan.onmessage = (e) => listeners.forEach((l) => l(e.data)));

function deepMerge(target, patch) {
  for (const [k, v] of Object.entries(patch)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      target[k] = deepMerge(target[k] && typeof target[k] === 'object' ? target[k] : {}, v);
    } else target[k] = v;
  }
  return target;
}

// ---------- API commune ----------
export function newCode() {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => c[Math.floor(Math.random() * c.length)]).join('');
}

export async function getCouple(code) {
  if (mode === 'demo') return demoGet(code);
  if (mode === 'claude') {
    const s = await cdb.doc('couples/' + code).get().catch(() => null);
    return s?.exists ? s.data() : null;
  }
  const s = await fs.getDoc(fs.doc(db, 'couples', code));
  return s.exists() ? s.data() : null;
}

// Change le code d'un espace en gardant tout (pièces, Orange, dessins…). Ne fait rien si c'est déjà fait.
export async function moveCouple(from, to) {
  if (await getCouple(to)) return true;
  if (mode === 'demo') { const d = demoGet(from); if (d) demoSet(to, d); return !!d; }
  if (mode !== 'claude') return false;
  const old = await getCouple(from);
  if (!old) return false;
  if (old.movedTo === to) return true; // déjà recopié
  await cdb.doc('couples/' + to).set(old);
  const qs = await cdb.collection(`couples/${from}/drawings`).get().catch(() => null);
  for (const d of qs?.docs || []) await cdb.doc(`couples/${to}/drawings/${d.id}`).set(d.data()).catch(() => {});
  await cdb.doc('couples/' + from).update({ movedTo: to }).catch(() => {});
  return true;
}

export async function createCouple(code, data) {
  if (mode === 'demo') return demoSet(code, data);
  if (mode === 'claude') { const { drawings, ...rest } = data; return cdb.doc('couples/' + code).set(rest); }
  await fs.setDoc(fs.doc(db, 'couples', code), data);
}

// patch : objet partiel, fusionné en profondeur
export async function updateCouple(code, patch) {
  if (mode === 'demo') return demoSet(code, deepMerge(demoGet(code) || {}, patch));
  if (mode === 'claude') return claudeUpdate(code, patch);
  await fs.setDoc(fs.doc(db, 'couples', code), patch, { merge: true });
}

export function subscribeCouple(code, cb) {
  if (mode === 'claude') return claudeSubscribe(code, cb);
  if (mode === 'demo') {
    const l = (c) => c === code && cb(demoGet(code));
    listeners.add(l);
    window.addEventListener('storage', (e) => e.key === key(code) && cb(demoGet(code)));
    cb(demoGet(code));
    return () => listeners.delete(l);
  }
  return fs.onSnapshot(fs.doc(db, 'couples', code), (s) => cb(s.data()));
}

// ---------- Historique des dessins : chaque dessin envoyé est gardé dans son propre document ----------
export async function addDrawHist(code, item) {
  if (mode === 'demo') { const k = 'demo_hist_' + code, l = JSON.parse(localStorage.getItem(k) || '[]'); l.push(item); localStorage.setItem(k, JSON.stringify(l.slice(-60))); return; }
  if (mode === 'claude') return cdb.doc(`couples/${code}/drawhist/${item.at}-${item.by}`).set(item).catch((e) => console.warn('historique refusé', e));
}
export async function listDrawHist(code) {
  if (mode === 'demo') return JSON.parse(localStorage.getItem('demo_hist_' + code) || '[]').sort((x, y) => y.at - x.at);
  if (mode === 'claude') { const qs = await cdb.collection(`couples/${code}/drawhist`).get().catch(() => null); return (qs?.docs || []).map((d) => d.data()).filter((d) => d?.img).sort((x, y) => y.at - x.at); }
  return [];
}

// Supprimer un de ses dessins de l'historique
export async function delDrawHist(code, item) {
  if (mode === 'demo') { const k = 'demo_hist_' + code, l = JSON.parse(localStorage.getItem(k) || '[]'); localStorage.setItem(k, JSON.stringify(l.filter((x) => !(x.at === item.at && x.by === item.by)))); return; }
  if (mode === 'claude') return cdb.doc(`couples/${code}/drawhist/${item.at}-${item.by}`).delete().catch((e) => console.warn('suppression refusée', e));
}

// ---------- Le petit chat : un document par message (deux personnes qui écrivent en même temps ne s'écrasent pas) ----------
const chatDemoKey = (code) => 'demo_chat_' + code;
const chatLocal = new Set();
export async function chatAdd(code, msg) {
  if (mode === 'demo') { const l = JSON.parse(localStorage.getItem(chatDemoKey(code)) || '[]'); l.push(msg); localStorage.setItem(chatDemoKey(code), JSON.stringify(l.slice(-200))); chatLocal.forEach((f) => f()); return; }
  if (mode === 'claude') return cdb.doc(`couples/${code}/chat/${msg.id}`).set(msg).catch((e) => console.warn('message refusé', e));
}
export async function chatDel(code, id) {
  if (mode === 'demo') { const l = JSON.parse(localStorage.getItem(chatDemoKey(code)) || '[]'); localStorage.setItem(chatDemoKey(code), JSON.stringify(l.filter((m) => m.id !== id))); chatLocal.forEach((f) => f()); return; }
  if (mode === 'claude') return cdb.doc(`couples/${code}/chat/${id}`).delete().catch(() => {});
}
export function chatWatch(code, cb) {
  if (mode === 'demo') {
    const f = () => cb(JSON.parse(localStorage.getItem(chatDemoKey(code)) || '[]'));
    chatLocal.add(f); window.addEventListener('storage', (e) => e.key === chatDemoKey(code) && f()); f();
    return () => chatLocal.delete(f);
  }
  if (mode === 'claude') {
    const col = cdb.collection(`couples/${code}/chat`), take = (qs) => cb((qs?.docs || []).map((d) => d.data()).filter((m) => m?.id));
    let un = null; try { un = col.onSnapshot(take, () => {}); } catch {}
    const refetch = () => col.get().then(take).catch(() => {});
    refetch(); chatWatch.refetch = refetch;
    const iv = setInterval(refetch, 15000); // filet de sécurité
    return () => { un?.(); clearInterval(iv); };
  }
  cb([]); return () => {};
}
export const chatRefetch = () => chatWatch.refetch?.();

// ---------- Canal temps réel (jeux à deux en direct) ----------
const liveKey = (code) => 'demo_live_' + code;
const liveListeners = new Set();
chan && chan.addEventListener('message', (e) => e.data?.live && liveListeners.forEach((l) => l(e.data.live)));
const flat = (obj, pre = '', out = {}) => {
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) flat(v, pre + k + '/', out); else out[pre + k] = v;
  }
  return out;
};
// En mode essai, chaque valeur est rangée sous sa propre clé, pour que deux onglets
// qui écrivent en même temps des choses différentes ne s'écrasent pas.
const leafPre = (code) => liveKey(code) + '|';
function demoLiveRead(code) {
  const out = {}, pre = leafPre(code);
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k.startsWith(pre)) continue;
    const parts = k.slice(pre.length).split('/'); let o = out;
    parts.slice(0, -1).forEach((p) => (o = o[p] = o[p] && typeof o[p] === 'object' && !Array.isArray(o[p]) ? o[p] : {}));
    try { o[parts.at(-1)] = JSON.parse(localStorage.getItem(k)); } catch {}
  }
  return out;
}
function demoLiveWrite(code, leaves, clearPrefix) {
  const pre = leafPre(code);
  if (clearPrefix != null) {
    const kill = [];
    for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if ((k === pre + clearPrefix || k.startsWith(pre + clearPrefix + '/')) && !(k.slice(pre.length) in leaves)) kill.push(k); }
    kill.forEach((k) => localStorage.removeItem(k));
  }
  for (const [path, v] of Object.entries(leaves)) localStorage.setItem(pre + path, JSON.stringify(v));
  chan?.postMessage({ live: code }); liveListeners.forEach((l) => l(code));
}
// patch : objet partiel fusionné (ex. { maze: { pos: [1, 2] } })
export function liveUpdate(code, patch) {
  if (mode === 'claude') return claudeLive(code, flat(patch));
  if (mode === 'demo') return demoLiveWrite(code, flat(patch));
  rt.update(rt.ref(rtdb, 'live/' + code), flat(patch));
}
export function liveSet(code, path, value) {
  if (mode === 'claude') return claudeLive(code, { [path]: value }, path);
  if (mode === 'demo') {
    const leaves = value && typeof value === 'object' && !Array.isArray(value) ? flat(value, path + '/') : { [path]: value };
    return demoLiveWrite(code, leaves, path);
  }
  rt.set(rt.ref(rtdb, 'live/' + code + '/' + path), value);
}
export function liveSubscribe(code, cb) {
  if (mode === 'claude') { liveCbs.add(cb); cb(liveTree); claudeRoomStart(code); return () => liveCbs.delete(cb); }
  if (mode === 'demo') {
    const l = (c) => c === code && cb(demoLiveRead(code));
    liveListeners.add(l);
    const st = (e) => e.key?.startsWith(leafPre(code)) && l(code);
    window.addEventListener('storage', st);
    l(code);
    return () => { liveListeners.delete(l); window.removeEventListener('storage', st); };
  }
  return rt.onValue(rt.ref(rtdb, 'live/' + code), (s) => cb(s.val() || {}));
}


// ---------- Mode « claude » : base de la page (db) + salon en direct (room) ----------
// Une écriture à la fois par document : les changements rapides sont regroupés.
const queues = {};
function enqueue(path, patch, write) {
  const q = (queues[path] ||= { pending: null, running: false });
  q.pending = q.pending ? deepMerge(q.pending, patch) : patch;
  if (q.running) return q.done;
  q.running = true;
  q.done = (async () => {
    while (q.pending) {
      const p = q.pending; q.pending = null;
      try { await write(p); } catch (e) { try { await new Promise((r) => setTimeout(r, 400 + Math.random() * 400)); await write(p); } catch (e2) { console.warn('écriture refusée', e2?.code || e2); } }
    }
    q.running = false;
  })();
  return q.done;
}
function claudeUpdate(code, patch) {
  const { drawings, ...rest } = patch;
  const jobs = [];
  // Les dessins (images) vont chacun dans leur propre document, pour ne pas alourdir le reste
  if (drawings) for (const [r, d] of Object.entries(drawings)) jobs.push(enqueue(`couples/${code}/drawings/${r}`, d || {}, (p) => cdb.doc(`couples/${code}/drawings/${r}`).set(p)));
  if (Object.keys(rest).length) { rest._v = tick(); } // numéro de version : une vieille copie arrivée en retard ne remplace jamais une plus récente
  if (Object.keys(rest).length) jobs.push(enqueue('couples/' + code, rest, (p) => cdb.doc('couples/' + code).update(p)));
  // l'écoute de la base peut arriver avec beaucoup de retard chez l'autre : on le prévient tout de suite par le direct
  return Promise.all(jobs).then((r) => { claudeLive(code, { 'sync/n': tick() }); return r; });
}
function claudeSubscribe(code, cb) {
  let main = null; const draws = {};
  const emit = () => main && cb({ ...main, drawings: { ...draws } });
  const take = (d) => { if (!d) return false; if (main && d._v < main._v) return false; main = d; if (d._v > lam && d._v < Date.now() + 864e5) lam = d._v; return true; };
  // relecture immédiate quand l'autre nous prévient qu'il a changé quelque chose (+ relecture de secours toutes les 3 s)
  let lastN = null, busy = false;
  const refetch = async () => {
    if (busy) return; busy = true;
    try {
      const [s, qs] = await Promise.all([cdb.doc('couples/' + code).get(), cdb.collection(`couples/${code}/drawings`).get()]);
      if (s?.exists) take(s.data());
      if (qs?.docs) { for (const k in draws) delete draws[k]; qs.docs.forEach((d) => { const v = d.data(); if (v?.img) draws[d.id] = v; }); }
      emit();
    } catch {} finally { busy = false; }
  };
  liveCbs.add((tree) => { const n = tree?.sync?.n ?? null; if (n !== lastN) { const first = lastN === null; lastN = n; if (!first) refetch(); } });
  claudeRoomStart(code);
  const iv = setInterval(() => { if (!document.hidden) refetch(); }, 3000);
  const u1 = cdb.doc('couples/' + code).onSnapshot((s) => { if (s.exists && take(s.data())) emit(); }, (e) => console.warn(e));
  const u2 = cdb.collection(`couples/${code}/drawings`).onSnapshot((qs) => {
    for (const k in draws) delete draws[k];
    qs.docs.forEach((d) => { const v = d.data(); if (v?.img) draws[d.id] = v; });
    emit();
  }, (e) => console.warn(e));
  return () => { u1(); u2(); clearInterval(iv); };
}
// Le direct : un petit arbre d'état partagé par messages (rien n'est gardé, comme un talkie-walkie)
let liveTree = {}; const liveCbs = new Set(); let roomOn = null;
function setLeaf(path, v) {
  const parts = path.split('/'); let o = liveTree;
  for (const p of parts.slice(0, -1)) o = o[p] = o[p] && typeof o[p] === 'object' && !Array.isArray(o[p]) ? o[p] : {};
  if (v && typeof v === 'object' && !Array.isArray(v)) { o[parts.at(-1)] = {}; for (const [k, x] of Object.entries(flat(v))) setLeaf(path + '/' + k, x); }
  else if (v == null) { delete o[parts.at(-1)]; prune(parts); } // effacé = vraiment parti (sinon il reste une coquille vide qui compte comme un coup)
  else o[parts.at(-1)] = v;
}
function prune(parts) {
  for (let n = parts.length - 1; n > 0; n--) {
    let o = liveTree; for (const p of parts.slice(0, n - 1)) { o = o?.[p]; if (!o) return; }
    const k = parts[n - 1]; if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) && !Object.keys(o[k]).length) delete o[k]; else return;
  }
}
function applyLeaves(leaves, clear) {
  if (clear) setLeaf(clear, null);
  for (const [k, v] of Object.entries(leaves)) setLeaf(k, v);
  liveCbs.forEach((f) => f(liveTree));
}
// Chaque valeur du direct garde l'heure où elle a été écrite : on ne remplace jamais une valeur par une plus ancienne
const liveT = {}; if (typeof window !== 'undefined') window.__liveT = liveT;
const enc = (k) => k.replaceAll('/', '~'), dec = (k) => k.replaceAll('~', '/');
const mirrorSkip = (k) => /\/(scr|cur|foam)\//.test(k + '/'); // trop fréquent : seulement par le canal direct
let dbPending = {}, dbTimer = null, liveCode = null, liveFast = false; const startedAt = Date.now();
export function setLiveFast(on) { liveFast = !!on; }
// Horloge « logique » : les deux téléphones n'ont pas exactement la même heure. Une nouvelle écriture
// doit toujours passer devant tout ce qu'on a déjà vu, sinon elle serait ignorée chez l'autre.
let lam = 0;
const tick = () => (lam = Math.max(Date.now(), lam + 1));
function claudeLive(code, leaves, clear) {
  const t = tick();
  const isClear = clear && leaves[clear] && typeof leaves[clear] === 'object';
  const fl = flat(leaves);
  // valeurs effacées par un remplacement de branche
  if (isClear) for (const k of Object.keys(flat(liveTree))) if (k.startsWith(clear + '/') && !(k in fl)) fl[k] = null;
  for (const k of Object.keys(fl)) liveT[k] = t;
  // 1) Le canal direct (rapide, mais un message peut se perdre)
  if (croom) {
    const msg = { c: code, l: leaves, x: clear || null, t };
    if (JSON.stringify(msg).length <= 3900) croom.emit('live', msg).catch(() => {});
  }
  // 2) Une copie dans la base (un peu plus lente, mais elle arrive toujours)
  for (const [k, v] of Object.entries(fl)) if (!mirrorSkip(k) && !(dbPending[enc(k)]?.t > t)) { dbPending[enc(k)] = { v: v ?? null, t }; mineT[enc(k)] = { v: v ?? null, t, at: Date.now(), born: Date.now() }; }
  liveCode = code;
  // on applique chez soi EN DERNIER : ce qui se déclenche ici peut écrire à son tour (et cette écriture-là est plus récente)
  applyLeaves(leaves, isClear ? clear : null);
  // ce qui doit arriver vite (invitation, coups dans un jeu à deux, messages) part tout de suite
  // (la position d'un hameçon, d'un curseur… n'est pas urgente : elle part avec le prochain envoi)
  const urgent = Object.keys(fl).some((k) => k.startsWith('invite/') || k.startsWith('again/') || k.startsWith('sync/') || k.startsWith('trick/') || (k.startsWith('coop/') && !/\/(here|hook|chat)(\/|$)/.test(k)) || k.includes('/v/') || k.includes('/res/'));
  scheduleFlush(urgent ? 0 : 700);
}
// Pas plus d'un envoi toutes les 300 ms : sinon la base refuse (trop d'écritures) et des invitations se perdent
let lastFlush = 0, dbFail = 0;
function scheduleFlush(delay) {
  const wait = Math.max(delay, 300 - (Date.now() - lastFlush), dbFail ? Math.min(4000, 400 * 2 ** dbFail) : 0);
  const due = Date.now() + wait;
  if (dbTimer) { if (due >= dbTimer.due) return; clearTimeout(dbTimer.id); dbTimer = null; }
  if (wait <= 0 && !dbBusy) { flushLive(); return; }
  dbTimer = { id: setTimeout(() => { dbTimer = null; flushLive(); }, Math.max(0, wait)), due };
}
// Un seul envoi à la fois : ce qui arrive pendant un envoi part juste après
let dbBusy = false;
async function flushLive() {
  if (dbBusy) { dbAgain = true; return; }
  const p = dbPending; dbPending = {};
  if (!Object.keys(p).length) return;
  dbBusy = true; lastFlush = Date.now();
  const ref = cdb.doc(`couples/${liveCode}/live/state`);
  let ok = true;
  try { await ref.update(p); }
  catch { try { const snap = await ref.get(); if (snap.exists) await ref.update(p); else await ref.set(p); } catch (e) { ok = false; console.warn('direct refusé', e?.code || e); } }
  if (ok) dbFail = 0;
  else { dbFail++; for (const [k, e] of Object.entries(p)) if (!dbPending[k] || dbPending[k].t < e.t) dbPending[k] = e; } // refusé : on renvoie (rien ne se perd)
  dbBusy = false;
  if (dbAgain || Object.keys(dbPending).length) { dbAgain = false; scheduleFlush(0); }
}
let dbAgain = false;
// Mes écritures pas encore vues dans la copie de la base (si deux écritures se croisent, l'une peut être perdue) : on les renvoie
const mineT = {}; if (typeof window !== 'undefined') window.__mineT = mineT;
function checkMine(d) {
  let again = false;
  for (const [k, e] of Object.entries(mineT)) {
    const got = d[k];
    if (got && got.t >= e.t) { if (got.t > e.t || Date.now() - e.born > 10000) delete mineT[k]; continue; } // on surveille encore 10 s : une écriture croisée peut l'effacer
    if (Date.now() - e.at > 1500 && !dbPending[k]) { dbPending[k] = { v: e.v, t: e.t }; e.at = Date.now(); again = true; }
    if (Date.now() - e.born > 60000) delete mineT[k];
  }
  if (again) scheduleFlush(0);
}
function applyTimed(leaves, t, clear) {
  if (t > lam && t < Date.now() + 864e5) lam = t;
  const fl = flat(leaves), ok = {};
  for (const [k, v] of Object.entries(fl)) if (!(liveT[k] >= t)) { ok[k] = v; liveT[k] = t; }
  if (clear && Object.keys(ok).length === Object.keys(fl).length) return applyLeaves(leaves, clear);
  if (Object.keys(ok).length) applyLeaves(ok);
}
function claudeRoomStart(code) {
  if (roomOn) return;
  roomOn = code;
  // La copie dans la base : marche même si le canal direct ne passe pas
  let compacted = false;
  cdb.doc(`couples/${code}/live/state`).onSnapshot((snap) => {
    if (!snap.exists) return;
    const d = snap.data() || {}, byT = {};
    // ménage : la copie garde tout ce qui a servi ; trop grosse, elle ralentit. On ne garde que la dernière demi-heure.
    if (!compacted && Object.keys(d).length > 400 && Date.now() - startedAt < 20000) { // seulement à l'ouverture de l'app
      compacted = true;
      const keep = {}, lim = Date.now() - 30 * 60000;
      for (const [k, e] of Object.entries(d)) if (e && e.t > lim && e.v != null) keep[k] = e;
      cdb.doc(`couples/${code}/live/state`).set(keep).catch(() => {});
    }
    for (const [k, e] of Object.entries(d)) if (e && typeof e === 'object' && 't' in e) (byT[e.t] ||= {})[dec(k)] = e.v;
    for (const t of Object.keys(byT).sort((x, y) => x - y)) applyTimed(byT[t], +t);
    checkMine(d);
  }, (e) => console.warn(e));
  // En plus, on relit la copie régulièrement : sur certains téléphones, l'écoute de la base arrive en retard
  const poll = async () => {
    try {
      const snap = await cdb.doc(`couples/${code}/live/state`).get();
      if (snap?.exists) { const d = snap.data() || {}, byT = {}; for (const [k, e] of Object.entries(d)) if (e && typeof e === 'object' && 't' in e) (byT[e.t] ||= {})[dec(k)] = e.v; for (const t of Object.keys(byT).sort((x, y) => x - y)) applyTimed(byT[t], +t); checkMine(d); }
    } catch {}
    setTimeout(poll, liveFast ? 600 : 1000);
  };
  setTimeout(poll, 1500);
  if (!croom) return;
  croom.on('live', (m) => {
    if (!m.sameTab && m.data?.scr) return scrCbs.forEach((f) => f(m.data));
    if (m.sameTab || m.data?.c !== code || !m.data.l) return;
    const l = m.data.l, x = m.data.x;
    applyTimed(l, m.data.t || Date.now(), x && l[x] && typeof l[x] === 'object' ? x : null);
  });
  croom.on('sync', (m) => { if (!m.sameTab && m.data?.c === code && m.data.l) applyTimed(m.data.l, 0); });
  // Quelqu'un arrive : on lui envoie l'état en cours (sans les petites captures d'écran), en morceaux
  croom.onPeers((ch) => {
    if (!ch.joined.some((p) => !p.isMe)) return;
    const all = Object.entries(flat(liveTree)).filter(([k]) => !k.includes('/scr/'));
    let chunk = {};
    const send = () => { if (Object.keys(chunk).length) croom.emit('sync', { c: code, l: chunk }).catch(() => {}); chunk = {}; };
    for (const [k, v] of all) { chunk[k] = v; if (JSON.stringify(chunk).length > 3000) { delete chunk[k]; send(); chunk[k] = v; } }
    send();
  });
}

// ---------- L'écran du joueur, pour que l'autre regarde sa partie ----------
const scrChan = 'BroadcastChannel' in self ? new BroadcastChannel('couple-scr') : null;
const scrCbs = new Set();
scrChan && (scrChan.onmessage = (e) => scrCbs.forEach((f) => f(e.data)));
let scrDbAt = 0, scrDbBusy = false;
export function screenSend(code, role, f) {
  const msg = { c: code, scr: role, f, t: Date.now() };
  if (mode === 'demo') return scrChan?.postMessage(msg);
  if (mode !== 'claude') return;
  const js = JSON.stringify(msg);
  if (croom && js.length <= 3900) croom.emit('live', msg).catch(() => {});
  // copie dans la base, 2 fois par seconde au plus (arrive toujours, même sans le direct)
  if (!scrDbBusy && Date.now() - scrDbAt > 450) {
    scrDbAt = Date.now(); scrDbBusy = true;
    cdb.doc(`couples/${code}/screen/${role}`).set({ f: js.length < 200000 ? f : null, t: msg.t }).catch(() => {}).finally(() => (scrDbBusy = false));
  }
}
export function screenWatch(code, role, cb) {
  let lastT = 0;
  const take = (m) => { if (m && m.c === code && m.scr === role && m.t > lastT && m.f) { lastT = m.t; cb(m.f); } };
  scrCbs.add(take);
  let un = null;
  let iv = null;
  if (mode === 'claude') {
    const ref = cdb.doc(`couples/${code}/screen/${role}`);
    un = ref.onSnapshot((s) => s.exists && take({ c: code, scr: role, ...s.data() }), () => {});
    // l'écoute peut arriver en retard : on relit aussi l'écran 2 fois par seconde
    let busy = false;
    iv = setInterval(async () => { if (busy) return; busy = true; try { const s = await ref.get(); s?.exists && take({ c: code, scr: role, ...s.data() }); } catch {} busy = false; }, 500);
  }
  return () => { scrCbs.delete(take); un?.(); clearInterval(iv); };
}

// Qui je suis dans l'espace (code + rôle) : gardé avec le compte Claude, pour ne jamais retaper le code
let cuser = null;
export async function getMe() {
  if (mode !== 'claude') return null;
  try {
    cuser ||= await withTimeout(window.claude.use('user').catch(() => null), 6000);
    const id = cuser && (await cuser.id()); if (!id) return null;
    const snap = await cdb.doc(`data/users/${id}/profile`).get();
    return snap.exists && snap.data()?.me?.code ? snap.data().me : null;
  } catch { return null; }
}
export async function saveMe(m) {
  if (mode !== 'claude') return;
  try {
    cuser ||= await withTimeout(window.claude.use('user').catch(() => null), 6000);
    const id = cuser && (await cuser.id()); if (!id) return;
    await cdb.doc(`data/users/${id}/profile`).set({ me: m || null });
  } catch {}
}
