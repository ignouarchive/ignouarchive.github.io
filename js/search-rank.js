// Shared search helpers, used by course books, Search all and the centre finder.
// Matching: every typed word must appear in the text, as typed or with punctuation removed (MCS202 finds MCS-202).
// Ordering: the earlier the typed text first appears in an item, the higher it ranks (search "b": B… before …B).
(function(){
  function norm(s){ return String(s || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ''); }
  function words(raw){ return String(raw || '').toLowerCase().split(/\s+/).filter(Boolean); }

  function matches(text, raw){
    var ws = words(raw);
    if (!ws.length) return true;
    var t = String(text || '').toLowerCase(), tn = norm(text);
    return ws.every(function(w){ return t.indexOf(w) !== -1 || tn.indexOf(norm(w)) !== -1; });
  }

  // Position of the earliest typed word in the text; Infinity when no word appears.
  function pos(text, raw){
    var ws = words(raw);
    var t = String(text || '').toLowerCase(), tn = norm(text), best = Infinity;
    ws.forEach(function(w){
      var i = t.indexOf(w);
      if (i === -1) i = tn.indexOf(norm(w));
      if (i !== -1 && i < best) best = i;
    });
    return best;
  }

  // Stable sort by position (earliest first); the original order breaks ties.
  function byPosition(list, textOf, raw){
    return list.map(function(x, i){ return { x: x, p: pos(textOf(x), raw), i: i }; })
      .sort(function(a, b){ return (a.p - b.p) || (a.i - b.i); })
      .map(function(o){ return o.x; });
  }

  window.SearchRank = { norm: norm, words: words, matches: matches, pos: pos, byPosition: byPosition };
})();
