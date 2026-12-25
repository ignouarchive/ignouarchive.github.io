// Data checks for the IGNOU Archive, in plain JavaScript so they run on the static site.
// This is a port of scripts/kotlin/Validate.kt and Models.kt: the same parsing, the same rules and the same messages.
// It takes a reader for the data files, so the page reads them over HTTP and tests read them from disk.
// Errors are problems that would publish broken pages or links. Warnings are counts for a person to review.
(function (root) {
  'use strict';

  function Checks() { this.errors = []; this.warnings = []; this.warnCounts = new Map(); }
  Checks.prototype.error = function (where, msg) { this.errors.push(where + ': ' + msg); };
  Checks.prototype.warn = function (kind, example) {
    if (!this.warnCounts.has(kind)) this.warnCounts.set(kind, []);
    this.warnCounts.get(kind).push(example);
  };
  Checks.prototype.finish = function () {
    var self = this;
    this.warnCounts.forEach(function (examples, kind) {
      self.warnings.push(kind + ' (' + examples.length + '), e.g. ' + examples.slice(0, 3).join('; '));
    });
  };

  // ---- shape helpers (the same rules as Models.kt) -------------------------------------------------
  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function asObject(v, c, where) { if (isObj(v)) return v; c.error(where, 'must be an object'); return null; }
  function asList(v, c, where) { if (Array.isArray(v)) return v; c.error(where, 'must be a list'); return []; }
  function optList(v, c, where) { return (v === undefined) ? [] : asList(v, c, where); }
  function text(o, c, where, key) {
    var e = o[key];
    if (e === undefined || e === null) return '';
    if (typeof e === 'string') return e;
    c.error(where + '.' + key, 'must be text');
    return '';
  }
  function number(o, c, where, key) {
    var e = o[key];
    if (e === undefined) return null;
    if (typeof e === 'number') return e;
    c.error(where + '.' + key, 'must be a number');
    return null;
  }
  function flag(o, c, where, key) {
    var e = o[key];
    if (e === undefined || e === null) return false;
    if (typeof e === 'boolean') return e;
    c.error(where + '.' + key, 'must be true or false');
    return false;
  }

  // ---- value helpers (the same rules as Validate.kt) -----------------------------------------------
  function isHttps(u) { return u.indexOf('https://') === 0; }
  function isHttpOrHttps(u) { return u.indexOf('https://') === 0 || u.indexOf('http://') === 0; }
  function isDmy(v) { return /^\d{2}-\d{2}-\d{4}$/.test(v); }
  function isYmd(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!m) return false;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1) return false;
    var days = new Date(Date.UTC(y, mo, 0)).getUTCDate();
    return d <= days;
  }

  // ---- parsing into typed records ------------------------------------------------------------------
  function parseAssignments(c, top) {
    var file = 'data/assignments-data.json';
    var obj = asObject(top, c, file); if (!obj) return null;
    var master = asList(obj.master, c, file + ' master').map(function (r, i) {
      var where = file + ' master[' + i + ']';
      var o = asObject(r, c, where); if (!o) return null;
      return {
        programme: text(o, c, where, 'programme'), course: text(o, c, where, 'course'),
        medium: text(o, c, where, 'medium'), url: text(o, c, where, 'url'),
        sessions: text(o, c, where, 'sessions'), maxMarks: text(o, c, where, 'maxMarks'),
        dueJune: text(o, c, where, 'dueJune'), dueDec: text(o, c, where, 'dueDec'),
        dueDecPage: text(o, c, where, 'dueDecPage'), title: text(o, c, where, 'title'),
        updated: text(o, c, where, 'updated'), titleSource: text(o, c, where, 'titleSource')
      };
    }).filter(Boolean);
    var progs = asObject(obj.programmes, c, file + ' programmes'); if (!progs) return null;
    var names = {};
    Object.keys(progs).forEach(function (code) {
      var where = file + ' programmes.' + code;
      var e = asObject(progs[code], c, where);
      names[code] = e ? text(e, c, where, 'name') : '';
    });
    return { updated: text(obj, c, file, 'updated'), master: master, programmeNames: names };
  }

  function parseNotices(c, top) {
    var file = 'data/notices.json';
    var obj = asObject(top, c, file); if (!obj) return null;
    var items = asList(obj.notices, c, file + ' notices').map(function (el, i) {
      var where = file + ' notices[' + i + ']';
      var n = asObject(el, c, where); if (!n) return null;
      var sessions = optList(n.sessions, c, where + ' sessions').map(function (sEl, j) {
        var sw = where + ' sessions[' + j + ']';
        var s = asObject(sEl, c, sw); if (!s) return null;
        return { time: text(s, c, sw, 'time'), centre: text(s, c, sw, 'centre'), name: text(s, c, sw, 'name'), link: text(s, c, sw, 'link') };
      }).filter(Boolean);
      return { category: text(n, c, where, 'category'), rc: text(n, c, where, 'rc'), date: text(n, c, where, 'date'),
        title: text(n, c, where, 'title'), text: text(n, c, where, 'text'), link: text(n, c, where, 'link'), sessions: sessions };
    }).filter(Boolean);
    return { items: items };
  }

  function parsePyq(c, top) {
    var file = 'data/pyq.json';
    var obj = asObject(top, c, file); if (!obj) return null;
    var sessions = asObject(obj.sessions, c, file + ' sessions'); if (!sessions) return null;
    var rows = asList(obj.rows, c, file + ' rows').map(function (el, i) {
      var where = file + ' rows[' + i + ']';
      var cells = Array.isArray(el) ? el.map(function (x) { return typeof x === 'string' ? x : null; }) : null;
      if (!cells || cells.length !== 3 || cells.some(function (x) { return x === null; })) {
        c.error(where, 'must be [session, code, path] strings');
        return null;
      }
      return { session: cells[0], code: cells[1], path: cells[2] };
    }).filter(Boolean);
    return { sessionKeys: Object.keys(sessions), rows: rows };
  }

  function parseQuickLinks(c, top) {
    var file = 'data/quick-links.json';
    var obj = asObject(top, c, file); if (!obj) return null;
    var cats = asList(obj.categories, c, file + ' categories').map(function (el, i) {
      var where = file + ' categories[' + i + ']';
      var cat = asObject(el, c, where); if (!cat) return null;
      var iconObj = asObject(cat.icon, c, where + ' icon');
      var icon = { path: iconObj ? text(iconObj, c, where + ' icon', 'path') : '',
        marginLeft: iconObj ? (number(iconObj, c, where + ' icon', 'marginLeft') || 0) : 0 };
      var items = asList(cat.items, c, where + ' items').map(function (itEl, j) {
        var iw = where + ' items[' + j + ']';
        var it = asObject(itEl, c, iw); if (!it) return null;
        return { label: text(it, c, iw, 'label'), url: text(it, c, iw, 'url'), note: text(it, c, iw, 'note') };
      }).filter(Boolean);
      return { heading: text(cat, c, where, 'heading'), i18n: text(cat, c, where, 'i18n'), icon: icon, items: items };
    }).filter(Boolean);
    return { categories: cats };
  }

  function parseCentres(c, top) {
    var file = 'data/regional-centres.json';
    var obj = asObject(top, c, file); if (!obj) return null;
    var states = asList(obj.states, c, file + ' states').map(function (sEl, i) {
      var sw = file + ' states[' + i + ']';
      var s = asObject(sEl, c, sw); if (!s) return null;
      var centres = optList(s.centres, c, sw + ' centres').map(function (cEl, j) {
        var cw = sw + ' centres[' + j + ']';
        var r = asObject(cEl, c, cw); if (!r) return null;
        var phones = optList(r.phones, c, cw + ' phones').map(function (pEl, k) {
          var pw = cw + ' phones[' + k + ']';
          var p = asObject(pEl, c, pw); if (!p) return null;
          return { display: text(p, c, pw, 'display'), tel: text(p, c, pw, 'tel') };
        }).filter(Boolean);
        return { name: text(r, c, cw, 'name'), open: flag(r, c, cw, 'open'), note: text(r, c, cw, 'note'),
          email: text(r, c, cw, 'email'), phones: phones, website: text(r, c, cw, 'website') };
      }).filter(Boolean);
      return { name: text(s, c, sw, 'name'), channel: text(s, c, sw, 'channel'), centres: centres };
    }).filter(Boolean);
    return { states: states };
  }

  function parseHelpdesk(c, top) {
    var file = 'data/helpdesk.json';
    var obj = asObject(top, c, file); if (!obj) return null;
    var rows = asList(obj.rows, c, file + ' rows').map(function (rEl, i) {
      var rw = file + ' rows[' + i + ']';
      var r = asObject(rEl, c, rw); if (!r) return null;
      var groups = optList(r.groups, c, rw + ' groups').map(function (gEl, g) {
        return asList(gEl, c, rw + ' groups[' + g + ']').map(function (lEl, l) {
          var lw = rw + ' groups[' + g + '][' + l + ']';
          var link = asObject(lEl, c, lw); if (!link) return null;
          return { href: text(link, c, lw, 'href'), text: text(link, c, lw, 'text') };
        }).filter(Boolean);
      });
      return { label: text(r, c, rw, 'label'), groups: groups };
    }).filter(Boolean);
    return { rows: rows };
  }

  function parseCourses(c, top) {
    var file = 'data/courses.json';
    return asList(top, c, file).map(function (el, i) {
      var where = file + ' [' + i + ']';
      var r = asObject(el, c, where); if (!r) return null;
      return { code: text(r, c, where, 'code'), title: text(r, c, where, 'title'), url: text(r, c, where, 'url'),
        progs: text(r, c, where, 'progs'), alias: text(r, c, where, 'alias'), alsoCode: text(r, c, where, 'alsoCode') };
    }).filter(Boolean);
  }

  // ---- rules ----------------------------------------------------------------------------------------
  function sameRow(a, b) {
    return Object.keys(a).every(function (k) { return a[k] === b[k]; });
  }

  function ruleAssignments(c, a) {
    var file = 'data/assignments-data.json';
    if (a.updated && !isDmy(a.updated) && !isYmd(a.updated)) c.error(file, '"updated" "' + a.updated + '" is not a date');
    var seen = new Map(), used = new Map();
    a.master.forEach(function (r, i) {
      var where = file + ' master[' + i + ']';
      if (!r.programme) c.error(where, 'missing programme');
      if (!r.url) c.error(where, 'missing url'); else if (!isHttpOrHttps(r.url)) c.error(where, 'url is not http(s): ' + r.url);
      if (!/\b20\d\d\b/.test(r.sessions)) c.error(where, 'sessions "' + r.sessions + '" has no year');
      [['dueJune', r.dueJune], ['dueDec', r.dueDec]].forEach(function (kd) {
        if (kd[1] && !isDmy(kd[1])) c.error(where, kd[0] + ' "' + kd[1] + '" is not dd-mm-yyyy');
      });
      if (!r.course) c.warn('rows with no course code (whole-programme PDFs)', r.programme + ' ' + r.url.split('/').pop());
      var key = [r.programme, r.course, r.medium, r.sessions].join('|');
      if (seen.has(key)) {
        var prior = seen.get(key);
        var label = r.programme + ' ' + (r.course || '(no course)');
        if (sameRow(a.master[prior], r)) c.warn('exact duplicate rows', label);
        else c.warn('same course, programme, medium and sessions with different details', label);
      } else seen.set(key, i);
      r.programme.split(/\s*,\s*/).filter(function (x) { return x; }).forEach(function (code) {
        used.set(code, (used.get(code) || 0) + 1);
      });
    });
    Array.from(used.keys()).sort().forEach(function (code) {
      if (!Object.prototype.hasOwnProperty.call(a.programmeNames, code)) c.warn('programme codes used in rows with no name in "programmes"', code);
    });
    Object.keys(a.programmeNames).sort().forEach(function (code) {
      if (!used.has(code)) c.warn('programmes with no rows', code);
    });
  }

  function ruleNotices(c, n) {
    var file = 'data/notices.json';
    n.items.forEach(function (x, i) {
      var where = file + ' notices[' + i + ']';
      [['category', x.category], ['rc', x.rc], ['title', x.title], ['text', x.text]].forEach(function (kv) {
        if (!kv[1]) c.error(where, 'missing ' + kv[0]);
      });
      if (!isYmd(x.date)) c.error(where, 'date "' + x.date + '" is not a yyyy-mm-dd date');
      if (x.link && !isHttps(x.link)) c.error(where, 'link is not https: ' + x.link);
      x.sessions.forEach(function (s, j) {
        var sw = where + ' sessions[' + j + ']';
        [['time', s.time], ['centre', s.centre], ['name', s.name]].forEach(function (kv) {
          if (!kv[1]) c.error(sw, 'missing ' + kv[0]);
        });
        if (s.link && !isHttps(s.link)) c.error(sw, 'link is not https: ' + s.link);
      });
    });
  }

  function rulePyq(c, p) {
    var file = 'data/pyq.json';
    var seen = new Set();
    p.rows.forEach(function (r, i) {
      var where = file + ' rows[' + i + ']';
      if (p.sessionKeys.indexOf(r.session) < 0) c.error(where, 'session "' + r.session + '" is not in "sessions"');
      if (!r.code) c.error(where, 'missing code');
      if (r.path.indexOf('/viewFile/') !== 0) c.error(where, 'path does not start with /viewFile/: ' + r.path);
      var k = r.session + '|' + r.code;
      if (seen.has(k)) c.warn('question papers listed twice in one session', r.session + ' ' + r.code);
      else seen.add(k);
    });
  }

  function ruleQuickLinks(c, q) {
    var file = 'data/quick-links.json';
    q.categories.forEach(function (cat, i) {
      var where = file + ' categories[' + i + ']';
      if (!cat.heading) c.error(where, 'missing heading');
      if (!cat.i18n) c.error(where, 'missing i18n key');
      if (!cat.icon.path) c.error(where, 'icon.path is missing');
      cat.items.forEach(function (item, j) {
        if (!item.label) c.error(where + ' items[' + j + ']', 'missing label');
        if (!isHttps(item.url)) c.error(where + ' items[' + j + ']', 'url is not https: ' + item.url);
      });
    });
  }

  function ruleCentres(c, z) {
    var file = 'data/regional-centres.json';
    z.states.forEach(function (s, i) {
      if (!s.name) c.error(file + ' states[' + i + ']', 'missing name');
      s.centres.forEach(function (r) {
        var where = file + ' ' + s.name + '/' + (r.name || '?');
        if (!r.name) c.error(where, 'missing name');
        if (r.email && !/^[^@\s]+@[^@\s]+$/.test(r.email)) c.error(where, 'email "' + r.email + '" is not an address');
        r.phones.forEach(function (p) {
          if (!/^\+?\d+$/.test(p.tel)) c.error(where, 'phone "' + p.tel + '" has characters other than digits');
        });
        if (r.website && !isHttpOrHttps(r.website)) c.error(where, 'website is not http(s): ' + r.website);
      });
    });
  }

  function ruleHelpdesk(c, h) {
    var file = 'data/helpdesk.json';
    h.rows.forEach(function (r, i) {
      if (!r.label) c.error(file + ' rows[' + i + ']', 'missing label');
      r.groups.forEach(function (group) {
        group.forEach(function (link) {
          if (!(link.href.indexOf('mailto:') === 0 || link.href.indexOf('tel:') === 0 || isHttps(link.href))) {
            c.error(file + ' rows[' + i + ']', 'href must be mailto:, tel: or https: ' + link.href);
          }
        });
      });
    });
  }

  function ruleCourses(c, rows) {
    var file = 'data/courses.json';
    rows.forEach(function (r, i) {
      if (!r.code) c.error(file + ' [' + i + ']', 'missing code');
      if (!isHttps(r.url)) c.error(file + ' [' + i + ']', 'url is not https: ' + r.url);
      if (!r.title) c.warn('courses with no title', r.code || '?');
    });
  }

  // Files the builders write themselves are not checked here: they exist once the build has run.
  var GENERATED = ['data/course-books.html', 'partials/quick-links.html', 'partials/centres.html', 'partials/helpdesk.html'];

  // Relative links in index.html must point at files that exist. `exists(path)` resolves to true or false.
  function linksIn(html) {
    var set = new Set(), re = /href="([^"#?]+)[^"]*"/g, m;
    while ((m = re.exec(html)) !== null) set.add(m[1]);
    return Array.from(set).filter(function (h) {
      return !(h.indexOf(':') >= 0 || h.indexOf('//') === 0 || h.indexOf('/') === 0 || GENERATED.indexOf(h) >= 0);
    });
  }

  // reader: { text(path) -> Promise<string|null>, exists(path) -> Promise<boolean>, indexFile: 'index.html' }
  // Resolves to { errors, warnings, ok }. `strict` makes warnings fail too.
  async function checkRepo(reader, strict) {
    var c = new Checks();
    async function load(rel) {
      var raw = await reader.text(rel);
      if (raw === null) { c.error(rel, 'not readable JSON (file missing)'); return undefined; }
      try { return JSON.parse(raw); }
      catch (e) { c.error(rel, 'not readable JSON (' + String(e.message).split('\n')[0] + ')'); return undefined; }
    }
    async function run(rel, parse, rule) {
      // An unreadable file still goes through its parser, which reports the wrong shape, as Validate.kt does.
      var parsed = parse(c, await load(rel));
      if (parsed) rule(c, parsed);
    }
    await run('data/assignments-data.json', parseAssignments, ruleAssignments);
    await run('data/notices.json', parseNotices, ruleNotices);
    await run('data/pyq.json', parsePyq, rulePyq);
    await run('data/quick-links.json', parseQuickLinks, ruleQuickLinks);
    await run('data/regional-centres.json', parseCentres, ruleCentres);
    await run('data/helpdesk.json', parseHelpdesk, ruleHelpdesk);
    ruleCourses(c, parseCourses(c, await load('data/courses.json')));

    var html = await reader.text(reader.indexFile || 'index.html');
    if (html !== null) {
      var links = linksIn(html);
      for (var i = 0; i < links.length; i++) {
        if (!(await reader.exists(links[i]))) c.error('index.html', 'relative link to a missing file: ' + links[i]);
      }
    }
    c.finish();
    var ok = c.errors.length === 0 && (!strict || c.warnings.length === 0);
    return { errors: c.errors, warnings: c.warnings, ok: ok };
  }

  var api = { checkRepo: checkRepo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CheckData = api;
})(typeof window !== 'undefined' ? window : globalThis);
