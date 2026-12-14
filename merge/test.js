// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  const leaf = { chain: 'classic', level: 0 };

  const board = Array(CELLS).fill(null);
  board[0] = { ...leaf }; board[1] = { ...leaf }; board[2] = { chain: 'berry', level: 0 };
  check(moveItem(board, 0, 2) === 'move' && board[0].chain === 'berry', 'different kinds swap');
  check(moveItem(board, 2, 1) === 'merge' && board[1].level === 1 && !board[2], 'twins merge');
  board[3] = { chain: 'classic', level: TOP }; board[4] = { chain: 'classic', level: TOP };
  check(moveItem(board, 3, 4) === 'move', 'top level does not merge');
  check(deliver(Array(CELLS).fill(leaf), 0) === -1, 'full table');
  check(Object.keys(CHAINS).length * LEVELS.length < CELLS, 'a full table always has a pair');

  for (let served = 0; served < 40; served++) {
    const o = makeOrder(served);
    check(o.level >= 1 && o.level <= TOP && (served >= 6 || o.chain === 'classic'), 'sensible order');
  }

  // A player who always merges what they can, and serves what they can, keeps progressing.
  const s = newGame();
  for (let turn = 0; turn < 20000 && s.served < 40; turn++) {
    const slot = s.orders.findIndex(o => s.board.some(item => same(item, o)));
    if (slot >= 0) { serve(s, slot); continue; }
    let pair = null;
    s.board.forEach((a, i) => s.board.forEach((b, j) => {
      if (!pair && i !== j && same(a, b) && a.level < TOP && !s.orders.some(o => same(o, a))) pair = [i, j];
    }));
    if (pair) moveItem(s.board, ...pair);
    else if (deliver(s.board, s.served) < 0) { check(false, 'got stuck'); break; }
  }
  check(s.served === 40, 'forty orders can be served');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
