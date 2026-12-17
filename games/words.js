// LES MOTS D'ORANGE : un vrai jeu de mots, en entier dans l'app (rien à dire à voix haute).
// Chaque manche : un indice (sur Orange ou sur VOTRE journée avec lui), des cases vides, et des lettres en bas.
// On touche les lettres pour remplir les cases. Cases pleines : on vérifie, les mauvaises lettres repartent.
// 💡 Indice = une bonne lettre posée (-4). ⏭ Passer = 0 point. 8 mots, 2 min 30. Plus le niveau monte, plus il y a de lettres pièges.
import { stage, loop, onTap, hud, emoji, roundRect, clamp, wait, countdown, painter } from './engine.js';

const INK = '#141014';
// Dessins « en un seul ordre » : l'image envoyée à l'autre (qui regarde la partie) reste petite
const FONT = 'ui-rounded, system-ui';
const pTile = painter('wTile', (g, x, y, ts, c, used) => {
  if (used) return roundRect(g, x, y, ts, ts, 10, '#efe2cc', null);
  roundRect(g, x, y + 3, ts, ts, 10, '#c98f5a', null); roundRect(g, x, y, ts, ts, 10, '#ffd8a8', INK);
  g.fillStyle = INK; g.font = `900 ${Math.floor(ts * 0.55)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, x + ts / 2, y + ts / 2 + 1); g.textBaseline = 'alphabetic';
});
const pBox = painter('wBox', (g, x, y, bs, c, st) => {
  roundRect(g, x, y, bs, bs * 1.15, 8, ['#fff', '#fff1c4', '#c9f2c7', '#ffb3b3'][st], INK);
  if (c) { g.fillStyle = INK; g.font = `900 ${Math.floor(bs * 0.62)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c, x + bs / 2, y + bs * 0.6); g.textBaseline = 'alphabetic'; }
});
const pBtns = painter('wBtns', (g, W, y) => {
  [['💡 Indice', '#fff1c4'], ['⌫ Effacer', '#fff'], ['⏭ Passer', '#fff']].forEach(([t, c], i) => { const bw = (W - 40) / 3; roundRect(g, 14 + i * (bw + 6), y, bw, 40, 12, c, INK); g.fillStyle = INK; g.font = `800 14px ${FONT}`; g.textAlign = 'center'; g.fillText(t, 14 + i * (bw + 6) + bw / 2, y + 26); });
});
const pClue = painter('wClue', (g, W, H, icon, clue, isDay, n) => {
  roundRect(g, 14, 54, W - 28, H * 0.4 - 92, 18, isDay ? '#ffe3ec' : '#fff', INK);
  if (isDay) { g.fillStyle = '#e0245e'; g.font = `800 12px ${FONT}`; g.textAlign = 'left'; g.fillText('📅 VOTRE JOURNÉE', 28, 74); }
  emoji(g, icon, W / 2, 100, 40);
  g.fillStyle = INK; g.font = `800 17px ${FONT}`; g.textAlign = 'center';
  const out = []; let line = ''; for (const w of clue.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > W - 60 && line) { out.push(line); line = w; } else line = t; } out.push(line);
  out.forEach((ln, i) => g.fillText(ln, W / 2, 142 + i * 21));
  g.fillStyle = '#8a7a6a'; g.font = `700 13px ${FONT}`; g.fillText(`${n} lettres`, W / 2, H * 0.4 - 50);
});
const BANK = [
  ['🐱', 'Orange est un petit…', 'CHAT'], ['🎨', 'La couleur du pelage d’Orange', 'GRIS'], ['🥣', 'Ça croque dans la gamelle d’Orange', 'CROQUETTES'],
  ['🌊', 'Orange adore en manger, ça vient de la mer', 'POISSON'], ['🥛', 'Ce qu’Orange boit, tout blanc', 'LAIT'], ['🎾', 'Orange court après pour jouer', 'BALLE'],
  ['🗣️', 'Le petit cri d’Orange', 'MIAOU'], ['🛁', 'Quand Orange est tout sale, il prend un…', 'BAIN'], ['🧺', 'Ce qu’on utilise pour sécher Orange', 'SERVIETTE'],
  ['〰️', 'Orange en a sur le museau, longues et fines', 'MOUSTACHES'], ['💤', 'Le petit somme d’Orange l’après-midi', 'SIESTE'], ['🐾', 'Orange en a quatre', 'PATTES'],
  ['🔙', 'Orange la remue quand il est curieux', 'QUEUE'], ['🥚', 'Avant de naître, Orange était dans un…', 'OEUF'], ['🤗', 'Orange adore quand on lui fait un…', 'CALIN'],
  ['💋', 'Ce qu’on fait à Orange pour dire bonne nuit', 'BISOU'], ['🍫', 'Marron et sucré, mais toxique pour Orange', 'CHOCOLAT'], ['🧽', 'Ce qu’on frotte sur Orange pour le laver', 'EPONGE'],
  ['🐭', 'La petite bête grise qu’Orange aimerait attraper', 'SOURIS'], ['🌧️', 'L’eau qui tombe du ciel, Orange n’aime pas', 'PLUIE'], ['🌙', 'Le moment où Orange dort le plus', 'NUIT'],
  ['🥱', 'Orange fait ça quand il est fatigué, la bouche grande ouverte', 'BAILLE'], ['👂', 'Orange en a deux, pointues, sur la tête', 'OREILLES'], ['🧶', 'Le jouet en laine d’Orange', 'PELOTE'],
  ['🪙', 'Ce que Maman et Papa gagnent en jouant', 'PIECES'], ['💧', 'Le jardin d’Orange en a besoin pour pousser', 'EAU'], ['🐛', 'Les petites bêtes à chasser dans le jardin', 'INSECTES'],
  ['☀️', 'Orange aime faire la sieste au…', 'SOLEIL'], ['🍬', 'Le petit plaisir qu’on donne à Orange pour le gâter', 'FRIANDISE'], ['🦋', 'Il vole avec de jolies ailes, Orange essaie de l’attraper', 'PAPILLON'],
  ['🎈', 'Orange monte dedans pour s’envoler', 'MONTGOLFIERE'], ['🛒', 'Là où on achète à manger pour Orange', 'MAGASIN'], ['😻', 'Le bruit doux d’Orange quand il est heureux', 'RONRON'],
  ['🐟', 'Orange en rêve la nuit : un poisson tout…', 'DORE'], ['🏠', 'Là où Orange vit avec Maman et Papa', 'MAISON'], ['👀', 'Orange en a deux, qui brillent la nuit', 'YEUX'],
  ['🧅', 'Ça fait pleurer et c’est dangereux pour Orange', 'OIGNON'], ['🍇', 'Petits fruits violets interdits pour Orange', 'RAISIN'], ['❤️', 'Ce qu’Orange ressent pour Maman et Papa', 'AMOUR'],
  ['🎂', 'Le jour où on fête Orange chaque année', 'ANNIVERSAIRE'],
];
const plain = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, '');
let dayCtx = () => [];
// l'app donne ici les mots de VOTRE journée (ce que vous avez fait à Orange aujourd'hui, vos humeurs…)
export function setWordsContext(fn) { dayCtx = fn; }

export async function words({ root, lv = 1 }) {
  const { cv, g, W, H } = stage(root);
  const day = (dayCtx() || []).filter((p) => p && plain(p[2]).length >= 2 && plain(p[2]).length <= 12).slice(0, 3);
  const used = new Set(day.map((p) => plain(p[2])));
  const rest = BANK.filter((p) => !used.has(p[2]) && (lv >= 3 || p[2].length <= 10)).sort(() => Math.random() - 0.5);
  const rounds = [...day.map((p) => [...p, true]), ...rest].slice(0, 8);
  const decoys = clamp(2 + Math.floor(lv / 2), 2, 6), giveFirst = lv <= 3;
  let r = 0, score = 0, time = 150, flash = null, msg = '', msgT = 0, done = false, cur = null;
  const AZ = 'ABCDEFGHIJLMNOPRSTUVE';
  const setup = () => {
    const [icon, clue, word0, isDay] = rounds[r], word = plain(word0);
    const letters = [...word, ...Array.from({ length: decoys }, () => AZ[Math.floor(Math.random() * AZ.length)])].sort(() => Math.random() - 0.5);
    cur = { icon, clue, word, isDay, boxes: Array(word.length).fill(null), tiles: letters.map((c) => ({ c, used: false })), wrong: 0, hints: 0, fixed: new Set(), shake: 0 };
    if (giveFirst) { const ti = cur.tiles.findIndex((t) => t.c === word[0]); cur.tiles[ti].used = true; cur.boxes[0] = ti; cur.fixed.add(0); }
  };
  setup();
  const L = () => {
    const n = cur.word.length, bs = Math.min(40, (W - 24) / n - 4), bx = (W - n * (bs + 4) + 4) / 2, by = H * 0.4;
    const cols = Math.min(7, cur.tiles.length), ts = Math.min(46, (W - 24) / cols - 6), rows = Math.ceil(cur.tiles.length / cols), tx = (W - cols * (ts + 6) + 6) / 2, ty = H * 0.56;
    return { n, bs, bx, by, cols, ts, tx, ty, rows, btnY: ty + rows * (ts + 6) + 16 };
  };
  const draw = () => {
    g.fillStyle = '#fff6ea'; g.fillRect(0, 0, W, H);
    hud(g, W, `🔤 ${score} pts · ${r + 1}/${rounds.length}`, `⏱ ${Math.ceil(time)} s`);
    const l = L();
    pClue(g, W, H, cur.icon, cur.clue, cur.isDay ? 1 : 0, cur.word.length);
    const sx = cur.shake > 0 ? Math.sin(cur.shake * 60) * 6 : 0;
    for (let i = 0; i < l.n; i++) {
      const ti = cur.boxes[i], st = flash?.good ? 2 : flash?.bad?.includes(i) ? 3 : cur.fixed.has(i) ? 1 : 0;
      pBox(g, l.bx + i * (l.bs + 4) + sx, l.by, l.bs, ti != null ? cur.tiles[ti].c : '', st);
    }
    cur.tiles.forEach((t, i) => pTile(g, l.tx + (i % l.cols) * (l.ts + 6), l.ty + Math.floor(i / l.cols) * (l.ts + 6), l.ts, t.c, t.used ? 1 : 0));
    pBtns(g, W, l.btnY);
    if (msgT > 0) { g.globalAlpha = Math.min(1, msgT * 2); g.fillStyle = flash?.good ? '#2e9e4f' : '#e0245e'; g.font = '900 19px ui-rounded, system-ui'; g.textAlign = 'center'; g.fillText(msg, W / 2, l.by - 10); g.globalAlpha = 1; }
  };
  const say = (t) => { msg = t; msgT = 1.6; };
  const next = async (pts, text) => {
    score += Math.max(0, pts); flash = { good: pts > 0 }; say(text); done = true; draw();
    await wait(900); flash = null; r++;
    if (r >= rounds.length) return;
    setup(); done = false;
  };
  const check = () => {
    const bad = []; cur.boxes.forEach((ti, i) => { if (cur.tiles[ti].c !== cur.word[i]) bad.push(i); });
    if (!bad.length) return next(10 + cur.word.length * 2 - cur.wrong * 2 - cur.hints * 4, cur.isDay ? 'Bravo, c’est votre journée ! 💞' : 'Bravo ! ✨');
    cur.wrong += bad.length; flash = { bad }; cur.shake = 0.35; say(`${bad.length} lettre${bad.length > 1 ? 's' : ''} pas au bon endroit`);
    setTimeout(() => { if (!flash?.bad) return; bad.forEach((i) => { cur.tiles[cur.boxes[i]].used = false; cur.boxes[i] = null; }); flash = null; }, 650);
  };
  root.__w = () => ({ cur, l: L(), W, H, r, score, rect: cv.getBoundingClientRect() }); // pour les tests
  await countdown(g, W, H, draw);
  onTap(cv, (x, y) => {
    if (done || flash?.bad) return;
    const l = L();
    // une lettre en bas → première case vide
    for (let i = 0; i < cur.tiles.length; i++) {
      const tx = l.tx + (i % l.cols) * (l.ts + 6), ty = l.ty + Math.floor(i / l.cols) * (l.ts + 6);
      if (x > tx && x < tx + l.ts && y > ty && y < ty + l.ts) {
        if (cur.tiles[i].used) return;
        const b = cur.boxes.indexOf(null); if (b < 0) return;
        cur.tiles[i].used = true; cur.boxes[b] = i;
        if (!cur.boxes.includes(null)) check();
        return;
      }
    }
    // une case pleine → la lettre redescend
    for (let i = 0; i < l.n; i++) { const bx = l.bx + i * (l.bs + 4); if (x > bx && x < bx + l.bs && y > l.by && y < l.by + l.bs * 1.15 && cur.boxes[i] != null && !cur.fixed.has(i)) { cur.tiles[cur.boxes[i]].used = false; cur.boxes[i] = null; return; } }
    // les boutons
    if (y > l.btnY && y < l.btnY + 40) {
      const k = Math.floor((x - 14) / ((W - 40) / 3 + 6));
      if (k === 0) { // indice : la prochaine bonne lettre se place toute seule
        const i = cur.boxes.findIndex((ti, j) => ti == null || cur.tiles[ti].c !== cur.word[j]); if (i < 0) return;
        if (cur.boxes[i] != null) cur.tiles[cur.boxes[i]].used = false;
        const ti = cur.tiles.findIndex((t) => !t.used && t.c === cur.word[i]);
        const ti2 = ti >= 0 ? ti : cur.boxes.findIndex((b, j) => j !== i && b != null && cur.tiles[b].c === cur.word[i] && !cur.fixed.has(j));
        let use = ti;
        if (ti < 0 && ti2 >= 0) { use = cur.boxes[ti2]; cur.boxes[ti2] = null; }
        if (use < 0 || use == null) return;
        cur.tiles[use].used = true; cur.boxes[i] = use; cur.fixed.add(i); cur.hints++; say('💡 Une lettre offerte (-4)');
        if (!cur.boxes.includes(null)) check();
      } else if (k === 1) { for (let i = l.n - 1; i >= 0; i--) if (cur.boxes[i] != null && !cur.fixed.has(i)) { cur.tiles[cur.boxes[i]].used = false; cur.boxes[i] = null; break; } }
      else if (k === 2) next(0, `C’était « ${cur.word} »`);
    }
  });
  await new Promise((res) => loop((dt) => {
    time -= dt; msgT = Math.max(0, msgT - dt); cur.shake = Math.max(0, cur.shake - dt);
    draw();
    if (r >= rounds.length || time <= 0) { res(); return false; }
  }));
  const bonus = Math.max(0, Math.floor(time));
  score += bonus;
  g.save(); g.fillStyle = '#ffffffc0'; g.fillRect(0, 0, W, H); g.restore();
  g.fillStyle = INK; g.textAlign = 'center'; g.font = '900 30px ui-rounded, system-ui'; g.fillText(`${score} points`, W / 2, H / 2 - 10);
  g.font = '700 16px ui-rounded, system-ui'; g.fillText(time > 0 ? `+${bonus} pour le temps restant` : 'Temps écoulé !', W / 2, H / 2 + 22);
  await wait(1600);
  return score;
}
