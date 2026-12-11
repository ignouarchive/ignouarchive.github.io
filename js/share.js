// Share this page: copies the current address (open tab and any Notices filters), or uses the system share sheet.
(function(){
  var btn = document.getElementById('shareBtn');
  var status = document.getElementById('shareStatus');
  if (!btn || !status) return;
  var timer = null;

  function say(msg){
    clearTimeout(timer);
    status.textContent = msg || '';
    status.hidden = !msg;
    if (msg) timer = setTimeout(function(){ status.hidden = true; }, 2200);
  }

  function copyFallback(text){
    var t = document.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    t.remove();
    return ok;
  }

  btn.addEventListener('click', function(){
    var url = location.href;
    if (navigator.share) {
      navigator.share({ title: document.title, url: url }).then(function(){ say(''); }, function(){ /* cancelled */ });
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function(){ say('Link copied.'); }, function(){
        say(copyFallback(url) ? 'Link copied.' : 'Could not copy. Copy the address from the address bar.');
      });
      return;
    }
    say(copyFallback(url) ? 'Link copied.' : 'Could not copy. Copy the address from the address bar.');
  });
})();
