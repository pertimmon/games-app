// Cartoon pictures of everything to slice, in the same order as TREATS in logic.js.
const TREAT_ART = (function () {
  const INK = '#2b1a3d';
  const shape = (d, fill, more = '') =>
    `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
  const line = (d, colour = INK, width = 4) =>
    `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const ball = (x, y, rx, ry, fill) =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${INK}" stroke-width="5"/>`;
  const shine = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="5" fill="#fff" opacity=".75" transform="rotate(-35 ${x} ${y})"/>`;
  // A happy little face: two sparkly eyes, a smile and rosy cheeks.
  const face = (x, y) => [-11, 11].map(side =>
      dot(x + side, y, 5, INK) + dot(x + side + 1.6, y - 1.8, 1.8, '#fff') +
      `<ellipse cx="${x + side * 1.6}" cy="${y + 8}" rx="4.5" ry="3" fill="#ff6b9d" opacity=".65"/>`).join('') +
    line(`M${x - 5} ${y + 6} Q${x} ${y + 12} ${x + 5} ${y + 6}`, INK, 3);
  const leaf = 'M52 24 Q60 4 82 10 Q76 30 52 24Z';

  return [
    // strawberry
    shape('M50 94 Q14 70 14 42 Q18 22 50 30 Q82 22 86 42 Q86 70 50 94Z', '#ff4d6d') +
      [[27, 46], [73, 46], [34, 72], [66, 72], [50, 82]].map(([x, y]) => dot(x, y, 2.6, '#ffe680')).join('') +
      shape('M28 28 L42 26 L38 12 L50 22 L62 12 L58 26 L72 28 L60 36 L50 30 L40 36Z', '#5cc45a') + face(50, 54),
    // orange
    ball(50, 56, 38, 36, '#ffa62b') + shape(leaf, '#5cc45a') + line('M50 22 L52 12') + shine(30, 38) + face(50, 56),
    // watermelon
    shape('M8 36 H92 Q90 90 50 92 Q10 90 8 36Z', '#4cb860') + shape('M17 36 H83 Q80 80 50 82 Q20 80 17 36Z', '#ff5a72') +
      [[30, 46], [70, 46], [50, 74]].map(([x, y]) => ball(x, y, 1.5, 2.5, INK)).join('') + face(50, 54),
    // grapes
    line('M50 24 Q50 10 62 6') + shape(leaf, '#5cc45a') +
      [[28, 36], [50, 34], [72, 36], [38, 56], [62, 56], [50, 76]].map(([x, y]) => ball(x, y, 15, 15, '#a66ce8') + shine(x - 5, y - 6)).join('') + face(50, 48),
    // lemon
    shape('M8 52 Q18 48 22 38 Q40 18 66 26 Q80 32 84 46 Q96 50 92 56 Q82 60 78 68 Q60 88 34 78 Q22 72 18 60 Q6 58 8 52Z', '#ffe14d') +
      shine(34, 36) + face(50, 52),
    // kiwi
    ball(50, 52, 40, 38, '#9a6b3f') + ball(50, 52, 30, 29, '#a8e05f') + dot(50, 50, 13, '#f4ffd9') +
      [[30, 40], [50, 30], [70, 40], [30, 66], [70, 66]].map(([x, y]) => dot(x, y, 2.4, INK)).join('') + face(50, 50),
    // peach
    shape('M50 28 Q80 12 90 46 Q92 82 50 92 Q8 82 10 46 Q20 12 50 28Z', '#ffad8a') +
      line('M50 28 Q62 38 60 48', '#e8705c') + shape(leaf, '#5cc45a') + shine(28, 40) + face(50, 60),
    // pineapple
    shape('M34 34 L20 8 L40 20 L50 2 L60 20 L80 8 L66 34Z', '#4cb860') + ball(50, 62, 30, 34, '#ffcc33') +
      line('M28 46 L64 92 M42 32 L78 76 M72 46 L36 92 M58 32 L22 76', '#d98e00', 3) + face(50, 60),
    // banana
    shape('M78 8 L90 12 Q98 66 56 86 Q28 98 8 74 Q12 66 20 70 Q52 74 66 48 Q76 30 78 8Z', '#ffe14d') +
      shape('M78 8 L90 12 L89 20 L77 18Z', '#8a6a3a') + face(56, 66),
    // apple
    shape('M50 30 Q70 16 84 32 Q96 52 80 76 Q66 96 50 86 Q34 96 20 76 Q4 52 16 32 Q30 16 50 30Z', '#ff4757') +
      line('M50 30 Q48 16 56 8') + shape(leaf, '#5cc45a') + shine(28, 42) + face(50, 56),
    // cherries
    line('M30 58 Q38 24 66 10 M70 60 Q72 32 66 10', '#3f8f4a', 5) + shape('M66 10 Q88 4 94 24 Q74 30 66 10Z', '#5cc45a') +
      ball(29, 72, 21, 21, '#e8264f') + ball(71, 72, 21, 21, '#e8264f') + shine(20, 62) + shine(62, 62) + face(29, 70) + face(71, 70),
    // carrot
    shape('M50 30 Q30 4 22 14 Q28 26 46 32 Q44 8 56 4 Q66 14 54 32 Q70 16 80 24 Q72 36 52 34Z', '#5cc45a') +
      shape('M26 38 Q50 24 74 38 Q70 68 52 94 Q48 96 46 92 Q30 66 26 38Z', '#ff8c1a') +
      line('M32 50 H42 M58 70 H66 M40 78 H46', '#c96100') + face(50, 50),
    // chocolate bar
    shape('M20 6 H80 Q86 6 86 12 V90 Q86 94 80 94 H20 Q14 94 14 90 V12 Q14 6 20 6Z', '#8a4f2a') +
      line('M50 10 V54 M18 30 H82', '#5a2f16', 4) + shine(28, 16) +
      shape('M14 54 L26 48 L38 56 L50 48 L62 56 L74 48 L86 54 V90 Q86 94 80 94 H20 Q14 94 14 90Z', '#ff6bcb') + face(50, 68),
    // baguette
    `<g transform="rotate(-32 50 50)">` + shape('M8 50 Q8 30 30 30 H76 Q96 34 96 50 Q94 68 74 70 H28 Q8 70 8 50Z', '#e8a54b') +
      line('M22 34 L32 46 M46 32 L56 44 M70 32 L80 44', '#fff0c2', 7) + face(52, 54) + `</g>`,
    // croissant
    shape('M6 74 Q6 44 26 38 Q34 18 50 20 Q66 18 74 38 Q94 44 94 74 Q84 80 76 64 Q50 86 24 64 Q16 80 6 74Z', '#f0ab4a') +
      line('M27 39 Q30 54 26 64 M73 39 Q70 54 74 64', '#b8742a') + shine(44, 29) + face(50, 46),
    // donut
    ball(50, 52, 42, 40, '#e8a860') +
      shape('M14 48 Q16 16 50 16 Q84 16 86 48 Q80 60 72 52 Q64 70 50 62 Q38 72 30 56 Q20 62 14 48Z', '#ff7ac6') +
      line('M24 36 l6 -4 M44 24 l8 2 M68 28 l4 6', '#fff', 5) + line('M34 24 l4 6 M60 40 l8 -2', '#5ce1ff', 5) +
      ball(50, 42, 10, 8, '#2d2166') + face(50, 72),
    // cookie
    ball(50, 52, 40, 38, '#e0a45e') +
      [[28, 34], [56, 24], [74, 42], [22, 62], [66, 78], [40, 80]].map(([x, y]) => ball(x, y, 4, 4, '#5a2f16')).join('') + face(50, 52),
    // cupcake
    shape('M22 54 H78 L68 94 H32Z', '#5ab4ff') + line('M38 60 L42 90 M50 60 V90 M62 60 L58 90', '#2a7fd0') +
      shape('M16 58 Q8 40 28 38 Q28 16 50 20 Q72 16 72 38 Q92 40 84 58 Q50 68 16 58Z', '#ffb3de') +
      ball(50, 16, 9, 9, '#e8264f') + face(50, 42),
    // slice of cake
    shape('M10 44 L66 18 L90 44 V84 H10Z', '#ffe7a8') + shape('M10 44 L66 18 L90 44Z', '#ffffff') +
      line('M12 52 H88 M12 78 H88', '#ff7ac6', 6) + ball(62, 20, 11, 11, '#ff4d6d') + face(50, 62),
    // cheese
    shape('M8 46 L68 20 Q90 28 92 48 V84 H8Z', '#ffd93d') + line('M10 46 H90', INK, 4) +
      ball(22, 72, 6, 6, '#e8a800') + ball(78, 66, 8, 8, '#e8a800') + ball(62, 36, 6, 4, '#e8a800') + face(48, 62),
    // sushi
    shape('M12 62 Q12 44 30 44 H70 Q88 44 88 62 Q88 88 70 88 H30 Q12 88 12 62Z', '#ffffff') +
      shape('M6 50 Q14 16 50 16 Q86 16 94 50 Q70 40 50 44 Q30 40 6 50Z', '#ff8c6b') +
      line('M28 24 L34 40 M46 19 L52 39 M64 20 L70 40', '#ffd9cc', 5) + face(50, 64),
    // lollipop
    line('M50 66 V96', INK, 11) + line('M50 66 V96', '#fff', 5) + ball(50, 42, 36, 36, '#5ce1ff') +
      line('M50 42 Q62 40 60 50 Q50 62 36 52 Q28 34 44 22 Q68 14 78 38 Q80 56 70 66', '#ff6bcb', 8) + shine(30, 28) + face(50, 40),
    // boba cup
    line('M56 30 L68 4', INK, 13) + line('M56 30 L68 4', '#ff6bcb', 7) +
      shape('M20 30 H80 L72 92 Q70 96 64 96 H36 Q30 96 28 92Z', '#e8b577') + shape('M14 22 H86 V32 H14Z', '#fff3df') +
      [[36, 86], [50, 88], [64, 86], [43, 77], [58, 77]].map(([x, y]) => dot(x, y, 5.5, '#3b2012')).join('') + face(50, 52),
    // fish treat
    shape('M68 50 L94 26 Q88 50 94 74Z', '#2fb8e8') + ball(42, 50, 36, 28, '#5ce1ff') +
      shape('M34 24 Q48 6 62 28Z', '#2fb8e8') + line('M66 40 Q60 50 66 60', '#1d86b8') + shine(24, 34) + face(36, 46),
  ].map(body => {
    const picture = new Image();
    picture.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 100 100">${body}</svg>`);
    return picture;
  });
})();
