// Study Centre picker under the Bhubaneswar Regional Centre card (Contacts tab).
// Data: data/study-centres.json (IGNOU's Learner Support Centres list for Bhubaneswar, as on 13.11.2026).
(function(){
  function tr(key, fallback){ return (window.UI && UI.t(key)) || fallback; }
  function el(tag, cls, text){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function telOf(display){ return String(display).replace(/[^0-9+]/g, ''); }

  // Pincode lookup: data/pincodes-odisha.json (Odisha post offices), loaded on first use.
  var pinData = null, pinLoading = null;
  function loadPins(){
    if (!pinLoading) pinLoading = fetch('data/pincodes-odisha.json')
      .then(function(r){ if (!r.ok) throw new Error('pincodes'); return r.json(); })
      .then(function(d){ pinData = d; return d; })
      .catch(function(){ pinLoading = null; return null; });
    return pinLoading;
  }
  // A centre's pincode is the 7xxxxx number in its address (55 of 66 have one).
  function pinOf(c){ var m = /\b(7\d{5})\b/.exec(c.contact || ''); return m ? m[1] : null; }

  function build(data){
    var card = null;
    document.querySelectorAll('details.rc').forEach(function(d){
      var s = d.querySelector('summary');
      if (s && s.textContent.indexOf('Regional Centre ' + data.regional_centre) !== -1) card = d;
    });
    if (!card || card.querySelector('.sc')) return;

    var wrap = el('div', 'sc');
    var id = 'sc-' + data.regional_centre.toLowerCase();

    var pinBox = el('div', 'pin-lookup');
    var pinLabel = el('label', '', tr('pinLabel', 'Find a study centre by pincode'));
    pinLabel.htmlFor = 'pin-' + id;
    var pin = el('input');
    pin.id = 'pin-' + id;
    pin.type = 'text';
    pin.inputMode = 'numeric';
    pin.maxLength = 6;
    pin.autocomplete = 'postal-code';
    pin.placeholder = 'e.g. 751013';
    var pinOut = el('div', 'pin-out');
    pinOut.setAttribute('aria-live', 'polite');
    pinBox.appendChild(pinLabel);
    pinBox.appendChild(pin);
    pinBox.appendChild(pinOut);
    wrap.appendChild(pinBox);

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

    function showCentre(code){
      sel.value = code;
      sel.dispatchEvent(new Event('change'));
      sel.scrollIntoView({ block: 'nearest' });
    }
    pin.addEventListener('input', function(){
      var v = pin.value.replace(/\D/g, '');
      if (v !== pin.value) pin.value = v;
      pinOut.textContent = '';
      if (v.length !== 6) return;
      loadPins().then(function(pd){
        pinOut.textContent = '';
        if (!pd) { pinOut.appendChild(el('p', 'sc-line muted', tr('pinNotLoaded', 'The pincode list could not be loaded.'))); return; }
        if (v !== pin.value) return;
        var po = pd[v];
        if (!po) { pinOut.appendChild(el('p', 'sc-line muted', tr('pinNotFound', 'This pincode is not in the Odisha post office list.'))); return; }
        pinOut.appendChild(el('p', 'sc-line muted', po.o.join(', ') + ' (' + po.d + ' division, ' + po.r + ' region)'));
        var hits = data.centres.filter(function(c){ return pinOf(c) === v; });
        if (!hits.length) {
          pinOut.appendChild(el('p', 'sc-line', 'No study centre is listed at this pincode. Choose a centre from the list below.'));
          return;
        }
        hits.forEach(function(c){
          var row = el('p', 'sc-line');
          row.appendChild(el('b', '', c.name + ' (' + c.code + ') '));
          var btn = el('button', 'linkish', tr('showDetails', 'Show details'));
          btn.type = 'button';
          btn.addEventListener('click', function(){ showCentre(c.code); });
          row.appendChild(btn);
          pinOut.appendChild(row);
        });
      });
    });

    sel.addEventListener('change', function(){
      out.textContent = '';
      var c = data.centres.filter(function(x){ return x.code === sel.value; })[0];
      if (!c) return;
      out.appendChild(el('b', 'sc-name', c.name));
      out.appendChild(el('p', 'centre-code', 'Code ' + c.code));
      if (c.status && c.status !== 'Active') out.appendChild(el('p', 'sc-line sc-status', tr('statusLabel', 'Status') + ': ' + c.status));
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
