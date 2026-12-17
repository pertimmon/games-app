const $ = id => document.getElementById(id);
const canvas = $('stage');
const ctx = canvas.getContext('2d');
const VIEW = { w: 100, h: 120 };
const HIT = 102;                 // where the circles are
const SPEED = 42;                // how fast notes fall
const TINTS = ['#ff6bcb', '#ffd93d', '#6fe0a0', '#5ac8ff'];
const KEYS = { d: 0, f: 1, j: 2, k: 3, arrowleft: 0, arrowdown: 1, arrowup: 2, arrowright: 3 };
const SAVE_KEY = 'pawbeats.best';

let best = {}, easy = true;
try { best = JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch {}
let audio = null, speaker = null;
Shop.init({ key: 'pawbeats', icon: '🎵', title: 'Band shop', upgrades: [
  { id: 'wide', icon: '🐾', name: 'Wide paws', about: 'Taps count even if you are a little early or late', prices: [35, 90, 200] },
  { id: 'streak', icon: '🔥', name: 'Hot streak', about: 'Earn notes for every 10 in a row', prices: [40, 120] },
  { id: 'purse', icon: '👛', name: 'Coin purse', about: 'Earn more notes after every song', prices: [30, 90] },
] });
const slack = () => .04 * Shop.level('wide');
let song = null, notes = [], tune, began = 0, points = 0, combo = 0;
const flashes = [0, 0, 0, 0];

const say = text => { $('message').textContent = text; };
const clock = () => (audio ? audio.currentTime : performance.now() / 1000);

// One soft cartoon "boop".
function boop(midi, at, length, loud, type) {
  if (!audio) return;
  const voice = audio.createOscillator(), volume = audio.createGain();
  voice.type = type;
  voice.frequency.value = pitch(midi);
  volume.gain.setValueAtTime(.001, at);
  volume.gain.linearRampToValueAtTime(loud, at + .02);
  volume.gain.exponentialRampToValueAtTime(.001, at + length);
  voice.connect(volume);
  volume.connect(speaker);
  voice.start(at);
  voice.stop(at + length + .05);
}

// Silencing the old speaker cancels every note still waiting to play.
function hush() {
  if (speaker) speaker.disconnect();
  speaker = null;
  if (audio) { speaker = audio.createGain(); speaker.connect(audio.destination); }
}

function play(id) {
  // Sound may only start from a tap, so it is set up here.
  const Sound = window.AudioContext || window.webkitAudioContext;
  if (!audio && Sound) audio = new Sound();
  if (audio && audio.state === 'suspended') audio.resume();
  hush();
  song = SONGS.find(s => s.id === id);
  notes = chart(song, easy);
  tune = score(song);
  began = clock();
  points = combo = 0;
  tune.melody.forEach(n => boop(n.midi, began + n.time, .45, .22, 'triangle'));
  tune.bass.forEach(n => boop(n.midi, began + n.time, 1.4, .16, 'sine'));
  [0, 1, 2, 3].forEach(i => boop(72, began + LEAD_IN - (4 - i) * 30 / song.bpm, .08, .1, 'sine'));
  say(`${song.name}. Get ready!`);
  menu();
  hud();
}

function stop(message) {
  song = null;
  notes = [];
  hush();
  say(message);
  menu();
}

function menu() {
  $('songs').innerHTML = SONGS.map(s => {
    const stars = best[`${s.id}.${easy}`] || 0;
    return `<button data-song="${s.id}">🎵 ${s.name}<small>${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</small></button>`;
  }).join('');
  document.querySelectorAll('[data-level]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.level === 'easy') === easy));
  $('stop').disabled = !song;
}

function hud() {
  $('points').textContent = `⭐ ${points}`;
  $('combo').textContent = combo > 1 ? `${combo} in a row!` : ' ';
}

function hit(lane) {
  flashes[lane] = 1;
  if (!song) return;
  const result = tap(notes, lane, clock() - began, slack());
  if (!result) return;
  combo++;
  if (combo % 10 === 0 && Shop.level('streak')) { Shop.earn(Shop.level('streak') * 2); say('🔥 Hot streak!'); }
  points += result === 'perfect' ? 100 : 60;
  say(result === 'perfect' ? 'Purr-fect!' : 'Nice!');
  const box = canvas.getBoundingClientRect(), unit = box.width / VIEW.w;
  sparkle({ getBoundingClientRect: () => ({ left: box.left + (lane * 25 + 12.5) * unit, top: box.top + HIT * unit,
    width: 0, height: 0 }) }, result === 'perfect' ? 9 : 4, 34);
  hud();
}

function finish() {
  const value = percent(notes), stars = starsFor(value);
  const key = `${song.id}.${easy}`;
  best[key] = Math.max(best[key] || 0, stars);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(best)); } catch {}
  confetti();
  const prize = Shop.earn((stars * 5 + value / 10) * (1 + .5 * Shop.level('purse')));
  stop(`${'⭐'.repeat(stars)} You played ${value}% of ${song.name}! The band loved it. +${prize} 🎵`);
}

// ---- drawing ----
function disc(x, y, rx, ry, colour, edge) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = colour;
  ctx.fill();
  if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = 1; ctx.stroke(); }
}

// A chunky cartoon paw print.
function paw(x, y, colour, edge) {
  [[-6, -3.4], [-2.3, -6.6], [2.3, -6.6], [6, -3.4]].forEach(([dx, dy]) => disc(x + dx, y + dy, 2.2, 2.6, colour, edge));
  disc(x, y + 1.6, 5.8, 4.8, colour, edge);
}

function draw(time) {
  const width = Math.round(canvas.clientWidth * devicePixelRatio);
  if (canvas.width !== width) {
    canvas.width = width;
    canvas.height = Math.round(width * VIEW.h / VIEW.w);
  }
  ctx.setTransform(width / VIEW.w, 0, 0, width / VIEW.w, 0, 0);
  TINTS.forEach((tint, i) => {
    ctx.fillStyle = i % 2 ? '#2d2166' : '#352874';
    ctx.fillRect(i * 25, 0, 25, VIEW.h);
    ctx.globalAlpha = flashes[i] * .35;
    ctx.fillStyle = tint;
    ctx.fillRect(i * 25, 0, 25, VIEW.h);
    ctx.globalAlpha = 1;
    disc(i * 25 + 12.5, HIT, 10, 10, flashes[i] > .3 ? '#ffffff55' : '#ffffff18', tint);
  });
  for (const n of notes) {
    const y = HIT - (n.time - time) * SPEED;
    if (n.state === 'perfect' || n.state === 'good' || y < -10 || y > VIEW.h + 10) continue;
    ctx.globalAlpha = n.state === 'missed' ? .3 : 1;
    paw(n.lane * 25 + 12.5, y, TINTS[n.lane], '#1a1030');
    disc(n.lane * 25 + 10.6, y + .2, 1, 1.3, '#1a1030');
    disc(n.lane * 25 + 14.4, y + .2, 1, 1.3, '#1a1030');
    ctx.globalAlpha = 1;
  }
}

let last = null;
function frame(now) {
  const dt = Math.min((now - (last === null ? now : last)) / 1000, .1);
  last = now;
  flashes.forEach((f, i) => { flashes[i] = Math.max(0, f - dt * 5); });
  const time = song ? clock() - began : 0;
  if (song) {
    if (sweep(notes, time, slack())) { combo = 0; hud(); }
    // The band bops on every beat.
    const beat = 60 / song.bpm, on = time > LEAD_IN && (time - LEAD_IN) % beat < beat / 2;
    [...$('band').children].forEach((cat, i) => cat.classList.toggle('bop', !calm.matches && on === (i % 2 === 0)));
    if (time > tune.end) finish();
  }
  draw(time);
  requestAnimationFrame(frame);
}

$('band').innerHTML = [['mochi', '🥁'], ['pepper', '🎸'], ['princess', '🎤'], ['biscuit', '🎺']]
  .map(([cat, thing]) => `<span class="player">${sittingCat(cat)}<b>${thing}</b></span>`).join('');
$('paws').innerHTML = TINTS.map((tint, i) =>
  `<button data-lane="${i}" style="background:${tint};border-color:#fff" aria-label="Lane ${i + 1}, key ${'DFJK'[i]}">🐾 ${'DFJK'[i]}</button>`).join('');

$('paws').addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-lane]');
  if (!b) return;
  e.preventDefault();
  hit(Number(b.dataset.lane));
});
canvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  const r = canvas.getBoundingClientRect();
  hit(Math.max(0, Math.min(3, Math.floor((e.clientX - r.left) / r.width * 4))));
});
document.addEventListener('keydown', e => {
  const lane = KEYS[e.key.toLowerCase()];
  if (lane === undefined || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault();
  hit(lane);
});
$('songs').addEventListener('click', e => {
  const b = e.target.closest('[data-song]');
  if (b) { b.blur(); play(b.dataset.song); }
});
document.querySelectorAll('[data-level]').forEach(b => b.addEventListener('click', () => {
  easy = b.dataset.level === 'easy';
  if (song) stop('Pick a song!');
  else menu();
}));
$('stop').addEventListener('click', () => stop('Stopped. Pick a song!'));
window.addEventListener('blur', () => { if (song) stop('Stopped. Pick a song to start again.'); });

menu();
hud();
say('Pick a song!');
requestAnimationFrame(frame);
