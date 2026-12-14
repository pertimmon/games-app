const $ = id => document.getElementById(id);
const canvas = $('pond');
const ctx = canvas.getContext('2d');
const SAVE_KEY = 'moonlightcatch.save';
const VIEW_H = 130;

let save = newSave();
try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY)) }; } catch {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };

let cast = null;          // null while sitting in the boat before the first cast
let target = 50;
let camera = -45;         // depth shown at the top of the picture
let clock = 0, last = null;
const held = new Set();

const say = text => { $('message').textContent = text; };
const fishing = () => !!cast && cast.phase !== 'done';

function hud() {
  $('coins').textContent = `💰 ${save.coins}`;
  $('basket').textContent = `🧺 ${cast ? cast.catch.length : 0}/${basketSize(save)}`;
  $('depth').textContent = `📏 ${Math.round((cast ? cast.depth : 0) / 10)}/${lineLength(save) / 10} m`;
  $('wish').textContent = cast ? `The cat is wishing for a ${cast.wish.name} (double coins!)` : '';
  $('cast').disabled = fishing();
  for (const [kind, label] of [['line', '🧵 Longer line'], ['basket', '🧺 Bigger basket']]) {
    const full = save[kind] >= MAX_LEVEL;
    const b = $(`buy-${kind}`);
    b.textContent = full ? `${label}: maxed!` : `${label} 💰 ${upgradeCost(save, kind)}`;
    b.disabled = full || fishing() || save.coins < upgradeCost(save, kind);
  }
}

function startCast() {
  if (fishing()) return;
  cast = newCast(save);
  target = 50;
  say('Down it goes! Steer around the old boots.');
  sound('splash');
  hud();
}

function react(events) {
  for (const e of events) {
    if (e === 'snag') { sound('hurt'); say('Snagged a boot! Reeling up. Now catch some fish!'); }
    else if (e === 'bottom') say('All the way down! Now catch fish on the way up.');
    else if (e === 'fish') {
      sound('pop');
      const f = cast.catch[cast.catch.length - 1];
      say(`Got a ${f.name}!${f === cast.wish ? ' Just what the cat wanted!' : ''}`);
      const box = canvas.getBoundingClientRect(), unit = box.width / POND_W;
      sparkle({ getBoundingClientRect: () => ({ left: box.left + cast.x * unit,
        top: box.top + (cast.depth - camera) * unit, width: 0, height: 0 }) }, 8, 30);
    } else if (e === 'landed') {
      sound(cast.catch.length ? 'coins' : 'lose');
      const coins = sell(save, cast);
      persist();
      say(cast.catch.length ? `You caught ${cast.catch.length} fish and earned ${coins} coins!` : 'Nothing this time. Cast again!');
      if (cast.catch.length === cast.room) confetti(70);
      album();
    }
  }
  hud();
}

function album() {
  $('album').innerHTML = FISH.map(f => {
    const got = save.caught.includes(f.id);
    const fill = got ? f.colour : '#4a3d85';
    return `<figure><svg viewBox="0 0 40 24" aria-hidden="true" fill="${fill}">
      <path d="M12 12 L1 3 V21Z"/><ellipse cx="23" cy="12" rx="14" ry="9"/>
      ${got ? '<circle cx="31" cy="10" r="2" fill="#1a1030"/>' : ''}</svg>
      <figcaption>${got ? f.name : '???'}</figcaption></figure>`;
  }).join('');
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
function stroke(colour, width, ...points) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  points.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.stroke();
}

function drawFish(kind, x, y, dir) {
  const s = kind.size;
  const long = kind.id === 'eel' ? 1.7 : 1;
  const tall = kind.id === 'puffer' ? .85 : kind.id === 'eel' ? .28 : .55;
  triangle(kind.colour, [x - dir * s * long * .7, y], [x - dir * s * long * 1.4, y - s * .55], [x - dir * s * long * 1.4, y + s * .55]);
  oval(x, y, s * long, s * tall, kind.colour);
  if (kind.id === 'koi') { oval(x - dir, y - 1, 2.2, 1.6, '#ff7a3d'); oval(x + dir * 2.5, y + .8, 1.4, 1.1, '#ff7a3d'); }
  if (kind.id === 'starfin') triangle('#ffd93d', [x - 2, y - s * .4], [x, y - s * 1.1], [x + 2, y - s * .4]);
  oval(x + dir * s * long * .55, y - s * .12, .8, .9, '#1a1030');
}

function drawBoat(y) {
  triangle('#b9804f', [27, y - 2], [73, y - 2], [64, y + 6], [36, y + 6]);
  // The cat, with a little rod reaching out over the middle of the pond.
  stroke('#f7a440', 2.2, [34, y - 3], [30, y - 7], [31, y - 11]);
  oval(40, y - 7, 5, 6, '#ffbe66');
  for (const side of [-1, 1]) triangle('#f7a440', [40 + side * 4.5, y - 21], [40 + side * 4.2, y - 15], [40 + side * 1, y - 18]);
  oval(40, y - 15, 5, 4.4, '#ffbe66');
  for (const side of [-1, 1]) oval(40 + side * 1.8, y - 15.5, .7, .9, '#2b1a55');
  oval(40, y - 13.6, .6, .45, '#ff6bab');
  stroke('#8a5530', .9, [43, y - 8], [52, y - 17]);
}

function draw() {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(width * VIEW_H / POND_W);
  }
  ctx.setTransform(width / POND_W, 0, 0, width / POND_W, 0, 0);
  const surface = -camera;
  // Water gets darker the deeper you look.
  const water = ctx.createLinearGradient(0, surface, 0, surface + 340);
  water.addColorStop(0, '#2f8fc9');
  water.addColorStop(1, '#0b0f33');
  ctx.fillStyle = water;
  ctx.fillRect(0, 0, POND_W, VIEW_H);
  if (surface > 0) {
    ctx.fillStyle = '#1b1145';
    ctx.fillRect(0, 0, POND_W, surface);
    oval(84, surface - 32, 7, 7, '#fff3c4');
    for (let i = 0; i < 24; i++) oval((i * 41) % 100, surface - 4 - (i * 17) % 44, .35, .35, '#ffffffaa');
  }
  for (let i = 0; i < 26; i++) {
    const y = (i * 47 - camera - clock * 4) % VIEW_H;
    const at = y < 0 ? y + VIEW_H : y;
    if (at > surface) oval((i * 29) % 100, at, .6, .6, '#ffffff33');
  }

  if (cast) {
    for (const f of cast.fish) drawFish(f.kind, f.x, f.d - camera, Math.sign(f.vx));
    for (const j of cast.junk) {
      const y = j.d - camera;
      ctx.fillStyle = '#6b4a35';
      ctx.fillRect(j.x - 2.5, y - 4, 4, 7);
      oval(j.x + 1.5, y + 2.5, 3.8, 2.2, '#6b4a35');
      stroke('#d9c7a8', .5, [j.x - 2.5, y - 2], [j.x + 1.5, y - 1]);
    }
  }
  drawBoat(surface + Math.sin(clock * 2) * .6);
  if (fishing()) {
    const y = cast.depth - camera;
    stroke('#ffffffaa', .35, [52, surface - 17], [cast.x, y - 3]);
    ctx.strokeStyle = '#e8edff';
    ctx.lineWidth = .8;
    ctx.beginPath(); ctx.arc(cast.x - 1.5, y, 2, -Math.PI / 2, Math.PI); ctx.stroke();
    cast.catch.forEach((kind, i) => drawFish(kind, cast.x + (i % 2 ? 3 : -3), y + 4 + i * 3, i % 2 ? -1 : 1));
  }
}

function frame(time) {
  const dt = Math.min((time - (last === null ? time : last)) / 1000, .05);
  last = time;
  clock += dt;
  if (fishing()) {
    const move = (held.has('arrowright') || held.has('d')) - (held.has('arrowleft') || held.has('a'));
    if (move) target = Math.max(3, Math.min(97, cast.x + move * 8));
    const events = update(cast, dt, target);
    if (events.length) react(events);
    else hud();
  }
  const want = fishing() ? Math.max(-45, cast.depth - 55) : -45;
  camera += (want - camera) * Math.min(1, dt * 6);
  draw();
  requestAnimationFrame(frame);
}

const spot = e => {
  const box = canvas.getBoundingClientRect();
  target = (e.clientX - box.left) / box.width * POND_W;
};
canvas.addEventListener('pointermove', spot);
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); startCast(); spot(e); });
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const key = e.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'a', 'd'].includes(key)) { e.preventDefault(); held.add(key); }
  else if (key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); startCast(); }
});
document.addEventListener('keyup', e => held.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => held.clear());
$('cast').addEventListener('click', e => { startCast(); e.target.blur(); });
for (const kind of ['line', 'basket']) {
  $(`buy-${kind}`).addEventListener('click', e => {
    if (!buy(save, kind)) return;
    persist();
    sparkle(e.target, 16, 60);
    sound('coins');
    e.target.blur();
    cast = null;
    say(kind === 'line' ? 'Your line reaches deeper now!' : 'Your basket holds one more fish!');
    hud();
  });
}

album();
hud();
say('Press Cast to drop your line.');
requestAnimationFrame(frame);
