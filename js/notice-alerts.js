// "Get alerts" on the Notices tab: students pick Telegram or email and get a message when a new notice
// matches the Regional Centre, study centre or programme chosen above. The alert service is a separate
// Cloudflare Worker (see notify-worker/README.md); until it is deployed, this panel says so.
(function () {
  var NOTIFY_URL = 'https://ignou-archive-notify.ignouarchive.workers.dev';
  var panel = document.getElementById('notices');
  if (!panel) return;
  var h2 = panel.querySelector(':scope > h2');

  var box = document.createElement('details');
  box.className = 'alerts';
  var sum = document.createElement('summary');
  sum.textContent = 'Get alerts for these notices';
  box.appendChild(sum);

  var form = document.createElement('form');
  form.noValidate = true;

  var choose = document.createElement('fieldset');
  choose.className = 'alerts-channel';
  var legend = document.createElement('legend');
  legend.textContent = 'Send alerts by';
  choose.appendChild(legend);
  var channels = [['telegram', 'Telegram'], ['email', 'Email']];
  channels.forEach(function (c, i) {
    var label = document.createElement('label');
    var input = document.createElement('input');
    input.type = 'radio'; input.name = 'channel'; input.value = c[0]; input.checked = i === 0;
    label.appendChild(input);
    label.appendChild(document.createTextNode(' ' + c[1]));
    choose.appendChild(label);
  });

  var emailWrap = document.createElement('label');
  emailWrap.className = 'alerts-email';
  emailWrap.hidden = true;
  emailWrap.textContent = 'Email address ';
  var email = document.createElement('input');
  email.type = 'email'; email.autocomplete = 'email'; email.maxLength = 254; email.required = false;
  email.placeholder = 'you@example.com';
  emailWrap.appendChild(email);

  var scope = document.createElement('p');
  scope.className = 'alerts-scope';

  var submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'clear-filters';
  submit.textContent = 'Subscribe';

  var status = document.createElement('p');
  status.className = 'alerts-status';
  status.setAttribute('role', 'status');

  form.appendChild(choose);
  form.appendChild(emailWrap);
  form.appendChild(scope);
  form.appendChild(submit);
  form.appendChild(status);
  box.appendChild(form);
  if (h2) h2.insertAdjacentElement('afterend', box); else panel.prepend(box);

  function val(id) { var el = document.getElementById(id); return el ? el.value : ''; }
  function currentFilter() {
    var rc = val('noticeRc');
    var label = [];
    if (rc && rc !== 'both') label.push('Regional Centre ' + rc);
    else if (rc === 'both') label.push('Bhubaneswar and Rairangpur');
    var centre = val('noticeCentre');
    var prog = val('noticeProgramme');
    if (centre) label.push('study centre ' + centre);
    if (prog) label.push('programme ' + prog);
    scope.textContent = label.length ? 'Alerts for ' + label.join(', ') + '.' : 'Alerts for all notices.';
    return {
      rc: rc === 'both' ? '' : rc,
      centre: centre,
      programme: prog
    };
  }
  function selectedChannel() {
    var r = form.querySelector('input[name=channel]:checked');
    return r ? r.value : 'telegram';
  }
  form.addEventListener('change', function (e) {
    if (e.target.name === 'channel') emailWrap.hidden = selectedChannel() !== 'email';
  });
  // Keep the scope line in step with the filters above.
  ['noticeRc', 'noticeCentre', 'noticeProgramme'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('change', currentFilter);
  });
  box.addEventListener('toggle', currentFilter);
  currentFilter();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var channel = selectedChannel();
    var address = email.value.trim();
    if (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      status.textContent = 'Enter a valid email address.';
      return;
    }
    status.textContent = 'Sending…';
    submit.disabled = true;
    fetch(NOTIFY_URL + '/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: channel, address: address, filter: currentFilter() })
    }).then(function (r) { return r.json(); }).then(function (d) {
      status.textContent = '';
      if (!d || !d.ok) { status.textContent = (d && d.message) || 'Alerts could not be set up. Please try again.'; return; }
      status.textContent = d.message || 'Done.';
      if (d.link) {
        var a = document.createElement('a');
        a.href = d.link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Open the Telegram bot';
        status.appendChild(document.createTextNode(' '));
        status.appendChild(a);
      }
    }).catch(function () {
      status.textContent = 'Alerts are not available right now. Please try again later.';
    }).then(function () { submit.disabled = false; });
  });
})();
