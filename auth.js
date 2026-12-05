/* Google sign-in for the archive pages. Talks to the Cloudflare Worker in auth-worker/.
   Signed out: a Sign in button in the header (.hdr-tools).
   Signed in: the profile icon replaces the feedback icon. Its panel shows the account, student details, feedback and Sign out.
   AUTH_BASE is empty until the Worker is deployed; while empty, nothing is shown. */
(function(){
  var AUTH_BASE = 'https://ignou-archive-signin.ignouarchive.workers.dev';
  var TOKEN_KEY = 'archive_auth_token';
  var USER_KEY = 'archive_auth_user';
  var store = {
    get: function(k){ try { return localStorage.getItem(k); } catch { return null; } },
    set: function(k, v){ try { localStorage.setItem(k, v); } catch { /* storage unavailable: keep going */ } },
    del: function(k){ try { localStorage.removeItem(k); } catch { /* storage unavailable: keep going */ } }
  };

  var EN = {
    signIn: 'Sign in', signOut: 'Sign out', account: 'Account',
    errState: 'The sign-in link expired. Please try again.',
    cancel: 'Cancel', deleteData: 'Delete my data', deleteYes: 'Delete',
    saveCourse: 'Save course', unsaveCourse: 'Remove from saved', savedOnly: 'Saved only', submitted: 'Submitted',
    exportSaved: 'Download saved list', importSaved: 'Restore from file', printSaved: 'Print saved list', importErr: 'That file is not a saved list.',
    deleteAsk: 'This permanently deletes your saved student details from our server and signs you out on this device. It cannot be undone.',
    deleteErr: 'Could not delete your data. Please try again.'
  };
  function tr(k){
    var v = (window.UI && UI.t) ? UI.t(k) : undefined;
    return (v && v !== k) ? v : (EN[k] || k);
  }

  if (!AUTH_BASE) return;

  var hdr = document.querySelector('.hdr-tools');
  if (!hdr) return;
  var feedback = document.getElementById('feedbackLink');

  // 1. Pick up a token or an error that the Worker put in the URL fragment after Google sign-in.
  var hash = window.location.hash || '';
  var failed = false;
  if (hash.indexOf('#auth=') === 0) {
    store.set(TOKEN_KEY, hash.slice(6));
  } else if (hash.indexOf('auth_error=1') !== -1) {
    failed = true;
  }
  if (failed || hash.indexOf('#auth=') === 0) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  // Sign-in button (signed out).
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'auth-btn';
  btn.style.cssText = 'min-height:44px;padding:.4rem .9rem;border-radius:999px;font:inherit;cursor:pointer;border:1px solid currentColor;background:transparent;color:inherit;white-space:nowrap';
  hdr.insertBefore(btn, feedback || null);

  if (failed) {
    var note = document.createElement('span');
    note.className = 'auth-note';
    note.setAttribute('role', 'status');
    note.style.cssText = 'font-size:.85rem;margin-right:.4rem';
    note.textContent = tr('errState');
    hdr.insertBefore(note, btn);
  }

  // Anchor that holds the feedback icon, so the profile badge can sit on its top edge.
  var anchor = document.createElement('span');
  anchor.className = 'auth-anchor';
  anchor.style.cssText = 'position:relative;display:inline-flex;align-items:center;flex:none';
  if (feedback) {
    hdr.insertBefore(anchor, feedback);
    anchor.appendChild(feedback);
  }

  // Profile badge and panel (signed in).
  var profile = document.createElement('button');
  profile.type = 'button';
  profile.className = 'auth-profile';
  profile.setAttribute('aria-haspopup', 'dialog');
  profile.setAttribute('aria-expanded', 'false');
  profile.setAttribute('aria-label', tr('account'));
  profile.title = tr('account');
  profile.style.cssText = 'display:none;width:44px;height:44px;padding:0;border-radius:50%;overflow:hidden;cursor:pointer;border:1px solid currentColor;background:transparent;color:inherit;align-items:center;justify-content:center';
  profile.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z"/></svg>';
  if (feedback) anchor.insertBefore(profile, feedback); else anchor.appendChild(profile);

  var panel = document.createElement('div');
  panel.className = 'auth-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', tr('account'));
  panel.hidden = true;
  panel.style.cssText = 'position:absolute;top:calc(100% + 8px);right:0;z-index:50;width:300px;max-width:calc(100vw - 32px);max-height:70vh;overflow:auto;padding:.9rem;border-radius:12px;border:1px solid var(--line,#c9c4b8);background:var(--card,#fff);color:var(--ink,#111);box-shadow:0 8px 24px rgba(0,0,0,.18)';
  anchor.appendChild(panel);

  function togglePanel(open){
    panel.hidden = !open;
    profile.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  profile.addEventListener('click', function(e){
    e.stopPropagation();
    togglePanel(panel.hidden);
  });
  document.addEventListener('click', function(e){
    if (!panel.hidden && !anchor.contains(e.target)) togglePanel(false);
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && !panel.hidden) { togglePanel(false); profile.focus(); }
  });

  // Which view is showing, so it can be rebuilt when the language changes.
  var view = null;
  function rerender(){
    if (view === 'out') showSignedOut();
    else if (view) showSignedIn(view.user);
  }
  // The page applies the saved language after this script runs, so rebuild on every change.
  document.addEventListener('uilang', rerender);

  // ---------- saved courses and submitted assignments (signed-in users only) ----------
  var saved = { courses: [], assignments: [] };
  var savedReady = false;
  var savedTimer = null;
  var savedCss = false;

  function injectSavedCss(){
    if (savedCss) return;
    savedCss = true;
    var st = document.createElement('style');
    st.textContent =
      '.save-star{display:none;margin-right:.35rem;border:0;background:none;color:var(--muted,#555);font-size:1rem;line-height:1;cursor:pointer;padding:.1rem .25rem;vertical-align:middle}' +
      'body.signed-in .save-star{display:inline-block}' +
      '.save-star.on{color:var(--brass,#8A621B)}' +
      '.saved-bar{display:none;margin:.5rem 0}' +
      'body.signed-in .saved-bar{display:flex}' +
      '#savedOnly{border:1px solid var(--line,#ccc);border-radius:999px;background:transparent;color:inherit;padding:.35rem .8rem;font:500 .85rem/1.2 system-ui,sans-serif;cursor:pointer}' +
      '#savedOnly[aria-pressed="true"]{background:var(--green,#163b32);color:var(--on-green,#fff)}' +
      '#res.saved-only > li:not(.is-saved){display:none}' +
      '#res li.has-star{position:relative}' +
      'body.signed-in #res li.has-star > a{padding-right:2.6rem}' +
      'body.signed-in #res .save-star{position:absolute;right:.6rem;top:50%;transform:translateY(-50%);margin:0}' +
      '.track{display:none;align-items:center;gap:.35rem;margin-left:.5rem;font-size:.85rem}' +
      'body.signed-in .track{display:inline-flex}' +
      '.due{font-size:.8rem;color:var(--muted,#555);margin-left:.45rem;white-space:nowrap}' +
      '.recent h3{font-size:1rem;margin:1rem 0 .4rem}' +
      '#print-area{display:none}' +
      '@media print{body > *:not(#print-area){display:none !important}#print-area{display:block;color:#000;background:#fff;font:14px/1.5 serif}#print-area li{margin:.2rem 0}}';
    document.head.appendChild(st);
  }

  function courseCodeOf(li){ var b = li.querySelector('b'); return b ? b.textContent.trim() : ''; }

  function ensureCourseControls(){
    var res = document.getElementById('res');
    if (!res || res.dataset.saveReady) return;
    res.dataset.saveReady = '1';
    injectSavedCss();
    res.querySelectorAll('li').forEach(function(li){
      var code = courseCodeOf(li);
      if (!code) return;
      var star = document.createElement('button');
      star.type = 'button';
      star.className = 'save-star';
      star.dataset.code = code;
      star.textContent = '★';
      li.classList.add('has-star');
      star.addEventListener('click', function(){ toggleCourse(code); });
      li.insertBefore(star, li.firstChild);
    });
    var bar = document.createElement('div');
    bar.className = 'saved-bar';
    var only = document.createElement('button');
    only.type = 'button';
    only.id = 'savedOnly';
    only.setAttribute('aria-pressed', 'false');
    only.addEventListener('click', function(){
      var on = res.classList.toggle('saved-only');
      only.setAttribute('aria-pressed', String(on));
    });
    bar.appendChild(only);
    res.parentNode.insertBefore(bar, res);
    labelSaved();
  }

  function labelSaved(){
    var only = document.getElementById('savedOnly');
    if (only) only.textContent = tr('savedOnly');
    document.querySelectorAll('.save-star').forEach(function(b){
      var on = saved.courses.indexOf(b.dataset.code) !== -1;
      var label = (on ? tr('unsaveCourse') : tr('saveCourse')) + ' ' + b.dataset.code;
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', label);
      b.title = label;
      b.classList.toggle('on', on);
      var li = b.parentNode;
      if (li && li.classList) li.classList.toggle('is-saved', on);
    });
  }

  function toggleCourse(code){
    var i = saved.courses.indexOf(code);
    if (i === -1) saved.courses.push(code); else saved.courses.splice(i, 1);
    labelSaved();
    savePending();
  }

  function setAssignment(url, on){
    var i = saved.assignments.indexOf(url);
    if (on && i === -1) saved.assignments.push(url);
    if (!on && i !== -1) saved.assignments.splice(i, 1);
    savePending();
  }

  function syncAssignmentBoxes(){
    document.querySelectorAll('#ares input[data-url]').forEach(function(cb){
      cb.checked = saved.assignments.indexOf(cb.dataset.url) !== -1;
    });
  }

  function savePending(){
    clearTimeout(savedTimer);
    savedTimer = setTimeout(function(){
      fetch(AUTH_BASE + '/auth/saved', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + store.get(TOKEN_KEY) },
        body: JSON.stringify(saved)
      })
        .then(function(r){ if (!r.ok) throw new Error('save'); return r.json(); })
        .then(function(d){ saved = d.saved; labelSaved(); syncAssignmentBoxes(); })
        .catch(function(){ /* keep the change on screen; the next change sends it again */ });
    }, 400);
  }

  function loadSaved(){
    fetch(AUTH_BASE + '/auth/saved', { headers: { Authorization: 'Bearer ' + store.get(TOKEN_KEY) } })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        if (!d || !d.saved) return;
        saved = d.saved;
        savedReady = true;
        labelSaved();
        syncAssignmentBoxes();
      })
      .catch(function(){ /* offline: controls stay, state loads next time */ });
  }

  function clearSaved(){
    saved = { courses: [], assignments: [] };
    savedReady = false;
    var res = document.getElementById('res');
    if (res) res.classList.remove('saved-only');
    var only = document.getElementById('savedOnly');
    if (only) only.setAttribute('aria-pressed', 'false');
    labelSaved();
    syncAssignmentBoxes();
  }

  // Read by the assignment list, so each row's checkbox starts in the right state.
  window.ArchiveSaved = {
    hasAssignment: function(url){ return saved.assignments.indexOf(url) !== -1; }
  };

  document.addEventListener('change', function(e){
    var t = e.target;
    if (t && t.matches && t.matches('#ares input[data-url]')) setAssignment(t.dataset.url, t.checked);
  });

  // ---------- backup and print of the saved list ----------
  function exportSaved(){
    var text = JSON.stringify({ courses: saved.courses, assignments: saved.assignments }, null, 2);
    var blob = new Blob([text], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'ignou-archive-saved.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
  }

  function importSavedFile(file, msg){
    file.text().then(function(text){
      var d = JSON.parse(text);
      var ok = d && Array.isArray(d.courses) && Array.isArray(d.assignments);
      if (!ok) throw new Error('shape');
      var clean = function(arr, max){
        return arr.filter(function(x){ return typeof x === 'string' && x.trim() && x.trim().length <= max; })
          .map(function(x){ return x.trim(); })
          .filter(function(x, i, all){ return all.indexOf(x) === i; })
          .slice(0, 500);
      };
      saved = { courses: clean(d.courses, 40), assignments: clean(d.assignments, 200) };
      msg.textContent = '';
      labelSaved();
      syncAssignmentBoxes();
      savePending();
    }).catch(function(){
      msg.textContent = tr('importErr');
    });
  }

  function printSaved(){
    var area = document.getElementById('print-area');
    if (!area){
      area = document.createElement('div');
      area.id = 'print-area';
      document.body.appendChild(area);
    }
    area.textContent = '';
    var h = document.createElement('h1');
    h.textContent = 'IGNOU Archive';
    area.appendChild(h);
    var ul = document.createElement('ul');
    saved.courses.forEach(function(code){
      var li = document.createElement('li');
      var star = document.querySelector('.save-star[data-code="' + code.replace(/"/g, '') + '"]');
      var row = star ? star.closest('li') : null;
      var title = row && row.querySelector('span') ? row.querySelector('span').textContent : '';
      li.textContent = code + (title ? ' — ' + title : '');
      ul.appendChild(li);
    });
    saved.assignments.forEach(function(url){
      var li = document.createElement('li');
      li.textContent = url;
      ul.appendChild(li);
    });
    area.appendChild(ul);
    window.print();
  }

  function showSignedOut(){
    view = 'out';
    document.body.classList.remove('signed-in');
    clearSaved();
    if (feedback) feedback.style.display = '';
    profile.style.display = 'none';
    togglePanel(false);
    btn.style.display = '';
    btn.textContent = tr('signIn');
    btn.title = tr('signIn');
    btn.onclick = function(){
      var ret = window.location.href.split('#')[0];
      window.location.href = AUTH_BASE + '/auth/google/start?return=' + encodeURIComponent(ret);
    };
  }

  // Student details, saved on the Worker per account. Nothing is fetched from IGNOU.
  var PROFILE_FIELDS = [
    ['enrollment', 'fEnroll'],
    ['name', 'fName'],
    ['programme', 'fProg'],
    ['courses', 'fCourses'],
    ['session', 'fSession'],
    ['rc', 'fRc'],
    ['study', 'fStudy']
  ];
  var PORTAL_URL = 'https://onlinerr.ignou.ac.in/';

  // Programme and course list, shipped as a static file on the site (no lookup by enrollment number).
  var catalogue = null;
  var catalogueP = null;
  function getCatalogue(){
    if (catalogue) return Promise.resolve(catalogue);
    if (!catalogueP) {
      catalogueP = fetch('program-courses.json')
        .then(function(r){ if (!r.ok) throw new Error('catalogue'); return r.json(); })
        .then(function(c){ catalogue = c; return c; });
    }
    return catalogueP;
  }
  function programmeName(code){
    if (!code) return '';
    var name = catalogue && catalogue.programmes ? catalogue.programmes[code] : null;
    return name ? name + ' (' + code + ')' : code;
  }

  function fieldRow(label, value){
    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:.5rem;margin-top:.25rem;overflow-wrap:anywhere';
    var k = document.createElement('span');
    k.style.cssText = 'color:var(--muted,#555);min-width:6.5rem';
    k.textContent = label;
    var v = document.createElement('span');
    v.textContent = value;
    row.appendChild(k);
    row.appendChild(v);
    return row;
  }

  function button(text, primary){
    var b = document.createElement('button');
    b.type = primary ? 'submit' : 'button';
    b.textContent = text;
    b.style.cssText = primary
      ? 'min-height:40px;padding:.35rem 1rem;border-radius:999px;font:inherit;cursor:pointer;border:1px solid transparent;background:var(--ink,#111);color:var(--card,#fff)'
      : 'min-height:40px;padding:.35rem 1rem;border-radius:999px;font:inherit;cursor:pointer;border:1px solid currentColor;background:transparent;color:inherit';
    return b;
  }

  function renderDetails(user, data){
    var box = document.createElement('div');
    box.style.cssText = 'margin-top:.8rem;font-size:.92rem';

    if (!data) {
      var loading = document.createElement('div');
      loading.style.cssText = 'color:var(--muted,#555)';
      loading.textContent = tr('loadingDetails');
      box.appendChild(loading);
      return box;
    }

    var filled = PROFILE_FIELDS.filter(function(f){ return data[f[0]]; });
    if (filled.length) {
      filled.forEach(function(f){
        var value = f[0] === 'programme' ? programmeName(data.programme) : data[f[0]];
        box.appendChild(fieldRow(tr(f[1]), value));
      });
    } else {
      var none = document.createElement('div');
      none.style.cssText = 'color:var(--muted,#555)';
      none.textContent = tr('noDetails');
      box.appendChild(none);
    }

    var actions = document.createElement('div');
    actions.style.cssText = 'margin-top:.6rem;display:flex;flex-wrap:wrap;gap:.5rem';
    var edit = button(filled.length ? tr('editDetails') : tr('addEnroll'), false);
    edit.addEventListener('click', function(){ renderForm(user, box, data); });
    actions.appendChild(edit);
    box.appendChild(actions);

    var portal = document.createElement('p');
    portal.style.cssText = 'margin:.7rem 0 0;font-size:.85rem';
    var link = document.createElement('a');
    link.href = PORTAL_URL;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = tr('portalLink');
    link.style.cssText = 'color:inherit';
    portal.appendChild(document.createTextNode(tr('portalHint') + ' '));
    portal.appendChild(link);
        box.appendChild(portal);
    return box;
  }

  function labelled(text, control){
    var lab = document.createElement('label');
    lab.style.cssText = 'display:block;margin-top:.5rem';
    lab.textContent = text;
    control.style.cssText = 'display:block;width:100%;box-sizing:border-box;margin-top:.2rem;padding:.4rem .5rem;font:inherit;border-radius:8px;border:1px solid var(--line,#c9c4b8);background:transparent;color:inherit';
    lab.appendChild(control);
    return lab;
  }

  function renderForm(user, box, data){
    var form = document.createElement('form');
    form.style.cssText = 'margin-top:.8rem;font-size:.92rem';
    var inputs = {};

    PROFILE_FIELDS.forEach(function(f){
      if (f[0] === 'programme' || f[0] === 'courses') return;
      var inp = document.createElement('input');
      inp.type = 'text';
      inp.value = data[f[0]] || '';
      inp.maxLength = 120;
      form.appendChild(labelled(tr(f[1]), inp));
      inputs[f[0]] = inp;
    });

    // Programme picker, from the site's own list.
    var sel = document.createElement('select');
    var placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = tr('progLoading');
    sel.appendChild(placeholder);
    form.appendChild(labelled(tr('fProg'), sel));

    // Course checklist for the chosen programme.
    var courseBox = document.createElement('div');
    courseBox.style.cssText = 'margin-top:.4rem;max-height:14rem;overflow:auto;border:1px solid var(--line,#c9c4b8);border-radius:8px;padding:.3rem .5rem';
    var courseLab = document.createElement('div');
    courseLab.style.cssText = 'margin-top:.5rem';
    courseLab.textContent = tr('fCourses');
    form.appendChild(courseLab);
    form.appendChild(courseBox);

    var chosen = {};
    (data.courses || '').split(',').map(function(x){ return x.trim(); }).filter(Boolean)
      .forEach(function(c){ chosen[c] = true; });

    function drawCourses(){
      courseBox.innerHTML = '';
      var code = sel.value;
      var list = (catalogue && catalogue.courses && catalogue.courses[code]) || [];
      if (!code) {
        var hint = document.createElement('div');
        hint.style.cssText = 'color:var(--muted,#555);padding:.3rem 0';
        hint.textContent = tr('chooseFirst');
        courseBox.appendChild(hint);
        return;
      }
      list.forEach(function(pair){
        var c = pair[0], t = pair[1];
        var row = document.createElement('label');
        row.style.cssText = 'display:flex;gap:.5rem;align-items:flex-start;padding:.25rem 0';
        var cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = !!chosen[c];
        cb.style.cssText = 'margin-top:.2rem';
        cb.addEventListener('change', function(){
          if (cb.checked) chosen[c] = true; else delete chosen[c];
        });
        var txt = document.createElement('span');
        txt.textContent = c + (t ? ' — ' + t : '');
        row.appendChild(cb);
        row.appendChild(txt);
        courseBox.appendChild(row);
      });
    }

    var msg = document.createElement('div');
    msg.setAttribute('role', 'status');
    msg.style.cssText = 'margin-top:.5rem;font-size:.85rem;color:var(--muted,#555)';

    var row = document.createElement('div');
    row.style.cssText = 'margin-top:.8rem;display:flex;gap:.5rem;flex-wrap:wrap';
    var save = button(tr('save'), true);
    var cancel = button(tr('cancel'), false);
    cancel.addEventListener('click', function(){ panel.replaceChild(renderDetails(user, data), form); });
    row.appendChild(save);
    row.appendChild(cancel);
    form.appendChild(row);
    form.appendChild(msg);

    getCatalogue().then(function(c){
      sel.innerHTML = '';
      var first = document.createElement('option');
      first.value = '';
      first.textContent = tr('chooseProg');
      sel.appendChild(first);
      Object.keys(c.programmes).sort(function(a, b){
        return c.programmes[a].localeCompare(c.programmes[b]);
      }).forEach(function(code){
        var o = document.createElement('option');
        o.value = code;
        o.textContent = c.programmes[code] + ' (' + code + ')';
        if (code === data.programme) o.selected = true;
        sel.appendChild(o);
      });
      drawCourses();
    }).catch(function(){
      sel.innerHTML = '';
      var o = document.createElement('option');
      o.value = '';
      o.textContent = tr('progErr');
      sel.appendChild(o);
      sel.disabled = true;
    });

    sel.addEventListener('change', function(){
      chosen = {};
      drawCourses();
    });

    form.addEventListener('submit', function(e){
      e.preventDefault();
      var next = {};
      PROFILE_FIELDS.forEach(function(f){
        if (f[0] === 'programme') next.programme = sel.value;
        else if (f[0] === 'courses') next.courses = Object.keys(chosen).join(', ');
        else next[f[0]] = inputs[f[0]].value;
      });
      save.disabled = true;
      msg.textContent = tr('saving');
      fetch(AUTH_BASE + '/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + store.get(TOKEN_KEY) },
        body: JSON.stringify(next)
      })
        .then(function(r){ if (!r.ok) throw new Error('save'); return r.json(); })
        .then(function(res){
          panel.replaceChild(renderDetails(user, res.profile || {}), form);
        })
        .catch(function(){
          save.disabled = false;
          msg.textContent = tr('saveErr');
        });
    });

    panel.replaceChild(form, box);
  }

  function loadDetails(user, box){
    Promise.all([
      fetch(AUTH_BASE + '/auth/profile', { headers: { Authorization: 'Bearer ' + store.get(TOKEN_KEY) } })
        .then(function(r){ return r.ok ? r.json() : { profile: {} }; }),
      getCatalogue().catch(function(){ return null; })
    ])
      .then(function(res){
        if (box.parentNode) panel.replaceChild(renderDetails(user, res[0].profile || {}), box);
      })
      .catch(function(){
        if (box.parentNode) {
          var err = document.createElement('div');
          err.style.cssText = 'margin-top:.8rem;font-size:.85rem;color:var(--muted,#555)';
          err.textContent = tr('loadErr');
          panel.replaceChild(err, box);
        }
      });
  }

  function showSignedIn(user){
    view = { user: user };
    document.body.classList.add('signed-in');
    ensureCourseControls();
    if (!savedReady) loadSaved();
    btn.style.display = 'none';
    if (feedback) feedback.style.display = 'none';
    profile.style.display = 'inline-flex';
    store.set(USER_KEY, JSON.stringify({ sub: user.sub, email: user.email || '', name: user.name || '', picture: user.picture || '' }));

    profile.innerHTML = '';
    if (user.picture) {
      var img = document.createElement('img');
      img.src = user.picture;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.width = 40;
      img.height = 40;
      img.style.cssText = 'width:40px;height:40px;border-radius:50%;object-fit:cover';
      profile.appendChild(img);
    } else {
      profile.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z"/></svg>';
    }

    panel.innerHTML = '';
    var who = document.createElement('div');
    who.style.cssText = 'font-weight:600;overflow-wrap:anywhere';
    who.textContent = user.name || '';
    var mail = document.createElement('div');
    mail.style.cssText = 'font-size:.85rem;color:var(--muted,#555);overflow-wrap:anywhere;margin-top:.15rem';
    mail.textContent = user.email || '';
    panel.appendChild(who);
    panel.appendChild(mail);

    var box = renderDetails(user, null);
    panel.appendChild(box);
    loadDetails(user, box);

    var expBtn = button(tr('exportSaved'), false);
    expBtn.style.marginTop = '.9rem';
    expBtn.addEventListener('click', exportSaved);
    var impBtn = button(tr('importSaved'), false);
    impBtn.style.marginTop = '.5rem';
    var fileIn = document.createElement('input');
    fileIn.type = 'file';
    fileIn.accept = 'application/json,.json';
    fileIn.hidden = true;
    var backupMsg = document.createElement('p');
    backupMsg.style.cssText = 'margin:.4rem 0 0;color:var(--muted,#555);font-size:.9rem';
    impBtn.addEventListener('click', function(){ fileIn.click(); });
    fileIn.addEventListener('change', function(){
      if (fileIn.files && fileIn.files[0]) importSavedFile(fileIn.files[0], backupMsg);
      fileIn.value = '';
    });
    var prtBtn = button(tr('printSaved'), false);
    prtBtn.style.marginTop = '.5rem';
    prtBtn.addEventListener('click', printSaved);
    panel.appendChild(expBtn);
    panel.appendChild(impBtn);
    panel.appendChild(fileIn);
    panel.appendChild(backupMsg);
    panel.appendChild(prtBtn);

    var del = button(tr('deleteData'), false);
    del.style.marginTop = '.9rem';
    var delBox = document.createElement('div');
    delBox.hidden = true;
    delBox.style.cssText = 'margin-top:.6rem;font-size:.9rem';
    var ask = document.createElement('p');
    ask.style.margin = '0 0 .5rem';
    ask.textContent = tr('deleteAsk');
    var yes = button(tr('deleteYes'), false);
    var no = button(tr('cancel'), false);
    var err = document.createElement('p');
    err.style.cssText = 'margin:.5rem 0 0;color:var(--muted,#555)';
    delBox.appendChild(ask);
    delBox.appendChild(yes);
    delBox.appendChild(no);
    delBox.appendChild(err);
    del.addEventListener('click', function(){ delBox.hidden = !delBox.hidden; err.textContent = ''; });
    no.addEventListener('click', function(){ delBox.hidden = true; });
    yes.addEventListener('click', function(){
      yes.disabled = true;
      err.textContent = '';
      fetch(AUTH_BASE + '/auth/profile', {
        method: 'DELETE',
        headers: { Authorization: 'Bearer ' + store.get(TOKEN_KEY) }
      })
        .then(function(r){
          // 401 means the session has already expired, so there is nothing left to delete on the server.
          if (r.status !== 401 && !r.ok) throw new Error('delete');
          store.del(TOKEN_KEY);
          store.del(USER_KEY);
          showSignedOut();
        })
        .catch(function(){
          yes.disabled = false;
          err.textContent = tr('deleteErr');
        });
    });
    panel.appendChild(del);
    panel.appendChild(delBox);

    var out = button(tr('signOut'), false);
    out.style.marginTop = '.9rem';
    out.addEventListener('click', function(){
      store.del(TOKEN_KEY);
      store.del(USER_KEY);
      showSignedOut();
    });
    var fb = button(tr('feedbackTitle'), false);
    fb.style.marginTop = '.9rem';
    fb.addEventListener('click', function(){
      togglePanel(false);
      if (feedback) feedback.click();
    });
    panel.appendChild(fb);
    panel.appendChild(out);
  }

  // Returning visitor: show the cached account straight away, then confirm it with the Worker.
  var token = store.get(TOKEN_KEY);
  var cached = null;
  try { cached = JSON.parse(store.get(USER_KEY) || 'null'); } catch { cached = null; }

  if (!token) {
    showSignedOut();
    return;
  }
  if (cached && cached.sub) {
    showSignedIn(cached);
  } else {
    // Hide the sign-in button while the account is confirmed, so it never flashes for a signed-in user.
    btn.style.display = 'none';
  }

  fetch(AUTH_BASE + '/auth/me', { headers: { Authorization: 'Bearer ' + token } })
    .then(function(r){
      if (r.status === 401 || r.status === 403) return { user: null };
      return r.ok ? r.json() : null;
    })
    .then(function(data){
      if (data === null) { if (!cached || !cached.sub) showSignedOut(); return; } // server problem: keep any cached view
      if (data.user) {
        showSignedIn(data.user);
      } else {
        store.del(TOKEN_KEY); // expired or invalid
        store.del(USER_KEY);
        showSignedOut();
      }
    })
    .catch(function(){
      // Offline: keep the cached account if there is one, otherwise show sign-in.
      if (!cached || !cached.sub) showSignedOut();
    });
})();
