/* On-site feedback: a small dialog that sends the message to Web3Forms, which emails it to the archive.
   Set FB_KEY to a free Web3Forms access key (web3forms.com, registered to ignouarchive@gmail.com).
   Empty = not set up yet: the dialog opens but cannot send. */
(function(){
  var FB_KEY = 'dda4ba29-9ccf-4041-8686-3a1494c50727';
  var ENDPOINT = 'https://api.web3forms.com/submit';
  var btn = document.getElementById('feedbackLink');
  if (!btn) return;

  function tr(k){ return (window.UI && UI.t) ? UI.t(k) : k; }
  function elAttr(tag, attrs, text){
    var n = document.createElement(tag);
    if (attrs) for (var a in attrs) n.setAttribute(a, attrs[a]);
    if (text != null) n.textContent = text;
    return n;
  }

  var css = '.fb-dlg{border:1px solid var(--line,#c9c4b8);border-radius:14px;width:min(92vw,400px);padding:1.25rem;background:var(--card,#fff);color:var(--ink,#111)}' +
    '.fb-dlg::backdrop{background:rgba(0,0,0,.4)}' +
    '.fb-dlg h2{margin:0 0 .6rem;font-size:1.2rem}' +
    '.fb-dlg label{display:block;font-size:.9rem;margin:.6rem 0 .25rem}' +
    '.fb-dlg textarea,.fb-dlg input[type=email]{display:block;width:100%;box-sizing:border-box;font:inherit;padding:.55rem .7rem;border-radius:10px;border:1px solid var(--line,#c9c4b8);background:transparent;color:inherit}' +
    '.fb-dlg textarea{min-height:7rem;resize:vertical}' +
    '.fb-dlg select{display:block;width:100%;box-sizing:border-box;font:inherit;padding:.55rem .7rem;border-radius:10px;border:1px solid var(--line,#c9c4b8);background:transparent;color:inherit}' +
    '.fb-dlg option{color:#111}' +
    '.fb-dlg button{min-height:44px;padding:.4rem 1.1rem;border-radius:999px;font:inherit;cursor:pointer;border:1px solid currentColor;background:transparent;color:inherit}' +
    '.fb-dlg button[type=submit]{background:var(--ink,#111);color:var(--card,#fff);border-color:transparent}' +
    '.fb-dlg button:disabled{opacity:.5;cursor:not-allowed}' +
    '.fb-dlg button:focus-visible,.fb-dlg textarea:focus-visible,.fb-dlg input:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.fb-acts{display:flex;justify-content:flex-end;gap:.5rem;margin-top:1rem;flex-wrap:wrap}' +
    '.fb-note{min-height:1.4em;margin:.6rem 0 0;font-size:.9rem}' +
    '.fb-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}' +
    '.fb-captcha{margin:.6rem 0;min-height:78px}' +
    '.fb-challenge{display:flex;justify-content:center;margin:.4rem 0}' +
    '.fb-challenge:empty{display:none}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var dlg, form, head, lblType, typeBox, lblMsg, msg, hp, note, cancel, send, capBox, capChallenge, capId = null;
  var suggesting = false; // true while the dialog was opened from a "Suggest an edit" button
  // hCaptcha (Web3Forms spam protection). Loaded the first time the dialog opens.
  var HC_SITEKEY = '50b2fe65-b00b-4b9e-ad62-3ba471098be2'; // Web3Forms free-plan site key
  var hcLoading = null;
  function loadCaptcha(){
    if (window.hcaptcha && window.hcaptcha.render) return Promise.resolve();
    if (hcLoading) return hcLoading;
    hcLoading = new Promise(function(resolve, reject){
      window.hcOnLoad = function(){ resolve(); };
      var s = document.createElement('script');
      s.src = 'https://js.hcaptcha.com/1/api.js?onload=hcOnLoad&render=explicit';
      s.async = true;
      s.onerror = function(){ hcLoading = null; reject(new Error('captcha')); };
      document.head.appendChild(s);
    });
    return hcLoading;
  }
  // Hide the puzzle area once it is solved; show it again if it is closed or expires, so the next puzzle is visible.
  function showChallenge(on){ capChallenge.style.display = on ? '' : 'none'; }
  function renderCaptcha(){
    capChallenge.style.display = '';
    if (capId !== null) { window.hcaptcha.reset(capId); return; }
    // The puzzle is drawn inside the dialog; the dialog is a modal layer, so it would hide a popup outside it.
    capId = window.hcaptcha.render(capBox, {
      sitekey: HC_SITEKEY,
      'challenge-container': capChallenge,
      callback: function(){ showChallenge(false); },
      'expired-callback': function(){ showChallenge(true); },
      'close-callback': function(){ showChallenge(true); }
    });
  }
  var FB_TYPES = [['bug','Report a bug or error','fbTypeBug'], ['suggestion','Suggestion','fbTypeSuggestion'], ['query','Query','fbTypeQuery'], ['other','Others','fbTypeOther']];
  function txo(k, fb){ var v = tr(k); return (v && v !== k) ? v : fb; }

  function labels(){
    head.textContent = tr('fbHead');
    lblType.textContent = txo('fbType', 'Type');
    Array.prototype.forEach.call(typeBox.options, function(o, i){ o.textContent = txo(FB_TYPES[i][2], FB_TYPES[i][1]); });
    lblMsg.textContent = tr('fbMsg');
    lblMail.textContent = txo('fbMail', 'Your email (optional, for a reply)');
    cancel.textContent = tr('fbCancel');
    send.textContent = tr('fbSend');
    if (!FB_KEY) { note.textContent = tr('fbOff'); send.disabled = true; }
  }

  function build(){
    dlg = elAttr('dialog', {class:'fb-dlg', 'aria-labelledby':'fbHeadId'});
    head = elAttr('h2', {id:'fbHeadId'});
    form = elAttr('form', {novalidate:'novalidate'});
    lblType = elAttr('label', {for:'fbTypeBox'});
    typeBox = elAttr('select', {id:'fbTypeBox'});
    FB_TYPES.forEach(function(ft){ var o = elAttr('option', {value: ft[0]}, ft[1]); typeBox.appendChild(o); });
    lblMsg = elAttr('label', {for:'fbMsgBox'});
    msg = elAttr('textarea', {id:'fbMsgBox', required:'required', maxlength:'2000', rows:'5'});
    hp = elAttr('input', {type:'checkbox', name:'botcheck', class:'fb-hp', tabindex:'-1', autocomplete:'off', 'aria-hidden':'true'});
    note = elAttr('p', {class:'fb-note', 'aria-live':'polite'});
    cancel = elAttr('button', {type:'button'});
    send = elAttr('button', {type:'submit'});
    var acts = elAttr('div', {class:'fb-acts'});
    acts.appendChild(cancel); acts.appendChild(send);
    form.appendChild(lblType); form.appendChild(typeBox);
    form.appendChild(lblMsg); form.appendChild(msg);
    lblMail = elAttr('label', {for:'fbMailBox'});
    mailBox = elAttr('input', {type:'email', id:'fbMailBox', autocomplete:'email', maxlength:'200'});
    form.appendChild(lblMail); form.appendChild(mailBox);
    capBox = elAttr('div', {class:'fb-captcha'});
    capChallenge = elAttr('div', {class:'fb-challenge'});
    form.appendChild(capBox); form.appendChild(capChallenge);
    form.appendChild(hp); form.appendChild(note); form.appendChild(acts);
    dlg.appendChild(head); dlg.appendChild(form);
    document.body.appendChild(dlg);

    cancel.addEventListener('click', function(){ dlg.close(); });
    dlg.addEventListener('close', function(){ btn.focus(); });
    form.addEventListener('submit', submit);
    document.addEventListener('uilang', labels);
    labels();
  }

  function submit(e){
    e.preventDefault();
    if (!FB_KEY) return;
    var text = msg.value.trim();
    var who = window.archiveUser || { name: '', email: mailBox.value.trim() };
    if (!text || isTemplateOnly(text)) {
      note.textContent = suggesting ? txo('fbNeedChange', 'Describe what should change before sending.') : tr('fbNeedMsg');
      msg.focus(); return;
    }
    var token = (window.hcaptcha && capId !== null) ? window.hcaptcha.getResponse(capId) : '';
    if (!token) { note.textContent = txo('fbCaptchaNeeded', 'Please complete the security check.'); return; }
    send.disabled = true; note.textContent = tr('fbSending');
    var ftype = FB_TYPES.filter(function(ft){ return ft[0] === typeBox.value; })[0] || FB_TYPES[0];
    var sender = who.name && who.email ? who.name + ' <' + who.email + '>' : (who.email || 'Visitor, not signed in');
    var body = {access_key: FB_KEY, subject: 'IGNOU Archive feedback: ' + ftype[1], from_name: who.name || who.email || 'Visitor', message: 'Type: ' + ftype[1] + '\n\nFrom: ' + sender + '\n\n' + text + '\n\nPage: ' + location.href};
    if (who.email) body.email = who.email;
    if (hp.checked) body.botcheck = true;
    body['h-captcha-response'] = token;
    // Form-encoded, as in Web3Forms' own captcha example, so the h-captcha-response field is read.
    var form = new URLSearchParams();
    Object.keys(body).forEach(function(k){ form.append(k, String(body[k])); });
    fetch(ENDPOINT, {method:'POST', headers:{'Accept':'application/json'}, body: form})
      .then(function(r){ return r.json().catch(function(){ return {}; }); })
      .then(function(j){
        if (j && j.success) { note.textContent = tr('fbDone'); msg.value = ''; }
        else { note.textContent = tr('fbFail') + (j && j.message ? ' (' + String(j.message).slice(0, 160) + ')' : ''); }
      })
      .catch(function(){ note.textContent = tr('fbFail'); })
      .then(function(){
        send.disabled = !FB_KEY;
        if (window.hcaptcha && capId !== null) window.hcaptcha.reset(capId); // a new check for each message
      });
  }

  // The suggestion template (Section, labels) with nothing written under it does not count as a message.
  function isTemplateOnly(text){
    var rest = text.replace(/^Section:.*$/m, '').replace(/What should change:/, '').replace(/Official source( link)?( \(optional\))?:/, '').trim();
    return !rest;
  }
  function openFb(type, prefill){
    if (!dlg) build();
    // A normal open must not carry over an unfinished suggestion template.
    if (!prefill && isTemplateOnly(msg.value)) msg.value = '';
    // Sign-in is optional: visitors who are not signed in can send, and may leave an email for a reply.
    var ok = true;
    var signedIn = !!(window.archiveUser && window.archiveUser.email);
    lblMail.hidden = signedIn; mailBox.hidden = signedIn;
    note.textContent = FB_KEY ? '' : tr('fbOff');
    send.disabled = !FB_KEY;
    suggesting = !!prefill;
    if (type) typeBox.value = type;
    if (prefill && !msg.value) msg.value = prefill;
    dlg.showModal();
    msg.focus();
    if (FB_KEY) {
      loadCaptcha().then(renderCaptcha).catch(function(){
        note.textContent = txo('fbCaptchaFail', 'The security check did not load. Please try again later.');
        send.disabled = true;
      });
    }
  }
  btn.addEventListener('click', function(){ openFb(); });
  // "Suggest an edit" buttons open the same dialog, set to Suggestion, with the section named.
  document.querySelectorAll('[data-suggest]').forEach(function(b){
    b.addEventListener('click', function(){
      var sec = b.getAttribute('data-suggest');
      suggesting = true;
      openFb('suggestion', 'Section: ' + sec + '\n\nWhat should change:\n\nOfficial source link (optional):\n');
    });
  });
})();
