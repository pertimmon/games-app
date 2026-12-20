// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };

  check(PEERS[0].length === 12 && !PEERS[0].includes(0), 'peers of corner');
  check(boxOf(0) === 0 && boxOf(2) === 0 && boxOf(3) === 1 && boxOf(6) === 0 && boxOf(12) === 2 && boxOf(35) === 5, 'boxes');

  const solved = makeSolved();
  check(solved.length === CELLS && isComplete(solved), 'solved grid is complete and clash free');

  const broken = solved.slice();
  broken[1] = broken[0];
  check(clashes(broken).has(0) && clashes(broken).has(1) && !isComplete(broken), 'clash detected');
  const hole = solved.slice();
  hole[7] = 0;
  check(!isComplete(hole) && candidates(hole, 7).join() === String(solved[7]), 'single candidate');
  check(countSolutions([...new Array(CELLS).fill(0)], 2) === 2, 'empty grid has many solutions');

  for (const clues of [22, 18, 14]) {
    const start = Date.now();
    for (let n = 0; n < 20; n++) {
      const { puzzle, solution } = makePuzzle(clues);
      const given = puzzle.filter(Boolean).length;
      check(given >= clues && given <= clues + 4, `clue count ${clues}: got ${given}`);
      check(puzzle.every((v, i) => !v || v === solution[i]), 'puzzle matches solution');
      check(countSolutions(puzzle.slice(), 2) === 1, 'unique solution ' + clues);
      check(clashes(puzzle).size === 0, 'no clashes in puzzle');
    }
    print(`${clues} clues: ${((Date.now() - start) / 20).toFixed(1)} ms avg`);
  }

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
