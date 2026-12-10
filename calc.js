// Concrete volume calculator, ported from the old Calculator.dc.html (same maths and send-out text).
var FT = 0.3048, IN = 0.0254;
var SHAPES = {
  slab:   { label: 'Slab / floor / roof',     fields: ['length', 'width', 'thickness'] },
  beam:   { label: 'Beam / footing / plinth', fields: ['length', 'width', 'height'] },
  column: { label: 'Column — round',          fields: ['diameter', 'height'] },
  square: { label: 'Column — square',         fields: ['width', 'height'] },
  wall:   { label: 'Wall',                    fields: ['length', 'height', 'thickness'] },
};

function num(v) { var n = parseFloat(v); return isFinite(n) && n > 0 ? n : 0; }

// Main dimensions are in the chosen unit; thickness/diameter in mm (metric) or inches (feet).
function volumeOf(row, unit) {
  var big = function (v) { return num(v) * (unit === 'm' ? 1 : FT); };
  var small = function (v) { return num(v) * (unit === 'm' ? 0.001 : IN); };
  var qty = Math.max(1, Math.floor(num(row.qty)) || 1), v = 0;
  if (row.shape === 'slab') v = big(row.length) * big(row.width) * small(row.thickness);
  else if (row.shape === 'beam') v = big(row.length) * big(row.width) * big(row.height);
  else if (row.shape === 'column') { var r = small(row.diameter) / 2; v = Math.PI * r * r * big(row.height); }
  else if (row.shape === 'square') v = big(row.width) * big(row.width) * big(row.height);
  else if (row.shape === 'wall') v = big(row.length) * big(row.height) * small(row.thickness);
  return v * qty;
}

function fmt(v) { return v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2); }

// Switching units converts what was typed, rather than reinterpreting 150 mm as 150 in.
function convertRow(row, unit) {
  var bigF = unit === 'ft' ? 1 / FT : FT, smallF = unit === 'ft' ? 1 / 25.4 : 25.4;
  var conv = function (v, f, dp) { var n = parseFloat(v); return isFinite(n) && n > 0 ? String(Number((n * f).toFixed(dp))) : v; };
  return Object.assign({}, row, {
    length: conv(row.length, bigF, 2), width: conv(row.width, bigF, 2), height: conv(row.height, bigF, 2),
    thickness: conv(row.thickness, smallF, unit === 'ft' ? 2 : 0), diameter: conv(row.diameter, smallF, unit === 'ft' ? 2 : 0),
  });
}

function summaryOf(row, unit) {
  var u = unit === 'm' ? 'm' : 'ft', su = unit === 'm' ? 'mm' : 'in';
  var d = function (v, x) { return num(v) ? num(v) + ' ' + x : '—'; };
  var qty = Math.max(1, Math.floor(num(row.qty)) || 1), times = qty > 1 ? ' × ' + qty : '';
  if (row.shape === 'slab') return d(row.length, u) + ' × ' + d(row.width, u) + ' × ' + d(row.thickness, su) + times;
  if (row.shape === 'beam') return d(row.length, u) + ' × ' + d(row.width, u) + ' × ' + d(row.height, u) + times;
  if (row.shape === 'column') return 'Ø' + d(row.diameter, su) + ' × ' + d(row.height, u) + times;
  if (row.shape === 'square') return d(row.width, u) + ' × ' + d(row.width, u) + ' × ' + d(row.height, u) + times;
  return d(row.length, u) + ' × ' + d(row.height, u) + ' × ' + d(row.thickness, su) + times;
}

function totals(rows, unit, waste) {
  var net = rows.reduce(function (a, r) { return a + volumeOf(r, unit); }, 0);
  return { net: net, order: net * (1 + waste / 100) };
}

function enquiryText(rows, unit, waste, grade) {
  var t = totals(rows, unit, waste);
  var lines = ['Concrete requirement from the NA RMC calculator', '', 'Measured in ' + (unit === 'm' ? 'metres' : 'feet') + ':'];
  rows.forEach(function (r, i) {
    var v = volumeOf(r, unit);
    if (v) lines.push((i + 1) + '. ' + SHAPES[r.shape].label + ' — ' + summaryOf(r, unit) + ' = ' + fmt(v) + ' m3');
  });
  lines.push('', 'Net volume: ' + fmt(t.net) + ' m3', 'Wastage allowance: ' + waste + '%', 'Suggested order: ' + fmt(t.order) + ' m3',
    'Grade: ' + (grade || 'to be advised'), '', 'Please confirm availability, mix design and a price.');
  return lines.join('\n');
}

if (typeof module !== 'undefined') module.exports = { volumeOf: volumeOf, convertRow: convertRow, fmt: fmt, enquiryText: enquiryText };

if (typeof document !== 'undefined') (function () {
  var root = document.getElementById('calculator');
  var list = root.querySelector('.calc-rows'), tpl = document.getElementById('calc-row');
  var unit = 'm', waste = 5;
  var FIELDS = ['length', 'width', 'thickness', 'height', 'diameter', 'qty'];

  function readRow(el) {
    var r = { shape: el.querySelector('[name=shape]').value };
    FIELDS.forEach(function (f) { r[f] = el.querySelector('[data-field=' + f + ']').value; });
    return r;
  }
  function rowsEls() { return Array.prototype.slice.call(list.children); }
  function rows() { return rowsEls().map(readRow); }
  function grade() { return root.querySelector('[name=calc-grade]').value; }

  function layout(el) {
    var shape = el.querySelector('[name=shape]').value, show = SHAPES[shape].fields;
    var u = unit === 'm' ? 'm' : 'ft', su = unit === 'm' ? 'mm' : 'in';
    var text = { length: 'Length (' + u + ')', width: (shape === 'square' ? 'Side (' : 'Width (') + u + ')',
      height: (shape === 'beam' ? 'Depth (' : 'Height (') + u + ')', thickness: 'Thickness (' + su + ')', diameter: 'Diameter (' + su + ')' };
    Object.keys(text).forEach(function (f) {
      var lab = el.querySelector('[data-label=' + f + ']');
      lab.hidden = show.indexOf(f) < 0;
      lab.firstElementChild.textContent = text[f];
    });
  }
  function update() {
    var rs = rows(), t = totals(rs, unit, waste);
    rowsEls().forEach(function (el, i) {
      el.querySelector('.calc-n').textContent = i + 1;
      el.querySelector('.calc-v').textContent = fmt(volumeOf(rs[i], unit)) + ' m³';
      el.querySelector('.calc-remove').hidden = rs.length < 2;
    });
    var mins = t.order; // the M1T batches roughly 1 m³ a minute
    root.querySelector('.calc-net').textContent = fmt(t.net);
    root.querySelector('.calc-order').textContent = fmt(t.order);
    root.querySelector('.calc-time').textContent = mins < 1 ? '—' : mins < 60 ? Math.ceil(mins) + ' min' : Math.floor(mins / 60) + ' hr ' + Math.ceil(mins % 60) + ' min';
  }
  function addRow() { var el = tpl.content.firstElementChild.cloneNode(true); list.appendChild(el); layout(el); update(); }

  root.addEventListener('input', function (e) {
    if (e.target.name === 'shape') layout(e.target.closest('.calc-row'));
    update();
  });
  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.unit && b.dataset.unit !== unit) {
      var next = b.dataset.unit;
      rowsEls().forEach(function (el) {
        var c = convertRow(readRow(el), next);
        FIELDS.forEach(function (f) { el.querySelector('[data-field=' + f + ']').value = c[f]; });
      });
      unit = next;
      root.querySelectorAll('[data-unit]').forEach(function (x) { x.setAttribute('aria-pressed', x.dataset.unit === unit); });
      rowsEls().forEach(layout);
    } else if (b.dataset.waste) {
      waste = Number(b.dataset.waste);
      root.querySelectorAll('[data-waste]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
    } else if (b.classList.contains('calc-add')) {
      addRow();
    } else if (b.classList.contains('calc-remove')) {
      b.closest('.calc-row').remove();
    } else if (b.classList.contains('calc-use')) {
      var form = document.querySelector('#quote form');
      form.elements.volume.value = fmt(totals(rows(), unit, waste).order);
      if (grade()) form.elements.grade.value = grade();
      document.getElementById('quote').scrollIntoView({ behavior: 'smooth' });
    } else if (b.classList.contains('calc-wa')) {
      if (window.gtag) gtag('event', 'whatsapp_click', { link_text: 'Calculator - send on WhatsApp', page_path: location.pathname });
      window.open('https://wa.me/919282290532?text=' + encodeURIComponent(enquiryText(rows(), unit, waste, grade())), '_blank', 'noopener');
    } else if (b.classList.contains('calc-mail')) {
      if (window.gtag) gtag('event', 'email_click', { page_path: location.pathname });
      location.href = 'mailto:narmc759@gmail.com?subject=' + encodeURIComponent('Concrete requirement — ' + fmt(totals(rows(), unit, waste).order) + ' m3' + (grade() ? ' ' + grade() : '')) +
        '&body=' + encodeURIComponent(enquiryText(rows(), unit, waste, grade()));
    }
    update();
  });
  addRow();
})();
