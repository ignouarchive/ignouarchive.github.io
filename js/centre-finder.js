// Find a Regional Centre by city. City list: IGNOU's Regional Centres page (data/rc-cities.json).
// State and contact details come from data/regional-centres.json, matched by name.
(function(){
  var box = document.getElementById('cq');
  var out = document.getElementById('cres');
  var cnt = document.getElementById('cCount');
  if (!box || !out || !cnt) return;

  var cities = null, states = null, loading = null;

  function norm(s){ return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }

  function load(){
    if (!loading) {
      loading = Promise.all([
        fetch('data/rc-cities.json').then(function(r){ if (!r.ok) throw new Error('cities'); return r.json(); }),
        fetch('data/regional-centres.json').then(function(r){ if (!r.ok) throw new Error('centres'); return r.json(); })
      ]).then(function(v){
        cities = v[0].centres || [];
        states = v[1].states || [];
      }).catch(function(){ cities = []; states = []; });
    }
    return loading;
  }

  // Name match only: "Delhi-1" on IGNOU's page is "Delhi 1" in our data.
  function detailsFor(city){
    var key = norm(city);
    for (var i = 0; i < states.length; i++) {
      var list = states[i].centres || [];
      for (var j = 0; j < list.length; j++) {
        if (norm(list[j].name) === key) return { state: states[i].name, centre: list[j] };
      }
    }
    return null;
  }

  function el(tag, cls, text){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function row(c){
    var li = el('li', 'centre-row');
    var head = el('div', 'centre-head');
    head.appendChild(el('b', '', c.city));
    if (c.code) head.appendChild(el('span', 'centre-code', 'Code ' + c.code));
    li.appendChild(head);
    var d = detailsFor(c.city);
    if (!d) {
      li.appendChild(el('p', 'muted', 'No contact details listed on this site yet. See IGNOU’s Regional Centres page for this centre.'));
      return li;
    }
    li.appendChild(el('p', 'centre-state', d.state));
    var c2 = d.centre;
    if (c2.email) {
      var mail = el('a', '', c2.email);
      mail.href = 'mailto:' + c2.email;
      var mp = el('p', 'centre-line');
      mp.appendChild(mail);
      li.appendChild(mp);
    }
    (c2.phones || []).forEach(function(ph){
      var tp = el('p', 'centre-line');
      var a = el('a', '', ph.display);
      a.href = 'tel:' + ph.tel;
      tp.appendChild(a);
      li.appendChild(tp);
    });
    return li;
  }

  var seq = 0;
  function render(){
    var my = ++seq;
    var raw = box.value.trim();
    out.textContent = '';
    if (!raw) { cnt.hidden = true; cnt.textContent = ''; return; }
    load().then(function(){
      if (my !== seq) return;
      var words = raw.toLowerCase().split(/\s+/).filter(Boolean);
      var hits = cities.filter(function(c){
        var t = c.city.toLowerCase(), tn = norm(c.city);
        return words.every(function(w){ return t.indexOf(w) !== -1 || tn.indexOf(norm(w)) !== -1; });
      });
      out.textContent = '';
      var ul = el('ul', 'centre-list');
      hits.forEach(function(c){ ul.appendChild(row(c)); });
      if (hits.length) out.appendChild(ul);
      else out.appendChild(el('p', 'muted', 'No centre matches that city.'));
      cnt.hidden = false;
      cnt.textContent = hits.length ? hits.length + (hits.length === 1 ? ' centre' : ' centres') : 'No results';
    });
  }

  var timer = null;
  box.addEventListener('input', function(){ clearTimeout(timer); timer = setTimeout(render, 150); });
})();
