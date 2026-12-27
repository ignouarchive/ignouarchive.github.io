(function(){
  function initAssignments(data){
  if (!data.master || !data.master.length) {
    var none = document.getElementById('ares');
    if (none) none.textContent = UI.t('nothing');
  }
  var q = document.getElementById('aq');
  var prog = document.getElementById('aprog');
  var sel = document.getElementById('asess');
  var med = document.getElementById('amed');
  var results = document.getElementById('ares');
  var count = document.getElementById('acount');
  var progBox = document.getElementById('aprogbox');
  var CAP = 400;
  var HL = '';
  function hl(parent, text, raw){
    text = String(text || '');
    var i = raw ? text.toLowerCase().indexOf(raw.toLowerCase()) : -1;
    if (i === -1) { parent.appendChild(document.createTextNode(text)); return parent; }
    parent.appendChild(document.createTextNode(text.slice(0, i)));
    parent.appendChild(elClass('mark', '', text.slice(i, i + raw.length)));
    parent.appendChild(document.createTextNode(text.slice(i + raw.length)));
    return parent;
  }
  var MONTH = { january: 1, july: 7 };
  var view = 'course';

  function norm(s){ return String(s || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ''); }
  function elClass(tag, cls, text){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== null && text !== undefined) n.textContent = text;
    return n;
  }
  // The row's own label (session tag or course code) is the link to its paper; no separate Open link.
  function linked(node, url){
    if (!/^https:\/\//i.test(url || '')) return node;
    var a = elClass('a', node.className + ' row-link', node.textContent);
    a.href = url; a.target = '_blank'; a.rel = 'noopener';
    return a;
  }
  // Due dates and last-updated date, shown only where the data has them
  function tr(key, fallback){ return (window.UI && UI.t(key)) || fallback; }
  function dateLines(r){
    var lines = [];
    if (r.dueJune) lines.push(tr('dueJuneLabel', 'Due for June Term-End') + ': ' + r.dueJune);
    if (r.dueDec) lines.push(tr('dueDecLabel', 'Due for Dec Term-End') + ': ' + r.dueDec);
    if (r.dueDecPage) lines.push(tr('dueDecLabel', 'Due for Dec Term-End') + ': ' + r.dueDecPage);
    if (r.updated) lines.push(tr('updatedLabel', 'Updated') + ': ' + r.updated);
    return lines;
  }
  // One date per line in a block of its own, so the row reads as: session and medium, then dates, then Open.
  function addDates(li, r){
    var lines = dateLines(r);
    if (!lines.length) return;
    var box = elClass("div", "dates");
    lines.forEach(function(t){ box.appendChild(elClass("span", "", t)); });
    li.appendChild(box);
  }
  // Latest session in a label such as "July 2026,January 2027" => 2027*10+1
  function sessKey(s){
    var best = 0, re = /(january|july)\s*(\d{4})/gi, m;
    while ((m = re.exec(s || ''))) {
      var k = parseInt(m[2], 10) * 10 + MONTH[m[1].toLowerCase()];
      if (k > best) best = k;
    }
    if (!best) { var y = /(\d{4})/.exec(s || ''); if (y) best = parseInt(y[1], 10) * 10; }
    return best;
  }
  function sessionsDesc(list){
    return list.slice().sort(function(a, b){
      var d = sessKey(b) - sessKey(a);
      return d !== 0 ? d : a.localeCompare(b, 'en');
    });
  }
  // Medium match ignores case, so 'HINDI' and 'Hindi' are the same medium.
  function hasMedium(r, want){
    var w = String(want).toLowerCase();
    return (r.medium || '').split(/\s*[/,]\s*/).some(function(v){ return v.toLowerCase() === w; });
  }
  function fillSelect(node, values){
    values.forEach(function(v){ var o = elClass('option', '', v); o.value = v; node.appendChild(o); });
  }

  var PROG = data.programmes || {};
  function pname(code){
    var parts = String(code || '').split(/,\s*/).map(function(c){
      return PROG[c] ? PROG[c].alias : c;
    });
    return parts.join(' / ');
  }
  function rowUnits(r){ return [r.course + " " + (r.title || "")].concat(String(r.programme || "").split(/,\s*/).map(function(c){ return PROG[c] ? PROG[c].alias + " " + PROG[c].name : c; })); }
  var unitCache = { q: null, hit: false };
  function anyUnitHit(q){
    if (unitCache.q !== q) {
      unitCache.q = q;
      unitCache.hit = data.master.some(function(r){ if (!r._units) r._units = rowUnits(r); return SearchRank.unitMatch(r._units, q); });
    }
    return unitCache.hit;
  }
  function pnames(code){
    return String(code || '').split(/,\s*/).map(function(c){
      return PROG[c] ? PROG[c].alias + ' ' + PROG[c].name : c;
    }).join(' ');
  }
  // Short header for a group: first three names, then a count of the rest
  function pshort(code){
    var parts = String(code || '').split(/,\s*/).map(function(c){ return PROG[c] ? PROG[c].alias : c; });
    var more = parts.length - 3;
    var head = parts.slice(0, 3).join(' / ');
    return more > 0 ? head + ' + ' + more + ' more' : head;
  }
  function ccodes(code){
    var c = String(code || '').split(/,\s*/);
    return c.length > 6 ? c.slice(0, 6).join(', ') + ' + ' + (c.length - 6) + ' more' : c.join(', ');
  }
  // Earliest position of the typed text among a course's rows (a course is one code with several rows).
  function coursePos(rs, raw){
    return Math.min.apply(null, rs.map(function(r){ return SearchRank.pos(r.course + ' ' + (r.title || ''), raw); }));
  }

  function renderProgramme(rows){
    var byProg = {}, progOrder = [];
    rows.forEach(function(r){
      var p = r.programme || 'Other';
      if (!byProg[p]) { byProg[p] = {}; progOrder.push(p); }
      if (!byProg[p][r.course]) byProg[p][r.course] = [];
      byProg[p][r.course].push(r);
    });
    var pscore = {};
    rows.forEach(function(r){ var p = r.programme || 'Other'; pscore[p] = Math.max(pscore[p] || 0, (r._lt ? 10 : 0) + (r._hit || 0)); });
    progOrder.sort(function(a, b){ return (pscore[b] - pscore[a]) || pname(a).localeCompare(pname(b), 'en', { numeric: true }); });
    var shown = 0;
    progOrder.forEach(function(p){
      if (shown >= CAP) return;
      var codes = Object.keys(byProg[p]).sort(function(a, b){ return (coursePos(byProg[p][a], HL) - coursePos(byProg[p][b], HL)) || a.localeCompare(b, 'en', { numeric: true }); });
      var box = elClass('details', 'pgrp');
      if (progOrder.length === 1) box.open = true;
      var h = elClass('summary', '', pshort(p));
      h.appendChild(elClass('small', '', ccodes(p) + ' · ' + UI.t('coursesN')(codes.length)));
      box.appendChild(h);
      codes.forEach(function(c){
        if (shown >= CAP) return;
        var wrap = elClass('div', 'course');
        var h3 = hl(elClass('h3', ''), c || pname(p), HL);
        var tt = (byProg[p][c].filter(function(r){ return r.title; })[0] || {}).title;
        if (tt) hl(h3.appendChild(elClass('span', 'ttl')), tt, HL);
        wrap.appendChild(h3);
        var ul = elClass('ul', '');
        byProg[p][c].slice().sort(function(a, b){ return sessKey(b.sessions) - sessKey(a.sessions); }).forEach(function(r){
          if (shown >= CAP) return;
          shown++;
          var li = elClass('li', ''); li.dataset.course = (typeof r !== 'undefined' && r && r.course) || '';
          li.appendChild(linked(elClass('span', 'tag', r.sessions || UI.t('notStated')), r.url));
          if (r.medium) li.appendChild(elClass('span', 'muted', r.medium));
          addDates(li, r);
          ul.appendChild(li);
        });
        wrap.appendChild(ul);
        box.appendChild(wrap);
      });
      results.appendChild(box);
    });
    return { total: rows.length, shown: shown, groups: progOrder.length };
  }

  // Rows grouped by programme code, programmes sorted by name
  function groupByProgramme(rows){
    var byP = {}, pOrder = [];
    rows.forEach(function(r){
      var key = r.programme || 'Other';
      if (!byP[key]) { byP[key] = []; pOrder.push(key); }
      byP[key].push(r);
    });
    pOrder.sort(function(a, b){ return pname(a).localeCompare(pname(b), 'en', { numeric: true }); });
    return { byP: byP, pOrder: pOrder };
  }
  // Best text match first (per the search), then course code
  function byCourseRank(a, b){
    return (SearchRank.pos(a.course + ' ' + (a.title || ''), HL) - SearchRank.pos(b.course + ' ' + (b.title || ''), HL)) || a.course.localeCompare(b.course, 'en', { numeric: true });
  }
  // One assignment as a list item
  function assignmentItem(r){
    var li = elClass('li', ''); li.dataset.course = r.course || '';
    li.appendChild(linked(elClass('span', 'code', r.course || pname(r.programme)), r.url));
    if (r.title) li.appendChild(elClass('span', 'ttl', r.title));
    if (r.medium) li.appendChild(elClass('span', 'muted', r.medium));
    addDates(li, r);
    return li;
  }

  function renderSession(rows){
    var g = groupByProgramme(rows), byP = g.byP, pOrder = g.pOrder;
    var shown = 0;
    pOrder.forEach(function(pk){
      if (shown >= CAP) return;
      var items = byP[pk];
      var bySess = {}, sOrder = [];
      items.forEach(function(r){
        var k = r.sessions || UI.t('notStated');
        if (!bySess[k]) { bySess[k] = []; sOrder.push(k); }
        bySess[k].push(r);
      });
      sOrder = sessionsDesc(sOrder);
      var box = elClass('details', 'pgrp');
      if (pOrder.length === 1) box.open = true;
      var h = elClass('summary', '', pshort(pk));
      h.appendChild(elClass('small', '', ccodes(pk) + ' · ' + UI.t('assignmentsN')(items.length)));
      box.appendChild(h);
      sOrder.forEach(function(k){
        if (shown >= CAP) return;
        var sub = elClass('div', 'course');
        sub.appendChild(elClass('h3', '', k));
        var ul = elClass('ul', '');
        bySess[k].slice().sort(byCourseRank).forEach(function(r){
          if (shown >= CAP) return;
          shown++;
          ul.appendChild(assignmentItem(r));
        });
        sub.appendChild(ul);
        box.appendChild(sub);
      });
      results.appendChild(box);
    });
    return { total: rows.length, shown: shown, groups: pOrder.length };
  }

  // Session index: every session, newest first; contents are built when opened
  function fillSessionGroup(box, rows){
    var g = groupByProgramme(rows), byP = g.byP, pOrder = g.pOrder;
    pOrder.forEach(function(pk){
      var sub = elClass('details', 'pgrp');
      var sum = elClass('summary', '', pshort(pk));
      sum.appendChild(elClass('small', '', ccodes(pk) + ' · ' + UI.t('assignmentsN')(byP[pk].length)));
      sub.appendChild(sum);
      var ul = elClass('ul', '');
      byP[pk].slice().sort(byCourseRank).forEach(function(r){ ul.appendChild(assignmentItem(r)); });
      sub.appendChild(ul);
      box.appendChild(sub);
    });
  }
  function renderSessionIndex(){
    var bySess = {}, order = [];
    // One group per individual session; an assignment appears under each session it is offered in
    data.master.forEach(function(r){
      if (med.value && !hasMedium(r, med.value)) return;
      var ks = (r.sessions || UI.t('notStated')).split(/,\s*/);
      ks.forEach(function(k, i){
        k = k.trim();
        if (!k || ks.indexOf(k) !== i) return;
        if (!bySess[k]) { bySess[k] = []; order.push(k); }
        bySess[k].push(r);
      });
    });
    order = sessionsDesc(order);
    order.forEach(function(k){
      var box = elClass('details', 'pgrp');
      var sum = elClass('summary', '', k);
      sum.appendChild(elClass('small', '', UI.t('assignmentsN')(bySess[k].length)));
      box.appendChild(sum);
      var built = false;
      box.addEventListener('toggle', function(){
        if (box.open && !built) { built = true; fillSessionGroup(box, bySess[k]); }
      });
      results.appendChild(box);
    });
    count.textContent = UI.t('sessionsN')(order.length) + ' · ' + UI.t('assignmentsN')(data.master.length);
  }

  // Course-code index: rows sorted by normalised course code, so code queries jump straight to matches.
  var CODE_IDX = null;
  function buildCodeIdx(){
    CODE_IDX = data.master.map(function(r, i){ return { cn: norm(r.course), i: i }; });
    CODE_IDX.sort(function(a, b){ return a.cn < b.cn ? -1 : (a.cn > b.cn ? 1 : 0); });
  }
  function codeCandidates(prefix){
    if (!CODE_IDX) buildCodeIdx();
    var lo = 0, hi = CODE_IDX.length;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (CODE_IDX[mid].cn < prefix) lo = mid + 1; else hi = mid; }
    var out = [];
    for (var k = lo; k < CODE_IDX.length && CODE_IDX[k].cn.indexOf(prefix) === 0; k++) out.push(CODE_IDX[k].i);
    return out;
  }
  function codeMatch(r, t){
    if (!r._cd) r._cd = norm(r.course);
    if (!r._pc) r._pc = String(r.programme || '').split(/,\s*/).map(norm);
    return r._cd === t || r._pc.indexOf(t) !== -1;
  }
  // Keep the search and filters in the address (?aq=&prog=&sess=&med=&scope=), so the Share button copies them.
  function saveState(){
    try{
      var u = new URL(location.href);
      var put = function(k, v){ if (v) u.searchParams.set(k, v); else u.searchParams.delete(k); };
      put('aq', q.value.trim());
      put('prog', prog.value);
      put('sess', sel.value);
      put('med', med.value);
      put('scope', scope === 'earlier' ? 'earlier' : '');
      history.replaceState(history.state, '', u);
    }catch(e){ /* address bar unavailable */ }
  }
  function renderAssignments(){
    saveState();
    results.textContent = '';
    var term = norm(q.value);
    // A typed search gets the flat search-row style (styles.css); filter-only lists keep their cards.
    results.classList.toggle('is-search', !!term);
    var p = prog.value, s = sel.value, m = med.value;
    if (!term && !p && !s && !m){
      if (view === 'session') { renderSessionIndex(); return; }
      count.textContent = '';
      return;
    }
    HL = q.value.trim();
    var codeQuery = term && /\d/.test(term) && /^[a-z]+\d/.test(term);
    var pool = codeQuery ? codeCandidates(term).map(function(i){ return data.master[i]; }) : data.master;
    // A typed course code or programme code matches exactly. Other text falls back to word matching.
    var exact = !!term && data.master.some(function(r){ return codeMatch(r, term); });
    var rows = pool.filter(function(r){
      if (p && (r.programme || '').split(/,\s*/).indexOf(p) === -1) return false;
      // Current = offered in a current session (July 2026, January 2027); Earlier years = all others.
      var isCur = (r.sessions || '').split(/,\s*/).some(function(t){ return CURRENT_SESSIONS.indexOf(t) !== -1; });
      if (scope === 'current' && !isCur) return false;
      if (scope === 'earlier' && isCur) return false;
      if (s && (r.sessions || '').split(/,\s*/).indexOf(s) === -1) return false;
      if (m && !hasMedium(r, m)) return false;
      if (!term) return true;
      if (exact && !codeMatch(r, term)) return false;
      // Match each typed word inside a single word of the row, so "MAHI" no longer matches "MA Hindi" across the space.
      if (!r._s) r._s = (r.course + ' ' + (r.title || '') + ' ' + r.programme + ' ' + pnames(r.programme) + ' ' + r.sessions).toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).join(' ');
      var qWords = q.value.trim().split(/\s+/).map(norm).filter(Boolean);
      if (window.SearchRank) { if (!r._units) r._units = rowUnits(r); if (!(SearchRank.unitMatch(r._units, q.value) || (!anyUnitHit(q.value) && SearchRank.mixedMatch(r._s, q.value)))) return false; } else if (!qWords.every(function(w){ return r._s.indexOf(w) !== -1; })) return false;
      if (!r._ct) r._ct = norm(r.course + ' ' + (r.title || ''));
      if (!r._pn) r._pn = norm(r.programme + ' ' + pnames(r.programme));
      // Priority: programme code (6), course code starts with term (5), course code contains it (4), programme name (3), course title (2), other (1).
      if (!r._cd) r._cd = norm(r.course);
      if (!r._pc) r._pc = String(r.programme || '').split(/,\s*/).map(norm);
      var cdAt = r._cd.indexOf(term);
      var pcHit = r._pc.some(function(c){ return c.indexOf(term) === 0; });
      r._hit = pcHit ? 6 : (cdAt === 0 ? 5 : (cdAt !== -1 ? 4 : (r._pn.indexOf(term) !== -1 ? 3 : (r._ct.indexOf(term) !== -1 ? 2 : 1))));
      r._lt = r._s.indexOf(norm(q.value.trim())) !== -1 ? 1 : 0;
      return true;
    });
    if (!rows.length){
      results.appendChild(elClass('p', 'hint', UI.t('nothing')));
      count.textContent = UI.t('assignmentsN')(0);
      return;
    }
    var info = view === 'course' ? renderProgramme(rows) : renderSession(rows);
    var txt = UI.t('assignmentsN')(info.total);
    if (info.shown < info.total) txt += UI.t('showing')(info.shown);
    count.textContent = txt;
  }

  var LEVEL = ["Bachelor's Programmes", "Master's Programmes", "PG Diploma Programmes", "PG Certificate Programmes", "Diploma Programmes", "Certificate Programmes"];
  var LEVEL_PAGE = { "Bachelor's Programmes": "level-bachelors", "Master's Programmes": "level-masters", "PG Diploma Programmes": "level-pg-diploma", "PG Certificate Programmes": "level-pg-certificate", "Diploma Programmes": "level-diploma", "Certificate Programmes": "level-certificate" };
  function rank(g){ var i = LEVEL.indexOf(g); return i === -1 ? 99 : i; }
  function levelLabel(g){ var i = LEVEL.indexOf(g); var names = UI.t('levels'); return (i === -1 || !names) ? g : names[i]; }
  function renderProgPages(){
    progBox.textContent = '';
    var term = norm(q.value);
    var groups = {}, order = [];
    data.programme.forEach(function(p){
      if (term && norm(p.label + ' ' + p.group).indexOf(term) === -1) return;
      if (!groups[p.group]) { groups[p.group] = []; order.push(p.group); }
      groups[p.group].push(p);
    });
    if (!order.length){
      progBox.appendChild(elClass('p', 'hint', term ? UI.t('noPagesMatch') : UI.t('noPages')));
      return;
    }
    order.sort(function(a, b){ return rank(a) - rank(b); });
    var linkCards = !term && order.every(function(g){ return LEVEL_PAGE.hasOwnProperty(g); });
    if (linkCards){
      // Without a search, each level card opens its own page in this tab (see scripts/build-programme-pages.js).
      order.forEach(function(g){
        var card = elClass('a', 'lvl-card', '');
        card.href = 'programmes/' + LEVEL_PAGE[g] + '.html';
        card.appendChild(elClass('span', '', levelLabel(g)));
        card.appendChild(elClass('small', '', UI.t('pagesN')(groups[g].length)));
        progBox.appendChild(card);
      });
      return;
    }
    order.forEach(function(g){
      var box = elClass('details', 'pgrp');
      if (term) box.open = true;
      var sum = elClass('summary', '', levelLabel(g));
      sum.appendChild(elClass('small', '', UI.t('pagesN')(groups[g].length)));
      box.appendChild(sum);
      var ul = elClass('ul', '');
      groups[g].slice().sort(function(a, b){ return a.label.localeCompare(b.label, 'en', { numeric: true }); }).forEach(function(p){
        var li = elClass('li', ''); li.dataset.course = (typeof r !== 'undefined' && r && r.course) || '';
        li.appendChild(linked(elClass('span', '', p.label), p.url));
        ul.appendChild(li);
      });
      box.appendChild(ul);
      progBox.appendChild(box);
    });
  }

  var scope = 'current';
  var CURRENT_SESSIONS = ['July 2026', 'January 2027'];
  function setScopeButtons(v){
    scope = v;
    document.getElementById('as-current').setAttribute('aria-pressed', String(v === 'current'));
    document.getElementById('as-earlier').setAttribute('aria-pressed', String(v === 'earlier'));
  }
  function setScope(v){
    setScopeButtons(v);
    renderAssignments();
  }

  var progs = {}, sessions = {};
  data.master.forEach(function(r){
    (r.programme || '').split(/,\s*/).forEach(function(c){ if (c) progs[c] = true; });
    (r.sessions || '').split(/,\s*/).forEach(function(t){ if (t) sessions[t] = true; });
  });
  var progCodes = Object.keys(progs).sort(function(a, b){ return pname(a).localeCompare(pname(b), 'en', { numeric: true }); });
  fillSelect(prog, progCodes);
  Array.prototype.forEach.call(prog.options, function(o){
    if (o.value && PROG[o.value]) o.textContent = PROG[o.value].alias + ' (' + o.value + ')';
  });
  fillSelect(sel, sessionsDesc(Object.keys(sessions)));
  var mediums = {};
  data.master.forEach(function(r){ (r.medium || '').split(/\s*[/,]\s*/).forEach(function(v){ if (v) mediums[v] = true; }); });
  // One option per medium: prefer the mixed-case spelling ('Hindi') over an all-caps one ('HINDI').
  var canon = {};
  Object.keys(mediums).forEach(function(v){
    var k = v.toLowerCase(), cur = canon[k];
    if (!cur || (cur === cur.toUpperCase() && v !== v.toUpperCase())) canon[k] = v;
  });
  fillSelect(med, Object.keys(canon).map(function(k){ return canon[k]; }).sort());

  var qTimer = 0;
  q.addEventListener('input', function(){ clearTimeout(qTimer); qTimer = setTimeout(function(){ renderAssignments(); renderProgPages(); }, 80); });
  document.addEventListener('uilang', function(){ renderAssignments(); renderProgPages(); });
  prog.addEventListener('change', renderAssignments);
  sel.addEventListener('change', renderAssignments);
  med.addEventListener('change', renderAssignments);
  document.getElementById('aclear').addEventListener('click', function(){ q.value=''; prog.value=''; sel.value=''; med.value=''; [prog, sel, med].forEach(function(x){ x.dispatchEvent(new Event('change')); }); renderAssignments(); renderProgPages(); });
  document.getElementById('as-current').addEventListener('click', function(){ setScope('current'); });
  document.getElementById('as-earlier').addEventListener('click', function(){ setScope('earlier'); });

  // A shared link (?aq=&prog=&sess=&med=&scope=#assignments) restores the search and filters before the first render.
  if (sharedQuery && q) q.value = sharedQuery;
  if (sharedProg) pickOption(prog, sharedProg);
  if (sharedSess) pickOption(sel, sharedSess);
  if (sharedMed) pickOption(med, sharedMed);
  if (sharedScope === 'earlier') setScopeButtons('earlier');
  renderAssignments();
  renderProgPages();
  }
  // A shared link (?aq=<course>&prog=&sess=&med=&scope=#assignments) opens that search with its filters.
  var sharedParams = new URLSearchParams(location.search);
  var sharedQuery = sharedParams.get('aq');
  var sharedProg = sharedParams.get('prog');
  var sharedSess = sharedParams.get('sess');
  var sharedMed = sharedParams.get('med');
  var sharedScope = sharedParams.get('scope');
  // Select the option whose value matches, ignoring case ('english' finds 'English').
  function pickOption(node, want){
    var w = String(want).toLowerCase();
    Array.prototype.some.call(node.options, function(o){
      if (o.value && o.value.toLowerCase() === w) { node.value = o.value; return true; }
      return false;
    });
  }
  var READY = null;
  window.ensureAssignments = function(){
    if (!READY) {
      READY = fetch('data/assignments-data.json')
        .then(function(r){ if (!r.ok) throw new Error('data'); return r.json(); })
        .then(function(d){ initAssignments(d); })
        .catch(function(){ READY = null; var m = document.getElementById('ares'); if (m) m.textContent = UI.t('loadErr'); });
    }
    return READY;
  };
  if (location.hash === '#assignments') window.ensureAssignments();
})();
