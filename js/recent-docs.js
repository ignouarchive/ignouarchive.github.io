// Recently opened question papers and assignments, kept in this browser only (localStorage).
// Shown at the top of the Question papers and Assignments tabs. Nothing is sent anywhere.
(function () {
  var KEY = 'recent-docs', MAX = 8;
  var PANELS = { pyq: { res: '#pres', kind: 'pyq' }, assignments: { res: '#ares', kind: 'assign' } };

  function readAll() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (!Array.isArray(v)) return [];
      return v.filter(function (x) { return x && typeof x.url === 'string' && /^https?:\/\//.test(x.url) && /ignou\.ac\.in\//.test(x.url); })
        .map(function (x) { return { url: x.url, code: String(x.code || '').slice(0, 40), title: String(x.title || '').slice(0, 160), kind: String(x.kind || '') }; });
    } catch (e) { return []; }
  }
  function writeAll(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX))); } catch (e) { /* storage unavailable */ }
  }
  function label() {
    return window.UI && UI.t ? UI.t('recent') : 'Recently viewed';
  }

  function render() {
    var all = readAll();
    Object.keys(PANELS).forEach(function (id) {
      var panel = document.getElementById(id);
      if (!panel) return;
      var kind = PANELS[id].kind;
      var list = all.filter(function (x) { return x.kind === kind; });
      var box = panel.querySelector(':scope > .recent-docs');
      if (!box) {
        box = document.createElement('section');
        box.className = 'recent recent-docs';
        var h2 = panel.querySelector(':scope > h2');
        if (h2) h2.insertAdjacentElement('afterend', box); else panel.prepend(box);
      }
      box.textContent = '';
      box.hidden = !list.length;
      if (!list.length) return;
      var h = document.createElement('h3');
      h.textContent = label();
      box.appendChild(h);
      var ul = document.createElement('ul');
      ul.className = 'res';
      list.forEach(function (x) {
        // The chip is the list item: the link fills it and the share button sits inside it, at its right edge.
        var li = document.createElement('li');
        var a = document.createElement('a');
        a.href = x.url; a.target = '_blank'; a.rel = 'noopener';
        var b = document.createElement('b'); b.textContent = x.code || '';
        var s = document.createElement('span'); s.textContent = x.title || '';
        a.appendChild(b); a.appendChild(s); li.appendChild(a); ul.appendChild(li);
        if (window.ItemShare && x.code) {
          var params = x.kind === 'pyq' ? { pq: x.code } : { aq: x.code };
          ItemShare.attach(li, ItemShare.link(params, x.kind === 'pyq' ? 'pyq' : 'assignments'));
        }
      });
      box.appendChild(ul);
    });
  }

  // Entries saved by an earlier version lack the course code: papers hold the session ("Dec 2025") in its
  // place, and assignments hold nothing. Look each one up by its file address and correct it once.
  var SESSION = /^[A-Za-z]+ \d{4}$/;
  var ASSIGN_TITLE = /^(January|July) \d{4}|^[A-Z]{2,}[A-Z0-9()]*-\d/;
  function stale(x) {
    return x.kind === 'pyq' ? SESSION.test(x.code) : x.kind === 'assign' && !x.code && ASSIGN_TITLE.test(x.title);
  }
  function path(url) {
    try { return decodeURIComponent(new URL(url, 'https://www.ignou.ac.in').href); } catch (e) { return url; }
  }
  function load(file) {
    return fetch(file).then(function (r) { return r.ok ? r.json() : null; });
  }
  function repair() {
    var old = readAll().filter(stale);
    if (!old.length) return;
    var need = function (kind) { return old.some(function (x) { return x.kind === kind; }); };
    Promise.all([need('pyq') && load('data/pyq.json'), need('assign') && load('data/assignments-data.json')]).then(function (d) {
      var courses = { pyq: {}, assign: {} };
      ((d[0] && d[0].rows) || []).forEach(function (r) { courses.pyq[path(r[2])] = r[1]; });
      ((d[1] && d[1].master) || []).forEach(function (r) { courses.assign[path(r.url)] = r.course || r.programme; });
      writeAll(readAll().map(function (x) {
        var course = stale(x) && courses[x.kind][path(x.url)];
        if (course) {
          if (x.kind === 'pyq') x.title = x.code + ' \u00b7 ' + x.title;
          else if (x.title === course) x.title = '';
          x.code = course;
        }
        return x;
      }));
      render();
    }).catch(function () { /* offline: try again on the next visit */ });
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('#pres a[href], #ares a[href]') : null;
    // Only links written as full addresses count: the level and programme cards are relative (?level=...) and are not papers.
    if (!a || !/^https?:\/\//.test(a.getAttribute('href') || '')) return;
    var kind = a.closest('#pres') ? 'pyq' : 'assign';
    var code = a.querySelector('b') ? a.querySelector('b').textContent.trim() : '';
    var title = a.textContent.replace(/\s+/g, ' ').trim();
    if (code && title.indexOf(code) === 0) title = title.slice(code.length).trim();
    // A question paper's <b> is its session, so the course code comes from the group it sits in; the title keeps session and paper.
    var group = kind === 'pyq' && a.closest('details.pyq-course');
    if (group) {
      var sp = a.querySelector('span');
      code = group.getAttribute('data-course') || code;
      title = sp ? sp.textContent.trim() : 'PDF';
      var session = a.querySelector('b') ? a.querySelector('b').textContent.trim() : '';
      if (session) title = session + ' · ' + title;
    }
    // An assignment row carries its course code on the list item, not inside the link.
    var row = kind === 'assign' && a.closest('li');
    if (row && row.getAttribute('data-course')) {
      code = row.getAttribute('data-course');
      if (title === code) {
        var t = row.querySelector('.ttl');
        title = t ? t.textContent.trim() : '';
      }
    }
    var item = { url: a.href, code: code, title: title, kind: kind };
    writeAll([item].concat(readAll().filter(function (x) { return x.url !== item.url; })));
    render();
  }, true);

  window.addEventListener('hashchange', render);
  // item-share.js loads after this script (both deferred), so draw again once every script has run, to add the share buttons.
  window.addEventListener('load', render);
  render();
  repair();
})();
