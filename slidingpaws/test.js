// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };

  check(solvedBoard(3).join() === '1,2,3,4,5,6,7,8,0', 'solved 3x3');
  check(isSolved(solvedBoard(4)) && !isSolved([2, 1, 3, 4, 5, 6, 7, 8, 0]), 'isSolved');

  // Sliding one tile into the gap
  const near = [1, 2, 3, 4, 5, 6, 7, 0, 8];
  check(slide(near, 3, 8).join() === '1,2,3,4,5,6,7,8,0', 'slide a tile along a row');
  check(slide(near, 3, 7) === null, 'cannot slide the gap itself');
  check(slide(near, 3, 0) === null, 'cannot slide a tile that shares no line with the gap');
  // Sliding a whole line at once
  const line = [1, 2, 3, 4, 5, 6, 0, 7, 8];
  check(slide(line, 3, 8).join() === '1,2,3,4,5,6,7,8,0', 'slide two tiles in a row at once');
  const col = [1, 0, 3, 4, 2, 6, 7, 5, 8];
  check(slide(col, 3, 7).join() === '1,2,3,4,5,6,7,0,8', 'slide a column');
  check(slide(line, 3, 8).filter(v => v === 0).length === 1 && slide(line, 3, 8).length === 9, 'one gap remains');

  // Shuffles are always solvable, never already solved, and move every kind of tile.
  for (const n of [3, 4, 5]) {
    for (let k = 0; k < 40; k++) {
      const board = shuffle(n);
      check(board.length === n * n && [...board].sort((a, b) => a - b).join() === [...Array(n * n).keys()].join(), `shuffle ${n} has every tile once`);
      check(isSolvable(board, n), `shuffle ${n} is solvable`);
      check(!isSolved(board), `shuffle ${n} is not already solved`);
    }
  }
  check(isSolvable(solvedBoard(3), 3) && isSolvable(solvedBoard(4), 4) && isSolvable(solvedBoard(5), 5), 'solved boards are solvable');
  check(!isSolvable([2, 1, 3, 4, 5, 6, 7, 8, 0], 3), 'swapping two tiles is unsolvable');
  check(!isSolvable([2, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0], 4), 'unsolvable 4x4 detected');

  // A boring rand still gives a shuffled board.
  const dull = shuffle(3, () => 0);
  check(!isSolved(dull) && isSolvable(dull, 3), 'shuffle copes with a dull random source');

  check(tilesHome(solvedBoard(3)) === 8 && tilesHome([2, 1, 3, 4, 5, 6, 7, 8, 0]) === 6, 'tilesHome');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
