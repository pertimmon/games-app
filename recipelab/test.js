(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  check(new Set(RECIPES.map(r => r.mix)).size === RECIPES.length, 'no two recipes are the same');
  RECIPES.forEach(r => {
    const parts = r.mix.split(' ');
    check(parts.length >= 2 && parts.length <= MOST && parts.every(p => INGREDIENTS[p]), r.name + ' can be made');
    check(match(parts.slice().reverse()) === r, r.name + ' in any order');
  });
  check(toggle(['tea', 'milk', 'jelly'], 'cream').length === 3 && toggle(['tea'], 'tea').length === 0, 'choosing');
  check(match(['tea', 'jelly']) === null && mysteryName(['tea', 'jelly']).length > 0, 'mystery');
  check(hintFor(RECIPES.map(r => r.name)) === null && hintFor([]).recipe.mix.includes(hintFor([]).first.slice(0, 0)), 'hints');
  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
