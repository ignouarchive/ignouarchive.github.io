// Shared search helpers, used by course books, Search all and the centre finder.
// Matching: every typed word must start a word of the text, as typed or with punctuation removed (MCS202 finds MCS-202; A finds words starting with A).
// Ordering: an item whose word starts with the typed text ranks first, earlier positions first (search "a": A… before …a…).
(function(){
  function norm(s){ return String(s || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ''); }
  function words(raw){ return String(raw || '').toLowerCase().split(/\s+/).filter(Boolean); }

  // A typed word matches a word of the text that starts with it, with punctuation ignored (MCS202 finds MCS-202, "A" finds every word that begins with A).
  // Adjacent words may join to make it (mcs + 202). Matching is from the start of a word, never inside one ("MA" finds "MAH", not "ENGLISH").
  function wordHit(text, w){
    var nw = norm(w);
    if (!nw) return true;
    var digitsOnly = /^\p{N}+$/u.test(nw) && nw.length >= 3;
    var toks = String(text || '').toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
    // A single typed letter finds the words that begin with it (A finds Arts, Accounting; not Bachelor).
    if (nw.length === 1){ for (var k = 0; k < toks.length; k++){ if (toks[k].charAt(0) === nw) return true; } return false; }
    for (var i = 0; i < toks.length; i++){
      // A typed number finds a study centre code with a letter suffix: 2197 finds 2197P (but not 21970 or 2197X2).
      if (digitsOnly && /^\d+\p{L}$/u.test(toks[i]) && toks[i].indexOf(nw) === 0) return true;
      if (toks[i].indexOf(nw) === 0) return true;
      var joined = '';
      for (var j = i; j < toks.length && j < i + 3; j++){
        joined += toks[j];
        if (joined.indexOf(nw) === 0) return true;
      }
    }
    return false;
  }

  function matches(text, raw){
    var ws = words(raw);
    if (!ws.length) return true;
    return ws.every(function(w){ return wordHit(text, w); });
  }

  // Rank of one typed word in a text: a match at the start of the text or of a word ranks by its place (first letter A before anything else);
  // a match inside a word ranks after every word-start match. Infinity when the word is absent.
  function wordStartRank(t, w){
    var best = Infinity, from = 0, i;
    while ((i = t.indexOf(w, from)) !== -1){
      var before = i === 0 ? '' : t.charAt(i - 1);
      var atWordStart = i === 0 || !/[\p{L}\p{M}\p{N}]/u.test(before);
      var r = atWordStart ? i : 1000000 + i;
      if (r < best) best = r;
      from = i + 1;
    }
    return best;
  }

  // Position of the earliest typed word in the text, with word starts ranked first (so "a" puts A-items ahead of items with an "a" inside a word).
  // Infinity when no word appears.
  function pos(text, raw){
    var ws = words(raw);
    var t = String(text || '').toLowerCase(), tn = norm(text), best = Infinity;
    ws.forEach(function(w){
      var r = wordStartRank(t, w);
      var nw = norm(w);
      if (nw){
        var j = tn.indexOf(nw);
        if (j === 0) r = Math.min(r, 0);
        else if (j > 0) r = Math.min(r, 1000000 + j);
      }
      if (r < best) best = r;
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

  // Base course of a question paper code: the year prefix from the file name, the sub-paper number, the part (I)/(II)
  // and the Oriya medium suffix are removed, so "26 BLIE-227(I)-S-1" and "BLIE-227(II)-S-2" both become "BLIE-227".
  function paperBase(code){
    var c = String(code || '');
    var b = c.trim().replace(/^\d+\s+/, '').replace(/-S-\d+$/i, '').replace(/\((I|II)\)/i, '').replace(/[-_ ](I|II)$/i, '').replace(/[_\- ]?\(?ORIY?A\)?$/i, '');
    return b || c;
  }

  window.SearchRank = { norm: norm, words: words, wordHit: wordHit, unitMatch: unitMatch, mixedMatch: mixedMatch, progText: progText, matches: matches, pos: pos, byPosition: byPosition, paperBase: paperBase };
})();
