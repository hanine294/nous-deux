import * as store from './store.js';
import { petSVG, eggSVG, WARDROBE, SLOTS, itemSVG, normWear } from './pet.js';
import { himSVG, herSVG, HWEAR, HSLOTS } from './characters.js';
import { GAMES } from './games/index.js';
import { setWordsContext } from './games/words.js';
import { ACTIVITIES } from './games/activities.js';
import { SEEDS, PRODUCE_FOODS, produceSVG, plotNow, touchPlot, plotSVG, gardenDecor, gardenLevel, plotsFor, LEVELS } from './garden.js';
import { heartSVG, moodFace, coinSVG, FOODS, foodSVG, NAV } from './icons.js';
import { homeScene, roomScene, shopScene, bathScene, tubFront, TOOLS, patternBG, asURL } from './scenes.js';
import { svgImage, tagImage, stage, loop, onDrag, roundRect, startRecording, stopRecording, recFrame, replay } from './games/engine.js';
import { morpionWinner, morpionLine, morpionBot, MP_EMPTY, MP_N } from './games/turns.js';
import { LIVE_GAMES, GARDEN, gardenNow } from './coop/games.js';
import * as push from './host/push.js';
import * as rooms from './rooms.js';
// Prévenir l'autre par une vraie notification (version installée seulement)
const myName = () => couple?.members?.[me.role]?.name || 'Ton amour';
const pushOther = (title, body, tag) => { if (me && couple) push.pushTo(me.code, other(me.role), title, body, tag); };
const gameName = (id) => { const k = String(id).replace(/^(duel|open):/, ''); return k === 'garden' ? 'au potager' : `à « ${(LIVE_GAMES.find((g) => g.id === k) || GAMES.find((g) => g.id === k))?.name || 'un jeu'} »`; };
const sendInv = (game) => { store.liveSet(me.code, `invite/${me.role}`, { game, at: Date.now() }); if (game) pushOther('🎮 Invitation', `${myName()} t’invite ${gameName(game)} !`, 'inv'); };
setWordsContext(() => todayWords());
FOODS.push(...PRODUCE_FOODS, { id: 'homemeal', name: 'Repas maison', garden: true, food: 45, joy: 25, ok: true, draw: `<path d="M10 46 H90 Q86 84 50 86 Q14 84 10 46 Z" fill="#ff9fb5" stroke="#141014" stroke-width="4" stroke-linejoin="round"/><path d="M14 46 Q30 30 50 36 Q70 28 86 46 Z" fill="#e0a35a" stroke="#141014" stroke-width="3.5"/><circle cx="36" cy="40" r="5" fill="#ff8a3d"/><circle cx="58" cy="38" r="5" fill="#7bd36a"/><path d="M40 64 q10 8 20 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M38 20 q-4 -8 2 -14 M54 22 q-4 -8 2 -14" stroke="#9a8592" stroke-width="3" fill="none" stroke-linecap="round"/>` }); // les récoltes du potager vont dans le garde-manger

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// En mode essai, ?p=2 permet de jouer "l'autre téléphone" dans un 2e onglet.
let demoSide = '';
try { demoSide = new URLSearchParams(location.search).get('p') || sessionStorage.getItem('demoSide') || ''; } catch {}
const ME_KEY = 'me' + demoSide;
let me = JSON.parse(localStorage.getItem(ME_KEY) || 'null'); // {code, role:'a'|'b'}
let couple = null;
const other = (r) => (r === 'a' ? 'b' : 'a');
const today = (d = new Date()) => d.toLocaleDateString('sv-SE'); // AAAA-MM-JJ local

// ---------------- Animal : calcul de l'état ----------------
const RATES = { food: 4, joy: 3, clean: 2, energy: 5 }; // points perdus par heure
// Orange grandit avec son âge, en vrais jours (min = âge en jours pour atteindre l'étape)
const STAGES = [
  { name: 'Bébé chaton', min: 0 }, { name: 'Petit chat', min: 14 },
  { name: 'Ado', min: 45 }, { name: 'Grand chat', min: 120 },
];
const DAY = 864e5;
// âge « de croissance » : les jours depuis sa naissance, moins le retard pris avec la malbouffe
const petAge = (p) => (p.bornAt ? Math.max(0, (Date.now() - p.bornAt) / DAY - (p.lag || 0)) : 0);
function petNow(p) {
  const h = (Date.now() - (p.updatedAt || Date.now())) / 3.6e6;
  const s = {};
  for (const k in RATES) {
    const hk = p[k + 'At'] ? (Date.now() - p[k + 'At']) / 3.6e6 : h;
    s[k] = Math.max(0, Math.min(100, (p[k] ?? 80) - RATES[k] * hk));
  }
  const age = petAge(p);
  let i = 0; STAGES.forEach((st, j) => { if (age >= st.min) i = j; });
  const next = STAGES[i + 1];
  s.stageIndex = i; s.stage = STAGES[i].name; s.age = age;
  s.asleep = (p.sleepUntil || 0) > Date.now();
  if (s.asleep) s.energy = Math.max(s.energy, 60);
  s.xpPct = next ? ((age - STAGES[i].min) / (next.min - STAGES[i].min)) * 100 : 100;
  return s;
}
const yesterdayStr = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString('sv-SE'); };
// Orange tombe malade de temps en temps (environ 1 jour sur 4, plus souvent s'il est sale ou mal nourri), à partir de 11 h
let photoAskSeen = 0;
function photoAskPopup() {
  const q = couple.photo3?.[today()]; const o = other(me.role), f = favOfDay();
  if (!q || q.ask !== o || q.ok || q.no || !(f === me.role || f === 'both') || photoAskSeen === q.at || document.querySelector('.modal.p3') || (openId === 'room-album' && !$('#game').classList.contains('hidden'))) return;
  photoAskSeen = q.at;
  const m = document.createElement('div'); m.className = 'modal p3';
  m.innerHTML = `<div class="card center"><h3>📸 Photo à 3 ?</h3><p>${esc(nameOf(o))} voudrait faire une photo avec toi et ${esc(petName())}. Comme tu es son parent préféré aujourd’hui, c’est toi qui décides !</p><button class="big" data-y>Oui 💞</button><button class="secondary" data-n>Pas aujourd’hui</button></div>`;
  document.body.append(m);
  m.querySelector('[data-y]').onclick = () => { store.updateCouple(me.code, { photo3: { [today()]: { ok: true } } }); pushOther('📸 C’est oui !', `Tu peux faire la photo à 3 avec ${petName()} 💞`, 'photo3'); m.remove(); };
  m.querySelector('[data-n]').onclick = () => { store.updateCouple(me.code, { photo3: { [today()]: { no: true } } }); m.remove(); };
}
function maybeSick() {
  const p = couple?.pet; if (!p?.bornAt || p.sick || p.sickDay === today() || couple.test) return;
  if (new Date().getHours() < 11 || Date.now() - p.bornAt < 2 * 864e5) return;
  let h = 7; for (const ch of me.code + today()) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const s = petNow(p), chance = 0.22 + (s.clean < 30 ? 0.15 : 0) + (s.food < 25 ? 0.1 : 0);
  const k = (h % 1000) / 1000 < chance ? ['fever', 'thorn', 'sneeze'][h % 3] : null;
  store.updateCouple(me.code, { pet: { sickDay: today(), ...(k ? { sick: { k, at: Date.now() } } : {}) } });
  if (k) pushOther(`${petName()} est malade 🤒`, 'Il faut l’emmener chez le véto !', 'sick');
}
function petMood(s) {
  const avg = (s.food + s.joy + s.clean) / 3;
  return avg > 65 ? 'happy' : avg > 35 ? 'ok' : 'sad';
}
// Écrit seulement les besoins qui changent (avec leur heure) : rien d'autre n'est écrasé
function petSet(vals, xpGain = 0) {
  const now = Date.now(), pet = {};
  for (const [k, v] of Object.entries(vals)) { pet[k] = Math.max(0, Math.min(100, v)); pet[k + 'At'] = now; }
  if (xpGain) pet.xp = (couple.pet.xp || 0) + xpGain;
  return store.updateCouple(me.code, { pet });
}
// Orange parle de l'humeur de ses parents : « Maman est triste, Papa fais quelque chose ! »
const parentWord = (r) => couple?.members?.[r]?.look === 'him' ? 'Papa' : 'Maman';
function parentsTalk(day) {
  const m = { a: day.a?.m, b: day.b?.m }, A = parentWord('a'), B = parentWord('b');
  const bad = (x) => x === 3 || x === 4;
  if (bad(m.a) && bad(m.b)) return `${A} et ${B} ne vont pas bien… Faites-vous un gros câlin 🥺`;
  for (const [r, o] of [['a', 'b'], ['b', 'a']]) {
    const P = r === 'a' ? A : B, O = r === 'a' ? B : A, x = m[r];
    if (x === 3) return `${P} est triste… ${O}, fais quelque chose !`;
    if (x === 4) return `${P} est énervé${P === 'Maman' ? 'e' : ''}… ${O}, va lui faire un bisou !`;
  }
  for (const [r] of [['a'], ['b']]) {
    const P = r === 'a' ? A : B, O = r === 'a' ? B : A;
    if (m[r] === 2) return `${P} a l'air bof aujourd'hui… ${O}, un petit mot doux ?`;
  }
  if (m.a === 0 && m.b === 0) return `${A} et ${B} sont super heureux, moi aussi !`;
  return null;
}
// Ce qu'on voit d'Orange : taille, saleté, faim, et l'humeur de ses parents qui déteint sur lui
function petLook(p, s = petNow(p)) {
  const day = couple?.moods?.[today()] || {};
  const ms = ['a', 'b'].map((r) => day[r]?.m).filter((m) => m != null);
  const parentsSad = ms.some((m) => m >= 3);
  const parentsHappy = ms.length === 2 && ms.every((m) => m <= 1);
  let mood = petMood(s);
  if (parentsSad) mood = 'sad'; else if (parentsHappy && mood === 'ok') mood = 'happy';
  const grow = Math.min(1, (s.stageIndex + s.xpPct / 100) / 3.5);
  const dirt = Math.max(0, Math.min(1, (70 - s.clean) / 55));
  const hungry = s.food < 35;
  const asleep = !!s.asleep, floor = !asleep && s.energy <= 3, tired = !asleep && !floor && s.energy < 30;
  const sick = p.sick?.k || (p.band === today() ? 'band' : '');
  let say = parentsTalk(day);
  if (asleep) say = 'Zzz… 😴';
  else if (floor) say = "Je me suis endormi par terre… couchez-moi dans mon lit 🥱";
  else if (p.sick?.k) say = { fever: "J'ai chaud… je crois que j'ai de la fièvre 🤒 Emmenez-moi chez le véto !", thorn: "Aïe, ma patte ! J'ai une épine 🌵 Vite, chez le véto !", sneeze: 'Atchoum ! 🤧 Je suis enrhumé… on va chez le véto ?' }[p.sick.k];
  else if (tired) say = 'Je suis fatigué… 🥱 On va faire dodo ?';
  else if (p.dream === yesterdayStr() && new Date().getHours() < 12) say = "J'ai fait un beau rêve avec vous deux cette nuit 💕";
  if (asleep || floor || tired || p.sick?.k) {} else if (say) {} else if (hungry) say = "J'ai faim ! Mon ventre gargouille…";
  else if (dirt > 0.45) say = 'Je sens pas très bon… un bain ?';
  else if (parentsSad) say = ms.length === 2 && ms.every((m) => m >= 3) ? 'Vous êtes tristes tous les deux… moi aussi 🥺' : "L'un de vous ne va pas bien… je suis tout triste";
  else if (parentsHappy) say = 'Vous êtes de bonne humeur, moi aussi !';
  else say = { happy: 'Je suis trop content de vous avoir', ok: 'Ça va… mais un petit câlin ?', sad: 'Je me sens tout seul…' }[mood];
  if (p.sick?.k && mood === 'happy') mood = 'ok';
  return { stage: s.stageIndex, mood, outfit: p.outfit, scale: 0.55 + 0.45 * grow, dirt, hungry, hearts: parentsHappy && !hungry && dirt < 0.45 && !asleep && !p.sick?.k, say, asleep: asleep || floor, tired, sick, awake: !(asleep || floor) };
}


function showSetup() {
  $('#setup').classList.remove('hidden');
  const look = () => document.querySelector('input[name=look]:checked')?.value;
  const err = (t) => ($('#setup-error').textContent = t);
  $('#btn-create').onclick = async () => {
    const name = $('#setup-name').value.trim();
    if (!name) return err("Écris d'abord ton prénom.");
    if (!look()) return err('Choisis ton personnage.');
    const code = store.newCode();
    await store.createCouple(code, {
      createdAt: Date.now(),
      members: { a: { name, look: look() } },
      pet: { name: 'Orange', food: 80, joy: 80, clean: 80, xp: 0, outfit: 'none', updatedAt: Date.now(), warm: {}, bornAt: null },
      log: [],
      scores: { a: 0, b: 0 }, coins: { a: 30, b: 30 }, pantry: { kibble: 2 }, drawings: {}, moods: {}, duels: {},
    });
    save({ code, role: 'a' });
  };
  $('#btn-test').onclick = async () => {
    const name = $('#setup-name').value.trim() || 'Moi';
    const lk = look() || 'her';
    const code = store.newCode();
    await store.createCouple(code, {
      createdAt: Date.now(), test: true,
      members: { a: { name, look: lk }, b: { name: lk === 'her' ? 'Lui' : 'Elle', look: lk === 'her' ? 'him' : 'her' } },
      pet: { name: 'Orange', food: 80, joy: 80, clean: 80, xp: 0, outfit: 'none', updatedAt: Date.now(), warm: {}, bornAt: null },
      log: [], scores: { a: 0, b: 0 }, coins: { a: 60, b: 60 }, pantry: { kibble: 2 }, drawings: {}, moods: {}, duels: {},
    });
    save({ code, role: 'a' });
  };
  $('#btn-join').onclick = async () => {
    const name = $('#setup-name').value.trim();
    let code = $('#setup-code').value.trim().toUpperCase();
    if (MOVED[code] && (await store.moveCouple(code, MOVED[code]))) code = MOVED[code];
    if (!name) return err("Écris d'abord ton prénom.");
    if (!look()) return err('Choisis ton personnage.');
    const c = await store.getCouple(code);
    if (!c) return err("Ce code n'existe pas. Vérifie-le avec l'autre.");
    let role = 'b';
    if (c.members?.b && c.members.b.name.toLowerCase() !== name.toLowerCase()) {
      if (c.members.a.name.toLowerCase() === name.toLowerCase()) role = 'a';
      else return err('Cet espace a déjà deux personnes.');
    }
    if (role === 'b' && !c.members?.b) await store.updateCouple(code, { members: { b: { name, look: look() } } });
    save({ code, role });
  };
  function save(m) { me = m; localStorage.setItem(ME_KEY, JSON.stringify(m)); store.saveMe(m); $('#setup').classList.add('hidden'); start(); }
}

const MOVED = { S9K78W: 'YELLOW' };

function start() {
  $('#app').classList.remove('hidden');
  $$('nav button').forEach((b) => (b.onclick = () => showTab(b.dataset.tab)));
  $('#name-me').onclick = $('#hello').onclick = async () => {
    const n = await ask('Ton prénom ou surnom dans l\'app', couple.members[me.role].name);
    if (n && n.trim()) store.updateCouple(me.code, { members: { [me.role]: { name: n.trim().slice(0, 20) } } });
  };
  $('#btn-code').onclick = () => ask(`Code de votre espace : ${me.code}`, null, "L'autre doit l'entrer dans « Rejoindre » au premier lancement.");
  setupPet(); setupGestures(); setupShop(); setupMood(); setupDraw(); setupGames(); setupCoop(); setupChat(); setupTricksHome();
  store.subscribeCouple(me.code, (c) => { if (c) { couple = c; render(); } });
  setInterval(() => couple?.test && botTick(), 1500); // le faux copain du mode essai
  // « a l'app ouverte » : on ne signale sa présence que si l'app est vraiment à l'écran ; en la quittant on dit qu'on part (0)
  const ping = () => { if (!document.hidden) store.liveSet(me.code, `online/${me.role}`, Date.now()); };
  const bye = () => store.liveSet(me.code, `online/${me.role}`, 0);
  document.addEventListener('visibilitychange', () => (document.hidden ? bye() : ping()));
  addEventListener('pagehide', bye);
  ping(); setInterval(ping, 15000); setTimeout(renderOnline, 1500);
  setInterval(renderOnline, 5000);
  setInterval(() => couple && render(), 60_000); // l'animal évolue avec le temps
  setupPushCard();
}
// Version installée : carte pour activer les notifications (ou expliquer comment installer l'app)
function setupPushCard() {
  if (!push.hosted()) return;
  const box = document.createElement('div'); box.id = 'push-card'; box.className = 'card push-card';
  $('#home-mood')?.before(box);
  const draw = () => {
    if (!couple) return setTimeout(draw, 500);
    const st = push.pushState();
    if (st === 'granted' && localStorage.getItem('pushOn')) { box.remove(); return; }
    if (!push.standalone() && /iPhone|iPad/.test(navigator.userAgent)) { box.innerHTML = `<h3>🔔 Pour recevoir les notifications</h3><p class="small">Installe d’abord l’app sur ton écran d’accueil : dans Safari, touche <b>Partager</b> <span style="font-size:18px">⬆️</span> puis <b>« Sur l’écran d’accueil »</b>. Ouvre ensuite l’app depuis son icône.</p>`; return; }
    if (st === 'unsupported') { box.innerHTML = '<p class="small">Les notifications ne sont pas disponibles sur ce téléphone (il faut iOS 16.4 ou plus).</p>'; return; }
    if (st === 'denied') { box.innerHTML = '<p class="small">🔕 Les notifications sont bloquées. Va dans Réglages › Notifications › Nous deux pour les autoriser.</p>'; return; }
    box.innerHTML = `<h3>🔔 Activer les notifications</h3><p class="small">Pour savoir quand ${esc(nameOf(other(me.role)))} t’envoie un dessin, un bisou, un message, une invitation… et quand ${esc(petName())} a faim.</p><button class="big" id="push-on">Activer</button>`;
    box.querySelector('#push-on').onclick = async (e) => { e.target.disabled = true; e.target.textContent = '…'; try { await push.enablePush(me.code, me.role); toast('Notifications activées 🔔'); } catch (err) { toast(String(err?.message || err) === 'denied' ? 'Notifications refusées' : 'Impossible d’activer les notifications'); console.warn(err); } draw(); };
  };
  draw(); push.refreshPush(me.code, me.role);
}

function showTab(t) {
  curTab = t;
  $$('.tab').forEach((s) => s.classList.toggle('hidden', s.id !== 'tab-' + t));
  $$('nav button').forEach((b) => b.classList.toggle('active', b.dataset.tab === t));
  if (t === 'chat') chatOpened();
}

// ---------------- Affichage ----------------
function render() {
  const myName = couple.members[me.role]?.name || '?';
  const theirName = couple.members[other(me.role)]?.name;
  $('#hello').textContent = `Coucou ${myName}`;
  const coinHTML = `<i class="coin">${coinSVG()}</i><b>${coinsOf(me.role)}</b>`;
  $('#coins').innerHTML = coinHTML; $('#shop-coins').innerHTML = coinHTML;
  $('#btn-code').textContent = theirName ? `Code ${me.code}` : `Code : ${me.code}`;
  avatar('#av-me', couple.members[me.role], me.role);
  avatar('#av-them', couple.members[other(me.role)], other(me.role));
  notifyMood();
  $('#name-me').textContent = myName;
  $('#name-them').textContent = theirName || "En attente";
  $('#draw-for').textContent = theirName || "l'autre";
  renderGestures();
  checkAlerts();

  // "Widget" : dernier dessin de l'autre
  const d = couple.drawings?.[other(me.role)]?.img ? couple.drawings[other(me.role)] : null;
  $('#w-from').textContent = theirName || "l'autre";
  $('#w-img').classList.toggle('hidden', !d);
  $('#w-empty').classList.toggle('hidden', !!d);
  if (d) { $('#w-img').src = d.img; $('#w-time').textContent = 'Reçu ' + ago(d.at); } else $('#w-time').textContent = '';
  renderDrawReacts(d);

  // Animal
  const p = couple.pet;
  const born = !!p.bornAt;
  $$('.born-only').forEach((e) => e.classList.toggle('hidden', !born));
  $('#egg-box').classList.toggle('hidden', born);
  if (!born) { renderEgg(p, myName, theirName); renderLog(); return renderMoods(myName, theirName); }
  maybeShowBirth(); maybeSick(); photoAskPopup();
  const s = petNow(p), look = petLook(p, s);
  const svg = petSVG(look);
  for (const el of [$('#pet-mini'), $('#pet-big')]) if (el.dataset.svg !== svg) { el.dataset.svg = svg; el.innerHTML = svg; } // sans tout redessiner (un tour en cours continue)
  $('#pet-name').textContent = p.name + ' ✏️';
  $('#pet-stage').textContent = s.stage;
  $('#pet-say').textContent = look.say;
  const talk = parentsTalk(couple?.moods?.[today()] || {});
  $('#home-say').textContent = talk || ''; $('#home-say').classList.toggle('hidden', !talk);
  const nx = STAGES[s.stageIndex + 1];
  const dLeft = nx ? Math.max(1, Math.ceil(nx.min - s.age)) : 0;
  $('#pet-grow').textContent = nx ? `${Math.floor(s.age) + 1}e jour · Encore ${dLeft} jour${dLeft > 1 ? 's' : ''} avant de devenir « ${nx.name} »` : 'Orange est tout grand !';
  $('#pet-ruler').style.setProperty('--h', Math.round(look.scale * 100) + '%');
  $('#btn-bath').classList.toggle('pulse', look.dirt > 0.3);
  if (wardOpen) renderWardrobe();
  renderLove();
  if (bathOpen) bathRedraw?.();
  renderPantry();
  $('#bar-food').value = s.food; $('#bar-joy').value = s.joy; $('#bar-clean').value = s.clean; if ($('#bar-energy')) $('#bar-energy').value = s.energy; $('#bar-xp').value = s.xpPct;
  $('#outfit-preview').innerHTML = Object.values(normWear(p.outfit)).map((id) => `<i>${itemSVG(id)}</i>`).join('') || '<span class="muted small">Rien pour l\'instant</span>';

  // Scores
  $('#score-me').textContent = couple.scores?.[me.role] || 0;
  $('#score-them').textContent = couple.scores?.[other(me.role)] || 0;
  $('#score-names').textContent = `${myName} – ${theirName || "l'autre"}`;
  renderGames();
  renderCoopList();
  if (openId === 'garden') gardenRedraw?.();

  renderMoods(myName, theirName);
  renderLog();
}

// ---------------- Amour d'Orange pour chacun + parent préféré du jour ----------------
// L'amour d'Orange pour chaque parent : repart à 50 chaque matin.
// Il monte quand on s'occupe de lui, baisse avec la mauvaise nourriture, et baisse l'après-midi
// si ce parent ne l'a ni nourri ni fait jouer de la journée.
const careOf = (r) => couple?.care?.[today()]?.[r] || {};
function neglectOf(r) {
  const h = new Date().getHours() + new Date().getMinutes() / 60, c = careOf(r);
  if (h < 14) return 0;
  return Math.min(30, ((c.fed ? 0 : 1) + (c.played ? 0 : 1)) * 2 * (h - 14));
}
function loveOf(r) {
  const l = couple.love?.[r], base = l && l.day === today() ? l.v : 50;
  return Math.max(0, Math.min(100, base - neglectOf(r)));
}
function giveLove(r, n) {
  const d = today(), fav = couple.fav?.date === d ? couple.fav : { date: d, a: 0, b: 0 };
  const l = couple.love?.[r], base = l && l.day === d ? l.v : 50;
  store.updateCouple(me.code, { love: { [r]: { v: Math.max(0, Math.min(100, base + n)), day: d, at: Date.now() } }, fav: { date: d, a: fav.a || 0, b: fav.b || 0, [r]: Math.max(0, (fav[r] || 0) + n) } });
}
function markCare(k) { store.updateCouple(me.code, { care: { [today()]: { [me.role]: { [k]: true } } } }); }
function favOfDay() {
  const f = couple.fav; if (!f || f.date !== today() || (!f.a && !f.b)) return null;
  return f.a === f.b ? 'both' : f.a > f.b ? 'a' : 'b';
}
let lastFav;
function renderLove() {
  ['a', 'b'].forEach((r) => {
    const el = $(`#love-${r === me.role ? 'me' : 'them'}`); if (!el) return;
    const v = Math.round(loveOf(r));
    el.innerHTML = `<span class="lname">${esc(nameOf(r))}</span><div class="lbar"><i style="width:${v}%"></i></div><b>${v}</b>`;
  });
  const warn = ['a', 'b'].filter((r) => neglectOf(r) > 0).map((r) => { const c = careOf(r); return `${r === me.role ? 'Tu ne l’as' : esc(nameOf(r)) + ' ne l’a'} pas ${!c.fed && !c.played ? 'nourri ni fait jouer' : !c.fed ? 'nourri' : 'fait jouer'} aujourd’hui : son amour baisse…`; });
  $('#love-note').innerHTML = (warn.length ? warn.map((w) => `<span class="lwarn">${w}</span>`).join('') : '') + '<span class="muted small">Plus tu t’occupes de lui, plus son cœur se remplit pour toi. La mauvaise nourriture le fait baisser. Les jauges repartent à 50 chaque matin.</span>';
  const f = favOfDay(), box = $('#fav');
  if (!f) box.innerHTML = `<span class="muted small">Orange n'a pas encore choisi son parent préféré aujourd'hui. Occupez-vous de lui !</span>`;
  else if (f === 'both') box.innerHTML = `<div class="fav-faces">${faceOf('a')}${faceOf('b')}</div><p><b>Aujourd'hui, Orange vous aime autant tous les deux</b></p>`;
  else box.innerHTML = `<div class="fav-faces">${faceOf(f)}<i class="fav-crown">${heartSVG()}</i></div><p><b>${f === me.role ? "C'est toi" : esc(nameOf(f))}</b>, le parent préféré d'Orange aujourd'hui !</p>`;
  if (lastFav !== undefined && f && f !== lastFav && f !== 'both') toast(f === me.role ? "Orange t'a choisi(e) comme parent préféré du jour 💛" : `Orange a choisi ${nameOf(f)} comme parent préféré du jour !`);
  lastFav = f;
}

// ---------------- Naissance d'Orange ----------------
function renderEgg(p, myName, theirName) {
  const warm = p.warm || {};
  const n = (warm.a ? 1 : 0) + (warm.b ? 1 : 0);
  const egg = eggSVG(n);
  $('#pet-mini').innerHTML = egg; $('#pet-mini').dataset.svg = ''; $('#egg-art').innerHTML = egg;
  let txt;
  if (!theirName) txt = `Un œuf mystérieux est arrivé… Il faudra être deux pour le faire éclore. Envoie le code ${me.code} à l'autre !`;
  else if (warm[me.role]) txt = `Tu as réchauffé l'œuf 🔥 Il attend que ${theirName} le réchauffe aussi…`;
  else if (warm[other(me.role)]) txt = `${theirName} a déjà réchauffé l'œuf ! À ton tour 🔥`;
  else txt = 'Réchauffez l\'œuf tous les deux pour qu\'il éclose 🔥';
  $('#egg-text').textContent = txt;
  $('#btn-warm').classList.toggle('hidden', !theirName || !!warm[me.role]);
  // Les deux l'ont réchauffé : Orange naît
  if (warm.a && warm.b && !p.bornAt) {
    const now = Date.now();
    store.updateCouple(me.code, { pet: { bornAt: now, updatedAt: now, food: 80, joy: 80, clean: 80 } });
  }
}
function maybeShowBirth() {
  // l'animation « Orange est né » : seulement juste après l'éclosion (moins de 10 min), et une seule fois par personne
  const k = `birthSeen_${me.code}_${me.role}`, born = couple.pet?.bornAt || 0;
  if (localStorage.getItem(k) || couple.pet?.birthSeen?.[me.role] || Date.now() - born > 10 * 60000) { localStorage.setItem(k, '1'); return; }
  localStorage.setItem(k, '1');
  store.updateCouple(me.code, { pet: { birthSeen: { [me.role]: Date.now() } } });
  const box = $('#birth');
  box.querySelector('.b-egg').innerHTML = eggSVG(2);
  box.querySelector('.b-cat').innerHTML = petSVG({ stage: 0, mood: 'happy' });
  box.classList.remove('hidden');
  box.onclick = () => box.classList.add('hidden');
}

// ---------------- Journal partagé : ce que chacun fait à Orange ----------------
let lastToastAt = Date.now();
function addLog(what) {
  const log = [{ who: me.role, what, at: Date.now() }, ...(couple.log || [])].slice(0, 20);
  store.updateCouple(me.code, { log });
}
function renderLog() {
  const log = couple.log || [];
  $('#pet-log').innerHTML = log.length
    ? log.slice(0, 8).map((e) => `<div class="hist-day"><span>${esc(couple.members[e.who]?.name || "L'autre")} ${esc(e.what)}</span><span class="muted small">${ago(e.at)}</span></div>`).join('')
    : '<p class="muted">Rien pour l\'instant.</p>';
  // Petite bulle quand l'autre vient de faire quelque chose
  const fresh = log.find((e) => e.who !== me.role && e.at > lastToastAt);
  if (fresh) { toast(`${couple.members[fresh.who]?.name || "L'autre"} ${fresh.what}`); lastToastAt = fresh.at; }
}
function toast(t) {
  const el = $('#toast'); el.textContent = t; el.classList.add('show');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 3500);
}

// Humeur du jour d'une personne (sinon neutre) : change la bouche de son perso
const moodOf = (r) => couple?.moods?.[today()]?.[r]?.m;
// Un parent dessiné avec la tenue que l'AUTRE lui a choisie
const personSVG = (m, mood) => (!m ? '' : m.look === 'him' ? himSVG({ mood, wear: m.wear }) : herSVG({ mood, wear: m.wear }));
function avatar(sel, m, r) {
  const mood = moodOf(r), svg = !m ? '<div class="waiting">?</div>' : personSVG(m, mood);
  if ($(sel).dataset.svg !== svg) { $(sel).dataset.svg = svg; $(sel).innerHTML = svg; }
}
let lastTheirMoodAt = null;
function notifyMood() {
  const o = other(me.role), e = couple.moods?.[today()]?.[o];
  if (!e) return;
  if (lastTheirMoodAt === null) { lastTheirMoodAt = e.at; return; } // pas de bulle au démarrage
  if (e.at > lastTheirMoodAt) {
    lastTheirMoodAt = e.at;
    const txt = `${nameOf(o)} se sent ${MOODS[e.m][1].toLowerCase()}${e.note ? ` : « ${e.note} »` : ''}`;
    toast(txt);
    if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('Nous deux', { body: txt, icon: 'icon-192.png' });
  }
}
function ago(t) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "à l'instant"; if (m < 60) return `il y a ${m} min`;
  const h = Math.round(m / 60); return h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`;
}

// ---------------- Animal : actions ----------------
function setupPet() {
  $('[data-act=joy]').onclick = openActivities;
  $$('[data-act]:not([data-act=joy])').forEach((b) => (b.onclick = () => {
    const p = couple.pet, s = petNow(p), k = b.dataset.act;
    const gain = s[k] < 90 ? 5 : 1; // grandit surtout quand il en a vraiment besoin
    petSet({ [k]: s[k] + 25 }, gain);
    addLog({ food: 'a nourri Orange 🍖', joy: 'a joué avec Orange 🎾', clean: 'a lavé Orange 🧼' }[k]);
    giveLove(me.role, s[k] < 90 ? 3 : 1); if (k === 'food') markCare('fed');
  }));
  $('#pet-name').onclick = async () => {
    const n = await ask('Nouveau nom de votre animal', couple.pet.name);
    if (n && n.trim()) { store.updateCouple(me.code, { pet: { name: n.trim().slice(0, 20) } }); addLog(`a renommé l'animal « ${n.trim().slice(0, 20)} » ✏️`); }
  };
  $('#btn-wardrobe').onclick = openWardrobe;
  $('#btn-bath').onclick = openBath;
  $$('[data-room]').forEach((b) => (b.onclick = () => openRoom(b.dataset.room)));
  $$('[data-room] i').forEach((i) => (i.innerHTML = rooms.ROOM_ICONS[i.parentElement.dataset.room] || ''));
  $('#btn-warm').onclick = () => {
    store.updateCouple(me.code, { pet: { warm: { [me.role]: true } } });
    addLog("a réchauffé l'œuf 🔥");
  };
}

// ---------------- Garde-robe : on habille Orange ensemble ----------------
let wardOpen = false, wardSlot = 'head', wardTimer = null, wardWho = 'pet', hSlot = 'top';
function openWardrobe() {
  const root = showGame({ emoji: '', name: 'Garde-robe' }); wardOpen = true; openId = 'ward';
  const o = other(me.role);
  root.innerHTML = `<div class="ward"><div class="ward-who">${[['pet', petName()], ['them', `Habiller ${nameOf(o)}`], ['me', 'Mes habits']].map(([k, n]) => `<button data-who="${k}">${esc(n)}</button>`).join('')}</div>
    <div class="ward-top"><div id="ward-pet"></div><p id="ward-who" class="muted small"></p></div>
    <div class="ward-tabs" id="ward-tabs"></div>
    <div id="ward-grid" class="ward-grid"></div></div>`;
  root.querySelectorAll('[data-who]').forEach((b) => (b.onclick = () => { wardWho = b.dataset.who; renderWardrobe(); }));
  const here = () => store.liveSet(me.code, `ward/${me.role}`, Date.now());
  here(); wardTimer = setInterval(() => { here(); renderWardrobe(); }, 2500);
  renderWardrobe();
}
function renderParentWardrobe() {
  const o = other(me.role), who = wardWho === 'them' ? o : me.role, m = couple.members[who] || {}, w = m.wear || {}, her = m.look !== 'him';
  const s = petNow(couple.pet), slots = HSLOTS.filter((sl) => her || sl.id !== 'dress');
  if (!slots.find((x) => x.id === hSlot)) hSlot = 'top';
  $('#ward-pet').innerHTML = `<div class="ward-duo">${personSVG(m, moodOf(who))}${petSVG({ ...petLook(couple.pet, s), dirt: 0, hungry: false, scale: 0.8, awake: true })}</div>`;
  const mc = matchCount(who);
  $('#ward-who').innerHTML = (wardWho === 'them' ? `C'est toi qui choisis les habits de ${esc(nameOf(o))} 😏` : `Tes habits, c'est ${esc(nameOf(o))} qui les choisit 😉`) + (mc ? ` · <b>Assortis avec ${esc(petName())} : ${mc} ✨</b>` : '') + `<br><span class="muted">La garde-robe se remplit quand ${esc(petName())} grandit.</span>`;
  const key = wardWho + hSlot + (her ? 'h' : 'm');
  if ($('#ward-tabs').dataset.h !== key) {
    $('#ward-tabs').dataset.h = key;
    $('#ward-tabs').innerHTML = wardWho === 'them' ? slots.map((sl) => `<button data-hs="${sl.id}" class="${sl.id === hSlot ? 'active' : ''}">${sl.label}</button>`).join('') : '';
    $$('#ward-tabs [data-hs]').forEach((b) => (b.onclick = () => { hSlot = b.dataset.hs; renderWardrobe(); }));
  }
  if (wardWho === 'me') { $('#ward-grid').innerHTML = ''; return; }
  const cur = hSlot === 'dress' ? (w.dress === '' ? '' : w.dress || (w.top || w.bottom ? '' : 'jeandress')) : w[hSlot] || '';
  const items = HWEAR.filter((x) => x.slot === hSlot && (her || !x.her));
  const prev = (x) => { const tw = { ...w, [x.slot]: x.id }; if (x.slot === 'dress') { tw.top = null; tw.bottom = null; } if (x.slot === 'top' || x.slot === 'bottom') tw.dress = ''; return personSVG({ ...m, wear: tw }, 1); };
  const canNone = ['head', 'eyes', 'neck'].includes(hSlot) || (hSlot === 'dress' && her);
  const html = (canNone ? `<button class="witem ${!cur ? 'selected' : ''}" data-hw=""><i class="wnone">Rien</i><span>Enlever</span></button>` : '') +
    items.map((x) => { const locked = s.stageIndex < x.stage, mt = x.match && Object.values(normWear(couple.pet.outfit)).includes(x.match);
      return `<button class="witem ${cur === x.id ? 'selected' : ''} ${locked ? 'locked' : ''}" data-hw="${x.id}" ${locked ? 'disabled' : ''}><i class="wperson">${prev(x)}</i><span>${locked ? 'Quand il sera ' + STAGES[x.stage].name : esc(x.label)}${mt ? ' ✨' : ''}</span></button>`; }).join('');
  if ($('#ward-grid').dataset.h !== html) {
    $('#ward-grid').dataset.h = html; $('#ward-grid').innerHTML = html;
    $$('#ward-grid [data-hw]').forEach((b) => (b.onclick = () => {
      const id = b.dataset.hw, patch = { [hSlot]: id || (hSlot === 'dress' ? '' : null) };
      if (hSlot === 'dress' && id) { patch.top = null; patch.bottom = null; }
      if (hSlot === 'top' || hSlot === 'bottom') patch.dress = '';
      store.updateCouple(me.code, { members: { [o]: { wear: patch } } });
      const it = HWEAR.find((x) => x.id === id);
      if (it) { addLog(`a habillé ${nameOf(o)} : « ${it.label} » 👗`); pushOther('👗 Nouvelle tenue', `${myName()} t’a choisi « ${it.label} »`, 'wear'); if (it.match && Object.values(normWear(couple.pet.outfit)).includes(it.match)) toast(`Assorti avec ${petName()} ! ✨`); }
    }));
  }
}
function closeWardrobe() {
  clearInterval(wardTimer); wardOpen = false; store.liveSet(me.code, `ward/${me.role}`, 0); closeGame();
}
// combien d'habits assortis entre un parent et Orange
function matchCount(r) {
  const w = couple.members[r]?.wear || {}, ow = normWear(couple.pet.outfit), ids = new Set(Object.values(ow).filter(Boolean));
  return Object.values(w).filter((id) => id && HWEAR.find((x) => x.id === id && x.match && ids.has(x.match))).length;
}
function renderWardrobe() {
  if (!wardOpen || !$('#ward-grid')) return;
  $$('.ward-who button').forEach((b) => b.classList.toggle('active', b.dataset.who === wardWho));
  if (wardWho !== 'pet') return renderParentWardrobe();
  const tabs = SLOTS.map((sl) => `<button data-sl="${sl.id}" class="${sl.id === wardSlot ? 'active' : ''}">${sl.label}</button>`).join('');
  if ($('#ward-tabs').dataset.h !== 'pet' + wardSlot) { $('#ward-tabs').dataset.h = 'pet' + wardSlot; $('#ward-tabs').innerHTML = tabs; $$('#ward-tabs [data-sl]').forEach((b) => (b.onclick = () => { wardSlot = b.dataset.sl; renderWardrobe(); })); }
  const p = couple.pet, s = petNow(p), wear = normWear(p.outfit), o = other(me.role);
  $('#ward-pet').innerHTML = petSVG({ ...petLook(p, s), dirt: 0, hungry: false, scale: 1, awake: true });
  const together = couple.test || fresh('ward' + o, liveState.ward?.[o], 6000);
  $('#ward-who').textContent = together ? `${nameOf(o)} regarde la garde-robe avec toi 👀` : `Ce que tu choisis, ${nameOf(o)} le voit tout de suite.`;
  const items = WARDROBE.filter((w) => w.slot === wardSlot);
  $('#ward-grid').innerHTML = `<button class="witem ${!wear[wardSlot] ? 'selected' : ''}" data-w=""><i class="wnone">Rien</i><span>Enlever</span></button>` +
    items.map((w) => { const locked = s.stageIndex < w.stage;
      return `<button class="witem ${wear[wardSlot] === w.id ? 'selected' : ''} ${locked ? 'locked' : ''}" data-w="${w.id}" ${locked ? 'disabled' : ''}><i>${itemSVG(w.id)}</i><span>${locked ? 'Quand il sera ' + STAGES[w.stage].name : w.label}</span></button>`; }).join('');
  $$('#ward-grid [data-w]').forEach((b) => (b.onclick = () => {
    const id = b.dataset.w, cur = normWear(couple.pet.outfit);
    if ((cur[wardSlot] || '') === id) return;
    const next = { head: null, eyes: null, neck: null, body: null, ...cur, [wardSlot]: id || null };
    store.updateCouple(me.code, { pet: { outfit: next } });
    const it = WARDROBE.find((w) => w.id === id);
    addLog(it ? `a mis « ${it.label} » à Orange 👗` : `a enlevé un habit à Orange`);
    if (it) giveLove(me.role, 1);
  }));
}

// ---------------- Salle de bain : éponge, jet d'eau, serviette, à deux ----------------
let bathOpen = false, bathRedraw = null, bathTimers = [];
// La salle de bain à deux, en 5 étapes. Chaque étape est un petit jeu, et on peut s'aider (on voit la main de l'autre).
const BATH_STEPS = [
  { k: 'scrub', tool: 'sponge', name: 'Éponge', label: 'Frotte les taches de boue (le chewing-gum rose est tenace !)' },
  { k: 'fleas', tool: 'hand', name: 'Puces', label: 'Attrape les puces qui sautent ! Touche-les vite' },
  { k: 'rinse', tool: 'water', name: 'Jet d’eau', label: 'Rince toute la mousse au jet d’eau' },
  { k: 'dry', tool: 'towel', name: 'Serviette', label: 'Sèche Orange avec la serviette' },
  { k: 'brush', tool: 'brush', name: 'Brosse', label: 'Brosse-le DANS LE SENS DU POIL : de haut en bas !' },
];
const toolIcon = (t) => TOOLS[t] || `<b class="tool-emo">${t === 'hand' ? '🫳' : '🪮'}</b>`;
const hrand = (...a) => { let h = 2166136261; for (const v of a) { h ^= Math.floor(v * 1000) >>> 0; h = Math.imul(h, 16777619) >>> 0; } return (h % 10000) / 10000; };
function closeBath() {
  bathTimers.forEach(clearInterval); bathTimers = []; bathOpen = false; bathRedraw = null;
  store.liveSet(me.code, `bath/here/${me.role}`, 0); closeGame();
}
function openBath() {
  if (petNow(couple.pet).asleep) return toast(`Chut ! ${petName()} dort 😴`);
  const root = showGame({ emoji: '', name: 'Salle de bain' }); bathOpen = true; openId = 'bath';
  const o = other(me.role), B = () => liveState.bath || {};
  const present = (r) => fresh('bath' + r, B().here?.[r], 6000);
  const pname = couple.pet?.name || 'Orange';
  // Nouveau bain si personne n'est déjà dedans : on tire les taches au hasard
  if (!present(o) || !B().run || B().saved === B().run || !B().spots) {
    const s = petNow(couple.pet), dirt0 = Math.max(0.35, Math.min(1, (70 - s.clean) / 55)), n = 4 + Math.round(dirt0 * 4);
    const spots = Array.from({ length: n }, (_, i) => ({ x: +(0.28 + Math.random() * 0.44).toFixed(3), y: +(0.2 + Math.random() * 0.42).toFixed(3), k: i % 4 === 3 ? 'gum' : 'mud', hp: i % 4 === 3 ? 18 : 9 }));
    store.liveSet(me.code, 'bath', { run: Date.now(), seed: Math.floor(Math.random() * 1e6), dirt0, spots, fleaN: 4 + Math.round(dirt0 * 4), here: { [me.role]: Date.now() } });
  }
  const here = () => store.liveSet(me.code, `bath/here/${me.role}`, Date.now());
  here(); bathTimers.push(setInterval(here, 2000));
  root.innerHTML = `<div class="bath">
    <p class="bath-step" id="bath-step"></p>
    <div class="bath-prog"><i id="bath-bar"></i></div>
    <div class="tub" id="tub"><div id="bath-pet"></div><canvas id="bath-fx"></canvas><div class="tub-front"></div><div class="duck" id="duck">🦆</div>
      <div class="bath-esc hidden" id="bath-esc"></div>
      <div class="cursor other hidden" id="cur-o"><i></i><span>${esc(nameOf(o))}</span></div><div class="cursor mine hidden" id="cur-me"><i></i></div></div>
    <div class="tools">${BATH_STEPS.map((st, i) => `<div class="tool" data-t="${i}"><i>${toolIcon(st.tool)}</i><span>${st.name}</span></div>`).join('')}</div>
    <p class="muted small center" id="bath-who"></p></div>`;
  root.querySelector('.bath').style.backgroundImage = asURL(bathScene());
  root.querySelector('.tub-front').style.backgroundImage = asURL(tubFront());
  const tub = root.querySelector('#tub'), fx = root.querySelector('#bath-fx'), g = fx.getContext('2d'), petEl = root.querySelector('#bath-pet');
  const fit = () => { fx.width = tub.clientWidth; fx.height = tub.clientHeight; };
  fit();
  // --- l'état partagé ---
  const sumR = (k) => (B()[k]?.a || 0) + (B()[k]?.b || 0);
  const hitOf = (i) => (B().hit?.a?.[i] || 0) + (B().hit?.b?.[i] || 0);
  const spots = () => B().spots || [];
  const spotLeft = (i) => Math.max(0, spots()[i].hp - hitOf(i));
  const scrubPct = () => { const sp = spots(); if (!sp.length) return 100; const tot = sp.reduce((a, s) => a + s.hp, 0); return 100 * (1 - sp.reduce((a, s, i) => a + spotLeft(i), 0) / tot); };
  const caught = () => Object.keys(B().flea || {}).length;
  const fleaPct = () => 100 * Math.min(1, caught() / (B().fleaN || 1));
  const foamAll = () => { const out = []; for (const r of ['a', 'b']) for (const [n, f] of Object.entries(B().foam?.[r] || {})) if (Array.isArray(f)) out.push({ id: r + n, f }); return out; };
  const rinsedSet = () => new Set([...Object.keys(B().rinsed?.a || {}), ...Object.keys(B().rinsed?.b || {})]);
  const rinsePct = () => { const all = foamAll(); if (!all.length) return 100; const rs = rinsedSet(); const r = all.filter((x) => rs.has(x.id)).length / all.length; return r >= 0.85 ? 100 : (r / 0.85) * 100; };
  const pct = (i) => Math.min(100, [scrubPct, fleaPct, rinsePct, () => sumR('dry'), () => sumR('brush')][i]());
  const stepIndex = () => { for (let i = 0; i < 5; i++) if (pct(i) < 100) return i; return 5; };
  let stepSeenAt = {}, msg = '', msgT = 0;
  const stepTime = (i) => { if (!stepSeenAt[i]) stepSeenAt[i] = performance.now(); return (performance.now() - stepSeenAt[i]) / 1000; };
  // les puces : même chemin chez les deux (calculé à partir de la graine), elles sautent toutes les 0,8 s
  const fleaPos = (i, t) => { const s = B().seed || 1, j = Math.floor(t / 0.8 + i * 0.37), f = t / 0.8 + i * 0.37 - j;
    const a = [0.25 + hrand(s, i, j) * 0.5, 0.14 + hrand(s, i, j, 7) * 0.46], b = [0.25 + hrand(s, i, j + 1) * 0.5, 0.14 + hrand(s, i, j + 1, 7) * 0.46];
    const e = Math.min(1, f * 4); return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e - Math.sin(e * Math.PI) * 0.08]; };
  let parts = [], lastPetKey = '';
  const say = (t) => { msg = t; msgT = 1.6; };
  bathRedraw = () => {
    if (!bathOpen) return;
    const b = B(), i = stepIndex();
    const left = 1 - scrubPct() / 100;
    const look = { ...petLook(couple.pet), dirt: (b.dirt0 ?? 0.6) * left * 0.8, hungry: false, outfit: {}, awake: true, hearts: i === 5, mood: i === 5 ? 'happy' : escOn() ? 'sad' : 'ok', wet: i >= 2 && i < 4, scale: 1 };
    const key = JSON.stringify([Math.round(look.dirt * 10), look.wet, look.hearts, look.mood, couple.pet.outfit]);
    if (key !== lastPetKey) { lastPetKey = key; petEl.innerHTML = petSVG(look); }
    root.querySelector('#bath-step').textContent = i < 5 ? `${i + 1}/5 · ${BATH_STEPS[i].label.replace('Orange', pname)}` : `Tout propre ! ${pname} sent bon 💕`;
    root.querySelector('#bath-bar').style.width = (i < 5 ? pct(i) : 100) + '%';
    root.querySelectorAll('.tool').forEach((t) => { t.classList.toggle('active', +t.dataset.t === i); t.classList.toggle('done', +t.dataset.t < i); });
    root.querySelector('#bath-who').textContent = couple.test || present(o) ? `${nameOf(o)} est dans la salle de bain avec toi` : `Tu peux le laver seul(e), ou attendre ${nameOf(o)}.`;
    const c = b.cur?.[o], co = root.querySelector('#cur-o');
    if (c && fresh('bathc', c.at, 2500)) { co.classList.remove('hidden'); co.style.left = c.x * 100 + '%'; co.style.top = c.y * 100 + '%'; co.querySelector('i').innerHTML = toolIcon(BATH_STEPS[Math.min(4, c.i)].tool); if (c.i === 2) spray(c.x * fx.width, c.y * fx.height); }
    else co.classList.add('hidden');
    // Orange veut s'échapper !
    const ee = root.querySelector('#bath-esc');
    ee.classList.toggle('hidden', !escOn()); petEl.classList.toggle('wiggle', escOn());
    if (escOn()) ee.textContent = `😾 ${pname} veut s’échapper ! Touche-le vite pour le calmer !`;
    // Fini : on enregistre une seule fois
    if (i === 5 && b.saved !== b.run && (me.role === 'a' || !present('a') || couple.test)) {
      store.liveSet(me.code, 'bath/saved', b.run);
      const s = petNow(couple.pet), splash = Object.values(b.calm || {}).filter((x) => x?.fail).length, calmed = Object.values(b.calm || {}).filter((x) => x && !x.fail).length;
      petSet({ clean: 100, joy: s.joy + Math.max(4, 14 + calmed * 3 - splash * 3) }, 6);
      addLog(`a donné le bain à ${pname} 🛁${splash ? ` (${splash} splash 💦)` : ''}`);
      ['a', 'b'].forEach((r) => { const part = Object.values(b.hit?.[r] || {}).reduce((x, y) => x + y, 0) + Object.values(b.flea || {}).filter((x) => x === r).length * 6 + Object.keys(b.rinsed?.[r] || {}).length + (b.dry?.[r] || 0) / 4 + (b.brush?.[r] || 0) / 4; if (part > 0) giveLove(r, Math.max(2, Math.min(9, Math.round(part / 12)))); });
    }
  };
  // évasion : celui qui « tient » le bain lance l'évènement de temps en temps
  const escOn = () => { const e = B().esc; return !!e && !(B().calm?.[e.n]) && fresh('besc' + e.n, e.at, 6000); };
  const isHost = () => me.role === 'a' || !present('a') || couple.test;
  let nextEsc = performance.now() + 9000 + Math.random() * 6000;
  bathTimers.push(setInterval(() => {
    const i = stepIndex(), e = B().esc;
    if (!isHost() || i >= 4) return;
    if (e && !B().calm?.[e.n]) { if (fresh('bescH' + e.n, e.at, 3200)) return; store.liveSet(me.code, `bath/calm/${e.n}`, { fail: 1 }); say('Splash ! 💦 Tout le monde est trempé'); return; }
    if (performance.now() > nextEsc) { nextEsc = performance.now() + 11000 + Math.random() * 8000; const n = (e?.n || 0) + 1; store.liveSet(me.code, 'bath/esc', { n, at: Date.now() }); }
  }, 250));
  const spray = (x, y) => { for (let k = 0; k < 4; k++) parts.push({ x: x + (Math.random() - 0.5) * 30, y: fx.height * 0.02, tx: x + (Math.random() - 0.5) * 40, ty: y + (Math.random() - 0.5) * 30, t: 0 }); };
  // dessin : taches, puces, mousse, gouttes
  bathTimers.push(setInterval(() => {
    const i = stepIndex(), W = fx.width, H = fx.height;
    g.clearRect(0, 0, W, H);
    if (i === 0) spots().forEach((s, k) => { const l = spotLeft(k) / s.hp; if (l <= 0) return; g.globalAlpha = 0.25 + l * 0.75; g.beginPath(); g.ellipse(s.x * W, s.y * H, 14 + l * 10, 10 + l * 7, s.x * 3, 0, 7); g.fillStyle = s.k === 'gum' ? '#ff7ab8' : '#7a5230'; g.fill(); g.lineWidth = 2; g.strokeStyle = s.k === 'gum' ? '#c2407e' : '#4a2f18'; g.stroke(); g.globalAlpha = 1; });
    if (i <= 2) {
      const rs = rinsedSet();
      foamAll().forEach(({ id, f: [x, y, r] }) => { if (rs.has(id) || (i === 2 && pct(2) >= 100)) return; g.beginPath(); g.arc(x * W, y * H, r, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#b9e4f5'; g.lineWidth = 2; g.stroke(); });
    }
    if (i === 1) { const t = stepTime(1); for (let k = 0; k < (B().fleaN || 0); k++) { if (B().flea?.[k]) continue; const [x, y] = fleaPos(k, t); g.fillStyle = '#141014'; g.beginPath(); g.ellipse(x * W, y * H, 6, 4.5, 0, 0, 7); g.fill(); g.strokeStyle = '#141014'; g.lineWidth = 1.5; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x * W, y * H); g.lineTo(x * W + d * 9, y * H + 6); g.stroke(); } } }
    if (i === 3 || i === 4) { const w = 1 - pct(3) / 100; if (i === 3) for (let k = 0; k < 10 * w; k++) { const x = 0.3 + hrand(k, 3) * 0.4, y = 0.2 + hrand(k, 5) * 0.55; g.beginPath(); g.ellipse(x * W, y * H, 3, 5, 0, 0, 7); g.fillStyle = '#6aa9ffaa'; g.fill(); } }
    parts = parts.filter((q) => (q.t += 0.12) < 1);
    parts.forEach((q) => { const x = q.x + (q.tx - q.x) * q.t, y = q.y + (q.ty - q.y) * q.t; g.beginPath(); g.ellipse(x, y, 3, 6, 0, 0, 7); g.fillStyle = '#6aa9ff'; g.fill(); });
    if (msgT > 0) { msgT -= 0.04; g.font = '900 20px ui-rounded, system-ui'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#141014'; g.strokeText(msg, W / 2, 28); g.fillStyle = '#fff'; g.fillText(msg, W / 2, 28); }
  }, 40));
  bathTimers.push(setInterval(() => bathRedraw?.(), 250));
  // --- mes gestes ---
  const hitMine = { ...(B().hit?.[me.role] || {}) }, mine = { dry: B().dry?.[me.role] || 0, brush: B().brush?.[me.role] || 0 };
  let foamN = Object.keys(B().foam?.[me.role] || {}).length, last = null, lastSend = 0, grr = 0;
  const cm = root.querySelector('#cur-me');
  const send = (force) => {
    if (!force && Date.now() - lastSend < 150) return; lastSend = Date.now();
    const i = stepIndex();
    if (i === 0) store.liveSet(me.code, `bath/hit/${me.role}`, Object.fromEntries(Object.entries(hitMine).map(([k, v]) => [k, Math.round(v * 10) / 10])));
    if (i === 3) store.liveSet(me.code, `bath/dry/${me.role}`, Math.round(mine.dry));
    if (i === 4) store.liveSet(me.code, `bath/brush/${me.role}`, Math.max(0, Math.round(mine.brush)));
  };
  const act = (x, y, from) => {
    const i = stepIndex(); if (i === 5) return;
    const W = fx.width, H = fx.height, rx = x / W, ry = y / H;
    cm.classList.remove('hidden'); cm.style.left = rx * 100 + '%'; cm.style.top = ry * 100 + '%'; cm.querySelector('i').innerHTML = toolIcon(BATH_STEPS[i].tool);
    const d = from ? Math.hypot(x - from[0], y - from[1]) : 0, dy = from ? y - from[1] : 0;
    const onPet = rx > 0.15 && rx < 0.85 && ry > 0.05 && ry < 0.88;
    if (escOn() && !from && onPet) { const e = B().esc; store.liveSet(me.code, `bath/calm/${e.n}`, { by: me.role }); say(`Chuuut… ${pname} se calme 💕`); return; }
    if (i === 0 && from && onPet) {
      spots().forEach((s, k) => { if (spotLeft(k) > 0 && Math.hypot(rx - s.x, ry - s.y) < 0.1) hitMine[k] = (hitMine[k] || 0) + d / 22; });
      if (d > 10 && foamN < 40 && Math.random() < 0.5) store.liveSet(me.code, `bath/foam/${me.role}/${foamN++}`, [+rx.toFixed(3), +ry.toFixed(3), 9 + Math.round(Math.random() * 10)]);
    }
    if (i === 1 && !from) { const t = stepTime(1); for (let k = 0; k < (B().fleaN || 0); k++) { if (B().flea?.[k]) continue; const [fx0, fy0] = fleaPos(k, t); if (Math.hypot(rx - fx0, ry - fy0) < 0.08) { store.liveSet(me.code, `bath/flea/${k}`, me.role); say('Attrapée ! 🫳'); break; } } }
    if (i === 2) { spray(x, y); const rs = rinsedSet(); foamAll().forEach(({ id, f: [fx0, fy0] }) => { if (!rs.has(id) && Math.hypot(rx - fx0, ry - fy0) < 0.09) store.liveSet(me.code, `bath/rinsed/${me.role}/${id}`, 1); }); }
    if (i === 3 && onPet) mine.dry += d / 28;
    if (i === 4 && from && onPet) { if (dy > 2) mine.brush += dy / 10; else if (dy < -6) { mine.brush -= -dy / 20; if (performance.now() - grr > 1200) { grr = performance.now(); say('Grrr ! Dans le sens du poil 😾'); } } }
    send();
    if (Date.now() - (act.c || 0) > 150) { act.c = Date.now(); store.liveSet(me.code, `bath/cur/${me.role}`, { x: +rx.toFixed(3), y: +ry.toFixed(3), i, at: Date.now() }); }
  };
  const pos = (e) => { const r = fx.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  fx.__dbg = { fleaPos, stepTime, stepIndex, spots, spotLeft, foamAll, rinsedSet, escOn, pct }; // pour les tests
  fx.style.touchAction = 'none';
  fx.addEventListener('pointerdown', (e) => { fx.setPointerCapture(e.pointerId); last = pos(e); act(...last); });
  fx.addEventListener('pointermove', (e) => { if (!last) return; const p = pos(e); act(p[0], p[1], last); last = p; });
  const up = () => { if (last) send(true); last = null; cm.classList.add('hidden'); };
  fx.addEventListener('pointerup', up); fx.addEventListener('pointercancel', up);
  root.querySelector('#duck').onclick = (e) => { e.currentTarget.classList.remove('quack'); void e.currentTarget.offsetWidth; e.currentTarget.classList.add('quack'); say(`Coin coin ! ${pname} rigole 😹`); };
  // Mode essai : l'autre aide aussi
  if (couple.test) {
    let t = 0;
    bathTimers.push(setInterval(() => {
      const i = stepIndex(); if (i === 5) return;
      t += 0.35; const x = 0.5 + 0.22 * Math.sin(t * 1.3), y = 0.45 + 0.2 * Math.sin(t * 2.1);
      store.liveSet(me.code, 'bath/cur/b', { x, y, i, at: Date.now() });
      if (i === 0) { const k = spots().findIndex((s, j) => spotLeft(j) > 0); if (k >= 0) store.liveSet(me.code, `bath/hit/b/${k}`, (B().hit?.b?.[k] || 0) + 1); }
      if (i === 1 && Math.random() < 0.25) { const k = [...Array(B().fleaN || 0).keys()].find((j) => !B().flea?.[j]); if (k != null) store.liveSet(me.code, `bath/flea/${k}`, 'b'); }
      if (i === 2) { const rs = rinsedSet(); const f = foamAll().find((z) => !rs.has(z.id)); if (f) store.liveSet(me.code, `bath/rinsed/b/${f.id}`, 1); }
      if (i === 3) store.liveSet(me.code, 'bath/dry/b', (B().dry?.b || 0) + 2);
      if (i === 4) store.liveSet(me.code, 'bath/brush/b', (B().brush?.b || 0) + 2);
      const e = B().esc; if (e && !B().calm?.[e.n] && Math.random() < 0.15) store.liveSet(me.code, `bath/calm/${e.n}`, { by: 'b' });
    }, 350));
  }
  bathRedraw();
}

// « Encore là ? » : on compare avec l'heure LOCALE où la valeur a changé, pas avec l'heure de l'autre téléphone
const seenAt = new Map();
function fresh(key, v, ms) {
  if (!v) return false;
  const s = seenAt.get(key);
  if (!s || s.v !== v) seenAt.set(key, { v, at: Date.now() });
  return Date.now() - seenAt.get(key).at < ms;
}
// Présence « app ouverte » : la valeur lue à l'ouverture peut être vieille de plusieurs heures ;
// elle ne compte que si on la voit CHANGER pendant qu'on regarde (l'autre renvoie un signe toutes les 15 s).
const onlineBase = new Map(), appStart = Date.now();
function isOnline(r) {
  if (couple?.test) return true;
  const v = liveState.online?.[r];
  if (!onlineBase.has(r) || Date.now() - appStart < 6000) onlineBase.set(r, v || 0); // le temps de lire la base à l'ouverture
  if (!v) return false;
  if (v === onlineBase.get(r)) return false; // jamais vu bouger depuis l'ouverture
  return fresh('online' + r, v, 35000);
}
// ---------------- Alertes (et vraies notifications quand l'app sera installée) ----------------
function notify(txt) {
  toast(txt);
  try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('Nous deux', { body: txt, icon: 'icon-192.png' }); } catch {}
}
const once = (k, everyMs) => { const key = `al_${me.code}_${me.role}_${k}`, t = +(localStorage.getItem(key) || 0); if (Date.now() - t < everyMs) return false; localStorage.setItem(key, Date.now()); return true; };
let alertsReady = false;
function checkAlerts() {
  const o = other(me.role), them = nameOf(o);
  // Dessin reçu
  const d = couple.drawings?.[o], dk = `drawSeen_${me.code}_${me.role}`;
  if (d?.at && d.at > +(localStorage.getItem(dk) || 0)) { localStorage.setItem(dk, d.at); if (alertsReady) notify(`${them} t'a envoyé un dessin 🎨`); }
  const rr = couple.drawReact?.[me.role], rk = `reactSeen_${me.code}_${me.role}`;
  if (rr?.when && rr.at === couple.drawings?.[me.role]?.at && rr.when > +(localStorage.getItem(rk) || 0)) { localStorage.setItem(rk, rr.when); if (alertsReady) notify(`${them} a réagi à ton dessin ${rr.e || '💬'}${rr.t ? ` : « ${rr.t} »` : ''}`); }
  if (!alertsReady) { alertsReady = true; setTimeout(checkAlerts, 4000); return; }
  // Orange a besoin de vous (au plus une fois toutes les 3 h pour chaque besoin)
  if (couple.pet?.bornAt) {
    const s = petNow(couple.pet), look = petLook(couple.pet, s);
    if (look.hungry && once('hungry', 3 * 3.6e6)) notify(`${couple.pet.name} a faim ! Va lui donner à manger 🍖`);
    else if (look.dirt > 0.45 && once('dirty', 3 * 3.6e6)) notify(`${couple.pet.name} est tout sale, un petit bain ? 🛁`);
  }
  // Rappel : une fois par jour, le soir, si tu n'as pas encore dit comment tu te sens
  if (new Date().getHours() >= 18 && !couple.moods?.[today()]?.[me.role] && once('mood-' + today(), 864e5)) notify('Comment tu te sens aujourd’hui ? Va dans Émotions 💛');
  if (new Date().getHours() >= 12 && missedYesterday() && once('moodY-' + today(), 864e5)) notify('Tu as oublié ton humeur d’hier 💭 Tu as jusqu’à ce soir minuit pour la dire dans Émotions.');
}

// ---------------- Bisous et petits coups ----------------
const LIPS = '<svg viewBox="0 0 60 40"><path d="M4 20 Q14 4 24 10 Q30 6 36 10 Q46 4 56 20 Q44 36 30 36 Q16 36 4 20 Z" fill="#ff4d6d" stroke="#141014" stroke-width="3.5" stroke-linejoin="round"/><path d="M8 20 Q30 26 52 20" fill="none" stroke="#141014" stroke-width="3" stroke-linecap="round"/><path d="M16 14 q4 -3 8 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/></svg>';
const PILLOW = '<svg viewBox="0 0 70 50"><path d="M6 8 Q35 0 64 8 Q70 25 64 42 Q35 50 6 42 Q0 25 6 8 Z" fill="#b9a4ff" stroke="#141014" stroke-width="3.5" stroke-linejoin="round"/><path d="M6 8 l-4 -4 M64 8 l4 -4 M6 42 l-4 4 M64 42 l4 4" stroke="#141014" stroke-width="3.5" stroke-linecap="round"/><path d="M22 24 q13 8 26 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/></svg>';
const POW = '<svg viewBox="0 0 120 90"><polygon points="60,2 72,26 100,10 90,36 118,44 90,54 104,82 72,66 60,88 50,64 18,80 30,52 2,44 30,34 18,8 48,24" fill="#ffd54d" stroke="#141014" stroke-width="4" stroke-linejoin="round"/><text x="60" y="54" text-anchor="middle" font-family="system-ui" font-weight="900" font-size="24" fill="#ff4d4d" stroke="#141014" stroke-width="1.5">PAF !</text></svg>';
let lastPokeSeen = null;
function setupGestures() {
  $('#ico-kiss').innerHTML = LIPS; $('#ico-bonk').innerHTML = PILLOW;
  const send = (type) => {
    if (!couple.members[other(me.role)]) return toast("Il faut d'abord que l'autre rejoigne l'app 💞");
    const n = couple.pokeCount?.[me.role]?.[type] || 0, d = today(), nd = pokeDay(d, me.role, type);
    // compteur du jour (repart à zéro chaque jour) + total de toujours
    couple.pokeDays = { ...(couple.pokeDays || {}), [d]: { ...(couple.pokeDays?.[d] || {}), [me.role]: { ...(couple.pokeDays?.[d]?.[me.role] || {}), [type]: nd + 1 } } };
    store.updateCouple(me.code, { pokes: { [me.role]: { type, at: Date.now() } }, pokeCount: { [me.role]: { [type]: n + 1 } }, pokeDays: { [d]: { [me.role]: { [type]: nd + 1 } } } });
    renderGestures();
    sentFx(type);
    pushOther(type === 'kiss' ? '💋 Un bisou !' : '🛋️ Pof ! Un coup de coussin', type === 'kiss' ? `${myName()} t’envoie un bisou` : `${myName()} t’a donné un petit coup de coussin`, type);
    if (couple.test) setTimeout(() => {
      const t = Math.random() < 0.7 ? 'kiss' : 'bonk', m = couple.pokeCount?.b?.[t] || 0;
      store.updateCouple(me.code, { pokes: { b: { type: t, at: Date.now() } }, pokeCount: { b: { [t]: m + 1 } }, pokeDays: { [today()]: { b: { [t]: pokeDay(today(), 'b', t) + 1 } } } });
    }, 2500);
  };
  $('#btn-kiss').onclick = () => send('kiss');
  $('#btn-bonk').onclick = () => send('bonk');
  $('#g-week').onclick = () => showWeek(0);
}
const pokeDay = (d, r, t) => couple.pokeDays?.[d]?.[r]?.[t] || 0;
// les 7 jours (lundi → dimanche) d'une semaine : 0 = cette semaine, -1 = la semaine dernière
function weekDays(offset) {
  const d = new Date(); d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return x; });
}
function weekChart(days, type) {
  const o = other(me.role), roles = [me.role, o], col = { [me.role]: '#ff4f8b', [o]: '#3d8bff' };
  const vals = days.map((d) => roles.map((r) => pokeDay(today(d), r, type)));
  const max = Math.max(3, ...vals.flat()), W = 300, H = 150, bw = 15, gap = W / 7;
  const bars = vals.map((v, i) => v.map((n, k) => { const h = (n / max) * (H - 40), x = i * gap + gap / 2 - bw + k * bw, y = H - 22 - h;
    return `<rect x="${x}" y="${y}" width="${bw - 2}" height="${Math.max(h, 1.5)}" rx="4" fill="${col[roles[k]]}" stroke="#141014" stroke-width="2"/>${n ? `<text x="${x + (bw - 2) / 2}" y="${y - 4}" font-size="10" font-weight="800" text-anchor="middle">${n}</text>` : ''}`; }).join('')).join('');
  const labels = days.map((d, i) => `<text x="${i * gap + gap / 2}" y="${H - 6}" font-size="11" font-weight="700" text-anchor="middle" fill="${today(d) === today() ? '#e0245e' : '#3b2a35'}">${['L', 'M', 'M', 'J', 'V', 'S', 'D'][i]}</text>`).join('');
  return `<svg viewBox="0 0 ${W} ${H}" class="wk-svg"><line x1="0" y1="${H - 21}" x2="${W}" y2="${H - 21}" stroke="#141014" stroke-width="2"/>${bars}${labels}</svg>`;
}
function showWeek(offset) {
  document.querySelector('.modal.week')?.remove();
  const days = weekDays(offset), o = other(me.role), them = esc(nameOf(o)), mine = esc(nameOf(me.role));
  const tot = (r, t) => days.reduce((n, d) => n + pokeDay(today(d), r, t), 0);
  const fmt = (d) => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
  const k1 = tot(me.role, 'kiss'), k2 = tot(o, 'kiss'), b1 = tot(me.role, 'bonk'), b2 = tot(o, 'bonk');
  const verdict = k1 + k2 === 0 && b1 + b2 === 0 ? 'Aucun geste cette semaine… il est temps de s’y mettre 😘'
    : k1 > k2 ? `Tu as fait le plus de bisous cette semaine 💋` : k2 > k1 ? `${them} a fait le plus de bisous cette semaine 💋` : 'Autant de bisous l’un que l’autre, parfait 💞';
  const m = document.createElement('div'); m.className = 'modal week';
  m.innerHTML = `<div class="card"><h3>📊 ${offset ? 'La semaine dernière' : 'Notre semaine'}</h3><p class="muted small">du ${fmt(days[0])} au ${fmt(days[6])}</p>
    <div class="wk-legend"><span style="--c:#ff4f8b">${mine}</span><span style="--c:#3d8bff">${them}</span></div>
    <h4>💋 Bisous <small>(${mine} ${k1} · ${them} ${k2})</small></h4>${weekChart(days, 'kiss')}
    <h4>🛋️ Petits coups <small>(${mine} ${b1} · ${them} ${b2})</small></h4>${weekChart(days, 'bonk')}
    <p class="wk-verdict">${verdict}</p>
    <div class="row"><button class="secondary" data-prev>${offset ? 'Cette semaine' : 'Semaine dernière'}</button><button class="big" data-x>Fermer</button></div></div>`;
  m.querySelector('[data-x]').onclick = () => m.remove();
  m.querySelector('[data-prev]').onclick = () => showWeek(offset ? 0 : -1);
  document.body.appendChild(m);
}
// Le bilan de la semaine : s'affiche tout seul une fois, à la première ouverture de la nouvelle semaine
function maybeWeekRecap() {
  const last = weekDays(-1), key = `weekRecap_${me.code}_${me.role}_${today(last[0])}`;
  if (localStorage.getItem(key)) return;
  const any = last.some((d) => ['a', 'b'].some((r) => pokeDay(today(d), r, 'kiss') + pokeDay(today(d), r, 'bonk')));
  if (!any) return;
  localStorage.setItem(key, '1');
  showWeek(-1);
}
function sentFx(type) {
  const b = $(type === 'kiss' ? '#btn-kiss' : '#btn-bonk');
  const f = document.createElement('i'); f.className = 'sent-fx'; f.innerHTML = type === 'kiss' ? LIPS : PILLOW;
  b.appendChild(f); setTimeout(() => f.remove(), 900);
  toast(type === 'kiss' ? `Bisou envoyé à ${nameOf(other(me.role))} 💋` : `Petit coup envoyé à ${nameOf(other(me.role))} !`);
}
function renderGestures() {
  const o = other(me.role), them = nameOf(o);
  $('#g-them').textContent = them;
  const d = today(), tk = pokeDay(d, o, 'kiss'), tb = pokeDay(d, o, 'bonk'), mk = pokeDay(d, me.role, 'kiss'), mb = pokeDay(d, me.role, 'bonk');
  $('#g-count').textContent = `Aujourd'hui : ${them} t'a fait ${tk} bisou${tk > 1 ? 's' : ''} et ${tb} petit${tb > 1 ? 's' : ''} coup${tb > 1 ? 's' : ''} · toi ${mk} bisou${mk > 1 ? 's' : ''} et ${mb} coup${mb > 1 ? 's' : ''}`;
  if (!renderGestures.recap) { renderGestures.recap = true; setTimeout(maybeWeekRecap, 2500); }
  const pk = couple.pokes?.[o];
  const k = `pokeSeen_${me.code}_${me.role}`;
  if (lastPokeSeen === null) lastPokeSeen = +(localStorage.getItem(k) || 0);
  if (pk && pk.at > lastPokeSeen) { lastPokeSeen = pk.at; localStorage.setItem(k, pk.at); showPoke(pk.type, o); }
}
function showPoke(type, from) {
  document.querySelector('.poke')?.remove();
  const d = document.createElement('div'); d.className = 'poke ' + type;
  const them = esc(nameOf(from));
  const fly = type === 'kiss'
    ? Array.from({ length: 9 }, (_, i) => `<i class="flyk" style="left:${10 + i * 10}%;animation-delay:${(i % 5) * 0.15}s">${i % 3 ? LIPS : heartSVG()}</i>`).join('')
    : `<i class="pillow">${PILLOW}</i><i class="pow">${POW}</i>`;
  d.innerHTML = `<div class="poke-av">${faceOf(from)}</div>${fly}
    <div class="poke-card"><h3>${type === 'kiss' ? `${them} t'envoie un bisou !` : `${them} t'a donné un petit coup de coussin !`}</h3>
    <div class="row"><button class="secondary" data-x>Fermer</button><button class="big" data-back>${type === 'kiss' ? 'Lui rendre un bisou' : 'Se venger'}</button></div></div>`;
  document.body.appendChild(d);
  if (type === 'bonk') { document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 600); }
  if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('Nous deux', { body: d.querySelector('h3').textContent, icon: 'icon-192.png' });
  d.querySelector('[data-x]').onclick = () => d.remove();
  d.querySelector('[data-back]').onclick = () => { d.remove(); $(type === 'kiss' ? '#btn-kiss' : '#btn-bonk').click(); };
}

// ---------------- Jouer avec Orange : la balle rebondit, on déplace Orange pour l'attraper ----------------
async function openPlayBall() {
  const root = showGame({ emoji: '', name: 'Jouer avec Orange' }); openId = 'play';
  root.style.backgroundImage = asURL(roomScene()); root.style.backgroundSize = 'cover'; root.style.backgroundPosition = 'center bottom';
  const { cv, g, W, H } = stage(root);
  const p = couple.pet, look = { ...petLook(p), hungry: false, scale: 1, awake: true };
  const imgN = svgImage(petSVG({ ...look, mood: 'ok' })), imgH = svgImage(petSVG({ ...look, mood: 'happy' }));
  const floor = H - 40, size = 120;
  let x = W / 2, ball = null, catches = 0, misses = 0, t = 30, happy = 0, msg = '', jump = 0;
  const throwBall = () => {
    const fromLeft = Math.random() < 0.5, sp = 1 + catches * 0.08;
    ball = { x: fromLeft ? -20 : W + 20, y: H * (0.2 + Math.random() * 0.3), vx: (fromLeft ? 1 : -1) * (120 + Math.random() * 140) * sp, vy: -120 * Math.random(), bounces: 0 };
  };
  const draw = () => {
    g.clearRect(0, 0, W, H);
    const s = size * (1 + jump * 0.05), y = floor - s - jump * 60;
    const im = happy > 0 ? imgH : imgN;
    if (im.complete && im.naturalWidth) g.drawImage(im, x - s / 2, y, s, s);
    if (ball) {
      g.save(); g.translate(ball.x, ball.y); g.rotate(ball.x / 20);
      g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fillStyle = '#ff5c8a'; g.fill(); g.lineWidth = 3.5; g.strokeStyle = '#141014'; g.stroke();
      g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(0, 10, 18, 0); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.restore();
    }
    roundRect(g, 10, 10, 150, 34, 12, '#fff', '#141014');
    g.fillStyle = '#141014'; g.font = '800 16px system-ui'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(`Attrapées : ${catches}`, 22, 27);
    roundRect(g, W - 120, 10, 110, 34, 12, '#fff', '#141014'); g.fillStyle = '#ff4d6d';
    g.fillText(`${'♥'.repeat(3 - misses)}${'♡'.repeat(misses)}  ${Math.ceil(t)} s`, W - 108, 27);
    if (msg) { g.textAlign = 'center'; g.font = '900 26px system-ui'; g.fillStyle = '#fff'; g.strokeStyle = '#141014'; g.lineWidth = 5; g.strokeText(msg, W / 2, H * 0.3); g.fillText(msg, W / 2, H * 0.3); }
  };
  const hint = 'Glisse ton doigt pour déplacer Orange';
  msg = hint;
  onDrag(cv, { down: (px) => (x = px), move: (px) => (x = Math.max(size / 2, Math.min(W - size / 2, px))) });
  throwBall();
  await new Promise((done) => loop((dt) => {
    if (openId !== 'play') { done(); return false; }
    t -= dt; happy -= dt; jump = Math.max(0, jump - dt * 3);
    if (t < 27 && msg === hint) msg = '';
    if (ball) {
      ball.vy += 520 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.x < 18 && ball.vx < 0) ball.vx *= -1; if (ball.x > W - 18 && ball.vx > 0) ball.vx *= -1;
      if (ball.y > floor - 18) {
        ball.y = floor - 18; ball.vy *= -0.75; ball.bounces++;
        if (ball.bounces >= 2) { misses++; msg = 'Raté !'; setTimeout(() => msg === 'Raté !' && (msg = ''), 700); ball = null; setTimeout(throwBall, 700); }
      }
      // Orange attrape la balle si elle touche sa tête
      if (ball && Math.hypot(ball.x - x, ball.y - (floor - size * 0.6)) < size * 0.5) {
        catches++; happy = 0.8; jump = 1; msg = ['Bravo !', 'Miaou !', 'Super !', 'Trop fort !'][catches % 4];
        setTimeout(() => msg && msg !== 'Raté !' && (msg = ''), 600); ball = null; setTimeout(throwBall, 500);
      }
    }
    draw();
    if (t <= 0 || misses >= 3) { done(); return false; }
  }));
  if (openId !== 'play') return;
  const s = petNow(couple.pet);
  if (catches > 0) {
    // Il s'est bien amusé… et il s'est sali en courant partout
    petSet({ joy: s.joy + Math.min(40, 8 + catches * 4), clean: s.clean - Math.min(45, 20 + catches * 3) }, Math.min(8, 2 + catches));
    addLog(`a joué à la balle avec Orange (${catches} attrapée${catches > 1 ? 's' : ''}) 🎾`);
    const w = takeWish('ball');
    giveLove(me.role, Math.min(6, 1 + Math.floor(catches / 2)) * (w ? 2 : 1)); markCare('played');
  }
  g.fillStyle = '#ffffffc0'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#141014'; g.textAlign = 'center'; g.font = '900 28px system-ui'; g.fillText(`${catches} balle${catches > 1 ? 's' : ''} attrapée${catches > 1 ? 's' : ''} !`, W / 2, H / 2 - 10);
  g.font = '700 16px system-ui'; g.fillText(catches ? 'Orange est tout content' : 'Orange voudrait rejouer…', W / 2, H / 2 + 22);
  await new Promise((r) => setTimeout(r, 1800));
  if (openId === 'play') { root.style.backgroundImage = ''; closeGame(); }
}

// ---------------- Activités avec Orange (en plus de la balle) ----------------
// Chaque jour, Orange a une envie : la faire = amour ×2 (une fois par parent et par jour)
function wishOfDay() {
  let h = 0; for (const c of today() + (me?.code || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return ACTIVITIES[h % ACTIVITIES.length];
}
function takeWish(id) {
  if (wishOfDay().id !== id || couple.wish?.[today()]?.[me.role]) return false;
  store.updateCouple(me.code, { wish: { [today()]: { [me.role]: Date.now() } } });
  toast(`⭐ C’était l’envie du jour d’${petName()} : amour ×2 !`);
  return true;
}
const petName = () => couple?.pet?.name || 'Orange';
// ---------------- Les pièces d'Orange (rooms.js) ----------------
let roomClose = null;
const ROOM_NAMES = { bed: '🌙 La chambre', vet: '🩺 Chez le véto', kitchen: '🍲 La cuisine d’Orange', play: '🧸 La salle de jeux', park: '🌳 Le parc', album: '📸 L’album photo' };
function roomX() {
  return {
    get me() { return me; }, get couple() { return couple; }, get live() { return liveState; }, store, fresh, petSVG, petLook, petNow, petSet, addLog, giveLove, toast, nameOf, other, petName, coins: coinsOf, ask, svgImage, markCare, pushOther, faceOf, personSVG, favOfDay,
    close: () => closeRoom(),
  };
}
function openRoom(id) {
  const fn = { bed: rooms.openBedroom, vet: rooms.openVet, kitchen: rooms.openKitchen, play: rooms.openPlayroom, park: rooms.openPark, album: rooms.openAlbum }[id];
  if (!fn) return;
  store.setLiveFast(true);
  const [emoji, ...rest] = ROOM_NAMES[id].split(' ');
  const root = showGame({ id: 'room-' + id, emoji, name: rest.join(' ') });
  const h = fn(roomX(), root);
  roomClose = () => { try { h?.close?.(); } catch (e) { console.warn(e); } };
}
function closeRoom() { const f = roomClose; roomClose = null; f?.(); closeGame(); }
function openActivities() {
  if (petNow(couple.pet).asleep) return toast(`Chut ! ${petName()} dort 😴`);
  const w = wishOfDay(), done = couple.wish?.[today()]?.[me.role];
  const m = document.createElement('div'); m.className = 'modal acts';
  m.innerHTML = `<div class="card"><h3>Jouer avec ${esc(petName())}</h3>
    <p class="act-wish">💭 Aujourd’hui, ${esc(petName())} a envie de : <b>${w.emoji} ${w.name}</b>${done ? ' ✅' : ' (amour ×2)'}</p>
    <div class="act-list">${ACTIVITIES.map((a) => `<button class="act" data-a="${a.id}"><span class="ae">${a.emoji}</span><span><b>${a.name}${a.id === w.id && !done ? ' ⭐' : ''}</b><small>${a.desc}</small></span></button>`).join('')}</div>
    <div class="row"><button class="secondary" data-x>Fermer</button></div></div>`;
  m.querySelector('[data-x]').onclick = () => m.remove();
  m.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => { m.remove(); const a = ACTIVITIES.find((x) => x.id === b.dataset.a); a.id === 'ball' ? openPlayBall() : openActivity(a); }));
  document.body.appendChild(m);
}
async function openActivity(a) {
  const root = showGame({ emoji: a.emoji, name: `${a.name} avec ${petName()}` }, false); const id = 'act:' + a.id; openId = id;
  root.style.backgroundImage = asURL(roomScene()); root.style.backgroundSize = 'cover'; root.style.backgroundPosition = 'center bottom';
  const look = { ...petLook(couple.pet), hungry: false, scale: 1, awake: true }, cache = {};
  const img = (mood) => (cache[mood] ||= svgImage(petSVG({ ...look, mood })));
  ['ok', 'happy', 'sad'].forEach(img);
  const r = await a.play({ root, img, alive: () => openId === id }).catch((e) => { console.warn(e); return null; });
  if (openId !== id) return;
  if (r) {
    const s = petNow(couple.pet), w = takeWish(a.id);
    petSet({ joy: s.joy + Math.min(45, a.joy(r.score, r)), clean: s.clean + a.clean(r.score, r) }, 2);
    giveLove(me.role, Math.min(8, a.love(r.score, r)) * (w ? 2 : 1)); markCare('played');
    if (r.learned) {
      const before = { ...(couple.tricks || {}) }, after = { ...before };
      for (const [k, n] of Object.entries(r.learned)) after[k] = (after[k] || 0) + n;
      store.updateCouple(me.code, { tricks: after });
      const neu = Object.keys(TRICKS).filter((k) => (before[k] || 0) < TRICK_NEED && after[k] >= TRICK_NEED);
      if (neu.length) setTimeout(() => ask(`${petName()} a appris ${neu.length > 1 ? 'de nouveaux tours' : 'un nouveau tour'} ! 🎓`, null, `${neu.map((k) => `« ${TRICKS[k][0]} » (${TRICKS[k][2]} sur ${petName()})`).join(', ')}. Essaie sur l'écran d'accueil ou dans sa chambre : ${nameOf(other(me.role))} le verra aussi !`), 400);
    }
    addLog(r.text + (w ? ' ⭐' : ''));
  }
  root.style.backgroundImage = ''; closeGame();
}

// ---------------- Duels ----------------
const nameOf = (r) => couple.members[r]?.name || "l'autre";
let openId = null;
function renderOnline() {
  if (!me || !couple) return;
  const o = other(me.role), t = liveState.online?.[o], on = isOnline(o);
  $('#inv-them').textContent = nameOf(o);
  $('#inv-online').innerHTML = on ? `<span class="dot-on"></span> ${esc(nameOf(o))} a l'app ouverte : il/elle recevra ton invitation tout de suite.` : `<span class="dot-off"></span> ${esc(nameOf(o))} n'a pas l'app ouverte. L'invitation l'attendra 2 minutes.`;
}
function setupGames() {
  $('#game-list').innerHTML = GAMES.map((gm) => `<div class="card gitem" data-g="${gm.id}"><div class="ge">${gm.emoji}</div>
    <div class="gt"><b>${gm.name}</b><span>${gm.desc}</span><div class="gs"></div></div><button>Jouer</button></div>`).join('');
  $$('#game-list [data-g]').forEach((el) => (el.querySelector('button').onclick = () => openGame(GAMES.find((g) => g.id === el.dataset.g))));
  // La case « Inviter » : on choisit un jeu, l'autre reçoit l'invitation tout de suite
  const invList = [...GAMES, ...LIVE_GAMES, GARDEN];
  let invPick = invList[0].id;
  $('#inv-games').innerHTML = invList.map((g) => `<button data-iv="${g.id}">${g.emoji}<span>${g.name}</span></button>`).join('');
  const markPick = () => $$('#inv-games [data-iv]').forEach((b) => b.classList.toggle('selected', b.dataset.iv === invPick));
  $$('#inv-games [data-iv]').forEach((b) => (b.onclick = () => { invPick = b.dataset.iv; markPick(); }));
  markPick();
  $('#inv-send').onclick = () => {
    const gm = invList.find((g) => g.id === invPick);
    if (gm.id === 'garden') { sendInv('garden'); if (openId !== 'garden') { if (openId) closeGame(); openGarden(); } }
    else if (gm.type === 'score') openLiveDuel(gm, false, true);
    else if (GAMES.includes(gm)) { sendInv('open:' + gm.id); openGame(gm); }
    else openCoop(gm, true);
    toast(`Invitation envoyée à ${nameOf(other(me.role))} 💌`);
  };
  $('#game-close').onclick = () => (roomClose ? closeRoom() : coopOpen ? closeCoop() : liveDuel ? closeLiveDuel() : bathOpen ? closeBath() : wardOpen ? closeWardrobe() : closeGame());
}
function duel(id) { return couple.duels?.[id] || {}; }
const lvOf = (id) => Math.min(40, couple.levels?.[id] || 1); // niveau du duel : monte après chaque partie terminée
const lvPlay = (id) => (['race', 'stack'].includes(id) ? lvOf(id) : Math.min(10, lvOf(id))); // les autres duels sont réglés jusqu'au niveau 10
const lvUp = (id) => ({ levels: { [id]: Math.min(40, lvOf(id) + 1) } });
function fmt(gm, v) { return `${v} ${gm.unit || ''}`.trim(); }
function gameStatus(gm) {
  const d = duel(gm.id), mine = d[me.role], theirs = d[other(me.role)], them = nameOf(other(me.role));
  let st;
  if (gm.type === 'morpion') st = !d.board || d.board === MP_EMPTY ? 'Nouvelle partie' : d.turn === me.role ? 'À toi de jouer !' : `Au tour de ${them}`;
  else if (gm.type === 'score') st = `Niveau ${lvOf(gm.id)} · ` + (mine?.score != null ? `Ton score : ${fmt(gm, mine.score)} · en attente de ${them}` : theirs?.score != null ? `${them} a joué, à toi !` : 'Nouveau duel');
  else st = !mine?.item ? (theirs?.item ? `${them} t'a préparé un défi ! Prépare le tien` : 'Prépare ton défi') : theirs?.item && mine.score == null ? 'À toi de deviner !' : !theirs?.item ? `En attente du défi de ${them}` : `En attente que ${them} devine`;
  const l = d.last;
  if (l) st += ` · Dernier : ${l.winner === 'tie' ? 'égalité' : l.winner === me.role ? 'gagné 🏆' : 'perdu'}`;
  return st;
}
function renderGames() {
  if (!$('#game-list').children.length) return;
  GAMES.forEach((gm) => ($(`#game-list [data-g=${gm.id}] .gs`).textContent = gameStatus(gm)));
  if (openId === 'morpion') renderMorpion();
}
function myImages() { return imagesOf(me.role); }
const imgCache = {};
function imagesOf(r) {
  const look = couple.members[r]?.look;
  const s = petNow(couple.pet);
  const meSvg = personSVG(couple.members[r], moodOf(r));
  const petSvg = petSVG({ stage: Math.max(1, s.stageIndex), mood: 'happy', outfit: couple.pet.outfit });
  const get = (k, svg) => (imgCache[r + k]?.svg === svg ? imgCache[r + k].img : (imgCache[r + k] = { svg, img: tagImage(svgImage(svg), k) }).img);
  return { me: get('me', meSvg), pet: get('pet', petSvg) };
}
// Les règles de chaque jeu, montrées dans une petite case au début
const RULES = {
  basket: ['À deux : vous jouez EN MÊME TEMPS sur le même terrain. Le ballon bleu, c’est celui de l’autre : vos ballons peuvent se cogner ! Un vrai match en 3 quart-temps de 25 s. Glisse vers le panier pour tirer : la direction et la vitesse du geste comptent.', 'Q1 Échauffement : tu changes de place à chaque tir (de loin = 3 points), attention au vent.', 'Q2 Orange défend : il saute pour contrer ton tir ! Tire quand il est loin du chemin du ballon.', 'Q3 Double panier : un 2e panier doré vaut double. Touche le ⏱️ en l’air avec le ballon : +4 s.', 'Bonus : swish +1, 3 paniers d’affilée = en feu (+1), ballon doré ×2, panier au buzzer +3.'],
  race: ['Vous roulez en même temps sur la même route.', 'Touche à gauche ou à droite de l’écran pour changer de voie.', 'Évite les voitures et les cônes : un choc te ralentit fort.', 'Flèches vertes = turbo, bidon N2O = nitro (très vite et rien ne t’arrête), huile = dérapage.', 'Le premier à passer la ligne d’arrivée (1 500 m) gagne.'],
  runner: ['Touche la DROITE de l’écran pour sauter (2 fois pour un double saut).', 'Touche la GAUCHE pour glisser sous les oiseaux (en l’air : pour redescendre vite).', 'Évite caisses, piques et trous. Tu as 3 vies.', 'Ramasse les pièces (+5) et l’étoile pour être invincible.', 'Le monde change en route : les toits (trous et plateformes), le souterrain (plafond bas, stalactites, lave, chauves-souris), puis la mer (touche pour nager, méduses et requins). +50 à chaque nouveau monde !', 'Chacun son tour : l’autre regarde ta partie en direct.'],
  penalty: ['L’un tire, l’autre est gardien, en même temps. Puis on échange : 5 tirs chacun, et mort subite en cas d’égalité.', 'Tireur : 1) touche la cage là où tu vises, 2) arrête la jauge de puissance. Vert = tir parfait, dur à arrêter. Rouge = trop fort, ça part au-dessus !', 'Gardien : touche l’endroit où tu plonges. La hauteur compte : en bas, tu n’arrêtes pas une lucarne.', 'Vous avez 5 secondes, et personne ne voit le choix de l’autre avant le tir.'],
  darts: ['3 manches de 3 fléchettes.', 'Le viseur tremble : garde le doigt appuyé pour le calmer, relâche pour lancer.', 'Attention : si tu appuies trop longtemps, il se remet à trembler !', 'Anneau rouge/vert du bord = double, anneau du milieu = triple, centre = 25 ou 50.', 'Manche 2 : il y a du vent. Manche 3 : la cible bouge. Touche un ballon jaune : +30.'],
  whack: ['30 secondes : tape les cœurs qui sortent des nuages.', 'Enchaîne sans rater pour monter le combo (x2, x3…).', 'Le cœur doré se tape 3 fois (+5). Orange : +5. L’horloge : +3 secondes.', 'Cœur brisé et bombe : tu perds des points et ton combo.', 'Remplis la barre de combo : « Fièvre d’amour », que des cœurs et points doublés !'],
  stack: ['Tape pour poser l’étage qui bouge sur le gâteau. Ce qui dépasse tombe.', 'Pose PARFAITE (pile au-dessus) = plus de points et l’étage regagne un peu de largeur. Enchaîne les poses parfaites !', 'Tous les 5 étages : étage-cadeau avec bougie, +5 points.', 'Plus haut, l’étage tremble et change de vitesse. Si tu rates complètement, c’est fini.'],
  balloon: ['Orange monte dans sa montgolfière.', 'Glisse ton doigt à gauche ou à droite pour la guider.', 'Évite les nuages d’orage et les oiseaux. Attention au vent qui pousse ! 3 vies.', 'Attrape les cœurs (+10), les poissons (+20) et le bouclier.'],
  memory: ['Retourne 2 cartes : si c’est la même image, c’est une paire ! Au début de chaque étage, toutes les cartes se montrent un instant : mémorise.', 'Paires d’affilée = combo jusqu’à ×5. ⭐ = +8 s et paire suivante ×2. 🔦 = tout s’allume. 😼 = Orange farceur échange des cartes tant que sa paire n’est pas trouvée.', '3 étages de plus en plus grands en 2 min 30. Rater une carte dont tu avais déjà vu la paire = -3.'],
  morpion: ['Morpion géant : un plateau de 7 × 7.', 'Tu joues ❌ ou ⭕, chacun à son tour, quand il veut.', 'Aligne 4 signes (ligne, colonne ou diagonale) pour gagner (+15 pièces). Bloque l’autre avant qu’il aligne les siens !'],
  crossword: ['Chacun son tour, en direct : vous voyez le même plateau. Chacun a 7 lettres (les tiennes sont en bas, l’autre ne les voit pas).', 'Touche une de tes lettres puis une case pour la poser. Touche une lettre posée pour la reprendre. Toutes les lettres d’un coup doivent être sur la même ligne ou colonne.', 'Le premier mot passe par l’étoile ⭐. Ensuite, chaque mot doit toucher une lettre déjà posée. Seuls les vrais mots français comptent (sans accents).', 'Cases bonus : LD = lettre ×2, LT = lettre ×3, MD = mot ×2, MT = mot ×3. Poser tes 7 lettres d’un coup = +50 ! Tu peux aussi échanger tes lettres ou passer.'],
  spell: ['En même temps, chacun sur sa grille : vous recevez exactement les mêmes lettres, dans le même ordre.', 'Touche les lettres dans l’ordre pour écrire un mot (3 lettres minimum, n’importe où dans la grille), puis Valider : elles disparaissent.', 'Plus le mot est long, plus il rapporte (6 lettres et plus = bonus 🔥). Les lettres rares (K, W, X, Y, Z…) valent beaucoup.', 'Les lettres tombent de plus en plus vite : si ta grille déborde, ta partie s’arrête ! 2 min 30, le plus gros score gagne.'],
  foot: ['Chacun son tour, en direct : vous voyez tous les deux exactement le même terrain.', 'Pose le doigt sur un de tes 3 pions roses, tire en arrière (comme un lance-pierre) et lâche. Plus tu tires loin, plus ça part fort.', 'Tape le ballon dans le but de l’autre, en haut. Les pions rebondissent sur les bords et entre eux : sers-toi des rebonds !', 'Après un but, celui qui l’a encaissé engage. Premier à 3 buts !'],
  archery: ['Chacun son tour, en direct : tu vois l’autre viser et sa flèche arriver.', 'Pose ton doigt et glisse pour placer le viseur, puis relâche pour tirer.', 'Regarde le drapeau : le vent pousse la flèche, vise un peu à côté pour compenser ! Et ne garde pas le doigt trop longtemps : le souffle baisse et le viseur tremble.', '3 volées de 3 flèches, la cible s’éloigne à chaque volée (30, 50 puis 70 m). En cas d’égalité, une flèche chacun : la plus proche du centre gagne.'],
  four: ['Chacun son tour, touche une colonne pour y faire tomber ton jeton rose.', 'Le premier qui aligne 4 jetons (en ligne, en colonne ou en diagonale) gagne.', 'Pense à bloquer l’autre quand il en a déjà 3 !'],
  hide: ['Chacun son tour : l’un se cache, l’autre cherche. 3 manches chacun.', 'Pour te cacher : choisis une pièce en haut, touche une cachette (armoire, canapé, rideau…) puis « Je me cache ». Pendant ce temps l’autre ferme les yeux.', 'Pour chercher : change de pièce avec les boutons du haut et touche les meubles pour fouiller. Chaque geste prend un peu de temps ! Le 🐾 Flair d’Orange te dit si c’est tout près, à côté ou loin.', 'Celui qui est caché voit l’autre chercher en direct (👀) et peut changer de cachette UNE fois… mais ça fait du bruit !', 'Trouvé : le chercheur gagne 10 points + le temps qui reste. Pas trouvé : +25 pour celui qui est caché. À chaque manche la maison grandit !'],
  golf: ['Chacun son tour sur le même parcours : ta balle est rose, celle de l’autre est bleue.', 'Pose ton doigt, tire-le en arrière comme un lance-pierre (plus tu tires, plus c’est fort) et lâche.', 'Attention aux moulins qui tournent, au sable qui freine et à la mare (+1 coup) ! Les champignons font rebondir.', '6 trous de plus en plus durs. Au bout de 8 coups la balle est ramassée. Celui qui a le MOINS de coups gagne.'],
  hockey: ['Un face à face EN DIRECT : chacun voit son but en bas de son écran et celui de l’autre en haut.', 'Glisse ton doigt pour bouger ton poussoir rose et renvoyer le palet vers le but de l’autre.', 'Des étoiles ⭐ apparaissent dans ta moitié : touche-les avec le palet pour avoir un poussoir géant, ou un palet doré qui fait compter ton prochain but double !', 'Le premier à 7 buts gagne. Celui qui encaisse un but fait l’engagement.'],
  treats: ['Chacun a SA grille de friandises et vous jouez EN MÊME TEMPS : pas d’attente, pas de décalage.', 'Fais glisser une friandise vers sa voisine pour en aligner 3 pareilles (ou plus).', '4 alignées = friandise rayée (vide une ligne), en L ou en T = emballée (explose autour), 5 = pelote arc-en-ciel (enlève toute une couleur). Deux spéciales échangées = croix géante !', 'La commande d’Orange en haut se remplit avec ce que vous récoltez TOUS LES DEUX. Cassez aussi la glace 🧊 sous les friandises.', 'Un gros combo envoie un cadeau 💝 sur la grille de l’autre. En bas, tu vois la grille de l’autre en petit. 110 secondes !'],
  pictolive: ['Un jeu EN DIRECT : entrez tous les deux, chacun voit qui dessine et qui devine en haut.', 'Celui qui dessine choisit un mot (facile ×1, moyen ×2, difficile ×3) et dessine en couleurs, sans écrire de lettres.', 'L’autre voit le dessin se faire en direct et tape ses idées : le dessinateur les voit arriver. Des lettres se dévoilent avec le temps.', 'Plus c’est trouvé vite, plus vous gagnez de points ENSEMBLE. 6 manches, chacun son tour. Trouvez au moins 3 mots pour gagner.'],
  pictionary: ['Choisis un mot : facile ×1, moyen ×2, difficile ×3, puis dessine-le en couleurs (sans écrire de lettres).', 'L’autre voit ton dessin se faire trait par trait et doit TAPER le mot.', 'Des lettres se dévoilent avec le temps. Plus il trouve vite, plus il marque de points.'],
  wordsduo: ['Vous trouvez les mots ENSEMBLE, en même temps. Chacun ne voit que la moitié des indices 🔒 : décris les tiens à l’autre !', 'Touche un mot, puis les lettres du bas pour remplir les cases. Tu vois en direct ce que l’autre écrit (en couleur).', '💡 Une lettre offerte : -10 s pour vous deux (3 chacun).', 'Chaque mot trouvé dévoile une lettre du MOT SECRET. Trouvez tous les mots avant la fin !'],
  maze: ['L’un est le guide : il voit tout le labyrinthe. L’autre est l’explorateur : il ne voit que les cases autour de lui, à la lampe torche.', 'D’abord il faut ramasser la clé 🔑, sinon la sortie 🔒 reste fermée.', 'Attention aux fantômes 👻 qui se promènent : si l’explorateur en touche un, il repart au départ.', 'Le guide envoie des flèches avec les messages rapides, et peut toucher la carte pour poser un repère ✨ que l’explorateur voit.', 'L’explorateur avance avec les flèches ou en glissant le doigt sur la carte. Le labyrinthe grandit à chaque partie.'],
  levers: ['Chacun avance dans son couloir jusqu’au drapeau 🏁.', 'Chaque plaque a une COULEUR : elle ouvre la porte 🚪 de la même couleur dans le couloir de l’autre.', '🟡 ouvre tant qu’on reste dessus, ⏱️ garde la porte ouverte 5 secondes après qu’on la quitte, 🔘 ouvre pour de bon.', 'Les lasers ⚡ clignotent : si tu passes quand ils sont allumés, tu retournes au dernier drapeau 🚩.', '3 niveaux de plus en plus longs, avant la fin du temps.'],
  boat: ['Vous êtes dans le même canoë, avec Orange devant.', 'Ramez EN MÊME TEMPS pour foncer (« Ensemble ! »). Si un seul rame, le bateau avance à peine.', 'Chacun ne peut tourner que de SON côté : toi à gauche, l’autre à droite (ou l’inverse). Dites-vous quand tourner !', 'Évitez rochers, troncs et crocodiles 🐊. Les tourbillons freinent. Ramassez les poissons 🐟 et les cœurs ❤️.', 'Dans la forêt, il y a du brouillard : un seul voit devant et guide l’autre. Puis les rapides poussent le bateau.', 'Arrivez à l’île 🏝️ avant la nuit !'],
  sketch: ['Vous dessinez sur la même feuille, chacun avec sa couleur.', 'Chacun ne voit que SA MOITIÉ du modèle en pointillés : la gauche pour l’un, la droite pour l’autre.', 'Dessinez votre moitié et expliquez-vous pour que les deux moitiés se rejoignent. Tu vois le doigt de l’autre en direct.', 'Appuyez sur « On a fini » tous les deux, ou attendez la fin du temps : le modèle entier s’affiche et vous gagnez jusqu’à 3 étoiles.', '3 manches de plus en plus dures. Il faut 5 étoiles sur 9 pour gagner.'],
  safe: ['Le coffre a 3 serrures, et chacun a ce qui manque à l’autre : parlez-vous !', '1) Le code : chacun voit 2 chiffres du code en fruits, et une légende fruit = chiffre qui sert à l’autre.', '2) Les fils : l’un voit les fils, l’autre a le manuel qui dit lequel couper.', '3) Les symboles : l’un voit 4 symboles, l’autre trouve la colonne qui les contient et les tape dans l’ordre.', '3 erreurs en tout et le coffre se verrouille. 4 minutes.'],
  fishing: ['Vous pêchez ENSEMBLE, en même temps, chacun avec sa canne. 2 minutes !', 'Glisse ton doigt dans l’eau pour bouger ton hameçon (tu vois aussi celui de l’autre).', 'Quand ça mord, tape vite sur « Mouliner » ! Si tu t’arrêtes, le poisson se sauve.', '🐟 = +1, 🐠 = +2, 🐡 poisson-globe = toxique (-2), 👢 = rien.', '🐋 La carpe géante : quand l’un la ferre, l’autre touche vite « Mouliner » aussi : tapez 15 fois chacun en 12 s, sinon elle casse la ligne. Elle vaut +6 !', 'Ramenez 8 poissons pour gagner (15 en solo avec Orange). Ils vont dans le garde-manger d’Orange.'], solo: ['Chaque jeu à deux se joue aussi en SOLO : touche « 🎮 Jouer seul(e) ». Orange joue avec toi, ou tu joues les deux rôles.'],
  kitchen: ['Vous préparez les repas d’Orange ! Le chef voit les commandes (recettes pour chat), l’aide a le frigo, la planche, 2 poêles et le four.', 'Dans une recette : 🔥 = cuit à la poêle, 🔪 = haché sur la planche (tape 6 fois), ♨️ = cuit au four. Sans signe = cru.', 'Aide : choisis d’abord où va l’ingrédient (Cru / Poêle / Planche / Four) puis touche-le dans le frigo. Sors-le quand il est PRÊT, sinon il brûle !', 'Chef : remplis l’assiette avec le comptoir puis « Servir ». 😿 Très faim = moins de temps mais points ×2.', '☠️ Oignon, chocolat et raisin sont dans le frigo : JAMAIS pour Orange !', 'Chaque plat réussi devient un « Repas maison » dans le garde-manger d’Orange. Servez-en 4 pour gagner.'],
  music: ['Une mélodie est jouée : chacun a la moitié des notes (les tiennes ont 🎵).', 'Rejouez la mélodie ensemble, chacun ses notes, dans le bon ordre.'],
  wordsearch: ['Vous avez la même grille. Chacun n’a que la moitié de la liste : dites-vous où chercher.', 'Glisse sur les lettres pour entourer un mot. Les mots peuvent être en diagonale et à l’envers.', 'Attention aux pièges 😼 : des débuts de mots cachés auxquels il manque une lettre.', 'Un mot secret ⭐ est caché en plus : le trouver donne 30 secondes de plus.', 'Chacun a 3 indices 💡, mais chaque indice coûte 15 secondes.'],
  garden: ['Le potager se fait seul OU ensemble en direct : invite l’autre avec « 💌 Inviter », vous vous voyez dans le jardin (rose = elle, bleu = lui).', 'Allez sur la MÊME parcelle : chaque geste (arroser, désherber, limaces) compte pour vous deux, et planter ensemble coûte moitié prix chacun avec récolte double assurée.', '🪨 Les friches : cailloux et ronces à déblayer À DEUX en même temps (⛏️). Une par niveau : elle vous donne une parcelle en plus !', 'Plante des graines (avec tes pièces), arrose (une plante sans eau ne pousse plus), arrache les mauvaises herbes et chasse les limaces.', 'Si vous vous occupez tous les deux d’une plante : récolte DOUBLE 💞. Le fruit d’amour, lui, ne mûrit que si vous le soignez tous les deux.', 'Les récoltes bonnes pour Orange vont dans son garde-manger. Les autres (tomate, oignon, citron) sont vendues au marché.', 'Chaque récolte fait monter le jardin de niveau : plus de parcelles, de nouvelles graines et un plus beau jardin.'],
};
function showRules(gm) {
  const r = RULES[gm.id]; if (!r) return;
  document.querySelector('#game .rules-card')?.remove();
  const d = document.createElement('div'); d.className = 'rules-card';
  d.innerHTML = `<div class="rules-in"><h3>${gm.emoji} Les règles</h3><ul>${r.map((x) => `<li>${esc(x)}</li>`).join('')}</ul><button class="big">C'est compris !</button></div>`;
  d.querySelector('button').onclick = () => d.remove();
  $('#game').appendChild(d);
}
function showGame(gm, rules = true) {
  const first = openId !== gm.id && openId !== 'live:' + gm.id;
  openId = gm.id; $('#game-title').textContent = `${gm.emoji} ${gm.name}${gm.type === 'score' ? ` · Niveau ${lvOf(gm.id)}` : ''}`;
  $('#game-root').innerHTML = ''; $('#game').classList.remove('hidden');
  // les règles s'affichent toutes seules la première fois seulement (ensuite : bouton ?)
  const RV = { runner: 3, memory: 3, penalty: 3, basket: 4, garden: 4, kitchen: 3 }, rk = `rules${RV[gm.id] || 2}_${gm.id}`; // règles changées → on les remontre une fois
  if (rules && first && !localStorage.getItem(rk)) { localStorage.setItem(rk, '1'); showRules(gm); }
  $('#game-help').classList.toggle('hidden', !RULES[gm.id]); $('#game-help').onclick = () => showRules(gm);
  return $('#game-root');
}
function closeGame() { if (openId === 'garden' && me) { store.liveSet(me.code, `garden/here/${me.role}`, 0); store.liveSet(me.code, `garden/sel/${me.role}`, -1); if (liveState.invite?.[me.role]?.game === 'garden') store.liveSet(me.code, `invite/${me.role}`, { game: '', at: Date.now() }); } store.setLiveFast(false); document.querySelector('#game .rules-card')?.remove(); $('#game-root').style.backgroundImage = ''; openId = null; $('#game').classList.add('hidden'); $('#game-root').innerHTML = ''; }

async function openGame(gm) {
  const d = duel(gm.id), mine = d[me.role], theirs = d[other(me.role)], them = nameOf(other(me.role));
  if (!couple.members[other(me.role)]) return toast("Il faut d'abord que l'autre rejoigne l'app 💞");
  if (gm.type === 'morpion') { showGame(gm); return renderMorpion(); }
  if (gm.type === 'score') return openLiveDuel(gm);
  // Jeux d'échange : d'abord préparer un défi pour l'autre, puis deviner le sien
  if (!mine?.item) {
    const root = showGame(gm);
    const item = await gm.game.create(root, nameOf(me.role), them);
    if (openId !== gm.id) return;
    closeGame();
    await store.updateCouple(me.code, { duels: { [gm.id]: { [me.role]: { item, score: null } } } });
    return toast(`Défi envoyé à ${them} ! 💌`);
  }
  if (!theirs?.item) return toast(`${them} n'a pas encore préparé son défi ⏳`);
  if (mine.score != null) return toast(`Attends que ${them} devine ⏳`);
  const root = showGame(gm, false);
  const score = await gm.game.solve(root, theirs.item, them);
  if (openId !== gm.id) return;
  closeGame(); return submitScore(gm, score);
}

// ---------------- Duels en même temps : on joue au même moment et on voit l'écran de l'autre ----------------
let liveDuel = null;
function chooseScoreMode(gm) {
  const root = showGame(gm), o = other(me.role), them = esc(nameOf(o)), mine = duel(gm.id)[me.role];
  root.innerHTML = `<div class="gpanel mode-pick">
    <div class="duo-mini"><div>${faceOf(me.role)}</div><b>VS</b><div>${faceOf(o)}</div></div>
    <button class="big" id="dm-live">Jouer en même temps</button>
    <p class="muted small">Vous jouez au même moment : tu vois ${them} jouer en petit, et ${them} te voit jouer.</p>
    <button class="secondary" id="dm-solo" ${mine?.score != null ? 'disabled' : ''}>Jouer mon tour quand je veux</button>
    <p class="muted small">${mine?.score != null ? `Tu as déjà joué ton tour, en attente de ${them}.` : `${them} jouera son tour plus tard.`}</p></div>`;
  root.querySelector('#dm-live').onclick = () => openLiveDuel(gm);
  root.querySelector('#dm-solo').onclick = async () => {
    const r = showGame(gm);
    const score = await gm.play({ root: r, imgs: myImages(), lv: lvPlay(gm.id) });
    if (openId !== gm.id) return;
    closeGame(); submitScore(gm, score);
  };
}
function faceOf(r) {
  const m = couple.members[r];
  return personSVG(m, moodOf(r));
}
function closeLiveDuel() {
  if (!liveDuel) return closeGame();
  liveDuel.timers.forEach(clearInterval);
  store.liveSet(me.code, `duel/${liveDuel.gm.id}/here/${me.role}`, { tok: '', at: 0 });
  document.querySelector('#game .pip')?.remove(); document.querySelector('#game .turn-tag')?.remove(); stopRecording();
  liveDuel = null; closeGame();
}
function sendScreen(root, P, round) {
  const cv = root.querySelector('canvas'); if (!cv || !cv.width) return;
  try {
    const w = store.mode === 'claude' ? 66 : 120, h = Math.round((cv.height / cv.width) * w);
    const off = sendScreen.c || (sendScreen.c = document.createElement('canvas'));
    off.width = w; off.height = h;
    off.getContext('2d').drawImage(cv, 0, 0, w, h);
    store.liveSet(me.code, `${P}/scr/${me.role}`, { img: off.toDataURL('image/jpeg', store.mode === 'claude' ? 0.35 : 0.5), round });
  } catch { /* certains navigateurs refusent la copie d'écran : on montre juste la tête */ }
}
async function openLiveDuel(gm, again = false, inv = again) {
  store.setLiveFast(true);
  if (liveDuel) { liveDuel.timers.forEach(clearInterval); document.querySelector('#game .pip')?.remove(); }
  const root = showGame(gm); openId = 'live:' + gm.id;
  const P = `duel/${gm.id}`, o = other(me.role), them = nameOf(o), test = couple.test;
  const L = () => liveState.duel?.[gm.id] || {};
  const tok = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const timers = []; const me0 = (liveDuel = { gm, timers });
  const alive = () => liveDuel === me0;
  store.liveSet(me.code, `${P}/here/${me.role}`, { tok, at: Date.now() });
  let invited = false;
  const sendInvite = () => { invited = true; sendInv('duel:' + gm.id); };
  if (inv) sendInvite(); // on n'invite plus tout seul en entrant : seulement avec le bouton
  timers.push(setInterval(() => store.liveSet(me.code, `${P}/here/${me.role}`, { tok, at: Date.now() }), 2000));
  const present = (r) => fresh('duel' + r, L().here?.[r]?.at, 7000) && L().here?.[r]?.tok;
  const wait = (cond) => new Promise((ok) => { const t = setInterval(() => { if (!alive()) return clearInterval(t); if (cond()) { clearInterval(t); ok(); } }, 250); timers.push(t); });

  // 1. Salle d'attente
  root.innerHTML = `<div class="gpanel"><div class="duo-mini"><div>${faceOf(me.role)}</div><b>VS</b><div class="wait-face">${faceOf(o)}</div></div>
    <h3 id="ld-h">${again ? 'Revanche ! ' : ''}${invited ? `On attend ${esc(them)}…` : `Jouer avec ${esc(them)} ?`}</h3><p class="muted" id="ld-p">${invited ? `${esc(them)} a reçu une invitation. La partie démarre dès que vous êtes là tous les deux, et chacun voit l'autre jouer.` : `Invite ${esc(them)} pour jouer en même temps, ou joue seul(e).`}</p><div class="spinner ${invited ? '' : 'hidden'}" id="ld-spin"></div>
    <button class="big" id="ld-inv">${invited ? '💌 Renvoyer l’invitation' : `💌 Inviter ${esc(them)}`}</button>
    ${duel(gm.id)[me.role]?.score == null ? `<button class="secondary" id="ld-solo">Jouer mon tour sans l'attendre</button>` : ''}
    <button class="secondary" id="ld-train">Jouer tout(e) seul(e) et gagner des pièces</button>
    <p class="muted small">Record battu : +12 · Bon score : +8 · Sinon : +4</p></div>`;
  root.querySelector('#ld-inv').addEventListener('click', (e) => {
    sendInvite(); toast(`Invitation envoyée à ${them} 💌`); e.currentTarget.textContent = '💌 Renvoyer l’invitation';
    root.querySelector('#ld-h').textContent = `On attend ${them}…`; root.querySelector('#ld-p').textContent = `${them} a reçu une invitation. La partie démarre dès que vous êtes là tous les deux.`; root.querySelector('#ld-spin').classList.remove('hidden');
  });
  root.querySelector('#ld-train').addEventListener('click', () => {
    timers.forEach(clearInterval); liveDuel = null;
    store.liveSet(me.code, `invite/${me.role}`, { game: '', at: Date.now() }); // on retire l'invitation chez l'autre
    store.liveSet(me.code, `${P}/here/${me.role}`, { tok: '', at: 0 });
    playSolo(gm);
  });
  root.querySelector('#ld-solo')?.addEventListener('click', async () => {
    timers.forEach(clearInterval); liveDuel = null;
    store.liveSet(me.code, `${P}/here/${me.role}`, { tok: '', at: 0 });
    const r = showGame(gm);
    const score = await gm.play({ root: r, imgs: myImages(), lv: lvPlay(gm.id) });
    if (openId !== gm.id) return;
    closeGame(); submitScore(gm, score);
  });
  if (test) await new Promise((r) => setTimeout(r, 1500)); else await wait(() => present(o));
  if (!alive()) return;
  const round = test ? tok : [tok, L().here[o].tok].sort().join('-');

  let score, theirs;
  if (test) {
    // Mode essai : le faux copain joue « à côté »
    root.innerHTML = '';
    score = await gm.play({ root, imgs: imagesOf(me.role), lv: lvPlay(gm.id) });
    if (!alive()) return;
    root.innerHTML = `<div class="gpanel"><h3>Ton score : ${fmt(gm, score)}</h3><p class="muted">${esc(them)} joue…</p><div class="spinner"></div></div>`;
    await new Promise((r) => setTimeout(r, 1500));
    theirs = Math.max(0, Math.round(score * (0.6 + Math.random() * 0.8)));
  } else if (gm.versus) {
    // 2c. Face à face : l'un tire, l'autre garde (en même temps)
    const V = `${P}/v/${round}`;
    const first = [me.role, o].sort((x, y) => ((L().here?.[x]?.tok || '') < (L().here?.[y]?.tok || '') ? -1 : 1))[0];
    const getV = (path) => (`v/${round}/${path}`).split('/').reduce((x, k) => (x == null ? x : x[k]), L());
    root.innerHTML = '';
    const r = await gm.versus({ root, me: me.role, other: o, first, names: { [me.role]: nameOf(me.role), [o]: them },
      imgs: { [me.role]: imagesOf(me.role).me, [o]: imagesOf(o).me }, get: getV, set: (path, v) => store.liveSet(me.code, `${V}/${path}`, v), alive });
    if (!alive()) return;
    if (!r) return leftGame();
    score = r.mine; theirs = r.theirs;
  } else if (gm.together) {
    // 2a. En même temps sur la même piste : chacun voit la voiture de l'autre
    const carP = `${P}/car`;
    const rival = { name: them, get: () => { const c = L().car?.[o]; return c?.round === round ? c : null; },
      send: (st) => store.liveSet(me.code, `${carP}/${me.role}`, { ...st, round }) };
    root.innerHTML = '';
    score = await gm.play({ root, imgs: imagesOf(me.role), lv: lvPlay(gm.id), rival, seed: round });
    if (!alive()) return;
    store.liveSet(me.code, `${P}/res/${me.role}`, { score, round });
    const rv0 = gm.id === 'race';
    root.innerHTML = `<div class="gpanel"><h3>Ton score : ${fmt(gm, score)}</h3><p class="muted rv-live">${esc(them)} ${rv0 ? 'roule' : 'joue'} encore…</p><div class="spinner"></div></div>`;
    const t = setInterval(() => { const c = rival.get(); const el = root.querySelector('.rv-live'); if (c && el) el.textContent = rv0 ? `${them} roule encore : ${Math.floor(c.dist)} m` : `${them} joue encore : ${c.sc || 0} pts`; }, 300); timers.push(t);
    await wait(() => L().res?.[o]?.round === round || !present(o));
    if (!alive()) return;
    if (L().res?.[o]?.round !== round) return leftGame();
    theirs = L().res[o].score;
  } else {
    // 2b. Chacun son tour, et l'autre regarde la partie en direct sur son écran
    const first = [me.role, o].sort((x, y) => ((L().here?.[x]?.tok || '') < (L().here?.[y]?.tok || '') ? -1 : 1))[0];
    for (const turn of [first, other(first)]) {
      if (turn === me.role) {
        root.innerHTML = `<div class="gpanel"><h2>À toi de jouer !</h2><p class="muted">${esc(them)} regarde ta partie en direct 👀</p></div>`;
        await new Promise((r) => setTimeout(r, 1600));
        if (!alive()) return;
        root.innerHTML = '';
        const tag = document.createElement('div'); tag.className = 'turn-tag'; tag.textContent = `👀 ${them} te regarde`; $('#game').appendChild(tag);
        const R = startRecording(); let sent = -1;
        const st = setInterval(() => { const f = recFrame(); if (f && (R.seq !== sent || performance.now() - R.lastAt > 200)) { sent = R.seq; store.screenSend(me.code, me.role, f); } }, 120);
        timers.push(st);
        try { score = await gm.play({ root, imgs: imagesOf(me.role), lv: lvPlay(gm.id) }); }
        finally { clearInterval(st); stopRecording(); tag.remove(); }
        if (!alive()) return;
        store.liveSet(me.code, `${P}/res/${me.role}`, { score, round });
      } else {
        root.innerHTML = `<div class="watch"><div class="watch-head">${faceOf(o)}<div><b>C'est le tour de ${esc(them)}</b><span class="watch-st">se prépare…</span></div></div>
          <canvas class="watch-cv"></canvas><p class="watch-score muted small"></p></div>`;
        const cv = root.querySelector('.watch-cv'), imgs = imagesOf(o);
        let got = false;
        const un = store.screenWatch(me.code, o, (f) => { got = true; root.querySelector('.watch-st').textContent = 'joue en direct 🔴'; requestAnimationFrame(() => replay(cv, f, imgs)); });
        await wait(() => L().res?.[o]?.round === round || !present(o));
        un();
        if (!alive()) return;
        if (L().res?.[o]?.round !== round) return leftGame();
        theirs = L().res[o].score;
        root.querySelector('.watch-st').textContent = `a fini : ${fmt(gm, theirs)}`;
        if (!got) root.querySelector('.watch-score').textContent = "L'image n'a pas pu arriver, mais le score est bien là.";
        await new Promise((r) => setTimeout(r, 1800));
        if (!alive()) return;
      }
    }
  }
  timers.forEach(clearInterval); timers.length = 0;
  // fin de partie : on n'est plus « dans la salle », sinon une revanche trop rapide se mélangerait avec cette partie
  store.liveSet(me.code, `${P}/here/${me.role}`, { tok: '', at: 0 });
  function leftGame() {
    root.innerHTML = `<div class="gpanel"><h3>${esc(them)} a quitté la partie</h3><button class="big" id="ld-quit">Fermer</button></div>`;
    root.querySelector('#ld-quit').onclick = closeLiveDuel;
  }

  // 4. Résultat (c'est le téléphone « a » qui l'enregistre, pour ne pas compter deux fois)
  const better = gm.low ? score < theirs : score > theirs;
  const winner = score === theirs ? 'tie' : better ? me.role : o;
  if (me.role === 'a' || test) {
    const patch = { duels: { [gm.id]: { last: { [me.role]: score, [o]: theirs, winner, at: Date.now(), live: true } } }, ...lvUp(gm.id) };
    if (winner !== 'tie') { patch.scores = { [winner]: (couple.scores?.[winner] || 0) + 1 }; patch.coins = { [winner]: coinsOf(winner) + 20 }; }
    else patch.coins = { a: coinsOf('a') + 10, b: coinsOf('b') + 10 };
    store.updateCouple(me.code, patch);
  }
  root.innerHTML = `<div class="gpanel"><div class="duo-mini"><div class="${winner === me.role ? 'win' : ''}">${faceOf(me.role)}<b>${fmt(gm, score)}</b></div><b>VS</b><div class="${winner === o ? 'win' : ''}">${faceOf(o)}<b>${fmt(gm, theirs)}</b></div></div>
    <h2>${winner === 'tie' ? 'Égalité ! +10 pièces chacun' : winner === me.role ? 'Tu gagnes ! +20 pièces 🏆' : `${esc(them)} gagne…`}</h2>
    <button class="big" id="ld-again">Revanche</button> <button class="secondary" id="ld-quit">Quitter</button></div>`;
  root.querySelector('#ld-again').onclick = () => openLiveDuel(gm, true);
  root.querySelector('#ld-quit').onclick = closeLiveDuel;
}

// ---------------- Jouer tout seul : on gagne des pièces sans attendre l'autre ----------------
const SOLO_MAX = Infinity; // pas de limite (demandé)
const soloOf = (r = me.role) => couple.solo?.[r] || {};
const soloLeft = () => { const s = soloOf(); return SOLO_MAX - (s.day === today() ? s.earned || 0 : 0); };
async function playSolo(gm0) {
  const r = showGame(gm0); openId = gm0.id;
  const score = await gm0.play({ root: r, imgs: myImages(), lv: lvPlay(gm0.id), solo: true });
  if (openId !== gm0.id) return;
  // en solo, certains jeux se jouent autrement (la course : sans fin, score = distance) : record à part
  const gm = gm0.soloUnit ? { ...gm0, id: gm0.id + '-solo', unit: gm0.soloUnit, low: false } : gm0;
  const s = soloOf(), best = s.best?.[gm.id];
  const record = best == null || (gm.low ? score < best : score > best);
  const good = best != null && (gm.low ? score <= best * 1.25 : score >= best * 0.75);
  let gain = best == null ? 8 : record ? 12 : good ? 8 : 4;
  if (!gm.low && score <= 0) gain = 0;
  const earnedToday = s.day === today() ? s.earned || 0 : 0;
  gain = Math.max(0, Math.min(gain, SOLO_MAX - earnedToday));
  const patch = { solo: { [me.role]: { day: today(), earned: earnedToday + gain, ...(record ? { best: { [gm.id]: score } } : {}) } } };
  if (gain) patch.coins = { [me.role]: coinsOf(me.role) + gain };
  await store.updateCouple(me.code, patch);
  if (gain) addLog(`a gagné ${gain} pièces en jouant seul(e) à ${gm.name} 🪙`);
  r.innerHTML = `<div class="gpanel"><h3>Ton score : ${fmt(gm, score)}</h3>
    <p>${record && best != null ? 'Nouveau record ! 🎉 ' : ''}${best != null && !record ? `Ton record : ${fmt(gm, best)}. ` : ''}</p>
    <h2>${gain ? `+${gain} pièces 🪙` : earnedToday >= SOLO_MAX ? "Plus de pièces en solo aujourd'hui, reviens demain !" : 'Pas de pièces cette fois, réessaie !'}</h2>
    <p class="muted small">Record battu : +12 · Bon score : +8 · Sinon : +4</p>
    <button class="big" id="so-again">Rejouer</button> <button class="secondary" id="so-quit">Quitter</button></div>`;
  r.querySelector('#so-again').onclick = () => playSolo(gm0);
  r.querySelector('#so-quit').onclick = () => closeGame();
}

async function submitScore(gm, score, r = me.role) {
  const o = other(r), d = duel(gm.id), theirs = d[o];
  if (theirs?.score == null) {
    await store.updateCouple(me.code, { duels: { [gm.id]: { [r]: { ...(d[r] || {}), score } } } });
    return r === me.role ? toast(`Score envoyé ! À ${nameOf(o)} de jouer 🎮`) : null;
  }
  // Les deux ont joué : on désigne le gagnant
  const mineBetter = gm.low ? score < theirs.score : score > theirs.score;
  const winner = score === theirs.score ? 'tie' : mineBetter ? r : o;
  const patch = { duels: { [gm.id]: { a: null, b: null, last: { [r]: score, [o]: theirs.score, winner, at: Date.now() } } }, ...(gm.type === 'score' ? lvUp(gm.id) : {}) };
  if (winner !== 'tie') { patch.scores = { [winner]: (couple.scores?.[winner] || 0) + 1 }; patch.coins = { [winner]: coinsOf(winner) + 20 }; }
  else patch.coins = { a: coinsOf('a') + 10, b: coinsOf('b') + 10 };
  await store.updateCouple(me.code, patch);
  const mine = r === me.role ? score : theirs.score, hers = r === me.role ? theirs.score : score, them = nameOf(other(me.role));
  toast(`${gm.name} : ` + (winner === 'tie' ? `égalité ! ${fmt(gm, mine)} chacun`
    : winner === me.role ? `tu gagnes ! ${fmt(gm, mine)} contre ${fmt(gm, hers)} · +20 pièces 🏆`
    : `${them} gagne… ${fmt(gm, hers)} contre ${fmt(gm, mine)}`));
}

function renderMorpion() {
  const d = duel('morpion'), board = d.board?.length === MP_EMPTY.length ? d.board : MP_EMPTY, turn = d.turn || 'a', them = nameOf(other(me.role));
  const sym = { a: '❌', b: '⭕' }, win = d.last?.line && Date.now() - (d.last.at || 0) < 6000 ? d.last : null;
  const shown = win ? win.board : board;
  const root = $('#game-root');
  root.innerHTML = `<div class="gpanel"><p>Tu joues ${sym[me.role]} · ${esc(them)} joue ${sym[other(me.role)]} · <b>aligne 4</b></p>
    <h3>${win ? (win.winner === me.role ? 'Tu as gagné ! 🏆' : `${esc(them)} a gagné…`) : turn === me.role ? 'À toi de jouer !' : `Au tour de ${esc(them)}…`}</h3>
    <div class="mboard big" style="grid-template-columns:repeat(${MP_N},1fr)">${[...shown].map((c, i) => `<button data-i="${i}" class="${i === d.lastI && !win ? 'last' : ''} ${win?.line?.includes(i) ? 'winl' : ''}">${c === '.' ? '' : sym[c]}</button>`).join('')}</div>
    ${d.last ? `<p class="muted">Dernière partie : ${d.last.winner === 'tie' ? 'égalité' : d.last.winner === me.role ? 'gagnée 🏆' : 'perdue'} · Bilan : toi ${d.wins?.[me.role] || 0} – ${d.wins?.[other(me.role)] || 0} ${esc(them)}</p>` : ''}</div>`;
  root.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => morpionMove(+b.dataset.i, me.role)));
  if (win) setTimeout(() => openId === 'morpion' && renderMorpion(), 6200 - (Date.now() - win.at));
}
async function morpionMove(i, r) {
  const d = duel('morpion'), board = d.board?.length === MP_EMPTY.length ? d.board : MP_EMPTY, turn = d.turn || 'a';
  if (turn !== r || board[i] !== '.') return;
  const nb = board.slice(0, i) + r + board.slice(i + 1);
  const w = morpionWinner(nb);
  if (!w) return store.updateCouple(me.code, { duels: { morpion: { board: nb, turn: other(r), lastI: i } } });
  const starter = other(d.starter || 'a');
  const patch = { duels: { morpion: { board: MP_EMPTY, turn: starter, starter, lastI: -1, last: { winner: w, at: Date.now(), board: nb, line: morpionLine(nb)?.cells || [] }, wins: { ...(d.wins || {}), ...(w !== 'tie' ? { [w]: (d.wins?.[w] || 0) + 1 } : {}) } } } };
  if (w !== 'tie') { patch.scores = { [w]: (couple.scores?.[w] || 0) + 1 }; patch.coins = { [w]: coinsOf(w) + 15 }; }
  await store.updateCouple(me.code, patch);
  toast(w === 'tie' ? 'Morpion : égalité !' : w === me.role ? 'Morpion : tu as gagné ! +15 pièces 🏆' : `Morpion : ${nameOf(w)} a gagné…`);
}

// ---------------- Jeux à deux (coopératifs, en direct) ----------------
let coopUnsub = null, coopTimers = [], coopListeners = [], liveState = {}, coopOpen = null;
function setupCoop() {
  const all = [...LIVE_GAMES, GARDEN];
  $('#coop-list').innerHTML = all.map((gm) => `<div class="card gitem" data-c="${gm.id}"><div class="ge">${gm.emoji}</div>
    <div class="gt"><b>${gm.name}</b><span>${gm.desc}</span><div class="gs"></div></div><button>Jouer</button></div>`).join('');
  $$('#coop-list [data-c]').forEach((el) => (el.querySelector('button').onclick = () => {
    const id = el.dataset.c;
    if (!couple.members[other(me.role)]) return toast("Il faut d'abord que l'autre rejoigne l'app 💞");
    id === 'garden' ? openGarden() : openCoop(LIVE_GAMES.find((g) => g.id === id));
  }));
  // Écoute permanente du canal temps réel : invitations de l'autre
  // Une invitation est « nouvelle » quand sa date CHANGE (les deux téléphones n'ont pas forcément la même heure).
  // À l'ouverture de l'app, on montre encore une invitation de moins de 2 min.
  let lastInvite = null;
  const newInv = (inv) => (lastInvite === null ? Math.abs(Date.now() - inv.at) < 120000 : inv.at !== lastInvite);
  store.liveSubscribe(me.code, (L) => {
    liveState = L;
    const inv = L.invite?.[other(me.role)];
    if (lastInvite === null && L && Object.keys(L).length && !(inv?.at && newInv(inv))) lastInvite = inv?.at || 0; // vieille invitation (ou aucune) : on part de là
    if (inv && !inv.game && newInv(inv)) { lastInvite = inv.at; document.querySelector('.modal.invite')?.remove(); }
    if (inv && newInv(inv) && coopOpen === inv.game && !coopSoloOn) lastInvite = inv.at; // déjà dans ce jeu : rien à afficher, même après
    if (inv && newInv(inv) && inv.game === 'garden') {
      lastInvite = inv.at;
      if (openId !== 'garden') inviteCard(`${nameOf(other(me.role))} t'invite au potager ! 🌱`, 'Venez planter, arroser et déblayer ensemble, en direct.', () => {
        if (coopOpen) closeCoop(); if (liveDuel) closeLiveDuel(); if (bathOpen) closeBath(); if (openId) closeGame();
        openGarden();
      });
    }
    if (inv && newInv(inv) && (coopOpen !== inv.game || coopSoloOn)) {
      lastInvite = inv.at;
      const isDuel = String(inv.game).startsWith('duel:'), isOpen = String(inv.game).startsWith('open:');
      const gm = isDuel ? GAMES.find((g) => 'duel:' + g.id === inv.game) : isOpen ? GAMES.find((g) => 'open:' + g.id === inv.game) : LIVE_GAMES.find((g) => g.id === inv.game);
      const busy = liveDuel?.gm.id === gm?.id && isDuel;
      if (gm && !busy) inviteCard(`${nameOf(other(me.role))} t'attend pour jouer à « ${gm.name} » !`, isDuel ? 'Vous jouerez en même temps.' : isOpen ? 'Chacun joue son tour, à son rythme.' : 'Un jeu à deux, en direct.', () => {
        if (coopOpen) closeCoop(); if (liveDuel) closeLiveDuel();
        isDuel ? openLiveDuel(gm) : isOpen ? (closeGame(), openGame(gm)) : openCoop(gm);
      });
    }
    if (coopOpen) coopListeners.forEach((f) => f());
    if (openId === 'garden') gardenLive?.();
    chatLive(L); trickLive(L);
    // « Rejouer » appuyé par l'autre : je reviens dans le jeu tout seul si je venais d'en sortir
    const ag = L.again?.[other(me.role)];
    if (againSeen === undefined) againSeen = ag?.at || 0;
    else if (ag?.at && ag.at !== againSeen) {
      againSeen = ag.at;
      const gm = LIVE_GAMES.find((g) => g.id === ag.game);
      if (gm && coopOpen !== gm.id && !openId && lastCoopClosed?.id === gm.id && Date.now() - lastCoopClosed.at < 180000) { openCoop(gm); toast(`${nameOf(other(me.role))} a appuyé sur Rejouer : c'est reparti ! 🎉`); }
      else if (gm && coopOpen !== gm.id) inviteCard(`${nameOf(other(me.role))} veut rejouer à « ${gm.name} » !`, 'Un jeu à deux, en direct.', () => { if (coopOpen) closeCoop(); if (liveDuel) closeLiveDuel(); if (openId) closeGame(); openCoop(gm); });
    }
  });
}
function renderCoopList() {
  if (!$('#coop-list').children.length) return;
  const pg = couple.potager || {}, gl = gardenLevel(pg.xp || 0), pr = Object.values(pg.plots || {}).filter((p) => plotNow(p)?.ready).length, thirsty = Object.values(pg.plots || {}).filter((p) => { const st = plotNow(p); return st && !st.wet; }).length;
  const el = $('#coop-list [data-c=garden] .gs');
  if (el) el.textContent = `Niveau ${gl}${pr ? ` · 🧺 ${pr} prête${pr > 1 ? 's' : ''}` : ''}${thirsty ? ` · 💧 ${thirsty} a soif` : ''}`;
  LIVE_GAMES.forEach((gm) => {
    const best = couple.coopWins?.[gm.id];
    const e = $(`#coop-list [data-c=${gm.id}] .gs`);
    if (e) e.textContent = best ? `Réussi ${best} fois ensemble 🏅` : 'En direct, à deux';
  });
}
let lastCoopClosed = null, againSeen, coopSoloOn = false;
function closeCoop() {
  coopSoloOn = false;
  if (coopOpen) lastCoopClosed = { id: coopOpen, at: Date.now() };
  coopTimers.forEach(clearInterval); coopTimers = []; coopListeners = [];
  if (coopOpen) { store.liveSet(me.code, `coop/${coopOpen}/here/${me.role}`, 0); store.liveSet(me.code, `invite/${me.role}`, { game: '', at: Date.now() }); }
  coopOpen = null; closeGame();
}
function openCoop(gm, inv = false) {
  store.setLiveFast(true);
  const root = showGame(gm);
  coopOpen = gm.id; openId = 'coop';
  const path = `coop/${gm.id}`, S = () => liveState.coop?.[gm.id] || {};
  window.__coopS = () => ({ run: S().run, gid: S().g?.runId, here: S().here, startedRun, hereSeen, now: Date.now() });
  const them = nameOf(other(me.role));
  root.innerHTML = `<div id="coop-main" class="coopmain"></div><div id="coop-chat" class="coopchat hidden"></div><div id="coop-bubble" class="bubble hidden"></div>`;
  const main = root.querySelector('#coop-main');
  let startedRun = null, lastChat = Date.now(), launching = 0;
  const here = () => store.liveSet(me.code, `${path}/here/${me.role}`, Date.now());
  let invited = false;
  const sendInvite = () => { invited = true; sendInv(gm.id); };
  here(); if (inv) sendInvite(); // on n'invite plus tout seul : seulement avec le bouton « Inviter »
  coopTimers.push(setInterval(here, 2000));
  // présence : on note l'heure LOCALE où on voit la valeur changer (les deux téléphones n'ont pas forcément la même heure)
  const hereSeen = {}, hereVal = { [other(me.role)]: S().here?.[other(me.role)] || 0 }, openedAt = Date.now(); // une vieille présence ne compte pas : il faut la voir bouger
  const present = (r) => {
    if (couple.test && r !== me.role) return true;
    if (r === me.role) return true;
    const v = S().here?.[r] || 0;
    if (v && v !== hereVal[r]) { hereVal[r] = v; hereSeen[r] = Date.now(); }
    return !!v && !!hereSeen[r] && Date.now() - hereSeen[r] < 7000;
  };
  const chatBar = () => {
    const bar = root.querySelector('#coop-chat');
    bar.innerHTML = gm.chat.map((c) => `<button>${c}</button>`).join('');
    bar.classList.remove('hidden');
    bar.querySelectorAll('button').forEach((b) => (b.onclick = () => store.liveSet(me.code, `${path}/chat`, { from: me.role, t: b.textContent, at: Date.now() })));
  };
  const showBubble = () => {
    const c = S().chat;
    if (!c || c.at <= lastChat || c.from === me.role) return;
    lastChat = c.at;
    const bub = root.querySelector('#coop-bubble');
    bub.textContent = `${them} : ${c.t}`; bub.classList.remove('hidden');
    clearTimeout(showBubble.t); showBubble.t = setTimeout(() => bub.classList.add('hidden'), 2500);
  };
  const step = () => {
    if (coopOpen !== gm.id) return;
    const s = S(), run = s.run || {};
    showBubble();
    // une partie en cours : on la rejoint seulement si l'autre y est vraiment (sinon c'est une vieille partie abandonnée)
    const stale = (run.status === 'play' && startedRun !== run.id && !present(other(me.role))) || (run.status === 'done' && startedRun === null);
    if (run.status === 'play' && startedRun !== run.id && s.g && s.g.runId === run.id && !stale) {
      startedRun = run.id; chatBar(); startGame(run);
      return;
    }
    if (stale && Date.now() - openedAt < 2600) { if (main.dataset.lob !== 'wait') { main.dataset.lob = 'wait'; main.innerHTML = `<div class="gpanel"><h2>${gm.emoji} ${gm.name}</h2><div class="spinner"></div></div>`; } return; }
    if (run.status === 'done' && !stale) {
      if (startedRun !== 'done') { startedRun = 'done'; gameTimers.forEach(clearInterval); gameTimers = []; gameListeners = []; }
      // (ré)affiche le résultat : il peut arriver en plusieurs morceaux
      const html = `<div class="gpanel"><h2>${run.result?.title ? esc(run.result.title) : run.result?.win ? 'Bravo à vous deux ! 🎉' : 'Pas cette fois… 💪'}</h2><p>${esc(run.result?.text || '')}</p>
        <button class="big" id="coop-again">Rejouer</button></div>`;
      if (main.dataset.html !== html) {
        main.dataset.html = html; main.innerHTML = html;
        main.querySelector('#coop-again').onclick = () => { store.liveSet(me.code, `${path}/run`, { status: 'lobby', id: Date.now() }); store.liveSet(me.code, `again/${me.role}`, { game: gm.id, at: Date.now() }); }; // l'autre revient tout seul, même s'il a quitté l'écran
      }
      return;
    }
    main.dataset.html = '';
    if (run.status !== 'lobby' && run.status && !stale) main.dataset.lob = '';
    if (run.status === 'play' && startedRun === run.id) { gameListeners.forEach((f) => f()); return; }
    if (!run.status || run.status === 'lobby' || stale) {
      const both = present('a') && present('b');
      const lob = `<div class="gpanel"><h2>${gm.emoji} ${gm.name}</h2>${gm.levels ? `<p class="center"><b class="lvl-badge">Niveau ${(couple.coopPlays?.[gm.id] || 0) + 1}</b></p>` : ''}<p>${gm.desc}</p>
        ${both ? '<p class="muted">Vous êtes là tous les deux, ça commence !</p><div class="spinner"></div>'
          : `<p class="muted">${invited ? `Invitation envoyée à ${esc(them)} 💌 Ça commence dès qu’il/elle arrive.` : `Tu peux inviter ${esc(them)} pour jouer ensemble en direct, ou jouer seul(e) avec ${esc(petName())}.`}</p>
          ${invited ? '<div class="spinner"></div>' : ''}
          <button class="big" id="coop-inv">${invited ? '💌 Renvoyer l’invitation' : `💌 Inviter ${esc(them)}`}</button>
          <button class="secondary" id="coop-solo">🎮 Jouer seul(e) avec ${esc(petName())}</button>`}</div>`;
      if (main.dataset.lob !== lob) {
        main.dataset.lob = lob; main.innerHTML = lob;
        main.querySelector('#coop-inv')?.addEventListener('click', () => { if (stale) store.liveSet(me.code, `${path}/run`, { status: 'lobby', id: Date.now() }); sendInvite(); toast(`Invitation envoyée à ${them} 💌`); main.dataset.lob = ''; step(); });
        main.querySelector('#coop-solo')?.addEventListener('click', () => startSolo());
      }
      // L'hôte (a) lance la partie dès que les deux sont là
      if (both && me.role === 'a' && Date.now() - launching > 4000) {
        launching = Date.now();
        const id = Date.now(), seed = Math.floor(Math.random() * 1e9), count = couple.coopPlays?.[gm.id] || 0;
        store.liveSet(me.code, `${path}/g`, { ...gm.init(seed, count), runId: id });
        store.liveSet(me.code, `${path}/run`, { status: 'play', id });
        store.updateCouple(me.code, { coopPlays: { [gm.id]: count + 1 } });
      }
    }
  };
  let gameTimers = [], gameListeners = [];
  const startGame = (run) => {
    main.innerHTML = '';
    const mk = (root, role, themName) => {
    const api = {
      root, role, host: role === 'a', them: themName, avatar: (r) => { try { return faceOf(r); } catch { return ''; } },
      get g() { return S().g || {}; },
      set: (patch) => store.liveUpdate(me.code, { coop: { [gm.id]: { g: patch } } }),
      setPath: (p, v) => store.liveSet(me.code, `${path}/g/${p}`, v),
      onChange: (f) => gameListeners.push(() => f(api.g)),
      every: (ms, f) => { const t = setInterval(() => { if (coopOpen === gm.id) f(); }, ms); gameTimers.push(t); coopTimers.push(t); },
      end: (result) => {
        if (S().run?.status !== 'play') return;
        store.liveSet(me.code, `${path}/run`, { status: 'done', id: run.id, result });
        if (result.pantry) store.updateCouple(me.code, { pantry: Object.fromEntries(Object.entries(result.pantry).filter(([, v]) => v > 0).map(([k, v]) => [k, (couple.pantry?.[k] || 0) + v])) });
        if (result.meals) store.updateCouple(me.code, { pantry: { homemeal: (couple.pantry?.homemeal || 0) + result.meals } });
        if (result.win) store.updateCouple(me.code, { coopWins: { [gm.id]: (couple.coopWins?.[gm.id] || 0) + 1 }, coins: { a: coinsOf('a') + 10, b: coinsOf('b') + 10 } });
      },
    };
    return api;
    };
    if (couple.test && gm.bot) {
      // Mode essai : le faux copain joue tout seul de son côté
      gm.run(mk(main, me.role, them));
      gm.bot(mk(document.createElement('div'), other(me.role), nameOf(me.role)));
    } else if (couple.test) {
      // Mode essai : tu joues les deux rôles, ton côté en haut, celui de l'autre en dessous
      main.innerHTML = `<div class="side"><div class="side-tag">Ton écran</div><div class="side-a"></div></div>
        <div class="side other"><div class="side-tag">Écran de ${esc(them)} (essai : tu joues aussi pour lui)</div><div class="side-b"></div></div>`;
      gm.run(mk(main.querySelector('.side-a'), me.role, them));
      gm.run(mk(main.querySelector('.side-b'), other(me.role), nameOf(me.role)));
    } else gm.run(mk(main, me.role, them));
  };
  // ---------- En solo : la partie tourne sur ce téléphone seulement, avec Orange comme partenaire ----------
  const startSolo = () => {
    coopSoloOn = true;
    coopTimers.forEach(clearInterval); coopTimers = []; coopListeners = []; gameTimers.forEach(clearInterval); gameTimers = []; gameListeners = [];
    store.liveSet(me.code, `${path}/here/${me.role}`, 0);
    if (invited) store.liveSet(me.code, `invite/${me.role}`, { game: '', at: Date.now() });
    main.dataset.lob = ''; main.dataset.html = '';
    root.querySelector('#coop-chat')?.classList.add('hidden');
    const o = other(me.role), pn = petName(), count = couple.coopPlays?.[gm.id] || 0;
    if (gm.levels) store.updateCouple(me.code, { coopPlays: { [gm.id]: count + 1 } }); // le solo fait aussi monter de niveau
    let G = { ...gm.init(Math.floor(Math.random() * 1e9), count), runId: Date.now(), solo: true }, listeners = [], ended = false, q = false;
    G = JSON.parse(JSON.stringify(G)); window.__soloG = () => G;
    const notify = () => { if (q) return; q = true; queueMicrotask(() => { q = false; if (!ended) listeners.forEach((f) => { try { f(); } catch (e) { console.warn(e); } }); }); };
    const merge = (t, x) => { for (const [k, v] of Object.entries(x)) { if (v == null) delete t[k]; else if (typeof v === 'object' && !Array.isArray(v)) { if (!t[k] || typeof t[k] !== 'object' || Array.isArray(t[k])) t[k] = {}; merge(t[k], v); } else t[k] = v; } return t; };
    const setAt = (p, v) => { const ks = String(p).split('/'); let n = G; for (const k of ks.slice(0, -1)) { if (!n[k] || typeof n[k] !== 'object') n[k] = {}; n = n[k]; } const last = ks[ks.length - 1]; if (v == null) delete n[last]; else n[last] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; };
    const mk = (r, role, themName, host) => ({
      root: r, role, host, solo: true, them: themName, avatar: (rr) => { try { return rr === me.role ? faceOf(rr) : petSVG({ ...petLook(couple.pet), mood: 'happy', awake: true, dirt: 0, hungry: false, scale: 1 }); } catch { return ''; } },
      get g() { return G; },
      set: (patch) => { merge(G, JSON.parse(JSON.stringify(patch))); notify(); },
      setPath: (p, v) => { setAt(p, v); notify(); },
      onChange: (f) => listeners.push(() => f(G)),
      every: (ms, f) => { const t = setInterval(() => { if (coopOpen === gm.id && !ended) f(); }, ms); gameTimers.push(t); coopTimers.push(t); },
      end: (result) => { if (ended || !host) return; ended = true; setTimeout(() => finishSolo(result), 50); },
    });
    main.innerHTML = '';
    if (gm.soloBot) {
      const box = document.createElement('div'), hidden = document.createElement('div'); hidden.className = 'solo-hidden'; main.append(box, hidden);
      gm.run(mk(box, me.role, pn, true));
      gm.soloBot(mk(hidden, o, nameOf(me.role), false), { mate: box });
    } else {
      main.innerHTML = `<p class="solo-note">🎮 En solo, tu joues les deux rôles : le tien en haut, celui ${/^[aeiouyéèh]/i.test(pn) ? 'd’' : 'de '}${esc(pn)} en dessous.</p><div class="side"><div class="side-tag">Ton écran</div><div class="side-a"></div></div>
        <div class="side other"><div class="side-tag">L’écran ${/^[aeiouyéèh]/i.test(pn) ? 'd’' : 'de '}${esc(pn)} (tu joues aussi pour lui)</div><div class="side-b"></div></div>`;
      gm.run(mk(main.querySelector('.side-a'), me.role, pn, true));
      gm.run(mk(main.querySelector('.side-b'), o, nameOf(me.role), false));
    }
    const finishSolo = (result) => {
      if (coopOpen !== gm.id) return;
      gameTimers.forEach(clearInterval); gameTimers = []; listeners = [];
      if (result.pantry) store.updateCouple(me.code, { pantry: Object.fromEntries(Object.entries(result.pantry).filter(([, v]) => v > 0).map(([k, v]) => [k, (couple.pantry?.[k] || 0) + v])) });
      if (result.meals) store.updateCouple(me.code, { pantry: { homemeal: (couple.pantry?.homemeal || 0) + result.meals } });
      if (result.win) store.updateCouple(me.code, { coins: { [me.role]: coinsOf(me.role) + 6 } });
      addLog(`a joué en solo à « ${gm.name} » ${result.win ? '🏅' : ''}`);
      main.innerHTML = `<div class="gpanel"><h2>${result.title ? esc(result.title) : result.win ? 'Bravo ! 🎉' : 'Pas cette fois… 💪'}</h2><p>${esc(result.text || '')}</p>${result.win ? '<p class="muted">+6 pièces (solo)</p>' : ''}
        <button class="big" id="solo-again">Rejouer en solo</button><button class="secondary" id="solo-inv">💌 Jouer avec ${esc(them)}</button></div>`;
      main.querySelector('#solo-again').onclick = () => startSolo();
      main.querySelector('#solo-inv').onclick = () => { closeCoop(); openCoop(gm, true); };
    };
  };
  coopListeners = [step];
  coopTimers.push(setInterval(step, 1000));
  step();
}

// Le jardin : chacun son rôle, pas besoin d'être là en même temps
function openGarden() {
  const root = showGame(GARDEN); openId = 'garden'; store.setLiveFast(true);
  let sel = null, digSure = null, lastActSeen = Date.now(), lastHtml = '';
  const o = other(me.role), them = nameOf(o);
  const P = () => couple.potager || {};
  const L = () => liveState.garden || {};
  const save = (patch) => store.updateCouple(me.code, { potager: patch });
  const live = (k, v) => store.liveSet(me.code, `garden/${k}`, v);
  const here = (r) => r === me.role || !!couple.test || fresh('gd' + r, L().here?.[r], 7000);
  const together = () => here(o);
  const theirSel = () => (together() ? L().sel?.[o] ?? null : null);
  const sameSpot = () => together() && sel != null && theirSel() === sel;
  const tell = (t) => live(`act/${me.role}`, { t, at: tick() });
  const tick = () => Date.now() + Math.random();
  // Présence : je signale que je suis au potager, et où je suis
  const beat = () => { if (openId !== 'garden') return; live(`here/${me.role}`, Date.now()); };
  const setSel = (v) => { sel = v; digSure = null; live(`sel/${me.role}`, v == null ? -1 : v); draw(); };
  beat(); live(`sel/${me.role}`, -1);
  clearInterval(openGarden.hb); openGarden.hb = setInterval(() => (openId === 'garden' ? beat() : clearInterval(openGarden.hb)), 2500);
  // Les friches : une par niveau, à déblayer À DEUX pour gagner une parcelle
  const extraOf = (pg) => Object.keys(pg.cleared || {}).length;
  const CLR_TAPS = 18;
  const clrProg = (k) => { const c = L().clr?.[k] || {}; return Math.min(50, ((c.a || 0) * 50) / CLR_TAPS) + Math.min(50, ((c.b || 0) * 50) / CLR_TAPS); };
  let myTaps = 0, tapKey = null;
  const draw = () => {
    if (openId !== 'garden') return;
    const pg = P(), xp = pg.xp || 0, lvl = gardenLevel(xp), extra = extraOf(pg), n = plotsFor(lvl) + extra, now = Date.now();
    const wildIdx = extra < lvl ? n : -1; // une friche à déblayer tant qu'on n'en a pas déblayé une par niveau
    const next = LEVELS[lvl] ?? null, prev = LEVELS[lvl - 1] || 0;
    const plots = Array.from({ length: n }, (_, i) => ({ i, p: pg.plots?.[i], st: plotNow(pg.plots?.[i], now) }));
    const ready = plots.filter((x) => x.st?.ready).length;
    const cur = sel != null && sel < n ? plots[sel] : null;
    const who = (r) => (r === me.role ? 'toi' : nameOf(r));
    const tog = together(), ts = theirSel(), same = sameSpot(), prop = L().prop;
    const col = (r) => (r === 'a' ? '#ff4f8b' : '#3d8bff');
    let panel = `<p class="muted center">Touche une parcelle pour planter ou t’en occuper.${tog ? ` Allez sur la MÊME parcelle pour tout faire à deux 💞` : ''}</p>`;
    // Une proposition de plantation de l'autre, sur la parcelle où je suis
    const propHere = prop && prop.by === o && prop.i === sel && tog && fresh('gdprop', prop.at, 60000);
    if (sel === wildIdx && wildIdx >= 0) {
      const k = 'w' + wildIdx;
      panel = `<h4>🪨 Terrain en friche</h4><p class="small">Des cailloux et des ronces ! Déblayez-le <b>À DEUX, en même temps</b> pour gagner une nouvelle parcelle (+30 points de jardin).</p>
        <div class="gd-clr"><i id="gd-clr-bar"></i></div><p class="small center" id="gd-clr-n"></p>
        ${same ? `<button class="big gd-dig" data-clr="${k}">⛏️ Déblayer !</button>` : tog ? `<p class="center"><b>Dis à ${esc(them)} de venir sur cette parcelle 🪨</b></p>` : `<p class="center">Il faut être deux. <button data-inv>💌 Inviter ${esc(them)} au potager</button></p>`}`;
    } else if (cur && !cur.st) {
      if (propHere) {
        const s = SEEDS.find((x) => x.id === prop.seed);
        panel = `<h4>${esc(them)} veut planter ${s.name.toLowerCase()} ici avec toi 🌱</h4><div class="seed-list one"><button class="seed" disabled><i>${produceSVG(s.id)}</i><b>${s.name}</b><small>${s.h} h · 🪙 ${Math.ceil(s.price / 2)} chacun</small></button></div>
          <div class="row"><button class="big" data-yes>🤝 Oui, on plante ensemble !</button><button class="secondary" data-no>Non</button></div>`;
      } else if (prop && prop.by === me.role && prop.i === sel && tog) {
        panel = `<h4>En attente de ${esc(them)}… 🌱</h4><p class="muted">${esc(them)} doit accepter ta graine.</p><button class="secondary" data-no>Annuler</button>`;
      } else {
        panel = `<h4>Parcelle ${cur.i + 1} : que plante-t-on ?</h4>${same ? `<p class="small gd-duo">🤝 Vous êtes tous les deux ici : la graine coûte moitié prix chacun et la plante est soignée par vous deux dès le départ (récolte double) !</p>` : ''}<div class="seed-list">${SEEDS.map((s) => {
          const lock = s.lv > lvl;
          return `<button class="seed ${lock ? 'lock' : ''}" data-seed="${s.id}" ${lock ? 'disabled' : ''}><i>${produceSVG(s.id)}</i><b>${s.name}</b>
            <small>${lock ? `🔒 niveau ${s.lv}` : `${s.h} h · 🪙 ${same ? `${Math.ceil(s.price / 2)} chacun` : s.price}`}</small><em>${s.safe ? '🐱 pour Orange' : '🛒 à vendre'}${s.both ? ' · à deux' : ''}</em></button>`;
        }).join('')}</div>`;
      }
    } else if (cur) {
      const st = cur.st, s = st.seed, care = cur.p.care || {};
      panel = `<h4>${s.name} · ${st.ready ? 'prêt à récolter ! 🧺' : `${Math.floor(st.prog * 100)} %`}</h4>
        <div class="gd-info"><span>${st.wet ? `💧 arrosé (encore ${Math.ceil(st.wetLeft / 3.6e6 * 10) / 10} h)` : '🥀 a soif : la plante ne pousse plus !'}</span>
        ${st.weeds ? `<span>🌿 ${st.weeds} mauvaise${st.weeds > 1 ? 's' : ''} herbe${st.weeds > 1 ? 's' : ''}${st.weeds >= 2 ? ' (pousse ralentie)' : ''}</span>` : ''}
        ${st.slugs ? '<span>🐌 des limaces mangent les feuilles !</span>' : ''}
        <span>${st.both ? '💞 Soignée par vous deux : récolte double !' : `Soignée par ${care.a || care.b ? who(care.a ? 'a' : 'b') : 'personne'}${s.both ? ` · il faut que vous vous en occupiez tous les deux` : ` · si ${esc(them)} s’en occupe aussi : récolte double`}`}</span>
        ${same ? '<span class="gd-duo">🤝 Vous êtes ici tous les deux : chaque geste compte pour vous deux !</span>' : ''}</div>
        <div class="row gd-acts">
          <button data-do="water" ${st.wet && st.wetLeft > 3.6e6 ? 'class="secondary"' : ''}>💧 Arroser</button>
          ${st.weeds ? '<button data-do="weed">🌿 Désherber</button>' : ''}
          ${st.slugs ? '<button data-do="slug">🐌 Enlever les limaces</button>' : ''}
          ${st.ready ? '<button class="big" data-do="harvest">🧺 Récolter</button>' : ''}
          <button class="secondary" data-do="dig">${digSure === sel ? 'Vraiment l’arracher ?' : 'Arracher'}</button></div>`;
    }
    const bar = `<div class="gd-duo-bar">${faceOf(me.role)}<span>${tog ? `<b>${esc(them)} est au potager avec toi 💞</b><small>${ts != null && ts >= 0 ? (ts === sel ? 'sur la même parcelle que toi' : ts === wildIdx ? 'sur la friche 🪨' : `sur la parcelle ${ts + 1}`) : 'se promène dans le jardin'}</small>` : `<b>${esc(them)} n’est pas là</b><small>Chacun peut jardiner quand il veut… ou ensemble !</small>`}</span>${tog ? `<div class="gd-them">${faceOf(o)}</div>` : `<button data-inv>💌 Inviter</button>`}</div>`;
    const tag = (i) => `${sel === i ? `<em class="gd-me" style="background:${col(me.role)}">toi</em>` : ''}${ts === i ? `<em class="gd-other" style="background:${col(o)}">${esc(them)}</em>` : ''}`;
    const html = `<div class="gpanel potager">${bar}
      <div class="gd-decor">${gardenDecor(lvl)}</div>
      <div class="gd-lvl"><b>Niveau ${lvl}</b><progress max="100" value="${next ? ((xp - prev) / (next - prev)) * 100 : 100}"></progress><small>${next ? `${xp - prev} / ${next - prev}` : 'max'}</small></div>
      <p class="small muted center">${ready ? `🧺 ${ready} récolte${ready > 1 ? 's' : ''} prête${ready > 1 ? 's' : ''} !` : 'Arrosez, désherbez et récoltez, seul ou à deux.'} ${next ? `Prochain niveau : ${plotsFor(lvl + 1) > plotsFor(lvl) ? `${plotsFor(lvl + 1) - plotsFor(lvl)} parcelle${plotsFor(lvl + 1) - plotsFor(lvl) > 1 ? 's' : ''} de plus` : 'plus beau jardin'}${SEEDS.some((s) => s.lv === lvl + 1) ? ' + nouvelles graines' : ''}.` : ''}</p>
      <div class="gd-grid" style="grid-template-columns:repeat(${n + 1 > 9 ? 4 : n + 1 > 4 ? 3 : 2},1fr)">${plots.map(({ i, st }) => `<button class="plot ${sel === i ? 'sel' : ''} ${ts === i ? `them them-${o}` : ''} ${st?.ready ? 'ready' : ''}" data-p="${i}">${tag(i)}${plotSVG(st)}<span>${st ? (st.ready ? 'Prêt !' : `${st.seed.name} ${Math.floor(st.prog * 100)}%`) : 'Vide'}</span>${st && !st.wet ? '<i class="thirst">💧?</i>' : ''}</button>`).join('')}${wildIdx >= 0 ? `<button class="plot wild ${sel === wildIdx ? 'sel' : ''} ${ts === wildIdx ? `them them-${o}` : ''}" data-p="${wildIdx}">${tag(wildIdx)}<div id="gd-wild"></div><span>Friche 🪨 à deux</span></button>` : ''}</div>
      <div class="gd-panel">${panel}</div>
      <button class="secondary" id="gd-all">💧 Arroser tout le jardin</button></div>`;
    if (html !== lastHtml) { if (window.__gdDbg) (window.__gdh ||= []).push([lastHtml, html]); lastHtml = html; root.innerHTML = html; bind(); }
    // la friche se met à jour sur place (sinon le bouton bougerait sous le doigt)
    if (wildIdx >= 0) {
      const k = 'w' + wildIdx, pr = clrProg(k), c = L().clr?.[k] || {}, stage = Math.min(4, Math.floor(pr / 25)) + ':' + (pr > 0);
      const w = root.querySelector('#gd-wild'); if (w && w.dataset.s !== stage) { w.dataset.s = stage; w.innerHTML = wildSVG(Math.floor(pr / 25) * 25 || (pr > 0 ? 5 : 0)); }
      const bar = root.querySelector('#gd-clr-bar'); if (bar) bar.style.width = `${pr}%`;
      const nn = root.querySelector('#gd-clr-n'), t = `<b style="color:${col(me.role)}">Toi ${Math.min(CLR_TAPS, Math.max(c[me.role] || 0, tapKey === k ? myTaps : 0))}/${CLR_TAPS}</b> · <b style="color:${col(o)}">${esc(them)} ${Math.min(CLR_TAPS, c[o] || 0)}/${CLR_TAPS}</b>`;
      if (nn && nn.innerHTML !== t) nn.innerHTML = t;
    }
  };
  const bind = () => {
    root.querySelectorAll('[data-p]').forEach((b) => (b.onclick = () => setSel(+b.dataset.p === sel ? null : +b.dataset.p)));
    root.querySelectorAll('[data-inv]').forEach((b) => (b.onclick = () => { sendInv('garden'); toast(`Invitation au potager envoyée à ${them} 💌`); }));
    root.querySelectorAll('[data-seed]').forEach((b) => (b.onclick = () => {
      const s = SEEDS.find((x) => x.id === b.dataset.seed);
      if (sameSpot()) {
        if (coinsOf(me.role) < Math.ceil(s.price / 2)) return toast(`Il te faut ${Math.ceil(s.price / 2)} pièces 🪙`);
        live('prop', { by: me.role, seed: s.id, i: sel, at: tick(), lt: Date.now() }); toast(`Proposé à ${them} 🌱`); return;
      }
      if (coinsOf(me.role) < s.price) return toast(`Il te faut ${s.price} pièces pour cette graine 🪙`);
      store.updateCouple(me.code, { coins: { [me.role]: coinsOf(me.role) - s.price } });
      save({ plots: { [sel]: { s: s.id, at: Date.now(), t: Date.now(), g: 0, w: Date.now(), wd: Date.now(), sl: Date.now(), by: me.role, care: { [me.role]: Date.now() } } } });
      addLog(`a planté ${s.name.toLowerCase()} au potager 🌱`); tell(`plante ${s.name.toLowerCase()} 🌱`); toast(`${s.name} planté${s.id === 'carrot' ? 'e' : ''} et arrosé 💧`);
    }));
    root.querySelector('[data-yes]')?.addEventListener('click', () => {
      const pr = L().prop, s = SEEDS.find((x) => x.id === pr?.seed); if (!s || pr.i !== sel) return;
      const half = Math.ceil(s.price / 2), now = Date.now();
      if (coinsOf(me.role) < half) return toast(`Il te faut ${half} pièces 🪙`);
      store.updateCouple(me.code, { coins: { a: coinsOf('a') - half, b: coinsOf('b') - half }, potager: { plots: { [sel]: { s: s.id, at: now, t: now, g: 0, w: now, wd: now, sl: now, by: 'ab', care: { a: now, b: now } } } } });
      live('prop', null); tell(`a dit oui : ${s.name.toLowerCase()} planté ensemble 🤝`);
      addLog(`et ${them} ont planté ${s.name.toLowerCase()} ensemble 🤝🌱`); toast(`${s.name} planté à deux 💞 Récolte double assurée !`);
    });
    root.querySelector('[data-no]')?.addEventListener('click', () => { const pr = L().prop; live('prop', null); if (pr?.by === o) tell('préfère une autre graine 🙈'); draw(); });
    root.querySelector('[data-clr]')?.addEventListener('click', (e) => {
      const k = e.currentTarget.dataset.clr; if (!sameSpot()) return;
      if (tapKey !== k) { tapKey = k; myTaps = L().clr?.[k]?.[me.role] || 0; }
      myTaps++; live(`clr/${k}/${me.role}`, myTaps); navigator.vibrate?.(12); draw();
    });
    root.querySelectorAll('[data-do]').forEach((b) => (b.onclick = () => {
      const i = sel, p = P().plots?.[i], st = plotNow(p); if (!st) return;
      const k = b.dataset.do, now = Date.now(), duo = sameSpot();
      const touch = (ch) => { let q = touchPlot(p, me.role, ch); if (duo) q = touchPlot(q, o, {}); return q; }; // à deux sur la même parcelle : le geste compte pour les deux
      if (k === 'water') { save({ plots: { [i]: touch({ w: now }) } }); toast(duo ? 'Arrosé à deux 💧💞' : 'Arrosé 💧'); tell(`arrose ${st.seed.name.toLowerCase()} 💧`); }
      if (k === 'weed') { save({ plots: { [i]: touch({ wd: now }) } }); toast(duo ? 'Désherbé à deux 🌿💞' : 'Mauvaises herbes arrachées 🌿'); tell('arrache les mauvaises herbes 🌿'); }
      if (k === 'slug') { save({ plots: { [i]: touch({ sl: now }) } }); toast('Ouste les limaces ! 🐌'); tell('chasse les limaces 🐌'); }
      if (k === 'dig') { if (digSure !== i) { digSure = i; lastHtml = ''; draw(); return; } digSure = null; save({ plots: { [i]: { s: null } } }); tell(`a arraché la parcelle ${i + 1}`); }
      if (k === 'harvest') harvest(i, p, st);
    }));
    root.querySelector('#gd-all').onclick = () => {
      const pg = P(), now = Date.now(), patch = {};
      for (let i = 0; i < plotsFor(gardenLevel(pg.xp || 0)) + extraOf(pg); i++) { const p = pg.plots?.[i]; if (plotNow(p)) patch[i] = touchPlot(p, me.role, { w: now }); }
      if (!Object.keys(patch).length) return toast('Rien à arroser : plantez des graines !');
      save({ plots: patch }); addLog('a arrosé tout le potager 💧'); tell('arrose tout le jardin 💧'); toast('Tout le jardin est arrosé 💧');
    };
  };
  const harvest = (i, p, st) => {
    const s = st.seed, count = s.n * (st.both ? 2 : 1), xp0 = P().xp || 0, gain = Math.round(s.xp * (st.both ? 1.5 : 1)), lv0 = gardenLevel(xp0), lv1 = gardenLevel(xp0 + gain);
    const patch = { potager: { xp: xp0 + gain, plots: { [i]: { s: null } }, picked: { [s.id]: (P().picked?.[s.id] || 0) + count } } };
    let txt;
    if (s.safe) { patch.pantry = { ['g_' + s.id]: (couple.pantry?.['g_' + s.id] || 0) + count }; txt = `${count} ${s.name.toLowerCase()} dans le garde-manger d’Orange 🐱`; }
    else { patch.coins = { [me.role]: coinsOf(me.role) + s.sell * count }; txt = `${s.name} : pas pour Orange (${s.why}). Vendu au marché : +${s.sell * count} pièces 🪙`; }
    store.updateCouple(me.code, patch);
    if (s.love) { giveLove('a', 5); giveLove('b', 5); }
    addLog(`a récolté ${count} ${s.name.toLowerCase()}${st.both ? ' (cultivé à deux 💞)' : ''} 🧺`); tell(`récolte ${count} ${s.name.toLowerCase()} 🧺`);
    ask(st.both ? 'Récolte double ! 💞' : 'Belle récolte ! 🧺', null, `${txt}. +${gain} points de jardin.${lv1 > lv0 ? ` 🎉 Le jardin passe au niveau ${lv1} !` : ''}`);
    setSel(null);
  };
  // Ce qui arrive en direct : gestes de l'autre, friche déblayée
  const onLive = () => {
    if (openId !== 'garden') return;
    const a = L().act?.[o];
    if (a && a.at > lastActSeen) { lastActSeen = a.at; if (together()) toast(`${them} ${a.t}`); }
    const pg = P(), lvl = gardenLevel(pg.xp || 0), extra = extraOf(pg), wildIdx = extra < lvl ? plotsFor(lvl) + extra : -1;
    if (wildIdx >= 0 && me.role === 'a' && clrProg('w' + wildIdx) >= 100 && !pg.cleared?.['w' + wildIdx] && clearingDone !== wildIdx) {
      clearingDone = wildIdx;
      store.updateCouple(me.code, { potager: { cleared: { ['w' + wildIdx]: Date.now() }, xp: (pg.xp || 0) + 30 } });
      live(`clr/w${wildIdx}`, null); live('done', { t: 'clr', i: wildIdx, at: tick() });
      addLog(`et ${them} ont déblayé une friche ensemble ⛏️ : nouvelle parcelle !`);
    }
    const d = L().done;
    if (d && d.at > (onLive.seen || 0)) { onLive.seen = d.at; if (d.t === 'clr') { ask('Friche déblayée ! ⛏️💞', null, 'Bravo à vous deux : une nouvelle parcelle est prête à planter. +30 points de jardin.'); if (sel === d.i) setSel(d.i); } }
    draw();
  };
  let clearingDone = null;
  onLive.seen = L().done?.at || 0; lastActSeen = Math.max(lastActSeen, L().act?.[o]?.at || 0);
  draw();
  gardenRedraw = draw; gardenLive = onLive;
  clearInterval(openGarden.t); openGarden.t = setInterval(() => { if (openId === 'garden') { lastHtml = ''; draw(); } else clearInterval(openGarden.t); }, 30000);
  clearInterval(openGarden.t2); openGarden.t2 = setInterval(() => (openId === 'garden' ? draw() : clearInterval(openGarden.t2)), 1000); // présence de l'autre qui part
}
// La friche : cailloux et ronces, qui disparaissent pendant qu'on déblaie
function wildSVG(prog) {
  const S = 'stroke="#141014" stroke-width="3" stroke-linejoin="round"', k = Math.max(0, 1 - prog / 100);
  const rocks = [[24, 70, 13], [60, 66, 16], [80, 78, 10], [40, 82, 9]].filter((_, i) => i / 4 < k + 0.01).map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.75}" fill="#a39a92" ${S}/>`).join('');
  const bram = [[18, 58], [50, 50], [78, 56], [34, 46]].filter((_, i) => i / 4 < k + 0.01).map(([x, y]) => `<path d="M${x} ${y + 20} q-10 -16 2 -26 M${x} ${y + 20} q12 -14 4 -28" fill="none" stroke="#5c7a24" stroke-width="4" stroke-linecap="round"/><circle cx="${x + 3}" cy="${y - 6}" r="3" fill="#7a2a5a"/>`).join('');
  return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="56" width="92" height="40" rx="14" fill="#9c8a6a" ${S}/>${bram}${rocks}${prog > 0 ? `<rect x="10" y="10" width="${80 * prog / 100}" height="8" rx="4" fill="#ffd54d" ${S}/>` : ''}</svg>`;
}
let gardenLive = null;
let gardenRedraw = null;


// ---------------- Pièces, supermarché et garde-manger ----------------
const coinsOf = (r) => couple?.coins?.[r] ?? 30;
function renderPantry() {
  const pan = couple.pantry || {};
  const items = FOODS.filter((f) => (pan[f.id] || 0) > 0);
  $('#pantry').innerHTML = items.length
    ? items.map((f) => `<button class="food" data-f="${f.id}"><i>${foodSVG(f)}</i><span>${f.name}</span><em>×${pan[f.id]}</em></button>`).join('')
    : '<p class="muted">Le garde-manger est vide… Gagne des jeux pour avoir des pièces et va au supermarché !</p>';
  $$('#pantry [data-f]').forEach((b) => (b.onclick = () => feed(FOODS.find((f) => f.id === b.dataset.f))));
}
const TRAPS = [
  { txt: 'Une souris coquine a échangé la gamelle contre un piment 🌶️ !', log: 'une souris a mis un piment dans la gamelle' },
  { txt: 'Le paquet était périmé… Orange a mal au ventre 🤢', log: 'la nourriture était périmée' },
  { txt: 'Quelqu’un avait versé du sel dedans ! Orange recrache tout 😖', log: 'il y avait du sel dans la gamelle' },
  { txt: 'Un pigeon a volé la nourriture juste avant qu’Orange la mange 🐦', log: 'un pigeon a volé la nourriture' },
];
function feed(f) {
  const p = couple.pet, s = petNow(p), n = (couple.pantry?.[f.id] || 0);
  if (n <= 0) return;
  if (s.asleep) return toast(`Chut ! ${petName()} dort 😴 Il mangera à son réveil.`);
  store.updateCouple(me.code, { pantry: { [f.id]: n - 1 } });
  // Parfois, un piège : le parent donne sans le savoir quelque chose de mauvais
  // Les pièges tombent aussi souvent pour les deux parents : au hasard (15 %), et au plus tard au 6e repas sans piège
  const since = couple.trapN?.[me.role] || 0;
  if (!f.junk && (Math.random() < 0.15 || since >= 5)) {
    const trap = TRAPS[Math.floor(Math.random() * TRAPS.length)];
    store.updateCouple(me.code, { pantry: { [f.id]: n - 1 }, trapN: { [me.role]: 0 } });
    petSet({ food: s.food - 15, joy: s.joy - 10 });
    giveLove(me.role, -8);
    addLog(`s'est fait piéger : ${trap.log} 😿`);
    ask('Oh non, un piège !', null, `${trap.txt} Orange a encore plus faim… et il t'aime un peu moins aujourd'hui (-8 ❤️).`);
    const big = $('#pet-big'); big.classList.remove('shrink'); void big.offsetWidth; big.classList.add('shrink');
    return;
  }
  if (!f.junk) store.updateCouple(me.code, { trapN: { [me.role]: since + 1 } });
  if (f.junk) {
    giveLove(me.role, -6);
    // la malbouffe fait reculer sa croissance
    store.updateCouple(me.code, { pet: { lag: (p.lag || 0) + 1 } }); // sa croissance recule d'un jour
    petSet({ food: s.food + f.food, ...(f.joy ? { joy: s.joy + f.joy } : {}) });
    addLog(`a donné ${f.name.toLowerCase()} à Orange… il a rapetissé 😿`);
    toast(`Orange adore… mais il a rapetissé (un jour de croissance en moins) et il t'aime un peu moins (-6 ❤️) ! ${f.junk}`);
    const big = $('#pet-big'); big.classList.remove('shrink'); void big.offsetWidth; big.classList.add('shrink');
    return;
  }
  petSet({ food: s.food + f.food, ...(f.joy ? { joy: s.joy + f.joy } : {}) }, s.food < 90 ? 6 : 2);
  addLog(`a donné ${f.name.toLowerCase()} à Orange`); markCare('fed');
  giveLove(me.role, s.food < 90 ? 4 : 1);
  // petite animation : l'aliment vole jusqu'à Orange
  const fx = $('#eat-fx'); fx.innerHTML = `<i>${foodSVG(f)}</i>`; fx.classList.remove('go'); void fx.offsetWidth; fx.classList.add('go');
  $('#pet-big').classList.remove('munch'); void $('#pet-big').offsetWidth; $('#pet-big').classList.add('munch');
}
function setupShop() {
  $('#btn-shop').onclick = () => { renderShop(); $('#shop').classList.remove('hidden'); };
  $('#shop-close').onclick = () => $('#shop').classList.add('hidden');
}
function renderShop() {
  $('#shop-grid').innerHTML = FOODS.filter((f) => !f.garden).map((f) => `<button class="sitem" data-f="${f.id}"><i>${foodSVG(f)}</i><b>${f.name}</b>
    <span class="price"><i class="coin">${coinSVG()}</i>${f.price}</span></button>`).join('');
  $$('#shop-grid [data-f]').forEach((b) => (b.onclick = () => buy(FOODS.find((f) => f.id === b.dataset.f))));
}
async function buy(f) {
  if (!f.ok) {
    addLog(`a voulu acheter ${f.name.toLowerCase()} 😾`);
    return ask("T'es pas un bon parent !", null, `${f.name} ? ${f.why} Orange compte sur toi, choisis autre chose.`);
  }
  if (coinsOf(me.role) < f.price) return toast('Pas assez de pièces… Gagne des jeux pour en avoir plus !');
  await store.updateCouple(me.code, { coins: { [me.role]: coinsOf(me.role) - f.price }, pantry: { [f.id]: (couple.pantry?.[f.id] || 0) + 1 } });
  addLog(`a acheté ${f.name.toLowerCase()} pour Orange${f.junk ? ' 😾' : ''}`);
  if (f.junk) return ask("T'es pas un bon parent !", null, `${f.name} ? ${f.junk} Tu peux le prendre quand même… mais s'il en mange, Orange va rapetisser (sa croissance recule d'un jour) !`);
  toast(`${f.name} ajouté au garde-manger !`);
}


// ---------------- Faux copain (mode « Essayer toute seule ») ----------------
// Il réagit tout seul : réchauffe l'œuf, donne son humeur, envoie un dessin, joue ses tours de duel.
const botBusy = new Set();
function botLater(key, ms, fn) {
  if (botBusy.has(key)) return;
  botBusy.add(key);
  setTimeout(async () => { try { await fn(); } finally { botBusy.delete(key); } }, ms);
}
function botDrawing() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 360;
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 360, 360);
  g.strokeStyle = '#ff5c8a'; g.lineWidth = 10; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  for (let i = 0; i <= 60; i++) { const t = (i / 60) * 2 * Math.PI; const x = 180 + 110 * Math.sin(t) ** 3, y = 170 - (90 * Math.cos(t) - 35 * Math.cos(2 * t) - 14 * Math.cos(3 * t) - 7 * Math.cos(4 * t)); i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke(); g.fillStyle = '#3b2a35'; g.font = 'bold 34px system-ui'; g.textAlign = 'center'; g.fillText('coucou toi', 180, 330);
  return cv.toDataURL('image/jpeg', 0.6);
}
function botItem(gm) {
  if (gm.id === 'quiz') return { qs: [['Mon plat préféré ?', ['Pizza', 'Sushi', 'Poulet braisé', 'Pâtes']], ['Plutôt…', ['Mer', 'Montagne', 'Ville', 'Campagne']], ['Ma saison préférée ?', ['Printemps', 'Été', 'Automne', 'Hiver']], ['Mon dessert préféré ?', ['Glace', 'Gâteau au chocolat', 'Crêpes', 'Fruits']], ['Le soir idéal ?', ['Film sous la couette', 'Resto', 'Soirée entre potes', 'Jeux vidéo']]].map(([q, opts]) => ({ q, opts, ans: Math.floor(Math.random() * 4) })) };
  const cv = document.createElement('canvas'); cv.width = cv.height = 320;
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 320); g.strokeStyle = '#141014'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.arc(160, 160, 60, 0, 7); g.stroke();
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; g.beginPath(); g.moveTo(160 + 80 * Math.cos(a), 160 + 80 * Math.sin(a)); g.lineTo(160 + 115 * Math.cos(a), 160 + 115 * Math.sin(a)); g.stroke(); }
  return { img: cv.toDataURL('image/jpeg', 0.7), word: 'soleil', choices: ['lune', 'soleil', 'fleur', 'ballon'] };
}
function botTick() {
  const B = other(me.role), p = couple.pet;
  if (p.warm?.[me.role] && !p.warm?.[B]) botLater('warm', 2500, () => { store.updateCouple(me.code, { pet: { warm: { [B]: true } } }); botLog("a réchauffé l'œuf 🔥"); });
  if (!couple.moods?.[today()]?.[B]) botLater('mood', 4000, () => store.updateCouple(me.code, { moods: { [today()]: { [B]: { m: 1, note: 'Hâte de te voir', at: Date.now() } } } }));
  const myD = couple.drawings?.[me.role];
  if (myD?.at && couple.drawReact?.[me.role]?.at !== myD.at) botLater('react', 3000, () => store.updateCouple(me.code, { drawReact: { [me.role]: { at: myD.at, e: '😍', t: 'Trop beau mon cœur', when: Date.now() } } }));
  if (!couple.drawings?.[B]) botLater('draw', 6000, () => { const img = botDrawing().img || botDrawing(), at = Date.now(); store.addDrawHist(me.code, { by: B, img, at }); return store.updateCouple(me.code, { drawings: { [B]: { img, at } } }); });
  for (const gm of GAMES) {
    const d = duel(gm.id), mine = d[me.role], his = d[B];
    if (gm.type === 'score' && mine?.score != null && his?.score == null)
      botLater('g' + gm.id, 2500, () => {
        const base = mine.score || (gm.low ? 400 : 3);
        const sc = Math.max(0, Math.round(base * (0.6 + Math.random() * 0.8)));
        return submitScore(gm, sc, B);
      });
    if (gm.type === 'exchange') {
      if (!his?.item) botLater('i' + gm.id, 1500, () => store.updateCouple(me.code, { duels: { [gm.id]: { [B]: { item: botItem(gm), score: null } } } }));
      else if (mine?.item && his.score == null)
        botLater('s' + gm.id, 3000, () => submitScore(gm, gm.id === 'quiz' ? Math.floor(Math.random() * 6) : Math.round(Math.random() * 120), B));
    }
    if (gm.type === 'morpion' && d.board && d.turn === B)
      botLater('morpion', 900, () => morpionMove(morpionBot(d.board.length === MP_EMPTY.length ? d.board : MP_EMPTY, B), B));
  }
}
function botLog(what) {
  const log = [{ who: other(me.role), what, at: Date.now() }, ...(couple.log || [])].slice(0, 20);
  store.updateCouple(me.code, { log });
}

// ---------------- Émotions ----------------
const MOODS = [['😄', 'Super'], ['🙂', 'Bien'], ['😐', 'Bof'], ['😔', 'Triste'], ['😡', 'Énervé·e']];
const face = (m, cls = 'mface') => `<i class="${cls}">${moodFace(m)}</i>`;
let pickedMood = null, moodDay = null; // moodDay : null = aujourd'hui, sinon la date d'hier (oubli : on a jusqu'au soir du lendemain)
const yesterday = () => today(new Date(Date.now() - 864e5));
const missedYesterday = () => !!couple && !couple.moods?.[yesterday()]?.[me.role];
function renderMoodDay() {
  const box = $('#mood-day'); if (!box || !couple) return;
  if (moodDay && (moodDay !== yesterday() || !missedYesterday())) moodDay = null; // minuit passé, ou déjà rempli
  const miss = missedYesterday(), doneToday = !!couple.moods?.[today()]?.[me.role];
  if (miss && doneToday && !moodDay) moodDay = yesterday();
  box.classList.toggle('hidden', !miss);
  if (miss) {
    const h = `<p class="small">Tu as oublié de dire ton humeur d’hier 💭 Tu peux encore le faire jusqu’à ce soir minuit.</p>
      <div class="row"><button data-d="today" class="${moodDay ? 'secondary' : ''}">Aujourd’hui</button><button data-d="yest" class="${moodDay ? '' : 'secondary'}">Hier</button></div>`;
    if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h;
      box.querySelector('[data-d=today]').onclick = () => { moodDay = null; renderMoodDay(); };
      box.querySelector('[data-d=yest]').onclick = () => { moodDay = yesterday(); renderMoodDay(); }; }
  }
  $('#mood-title').textContent = moodDay ? 'Comment tu te sentais hier ?' : 'Comment tu te sens aujourd’hui ?';
  $('#mood-note').placeholder = moodDay ? 'Un mot sur ta journée d’hier (facultatif)' : 'Un mot sur ta journée (facultatif)';
}
function setupMood() {
  $('#mood-pick').innerHTML = MOODS.map(([e, l], i) => `<button data-m="${i}" title="${l}">${face(i, 'mbig')}<span>${l}</span></button>`).join('');
  $$('#mood-pick button').forEach((b) => (b.onclick = () => {
    pickedMood = +b.dataset.m;
    $$('#mood-pick button').forEach((x) => x.classList.toggle('selected', x === b));
  }));
  $('#btn-mood').onclick = async () => {
    if (pickedMood === null) return toast('Choisis une humeur 🙂');
    const d = moodDay && moodDay === yesterday() ? moodDay : today();
    await store.updateCouple(me.code, { moods: { [d]: { [me.role]: { m: pickedMood, note: $('#mood-note').value.trim(), at: Date.now(), ...(d !== today() ? { late: 1 } : {}) } } } });
    $('#mood-note').value = ''; pickedMood = null; $$('#mood-pick button').forEach((x) => x.classList.toggle('selected', false));
    toast(d !== today() ? 'Humeur d’hier enregistrée 💛' : 'Humeur enregistrée 💛');
    pushOther(`${myName()} a partagé son humeur`, `${MOODS[couple.moods?.[d]?.[me.role]?.m ?? 1]?.[1] || ''}${couple.moods?.[d]?.[me.role]?.note ? ` · « ${couple.moods[d][me.role].note} »` : ''}`, 'mood');
    moodDay = null; renderMoodDay();
  };
  $('#notif-info').textContent = "Le rappel automatique du soir s'activera quand l'app sera mise en ligne.";
}
function renderMoods(myName, theirName) {
  const days = [...Array(7)].map((_, i) => today(new Date(Date.now() - i * 864e5)));
  const cell = (e) => (e ? face(e.m) + (e.note ? ` <span class="muted small">« ${esc(e.note)} »</span>` : '') : '<span class="muted">–</span>');
  $('#mood-history').innerHTML = days.map((d, i) => {
    const m = couple.moods?.[d] || {};
    const label = i === 0 ? "Aujourd'hui" : i === 1 ? 'Hier' : new Date(d).toLocaleDateString('fr-FR', { weekday: 'long' });
    return `<div class="hist-day"><b>${label}</b><span>${myName} ${cell(m[me.role])}<br>${theirName || "L'autre"} ${cell(m[other(me.role)])}</span></div>`;
  }).join('');
  const t = couple.moods?.[today()] || {};
  $('#home-mood').innerHTML = `<h3>Humeurs du jour</h3><p>${myName} : ${cell(t[me.role])}</p><p>${theirName || "L'autre"} : ${cell(t[other(me.role)])}</p>`
    + (t[me.role] ? '' : `<button class="secondary" onclick="document.querySelector('[data-tab=mood]').click()">Dire mon humeur</button>`)
    + (missedYesterday() ? `<p class="small muted">💭 Tu as oublié hier : tu as jusqu’à ce soir minuit pour le dire.</p>${t[me.role] ? `<button class="secondary" onclick="document.querySelector('[data-tab=mood]').click()">Dire mon humeur d’hier</button>` : ''}` : '');
  renderMoodDay();
}
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------------- Dessin ----------------
function setupDraw() {
  const cv = $('#canvas'), ctx = cv.getContext('2d');
  const palette = ['#3b2a35', '#ff7aa2', '#ff4d4d', '#ffb347', '#ffe04d', '#7fd6c2', '#6aa9ff', '#b388ff', '#ffffff'];
  let color = palette[0], size = 4, strokes = [], cur = null;
  $('#colors').innerHTML = palette.map((c) => `<button style="background:${c}" data-c="${c}"></button>`).join('');
  $$('#colors button').forEach((b) => (b.onclick = () => {
    color = b.dataset.c; $$('#colors button').forEach((x) => x.classList.toggle('selected', x === b));
  }));
  $('#colors button').classList.add('selected');
  const sizes = [[4, '✏️ Fin'], [10, '🖍️ Moyen'], [22, '🖌️ Gros']];
  $('#btn-size').onclick = () => {
    const i = (sizes.findIndex((s) => s[0] === size) + 1) % sizes.length;
    size = sizes[i][0]; $('#btn-size').textContent = sizes[i][1];
  };
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
  function redraw() {
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const s of strokes) {
      ctx.strokeStyle = s.color; ctx.lineWidth = s.size; ctx.beginPath();
      s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]);
      ctx.stroke();
    }
  }
  cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); cur = { color, size, pts: [pos(e)] }; strokes.push(cur); redraw(); };
  cv.onpointermove = (e) => { if (cur) { cur.pts.push(pos(e)); redraw(); } };
  cv.onpointerup = cv.onpointercancel = () => (cur = null);
  $('#btn-undo').onclick = () => { strokes.pop(); redraw(); };
  $('#btn-clear').onclick = () => { strokes = []; redraw(); };
  $('#btn-send').onclick = async () => {
    if (!strokes.length) return ($('#draw-msg').textContent = 'Dessine quelque chose d\'abord 🙂');
    const img = cv.toDataURL('image/jpeg', 0.6), at = Date.now();
    await store.updateCouple(me.code, { drawings: { [me.role]: { img, at } } });
    store.addDrawHist(me.code, { by: me.role, img, at });
    pushOther('🎨 Nouveau dessin', `${myName()} t’a envoyé un dessin`, 'draw');
    $('#draw-msg').textContent = 'Envoyé ! 💌 Ça apparaît sur son écran d\'accueil de l\'app.';
  };
  redraw();
  $('#btn-hist').onclick = showDrawHist;
}

// ---------------- Les mots d'Orange : les mots de VOTRE journée ----------------
function todayWords() {
  if (!couple) return [];
  const P = (r) => (r === 'a' ? 'Maman' : 'Papa'), start = new Date(); start.setHours(0, 0, 0, 0);
  const out = [], seen = new Set(), add = (icon, clue, word) => { const k = word.toUpperCase(); if (!seen.has(k)) { seen.add(k); out.push([icon, clue, word]); } };
  for (const e of (couple.log || []).filter((x) => x.at >= start.getTime())) {
    const m = /a donné (.+?) à Orange/.exec(e.what || '');
    if (m && !/bain/.test(m[1])) { const w = m[1].replace(/^(des|du|de la|de l'|le|la|les|un|une)\s+/i, '').split(/\s+/)[0]; add('🍽️', `Aujourd’hui, ${P(e.who)} a donné ça à manger à Orange`, w); }
    else if (/bain|lavé/.test(e.what || '')) add('🛁', `Aujourd’hui, ${P(e.who)} a donné un… à Orange`, 'bain');
    else if (/balle/.test(e.what || '')) add('🎾', `Aujourd’hui, Orange a joué à la… avec ${P(e.who)}`, 'balle');
  }
  const md = couple.moods?.[today()] || {};
  for (const r of ['a', 'b']) if (md[r]?.m != null) { const w = ['super', 'bien', 'bof', 'triste', r === 'a' ? 'énervée' : 'énervé'][md[r].m]; if (w) add(['😄', '🙂', '😐', '😔', '😡'][md[r].m], `Aujourd’hui, ${P(r)} se sent…`, w); }
  const name = couple.pet?.name; if (name && name !== 'Orange') add('🐱', 'Le prénom de votre chat', name);
  return out.sort(() => Math.random() - 0.5);
}

// ---------------- Le petit chat ----------------
let curTab = 'home', chatMsgs = [], chatLiveSeen = {}, chatTypingSent = 0;
const chatReadKey = () => `chatRead_${me.code}_${me.role}`;
const CHAT_QUICK = ['❤️', '😘', '😂', '🥺', '🐱', '👍', 'Tu me manques', 'Je t’aime', 'On joue ?'];
function chatMerge(list) {
  const byId = new Map(chatMsgs.map((m) => [m.id, m]));
  for (const m of list) if (m?.id) byId.set(m.id, { ...byId.get(m.id), ...m, pending: false });
  chatMsgs = [...byId.values()].filter((m) => !couple?.chatDel?.[m.id]).sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1));
  renderChat();
}
function setupChat() {
  store.chatWatch(me.code, (list) => {
    const known = new Set(chatMsgs.filter((m) => !m.pending).map((m) => m.id));
    chatMsgs = chatMsgs.filter((m) => m.pending && !list.some((x) => x.id === m.id)); // on garde mes messages pas encore enregistrés
    chatMerge(list);
    const fresh = list.filter((m) => m.by !== me.role && !known.has(m.id) && m.at > +(localStorage.getItem(chatReadKey()) || 0));
    if (setupChat.ready && fresh.length) chatNotify(fresh[fresh.length - 1]);
    setupChat.ready = true;
  });
  $('#chat-quick').innerHTML = CHAT_QUICK.map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('');
  $$('#chat-quick [data-q]').forEach((b) => (b.onclick = () => chatSend(b.dataset.q)));
  $('#chat-form').onsubmit = (e) => { e.preventDefault(); const v = $('#chat-input').value.trim(); if (!v) return; $('#chat-input').value = ''; chatSend(v); $('#chat-input').focus(); };
  $('#chat-input').oninput = () => { if (Date.now() - chatTypingSent > 1500) { chatTypingSent = Date.now(); store.liveSet(me.code, `chat/typing/${me.role}`, Date.now()); } };
  setInterval(() => curTab === 'chat' && renderChatStatus(), 1000);
}
function chatSend(t) {
  const at = Math.max(Date.now(), (chatMsgs[chatMsgs.length - 1]?.at || 0) + 1), /* toujours après le dernier message : les 2 téléphones n'ont pas la même heure */ msg = { id: `${at.toString(36)}${me.role}${Math.random().toString(36).slice(2, 5)}`, by: me.role, t: String(t).slice(0, 400), at };
  chatMsgs.push({ ...msg, pending: true }); renderChat();
  store.liveSet(me.code, `sync/chat/${me.role}`, msg); // arrive tout de suite chez l'autre
  pushOther(`💬 ${myName()}`, t, 'chat');
  store.chatAdd(me.code, msg).then(() => { const m = chatMsgs.find((x) => x.id === msg.id); if (m) { m.pending = false; renderChat(); } });
  store.liveSet(me.code, `chat/typing/${me.role}`, 0); chatTypingSent = 0;
  localStorage.setItem(chatReadKey(), at); markChatRead();
}
function chatNotify(m) {
  if (!couple) return;
  if (curTab === 'chat' && !document.hidden) return markChatRead();
  notify(`💬 ${nameOf(m.by)} : ${m.t.length > 60 ? m.t.slice(0, 60) + '…' : m.t}`);
}
function markChatRead() {
  const last = chatMsgs.filter((m) => m.by !== me.role).pop();
  if (last) { localStorage.setItem(chatReadKey(), Math.max(last.at, +(localStorage.getItem(chatReadKey()) || 0))); if (markChatRead.sent !== last.id) { markChatRead.sent = last.id; store.liveSet(me.code, `chat/read/${me.role}`, last.id); } }
  renderChatBadge();
}
function chatOpened() { markChatRead(); renderChat(); setTimeout(() => { const l = $('#chat-list'); if (l) l.scrollTop = l.scrollHeight; }, 30); }
function chatLive(L) {
  if (!couple || !me) return;
  const o = other(me.role), m = L.sync?.chat?.[o];
  if (m?.id && !chatLiveSeen[m.id] && !chatMsgs.some((x) => x.id === m.id)) {
    chatLiveSeen[m.id] = 1;
    if (!couple?.chatDel?.[m.id]) { chatMerge([m]); if (setupChat.ready && m.at > +(localStorage.getItem(chatReadKey()) || 0) - 5000) chatNotify(m); }
    store.chatRefetch();
  }
  if (curTab === 'chat') { renderChatStatus(); if (m?.id && !document.hidden) markChatRead(); }
}
function renderChatBadge() {
  const read = +(localStorage.getItem(chatReadKey()) || 0), n = chatMsgs.filter((m) => m.by !== me.role && m.at > read).length;
  const b = $('#chat-badge'); if (!b) return; b.textContent = n > 9 ? '9+' : n; b.classList.toggle('hidden', !n || curTab === 'chat');
}
function renderChatStatus() {
  const o = other(me.role), L = liveState, on = isOnline(o), typing = fresh('ctype' + o, L.chat?.typing?.[o], 3500);
  $('#chat-status').textContent = on ? 'a l’app ouverte 🟢' : 'pas connecté(e) en ce moment';
  $('#chat-typing').textContent = `${nameOf(o)} écrit…`; $('#chat-typing').classList.toggle('hidden', !typing);
}
function renderChat() {
  renderChatBadge();
  if (!me || !couple || !$('#chat-list')) return;
  const o = other(me.role); $('#chat-them').textContent = nameOf(o);
  const face = faceOf(o); if ($('#chat-face').dataset.f !== face) { $('#chat-face').dataset.f = face; $('#chat-face').innerHTML = face; }
  const readId = liveState.chat?.read?.[o], readIdx = chatMsgs.findIndex((m) => m.id === readId);
  let lastDay = '', lastMine = -1; chatMsgs.forEach((m, i) => { if (m.by === me.role) lastMine = i; });
  const html = chatMsgs.slice(-150).map((m) => {
    const i = chatMsgs.indexOf(m), d = new Date(m.at), day = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    const sep = day !== lastDay ? `<p class="chat-day">${day}</p>` : ''; lastDay = day;
    const seen = i === lastMine && readIdx >= i ? '<em>Vu ✓✓</em>' : i === lastMine && m.pending ? '<em>envoi…</em>' : '';
    const big = /^\p{Extended_Pictographic}{1,3}$/u.test(m.t.replace(/️/g, ''));
    return `${sep}<div class="bub ${m.by === me.role ? 'me' : 'them'} ${big ? 'emo' : ''}" data-id="${esc(m.id)}"><span>${esc(m.t)}</span><i>${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</i>${seen}</div>`;
  }).join('') || `<p class="muted center">Écris le premier message à ${esc(nameOf(o))} 💌</p>`;
  const l = $('#chat-list'); if (l.dataset.h === html) return;
  const atBottom = l.scrollHeight - l.scrollTop - l.clientHeight < 80;
  l.dataset.h = html; l.innerHTML = html; if (atBottom || !l.dataset.once) { l.scrollTop = l.scrollHeight; l.dataset.once = 1; }
  l.querySelectorAll('.bub.me').forEach((b) => (b.onclick = () => {
    if (b.classList.contains('sure')) { const id = b.dataset.id; store.updateCouple(me.code, { chatDel: { [id]: 1 } }); store.chatDel(me.code, id); chatMsgs = chatMsgs.filter((m) => m.id !== id); renderChat(); toast('Message supprimé'); return; }
    l.querySelectorAll('.sure').forEach((x) => x.classList.remove('sure')); b.classList.add('sure'); setTimeout(() => b.classList.remove('sure'), 2500);
  }));
}

// ---------------- Les tours d'Orange sur l'écran d'accueil ----------------
// Un tour est appris quand il a été réussi 5 fois au Dressage (par l'un ou l'autre). Ensuite, on le fait faire avec le même geste en touchant Orange.
const TRICKS = { up: ['Saute', '⬆️', 'glisse vers le haut'], down: ['Assis', '⬇️', 'glisse vers le bas'], right: ['Roule', '➡️', 'glisse vers la droite'], left: ['Tourne', '⬅️', 'glisse vers la gauche'], tap: ['Donne la patte', '👆', 'touche-le'] };
const TRICK_NEED = 5;
const trickLearned = (k) => (couple?.tricks?.[k] || 0) >= TRICK_NEED;
let trickSeen = {};
function playTrick(k, who, want) {
  for (const el of [$('#pet-mini'), $('#pet-big')]) {
    const svg = el?.querySelector('svg'); if (!svg) continue;
    svg.classList.remove('tr-up', 'tr-down', 'tr-right', 'tr-left', 'tr-tap', 'tr-no'); void svg.getBoundingClientRect(); svg.classList.add('tr-' + k);
    clearTimeout(svg.__t); svg.__t = setTimeout(() => svg.classList.remove('tr-' + k), 1100);
    if (k === 'tap') { const p = document.createElement('i'); p.className = 'tr-paw'; p.textContent = '🐾'; el.appendChild(p); setTimeout(() => p.remove(), 1000); }
  }
  const name = petName(), say = k === 'no' ? `${name} ne connaît pas encore « ${TRICKS[want]?.[0] || 'ce tour'} » (${Math.min(TRICK_NEED, couple?.tricks?.[want] || 0)}/${TRICK_NEED}). Apprends-le-lui au Dressage 🎓` : `${who ? `${nameOf(who)} : « ${TRICKS[k][0]} ! » ` : ''}${name} ${['fait un grand saut', 's’assoit sagement', 'fait une roulade', 'fait un petit tour', 'te donne la patte'][Object.keys(TRICKS).indexOf(k)]} ${k === 'tap' ? '🐾' : '✨'}`;
  toast(say);
}
function setupTricksHome() {
  for (const sel of ['#pet-mini', '#pet-big']) {
    const el = $(sel); if (!el) continue;
    let st = null;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => { if (!couple?.pet?.bornAt) return; st = { x: e.clientX, y: e.clientY, t: Date.now() }; try { el.setPointerCapture(e.pointerId); } catch {} });
    el.addEventListener('pointerup', (e) => {
      if (!st) return; const dx = e.clientX - st.x, dy = e.clientY - st.y; st = null;
      const k = Math.hypot(dx, dy) < 22 ? 'tap' : Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
      if (!trickLearned(k)) return playTrick('no', null, k);
      playTrick(k); store.liveSet(me.code, `trick/${me.role}`, { k, at: Date.now() + Math.random() });
    });
    el.addEventListener('pointercancel', () => (st = null));
  }
}
function trickLive(L) {
  if (!couple || !me) return;
  const o = other(me.role), t = L.trick?.[o];
  if (!trickLive.init) { trickLive.init = 1; trickSeen[o] = t?.at || 0; return; } // pas au démarrage
  if (!t?.at) return;
  if (t.at !== trickSeen[o]) { trickSeen[o] = t.at; if (TRICKS[t.k]) playTrick(t.k, o); }
}

// ---------------- Historique des dessins ----------------
async function showDrawHist() {
  document.querySelector('.modal.hist')?.remove();
  const m = document.createElement('div'); m.className = 'modal hist';
  m.innerHTML = `<div class="card"><h3>🖼️ Tous nos dessins</h3><div class="hist-tabs"><button data-f="all" class="on">Tous</button><button data-f="${me.role}">Les miens</button><button data-f="${other(me.role)}">De ${esc(nameOf(other(me.role)))}</button></div>
    <div class="hist-grid"><div class="spinner"></div></div><button class="big" data-x>Fermer</button></div>`;
  m.querySelector('[data-x]').onclick = () => m.remove();
  document.body.appendChild(m);
  let list = await store.listDrawHist(me.code);
  // les tout derniers dessins (envoyés avant l'historique) sont ajoutés s'ils manquent
  for (const r of ['a', 'b']) { const d = couple.drawings?.[r]; if (d?.img && !list.some((x) => x.by === r && x.at === d.at)) list.push({ by: r, img: d.img, at: d.at }); }
  list = list.filter((x) => !couple.drawDel?.[`${x.at}-${x.by}`]);
  list.sort((x, y) => y.at - x.at);
  let curF = 'all';
  const fmtD = (t) => new Date(t).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + new Date(t).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const show = (f) => {
    const l = list.filter((x) => f === 'all' || x.by === f), grid = m.querySelector('.hist-grid');
    grid.innerHTML = l.length ? l.map((x, i) => { const rr = couple.drawReact?.[x.by]; const re = rr?.at === x.at ? `${rr.e || ''}${rr.t ? ' 💬' : ''}` : '';
      return `<button class="hist-item ${x.by === me.role ? 'mine' : ''}" data-i="${list.indexOf(x)}"><img src="${x.img}" alt=""><span>${x.by === me.role ? 'De toi' : `De ${esc(nameOf(x.by))}`}${re ? ` · ${re}` : ''}</span><i>${fmtD(x.at)}</i></button>`; }).join('')
      : '<p class="muted">Pas encore de dessin ici.</p>';
    grid.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
      const x = list[+b.dataset.i], rr = couple.drawReact?.[x.by], z = document.createElement('div'); z.className = 'modal hist-big';
      z.innerHTML = `<div class="card"><img src="${x.img}" alt=""><p><b>${x.by === me.role ? 'Ton dessin' : `Dessin de ${esc(nameOf(x.by))}`}</b> · ${fmtD(x.at)}</p>${rr?.at === x.at ? `<p class="draw-react">${rr.e || ''} ${rr.t ? `« ${esc(rr.t)} »` : ''}</p>` : ''}<button class="big" data-back>Retour</button>${x.by === me.role ? '<button class="secondary danger" data-del>🗑️ Supprimer ce dessin</button>' : ''}</div>`;
      z.querySelector('[data-back]').onclick = () => z.remove(); document.body.appendChild(z);
      z.querySelector('[data-del]')?.addEventListener('click', async (e) => {
        const btn = e.currentTarget;
        if (!btn.dataset.sure) { btn.dataset.sure = '1'; btn.textContent = 'Vraiment le supprimer ? (pour vous deux)'; return; }
        list = list.filter((y) => y !== x);
        const patch = { drawDel: { [`${x.at}-${x.by}`]: 1 } };
        if (couple.drawings?.[me.role]?.at === x.at) { const prev = list.find((y) => y.by === me.role); patch.drawings = { [me.role]: prev ? { img: prev.img, at: prev.at } : { img: '', at: 0 } }; }
        await store.delDrawHist(me.code, x); store.updateCouple(me.code, patch);
        z.remove(); show(curF); toast('Dessin supprimé 🗑️');
      });
    }));
  };
  m.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => { m.querySelectorAll('[data-f]').forEach((x) => x.classList.toggle('on', x === b)); curF = b.dataset.f; show(b.dataset.f); }));
  show('all');
}

// ---------------- Réactions aux dessins ----------------
// couple.drawReact[auteur] = { at: date du dessin, e: emoji, t: petit mot, when }
const REACTS = ['❤️', '😍', '😂', '🥺', '🔥', '👏', '😘', '🤔'];
function sendDrawReact(patch) {
  const o = other(me.role), d = couple.drawings?.[o]; if (!d?.at) return;
  const old = couple.drawReact?.[o]?.at === d.at ? couple.drawReact[o] : {};
  const r = { ...old, ...patch, at: d.at, when: Date.now() };
  couple.drawReact = { ...(couple.drawReact || {}), [o]: r };
  store.updateCouple(me.code, { drawReact: { [o]: r } });
  pushOther(`${myName()} a réagi à ton dessin ${r.e || ''}`, r.t || '', 'react');
  renderDrawReacts(d);
}
function renderDrawReacts(d) {
  const box = $('#w-react'); if (!box) return;
  const o = other(me.role), them = nameOf(o) || "l'autre";
  box.classList.toggle('hidden', !d);
  if (d) {
    const mine = couple.drawReact?.[o]?.at === d.at ? couple.drawReact[o] : null;
    if (!$('#w-emojis').children.length) {
      $('#w-emojis').innerHTML = REACTS.map((e) => `<button data-re="${e}">${e}</button>`).join('');
      document.querySelectorAll('#w-emojis [data-re]').forEach((b) => (b.onclick = () => { sendDrawReact({ e: b.dataset.re }); toast(`Réaction envoyée ${b.dataset.re}`); }));
      $('#w-send').onclick = () => { const t = $('#w-text').value.trim().slice(0, 40); if (!t) return; sendDrawReact({ t }); $('#w-text').value = ''; toast('Petit mot envoyé 💌'); };
      $('#w-text').onkeydown = (e) => { if (e.key === 'Enter') $('#w-send').click(); };
    }
    document.querySelectorAll('#w-emojis [data-re]').forEach((b) => b.classList.toggle('on', mine?.e === b.dataset.re));
    $('#w-mine').textContent = mine ? `Ta réaction : ${mine.e || ''} ${mine.t ? `« ${mine.t} »` : ''}` : '';
  }
  // Ce que l'autre a répondu à MON dernier dessin
  const md = couple.drawings?.[me.role], rr = couple.drawReact?.[me.role], el = $('#draw-react');
  if (el) {
    const ok = md?.at && rr?.at === md.at && (rr.e || rr.t);
    el.classList.toggle('hidden', !ok);
    if (ok) el.innerHTML = `<b>${esc(them)} a réagi à ton dessin :</b> <span class="dr-e">${rr.e || ''}</span>${rr.t ? ` <span class="dr-t">« ${esc(rr.t)} »</span>` : ''}`;
  }
}

// Petite fenêtre maison (remplace prompt/alert, bloqués dans certains navigateurs)
function inviteCard(title, info, onYes) {
  document.querySelector('.modal.invite')?.remove();
  const d = document.createElement('div'); d.className = 'modal invite';
  d.innerHTML = `<div class="card"><div class="duo-mini small"><div>${faceOf(other(me.role))}</div></div><h3></h3><p class="muted"></p>
    <div class="row"><button class="secondary" data-x>Plus tard</button><button class="big" data-ok>Rejoindre</button></div></div>`;
  d.querySelector('h3').textContent = title; d.querySelector('p').textContent = info;
  d.querySelector('[data-x]').onclick = () => d.remove();
  d.querySelector('[data-ok]').onclick = () => { d.remove(); onYes(); };
  document.body.appendChild(d);
}
function ask(title, value, info) {
  return new Promise((done) => {
    const d = document.createElement('div'); d.className = 'modal';
    d.innerHTML = `<div class="card"><h3></h3>${info ? '<p class="muted"></p>' : ''}${value !== null ? '<input maxlength="20">' : ''}
      <div class="row">${value !== null ? '<button class="secondary" data-x>Annuler</button>' : ''}<button class="big" data-ok>OK</button></div></div>`;
    d.querySelector('h3').textContent = title;
    if (info) d.querySelector('p').textContent = info;
    const inp = d.querySelector('input'); if (inp) inp.value = value || '';
    const close = (v) => { d.remove(); done(v); };
    d.querySelector('[data-ok]').onclick = () => close(inp ? inp.value : true);
    d.querySelector('[data-x]')?.addEventListener('click', () => close(null));
    document.body.appendChild(d); inp?.focus();
  });
}
// Mode essai : un bouton pour passer « dans le téléphone de l'autre » et tester à deux tout seul
await store.init();
if (store.mode === 'demo') {
  const b = document.createElement('button'); b.className = 'chip'; b.style.marginLeft = '8px';
  b.textContent = demoSide ? '↩️ Revenir à moi' : "👀 Voir côté de l'autre";
  b.onclick = () => { try { sessionStorage.setItem('demoSide', demoSide ? '' : '2'); } catch {} location.reload(); };
  $('#demo-banner').appendChild(b);
  const r = document.createElement('button'); r.className = 'chip'; r.style.marginLeft = '8px';
  r.textContent = '🔄 Recommencer';
  r.onclick = () => { try { localStorage.removeItem(ME_KEY); localStorage.removeItem('me2'); sessionStorage.removeItem('demoSide'); } catch {} location.reload(); };
  $('#demo-banner').appendChild(r);
}

// ---------------- Démarrage (en dernier, une fois tout défini) ----------------
$('.s-her').innerHTML = herSVG({ mood: 1 }); $('.s-him').innerHTML = himSVG({ mood: 1 }); $('.s-heart').innerHTML = heartSVG();
document.body.style.backgroundImage = asURL(patternBG());
$$('[data-ni]').forEach((i) => (i.innerHTML = NAV[i.dataset.ni]));
$('#home-scene').style.backgroundImage = asURL(homeScene());
$('#room').style.backgroundImage = asURL(roomScene());
$('.shop-head').style.backgroundImage = asURL(shopScene());
const splashMin = new Promise((r) => setTimeout(r, 3000)); // laisser le temps au câlin
if (store.mode === 'demo') $('#demo-banner').classList.remove('hidden');
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
// Mise à jour automatique : si une nouvelle version est en ligne, l'app se recharge toute seule (hors partie)
const APP_V = 56; window.__APP_V = APP_V;
const checkUpdate = async () => {
  try {
    const v = parseInt(await (await fetch('version.txt?' + Date.now(), { cache: 'no-store' })).text(), 10);
    if (v > APP_V && !openId && !sessionStorage.getItem('upd' + v)) { sessionStorage.setItem('upd' + v, 1); (await navigator.serviceWorker?.getRegistration())?.update().catch(() => {}); location.reload(); }
  } catch {}
};
setTimeout(checkUpdate, 3000); setInterval(checkUpdate, 5 * 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkUpdate(); });
if (!me) { me = await store.getMe(); if (me) try { localStorage.setItem(ME_KEY, JSON.stringify(me)); } catch {} }
// Ancien code d'espace → nouveau code (les données ont été recopiées)
if (me && MOVED[me.code] && (await store.moveCouple(me.code, MOVED[me.code]))) { me = { ...me, code: MOVED[me.code] }; try { localStorage.setItem(ME_KEY, JSON.stringify(me)); } catch {} store.saveMe(me); }
const known = me && (await store.getCouple(me.code));
// En ligne, un espace d'essai garde un bouton pour en sortir et créer le vrai
if (store.mode !== 'demo' && known?.test) {
  const r = document.createElement('button'); r.className = 'chip'; r.textContent = "Quitter l'essai";
  r.onclick = async () => { try { localStorage.removeItem(ME_KEY); } catch {} await store.saveMe(null); location.reload(); };
  $('#demo-banner').textContent = 'Mode essai (faux copain). '; $('#demo-banner').appendChild(r); $('#demo-banner').classList.remove('hidden');
}
await splashMin;
$('#splash').classList.add('out');
if (known) start(); else showSetup();
