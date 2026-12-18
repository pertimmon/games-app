(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  for (let level = 1; level <= 30; level++) {
    const r = recipeFor(level);
    check(r.steps.every(id => STEPS[id]), 'known steps ' + level);
    check(r.steps.length >= 3 && r.steps.length <= 8 && r.steps[r.steps.length - 1] === 'serve', 'short and ends in serve ' + level);
    check(r.steps.some(isPour), 'has a pour ' + level);
    for (const roll of [0, .5, 1]) { const z = pourZone(level, roll, 0); check(z.from >= 45 && z.to <= 92 && z.to > z.from, 'zone fits ' + level); }
  }
  check(recipeFor(1).steps.length < recipeFor(12).steps.length, 'harder drinks have more steps');
  check(recipeFor(1).steps.length === 3, 'first drink is tiny');
  check(pourHit(60, { from: 55, to: 70 }) && !pourHit(80, { from: 55, to: 70 }), 'pour hit');
  // Playing a whole recipe perfectly finishes it, and a wrong tap is a mistake.
  const r = recipeFor(5);
  let pos = { step: 0, taps: 0 }, count = 0;
  check(tap(r.steps, pos, 'serve') === null, 'wrong step refused');
  while (pos.step < r.steps.length) { pos = tap(r.steps, pos, r.steps[pos.step]); count++; check(pos, 'tap ok'); }
  check(count === totalTaps(r.steps), 'tap count');
  check(starsFor(0) === 3 && starsFor(2) === 2 && starsFor(5) === 1, 'stars');
  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
