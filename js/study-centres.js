// Study Centre picker under the Bhubaneswar Regional Centre card (Contacts tab).
// Data: data/study-centres.json (IGNOU's Bhubaneswar Study Centres list, 80 centres).
(function(){
  function el(tag, cls, text){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function telOf(display){ return String(display).replace(/[^0-9+]/g, ''); }

  function build(data){
    var card = null;
    document.querySelectorAll('details.rc').forEach(function(d){
      var s = d.querySelector('summary');
      if (s && s.textContent.indexOf('Regional Centre ' + data.regional_centre) !== -1) card = d;
    });
    if (!card || card.querySelector('.sc')) return;

    var wrap = el('div', 'sc');
    var id = 'sc-' + data.regional_centre.toLowerCase();
    var label = el('label', '', 'Study Centre');
    label.htmlFor = id;
    var sel = el('select');
    sel.id = id;
    sel.appendChild(el('option', '', 'Select study centre'));
    sel.firstChild.value = '';
    var sorted = data.centres.slice().sort(function(a, b){ return a.name.localeCompare(b.name); });
    sorted.forEach(function(c){
      var o = el('option', '', c.name + ' (' + c.code + ')');
      o.value = c.code;
      sel.appendChild(o);
    });
    var out = el('div', 'sc-out');
    out.setAttribute('aria-live', 'polite');
    var count = el('p', 'muted', data.centres.length + ' study centres listed for this Regional Centre.');

    wrap.appendChild(label);
    wrap.appendChild(sel);
    wrap.appendChild(count);
    wrap.appendChild(out);
    card.appendChild(wrap);

    sel.addEventListener('change', function(){
      out.textContent = '';
      var c = data.centres.filter(function(x){ return x.code === sel.value; })[0];
      if (!c) return;
      out.appendChild(el('b', 'sc-name', c.name));
      out.appendChild(el('p', 'centre-code', 'Code ' + c.code));
      if (c.contact) out.appendChild(el('p', 'sc-line', c.contact));
      (c.phones || []).forEach(function(ph){
        var p = el('p', 'sc-line');
        var a = el('a', '', ph);
        a.href = 'tel:' + telOf(ph);
        p.appendChild(a);
        out.appendChild(p);
      });
      if (c.email) {
        var m = el('p', 'sc-line');
        var ma = el('a', '', c.email);
        ma.href = 'mailto:' + c.email;
        m.appendChild(ma);
        out.appendChild(m);
      }
      if (c.programmes) out.appendChild(el('p', 'sc-line muted', 'Programmes: ' + c.programmes));
      if (!c.phones.length && !c.email) out.appendChild(el('p', 'sc-line muted', 'No phone or email listed for this centre.'));
    });
  }

  window.studyCentresReady = fetch('data/study-centres.json')
    .then(function(r){ if (!r.ok) throw new Error('study'); return r.json(); })
    .then(function(data){
      var go = function(){ build(data); };
      if (window.partialsReady) window.partialsReady.then(go); else go();
      window.studyCentresData = data;
    })
    .catch(function(){ /* Picker is optional; the card still shows its own details. */ });
})();
