// Pure coffee rules: no DOM. A drink is a few short steps. Tap steps need several taps;
// pour steps are played by holding the button and letting go inside the green zone.
const STEPS = {
  grind: ['⚙️', 'Grind beans', 'tap', 6],  brew:  ['🫖', 'Pour hot water', 'pour', 0],
  sugar: ['🍬', 'Add sugar', 'tap', 2],    milk:  ['🥛', 'Pour milk', 'pour', 0],
  froth: ['🌀', 'Froth', 'tap', 5],        ice:   ['🧊', 'Add ice', 'tap', 3],
  fish:  ['🐟', 'Fish sprinkles', 'tap', 2], paw: ['🐾', 'Paw stamp', 'tap', 1],
  serve: ['🛎️', 'Serve!', 'tap', 1],
};

const DRINKS = ['Black coffee', 'Sweet coffee', 'Latte', 'Fishy latte', 'Iced latte', 'Fancy iced fishy latte'];

function recipeFor(level) {
  const kind = Math.min(DRINKS.length - 1, Math.floor((level - 1) / 2));
  const steps = ['grind', 'brew'];
  if (kind === 1) steps.push('sugar');
  if (kind === 2 || kind === 3) steps.push('milk', 'froth');
  if (kind >= 4) steps.push('milk', 'ice');
  if (kind === 3 || kind === 5) steps.push('fish');
  if (level >= 12) steps.push('paw');
  steps.push('serve');
  return { name: DRINKS[kind], steps };
}

const isPour = id => STEPS[id][2] === 'pour';
const tapsNeeded = id => isPour(id) ? 1 : STEPS[id][3];
const totalTaps = steps => steps.reduce((n, id) => n + tapsNeeded(id), 0);
const starsFor = mistakes => mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;

// One tap on `id`, given the recipe so far. Returns the new position, or null for a mistake.
function tap(steps, pos, id) {
  if (pos.step >= steps.length || steps[pos.step] !== id) return null;
  const taps = pos.taps + 1;
  return taps >= tapsNeeded(id) ? { step: pos.step + 1, taps: 0 } : { step: pos.step, taps };
}

// The green zone for a pour, in percent of the mug. `roll` is 0..1. Zones shrink as levels rise.
function pourZone(level, roll, extra) {
  const width = Math.max(12, 30 - level * 1.5) + (extra || 0) * 5;
  const from = 45 + roll * (92 - width - 45);
  return { from, to: from + width };
}
const pourHit = (fill, zone) => fill >= zone.from && fill <= zone.to;
