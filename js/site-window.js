/* In-site window for redirect links: the Find tab quick links and the regional centre websites
   open in a dialog with the page inside it, instead of a new browser tab.
   Sites that refuse to be shown inside another page stay blank, so the window keeps an
   "Open in new tab" button and a short note about it. Modified clicks (new tab on purpose) are left alone. */
(function(){
  var SCOPE = '.quick, .rc-card';
  var dlg = null, bar, title, openA, closeB, hint, frame, lastTrigger = null;

  function tr(k){ return (window.UI && UI.t) ? UI.t(k) : k; }
  function txo(k, fb){ var v = tr(k); return (v && v !== k) ? v : fb; }

  var css = '.sw-dlg{border:1px solid var(--line,#c9c4b8);border-radius:14px;padding:0;width:min(96vw,960px);height:min(88vh,720px);max-height:88vh;background:var(--card,#fff);color:var(--ink,#111);flex-direction:column;overflow:hidden}' +
    '.sw-dlg[open]{display:flex}' +
    '.sw-dlg::backdrop{background:rgba(0,0,0,.45)}' +
    '.sw-bar{display:flex;align-items:center;gap:.5rem;padding:.5rem .6rem;border-bottom:1px solid var(--line,#c9c4b8);flex-wrap:wrap}' +
    '.sw-title{flex:1 1 auto;min-width:0;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.sw-bar a,.sw-bar button{min-height:40px;padding:.35rem .9rem;border-radius:999px;font:inherit;cursor:pointer;border:1px solid currentColor;background:transparent;color:inherit;text-decoration:none;display:inline-flex;align-items:center;flex:none}' +
    '.sw-bar a:focus-visible,.sw-bar button:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.sw-hint{margin:0;padding:.45rem .8rem;font-size:.85rem;border-bottom:1px solid var(--line,#c9c4b8)}' +
    '.sw-frame{flex:1 1 auto;width:100%;border:0;min-height:0;background:#fff}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function labels(){
    closeB.textContent = txo('siteWinClose', 'Close');
    openA.textContent = txo('siteWinOpen', 'Open in new tab');
    hint.textContent = txo('siteWinHint', 'Some sites do not allow display inside this window. If the page stays blank, use Open in new tab.');
  }

  function build(){
    dlg = document.createElement('dialog');
    dlg.className = 'sw-dlg';
    bar = document.createElement('div'); bar.className = 'sw-bar';
    title = document.createElement('span'); title.className = 'sw-title';
    openA = document.createElement('a'); openA.target = '_blank'; openA.rel = 'noopener';
    closeB = document.createElement('button'); closeB.type = 'button';
    hint = document.createElement('p'); hint.className = 'sw-hint';
    frame = document.createElement('iframe'); frame.className = 'sw-frame';
    bar.appendChild(title); bar.appendChild(openA); bar.appendChild(closeB);
    dlg.appendChild(bar); dlg.appendChild(hint); dlg.appendChild(frame);
    document.body.appendChild(dlg);
    closeB.addEventListener('click', function(){ dlg.close(); });
    dlg.addEventListener('close', function(){
      frame.removeAttribute('src');
      if (lastTrigger) lastTrigger.focus();
    });
    document.addEventListener('uilang', labels);
    labels();
  }

  function open(a){
    if (!dlg) build();
    lastTrigger = a;
    var url = a.href, name = (a.textContent || '').trim() || url;
    title.textContent = name;
    title.title = url;
    openA.href = url;
    frame.title = name;
    frame.src = url;
    dlg.showModal();
    closeB.focus();
  }

  document.addEventListener('click', function(e){
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[target="_blank"]') : null;
    if (!a || !a.closest(SCOPE) || !/^https?:/.test(a.href)) return;
    e.preventDefault();
    open(a);
  });
})();
