(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  for (let level = 1; level <= 30; level++) {
    const r = recipeFor(level);
    check(r.steps.every(id => STEPS[id]), 'known steps ' + level);
    check(r.steps.length >= 13 && r.steps[r.steps.length - 1] === 'serve', 'long and ends in serve ' + level);
  }
  check(recipeFor(1).steps.length < recipeFor(12).steps.length, 'harder drinks have more steps');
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
