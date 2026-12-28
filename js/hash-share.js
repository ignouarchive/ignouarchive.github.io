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

  // The question and its answer as plain text: list items get a bullet, blocks get a line break.
  function plainText(item){
    var out = [];
    (function walk(n){
      if (n.nodeType === 3) { out.push(n.nodeValue); return; }
      if (n.nodeType !== 1 || n.tagName === 'BUTTON' || n.tagName === 'SVG') return;
      if (n.tagName === 'LI') out.push('\n- ');
      else if (/^(P|DIV|H\d|UL|OL|BR|TABLE|TR|SUMMARY)$/.test(n.tagName)) out.push('\n');
      for (var i = 0; i < n.childNodes.length; i++) walk(n.childNodes[i]);
      if (/^(P|DIV|H\d|UL|OL|TR|SUMMARY)$/.test(n.tagName)) out.push('\n');
    })(item);
    return out.join('').replace(/[ \t\r]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  // These pages do not load ui-controls.js, so the language comes from the address or the saved choice.
  // English is the default and adds nothing.
  function withLang(url){
    var l = new URLSearchParams(location.search).get('lang');
    if (!l) { try { l = localStorage.getItem('lang'); } catch { l = null; } }
    if (!/^(bn|gu|hi|kn|ml|mr|or|pa|ta|te|ur)$/.test(l || '')) return url;
    var u = new URL(url, location.href);
    u.searchParams.set('lang', l);
    return u.toString();
  }

  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('.faq-share');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    var url = withLang(location.origin + location.pathname + '#' + b.dataset.id);
    // A question copies its question and answer as text, then the link; other items (calendar headings) copy the link only.
    var item = b.closest('details.faq-q');
    var text = item ? plainText(item) + '\n\n' + url : url;
    var orig = b.innerHTML;
    var tick = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';
    var done = function(){ b.innerHTML = tick; b.setAttribute('aria-label', 'Link copied'); setTimeout(function(){ b.innerHTML = orig; b.setAttribute('aria-label', 'Copy link to this question'); }, 1500); };
    Copy.text(text, done, function(){ window.prompt('Copy this', text); });
  });
})();
