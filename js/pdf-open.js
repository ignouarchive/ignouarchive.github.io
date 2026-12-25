// Sends clicks on IGNOU PDF links to the archive's own viewer page, opened in a
// new tab. The link's address is unchanged, so copying it or a modified click
// (Ctrl/Cmd, Shift, Alt, middle button) still opens the original file.
(function () {
  'use strict';

  var IGNOU_PDF = /^https:\/\/([a-z0-9-]+\.)*ignou\.ac\.in\/.*\.pdf(?:[?#]|$)/i;

  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

    var target = e.target;
    var a = target && target.closest ? target.closest('a[href]') : null;
    if (!a || !IGNOU_PDF.test(a.href)) return;

    e.preventDefault();
    var viewer = new URL('pages/viewer.html', location.href);
    viewer.searchParams.set('src', a.href);
    window.open(viewer.href, '_blank', 'noopener');
  });
})();
