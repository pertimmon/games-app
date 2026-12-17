// Pure decorating rules: no DOM.
const TOPPINGS = ['cherry', 'strawberry', 'heart', 'star', 'cookie', 'flower'];
// Places on a drink that can be decorated, in a 200 by 260 picture.
const SPOTS = [[100, 62], [66, 78], [134, 78], [100, 172], [70, 140], [130, 140], [100, 216]];

const slotsFor = level => Math.min(SPOTS.length, 2 + Math.ceil(level / 2));
const kindsFor = level => Math.min(TOPPINGS.length, 2 + Math.ceil(level / 2));

// The drink to copy: one topping for each slot.
function makeTarget(level, random = Math.random) {
  const kinds = TOPPINGS.slice(0, kindsFor(level));
  const target = Array.from({ length: slotsFor(level) }, () => kinds[Math.floor(random() * kinds.length)]);
  if (target.every(t => t === target[0])) target[0] = kinds.find(k => k !== target[0]);
  return target;
}

// Which slots don't match yet.
const wrongSlots = (target, mine) => target.map((t, i) => (mine[i] === t ? -1 : i)).filter(i => i >= 0);
