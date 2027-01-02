// Notices tab: notices from data/notices.json, laid out as a date timeline, newest first.
// Filters: Regional Centre select, Study Centre select and Programme select.
// Session rows may also carry phone (10 digits) and email for the centre coordinator.
// Fields: category, rc (optional), date (YYYY-MM-DD), title, text, sessions (optional: time, centre code, name, link),
// programmes (optional: programme codes such as BLIS), link and linkLabel (optional, https only).
// A notice with no sessions or programmes applies to every choice.
(function(){
  // The Notices section is a partial (partials/notices.html), so wait until it is in the page.
  window.partialsReady.then(function(){
    var list = document.getElementById('noticesList');
    var empty = document.getElementById('noticesEmpty');
    var selRc = document.getElementById('noticeRc');
    var selCentre = document.getElementById('noticeCentre');
    var selProg = document.getElementById('noticeProgramme');
    if (!list || !empty || !selCentre || !selProg || !selRc) return;

    var all = [];

    var centreNames = {};

    function tr(key, fallback){ return (window.UI && UI.t && UI.t(key)) || fallback; }
    function el(tag, cls, text){
      var n = document.createElement(tag);
      if (cls) n.className = cls;
      if (text != null) n.textContent = text;
      return n;
    }
    function safe(url){ return /^https:\/\//.test(url || ''); }
    function link(url, label){
      var a = el('a', '', label);
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      return a;
    }

    function rcOk(n){
      var v = selRc.value;
      if (!n.rc) return true;
      return v === 'both' ? (n.rc === 'Bhubaneswar' || n.rc === 'Rairangpur') : n.rc === v;
    }
    function hasCentre(s){ return !!s.centre; }
    function centreOk(n, cv){
      // Rows with no study centre (a timetable) apply to every centre.
      if (!cv || !(n.sessions && n.sessions.some(hasCentre))) return true;
      return n.sessions.some(function(s){ return s.centre === cv; });
    }
    function progOk(n, pr){
      if (!pr || !(n.programmes && n.programmes.length)) return true;
      return n.programmes.indexOf(pr) !== -1;
    }

    function dayLabel(d){
      var dt = new Date(d + 'T00:00:00');
      if (isNaN(dt)) return d;
      return dt.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    }

    function sessionRow(s){
      var li = el('li', 'notice-session');
      li.appendChild(el('span', 'notice-time', s.time || ''));
      // Name from the notice, else the study-centre list, else the code alone; the code sits beside it in muted text.
      var what = el('span', 'notice-centre', s.name || centreNames[s.centre] || (s.centre ? tr('fStudy', 'Study centre') : ''));
      if (s.centre) what.appendChild(el('span', 'notice-code', s.centre));
      li.appendChild(what);
      if (safe(s.link)) li.appendChild(link(s.link, tr('joinLabel', 'Join')));
      // Study-centre coordinator's phone and email, where the notice gives them.
      var phone = /^\d{10}$/.test(s.phone || '') ? s.phone : '', email = /^[^\s@<>?]+@[^\s@<>?]+$/.test(s.email || '') ? s.email : '';
      if (phone || email) {
        var who = el('span', 'notice-contact');
        [phone && ['tel:', phone], email && ['mailto:', email]].filter(Boolean).forEach(function(c){
          var a = el('a', '', c[1]); a.href = c[0] + c[1]; who.appendChild(a);
        });
        li.appendChild(who);
      }
      return li;
    }

    function noticeCard(n, cv){
      var li = el('li', 'notice');
      if (n._id) li.setAttribute('data-item', n._id);
      if (n.category) li.appendChild(el('span', 'notice-cat', n.category));
      var meta = n.rc ? 'RC ' + n.rc : '';
      if (meta) li.appendChild(el('span', 'notice-date', meta));
      li.appendChild(el('b', 'notice-title', n.title || ''));
      if (n.text) li.appendChild(el('p', 'notice-text', n.text));
      if (n.sessions && n.sessions.length) {
        var ul = el('ul', 'notice-sessions');
        n.sessions.filter(function(s){ return !cv || !s.centre || s.centre === cv; }).forEach(function(s){ ul.appendChild(sessionRow(s)); });
        li.appendChild(ul);
        // The "join on your own link" note only makes sense when centres have online links.
        if (n.sessions.some(function(s){ return s.centre && safe(s.link); })) {
          var info = el('p', 'notice-info');
          info.appendChild(el('span', 'notice-info-icon', 'i'));
          info.appendChild(document.createTextNode(' ' + tr('joinOwnCentre', 'Students are requested to join on the link of their study centre only.')));
          li.appendChild(info);
        }
      }
      if (safe(n.link)) li.appendChild(link(n.link, n.linkLabel || 'Open link'));
      return li;
    }

    // A shared notice link shows only that notice until "Show all notices" (or a filter change) clears it.
    var focusId = null;
    function render(){
      var cv = selCentre.value, pr = selProg.value;
      var items = all.filter(function(n){ return rcOk(n) && centreOk(n, cv) && progOk(n, pr); });
      list.textContent = '';
      // One timeline step per date, newest first (all is already sorted by date, descending).
      var days = [], byDay = {};
      items.forEach(function(n){
        var k = n.date || '';
        if (!byDay[k]) { byDay[k] = []; days.push(k); }
        byDay[k].push(n);
      });
      var ol = el('ol', 'timeline');
      days.forEach(function(k, i){
        var li = el('li', i === 0 ? 'tl-day tl-new' : 'tl-day');
        li.appendChild(el('h3', 'tl-date', k ? dayLabel(k) : 'Undated'));
        var ul = el('ul', 'notices');
        byDay[k].forEach(function(n){
          var card = noticeCard(n, cv);
          if (focusId && n._id === focusId) card.classList.add('notice-focus');
          ul.appendChild(card);
        });
        li.appendChild(ul);
        ol.appendChild(li);
      });
      if (days.length) list.appendChild(ol);
      list.classList.toggle('notice-only', !!focusId);
      if (focusId) {
        var all_btn = el('button', 'notice-all', tr('showAllNotices', 'Show all notices'));
        all_btn.type = 'button';
        all_btn.addEventListener('click', function(){
          focusId = null;
          try { history.replaceState(history.state, '', location.pathname + location.search.replace(/[?&]item=[^&]*/, '').replace(/^&/, '?') + '#notices'); } catch (e) { /* address bar unavailable */ }
          render();
        });
        list.insertBefore(all_btn, list.firstChild);
      }
      empty.hidden = items.length > 0;
    }

    function fillSelects(studyList){
      // Regional Centres: the "both" option in the markup is the only choice for now.
      var rcNames = [];
      // Only the combined "Bhubaneswar and Rairangpur" option is offered for now (the single centres are held back).
      var ONLY_RC = [];
      document.querySelectorAll('details.rc[data-rc]').forEach(function(d){ var n = d.getAttribute('data-rc'); if (ONLY_RC.indexOf(n) !== -1) rcNames.push(n); });
      rcNames.sort(function(a, b){ return a.localeCompare(b); }).forEach(function(name){
        var o = el('option', '', name); o.value = name; selRc.appendChild(o);
      });
      // Study centres: every centre in the study-centre list, plus any centre named only in a notice.
      var names = {};
      all.forEach(function(n){ (n.sessions || []).forEach(function(s){ if (s.centre && !names[s.centre]) names[s.centre] = s.name || s.centre; }); });
      (studyList || []).forEach(function(c){ if (!names[c.code]) names[c.code] = c.name; });
      (studyList || []).forEach(function(c){ centreNames[c.code] = c.name; });
      Object.keys(names).sort(function(a, b){ return names[a].localeCompare(names[b]); }).forEach(function(code){
        var o = el('option', '', names[code] + ' (' + code + ')');
        o.value = code;
        selCentre.appendChild(o);
      });
      var progs = {};
      all.forEach(function(n){ (n.programmes || []).forEach(function(p){ progs[p] = true; }); });
      Object.keys(progs).sort().forEach(function(p){
        var o = el('option', '', p); o.value = p; selProg.appendChild(o);
      });
    }

    // Filters are kept in the address (?nrc=, ?ncentre=, ?nprog=), so a link opens with the same choices.
    function hasOption(sel, v){ return [].some.call(sel.options, function(o){ return o.value === v; }); }
    function readFilters(){
      var p = new URLSearchParams(location.search);
      var rc = p.get('nrc'), ce = p.get('ncentre'), pr = p.get('nprog');
      if (rc && hasOption(selRc, rc)) selRc.value = rc;
      if (ce && hasOption(selCentre, ce)) selCentre.value = ce;
      if (pr && hasOption(selProg, pr)) selProg.value = pr;
    }
    function writeFilters(){
      var p = new URLSearchParams(location.search);
      function put(k, v, dflt){ if (v && v !== dflt) p.set(k, v); else p.delete(k); }
      put('nrc', selRc.value, 'both');
      put('ncentre', selCentre.value, '');
      put('nprog', selProg.value, '');
      var qs = p.toString();
      try { history.replaceState(history.state, '', location.pathname + (qs ? '?' + qs : '') + location.hash); } catch (e) { /* address bar unavailable */ }
    }
    function onChange(){ focusId = null; writeFilters(); render(); }
    // Card text follows the interface language; the notices themselves stay as written.
    document.addEventListener('uilang', function(){ if (all.length) render(); });
    selRc.addEventListener('change', onChange);
    selCentre.addEventListener('change', onChange);
    selProg.addEventListener('change', onChange);
    document.getElementById('noticeClear').addEventListener('click', function(){ selRc.value='both'; selCentre.value=''; selProg.value=''; onChange(); });

    window.noticesReady = Promise.all([
      fetch('data/notices.json').then(function(r){ if (!r.ok) throw new Error('notices'); return r.json(); }),
      fetch('data/study-centres.json').then(function(r){ return r.ok ? r.json() : { centres: [] }; }).catch(function(){ return { centres: [] }; })
    ]).then(function(v){
      all = (v[0].notices || []).slice().sort(function(a, b){ return String(b.date || '').localeCompare(String(a.date || '')); });
      // Each notice has a stable id from its date and title, so a shared link can find it.
      var seenId = {};
      all.forEach(function(n){
        var base = 'n-' + (window.ItemShare ? ItemShare.slug((n.date || '') + ' ' + (n.title || '')) : String((n.date || '') + ' ' + (n.title || '')).toLowerCase().replace(/[^a-z0-9]+/g, '-'));
        seenId[base] = (seenId[base] || 0) + 1;
        n._id = seenId[base] > 1 ? base + '-' + seenId[base] : base;
      });
      // Find tab: the three newest notices, with a link to the full list.
      (function(){
        var box = document.getElementById('latestNotices');
        if (!box) return;
        var old = box.querySelector('.latest-list'); if (old) old.remove();
        var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
        var ul = document.createElement('ul'); ul.className = 'latest-list';
        all.slice(0, 3).forEach(function(n){
          var li = document.createElement('li');
          var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(n.date || '');
          var d = document.createElement('span'); d.className = 'latest-date'; d.textContent = m ? (parseInt(m[3], 10) + ' ' + MON[parseInt(m[2], 10) - 1]) : (n.date || '');
          var a = document.createElement('a'); a.href = '#notices'; a.textContent = n.title || '';
          li.appendChild(d); li.appendChild(a); ul.appendChild(li);
        });
        box.appendChild(ul);
        box.hidden = !all.length;
      })();
      fillSelects(v[1].centres || []);
      // A shared notice link (?item=) clears the filters, then highlights that notice.
      var itemId = new URLSearchParams(location.search).get('item');
      if (itemId) { selRc.value = 'both'; selCentre.value = ''; selProg.value = ''; } else { readFilters(); }
      if (itemId && all.some(function(n){ return n._id === itemId; })) focusId = itemId;
      render();
      if (itemId) {
        var hit = [].find.call(list.querySelectorAll('li.notice'), function(li){ return li.getAttribute('data-item') === itemId; });
        if (hit) { hit.scrollIntoView({ block: 'center' }); if (window.ItemShare) ItemShare.flash(hit); }
      }
    }).catch(function(){ all = []; render(); });

  });
})();
