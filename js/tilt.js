// Gentle 3D tilt on the four entry cards (.start-card), following the pointer.
// Only for a fine pointer that hovers (not touch), and never with reduced motion.
(function () {
  var fine = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!fine || !fine.matches || (calm && calm.matches)) return;
  var MAX = 6; // degrees
  document.querySelectorAll('.start-card').forEach(function (card) {
    card.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5;
      var y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--rx', (-y * MAX).toFixed(2) + 'deg');
      card.style.setProperty('--ry', (x * MAX).toFixed(2) + 'deg');
    });
    card.addEventListener('pointerleave', function () {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });
})();
