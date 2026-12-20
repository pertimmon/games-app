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
  shop.coins = 50000;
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

  // ---- the newer power-ups ----
  const pw = newGame();
  pw.coins = 10000;
  pw.board.fill(null);
  pw.board[0] = { chain: 'classic', level: 1 };
  const to = useTwin(pw, 0);
  check(to > 0 && same(pw.board[0], pw.board[to]) && pw.board[to] !== pw.board[0], 'twin maker copies an item');
  check(useTwin(pw, 5) === -1, 'twin maker needs an item');
  check(useDye(pw, 0) && pw.board[0].chain === 'berry' && pw.board[0].level === 1, 'flavour swirl changes flavour');
  pw.board.fill(null);
  pw.orders = pw.orders.map(o => ({ ...o, chain: 'mango', level: 5 }));
  [0, 1, 2, 3].forEach(i => { pw.board[i] = { chain: 'classic', level: 0 }; });
  pw.board[4] = { chain: 'berry', level: 0 };
  check(useMix(pw) === 3 && pw.board.filter(Boolean).length === 2, 'mega mix merges pairs and cascades');
  const keep = newGame();
  keep.coins = 1000; keep.board.fill(null);
  keep.board[0] = { ...keep.orders[0] }; keep.board[1] = { ...keep.orders[0] };
  check(useMix(keep) === 0 && keep.coins === 1000, 'mega mix leaves wanted drinks alone and costs nothing then');
  const mess = Array(CELLS).fill(null);
  mess[5] = { chain: 'mango', level: 0 }; mess[9] = { chain: 'classic', level: 3 }; mess[20] = { chain: 'berry', level: 0 };
  tidy(mess);
  check(mess[0].level === 3 && mess[1].chain === 'berry' && mess[2].chain === 'mango' && !mess[3], 'tidy sorts the table');
  const t = newGame();
  t.coins = 1000; t.orders[0] = { cat: 0, chain: 'classic', level: 1 }; t.board[0] = { chain: 'classic', level: 1 };
  check(buyTreat(t) && t.treats === TREAT_SERVES, 'cat treat bought');
  check(serve(t, 0) === reward({ level: 1 }) * 2 && t.treats === TREAT_SERVES - 1, 'treat doubles a drink');
  check(buyCharm(t) && !buyCharm(t), 'only one charm at a time');
  const poor = newGame();
  check(!buyTreat(poor) && !buyCharm(poor), 'treat and charm cost coins');
  const cheap = newGame();
  cheap.coins = 50000;
  while (buyUpgrade(cheap, 'polish')) {}
  while (buyUpgrade(cheap, 'haggle')) {}
  check(wandPrice(cheap) === 20 && swapPrice(cheap) === 0, 'upgrades cut prices');
  const free = cheap.coins;
  swapOrder(cheap, 1);
  check(cheap.coins === free, 'wishes can become free');
  const gold = newGame();
  gold.upgrades.golden = 3; gold.orders[0] = { cat: 0, chain: 'classic', level: 1 }; gold.board[0] = { chain: 'classic', level: 1 };
  check(serve(gold, 0, () => 0) === 8, 'golden tea doubles');
  const cheer = newGame();
  cheer.upgrades.cheer = 3;
  let got = [];
  for (let i = 0; i < 3; i++) {
    cheer.orders[0] = { cat: 0, chain: 'classic', level: 1 }; cheer.board[i] = { chain: 'classic', level: 1 };
    got.push(serve(cheer, 0, () => 0.99));
  }
  check(got.join() === '4,7,10', 'streak bonus grows: ' + got);
  deliverAll(cheer);
  check(cheer.streak === 0, 'the basket ends a streak');
  const sb = newGame();
  sb.upgrades.surprise = 3; sb.board.fill(null);
  const placed = deliverAll(sb, () => 0);
  check(placed.length === 4 && sb.board[placed[3]].level === 2, 'surprise basket adds a fancier extra');
  const ec = [{ ...leaf }, { ...leaf }, null];
  moveItem(ec, 0, 1, 0, () => 0, 1);
  check(ec.filter(Boolean).length === 2, 'echo merge leaves a free ingredient');
  check(GOLDEN.length === UPGRADES.golden.prices.length + 1 && SURPRISE.length === UPGRADES.surprise.prices.length + 1 &&
    ECHO.length === UPGRADES.echo.prices.length + 1 && WAND_COSTS.length === UPGRADES.polish.prices.length + 1 &&
    SWAP_COSTS.length === UPGRADES.haggle.prices.length + 1 && STREAK_BONUS.length === UPGRADES.cheer.prices.length + 1, 'a value for every step');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
