(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  for (let level = 1; level <= 30; level++) {
    const t = makeTarget(level);
    check(t.length === slotsFor(level) && t.every(k => TOPPINGS.slice(0, kindsFor(level)).includes(k)), 'target ' + level);
    check(new Set(t).size > 1, 'more than one kind ' + level);
  }
  check(wrongSlots(['cherry', 'star'], ['cherry']).join() === '1' && !wrongSlots(['star'], ['star']).length, 'checking');
  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
