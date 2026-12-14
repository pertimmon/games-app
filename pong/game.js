const $ = id => document.getElementById(id);
const canvas = $('court');
const ctx = canvas.getContext('2d');
const PLAYERS = [{ face: '😺', colour: '#f7a440' }, { face: '😸', colour: '#8fd6ff' }];
const NAMES_KEY = 'yarnrally.names';
try {
  (JSON.parse(localStorage.getItem(NAMES_KEY)) || []).forEach((name, i) => { $(`name${i}`).value = name; });
} catch {}
const nameOf = side => $(`name${side}`).value.trim() || ['Ginger', 'Snowy'][side];

const PACE_KEY = 'yarnrally.pace';
try { $('pace').value = localStorage.getItem(PACE_KEY) || 1; } catch {}
let pace = 1;
function setPace() {
  pace = Number($('pace').value);
  const word = pace < 1 ? 'Sleepy' : pace < 1.4 ? 'Normal' : pace < 2 ? 'Fast' : pace < 2.6 ? 'Super fast' : 'Zoomies!';
  $('pace-label').textContent = word;
  try { localStorage.setItem(PACE_KEY, pace); } catch {}
}

const KEYS = { w: [0, -1], s: [0, 1], arrowup: [1, -1], arrowdown: [1, 1] };

// Who gets the opening serve. It swaps every match, so both get a fair turn.
const OPENER_KEY = 'yarnrally.opener';
let opener = Math.random() < .5 ? 0 : 1;
try { opener = Number(localStorage.getItem(OPENER_KEY) ?? opener); } catch {}

let match, running, wait, last = null, spin = 0;
const held = new Set();
const fingers = new Map();      // pointer id -> { side, y }

function reset() {
  match = newMatch(Math.random, opener);
  running = false;
  wait = 0;
  $('play').textContent = 'Play';
  $('banner').hidden = true;
  $('message').textContent = 'Press Play or Space when you are both ready!';
  score();
}

function score() {
  PLAYERS.forEach((p, i) => { $(`score${i}`).textContent = `${p.face} ${nameOf(i)}: ${match.score[i]}`; });
}

function setRunning(on) {
  if (match.winner !== null) reset();
  running = on;
  // The turn only passes on once a match has really been started.
  if (on && !match.started) {
    match.started = true;
    try { localStorage.setItem(OPENER_KEY, 1 - opener); } catch {}
    opener = 1 - opener;
  }
  $('play').textContent = on ? 'Pause' : 'Play';
  $('message').textContent = on ? '' : 'Paused.';
}

// Keys win over touch; a finger pulls its paddle towards itself.
function moveFor(side) {
  let move = 0;
  for (const key of held) if (KEYS[key][0] === side) move += KEYS[key][1];
  if (move) return Math.sign(move);
  for (const f of fingers.values()) {
    if (f.side === side && Math.abs(f.y - match.paddles[side]) > 1.5) return Math.sign(f.y - match.paddles[side]);
  }
  return 0;
}

function circle(x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Each paddle is a long furry arm ending in a paw, with a cat face behind it.
function drawPaddle(side) {
  const x = side ? COURT.w - PADDLE.inset : PADDLE.inset;
  const y = match.paddles[side];
  const dir = side ? -1 : 1;
  ctx.fillStyle = PLAYERS[side].colour;
  ctx.beginPath();
  ctx.roundRect(x - 2.6 * (side ? 0 : 1), y - PADDLE.h / 2, 2.6, PADDLE.h, 1.3);
  ctx.fill();
  for (const toe of [-.3, 0, .3]) circle(x - dir * .7, y + toe * PADDLE.h, 1, '#ffd0e4');
  ctx.font = '4px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(PLAYERS[side].face, x - dir * 4.2, y);
}

function drawYarn() {
  const { x, y } = match.ball;
  circle(x, y, BALL.r, '#ff6bcb');
  ctx.strokeStyle = '#ffd3ee';
  ctx.lineWidth = .35;
  for (const turn of [0, 1.1, 2.2]) {
    ctx.beginPath();
    ctx.ellipse(x, y, BALL.r * .9, BALL.r * .4, spin + turn, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function draw() {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(width * COURT.h / COURT.w);
  }
  ctx.setTransform(width / COURT.w, 0, 0, width / COURT.w, 0, 0);
  ctx.fillStyle = '#2d2166';
  ctx.fillRect(0, 0, COURT.w, COURT.h);
  ctx.strokeStyle = '#5a48a8';
  ctx.lineWidth = .7;
  ctx.setLineDash([2.5, 2.5]);
  ctx.beginPath(); ctx.moveTo(COURT.w / 2, 0); ctx.lineTo(COURT.w / 2, COURT.h); ctx.stroke();
  ctx.setLineDash([]);
  drawPaddle(0);
  drawPaddle(1);
  drawYarn();
}

function frame(time) {
  const dt = Math.min((time - (last ?? time)) / 1000, .05);
  last = time;
  if (running) {
    // A short breather after each point: paddles can move, the yarn waits.
    if (wait > 0) {
      wait -= dt;
      match.paddles = match.paddles.map((y, i) => clampPaddle(y + moveFor(i) * paddleSpeed(pace) * dt));
    } else {
      const event = update(match, dt, [moveFor(0), moveFor(1)], Math.random, pace);
      spin += dt * 6 * pace;
      if (event === 'point') {
        score();
        wait = 1.2;
        sparkle(canvas, 20, 120);
        if (match.winner !== null) {
          running = false;
          confetti();
          $('play').textContent = 'Play again';
          $('winner').textContent = `Congratulations, you won, ${nameOf(match.winner)}!`;
          $('banner').hidden = false;
          $('message').textContent = 'Good game, both of you!';
        }
      }
    }
  }
  draw();
  requestAnimationFrame(frame);
}

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.target.tagName === 'INPUT') return;
  const key = e.key.toLowerCase();
  if (KEYS[key]) { e.preventDefault(); held.add(key); }
  else if (key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); setRunning(!running); }
});
document.addEventListener('keyup', e => held.delete(e.key.toLowerCase()));

function finger(e) {
  const r = canvas.getBoundingClientRect();
  const side = fingers.get(e.pointerId)?.side ?? (e.clientX < r.left + r.width / 2 ? 0 : 1);
  fingers.set(e.pointerId, { side, y: (e.clientY - r.top) / r.height * COURT.h });
}
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); finger(e); });
canvas.addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) finger(e); });
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => fingers.delete(e.pointerId));

$('play').addEventListener('click', e => { setRunning(!running); e.target.blur(); });
$('pace').addEventListener('input', setPace);
$('pace').addEventListener('change', e => e.target.blur());
$('again').addEventListener('click', () => { reset(); setRunning(true); });
$('names').addEventListener('input', () => {
  score();
  try { localStorage.setItem(NAMES_KEY, JSON.stringify([$('name0').value, $('name1').value])); } catch {}
});
$('names').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('restart').addEventListener('click', e => { reset(); e.target.blur(); });
window.addEventListener('blur', () => { held.clear(); if (running) setRunning(false); });

setPace();
reset();
requestAnimationFrame(frame);
