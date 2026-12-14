// Pure café rules: no DOM access.
const TEAS = {
  black: { name: 'Black tea', colour: '#8a4b25' },
  green: { name: 'Green tea', colour: '#a9b84a' },
  taro: { name: 'Taro', colour: '#9b72cf' },
  matcha: { name: 'Matcha', colour: '#5f9e4a' },
  strawberry: { name: 'Strawberry', colour: '#ee5d86' },
};
const MILKS = { none: 'No milk', milk: 'Milk', oat: 'Oat milk' };
const PEARLS = {
  brown: { name: 'Brown sugar', colour: '#3b2012' },
  pink: { name: 'Strawberry', colour: '#e8356f' },
  mango: { name: 'Mango', colour: '#ffb000' },
};
const SUGARS = [25, 50, 75, 100];

// Things bought with coins between days.
const SHOP = [
  { id: 'taro', icon: '🍠', name: 'Taro tea', cost: 40, kind: 'tea' },
  { id: 'pink', icon: '🍓', name: 'Strawberry pearls', cost: 50, kind: 'pearl' },
  { id: 'biscuit', icon: '🐈', name: 'Adopt Biscuit', cost: 60, kind: 'cat' },
  { id: 'matcha', icon: '🍵', name: 'Matcha', cost: 80, kind: 'tea' },
  { id: 'pepper', icon: '🐈', name: 'Adopt Pepper', cost: 100, kind: 'cat' },
  { id: 'mango', icon: '🥭', name: 'Mango pearls', cost: 110, kind: 'pearl' },
  { id: 'strawberry', icon: '🌸', name: 'Strawberry tea', cost: 120, kind: 'tea' },
  { id: 'princess', icon: '😻', name: 'Adopt Princess', cost: 200, kind: 'cat' },
  { id: 'domino', icon: '🐈', name: 'Adopt Domino', cost: 80, kind: 'cat' },
  { id: 'nimbus', icon: '🐈', name: 'Adopt Nimbus', cost: 150, kind: 'cat' },
  { id: 'clover', icon: '🐈', name: 'Adopt Clover', cost: 250, kind: 'cat' },
];

// Better equipment. One price for each step.
const UPGRADES = {
  pot: { icon: '🍲', name: 'Big pearl pot', about: 'More scoops in every batch', prices: [40, 100] },
  stove: { icon: '🔥', name: 'Speedy stove', about: 'Pearls boil faster', prices: [35, 90] },
  roller: { icon: '⚙️', name: 'Pearl machine', about: 'Less kneading and rolling', prices: [50, 120] },
  shaker: { icon: '🍸', name: 'Super shaker', about: 'Fewer shakes needed', prices: [30, 80] },
  syrup: { icon: '🍯', name: 'Magic syrup', about: 'Perfect sugar in one tap', prices: [150] },
  tips: { icon: '💝', name: 'Tip jar', about: 'Bigger tips for good drinks', prices: [60, 130, 250] },
};
const upgradeLevel = (save, id) => (save.upgrades && save.upgrades[id]) || 0;

// What the café can do with the equipment it has.
const perks = save => ({
  scoops: [3, 5, 8][upgradeLevel(save, 'pot')],
  boil: [BOIL_SECONDS, 4, 2][upgradeLevel(save, 'stove')],
  knead: [6, 4, 2][upgradeLevel(save, 'roller')],
  roll: [8, 5, 2][upgradeLevel(save, 'roller')],
  shakes: [5, 3, 1][upgradeLevel(save, 'shaker')],
  autoSugar: upgradeLevel(save, 'syrup') > 0,
  tip: upgradeLevel(save, 'tips') * 3,
});

function buyUpgrade(save, id) {
  const price = UPGRADES[id].prices[upgradeLevel(save, id)];
  if (price === undefined || save.coins < price) return false;
  save.coins -= price;
  save.upgrades = Object.assign({}, save.upgrades, { [id]: upgradeLevel(save, id) + 1 });
  return true;
}

// Where cats may stroll, as % of the room: the floor, clear of the counter.
const ROAM = { x: [8, 66], y: [74, 98] };
const CAT_SPEED = 9;         // % of the room a second

function somewhere(random) {
  return [ROAM.x[0] + random() * (ROAM.x[1] - ROAM.x[0]), ROAM.y[0] + random() * (ROAM.y[1] - ROAM.y[0])];
}
function newWanderer(random = Math.random) {
  const [x, y] = somewhere(random);
  return { x, y, to: null, rest: random() * 3, left: false };
}

// A cat sits for a while, strolls somewhere new, and sits again.
function wander(cat, seconds, random = Math.random) {
  if (!cat.to) {
    cat.rest -= seconds;
    if (cat.rest > 0) return cat;
    cat.to = somewhere(random);
  }
  const dx = cat.to[0] - cat.x, dy = cat.to[1] - cat.y;
  const far = Math.hypot(dx, dy);
  const step = CAT_SPEED * seconds;
  if (far <= step) {
    Object.assign(cat, { x: cat.to[0], y: cat.to[1], to: null, rest: 1.5 + random() * 4 });
  } else {
    cat.x += dx / far * step;
    cat.y += dy / far * step;
    cat.left = dx < 0;
  }
  return cat;
}

// Furniture for the lobby. x and y are where it first appears, as % of the room.
const DECOR = [
  { id: 'plant', icon: '🌿', name: 'Plant', cost: 15, zone: 'floor', x: 8, y: 64 },
  { id: 'picture', icon: '🖼️', name: 'Painting', cost: 20, zone: 'wall', x: 38, y: 32 },
  { id: 'balloons', icon: '🎈', name: 'Balloons', cost: 25, zone: 'wall', x: 93, y: 40 },
  { id: 'clock', icon: '🕰️', name: 'Clock', cost: 30, zone: 'wall', x: 50, y: 14 },
  { id: 'yarn', icon: '🧶', name: 'Yarn ball', cost: 30, zone: 'floor', x: 30, y: 90 },
  { id: 'flowers', icon: '💐', name: 'Flowers', cost: 35, zone: 'floor', x: 60, y: 90 },
  { id: 'teddy', icon: '🧸', name: 'Teddy', cost: 40, zone: 'floor', x: 22, y: 70 },
  { id: 'sofa', icon: '🛋️', name: 'Comfy sofa', cost: 55, zone: 'floor', x: 20, y: 62 },
  { id: 'fishtank', icon: '🐠', name: 'Fish friend', cost: 60, zone: 'wall', x: 70, y: 46 },
  { id: 'fairy', icon: '🏮', name: 'Lanterns', cost: 70, zone: 'wall', x: 32, y: 10 },
  { id: 'rainbow', icon: '🌈', name: 'Rainbow', cost: 90, zone: 'wall', x: 70, y: 14 },
  { id: 'tower', icon: '🏰', name: 'Cat castle', cost: 150, zone: 'floor', x: 70, y: 68 },
  { id: 'shelfbooks', icon: '📚', name: 'Book shelf', cost: 30, zone: 'wall', x: 42, y: 18, width: 90, group: 'Shelves' },
  { id: 'shelfplants', icon: '🌿', name: 'Plant shelf', cost: 35, zone: 'wall', x: 66, y: 36, width: 90, group: 'Shelves' },
  { id: 'shelfcups', icon: '☕', name: 'Mug shelf', cost: 35, zone: 'wall', x: 40, y: 46, width: 90, group: 'Shelves' },
  { id: 'shelfjars', icon: '🍯', name: 'Pearl jar shelf', cost: 45, zone: 'wall', x: 84, y: 48, width: 90, group: 'Shelves' },
  { id: 'shelfcat', icon: '🐈', name: 'Napping cat shelf', cost: 80, zone: 'wall', x: 58, y: 22, width: 90, group: 'Shelves' },
  { id: 'cushion', icon: '🔶', name: 'Cushion', cost: 15, zone: 'floor', x: 44, y: 90, width: 40 },
  { id: 'rug', icon: '🔮', name: 'Paw rug', cost: 30, zone: 'floor', x: 34, y: 88, width: 130, layer: 1 },
  { id: 'catbed', icon: '🛏️', name: 'Cat bed', cost: 35, zone: 'floor', x: 30, y: 76, width: 66 },
  { id: 'lamp', icon: '💡', name: 'Tall lamp', cost: 40, zone: 'floor', x: 6, y: 70, width: 40 },
  { id: 'table', icon: '💺', name: 'Table and chairs', cost: 50, zone: 'floor', x: 66, y: 82, width: 90 },
  { id: 'cake', icon: '🍰', name: 'Cake counter', cost: 75, zone: 'floor', x: 56, y: 66, width: 70 },
  { id: 'stars', icon: '⭐', name: 'Wall stars', cost: 20, zone: 'wall', x: 58, y: 34, width: 70 },
  { id: 'bunting', icon: '🎏', name: 'Bunting', cost: 25, zone: 'wall', x: 50, y: 8, width: 190 },
  { id: 'hanging', icon: '🌿', name: 'Hanging plant', cost: 30, zone: 'wall', x: 95, y: 16, width: 44 },
  { id: 'mirror', icon: '✨', name: 'Mirror', cost: 45, zone: 'wall', x: 8, y: 40, width: 46 },
  { id: 'neon', icon: '😺', name: 'Neon cat sign', cost: 100, zone: 'wall', x: 80, y: 14, width: 74 },
];
const WALLS = { lilac: ['Lilac', 0], mint: ['Mint', 30], peach: ['Peach', 30], night: ['Starry night', 60] };
const FLOORS = { wood: ['Wood', 0], checker: ['Checkers', 30], clouds: ['Clouds', 60] };

// Wall things stay on the wall and floor things stay on the floor.
function keepInRoom(zone, x, y) {
  const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
  return [clamp(x, 6, 94), zone === 'wall' ? clamp(y, 8, 50) : clamp(y, 60, 92)];
}

const newSave = () =>
  ({ day: 1, coins: 0, owned: [], hidden: [], layout: {}, upgrades: {}, wall: 'lilac', floor: 'wood' });
const has = (save, id) => save.owned.includes(id);

function menu(save) {
  return {
    teas: Object.keys(TEAS).filter(t => t === 'black' || t === 'green' || has(save, t)),
    pearls: Object.keys(PEARLS).filter(p => p === 'brown' || has(save, p)),
  };
}

const choose = (list, random) => list[Math.floor(random() * list.length)];
const customersFor = day => Math.min(3 + day, 7);

function makeOrder(save, random = Math.random) {
  const { teas, pearls } = menu(save);
  return {
    tea: choose(teas, random),
    milk: choose(Object.keys(MILKS), random),
    sugar: choose(SUGARS, random),
    ice: Math.floor(random() * 4),
    pearls: choose([...pearls, ...pearls, 'none'], random),
  };
}

// How the pearls come out after boiling for `seconds`.
// Once ready they stay chewy, however long they are left.
const BOIL_SECONDS = 6;
const doneness = (seconds, boil = BOIL_SECONDS) => (seconds < boil ? 'crunchy' : 'chewy');

// Mark a finished cup against its order. Returns points out of 100 and what was off.
function judge(order, cup) {
  let points = 0;
  const notes = [];
  const mark = (ok, value, note) => { if (ok) points += value; else notes.push(note); };

  mark(cup.tea === order.tea, 25, 'wrong tea');
  mark(cup.milk === order.milk, 15, 'wrong milk');
  mark(Math.abs(cup.sugar - order.sugar) <= 8, 20,
    cup.sugar > order.sugar ? 'too sweet' : 'not sweet enough');
  mark(cup.ice === order.ice, 10, 'ice was off');
  const wanted = order.pearls === 'none';
  mark((cup.pearls || 'none') === order.pearls, 15, wanted ? 'no pearls, please' : 'wrong pearls');
  // Texture only counts if there are meant to be pearls and there are some.
  const textureOk = wanted ? !cup.pearls : cup.pearls && cup.texture === 'chewy';
  mark(textureOk, 5, cup.pearls ? `pearls were ${cup.texture}` : 'pearls missing');
  mark(cup.shaken, 10, 'not shaken');
  return { points, notes };
}

const starsFor = points => (points >= 95 ? 3 : points >= 70 ? 2 : 1);

// `pets` is how many cats were petted while this customer was here.
function payment(save, points, pets) {
  const price = 4 + starsFor(points) * 3;
  // Every decoration on show adds a coin, up to eight.
  const decor = DECOR.filter(i => has(save, i.id) && !save.hidden.includes(i.id)).length;
  const tip = points >= 70 ? 4 + Math.min(decor, 8) + pets * 2 + perks(save).tip : 0;
  return price + tip;
}
