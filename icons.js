// Petits dessins faits main (contours noirs, couleurs plates) qui remplacent les emojis.
const INK = '#141014';
const S = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (body, vb = '0 0 100 100') => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

export function heartSVG() {
  return svg(`<path d="M50 86 C20 66 8 48 12 32 C16 16 38 12 50 30 C62 12 84 16 88 32 C92 48 80 66 50 86 Z" fill="#ff5c8a" ${S(5)}/>
    <path d="M26 34 Q30 24 40 26" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`);
}

// Visages d'humeur dessinés : 0 super, 1 bien, 2 bof, 3 triste, 4 énervé·e
export function moodFace(m) {
  const fill = ['#ffd84d', '#ffe27a', '#f3e3a6', '#9fc4f0', '#ff8a6b'][m];
  const eyes = m === 0 ? `<path d="M30 44 q7 -8 14 0 M56 44 q7 -8 14 0" fill="none" ${S(4.5)}/>`
    : m === 4 ? `<path d="M28 34 l16 8 M72 34 l-16 8" ${S(4.5)}/><circle cx="37" cy="48" r="5" fill="${INK}"/><circle cx="63" cy="48" r="5" fill="${INK}"/>`
    : `<circle cx="37" cy="45" r="5.5" fill="${INK}"/><circle cx="63" cy="45" r="5.5" fill="${INK}"/>`;
  const mouth = [
    `<path d="M30 60 Q50 60 70 60 Q66 80 50 80 Q34 80 30 60 Z" fill="#7a2230" ${S(4)}/><path d="M40 72 Q50 77 60 72" fill="none" stroke="#ff8fa3" stroke-width="4" stroke-linecap="round"/>`,
    `<path d="M33 62 Q50 76 67 62" fill="none" ${S(4.5)}/>`,
    `<path d="M36 66 H64" ${S(4.5)}/>`,
    `<path d="M34 72 Q50 58 66 72" fill="none" ${S(4.5)}/><path d="M68 50 q4 8 0 12 q-4 -4 0 -12" fill="#5fb0ff" ${S(2)}/>`,
    `<path d="M34 70 Q42 62 50 68 Q58 62 66 70" fill="none" ${S(4.5)}/>`,
  ][m];
  const blush = m <= 1 ? `<circle cx="26" cy="58" r="6" fill="#ff8fa3" opacity=".6"/><circle cx="74" cy="58" r="6" fill="#ff8fa3" opacity=".6"/>` : '';
  return svg(`<circle cx="50" cy="52" r="38" fill="${fill}" ${S(5)}/>${blush}${eyes}${mouth}`);
}

export function coinSVG() {
  return svg(`<circle cx="50" cy="50" r="38" fill="#ffd54d" ${S(5)}/><circle cx="50" cy="50" r="26" fill="none" stroke="#e8a91c" stroke-width="5"/>
    <path d="M50 66 C36 56 30 48 32 40 C34 32 46 30 50 40 C54 30 66 32 68 40 C70 48 64 56 50 66 Z" fill="#ff7aa2" ${S(3)}/>`);
}

// ---------- Nourriture du supermarché ----------
// ok : bon pour un chat ; sinon toxique, avec la raison
export const FOODS = [
  { id: 'kibble', name: 'Croquettes', price: 10, food: 25, joy: 5, ok: true,
    draw: `<path d="M22 40 L78 40 L72 88 L28 88 Z" fill="#ff9f5a" ${S()}/><rect x="18" y="30" width="64" height="14" rx="4" fill="#ffd0a8" ${S()}/><circle cx="40" cy="64" r="6" fill="#a0612f" ${S(3)}/><circle cx="56" cy="70" r="6" fill="#a0612f" ${S(3)}/><circle cx="52" cy="56" r="5" fill="#a0612f" ${S(3)}/>` },
  { id: 'pate', name: 'Pâtée', price: 15, food: 35, joy: 10, ok: true,
    draw: `<ellipse cx="50" cy="70" rx="32" ry="12" fill="#8fc9ff" ${S()}/><path d="M18 50 L18 70 A32 12 0 0 0 82 70 L82 50" fill="#6aa9ff" ${S()}/><ellipse cx="50" cy="50" rx="32" ry="12" fill="#c98a5a" ${S()}/><path d="M36 48 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="#8a5530" stroke-width="3"/>` },
  { id: 'fish', name: 'Poisson', price: 20, food: 40, joy: 20, ok: true,
    draw: `<path d="M14 50 Q40 20 70 50 Q40 80 14 50 Z" fill="#9ad3ff" ${S()}/><path d="M70 50 L90 34 L88 66 Z" fill="#9ad3ff" ${S()}/><circle cx="30" cy="46" r="4" fill="${INK}"/><path d="M44 40 q6 10 0 20 M54 42 q5 8 0 16" fill="none" stroke="#5a9fd6" stroke-width="3"/>` },
  { id: 'chicken', name: 'Poulet cuit', price: 18, food: 35, joy: 15, ok: true,
    draw: `<path d="M30 30 Q58 14 72 40 Q82 62 58 70 L44 72 Q24 66 30 30 Z" fill="#e0a35a" ${S()}/><rect x="52" y="66" width="12" height="20" rx="4" fill="#fff4dc" ${S()}/><circle cx="52" cy="88" r="6" fill="#fff4dc" ${S(3)}/><circle cx="64" cy="88" r="6" fill="#fff4dc" ${S(3)}/>` },
  { id: 'catmilk', name: 'Lait pour chaton', price: 12, food: 15, joy: 15, ok: true,
    draw: `<path d="M32 30 L68 30 L72 88 L28 88 Z" fill="#fff" ${S()}/><path d="M36 14 L64 14 L68 30 L32 30 Z" fill="#ff7aa2" ${S()}/><path d="M38 60 q6 -8 12 0 q6 -8 12 0" fill="none" stroke="#ff7aa2" stroke-width="4"/><circle cx="50" cy="48" r="5" fill="#ffd0e0"/>` },
  { id: 'treat', name: 'Friandise', price: 8, food: 8, joy: 30, ok: true,
    draw: `<path d="M20 50 L32 38 L68 38 L80 50 L68 62 L32 62 Z" fill="#ffb3c8" ${S()}/><path d="M20 50 L8 40 L10 60 Z M80 50 L92 40 L90 60 Z" fill="#ff7aa2" ${S()}/><path d="M40 44 v12 M50 44 v12 M60 44 v12" stroke="#fff" stroke-width="3"/>` },
  { id: 'cookies', name: 'Cookies', price: 9, food: 10, joy: 25, ok: true, junk: 'Trop de sucre pour un chaton !',
    draw: `<circle cx="42" cy="56" r="26" fill="#e0a35a" ${S()}/><circle cx="34" cy="48" r="4" fill="#6b3b1f"/><circle cx="50" cy="44" r="3.5" fill="#6b3b1f"/><circle cx="46" cy="62" r="4" fill="#6b3b1f"/><circle cx="30" cy="64" r="3" fill="#6b3b1f"/><circle cx="66" cy="40" r="18" fill="#f2c27a" ${S()}/><circle cx="62" cy="36" r="3" fill="#6b3b1f"/><circle cx="72" cy="44" r="3" fill="#6b3b1f"/>` },
  { id: 'cerelac', name: 'Cérélac', price: 14, food: 30, joy: 15, ok: true, junk: "C'est fait pour les bébés humains, pas pour les chatons !",
    draw: `<rect x="26" y="18" width="48" height="70" rx="6" fill="#fff4dc" ${S()}/><rect x="26" y="18" width="48" height="16" rx="6" fill="#ff9f5a" ${S()}/><ellipse cx="50" cy="66" rx="16" ry="10" fill="#fff" ${S(3)}/><path d="M38 64 q12 -10 24 0" fill="#f2d08a"/><path d="M58 56 l10 -12" ${S(3.5)}/><text x="50" y="50" text-anchor="middle" font-family="system-ui" font-weight="900" font-size="11" fill="#141014">BÉBÉ</text>` },
  { id: 'chocolate', name: 'Chocolat', price: 10, ok: false, why: 'Le chocolat est toxique pour les chats, il peut les rendre très malades.',
    draw: `<rect x="24" y="20" width="52" height="66" rx="5" fill="#6b3b1f" ${S()}/><path d="M24 42 H76 M24 64 H76 M50 20 V86" stroke="#4a2612" stroke-width="3"/><path d="M24 60 L76 50 L76 86 L24 86 Z" fill="#ff4d6d" ${S()}/>` },
  { id: 'onion', name: 'Oignon', price: 5, ok: false, why: "L'oignon abîme le sang des chats, c'est dangereux.",
    draw: `<path d="M50 20 Q78 44 74 66 Q70 86 50 86 Q30 86 26 66 Q22 44 50 20 Z" fill="#d9a3e0" ${S()}/><path d="M50 20 Q40 50 50 86 M50 20 Q60 50 50 86" fill="none" stroke="#a46bb0" stroke-width="3"/><path d="M50 20 V8" ${S()}/>` },
  { id: 'grapes', name: 'Raisin', price: 8, ok: false, why: 'Le raisin peut abîmer les reins des chats.',
    draw: [[40, 34], [60, 34], [30, 52], [50, 52], [70, 52], [40, 70], [60, 70], [50, 86]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="11" fill="#9b6bd6" ${S(3.5)}/>`).join('') + `<path d="M50 24 Q56 12 66 12" fill="none" ${S()}/>` },
  { id: 'coffee', name: 'Café', price: 6, ok: false, why: 'La caféine est toxique pour les chats.',
    draw: `<path d="M24 34 H70 L66 80 Q64 88 56 88 H38 Q30 88 28 80 Z" fill="#fff" ${S()}/><path d="M70 44 Q86 44 84 58 Q82 70 68 68" fill="none" ${S()}/><ellipse cx="47" cy="36" rx="22" ry="5" fill="#6b3b1f" ${S(3)}/><path d="M40 24 q-4 -8 2 -14 M54 24 q-4 -8 2 -14" fill="none" stroke="#9a8592" stroke-width="3" stroke-linecap="round"/>` },
  { id: 'garlic', name: 'Ail', price: 4, ok: false, why: "L'ail est encore plus toxique que l'oignon pour les chats.",
    draw: `<path d="M50 24 Q82 50 74 72 Q66 88 50 88 Q34 88 26 72 Q18 50 50 24 Z" fill="#fbf4e4" ${S()}/><path d="M50 30 Q42 60 46 86 M50 30 Q60 60 56 86" fill="none" stroke="#d8c9a6" stroke-width="3"/><path d="M50 24 V12" ${S()}/>` },
];
export const foodSVG = (f) => svg(f.draw);

// Icônes de la barre du bas
export const NAV = {
  home: svg(`<path d="M14 48 L50 16 L86 48 V86 H14 Z" fill="#ffb3c8" ${S(5)}/><rect x="40" y="58" width="20" height="28" rx="3" fill="#fff" ${S(4)}/><path d="M40 30 V18 H52" fill="none" ${S(4)}/>`),
  pet: svg(`<path d="M22 44 L18 14 L42 30 Z M78 44 L82 14 L58 30 Z" fill="#b3b5be" ${S(5)}/><ellipse cx="50" cy="56" rx="34" ry="30" fill="#c3c5cc" ${S(5)}/><path d="M36 56 q5 -6 10 0 M54 56 q5 -6 10 0" fill="none" ${S(4)}/><path d="M46 66 h8 l-4 4 z" fill="#ff8fab"/>`),
  games: svg(`<path d="M16 40 Q16 28 30 28 H70 Q84 28 84 40 L90 66 Q92 80 78 78 L66 68 H34 L22 78 Q8 80 10 66 Z" fill="#9ad3ff" ${S(5)}/><path d="M32 42 V58 M24 50 H40" ${S(5)}/><circle cx="64" cy="46" r="5" fill="#ff7aa2" ${S(3)}/><circle cx="72" cy="56" r="5" fill="#ffd54d" ${S(3)}/>`),
  mood: svg(`<path d="M62 14 A36 36 0 1 0 86 66 A28 28 0 1 1 62 14 Z" fill="#ffd54d" ${S(5)}/><circle cx="74" cy="22" r="4" fill="#fff" ${S(2.5)}/><circle cx="86" cy="40" r="3" fill="#fff" ${S(2.5)}/>`),
  chat: svg(`<path d="M14 22 Q14 12 26 12 H74 Q86 12 86 24 V58 Q86 70 74 70 H44 L26 86 L30 70 H26 Q14 70 14 58 Z" fill="#c9b3ff" ${S(5)}/><circle cx="34" cy="42" r="5" fill="#141014"/><circle cx="50" cy="42" r="5" fill="#141014"/><circle cx="66" cy="42" r="5" fill="#141014"/>`),
  draw: svg(`<path d="M50 14 C24 14 12 34 14 52 C16 72 34 86 50 84 C58 84 58 76 54 70 C50 64 54 58 62 60 C76 62 88 56 88 42 C88 26 72 14 50 14 Z" fill="#ffe6c2" ${S(5)}/><circle cx="34" cy="40" r="6" fill="#ff5c8a" ${S(3)}/><circle cx="50" cy="28" r="6" fill="#6aa9ff" ${S(3)}/><circle cx="68" cy="34" r="6" fill="#7fd6c2" ${S(3)}/><circle cx="32" cy="60" r="6" fill="#b388ff" ${S(3)}/>`),
};
