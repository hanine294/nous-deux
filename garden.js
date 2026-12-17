// LE POTAGER D'ORANGE : on plante, on arrose, on désherbe, on chasse les limaces, on récolte… à deux, chacun quand il veut.
// Plus on récolte, plus le jardin monte de niveau : plus de parcelles, de nouvelles graines, un jardin qui s'embellit.
// Les récoltes bonnes pour Orange vont dans son garde-manger. Les autres (tomate, oignon, citron…) se vendent au marché.
const INK = '#141014';
const S = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (body) => `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

// Dessins des récoltes (style fait main, contours noirs)
const DRAW = {
  carrot: `<path d="M50 92 L30 36 Q50 26 70 36 Z" fill="#ff8a3d" ${S()}/><path d="M38 52 h10 M42 66 h8 M46 78 h6" ${S(3)}/><path d="M50 32 Q40 12 30 14 M50 32 Q52 10 58 8 M50 32 Q62 14 72 18" fill="none" stroke="#3ea55b" stroke-width="7" stroke-linecap="round"/>`,
  peas: `<path d="M14 60 Q50 20 88 46 Q56 84 14 60 Z" fill="#7bd36a" ${S()}/><circle cx="36" cy="54" r="8" fill="#a5ec8f" ${S(3)}/><circle cx="52" cy="50" r="8" fill="#a5ec8f" ${S(3)}/><circle cx="68" cy="50" r="8" fill="#a5ec8f" ${S(3)}/><path d="M88 46 Q94 36 90 28" fill="none" ${S(3)}/>`,
  strawberry: `<path d="M50 90 Q16 60 24 38 Q50 26 76 38 Q84 60 50 90 Z" fill="#ff4d6d" ${S()}/><path d="M28 34 L40 22 L50 32 L60 22 L72 34 Q50 42 28 34 Z" fill="#3ea55b" ${S(3)}/>${[[38, 50], [56, 48], [46, 62], [62, 64], [36, 68], [52, 78]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3" fill="#ffe08a"/>`).join('')}`,
  blueberry: `${[[34, 44], [62, 40], [48, 66], [72, 66], [28, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15" fill="#5b6ee1" ${S(3.5)}/><path d="M${x - 4} ${y - 8} l4 4 l4 -4" fill="none" stroke="#2c3a8f" stroke-width="2.5"/>`).join('')}`,
  catnip: `<path d="M50 92 V40" ${S()}/>${[[30, 70, -1], [70, 62, 1], [32, 48, -1], [68, 40, 1], [50, 24, 0]].map(([x, y, d]) => `<path d="M50 ${y + 6} Q${x} ${y - 10} ${x + d * 4} ${y - 14} Q${x + 12 * (d || 1)} ${y} 50 ${y + 6} Z" fill="#6fd08a" ${S(3)}/>`).join('')}<circle cx="50" cy="20" r="6" fill="#d9a3e0" ${S(3)}/>`,
  pumpkin: `<ellipse cx="50" cy="60" rx="38" ry="28" fill="#ff9a3d" ${S()}/><path d="M50 32 Q36 60 50 88 M50 32 Q64 60 50 88 M28 40 Q20 60 30 82 M72 40 Q80 60 70 82" fill="none" stroke="#c96a1c" stroke-width="3"/><path d="M50 34 Q48 20 58 14" fill="none" stroke="#3ea55b" stroke-width="7" stroke-linecap="round"/>`,
  apple: `<path d="M50 30 Q74 18 84 44 Q88 78 60 88 Q50 84 40 88 Q12 78 16 44 Q26 18 50 30 Z" fill="#ff5a5a" ${S()}/><path d="M50 30 Q50 18 56 12" ${S(4)} fill="none"/><path d="M56 20 Q70 10 76 20 Q66 28 56 20 Z" fill="#3ea55b" ${S(3)}/><ellipse cx="34" cy="48" rx="5" ry="9" fill="#ffffff80"/>`,
  watermelon: `<path d="M8 40 A42 42 0 0 0 92 40 Z" fill="#3ea55b" ${S()}/><path d="M16 40 A34 34 0 0 0 84 40 Z" fill="#ff5a7a"/>${[[34, 52], [50, 58], [66, 52], [42, 66], [58, 66]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2.5" ry="4" fill="${INK}"/>`).join('')}<path d="M8 40 H92" ${S()}/>`,
  cucumber: `<path d="M18 70 Q14 54 30 46 L72 26 Q88 22 88 36 Q90 46 76 52 L34 74 Q22 80 18 70 Z" fill="#4cbf5e" ${S()}/>${[[36, 58], [52, 50], [68, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#2e7d3b"/>`).join('')}`,
  tomato: `<circle cx="50" cy="58" r="32" fill="#ff4d4d" ${S()}/><path d="M34 30 L44 36 L50 26 L56 36 L66 30 L60 42 Q50 46 40 42 Z" fill="#3ea55b" ${S(3)}/><ellipse cx="38" cy="52" rx="5" ry="8" fill="#ffffff70"/>`,
  onion: `<path d="M50 20 Q78 44 74 66 Q70 86 50 86 Q30 86 26 66 Q22 44 50 20 Z" fill="#d9a3e0" ${S()}/><path d="M50 20 Q40 50 50 86 M50 20 Q60 50 50 86" fill="none" stroke="#a46bb0" stroke-width="3"/>`,
  lemon: `<path d="M14 54 Q20 26 52 24 Q84 26 88 52 Q84 80 52 80 Q20 80 14 54 Z" fill="#ffe14d" ${S()}/><path d="M10 54 L16 52 M88 50 L94 50" ${S(4)}/><ellipse cx="40" cy="44" rx="10" ry="5" fill="#ffffffa0"/>`,
  lovefruit: `<path d="M50 88 Q10 60 18 36 Q26 16 50 32 Q74 16 82 36 Q90 60 50 88 Z" fill="#ff7ab8" ${S()}/><path d="M50 32 Q50 18 58 10" fill="none" stroke="#3ea55b" stroke-width="6" stroke-linecap="round"/><path d="M32 42 Q36 34 42 38" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><text x="50" y="66" text-anchor="middle" font-size="18" font-weight="900" fill="#fff">✦</text>`,
};
// Les graines. h = heures de pousse (en vrai temps, seulement quand c'est arrosé), n = nombre récolté, lv = niveau du jardin pour la débloquer
// safe = bon pour Orange (va au garde-manger) ; sinon : vendu au marché (sell = pièces)
export const SEEDS = [
  { id: 'carrot', name: 'Carotte', lv: 1, h: 1, n: 2, xp: 6, safe: true, food: 12, joy: 6, price: 2 },
  { id: 'peas', name: 'Petits pois', lv: 1, h: 1.5, n: 2, xp: 7, safe: true, food: 14, joy: 6, price: 2 },
  { id: 'strawberry', name: 'Fraise', lv: 1, h: 2, n: 3, xp: 9, safe: true, food: 8, joy: 14, price: 3 },
  { id: 'tomato', name: 'Tomate', lv: 2, h: 2, n: 3, xp: 9, safe: false, sell: 6, why: 'Les tomates (surtout les feuilles et les vertes) sont mauvaises pour les chats', price: 3 },
  { id: 'catnip', name: 'Herbe à chat', lv: 2, h: 2.5, n: 2, xp: 10, safe: true, food: 2, joy: 40, price: 4 },
  { id: 'blueberry', name: 'Myrtilles', lv: 2, h: 3, n: 3, xp: 12, safe: true, food: 8, joy: 12, price: 4 },
  { id: 'onion', name: 'Oignon', lv: 3, h: 1, n: 3, xp: 6, safe: false, sell: 4, why: 'L’oignon est toxique pour les chats', price: 1 },
  { id: 'cucumber', name: 'Concombre', lv: 3, h: 3, n: 2, xp: 12, safe: true, food: 10, joy: 8, price: 4 },
  { id: 'pumpkin', name: 'Citrouille', lv: 3, h: 6, n: 2, xp: 25, safe: true, food: 30, joy: 10, price: 6 },
  { id: 'watermelon', name: 'Pastèque', lv: 4, h: 6, n: 2, xp: 25, safe: true, food: 18, joy: 20, price: 6 },
  { id: 'apple', name: 'Pommier', lv: 4, h: 8, n: 4, xp: 32, safe: true, food: 14, joy: 12, price: 8 },
  { id: 'lemon', name: 'Citronnier', lv: 5, h: 5, n: 4, xp: 22, safe: false, sell: 10, why: 'Les agrumes sont mauvais pour les chats', price: 6 },
  { id: 'lovefruit', name: 'Fruit d’amour', lv: 5, h: 4, n: 1, xp: 40, safe: true, food: 20, joy: 30, love: true, both: true, price: 10 },
];
export const produceSVG = (id) => svg(DRAW[id] || '');
export const PRODUCE_FOODS = SEEDS.filter((s) => s.safe).map((s) => ({ id: 'g_' + s.id, name: s.name, garden: true, food: s.food, joy: s.joy, ok: true, draw: DRAW[s.id] }));

export const LEVELS = [0, 40, 110, 220, 380, 600, 900];
export const PLOTS = [4, 6, 9, 12, 16, 16, 20];
export const gardenLevel = (xp = 0) => { let l = 1; LEVELS.forEach((t, i) => { if (xp >= t) l = i + 1; }); return Math.min(7, l); };
export const plotsFor = (lvl) => PLOTS[Math.min(PLOTS.length - 1, lvl - 1)];

const WET = 3 * 3.6e6, WEED = 2 * 3.6e6, SLUG = 3 * 3.6e6;
// L'état d'une parcelle, calculé à l'instant (rien ne tourne quand l'app est fermée)
export function plotNow(p, now = Date.now()) {
  if (!p?.s) return null;
  const seed = SEEDS.find((x) => x.id === p.s); if (!seed) return null;
  const weeds = Math.min(3, Math.floor((now - (p.wd || p.at)) / WEED));
  const slugs = Math.min(2, Math.floor((now - (p.sl || p.at)) / SLUG));
  const speed = (weeds >= 2 ? 0.5 : 1) * (slugs >= 1 ? 0.6 : 1);
  const wetPart = Math.max(0, Math.min(now, (p.w || 0) + WET) - (p.t || p.at));
  const g = (p.g || 0) + wetPart * speed;
  const need = seed.h * 3.6e6, prog = Math.min(1, g / need);
  const wetLeft = Math.max(0, (p.w || 0) + WET - now);
  const both = !!(p.care?.a && p.care?.b);
  return { seed, g, prog, ready: prog >= 1 && (!seed.both || both), weeds, slugs, wet: wetLeft > 0, wetLeft, both, stage: prog >= 1 ? 3 : prog > 0.55 ? 2 : prog > 0.15 ? 1 : 0 };
}
// Appliquer une action : on « fige » la pousse jusqu'à maintenant, puis on change la parcelle
export function touchPlot(p, role, change = {}, now = Date.now()) {
  const st = plotNow(p, now);
  return { ...p, g: st ? st.g : 0, t: now, care: { ...(p.care || {}), [role]: now }, ...change };
}
// Dessin d'une parcelle (terre + plante selon le stade)
export function plotSVG(st) {
  const soil = `<rect x="4" y="56" width="92" height="40" rx="14" fill="${st?.wet ? '#7a4f2c' : '#b07a4a'}" ${S(3.5)}/>${[20, 40, 60, 80].map((x) => `<path d="M${x - 6} 74 q6 -5 12 0" fill="none" stroke="${st?.wet ? '#5a361a' : '#8a5a32'}" stroke-width="3"/>`).join('')}`;
  if (!st) return svg(soil);
  const weeds = Array.from({ length: st.weeds }, (_, i) => `<path d="M${14 + i * 30} 66 l-4 -14 M${14 + i * 30} 66 l4 -12 M${14 + i * 30} 66 l0 -16" stroke="#6b8f2a" stroke-width="4" stroke-linecap="round"/>`).join('');
  const slugs = Array.from({ length: st.slugs }, (_, i) => `<g transform="translate(${66 - i * 46} 70)"><ellipse cx="0" cy="0" rx="12" ry="6" fill="#c9a26b" ${S(2.5)}/><path d="M8 -4 l4 -8 M4 -4 l2 -8" ${S(2)}/></g>`).join('');
  const sp = st.stage;
  let plant = '';
  if (sp === 0) plant = `<ellipse cx="50" cy="62" rx="10" ry="5" fill="#8a5a32" ${S(3)}/><path d="M50 60 q-2 -6 2 -10" stroke="#3ea55b" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  if (sp === 1) plant = `<path d="M50 64 V40" ${S(4)}/><path d="M50 50 Q34 40 30 30 Q46 30 50 46 Z M50 46 Q64 34 72 30 Q70 44 50 50 Z" fill="#6fd08a" ${S(3)}/>`;
  if (sp >= 2) plant = `<path d="M50 66 V22" ${S(4)}/>${[[30, 48], [70, 42], [34, 30], [66, 24]].map(([x, y]) => `<path d="M50 ${y + 8} Q${x} ${y} ${x} ${y - 8} Q${(x + 50) / 2} ${y - 6} 50 ${y + 8} Z" fill="#5cc073" ${S(3)}/>`).join('')}`;
  const fruit = sp === 3 ? `<g transform="translate(26 0) scale(0.5)">${DRAW[st.seed.id]}</g>` : sp === 2 ? `<circle cx="50" cy="18" r="5" fill="#fff4b0" ${S(2.5)}/>` : '';
  const glow = st.ready ? `<circle cx="50" cy="30" r="30" fill="#fff4b0" opacity=".55"/>` : '';
  return svg(`${glow}${soil}${plant}${fruit}${weeds}${slugs}`);
}
// Décor du jardin : il s'embellit avec le niveau
export function gardenDecor(lvl) {
  const parts = [`<rect width="400" height="120" fill="#bfe6ff"/><circle cx="350" cy="30" r="18" fill="#ffe14d" ${S(3)}/><rect y="90" width="400" height="30" fill="#8fd070"/>`];
  if (lvl >= 2) parts.push(`${[20, 60, 100, 140, 180, 220, 260, 300, 340, 380].map((x) => `<rect x="${x - 6}" y="70" width="12" height="40" rx="3" fill="#fff4dc" ${S(2.5)}/>`).join('')}<rect x="0" y="80" width="400" height="8" fill="#fff4dc" ${S(2)}/>`);
  if (lvl >= 3) parts.push(`<path d="M40 90 V40" stroke="#8a5a32" stroke-width="10"/><circle cx="40" cy="36" r="26" fill="#5cc073" ${S(3)}/><circle cx="32" cy="30" r="4" fill="#ff5a5a"/><circle cx="50" cy="40" r="4" fill="#ff5a5a"/>`);
  if (lvl >= 4) parts.push(`<ellipse cx="300" cy="104" rx="46" ry="10" fill="#6aa9ff" ${S(3)}/><path d="M282 100 q6 -4 12 0" stroke="#fff" stroke-width="3" fill="none"/>`);
  if (lvl >= 5) parts.push(`${[150, 180, 210].map((x, i) => `<path d="M${x} 104 V88" stroke="#3ea55b" stroke-width="3"/><circle cx="${x}" cy="86" r="7" fill="${['#ff7ab8', '#ffe14d', '#c9a0ff'][i]}" ${S(2)}/>`).join('')}`);
  if (lvl >= 6) parts.push(`<path d="M230 90 L230 60 L262 44 L294 60 L294 90 Z" fill="#ffd8a8" ${S(3)}/><path d="M226 62 L262 40 L298 62" fill="none" stroke="#e0245e" stroke-width="7" stroke-linecap="round"/>`);
  return `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>`;
}
