/* Side menu: a left drawer opened from the header menu button.
   Uses the native <dialog> so focus is trapped and Escape closes it. */
(function(){
  var btn = document.getElementById('menuBtn');
  var dlg = document.getElementById('sideMenu');
  if (!btn || !dlg || typeof dlg.showModal !== 'function') return;
  var closeBtn = dlg.querySelector('.side-close');
  var skipFocus = false;

  btn.addEventListener('click', function(){
    if (dlg.open) return;
    dlg.showModal();
    btn.setAttribute('aria-expanded', 'true');
    var first = dlg.querySelector('.side-item.is-current') || closeBtn;
    if (first) first.focus();
  });

  closeBtn.addEventListener('click', function(){ dlg.close(); });

  // A click on the backdrop lands on the dialog itself, outside its content box.
  dlg.addEventListener('click', function(e){ if (e.target === dlg) dlg.close(); });

  dlg.addEventListener('close', function(){
    btn.setAttribute('aria-expanded', 'false');
    if (!skipFocus) btn.focus();
    skipFocus = false;
  });

  // Share and Feedback open their own UI: close the drawer without pulling focus back to the header.
  ['shareBtn', 'feedbackLink'].forEach(function(id){
    var el = document.getElementById(id);
    if (el) el.addEventListener('click', function(){ skipFocus = true; dlg.close(); });
  });

  // Any link in the drawer closes it: panels on this page (#contacts, #notices), pages, other sites, Telegram, WhatsApp, mail.
  // Focus is not pulled back to the header, since the link takes the reader somewhere else (or into a new tab).
  dlg.querySelectorAll('a[href]').forEach(function(a){
    a.addEventListener('click', function(){ skipFocus = true; dlg.close(); });
  });

  // Mark the link for the page being viewed.
  var here = (location.pathname.split('/').pop() || '');
  dlg.querySelectorAll('a.side-item').forEach(function(a){
    if ((a.getAttribute('href') || '').split('/').pop() === here) {
      a.classList.add('is-current');
      a.setAttribute('aria-current', 'page');
    }
  });
})();
