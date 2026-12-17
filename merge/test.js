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
  const jam = Object.keys(CHAINS).flatMap(chain => LEVELS.map((_, level) => ({ chain, level }))).slice(0, CELLS);
  check(makeRoom(jam) === 0 && jam[0] === null, 'a jammed table makes room');
  check(makeRoom(Array(CELLS).fill(leaf)) === -1, 'no need to tidy when there are twins');

  for (let served = 0; served < 40; served++) {
    const o = makeOrder(served);
    check(o.level >= 1 && o.level <= TOP && (FLAVOURS.includes(o.chain)), 'sensible order');
  }

  // A player who always merges what they can, and serves what they can, keeps progressing.
  const s = newGame();
  let tidied = 0;
  for (let turn = 0; turn < 60000 && s.served < 80; turn++) {
    const slot = s.orders.findIndex(o => s.board.some(item => same(item, o)));
    if (slot >= 0) { serve(s, slot); continue; }
    let pair = null;
    s.board.forEach((a, i) => s.board.forEach((b, j) => {
      if (!pair && i !== j && same(a, b) && a.level < TOP && !s.orders.some(o => same(o, a))) pair = [i, j];
    }));
    if (pair) moveItem(s.board, ...pair);
    else if (!deliverAll(s).length) {
      // Table full: serve could not happen, so use a spare-clearing move, as the wand or a new wish would.
      const spare = s.board.findIndex(a => !s.orders.some(o => same(o, a)));
      s.board[spare] = null;
      tidied++;
    }
  }
  check(s.served === 80, 'eighty orders can be served');
  const fresh = newGame();
  fresh.board.fill(null);
  const chains = () => fresh.board.filter(Boolean).map(x => x.chain);
  check(fresh.orders.length === 6 && new Set(fresh.orders.map(o => o.cat)).size === 6, 'six different cats at the counter');
  const small = addShop({ served: 0, board: Array(30).fill(leaf), orders: [] });
  check(small.board.length === CELLS && small.board.filter(Boolean).length === 30, 'a smaller saved table grows');
  check(addShop({ served: 0, orders: [fresh.orders[0]] }).orders.length === 6, 'old saves get more cats');
  check(deliverAll(fresh).length === 3 && chains().sort().join() === 'berry,classic,mango', 'one of every flavour at once');
  print('tidied ' + tidied);

  const shop = newGame();
  check(!buyUpgrade(shop, 'basket') && shop.upgrades.basket === 0, 'cannot buy without coins');
  shop.coins = 5000;
  Object.keys(UPGRADES).forEach(id => {
    while (buyUpgrade(shop, id)) {}
    check(shop.upgrades[id] === UPGRADES[id].prices.length, id + ' stops at the top step');
  });
  check(LEAF_CHANCE.length === UPGRADES.leaves.prices.length + 1, 'a chance for every garden step');
  check(reward({ level: 1 }, 2) === 6, 'tips add to the reward');
  const two = () => [{ ...leaf }, { ...leaf }];
  let b = two();
  check(moveItem(b, 0, 1, 1) === 'lucky' && b[1].level === 2, 'a lucky merge jumps two');
  b = [{ chain: 'classic', level: TOP - 1 }, { chain: 'classic', level: TOP - 1 }];
  check(moveItem(b, 0, 1, 1) === 'merge' && b[1].level === TOP, 'luck stops at the top');
  check(LUCK.length === UPGRADES.lucky.prices.length + 1, 'luck for every step');
  check([0, 1, 2, 3].indexOf(nextCat(shop.orders)) !== 0 && !shop.orders.some(o => o.cat === nextCat(shop.orders)), 'a new visitor');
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
