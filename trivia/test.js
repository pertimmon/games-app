(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  Object.keys(TOPICS).forEach(t => {
    check(QUESTIONS[t].length >= ROUND, t + ' has enough questions');
    QUESTIONS[t].forEach(q => check(q.length === 5 && new Set(q.slice(1)).size === 4, 'four different answers: ' + q[0]));
  });
  Object.keys(TOPICS).concat('mix').forEach(t => {
    const r = makeRound(t);
    check(r.length === ROUND && new Set(r.map(q => q.ask)).size === ROUND && r.every(q => q.options.includes(q.right)), 'round ' + t);
  });
  check(starsFor(8) === 3 && starsFor(6) === 2 && starsFor(4) === 1 && starsFor(3) === 0, 'stars');
  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
