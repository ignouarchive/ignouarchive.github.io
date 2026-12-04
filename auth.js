/* Google sign-in for the archive pages. Talks to the Cloudflare Worker in auth-worker/.
   Signed out: a Sign in button in the header (.hdr-tools).
   Signed in: a small profile icon beside the feedback icon. Its panel shows the account and Sign out.
   AUTH_BASE is empty until the Worker is deployed; while empty, nothing is shown. */
(function(){
  var AUTH_BASE = 'https://ignouarchive-github-io.ignouarchive.workers.dev';
  var TOKEN_KEY = 'archive_auth_token';
  var store = {
    get: function(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
    set: function(k, v){ try { localStorage.setItem(k, v); } catch(e){} },
    del: function(k){ try { localStorage.removeItem(k); } catch(e){} }
  };

  var EN = {
    signIn: 'Sign in', signOut: 'Sign out', account: 'Account',
    signInFailed: 'Sign-in did not finish. Please try again.'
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
    note.textContent = tr('signInFailed');
    hdr.insertBefore(note, btn);
  }

  // Profile icon and panel (signed in).
  var wrap = document.createElement('span');
  wrap.className = 'auth-wrap';
  wrap.style.cssText = 'position:relative;display:none;align-items:center';

  var profile = document.createElement('button');
  profile.type = 'button';
  profile.className = 'fb auth-profile';
  profile.setAttribute('aria-haspopup', 'dialog');
  profile.setAttribute('aria-expanded', 'false');
  profile.setAttribute('aria-label', tr('account'));
  profile.title = tr('account');
  profile.style.cssText = 'width:36px;height:36px;padding:0;overflow:hidden';
  profile.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z"/></svg>';
  wrap.appendChild(profile);

  var panel = document.createElement('div');
  panel.className = 'auth-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', tr('account'));
  panel.hidden = true;
  panel.style.cssText = 'position:absolute;top:calc(100% + 8px);right:0;z-index:50;min-width:230px;max-width:280px;padding:.9rem;border-radius:12px;border:1px solid var(--line,#c9c4b8);background:var(--card,#fff);color:var(--ink,#111);box-shadow:0 8px 24px rgba(0,0,0,.18)';
  wrap.appendChild(panel);

  hdr.insertBefore(wrap, feedback || null);

  function togglePanel(open){
    panel.hidden = !open;
    profile.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  profile.addEventListener('click', function(e){
    e.stopPropagation();
    togglePanel(panel.hidden);
  });
  document.addEventListener('click', function(e){
    if (!panel.hidden && !wrap.contains(e.target)) togglePanel(false);
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && !panel.hidden) { togglePanel(false); profile.focus(); }
  });

  function showSignedOut(){
    wrap.style.display = 'none';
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
    wrap.style.display = 'inline-flex';

    profile.innerHTML = '';
    if (user.picture) {
      var img = document.createElement('img');
      img.src = user.picture;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.width = 28;
      img.height = 28;
      img.style.cssText = 'width:28px;height:28px;border-radius:50%;object-fit:cover';
      profile.appendChild(img);
    } else {
      profile.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4Zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4Z"/></svg>';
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
