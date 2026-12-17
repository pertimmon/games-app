const $ = id => document.getElementById(id);
const canvas = $('sky');
const ctx = canvas.getContext('2d');
const LINE_COLOUR = '#3b2a55';
const SAVE_KEY = 'cloudhopper.save';

let save = { best: 0, stars: 0, cat: 'mochi' };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY))); } catch {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };

Shop.init({ key: 'cloudhopper', icon: '⭐', title: 'Star shop', upgrades: [
  { id: 'heart', icon: '💖', name: 'Extra heart', about: 'Start with another heart', prices: [40, 120] },
  { id: 'magnet', icon: '🧲', name: 'Star magnet', about: 'Catch stars from further away', prices: [30, 80, 160] },
  { id: 'boing', icon: '🌀', name: 'Boingy paws', about: 'Every hop goes a bit higher', prices: [50, 130] },
] });
const gear = () => ({ hearts: Shop.level('heart'), magnet: 18 * Shop.level('magnet'), boost: .08 * Shop.level('boing') });
let world = makeWorld(Math.random, gear());
let state = 'ready';              // ready, playing, over
let pointerX = null, keys = 0;
let catImage = null;

// ---- the cat, drawn once as a picture ----
function loadCat() {
  const markup = sittingCat(save.cat).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="98" height="116" ');
  const img = new Image();
  catImage = null;
  img.onload = () => { catImage = img; };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}

function drawCat(x, y, rising) {
  const w = 46, h = 54;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rising ? .92 : 1.04, rising ? 1.1 : .96);
  if (catImage) ctx.drawImage(catImage, -w / 2, -h + 2, w, h);
  else { ctx.fillStyle = '#ffb066'; ctx.beginPath(); ctx.arc(0, -24, 20, 0, 7); ctx.fill(); }
  ctx.restore();
}

function blob(x, y, w, fill) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = LINE_COLOUR;
  ctx.lineWidth = 2.5;
  const r = w / 5;
  ctx.beginPath();
  [[-w * .3, 0, r], [-w * .1, -r * .7, r * 1.25], [w * .15, -r * .5, r * 1.1], [w * .32, 0, r * .9]].forEach(([dx, dy, rr]) => {
    ctx.moveTo(x + dx + rr, y + dy);
    ctx.arc(x + dx, y + dy, rr, 0, Math.PI * 2);
  });
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.fillStyle = fill;
  ctx.fillRect(x - w * .3, y - r * .7, w * .6, r * 1.4);
  ctx.strokeStyle = 'transparent';
}

function cloud(c, top) {
  const y = c.y - top;
  const w = CLOUD_W;
  [c.x, c.x - W, c.x + W].forEach(x => {
    if (x < -50 || x > W + 50) return;
    if (c.kind === 'puff') ctx.globalAlpha = c.alive ? .75 : 0;
    blob(x, y + 10, w, c.kind === 'spring' ? '#ffc2e3' : c.kind === 'moving' ? '#d4f0ff' : c.kind === 'puff' ? '#ffffff' : '#ffffff');
    if (c.kind === 'spring') {
      ctx.strokeStyle = LINE_COLOUR; ctx.lineWidth = 3;
      ctx.beginPath(); [0, 1, 2].forEach(i => { ctx.moveTo(x - 8, y - 2 - i * 5); ctx.lineTo(x + 8, y - 6 - i * 5); }); ctx.stroke();
    }
    if (c.kind === 'puff') { ctx.fillStyle = LINE_COLOUR; ctx.fillRect(x - 8, y + 3, 3, 3); ctx.fillRect(x + 5, y + 3, 3, 3); }
    ctx.globalAlpha = 1;
  });
}

function drawStar(x, y, spin) {
  ctx.save();
  ctx.translate(x, y + Math.sin(spin * 3) * 3);
  ctx.fillStyle = '#ffd93d';
  ctx.strokeStyle = LINE_COLOUR;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// The sky gets pinker and then starrier as you climb.
function sky(height) {
  const stops = [[0, [143, 214, 255], [217, 240, 255]], [1500, [255, 176, 214], [255, 226, 200]], [4000, [60, 40, 120], [120, 80, 170]]];
  let i = stops.length - 2;
  while (i > 0 && height < stops[i][0]) i--;
  const [from, a, b] = stops[i], [to, c, d] = stops[i + 1];
  const t = Math.max(0, Math.min(1, (height - from) / (to - from)));
  const mix = (p, q) => `rgb(${p.map((v, k) => Math.round(v + (q[k] - v) * t)).join(',')})`;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, mix(a, c));
  g.addColorStop(1, mix(b, d));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (height > 2500) {
    ctx.fillStyle = '#fff';
    for (let k = 0; k < 40; k++) ctx.fillRect((k * 97) % W, (k * 61 + world.cam * .2) % H + (world.cam * .2 % H < 0 ? H : 0), 2, 2);
  }
}

function draw() {
  const top = world.cam;
  sky(world.high);
  world.stars.forEach(s => { if (!s.taken) [s.x, s.x - W, s.x + W].forEach(x => { if (x > -20 && x < W + 20) drawStar(x, s.y - top, world.t + s.x); }); });
  world.platforms.forEach(c => { if (c.y - top > -40 && c.y - top < H + 40) cloud(c, top); });
  const { p } = world;
  [p.x, p.x - W, p.x + W].forEach(x => { if (x > -30 && x < W + 30) drawCat(x, p.y - top, p.vy < 0); });
}

function hud() {
  $('hearts').textContent = '❤️'.repeat(Math.max(0, world.hearts)) + '🖤'.repeat(Math.max(0, world.maxHearts - world.hearts));
  $('score').textContent = `🌟 ${world.got}   ⬆ ${world.high}`;
  $('best').textContent = `🏆 ${save.best}`;
}

function cover(show, headline, sub, button) {
  $('cover').hidden = !show;
  if (show) { $('headline').textContent = headline; $('sub').textContent = sub; $('go').textContent = button; }
}

function begin() {
  world = makeWorld(Math.random, gear());
  state = 'playing';
  cover(false);
  say('');
}
const say = text => { $('message').textContent = text; };

function finish() {
  state = 'over';
  save.stars += world.got;
  Shop.earn(world.high / 40);
  const record = world.high > save.best;
  if (record) save.best = world.high;
  persist();
  if (record) confetti(); else sound('meow');
  cover(true, record ? 'A new record! 🎉' : 'Good hopping!', `You climbed ${world.high} and picked up ${world.got} stars.`, 'Hop again');
}

// ---- steering ----
canvas.addEventListener('pointerdown', e => { pointerX = fromEvent(e); });
canvas.addEventListener('pointermove', e => { if (pointerX !== null) pointerX = fromEvent(e); });
const letGo = () => { pointerX = null; };
document.addEventListener('pointerup', letGo);
document.addEventListener('pointercancel', letGo);
function fromEvent(e) {
  const box = canvas.getBoundingClientRect();
  return (e.clientX - box.left) / box.width * W;
}
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') { keys = -1; e.preventDefault(); }
  if (e.key === 'ArrowRight') { keys = 1; e.preventDefault(); }
  if (e.key === ' ' && state !== 'playing' && document.activeElement === document.body) { e.preventDefault(); begin(); }
});
document.addEventListener('keyup', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') keys = 0; });
const steering = () => (keys ? keys : pointerX === null ? 0 : Math.max(-1, Math.min(1, sideways(world.p.x, pointerX) / 28)));

$('go').addEventListener('click', () => { $('go').blur(); begin(); });

function pickCat() {
  $('cats').innerHTML = Object.keys(CATS).map(id =>
    `<button data-cat="${id}" aria-pressed="${save.cat === id}" aria-label="${id}">${sittingCat(id)}</button>`).join('');
}
$('cats').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]');
  if (!b) return;
  save.cat = b.dataset.cat;
  persist();
  sound('meow');
  pickCat();
  loadCat();
});

// ---- the loop ----
let last = null;
function frame(time) {
  const dt = Math.min((time - (last === null ? time : last)) / 1000, .1);
  last = time;
  if (state === 'playing') {
    const hearts = world.hearts, got = world.got;
    for (let t = 0; t < dt; t += 1 / 60) step(world, Math.min(1 / 60, dt - t), steering());
    if (world.bounce) { sound(world.bounce === 'spring' ? 'bounce' : 'jump'); world.bounce = null; }
    if (world.got > got) { sound('chime'); Shop.earn(world.got - got); }
    if (world.hearts < hearts) { sound('hurt'); say(world.over ? '' : 'Whoops! A balloon caught you. 🎈'); }
    if (world.over) finish();
    hud();
  }
  draw();
  requestAnimationFrame(frame);
}

loadCat();
pickCat();
cover(true, 'Ready to hop?', `Your best is ${save.best}.`, "Let's go!");
hud();
requestAnimationFrame(frame);
