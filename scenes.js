// Décors dessinés (SVG) utilisés en arrière-plan.
const INK = '#141014';
const S = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const asURL = (svg) => `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;

const cloud = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 30 Q0 12 18 14 Q24 0 42 4 Q58 -2 64 14 Q82 12 82 30 Z" fill="#fff" ${S(3.5)}/></g>`;
const flower = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M0 0 V18" stroke="#3f8f3a" stroke-width="3"/>${[0, 72, 144, 216, 288].map((a) => `<circle cx="${6 * Math.cos((a * Math.PI) / 180)}" cy="${6 * Math.sin((a * Math.PI) / 180)}" r="5" fill="${c}" stroke="${INK}" stroke-width="1.5"/>`).join('')}<circle r="3.5" fill="#ffd54d" stroke="${INK}" stroke-width="1.5"/></g>`;

// Accueil : ciel, soleil, collines, fleurs
export function homeScene() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb8cf"/><stop offset=".6" stop-color="#ffd9c2"/><stop offset="1" stop-color="#fff0d6"/></linearGradient></defs>
    <rect width="400" height="260" fill="url(#sk)"/>
    <circle cx="320" cy="62" r="30" fill="#ffe27a" ${S()}/>
    ${cloud(30, 30, 0.9)}${cloud(190, 18, 0.7)}${cloud(250, 90, 0.5)}
    <path d="M-10 190 Q80 140 170 180 Q250 140 410 176 V270 H-10 Z" fill="#9edc8a" ${S()}/>
    <path d="M-10 222 Q120 190 220 214 Q320 196 410 214 V270 H-10 Z" fill="#7cc76b" ${S()}/>
    ${flower(40, 220, '#ff7aa2')}${flower(90, 232, '#fff')}${flower(300, 226, '#b388ff')}${flower(350, 236, '#ff7aa2')}${flower(200, 240, '#ffd54d')}
    <g transform="translate(330 150)"><rect x="-6" y="0" width="12" height="44" fill="#9a6a44" ${S(3)}/><circle cx="0" cy="-8" r="26" fill="#6fbf5e" ${S()}/><circle cx="-8" cy="-14" r="5" fill="#ff7aa2" ${S(2)}/><circle cx="10" cy="-4" r="5" fill="#ff7aa2" ${S(2)}/></g>
  </svg>`;
}

// La chambre d'Orange : papier peint, fenêtre, tapis, panier
export function roomScene() {
  const stripes = Array.from({ length: 14 }, (_, i) => `<rect x="${i * 30}" y="0" width="15" height="190" fill="#ffd3e0"/>`).join('');
  const paws = [[60, 40], [200, 30], [330, 60], [130, 110], [280, 130]].map(([x, y]) => `<g transform="translate(${x} ${y})" fill="#ffb3c8"><ellipse cx="0" cy="6" rx="7" ry="6"/><circle cx="-7" cy="-3" r="3"/><circle cx="0" cy="-6" r="3"/><circle cx="7" cy="-3" r="3"/></g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice">
    <rect width="400" height="300" fill="#ffe6ee"/>${stripes}${paws}
    <g transform="translate(250 34)"><rect width="110" height="90" rx="8" fill="#bfe6ff" ${S()}/>${cloud(14, 20, 0.45)}<circle cx="86" cy="24" r="10" fill="#ffe27a" ${S(3)}/><path d="M55 0 V90 M0 45 H110" ${S(4)}/></g>
    <rect x="30" y="60" width="90" height="10" rx="4" fill="#c98a5a" ${S(3)}/>
    <g transform="translate(46 34)"><rect width="20" height="26" rx="3" fill="#7fd6c2" ${S(3)}/></g><g transform="translate(76 40)"><circle cx="10" cy="10" r="10" fill="#ff7aa2" ${S(3)}/></g>
    <rect x="0" y="190" width="400" height="110" fill="#e6b98a" ${S(4)}/>
    ${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 55} 190 L${i * 55 - 30} 300" stroke="#cf9f70" stroke-width="3"/>`).join('')}
    <ellipse cx="200" cy="250" rx="150" ry="34" fill="#b9a4ff" ${S()}/><ellipse cx="200" cy="250" rx="110" ry="22" fill="#d5c8ff"/>
    <g transform="translate(330 222)"><ellipse cx="0" cy="18" rx="44" ry="18" fill="#ff9fb5" ${S()}/><ellipse cx="0" cy="12" rx="32" ry="10" fill="#ffd3e0" ${S(3)}/></g>
    <g transform="translate(62 236)"><ellipse cx="0" cy="10" rx="26" ry="10" fill="#6aa9ff" ${S()}/><ellipse cx="0" cy="6" rx="20" ry="5" fill="#a0612f" ${S(2)}/></g>
  </svg>`;
}

// Le supermarché : étagères et auvent
export function shopScene() {
  const awning = Array.from({ length: 10 }, (_, i) => `<path d="M${i * 40} 0 h40 v34 q-20 14 -40 0 Z" fill="${i % 2 ? '#fff' : '#ff5c8a'}" ${S(3)}/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 140" preserveAspectRatio="xMidYMin slice">
    <rect width="400" height="140" fill="#d6f2e8"/>
    <rect x="0" y="54" width="400" height="10" fill="#c98a5a" ${S(3)}/><rect x="0" y="104" width="400" height="10" fill="#c98a5a" ${S(3)}/>
    ${[20, 70, 120, 230, 290, 350].map((x, i) => `<rect x="${x}" y="${30 + (i % 2) * 4}" width="26" height="${24 - (i % 2) * 4}" rx="3" fill="${['#ffd54d', '#7fd6c2', '#ff9f5a', '#b388ff', '#6aa9ff', '#ff7aa2'][i]}" ${S(2.5)}/>`).join('')}
    ${[40, 100, 260, 330].map((x, i) => `<circle cx="${x}" cy="92" r="11" fill="${['#ff4d4d', '#ffd54d', '#9edc8a', '#ff9f5a'][i]}" ${S(2.5)}/>`).join('')}
    ${awning}
  </svg>`;
}

// Motif de fond de l'appli : petits cœurs et pattes
export function patternBG() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <path d="M30 40 C20 33 16 27 18 22 C20 17 27 16 30 22 C33 16 40 17 42 22 C44 27 40 33 30 40 Z" fill="#ffc2d4" opacity=".7"/>
    <g transform="translate(88 86) rotate(-15)" fill="#ffd6c2" opacity=".8"><ellipse cx="0" cy="6" rx="8" ry="7"/><circle cx="-8" cy="-4" r="3.5"/><circle cx="0" cy="-7" r="3.5"/><circle cx="8" cy="-4" r="3.5"/></g>
    <circle cx="96" cy="24" r="3" fill="#c9b8ff" opacity=".8"/><circle cx="20" cy="100" r="3" fill="#a8e6d6" opacity=".9"/>
  </svg>`;
}

// La salle de bain : carrelage, miroir, baignoire, canard
export function bathScene() {
  const tiles = [];
  for (let y = 0; y < 200; y += 32) for (let x = (y / 32) % 2 ? -16 : 0; x < 400; x += 32) tiles.push(`<rect x="${x}" y="${y}" width="32" height="32" fill="${(x + y) % 64 ? '#cdeefa' : '#bfe6f5'}" stroke="#a6d7ea" stroke-width="2"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600" preserveAspectRatio="xMidYMax slice">
    <rect width="400" height="600" fill="#d9f3fc"/>${tiles.join('')}
    <rect x="0" y="196" width="400" height="12" fill="#fff" ${S(3)}/>
    <g transform="translate(36 40)"><ellipse cx="44" cy="56" rx="44" ry="56" fill="#fff" ${S()}/><ellipse cx="44" cy="56" rx="34" ry="46" fill="#e8f7ff" ${S(3)}/><path d="M24 30 l16 -12 M26 48 l26 -20" stroke="#fff" stroke-width="5" stroke-linecap="round"/></g>
    <g transform="translate(300 60)"><rect x="0" y="0" width="12" height="80" fill="#c98a5a" ${S(3)}/><rect x="-14" y="10" width="40" height="64" rx="10" fill="#ff9fb5" ${S(3)}/><path d="M-14 30 h40 M-14 50 h40" stroke="#fff" stroke-width="4"/></g>
    <rect x="0" y="208" width="400" height="392" fill="#f4e3d3"/>
    ${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 34} 208 V600" stroke="#e6cfb9" stroke-width="3"/>`).join('')}
    <g transform="translate(340 480)"><path d="M-22 20 Q-26 -4 -4 -6 Q-10 -24 6 -26 Q22 -26 20 -10 Q30 -12 34 -4 L22 0 Q30 16 18 24 Z" fill="#ffd54d" ${S(3.5)}/><circle cx="10" cy="-16" r="2.5" fill="#141014"/></g>
    <g transform="translate(40 470)"><rect x="-14" y="0" width="28" height="44" rx="6" fill="#7fd6c2" ${S(3)}/><rect x="-6" y="-12" width="12" height="12" fill="#fff" ${S(3)}/><circle cx="0" cy="22" r="7" fill="#fff"/></g>
  </svg>`;
}
// Avant de la baignoire (par-dessus Orange)
export function tubFront() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 150" preserveAspectRatio="none">
    <path d="M8 20 H352 Q350 110 280 128 H80 Q10 110 8 20 Z" fill="#fff" ${S(5)}/>
    <rect x="0" y="8" width="360" height="20" rx="10" fill="#fff" ${S(5)}/>
    <path d="M60 50 q20 -8 40 0" stroke="#d9f3fc" stroke-width="8" stroke-linecap="round" fill="none"/>
    <path d="M90 126 l-14 22 M270 126 l14 22" ${S(8)}/>
    ${[40, 110, 190, 250, 320].map((x, i) => `<circle cx="${x}" cy="${8 - (i % 2) * 6}" r="${10 + (i % 3) * 4}" fill="#fff" ${S(3)}/>`).join('')}
  </svg>`;
}
// Outils du bain
export const TOOLS = {
  sponge: `<svg viewBox="0 0 60 60"><rect x="6" y="14" width="48" height="32" rx="10" fill="#ffd54d" ${S(3.5)}/><rect x="6" y="14" width="48" height="10" rx="5" fill="#7fd6c2" ${S(3)}/><circle cx="20" cy="34" r="3" fill="#e8b923"/><circle cx="34" cy="38" r="2.5" fill="#e8b923"/><circle cx="42" cy="30" r="3" fill="#e8b923"/></svg>`,
  water: `<svg viewBox="0 0 60 60"><path d="M8 10 Q30 2 40 16" fill="none" stroke="#141014" stroke-width="10" stroke-linecap="round"/><path d="M8 10 Q30 2 40 16" fill="none" stroke="#c3c5cc" stroke-width="5" stroke-linecap="round"/><ellipse cx="42" cy="24" rx="15" ry="10" fill="#c3c5cc" ${S(3.5)}/><path d="M34 38 l-4 10 M42 38 v12 M50 38 l4 10" stroke="#6aa9ff" stroke-width="4" stroke-linecap="round"/></svg>`,
  towel: `<svg viewBox="0 0 60 60"><path d="M8 16 Q30 8 52 16 L50 48 Q30 40 10 48 Z" fill="#ff9fb5" ${S(3.5)}/><path d="M10 38 Q30 30 50 38" stroke="#fff" stroke-width="4" fill="none"/></svg>`,
};
