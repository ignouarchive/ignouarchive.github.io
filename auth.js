/* Google sign-in for the archive pages. Talks to the Cloudflare Worker in auth-worker/.
   The profile icon is always in the header. Its panel holds the settings (theme, language) for everyone.
   Signed out: the panel shows Sign in. Signed in: the panel shows the account, the menu (My profile, Sign out) and the settings.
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
    myProfile: 'My profile', back: 'Back',
    errState: 'The sign-in link expired. Please try again.',
    signOutAsk: 'Sign out of IGNOU Archive on this device?',
    cancel: 'Cancel', deleteData: 'Delete my data', deleteYes: 'Delete',
    deleteAsk: 'This permanently deletes your saved student details and saved courses from our server, and signs you out on this device. It cannot be undone.',
    deleteType: 'Type DELETEMYDATA to confirm',
    deleteWrong: 'Type DELETEMYDATA exactly as shown.',
    deleteErr: 'Could not delete your data. Please try again.',
    saveCourse: 'Save course', unsaveCourse: 'Remove from saved', savedOnly: 'Saved only', savedHeading: 'Saved courses', savedRemove: 'Remove',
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

  // The feedback icon may sit inside the Settings group now, so only a direct child is moved and positioned against.
  var fbDirect = !!feedback && feedback.parentNode === hdr;

  // Sign-in button (signed out): lives in the profile panel.
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'auth-btn hdr-auth';

  // Sign-in failure note (shown in the panel, which opens once).
  var note = null;
  var openOnce = failed;
  if (failed) {
    note = document.createElement('span');
    note.className = 'auth-note';
    note.setAttribute('role', 'status');
    note.style.cssText = 'display:block;font-size:.85rem;margin-bottom:.5rem';
    note.textContent = tr('errState');
  }

  // Settings (theme, language) are moved into the panel, so they are always reachable from the profile icon.
  var settingsBox = document.getElementById('settingsBox');

  // Anchor that holds the feedback icon, so the profile badge can sit on its top edge.
  var anchor = document.createElement('span');
  anchor.className = 'auth-anchor';
  anchor.style.cssText = 'position:relative;display:inline-flex;align-items:center;flex:none';
  if (fbDirect) {
    hdr.insertBefore(anchor, feedback);
    anchor.appendChild(feedback);
  } else {
    hdr.appendChild(anchor);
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
  var PROFILE_ICON = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z"/></svg>';
  profile.innerHTML = PROFILE_ICON;
  if (fbDirect) anchor.insertBefore(profile, feedback); else anchor.appendChild(profile);

  var panel = document.createElement('div');
  panel.className = 'auth-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', tr('account'));
  panel.hidden = true;
  panel.style.cssText = 'position:absolute;top:calc(100% + 8px);right:0;z-index:50;width:300px;max-width:calc(100vw - 32px);max-height:70vh;overflow:auto';
  anchor.appendChild(panel);

  function togglePanel(open){
    panel.hidden = !open;
    profile.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open) showSub('menu');
  }
  profile.addEventListener('click', function(e){
    e.stopPropagation();
    togglePanel(panel.hidden);
  });
  document.addEventListener('click', function(e){
    // Use the path from the start of the click: a button that redraws itself (Add enrollment number) is already detached by now.
    var path = e.composedPath ? e.composedPath() : [];
    var inside = path.length ? path.indexOf(anchor) !== -1 : anchor.contains(e.target);
    if (!panel.hidden && !inside) togglePanel(false);
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && !panel.hidden) { togglePanel(false); profile.focus(); }
  });
  // Scrolling the page closes the panel (scrolling inside it does not). Capture catches scroll on any element.
  document.addEventListener('scroll', function(e){
    if (!panel.hidden && !panel.contains(e.target)) togglePanel(false);
  }, { capture: true, passive: true });

  // Which view is showing, so it can be rebuilt when the language changes.
  var view = null;
  // Panel content when signed in: the menu, or the profile view opened from it.
  var subView = 'menu';
  var menuBox = null, profileBox = null;
  function showSub(name){
    subView = name;
    if (menuBox) menuBox.hidden = name !== 'menu';
    if (profileBox) profileBox.hidden = name !== 'profile';
  }
  function rerender(){
    // Keep the panel open across a language change, so the language control does not close under the user.
    var wasOpen = !panel.hidden;
    profile.setAttribute('aria-label', tr('account'));
    profile.title = tr('account');
    panel.setAttribute('aria-label', tr('account'));
    if (view === 'out') showSignedOut();
    else if (view) showSignedIn(view.user);
    if (wasOpen) togglePanel(true);
  }
  // The page applies the saved language after this script runs, so rebuild on every change.
  document.addEventListener('uilang', rerender);

  // ---------- saved courses (signed-in users only) ----------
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
      '.recent h3{font-size:1rem;margin:1rem 0 .4rem}' +
      '';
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

  // Top-of-tab list of saved courses, copied from the course rows so each keeps its link.
  function renderSavedSection(){
    var box = document.getElementById('savedSec');
    var list = document.getElementById('savedList');
    if (!box || !list) return;
    list.textContent = '';
    var signedIn = document.body.classList.contains('signed-in');
    var shown = 0;
    if (signedIn) saved.courses.forEach(function(code){
      var star = document.querySelector('#res .save-star[data-code="' + code.replace(/"/g, '') + '"]');
      if (!star) return;
      var row = star.parentNode;
      var a = row.querySelector('a');
      var title = row.querySelector('span');
      var li = document.createElement('li');
      var link = document.createElement('a');
      if (a) { link.href = a.href; link.target = '_blank'; link.rel = 'noopener'; }
      var b = document.createElement('b');
      b.textContent = code;
      link.appendChild(b);
      if (title) {
        var sp = document.createElement('span');
        sp.textContent = title.textContent;
        link.appendChild(sp);
      }
      li.appendChild(link);
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'saved-remove';
      rm.textContent = tr('savedRemove');
      rm.setAttribute('aria-label', tr('unsaveCourse') + ' ' + code);
      rm.addEventListener('click', function(){ toggleCourse(code); });
      li.appendChild(rm);
      list.appendChild(li);
      shown++;
    });
    var h = box.querySelector('h3');
    if (h) h.textContent = tr('savedHeading');
    box.hidden = shown === 0;
  }

  function labelSaved(){
    var only = document.getElementById('savedOnly');
    if (only) only.textContent = tr('savedOnly');
    renderSavedSection();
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

  function savePending(){
    clearTimeout(savedTimer);
    savedTimer = setTimeout(function(){
      fetch(AUTH_BASE + '/auth/saved', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + store.get(TOKEN_KEY) },
        body: JSON.stringify({ courses: saved.courses, assignments: [] })
      })
        .then(function(r){ if (!r.ok) throw new Error('save'); return r.json(); })
        .then(function(d){ saved = { courses: d.saved.courses || [], assignments: [] }; labelSaved(); })
        .catch(function(){ /* keep the change on screen; the next change sends it again */ });
    }, 400);
  }

  function loadSaved(){
    fetch(AUTH_BASE + '/auth/saved', { headers: { Authorization: 'Bearer ' + store.get(TOKEN_KEY) } })
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(d){
        if (!d || !d.saved) return;
        saved = { courses: d.saved.courses || [], assignments: [] };
        savedReady = true;
        labelSaved();
        (window.partialsReady || Promise.resolve()).then(renderSavedSection);
        // Submitted-assignment marks are no longer kept; clear any saved earlier.
        if ((d.saved.assignments || []).length) savePending();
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
  }

  function showSignedOut(){
    view = 'out';
    document.body.classList.remove('signed-in'); document.body.classList.remove('verified-user'); window.archiveUser = null;
    clearSaved();
    if (feedback) feedback.style.display = '';
    profile.style.display = 'inline-flex';
    profile.innerHTML = PROFILE_ICON;
    profile.setAttribute('aria-label', tr('account'));
    profile.title = tr('account');
    togglePanel(openOnce);
    openOnce = false;
    panel.innerHTML = '';
    if (note) { note.textContent = tr('errState'); panel.appendChild(note); }
    btn.style.display = '';
    btn.textContent = tr('signIn');
    btn.title = tr('signIn');
    btn.onclick = function(){
      var ret = window.location.href.split('#')[0];
      window.location.href = AUTH_BASE + '/auth/google/start?return=' + encodeURIComponent(ret);
    };
    panel.appendChild(btn);
    if (settingsBox) { settingsBox.hidden = false; panel.appendChild(settingsBox); }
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
      catalogueP = fetch('data/program-courses.json')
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
    b.className = primary ? 'auth-btn auth-btn-primary' : 'auth-btn';
    return b;
  }

  // Replace one node with another inside its own parent (the panel holds several containers now).
  function swap(oldNode, newNode){
    if (oldNode.parentNode) oldNode.parentNode.replaceChild(newNode, oldNode);
  }

  function signOutNow(){
    if (!window.confirm(tr('signOutAsk'))) return;
    store.del(TOKEN_KEY);
    store.del(USER_KEY);
    showSignedOut();
  }

  var ICON_USER = '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>';
  var ICON_POWER = '<path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/>';
  function menuItem(label, icon, selected, onClick){
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'auth-menu-item' + (selected ? ' is-selected' : '');
    if (selected) b.setAttribute('aria-current', 'true');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + icon + '</svg>';
    var t = document.createElement('span');
    t.textContent = label;
    b.appendChild(t);
    b.addEventListener('click', onClick);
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
    cancel.addEventListener('click', function(){ swap(form, renderDetails(user, data)); });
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
          swap(form, renderDetails(user, res.profile || {}));
        })
        .catch(function(){
          save.disabled = false;
          msg.textContent = tr('saveErr');
        });
    });

    swap(box, form);
  }

  function loadDetails(user, box){
    Promise.all([
      fetch(AUTH_BASE + '/auth/profile', { headers: { Authorization: 'Bearer ' + store.get(TOKEN_KEY) } })
        .then(function(r){ return r.ok ? r.json() : { profile: {} }; }),
      getCatalogue().catch(function(){ return null; })
    ])
      .then(function(res){
        swap(box, renderDetails(user, res[0].profile || {}));
      })
      .catch(function(){
        if (box.parentNode) {
          var err = document.createElement('div');
          err.style.cssText = 'margin-top:.8rem;font-size:.85rem;color:var(--muted,#555)';
          err.textContent = tr('loadErr');
          swap(box, err);
        }
      });
  }

  // Only https URLs may be used for the avatar; anything else is dropped.
  function safeHttpsUrl(u){
    try { var x = new URL(String(u || ''), location.href); return x.protocol === 'https:' ? x.href : ''; }
    catch (e) { return ''; }
  }

  function showSignedIn(user){
    view = { user: user };
    document.body.classList.add('signed-in');
    // Stars and saved items need the course rows, which load on demand.
    var ready = window.loadCourseBooks ? window.loadCourseBooks() : Promise.resolve();
    ready.then(function () {
      if (view && view.user) { ensureCourseControls(); if (!savedReady) loadSaved(); }
    });
    btn.style.display = 'none';
    profile.style.display = 'inline-flex';
    store.set(USER_KEY, JSON.stringify({ sub: user.sub, email: user.email || '', name: user.name || '', picture: user.picture || '' }));

    profile.innerHTML = '';
    var picUrl = safeHttpsUrl(user.picture);
    if (picUrl) {
      var img = document.createElement('img');
      img.src = picUrl;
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
    who.className = 'auth-name';
    who.textContent = user.name || '';
    var mail = document.createElement('div');
    mail.className = 'auth-mail';
    mail.textContent = user.email || '';
    panel.appendChild(who);
    panel.appendChild(mail);

    // Menu: My profile (highlighted) and Sign out.
    menuBox = document.createElement('div');
    menuBox.className = 'auth-menu';
    menuBox.appendChild(menuItem(tr('myProfile'), ICON_USER, true, function(){ showSub('profile'); }));
    var sep = document.createElement('div');
    sep.className = 'auth-menu-sep';
    menuBox.appendChild(sep);
    menuBox.appendChild(menuItem(tr('signOut'), ICON_POWER, false, signOutNow));
    if (settingsBox) { settingsBox.hidden = false; menuBox.appendChild(settingsBox); }
    panel.appendChild(menuBox);

    // Profile view: back, the student details (with Edit details) and Delete my data. Sign out is in the menu.
    profileBox = document.createElement('div');
    var back = button(tr('back'), false);
    back.className = 'auth-back';
    back.addEventListener('click', function(){ showSub('menu'); });
    profileBox.appendChild(back);
    var box = renderDetails(user, null);
    profileBox.appendChild(box);
    loadDetails(user, box);



    // Delete my data: the user types DELETEMYDATA, then confirms.
    var del = button(tr('deleteData'), false);
    var delBox = document.createElement('div');
    delBox.hidden = true;
    delBox.className = 'auth-confirm';
    var ask = document.createElement('p');
    ask.textContent = tr('deleteAsk');
    var typeLabel = document.createElement('label');
    typeLabel.textContent = tr('deleteType');
    var typed = document.createElement('input');
    typed.type = 'text';
    typed.autocomplete = 'off';
    typed.spellcheck = false;
    typed.style.cssText = 'display:block;width:100%;box-sizing:border-box;padding:.5rem .6rem;font:inherit;border:1px solid currentColor;border-radius:8px;background:transparent;color:inherit;margin:.4rem 0';
    typeLabel.appendChild(typed);
    var yes = button(tr('deleteYes'), false);
    yes.disabled = true;
    var no = button(tr('cancel'), false);
    var err = document.createElement('p');
    err.className = 'auth-err';
    delBox.appendChild(ask);
    delBox.appendChild(typeLabel);
    delBox.appendChild(yes);
    delBox.appendChild(no);
    delBox.appendChild(err);
    typed.addEventListener('input', function(){ yes.disabled = typed.value !== 'DELETEMYDATA'; });
    del.addEventListener('click', function(){
      delBox.hidden = !delBox.hidden;
      err.textContent = '';
      typed.value = '';
      yes.disabled = true;
    });
    no.addEventListener('click', function(){ delBox.hidden = true; });
    yes.addEventListener('click', function(){
      err.textContent = '';
      if (typed.value !== 'DELETEMYDATA') { err.textContent = tr('deleteWrong'); return; }
      yes.disabled = true;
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
          yes.disabled = typed.value !== 'DELETEMYDATA';
          err.textContent = tr('deleteErr');
        });
    });
    profileBox.appendChild(del);
    profileBox.appendChild(delBox);

    panel.appendChild(profileBox);

    showSub(subView);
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
        document.body.classList.add('verified-user'); // set only after the server confirms the session
        window.archiveUser = { sub: data.user.sub || '', email: data.user.email || '', name: data.user.name || '' }; // verified sign-in only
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
