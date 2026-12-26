/* Phone bottom bar: hide it while scrolling down, show it again on scroll up or at the top of the page. */
(function(){
  var root = document.documentElement;
  var last = window.scrollY || 0;
  var ticking = false;

  function update(){
    ticking = false;
    var y = window.scrollY || 0;
    var d = y - last;
    var menuOpen = !!document.querySelector('dialog[open]');
    if (y <= 8 || menuOpen) root.classList.remove('bottom-hidden');
    else if (d > 6) root.classList.add('bottom-hidden');
    else if (d < -6) root.classList.remove('bottom-hidden');
    if (Math.abs(d) > 6) last = y;
  }

  window.addEventListener('scroll', function(){
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
})();
