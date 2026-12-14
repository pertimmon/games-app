const $ = id => document.getElementById(id);
const canvas = $('board');
const ctx = canvas.getContext('2d');
const BEST_KEY = 'clawflip.best';
const VIEW = { w: 130, h: 100 };
const FRUIT = [
  { skin: '#e8356f', flesh: '#ff8fab' },   // strawberry
  { skin: '#ff9f1a', flesh: '#ffd27a' },   // orange
  { skin: '#3f9b52', flesh: '#ff5a6e' },   // melon
  { skin: '#8a5cd6', flesh: '#d9b8ff' },   // grape
];

let game, pieces = [], camera = 0, last = null;
let best = 0;
try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch {}

const say = text => { $('message').textContent = text; };

function start(level, score = 0) {
  game = newGame(level);
  game.score = 0;
  game.carried = score;
  pieces = [];
  camera = game.claw.x - 40;
  $('again').hidden = true;
  say('Tap the board or press Space to flip!');
  hud();
}

function hud() {
  $('level').textContent = `Level ${game.level}`;
  $('score').textContent = `🍓 ${game.carried + game.score}`;
  $('hearts').textContent = '💖'.repeat(game.hearts) + '🤍'.repeat(HEARTS - game.hearts);
  $('best').textContent = `Best: ${best}`;
}

function finishUp() {
  const total = game.carried + game.score;
  if (total > best) {
    best = total;
    try { localStorage.setItem(BEST_KEY, best); } catch {}
  }
  $('again').hidden = false;
  $('again').textContent = game.phase === 'won' ? 'Next level ➜' : '↻ Try again';
  hud();
}

function react(events) {
  for (const e of events) {
    if (e.fruit) {
      for (const side of [-1, 1]) {
        pieces.push({ x: e.fruit.x, y: e.fruit.y, vx: side * 14 + 10, vy: -25, side, turn: 0, kind: e.fruit.kind });
      }
      burst(e.fruit, 4);
    } else if (e === 'ouch') {
      say(game.phase === 'over' ? 'Out of hearts! Have another go.' : 'Oops! Back to your last landing.');
      if (game.phase === 'over') finishUp();
    } else if (e === 'finish') {
      say(`Purr-fect! ×${game.multiplier} bonus!`);
      confetti();
      finishUp();
    } else if (e === 'stick') say('');
  }
  if (events.length) hud();
}

function burst(at, count) {
  const box = canvas.getBoundingClientRect(), unit = box.width / VIEW.w;
  sparkle({ getBoundingClientRect: () => ({ left: box.left + (at.x - camera) * unit,
    top: box.top + at.y * unit, width: 0, height: 0 }) }, count, 28);
}

function oval(x, y, rx, ry, colour, from = 0, to = Math.PI * 2) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, from, to);
  ctx.fill();
}

// Drawn pointing right, then turned to the claw's angle.
function drawClaw(c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(c.a);
  ctx.fillStyle = '#f4f6ff';
  ctx.strokeStyle = '#7b7fb5';
  ctx.lineWidth = .5;
  ctx.beginPath();
  ctx.moveTo(-1, -3);
  ctx.quadraticCurveTo(7, -5, HALF + 1, 0);
  ctx.quadraticCurveTo(5, -.5, -1, 2.5);
  ctx.fill(); ctx.stroke();
  oval(-5, 0, 5, 4.2, '#f7a440');
  for (const [x, y] of [[-1.2, -2.6], [-.3, 0], [-1.2, 2.6]]) oval(x, y, 1.4, 1.3, '#ffbe66');
  oval(-5.8, 0, 1.8, 1.6, '#ff9ccf');
  ctx.restore();
}

function draw() {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(width * VIEW.h / VIEW.w);
  }
  ctx.setTransform(width / VIEW.w, 0, 0, width / VIEW.w, 0, 0);
  ctx.fillStyle = '#2d2166';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  for (let i = 0; i < 30; i++) oval(((i * 47 - camera * .2) % 140 + 140) % 140, (i * 31) % 70, .35, .35, '#ffffff99');
  ctx.translate(-camera, 0);

  // Finish board: three bonus stripes.
  [['#ffd93d', 0, 35, '×5'], ['#ff6bcb', 35, 58, '×3'], ['#5ce1ff', 58, 82, '×2']].forEach(([colour, top, bottom, label]) => {
    ctx.fillStyle = colour;
    ctx.fillRect(game.finish, top, 14, bottom - top);
    ctx.fillStyle = '#2b1a55';
    ctx.font = 'bold 7px sans-serif';
    ctx.fillText(label, game.finish + 3, (top + bottom) / 2 + 2);
  });
  for (const p of game.platforms) {
    ctx.fillStyle = '#a86f42';
    ctx.fillRect(p.x1, p.y, p.x2 - p.x1, VIEW.h - p.y);
    ctx.fillStyle = '#d99a62';
    ctx.fillRect(p.x1, p.y, p.x2 - p.x1, 3);
  }
  for (const k of game.cucumbers) {
    oval(k.x, k.y, 3, 4.5, '#4fb862');
    for (const side of [-1, 1]) { oval(k.x + side * 1.1, k.y - 1, .9, 1, '#fff'); oval(k.x + side, k.y - .9, .45, .55, '#1a1030'); }
  }
  for (const f of game.fruit) {
    if (f.cut) continue;
    oval(f.x, f.y, 5, 5, FRUIT[f.kind].skin);
    oval(f.x - 1.5, f.y - 1.8, 1.4, 1, '#ffffffaa');
    oval(f.x + 1, f.y - 5, 2, 1, '#4ca85a');
  }
  for (const p of pieces) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.turn);
    const half = p.side < 0 ? [Math.PI / 2, Math.PI * 1.5] : [-Math.PI / 2, Math.PI / 2];
    oval(0, 0, 5, 5, FRUIT[p.kind].skin, ...half);
    oval(0, 0, 3.8, 3.8, FRUIT[p.kind].flesh, ...half);
    ctx.restore();
  }
  drawClaw(game.claw);
}

function frame(time) {
  const dt = Math.min((time - (last ?? time)) / 1000, .033);
  last = time;
  react(update(game, dt));
  for (const p of pieces) { p.vy += GRAVITY * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.turn += p.side * 5 * dt; }
  pieces = pieces.filter(p => p.y < 120);
  camera += (game.claw.x - 45 - camera) * Math.min(1, dt * 5);
  draw();
  requestAnimationFrame(frame);
}

function go() {
  if (game.phase !== 'play') return;
  flip(game);
  say('');
}
canvas.addEventListener('pointerdown', e => { e.preventDefault(); go(); });
document.addEventListener('keydown', e => {
  if (e.key !== ' ' || e.repeat || e.target.tagName === 'BUTTON') return;
  e.preventDefault();
  go();
});
$('again').addEventListener('click', e => {
  e.target.blur();
  if (game.phase === 'won') start(game.level + 1, game.carried + game.score);
  else start(game.level);
});
$('restart').addEventListener('click', e => { e.target.blur(); start(1); });

start(1);
requestAnimationFrame(frame);
