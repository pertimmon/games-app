const $ = id => document.getElementById(id);
const canvas = $('jar');
const ctx = canvas.getContext('2d');
const VIEW = { w: WIDTH, h: 142 };
const TINTS = ['#ff6b9d', '#ffd93d', '#6fe0a0', '#5ac8ff', '#b98cff', '#ff9f4a'];
const SAVE_KEY = 'pearlpop.level';

Shop.init({ key: 'pearlpop', icon: '⚫', title: 'Pearl shop', upgrades: [
  { id: 'patient', icon: '⏳', name: 'Patient jar', about: 'More misses before a new row arrives', prices: [40, 110, 240] },
  { id: 'calm', icon: '🎨', name: 'Fewer colours', about: 'One less colour of pearl to pop', prices: [60, 160] },
  { id: 'purse', icon: '👛', name: 'Coin purse', about: 'Earn more coins for every level', prices: [35, 100] },
] });
let game, angle = -Math.PI / 2, flight = null, falling = [], aiming = false, last = null;
let reached = 1;
try { reached = Number(localStorage.getItem(SAVE_KEY)) || 1; } catch {}

const say = text => { $('message').textContent = text; };

function start(level) {
  game = newGame(level, Math.random, { patient: Shop.level('patient'), calm: Shop.level('calm') });
  flight = null;
  falling = [];
  $('next').hidden = true;
  say(`Level ${level}. Pop all the pearls!`);
  hud();
}

function hud() {
  const left = patience(game.level) + game.patient - game.misses;
  $('level').textContent = `Level ${game.level}`;
  $('points').textContent = `⭐ ${game.score}`;
  $('drop').textContent = `New row in ${left}`;
}

function shoot() {
  if (flight || game.phase !== 'play') return;
  const aim = trace(game, angle);
  flight = { aim, kind: game.current, step: 0 };
  sound('whoosh');
}

function burst(p, count) {
  const box = canvas.getBoundingClientRect(), unit = box.width / VIEW.w;
  sparkle({ getBoundingClientRect: () => ({ left: box.left + p.x * unit, top: box.top + p.y * unit, width: 0, height: 0 }) },
    count, 30);
}

function arrive() {
  const { row, col } = flight.aim;
  flight = null;
  const result = land(game, row, col);
  sound(result.dropped.length ? 'splash' : result.popped.length ? 'pop' : 'thud');
  if (result.popped.length) setTimeout(() => sound('chime'), 90);
  result.popped.forEach((p, i) => { if (i < 6) burst(p, 3); });
  for (const p of result.popped) falling.push(Object.assign(p, { vx: (Math.random() - .5) * 40, vy: -30, pop: true }));
  for (const p of result.dropped) falling.push(Object.assign(p, { vx: (Math.random() - .5) * 14, vy: 0 }));
  if (result.dropped.length) say(`Splish! ${result.dropped.length} fell down too!`);
  else if (result.popped.length) say(result.popped.length > 4 ? 'Meow-velous!' : 'Pop!');
  else say(result.pushed ? 'A new row of pearls arrived!' : '');
  if (game.phase === 'won') {
    confetti();
    const prize = Shop.earn((8 + game.level * 3 + game.score / 50) * (1 + .5 * Shop.level('purse')));
    say(`You emptied the jar! Purr-fect! +${prize} ⚫`);
    reached = Math.max(reached, game.level + 1);
    try { localStorage.setItem(SAVE_KEY, reached); } catch {}
    $('next').hidden = false;
    $('next').textContent = 'Next level ➜';
  } else if (game.phase === 'over') {
    sound('lose');
    say('The pearls reached the bottom. Have another go!');
    $('next').hidden = false;
    $('next').textContent = '↻ Try again';
  }
  hud();
}

// ---- cartoon drawing ----
function disc(x, y, rx, ry, colour, edge) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
  if (edge) { ctx.strokeStyle = '#2b1a3d'; ctx.lineWidth = edge; ctx.stroke(); }
}

// Each colour has its own expression, so they can be told apart without colour too.
function pearl(x, y, kind, size = R) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / R, size / R);
  disc(0, 0, 4.6, 4.6, TINTS[kind], .7);
  disc(-1.8, -2.2, 1.3, .8, '#ffffffbb');
  ctx.strokeStyle = '#2b1a3d';
  ctx.lineWidth = .55;
  ctx.lineCap = 'round';
  const arc = (cx, cy, r, from, to) => { ctx.beginPath(); ctx.arc(cx, cy, r, from, to); ctx.stroke(); };
  for (const side of [-1.6, 1.6]) {
    if (kind === 1) arc(side, 0, .8, Math.PI, 0);                       // happy closed eyes
    else if (kind === 4) arc(side, -.4, .8, 0, Math.PI);                // sleepy
    else {
      disc(side, 0, .75, kind === 3 ? 1.1 : .85, '#2b1a3d');
      disc(side + .25, -.3, .28, .28, '#fff');
    }
  }
  if (kind === 2) disc(0, 1.9, .7, .8, '#2b1a3d');                      // surprised
  else if (kind === 5) { arc(-.6, 1.4, .6, 0, Math.PI); arc(.6, 1.4, .6, 0, Math.PI); }  // cat mouth
  else arc(0, 1.1, 1, .25, Math.PI - .25);
  disc(-3, 1.3, .8, .5, '#ff3f7f66');
  disc(3, 1.3, .8, .5, '#ff3f7f66');
  ctx.restore();
}

function launcher() {
  const { x, y } = SHOOTER;
  const ink = '#2b1a3d';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(x + side * 3, y + 3); ctx.lineTo(x + side * 10, y - 1); ctx.lineTo(x + side * 10, y + 9);
    ctx.fillStyle = '#ffb85c'; ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = .8; ctx.stroke();
  }
  disc(x, y + 9.5, 10.5, 8, '#ffb85c', .8);
  for (const side of [-4, 4]) {
    disc(x + side, y + 8, 1.5, 2, ink);
    disc(x + side + .5, y + 7.3, .5, .5, '#fff');
    disc(x + side * 1.7, y + 11, 1.8, 1.1, '#ff6b9d99');
  }
  disc(x, y + 10.5, 1, .7, '#ff6b9d');
  // paws holding the pearl
  for (const side of [-1, 1]) disc(x + side * 6.5, y + 2, 2.6, 2.3, '#ffd9a0', .7);
}

function draw() {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(width * VIEW.h / VIEW.w);
  }
  ctx.setTransform(width / VIEW.w, 0, 0, width / VIEW.w, 0, 0);
  ctx.fillStyle = '#3a2a78';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const line = R + LINE_ROW * ROW - R;
  ctx.strokeStyle = '#ff6b9d';
  ctx.lineWidth = .6;
  ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(0, line); ctx.lineTo(VIEW.w, line); ctx.stroke();
  ctx.setLineDash([]);
  for (const [row, col, kind] of cells(game)) {
    const p = spot(game, row, col);
    pearl(p.x, p.y, kind);
  }
  // Dots showing where the pearl will fly.
  if (!flight && game.phase === 'play') {
    const way = trace(game, angle).way;
    for (let i = 14; i < way.length; i += 6) disc(way[i].x, way[i].y, .8, .8, '#ffffffaa');
  }
  for (const p of falling) pearl(p.x, p.y, p.kind, p.pop ? R * .8 : R);
  launcher();
  if (flight) {
    const p = flight.aim.way[Math.min(flight.step, flight.aim.way.length - 1)];
    pearl(p.x, p.y, flight.kind);
  } else if (game.phase === 'play') pearl(SHOOTER.x, SHOOTER.y, game.current);
  if (game.phase === 'play') pearl(SHOOTER.x + 24, SHOOTER.y + 6, game.next, R * .75);
  ctx.fillStyle = '#d8ccff';
  ctx.font = '4px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('next', SHOOTER.x + 24, SHOOTER.y + 13.5);
}

function frame(time) {
  const dt = Math.min((time - (last === null ? time : last)) / 1000, .05);
  last = time;
  if (flight) {
    flight.step += Math.max(1, Math.round(dt * 220));
    if (flight.step >= flight.aim.way.length) arrive();
  }
  for (const p of falling) { p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  falling = falling.filter(p => p.y < VIEW.h + R);
  draw();
  requestAnimationFrame(frame);
}

// ---- aiming ----
const clampAngle = a => Math.max(-Math.PI + .17, Math.min(-.17, a));
function aimAt(e) {
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * VIEW.w, y = (e.clientY - r.top) / r.height * VIEW.h;
  angle = clampAngle(Math.atan2(Math.min(y, SHOOTER.y - 2) - SHOOTER.y, x - SHOOTER.x));
}
canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  try { canvas.setPointerCapture(e.pointerId); } catch {}
  aiming = true;
  aimAt(e);
});
canvas.addEventListener('pointermove', e => { if (aiming || e.pointerType === 'mouse') aimAt(e); });
canvas.addEventListener('pointerup', e => { if (aiming) { aimAt(e); shoot(); } aiming = false; });
canvas.addEventListener('pointercancel', () => { aiming = false; });

document.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') angle = clampAngle(angle - .04);
  else if (e.key === 'ArrowRight') angle = clampAngle(angle + .04);
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { if (!e.repeat) shoot(); }
  else return;
  e.preventDefault();
});
$('swap').addEventListener('click', e => { e.target.blur(); if (!flight && game.phase === 'play') swap(game); });
$('restart').addEventListener('click', e => { e.target.blur(); start(game.level); });
$('next').addEventListener('click', e => {
  e.target.blur();
  start(game.phase === 'won' ? game.level + 1 : game.level);
});

start(reached);
requestAnimationFrame(frame);
