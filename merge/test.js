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

  const shop = newGame();
  check(!buyUpgrade(shop, 'basket') && shop.upgrades.basket === 0, 'cannot buy without coins');
  shop.coins = 5000;
  Object.keys(UPGRADES).forEach(id => {
    while (buyUpgrade(shop, id)) {}
    check(shop.upgrades[id] === UPGRADES[id].prices.length, id + ' stops at the top step');
  });
  check(LEAF_CHANCE.length === UPGRADES.leaves.prices.length + 1, 'a chance for every garden step');
  check(reward({ level: 1 }, 2) === 6, 'tips add to the reward');
  let coins = shop.coins;
  check(choose(shop, 'theme', 'mint') && shop.theme === 'mint', 'buy a table colour');
  check(choose(shop, 'theme', 'wood') && choose(shop, 'theme', 'mint') && shop.coins === coins - 150, 'only pay once');
  shop.board[0] = { ...leaf };
  check(useWand(shop, 0) && shop.board[0].level === 1, 'wand');
  shop.board[0] = { chain: 'classic', level: TOP };
  check(!useWand(shop, 0), 'wand stops at the top');
  const wish = shop.orders[1];
  check(swapOrder(shop, 1) && !same(wish, shop.orders[1]) && shop.orders[1].cat === wish.cat, 'new wish');
  const older = addShop({ coins: 9, upgrades: { tips: 1 } });
  check(older.upgrades.basket === 0 && older.upgrades.tips === 1 && older.theme === 'wood', 'old saves still work');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
