// Pure drink design: no DOM. A drink is turned into an SVG picture.
const INK = '#2b1a3d';
const CUPS = { classic: 'Classic', round: 'Round', tall: 'Tall', mug: 'Kitty mug' };
const TEAS = { milktea: '#e8b577', taro: '#b79ae8', matcha: '#a8d672', strawberry: '#ff9fc0', mango: '#ffc04d',
  blue: '#8fd6ff', chocolate: '#9a6444', galaxy: '#6a4fc0' };
const TOPPINGS = { boba: 'Boba', rainbow: 'Rainbow pearls', jelly: 'Jelly cubes', hearts: 'Hearts', stars: 'Stars', none: 'Nothing' };
const FOAMS = { none: 'No topping', cream: 'Cream', cherry: 'Cream and cherry', ears: 'Cat ears', sprinkles: 'Sprinkles' };
const STRAWS = ['#ff6bcb', '#5ac8ff', '#6fe0a0', '#ffd93d', '#b98cff', '#ff6b6b'];
const STICKERS = { cat: 'Cat', heart: 'Heart', star: 'Star', flower: 'Flower', bow: 'Bow', paw: 'Paw' };
const MENU_SIZE = 12;
const STICKER_LIMIT = 12;

const newDrink = () => ({ cup: 'classic', tea: 'milktea', topping: 'boba', foam: 'none', straw: STRAWS[0],
  face: true, stickers: [], name: '' });

const OUTLINES = {
  classic: 'M52 70 H148 L136 210 Q134 220 124 220 H76 Q66 220 64 210Z',
  round: 'M68 70 H132 Q168 110 164 160 Q160 220 100 220 Q40 220 36 160 Q32 110 68 70Z',
  tall: 'M66 56 H134 L128 214 Q127 222 118 222 H82 Q73 222 72 214Z',
  mug: 'M48 90 H144 V200 Q144 220 124 220 H68 Q48 220 48 200Z',
};

const solid = (d, fill, width = 5) =>
  `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
const round = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const HEART = 'M0 8 C-14 -2 -8 -14 0 -6 C8 -14 14 -2 0 8Z';
const STAR = 'M0 -12 L3.5 -4 L12 -3.5 L5.5 2 L7.5 10 L0 5.5 L-7.5 10 L-5.5 2 L-12 -3.5 L-3.5 -4Z';
const placed = (x, y, scale, body) => `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;

function sticker(kind) {
  if (kind === 'heart') return solid(HEART, '#ff4d7d', 2);
  if (kind === 'star') return solid(STAR, '#ffd93d', 2);
  if (kind === 'flower') return [0, 72, 144, 216, 288].map(a =>
    `<circle cx="${Math.round(Math.cos(a * Math.PI / 180) * 7)}" cy="${Math.round(Math.sin(a * Math.PI / 180) * 7)}" r="5.5" fill="#ff9fd0" stroke="${INK}" stroke-width="1.5"/>`).join('') + round(0, 0, 4, '#ffd93d');
  if (kind === 'bow') return solid('M0 0 L-13 -8 V8Z M0 0 L13 -8 V8Z', '#ff6bcb', 2) + round(0, 0, 3.5, '#ff3f9e');
  if (kind === 'paw') return [[-9, -5], [-3, -10], [4, -10], [10, -5]].map(([x, y]) => round(x, y, 3.2, '#7a4a8f')).join('') +
    '<ellipse cx="0" cy="4" rx="8" ry="6.5" fill="#7a4a8f"/>';
  return solid('M-11 -4 L-10 -13 L-3 -8 H3 L10 -13 L11 -4 Q13 10 0 10 Q-13 10 -11 -4Z', '#ffb85c', 2) +
    round(-4, -1, 1.8, INK) + round(4, -1, 1.8, INK) + `<path d="M-3 4 Q0 7 3 4" fill="none" stroke="${INK}" stroke-width="1.5"/>`;
}

// Where the loose toppings sit at the bottom of the cup.
const SPOTS = [[80, 202], [100, 206], [120, 202], [90, 188], [110, 189], [76, 184], [124, 184], [100, 172]];
const BRIGHT = ['#ff4d7d', '#ffd93d', '#6fe0a0', '#5ac8ff', '#b98cff'];

function toppings(kind) {
  if (kind === 'none') return '';
  return SPOTS.map(([x, y], i) => {
    if (kind === 'boba') return round(x, y, 8.5, '#3b2012') + round(x - 3, y - 3, 2.2, '#ffffff99');
    if (kind === 'rainbow') return round(x, y, 8.5, BRIGHT[i % 5]) + round(x - 3, y - 3, 2.2, '#ffffffcc');
    if (kind === 'jelly') return `<rect x="${x - 7}" y="${y - 7}" width="14" height="14" rx="3" fill="${BRIGHT[i % 5]}" opacity=".85" transform="rotate(${i * 23} ${x} ${y})"/>`;
    return placed(x, y, .8, solid(kind === 'hearts' ? HEART : STAR, kind === 'hearts' ? '#ff4d7d' : '#ffd93d', 2));
  }).join('');
}

function foam(kind, top) {
  const cloud = solid(`M46 ${top} Q40 ${top - 26} 68 ${top - 22} Q76 ${top - 48} 102 ${top - 32} Q130 ${top - 48} 136 ${top - 20} Q162 ${top - 24} 154 ${top}Z`, '#fff8ee');
  if (kind === 'cream') return cloud;
  if (kind === 'cherry') return cloud + `<path d="M104 ${top - 46} Q108 ${top - 66} 122 ${top - 68}" fill="none" stroke="#3f8f4a" stroke-width="4"/>` +
    `<circle cx="100" cy="${top - 42}" r="11" fill="#e8264f" stroke="${INK}" stroke-width="4"/>`;
  if (kind === 'ears') return solid(`M56 ${top} L58 ${top - 40} L90 ${top - 8}Z M144 ${top} L142 ${top - 40} L110 ${top - 8}Z`, '#ffb85c') +
    solid(`M64 ${top - 8} L64 ${top - 26} L78 ${top - 10}Z M136 ${top - 8} L136 ${top - 26} L122 ${top - 10}Z`, '#ff9fd0', 1);
  if (kind === 'sprinkles') return cloud + SPOTS.map((s, i) =>
    `<rect x="${60 + i * 11}" y="${top - 26 + (i * 7) % 18}" width="4" height="10" rx="2" fill="${BRIGHT[i % 5]}" transform="rotate(${i * 49} ${62 + i * 11} ${top - 21 + (i * 7) % 18})"/>`).join('');
  return '';
}

// The whole drink as a 200 by 240 picture.
function drawDrink(d) {
  const top = d.cup === 'tall' ? 56 : d.cup === 'mug' ? 90 : 70;
  const outline = OUTLINES[d.cup];
  const eyes = [78, 122].map(x => round(x, 130, 7, INK) + round(x + 2.5, 127, 2.5, '#fff') +
    `<ellipse cx="${x + (x < 100 ? -8 : 8)}" cy="144" rx="7" ry="4" fill="#ff6b9d" opacity=".6"/>`).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240">' +
    `<path d="M112 ${top + 40} L132 6" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>` +
    `<path d="M112 ${top + 40} L132 6" stroke="${d.straw}" stroke-width="10" stroke-linecap="round"/>` +
    (d.cup === 'mug' ? `<path d="M144 118 Q184 120 178 154 Q174 184 144 180" fill="none" stroke="${INK}" stroke-width="16"/>` +
      '<path d="M144 118 Q184 120 178 154 Q174 184 144 180" fill="none" stroke="#fff3df" stroke-width="7"/>' : '') +
    solid(outline, TEAS[d.tea]) + toppings(d.topping) +
    `<path d="${outline}" fill="none" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M70 ${top + 20} L76 ${top + 110}" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/>` +
    solid(`M42 ${top - 8} H158 V${top + 6} H42Z`, '#fff3df') +
    (d.face ? eyes + `<path d="M90 140 Q100 152 110 140" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` : '') +
    foam(d.foam, top - 8) +
    d.stickers.map(s => placed(s.x, s.y, 1.3, sticker(s.kind))).join('') + '</svg>';
}

function randomDrink(random = Math.random) {
  const any = list => list[Math.floor(random() * list.length)];
  const names = [['Sparkly', 'Sleepy', 'Fluffy', 'Magic', 'Rainbow', 'Cosy'], ['Kitten', 'Paw', 'Whisker', 'Cloud', 'Star', 'Berry'],
    ['Boba', 'Tea', 'Float', 'Dream', 'Fizz', 'Swirl']];
  return { cup: any(Object.keys(CUPS)), tea: any(Object.keys(TEAS)), topping: any(Object.keys(TOPPINGS)),
    foam: any(Object.keys(FOAMS)), straw: any(STRAWS), face: random() < .7,
    stickers: [0, 1].map(i => ({ kind: any(Object.keys(STICKERS)), x: 70 + i * 60, y: 165 })),
    name: names.map(any).join(' ') };
}

// Keep a copy on the menu, newest first.
const addToMenu = (menu, drink) => [JSON.parse(JSON.stringify(drink))].concat(menu).slice(0, MENU_SIZE);
