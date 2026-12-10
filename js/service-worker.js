if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(function(){ /* offline support is optional */ });
}
