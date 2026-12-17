const $ = id => document.getElementById(id);
const SAVE_KEY = 'toppingstime.save';
let save = { level: 1, stars: 0 };
try { save = JSON.parse(localStorage.getItem(SAVE_KEY)) || save; } catch {}
Shop.init({ key: 'toppings', icon: '🍒', title: 'Topping shop', upgrades: [
  { id: 'helper', icon: '🧑‍🍳', name: 'Helpful chef', about: 'Each new drink starts with some toppings already in place', prices: [40, 110, 230] },
  { id: 'easy', icon: '🍰', name: 'Simpler orders', about: 'Drinks have fewer toppings to copy', prices: [50, 140] },
  { id: 'tips', icon: '💝', name: 'Tip jar', about: 'Earn more coins for every drink', prices: [35, 100] },
] });
let target, mine, holding, wrong, tries, done;
const say = text => { $('message').textContent = text; };
const INK = '#2b1a3d';
const TEAS = ['#e8b577', '#ff9fc0', '#ffc04d', '#b79ae8', '#a8d672'];

const solid = (d, fill) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
const ART = {
  cherry: `<path d="M2 -6 Q6 -18 14 -18" fill="none" stroke="#3f8f4a" stroke-width="4"/><circle r="11" fill="#e8264f" stroke="${INK}" stroke-width="3"/><circle cx="-4" cy="-4" r="3" fill="#fff" opacity=".8"/>`,
  strawberry: solid('M0 14 Q-16 2 -13 -7 Q-7 -13 0 -8 Q7 -13 13 -7 Q16 2 0 14Z', '#ff6b81') + solid('M-8 -10 L0 -16 L8 -10 L0 -6Z', '#5cc45a'),
  heart: solid('M0 12 C-22 -4 -12 -20 0 -8 C12 -20 22 -4 0 12Z', '#ff6bcb'),
  star: solid('M0 -15 L4.5 -5 L15 -4 L7 3 L9.5 13 L0 7.5 L-9.5 13 L-7 3 L-15 -4 L-4.5 -5Z', '#ffd93d'),
  cookie: `<circle r="13" fill="#d99a52" stroke="${INK}" stroke-width="3"/><circle cx="-5" cy="-4" r="2.6" fill="#5a2f16"/><circle cx="5" cy="1" r="2.6" fill="#5a2f16"/><circle cx="-2" cy="6" r="2.4" fill="#5a2f16"/>`,
  flower: [0, 72, 144, 216, 288].map(a => `<circle cx="${Math.round(Math.cos(a * Math.PI / 180) * 9)}" cy="${Math.round(Math.sin(a * Math.PI / 180) * 9)}" r="7" fill="#8fd6ff" stroke="${INK}" stroke-width="2"/>`).join('') + '<circle r="5" fill="#ffd93d"/>',
};

function drink(list, editable) {
  const tea = TEAS[save.level % TEAS.length];
  const slots = list.map((kind, i) => {
    const [x, y] = SPOTS[i];
    const ring = editable ? `<circle r="21" fill="#fff" fill-opacity="${kind ? 0 : .45}" stroke="${wrong.includes(i) ? '#ff2a55' : '#fff'}" stroke-width="${wrong.includes(i) ? 6 : 3}" stroke-dasharray="${kind && !wrong.includes(i) ? '0 99' : '7 5'}"/>` : '';
    return `<g class="slot" data-slot="${i}" transform="translate(${x} ${y}) scale(1.15)">${ring}${kind ? ART[kind] : ''}</g>`;
  }).join('');
  return `<svg viewBox="0 0 200 260">${solid('M50 90 H150 L136 238 Q134 250 122 250 H78 Q66 250 64 238Z', tea)}
    ${solid('M46 90 Q38 58 72 64 Q78 34 102 50 Q128 34 132 64 Q164 58 154 90Z', '#fff8ee')}
    ${[80, 120].map(x => `<circle cx="${x}" cy="112" r="6" fill="${INK}"/><circle cx="${x + 2}" cy="110" r="2" fill="#fff"/>`).join('')}
    <path d="M92 118 Q100 127 108 118" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>${slots}</svg>`;
}

function render() {
  $('level').textContent = `Drink ${save.level}`;
  $('stars').textContent = `⭐ ${save.stars}`;
  $('target').innerHTML = drink(target, false);
  $('mine').innerHTML = drink(mine, true);
  $('trays').innerHTML = TOPPINGS.slice(0, kindsFor(save.level)).map(kind => `<button data-kind="${kind}" aria-label="${kind}"
    aria-pressed="${holding === kind}"><svg viewBox="-20 -20 40 40">${ART[kind]}</svg></button>`).join('');
  $('check').hidden = done;
  $('next').hidden = !done;
}

function start() {
  target = makeTarget(Math.max(1, save.level - 2 * Shop.level('easy')));
  // The chef puts the first few toppings in place, but never the whole drink.
  mine = target.map((kind, i) => (i < Math.min(Shop.level('helper'), target.length - 1) ? kind : null));
  holding = TOPPINGS[0];
  wrong = [];
  tries = 0;
  done = false;
  say('');
  render();
}

$('trays').addEventListener('click', e => {
  const b = e.target.closest('[data-kind]');
  if (!b) return;
  holding = b.dataset.kind;
  render();
});
$('mine').addEventListener('click', e => {
  let el = e.target;
  while (el && el !== $('mine') && !(el.getAttribute && el.getAttribute('data-slot') !== null)) el = el.parentNode;
  if (!el || el === $('mine') || done) return;
  const i = Number(el.getAttribute('data-slot'));
  // Tapping the same topping again takes it off.
  mine[i] = mine[i] === holding ? null : holding;
  wrong = wrong.filter(w => w !== i);
  sound('pop');
  render();
});
$('check').addEventListener('click', e => {
  e.target.blur();
  wrong = wrongSlots(target, mine);
  tries++;
  if (wrong.length) {
    sound('hurt');
    say(`Nearly! Look at the red ${wrong.length === 1 ? 'circle' : 'circles'}.`);
  } else {
    done = true;
    const stars = Math.max(1, 4 - tries);
    save.stars += stars;
    save.level++;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
    confetti();
    const prize = Shop.earn((stars * 3 + save.level) * (1 + .4 * Shop.level('tips')));
    say(`${'⭐'.repeat(stars)} It matches perfectly! +${prize} 🍒`);
    // The finished drink stays on screen until Next is pressed.
    $('check').hidden = true;
    $('next').hidden = false;
    $('stars').textContent = `⭐ ${save.stars}`;
    return;
  }
  render();
});
$('next').addEventListener('click', e => { e.target.blur(); start(); });

start();
