// Run on macOS with no extra installs:  ./test.sh
(function () {
  let failures = 0;
  const check = (ok, what) => { if (!ok) { failures++; print('FAIL ' + what); } };
  check(midiOf('A4') === 69 && pitch(69) === 440 && midiOf('G#4') === 68, 'note names');
  SONGS.forEach(song => {
    check(song.bars.every(bar => bar.split(' ').length === 8), song.name + ' bars are full');
    check(song.bass.split(' ').length === song.bars.length, song.name + ' has a bass note per bar');
    const all = chart(song, false), easy = chart(song, true);
    check(all.every(n => Number.isFinite(n.midi) && n.lane >= 0 && n.lane < LANES), song.name + ' notes are sound');
    check(easy.length < all.length || all.every(n => easy.some(e => e.time === n.time)), song.name + ' easy');
    check([0, 1, 2, 3].every(lane => all.some(n => n.lane === lane)), song.name + ' uses every lane');
    all.forEach(n => tap(all, n.lane, n.time + .05));
    check(percent(all) === 100 && starsFor(percent(all)) === 3, song.name + ' can be played perfectly');
    print(`${song.name}: ${easy.length} easy notes, ${all.length} full, ${Math.round(score(song).end)} seconds`);
  });
  const notes = chart(SONGS[0], false);
  const first = notes[0];
  check(tap(notes, first.lane, first.time - 1) === null, 'too early does nothing');
  check(tap(notes, first.lane, first.time + .25) === 'good' && tap(notes, first.lane, first.time) === null, 'good, once');
  check(sweep(notes, 999) === notes.length - 1 && sweep(notes, 999) === 0, 'misses counted once');
  print(failures ? failures + ' failure(s)' : 'all tests passed');
  if (failures) throw new Error('tests failed');
})();
