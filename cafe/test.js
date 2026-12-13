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

  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
