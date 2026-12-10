// Loads the page parts kept in partials/ (quick links, Regional Centre contacts) into their slots.
// Pages that need those parts wait on window.partialsReady.
(function(){
  var slots = [].slice.call(document.querySelectorAll('[data-include]'));
  window.partialsReady = Promise.all(slots.map(function(el){
    return fetch(el.getAttribute('data-include'))
      .then(function(r){ if(!r.ok) throw new Error('partial ' + r.status); return r.text(); })
      .then(function(html){ el.innerHTML = html; });
  })).then(function(){
    document.documentElement.setAttribute('data-partials', 'ready');
    document.dispatchEvent(new CustomEvent('partials-ready'));
  }, function(){
    document.documentElement.setAttribute('data-partials', 'error');
  });
})();
