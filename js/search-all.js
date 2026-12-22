// Search all: one box across course books, assignments and question papers.
// Course books come from the list already on the page; assignments and papers load on first use.
(function(){
  function tr(key, fallback){ return (window.UI && UI.t(key)) || fallback; }
  var box = document.getElementById('sq');
  var out = document.getElementById('sres');
  var cnt = document.getElementById('sCount');
  if (!box || !out || !cnt) return;

  var courses = null, assigns = null, papers = null, contacts = null, notices = null, links = null, help = null;
  var loading = {};

  var norm = SearchRank.norm;
  function matcher(raw){
    return function(text){ return SearchRank.matches(text, raw); };
  }

  function loadCourses(){
    if (courses) return courses;
    if (!document.querySelector('#res li')) {
      // Course rows load on first use (js/search-tabs.js); search again once they are in.
      if (window.loadCourseBooks) window.loadCourseBooks();
      return [];
    }
    courses = [].slice.call(document.querySelectorAll('#res li')).map(function(li){
      var b = li.querySelector('b'), s = li.querySelector('span'), a = li.querySelector('a');
      var code = b ? b.textContent.trim() : '';
      var title = s ? s.textContent.trim() : '';
      var progs = (li.dataset.progs || '').split(' ').filter(Boolean).map(function(c){
        return window.SearchRank && window.PROG_NAMES ? SearchRank.progText(window.PROG_NAMES[c] || '') : '';
      }).join(' ');
      return { code: code, title: title, url: a ? a.href : '', text: code + ' ' + title + ' ' + progs, units: [code + ' ' + title].concat((li.dataset.progs || '').split(' ').filter(Boolean).map(function(c){ return window.SearchRank && window.PROG_NAMES ? SearchRank.progText(window.PROG_NAMES[c] || '') : ''; })) };
    });
    return courses;
  }

  function loadJson(key, file, pick){
    if (!loading[key]) {
      loading[key] = fetch(file)
        .then(function(r){ if (!r.ok) throw new Error(file); return r.json(); })
        .then(pick)
        .catch(function(){ return []; });
    }
    return loading[key];
  }

  function loadAssigns(){
    return loadJson('assign', 'assignments-data.json', function(d){
      return (d.master || []).map(function(r){
        return { code: r.course || '', title: r.title || '', prog: r.programme || '', url: r.url || '', text: (r.course || '') + ' ' + (r.title || '') + ' ' + (r.programme || '') };
      });
    }).then(function(list){ assigns = list; return list; });
  }

  // Matching text for a paper, the same as the question papers tab. Programme names need the course list on the page, so
  // the text is kept only once that list is there.
  function paperText(p){
    if(!window.pyqSearchText) return p.text;
    if(!document.querySelector('#res li[data-progs]')) return p.code;
    if(p.full === undefined) p.full = window.pyqSearchText(p.code);
    return p.full;
  }
  // Question papers: rows are [session, course label, path]; the PDF lives at ignou.ac.in + path.
  function loadPapers(){
    return loadJson('papers', 'pyq.json', function(d){
      return (d.rows || []).map(function(r){
        var base = (window.SearchRank && SearchRank.paperBase) ? SearchRank.paperBase(r[1]) : r[1];
        return { code: base, session: r[0], url: 'https://www.ignou.ac.in' + r[2], text: base };
      });
    }).then(function(list){ papers = list; return list; });
  }

  // Contacts: Regional Centres (by name and state) and the Bhubaneswar study centres.
  function contactRow(c){
    var first = (c.phones && c.phones[0]) || null;
    var href = first ? 'tel:' + first.replace(/[^0-9+]/g, '') : (c.email ? 'mailto:' + c.email : '#contacts');
    return { url: href, label: c.label, sub: c.sub, text: c.text };
  }
  function loadContacts(){
    if (!loading.contacts) {
      loading.contacts = Promise.all([
        fetch('data/regional-centres.json').then(function(r){ if (!r.ok) throw new Error('rc'); return r.json(); }),
        fetch('data/study-centres.json').then(function(r){ if (!r.ok) throw new Error('sc'); return r.json(); })
      ]).then(function(v){
        var list = [];
        (v[0].states || []).forEach(function(st){
          (st.centres || []).forEach(function(c){
            var phones = (c.phones || []).map(function(p){ return p.display; });
            list.push(contactRow({ label: 'Regional Centre ' + c.name, sub: st.name + (phones.length ? ' · ' + phones[0] : ''), phones: (c.phones || []).map(function(p){ return p.display; }), email: c.email, text: c.name + ' ' + st.name }));
          });
        });
        var sc = v[1];
        (sc.centres || []).forEach(function(c){
          list.push(contactRow({ label: c.name, sub: 'Study Centre ' + c.code + ' · ' + sc.regional_centre + ' RC', phones: c.phones || [], email: c.email, text: c.name + ' ' + c.code + ' ' + (c.contact || '') }));
        });
        contacts = list;
        return list;
      }).catch(function(){ contacts = []; return contacts; });
    }
    return loading.contacts;
  }

  // Notices: one row per notice; the text covers category, centre, title, body, session names and programmes.
  function loadNotices(){
    return loadJson('notices', 'data/notices.json', function(d){
      return (d.notices || []).map(function(n){
        var sessions = (n.sessions || []).map(function(s){ return [s.time, s.centre, s.name].join(' '); });
        var progs = (n.programmes || []).join(' ');
        var label = n.title || n.category || 'Notice';
        return {
          url: /^https:\/\//.test(n.link || '') ? n.link : '#notices',
          label: label,
          sub: [n.date, n.rc, n.category].filter(Boolean).join(' · '),
          text: [n.category, n.rc, n.title, n.text, n.date, progs].concat(sessions).join(' ')
        };
      });
    }).then(function(list){ notices = list; return list; });
  }

  // Quick links: every link in the Links tab, with its category as the subtitle.
  function loadLinks(){
    return loadJson('links', 'data/quick-links.json', function(d){
      var list = [];
      (d.categories || []).forEach(function(cat){
        (cat.items || []).forEach(function(it){
          list.push({ url: it.url || '#links', label: it.label || '', sub: cat.heading || '', text: (it.label || '') + ' ' + (cat.heading || '') });
        });
      });
      return list;
    }).then(function(list){ links = list; return list; });
  }

  // Helpdesk: one row per office (label), opening its first number or address.
  function loadHelp(){
    return loadJson('help', 'data/helpdesk.json', function(d){
      return (d.rows || []).map(function(r){
        var texts = [];
        var first = null;
        (r.groups || []).forEach(function(g){
          g.forEach(function(x){ texts.push(x.text); if (!first) first = x.href; });
        });
        return { url: first || '#helpdesk', label: r.label || '', sub: texts.join(' · '), text: (r.label || '') + ' ' + texts.join(' ') };
      });
    }).then(function(list){ help = list; return list; });
  }

  function el(tag, cls, text){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  // A section shows its first 5 rows; a button shows the rest.
  var ROWS = 5;
  function group(title, list, render){
    var wrap = el('div', 'sgrp');
    wrap.appendChild(el('h4', '', title + ' (' + list.length + ')'));
    if (!list.length) { wrap.appendChild(el('p', 'muted', 'No matches.')); return wrap; }
    var ul = el('ul', 'res');
    function fill(n){ ul.textContent = ''; list.slice(0, n).forEach(function(h){ ul.appendChild(render(h)); }); }
    fill(ROWS);
    wrap.appendChild(ul);
    if (list.length > ROWS) {
      var more = el('button', 'sgrp-more', 'Show all ' + list.length);
      more.type = 'button';
      more.addEventListener('click', function(){ fill(list.length); more.remove(); });
      wrap.appendChild(more);
    }
    return wrap;
  }

  // One row per key, keeping the first (the most relevant).
  function uniqBy(list, keyf){
    var seen = {};
    return list.filter(function(x){ var k = keyf(x); if (seen[k]) return false; seen[k] = true; return true; });
  }
  // Question papers: one row per course code, with how many sessions have a paper.
  function byCode(list){
    var m = {}, out = [];
    list.forEach(function(p){
      if (!m[p.code]) { m[p.code] = { code: p.code, url: p.url, sessions: [] }; out.push(m[p.code]); }
      m[p.code].sessions.push(p.session);
    });
    return out;
  }

  function linkRow(h, main, sub){
    var li = el('li');
    var a = el('a');
    a.href = h.url; a.target = '_blank'; a.rel = 'noopener';
    a.appendChild(el('b', '', main));
    if (sub) a.appendChild(el('span', '', sub));
    li.appendChild(a);
    return li;
  }

  var seq = 0;
  function render(){
    var raw = box.value.trim();
    var my = ++seq;
    if (!raw) { out.textContent = ''; cnt.hidden = true; cnt.textContent = ''; return; }
    var match = matcher(raw);

    var cAll = loadCourses(), cUnit = cAll.filter(function(c){ return c.units && window.SearchRank ? SearchRank.unitMatch(c.units, raw) : false; });
    var cList = cUnit.length ? cUnit : cAll.filter(function(c){ return match(c.text); });
    cList = uniqBy(SearchRank.byPosition(cList, function(x){ return x.text; }, raw), function(c){ return c.code; });
    var aReady = assigns !== null, pReady = papers !== null;
    var aList = aReady ? assigns.filter(function(a){ return match(a.text); }) : [];
    aList = uniqBy(SearchRank.byPosition(aList, function(x){ return x.text; }, raw), function(a){ return a.code + "|" + a.prog; });
    var pList = pReady ? papers.filter(function(p){ return match(paperText(p)); }) : [];
    pList = byCode(SearchRank.byPosition(pList, function(x){ return x.text; }, raw));
    var kReady = contacts !== null;
    var kList = kReady ? contacts.filter(function(k){ return match(k.text); }) : [];
    kList = SearchRank.byPosition(kList, function(x){ return x.text; }, raw);
    var nReady = notices !== null, lReady = links !== null, hReady = help !== null;
    var nList = nReady ? notices.filter(function(n){ return match(n.text); }) : [];
    nList = SearchRank.byPosition(nList, function(x){ return x.text; }, raw);
    var lList = lReady ? links.filter(function(l){ return match(l.text); }) : [];
    lList = SearchRank.byPosition(lList, function(x){ return x.text; }, raw);
    var hList = hReady ? help.filter(function(h){ return match(h.text); }) : [];
    hList = SearchRank.byPosition(hList, function(x){ return x.text; }, raw);

    out.textContent = '';
    out.appendChild(group('Course books', cList, function(c){
      return linkRow(c, c.code, c.title);
    }));
    if (aReady) {
      out.appendChild(group('Assignments', aList, function(a){
        return linkRow(a, a.code + (a.prog ? ' · ' + a.prog : ''), a.title);
      }));
    } else {
      out.appendChild(el('p', 'muted', 'Loading assignments…'));
    }
    if (pReady) {
      out.appendChild(group('Question papers', pList, function(p){
        return linkRow(p, p.code, p.sessions.length + (p.sessions.length > 1 ? " sessions" : " session"));
      }));
    } else {
      out.appendChild(el('p', 'muted', 'Loading question papers…'));
    }

    if (kReady) {
      out.appendChild(group('Contacts', kList, function(k){
        return linkRow(k, k.label, k.sub);
      }));
    } else {
      out.appendChild(el('p', 'muted', tr('loadingContacts', 'Loading contacts…')));
    }

    if (nReady) {
      out.appendChild(group(tr('secNotices', 'Notices'), nList, function(n){
        return linkRow(n, n.label, n.sub);
      }));
    } else {
      out.appendChild(el('p', 'muted', tr('loadingNotices', 'Loading notices…')));
    }

    if (lReady) {
      out.appendChild(group(tr('secLinks', 'Quick links'), lList, function(l){
        return linkRow(l, l.label, l.sub);
      }));
    } else {
      out.appendChild(el('p', 'muted', tr('loadingLinks', 'Loading quick links…')));
    }

    if (hReady) {
      out.appendChild(group(tr('secHelp', 'Helpdesk'), hList, function(h){
        return linkRow(h, h.label, h.sub);
      }));
    } else {
      out.appendChild(el('p', 'muted', tr('loadingHelp', 'Loading helpdesk…')));
    }

    var shown = cList.length + aList.length + pList.length + kList.length + nList.length + lList.length + hList.length;
    cnt.hidden = false;
    cnt.textContent = shown ? shown + ' results' : 'No results';

    if (!aReady) loadAssigns().then(function(){ if (my === seq) render(); });
    if (!pReady) loadPapers().then(function(){ if (my === seq) render(); });
    if (!kReady) loadContacts().then(function(){ if (my === seq) render(); });
    if (!nReady) loadNotices().then(function(){ if (my === seq) render(); });
    if (!lReady) loadLinks().then(function(){ if (my === seq) render(); });
    if (!hReady) loadHelp().then(function(){ if (my === seq) render(); });
  }

  var timer = null;
  box.addEventListener('input', function(){
    clearTimeout(timer);
    timer = setTimeout(render, 150);
  });

  document.addEventListener('courseslisted', function(){ if (box.value.trim()) render(); });
  window.partialsReady.then(function(){
    if (box.value.trim()) render();
  });
})();
