// Pure pouring rules: no DOM. A cup is filled from 0 to 100.
const LIQUIDS = [['Milk tea', '#d9a066'], ['Strawberry', '#ff8fb8'], ['Mango', '#ffc04d'], ['Taro', '#b79ae8'],
  ['Matcha', '#a8d672'], ['Milk', '#fff4dd'], ['Blue soda', '#8fd6ff']];

const layersFor = level => Math.min(5, 1 + Math.ceil(level / 2));
const speedFor = level => Math.min(42, 20 + level * 2);          // how fast it pours

// The order: layers from the bottom up, each ending at `top`.
function order(level, random = Math.random) {
  const count = layersFor(level);
  const weights = Array.from({ length: count }, () => 1 + random());
  const all = weights.reduce((a, b) => a + b, 0);
  let top = 0, last = -1;
  return weights.map(w => {
    top += w / all * 88;
    let kind;
    do kind = Math.floor(random() * LIQUIDS.length); while (kind === last);
    last = kind;
    return { kind, top: Math.round(top) };
  });
}

// How close the layer ended to its line.
const rate = (level, target, slack = 0) => {
  const off = Math.max(0, Math.abs(level - target) - slack);
  return off <= 2.5 ? 3 : off <= 6 ? 2 : off <= 12 ? 1 : 0;
};
