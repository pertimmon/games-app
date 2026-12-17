// Original cartoon characters, drawn as SVG.
const LINE = '#3b2a55';

const oval = (x, y, rx, ry, fill, extra = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const stroke = (d, colour, width) =>
  path(d, 'none', `stroke="${colour}" stroke-width="${width}" stroke-linecap="round"`);
// Draw something on the left, and its mirror image on the right.
const pair = part => part + `<g transform="translate(100 0) scale(-1 1)">${part}</g>`;
const svg = (box, parts) =>
  `<svg viewBox="${box}" aria-hidden="true" stroke="${LINE}" stroke-width="1.8" stroke-linejoin="round">${parts}</svg>`;

const eye = (x, y) => `<g class="eye" stroke="none">${oval(x, y, 4.6, 5.8, '#2b1a45')}
  ${oval(x + 1.6, y - 2.2, 1.8, 2, '#fff')}${oval(x - 1.6, y + 2.4, .9, .9, '#fff')}</g>`;
const eyes = (y = 46, gap = 14) => eye(50 - gap, y) + eye(50 + gap, y);
const blush = (y = 56) => pair(oval(25, y, 6, 3.4, '#ff7fa8', 'stroke="none" opacity=".55"'));
const smile = y => stroke(`M43 ${y} Q46.5 ${y + 5} 50 ${y} Q53.5 ${y + 5} 57 ${y}`, LINE, 1.8);
const nose = (y, fill = LINE) => path(`M46 ${y} Q50 ${y - 2} 54 ${y} Q50 ${y + 6} 46 ${y}Z`, fill);
const pointedEars = (fur, inner) => pair(
  path('M17 36 L18 4 Q32 10 43 22Z', fur) + path('M22 27 L23 12 Q30 16 35 21Z', inner, 'stroke="none"'));
const roundEars = (fur, inner, r = 12) => pair(oval(22, 19, r, r, fur) + oval(22, 19, r * .55, r * .55, inner, 'stroke="none"'));

const ANIMALS = {
  '🐰': { fur: '#f4eefb', ears: () => pair(
    oval(36, 8, 9, 24, '#f4eefb', 'transform="rotate(-10 36 8)"') +
    oval(36, 8, 4, 17, '#ffb3cf', 'transform="rotate(-10 36 8)" stroke="none"')),
    face: () => eyes() + nose(54, '#ff7fa8') + smile(60) },
  '🐻': { fur: '#b77b4f', ears: () => roundEars('#b77b4f', '#e8b98f'),
    face: () => oval(50, 59, 14, 11, '#f0d2ae') + eyes() + nose(54) + smile(61) },
  '🦊': { fur: '#f7883a', ears: () => pointedEars('#f7883a', '#5a2f2a'),
    tail: () => path('M66 112 Q104 118 92 78 Q84 98 64 98Z', '#f7883a') + path('M92 78 Q99 92 94 101 Q84 98 85 90Z', '#fff'),
    face: () => path('M15 52 Q34 50 50 61 Q66 50 85 52 Q76 76 50 76 Q24 76 15 52Z', '#fff', 'stroke="none"') +
      eyes() + nose(58) + smile(65) },
  '🐼': { fur: '#ffffff', limb: '#3d3550', ears: () => roundEars('#3d3550', '#5b5270'),
    face: () => pair(oval(35, 47, 9, 11, '#3d3550', 'transform="rotate(30 35 47)"')) +
      pair(oval(36, 46, 5.6, 6.4, '#fff', 'stroke="none"')) + eyes() + nose(56) + smile(62) },
  '🐸': { fur: '#7fd06a', ears: () => pair(oval(31, 22, 14, 14, '#7fd06a')),
    face: () => pair(oval(31, 22, 9, 9, '#fff')) + eyes(22, 19) + blush(52) +
      stroke('M30 56 Q50 72 70 56', LINE, 2) },
  '🐨': { fur: '#aab3c5', ears: () => roundEars('#aab3c5', '#f4eefb', 17),
    face: () => eyes(45, 17) + oval(50, 55, 8, 11, '#4a4258') + smile(68) },
  '🐹': { fur: '#f6c57a', ears: () => roundEars('#f6c57a', '#ffb3cf', 9),
    face: () => pair(oval(30, 62, 17, 13, '#fff3df', 'stroke="none"')) + eyes() + nose(54, '#ff7fa8') +
      smile(60) + path('M46 63 h8 v6 h-4 v-5 v5 h-4Z', '#fff') },
  '🦄': { fur: '#fdfbff', ears: () => pointedEars('#fdfbff', '#ffb3cf') +
      path('M44 20 L50 -8 L56 20Z', '#ffd93d') + stroke('M47 10 L54 8 M46 16 L55 13', '#c98a00', 1.4),
    mane: () => path('M22 26 Q2 48 14 80 Q20 62 26 60Z', '#ff8ac8') + path('M16 40 Q4 60 8 72 Q14 58 20 56Z', '#8fd6ff'),
    face: () => oval(50, 61, 15, 11, '#ffe0ee') + eyes() + pair(oval(45, 60, 1.6, 2.2, LINE, 'stroke="none"')) + smile(65) },
  '🐧': { fur: '#40507c', flippers: true, feet: '#ffa62b', ears: () => '',
    face: () => path('M50 30 Q33 20 24 40 Q17 62 34 72 Q50 80 66 72 Q83 62 76 40 Q67 20 50 30Z', '#fff', 'stroke="none"') +
      eyes() + path('M41 55 Q50 50 59 55 Q50 68 41 55Z', '#ffa62b') },
  '🐯': { fur: '#ffad42', ears: () => roundEars('#ffad42', '#fff3df'),
    tail: () => stroke('M66 112 Q96 116 90 84', LINE, 11) + stroke('M66 112 Q96 116 90 84', '#ffad42', 8),
    face: () => oval(50, 60, 17, 11, '#fff3df', 'stroke="none"') + eyes() + nose(54, '#ff7fa8') + smile(60) +
      stroke('M50 20 V32 M39 22 L42 30 M61 22 L58 30 M13 46 L23 48 M87 46 L77 48 M15 58 L23 57 M85 58 L77 57', '#7a3b12', 3) },
};

// A whole customer standing up. `hue` colours their top.
function character(kind, hue = 190) {
  const a = ANIMALS[kind] || ANIMALS['🐻'];
  const limb = a.limb || a.fur;
  const top = `hsl(${hue} 70% 62%)`;
  const shade = `hsl(${hue} 60% 50%)`;
  const arm = a.flippers
    ? path('M32 86 Q14 96 17 118 Q28 112 36 100Z', a.fur)
    : path('M34 84 Q19 90 18 108 Q19 115 26 113 Q29 103 37 98Z', limb) + path('M34 83 Q23 87 21 97 L34 101 L39 90Z', top);
  return svg('-4 -20 108 172',
    (a.tail ? a.tail() : '') +
    (a.mane ? a.mane() : '') +
    // legs and feet
    pair(path('M37 120 h11 v18 h-11Z', limb) + oval(40, 140, 11, 7, a.feet || limb)) +
    // body and top
    path('M33 82 Q50 74 67 82 Q76 104 72 124 Q50 134 28 124 Q24 104 33 82Z', top) +
    path('M29 113 Q50 121 71 113 L72 124 Q50 134 28 124Z', shade) +
    path('M41 78 Q50 92 59 78 Q50 82 41 78Z', '#fff') +
    oval(50, 97, 2.4, 2.4, '#fff') + oval(50, 107, 2.4, 2.4, '#fff') +
    pair(arm) +
    a.ears() +
    oval(50, 48, 39, 35, a.fur) +
    a.face() +
    (kind === '🐸' ? '' : blush()));
}

const CATS = {
  mochi: { fur: '#fff0d6', patch: '#f7a440' },
  biscuit: { fur: '#dba468', patch: '#9a6434' },
  pepper: { fur: '#565066', patch: '#3f3a4e' },
  princess: { fur: '#ffffff', patch: '#ffd9ea', crown: true },
  domino: { fur: '#ffffff', patch: '#35303f' },
  nimbus: { fur: '#b9c8ea', patch: '#8397c9' },
  clover: { fur: '#c9ecc0', patch: '#7fbf74' },
};

// The same cats seen from the side, walking to the right, with two leg positions.
function walkingCat(id) {
  const c = CATS[id] || CATS.mochi;
  const leg = (x, lean) => stroke(`M${x} 70 L${x + lean} 96`, LINE, 13) + stroke(`M${x} 70 L${x + lean} 96`, c.fur, 8);
  const legs = lean => leg(30, -lean) + leg(44, lean) + leg(64, -lean) + leg(76, lean);
  return svg('0 0 120 102',
    stroke('M24 56 Q0 46 12 20', LINE, 13) + stroke('M24 56 Q0 46 12 20', c.patch, 9) +
    `<g class="step-a">${legs(9)}</g><g class="step-b">${legs(-2)}</g>` +
    oval(52, 62, 33, 21, c.fur) +
    path('M38 43 Q56 40 64 48 Q52 62 40 56Z', c.patch, 'stroke="none"') +
    path('M68 30 L70 4 L86 20Z', c.fur) + path('M94 20 L110 6 L112 32Z', c.fur) +
    oval(90, 40, 26, 23, c.fur) +
    oval(83, 38, 3.5, 5, LINE, 'stroke="none"') + oval(101, 38, 3.5, 5, LINE, 'stroke="none"') +
    oval(92, 47, 3, 2, '#ff7fa8', 'stroke="none"') + stroke('M86 51 Q92 56 98 51', LINE, 2) +
    (c.crown ? path('M78 18 L76 0 L84 8 L90 -2 L96 8 L104 0 L102 18Z', '#ffd93d') : ''));
}

// A resident cat, sitting down with its tail curled round.
function sittingCat(id) {
  const c = CATS[id] || CATS.mochi;
  return svg('6 -2 98 116',
    stroke('M66 102 Q100 108 94 72', LINE, 13) + stroke('M66 102 Q100 108 94 72', c.patch, 10) +
    path('M28 62 Q14 100 30 108 Q50 114 70 108 Q86 100 72 62Z', c.fur) +
    oval(50, 88, 12, 18, '#fff', 'stroke="none" opacity=".7"') +
    pair(path('M38 80 v26 q4 6 10 0 v-24', c.fur) + stroke('M42 108 v-4 M45 108 v-4', LINE, 1.2)) +
    pointedEars(c.fur, '#ffb3cf') +
    oval(50, 44, 36, 31, c.fur) +
    path('M58 14 Q84 20 85 46 Q68 44 58 14Z', c.patch, 'stroke="none"') +
    eyes(43) + blush(53) + nose(51, '#ff7fa8') + smile(57) +
    pair(stroke('M24 55 L6 52 M24 60 L8 63', LINE, 1.2)) +
    (c.crown ? path('M36 16 L34 0 L43 8 L50 -1 L57 8 L66 0 L64 16Z', '#ffd93d') : ''));
}

// ---- Drawn decorations ----
const box = (x, y, w, h, fill, r = 2, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;

// A wooden shelf with two brackets; `things` stand on top (their base is y = 50).
const shelf = things => svg('0 0 100 66', things +
  box(2, 50, 96, 8, '#c98a55') + path('M14 58 h8 l-8 8Z M86 58 h-8 l8 8Z', '#9a6434'));
const flowerPot = (x, colour) => path(`M${x - 9} 36 h18 l-3 14 h-12Z`, colour);
const leaves = (x, y) => oval(x - 6, y, 6, 9, '#5fbf6a', `transform="rotate(-35 ${x - 6} ${y})"`) +
  oval(x + 6, y, 6, 9, '#5fbf6a', `transform="rotate(35 ${x + 6} ${y})"`) + oval(x, y - 6, 6, 10, '#7fd06a');
const jar = (x, pearl) => box(x - 11, 22, 22, 28, '#e8f7ff', 6) + box(x - 9, 16, 18, 7, '#ff8ac8') +
  [[-5, 45], [1, 44], [6, 45], [-2, 39], [4, 38]].map(([dx, y]) => oval(x + dx, y, 3, 3, pearl, 'stroke="none"')).join('');
const mug = (x, colour) => stroke(`M${x + 8} 37 q8 3 0 8`, LINE, 2.5) + box(x - 9, 33, 18, 17, colour, 4);
const star = (x, y, r, fill) => path(`M${x} ${y - r} L${x + r * .3} ${y - r * .3} L${x + r} ${y} L${x + r * .3} ${y + r * .3}
  L${x} ${y + r} L${x - r * .3} ${y + r * .3} L${x - r} ${y} L${x - r * .3} ${y - r * .3}Z`, fill);

const DECOR_ART = {
  shelfbooks: () => shelf([[8, 30, '#ff6b81'], [19, 24, '#5ab4ff'], [30, 33, '#ffd93d'], [41, 27, '#7fd06a'], [52, 30, '#c89bff']]
    .map(([x, y, c]) => box(x, y, 10, 50 - y, c, 1)).join('') +
    box(66, 37, 26, 6, '#ff9f5a', 1) + box(69, 43, 22, 7, '#5ab4ff', 1)),
  shelfplants: () => shelf(leaves(20, 30) + flowerPot(20, '#ff8a65') + leaves(50, 28) + flowerPot(50, '#c89bff') +
    leaves(80, 30) + flowerPot(80, '#5ab4ff')),
  shelfcups: () => shelf(mug(16, '#ff8ac8') + mug(42, '#8fd6ff') + mug(68, '#ffd93d') +
    path('M82 26 h14 l-3 24 h-8Z', '#f2c9a0') + stroke('M91 26 L96 14', '#ff6b81', 3)),
  shelfjars: () => shelf(jar(20, '#3b2012') + jar(50, '#e8356f') + jar(80, '#ffb000')),
  shelfcat: () => shelf(oval(50, 40, 25, 11, '#f7a440') + stroke('M70 42 q14 4 4 8', '#f7a440', 6) +
    path('M24 34 L23 20 L33 27Z M37 27 L47 21 L45 35Z', '#f7a440') + oval(35, 37, 14, 12, '#f7a440') +
    stroke('M27 36 q3 3 6 0 M38 36 q3 3 6 0', LINE, 1.6) + stroke('M64 14 h8 l-8 9 h8', '#fff', 2.5)),
  table: () => svg('0 0 100 80', pair(box(8, 30, 6, 44, '#9a6434') + box(4, 48, 24, 7, '#ff8ac8') + box(22, 54, 5, 22, '#9a6434')) +
    box(46, 40, 8, 34, '#9a6434') + oval(50, 74, 18, 4, '#9a6434') + oval(50, 40, 32, 9, '#fff3df') +
    path('M43 24 h14 l-2 17 h-10Z', '#f2c9a0') + stroke('M52 24 L57 13', '#ff6b81', 3)),
  rug: () => svg('0 0 120 46', oval(60, 23, 58, 21, '#ff8ac8') + oval(60, 23, 43, 15, '#fff3df') +
    oval(60, 27, 11, 7, '#c89bff', 'stroke="none"') +
    [[45, 19], [55, 14], [65, 14], [75, 19]].map(([x, y]) => oval(x, y, 4, 3.5, '#c89bff', 'stroke="none"')).join('')),
  catbed: () => svg('0 0 100 60', oval(50, 40, 46, 18, '#8fb8ff') + oval(50, 34, 34, 11, '#fff3df') +
    stroke('M12 46 q38 20 76 0', '#5a7fd6', 4)),
  cake: () => svg('0 0 90 90', box(8, 44, 74, 44, '#c98a55') + box(8, 14, 74, 32, '#d9f2ff', 8, 'opacity=".9"') +
    [[25, '#ff8ac8'], [45, '#ffd93d'], [65, '#b98a6a']].map(([x, c]) =>
      box(x - 8, 30, 16, 14, c, 3) + oval(x, 30, 8, 4, '#fff') + oval(x, 25, 3, 3, '#e8356f')).join('') +
    box(16, 56, 58, 22, '#fff3df', 4)),
  cushion: () => svg('0 0 70 46', path('M8 10 Q35 18 62 10 Q54 24 62 40 Q35 32 8 40 Q16 24 8 10Z', '#ffd93d') +
    oval(35, 25, 4, 4, '#ff8ac8')),
  lamp: () => svg('0 0 60 120', box(27, 36, 6, 78, '#7a5a9a') + oval(30, 114, 18, 5, '#7a5a9a') +
    path('M14 6 h32 l10 34 h-52Z', '#ffe680') + stroke('M48 40 v16', LINE, 1.5) + oval(48, 58, 3, 3, '#ff8ac8')),
  bunting: () => svg('0 0 160 40', stroke('M2 6 Q80 26 158 6', '#fff', 2.5) +
    [[16, 9], [40, 13], [64, 16], [90, 16], [114, 14], [138, 10]].map(([x, y], i) =>
      path(`M${x - 8} ${y} h17 l-8 20Z`, ['#ff6b81', '#ffd93d', '#5ab4ff'][i % 3])).join('')),
  hanging: () => svg('0 0 60 100', stroke('M30 0 L14 36 M30 0 L46 36 M30 0 V36', '#fff3df', 2) +
    path('M12 36 h36 l-6 22 h-24Z', '#ff8a65') + leaves(30, 34) +
    stroke('M18 46 Q4 66 12 88 M42 46 Q56 62 48 80', '#4ca85a', 3) +
    [[9, 62], [10, 76], [12, 88], [51, 60], [50, 72], [48, 81]].map(([x, y]) => oval(x, y, 5, 4, '#7fd06a')).join('')),
  neon: () => svg('0 0 100 76', box(3, 3, 94, 70, '#2b1a55', 14) +
    stroke('M28 56 Q22 30 30 16 L42 28 Q50 25 58 28 L70 16 Q78 30 72 56 Q50 70 28 56', '#ff6bcb', 4) +
    stroke('M38 42 q4 -6 8 0 M54 42 q4 -6 8 0 M46 52 q4 4 8 0', '#5ce1ff', 3)),
  mirror: () => svg('0 0 70 90', oval(35, 45, 30, 40, '#ffd93d') + oval(35, 45, 23, 33, '#cfeeff') +
    stroke('M22 34 q4 -12 14 -16', '#fff', 4) + star(56, 14, 9, '#fff')),
  stars: () => svg('0 0 100 60', star(22, 24, 18, '#ffd93d') + star(58, 40, 13, '#ff8ac8') + star(80, 16, 15, '#8fd6ff')),
};

// ---- Sushi ----
// One nigiri: a lump of rice with its topping draped over the top.
const nigiriArt = (cx, cy, topping) => oval(cx, cy + 6, 22, 11, '#ffffff') + oval(cx - 6, cy + 3, 5, 3, '#ffffff', 'stroke="none" opacity=".7"') +
  path(`M${cx - 26} ${cy - 2} Q${cx} ${cy - 22} ${cx + 26} ${cy - 2} Q${cx + 24} ${cy + 8} ${cx} ${cy + 7} Q${cx - 24} ${cy + 8} ${cx - 26} ${cy - 2}Z`, topping) +
  stroke(`M${cx - 12} ${cy - 8} Q${cx - 6} ${cy - 1} ${cx - 8} ${cy + 3} M${cx + 2} ${cy - 11} Q${cx + 8} ${cy - 3} ${cx + 5} ${cy + 3}`, '#ffffff99', 2);
// One slice of a roll, seen from the end: seaweed round the outside, rice, then the fillings in the middle.
const slicedArt = (cx, cy, fillings) => oval(cx, cy, 15, 15, '#2f5a3a') + oval(cx, cy, 11.5, 11.5, '#ffffff', 'stroke="none"') +
  fillings.map((c, i) => oval(cx + (fillings.length > 1 ? (i - (fillings.length - 1) / 2) * 7 : 0), cy, fillings.length > 1 ? 4 : 6, fillings.length > 1 ? 4 : 6, c, 'stroke="none"')).join('');

// What is on the plate right now, or what a finished sushi looks like.
function sushiArt(items, rolled = 0, sliced = false, taps = ROLL_TAPS) {
  const colour = id => SUSHI_BITS[id].colour;
  const fillings = items.filter(i => i !== 'nori' && i !== 'rice').map(colour);
  const plateBase = oval(60, 62, 56, 14, '#f4ecff') + oval(60, 59, 46, 9, '#ffffff', 'stroke="none" opacity=".6"');
  let top = '';
  if (!items.length) top = '';
  else if (items.includes('nori')) {
    if (sliced) top = slicedArt(30, 46, fillings) + slicedArt(62, 46, fillings) + slicedArt(94, 46, fillings);
    else if (rolled) {
      // A log that gets rounder the more it is rolled.
      const tall = 14 + (taps - rolled) * 6;
      top = box(20, 48 - tall, 80, tall + 8, '#2f5a3a', 12) + box(16, 40, 8, 16, '#ffffff', 4) + box(96, 40, 8, 16, '#ffffff', 4);
    } else {
      // Layers on the seaweed sheet, from the bottom up.
      top = box(14, 34, 92, 24, '#2f5a3a', 4) + (items.includes('rice') ? box(20, 37, 80, 18, '#ffffff', 3) : '') +
        fillings.map((c, i) => box(24, 40 + i * 4 - (fillings.length - 1) * 2, 72, 5, c, 2, 'stroke-width="1"')).join('');
    }
  } else {
    top = items.includes('rice') ? nigiriArt(60, 46, fillings[0] || 'transparent') : fillings.map((c, i) => oval(40 + i * 24, 48, 14, 7, c)).join('');
    if (!items.includes('rice') && !fillings.length) top = '';
  }
  return svg('0 0 120 76', plateBase + top);
}
// A finished piece of a given kind of sushi, for orders and shops.
const sushiPicture = id => {
  const s = SUSHI[id];
  return sushiArt(s.parts, ROLL_TAPS, s.kind === 'roll');
};
