// Intro loader: lift the monogram away once the page has loaded.
// Falls back to a hard stop after 8 s so a stalled load never leaves the overlay in place.
(function () {
  var el = document.querySelector('.ia-intro');
  if (!el) return;
  var done = false;
  function finish() {
    if (done) return;
    done = true;
    el.classList.add('is-done');
  }
  if (document.readyState === 'complete') finish();
  else window.addEventListener('load', finish);
  setTimeout(finish, 8000);
})();
