// For pages with Share buttons on each question or date (pages/faq.html, pages/academic-calendar.html): opens the
// item named in the address hash and copies a link to it. Needs js/copy.js to load first.
(function(){
  function openFromHash(){
    var id = decodeURIComponent(location.hash.slice(1));
    var el = id && document.getElementById(id);
    if (!el) return;
    if (el.tagName === 'DETAILS') el.open = true;
    for (var p = el.parentElement; p; p = p.parentElement) { if (p.tagName === 'DETAILS') p.open = true; }
    el.scrollIntoView();
  }
  openFromHash();
  window.addEventListener('hashchange', openFromHash);

  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.faq-share');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    var url = location.origin + location.pathname + '#' + b.dataset.id;
    var orig = b.innerHTML;
    var tick = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';
    var done = function(){ b.innerHTML = tick; b.setAttribute('aria-label', 'Link copied'); setTimeout(function(){ b.innerHTML = orig; b.setAttribute('aria-label', 'Copy link to this question'); }, 1500); };
    Copy.text(url, done, function(){ window.prompt('Copy this link', url); });
  });
})();
