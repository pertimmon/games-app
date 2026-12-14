// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  Object.keys(CUPS).forEach(cup => Object.keys(TOPPINGS).forEach(topping => Object.keys(FOAMS).forEach(foamKind => {
    const art = drawDrink(Object.assign(newDrink(), { cup, topping, foam: foamKind }));
    check(!/undefined|NaN/.test(art), `${cup} ${topping} ${foamKind}`);
  })));
  Object.keys(STICKERS).forEach(kind => check(sticker(kind).length > 0, 'sticker ' + kind));
  for (let i = 0; i < 200; i++) check(!/undefined|NaN/.test(drawDrink(randomDrink())), 'surprise drink');
  let menu = [];
  const drink = newDrink();
  for (let i = 0; i < 20; i++) menu = addToMenu(menu, drink);
  drink.tea = 'taro';
  check(menu.length === MENU_SIZE && menu[0].tea === 'milktea', 'menu keeps copies, up to its size');
  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
