// Phones only: shows a programme page's table as one collapsible card per course.
// Values shared by every row of a course appear once; rows that differ only by medium share one block.
// Without this script the table's stacked-card styles still apply.
(function () {
  var table = document.querySelector('main.prog table');
  if (!table || !window.matchMedia) return;
  var mq = window.matchMedia('(max-width: 640px)');
  var FIELDS = [[2, 'Medium'], [3, 'Sessions'], [4, 'Max marks'], [5, 'Due June'], [6, 'Due Dec']];
  var box = null, ids = [];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function list(pairs) {
    var dl = el('dl');
    pairs.forEach(function (p) {
      if (!p[1]) return;
      var row = el('div');
      row.appendChild(el('dt', '', p[0]));
      row.appendChild(el('dd', '', p[1]));
      dl.appendChild(row);
    });
    return dl;
  }
  function card(body) {
    var rows = Array.prototype.map.call(body.rows, function (tr) {
      return { v: Array.prototype.map.call(tr.cells, function (td) { return td.textContent.trim(); }), a: tr.cells[7].querySelector('a') };
    });
    var same = function (i) { return rows.every(function (r) { return r.v[i] === rows[0].v[i]; }); };
    // Some source rows repeat another row with the title left blank: give them the course title.
    var title = (rows.filter(function (r) { return r.v[1]; })[0] || rows[0]).v[1];
    rows.forEach(function (r) { r.v[1] = r.v[1] || title; });
    var common = FIELDS.filter(function (f) { return same(f[0]); });
    var varying = FIELDS.filter(function (f) { return f[0] !== 2 && !same(f[0]); });

    var d = el('details', 'pc');
    var s = el('summary');
    var head = el('span');
    head.appendChild(el('b', '', rows[0].v[0]));
    head.appendChild(el('span', '', title));
    s.appendChild(head);
    d.appendChild(s);
    if (common.length) d.appendChild(list(common.map(function (f) { return [f[1], rows[0].v[f[0]]]; })));

    var sets = new Map();
    rows.forEach(function (r) {
      var key = JSON.stringify([r.v[1]].concat(varying.map(function (f) { return r.v[f[0]]; })));
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(r);
    });
    sets.forEach(function (group) {
      var set = el('div', 'pc-set');
      if (group[0].v[1] !== title) set.appendChild(el('p', '', group[0].v[1]));
      set.appendChild(list(varying.map(function (f) { return [f[1], group[0].v[f[0]]]; })));
      var links = el('div', 'pc-links'), seen = {};
      group.forEach(function (r) {
        if (!r.a) return;
        var name = same(2) ? 'PDF' : (r.v[2] || 'PDF');
        var href = r.a.getAttribute('href');
        if (seen[name + href]) return;
        seen[name + href] = true;
        seen[name] = (seen[name] || 0) + 1;
        var a = r.a.cloneNode(true);
        a.firstChild.textContent = name + (seen[name] > 1 ? ' (' + seen[name] + ')' : '') + ' ';
        links.appendChild(a);
      });
      if (links.childNodes.length) set.appendChild(links);
      if (set.childNodes.length) d.appendChild(set);
    });
    return d;
  }
  function openTarget() {
    var t = box && location.hash && document.getElementById(location.hash.slice(1));
    if (t && t.parentNode === box) { t.open = true; t.scrollIntoView(); }
  }
  function apply() {
    var wrap = table.parentNode;
    if (mq.matches && !box) {
      box = el('div', 'pc-list');
      Array.prototype.forEach.call(table.tBodies, function (body) {
        var d = card(body), tr = body.rows[0];
        ids.push([tr, tr.id]);
        d.id = tr.id;
        tr.removeAttribute('id');
        box.appendChild(d);
      });
      if (box.children.length === 1) box.firstChild.open = true;
      wrap.parentNode.insertBefore(box, wrap);
      wrap.hidden = true;
      openTarget();
    } else if (!mq.matches && box) {
      box.remove();
      box = null;
      ids.forEach(function (p) { p[0].id = p[1]; });
      ids = [];
      wrap.hidden = false;
    }
  }
  apply();
  if (mq.addEventListener) mq.addEventListener('change', apply);
  window.addEventListener('hashchange', openTarget);
})();
