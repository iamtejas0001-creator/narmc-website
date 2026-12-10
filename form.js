// Quote form: posts to Netlify Forms ("quote") or opens WhatsApp. Ported from the old Contact.dc.html.
(function () {
  var form = document.querySelector('#quote form');
  var ok = form.querySelector('.note.ok'), err = form.querySelector('.note.err'), submit = form.querySelector('[type=submit]');
  var NAMES = ['name', 'firm', 'phone', 'email', 'grade', 'volume', 'date', 'pump', 'site', 'message'];
  var sending = false;

  function g(n) { var el = form.elements[n]; return el && el.value ? String(el.value).trim() : ''; }
  function fields() { var out = {}; NAMES.forEach(function (n) { out[n] = g(n); }); return out; }

  function save(source) {
    var data = Object.assign({ 'form-name': 'quote', 'bot-field': form.elements['bot-field'].value, source: source }, fields());
    return fetch('/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(data).toString(),
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); });
  }

  function whatsappText() {
    var rows = [['Name', g('name')], ['Firm', g('firm')], ['Phone', g('phone')], ['Email', g('email')], ['Grade', g('grade')],
      ['Volume (m³)', g('volume')], ['Pour date', g('date')], ['Pumping needed', g('pump')], ['Site location', g('site')]]
      .filter(function (r) { return r[1]; });
    var body = 'Concrete enquiry for NA RMC\n\n' + rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n');
    if (g('message')) body += '\n\nNotes:\n' + g('message');
    return body;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    sending = true;
    ok.hidden = err.hidden = true;
    submit.textContent = 'Sending…';
    save('form').then(function () {
      ok.hidden = false;
      if (window.gtag) gtag('event', 'generate_lead', { method: 'quote_form' });
      form.reset();
    }).catch(function () { err.hidden = false; }).then(function () {
      sending = false;
      submit.textContent = 'Send enquiry';
    });
  });

  form.querySelector('.form-wa').addEventListener('click', function () {
    save('whatsapp').catch(function () {});
    if (window.gtag) gtag('event', 'whatsapp_click', { link_text: 'Quote form - Send on WhatsApp', page_path: location.pathname });
    window.open('https://wa.me/919282290532?text=' + encodeURIComponent(whatsappText()), '_blank', 'noopener');
  });
})();
