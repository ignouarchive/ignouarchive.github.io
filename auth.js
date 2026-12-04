/* Google sign-in for the archive pages. Talks to the Cloudflare Worker in auth-worker/.
   Signed out: a Sign in button in the header (.hdr-tools).
   Signed in: a small profile icon stacked directly above the feedback icon. Its panel shows the account and Sign out.
   AUTH_BASE is empty until the Worker is deployed; while empty, nothing is shown. */
(function(){
  var AUTH_BASE = 'https://ignou-archive-signin.ignouarchive.workers.dev';
  var TOKEN_KEY = 'archive_auth_token';
  var store = {
    get: function(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
    set: function(k, v){ try { localStorage.setItem(k, v); } catch(e){} },
    del: function(k){ try { localStorage.removeItem(k); } catch(e){} }
  };

  var EN = {
    signIn: 'Sign in', signOut: 'Sign out', account: 'Account',
    errState: 'The sign-in link expired. Please try again.'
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
  profile.style.cssText = 'display:none;position:absolute;bottom:calc(100% + 6px);left:50%;transform:translateX(-50%);width:30px;height:30px;padding:0;border-radius:50%;overflow:hidden;cursor:pointer;border:1px solid currentColor;background:transparent;color:inherit;align-items:center;justify-content:center';
  profile.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z"/></svg>';
  if (feedback) anchor.insertBefore(profile, feedback); else anchor.appendChild(profile);

  var panel = document.createElement('div');
  panel.className = 'auth-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', tr('account'));
  panel.hidden = true;
  panel.style.cssText = 'position:absolute;top:0;right:calc(100% + 10px);z-index:50;min-width:230px;max-width:280px;padding:.9rem;border-radius:12px;border:1px solid var(--line,#c9c4b8);background:var(--card,#fff);color:var(--ink,#111);box-shadow:0 8px 24px rgba(0,0,0,.18)';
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

  function showSignedOut(){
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

  function showSignedIn(user){
    btn.style.display = 'none';
    profile.style.display = 'inline-flex';

    profile.innerHTML = '';
    if (user.picture) {
      var img = document.createElement('img');
      img.src = user.picture;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.width = 26;
      img.height = 26;
      img.style.cssText = 'width:26px;height:26px;border-radius:50%;object-fit:cover';
      profile.appendChild(img);
    } else {
      profile.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z"/></svg>';
    }

    panel.innerHTML = '';
    var who = document.createElement('div');
    who.style.cssText = 'font-weight:600;overflow-wrap:anywhere';
    who.textContent = user.name || '';
    var mail = document.createElement('div');
    mail.style.cssText = 'font-size:.85rem;color:var(--muted,#555);overflow-wrap:anywhere;margin-top:.15rem';
    mail.textContent = user.email || '';
    var out = document.createElement('button');
    out.type = 'button';
    out.textContent = tr('signOut');
    out.style.cssText = 'margin-top:.8rem;min-height:40px;padding:.35rem 1rem;border-radius:999px;font:inherit;cursor:pointer;border:1px solid currentColor;background:transparent;color:inherit';
    out.addEventListener('click', function(){
      store.del(TOKEN_KEY);
      showSignedOut();
    });
    panel.appendChild(who);
    panel.appendChild(mail);
    panel.appendChild(out);
  }

  var token = store.get(TOKEN_KEY);
  showSignedOut();
  if (!token) return;

  fetch(AUTH_BASE + '/auth/me', { headers: { Authorization: 'Bearer ' + token } })
    .then(function(r){ return r.ok ? r.json() : { user: null }; })
    .then(function(data){
      if (data && data.user) {
        showSignedIn(data.user);
      } else {
        store.del(TOKEN_KEY); // expired or invalid
      }
    })
    .catch(function(){ /* offline: stay signed out, keep token for next visit */ });
})();
