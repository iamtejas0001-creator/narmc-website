// Run: node tests/logic.test.js
const assert = require('node:assert/strict');
const { CHAPTERS, place, crop, fadeAt, ease, stepsShown, nearestLoaded } = require('../film.js');
const { volumeOf, convertRow, fmt, enquiryText } = require('../calc.js');

assert.equal(CHAPTERS, 14);
assert.deepEqual(place(0), [0, 0]);
assert.deepEqual(place(-1), [0, 0]);
assert.deepEqual(place(1), [13, 1]);
assert.deepEqual(place(2), [13, 1]);
assert.deepEqual(place(0.5), [7, 0]);
assert.deepEqual(place(1 / 28), [0, 0.5]);

// the crop always stays inside the picture, landscape and portrait screens, every chapter
for (const [cw, ch] of [[1280, 720], [1920, 1080], [750, 1624], [1000, 1000]])
  for (let c = 0; c < 14; c++)
    for (const t of [0, 0.3, 1]) {
      const [sx, sy, sw, sh] = crop(1536, 864, cw, ch, t, c);
      assert.ok(sx >= 0 && sy >= 0 && sx + sw <= 1536 + 1e-9 && sy + sh <= 864 + 1e-9, `crop ${cw}x${ch} c${c} t${t}`);
      assert.ok(Math.abs(sw / sh - cw / ch) < 1e-9);
    }
assert.ok(crop(1536, 864, 1280, 720, 1, 0)[2] > crop(1536, 864, 1280, 720, 0, 0)[2]); // camera pulls back: crop grows
const mid = (t, c, cw = 1280, ch = 720) => { const r = crop(1536, 864, cw, ch, t, c); return r[0] + r[2] / 2; };
assert.ok(mid(1, 0) > mid(0, 0) && mid(1, 0, 750, 1624) > mid(0, 0, 750, 1624)); // even chapters drift right
assert.ok(mid(1, 1) < mid(0, 1) && mid(1, 1, 750, 1624) < mid(0, 1, 750, 1624)); // odd chapters drift left

assert.equal(fadeAt(0.5, 0), 0);
assert.equal(fadeAt(0.875, 0), 0.5);
assert.equal(fadeAt(1, 0), 1);
assert.equal(fadeAt(1, 13), 0); // last chapter has nothing to fade into
assert.equal(ease(-1, 0.3, 0.016), 0.3); // first paint lands straight on the scroll position
assert.equal(ease(0.1, 0.9, 0.016), 0.9); // anchor jump: cut, don't glide across the film
const e1 = ease(0.1, 0.15, 0.016);
assert.ok(e1 > 0.1 && e1 < 0.15); // small scroll: moves part of the way
assert.ok(Math.abs(ease(ease(0.1, 0.15, 0.008), 0.15, 0.008) - e1) < 1e-12); // same glide at 120 Hz as at 60 Hz
let g = 0.1; for (let i = 0; i < 120; i++) g = ease(g, 0.15, 0.016);
assert.equal(g, 0.15); // settles exactly, so the redraw loop stops
assert.equal(ease(0.1, 0.15, 0), 0.1);
assert.equal(stepsShown(0, 5), 1);
assert.equal(stepsShown(0.99, 5), 5);
assert.equal(stepsShown(1, 5), 5);
assert.equal(nearestLoaded(5, (i) => i === 3 || i === 9), 3);
assert.equal(nearestLoaded(5, () => false), -1);

const row = (o) => Object.assign({ shape: 'slab', length: '', width: '', thickness: '', height: '', diameter: '', qty: '1' }, o);
assert.equal(volumeOf(row({ length: '10', width: '5', thickness: '150' }), 'm'), 7.5);
assert.ok(Math.abs(volumeOf(row({ shape: 'column', diameter: '300', height: '3' }), 'm') - 0.212) < 0.001);
assert.ok(Math.abs(volumeOf(row({ shape: 'wall', length: '4', height: '3', thickness: '230', qty: '2' }), 'm') - 5.52) < 1e-9);
assert.equal(volumeOf(row({}), 'm'), 0);
assert.equal(volumeOf(row({ length: '-10', width: '5', thickness: '150' }), 'm'), 0);
assert.ok(Math.abs(volumeOf(row({ length: '32.81', width: '16.4', thickness: '5.91' }), 'ft') - 7.5) < 0.01);

const ft = convertRow(row({ length: '10', thickness: '150' }), 'ft');
assert.equal(ft.length, '32.81');
assert.equal(ft.thickness, '5.91');
assert.equal(convertRow(ft, 'm').thickness, '150');

assert.equal(fmt(7.5), '7.50');
assert.equal(fmt(12.34), '12.3');
assert.equal(fmt(150), '150');
assert.match(enquiryText([row({ length: '10', width: '5', thickness: '150' })], 'm', 5, 'M25'), /Suggested order: 7\.88 m3[\s\S]*Grade: M25/);

console.log('logic tests passed');
