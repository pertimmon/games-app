const $ = id => document.getElementById(id);
const canvas = $('board');
const ctx = canvas.getContext('2d');
const BEST_KEY = 'clawflip.best';
const VIEW = { w: 130, h: 100 };
let game, pieces = [], camera = 0, last = null, splashed = false;
let best = 0;
try { best = Number(localStorage.getItem(BEST_KEY)) || 0; } catch {}

const PURSE_KEY = 'clawflip.purse';
let purse = { fruit: 0, owned: ['ginger'], using: 'ginger' };
try {
  const saved = JSON.parse(localStorage.getItem(PURSE_KEY));
  if (saved && saved.owned) purse = saved;
} catch {}
const keepPurse = () => { try { localStorage.setItem(PURSE_KEY, JSON.stringify(purse)); } catch {} };
const skin = () => CLAWS.find(c => c.id === purse.using) || CLAWS[0];
Shop.init({ key: 'clawflip', icon: '🍓', title: 'Claw gear', wallet: { get: () => purse.fruit, set: n => { purse.fruit = n; keepPurse(); } }, upgrades: [
  { id: 'heart', icon: '💖', name: 'Extra heart', about: 'Start with another heart', prices: [30, 90, 200] },
  { id: 'flip', icon: '🌀', name: 'Extra flip', about: 'One more flip before the claw must land', prices: [50, 150] },
  { id: 'treat', icon: '🍯', name: 'Sweet tooth', about: 'Every treat you slice is worth more', prices: [40, 120] },
] });
const gear = () => ({ hearts: Shop.level('heart'), flips: Shop.level('flip') });

const say = text => { $('message').textContent = text; };

function start(level, score = 0) {
  game = newGame(level, undefined, gear());
  game.score = 0;
  game.carried = score;
  pieces = [];
  camera = game.claw.x - 40;
  $('again').hidden = true;
  say(`${themeOf(level).name}! Tap the board or press Space to flip.`);
  hud();
}

function hud() {
  $('level').textContent = `Level ${game.level}: ${themeOf(game.level).name}`;
  $('flips').textContent = `Flips ${'●'.repeat(game.flips)}${'○'.repeat(game.maxFlips - game.flips)}`;
  $('score').textContent = `🍓 ${game.carried + game.score}`;
  $('hearts').textContent = '💖'.repeat(game.hearts) + '🖤'.repeat(game.maxHearts - game.hearts);
  $('best').textContent = `Best: ${best}`;
  $('purse').textContent = `You have 🍓 ${purse.fruit} to spend`;
  $('claws').innerHTML = CLAWS.map(c => {
    const owned = purse.owned.includes(c.id);
    const using = purse.using === c.id;
    return `<button data-claw="${c.id}" ${using || (!owned && purse.fruit < c.price) ? 'disabled' : ''} class="${using ? 'using' : ''}">
      <i style="background:${c.fur};border-color:${c.blade}"></i>${c.name}
      <small>${using ? 'In use' : owned ? 'Use' : `🍓 ${c.price}`}</small></button>`;
  }).join('');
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
      sound('slice');
      for (const side of [-1, 1]) {
        pieces.push({ x: e.fruit.x, y: e.fruit.y, vx: side * 14 + 10, vy: -25, side, turn: 0, kind: e.fruit.kind });
      }
      burst(e.fruit, worth(e.fruit.kind) > 1 ? 14 : 4);
      purse.fruit += Math.round(worth(e.fruit.kind) * (1 + .5 * Shop.level('treat')));
      keepPurse();
    } else if (e === 'splash') {
      splashed = true;
      sound('splash');
    } else if (e === 'ouch') {
      sound(game.phase === 'over' ? 'lose' : 'hurt');
      const oops = splashed ? 'Splash! Cats hate water!' : 'Oops!';
      splashed = false;
      say(game.phase === 'over' ? `${oops} Out of hearts, have another go.` : `${oops} Back to your last landing.`);
      if (game.phase === 'over') finishUp();
    } else if (e === 'finish') {
      say(`Purr-fect! ×${game.multiplier} bonus!`);
      confetti();
      finishUp();
    } else if (e === 'stick') { sound('thud'); say(''); }
    else if (e === 'bounce') sound('bounce');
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
  const look = skin();
  ctx.fillStyle = look.blade;
  ctx.strokeStyle = '#7b7fb5';
  ctx.lineWidth = .5;
  ctx.beginPath();
  ctx.moveTo(-1, -3);
  ctx.quadraticCurveTo(7, -5, HALF + 1, 0);
  ctx.quadraticCurveTo(5, -.5, -1, 2.5);
  ctx.fill(); ctx.stroke();
  oval(-5, 0, 5, 4.2, look.fur);
  for (const [x, y] of [[-1.2, -2.6], [-.3, 0], [-1.2, 2.6]]) oval(x, y, 1.4, 1.3, look.toe);
  oval(-5.8, 0, 1.8, 1.6, '#ff9ccf');
  ctx.restore();
}

// `side` draws just the left (-1) or right (1) half of a treat.
function drawTreat(x, y, kind, turn = 0, side = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  if (side) {
    ctx.beginPath();
    ctx.rect(side < 0 ? -8 : .4, -8, 7.6, 16);
    ctx.clip();
  }
  ctx.drawImage(TREAT_ART[kind], -6.5, -6.5, 13, 13);
  ctx.restore();
}

function draw() {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(width * VIEW.h / VIEW.w);
  }
  ctx.setTransform(width / VIEW.w, 0, 0, width / VIEW.w, 0, 0);
  const theme = themeOf(game.level);
  ctx.fillStyle = theme.sky;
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
  // Water at the bottom; the wood is drawn over it, so it only shows in the gaps.
  const ripple = performance.now() / 300;
  ctx.fillStyle = '#2f8fd8';
  ctx.fillRect(camera, WATER, VIEW.w, VIEW.h - WATER);
  for (let i = -1; i < 22; i++) {
    const x = Math.floor(camera / 7) * 7 + i * 7;
    oval(x, WATER + Math.sin(ripple + x) * .6, 3, .8, '#9fe4ff');
  }
  for (const p of game.platforms) {
    ctx.fillStyle = theme.wood;
    ctx.fillRect(p.x1, p.y, p.x2 - p.x1, p.bob ? 8 : VIEW.h - p.y);
    ctx.fillStyle = theme.top;
    ctx.fillRect(p.x1, p.y, p.x2 - p.x1, 3);
  }
  for (const k of game.cucumbers) {
    oval(k.x, k.y, 3, 4.5, '#4fb862');
    for (const side of [-1, 1]) { oval(k.x + side * 1.1, k.y - 1, .9, 1, '#fff'); oval(k.x + side, k.y - .9, .45, .55, '#1a1030'); }
    // Angry eyebrows, so they don't look like something tasty.
    ctx.strokeStyle = '#1a1030';
    ctx.lineWidth = .6;
    ctx.beginPath();
    for (const side of [-1, 1]) { ctx.moveTo(k.x + side * 2.3, k.y - 3); ctx.lineTo(k.x + side * .3, k.y - 1.9); }
    ctx.stroke();
  }
  for (const f of game.fruit) {
    if (!f.cut) drawTreat(f.x, f.y, f.kind);
  }
  for (const p of pieces) drawTreat(p.x, p.y, p.kind, p.turn, p.side);
  drawClaw(game.claw);
}

function frame(time) {
  const dt = Math.min((time - (last === null ? time : last)) / 1000, .033);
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
  const flips = game.flips;
  flip(game);
  say('');
  if (game.flips < flips) sound('whoosh');
  hud();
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
$('claws').addEventListener('click', e => {
  const b = e.target.closest('[data-claw]');
  if (!b) return;
  b.blur();
  const isNew = !purse.owned.includes(b.dataset.claw);
  if (!chooseClaw(purse, b.dataset.claw)) return;
  keepPurse();
  if (isNew) confetti();
  hud();
});

start(1);
requestAnimationFrame(frame);
