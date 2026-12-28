// Filter chips: a select marked data-chips is shown as a row of tappable chips instead.
// The select stays in the page and keeps its value, so the page's own filter code is unchanged.
// Options that are not chips can be grouped under a "More" selector (data-chips-more="label"):
//   data-chips-keep="A,B"   only these values become chips (case-insensitive)
//   data-chips-min-year="Y" only options whose year is Y or later become chips (options with no year still show under More)
// The "All …" option (empty value) is always a chip.
(function(){
  'use strict';
  function lc(s){ return String(s || '').toLowerCase(); }
  function yearOf(v){ var m = /(\d{4})/.exec(v || ''); return m ? parseInt(m[1], 10) : null; }

  function isChip(sel){
    var keep = (sel.getAttribute('data-chips-keep') || '').split(',').map(function(s){ return lc(s.trim()); }).filter(Boolean);
    var minYear = parseInt(sel.getAttribute('data-chips-min-year'), 10);
    return function(o){
      if (!o.value) return true;
      if (keep.length) return keep.indexOf(lc(o.value)) !== -1;
      if (minYear) { var y = yearOf(o.value); return y !== null && y >= minYear; }
      return true;
    };
  }

  function build(sel){
    var chip = isChip(sel);
    var row = document.createElement('div');
    row.className = 'chips-row';
    var wrap = document.createElement('div');
    wrap.className = 'chips chips-src';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', sel.getAttribute('aria-label') || '');
    // The track is the chips' own box, so CSS can place an edge marker beside the chips and before "More".
    var track = document.createElement('div');
    track.className = 'chips-track';
    track.appendChild(wrap);
    row.appendChild(track);
    // The select's own label is translated after the chips are built.
    document.addEventListener('uilang', function(){ wrap.setAttribute('aria-label', sel.getAttribute('aria-label') || ''); });

    var more = null;
    var moreKey = sel.getAttribute('data-chips-more');
    // The label is a translation key (e.g. chipMoreSess) and is read from the page's language at paint time.
    function moreLabel(){ return (window.UI && window.UI.t && window.UI.t(moreKey)) || moreKey; }
    if (moreKey !== null) {
      more = document.createElement('select');
      more.className = 'chips-more';
      more.setAttribute('aria-label', moreLabel());
      row.appendChild(more);
      more.addEventListener('change', function(){
        sel.value = more.value;
        sel.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }
    sel.hidden = true;
    sel.insertAdjacentElement('afterend', row);

    function paint(){
      wrap.textContent = '';
      var rest = [];
      Array.prototype.forEach.call(sel.options, function(o){
        if (!chip(o)) { rest.push(o); return; }
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'chip';
        b.textContent = o.textContent;
        b.setAttribute('aria-pressed', String(sel.value === o.value));
        b.addEventListener('click', function(){
          sel.value = o.value;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        });
        wrap.appendChild(b);
      });
      if (more) {
        more.textContent = '';
        var ph = document.createElement('option');
        ph.value = '';
        ph.textContent = moreLabel();
        more.setAttribute('aria-label', moreLabel());
        more.appendChild(ph);
        rest.forEach(function(o){
          var x = document.createElement('option');
          x.value = o.value;
          x.textContent = o.textContent;
          more.appendChild(x);
        });
        var inRest = rest.some(function(o){ return o.value === sel.value && o.value !== ''; });
        more.value = inRest ? sel.value : '';
        more.classList.toggle('is-active', inRest);
      }
      sync();
    }
    // Marks the row when chips run off the right edge (fade and chevron in CSS), and when scrolled to the end.
    function sync(){
      var over = wrap.scrollWidth > wrap.clientWidth + 1;
      row.classList.toggle('is-scrollable', over);
      row.classList.toggle('at-end', !over || wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - 2);
    }
    wrap.addEventListener('scroll', sync, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(sync).observe(wrap);
    else window.addEventListener('resize', sync);
    new MutationObserver(paint).observe(sel, { childList: true, subtree: true, characterData: true });
    document.addEventListener("uilang", paint);
    sel.addEventListener('change', paint);
    paint();
    sync();
  }
  Array.prototype.forEach.call(document.querySelectorAll('select[data-chips]'), build);
})();
