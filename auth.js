/* Sign-in for ignouarchive: provider icons, WhatsApp one-time code, and the account button in the header.
   Talks only to the sign-in worker in auth-worker/. The session token lives in this browser's localStorage.
   Text comes from the shared translations in ui.js (UI.t). */
(function(){
  var AUTH_BASE = 'https://ignou-auth.asishpatro002.workers.dev'; // Set to the deployed worker URL, e.g. 'https://ignou-auth.YOUR-ACCOUNT.workers.dev'. Empty = not set up yet.
  var KEY = 'ign_auth';
  var PROVIDERS = [
    {id:'google', key:'provGoogle', icon:'<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>'},
    {id:'outlook', key:'provOutlook', icon:'<svg viewBox="0 0 23 23" aria-hidden="true" focusable="false"><path fill="#f35325" d="M1 1h10v10H1z"/><path fill="#81bc06" d="M12 1h10v10H12z"/><path fill="#05a6f0" d="M1 12h10v10H1z"/><path fill="#ffba08" d="M12 12h10v10H12z"/></svg>'},
    {id:'yahoo', key:'provYahoo', icon:'<svg viewBox="0 0 1200 1200" aria-hidden="true" focusable="false"><g fill="#5f35b0"><polygon points="105,372 290,372 404,668 524,372 708,372 427,1050 238,1050 315,873"/><polygon points="867,150 1073,150 887,601 681,601"/><circle cx="732" cy="763" r="117"/></g></svg>'},
    {id:'zoho', key:'provZoho', icon:'<svg viewBox="0 0 1670 1670" aria-hidden="true" focusable="false" fill="none" stroke-width="48" stroke-linecap="round" stroke-linejoin="round"><path stroke="#3a7dbb" d="M395 1010V1270H1275V725L838 385 395 725V870L838 1115 1120 985"/><path stroke="#e8a924" d="M557 870V830Q557 765 620 765H1060Q1118 765 1118 830V985"/></svg>'}
  ];
  var WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="12" fill="#25d366"/><path fill="#fff" d="M12 4.5a7.5 7.5 0 0 0-6.45 11.3L4.5 19.5l3.8-1A7.5 7.5 0 1 0 12 4.5zm0 13.6c-1.2 0-2.3-.3-3.3-.9l-.2-.1-2.2.6.6-2.2-.2-.2A6.1 6.1 0 1 1 12 18.1zm3.4-4.6c-.2-.1-1.1-.5-1.3-.6-.2-.1-.3-.1-.4.1-.1.2-.5.6-.6.7-.1.1-.2.1-.4 0-.2-.1-.8-.3-1.5-.9-.6-.5-1-1.1-1.1-1.3-.1-.2 0-.3.1-.4l.3-.3.2-.3c.1-.1 0-.2 0-.3l-.6-1.4c-.1-.4-.3-.4-.4-.4h-.4c-.1 0-.3 0-.5.2-.2.2-.7.7-.7 1.6s.7 1.9.8 2c.1.1 1.4 2.1 3.4 3 .5.2.8.3 1.1.4.5.1.9.1 1.2.1.4-.1 1.1-.4 1.3-.9.2-.4.2-.8.1-.9-.1-.1-.2-.1-.4-.2z"/></svg>';
  // Material Design "login" glyph, used for the header account button.
  var LOGIN_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true" focusable="false"><path d="M11,7L9.6,8.4l2.6,2.6H2v2h10.2l-2.6,2.6L11,17l5-5L11,7z M20,19h-8v2h8c1.1,0,2-0.9,2-2V5c0-1.1-0.9-2-2-2h-8v2h8V19z"/></svg>';

  function tr(k){ return (window.UI && UI.t(k)) || k; }
  function fill(k, vals){
    var s = tr(k);
    for (var n in vals) s = s.split('{' + n + '}').join(vals[n]);
    return s;
  }
  function store(k, v){ try{ if(v===null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){} }
  function read(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function el(tag, attrs, text){
    var n = document.createElement(tag);
    if(attrs) for(var k in attrs) n.setAttribute(k, attrs[k]);
    if(text != null) n.textContent = text;
    return n;
  }

  var css = '#authBtn{min-height:44px;padding:.4rem .95rem;border-radius:999px;border:1px solid currentColor;background:transparent;color:inherit;font:inherit;cursor:pointer;max-width:12rem;white-space:nowrap;display:inline-flex;align-items:center;gap:.35rem}' +
    '#authBtn svg{width:22px;height:22px;flex:none}' +
    '#authBtn .auth-lbl{overflow:hidden;text-overflow:ellipsis}' +
    '.auth-dlg{border:1px solid var(--line,#c9c4b8);border-radius:14px;width:min(92vw,380px);padding:1.25rem;background:var(--card,#fff);color:var(--ink,#111)}' +
    '.auth-dlg::backdrop{background:rgba(0,0,0,.4)}' +
    '.auth-dlg h2{margin:0 0 .4rem;font-size:1.2rem}' +
    '.auth-dlg p{margin:.4rem 0;font-size:.92rem;line-height:1.45}' +
    '.auth-dlg button,.auth-dlg input{min-height:44px;font:inherit}' +
    '.auth-prov{display:block;width:100%;margin:.4rem 0;padding:.55rem .9rem;text-align:start;border:1px solid var(--line,#c9c4b8);border-radius:10px;background:transparent;color:inherit;cursor:pointer}' +
    '.auth-prov:disabled{opacity:.5;cursor:not-allowed}' +
    '.auth-icons{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;margin:.8rem 0}' +
    '.auth-ico{width:48px;height:48px;padding:0;border-radius:50%;border:1px solid var(--line,#c9c4b8);background:#fff;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}' +
    '.auth-ico svg{width:26px;height:26px}' +
    '.auth-ico:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.auth-ico[aria-expanded="true"]{box-shadow:0 0 0 2px currentColor}' +
    '.auth-ico:disabled{opacity:.45;cursor:not-allowed}' +
    '.auth-row{display:flex;gap:.5rem;margin:.4rem 0}' +
    '.auth-row input{flex:1;min-width:0;padding:.45rem .6rem;border:1px solid var(--line,#c9c4b8);border-radius:10px;background:transparent;color:inherit}' +
    '.auth-row button{padding:0 .9rem;border-radius:10px;border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer}' +
    '.auth-row button:disabled{opacity:.5;cursor:not-allowed}' +
    '.auth-msg{min-height:1.3em;font-size:.88rem;margin:.4rem 0}' +
    '.auth-dlg .auth-close{margin-top:.6rem;background:none;border:0;color:inherit;text-decoration:underline;cursor:pointer;padding:.4rem 0}';

  var btn, dlg, view, user = null, waChallenge = null, lastFocus = null;

  function setBtnLabel(text){
    btn.textContent = '';
    btn.insertAdjacentHTML('beforeend', LOGIN_ICON);
    btn.appendChild(el('span', {class:'auth-lbl'}, text));
  }

  function accountLabel(u){
    if(!u) return tr('signIn');
    if(u.name) return u.name;
    if(u.email) return u.email;
    if(u.phone_tail) return fill('waBtn', {tail: u.phone_tail});
    return tr('account');
  }

  function setUser(u){
    user = u;
    setBtnLabel(accountLabel(u));
    btn.setAttribute('aria-label', u ? fill('signedInAs', {name: u.name || u.email || tr('accountHolder'), email: ''}) : tr('signIn'));
  }

  function openDlg(){
    lastFocus = document.activeElement;
    render();
    if(typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    var f = dlg.querySelector('button, input');
    if(f) f.focus();
  }
  function closeDlg(){
    if(typeof dlg.close === 'function') dlg.close(); else dlg.removeAttribute('open');
    if(lastFocus && lastFocus.focus) lastFocus.focus(); else btn.focus();
  }

  function startProvider(id){
    var ret = location.origin + '/signin/';
    try{ sessionStorage.setItem('ign_return', location.pathname + location.search); }catch(e){}
    location.href = AUTH_BASE + '/auth/start?p=' + encodeURIComponent(id) + '&ret=' + encodeURIComponent(ret);
  }

  function setMsg(text){
    var m = dlg.querySelector('.auth-msg');
    if(m) m.textContent = text || '';
  }

  function errText(code){ return tr('err' + code); }

  function waSend(phoneInput, sendBtn){
    var phone = phoneInput.value.trim();
    if(!AUTH_BASE){ setMsg(tr('notSetUp')); return; }
    sendBtn.disabled = true;
    setMsg(tr('sendingCode'));
    fetch(AUTH_BASE + '/auth/wa/start', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({phone:phone})})
      .then(function(r){ return r.json().then(function(j){ return {ok:r.ok, j:j}; }); })
      .then(function(res){
        sendBtn.disabled = false;
        if(!res.ok){ setMsg(res.j.error === 'too_many' ? errText('TooMany') : (res.j.error === 'bad_phone' ? errText('BadPhone') : errText('Send'))); return; }
        waChallenge = res.j.challenge;
        var step = dlg.querySelector('.auth-wa-code');
        if(step){ step.hidden = false; step.querySelector('input').focus(); }
        setMsg(tr('waSent'));
      })
      .catch(function(){ sendBtn.disabled = false; setMsg(errText('Network')); });
  }

  function waVerify(codeInput, verifyBtn){
    var code = codeInput.value.trim();
    if(!waChallenge){ setMsg(errText('Expired')); return; }
    verifyBtn.disabled = true;
    setMsg(tr('checking'));
    fetch(AUTH_BASE + '/auth/wa/verify', {method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({challenge:waChallenge, code:code})})
      .then(function(r){ return r.json().then(function(j){ return {ok:r.ok, j:j}; }); })
      .then(function(res){
        verifyBtn.disabled = false;
        if(!res.ok){
          var map = {expired:'Expired', too_many:'TooMany', wrong_code:'Wrong'};
          setMsg(errText(map[res.j.error] || 'Wrong'));
          if(res.j.error === 'expired') waChallenge = null;
          return;
        }
        store(KEY, res.j.token);
        waChallenge = null;
        setUser(res.j.user);
        closeDlg();
      })
      .catch(function(){ verifyBtn.disabled = false; setMsg(errText('Network')); });
  }

  function render(){
    view.textContent = '';
    if(user){
      view.appendChild(el('h2', null, tr('yourAccount')));
      var line = fill('signedInAs', {name: user.name || tr('accountHolder'), email: user.email ? ' (' + user.email + ')' : ''});
      view.appendChild(el('p', null, line));
      if(user.provider === 'whatsapp' && user.phone_tail) view.appendChild(el('p', null, fill('waEnding', {tail: user.phone_tail})));
      var out = el('button', {type:'button', class:'auth-prov'}, tr('signOut'));
      out.addEventListener('click', function(){ store(KEY, null); setUser(null); closeDlg(); });
      view.appendChild(out);
    } else {
      view.appendChild(el('h2', null, tr('signIn')));
      view.appendChild(el('p', null, tr('signInIntro')));
      if(!AUTH_BASE) view.appendChild(el('p', {role:'status'}, tr('notSetUp')));

      var row = el('div', {class:'auth-icons', role:'group', 'aria-label':tr('signIn')});
      var wrap = el('div', {id:'authWa', hidden:''});
      var phone = el('input', {type:'tel', inputmode:'tel', autocomplete:'tel', placeholder:'+91 98765 43210', 'aria-label':tr('waPhoneLabel')});
      var send = el('button', {type:'button'}, tr('sendCode'));
      send.addEventListener('click', function(){ waSend(phone, send); });
      var phoneRow = el('div', {class:'auth-row'});
      phoneRow.appendChild(phone); phoneRow.appendChild(send);
      wrap.appendChild(phoneRow);
      var codeStep = el('div', {class:'auth-row auth-wa-code', hidden:''});
      var code = el('input', {type:'text', inputmode:'numeric', autocomplete:'one-time-code', maxlength:'6', placeholder:tr('waCodePh'), 'aria-label':tr('waCodeLabel')});
      var verify = el('button', {type:'button'}, tr('verify'));
      verify.addEventListener('click', function(){ waVerify(code, verify); });
      codeStep.appendChild(code); codeStep.appendChild(verify);
      wrap.appendChild(codeStep);

      PROVIDERS.forEach(function(p){
        var label = tr(p.key);
        var b = el('button', {type:'button', class:'auth-ico', title:label, 'aria-label':label});
        b.innerHTML = p.icon;
        b.disabled = !AUTH_BASE;
        b.addEventListener('click', function(){ startProvider(p.id); });
        row.appendChild(b);
      });
      var wa = el('button', {type:'button', class:'auth-ico', title:tr('signInWa'), 'aria-label':tr('signInWa'), 'aria-expanded':'false', 'aria-controls':'authWa'});
      wa.innerHTML = WA_ICON;
      wa.disabled = !AUTH_BASE;
      wa.addEventListener('click', function(){
        var opening = wrap.hidden;
        wrap.hidden = !opening;
        wa.setAttribute('aria-expanded', String(opening));
        if(opening) phone.focus();
      });
      row.appendChild(wa);
      view.appendChild(row);
      view.appendChild(wrap);
    }
    view.appendChild(el('p', {class:'auth-msg', 'aria-live':'polite'}));
    var close = el('button', {type:'button', class:'auth-close'}, tr('close'));
    close.addEventListener('click', closeDlg);
    view.appendChild(close);
  }

  function consumeHash(){
    var h = location.hash || '';
    if(h.indexOf('#auth=') !== 0 && h.indexOf('#authError=') !== 0) return null;
    var out = null;
    if(h.indexOf('#auth=') === 0) out = {token: decodeURIComponent(h.slice(6))};
    else out = {error: decodeURIComponent(h.slice(11))};
    try{ history.replaceState(null, '', location.pathname + location.search); }catch(e){}
    return out;
  }

  function loadSession(){
    var t = read(KEY);
    if(!t || !AUTH_BASE) return;
    fetch(AUTH_BASE + '/auth/me', {headers:{authorization:'Bearer ' + t}})
      .then(function(r){ if(!r.ok) throw new Error('signed out'); return r.json(); })
      .then(function(j){ setUser(j.user); })
      .catch(function(){ store(KEY, null); setUser(null); });
  }

  function init(){
    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);

    btn = el('button', {type:'button', id:'authBtn', 'aria-haspopup':'dialog'});
    btn.addEventListener('click', openDlg);
    var slot = document.getElementById('authSlot') || document.querySelector('header') || document.body;
    slot.appendChild(btn);

    dlg = el('dialog', {class:'auth-dlg', 'aria-label':tr('signIn')});
    view = el('div');
    dlg.appendChild(view);
    dlg.addEventListener('click', function(e){ if(e.target === dlg) closeDlg(); });
    document.body.appendChild(dlg);

    // Re-render when the language changes, so the dialog and button follow it.
    document.addEventListener('uilang', function(){
      setUser(user);
      if(dlg.open) render();
    });

    var h = consumeHash();
    setUser(null);
    if(h && h.token){ store(KEY, h.token); }
    if(h && h.token && location.pathname.indexOf('/signin/') === 0){
      var back = null;
      try{ back = sessionStorage.getItem('ign_return'); sessionStorage.removeItem('ign_return'); }catch(e){}
      if(back && back.charAt(0) === '/' && back.charAt(1) !== '/'){ location.replace(back); return; }
    }
    if(h && h.error){
      openDlg();
      setMsg(h.error === 'state' ? errText('State') : errText('Token'));
    }
    loadSession();
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
