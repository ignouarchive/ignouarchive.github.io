// Close the settings (profile) menu when one of its links is followed.
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('.settings-body a[href^="#"]');
  if (!a) return;
  var d = document.querySelector('details.settings');
  if (d) d.open = false;
});
