(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  for (let level = 1; level <= 30; level++) {
    const o = order(level);
    check(o.length === layersFor(level) && o[o.length - 1].top <= 90, 'layers fit ' + level);
    check(o.every((l, i) => !i || (l.top - o[i - 1].top >= 9 && l.kind !== o[i - 1].kind)), 'layers can be told apart ' + level);
  }
  check(rate(50, 50) === 3 && rate(55, 50) === 2 && rate(40, 50) === 1 && rate(70, 50) === 0, 'marks');
  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
