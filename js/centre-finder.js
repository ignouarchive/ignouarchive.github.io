// Find a Regional Centre by city. City list: IGNOU's Regional Centres page (data/rc-cities.json).
// State and contact details come from data/regional-centres.json, matched by name.
(function(){
  var box = document.getElementById('cq');
  var out = document.getElementById('cres');
  var cnt = document.getElementById('cCount');
  if (!box || !out || !cnt) return;

  var cities = null, states = null, studies = null, loading = null;

  function tr(key, fallback){ return (window.UI && UI.t(key)) || fallback; }
  function norm(s){ return String(s || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }

  function load(){
    if (!loading) {
      loading = Promise.all([
        fetch('data/rc-cities.json').then(function(r){ if (!r.ok) throw new Error('cities'); return r.json(); }),
        fetch('data/regional-centres.json').then(function(r){ if (!r.ok) throw new Error('centres'); return r.json(); }),
        fetch('data/study-centres.json').then(function(r){ if (!r.ok) throw new Error('study'); return r.json(); }).catch(function(){ return { centres: [] }; })
      ]).then(function(v){
        cities = v[0].centres || [];
        states = v[1].states || [];
        studies = { rc: v[2].regional_centre || '', list: v[2].centres || [] };
      }).catch(function(){ cities = []; states = []; studies = { rc: '', list: [] }; });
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
    if (c.code) head.appendChild(el('span', 'centre-code', tr('codeLabel', 'Code') + ' ' + c.code));
    li.appendChild(head);
    var d = detailsFor(c.city);
    if (!d) {
      li.appendChild(el('p', 'muted', tr('noContactYet', 'No contact details listed on this site yet. See IGNOU’s Regional Centres page for this centre.')));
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
    if (c2.website) {
      var wp = el('p', 'centre-line');
      var w = el('a', '', c2.website.replace(/^https?:\/\//, '').replace(/\/$/, ''));
      w.href = c2.website;
      w.target = '_blank';
      w.rel = 'noopener';
      wp.appendChild(w);
      li.appendChild(wp);
    }
    return li;
  }

  // Study centres (Bhubaneswar list): matched by name or by the text of their address line.
  function studyRow(c, rc){
    var li = el('li', 'centre-row');
    li.dataset.term = c.name;
    var head = el('div', 'centre-head');
    head.appendChild(el('b', '', c.name));
    head.appendChild(el('span', 'centre-code', tr('fStudy', 'Study Centre') + ' ' + c.code));
    // Only centres that are not running are labelled.
    if (c.status === 'Inactive' || c.status === 'KIA') head.appendChild(el('span', 'centre-status', c.status === 'Inactive' ? tr('inactive', c.status) : c.status));
    li.appendChild(head);
    li.appendChild(el('p', 'centre-state', tr('fRc', 'Regional Centre') + ' ' + rc));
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
      var digits = /^\d{3,6}$/.test(raw.replace(/\s+/g, '')) ? raw.replace(/\s+/g, '') : null;
      var studyHits = studies.list.filter(function(c){
        if (digits) return (String(c.contact || '').match(/\b\d{6}\b/g) || []).some(function(pin){ return pin.indexOf(digits) === 0; });
        var text = (c.name + ' ' + (c.contact || '')).toLowerCase();
        var tw = text.split(/[^a-z0-9]+/).filter(Boolean);
        return words.every(function(w){ var k = norm(w); return tw.some(function(t){ return t.indexOf(k) === 0; }); });
      });
      hits = SearchRank.byPosition(hits, function(c){ return c.city; }, raw);
      studyHits = SearchRank.byPosition(studyHits, function(c){ return c.name + ' ' + (c.contact || ''); }, raw);
      out.textContent = '';
      var ul = el('ul', 'centre-list');
      hits.forEach(function(c){ ul.appendChild(row(c)); });
      var shownStudy = studyHits.slice(0, 40);
      shownStudy.forEach(function(c){ ul.appendChild(studyRow(c, studies.rc)); });
      // Each result gets a copy-link button; the link reopens this tab with the same search typed in (?cq=).
      if (window.ItemShare) ul.querySelectorAll(':scope > li.centre-row').forEach(function(li){
        ItemShare.attach(li, ItemShare.link({ cq: li.dataset.term }, 'contacts'));
      });
      if (hits.length || shownStudy.length) out.appendChild(ul);
      else out.appendChild(el('p', 'muted', tr('noCentreMatch', 'No centre matches that city.')));
      if (studyHits.length > shownStudy.length) out.appendChild(el('p', 'muted', shownStudy.length + ' / ' + studyHits.length + '. ' + tr('narrowStudy', 'More study centres match. Type more of the name to narrow it.')));
      var total = hits.length + studyHits.length;
      cnt.hidden = false;
      cnt.textContent = total ? tr('matchesLabel', 'Matches') + ': ' + total : tr('noResultsLabel', 'No results');
    });
  }

  var timer = null;
  box.addEventListener('input', function(){ clearTimeout(timer); timer = setTimeout(render, 150); });

  document.addEventListener('uilang', function(){ if (box.value.trim()) render(); });

  // A shared result link (?cq=<name>#contacts) fills in the search and shows its results.
  var sharedCq = new URLSearchParams(location.search).get('cq');
  if (sharedCq && location.hash === '#contacts') { box.value = sharedCq; render(); }
})();
