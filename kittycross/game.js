const $ = id => document.getElementById(id);
const canvas = $('world');
const ctx = canvas.getContext('2d');
const CELL = 40;
const SCALE = 2;
ctx.scale(SCALE, SCALE);

Shop.init({ key: 'kittycross', icon: '🐟', title: 'Fish shop', upgrades: [
  { id: 'heart', icon: '💖', name: 'Extra heart', about: 'Start with another heart', prices: [30, 90] },
  { id: 'slow', icon: '🐢', name: 'Calm traffic', about: 'Cars and logs move more slowly', prices: [40, 120] },
  { id: 'skins', icon: '👗', name: 'Cat wardrobe', about: 'Unlock new cat skins', prices: [20, 60] },
] });

const SKINS = ['🐱', '😺', '😼', '🦁', '🐯', '🐆'];
const CARS = ['🚗', '🚕', '🚙', '🏎️'];
const BUS = '🚌';
const unlocked = () => 2 + 2 * Shop.level('skins');

let skin = 0;
try { skin = Math.min(+localStorage.getItem('kittycross.skin') || 0, SKINS.length - 1); } catch (e) {}
let best = 0;
try { best = +localStorage.getItem('kittycross.best') || 0; } catch (e) {}

let mode = 'ready';           // ready, play, dying, over
let lanes, level, score, hearts, fishCount, fish, t, cat, shown, freeze, keys = {};
let last = 0;

function resetCat() {
  cat = { row: START, x: Math.floor(COLS / 2) };
  shown = START;
}

function newLevel(next) {
  level = next;
  lanes = makeLanes(level, Shop.level('slow'));
  t = 0;
  resetCat();
  // Two fish somewhere on the island.
  const spots = [];
  for (let i = 0; i < COLS; i++) spots.push(i);
  spots.sort(() => Math.random() - .5);
  fish = spots.slice(0, 2).map(x => ({ x, got: false }));
}

function newGame() {
  score = 0;
  fishCount = 0;
  hearts = 3 + Shop.level('heart');
  newLevel(1);
  mode = 'play';
  $('cover').hidden = true;
  $('message').textContent = 'Cross the road, then ride the logs!';
  hud();
}

function hud() {
  $('hearts').textContent = '💖'.repeat(Math.max(0, hearts)) || '🖤';
  $('score').textContent = `⭐ ${score}`;
  $('best').textContent = `🏆 ${best}`;
  $('fish').textContent = `🐟 ${fishCount}`;
}

function cover(headline, sub, button) {
  $('headline').textContent = headline;
  $('sub').textContent = sub;
  $('go').textContent = button;
  $('cover').hidden = false;
}

function die(why) {
  if (mode !== 'play') return;
  hearts--;
  sound(why === 'car' ? 'thud' : 'splash');
  buddy(why === 'car' ? '🙀' : '💦');
  $('message').textContent = why === 'car' ? 'Oof! A car got you.' : why === 'water' ? 'Splash! You fell in the river.' : 'Whoops! The log carried you away.';
  mode = 'dying';
  freeze = .7;
  hud();
}

function afterDeath() {
  if (hearts <= 0) {
    mode = 'over';
    if (score > best) {
      best = score;
      try { localStorage.setItem('kittycross.best', best); } catch (e) {}
    }
    sound('lose');
    cover('Game over', `You reached level ${level} and scored ${score}. 🐟 ${fishCount} fish in the bag.`, 'Play again');
    hud();
  } else {
    resetCat();
    mode = 'play';
  }
}

function move(dx, dy) {
  if (mode !== 'play') return;
  const row = cat.row + dy;
  if (row < 0 || row >= ROWS) return;
  cat.row = row;
  if (dx) cat.x += dx;
  // Off the river you stand squarely on a square.
  if (RIVER.indexOf(cat.row) < 0) cat.x = Math.max(0, Math.min(COLS - 1, Math.round(cat.x)));
  sound('jump');
  if (dy < 0 && cat.row === GOAL) reachGoal();
}

function reachGoal() {
  score += 10;
  Shop.earn(level);
  sound('chime');
  sparkle($('world'), 24, 120);
  $('message').textContent = `🎉 Made it! Level ${level + 1}, a bit faster.`;
  if (score > best) {
    best = score;
    try { localStorage.setItem('kittycross.best', best); } catch (e) {}
  }
  newLevel(level + 1);
  hud();
}

function update(dt) {
  if (mode === 'dying') {
    freeze -= dt;
    if (freeze <= 0) afterDeath();
    return;
  }
  if (mode !== 'play') return;
  t += dt;
  cat.x += drift(lanes, cat.row, dt);
  const what = fate(lanes, cat.row, cat.x, t);
  if (what !== 'ok') return die(what);
  if (cat.row === ISLAND) {
    for (const f of fish) {
      if (!f.got && Math.abs(f.x - cat.x) < .6) {
        f.got = true;
        fishCount++;
        score += 5;
        Shop.earn(1);
        sound('coins');
        hud();
      }
    }
  }
}

function clear(colour, row, rows = 1) {
  ctx.fillStyle = colour;
  ctx.fillRect(0, row * CELL, COLS * CELL, rows * CELL);
}

function emoji(face, cx, cy, size, flip) {
  ctx.save();
  ctx.translate(cx, cy);
  if (flip) ctx.scale(-1, 1);
  ctx.font = `${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(face, 0, 2);
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, COLS * CELL, ROWS * CELL);
  // Ground
  clear('#7bdc7f', GOAL);
  clear('#4aa8e8', 1, RIVER.length);
  clear('#7bdc7f', ISLAND);
  clear('#555a6e', 6, ROAD.length);
  clear('#7bdc7f', START);
  // Goal flowers and road markings.
  for (let i = 0; i < COLS; i++) emoji(i % 2 ? '🌷' : '🌼', i * CELL + 20, 20, 24);
  ctx.strokeStyle = '#ffffff99';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 12]);
  for (const row of [7, 8, 9]) {
    ctx.beginPath(); ctx.moveTo(0, row * CELL); ctx.lineTo(COLS * CELL, row * CELL); ctx.stroke();
  }
  ctx.setLineDash([]);
  // River sparkle
  ctx.strokeStyle = '#ffffff55';
  for (const row of RIVER) {
    for (let i = 0; i < 5; i++) {
      const x = ((i * 83 + row * 37 + t * 8) % (COLS * CELL));
      ctx.beginPath(); ctx.moveTo(x, row * CELL + 10 + (i % 3) * 8); ctx.lineTo(x + 14, row * CELL + 10 + (i % 3) * 8); ctx.stroke();
    }
  }
  // Fish on the island
  for (const f of fish) if (!f.got) emoji('🐟', f.x * CELL + 20, ISLAND * CELL + 20, 26);

  // Logs and cars
  for (const lane of lanes) {
    for (const item of itemsAt(lane, t)) {
      const x = item.x * CELL;
      const y = lane.row * CELL;
      if (lane.kind === 'log') {
        ctx.fillStyle = '#a0662f';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x + 1, y + 5, item.width * CELL - 2, CELL - 10, 12); else ctx.rect(x + 1, y + 5, item.width * CELL - 2, CELL - 10);
        ctx.fill();
        ctx.fillStyle = '#c98a4b';
        ctx.fillRect(x + 12, y + 12, item.width * CELL - 24, 5);
        ctx.fillRect(x + 18, y + 23, item.width * CELL - 36, 5);
      } else {
        const face = item.width > 1 ? BUS : CARS[(lane.row + Math.round(item.x * 7)) % CARS.length];
        emoji(face, x + item.width * CELL / 2, y + 20, item.width > 1 ? 40 : 32, lane.dir > 0);
      }
    }
  }

  // The cat hops a little while moving between rows.
  shown += (cat.row - shown) * Math.min(1, 16 * (1 / 60));
  if (Math.abs(shown - cat.row) < .02) shown = cat.row;
  const hop = Math.abs(shown - cat.row) > .02 ? -6 : 0;
  const face = mode === 'dying' ? '💫' : SKINS[skin];
  emoji(face, cat.x * CELL + 20, shown * CELL + 20 + hop, 32);
}

function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000 || 0);
  last = now;
  if (!document.hidden) { update(dt); draw(); }
  requestAnimationFrame(frame);
}

// ---- controls ----
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
for (const name of Object.keys(DIRS)) {
  $(name).addEventListener('click', () => move(DIRS[name][0], DIRS[name][1]));
}
const KEYS = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right' };
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const name = KEYS[e.key] || KEYS[e.key.toLowerCase()];
  if (name) {
    e.preventDefault();
    move(DIRS[name][0], DIRS[name][1]);
  } else if ((e.key === ' ' || e.key === 'Enter') && !$('cover').hidden) {
    e.preventDefault();
    newGame();
  }
});
let touchStart = null;
canvas.addEventListener('pointerdown', e => { touchStart = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener('pointerup', e => {
  if (!touchStart) return;
  const dx = e.clientX - touchStart.x;
  const dy = e.clientY - touchStart.y;
  touchStart = null;
  if (Math.abs(dx) < 18 && Math.abs(dy) < 18) move(0, -1);
  else if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 1 : -1, 0);
  else move(0, dy > 0 ? 1 : -1);
});
canvas.addEventListener('pointercancel', () => { touchStart = null; });

$('go').addEventListener('click', newGame);

function drawSkins() {
  const box = $('cats');
  box.textContent = '';
  SKINS.forEach((face, i) => {
    const b = document.createElement('button');
    b.textContent = i < unlocked() ? face : '🔒';
    b.disabled = i >= unlocked();
    b.setAttribute('aria-label', i < unlocked() ? 'Cat skin ' + (i + 1) : 'Locked skin: buy it in the fish shop');
    b.setAttribute('aria-pressed', i === skin);
    b.addEventListener('click', () => {
      skin = i;
      try { localStorage.setItem('kittycross.skin', i); } catch (e) {}
      drawSkins();
    });
    box.append(b);
  });
}
Shop.onChange = drawSkins;

drawSkins();
lanes = makeLanes(1);
level = 1; score = 0; hearts = 3 + Shop.level('heart'); fishCount = 0; fish = []; t = 0;
resetCat();
hud();
cover('Ready to cross?', 'Dodge the cars, hop onto the logs and reach the flowers!', "Let's go!");
requestAnimationFrame(frame);
