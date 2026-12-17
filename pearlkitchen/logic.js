// Pure kitchen rules: no DOM.
const FLAVOURS = { brown: { name: 'Brown sugar', colour: '#6a3a1e' }, pink: { name: 'Strawberry', colour: '#e8356f' },
  mango: { name: 'Mango', colour: '#ffa81f' } };
const INGREDIENTS = { flour: 'Tapioca flour', water: 'Hot water', sugar: 'Sugar' };
const PEARLS = 6;
const STIRS = 8;
const GOOD_SIZE = 20;          // the circle to fill when rolling
const BOIL_SECONDS = 5;

// `gear` can make the kitchen quicker: fewer stirs, shorter boiling, and more pearls in a batch.
const newBatch = (gear = {}) => ({ step: 'flavour', flavour: null, added: [], stirs: 0, sizes: [], rolling: 0, boiled: 0,
  stirsNeeded: STIRS - (gear.stirs || 0), boilTime: BOIL_SECONDS - (gear.boil || 0), count: PEARLS + (gear.pearls || 0) });

// 3 for spot on, 2 for close, 1 for any other pearl.
const rate = size => (Math.abs(size - GOOD_SIZE) <= 2.5 ? 3 : Math.abs(size - GOOD_SIZE) <= 5.5 ? 2 : 1);
const starsFor = sizes => Math.round(sizes.reduce((sum, s) => sum + rate(s), 0) / sizes.length);

function choose(batch, flavour) {
  if (batch.step !== 'flavour' || !FLAVOURS[flavour]) return;
  batch.flavour = flavour;
  batch.step = 'add';
}
function add(batch, what) {
  if (batch.step !== 'add' || batch.added.includes(what) || !INGREDIENTS[what]) return;
  batch.added.push(what);
  if (batch.added.length === Object.keys(INGREDIENTS).length) batch.step = 'stir';
}
function stir(batch) {
  if (batch.step === 'stir' && ++batch.stirs >= batch.stirsNeeded) batch.step = 'roll';
}
// Let go of a pearl of this size. Tiny slips of the finger don't count.
function roll(batch, size) {
  if (batch.step !== 'roll' || size < 8) return false;
  batch.sizes.push(size);
  if (batch.sizes.length === batch.count) batch.step = 'boil';
  return true;
}
function boil(batch, seconds) {
  if (batch.step !== 'boil') return;
  batch.boiled = Math.min(batch.boilTime, batch.boiled + seconds);
}
// Scooping early does nothing: the pearls are still hard. They never overcook.
function scoop(batch) {
  if (batch.step !== 'boil' || batch.boiled < batch.boilTime) return false;
  batch.step = 'syrup';
  return true;
}
function syrup(batch) {
  if (batch.step === 'syrup') batch.step = 'done';
}
