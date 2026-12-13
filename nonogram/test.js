// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  check(same(cluesFor([1, 1, 2, 1, 0]), [2, 1]), 'cluesFor');
  check(same(solveLine([0, 0, 0, 0, 0], [3]), [0, 0, 1, 0, 0]), 'overlap');
  check(same(solveLine([0, 0, 0], []), [2, 2, 2]), 'empty clue');
  check(same(solveLine([1, 0, 0, 0], [2]), [1, 1, 2, 2]), 'anchored run');
  check(solveLine([1, 0, 1], [1]) === null, 'contradiction');
  check(!isLineSolvable(parsePicture(['#.', '.#'])), 'ambiguous puzzle rejected');

  for (const p of PICTURES) {
    check(p.rows.every(r => r.length === p.rows[0].length), p.id + ' row widths');
    const grid = parsePicture(p.rows);
    const { rows, cols } = cluesForGrid(grid);
    const result = solvePuzzle(rows, cols);
    check(result.solved && same(result.grid, grid), p.id + ' solvable without guessing');
  }

  for (const size of [5, 10, 15]) {
    const start = Date.now();
    for (let i = 0; i < 20; i++) check(isLineSolvable(randomPuzzle(size)), 'random ' + size);
    print(`random ${size}x${size}: ${(Date.now() - start) / 20} ms avg`);
  }

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
