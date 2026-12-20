// The pictures are scenes drawn from the cats in cafe/art.js. They are turned into images and cut into tiles.
const PICS = [
  { cat: 'mochi', sky: ['#ffd7a8', '#ff9bbd'], ground: '#f6a15a', sun: '#fff3a0' },
  { cat: 'biscuit', sky: ['#a8e6ff', '#d5f5c0'], ground: '#6fcf7a', sun: '#ffe066' },
  { cat: 'pepper', sky: ['#3b2a77', '#8e5ad7'], ground: '#2a1f55', sun: '#f3f3ff' },
  { cat: 'princess', sky: ['#ffd1f0', '#c9b6ff'], ground: '#ffb3d9', sun: '#ffe9a8' },
  { cat: 'domino', sky: ['#bfe8ff', '#e6f6ff'], ground: '#e8f4fb', sun: '#ffd23f' },
  { cat: 'nimbus', sky: ['#6fa8ff', '#c4d8ff'], ground: '#8fb4f0', sun: '#ffffff' },
  { cat: 'clover', sky: ['#d9ffcf', '#9be8a8'], ground: '#5ab868', sun: '#fff59d' },
];
const STARS = [[12, 14, 3], [78, 10, 2.4], [90, 30, 2], [8, 40, 2], [30, 8, 1.8], [65, 22, 1.6], [48, 14, 2.2]];

const $ = id => document.getElementById(id);
const frame = $('frame');
const puzzle = $('puzzle');

Shop.init({ key: 'slidingpaws', icon: '🐾', title: 'Paw shop', upgrades: [
  { id: 'undo', icon: '↩️', name: 'Undo paws', about: 'Take back moves (3 per game, then 8)', prices: [30, 90] },
  { id: 'purse', icon: '👛', name: 'Coin purse', about: 'Earn more paws for each puzzle', prices: [35, 100] },
] });

// Build the scene as an SVG picture, as a data address an element can use for its background.
const pictureCache = {};
function picture(index) {
  if (pictureCache[index]) return pictureCache[index];
  const p = PICS[index];
  const cat = sittingCat(p.cat).replace('<svg ', '<svg x="14" y="8" width="72" height="86" ');
  const stars = STARS.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * .5}" fill="#fff" opacity=".8"/>`).join('');
  const image = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">
    <defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient></defs>
    <rect width="100" height="100" fill="url(#g)"/>${stars}
    <circle cx="82" cy="20" r="9" fill="${p.sun}"/>
    <rect x="0" y="82" width="100" height="18" fill="${p.ground}"/>
    <ellipse cx="50" cy="94" rx="30" ry="5" fill="#00000026"/>
    <path d="M6 82 q4 -12 8 0 q4 -12 8 0" stroke="${p.ground}" stroke-width="2" fill="none"/>
    ${cat}</svg>`;
  return (pictureCache[index] = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(image)}")`);
}

let n = 3;
let pic = 0;
try { n = Math.min(5, Math.max(3, +localStorage.getItem('slidingpaws.n') || 3)); pic = Math.min(PICS.length - 1, +localStorage.getItem('slidingpaws.pic') || 0); } catch (e) {}
let tiles, undoStack, moves, seconds, over, undosLeft, started;
let best = {};
try { best = JSON.parse(localStorage.getItem('slidingpaws.best')) || {}; } catch (e) {}

function newGame() {
  tiles = shuffle(n);
  undoStack = [];
  moves = 0;
  seconds = 0;
  over = false;
  started = false;
  undosLeft = [0, 3, 8][Shop.level('undo')];
  $('peek').hidden = true;
  puzzle.className = '';
  puzzle.textContent = '';
  // One button per tile. Each remembers which piece of the picture it shows and is moved around by left/top.
  for (let v = 1; v < n * n; v++) {
    const b = document.createElement('button');
    b.className = 'tile';
    b.dataset.v = v;
    const r = Math.floor((v - 1) / n);
    const c = (v - 1) % n;
    b.style.width = b.style.height = 100 / n + '%';
    b.style.backgroundImage = picture(pic);
    b.style.backgroundSize = `${n * 100}% ${n * 100}%`;
    b.style.backgroundPosition = `${c * 100 / (n - 1)}% ${r * 100 / (n - 1)}%`;
    b.setAttribute('aria-label', `Tile ${v}`);
    puzzle.append(b);
  }
  $('peek').style.backgroundImage = picture(pic);
  for (const b of $('levels').querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.n === n);
  for (const b of $('pics').children) b.setAttribute('aria-pressed', +b.dataset.pic === pic);
  $('message').textContent = 'Tap a tile next to the gap to slide it.';
  buddy('🐱');
  draw();
}

function draw() {
  for (const b of puzzle.children) {
    const v = +b.dataset.v;
    const i = tiles.indexOf(v);
    b.style.left = (i % n) * 100 / n + '%';
    b.style.top = Math.floor(i / n) * 100 / n + '%';
    b.classList.toggle('home', !over && i === v - 1);
    b.dataset.i = i;
  }
  $('moves').textContent = `👣 ${moves}`;
  $('best').textContent = best[n] ? `🏆 ${best[n]}` : '';
  $('timer').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  $('undo').disabled = over || !undoStack.length || undosLeft <= 0;
  $('undo').textContent = undosLeft > 0 ? `↩ Undo (${undosLeft})` : '↩ Undo';
  $('look').disabled = over;
}

function press(i) {
  if (over) return;
  const next = slide(tiles, n, i);
  if (!next) { sound('thud'); return; }
  undoStack.push(tiles);
  tiles = next;
  moves++;
  started = true;
  sound('squish');
  if (isSolved(tiles)) return win();
  draw();
}

function win() {
  over = true;
  draw();
  puzzle.classList.add('solved');
  confetti();
  const base = { 3: 5, 4: 12, 5: 25 }[n];
  const prize = Shop.earn(base * (1 + .5 * Shop.level('purse')));
  const record = !best[n] || moves < best[n];
  if (record) {
    best[n] = moves;
    try { localStorage.setItem('slidingpaws.best', JSON.stringify(best)); } catch (e) {}
  }
  buddy('😻');
  $('message').textContent = `🎉 The cat is back together in ${moves} moves!${record ? ' New best!' : ''} 🌟 +${prize} paws`;
  draw();
}

function undo() {
  if (over || !undoStack.length || undosLeft <= 0) return;
  tiles = undoStack.pop();
  moves = Math.max(0, moves - 1);
  undosLeft--;
  sound('pop');
  draw();
}

puzzle.addEventListener('click', e => {
  const b = e.target.closest('.tile');
  if (b) press(+b.dataset.i);
});

// Hold the peek button (finger or mouse) to see the whole picture; tapping it toggles on keyboards.
const look = on => { if (!over) $('peek').hidden = !on; };
$('look').addEventListener('pointerdown', () => look(true));
for (const type of ['pointerup', 'pointercancel', 'pointerleave']) $('look').addEventListener(type, () => look(false));
$('look').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') look(true); });
$('look').addEventListener('keyup', () => look(false));
$('look').addEventListener('contextmenu', e => e.preventDefault());

$('undo').addEventListener('click', undo);
$('restart').addEventListener('click', newGame);
$('levels').addEventListener('click', e => {
  const size = +e.target.dataset.n;
  if (!size) return;
  n = size;
  try { localStorage.setItem('slidingpaws.n', n); } catch (err) {}
  newGame();
});
$('pics').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  pic = +b.dataset.pic;
  try { localStorage.setItem('slidingpaws.pic', pic); } catch (err) {}
  newGame();
});

// Arrow keys slide the tile on that side of the gap into it.
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || over) return;
  const gap = tiles.indexOf(0);
  const from = { ArrowLeft: gap % n < n - 1 ? gap + 1 : -1, ArrowRight: gap % n > 0 ? gap - 1 : -1,
    ArrowUp: gap < n * (n - 1) ? gap + n : -1, ArrowDown: gap >= n ? gap - n : -1 }[e.key];
  if (from === undefined) return;
  e.preventDefault();
  if (from >= 0) press(from);
});

PICS.forEach((p, i) => {
  const b = document.createElement('button');
  b.dataset.pic = i;
  b.setAttribute('aria-label', `Picture ${i + 1}: ${p.cat}`);
  const img = document.createElement('img');
  img.alt = '';
  img.src = picture(i).slice(5, -2);
  b.append(img);
  $('pics').append(b);
});

setInterval(() => {
  if (over || !started || document.hidden) return;
  seconds++;
  draw();
}, 1000);

newGame();
