const $ = id => document.getElementById(id);
const MENU_KEY = 'bobadesigner.menu';

let drink = newDrink(), menu = [], holding = null;   // holding: the sticker kind about to be placed
try { menu = JSON.parse(localStorage.getItem(MENU_KEY)) || []; } catch {}
const keep = () => { try { localStorage.setItem(MENU_KEY, JSON.stringify(menu)); } catch {} };
const say = text => { $('message').textContent = text; };

const choice = (part, value, label, extra = '') =>
  `<button data-part="${part}" data-value="${value}" aria-pressed="${String(drink[part]) === value}" ${extra}>${label}</button>`;
const group = (title, content) => `<h3>${title}</h3><div class="picks">${content}</div>`;
const named = (part, list) => Object.keys(list).map(id => choice(part, id, list[id])).join('');

function render() {
  $('stage').innerHTML = drawDrink(drink);
  $('name').value = drink.name;
  $('options').innerHTML = group('Cup', named('cup', CUPS)) +
    group('Tea', Object.keys(TEAS).map(id => choice('tea', id, '', `class="dot" style="background:${TEAS[id]}" aria-label="${id}"`)).join('')) +
    group('Inside', named('topping', TOPPINGS)) +
    group('On top', named('foam', FOAMS)) +
    group('Straw', STRAWS.map((c, i) => choice('straw', c, '', `class="dot" style="background:${c}" aria-label="Straw ${i + 1}"`)).join('')) +
    group('Face', choice('face', 'true', 'Cute face') + choice('face', 'false', 'No face')) +
    group('Stickers (pick one, then tap your cup)', Object.keys(STICKERS).map(kind =>
      `<button class="sticker" data-sticker="${kind}" aria-pressed="${holding === kind}" aria-label="${STICKERS[kind]}">
        <svg viewBox="-16 -16 32 32">${sticker(kind)}</svg></button>`).join('') + '<button data-undo="1">↶ Remove sticker</button>');
  $('menu').innerHTML = menu.length ? menu.map((d, i) => `<figure>${drawDrink(d)}<figcaption></figcaption>
    <button data-load="${i}">Edit</button><button data-bin="${i}" aria-label="Delete">✕</button></figure>`).join('')
    : '<p>Nothing yet. Make a drink and add it!</p>';
  // Names are typed by the player, so they go in as plain text.
  $('menu').querySelectorAll('figcaption').forEach((el, i) => { el.textContent = menu[i].name || 'Mystery boba'; });
}

$('options').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.sticker) {
    holding = holding === b.dataset.sticker ? null : b.dataset.sticker;
    say(holding ? 'Now tap your cup to stick it on.' : '');
  } else if (b.dataset.undo) drink.stickers.pop();
  else drink[b.dataset.part] = b.dataset.part === 'face' ? b.dataset.value === 'true' : b.dataset.value;
  render();
});

$('stage').addEventListener('pointerdown', e => {
  const art = $('stage').querySelector('svg');
  if (!art) return;
  if (!holding) return say('Pick a sticker first.');
  const r = art.getBoundingClientRect();
  // The picture keeps its shape inside the box, so work out where it really sits.
  const scale = Math.min(r.width / 200, r.height / 240);
  const x = (e.clientX - r.left - (r.width - 200 * scale) / 2) / scale;
  const y = (e.clientY - r.top - (r.height - 240 * scale) / 2) / scale;
  if (x < 0 || x > 200 || y < 0 || y > 240) return;
  if (drink.stickers.length >= STICKER_LIMIT) drink.stickers.shift();
  drink.stickers.push({ kind: holding, x: Math.round(x), y: Math.round(y) });
  sound('pop');
  render();
});

$('name').addEventListener('input', () => { drink.name = $('name').value; });
$('name').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('surprise').addEventListener('click', () => { drink = randomDrink(); render(); sparkle($('stage'), 20, 90); sound('chime'); say('Ta-da!'); });
$('fresh').addEventListener('click', () => { drink = newDrink(); render(); say(''); });
$('save').addEventListener('click', () => {
  menu = addToMenu(menu, drink);
  keep();
  render();
  confetti(50);
  say(`${drink.name || 'Mystery boba'} is on your menu!`);
});
$('menu').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.load) { drink = JSON.parse(JSON.stringify(menu[b.dataset.load])); say('Change it however you like.'); window.scrollTo(0, 0); }
  else if (b.dataset.sure) { menu.splice(Number(b.dataset.bin), 1); keep(); }
  else { b.dataset.sure = 'yes'; b.textContent = 'Sure?'; return; }      // deleting takes a second tap
  render();
});

render();
