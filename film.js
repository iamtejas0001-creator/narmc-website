// Scroll-driven film: one illustration per chapter, slowly zoomed and panned on a sticky canvas
// as #film scrolls past, crossfading into the next chapter's picture near each chapter's end.
var CHAPTERS = 14;
var NAMES = ['Quarry', 'Arrival', 'Testing', 'Feeding', 'Weighing', 'Mixing', 'Loading', 'Cube test',
  'Dispatch', 'On the road', 'At site', 'Into the pump', 'Pumping', 'Finishing'];
var ZOOM_FROM = 1.16, ZOOM_TO = 1.04; // never 1.0, so there is always room to pan
var PAN = 0.5;    // share of the spare width the camera drifts across in one chapter
var BLEND = 0.25; // last quarter of each chapter fades into the next picture
var TAU = 0.16;   // seconds the film takes to catch up with the scroll (bigger = floatier)
var SNAP = 0.2;   // a jump bigger than this share of the film (an anchor link) cuts, not glides

function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
// [chapter, t]: which chapter the scroll is in, and how far through it (0..1).
function place(progress) {
  var x = clamp(progress, 0, 1) * CHAPTERS, c = Math.min(CHAPTERS - 1, Math.floor(x));
  return [c, x - c];
}
// Source rectangle [sx, sy, sw, sh] of an iw x ih image that fills a cw x ch canvas at time t.
function crop(iw, ih, cw, ch, t, c) {
  var zoom = ZOOM_FROM + (ZOOM_TO - ZOOM_FROM) * t;
  var sw = iw / ih > cw / ch ? ih * cw / ch : iw, sh = sw * ch / cw;
  sw /= zoom; sh /= zoom;
  var dir = c % 2 === 0 ? 1 : -1; // alternate the drift so consecutive chapters don't feel identical
  var sx = clamp(iw / 2 + dir * PAN * (t - 0.5) * (iw - sw) - sw / 2, 0, iw - sw);
  return [sx, (ih - sh) / 2, sw, sh];
}
// Opacity of the next chapter's picture over this one.
function fadeAt(t, c) { return c >= CHAPTERS - 1 ? 0 : clamp((t - (1 - BLEND)) / BLEND, 0, 1); }
// First label shows as the chapter starts, the rest at even spacing through it.
function stepsShown(t, n) { return Math.min(n, Math.floor(t * n) + 1); }
// Move the shown position toward the scroll position over dt seconds, frame-rate independent.
function ease(shown, target, dt) {
  if (shown < 0 || Math.abs(target - shown) > SNAP) return target;
  var next = shown + (target - shown) * (1 - Math.exp(-dt / TAU));
  return Math.abs(target - next) < 1e-4 ? target : next;
}
function nearestLoaded(target, isLoaded) {
  for (var d = 0; d < CHAPTERS; d++) {
    if (target - d >= 0 && isLoaded(target - d)) return target - d;
    if (target + d < CHAPTERS && isLoaded(target + d)) return target + d;
  }
  return -1;
}

if (typeof module !== 'undefined') module.exports = { CHAPTERS: CHAPTERS, place: place, crop: crop, fadeAt: fadeAt, ease: ease, stepsShown: stepsShown, nearestLoaded: nearestLoaded };

if (typeof document !== 'undefined') (function () {
  var section = document.getElementById('film');
  var canvas = section.querySelector('canvas'), ctx = canvas.getContext('2d');
  var cards = section.querySelectorAll('.ch');
  var stage = section.querySelector('.stage'), bar = section.querySelector('.progress i'), label = section.querySelector('.progress span');
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var imgs = [], chapter = -1, ticking = false, shown = -1, last = 0;

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    ctx.imageSmoothingQuality = 'high'; // resizing the canvas resets this
    schedule();
  }
  function load(c) {
    if (c >= CHAPTERS || imgs[c]) return;
    var im = new Image();
    // decode off the main thread before first use, so a new picture never stutters the scroll
    im.onload = function () {
      (im.decode ? im.decode() : Promise.resolve()).catch(function () {}).then(function () { im.ready = true; schedule(); });
    };
    im.src = 'film/' + String(c + 1).padStart(2, '0') + '.webp';
    imgs[c] = im;
  }
  function loaded(c) { var im = imgs[c]; return !!(im && im.ready && im.naturalWidth); }
  function paint(c, t, alpha) {
    var im = imgs[c], r = crop(im.naturalWidth, im.naturalHeight, canvas.width, canvas.height, t, c);
    ctx.globalAlpha = alpha;
    ctx.drawImage(im, r[0], r[1], r[2], r[3], 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
  }
  function render(now) {
    ticking = false;
    var r = section.getBoundingClientRect();
    document.body.classList.toggle('past-film', r.bottom <= 72); // solid header over the light sections
    var target = clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    var dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); // capped: a background tab resumes calmly
    last = now;
    shown = still.matches ? target : ease(shown, target, dt);
    if (shown !== target) schedule(); // keep gliding until it catches up
    var p = shown;
    var at = place(p), c = at[0], t = still.matches ? 0 : at[1];
    if (c !== chapter) {
      chapter = c;
      load(c);
      load(c + 1);
      load(c + 2); // shortcut: two pictures of lookahead keeps Netlify bandwidth low
      cards.forEach(function (el, k) { el.classList.toggle('on', k === c); });
      label.textContent = String(c + 1).padStart(2, '0') + ' / ' + CHAPTERS + ' · ' + NAMES[c];
    }
    var steps = cards[c].querySelectorAll('li'), n = still.matches ? steps.length : stepsShown(t, steps.length);
    steps.forEach(function (li, k) { li.classList.toggle('on', k < n); });
    bar.style.transform = 'scaleX(' + p + ')';
    stage.classList.toggle('at-start', p <= 0.005);
    if (loaded(c)) {
      paint(c, t, 1);
      var a = still.matches ? 0 : fadeAt(t, c);
      if (a > 0 && loaded(c + 1)) paint(c + 1, 0, a);
    } else {
      var k = nearestLoaded(c, loaded); // scrolled ahead of the download: show the closest picture
      if (k >= 0) paint(k, 0, 1);
    }
  }
  function schedule() { if (!ticking) { ticking = true; requestAnimationFrame(render); } }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', resize);
  resize();
})();
