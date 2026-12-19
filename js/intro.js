// Loading veil. Shows the monogram only if the page is still loading after SHOW_AFTER ms,
// and lifts it away once the load event fires. A fast load never shows it.
// Hard stop after STOP_AFTER ms so a stalled load never leaves the overlay in place.
(function () {
  var el = document.querySelector('.ia-intro');
  if (!el) return;
  var SHOW_AFTER = 300, STOP_AFTER = 8000;
  var done = false, showTimer = null;
  function finish() {
    if (done) return;
    done = true;
    clearTimeout(showTimer);
    if (el.classList.contains('is-on')) el.classList.add('is-done');
  }
  if (document.readyState === 'complete') return finish();
  showTimer = setTimeout(function () {
    if (!done) el.classList.add('is-on');
  }, SHOW_AFTER);
  window.addEventListener('load', finish);
  setTimeout(finish, STOP_AFTER);
})();
