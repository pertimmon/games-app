// Pure lab rules: no DOM.
const INGREDIENTS = { tea: ['Black tea', '#8a4b25'], milk: ['Milk', '#fff4dd'], strawberry: ['Strawberry', '#ff6b9d'],
  mango: ['Mango', '#ffb000'], taro: ['Taro', '#9b72cf'], matcha: ['Matcha', '#6fae4a'], chocolate: ['Chocolate', '#6a3a1e'],
  pearls: ['Boba pearls', '#3b2012'], jelly: ['Jelly', '#5ae0c0'], cream: ['Cream', '#fffdf6'],
  peach: ['Peach', '#ffb38a'], lychee: ['Lychee', '#f5d6e6'], coconut: ['Coconut', '#f4efe6'], honey: ['Honey', '#e8a317'] };
const MOST = 3;
const RECIPES = [
  ['Classic Milk Tea', 'tea milk'], ['Original Boba', 'tea milk pearls'], ['Strawberry Milk', 'strawberry milk'],
  ['Pink Kitten', 'strawberry milk pearls'], ['Mango Sunshine', 'mango tea'], ['Tropical Paw', 'mango jelly'],
  ['Purple Cloud', 'taro milk cream'], ['Taro Boba', 'taro milk pearls'], ['Matcha Latte', 'matcha milk'],
  ['Forest Fluff', 'matcha milk cream'], ['Hot Cocoa Cat', 'chocolate milk cream'], ['Choco Boba', 'chocolate milk pearls'],
  ['Berry Choc Dream', 'chocolate strawberry cream'], ['Fruit Party', 'strawberry mango jelly'], ['Snow Whiskers', 'milk cream pearls'],
  ['Sunset Sip', 'mango strawberry tea'], ['Jelly Garden', 'matcha jelly'], ['Galaxy Fizz', 'taro jelly pearls'],
  // ---- a few more ----
  ['Peach Tea', 'peach tea'], ['Peachy Milk', 'peach milk'], ['Lychee Cloud', 'lychee cream'], ['Lychee Jelly Tea', 'lychee jelly tea'],
  ['Coconut Dream', 'coconut milk'], ['Island Breeze', 'coconut mango pearls'], ['Honey Milk Tea', 'honey milk tea'], ['Golden Bee', 'honey mango'],
].map(([name, mix]) => ({ name, mix: mix.split(' ').sort().join(' ') }));

const match = chosen => RECIPES.find(r => r.mix === chosen.slice().sort().join(' ')) || null;

// Choose or un-choose an ingredient, up to three.
function toggle(chosen, id) {
  if (chosen.includes(id)) return chosen.filter(c => c !== id);
  return chosen.length < MOST ? chosen.concat(id) : chosen;
}

// One ingredient from a drink not yet found.
function hintFor(found, random = Math.random) {
  const left = RECIPES.filter(r => !found.includes(r.name));
  if (!left.length) return null;
  const recipe = left[Math.floor(random() * left.length)];
  const parts = recipe.mix.split(' ');
  return { recipe, first: parts[Math.floor(random() * parts.length)] };
}

function mysteryName(chosen) {
  const silly = ['Wobbly', 'Curious', 'Fizzy', 'Sleepy', 'Sparkly', 'Giggly'];
  const thing = ['Potion', 'Swirl', 'Puddle', 'Mix', 'Surprise'];
  const n = chosen.join('').length;
  return `${silly[n % silly.length]} ${thing[(n + chosen.length) % thing.length]}`;
}
