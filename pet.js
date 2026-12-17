// Orange : petit chaton gris chibi, design original de l'app.
const INK = '#141014';
const S = (w = 4) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const star = (cx, cy, r, fill) => {
  const p = Array.from({ length: 10 }, (_, i) => { const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`; });
  return `<polygon points="${p.join(' ')}" fill="${fill}" ${S(2.5)}/>`;
};
const heart = (x, y, s, fill) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6 C-8 0 -12 -6 -8 -10 C-5 -13 -1 -11 0 -8 C1 -11 5 -13 8 -10 C12 -6 8 0 0 6 Z" fill="${fill}" ${S((2 / s).toFixed(2))}/>`;

// La garde-robe d'Orange : 4 emplacements, on peut combiner un article de chaque.
// stage = taille minimale d'Orange pour le porter.
export const SLOTS = [
  { id: 'head', label: 'Tête' }, { id: 'eyes', label: 'Yeux' }, { id: 'neck', label: 'Cou' }, { id: 'body', label: 'Corps' },
  { id: 'feet', label: 'Pattes' }, { id: 'back', label: 'Dos' },
];
const bodyFill = (fill, extra = '') => `<g clip-path="url(#pbody)"><rect x="50" y="128" width="100" height="70" fill="${fill}"/>${extra}</g>`;
export const WARDROBE = [
  // Tête
  { id: 'bow', slot: 'head', label: 'Nœud', stage: 0, svg: '<g transform="translate(138 52) rotate(20)"><path d="M0 0 l-17 -11 v22 z M0 0 l17 -11 v22 z" fill="#ff5c8a" stroke="#141014" stroke-width="3" stroke-linejoin="round"/><circle r="5" fill="#e0436f" stroke="#141014" stroke-width="2.5"/></g>' },
  { id: 'flower', slot: 'head', label: 'Fleur', stage: 0, svg: `<g transform="translate(62 54)">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${(9 * Math.cos((a * Math.PI) / 180)).toFixed(1)}" cy="${(9 * Math.sin((a * Math.PI) / 180)).toFixed(1)}" r="7" fill="#fff" ${S(2.5)}/>`).join('')}<circle r="6" fill="#ffd54d" ${S(2.5)}/></g>` },
  { id: 'beanie', slot: 'head', label: 'Bonnet', stage: 0, svg: `<path d="M48 70 Q48 28 100 26 Q152 28 152 70 Z" fill="#ff7a59" ${S()}/><rect x="44" y="60" width="112" height="16" rx="7" fill="#ffd3c2" ${S(3.5)}/><circle cx="100" cy="22" r="11" fill="#fff" ${S(3.5)}/>` },
  { id: 'cap', slot: 'head', label: 'Casquette', stage: 1, svg: `<path d="M58 64 Q58 28 100 26 Q142 28 142 64 Z" fill="#6aa9ff" ${S()}/><path d="M98 60 Q140 52 172 66 Q142 74 98 68 Z" fill="#3d7fe0" ${S(3.5)}/><circle cx="100" cy="27" r="4" fill="#3d7fe0" ${S(2)}/>` },
  { id: 'party', slot: 'head', label: 'Chapeau de fête', stage: 0, svg: `<path d="M82 54 L100 4 L118 54 Z" fill="#b388ff" ${S(3.5)}/><path d="M88 38 L112 38 M93 24 L107 24" stroke="#ffd54d" stroke-width="5"/><circle cx="100" cy="4" r="6" fill="#ff7aa2" ${S(2.5)}/>` },
  { id: 'headphones', slot: 'head', label: 'Casque audio', stage: 1, svg: `<path d="M48 100 Q46 36 100 34 Q154 36 152 100" fill="none" stroke="#141014" stroke-width="10"/><path d="M48 100 Q46 36 100 34 Q154 36 152 100" fill="none" stroke="#ff5c8a" stroke-width="5"/><rect x="34" y="86" width="20" height="32" rx="9" fill="#ff5c8a" ${S(3.5)}/><rect x="146" y="86" width="20" height="32" rx="9" fill="#ff5c8a" ${S(3.5)}/>` },
  { id: 'hat', slot: 'head', label: 'Chapeau chic', stage: 2, svg: `<rect x="74" y="10" width="52" height="38" rx="4" fill="#3b2a35" ${S(3.5)}/><rect x="60" y="44" width="80" height="9" rx="4" fill="#3b2a35" ${S(3.5)}/><rect x="75" y="36" width="50" height="6" fill="#ff7aa2"/>` },
  { id: 'crown', slot: 'head', label: 'Couronne', stage: 3, svg: `<path d="M72 52 L76 18 L89 36 L100 12 L111 36 L124 18 L128 52 Z" fill="#ffd54d" ${S(3.5)}/><circle cx="100" cy="42" r="4" fill="#ff5c8a"/>` },
  // Yeux
  { id: 'round', slot: 'eyes', label: 'Lunettes rondes', stage: 0, svg: `<circle cx="80" cy="100" r="15" fill="#ffffff40" ${S(3.5)}/><circle cx="120" cy="100" r="15" fill="#ffffff40" ${S(3.5)}/><path d="M95 98 Q100 94 105 98" fill="none" ${S(3)}/>` },
  { id: 'sun', slot: 'eyes', label: 'Lunettes de soleil', stage: 1, svg: `<rect x="62" y="89" width="34" height="23" rx="9" fill="#2e2a33" ${S(3)}/><rect x="104" y="89" width="34" height="23" rx="9" fill="#2e2a33" ${S(3)}/><path d="M96 97 H104" ${S(3)}/><path d="M68 94 l8 0" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/>` },
  { id: 'hearts', slot: 'eyes', label: 'Lunettes cœur', stage: 0, svg: `${heart(80, 102, 1.9, '#ff7aa2')}${heart(120, 102, 1.9, '#ff7aa2')}<path d="M95 97 H105" ${S(3)}/>` },
  { id: 'stars', slot: 'eyes', label: 'Lunettes étoile', stage: 1, svg: `${star(80, 100, 17, '#ffd54d')}${star(120, 100, 17, '#ffd54d')}<path d="M95 99 H105" ${S(3)}/>` },
  { id: 'monocle', slot: 'eyes', label: 'Monocle', stage: 2, svg: `<circle cx="120" cy="100" r="15" fill="#ffffff40" stroke="#e8b923" stroke-width="4"/><path d="M134 106 Q142 130 128 146" fill="none" stroke="#e8b923" stroke-width="2.5"/>` },
  // Cou
  { id: 'scarf', slot: 'neck', label: 'Écharpe', stage: 0, svg: `<path d="M60 140 Q100 158 140 140 L140 154 Q100 172 60 154 Z" fill="#ff7a59" ${S(3.5)}/><rect x="112" y="150" width="14" height="28" rx="5" fill="#ff7a59" ${S(3.5)}/>` },
  { id: 'bowtie', slot: 'neck', label: 'Nœud papillon', stage: 0, svg: `<path d="M100 148 L82 138 V158 Z M100 148 L118 138 V158 Z" fill="#e0436f" ${S(3)}/><circle cx="100" cy="148" r="5" fill="#ff7aa2" ${S(2.5)}/>` },
  { id: 'bell', slot: 'neck', label: 'Collier grelot', stage: 0, svg: `<path d="M62 142 Q100 160 138 142" fill="none" stroke="#141014" stroke-width="11" stroke-linecap="round"/><path d="M62 142 Q100 160 138 142" fill="none" stroke="#ff4d4d" stroke-width="6" stroke-linecap="round"/><circle cx="100" cy="158" r="8" fill="#ffd54d" ${S(3)}/><path d="M95 159 H105" ${S(2)}/>` },
  { id: 'pearls', slot: 'neck', label: 'Collier de perles', stage: 1, svg: Array.from({ length: 9 }, (_, i) => { const t = i / 8, x = 64 + t * 72, y = 142 + Math.sin(t * Math.PI) * 14; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="#fff" ${S(2)}/>`; }).join('') },
  { id: 'bandana', slot: 'neck', label: 'Bandana', stage: 1, svg: `<path d="M62 140 Q100 152 138 140 L100 178 Z" fill="#6aa9ff" ${S(3.5)}/><circle cx="92" cy="152" r="2.5" fill="#fff"/><circle cx="108" cy="152" r="2.5" fill="#fff"/><circle cx="100" cy="164" r="2.5" fill="#fff"/>` },
  { id: 'tie', slot: 'neck', label: 'Cravate', stage: 2, svg: `<path d="M94 144 H106 L103 152 L110 182 L100 190 L90 182 L97 152 Z" fill="#3d7fe0" ${S(3)}/><path d="M95 166 L106 160 M93 176 L108 170" stroke="#ffd54d" stroke-width="2.5"/>` },
  // Corps
  { id: 'tshirt', slot: 'body', label: 'T-shirt', stage: 0, svg: bodyFill('#ff9fb5', '<rect x="50" y="176" width="100" height="30" fill="#a9abb4"/>') + heart(100, 164, 1.1, '#fff') },
  { id: 'hoodie', slot: 'body', label: 'Sweat', stage: 0, svg: bodyFill('#7fd6c2', '<rect x="80" y="166" width="40" height="16" rx="5" fill="#5fbfa9" stroke="#141014" stroke-width="2.5"/>') + '<path d="M92 148 v12 M108 148 v12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' },
  { id: 'stripes', slot: 'body', label: 'Pull rayé', stage: 1, svg: bodyFill('#fff', [134, 150, 166, 182].map((y) => `<rect x="50" y="${y}" width="100" height="8" fill="#ff5c8a"/>`).join('')) },
  { id: 'raincoat', slot: 'body', label: 'Ciré', stage: 1, svg: bodyFill('#ffd54d', '<path d="M100 130 V196" stroke="#141014" stroke-width="2.5"/>') + '<circle cx="106" cy="160" r="2.5" fill="#141014"/><circle cx="106" cy="172" r="2.5" fill="#141014"/>' },
  { id: 'overalls', slot: 'body', label: 'Salopette', stage: 1, svg: bodyFill('none', '<rect x="50" y="166" width="100" height="40" fill="#4f7fd1"/><rect x="82" y="152" width="36" height="20" rx="3" fill="#4f7fd1" stroke="#141014" stroke-width="2.5"/><path d="M84 152 L72 136 M116 152 L128 136" stroke="#4f7fd1" stroke-width="6"/>') + '<circle cx="86" cy="156" r="2.5" fill="#ffd54d"/><circle cx="114" cy="156" r="2.5" fill="#ffd54d"/>' },
  { id: 'tutu', slot: 'body', label: 'Tutu', stage: 0, svg: `<path d="M56 166 ${Array.from({ length: 8 }, (_, i) => `L${61 + i * 11} 186 L${66 + i * 11} 168`).join(' ')} L144 166 Q100 178 56 166 Z" fill="#ffc2d4" ${S(3)}/>` },
  { id: 'cape', slot: 'back', label: 'Cape de héros', stage: 2, back: `<path d="M66 140 Q30 186 44 198 L156 198 Q170 186 134 140 Z" fill="#ff4d4d" ${S()}/>`, svg: `<circle cx="100" cy="146" r="7" fill="#ffd54d" ${S(3)}/>` },
  // --- Encore plus d'habits ---
  { id: 'bunny', slot: 'head', label: 'Oreilles de lapin', stage: 0, svg: `<path d="M64 52 Q40 70 100 48 Q160 70 136 52" fill="none" ${S(5)}/><path d="M80 46 Q66 -6 84 2 Q98 10 92 46 Z" fill="#fff" ${S(3.5)}/><path d="M84 40 Q76 10 84 10 Q90 14 88 40 Z" fill="#ffc9d6"/><path d="M120 46 Q134 -6 116 2 Q102 10 108 46 Z" fill="#fff" ${S(3.5)}/><path d="M116 40 Q124 10 116 10 Q110 14 112 40 Z" fill="#ffc9d6"/>` },
  { id: 'cowboy', slot: 'head', label: 'Chapeau de cowboy', stage: 1, svg: `<path d="M40 50 Q100 66 160 50 Q166 58 150 62 Q100 74 50 62 Q34 58 40 50 Z" fill="#c98a5a" ${S(3.5)}/><path d="M68 54 Q64 18 86 22 Q100 30 114 22 Q136 18 132 54 Z" fill="#c98a5a" ${S(3.5)}/><path d="M68 46 Q100 54 132 46" stroke="#8a5a34" stroke-width="5"/>` },
  { id: 'chef', slot: 'head', label: 'Toque de chef', stage: 1, svg: `<rect x="72" y="36" width="56" height="18" rx="4" fill="#fff" ${S(3.5)}/><path d="M74 38 Q56 30 64 14 Q74 2 88 10 Q96 -2 112 10 Q126 2 136 14 Q144 30 126 38 Z" fill="#fff" ${S(3.5)}/>` },
  { id: 'witch', slot: 'head', label: 'Chapeau de sorcier', stage: 2, svg: `<path d="M44 54 Q100 70 156 54 Q100 44 44 54 Z" fill="#6b4bb3" ${S(3.5)}/><path d="M70 54 Q88 30 96 0 Q112 8 120 24 Q128 40 130 54 Z" fill="#6b4bb3" ${S(3.5)}/>${star(104, 34, 7, '#ffd54d')}` },
  { id: 'tiara', slot: 'head', label: 'Diadème', stage: 0, svg: `<path d="M66 54 Q100 40 134 54" fill="none" stroke="#e8b923" stroke-width="5" stroke-linecap="round"/><path d="M90 48 L100 28 L110 48 Z" fill="#ffd54d" ${S(2.5)}/><circle cx="100" cy="40" r="4" fill="#7fd6c2"/><circle cx="78" cy="50" r="3.5" fill="#ff7aa2" ${S(1.5)}/><circle cx="122" cy="50" r="3.5" fill="#ff7aa2" ${S(1.5)}/>` },
  { id: 'santa', slot: 'head', label: 'Bonnet de Noël', stage: 0, svg: `<path d="M54 60 Q60 20 104 18 Q150 22 168 60 Q160 44 150 50 L146 60 Z" fill="#e5323f" ${S(3.5)}/><rect x="48" y="54" width="104" height="16" rx="8" fill="#fff" ${S(3.5)}/><circle cx="168" cy="62" r="9" fill="#fff" ${S(3)}/>` },
  { id: 'nerd', slot: 'eyes', label: 'Lunettes carrées', stage: 0, svg: `<rect x="62" y="88" width="34" height="26" rx="4" fill="#ffffff30" stroke="#141014" stroke-width="5"/><rect x="104" y="88" width="34" height="26" rx="4" fill="#ffffff30" stroke="#141014" stroke-width="5"/><path d="M96 98 H104" ${S(4)}/>` },
  { id: 'mask', slot: 'eyes', label: 'Masque de héros', stage: 1, svg: `<path d="M56 96 Q60 84 80 86 Q96 88 100 94 Q104 88 120 86 Q140 84 144 96 Q146 112 124 114 Q108 114 100 104 Q92 114 76 114 Q54 112 56 96 Z" fill="#ff4d4d" ${S(3)}/><ellipse cx="80" cy="100" rx="9" ry="7" fill="#fff"/><ellipse cx="120" cy="100" rx="9" ry="7" fill="#fff"/><circle cx="80" cy="100" r="4" fill="#141014"/><circle cx="120" cy="100" r="4" fill="#141014"/>` },
  { id: 'ski', slot: 'eyes', label: 'Lunettes de ski', stage: 2, svg: `<path d="M44 100 H156" stroke="#ff7a59" stroke-width="8"/><rect x="62" y="86" width="76" height="28" rx="14" fill="#6aa9ff" ${S(3.5)}/><path d="M70 94 Q90 88 104 94" stroke="#fff" stroke-width="3" opacity=".7" fill="none" stroke-linecap="round"/>` },
  { id: 'lei', slot: 'neck', label: 'Collier de fleurs', stage: 0, svg: Array.from({ length: 8 }, (_, i) => { const t = i / 7, x = 62 + t * 76, y = 142 + Math.sin(t * Math.PI) * 14; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${['#ff7aa2', '#ffd54d', '#b388ff', '#7fd6c2'][i % 4]}" ${S(2)}/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2" fill="#fff"/>`; }).join('') },
  { id: 'medal', slot: 'neck', label: 'Médaille', stage: 1, svg: `<path d="M80 140 L96 166 M120 140 L104 166" stroke="#3d7fe0" stroke-width="7"/><circle cx="100" cy="172" r="11" fill="#ffd54d" ${S(3)}/>${star(100, 172, 6, '#ffb300')}` },
  { id: 'bib', slot: 'neck', label: 'Bavoir', stage: 0, svg: `<path d="M74 142 Q100 154 126 142 Q132 170 100 178 Q68 170 74 142 Z" fill="#fff" ${S(3)}/>${heart(100, 162, 0.9, '#ff7aa2')}` },
  { id: 'locket', slot: 'neck', label: 'Pendentif cœur', stage: 0, svg: `<path d="M66 140 Q100 162 134 140" fill="none" stroke="#e8b923" stroke-width="2.5"/>${heart(100, 158, 1.1, '#ffd54d')}` },
  { id: 'dots', slot: 'body', label: 'Robe à pois', stage: 0, svg: bodyFill('#ff7aa2', [[72, 146], [92, 158], [116, 148], [128, 168], [84, 178], [104, 182], [66, 166]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`).join('')) + `<path d="M58 172 ${Array.from({ length: 7 }, (_, i) => `Q${65 + i * 12} 196 ${70 + i * 12} 178`).join(' ')} L142 172" fill="#ff7aa2" ${S(3)}/>` },
  { id: 'pyjama', slot: 'body', label: 'Pyjama', stage: 0, svg: bodyFill('#bfe6ff', [[70, 140], [110, 152], [84, 170], [124, 176], [96, 186]].map(([x, y]) => star(x, y, 5, '#ffd54d')).join('')) },
  { id: 'jersey', slot: 'body', label: 'Maillot de foot', stage: 1, svg: bodyFill('#2fbf71', '<rect x="50" y="128" width="100" height="10" fill="#fff"/>') + '<text x="100" y="178" text-anchor="middle" font-family="system-ui" font-weight="900" font-size="22" fill="#fff" stroke="#141014" stroke-width="1.5">10</text>' },
  { id: 'jeanjacket', slot: 'body', label: 'Veste en jean', stage: 1, svg: bodyFill('#3f6db3', '<path d="M100 130 V196" stroke="#2f568f" stroke-width="3"/><rect x="72" y="150" width="16" height="12" rx="2" fill="#2f568f"/><rect x="112" y="150" width="16" height="12" rx="2" fill="#2f568f"/>') + '<path d="M86 140 L100 156 L114 140" fill="none" stroke="#fbfbfb" stroke-width="4"/>' },
  { id: 'xmas', slot: 'body', label: 'Pull de Noël', stage: 0, svg: bodyFill('#e5323f', '<rect x="50" y="154" width="100" height="10" fill="#fff"/>' + [70, 90, 110, 130].map((x) => `<path d="M${x} 159 l4 -4 l4 4 l-4 4 z" fill="#2fbf71"/>`).join('')) + star(100, 176, 6, '#ffd54d') },
  { id: 'apron', slot: 'body', label: 'Tablier', stage: 1, svg: `<path d="M78 146 H122 L126 188 Q100 194 74 188 Z" fill="#fff" ${S(3)}/><path d="M78 146 L70 134 M122 146 L130 134" stroke="#ff7aa2" stroke-width="4"/><rect x="88" y="164" width="24" height="12" rx="3" fill="#ffc9d6" ${S(2)}/>` },
  { id: 'socks', slot: 'feet', label: 'Chaussettes rayées', stage: 0, svg: [80, 120].map((x) => `<ellipse cx="${x}" cy="186" rx="15" ry="10" fill="#fff" ${S(4)}/><path d="M${x - 12} 182 h24 M${x - 13} 189 h26" stroke="#ff7aa2" stroke-width="3.5"/>`).join('') },
  { id: 'boots', slot: 'feet', label: 'Bottes de pluie', stage: 0, svg: [80, 120].map((x) => `<path d="M${x - 13} 170 H${x + 11} V184 Q${x + 18} 186 ${x + 16} 194 H${x - 15} Z" fill="#ffd54d" ${S(3.5)}/>`).join('') },
  { id: 'sneakers', slot: 'feet', label: 'Baskets blanches', stage: 1, svg: [80, 120].map((x) => `<path d="M${x - 16} 194 Q${x - 16} 178 ${x} 178 Q${x + 16} 178 ${x + 17} 194 Z" fill="#fbfbfb" ${S(3.5)}/><path d="M${x - 6} 184 h10" stroke="#d4202c" stroke-width="3"/>`).join('') },
  { id: 'slippers', slot: 'feet', label: 'Chaussons lapin', stage: 0, svg: [80, 120].map((x) => `<ellipse cx="${x}" cy="188" rx="16" ry="10" fill="#ffc9d6" ${S(3.5)}/><path d="M${x - 6} 180 q-4 -12 2 -12 q3 2 2 12 M${x + 6} 180 q4 -12 -2 -12 q-3 2 -2 12" fill="#fff" ${S(2)}/><circle cx="${x - 4}" cy="186" r="1.6" fill="#141014"/><circle cx="${x + 4}" cy="186" r="1.6" fill="#141014"/>`).join('') },
  { id: 'wings', slot: 'back', label: "Ailes d'ange", stage: 1, back: `<path d="M64 150 Q20 110 14 140 Q10 160 30 164 Q14 176 36 180 Q30 190 62 172 Z" fill="#fff" ${S(3.5)}/><path d="M136 150 Q180 110 186 140 Q190 160 170 164 Q186 176 164 180 Q170 190 138 172 Z" fill="#fff" ${S(3.5)}/>`, svg: '' },
  { id: 'butterfly', slot: 'back', label: 'Ailes de papillon', stage: 0, back: `<path d="M68 150 Q26 112 22 146 Q20 168 64 164 Q30 184 52 194 Q70 194 72 170 Z" fill="#b388ff" ${S(3.5)}/><path d="M132 150 Q174 112 178 146 Q180 168 136 164 Q170 184 148 194 Q130 194 128 170 Z" fill="#b388ff" ${S(3.5)}/><circle cx="40" cy="146" r="6" fill="#ffd54d"/><circle cx="160" cy="146" r="6" fill="#ffd54d"/>`, svg: '' },
  { id: 'backpack', slot: 'back', label: 'Sac à dos', stage: 0, back: `<rect x="128" y="138" width="34" height="42" rx="10" fill="#ff9f5a" ${S(3.5)}/><rect x="134" y="156" width="22" height="14" rx="4" fill="#ffd3c2" ${S(2.5)}/>`, svg: '<path d="M70 140 L66 176 M130 140 L134 176" stroke="#ff9f5a" stroke-width="5"/>' },
  { id: 'balloonback', slot: 'back', label: 'Ballon cœur', stage: 0, back: `<path d="M160 150 Q168 110 170 70" fill="none" stroke="#141014" stroke-width="2"/>${heart(170, 56, 2.4, '#ff4d6d')}`, svg: '' },
];
let uid = 0; // identifiant unique de découpe par dessin (sinon Chrome se trompe quand un dessin est caché)
const ITEM = Object.fromEntries(WARDROBE.map((w) => [w.id, w]));
// Ancien format (un seul habit en texte) → nouveau format par emplacement
export function normWear(o) {
  if (!o || o === 'none') return {};
  if (typeof o === 'string') { const it = ITEM[o === 'glasses' ? 'sun' : o]; return it ? { [it.slot]: it.id } : {}; }
  return o;
}
export function itemSVG(id) { // petit aperçu d'un habit seul (pour la garde-robe)
  const it = ITEM[id]; if (!it) return '';
  const box = { head: '30 -4 150 110', eyes: '40 70 120 60', neck: '50 125 100 70', body: '30 125 140 80', feet: '55 160 90 40', back: '5 40 190 160' }[it.slot];
  const isBody = it.slot === 'body' || it.slot === 'back';
  const cid = 'pb' + ++uid;
  return (`<svg viewBox="${box}"><defs><clipPath id="pbody"><ellipse cx="100" cy="160" rx="40" ry="30"/></clipPath></defs>${it.back || ''}${isBody ? '<ellipse cx="100" cy="160" rx="40" ry="30" fill="#a9abb4"/>' : ''}${it.id !== 'tutu' ? it.svg : ''}${isBody ? `<ellipse cx="100" cy="160" rx="40" ry="30" fill="none" ${S(5)}/>` : ''}${it.id === 'tutu' ? it.svg : ''}</svg>`).replaceAll('pbody', cid);
}

// Taches de saleté (position sur le corps / la tête)
const SPOTS = [[74, 76, 9], [128, 124, 8], [86, 170, 10], [120, 160, 9], [64, 120, 7], [140, 92, 8], [104, 180, 7], [96, 60, 7], [76, 150, 6], [130, 176, 7]];
const FLY = '<ellipse cx="-3" cy="-4" rx="4" ry="3" fill="#fff" stroke="#141014" stroke-width="1.5"/><ellipse cx="3" cy="-4" rx="4" ry="3" fill="#fff" stroke="#141014" stroke-width="1.5"/><circle r="3.5" fill="#141014"/>';

// scale : taille d'Orange (0.55 bébé → 1 adulte), dirt 0..1, hungry, wet, hearts
export function petSVG({ stage = 0, mood = 'ok', outfit, scale, dirt = 0, hungry = false, wet = false, hearts = false, awake = false, asleep = false, tired = false, sick = '' }) {
  scale = scale ?? [0.6, 0.75, 0.88, 1][stage];
  const wear = normWear(outfit);
  const sleepy = asleep || (!awake && stage === 0 && mood !== 'sad' && !hungry && dirt < 0.45);
  const eyes = sleepy
    ? '<path d="M70 100 q10 8 20 0 M110 100 q10 8 20 0" fill="none" stroke="#2e2a33" stroke-width="4" stroke-linecap="round"/>'
    : tired
      ? '<path d="M68 100 h24 M108 100 h24" stroke="#2e2a33" stroke-width="4" stroke-linecap="round"/><path d="M70 100 q10 7 20 0 M110 100 q10 7 20 0" fill="#2e2a33"/><path d="M64 90 q14 -4 28 2 M108 92 q14 -6 28 -2" fill="none" stroke="#8d8f99" stroke-width="3" stroke-linecap="round"/>'
      : mood === 'sad'
      ? '<ellipse cx="80" cy="102" rx="10" ry="12" fill="#2e2a33"/><ellipse cx="120" cy="102" rx="10" ry="12" fill="#2e2a33"/><circle cx="83" cy="98" r="4" fill="#fff"/><circle cx="123" cy="98" r="4" fill="#fff"/><path d="M64 84 l18 6 M136 84 l-18 6" stroke="#141014" stroke-width="3.5" stroke-linecap="round"/><path d="M127 114 q4 9 0 14 q-4 -5 0 -14" fill="#8fd0ff" stroke="#141014" stroke-width="1.5"/>'
      : mood === 'happy'
        ? '<path d="M68 104 q12 -12 24 0 M108 104 q12 -12 24 0" fill="none" stroke="#141014" stroke-width="4.5" stroke-linecap="round"/>'
        : '<ellipse cx="80" cy="100" rx="11" ry="14" fill="#2e2a33"/><ellipse cx="120" cy="100" rx="11" ry="14" fill="#2e2a33"/><circle cx="84" cy="95" r="4.5" fill="#fff"/><circle cx="124" cy="95" r="4.5" fill="#fff"/><circle cx="77" cy="105" r="2" fill="#fff"/><circle cx="117" cy="105" r="2" fill="#fff"/>';
  const mouth = hungry
    ? '<path d="M92 122 q8 10 16 0 z" fill="#ff8fab" stroke="#2e2a33" stroke-width="3" stroke-linejoin="round"/><path d="M106 126 q2 8 -1 12" stroke="#8fd0ff" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : `<path d="${sleepy || mood === 'happy' ? 'M92 120 q4 5 8 0 q4 5 8 0' : mood === 'ok' ? 'M93 121 h14' : 'M92 125 q8 -7 16 0'}" fill="none" stroke="#2e2a33" stroke-width="3" stroke-linecap="round"/>`;
  const it = (slot) => ITEM[wear[slot]];
  const body = it('body');
  const nSpots = Math.round(Math.min(1, dirt) * SPOTS.length);
  const dirtSVG = SPOTS.slice(0, nSpots).map(([x, y, r], i) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.75}" fill="#8a6440" opacity=".8" transform="rotate(${i * 37} ${x} ${y})"/><circle cx="${x + r}" cy="${y - r * 0.6}" r="${r * 0.3}" fill="#8a6440" opacity=".8"/>`).join('');
  const flies = dirt > 0.6 ? `<g class="fly"><g transform="translate(150 60)">${FLY}</g></g><g class="fly f2"><g transform="translate(46 80)">${FLY}</g></g>` : '';
  const stink = dirt > 0.45 ? '<path d="M52 40 q-6 -8 0 -16 q6 -8 0 -16 M148 44 q-6 -8 0 -16 q6 -8 0 -16" fill="none" stroke="#9bbf5a" stroke-width="3.5" stroke-linecap="round" opacity=".8"/>' : '';
  const drops = wet ? [[60, 70], [146, 80], [70, 150], [134, 150], [100, 40]].map(([x, y]) => `<path d="M${x} ${y} q-6 9 0 12 q6 -3 0 -12 z" fill="#8fd0ff" stroke="#141014" stroke-width="1.5"/>`).join('') : '';
  const growl = hungry ? '<path d="M150 150 l8 -4 l-2 8 l8 -4 M150 172 l8 -2 l-3 7 l8 -2" fill="none" stroke="#ff7a59" stroke-width="2.5" stroke-linecap="round"/>' : '';
  const thought = hungry ? `<g><circle cx="44" cy="58" r="4" fill="#fff" ${S(2)}/><circle cx="34" cy="46" r="6" fill="#fff" ${S(2)}/><ellipse cx="26" cy="22" rx="24" ry="18" fill="#fff" ${S(2.5)}/>
    <g transform="translate(26 22)"><path d="M-14 0 Q-4 -10 8 0 Q-4 10 -14 0 Z" fill="#6aa9ff" ${S(2)}/><path d="M8 0 l8 -7 v14 z" fill="#6aa9ff" ${S(2)}/><circle cx="-8" cy="-1" r="1.6" fill="#141014"/></g></g>` : '';
  const sickSVG = sick === 'fever' ? '<circle cx="64" cy="114" r="10" fill="#ff5c6a" opacity=".55"/><circle cx="136" cy="114" r="10" fill="#ff5c6a" opacity=".55"/><g transform="rotate(-25 104 124)"><rect x="104" y="120" width="34" height="7" rx="3.5" fill="#fff" stroke="#141014" stroke-width="2"/><circle cx="138" cy="123.5" r="5" fill="#ff4d4d" stroke="#141014" stroke-width="2"/></g><path d="M70 72 q-3 -6 0 -10 M130 70 q3 -6 0 -10" stroke="#ff7a59" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : sick === 'thorn' ? '<path d="M114 188 l14 -10" stroke="#3a7a3a" stroke-width="4" stroke-linecap="round"/><path d="M124 180 l6 -1 l-2 5 z" fill="#3a7a3a"/><path d="M110 194 q-4 -10 6 -12" stroke="#ff5c6a" stroke-width="2.5" fill="none"/>'
    : sick === 'sneeze' ? '<path d="M101 116 q-5 10 0 14 q5 -4 0 -14 z" fill="#bfe7ff" stroke="#141014" stroke-width="1.5"/><circle cx="64" cy="114" r="9" fill="#ff9aa8" opacity=".6"/><circle cx="136" cy="114" r="9" fill="#ff9aa8" opacity=".6"/>'
    : sick === 'band' ? '<g transform="rotate(-20 120 186)"><rect x="106" y="180" width="28" height="11" rx="5" fill="#ffd6a5" stroke="#141014" stroke-width="2"/><circle cx="116" cy="185" r="1.3" fill="#c98a5a"/><circle cx="124" cy="185" r="1.3" fill="#c98a5a"/></g>' : '';
  const love = hearts ? `<g class="hrt">${heart(40, 40, 1.4, '#ff5c8a')}${heart(162, 30, 1.1, '#ff7aa2')}${heart(150, 70, 0.9, '#ff5c8a')}</g>` : '';
  const cid = 'pb' + ++uid;
  return (`<svg viewBox="0 0 200 200"><defs><clipPath id="pbody"><ellipse cx="100" cy="160" rx="40" ry="30"/></clipPath></defs>
  <ellipse cx="100" cy="190" rx="${(62 * scale).toFixed(1)}" ry="7" fill="#0001"/>
  <g transform="translate(100 190) scale(${scale.toFixed(3)}) translate(-100 -190)"><g class="bounce">
    ${body?.back || ''}${it('back')?.back || ''}
    <path d="M140 176 q38 4 34 -30 q-2 -14 -12 -10" fill="none" stroke="#141014" stroke-width="20" stroke-linecap="round"/><path d="M140 176 q38 4 34 -30 q-2 -14 -12 -10" fill="none" stroke="#9c9ea7" stroke-width="11" stroke-linecap="round"/>
    <ellipse cx="100" cy="160" rx="40" ry="30" fill="#a9abb4"/>
    <ellipse cx="100" cy="166" rx="24" ry="20" fill="#e6e7eb"/>
    ${body && body.id !== 'tutu' ? body.svg : ''}
    <ellipse cx="100" cy="160" rx="40" ry="30" fill="none" stroke="#141014" stroke-width="5"/>
    ${body?.id === 'tutu' ? body.svg : ''}
    <ellipse cx="80" cy="186" rx="14" ry="9" fill="#b8bac2" stroke="#141014" stroke-width="5" stroke-linejoin="round"/><ellipse cx="120" cy="186" rx="14" ry="9" fill="#b8bac2" stroke="#141014" stroke-width="5" stroke-linejoin="round"/>
    ${it('feet')?.svg || ''}${it('back')?.svg || ''}
    <path d="M56 74 L50 26 L90 50 z M144 74 L150 26 L110 50 z" fill="#a9abb4" stroke="#141014" stroke-width="5" stroke-linejoin="round"/>
    <path d="M60 66 L57 38 L80 52 z M140 66 L143 38 L120 52 z" fill="#ffc9d6"/>
    <ellipse cx="100" cy="98" rx="56" ry="50" fill="#b3b5be" stroke="#141014" stroke-width="5" stroke-linejoin="round"/><path d="M140 66 q14 26 0 54 q-10 14 -26 18 q30 -26 26 -72 z" fill="#9c9ea7" opacity=".6"/>
    <path d="M88 52 l4 14 M100 49 v16 M112 52 l-4 14" stroke="#8d8f99" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="100" cy="116" rx="26" ry="18" fill="#e6e7eb"/>
    ${dirtSVG}
    ${eyes}
    <path d="M96 110 h8 l-4 5 z" fill="#ff8fab"/>
    ${mouth}
    <circle cx="64" cy="114" r="7" fill="#ffb3c8" opacity=".6"/><circle cx="136" cy="114" r="7" fill="#ffb3c8" opacity=".6"/>
    <path d="M50 112 h-16 M50 118 l-15 4 M150 112 h16 M150 118 l15 4" stroke="#7d7f88" stroke-width="2" stroke-linecap="round"/>
    ${it('neck')?.svg || ''}${it('eyes')?.svg || ''}${it('head')?.svg || ''}
    ${drops}${growl}${sickSVG}${tired && !sleepy ? '<ellipse cx="100" cy="124" rx="7" ry="9" fill="#6b2f3f" stroke="#2e2a33" stroke-width="2.5"/>' : ''}
  </g>${sleepy ? '<text x="140" y="60" font-size="18" fill="#9a8592" font-family="sans-serif">z</text><text x="152" y="44" font-size="13" fill="#9a8592" font-family="sans-serif">z</text>' : ''}${stink}${flies}</g>
  ${thought}${love}
  <style>.bounce{transform-origin:100px 190px;animation:b ${sleepy ? 3.2 : mood === 'sad' || hungry ? 3 : 1.6}s ease-in-out infinite}@keyframes b{0%,100%{transform:scaleY(1)}50%{transform:scaleY(.96)}}
  .fly{animation:fl 1.4s ease-in-out infinite}.f2{animation-duration:1.9s;animation-direction:reverse}@keyframes fl{0%,100%{transform:translate(0,0)}25%{transform:translate(8px,-10px)}50%{transform:translate(-6px,-4px)}75%{transform:translate(4px,8px)}}
  .hrt{animation:hr 2s ease-in-out infinite}@keyframes hr{50%{transform:translateY(-6px)}}</style></svg>`).replaceAll('pbody', cid);
}

// Œuf d'Orange avant sa naissance. warm = nombre de personnes qui l'ont réchauffé (0, 1 ou 2).
export function eggSVG(warm = 0) {
  const cracks = warm >= 1 ? '<path d="M72 118 l12 -10 l10 12 l12 -12 l12 10" fill="none" stroke="#7d7f88" stroke-width="3" stroke-linejoin="round"/>' : '';
  const glow = warm ? `<ellipse cx="100" cy="112" rx="${74 + warm * 6}" ry="${86 + warm * 6}" fill="#ffd9a8" opacity=".35"/>` : '';
  return `<svg viewBox="0 0 200 200"><ellipse cx="100" cy="190" rx="52" ry="7" fill="#0001"/>${glow}
    <g class="wob"><ellipse cx="100" cy="114" rx="58" ry="72" fill="#c3c5cc" stroke="#141014" stroke-width="5" stroke-linejoin="round"/>
    <path d="M84 50 q-6 18 0 30 M100 44 v34 M116 50 q6 18 0 30" stroke="#a3a5ae" stroke-width="7" stroke-linecap="round" fill="none"/>
    <ellipse cx="80" cy="90" rx="10" ry="16" fill="#fff" opacity=".35"/>
    <path d="M90 150 q10 -10 20 0 q-10 14 -20 0" fill="#ff9fb5" opacity=".7"/>${cracks}</g>
    <style>.wob{transform-origin:100px 186px;animation:w ${warm ? 0.9 : 2.4}s ease-in-out infinite}@keyframes w{0%,100%{transform:rotate(-${3 + warm * 2}deg)}50%{transform:rotate(${3 + warm * 2}deg)}}</style></svg>`;
}
