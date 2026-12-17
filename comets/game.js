const $ = id => document.getElementById(id);
const canvas = $('sky');
const ctx = canvas.getContext('2d');
const BEST_KEY = 'cucumbercomets.best';
const MODE_KEY = 'cucumbercomets.players';
const FUR = [{ body: '#ffbe66', dark: '#f7a440' }, { body: '#ffffff', dark: '#c9c2e6' }];

Shop.init({ key: 'comets', icon: '🐟', title: 'Fish shop', upgrades: [
  { id: 'fast', icon: '⚡', name: 'Quick hacking', about: 'Hack hairballs more often', prices: [30, 80, 170] },
  { id: 'big', icon: '🎈', name: 'Fluffy hairballs', about: 'Bigger hairballs hit more easily', prices: [35, 100] },
  { id: 'heart', icon: '💖', name: 'Extra heart', about: 'Start with another heart', prices: [60, 160] },
] });
const gear = () => ({ gap: .4 - .06 * Shop.level('fast'), reach: Shop.level('big') * 1.3, hearts: Shop.level('heart') });

let game, running, last = null;
const fingers = new Map();    // pointer id -> { cat, x }
const keys = new Set();
let players = 1;
let best = 0;
try { players = Number(localStorage.getItem(MODE_KEY)) === 2 ? 2 : 1; } catch {}

// Each mode keeps its own best score.
const bestKey = () => (players === 2 ? `${BEST_KEY}.team` : BEST_KEY);

function reset() {
  game = newGame(players, gear());
  best = 0;
  try { best = Number(localStorage.getItem(bestKey())) || 0; } catch {}
  fingers.clear();
  for (const b of $('modes').children) b.setAttribute('aria-pressed', Number(b.dataset.players) === players);
  $('controls').textContent = players === 2
    ? 'Ginger: A and D move, W hacks. Snowy: ← and → move, ↑ hacks.'
    : '← and → move, Space hacks.';
  running = false;
  $('play').textContent = 'Play';
  $('message').textContent = 'Press Play when you are ready!';
  hud();
}

function hud() {
  $('score').textContent = `⭐ ${game.score}`;
  $('wave').textContent = `Wave ${game.wave}`;
  $('hearts').textContent = '💖'.repeat(game.hearts) + '🖤'.repeat(game.maxHearts - game.hearts);
  $('best').textContent = `Best: ${best}`;
}

function setRunning(on) {
  if (game.over) reset();
  running = on;
  $('play').textContent = on ? 'Pause' : 'Play';
  $('message').textContent = on ? '' : 'Paused.';
}

// Turn a spot in the sky into page coordinates, for the sparkles.
function burst(at, count) {
  const box = canvas.getBoundingClientRect();
  const unit = box.width / SKY.w;
  sparkle({ getBoundingClientRect: () =>
    ({ left: box.left + at.x * unit, top: box.top + at.y * unit, width: 0, height: 0 }) }, count, 30);
}

function react(events) {
  for (const e of events) {
    if (e.pop) { burst(e.pop, 5); sound('pop'); }
    else if (e === 'throw') sound('whoosh');
    else if (e === 'ouch') { sound('hurt'); $('message').textContent = 'Splash! Watch out!'; }
    else if (e === 'treat') { sound('chime'); $('message').textContent = 'Fishy treat! Triple hairballs for 10 hacks!'; }
    else if (e === 'wave') { $('message').textContent = `Purr-fect! Here comes wave ${game.wave}.`; confetti(50); Shop.earn(4 + game.wave); }
  }
  if (game.score > best) {
    best = game.score;
    try { localStorage.setItem(bestKey(), best); } catch {}
  }
  if (game.over) {
    Shop.earn(game.score / 25);
    sound('lose');
    running = false;
    $('play').textContent = 'Play again';
    $('message').textContent = `${players === 2 ? 'The cats need' : 'The cat needs'} a nap. You scored ${game.score}!`;
  }
  if (events.length) hud();
}

function oval(x, y, rx, ry, colour, turn = 0) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
}

function triangle(colour, ...points) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.fill();
}

function drawCucumber({ x, y }, lean) {
  oval(x, y, 2.9, 4.2, '#3f9b52', lean);
  oval(x - .7, y - .6, 1.4, 3, '#6fce6a', lean);
  for (const side of [-1, 1]) {
    oval(x + side * 1.1, y - .5, .8, .9, '#fff');
    oval(x + side * 1, y - .4, .4, .5, '#1a1030');
  }
  ctx.strokeStyle = '#1a1030';
  ctx.lineWidth = .35;
  ctx.beginPath(); ctx.arc(x, y + 2.3, .9, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
}

// A fuzzy clump with a few stray hairs.
function drawHairball({ x, y }) {
  ctx.strokeStyle = '#c9a27a';
  ctx.lineWidth = .3;
  for (let i = 0; i < 9; i++) {
    const angle = i * .7 + y * .15;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * 2.5, y + Math.sin(angle) * 2.5); ctx.stroke();
  }
  oval(x, y, 1.7, 1.5, '#9c7350');
  oval(x - .4, y - .4, .8, .6, '#b58c66');
}

function drawCat(cat, i) {
  // Blink while safe after a splash.
  if (cat.safe > 0 && Math.floor(cat.safe * 8) % 2) return;
  const x = cat.x, y = CAT_Y;
  const { body, dark } = FUR[i];
  const hacking = cat.cool > .2;             // just threw up a hairball
  const bob = hacking ? 1.2 : 0;
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 3, y + 8);
  ctx.quadraticCurveTo(x + 10, y + 8, x + 8 + Math.sin(game.t * 3), y + 1); ctx.stroke();
  oval(x, y + 4.5, 4.8, 5, body);
  oval(x, y + 5.5, 2.4, 3.2, '#fff1dc');
  for (const side of [-1, 1]) {
    oval(x + side * 2.3, y + 9, 1.8, 1.1, '#fff1dc');
    triangle(dark, [x + side * 5, y - 8 + bob], [x + side * 4.8, y - 2 + bob], [x + side * 1, y - 5 + bob]);
  }
  oval(x, y - 1.5 + bob, 5.2, 4.6, body);
  for (const side of [-1, 1]) {
    if (hacking) {
      // Eyes squeezed shut.
      ctx.strokeStyle = '#2b1a55';
      ctx.lineWidth = .5;
      ctx.beginPath(); ctx.moveTo(x + side * 2.9, y - 3 + bob); ctx.lineTo(x + side * 1.3, y - 2 + bob);
      ctx.lineTo(x + side * 2.9, y - 1 + bob); ctx.stroke();
    } else {
      oval(x + side * 1.9, y - 2.2, .85, 1.1, '#2b1a55');
      oval(x + side * 1.65, y - 2.55, .28, .32, '#fff');
    }
  }
  oval(x, y - .4 + bob, .6, .45, '#ff6bab');
  if (hacking) {
    oval(x, y + 1.6 + bob, 1.2, 1.3, '#5a1f3a');
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 3.6px sans-serif';
    ctx.fillText('hack!', x + 6, y - 6);
  }
}

function draw() {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(width * SKY.h / SKY.w);
  }
  ctx.setTransform(width / SKY.w, 0, 0, width / SKY.w, 0, 0);
  ctx.fillStyle = '#150f3a';
  ctx.fillRect(0, 0, SKY.w, SKY.h);
  for (let i = 0; i < 40; i++) oval((i * 37) % 100, (i * 53 + game.t * (2 + i % 3)) % SKY.h, .3, .3, '#ffffff88');

  game.veg.forEach(v => drawCucumber(placeOf(game, v), Math.sin(game.t * 3 + v.col) * .25));
  game.hairballs.forEach(drawHairball);
  for (const d of game.drops) {
    triangle('#5ce1ff', [d.x - 1.3, d.y], [d.x, d.y - 3.6], [d.x + 1.3, d.y]);
    oval(d.x, d.y, 1.4, 1.4, '#5ce1ff');
  }
  for (const f of game.treats) {
    oval(f.x, f.y, 3, 1.8, '#ffd93d');
    triangle('#ffd93d', [f.x + 2, f.y], [f.x + 5, f.y - 2], [f.x + 5, f.y + 2]);
    oval(f.x - 1.4, f.y - .4, .45, .45, '#2b1a55');
  }
  // Grass for the cat to sit on.
  ctx.fillStyle = '#2f7a55';
  ctx.fillRect(0, CAT_Y + 9.5, SKY.w, SKY.h - CAT_Y - 9.5);
  game.cats.forEach(drawCat);
}

// Which keys steer which cat. Alone, either set works.
function controls(i) {
  if (players === 1) return { left: ['arrowleft', 'a'], right: ['arrowright', 'd'], fire: [' ', 'w', 'arrowup'] };
  return i ? { left: ['arrowleft'], right: ['arrowright'], fire: ['arrowup'] }
    : { left: ['a'], right: ['d'], fire: ['w'] };
}

function inputFor(i) {
  const c = controls(i);
  const down = list => list.some(k => keys.has(k));
  const finger = [...fingers.values()].find(f => f.cat === i);
  return { move: down(c.right) - down(c.left), target: finger ? finger.x : null, fire: down(c.fire) || !!finger };
}

function frame(time) {
  const dt = Math.min((time - (last === null ? time : last)) / 1000, .05);
  last = time;
  if (running) {
    react(update(game, dt, game.cats.map((_, i) => inputFor(i))));
  }
  draw();
  requestAnimationFrame(frame);
}

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (key === 'p') return setRunning(!running);
  if (!['arrowleft', 'arrowright', 'arrowup', 'a', 'd', 'w', ' '].includes(key)) return;
  if (key === ' ' && e.target.tagName === 'BUTTON') return;
  e.preventDefault();
  keys.add(key);
});
document.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));

const spot = e => {
  const box = canvas.getBoundingClientRect();
  return (e.clientX - box.left) / box.width * SKY.w;
};
// A finger takes hold of the nearest cat that isn't already held.
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  const x = spot(e);
  const held = new Set([...fingers.values()].map(f => f.cat));
  const free = game.cats.map((c, i) => i).filter(i => !held.has(i))
    .sort((a, b) => Math.abs(game.cats[a].x - x) - Math.abs(game.cats[b].x - x));
  if (free.length) fingers.set(e.pointerId, { cat: free[0], x });
  if (!running && !game.over) setRunning(true);
});
canvas.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (f) f.x = spot(e); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => fingers.delete(e.pointerId));

$('modes').addEventListener('click', e => {
  if (!e.target.dataset.players) return;
  players = Number(e.target.dataset.players);
  try { localStorage.setItem(MODE_KEY, players); } catch {}
  reset();
  e.target.blur();
});
$('play').addEventListener('click', e => { setRunning(!running); e.target.blur(); });
$('restart').addEventListener('click', e => { reset(); e.target.blur(); });
window.addEventListener('blur', () => { keys.clear(); fingers.clear(); if (running) setRunning(false); });

reset();
requestAnimationFrame(frame);
