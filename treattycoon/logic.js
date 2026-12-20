// Pure game logic: no DOM access. An idle game: bake treats, buy helpers, and they keep baking.
const BUILDINGS = [
  { id: 'oven',    icon: '🔥', name: 'Tiny oven',     base: 15,        rate: .2 },
  { id: 'helper',  icon: '🐱', name: 'Helper kitten', base: 100,       rate: 1 },
  { id: 'shop',    icon: '🏪', name: 'Treat shop',    base: 1100,      rate: 8 },
  { id: 'factory', icon: '🏭', name: 'Treat factory', base: 12000,     rate: 47 },
  { id: 'moon',    icon: '🌙', name: 'Moon bakery',   base: 130000,    rate: 260 },
  { id: 'dragon',  icon: '🐉', name: 'Dragon oven',   base: 1400000,   rate: 1400 },
];
const GROWTH = 1.15;

// Upgrades are bought once. 'tap' ones multiply treats per tap, 'building' ones multiply what one kind of building makes,
// and 'all' ones multiply everything.
const UPGRADES = [
  { id: 'tap1',    icon: '👆', name: 'Soft paws',       about: 'Tapping makes twice as many treats',      cost: 100,       kind: 'tap',      mult: 2, need: { taps: 20 } },
  { id: 'tap2',    icon: '💪', name: 'Strong paws',     about: 'Tapping makes twice as many treats',      cost: 1500,      kind: 'tap',      mult: 2, need: { taps: 150 } },
  { id: 'oven1',   icon: '🔥', name: 'Hotter ovens',    about: 'Tiny ovens make twice as many',            cost: 200,       kind: 'building', target: 'oven',    mult: 2, need: { oven: 5 } },
  { id: 'helper1', icon: '🧁', name: 'Tiny aprons',     about: 'Helper kittens bake twice as fast',       cost: 1000,      kind: 'building', target: 'helper',  mult: 2, need: { helper: 5 } },
  { id: 'shop1',   icon: '🎀', name: 'Fancy ribbons',   about: 'Treat shops sell twice as much',          cost: 11000,     kind: 'building', target: 'shop',    mult: 2, need: { shop: 5 } },
  { id: 'factory1',icon: '⚙️', name: 'Gold gears',      about: 'Treat factories work twice as hard',      cost: 120000,    kind: 'building', target: 'factory', mult: 2, need: { factory: 5 } },
  { id: 'all1',    icon: '⭐', name: 'Star sprinkles',  about: 'Everything makes 25% more treats',        cost: 5000,      kind: 'all',      mult: 1.25, need: { total: 2000 } },
  { id: 'all2',    icon: '🌈', name: 'Rainbow icing',   about: 'Everything makes 50% more treats',        cost: 250000,    kind: 'all',      mult: 1.5, need: { total: 100000 } },
];

const OFFLINE_CAP = 8 * 3600;      // seconds of treats earned while away
const OFFLINE_RATE = .5;           // away bakers work at half speed

const newState = () => ({ treats: 0, total: 0, taps: 0, owned: {}, bought: {}, golden: 0, saved: 0 });

const count = (s, id) => s.owned[id] || 0;
const cost = (id, owned) => Math.ceil(BUILDINGS.find(b => b.id === id).base * Math.pow(GROWTH, owned));
const nextCost = (s, id) => cost(id, count(s, id));

const multiplier = (s, filter) =>
  UPGRADES.filter(u => s.bought[u.id] && filter(u)).reduce((m, u) => m * u.mult, 1);

function perTap(s) {
  return Math.round(multiplier(s, u => u.kind === 'tap') * multiplier(s, u => u.kind === 'all') * 100) / 100 +
    perSecond(s) * .02;
}

function perSecond(s) {
  const all = multiplier(s, u => u.kind === 'all');
  return BUILDINGS.reduce((sum, b) =>
    sum + count(s, b.id) * b.rate * multiplier(s, u => u.kind === 'building' && u.target === b.id), 0) * all;
}

function earn(s, n) {
  s.treats += n;
  s.total += n;
}

const tick = (s, seconds) => earn(s, perSecond(s) * seconds);

function tap(s) {
  const n = perTap(s);
  s.taps++;
  earn(s, n);
  return n;
}

function buy(s, id) {
  const price = nextCost(s, id);
  if (s.treats < price) return false;
  s.treats -= price;
  s.owned[id] = count(s, id) + 1;
  return true;
}

// An upgrade shows up once its condition is met and stays until bought.
function visible(s, u) {
  if (s.bought[u.id]) return false;
  return Object.keys(u.need).every(k => (k === 'taps' ? s.taps : k === 'total' ? s.total : count(s, k)) >= u.need[k]);
}
const available = s => UPGRADES.filter(u => visible(s, u));

function buyUpgrade(s, id) {
  const u = UPGRADES.find(x => x.id === id);
  if (!u || !visible(s, u) || s.treats < u.cost) return false;
  s.treats -= u.cost;
  s.bought[id] = true;
  return true;
}

// A lucky golden treat is worth a few minutes of baking (at least 20 treats).
function goldenTreat(s) {
  const n = Math.max(20, perSecond(s) * 120);
  earn(s, n);
  s.golden++;
  return n;
}

// Treats made while the game was closed.
function offline(s, now) {
  const away = Math.max(0, Math.min(OFFLINE_CAP, (now - (s.saved || now)) / 1000));
  const n = perSecond(s) * away * OFFLINE_RATE;
  if (n > 0) earn(s, n);
  return { seconds: away, treats: n };
}

function format(n) {
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : String(Math.floor(n));
  const names = ['K', 'M', 'B', 'T', 'Qa'];
  let i = -1;
  while (n >= 1000 && i < names.length - 1) { n /= 1000; i++; }
  return (n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : Math.floor(n)) + names[i];
}
