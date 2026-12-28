// Share links for single items: each notice, Regional Centre, course book, question paper and assignment gets a
// copy-link button. The links open the item: a notice or centre is highlighted; a course code opens its search;
// a question paper opens its course and is highlighted (see pyq.js and notices.js for the opening code).
(function(){
  var ICON = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
  var status = document.getElementById('shareStatus');

  function withLang(url){ return (window.UI && UI.withLang) ? UI.withLang(url) : url; }

  // Needs js/copy.js to load first.
  function copy(url){
    Copy.text(url,
      function(){ Copy.announce(status, tr('linkCopied', 'Link copied.')); },
      function(){ Copy.announce(status, tr('linkCopyFail', 'Could not copy. Copy the address from the address bar.')); });
  }

  function tr(key, fallback){ return (window.UI && UI.t && UI.t(key)) || fallback; }

  function label(){ return tr('shareItem', 'Copy link to this item'); }

  // Buttons made before the language file loaded, or before a switch, get the new label.
  document.addEventListener('uilang', function(){
    document.querySelectorAll('.item-share').forEach(function(b){ b.title = label(); b.setAttribute('aria-label', label()); });
  });

  function button(url){
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'item-share';
    b.innerHTML = ICON;
    var text = label();
    b.title = text;
    b.setAttribute('aria-label', text);
    b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); copy(url); });
    return b;
  }

  function attach(host, url){
    if (!host || host.querySelector(':scope > .item-share')) return;
    host.classList.add('has-share');
    host.appendChild(button(url));
  }

  // Link to the archive page with its parameters and tab, e.g. index.html?item=n-2026-12-20-...#notices.
  function link(params, hash){
    var parts = [];
    Object.keys(params).forEach(function(k){
      if (params[k]) parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(params[k]));
    });
    return withLang(location.origin + location.pathname + (parts.length ? '?' + parts.join('&') : '') + '#' + hash);
  }

  // A notice's own page (notice/<id>.html, built by scripts/build-notice-pages.js), so link previews show the notice.
  function noticeLink(id){
    return withLang(location.origin + location.pathname.replace(/[^\/]*$/, '') + 'notice/' + encodeURIComponent(id) + '.html');
  }

  function slug(s){
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  // Keeps the buttons on items that are added later (notices, question papers, assignments, course books).
  function watch(rootSel, itemSel, makeUrl){
    var root = document.querySelector(rootSel);
    if (!root) return;
    function scan(){
      root.querySelectorAll(itemSel).forEach(function(el){
        var url = makeUrl(el);
        if (url) attach(el, url);
      });
    }
    scan();
    new MutationObserver(scan).observe(root, { childList: true, subtree: true });
  }

  function flash(el){
    if (!el) return;
    el.classList.add('item-flash');
    setTimeout(function(){ el.classList.remove('item-flash'); }, 2500);
  }

  // Regional Centres (static list in the Contacts tab). The id is the state and centre name.
  function centreId(d){
    var st = d.closest('[data-state]');
    return slug((st ? st.getAttribute('data-state') : '') + ' ' + d.getAttribute('data-rc'));
  }
  function addCentreButtons(){
    document.querySelectorAll('details.rc[data-rc]').forEach(function(d){
      // The button sits in the card's summary row, so it shows while the card is closed too.
      var sum = d.querySelector(':scope > summary');
      if (sum) attach(sum, link({ item: centreId(d) }, 'contacts'));
    });
  }
  function openSharedCentre(){
    var id = new URLSearchParams(location.search).get('item');
    if (!id || location.hash !== '#contacts') return;
    var hit = null;
    document.querySelectorAll('details.rc[data-rc]').forEach(function(d){
      if (!hit && centreId(d) === id) hit = d;
    });
    if (!hit) return;
    // Show the centre's state, then only this card; "Show all" brings the state's cards back.
    var state = hit.closest('.state');
    var card = hit.closest('.rc-card');
    var sel = document.getElementById('state');
    if (state && sel && state.dataset.state) {
      sel.value = state.dataset.state;
      sel.dispatchEvent(new Event('change'));
    }
    if (state && card) {
      hit.open = true;
      state.classList.add('rc-only');
      card.classList.add('rc-focus');
      if (!state.querySelector('.rc-all')) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rc-all';
        btn.textContent = (window.UI && UI.t) ? UI.t('showAllCentres') : 'Show all regional centres in this state';
        btn.addEventListener('click', function(){
          state.classList.remove('rc-only');
          card.classList.remove('rc-focus');
          btn.remove();
          history.replaceState(null, '', location.pathname + '#contacts');
        });
        state.insertBefore(btn, state.firstChild);
      }
    }
    hit.open = true;
    hit.scrollIntoView({ block: 'center' });
    flash(hit);
  }

  addCentreButtons();

  watch('#noticesList', 'li.notice', function(li){
    return li.getAttribute('data-item') ? noticeLink(li.getAttribute('data-item')) : null;
  });
  watch('#pres', 'li[data-paper]', function(li){
    var d = li.closest('details.pyq-course');
    var course = d ? d.getAttribute('data-course') : '';
    if (!course) return null;
    // The search box matches the code part (e.g. BLIE-227); the full course text identifies the group.
    var term = (course.match(/[A-Za-z]+-?\d+/) || [course])[0];
    return link({ pq: term, course: course, paper: li.getAttribute('data-paper') }, 'pyq');
  });
  watch('#ares', 'li', function(li){
    var course = li.getAttribute('data-course');
    return course ? link({ aq: course }, 'assignments') : null;
  });
  watch('#courses', 'li', function(li){
    if (li.closest('#savedList')) return null;
    var code = li.querySelector(':scope > a > b');
    return code && code.textContent.trim() ? link({ q: code.textContent.trim() }, 'courses') : null;
  });

  watch('#helpdesk', 'li', function(li){
    var s = li.querySelector(':scope > strong');
    return s && s.textContent.trim() ? link({ item: 'desk-' + slug(s.textContent) }, 'contacts') : null;
  });
  // The whole helpdesk list also has its own share button on its heading (a link with no item shows the full list).
  (function(){
    var hd = document.getElementById('helpdesk');
    var det = hd && hd.closest('details');
    var sum = det && det.querySelector(':scope > summary');
    if (!sum) return;
    det.classList.add('desk-sec');
    // A wrapper keeps the button at the card's top-right: inside <details> it sits below the summary, and inside
    // the summary the language switch (which rewrites the summary's text) would remove it.
    var wrap = document.createElement('div');
    wrap.className = 'desk-wrap';
    det.parentNode.insertBefore(wrap, det);
    wrap.appendChild(det);
    attach(wrap, link({}, 'contacts'));
  })();

  // A shared helpdesk link opens only that one entry; "Show all" brings the full list back.
  function openSharedHelpdesk(){
    var id = new URLSearchParams(location.search).get('item');
    if (!id || id.indexOf('desk-') !== 0 || location.hash !== '#contacts') return;
    var hit = null;
    document.querySelectorAll('#helpdesk ul.desk > li').forEach(function(li){
      var s = li.querySelector(':scope > strong');
      if (!hit && s && 'desk-' + slug(s.textContent) === id) hit = li;
    });
    if (!hit) return;
    var ul = hit.parentElement;
    var det = ul.closest('details');
    if (det) det.open = true;
    ul.classList.add('desk-only');
    ul.querySelectorAll(':scope > li').forEach(function(li){ li.classList.toggle('desk-focus', li === hit); });
    if (!ul.parentElement.querySelector('.desk-all')){
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'desk-all';
      btn.textContent = (window.UI && UI.t) ? UI.t('showAllHelpdesk') : 'Show all helpdesk numbers';
      btn.addEventListener('click', function(){
        ul.classList.remove('desk-only');
        ul.querySelectorAll(':scope > li').forEach(function(li){ li.classList.remove('desk-focus'); });
        btn.remove();
        history.replaceState(null, '', location.pathname + '#contacts');
      });
      ul.parentElement.insertBefore(btn, ul);
    }
    hit.scrollIntoView({ block: 'center' });
    flash(hit);
  }

  window.addEventListener('load', openSharedCentre);
  window.addEventListener('load', openSharedHelpdesk);

  window.ItemShare = { flash: flash, slug: slug, attach: attach, link: link };
})();
