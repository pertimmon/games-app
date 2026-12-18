const SAVE_KEY = 'whiskerboba.save';
const GUESTS = ['🐰', '🐻', '🦊', '🐼', '🐸', '🐨', '🐹', '🦄', '🐧', '🐯'];

const $ = id => document.getElementById(id);

let save = newSave();
try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY)) }; } catch {}
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} };

let day;          // { left, served, earned, stars }
let customer;     // { face, order, petted }
let cup;
let decorating = false;
let upgrading = false;
let adopting = false;
const wanderers = {};             // cat id -> where it is and where it's heading
let station = 'drink';
let pot = { stage: 'choose' };     // the pearl-making pot
let jars = {};                     // flavour -> { scoops, texture }
let plate = newPlate();            // the sushi being made
let rice = 0;                      // scoops of cooked rice ready
let cooker = { stage: 'idle', seconds: 0 };
let pouring = false;

const emptyCup = () =>
  ({ tea: null, milk: 'none', sugar: 0, ice: 0, pearls: null, texture: null, shakes: 0, shaken: false });

const myCats = () => [{ id: 'mochi', icon: '🐱', name: 'Mochi' },
  ...SHOP.filter(i => i.kind === 'cat' && has(save, i.id))
    .map(i => ({ id: i.id, icon: i.icon, name: i.name.replace('Adopt ', '') }))];

function say(text) { $('message').textContent = text; }

function startDay() {
  day = { left: customersFor(save.day, perks(save).extra), served: 0, earned: 0, stars: 0 };
  cup = emptyCup();
  decorating = false;
  upgrading = false;
  adopting = false;
  station = 'drink';
  pot = { stage: 'choose' };
  jars = {};
  plate = newPlate();
  rice = 0;
  cooker = { stage: 'idle', seconds: 0 };
  $('summary').hidden = true;
  $('cafe').hidden = false;
  say('Welcome to your café! Tip: boil some pearls first.');
  nextCustomer();
}

function nextCustomer() {
  if (!day.left) return endDay();
  day.left--;
  customer = {
    face: GUESTS[Math.floor(Math.random() * GUESTS.length)],
    order: makeOrder(save),
    petted: new Set(),
    colour: Math.floor(Math.random() * 360),
  };
  render();
  if (!calm.matches) {
    $('guest').animate([{ transform: 'translate(-240px, 0)' }, { transform: 'translate(-160px, -8px)' },
      { transform: 'translate(-80px, 0)' }, { transform: 'translate(0, -8px)' }, { transform: 'translate(0, 0)' }],
      { duration: 900, easing: 'ease-out' });
  }
}

function ticket(o) {
  return [
    `<li>🍵 ${TEAS[o.tea].name}</li>`,
    `<li>🥛 ${MILKS[o.milk]}</li>`,
    `<li>🍬 ${o.sugar}% sugar</li>`,
    `<li>❄️ ${o.ice ? `${o.ice} ice` : 'No ice'}</li>`,
    `<li>⚫ ${o.pearls === 'none' ? 'No pearls' : `${PEARLS[o.pearls].name} pearls`}</li>`,
    `<li class="sushi-line">🍣 ${SUSHI[o.sushi].name} ${sushiPicture(o.sushi)}</li>`,
  ].join('');
}

const button = (act, value, label, extra = '') =>
  `<button data-act="${act}" data-value="${value}" ${extra}>${label}</button>`;
const row = (title, content) => `<div class="step"><h3>${title}</h3><div class="bar">${content}</div></div>`;

function drinkStation() {
  const { teas } = menu(save);
  const jarButtons = Object.entries(jars)
    .map(([f, j]) => button('scoop', f, `${PEARLS[f].name} (${j.scoops})`, `aria-pressed="${cup.pearls === f}"`))
    .join('');
  return [
    row('1. Tea', teas.map(t =>
      button('tea', t, TEAS[t].name, `aria-pressed="${cup.tea === t}"`)).join('')),
    row('2. Milk', Object.entries(MILKS).map(([id, name]) =>
      button('milk', id, name, `aria-pressed="${cup.milk === id}"`)).join('')),
    row(perks(save).autoSugar ? '3. Sugar (tap how much)' : '3. Sugar (hold to pour)',
      `${perks(save).autoSugar ? SUGARS.map(s => button('sugar', s, `${s}%`, `aria-pressed="${cup.sugar === s}"`)).join('')
        : '<button id="pour">🍯 Pour</button>'}
      <span class="meter sugar"><i id="sugar-fill"></i>${SUGARS.map(s => `<b style="left:${s / 1.2}%">${s}</b>`).join('')}</span>`),
    row('4. Ice', button('ice', 1, '❄️ Add ice') + `<span>${cup.ice} in the cup</span>`),
    row('5. Pearls', jarButtons || '<span>No cooked pearls yet. Visit the pearl kitchen!</span>'),
    row('6. Shake and serve',
      button('shake', 1, cup.shaken ? '✅ Shaken' : `👋 Shake (${cup.shakes}/${perks(save).shakes})`, cup.shaken ? 'disabled' : '') +
      button('dump', 1, '🗑️ Start over') +
      button('serve', 1, '🔔 Serve!', `class="big" ${cup.tea && plate.items.length ? '' : 'disabled'}`)) +
    (cup.tea && !plate.items.length ? '<p>Don\'t forget the sushi! Visit the sushi counter.</p>' : ''),
  ].join('');
}

function sushiStation() {
  const cooking = cooker.stage === 'cook';
  const rows = [];
  rows.push(row('1. Cook rice',
    (cooker.stage === 'idle' ? button('cookrice', 1, '🍚 Cook a pot of rice') : '') +
    (cooking ? `<span class="rice-pot"></span><span class="meter rice-boil"><i id="rice-fill"></i></span>` : '') +
    (cooker.stage === 'done' ? button('takerice', 1, `🥄 Scoop the rice into the tub`, 'class="big"') : '') +
    `<span>🍙 ${rice} scoop${rice === 1 ? '' : 's'} ready</span>`));
  const bits = Object.keys(SUSHI_BITS).map(id => {
    const used = plate.items.includes(id);
    const noRice = id === 'rice' && !rice;
    return button('bit', id, SUSHI_BITS[id].name, `aria-pressed="${used}" ${used || plate.rolled || noRice ? 'disabled' : ''}`);
  }).join('');
  rows.push(row('2. Put it on the plate', bits));
  const taps = perks(save).rolls;
  if (isRoll(plate)) {
    rows.push(row(`3. Roll it up (${plate.rolled}/${taps}), then slice it`,
      button('rollup', 1, '🎍 Roll', plate.sliced || plate.rolled >= taps || !plate.items.includes('rice') ? 'disabled' : '') +
      button('slice', 1, '🔪 Slice', plate.rolled >= taps && !plate.sliced ? '' : 'disabled')));
  }
  rows.push(row('Done?', button('dumpplate', 1, '🗑️ Start the sushi over')));
  rows.push(`<div class="dish">${sushiArt(plate.items, plate.rolled, plate.sliced, taps)}</div>`);
  return rows.join('');
}

function pearlStation() {
  const colour = pot.flavour && PEARLS[pot.flavour].colour;
  if (pot.stage === 'choose') {
    return row('Pick a pearl flavor', menu(save).pearls.map(f =>
      button('flavour', f, PEARLS[f].name)).join('')) +
      `<p>One batch makes ${perks(save).scoops} scoops.</p>`;
  }
  if (pot.stage === 'knead') {
    return row(`1. Knead the dough (${pot.taps}/${perks(save).knead})`,
      button('knead', 1, '', `class="dough" style="--c:${colour};--squish:${pot.taps % 2 ? 1.25 : 1}" aria-label="Knead"`));
  }
  if (pot.stage === 'roll') {
    const balls = `<i style="--c:${colour}"></i>`.repeat(pot.taps * 3);
    return row(`2. Roll little pearls (${pot.taps}/${perks(save).roll})`, button('roll', 1, '✋ Roll some')) +
      `<div class="tray">${balls}</div>`;
  }
  return row('3. Boil them. Scoop when the bar is full!',
    `<span class="pot" style="--c:${colour}">${'<i></i>'.repeat(9)}</span>
     <span class="meter boil"><i id="boil-fill"></i></span>
     ${button('lift', 1, '🥄 Scoop them out', 'class="big"')}`);
}

// The tea colour with cream stirred in.
function milky(colour) {
  const cream = [255, 244, 221];
  const mixed = cream.map((c, i) => Math.round(parseInt(colour.substr(1 + i * 2, 2), 16) * .55 + c * .45));
  return `rgb(${mixed.join(',')})`;
}

function renderCup() {
  const el = $('cup');
  const filled = cup.tea ? 70 : 0;
  const base = cup.tea ? TEAS[cup.tea].colour : 'transparent';
  const liquid = cup.milk === 'none' ? base : milky(base);
  el.innerHTML = `<div class="liquid" style="height:${filled}%;background:${liquid}"></div>` +
    '<span class="ice">' + '❄️'.repeat(cup.ice) + '</span>' +
    (cup.pearls ? `<span class="pearls" style="--c:${PEARLS[cup.pearls].colour}">${'<i></i>'.repeat(14)}</span>` : '');
}

function renderPlate() {
  $('plate').innerHTML = sushiArt(plate.items, plate.rolled, plate.sliced, perks(save).rolls);
}

function render() {
  $('day').textContent = `Day ${save.day}`;
  $('coins').textContent = `💰 ${save.coins}`;
  $('queue').textContent = `${day.left} waiting`;
  syncCats();
  renderRoom();
  $('face').innerHTML = character(customer.face, customer.colour);
  $('ticket').innerHTML = ticket(customer.order);
  $('tab-drink').setAttribute('aria-pressed', station === 'drink');
  $('tab-pearls').setAttribute('aria-pressed', station === 'pearls');
  $('tab-sushi').setAttribute('aria-pressed', station === 'sushi');
  $('bench').innerHTML = station === 'drink' ? drinkStation() : station === 'sushi' ? sushiStation() : pearlStation();
  $('work').hidden = decorating || upgrading || adopting;
  $('adopt').hidden = !adopting;
  if (adopting) $('adopt').innerHTML = adoptPanel();
  $('upgrades').hidden = !upgrading;
  if (upgrading) $('upgrades').innerHTML = upgradePanel();
  $('decorate').hidden = !decorating;
  if (decorating) $('decorate').innerHTML = decorPanel();
  renderCup();
  renderPlate();
  meters();
}

// The parts that change continuously, updated without rebuilding buttons.
function meters() {
  if ($('sugar-fill')) $('sugar-fill').style.width = `${cup.sugar / 1.2}%`;
  if ($('boil-fill')) $('boil-fill').style.width = `${pot.seconds / perks(save).boil * 100}%`;
  if ($('rice-fill')) $('rice-fill').style.width = `${cooker.seconds / perks(save).rice * 100}%`;
  $('tab-sushi').textContent = cooker.stage === 'done' ? '✅ Rice ready!' : cooker.stage === 'cook' ? '⏳ Rice cooking' : '🍣 Sushi counter';
  $('tab-pearls').textContent = pot.stage !== 'boil' ? '⚫ Pearl kitchen'
    : doneness(pot.seconds, perks(save).boil) === 'chewy' ? '✅ Pearls ready!' : '⏳ Pearls boiling';
}

// Cats keep their places when the screen redraws, so they are added once and then moved.
function syncCats() {
  const mine = myCats();
  [...$('cats').children].forEach(el => {
    if (!mine.some(c => c.id === el.dataset.value)) el.remove();
  });
  mine.forEach(c => {
    let el = $('cats').querySelector(`[data-value="${c.id}"]`);
    if (!el) {
      el = document.createElement('button');
      el.className = 'cat';
      el.dataset.act = 'pet';
      el.dataset.value = c.id;
      el.innerHTML = `<span class="look">${sittingCat(c.id)}${walkingCat(c.id)}</span><small></small>`;
      $('cats').append(el);
      wanderers[c.id] = newWanderer();
    }
    const petted = customer.petted.has(c.id);
    el.disabled = petted;
    el.setAttribute('aria-label', `Pet ${c.name}`);
    el.querySelector('small').textContent = petted ? '💕' : c.name;
  });
  placeCats(0);
}

function placeCats(seconds) {
  [...$('cats').children].forEach(el => {
    const cat = wanderers[el.dataset.value];
    if (!calm.matches) wander(cat, seconds);
    el.style.left = `${cat.x}%`;
    el.style.top = `${cat.y}%`;
    el.style.zIndex = Math.round(cat.y);
    el.classList.toggle('walking', !!cat.to);
    el.classList.toggle('leftward', cat.left);
  });
}

function renderRoom() {
  $('room').dataset.wall = save.wall;
  $('room').dataset.floor = save.floor;
  $('room').classList.toggle('decorating', decorating);
  $('items').innerHTML = DECOR.filter(i => has(save, i.id) && !save.hidden.includes(i.id)).map(i => {
    const [x, y] = save.layout[i.id] || [i.x, i.y];
    const art = DECOR_ART[i.id];
    return `<button class="item ${i.id}" data-item="${i.id}" style="left:${x}%;top:${y}%;z-index:${i.layer || Math.round(y)}${art ? `;width:${i.width}px` : ''}"
      aria-label="${i.name}" ${decorating ? '' : 'tabindex="-1"'}>${art ? art() : i.icon}</button>`;
  }).join('');
}

function upgradeTiles(attr) {
  return Object.keys(UPGRADES).map(id => {
    const u = UPGRADES[id];
    const have = upgradeLevel(save, id);
    const price = u.prices[have];
    const stars = u.prices.map((_, i) => (i < have ? '★' : '☆')).join('');
    return `<button ${attr(id)} ${!price || save.coins < price ? 'disabled' : ''}>
      <span>${u.icon}</span>${u.name} ${stars}<small>${u.about}</small><small>${price ? `💰 ${price}` : '✅ All done'}</small></button>`;
  }).join('');
}

function catTiles(attr) {
  return SHOP.filter(i => i.kind === 'cat').map(i => {
    const owned = has(save, i.id);
    return `<button ${attr(i.id)} ${owned || save.coins < i.cost ? 'disabled' : ''}>
      <span class="portrait">${sittingCat(i.id)}</span>${i.name.replace('Adopt ', '')}<small>${owned ? '✅ Yours' : `💰 ${i.cost}`}</small></button>`;
  }).join('');
}

const adoptPanel = () => `<p>Each new friend wanders round your café. Pet them for bigger tips!</p>
  <div class="grid">${catTiles(id => `data-act="adopt" data-value="${id}"`)}</div>
  <div class="bar">${button('cattery', 0, '✔️ Back to work', 'class="big"')}</div>`;

const upgradePanel = () => `<p>Better equipment for your café.</p>
  <div class="grid">${upgradeTiles(id => `data-act="upgrade" data-value="${id}"`)}</div>
  <div class="bar">${button('upgrades', 0, '✔️ Back to work', 'class="big"')}</div>`;

function decorPanel() {
  const tile = i => {
    const owned = has(save, i.id);
    const out = owned && !save.hidden.includes(i.id);
    const note = !owned ? `💰 ${i.cost}` : out ? '✅ In the café' : '📦 Put away';
    return button('decor', i.id, `<span>${DECOR_ART[i.id] ? DECOR_ART[i.id]() : i.icon}</span>${i.name}<small>${note}</small>`,
      !owned && save.coins < i.cost ? 'disabled' : '');
  };
  // Shelves first, then everything else by where it goes; cheapest first.
  const groupOf = i => i.group || (i.zone === 'wall' ? 'Wall fun' : 'Furniture');
  const things = ['Shelves', 'Furniture', 'Wall fun'].map(group =>
    `<h3>${group}</h3><div class="grid">` +
    DECOR.filter(i => groupOf(i) === group).sort((a, b) => a.cost - b.cost).map(tile).join('') +
    '</div>').join('');
  const styles = (kind, list) => Object.entries(list).map(([id, [name, cost]]) => {
    const owned = !cost || has(save, `${kind}-${id}`);
    return button(kind, id, owned ? name : `${name} 💰 ${cost}`,
      `aria-pressed="${save[kind] === id}" ${!owned && save.coins < cost ? 'disabled' : ''}`);
  }).join('');
  return `<p>Drag things around the room to put them where you like. Tap one below to buy it or put it away.</p>
    ${things}` +
    row('Walls', styles('wall', WALLS)) + row('Floor', styles('floor', FLOORS)) +
    `<div class="bar">${button('decorate', 0, '✔️ Done decorating', 'class="big"')}</div>`;
}

// Buy a wall or floor the first time it is picked.
function restyle(kind, list, id) {
  const cost = list[id][1];
  if (cost && !has(save, `${kind}-${id}`)) {
    if (save.coins < cost) return;
    save.coins -= cost;
    save.owned.push(`${kind}-${id}`);
  }
  save[kind] = id;
  persist();
}

function serve() {
  const drink = judge(customer.order, cup);
  const sushi = judgeSushi(customer.order, plate, perks(save).rolls);
  const points = mealPoints(drink.points, sushi.points);
  const notes = drink.notes.concat(sushi.notes);
  const stars = starsFor(points);
  const coins = payment(save, points, customer.petted.size);
  save.coins += coins;
  day.earned += coins;
  day.stars += stars;
  day.served++;
  persist();
  sound(stars === 3 ? 'chime' : 'coins');

  const verdict = stars === 3 ? 'Purr-fect!' : stars === 2 ? 'Yummy!' : 'Hmm...';
  say(`${customer.face} ${verdict} ${'⭐'.repeat(stars)} +${coins} coins` +
    (notes.length ? ` (${notes.join(', ')})` : ''));
  sparkle($('face'), stars * 8, 60);
  cup = emptyCup();
  plate = newPlate();
  nextCustomer();
}

const actions = {
  tea: v => { cup.tea = v; cup.shaken = false; cup.shakes = 0; },
  milk: v => { cup.milk = v; },
  sugar: v => { cup.sugar = Number(v); },
  ice: () => { cup.ice = Math.min(cup.ice + 1, 5); },
  scoop: f => {
    if (cup.pearls || !jars[f]) return say('This cup already has pearls. Start over to change them.');
    cup.pearls = f;
    cup.texture = jars[f].texture;
    if (--jars[f].scoops === 0) delete jars[f];
  },
  shake: () => {
    if (!cup.tea) return say('Put some tea in the cup first!');
    cup.shaken = ++cup.shakes >= perks(save).shakes;
    $('cup').animate([{ transform: 'rotate(-14deg)' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(0deg)' }], 220);
  },
  dump: () => { cup = emptyCup(); },
  serve,
  cookrice: () => { cooker = { stage: 'cook', seconds: 0 }; },
  takerice: () => {
    rice += RICE_SCOOPS;
    cooker = { stage: 'idle', seconds: 0 };
    say('Fluffy sushi rice! 🍙');
  },
  bit: id => {
    if (id === 'rice' && !rice) return say('Cook some rice first!');
    if (addPart(plate, id) && id === 'rice') rice--;
  },
  rollup: () => { rollUp(plate, perks(save).rolls); },
  slice: () => { if (slice(plate, perks(save).rolls)) say('Neat slices! ✂️'); },
  dumpplate: () => { plate = newPlate(); },
  flavour: f => { pot = { stage: 'knead', flavour: f, taps: 0 }; },
  knead: () => { if (++pot.taps >= perks(save).knead) pot = { ...pot, stage: 'roll', taps: 0 }; },
  roll: () => { if (++pot.taps >= perks(save).roll) pot = { ...pot, stage: 'boil', seconds: 0 }; },
  lift: () => {
    const texture = doneness(pot.seconds, perks(save).boil);
    jars[pot.flavour] = { scoops: perks(save).scoops, texture };
    say(texture === 'chewy' ? 'Perfect chewy pearls! 🎉'
      : `Those pearls are a bit ${texture}. You can boil another batch.`);
    pot = { stage: 'choose' };
    station = 'drink';
  },
  pet: id => {
    customer.petted.add(id);
    Object.assign(wanderers[id], { to: null, rest: 3 });     // stays put to be fussed over
    say(`Purrrr! ${customer.face} loves the kitty. Bonus tip for a good drink!`);
    const target = document.querySelector(`[data-act="pet"][data-value="${id}"]`);
    sparkle(target, 10);
  },
  tab: v => { station = v; },
  decorate: () => {
    decorating = !decorating;
    upgrading = false;
    adopting = false;
    say(decorating ? 'Time to make your café pretty! 🎨' : 'Back to work!');
  },
  upgrades: () => {
    upgrading = !upgrading;
    decorating = false;
    adopting = false;
    say(upgrading ? 'What shall we improve?' : 'Back to work!');
  },
  upgrade: id => {
    if (!buyUpgrade(save, id)) return;
    persist();
    say(`${UPGRADES[id].icon} ${UPGRADES[id].name} upgraded!`);
    sparkle($('room'), 18, 70);
  },
  cattery: () => {
    adopting = !adopting;
    decorating = upgrading = false;
    say(adopting ? 'Who would like a home? 🐱' : 'Back to work!');
  },
  adopt: id => {
    const item = SHOP.find(i => i.id === id);
    if (has(save, id) || save.coins < item.cost) return;
    save.coins -= item.cost;
    save.owned.push(id);
    persist();
    say(`Welcome home, ${item.name.replace('Adopt ', '')}! 💕`);
    sparkle($('room'), 25, 90);
  },
  decor: id => {
    const item = DECOR.find(i => i.id === id);
    if (!has(save, id)) {
      if (save.coins < item.cost) return;
      save.coins -= item.cost;
      save.owned.push(id);
      say(`${item.icon} Lovely! Drag it wherever you like.`);
    } else if (save.hidden.includes(id)) {
      save.hidden = save.hidden.filter(h => h !== id);
    } else {
      save.hidden.push(id);
    }
    persist();
  },
  wall: id => restyle('wall', WALLS, id),
  floor: id => restyle('floor', FLOORS, id),
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const noise = { tea: 'pour', milk: 'pour', ice: 'clink', scoop: 'pop', shake: 'whoosh', dump: 'splash',
    knead: 'squish', roll: 'pop', bit: 'pop', rollup: 'squish', slice: 'slice', cookrice: 'pour', takerice: 'splash', dumpplate: 'splash', lift: 'splash', pet: 'meow', sugar: 'clink' }[b.dataset.act];
  if (noise) sound(noise);
  const before = save.coins;
  actions[b.dataset.act](b.dataset.value);
  if (save.coins < before) sound('coins');
  if (!$('cafe').hidden) render();
});

// Moving furniture: drag it, or focus it and use the arrow keys.
let dragging = null;
function place(el, x, y) {
  const item = DECOR.find(i => i.id === el.dataset.item);
  [x, y] = keepInRoom(item.zone, x, y);
  save.layout[item.id] = [x, y];
  el.style.left = `${x}%`;
  el.style.top = `${y}%`;
  el.style.zIndex = item.layer || Math.round(y);
}
$('items').addEventListener('pointerdown', e => {
  const el = e.target.closest('.item');
  if (!el || !decorating) return;
  e.preventDefault();
  el.setPointerCapture(e.pointerId);
  dragging = el;
});
$('items').addEventListener('pointermove', e => {
  if (!dragging) return;
  const room = $('room').getBoundingClientRect();
  place(dragging, (e.clientX - room.left) / room.width * 100, (e.clientY - room.top) / room.height * 100);
});
const drop = () => { if (dragging) persist(); dragging = null; };
$('items').addEventListener('pointerup', drop);
$('items').addEventListener('pointercancel', drop);
$('items').addEventListener('keydown', e => {
  const move = { ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3] }[e.key];
  const el = e.target.closest('.item');
  if (!move || !el || !decorating) return;
  e.preventDefault();
  const [x, y] = [parseFloat(el.style.left), parseFloat(el.style.top)];
  place(el, x + move[0], y + move[1]);
  persist();
});

// Sugar pours for as long as the button is held.
document.addEventListener('pointerdown', e => { if (e.target.id === 'pour') pouring = true; });
document.addEventListener('pointerup', () => { pouring = false; });
document.addEventListener('pointercancel', () => { pouring = false; });
document.addEventListener('keydown', e => {
  if (e.target.id === 'pour' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); pouring = true; }
});
document.addEventListener('keyup', () => { pouring = false; });
window.addEventListener('blur', () => { pouring = false; });

let pourWait = 0;
function tick(seconds) {
  if ($('cafe').hidden) return;
  if (pouring && station === 'drink') {
    cup.sugar = Math.min(120, cup.sugar + seconds * 40);
    pourWait -= seconds;
    if (pourWait <= 0) { pourWait = .1; sound('pour'); }
  }
  if (cooker.stage === 'cook') {
    cooker.seconds = Math.min(perks(save).rice, cooker.seconds + seconds);
    if (cooker.seconds >= perks(save).rice) { cooker.stage = 'done'; sound('chime'); say('The rice is ready! 🍚'); render(); }
  }
  if (pot.stage === 'boil') pot.seconds = Math.min(perks(save).boil, pot.seconds + seconds);
  placeCats(seconds);
  meters();
}

function endDay() {
  $('cafe').hidden = true;
  $('summary').hidden = false;
  confetti();
  const average = Math.round(day.stars / day.served);
  $('report').textContent =
    `You served ${day.served} customers, earned ${day.earned} coins and averaged ${'⭐'.repeat(average)}`;
  const bonus = perks(save).dayBonus;
  if (bonus) {
    save.coins += bonus;
    $('report').textContent += ` 🐷 Piggy bank bonus: +${bonus} coins!`;
  }
  save.day++;
  persist();
  renderShop();
}

function renderShop() {
  $('wallet').textContent = `💰 ${save.coins} to spend`;
  $('shop').innerHTML = SHOP.filter(i => i.kind !== 'cat').map(i => {
    const owned = has(save, i.id);
    return `<button data-buy="${i.id}" ${owned || save.coins < i.cost ? 'disabled' : ''}>
      <span>${i.icon}</span>${i.name}<small>${owned ? '✅ Yours' : `💰 ${i.cost}`}</small></button>`;
  }).join('') + catTiles(id => `data-buy="${id}"`) + upgradeTiles(id => `data-upgrade="${id}"`);
}

$('shop').addEventListener('click', e => {
  const up = e.target.closest('[data-upgrade]');
  if (up) {
    if (!buyUpgrade(save, up.dataset.upgrade)) return;
    sound('coins');
    persist();
    sparkle(up, 18, 70);
    return renderShop();
  }
  const b = e.target.closest('[data-buy]');
  const item = b && SHOP.find(i => i.id === b.dataset.buy);
  if (!item || has(save, item.id) || save.coins < item.cost) return;
  save.coins -= item.cost;
  save.owned.push(item.id);
  persist();
  sparkle(b, 18, 70);
  sound('coins');
  renderShop();
});
$('open').addEventListener('click', startDay);

// Starting again wipes progress, so it takes a second tap to confirm.
$('reset').addEventListener('click', () => {
  const b = $('reset');
  if (b.dataset.sure) {
    save = newSave();
    persist();
    delete b.dataset.sure;
    b.textContent = 'Start a brand new café';
    startDay();
  } else {
    b.dataset.sure = 'yes';
    b.textContent = 'Tap again to erase coins and cats';
    setTimeout(() => { delete b.dataset.sure; b.textContent = 'Start a brand new café'; }, 4000);
  }
});

let last = null;
function frame(time) {
  // Capped so that time doesn't leap after the tab has been hidden.
  tick(Math.min((time - (last === null ? time : last)) / 1000, .1));
  last = time;
  requestAnimationFrame(frame);
}

startDay();
requestAnimationFrame(frame);
