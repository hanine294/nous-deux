// Jeux « chacun prépare quelque chose pour l'autre » : quiz du couple, dessine et devine, mot mystère.
// create(root) -> objet envoyé à l'autre ; solve(root, objet) -> score.
const h = (root, html) => { root.innerHTML = `<div class="gpanel">${html}</div>`; return root.firstChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- 13. QUIZ DU COUPLE ----------
const QUESTIONS = [
  ['Mon plat préféré ?', ['Pizza', 'Sushi', 'Poulet braisé', 'Pâtes']],
  ['Ma saison préférée ?', ['Printemps', 'Été', 'Automne', 'Hiver']],
  ['Le soir idéal ?', ['Film sous la couette', 'Resto', 'Soirée entre potes', 'Jeux vidéo']],
  ['Mon dessert préféré ?', ['Glace', 'Gâteau au chocolat', 'Crêpes', 'Fruits']],
  ['Quand je suis fatigué·e, je…', ['Dors direct', 'Mange', 'Regarde des vidéos', 'Râle 😅']],
  ['Mon animal préféré (à part Orange) ?', ['Chien', 'Panda', 'Dauphin', 'Lapin']],
  ['Le voyage de mes rêves ?', ['Japon', 'Maldives', 'New York', 'Afrique du Sud']],
  ['Ma boisson préférée ?', ['Jus', 'Thé', 'Café', 'Soda']],
  ['Ce qui me fait le plus rire ?', ['Les vidéos', 'Tes bêtises', 'Les fails', 'Les mèmes']],
  ['Mon moment préféré de la journée ?', ['Le matin', 'Le midi', 'Le soir', 'La nuit']],
  ['Ma couleur préférée ?', ['Rouge', 'Bleu', 'Noir', 'Rose']],
  ['Ce que je préfère chez toi ?', ['Ton sourire', 'Ton humour', 'Ta gentillesse', 'Tes câlins']],
  ['Plutôt…', ['Mer', 'Montagne', 'Ville', 'Campagne']],
  ['Mon type de musique ?', ['Rap', 'R&B', 'Afro', 'Pop']],
  ['Le week-end, je préfère…', ['Sortir', 'Rester à la maison', 'Faire du sport', 'Dormir']],
];
export const quiz = {
  async create(root) {
    const qs = shuffle(QUESTIONS).slice(0, 5).map(([q, o]) => ({ q, opts: o }));
    for (const item of qs) {
      item.ans = await new Promise((done) => {
        const el = h(root, `<p class="muted">Réponds pour toi-même (${qs.indexOf(item) + 1}/5)</p><h2>${esc(item.q)}</h2>
          <div class="choices">${item.opts.map((o, i) => `<button data-i="${i}">${esc(o)}</button>`).join('')}</div>`);
        el.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => done(+b.dataset.i)));
      });
    }
    return { qs };
  },
  async solve(root, { qs }, them) {
    let good = 0;
    for (const [n, item] of qs.entries()) {
      const pick = await new Promise((done) => {
        const el = h(root, `<p class="muted">Qu'a répondu ${esc(them)} ? (${n + 1}/5)</p><h2>${esc(item.q)}</h2>
          <div class="choices">${item.opts.map((o, i) => `<button data-i="${i}">${esc(o)}</button>`).join('')}</div>`);
        el.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => done(+b.dataset.i)));
      });
      const ok = pick === item.ans; if (ok) good++;
      h(root, `<h2>${ok ? 'Bien vu ! 💞' : 'Raté 😅'}</h2><p>${esc(them)} a répondu : <b>${esc(item.opts[item.ans])}</b></p>`);
      await wait(1300);
    }
    h(root, `<h2>${good} / 5</h2><p>Tu connais ${good >= 4 ? 'très bien' : good >= 2 ? 'plutôt bien' : 'encore un peu mal 😜'} ${esc(them)} !</p>`);
    await wait(1500);
    return good;
  },
};

// ---------- 15. DESSINE ET DEVINE ----------
// Le dessinateur choisit un mot (facile ×1, moyen ×2, difficile ×3), dessine en couleurs.
// L'autre voit le dessin SE FAIRE trait par trait, et doit TAPER le mot. Des lettres se dévoilent avec le temps.
const PIC_WORDS = [
  ['chat', 'maison', 'soleil', 'cœur', 'arbre', 'fleur', 'lune', 'poisson', 'ballon', 'glace', 'banane', 'étoile', 'pomme', 'nuage', 'escargot'],
  ['voiture', 'pizza', 'avion', 'plage', 'gâteau', 'guitare', 'bateau', 'pluie', 'couronne', 'chaussure', 'lunettes', 'téléphone', 'montagne', 'parapluie', 'arc-en-ciel'],
  ['bisou', 'câlin', 'vacances', 'cinéma', 'mariage', 'piscine', 'karaoké', 'pique-nique', 'sieste', 'réveil', 'selfie', 'anniversaire', 'dispute', 'rendez-vous', 'feu d’artifice'],
];
const PIC_COLS = ['#141014', '#ff4f8b', '#3d8bff', '#3cc47c', '#ffb020', '#8b5a3c', '#a970ff', '#ffffff'];
const plain = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');
const b36 = (n) => Math.max(0, Math.min(1295, Math.round(n))).toString(36).padStart(2, '0');
export const pictionary = {
  async create(root) {
    const pick = PIC_WORDS.map((l) => l[Math.floor(Math.random() * l.length)]);
    const lvl = await new Promise((done) => {
      const el = h(root, `<h2>Choisis ton mot 🖍️</h2><p class="muted">Plus c'est dur, plus ça rapporte… si l'autre trouve !</p>
        <div class="pic-pick">${pick.map((w, i) => `<button data-l="${i}"><b>${['Facile', 'Moyen', 'Difficile'][i]} ×${i + 1}</b><span>« ${esc(w)} »</span></button>`).join('')}</div>`);
      el.querySelectorAll('[data-l]').forEach((b) => (b.onclick = () => done(+b.dataset.l)));
    });
    const word = pick[lvl];
    const el = h(root, `<p class="muted">Dessine sans écrire de lettres ! <b id="pc-t"></b></p><h2>« ${esc(word)} »</h2>
      <canvas width="320" height="320" class="gcanvas pic-cv"></canvas>
      <div class="pic-cols">${PIC_COLS.map((c, i) => `<button data-c="${i}" style="--c:${c}" class="${i ? '' : 'on'}">${c === '#ffffff' ? '🧽' : ''}</button>`).join('')}</div>
      <div class="row"><button data-a="size">✏️ Fin</button><button data-a="undo">↩️</button><button data-a="clear">🗑️</button><button class="big" data-a="send">Envoyer</button></div>`);
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), t0 = performance.now();
    let strokes = [], cur = null, col = 0, size = 5;
    const redraw = () => { g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 320); g.lineCap = g.lineJoin = 'round';
      strokes.forEach((s) => { g.strokeStyle = PIC_COLS[s.c]; g.lineWidth = s.s; g.beginPath(); s.p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (s.p.length === 1) g.lineTo(s.p[0][0] + 0.1, s.p[0][1]); g.stroke(); }); };
    const p = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 320 / r.width, (e.clientY - r.top) * 320 / r.height]; };
    cv.style.touchAction = 'none';
    cv.onpointerdown = (e) => { cv.setPointerCapture?.(e.pointerId); cur = { c: col, s: col === 7 ? 22 : size, t: performance.now() - t0, p: [p(e)] }; strokes.push(cur); redraw(); };
    cv.onpointermove = (e) => { if (cur) { const q = p(e), l = cur.p.at(-1); if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 2) { cur.p.push(q); redraw(); } } };
    cv.onpointerup = cv.onpointercancel = () => (cur = null);
    el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { col = +b.dataset.c; el.querySelectorAll('[data-c]').forEach((x) => x.classList.toggle('on', x === b)); }));
    const sizes = [[5, '✏️ Fin'], [10, '🖍️ Moyen'], [18, '🖌️ Gros']];
    el.querySelector('[data-a=size]').onclick = (e) => { const i = (sizes.findIndex((s) => s[0] === size) + 1) % 3; size = sizes[i][0]; e.target.textContent = sizes[i][1]; };
    redraw();
    return new Promise((done) => {
      const send = () => {
        clearInterval(tick);
        // on garde l'ordre et le moment de chaque trait pour que l'autre voie le dessin se faire
        let all = strokes.reduce((n, s) => n + s.p.length, 0), step = Math.max(1, Math.ceil(all / 1800));
        const enc = strokes.map((s) => `${s.c}${b36(s.s)}${b36(s.t / 100)}${s.p.filter((_, i) => i % step === 0 || i === s.p.length - 1).map(([x, y]) => b36(x * 4) + b36(y * 4)).join('')}`).join('|');
        done({ img: cv.toDataURL('image/jpeg', 0.6), word, lvl, st: enc, dur: Math.round(performance.now() - t0) });
      };
      const tick = setInterval(() => { const left = 120 - Math.floor((performance.now() - t0) / 1000); const t = el.querySelector('#pc-t'); if (t) t.textContent = `⏱ ${Math.max(0, left)} s`; if (left <= 0) { if (strokes.length) send(); } }, 500);
      el.querySelector('[data-a=undo]').onclick = () => { strokes.pop(); redraw(); };
      el.querySelector('[data-a=clear]').onclick = () => { strokes = []; redraw(); };
      el.querySelector('[data-a=send]').onclick = () => { if (strokes.length) send(); };
    });
  },
  async solve(root, item, them) {
    const word = item.word, mult = (item.lvl ?? 0) + 1, T = 60;
    const strokes = (item.st || '').split('|').filter(Boolean).map((s) => { const c = +s[0], sz = parseInt(s.slice(1, 3), 36), t = parseInt(s.slice(3, 5), 36) * 100, p = []; for (let i = 5; i + 3 < s.length; i += 4) p.push([parseInt(s.slice(i, i + 2), 36) / 4, parseInt(s.slice(i + 2, i + 4), 36) / 4]); return { c, s: sz, t, p }; });
    const el = h(root, `<p class="muted">Qu'a dessiné ${esc(them)} ? <b>×${mult}</b></p><div class="gtimer"><div></div></div>
      ${strokes.length ? '<canvas width="320" height="320" class="gcanvas pic-cv"></canvas>' : `<img src="${item.img}" class="gcanvas">`}
      <div class="pic-hint" id="pc-h"></div>
      <div class="pic-guess"><input class="ginput" id="pc-in" placeholder="Tape ta réponse…" autocomplete="off"><button class="big" id="pc-ok">OK</button></div>
      <p class="kmsg" id="pc-m"></p><button class="secondary" id="pc-skip">Je donne ma langue au chat</button>`);
    const bar = el.querySelector('.gtimer div'), start = performance.now();
    const cv = el.querySelector('canvas'), g = cv?.getContext('2d');
    // le dessin se refait trait par trait (en accéléré si c'était long)
    const total = Math.max(1, item.dur || 1), speed = Math.max(1, total / 15000);
    const paint = (ms) => {
      if (!g) return; g.fillStyle = '#fff'; g.fillRect(0, 0, 320, 320); g.lineCap = g.lineJoin = 'round';
      strokes.forEach((s, k) => {
        const st = s.t / speed; if (ms < st) return;
        const nxt = strokes[k + 1] ? strokes[k + 1].t / speed : st + 1500, frac = Math.min(1, (ms - st) / Math.max(200, (nxt - st) * 0.8)), n = Math.max(1, Math.ceil(s.p.length * frac));
        g.strokeStyle = PIC_COLS[s.c]; g.lineWidth = s.s; g.beginPath(); s.p.slice(0, n).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (n === 1) g.lineTo(s.p[0][0] + 0.1, s.p[0][1]); g.stroke();
      });
    };
    const letters = [...word], reveal = new Set(), order = letters.map((c, i) => i).filter((i) => /[a-zà-ÿœ]/i.test(letters[i])).sort(() => Math.random() - 0.5);
    const hint = () => el.querySelector('#pc-h').innerHTML = letters.map((c, i) => (/[a-zà-ÿœ]/i.test(c) ? `<span>${reveal.has(i) ? esc(c.toUpperCase()) : '_'}</span>` : `<span class="sp">${c === ' ' ? '&nbsp;' : esc(c)}</span>`)).join('');
    hint();
    let result = null;
    const finish = new Promise((done) => (result = done));
    const tryIt = () => {
      const v = el.querySelector('#pc-in').value; if (!v.trim()) return;
      if (plain(v) === plain(word)) result(true);
      else { el.querySelector('#pc-m').textContent = `« ${v} » ? Non… essaie encore !`; el.querySelector('#pc-in').value = ''; el.querySelector('#pc-in').classList.remove('shake'); void el.offsetWidth; el.querySelector('#pc-in').classList.add('shake'); }
    };
    el.querySelector('#pc-ok').onclick = tryIt;
    el.querySelector('#pc-in').onkeydown = (e) => { if (e.key === 'Enter') tryIt(); };
    el.querySelector('#pc-skip').onclick = () => result(false);
    let raf = 0;
    const frame = () => { const ms = performance.now() - start; paint(ms); bar.style.width = Math.max(0, 100 - (ms / (T * 10))) + '%';
      const k = ms > 45000 ? 3 : ms > 35000 ? 2 : ms > 20000 ? 1 : 0; while (reveal.size < Math.min(k, order.length - 1)) { reveal.add(order[reveal.size]); hint(); }
      if (ms > T * 1000) result(false); else raf = requestAnimationFrame(frame); };
    frame();
    const ok = await finish; cancelAnimationFrame(raf);
    const left = Math.max(0, T - (performance.now() - start) / 1000), score = ok ? Math.round((20 + left * 2) * mult) : 0;
    h(root, `<h2>${ok ? 'Trouvé ! 🎉' : 'Pas trouvé 😅'}</h2><p>C'était « <b>${esc(word)}</b> »${mult > 1 ? ` (mot ${mult === 3 ? 'difficile' : 'moyen'} ×${mult})` : ''}</p>${item.img ? `<img src="${item.img}" class="gcanvas small-img">` : ''}<h3>${score} points</h3>`);
    await wait(2200);
    return score;
  },
};

// ---------- 16. MOT MYSTÈRE ----------
const norm = (c) => c.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
const isLetter = (c) => /[A-Z]/.test(norm(c));
export const mystery = {
  async create(root, me, them) {
    const el = h(root, `<h2>Ton mot mystère 💌</h2><p class="muted">Écris un mot ou une petite phrase que ${esc(them)} devra deviner lettre par lettre.</p>
      <input maxlength="40" placeholder="Ex : je t'aime fort" class="ginput" id="my-w">
      <p class="muted small">Un petit indice (facultatif) qu'il pourra demander :</p><input maxlength="40" placeholder="Ex : ce que je te dis chaque soir" class="ginput" id="my-h">
      <button class="big">Envoyer</button><p class="error"></p>`);
    const input = el.querySelector('#my-w');
    return new Promise((done) => (el.querySelector('button').onclick = () => {
      const v = input.value.trim().replace(/\s+/g, ' ');
      if ([...v].filter(isLetter).length < 3) { el.querySelector('.error').textContent = 'Au moins 3 lettres 🙂'; return; }
      done({ phrase: v, hint: el.querySelector('#my-h').value.trim().slice(0, 40) });
    }));
  },
  async solve(root, { phrase, hint }, them) {
    const MAX = 8; let errors = 0, hintShown = false; const found = new Set();
    const letters = new Set([...phrase].filter(isLetter).map(norm));
    const keys = 'AZERTYUIOPQSDFGHJKLMWXCVBN'.split('');
    let resolveEnd;
    const ended = new Promise((r) => (resolveEnd = r));
    const render = () => {
      const shown = [...phrase].map((c) => (!isLetter(c) ? (c === ' ' ? '<span class="gsp"></span>' : esc(c)) : `<span class="gl">${found.has(norm(c)) ? esc(c.toUpperCase()) : ''}</span>`)).join('');
      const el = h(root, `<p class="muted">Le mot mystère de ${esc(them)}</p>
        <div class="gballoon" style="transform:scale(${1 - errors * 0.08})">🎈</div><p>Erreurs : ${errors} / ${MAX}</p>
        <div class="gword">${shown}</div>
        <div class="gkeys">${keys.map((k) => `<button data-k="${k}" ${found.has(k) || tried.has(k) ? 'disabled' : ''}>${k}</button>`).join('')}</div>
        <div class="row my-jokers">${hint ? `<button data-j="hint" ${hintShown ? 'disabled' : ''}>💡 Indice (1 erreur)</button>` : ''}<button data-j="letter">🔎 Une lettre (2 erreurs)</button></div>
        ${hintShown ? `<p class="my-hint">💡 ${esc(hint)}</p>` : ''}`);
      el.querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => {
        if (b.dataset.j === 'hint') { hintShown = true; errors++; }
        else { const left = [...letters].filter((l) => !found.has(l)); if (!left.length) return; const l = left[Math.floor(Math.random() * left.length)]; found.add(l); tried.add(l); errors += 2; }
        if ([...letters].every((l) => found.has(l)) || errors >= MAX) resolveEnd(); else render();
      }));
      el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => {
        const k = b.dataset.k; tried.add(k);
        if (letters.has(k)) found.add(k); else errors++;
        if ([...letters].every((l) => found.has(l)) || errors >= MAX) resolveEnd(); else render();
      }));
    };
    const tried = new Set();
    render();
    await ended;
    const win = errors < MAX;
    h(root, `<h2>${win ? 'Trouvé ! 🎉' : 'Le ballon a éclaté 💥'}</h2><p class="muted">${esc(them)} t'avait écrit :</p><div class="greveal">${esc(phrase)}</div>`);
    await wait(2500);
    return win ? errors : MAX + 1;
  },
};

// ---------- 14. MORPION GÉANT (tour par tour) ----------
// Plateau 7 × 7 : il faut aligner 4 signes (ligne, colonne ou diagonale).
export const MP_N = 7, MP_K = 4, MP_EMPTY = '.'.repeat(49);
export function morpionLine(board, n = MP_N, k = MP_K) {
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const c = board[y * n + x]; if (c === '.') continue;
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const cells = []; for (let i = 0; i < k; i++) { const X = x + dx * i, Y = y + dy * i; if (X < 0 || Y < 0 || X >= n || Y >= n || board[Y * n + X] !== c) break; cells.push(Y * n + X); }
      if (cells.length === k) return { winner: c, cells };
    }
  }
  return null;
}
export function morpionWinner(board) {
  const l = morpionLine(board); if (l) return l.winner;
  return board.includes('.') ? null : 'tie';
}
// petit « cerveau » pour le faux copain du mode essai : gagner, sinon bloquer, sinon près du centre
export function morpionBot(board, me) {
  const free = [...board].map((c, i) => (c === '.' ? i : -1)).filter((i) => i >= 0), o = me === 'a' ? 'b' : 'a';
  for (const who of [me, o]) for (const i of free) if (morpionLine(board.slice(0, i) + who + board.slice(i + 1))?.winner === who) return i;
  const c = (MP_N - 1) / 2;
  return free.sort((x, y) => Math.hypot(x % MP_N - c, Math.floor(x / MP_N) - c) - Math.hypot(y % MP_N - c, Math.floor(y / MP_N) - c) + (Math.random() - 0.5) * 3)[0];
}
