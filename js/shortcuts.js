// Keyboard shortcuts and the print button for the Assignments list.
// Shortcuts never fire while typing in a field, or with Ctrl, Alt or Meta held.
//   /        focus the search box of the tab you are on
//   Esc      clear the search box you are typing in
//   g then   l links, c course books, a assignments, p question papers, n notices, t contacts
//   ?        show this list
(function () {
  var SEARCH = { links: 'sq', courses: 'q', assignments: 'aq', pyq: 'pq', contacts: null, notices: null };
  var GO = { l: 'links', c: 'courses', a: 'assignments', p: 'pyq', n: 'notices', t: 'contacts' };
  var HELP = [
    ['/', 'Focus the search box on this tab'],
    ['Esc', 'Clear the search box you are typing in'],
    ['g then l', 'Go to Quick links'],
    ['g then c', 'Go to Course books'],
    ['g then a', 'Go to Assignments'],
    ['g then p', 'Go to Question papers'],
    ['g then n', 'Go to Notices'],
    ['g then t', 'Go to Contacts'],
    ['?', 'Show or hide this list']
  ];
  var pendingG = false, pendingTimer = null, dlg = null;

  function isTyping(el) {
    if (!el) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
  }
  function currentTab() {
    var p = document.querySelector('.panel:not([hidden])');
    return p ? p.getAttribute('data-panel') : 'links';
  }
  function go(tab) { location.hash = '#' + tab; }
  // Focus the search box of the tab you are on. Tabs without one (Contacts, Notices) go to Course books.
  function focusSearch() {
    var id = SEARCH[currentTab()];
    var el = id ? document.getElementById(id) : null;
    if (el && el.offsetParent !== null) { el.focus(); el.select && el.select(); return true; }
    if (!el || el.offsetParent === null) {
      go('courses');
      setTimeout(function () { var q = document.getElementById('q'); if (q) { q.focus(); q.select(); } }, 50);
      return true;
    }
    return false;
  }
  function buildHelp() {
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.id = 'kbHelp';
    dlg.setAttribute('aria-labelledby', 'kbHelpTitle');
    var h = document.createElement('h2');
    h.id = 'kbHelpTitle';
    h.textContent = 'Keyboard shortcuts';
    dlg.appendChild(h);
    var dl = document.createElement('dl');
    HELP.forEach(function (row) {
      var dt = document.createElement('dt');
      var kbd = document.createElement('kbd');
      kbd.textContent = row[0];
      dt.appendChild(kbd);
      var dd = document.createElement('dd');
      dd.textContent = row[1];
      dl.appendChild(dt); dl.appendChild(dd);
    });
    dlg.appendChild(dl);
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'clear-filters';
    close.textContent = 'Close';
    close.addEventListener('click', function () { dlg.close(); });
    dlg.appendChild(close);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    document.body.appendChild(dlg);
    return dlg;
  }
  function toggleHelp() {
    var d = buildHelp();
    if (d.open) d.close(); else if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }

  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var typing = isTyping(e.target);
    if (e.key === 'Escape') {
      if (typing && e.target.type === 'search' && e.target.value) {
        e.target.value = '';
        e.target.dispatchEvent(new Event('input', { bubbles: true }));
        e.preventDefault();
      }
      return;
    }
    if (typing) return;
    if (pendingG) {
      pendingG = false; clearTimeout(pendingTimer);
      var tab = GO[e.key.toLowerCase()];
      if (tab) { e.preventDefault(); go(tab); }
      return;
    }
    if (e.key === '/') {
      if (focusSearch()) e.preventDefault();
    } else if (e.key === '?') {
      e.preventDefault(); toggleHelp();
    } else if (e.key === 'g' || e.key === 'G') {
      pendingG = true;
      clearTimeout(pendingTimer);
      pendingTimer = setTimeout(function () { pendingG = false; }, 1200);
    }
  });

  // Print button on the Assignments tab: prints the list as currently filtered.
  // Collapsed groups are opened for printing and closed again afterwards, so Ctrl+P prints the same.
  var aprint = document.getElementById('aprint');
  if (aprint) aprint.addEventListener('click', function () { window.print(); });
  var reopened = [];
  window.addEventListener('beforeprint', function () {
    reopened = [];
    document.querySelectorAll('#ares details:not([open])').forEach(function (d) { d.open = true; reopened.push(d); });
  });
  window.addEventListener('afterprint', function () {
    reopened.forEach(function (d) { d.open = false; });
    reopened = [];
  });
})();
