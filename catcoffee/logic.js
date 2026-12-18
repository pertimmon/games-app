// Pure coffee rules: no DOM. A drink is a long list of steps; some steps need several taps.
const STEPS = {
  fill:    ['🚰', 'Fill kettle', 1],   boil:   ['🔥', 'Boil water', 1],    beans:  ['🫘', 'Scoop beans', 3],
  grind:   ['⚙️', 'Grind beans', 6],   filter: ['📄', 'Fold filter', 1],   rinse:  ['💧', 'Rinse filter', 1],
  mug:     ['🏺', 'Warm the mug', 1],  grounds:['☕', 'Add grounds', 1],    bloom:  ['🌊', 'Bloom pour', 1],
  pour:    ['🫖', 'Slow pour', 4],     wait:   ['⏳', 'Wait a bit', 1],     toss:   ['🗑️', 'Toss filter', 1],
  milk:    ['🥛', 'Pour milk', 1],     heat:   ['♨️', 'Heat milk', 1],      froth:  ['🌀', 'Froth milk', 5],
  mix:     ['🥄', 'Add milk to mug', 1], art:  ['🎨', 'Latte art', 1],      fish:   ['🐟', 'Fish sprinkles', 2],
  sugar:   ['🍬', 'Add sugar', 1],     ice:    ['🧊', 'Add ice', 3],        stir:   ['🌪️', 'Stir', 3],
  paw:     ['🐾', 'Paw stamp', 1],     serve:  ['🛎️', 'Serve!', 1],
};

const DRINKS = ['Black coffee', 'Sweet coffee', 'Latte', 'Fishy latte', 'Iced latte', 'Fancy iced fishy latte'];

// Every drink starts with the same long brew. Higher levels add more.
const BREW = ['fill', 'boil', 'beans', 'grind', 'filter', 'rinse', 'mug', 'grounds', 'bloom', 'pour', 'wait', 'toss'];

function recipeFor(level) {
  const kind = Math.min(DRINKS.length - 1, Math.floor((level - 1) / 2));
  const steps = BREW.slice();
  if (kind === 1) steps.push('sugar', 'stir');
  if (kind >= 2) steps.push('milk', 'heat', 'froth', 'mix', 'art');
  if (kind === 3 || kind === 5) steps.push('fish');
  if (kind >= 4) steps.push('ice', 'stir');
  if (level >= 12) steps.push('paw');
  steps.push('serve');
  return { name: DRINKS[kind], steps };
}

const tapsNeeded = id => STEPS[id][2];
const totalTaps = steps => steps.reduce((n, id) => n + tapsNeeded(id), 0);
const starsFor = mistakes => mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;

// One tap on `id`, given the recipe so far. Returns the new position, or null for a mistake.
function tap(steps, pos, id) {
  if (pos.step >= steps.length || steps[pos.step] !== id) return null;
  const taps = pos.taps + 1;
  return taps >= tapsNeeded(id) ? { step: pos.step + 1, taps: 0 } : { step: pos.step, taps };
}
