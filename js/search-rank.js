// Shared search helpers, used by course books, Search all and the centre finder.
// Matching: every typed word must appear in the text, as typed or with punctuation removed (MCS202 finds MCS-202).
// Ordering: the earlier the typed text first appears in an item, the higher it ranks (search "b": B… before …B).
(function(){
  function norm(s){ return String(s || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ''); }
  function words(raw){ return String(raw || '').toLowerCase().split(/\s+/).filter(Boolean); }

  // A typed word matches only as a whole word of the text: exact, with punctuation ignored (MCS202 finds MCS-202).
  // Adjacent words may join to make it (mcs + 202). No partial or inside-the-word matches ("MA" does not find "MAH").
  function wordHit(text, w){
    var nw = norm(w);
    if (!nw) return true;
    var codeLike = /\p{L}/u.test(nw) && /\p{N}/u.test(nw);
    var digitsOnly = /^\p{N}+$/u.test(nw) && nw.length >= 3;
    var toks = String(text || '').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
    for (var i = 0; i < toks.length; i++){
      // A typed number finds a study centre code with a letter suffix: 2197 finds 2197P (but not 21970 or 2197X2).
      if (digitsOnly && /^\d+\p{L}$/u.test(toks[i]) && toks[i].indexOf(nw) === 0) return true;
      var joined = '';
      for (var j = i; j < toks.length && j < i + 3; j++){
        joined += toks[j];
        if (joined === nw) return true;
        // A typed code (letters then digits, such as mcs2) may stop partway through a code: mcs2 finds mcs202.
        if (codeLike && joined.indexOf(nw) === 0) return true;
        if (!codeLike && joined.length > nw.length) break;
      }
    }
    return false;
  }

  function matches(text, raw){
    var ws = words(raw);
    if (!ws.length) return true;
    return ws.every(function(w){ return wordHit(text, w); });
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

  // Searchable form of a programme name: its initials plus the subject, so "Master of Arts (English)" also finds "MA English".
  function progText(name){
    if (!name) return '';
    var base = String(name).replace(/\([^)]*\)/g, ' ').trim();
    var ab = base.split(/\s+/).filter(function(w){ return w && !/^(of|in|and|the|with)$/i.test(w); })
      .map(function(w){ return w.charAt(0); }).join('').toUpperCase();
    var sub = (String(name).match(/\(([^)]*)\)/) || [])[1] || '';
    return ab + ' ' + sub + ' ' + name;
  }

  // Every typed word must match inside one unit (a course line, or one programme's name). Words cannot be split across units,
  // so "MA History" does not match a course titled "History" under a Master of Arts programme.
  function unitMatch(units, raw){
    var ws = words(raw);
    if (!ws.length) return true;
    return (units || []).some(function(u){ return ws.every(function(w){ return wordHit(u, w); }); });
  }

  // Mixed match: every typed word matches somewhere in the text (a course title and a programme name together).
  function mixedMatch(text, raw){ return matches(text, raw); }

  window.SearchRank = { norm: norm, words: words, wordHit: wordHit, unitMatch: unitMatch, mixedMatch: mixedMatch, progText: progText, matches: matches, pos: pos, byPosition: byPosition };
})();
