// Gentle 3D tilt on the quick-link groups and contact cards, following the pointer.
// Only for a fine mouse pointer (not touch), and never with reduced motion.
(function () {
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!fine || !fine.matches || (calm && calm.matches)) return;
  var SEL = '.quick .cat, .contact-us .cat';
  var MAX = 6; // degrees
  var current = null;
  function reset(card) {
    if (!card) return;
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
  }
  // Event delegation: works for cards rendered after load (partials).
  document.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    var card = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (card !== current) { reset(current); current = card; }
    if (!card) return;
    var r = card.getBoundingClientRect();
    var x = (e.clientX - r.left) / r.width - 0.5;
    var y = (e.clientY - r.top) / r.height - 0.5;
    card.style.setProperty('--rx', (-y * MAX).toFixed(2) + 'deg');
    card.style.setProperty('--ry', (x * MAX).toFixed(2) + 'deg');
  }, { passive: true });
  document.addEventListener('pointerleave', function (e) {
    if (e.target === current) { reset(current); current = null; }
  }, { capture: true, passive: true });
})();
