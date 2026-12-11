// Search all: one box across course books, assignments and question papers.
// Course books come from the list already on the page; assignments and papers load on first use.
(function(){
  var box = document.getElementById('sq');
  var out = document.getElementById('sres');
  var cnt = document.getElementById('sCount');
  if (!box || !out || !cnt) return;

  var LIMIT = 10;
  var courses = null, assigns = null, papers = null, contacts = null;
  var loading = {};

  function norm(s){ return String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); }

  // Every typed word must appear, either as typed or with punctuation removed (MCS202 finds MCS-202).
  function matcher(raw){
    var words = raw.toLowerCase().split(/\s+/).filter(Boolean);
    return function(text){
      var t = String(text).toLowerCase(), tn = norm(text);
      return words.every(function(w){ return t.indexOf(w) !== -1 || tn.indexOf(norm(w)) !== -1; });
    };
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
      return { code: code, title: title, url: a ? a.href : '', text: code + ' ' + title };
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

  // Question papers: rows are [session, course label, path]; the PDF lives at ignou.ac.in + path.
  function loadPapers(){
    return loadJson('papers', 'pyq.json', function(d){
      return (d.rows || []).map(function(r){
        return { code: r[1], session: r[0], url: 'https://www.ignou.ac.in' + r[2], text: r[1] };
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

  function el(tag, cls, text){
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function group(title, hits, total, render){
    var wrap = el('div', 'sgrp');
    wrap.appendChild(el('h4', '', title + ' (' + total + ')'));
    if (!total) { wrap.appendChild(el('p', 'muted', 'No matches.')); return wrap; }
    var ul = el('ul', 'res');
    hits.forEach(function(h){ ul.appendChild(render(h)); });
    wrap.appendChild(ul);
    if (total > hits.length) wrap.appendChild(el('p', 'muted', 'Showing the first ' + hits.length + '. Narrow your search to see the rest.'));
    return wrap;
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

    var cList = loadCourses().filter(function(c){ return match(c.text); });
    var aReady = assigns !== null, pReady = papers !== null;
    var aList = aReady ? assigns.filter(function(a){ return match(a.text); }) : [];
    var pList = pReady ? papers.filter(function(p){ return match(p.text); }) : [];
    var kReady = contacts !== null;
    var kList = kReady ? contacts.filter(function(k){ return match(k.text); }) : [];

    out.textContent = '';
    out.appendChild(group('Course books', cList.slice(0, LIMIT), cList.length, function(c){
      return linkRow(c, c.code, c.title);
    }));
    if (aReady) {
      out.appendChild(group('Assignments', aList.slice(0, LIMIT), aList.length, function(a){
        return linkRow(a, a.code + (a.prog ? ' · ' + a.prog : ''), a.title);
      }));
    } else {
      out.appendChild(el('p', 'muted', 'Loading assignments…'));
    }
    if (pReady) {
      out.appendChild(group('Question papers', pList.slice(0, LIMIT), pList.length, function(p){
        return linkRow(p, p.code, p.session);
      }));
    } else {
      out.appendChild(el('p', 'muted', 'Loading question papers…'));
    }

    if (kReady) {
      out.appendChild(group('Contacts', kList.slice(0, LIMIT), kList.length, function(k){
        return linkRow(k, k.label, k.sub);
      }));
    } else {
      out.appendChild(el('p', 'muted', 'Loading contacts…'));
    }

    var shown = cList.length + aList.length + pList.length + kList.length;
    cnt.hidden = false;
    cnt.textContent = shown ? shown + ' results' : 'No results';

    if (!aReady) loadAssigns().then(function(){ if (my === seq) render(); });
    if (!pReady) loadPapers().then(function(){ if (my === seq) render(); });
    if (!kReady) loadContacts().then(function(){ if (my === seq) render(); });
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
