// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };

  check(neighbours(0, 3, 3).length === 3 && neighbours(4, 3, 3).length === 8, 'neighbours');
  // Two hidden squares, one cat, nothing to tell them apart: must be a guess.
  check(!isSolvable({ width: 2, height: 3, cats: new Set([4]) }, 0), 'guess detected');

  for (const [size, count] of [[6, 5], [9, 10], [12, 24]]) {
    const start = Date.now();
    for (let n = 0; n < 30; n++) {
      const first = Math.floor(Math.random() * size * size);
      const field = makeField(size, size, count, first);
      check(field.cats.size === count, 'cat count ' + size);
      check(!field.cats.has(first) && countNear(field, first) === 0, 'safe first tap ' + size);
      check(isSolvable(field, first), 'solvable ' + size);
    }
    print(`${size}x${size}: ${((Date.now() - start) / 30).toFixed(1)} ms avg`);
  }

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
