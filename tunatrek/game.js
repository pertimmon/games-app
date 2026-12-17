const $ = id => document.getElementById(id);
const canvas = $('board');
const ctx = canvas.getContext('2d');
const VIEW = { w: 144, h: ROWS * TILE };
const SAVE_KEY = 'tunatrek.save';

let save = newSave();
Shop.init({ key: 'tunatrek', icon: '🐟', title: 'Trail gear', wallet: { get: () => save.fish, set: n => { save.fish = n; persist(); showCats(); } }, upgrades: [
  { id: 'heart', icon: '💖', name: 'Extra heart', about: 'Start every level with another heart', prices: [30, 90, 200] },
  { id: 'boing', icon: '🌀', name: 'Boingy paws', about: 'Jump a little higher', prices: [40, 120] },
  { id: 'snack', icon: '🍣', name: 'Tasty fish', about: 'Every fish snack is worth more', prices: [45, 130] },
] });
const gear = () => ({ hearts: Shop.level('heart'), boing: .07 * Shop.level('boing') });
try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY))); } catch {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };

let game, camera = 0, last = null, spare = 0;
const say = text => { $('message').textContent = text; };

function start(number) {
  game = newGame(number, gear());
  camera = 0;
  $('next').hidden = true;
  $('banner').hidden = true;
  say(`${game.level.name}. Find the tuna!`);
  $('levels').innerHTML = LEVELS.map((level, i) =>
    `<button data-level="${i}" class="${i === number ? 'now' : ''}" ${i > save.unlocked ? 'disabled' : ''}
      aria-label="Level ${i + 1}: ${level.name}">${i > save.unlocked ? '🔒' : i + 1}</button>`).join('');
  hud();
  showCats();
}

function showCats() {
  $('purse').textContent = `You have 🐟 ${save.fish} to spend`;
  $('cats').innerHTML = CATS.map(c => {
    const owned = save.owned.includes(c.id);
    const using = save.using === c.id;
    return `<button data-cat="${c.id}" ${using || (!owned && save.fish < c.price) ? 'disabled' : ''} class="${using ? 'using' : ''}">
      <canvas width="112" height="112"></canvas>${c.name}<small>${using ? 'Playing' : owned ? 'Play' : `🐟 ${c.price}`}</small></button>`;
  }).join('');
  [...$('cats').querySelectorAll('canvas')].forEach((picture, i) => {
    const pen = picture.getContext('2d');
    pen.setTransform(6, 0, 0, 6, 56, 94);
    paintCat(pen, CATS[i]);
  });
}

function hud() {
  $('level').textContent = `${game.number + 1}. ${game.level.name}`;
  $('fish').textContent = `🐟 ${game.fish.filter(f => f.got).length}/${game.fish.length}`;
  $('hearts').textContent = '💖'.repeat(game.hearts) + '🖤'.repeat(game.maxHearts - game.hearts);
}

function react(events) {
  for (const e of events) {
    sound({ jump: 'jump', fish: 'chime', stomp: 'squish', flag: 'coins', spring: 'bounce', splash: 'splash',
      hurt: game.phase === 'over' ? 'lose' : 'hurt' }[e]);
    if (e === 'fish') {
      burst(game.cat, 5);
      save.fish += 1 + Shop.level('snack');
      persist();
      showCats();
    }
    if (e === 'stomp') burst(game.cat, 10);
    if (e === 'flag') { say('Place saved!'); burst(game.cat, 14); }
    if (e === 'splash') say('Splash! Back you go.');
    else if (e === 'hurt' && !events.includes('splash')) say('Eek, a cucumber!');
    if (e === 'win') {
      const all = game.fish.every(f => f.got);
      const final = game.number === LEVELS.length - 1;
      save.fish += WIN_BONUS;
      save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length - 1, game.number + 1));
      persist();
      say(final ? 'You found ALL the tuna! What a clever cat!'
        : all ? 'Yum! And you got every fish!' : 'Yum, tuna!');
      confetti();
      showCats();
      $('ask').textContent = final ? 'Play again from the start?' : 'Next level?';
      $('banner').hidden = false;
    }
  }
  if (game.phase === 'over' && events.length) {
    say('Out of hearts. Have another go!');
    $('next').hidden = false;
    $('next').textContent = '↻ Try again';
  }
  if (events.length) hud();
}

function burst(at, count) {
  const box = canvas.getBoundingClientRect(), unit = box.width / VIEW.w;
  sparkle({ getBoundingClientRect: () => ({ left: box.left + (at.x + 4 - camera) * unit,
    top: box.top + at.y * unit, width: 0, height: 0 }) }, count, 28);
}

// ---- drawing ----
function oval(x, y, rx, ry, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}
function box(x, y, w, h, colour) {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, h);
}
function shape(points, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
function line(x1, y1, x2, y2, colour, width) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Draws a cat standing at (0, 0), facing right.
function paintCat(pen, look, swing = 0, wag = 0) {
  const blob = (x, y, rx, ry, colour) => {
    pen.fillStyle = colour;
    pen.beginPath();
    pen.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    pen.fill();
  };
  const poly = (colour, ...points) => {
    pen.fillStyle = colour;
    pen.beginPath();
    points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y)));
    pen.fill();
  };
  pen.lineCap = 'round';
  pen.lineWidth = 2;
  pen.strokeStyle = look.fur;
  pen.beginPath();
  pen.moveTo(-4, -4);
  pen.quadraticCurveTo(-9, -4, -8 + wag, -11);
  pen.stroke();
  pen.strokeStyle = look.leg;
  pen.beginPath();
  pen.moveTo(-3, -3); pen.lineTo(-3 - swing, -.8);
  pen.moveTo(2, -3); pen.lineTo(2 + swing, -.8);
  pen.stroke();
  blob(-.5, -4, 5.2, 3.4, look.fur);
  poly(look.fur, [0, -9], [.6, -13.6], [3.6, -10.6]);
  poly(look.fur, [4, -10.8], [7.2, -13.4], [7.4, -8.6]);
  blob(3.6, -7.6, 4.4, 4, look.face);
  if (look.patch) blob(2, -10, 2.6, 1.6, look.patch);
  for (const x of [2.4, 5.8]) {
    if (look.eyes) blob(x, -8.2, 1.1, 1.3, look.eyes);
    blob(x, -8.2, .8, 1.1, '#2b1a3d');
    blob(x + .3, -8.6, .3, .3, '#fff');
  }
  blob(4.2, -6.4, .7, .5, '#ff6b9d');
  if (look.crown) poly('#ffd93d', [1.8, -11], [1.4, -14.6], [3, -12.8], [4, -15], [5, -12.8], [6.6, -14.6], [6.2, -11]);
}

function drawCat(cat) {
  const moving = cat.vx !== 0 && cat.ground;
  const swing = moving ? Math.sin(game.time * 18) * 1.6 : cat.ground ? 0 : 1.4;
  ctx.save();
  ctx.translate(cat.x + cat.w / 2, cat.y + cat.h);
  ctx.scale(cat.face, 1);
  paintCat(ctx, CATS.find(c => c.id === save.using) || CATS[0], swing, Math.sin(game.time * 4) * 1.5);
  ctx.restore();
}

function drawCucumber(x, y, rolling, flat) {
  // x, y is the top left of its tile
  if (flat) return oval(x + 4, y + 7, 4, 1.2, '#4fb862');
  ctx.save();
  ctx.translate(x + 4, y + 4.5);
  if (rolling) ctx.rotate(Math.sin(game.time * 8) * .2);
  oval(0, 0, 2.8, 4, '#4fb862');
  for (const side of [-1, 1]) {
    oval(side * 1.1, -.8, .9, 1, '#fff');
    oval(side, -.6, .45, .55, '#1a1030');
    line(side * 2.2, -2.6, side * .4, -1.8, '#1a1030', .5);
  }
  ctx.restore();
}

function drawTuna([c, r]) {
  const x = c * TILE, y = r * TILE + Math.sin(game.time * 3) * .6;
  oval(x + 4, y + 4, 8 + Math.sin(game.time * 5), 7, '#ffffff33');
  box(x, y + 2, 8, 5.5, '#c3cbe0');
  oval(x + 4, y + 7.5, 4, 1, '#c3cbe0');
  oval(x + 4, y + 2, 4, 1.3, '#eef2ff');
  box(x, y + 3.4, 8, 3, '#4a6fe0');
  oval(x + 3.4, y + 4.9, 2, 1, '#fff');
  shape([[x + 5, y + 4.9], [x + 6.8, y + 3.8], [x + 6.8, y + 6]], '#fff');
}

function draw() {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(width * VIEW.h / VIEW.w);
  }
  const level = game.level;
  ctx.setTransform(width / VIEW.w, 0, 0, width / VIEW.w, 0, 0);
  box(0, 0, VIEW.w, VIEW.h, level.sky);
  for (let i = 0; i < 6; i++) oval(((i * 62 - camera * .3) % 360 + 360) % 360 - 60, 92, 46, 30 + (i % 3) * 8, level.hill);
  for (let i = 0; i < 5; i++) {
    const x = ((i * 53 - camera * .15) % 260 + 260) % 260 - 40, y = 12 + (i * 17) % 28;
    oval(x, y, 9, 3, '#ffffff66');
    oval(x + 4, y - 2, 6, 4, '#ffffff66');
  }
  // Water shows through the holes.
  box(0, 90, VIEW.w, 6, '#2f8fd8');
  for (let i = 0; i < 22; i++) oval(i * 7 - (camera % 7), 90 + Math.sin(game.time * 3 + i) * .5, 3, .7, '#9fe4ff');

  ctx.translate(-camera, 0);
  for (const s of game.solid) {
    box(s.x, s.y, s.w, s.h, level.soil);
    box(s.x, s.y, s.w, 2.5, level.top);
  }
  for (const s of game.shelves) {
    box(s.x, s.y, s.w, s.h, level.soil);
    box(s.x, s.y, s.w, 1.2, level.top);
  }
  for (const [c, r] of level.springs) {
    const x = c * TILE + 4, y = r * TILE + 4.5;
    oval(x, y, 4, 3.5, '#ff6bcb');
    for (const turn of [-1.5, 0, 1.5]) line(x - 3, y + turn - 1, x + 3, y + turn + .6, '#ffd3ee', .5);
  }
  const [fc, fr] = level.flag;
  const up = game.flagged;
  line(fc * TILE + 2, (fr + 1) * TILE, fc * TILE + 2, (fr - 1) * TILE, '#fff', 1);
  shape([[fc * TILE + 2, (fr - 1) * TILE], [fc * TILE + 11, (fr - 1) * TILE + 3], [fc * TILE + 2, (fr - 1) * TILE + 6]],
    up ? '#ffd93d' : '#b8b0d8');
  oval(fc * TILE + 5, (fr - 1) * TILE + 3, 1.2, 1, '#2b1a55');
  for (const f of game.fish) {
    if (f.got) continue;
    const y = f.y + Math.sin(game.time * 3 + f.x) * .8;
    oval(f.x - .8, y, 3, 2, '#ffd93d');
    shape([[f.x + 1.6, y], [f.x + 4, y - 2], [f.x + 4, y + 2]], '#ffb000');
    oval(f.x - 2, y - .4, .5, .6, '#2b1a3d');
  }
  for (const [c, r] of level.cukes) drawCucumber(c * TILE, r * TILE, false);
  for (const w of game.walkers) drawCucumber(w.x, w.y - 1, true, w.flat);
  drawTuna(level.tuna);
  drawCat(game.cat);
}

// ---- controls ----
const KEYS = { arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', ' ': 'jump', arrowup: 'jump', w: 'jump' };
const typed = new Set();          // keyboard keys held down
const fingers = new Map();        // pointer id -> which on-screen button it is holding
const tapped = new Set();         // presses not yet seen by the game, so quick taps aren't lost

const pressed = () => {
  const names = new Set(tapped);
  typed.forEach(key => names.add(KEYS[key]));
  fingers.forEach(name => names.add(name));
  return { left: names.has('left'), right: names.has('right'), jump: names.has('jump') };
};
function showPad() {
  const down = pressed();
  document.querySelectorAll('.pad').forEach(b => b.classList.toggle('down', down[b.dataset.key]));
}

document.addEventListener('keydown', e => {
  const key = e.key.toLowerCase();
  if (!KEYS[key] || e.metaKey || e.ctrlKey || e.altKey) return;
  // Space still works normally on the other buttons.
  if (key === ' ' && e.target.tagName === 'BUTTON' && !e.target.classList.contains('pad')) return;
  e.preventDefault();
  typed.add(key);
  if (!e.repeat) tapped.add(KEYS[key]);
});
document.addEventListener('keyup', e => typed.delete(e.key.toLowerCase()));

document.querySelectorAll('.pad').forEach(b => {
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch {}
    fingers.set(e.pointerId, b.dataset.key);
    tapped.add(b.dataset.key);
    showPad();
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    b.addEventListener(type, e => { fingers.delete(e.pointerId); showPad(); });
  }
  b.addEventListener('contextmenu', e => e.preventDefault());
});
window.addEventListener('blur', () => { typed.clear(); fingers.clear(); tapped.clear(); showPad(); });

$('next').addEventListener('click', e => {
  e.target.blur();
  if (game.phase === 'won') start((game.number + 1) % LEVELS.length);
  else start(game.number);
});
$('yes').addEventListener('click', e => {
  e.target.blur();
  start((game.number + 1) % LEVELS.length);
});
$('no').addEventListener('click', e => {
  e.target.blur();
  $('banner').hidden = true;
  say('OK! Pick a level or a cat whenever you like.');
  $('next').hidden = false;
  $('next').textContent = game.number === LEVELS.length - 1 ? 'Play from the start' : 'Next level ➜';
});
$('cats').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]');
  if (!b) return;
  const isNew = !save.owned.includes(b.dataset.cat);
  if (!chooseCat(save, b.dataset.cat)) return;
  persist();
  if (isNew) confetti();
  showCats();
});
$('restart').addEventListener('click', e => { e.target.blur(); start(game.number); });
$('levels').addEventListener('click', e => {
  const b = e.target.closest('[data-level]');
  if (b && !b.disabled) start(Number(b.dataset.level));
});

// The game moves in equal small steps, however fast the screen redraws.
const STEP = 1 / 60;
function frame(time) {
  spare += Math.min((time - (last === null ? time : last)) / 1000, .1);
  last = time;
  while (spare >= STEP) {
    react(update(game, STEP, pressed()));
    tapped.clear();
    spare -= STEP;
  }
  const want = Math.max(0, Math.min(game.level.width * TILE - VIEW.w, game.cat.x - VIEW.w * .4));
  camera += (want - camera) * .15;
  draw();
  requestAnimationFrame(frame);
}

start(Math.min(save.unlocked, LEVELS.length - 1));
requestAnimationFrame(frame);
