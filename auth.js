/* Google sign-in for the archive pages. Talks to the Cloudflare Worker in auth-worker/.
   Adds a Sign in / Sign out control to the header (.hdr-tools). Nothing else on the page changes.
   AUTH_BASE is empty until the Worker is deployed; while empty, nothing is shown. */
(function(){
  var AUTH_BASE = ''; // set to 'https://ignouarchive-github-io.ignouarchive.workers.dev' once the Worker is deployed
  var TOKEN_KEY = 'archive_auth_token';
  var store = {
    get: function(k){ try { return localStorage.getItem(k); } catch(e){ return null; } },
    set: function(k, v){ try { localStorage.setItem(k, v); } catch(e){} },
    del: function(k){ try { localStorage.removeItem(k); } catch(e){} }
  };

  var EN = { signIn: 'Sign in', signOut: 'Sign out', signedInAs: 'Signed in as {name}', signInFailed: 'Sign-in did not finish. Please try again.' };
  function tr(k){
    var v = (window.UI && UI.t) ? UI.t(k) : undefined;
    return (v && v !== k) ? v : (EN[k] || k);
  }

  if (!AUTH_BASE) return;

  var hdr = document.querySelector('.hdr-tools');
  if (!hdr) return;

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

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'auth-btn';
  btn.style.cssText = 'min-height:44px;padding:.4rem .9rem;border-radius:999px;font:inherit;cursor:pointer;border:1px solid currentColor;background:transparent;color:inherit;max-width:12rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
  hdr.insertBefore(btn, hdr.firstChild);

  var note = document.createElement('span');
  note.className = 'auth-note';
  note.setAttribute('role', 'status');
  note.style.cssText = 'font-size:.85rem;margin-right:.4rem';
  hdr.insertBefore(note, btn);

  function showSignedOut(){
    btn.textContent = tr('signIn');
    btn.title = tr('signIn');
    btn.onclick = function(){
      var ret = window.location.href.split('#')[0];
      window.location.href = AUTH_BASE + '/auth/google/start?return=' + encodeURIComponent(ret);
    };
  }

  function showSignedIn(user){
    var label = user.name || user.email || tr('signOut');
    btn.textContent = tr('signOut');
    btn.title = tr('signedInAs').replace('{name}', label);
    note.textContent = user.name || user.email || '';
    btn.onclick = function(){
      store.del(TOKEN_KEY);
      note.textContent = '';
      showSignedOut();
    };
  }

  if (failed) {
    note.textContent = tr('signInFailed');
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
