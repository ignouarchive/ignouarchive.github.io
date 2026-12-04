/* On-site feedback: a small dialog that sends the message to Web3Forms, which emails it to the archive.
   Set FB_KEY to a free Web3Forms access key (web3forms.com, registered to ignouarchive@gmail.com).
   Empty = not set up yet: the dialog opens but cannot send. */
(function(){
  var FB_KEY = 'dda4ba29-9ccf-4041-8686-3a1494c50727';
  var ENDPOINT = 'https://api.web3forms.com/submit';
  var btn = document.getElementById('feedbackLink');
  if (!btn) return;

  function tr(k){ return (window.UI && UI.t) ? UI.t(k) : k; }
  function el(tag, attrs, text){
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
    '.fb-dlg button{min-height:44px;padding:.4rem 1.1rem;border-radius:999px;font:inherit;cursor:pointer;border:1px solid currentColor;background:transparent;color:inherit}' +
    '.fb-dlg button[type=submit]{background:var(--ink,#111);color:var(--card,#fff);border-color:transparent}' +
    '.fb-dlg button:disabled{opacity:.5;cursor:not-allowed}' +
    '.fb-dlg button:focus-visible,.fb-dlg textarea:focus-visible,.fb-dlg input:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.fb-acts{display:flex;justify-content:flex-end;gap:.5rem;margin-top:1rem;flex-wrap:wrap}' +
    '.fb-note{min-height:1.4em;margin:.6rem 0 0;font-size:.9rem}' +
    '.fb-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var dlg, form, head, lblMsg, msg, lblName, nameBox, lblMail, mail, hp, note, cancel, send;

  function labels(){
    head.textContent = tr('fbHead');
    lblMsg.textContent = tr('fbMsg');
    lblName.textContent = tr('fbName');
    lblMail.textContent = tr('fbMail');
    cancel.textContent = tr('fbCancel');
    send.textContent = tr('fbSend');
    if (!FB_KEY) { note.textContent = tr('fbOff'); send.disabled = true; }
  }

  function build(){
    dlg = el('dialog', {class:'fb-dlg', 'aria-labelledby':'fbHeadId'});
    head = el('h2', {id:'fbHeadId'});
    form = el('form', {novalidate:'novalidate'});
    lblMsg = el('label', {for:'fbMsgBox'});
    msg = el('textarea', {id:'fbMsgBox', required:'required', maxlength:'2000', rows:'5'});
    lblName = el('label', {for:'fbNameBox'});
    nameBox = el('input', {id:'fbNameBox', type:'text', maxlength:'120', autocomplete:'name'});
    lblMail = el('label', {for:'fbMailBox'});
    mail = el('input', {id:'fbMailBox', type:'email', maxlength:'200', autocomplete:'email'});
    hp = el('input', {type:'checkbox', name:'botcheck', class:'fb-hp', tabindex:'-1', autocomplete:'off', 'aria-hidden':'true'});
    note = el('p', {class:'fb-note', 'aria-live':'polite'});
    cancel = el('button', {type:'button'});
    send = el('button', {type:'submit'});
    var acts = el('div', {class:'fb-acts'});
    acts.appendChild(cancel); acts.appendChild(send);
    form.appendChild(lblMsg); form.appendChild(msg);
    form.appendChild(lblName); form.appendChild(nameBox);
    form.appendChild(lblMail); form.appendChild(mail);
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
    if (!text) { note.textContent = tr('fbNeedMsg'); msg.focus(); return; }
    send.disabled = true; note.textContent = tr('fbSending');
    var body = {access_key: FB_KEY, subject: 'IGNOU Archive feedback', from_name: nameBox.value.trim() || 'IGNOU Archive', message: text};
    var addr = mail.value.trim();
    if (addr) body.email = addr;
    if (hp.checked) body.botcheck = true;
    fetch(ENDPOINT, {method:'POST', headers:{'Content-Type':'application/json', 'Accept':'application/json'}, body: JSON.stringify(body)})
      .then(function(r){ return r.json().catch(function(){ return {}; }); })
      .then(function(j){
        if (j && j.success) { note.textContent = tr('fbDone'); msg.value = ''; nameBox.value = ''; mail.value = ''; }
        else { note.textContent = tr('fbFail'); }
      })
      .catch(function(){ note.textContent = tr('fbFail'); })
      .then(function(){ send.disabled = !FB_KEY; });
  }

  btn.addEventListener('click', function(){
    if (!dlg) build();
    note.textContent = FB_KEY ? '' : tr('fbOff');
    dlg.showModal();
    msg.focus();
  });
})();
