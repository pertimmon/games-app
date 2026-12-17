(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  let seed = 8;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Every plant earns more than it costs, and slower ones earn more each day.
  const rate = id => (PLANTS[id].worth - PLANTS[id].cost) / PLANTS[id].days;
  const ids = Object.keys(PLANTS).sort((a, b) => PLANTS[a].cost - PLANTS[b].cost);
  check(ids.every(id => PLANTS[id].worth > PLANTS[id].cost), 'planting always pays');
  check(ids.every((id, i) => !i || rate(id) >= rate(ids[i - 1])), 'dearer plants earn more each day');

  const g = newGarden();
  check(plant(g, 0, 'daisy') && g.coins === 6 && !plant(g, 0, 'daisy') && !plant(g, 1, 'rose'), 'planting');
  check(!harvest(g, 0) && water(g, 0) && !water(g, 0), 'watering');
  nextDay(g, () => 1); nextDay(g, () => 1);
  check(g.plots[0].grown === 1 && !ripe(g, g.plots[0]), 'a thirsty plant waits');
  water(g, 0); nextDay(g, () => 1);
  check(ripe(g, g.plots[0]) && harvest(g, 0) === 10 && g.coins === 16 && !g.plots[0].plant && g.picked.daisy === 1, 'harvest');
  const wet = newGarden(); plant(wet, 0, 'daisy');
  check(nextDay(wet, () => 0).rain && wet.plots[0].grown === 1, 'rain waters everything');
  check(daysFor({ upgrades: { compost: 2 } }, 'rose') === 4 && daysFor({ upgrades: { compost: 2 } }, 'daisy') === 1 && worthOf({ upgrades: { cart: 2 } }, 'daisy') === 14, 'upgrades');
  const sprinkled = newGarden(); sprinkled.coins = 500; buyUpgrade(sprinkled, 'sprinkler'); plant(sprinkled, 0, 'daisy');
  nextDay(sprinkled, () => 1); nextDay(sprinkled, () => 1);
  check(ripe(sprinkled, sprinkled.plots[0]), 'the sprinkler waters by itself');
  const broke = newGarden(); broke.coins = 1;
  check(nextDay(broke, () => 1).gift === 4 && broke.coins === 5, 'a kind cat helps when you are stuck');

  // A player who always plants, waters, harvests and spends can't get stuck, and gets richer.
  const s = newGarden();
  let bought = 0;
  for (let day = 0; day < 80; day++) {
    s.plots.forEach((p, i) => { if (ripe(s, p)) harvest(s, i); });
    for (let i = 0; i < s.plots.length; i++) {
      const best = ids.filter(id => PLANTS[id].cost <= s.coins).pop();
      if (!s.plots[i].plant && best) plant(s, i, best);
    }
    s.plots.forEach((p, i) => water(s, i));
    if (s.coins > 200 && buyPlot(s)) bought++;
    nextDay(s, random);
  }
  check(s.coins > 400 && s.plots.length > FIRST_PLOTS && bought > 0, `a steady gardener grows rich: ${s.coins} coins, ${s.plots.length} plots`);
  check(plotPrice({ plots: Array(12).fill(0) }) === undefined && !buyPlot({ plots: Array(12).fill(0), coins: 9999 }), 'at most twelve plots');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
