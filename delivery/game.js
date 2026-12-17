const $ = id => document.getElementById(id);
const canvas = $('road');
const ctx = canvas.getContext('2d');
const SAVE_KEY = 'bobadelivery.save';
const PAINTS = [['#ff6bcb', 0], ['#5ac8ff', 30], ['#6fe0a0', 60], ['#ffd93d', 100], ['#b98cff', 150]];

let save = { trip: 1, coins: 0, owned: [0], paint: 0 };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY))); } catch {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };
Shop.init({ key: 'delivery', icon: '💰', title: 'Scooter shop', wallet: { get: () => save.coins, set: n => { save.coins = n; persist(); hud(); paints(); } }, upgrades: [
  { id: 'lid', icon: '🥤', name: 'Snug lid', about: 'Spill less boba from every bump', prices: [40, 100, 220] },
  { id: 'bumpers', icon: '🛞', name: 'Soft tyres', about: 'Speed bumps spill nothing at higher speeds', prices: [35, 90, 200] },
  { id: 'grip', icon: '🛑', name: 'Strong brakes', about: 'Stop much faster', prices: [30, 80] },
] });
const gear = () => ({ lid: .15 * Shop.level('lid'), bumpers: 7 * Shop.level('bumpers'), grip: 60 * Shop.level('grip') });
Shop.onChange = () => { if (ride) Object.assign(ride, { lid: gear().lid, safe: SAFE + gear().bumpers, grip: gear().grip }); };
let ride, last = null, clock = 0;
const typed = new Set(), fingers = new Map();
const say = text => { $('message').textContent = text; };

function start() {
  ride = newRide(save.trip, gear());
  $('next').hidden = true;
  say(`${ride.friend} ordered boba! Press Go.`);
  hud();
  paints();
}
function hud() {
  $('trip').textContent = `Delivery ${ride.number}`;
  $('boba').textContent = `🥤 ${Math.ceil(ride.boba)}% full`;
  $('coins').textContent = `💰 ${save.coins}`;
}
function paints() {
  $('paints').innerHTML = PAINTS.map(([colour, price], i) => {
    const owned = save.owned.includes(i);
    return `<button data-paint="${i}" ${!owned && save.coins < price ? 'disabled' : ''} aria-pressed="${save.paint === i}">
      <span style="display:inline-block;width:20px;height:20px;border-radius:50%;background:${colour};border:2px solid #fff"></span>
      ${owned ? '' : `💰 ${price}`}</button>`;
  }).join('');
}

function react(events) {
  const words = { bump: 'Bump! Slow down.', puddle: 'Splash!', cucumber: 'Eek, a cucumber!', slosh: 'Gently on the brake!', thud: 'Thud!' };
  for (const e of events) {
    if (words[e]) say(words[e]);
    sound({ bump: 'thud', puddle: 'splash', cucumber: 'hurt', slosh: 'pour', thud: 'thud' }[e]);
    if (e !== 'arrive') continue;
    const stars = starsFor(ride.boba);
    const earned = Math.round(ride.boba / 10) + stars * 5;
    save.coins += earned;
    save.trip = ride.number + 1;
    persist();
    confetti();
    say(`${'⭐'.repeat(stars)} ${ride.friend} says thank you! +${earned} coins`);
    $('next').hidden = false;
    $('next').textContent = 'Next delivery ➜';
    paints();
  }
  if (ride.phase === 'spilled' && events.length) {
    sound('lose');
    say('Oh no, it all spilled! Try again.');
    $('next').hidden = false;
    $('next').textContent = '↻ Try again';
  }
}

// ---- cartoon drawing ----
function disc(x, y, rx, ry, colour, edge) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
  if (edge) { ctx.strokeStyle = '#1a1030'; ctx.lineWidth = edge; ctx.stroke(); }
}
function shape(points, colour, edge = .8) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  if (edge) { ctx.strokeStyle = '#1a1030'; ctx.lineWidth = edge; ctx.lineJoin = 'round'; ctx.stroke(); }
}
function catHead(x, y, fur) {
  shape([[x - 6, y - 2], [x - 6, y - 10], [x - 1, y - 6]], fur);
  shape([[x + 6, y - 2], [x + 6, y - 10], [x + 1, y - 6]], fur);
  disc(x, y, 7, 6, fur, .8);
  for (const side of [-2.6, 2.6]) { disc(x + side, y - .5, 1, 1.4, '#1a1030'); disc(x + side + .3, y - 1.1, .35, .35, '#fff'); }
  disc(x, y + 2, .8, .6, '#ff6b9d');
}

const ROAD = 62;
function scooter(x, y) {
  const paint = PAINTS[save.paint][0];
  for (const wheel of [-9, 9]) { disc(x + wheel, y - 4, 4, 4, '#2b1a3d'); disc(x + wheel, y - 4, 1.5, 1.5, '#c3cbe0'); }
  shape([[x - 13, y - 9], [x + 4, y - 9], [x + 8, y - 5], [x - 11, y - 5]], paint);
  shape([[x + 7, y - 6], [x + 9, y - 22], [x + 12, y - 22], [x + 11, y - 6]], paint);
  disc(x - 3, y - 15, 6, 7, '#ffb85c', .8);
  catHead(x - 1, y - 26, '#ffb85c');
  disc(x + 8, y - 17, 2.4, 2, '#ffd9a0', .6);
  // The cup rides on the back, and shows how much is left.
  shape([[x - 18, y - 22], [x - 9, y - 22], [x - 10.5, y - 9], [x - 16.5, y - 9]], '#ffffffcc');
  const level = y - 9 - 12 * ride.boba / 100;
  if (ride.boba > 0) shape([[x - 17, level], [x - 10, level], [x - 11, y - 10], [x - 16, y - 10]], '#e8b577', 0);
  disc(x - 15, y - 11, 1.1, 1.1, '#3b2012'); disc(x - 12.5, y - 11, 1.1, 1.1, '#3b2012');
  shape([[x - 13, y - 22], [x - 11, y - 28], [x - 9.8, y - 27.6], [x - 11.6, y - 22]], '#ff6bcb', .4);
}

function draw() {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(width * 80 / 160);
  }
  ctx.setTransform(width / 160, 0, 0, width / 160, 0, 0);
  ctx.fillStyle = '#8fd6ff';
  ctx.fillRect(0, 0, 160, 80);
  for (let i = 0; i < 5; i++) disc(((i * 55 - ride.x * .2) % 260 + 260) % 260 - 40, ROAD, 40, 18 + (i % 3) * 5, '#9fe08a');
  for (let i = 0; i < 4; i++) {
    const x = ((i * 70 - ride.x * .5) % 280 + 280) % 280 - 50;
    shape([[x, ROAD], [x, ROAD - 20], [x + 11, ROAD - 30], [x + 22, ROAD - 20], [x + 22, ROAD]], ['#ffb3c8', '#ffe29a', '#c9a8ff', '#a8e8c8'][i]);
    shape([[x + 8, ROAD], [x + 8, ROAD - 9], [x + 14, ROAD - 9], [x + 14, ROAD]], '#8a5530');
  }
  ctx.fillStyle = '#6d7590';
  ctx.fillRect(0, ROAD, 160, 18);
  ctx.fillStyle = '#fff';
  for (let i = -1; i < 9; i++) ctx.fillRect(i * 20 - (ride.x % 20), ROAD + 9, 10, 1.4);

  const camera = ride.x - 40;
  for (const t of ride.things) {
    const x = t.x - camera;
    if (x < -20 || x > 180) continue;
    if (t.kind === 'bump') {
      disc(x, ROAD + .5, 8, 3.5, '#ffd93d', .8);
      ctx.fillStyle = '#6d7590'; ctx.fillRect(x - 9, ROAD + .8, 18, 3.6);
    } else if (t.kind === 'puddle') disc(x, ROAD + 2, 10, 2.2, '#2f8fd8', .5);
    else {
      disc(x, ROAD - 5, 3.6, 6, '#4fb862', .8);
      for (const side of [-1.4, 1.4]) { disc(x + side, ROAD - 6.5, 1.1, 1.2, '#fff'); disc(x + side, ROAD - 6.3, .55, .65, '#1a1030'); }
    }
  }
  // Speed lines when zooming.
  if (ride.speed > 60) {
    ctx.fillStyle = '#ffffffaa';
    for (let i = 0; i < 6; i++) {
      const x = 30 - ((clock * ride.speed * 1.6 + i * 37) % 40);
      ctx.fillRect(x, 30 + i * 5.5, (ride.speed - 55) * .25, .8);
    }
  }
  const home = ride.length - camera;
  if (home < 200) {
    shape([[home + 6, ROAD], [home + 6, ROAD - 28], [home + 24, ROAD - 42], [home + 42, ROAD - 28], [home + 42, ROAD]], '#ff9fd0');
    catHead(home + 24, ROAD - 22, '#f4f1ff');
    shape([[home + 18, ROAD], [home + 18, ROAD - 12], [home + 30, ROAD - 12], [home + 30, ROAD]], '#7a4a8f');
  }
  const lift = ride.air ? Math.sin((1 - ride.air / HOP_TIME) * Math.PI) * 18 : 0;
  const wobble = ride.speed ? Math.sin(clock * 18) * ride.speed / 140 : 0;
  scooter(40, ROAD + 3 - lift + wobble);
  // How fast, with the safe part in green.
  ctx.fillStyle = '#0005'; ctx.fillRect(4, 4, 50, 5);
  ctx.fillStyle = ride.speed <= SAFE ? '#6fe0a0' : '#ff6b6b'; ctx.fillRect(4, 4, ride.speed / TOP_SPEED * 50, 5);
  ctx.fillStyle = '#fff'; ctx.fillRect(4 + SAFE / TOP_SPEED * 50, 3, .8, 7);
  ctx.fillStyle = '#0005'; ctx.fillRect(100, 4, 56, 3);
  disc(100 + Math.min(1, ride.x / ride.length) * 56, 5.5, 2.5, 2.5, '#ff6bcb', .6);
}

const held = name => [...fingers.values()].includes(name) || typed.has(name);
function frame(time) {
  const dt = Math.min((time - (last === null ? time : last)) / 1000, .05);
  last = time;
  clock += dt;
  react(ride_on(ride, dt, { go: held('go'), brake: held('brake') }));
  document.querySelectorAll('.pad').forEach(b => b.classList.toggle('down', held(b.dataset.key)));
  hud();
  draw();
  requestAnimationFrame(frame);
}

const KEYS = { ArrowRight: 'go', ArrowLeft: 'brake', ' ': 'hop', ArrowUp: 'hop' };
document.addEventListener('keydown', e => {
  const name = KEYS[e.key];
  if (!name || (e.key === ' ' && e.target.tagName === 'BUTTON' && !e.target.classList.contains('pad'))) return;
  e.preventDefault();
  if (name === 'hop') { if (!e.repeat && hop(ride)) sound('jump'); } else typed.add(name);
});
document.addEventListener('keyup', e => typed.delete(KEYS[e.key]));
document.querySelectorAll('.pad').forEach(b => {
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { b.setPointerCapture(e.pointerId); } catch {}
    if (b.dataset.key === 'hop') { if (hop(ride)) sound('jump'); }
    else fingers.set(e.pointerId, b.dataset.key);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(type, e => fingers.delete(e.pointerId));
  b.addEventListener('contextmenu', e => e.preventDefault());
});
window.addEventListener('blur', () => { typed.clear(); fingers.clear(); });
$('next').addEventListener('click', e => { e.target.blur(); start(); });
$('restart').addEventListener('click', e => { e.target.blur(); start(); });
$('paints').addEventListener('click', e => {
  const b = e.target.closest('[data-paint]');
  if (!b) return;
  const i = Number(b.dataset.paint);
  if (!save.owned.includes(i)) {
    if (save.coins < PAINTS[i][1]) return;
    save.coins -= PAINTS[i][1];
    save.owned.push(i);
    confetti(40);
  }
  save.paint = i;
  persist();
  paints();
  hud();
});

start();
requestAnimationFrame(frame);
