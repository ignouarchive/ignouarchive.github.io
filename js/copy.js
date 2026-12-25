// Shared copy helpers: window.Copy.text(value, onDone, onFail) copies text through the Clipboard API, falling back
// to a hidden textarea where that API is missing or refused. window.Copy.announce(el, msg) shows a short status
// message in an element and hides it again after a moment.
(function(){
  var timer = null;

  function fallback(value){
    var t = document.createElement('textarea');
    t.value = value; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove();
    return ok;
  }

  function text(value, onDone, onFail){
    function viaFallback(){ if (fallback(value)) onDone(); else onFail(); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value).then(onDone, viaFallback);
    } else {
      viaFallback();
    }
  }

  function announce(el, msg){
    if (!el) return;
    clearTimeout(timer);
    el.textContent = msg || '';
    el.hidden = !msg;
    if (msg) timer = setTimeout(function(){ el.hidden = true; }, 2200);
  }

  window.Copy = { text: text, announce: announce };
})();
