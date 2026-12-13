// Pure game logic: no DOM access. Squares are numbered 0 .. width*height-1.
function neighbours(i, width, height) {
  const x = i % width;
  const y = Math.floor(i / width);
  const out = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      if ((dx || dy) && nx >= 0 && nx < width && ny >= 0 && ny < height) out.push(ny * width + nx);
    }
  }
  return out;
}

const countNear = (field, i) =>
  neighbours(i, field.width, field.height).filter(j => field.cats.has(j)).length;

// Open a square, spreading outwards from squares with no cats nearby.
function openFrom(field, start, opened) {
  const queue = [start];
  while (queue.length) {
    const i = queue.pop();
    if (opened.has(i) || field.cats.has(i)) continue;
    opened.add(i);
    if (countNear(field, i) === 0) queue.push(...neighbours(i, field.width, field.height));
  }
}

// What can be proved from the visible numbers? `known` holds cats already located.
// Only uses information the player can see (plus the total number of cats).
function deduce(field, opened, known) {
  const { width, height } = field;
  const hidden = i => !opened.has(i) && !known.has(i);
  const clues = [];
  for (const i of opened) {
    const near = neighbours(i, width, height);
    const squares = near.filter(hidden);
    if (squares.length) {
      clues.push({ squares, count: countNear(field, i) - near.filter(j => known.has(j)).length });
    }
  }
  const rest = [];
  for (let i = 0; i < width * height; i++) if (hidden(i)) rest.push(i);
  if (rest.length) clues.push({ squares: rest, count: field.cats.size - known.size });

  const safe = new Set();
  const cats = new Set();
  const settle = (squares, count) => {
    if (count === 0) squares.forEach(i => safe.add(i));
    else if (count === squares.length) squares.forEach(i => cats.add(i));
  };
  for (const a of clues) {
    settle(a.squares, a.count);
    // If one clue's squares sit inside another's, the difference is a clue too.
    for (const b of clues) {
      if (a.squares.length >= b.squares.length) continue;
      if (!a.squares.every(i => b.squares.includes(i))) continue;
      settle(b.squares.filter(i => !a.squares.includes(i)), b.count - a.count);
    }
  }
  return { safe, cats };
}

function isSolvable(field, first) {
  const opened = new Set();
  const known = new Set();
  openFrom(field, first, opened);
  while (opened.size < field.width * field.height - field.cats.size) {
    const { safe, cats } = deduce(field, opened, known);
    if (!safe.size && !cats.size) return false;
    cats.forEach(i => known.add(i));
    safe.forEach(i => openFrom(field, i, opened));
  }
  return true;
}

// Hide the cats after the first tap: that tap opens a clear patch,
// and the rest can be worked out without guessing.
function makeField(width, height, count, first, random = Math.random) {
  const keepClear = new Set([first, ...neighbours(first, width, height)]);
  const spots = [];
  for (let i = 0; i < width * height; i++) if (!keepClear.has(i)) spots.push(i);
  for (;;) {
    for (let i = 0; i < count; i++) {
      const j = i + Math.floor(random() * (spots.length - i));
      [spots[i], spots[j]] = [spots[j], spots[i]];
    }
    const field = { width, height, cats: new Set(spots.slice(0, count)) };
    if (isSolvable(field, first)) return field;
  }
}
