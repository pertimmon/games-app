// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Can these lamps all be turned off?
  const lampsSolvable = lamps => Array.from({ length: 512 }, (_, m) => m).some(m => {
    const copy = lamps.slice();
    for (let i = 0; i < 9; i++) if (m >> i & 1) flipLamp(copy, i);
    return copy.every(on => !on);
  });
  // Every sliding arrangement reachable from the finished one.
  const reachable = new Set(['123456780']);
  const queue = [[1, 2, 3, 4, 5, 6, 7, 8, 0]];
  for (let q = 0; q < queue.length; q++) for (let i = 0; i < 9; i++) {
    const t = queue[q].slice();
    if (slide(t, i) && !reachable.has(t.join(''))) { reachable.add(t.join('')); queue.push(t); }
  }
  for (let round = 0; round < 300; round++) {
    const hard = 1 + round % 5;
    for (const kind of KINDS) {
      const p = makePuzzle(kind, hard, random);
      const what = `${kind} ${hard}`;
      if (kind === 'slide') check(!slid(p.tiles) && reachable.has(p.tiles.join('')), what);
      if (kind === 'lamps') check(p.lamps.some(on => on) && lampsSolvable(p.lamps), what);
      if (kind === 'odd') check(p.common !== p.odd && p.at >= 0 && p.at < p.side * p.side, what);
      if (kind === 'pattern') check(p.options.includes(p.answer) && new Set(p.options).size === 4, what);
      if (kind === 'count') check(p.pile.filter(x => x === p.find).length === p.answer && p.options.includes(p.answer) &&
        new Set(p.options).size === 4, what);
      if (kind === 'sums') check(p.options.includes(p.answer) && new Set(p.options).size === 4, what);
      if (kind === 'pairs') check(p.cards.every(c => p.cards.filter(d => d === c).length === 2), what);
      if (kind === 'maze') {
        const seen = new Set([0]), list = [0];
        for (let i = 0; i < list.length; i++) for (const n of p.open[list[i]]) if (!seen.has(n)) { seen.add(n); list.push(n); }
        check(seen.has(p.goal) && seen.size === p.side * p.side, what);
      }
    }
  }
  const bag = [];
  let last = null;
  const kinds = [];
  for (let i = 0; i < 160; i++) { last = nextKind(bag, last, random); kinds.push(last); }
  check(kinds.every((k, i) => k !== kinds[i - 1]), 'no puzzle twice running');
  check(new Set(kinds.slice(0, 8)).size === 8, 'all eight come round');
  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
