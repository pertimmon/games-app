// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  const fresh = () => { const s = newState(13); s.tuna = [0, 0]; return s; };

  let s = fresh();
  turn(s, 'left');
  check(!s.turns.length, 'no doubling back');

  s.tuna = [s.cat[0][0] + 1, s.cat[0][1]];
  check(step(s) && s.cat.length === 4 && s.eaten === 1, 'eating grows the cat');
  check(!s.cat.some(p => samePlace(p, s.tuna)), 'tuna not under cat');

  s = fresh();
  for (let i = 0; i < 13; i++) step(s);
  check(!s.over && samePlace(s.cat[0], [6, 6]), 'wraps round');

  // Chasing the tail tip is allowed; hitting the body is not.
  s = fresh();
  s.cat = [[5, 5], [5, 6], [4, 6], [4, 5]]; s.dir = 'up';
  turn(s, 'left'); step(s);
  check(!s.over, 'can follow tail');
  s = fresh();
  s.cat = [[5, 5], [5, 6], [4, 6], [4, 5], [3, 5]]; s.dir = 'up';
  turn(s, 'left'); step(s);
  check(s.over, 'bumping the body ends it');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
