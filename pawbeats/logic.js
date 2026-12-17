// Pure game logic and the songs: no DOM and no sound. All the tunes are original.
// Each bar has eight half-beats. A dot is a rest. `bass` is one low note per bar.
const SONGS = [
  { id: 'yarn', name: 'Yarn Ball Bounce', bpm: 104, bass: 'C3 F3 G3 C3 C3 F3 G3 C3', bars: [
    'C5 . E5 . G5 . E5 .', 'F5 . A5 . G5 . . .', 'D5 . E5 F5 G5 . D5 .', 'E5 . C5 . C5 . . .',
    'C5 E5 G5 . E5 . G5 .', 'A5 . F5 . A5 . . .', 'G5 F5 E5 D5 G5 . B4 .', 'C5 . E5 . C5 . . .'] },
  { id: 'moon', name: 'Moonlight Purr', bpm: 84, bass: 'A2 F3 C3 G3 A2 F3 E3 A2', bars: [
    'A4 . C5 . E5 . . .', 'F5 . E5 . C5 . . .', 'G4 . C5 . E5 . D5 .', 'D5 . . . B4 . . .',
    'A4 . E5 . A5 . G5 E5', 'F5 . . . A5 G5 F5 .', 'E5 . D5 . B4 . G#4 .', 'A4 . . . . . . .'] },
  { id: 'boba', name: 'Boba Parade', bpm: 124, bass: 'G3 C3 D3 G3 E3 C3 D3 G3', bars: [
    'G4 . B4 D5 G5 . D5 .', 'E5 . G5 E5 C5 . . .', 'F#5 . D5 . A4 . D5 F#5', 'G5 . . . D5 . B4 .',
    'E5 . E5 G5 B5 . G5 .', 'C5 E5 G5 . E5 . C5 .', 'A4 B4 C5 D5 E5 . F#5 .', 'G5 . D5 . G5 . . .'] },
];
const LANES = 4;
const LEAD_IN = 2.5;                       // seconds before the first note
const PERFECT = .16, GOOD = .32;           // how close a tap must be, in seconds

const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midiOf = name => STEPS[name[0]] + (name[1] === '#' ? 1 : 0) + (Number(name.slice(-1)) + 1) * 12;
const pitch = midi => 440 * Math.pow(2, (midi - 69) / 12);

// Everything to play: the melody, and one bass note a bar.
function score(song) {
  const half = 30 / song.bpm;
  const melody = [];
  const bars = song.bars.concat(song.bars);          // twice through
  bars.join(' ').split(/\s+/).forEach((name, i) => {
    if (name !== '.') melody.push({ time: LEAD_IN + i * half, midi: midiOf(name), onBeat: i % 2 === 0 });
  });
  const bass = `${song.bass} ${song.bass}`.split(' ').map((name, i) => ({ time: LEAD_IN + i * 8 * half, midi: midiOf(name) }));
  return { melody, bass, end: LEAD_IN + bars.length * 8 * half + 1 };
}

// The notes to tap. Low notes go to the left, high ones to the right. Easy keeps only the beats.
function chart(song, easy) {
  const melody = score(song).melody;
  const heights = melody.map(n => n.midi).sort((a, b) => a - b);
  return melody.filter(n => !easy || n.onBeat).map(n => ({
    time: n.time, midi: n.midi, state: 'waiting',
    lane: Math.min(LANES - 1, Math.floor(heights.indexOf(n.midi) / heights.length * LANES)),
  }));
}

// A paw taps a lane at `time`. Returns 'perfect', 'good' or null if nothing was there.
function tap(notes, lane, time, slack = 0) {
  const note = notes.find(n => n.state === 'waiting' && n.lane === lane && Math.abs(n.time - time) <= GOOD + slack);
  if (!note) return null;
  note.state = Math.abs(note.time - time) <= PERFECT + slack / 2 ? 'perfect' : 'good';
  return note.state;
}

// Notes that have gone by untapped. Returns how many were newly missed.
function sweep(notes, time, slack = 0) {
  const gone = notes.filter(n => n.state === 'waiting' && time - n.time > GOOD + slack);
  gone.forEach(n => { n.state = 'missed'; });
  return gone.length;
}

// Out of 100.
const percent = notes => Math.round(notes.reduce((sum, n) =>
  sum + (n.state === 'perfect' ? 1 : n.state === 'good' ? .7 : 0), 0) / notes.length * 100);
const starsFor = value => (value >= 80 ? 3 : value >= 50 ? 2 : 1);
