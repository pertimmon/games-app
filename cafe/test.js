// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };

  const order = { tea: 'black', milk: 'milk', sugar: 50, ice: 2, pearls: 'brown' };
  const perfect = { tea: 'black', milk: 'milk', sugar: 53, ice: 2, pearls: 'brown', texture: 'chewy', shaken: true };
  check(judge(order, perfect).points === 100, 'perfect cup');
  check(judge(order, { ...perfect, sugar: 75 }).points === 80, 'too sweet');
  check(judge(order, { ...perfect, texture: 'crunchy' }).points === 95, 'crunchy pearls');
  const plain = { ...order, pearls: 'none' };
  check(judge(plain, { ...perfect, pearls: null }).points === 100, 'no pearls wanted');
  check(judge(plain, perfect).points === 80, 'unwanted pearls');
  check(doneness(3) === 'crunchy' && doneness(10) === 'chewy' && doneness(9999) === 'chewy', 'boiling');

  const save = newSave();
  check(payment(save, 100, 0) === 17 && payment(save, 100, 1) === 19 && payment(save, 50, 1) === 7, 'payment');
  const furnished = { ...newSave(), owned: ['plant', 'sofa'], hidden: ['sofa'] };
  check(payment(furnished, 100, 0) === 18, 'only decorations on show raise the tip');
  check(keepInRoom('wall', -5, 99).join() === '6,50', 'wall things stay on the wall');
  check(keepInRoom('floor', 200, 0).join() === '94,60', 'floor things stay on the floor');
  for (let i = 0; i < 500; i++) {
    const o = makeOrder(save);
    check(['black', 'green'].includes(o.tea) && ['brown', 'none'].includes(o.pearls), 'locked items not ordered');
  }

  const rich = { ...newSave(), coins: 5000 };
  check(perks(newSave()).scoops === 3 && perks(newSave()).shakes === 5, 'starting equipment');
  check(!buyUpgrade(newSave(), 'pot'), 'cannot buy without coins');
  Object.keys(UPGRADES).forEach(id => {
    while (buyUpgrade(rich, id)) {}
    check(upgradeLevel(rich, id) === UPGRADES[id].prices.length, id + ' stops at the top step');
  });
  const best = perks(rich);
  check(best.scoops === 8 && best.boil === 2 && best.knead === 2 && best.roll === 2 && best.shakes === 1 && best.autoSugar, 'best equipment');
  const jar = { ...newSave(), upgrades: { tips: 3 } };
  check(payment(jar, 100, 0) === payment(newSave(), 100, 0) + 9 && payment(jar, 50, 0) === 7, 'tip jar');
  check(doneness(2, best.boil) === 'chewy', 'speedy stove');

  const cups = { ...newSave(), upgrades: { cups: 3 } }, straws = { ...newSave(), upgrades: { straws: 2 } };
  check(payment(cups, 50, 0) === 13 && payment(straws, 50, 0) === 7 && payment(straws, 100, 0) === payment(newSave(), 100, 0) + 8, 'fancy cups and golden straws');
  check(perks(newSave()).dayBonus === 0 && perks({ ...newSave(), upgrades: { piggy: 3 } }).dayBonus === 30, 'piggy bank');

  check(customersFor(1) === 4 && customersFor(9, 2) === 9 && perks({ ...newSave(), upgrades: { sign: 2 } }).extra === 2, 'shiny sign');
  check(payment({ ...newSave(), upgrades: { treats: 2 } }, 100, 2) === payment(newSave(), 100, 2) + 4, 'cat treats');
  // ---- sushi ----
  const nigiri = { ...order, sushi: 'salmon' };
  const plate = newPlate();
  check(!finished(plate) && judgeSushi(nigiri, plate).points === 0, 'empty plate');
  ['rice', 'salmon'].forEach(p => addPart(plate, p));
  check(!addPart(plate, 'rice') && !addPart(plate, 'pizza') && judgeSushi(nigiri, plate).points === 100, 'perfect nigiri');
  const wrong = newPlate();
  ['rice', 'tuna'].forEach(p => addPart(wrong, p));
  check(judgeSushi(nigiri, wrong).points === 65 && judgeSushi(nigiri, wrong).notes.length === 2, 'wrong topping');
  const roll = newPlate(), want = { ...order, sushi: 'california' };
  SUSHI.california.parts.forEach(p => addPart(roll, p));
  check(judgeSushi(want, roll).points === 70 && !slice(roll), 'a roll must be rolled first');
  for (let i = 0; i < ROLL_TAPS; i++) rollUp(roll);
  check(!addPart(roll, 'egg') && slice(roll) && judgeSushi(want, roll).points === 100, 'rolled and sliced');
  check(!rollUp(newPlate()) && !rollUp({ items: ['nori'], rolled: 0, sliced: false }), 'cannot roll without rice');
  check(mealPoints(100, 50) === 75 && starsFor(mealPoints(100, 100)) === 3, 'drink and sushi share the points');
  check(menu(newSave()).sushi.join() === 'salmon,cucumber' && menu({ ...newSave(), owned: ['tuna'] }).sushi.includes('tuna'), 'sushi unlocks');
  check(Object.values(SUSHI).every(s => s.parts.every(p => SUSHI_BITS[p]) && (s.kind === 'roll') === s.parts.includes('nori')), 'recipes make sense');
  check(perks(newSave()).rice === RICE_SECONDS && perks({ ...newSave(), upgrades: { cooker: 2, mat: 2 } }).rice === 1.5 &&
    perks({ ...newSave(), upgrades: { mat: 2 } }).rolls === 1, 'sushi upgrades');
  for (let i = 0; i < 300; i++) check(menu(save).sushi.includes(makeOrder(save).sushi) && makeOrder(save).sushi.length > 0, 'ordered sushi is on the menu');
  check(SHOP.filter(i => i.kind === 'sushi').every(i => SUSHI[i.id]), 'every sushi in the shop is a recipe');

  const stroll = newWanderer();
  let walked = false, sat = false, inside = true;
  for (let i = 0; i < 6000; i++) {
    wander(stroll, 1 / 30);
    if (stroll.to) walked = true; else sat = true;
    inside = inside && stroll.x >= ROAM.x[0] && stroll.x <= ROAM.x[1] && stroll.y >= ROAM.y[0] && stroll.y <= ROAM.y[1];
  }
  check(walked && sat && inside, 'cats stroll and sit, and stay on the floor');
  check(SHOP.filter(i => i.kind === 'cat').length === 6, 'six cats to adopt');

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
