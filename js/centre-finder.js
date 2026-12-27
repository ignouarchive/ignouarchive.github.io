// Find a Regional Centre by city. City list: IGNOU's Regional Centres page (data/rc-cities.json).
// State and contact details come from data/regional-centres.json, matched by name.
(function(){
  var box = document.getElementById('cq');
  var out = document.getElementById('cres');
  var cnt = document.getElementById('cCount');
  if (!box || !out || !cnt) return;

  var cities = null, states = null, places = null, studies = null, loading = null;

  function norm(s){ return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }

  function load(){
    if (!loading) {
      loading = Promise.all([
        fetch('data/rc-cities.json').then(function(r){ if (!r.ok) throw new Error('cities'); return r.json(); }),
        fetch('data/regional-centres.json').then(function(r){ if (!r.ok) throw new Error('centres'); return r.json(); }),
        fetch('data/rc-places.json').then(function(r){ if (!r.ok) throw new Error('places'); return r.json(); }).catch(function(){ return { states: {} }; }),
        fetch('data/study-centres.json').then(function(r){ if (!r.ok) throw new Error('study'); return r.json(); }).catch(function(){ return { centres: [] }; })
      ]).then(function(v){
        cities = v[0].centres || [];
        states = v[1].states || [];
        places = v[2].states || {};
        studies = { rc: v[3].regional_centre || '', list: v[3].centres || [] };
      }).catch(function(){ cities = []; states = []; places = {}; studies = { rc: '', list: [] }; });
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
    li.dataset.term = c.city;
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

  // Towns and offices in the single-centre states, from the India Post circle lists.
  function centreOf(stateName){
    for (var i = 0; i < states.length; i++) {
      if (states[i].name === stateName && (states[i].centres || []).length === 1) return { state: stateName, centre: states[i].centres[0] };
    }
    return null;
  }

  function placeRow(name, pin, stateName){
    var li = el('li', 'centre-row');
    li.dataset.term = name;
    var head = el('div', 'centre-head');
    head.appendChild(el('b', '', name));
    head.appendChild(el('span', 'centre-code', 'PIN ' + pin));
    li.appendChild(head);
    var d = centreOf(stateName);
    li.appendChild(el('p', 'centre-state', stateName));
    if (!d) return li;
    var c2 = d.centre;
    li.appendChild(el('p', 'centre-state', 'Regional Centre ' + c2.name));
    if (c2.email) { var mp = el('p', 'centre-line'); var mail = el('a', '', c2.email); mail.href = 'mailto:' + c2.email; mp.appendChild(mail); li.appendChild(mp); }
    (c2.phones || []).forEach(function(ph){ var tp = el('p', 'centre-line'); var a = el('a', '', ph.display); a.href = 'tel:' + ph.tel; tp.appendChild(a); li.appendChild(tp); });
    return li;
  }

  // Study centres (Bhubaneswar list): matched by name or by the text of their address line.
  function studyRow(c, rc){
    var li = el('li', 'centre-row');
    li.dataset.term = c.name;
    var head = el('div', 'centre-head');
    head.appendChild(el('b', '', c.name));
    head.appendChild(el('span', 'centre-code', 'Study Centre ' + c.code));
    li.appendChild(head);
    li.appendChild(el('p', 'centre-state', 'Regional Centre ' + rc));
    if (c.contact) li.appendChild(el('p', 'centre-line', c.contact));
    (c.phones || []).forEach(function(ph){ var tp = el('p', 'centre-line'); var a = el('a', '', ph); a.href = 'tel:' + ph.replace(/[^0-9+]/g, ''); tp.appendChild(a); li.appendChild(tp); });
    if (c.email) { var mp = el('p', 'centre-line'); var mail = el('a', '', c.email); mail.href = 'mailto:' + c.email; mp.appendChild(mail); li.appendChild(mp); }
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
      var hits = /^\d+$/.test(raw.replace(/\s+/g, '')) ? [] : cities.filter(function(c){
        var t = c.city.toLowerCase(), tn = norm(c.city);
        return words.every(function(w){ return t.indexOf(w) !== -1 || tn.indexOf(norm(w)) !== -1; });
      });
      var placeHits = [];
      var seen = {};
      var digits = /^\d{3,6}$/.test(raw.replace(/\s+/g, '')) ? raw.replace(/\s+/g, '') : null;
      Object.keys(places).forEach(function(st){
        (places[st] || []).forEach(function(pair){
          var name = pair[0], pin = pair[1];
          var ok;
          if (digits) {
            ok = pin.indexOf(digits) === 0;
          } else {
            // Places match by the start of a word, so "pune" does not match "Narapunenipalli".
            var nameWords = name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
            ok = words.every(function(w){ var k = norm(w); return nameWords.some(function(t){ return t.indexOf(k) === 0; }); });
          }
          if (!ok) return;
          var key = st + '|' + name + '|' + pin;
          if (!seen[key]) { seen[key] = true; placeHits.push({ name: name, pin: pin, state: st }); }
        });
      });
      // Earlier matches first, then by PIN and name.
      placeHits.sort(function(a, b){ return (SearchRank.pos(a.name, raw) - SearchRank.pos(b.name, raw)) || a.pin.localeCompare(b.pin) || a.name.localeCompare(b.name); });
      var studyHits = digits ? [] : studies.list.filter(function(c){
        var text = (c.name + ' ' + (c.contact || '')).toLowerCase();
        var tw = text.split(/[^a-z0-9]+/).filter(Boolean);
        return words.every(function(w){ var k = norm(w); return tw.some(function(t){ return t.indexOf(k) === 0; }); });
      });
      hits = SearchRank.byPosition(hits, function(c){ return c.city; }, raw);
      studyHits = SearchRank.byPosition(studyHits, function(c){ return c.name + ' ' + (c.contact || ''); }, raw);
      var shownPlaces = placeHits.slice(0, 40);
      out.textContent = '';
      var ul = el('ul', 'centre-list');
      hits.forEach(function(c){ ul.appendChild(row(c)); });
      shownPlaces.forEach(function(p){ ul.appendChild(placeRow(p.name, p.pin, p.state)); });
      var shownStudy = studyHits.slice(0, 40);
      shownStudy.forEach(function(c){ ul.appendChild(studyRow(c, studies.rc)); });
      // Each result gets a copy-link button; the link reopens this tab with the same search typed in (?cq=).
      if (window.ItemShare) ul.querySelectorAll(':scope > li.centre-row').forEach(function(li){
        ItemShare.attach(li, ItemShare.link({ cq: li.dataset.term }, 'contacts'));
      });
      if (hits.length || shownPlaces.length || shownStudy.length) out.appendChild(ul);
      else out.appendChild(el('p', 'muted', 'No centre matches that city.'));
      if (placeHits.length > shownPlaces.length) out.appendChild(el('p', 'muted', 'Showing ' + shownPlaces.length + ' of ' + placeHits.length + ' places. Type more of the name to narrow it.'));
      if (studyHits.length > shownStudy.length) out.appendChild(el('p', 'muted', 'Showing ' + shownStudy.length + ' of ' + studyHits.length + ' study centres. Type more of the name to narrow it.'));
      var total = hits.length + placeHits.length + studyHits.length;
      cnt.hidden = false;
      cnt.textContent = total ? total + (total === 1 ? ' match' : ' matches') : 'No results';
    });
  }

  var timer = null;
  box.addEventListener('input', function(){ clearTimeout(timer); timer = setTimeout(render, 150); });

  // A shared result link (?cq=<name>#contacts) fills in the search and shows its results.
  var sharedCq = new URLSearchParams(location.search).get('cq');
  if (sharedCq && location.hash === '#contacts') { box.value = sharedCq; render(); }
})();
