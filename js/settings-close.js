// Close the menu (settings or more options) that holds a link once that link is followed.
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('.settings-body a[href^="#"]');
  if (!a) return;
  var d = a.closest('details.settings');
  if (d) d.open = false;
});
