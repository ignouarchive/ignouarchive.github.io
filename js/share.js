// Share this page: copies the current address (open tab and any Notices filters), or uses the system share sheet.
// Needs js/copy.js to load first.
(function(){
  var btn = document.getElementById('shareBtn');
  var status = document.getElementById('shareStatus');
  if (!btn || !status) return;

  btn.addEventListener('click', function(){
    var url = (window.UI && UI.withLang) ? UI.withLang(location.href) : location.href;
    if (navigator.share) {
      navigator.share({ title: document.title, url: url }).then(function(){ Copy.announce(status, ''); }, function(){ /* cancelled */ });
      return;
    }
    Copy.text(url,
      function(){ Copy.announce(status, 'Link copied.'); },
      function(){ Copy.announce(status, 'Could not copy. Copy the address from the address bar.'); });
  });
})();
