// Les deux personnages, style « avatar dessiné à la main » : contours noirs nets, couleurs plates,
// grande tête arrondie, gros yeux mi-clos à paupière lourde, sourcils épais, petite bouche ronde, pas de nez.
// Corps entier. Dessinés d'après la description de la personne.
import { WARDROBE } from './pet.js';
export let HAIR = 4; // coiffure choisie (0 = l'ancienne)
export const setHair = (n) => (HAIR = n);
const INK = '#141014', JEAN = '#3f6db3', JEAN_D = '#2f568f', RED = '#d4202c', WHITE = '#fbfbfb', WHITE_D = '#dcdce2';
const S = (w = 4.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

// ---------- La garde-robe des parents (c'est l'autre qui choisit !) ----------
// Les accessoires tête / yeux / cou sont LES MÊMES que ceux d'Orange (pour être assortis), redessinés à la taille d'une tête humaine.
// stage = étape de croissance d'Orange à partir de laquelle l'habit apparaît (la garde-robe se remplit quand il grandit).
const PAT = {
  heart: (c) => `<path d="M100 214 c-10 -10 -20 0 -10 10 l10 10 l10 -10 c10 -10 0 -20 -10 -10z" fill="${c}" ${S(2.5)}/>`,
  stripes: (c) => [186, 204, 222, 238].map((y) => `<path d="M60 ${y} H140" stroke="${c}" stroke-width="8"/>`).join(''),
  star: (c) => `<path d="M100 196 l6 13 l14 2 l-10 10 l3 14 l-13 -7 l-13 7 l3 -14 l-10 -10 l14 -2 z" fill="${c}" ${S(2.5)}/>`,
  xmas: (c) => `<rect x="60" y="204" width="80" height="12" fill="#fff"/>${[70, 90, 110, 130].map((x) => `<path d="M${x} 228 l5 -8 l5 8 z" fill="#fff"/>`).join('')}`,
  cat: (c) => `<g transform="translate(100 214)"><circle r="14" fill="#b3b5be" ${S(2.5)}/><path d="M-12 -6 l-3 -12 l10 6 M12 -6 l3 -12 l-10 6" fill="#b3b5be" ${S(2.5)}/><path d="M-6 -2 q3 3 6 0 M2 -2 q3 3 6 0" fill="none" ${S(2)}/></g>`,
  num: (c) => `<text x="100" y="228" text-anchor="middle" font-size="26" font-weight="900" fill="${c}" font-family="sans-serif">7</text>`,
  dots: (c) => [[76, 196], [96, 210], [118, 198], [128, 226], [84, 232], [106, 240], [70, 216]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${c}"/>`).join(''),
  flowers: (c) => [[80, 200], [116, 214], [90, 244], [126, 254], [70, 266]].map(([x, y]) => `<g transform="translate(${x} ${y})">${[0, 1, 2, 3, 4].map((k) => `<circle cx="${(Math.cos(k * 1.26) * 5).toFixed(1)}" cy="${(Math.sin(k * 1.26) * 5).toFixed(1)}" r="3.5" fill="${c}"/>`).join('')}<circle r="2.5" fill="#ffd54d"/></g>`).join(''),
  buttons: () => `<path d="M100 180 V246" stroke="#2f568f" stroke-width="3"/>${[194, 212, 230].map((y) => `<circle cx="106" cy="${y}" r="3" fill="#ffd54d" ${S(1.5)}/>`).join('')}`,
};
export const HWEAR = [
  // Hauts
  { id: 'tw', slot: 'top', label: 'T-shirt blanc', stage: 0, c: '#fbfbfb', d: '#dcdce2' },
  { id: 'tshirt', slot: 'top', label: 'T-shirt cœur', stage: 0, c: '#ff9fb5', d: '#e57f98', pat: ['heart', '#fff'], match: 'tshirt' },
  { id: 'hoodie', slot: 'top', label: 'Sweat menthe', stage: 0, c: '#7fd6c2', d: '#5fbfa9', match: 'hoodie' },
  { id: 'xmas', slot: 'top', label: 'Pull de Noël', stage: 0, c: '#e5323f', d: '#b8242f', pat: ['xmas'], match: 'xmas' },
  { id: 'pyjama', slot: 'top', label: 'Haut de pyjama', stage: 0, c: '#bfe6ff', d: '#9fcdeb', pat: ['star', '#ffd54d'], match: 'pyjama' },
  { id: 'cattee', slot: 'top', label: 'T-shirt Orange', stage: 0, c: '#fff3c4', d: '#e8d9a0', pat: ['cat'] },
  { id: 'stripes', slot: 'top', label: 'Pull rayé', stage: 1, c: '#fff', d: '#e6e6ee', pat: ['stripes', '#ff5c8a'], match: 'stripes' },
  { id: 'jersey', slot: 'top', label: 'Maillot de foot', stage: 1, c: '#2fbf71', d: '#24995a', pat: ['num', '#fff'], match: 'jersey' },
  { id: 'jeanjacket', slot: 'top', label: 'Veste en jean', stage: 1, c: '#3f6db3', d: '#2f568f', pat: ['buttons'], match: 'jeanjacket' },
  { id: 'raincoat', slot: 'top', label: 'Ciré jaune', stage: 1, c: '#ffd54d', d: '#e8b923', match: 'raincoat' },
  { id: 'black', slot: 'top', label: 'Pull noir chic', stage: 2, c: '#2e2a33', d: '#1d1a22' },
  { id: 'lilac', slot: 'top', label: 'Pull lilas', stage: 2, c: '#c7b3ff', d: '#a892e8', pat: ['heart', '#ff7aa2'] },
  { id: 'gold', slot: 'top', label: 'Chemise dorée', stage: 3, c: '#ffd54d', d: '#e8b923', pat: ['buttons'] },
  // Bas
  { id: 'jean', slot: 'bottom', label: 'Jean bleu', stage: 0, c: '#3f6db3', d: '#2f568f' },
  { id: 'jog', slot: 'bottom', label: 'Jogging gris', stage: 0, c: '#9a9ca6', d: '#7d7f88' },
  { id: 'pinkpants', slot: 'bottom', label: 'Pantalon rose', stage: 1, c: '#ff9fb5', d: '#e57f98' },
  { id: 'beige', slot: 'bottom', label: 'Pantalon beige', stage: 1, c: '#e8d2b0', d: '#cdb38c' },
  { id: 'pyjpants', slot: 'bottom', label: 'Bas de pyjama', stage: 0, c: '#bfe6ff', d: '#9fcdeb' },
  { id: 'blackpants', slot: 'bottom', label: 'Pantalon noir', stage: 2, c: '#2e2a33', d: '#1d1a22' },
  // Robes (elle)
  { id: 'jeandress', slot: 'dress', label: 'Robe en jean', stage: 0, c: '#3f6db3', d: '#2f568f', her: true },
  { id: 'dots', slot: 'dress', label: 'Robe à pois', stage: 0, c: '#ff7aa2', d: '#e05c86', pat: ['dots', '#fff'], her: true, match: 'dots' },
  { id: 'flowerdress', slot: 'dress', label: 'Robe à fleurs', stage: 1, c: '#fff3c4', d: '#e8d9a0', pat: ['flowers', '#ff8fab'], her: true },
  { id: 'reddress', slot: 'dress', label: 'Robe rouge', stage: 2, c: '#e5323f', d: '#b8242f', her: true },
  { id: 'golddress', slot: 'dress', label: 'Robe de soirée', stage: 3, c: '#ffd54d', d: '#e8b923', pat: ['star', '#fff'], her: true },
  // Chaussures
  { id: 'whites', slot: 'shoes', label: 'Baskets blanches', stage: 0, c: '#fbfbfb', match: 'sneakers' },
  { id: 'pinks', slot: 'shoes', label: 'Baskets roses', stage: 0, c: '#ff9fb5' },
  { id: 'boots', slot: 'shoes', label: 'Bottes de pluie', stage: 0, c: '#ffd54d', match: 'boots' },
  { id: 'slippers', slot: 'shoes', label: 'Chaussons lapin', stage: 0, c: '#ffc9d6', match: 'slippers' },
  { id: 'brown', slot: 'shoes', label: 'Bottines marron', stage: 2, c: '#8b5e3c' },
  // Accessoires pris dans la garde-robe d'Orange (assortis)
  ...['bow', 'flower', 'beanie', 'santa', 'party', 'bunny', 'tiara', 'cap', 'cowboy', 'chef', 'headphones', 'hat', 'witch', 'crown'].map((id) => ({ id, slot: 'head', match: id })),
  ...['hearts', 'round', 'nerd', 'stars', 'sun', 'mask', 'monocle'].map((id) => ({ id, slot: 'eyes', match: id })),
  ...['scarf', 'bowtie', 'lei', 'locket', 'pearls', 'bandana', 'medal', 'tie'].map((id) => ({ id, slot: 'neck', match: id })),
].map((w) => { const o = w.match && WARDROBE.find((x) => x.id === w.match); return { ...w, label: w.label || o?.label || w.id, stage: w.stage ?? o?.stage ?? 0, orange: o }; });
export const HSLOTS = [{ id: 'top', label: 'Haut' }, { id: 'bottom', label: 'Bas' }, { id: 'dress', label: 'Robe' }, { id: 'shoes', label: 'Chaussures' }, { id: 'head', label: 'Tête' }, { id: 'eyes', label: 'Yeux' }, { id: 'neck', label: 'Cou' }];
const HW = Object.fromEntries(HWEAR.map((w) => [w.id, w]));
// accessoire d'Orange redessiné sur une tête humaine (tête plus haute, yeux plus écartés, cou plus bas)
function accSVG(id, slot) {
  const o = HW[id]?.orange; if (!o?.svg) return '';
  if (slot === 'head') return `<g transform="translate(100 64) scale(1.08) translate(-100 -78)">${o.svg}</g>`;
  if (slot === 'eyes') return `<g transform="translate(100 110) scale(1.3 1.15) translate(-100 -100)">${o.svg}</g>`;
  return `<g transform="translate(100 176) scale(.95) translate(-100 -146)">${o.svg}</g>`;
}
function wearParts(wear, her) {
  const w = wear || {}, get = (sl, def) => HW[w[sl]] || HW[def];
  const dress = her ? (w.dress === '' ? null : HW[w.dress] || (w.top || w.bottom ? null : HW.jeandress)) : null;
  const top = get('top', 'tw'), bot = get('bottom', 'jean'), shoes = get('shoes', 'whites');
  return { dress, top, bot, shoes, acc: ['head', 'eyes', 'neck'].map((sl) => (w[sl] ? accSVG(w[sl], sl) : '')).join('') };
}
function eyes(lashes) {
  const eye = (x0, x1, flip) => {
    const m = (x0 + x1) / 2;
    const lash = lashes ? `<path d="M${flip ? x1 : x0} 98 l${flip ? 7 : -7} -6" fill="none" ${S(4)}/>` : '';
    return `<path d="M${x0} 98 L${x1} 98 Q${x1 + 1} 122 ${m} 123 Q${x0 - 1} 122 ${x0} 98 Z" fill="#fff" ${S(4)}/>
      <path d="M${m - 11} 99 L${m + 11} 99 Q${m + 11} 116 ${m} 116 Q${m - 11} 116 ${m - 11} 99 Z" fill="${INK}"/>
      <path d="M${x0 - 3} 98 L${x1 + 3} 98" ${S(7)}/>${lash}`;
  };
  return eye(56, 92, false) + eye(108, 144, true);
}
const brows = (her, angry) => angry
  ? `<path d="M58 78 L92 88 M108 88 L142 78" fill="none" ${S(her ? 6 : 8)}/>`
  : her
  ? `<path d="M58 84 Q74 76 92 82 M108 82 Q126 76 142 84" fill="none" ${S(6)}/>`
  : `<path d="M55 84 L92 81 M108 81 L145 84" fill="none" ${S(8)}/>`;
// Bouche selon l'humeur : 0 super, 1 bien, 2 bof (neutre, bouche ronde), 3 triste, 4 énervé·e
export function mouth(m = 2) {
  if (m === 0) return `<path d="M86 136 Q100 136 114 136 Q112 152 100 152 Q88 152 86 136 Z" fill="#3a1a12" ${S(3.5)}/><path d="M92 146 Q100 150 108 146" fill="none" stroke="#e86a7d" stroke-width="3" stroke-linecap="round"/>`;
  if (m === 1) return `<path d="M88 138 Q100 150 112 138" fill="none" ${S(4)}/>`;
  if (m === 3) return `<path d="M88 148 Q100 136 112 148" fill="none" ${S(4)}/>`;
  if (m === 4) return `<path d="M88 146 Q94 140 100 144 Q106 140 112 146" fill="none" ${S(4)}/>`;
  return `<ellipse cx="100" cy="142" rx="5" ry="6" fill="#3a1a12" ${S(3)}/>`;
}
const ear = (x, flip, skin) => `<ellipse cx="${x}" cy="104" rx="13" ry="18" fill="${skin}" ${S()}/>
  <path d="M${x + (flip ? 3 : -3)} 96 q${flip ? -7 : 7} -2 ${flip ? -6 : 6} 6 q-1 5 ${flip ? 4 : -4} 8" fill="none" ${S(3)}/>`;
const headShape = (skin) => `<path d="M40 74 Q40 30 100 30 Q160 30 160 74 L158 118 Q156 162 100 164 Q44 162 42 118 Z" fill="${skin}" ${S()}/>`;

function body({ skin, top, topD, longDress, bracelet, pants = JEAN, pantsD = JEAN_D, shoes = WHITE, pat = '' }) {
  const arms = `
    <path d="M52 190 Q40 214 42 236" fill="none" stroke="${INK}" stroke-width="19" stroke-linecap="round"/>
    <path d="M52 190 Q40 214 42 236" fill="none" stroke="${skin}" stroke-width="11" stroke-linecap="round"/>
    <path d="M148 190 Q160 214 158 236" fill="none" stroke="${INK}" stroke-width="19" stroke-linecap="round"/>
    <path d="M148 190 Q160 214 158 236" fill="none" stroke="${skin}" stroke-width="11" stroke-linecap="round"/>
    <rect x="${bracelet === 'left' ? 31 : 147}" y="222" width="22" height="8" rx="4" fill="${RED}" ${S(3)}/>
    <circle cx="42" cy="242" r="10" fill="${skin}" ${S(4)}/><circle cx="158" cy="242" r="10" fill="${skin}" ${S(4)}/>`;
  const sleeves = `<path d="M62 174 Q44 178 40 200 L58 206 Z" fill="${top}" ${S()}/><path d="M138 174 Q156 178 160 200 L142 206 Z" fill="${top}" ${S()}/>`;
  const neck = `<rect x="88" y="156" width="24" height="22" fill="${skin}" ${S()}/><path d="M90 166 h20" stroke="#0003" stroke-width="6"/>`;
  if (longDress) {
    return `${arms}
      <ellipse cx="80" cy="290" rx="17" ry="8" fill="${shoes}" ${S(4)}/><ellipse cx="120" cy="290" rx="17" ry="8" fill="${shoes}" ${S(4)}/>
      <path d="M64 174 Q100 166 136 174 L154 284 Q100 294 46 284 Z" fill="${top}" ${S()}/>
      <path d="M118 172 L136 174 L154 284 Q140 287 128 288 Z" fill="${topD}"/>
      <path d="M72 230 L64 282 M100 232 V288 M128 230 L136 282" fill="none" stroke="${topD}" stroke-width="3" stroke-linecap="round"/>
      ${pat ? `<g clip-path="url(#dressclip)">${pat}</g><clipPath id="dressclip"><path d="M64 174 Q100 166 136 174 L154 284 Q100 294 46 284 Z"/></clipPath>` : ''}
      ${sleeves}${neck}<path d="M88 176 Q100 186 112 176" fill="none" ${S(4)}/>`;
  }
  return `${arms}
    <rect x="70" y="236" width="28" height="46" rx="6" fill="${pants}" ${S()}/>
    <rect x="102" y="236" width="28" height="46" rx="6" fill="${pants}" ${S()}/>
    <rect x="116" y="240" width="11" height="38" fill="${pantsD}"/>
    <path d="M52 294 Q52 272 78 272 Q100 272 100 294 Z" fill="${shoes}" ${S()}/>
    <path d="M100 294 Q100 272 122 272 Q148 272 148 294 Z" fill="${shoes}" ${S()}/>
    <path d="M56 288 H97 M103 288 H144 M72 278 l8 0 M120 278 l8 0" fill="none" ${S(3)}/>
    <path d="M62 174 Q100 164 138 174 L142 246 Q100 254 58 246 Z" fill="${top}" ${S()}/>
    <path d="M120 170 L138 174 L142 246 Q132 248 124 249 Z" fill="${topD}"/>
    ${pat ? `<g clip-path="url(#topclip)">${pat}</g><clipPath id="topclip"><path d="M62 174 Q100 164 138 174 L142 246 Q100 254 58 246 Z"/></clipPath>` : ''}
    ${sleeves}${neck}<path d="M88 176 Q100 186 112 176" fill="none" ${S(4)}/>`;
}

// Lui : peau foncée, mini afro court sans dégradé, t-shirt blanc, jean bleu, baskets blanches, bracelet rouge.
export function himSVG({ mood, wear } = {}) {
  const W = wearParts(wear, false), patOf = (x) => (x?.pat ? PAT[x.pat[0]](x.pat[1]) : '');
  const skin = '#57331f';
  const curls = [];
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (1.06 + (i / 25) * 0.88);
    curls.push(`<circle cx="${(100 + 58 * Math.cos(a)).toFixed(1)}" cy="${(76 + 46 * Math.sin(a)).toFixed(1)}" r="4.5"/>`);
  }
  const tex = [[70, 46], [86, 40], [100, 38], [114, 40], [130, 46], [62, 58], [138, 58], [78, 52], [122, 52], [100, 48]]
    .map(([x, y]) => `<path d="M${x - 3} ${y} q3 -3 6 0" fill="none" stroke="#3b2a24" stroke-width="1.8" stroke-linecap="round"/>`).join('');
  return `<svg viewBox="0 0 200 310">
    <ellipse cx="100" cy="298" rx="62" ry="7" fill="#0002"/>
    ${body({ skin, top: W.top.c, topD: W.top.d, bracelet: 'left', pants: W.bot.c, pantsD: W.bot.d, shoes: W.shoes.c, pat: patOf(W.top) })}
    ${ear(36, false, skin)}${ear(164, true, skin)}
    ${headShape(skin)}
    <g fill="#140d0b" ${S(4)}>${curls.join('')}</g>
    <path d="M44 74 Q42 32 100 30 Q158 32 156 74 Q150 56 100 55 Q50 56 44 74 Z" fill="#140d0b"/>
    <path d="M44 74 Q50 56 100 55 Q150 56 156 74" fill="none" ${S(4)}/>
    ${tex}
    ${brows(false, mood === 4)}${eyes(false)}${mouth(mood ?? 2)}${W.acc}
  </svg>`.replaceAll('topclip', 'tc' + ++CID).replaceAll('dressclip', 'dc' + CID);
}

// Elle : peau foncée un peu plus claire, locks au niveau des épaules, robe longue bleu jean,
// bracelet rouge. Pas de nez ni de piercings (choix de la personne).
// Une loc = un tube lisse aux bouts arrondis (contour noir + couleur), sans segments.
const loc = (d, hair, w = 13) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w + 7}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${hair}" stroke-width="${w}" stroke-linecap="round"/>`;
const hl = (d, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>`;
// 3 coiffures de locs à choisir
function herHair(style, hair, hairL) {
  if (style === 1) { // raie au milieu, locs épaisses qui tombent sur les épaules
    const L = [[40, 84, 26, 140, 30, 188], [48, 72, 36, 134, 42, 196], [58, 62, 46, 110, 50, 150]];
    const side = (k) => L.map(([x0, y0, x1, y1, x2, y2]) => { const f = (x) => (k ? 200 - x : x); return loc(`M${f(x0)} ${y0} Q${f(x1)} ${y1} ${f(x2)} ${y2}`, hair); }).join('');
    return {
      back: `<path d="M34 86 Q30 26 100 22 Q170 26 166 86 L168 176 L32 176 Z" fill="${hair}" ${S()}/>${loc('M40 100 Q28 150 36 196', hair)}${loc('M160 100 Q172 150 164 196', hair)}`,
      top: `<path d="M40 82 Q36 24 100 22 Q164 24 160 82 Q150 50 104 46 L100 34 L96 46 Q50 50 40 82 Z" fill="${hair}" ${S()}/>${hl('M60 50 Q76 36 94 34', hairL)}${hl('M140 50 Q124 36 106 34', hairL)}`,
      front: side(false) + side(true) + hl('M46 110 Q42 150 46 182', hairL) + hl('M154 110 Q158 150 154 182', hairL),
    };
  }
  if (style === 2) { // demi-queue : chignon de locs en haut, le reste tombe jusqu'aux épaules
    const fall = [[46, 84, 34, 140, 40, 188], [58, 92, 50, 146, 54, 192], [154, 84, 166, 140, 160, 188], [142, 92, 150, 146, 146, 192]];
    return {
      back: `<path d="M36 90 Q32 40 100 34 Q168 40 164 90 L164 170 L36 170 Z" fill="${hair}" ${S()}/>` + fall.map(([a, b, c, d, e, f]) => loc(`M${a} ${b} Q${c} ${d} ${e} ${f}`, hair)).join(''),
      top: `<circle cx="100" cy="22" r="19" fill="${hair}" ${S()}/>${hl('M88 18 Q100 8 112 18 M87 27 Q100 34 113 27', hairL)}
        <path d="M40 84 Q38 32 100 30 Q162 32 160 84 Q140 56 100 54 Q60 56 40 84 Z" fill="${hair}" ${S()}/>
        <path d="M84 36 Q92 40 100 40 Q108 40 116 36" fill="none" ${S(4)}/>${hl('M58 54 Q72 42 90 40', hairL)}${hl('M142 54 Q128 42 110 40', hairL)}`,
      front: loc('M44 76 Q36 120 40 160', hair, 11) + loc('M156 76 Q164 120 160 160', hair, 11),
    };
  }
  if (style === 4 || style === 5) { // de vraies locs : plein de mèches rondes séparées, du haut de la tête jusqu'aux épaules
    const w = style === 4 ? 9 : 12, gap = style === 4 ? 9 : 12, cuff = style === 5;
    const strand = (x0, y0, x1, y1, x2, y2) => loc(`M${x0} ${y0} Q${x1} ${y1} ${x2} ${y2}`, hair, w)
      + (cuff ? `<rect x="${x2 - 6}" y="${y2 - 22}" width="12" height="6" rx="2" fill="#f0c03a" ${S(1.8)}/>` : '');
    // derrière la tête : rideau de locs
    let back = '';
    for (let x = 30; x <= 170; x += gap) { const k = (x - 100) / 70; back += loc(`M${100 + k * 40} 40 Q${x + k * 8} 120 ${x + k * 4} ${184 + Math.round(Math.sin(x) * 6)}`, hair, w); if (0) strand(100 + k * 40, 40, x + k * 8, 120, x + k * 4, 184 + Math.round(Math.sin(x) * 6)); }
    // sur le dessus : les locs partent du sommet du crâne vers l'arrière et les côtés
    let top = `<path d="M40 84 Q36 26 100 24 Q164 26 160 84 Q150 58 100 56 Q50 58 40 84 Z" fill="${hair}" ${S()}/>`;
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (1.08 + i * 0.105), ex = 100 + 60 * Math.cos(a), ey = 82 + 50 * Math.sin(a);
      top += loc(`M${100 + 6 * Math.cos(a)} ${30} Q${(100 + ex) / 2} ${Math.min(30, ey) - 4} ${ex.toFixed(1)} ${ey.toFixed(1)}`, hair, w - 1); }
    // devant : locs qui tombent le long des joues, en dehors du visage
    let front = '';
    [[44, 80, 30, 140, 34, 190], [52, 74, 40, 140, 46, 196], [36, 92, 24, 150, 26, 182]].forEach(([a, b, c, d, e, f]) => {
      front += strand(a, b, c, d, e, f) + strand(200 - a, b, 200 - c, d, 200 - e, f); });
    return { back, top, front: front + `<path d="M44 84 Q60 62 100 60 Q140 62 156 84" fill="none" ${S(4)}/>` };
  }
  // 3 : raie sur le côté, belle mèche sur le front et du volume
  const lobes = (x0, n) => Array.from({ length: n }, (_, i) => `Q${x0 + i * 14 + 7} ${200} ${x0 + i * 14 + 14} ${190}`).join(' ');
  return {
    back: `<path d="M26 90 Q20 18 104 16 Q184 20 174 92 L176 190 ${lobes(176, 0)} Q168 202 160 192 Q152 202 144 192 L140 150 L60 150 L56 192 Q48 202 40 192 Q32 202 24 190 Z" fill="${hair}" ${S()}/>`,
    top: `<path d="M38 96 Q30 22 104 20 Q170 22 162 86 Q150 52 120 46 Q84 44 70 62 Q56 76 50 100 Z" fill="${hair}" ${S()}/>
      <path d="M120 46 Q90 50 66 74 Q52 90 48 110" fill="none" ${S(4)}/>${hl('M118 32 Q86 36 64 58', hairL)}${hl('M134 34 Q150 44 156 62', hairL)}`,
    front: loc('M42 100 Q26 140 32 188', hair) + loc('M50 100 Q40 140 46 194', hair, 11) + loc('M158 84 Q174 130 168 186', hair) + loc('M152 90 Q162 130 156 192', hair, 11)
      + hl('M44 120 Q38 150 42 178', hairL) + hl('M158 116 Q162 150 158 176', hairL),
  };
}
let CID = 0;
export function herSVG({ mood, piercings = false, hairStyle = HAIR, wear } = {}) {
  const W = wearParts(wear, true), patOf = (x) => (x?.pat ? PAT[x.pat[0]](x.pat[1]) : '');
  const outfit = W.dress ? { top: W.dress.c, topD: W.dress.d, longDress: true, pat: patOf(W.dress), shoes: W.shoes.c } : { top: W.top.c, topD: W.top.d, longDress: false, pat: patOf(W.top), pants: W.bot.c, pantsD: W.bot.d, shoes: W.shoes.c };
  if (hairStyle) {
    const skin = '#77472d', hair = '#1f130e', hairL = '#5a3d2e', h = herHair(hairStyle, hair, hairL);
    return `<svg viewBox="0 0 200 310">
    <ellipse cx="100" cy="298" rx="62" ry="7" fill="#0002"/>
    ${h.back}
    ${body({ skin, bracelet: 'right', ...outfit })}
    ${headShape(skin)}
    ${h.top}${h.front}
    ${brows(true, mood === 4)}${eyes(true)}${mouth(mood ?? 2)}${W.acc}
  </svg>`.replaceAll('topclip', 'tc' + ++CID).replaceAll('dressclip', 'dc' + CID);
  }
  const skin = '#77472d', hair = '#1f130e', hairL = '#4a3125';
  // Locks dessinées comme une chevelure lisse jusqu'aux épaules, avec quelques mèches suggérées.
  const back = `<path d="M30 80 Q28 24 100 20 Q172 24 170 80 L174 186 Q166 196 158 188 Q150 198 142 188 L140 150 L60 150 L58 188 Q50 198 42 188 Q34 196 26 186 Z" fill="${hair}" ${S()}/>`;
  const front = `<path d="M44 66 Q30 120 34 186 Q42 194 50 186 Q56 194 62 184 Q58 130 66 76 Z" fill="${hair}" ${S()}/>
    <path d="M156 66 Q170 120 166 186 Q158 194 150 186 Q144 194 138 184 Q142 130 134 76 Z" fill="${hair}" ${S()}/>
    <path d="M46 96 Q42 140 46 180 M56 92 Q52 140 56 182 M154 96 Q158 140 154 180 M144 92 Q148 140 144 182" fill="none" stroke="${hairL}" stroke-width="2" stroke-linecap="round"/>`;
  const pierce = piercings ? `<circle cx="107" cy="127" r="2.6" fill="#f0c03a" ${S(1.2)}/><circle cx="109" cy="133" r="2.6" fill="#f0c03a" ${S(1.2)}/>` : '';
  return `<svg viewBox="0 0 200 310">
    <ellipse cx="100" cy="298" rx="62" ry="7" fill="#0002"/>
    ${back}
    ${body({ skin, top: JEAN, topD: JEAN_D, longDress: true, bracelet: 'right' })}
    ${headShape(skin)}
    <path d="M40 80 Q36 24 100 22 Q164 24 160 80 Q150 54 104 52 L100 40 L96 52 Q50 54 40 80 Z" fill="${hair}" ${S()}/>
    <path d="M60 46 Q76 34 94 32 M140 46 Q124 34 106 32 M50 62 Q62 46 82 42 M150 62 Q138 46 118 42" fill="none" stroke="${hairL}" stroke-width="2.5" stroke-linecap="round"/>
    ${front}
    ${brows(true, mood === 4)}${eyes(true)}${mouth(mood ?? 2)}${pierce}
  </svg>`;
}
