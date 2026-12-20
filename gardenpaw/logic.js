// Pure garden rules: no DOM. Days only pass when you press "Next day", so there is never a rush.
const PLANTS = {
  daisy: { name: 'Daisy', cost: 4, days: 2, worth: 10 },
  mushroom: { name: 'Mushroom', cost: 5, days: 2, worth: 12 },
  clover: { name: 'Lucky clover', cost: 6, days: 2, worth: 14 },
  strawberry: { name: 'Strawberry', cost: 8, days: 3, worth: 22 },
  tulip: { name: 'Tulip', cost: 10, days: 3, worth: 27 },
  carrot: { name: 'Carrot', cost: 12, days: 3, worth: 31 },
  sunflower: { name: 'Sunflower', cost: 14, days: 4, worth: 42 },
  lavender: { name: 'Lavender', cost: 16, days: 4, worth: 48 },
  blueberry: { name: 'Blueberry', cost: 18, days: 4, worth: 52 },
  pumpkin: { name: 'Pumpkin', cost: 22, days: 5, worth: 70 },
  tomato: { name: 'Tomato', cost: 26, days: 5, worth: 80 },
  cactus: { name: 'Cuddly cactus', cost: 30, days: 5, worth: 90 },
  watermelon: { name: 'Watermelon', cost: 34, days: 6, worth: 125 },
  rose: { name: 'Rainbow rose', cost: 40, days: 6, worth: 150 },
  moonflower: { name: 'Moonflower', cost: 55, days: 6, worth: 190 },
  blossom: { name: 'Cherry blossom', cost: 70, days: 7, worth: 260 },
  crystal: { name: 'Crystal tulip', cost: 90, days: 7, worth: 360 },
  cloud: { name: 'Dream cloud', cost: 120, days: 8, worth: 520 },
};
const UPGRADES = {
  sprinkler: { icon: '🚿', name: 'Sprinkler', about: 'Waters every plant for you', prices: [70] },
  compost: { icon: '🌱', name: 'Compost', about: 'Plants grow a day sooner', prices: [50, 140] },
  cart: { icon: '🛒', name: 'Flower cart', about: 'Sell things for more', prices: [40, 110] },
};
const PLOT_PRICES = [15, 25, 40, 60, 85, 120, 160, 200];       // each extra patch of soil
const FIRST_PLOTS = 4;
const RAIN = .25;                                              // chance of a rainy day

const level = (state, id) => state.upgrades[id] || 0;
const daysFor = (state, id) => Math.max(1, PLANTS[id].days - level(state, 'compost'));
const worthOf = (state, id) => Math.round(PLANTS[id].worth * (1 + .2 * level(state, 'cart')));
const ripe = (state, plot) => !!plot.plant && plot.grown >= daysFor(state, plot.plant);

function newGarden() {
  return { day: 1, coins: 10, plots: Array.from({ length: FIRST_PLOTS }, () => ({ plant: null, grown: 0, watered: false })),
    upgrades: {}, picked: {}, weather: 'sun' };
}

function plant(state, at, id) {
  const plot = state.plots[at];
  if (!plot || plot.plant || !PLANTS[id] || state.coins < PLANTS[id].cost) return false;
  state.coins -= PLANTS[id].cost;
  state.plots[at] = { plant: id, grown: 0, watered: level(state, 'sprinkler') > 0 };
  return true;
}
function water(state, at) {
  const plot = state.plots[at];
  if (!plot || !plot.plant || plot.watered || ripe(state, plot)) return false;
  plot.watered = true;
  return true;
}
function harvest(state, at) {
  const plot = state.plots[at];
  if (!plot || !ripe(state, plot)) return 0;
  const coins = worthOf(state, plot.plant);
  state.coins += coins;
  state.picked[plot.plant] = (state.picked[plot.plant] || 0) + 1;
  state.plots[at] = { plant: null, grown: 0, watered: false };
  return coins;
}

// Night falls: thirsty plants wait, watered ones grow. Returns what happened.
function nextDay(state, random = Math.random) {
  const rain = random() < RAIN;
  let gift = 0;
  state.plots.forEach(plot => {
    if (!plot.plant) return;
    if ((plot.watered || rain || level(state, 'sprinkler')) && plot.grown < daysFor(state, plot.plant)) plot.grown++;
    plot.watered = level(state, 'sprinkler') > 0;
  });
  // A kind cat brings a few coins if there's nothing growing and no money for seeds.
  const cheapest = Math.min(...Object.keys(PLANTS).map(id => PLANTS[id].cost));
  if (state.coins < cheapest && !state.plots.some(p => p.plant)) { gift = cheapest; state.coins += gift; }
  state.day++;
  state.weather = rain ? 'rain' : 'sun';
  return { rain, gift };
}

function buyUpgrade(state, id) {
  const price = UPGRADES[id].prices[level(state, id)];
  if (price === undefined || state.coins < price) return false;
  state.coins -= price;
  state.upgrades[id] = level(state, id) + 1;
  if (id === 'sprinkler') state.plots.forEach(p => { p.watered = true; });
  return true;
}
const plotPrice = state => PLOT_PRICES[state.plots.length - FIRST_PLOTS];
function buyPlot(state) {
  const price = plotPrice(state);
  if (price === undefined || state.coins < price) return false;
  state.coins -= price;
  state.plots.push({ plant: null, grown: 0, watered: level(state, 'sprinkler') > 0 });
  return true;
}
