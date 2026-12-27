// Previous year question papers: data loaded when the tab opens.
(function(){
  var DATA=null, LOADING=null;
  var pq=document.getElementById('pq'), pres=document.getElementById('pres');
  var sharedAddress=new URLSearchParams(location.search);
  // Paper links per programme group, built on first open.
  var pyqLists=[];
  function fillPaper(d){
    var k=d.getAttribute('data-k'), ul=d.querySelector('ul');
    if(!ul || k==null || pyqLists[k]==null) return;
    ul.innerHTML=pyqLists[k]; pyqLists[k]=null;
  }
  pres.addEventListener('toggle', function(e){ var d=e.target; if(d && d.classList && d.classList.contains('pyq-course') && d.open) fillPaper(d); }, true);
  var TOTAL=0;
  // Level view: ?level=<slug>#pyq shows one level of the list. Its programme cards open their own pages (papers/).
  var LEVEL_SLUG=['bachelors','masters','pg-diploma','pg-certificate','diploma','certificate','other'];
  function levelFromUrl(){ var i=LEVEL_SLUG.indexOf(new URLSearchParams(location.search).get('level')); return i<0 ? null : i; }
  var levelView=levelFromUrl();
  function setLevel(i){
    try{ var u=new URL(location.href); if(i===null) u.searchParams.delete('level'); else u.searchParams.set('level', LEVEL_SLUG[i]); history.pushState(history.state,'',u); }catch(e){ /* address bar unavailable */ }
    levelView=i; if(DATA) renderPyq();
  }
  // The programme page path, as scripts/build-paper-programme-pages.js names it.
  function paperSlug(code){ return String(code).replace(/[^A-Za-z0-9-]+/g, '_'); }
  pres.addEventListener('click', function(e){
    var a=e.target.closest && e.target.closest('a.lvl-card[data-level], a[data-level-back]');
    if(!a) return;
    e.preventDefault();
    setLevel(a.hasAttribute('data-level-back') ? null : LEVEL_SLUG.indexOf(a.getAttribute('data-level')));
  });
  window.addEventListener('popstate', function(){ if(location.hash==='#pyq' && DATA){ levelView=levelFromUrl(); renderPyq(); } });
  function tx(k){ try { var v=window.UI && window.UI.t(k); return v; } catch(e){ return null; } }
  var pcount=document.getElementById('pcount'), pnote=document.getElementById('pnote');
  var pprog=document.getElementById('pprog'), psess=document.getElementById('psess');
  var pyqLast=null, pyqTerms=[];

  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function label(s){ return s.replace(/^([A-Za-z]+)(\d{4})$/, '$1 $2'); }
  function fail(){
    LOADING=null; // a failed load is retried the next time the tab opens
    pnote.textContent=tx('pyqErr')||'Question papers could not be loaded. Try again later.';
    return null;
  }
  // Keep the search and the programme and session filters in the address (?pq=&pprog=&psess=), so the Share button copies them.
  function saveState(){
    if(!DATA) return; // leave the address alone until the papers are in
    try{
      var u=new URL(location.href);
      var put=function(k,v){ if(v) u.searchParams.set(k,v); else u.searchParams.delete(k); };
      put('pq', pq.value.trim());
      put('pprog', pprog.value);
      put('psess', psess.value);
      history.replaceState(history.state,'',u);
    }catch(e){ /* address bar unavailable */ }
  }
  // A shared link (?pq=&pprog=&psess=#pyq) restores the search and the filters once the options exist.
  function restoreFilters(){
    var addr=sharedAddress;
    if(!addr || location.hash!=='#pyq') return;
    var sq=addr.get('pq'), sp=addr.get('pprog'), ss=addr.get('psess');
    if(sq && !pq.value) pq.value=sq;
    if(sp) pickOption(pprog, sp);
    if(ss) pickOption(psess, ss);
  }
  function pickOption(node, want){
    Array.prototype.some.call(node.options, function(o){
      if(o.value && o.value.toLowerCase()===String(want).toLowerCase()){ node.value=o.value; return true; }
      return false;
    });
  }
  // A shared paper link (?pq=<course>&paper=<session>#pyq) searches for the course and highlights that paper.
  function openSharedPaper(){
    var addr=sharedAddress; sharedAddress=null; // applies once, so a later visit keeps the reader's own search
    if(!addr || location.hash!=='#pyq') return;
    var sq=addr.get('pq'), sess=addr.get('paper'), full=addr.get('course')||sq;
    if(!sq) return;
    pq.value=sq; renderPyq();
    if(!sess) return;
    var hit=null;
    pres.querySelectorAll('details.pyq-course').forEach(function(d){
      if(hit || d.getAttribute('data-course')!==full) return;
      d.open=true; fillPaper(d);
      d.querySelectorAll('li[data-paper]').forEach(function(li){ if(!hit && li.getAttribute('data-paper')===sess) hit=li; });
    });
    if(hit){ hit.scrollIntoView({block:'center'}); if(window.ItemShare) ItemShare.flash(hit); }
  }
  function load(){
    if(!LOADING) LOADING=fetch('data/pyq.json')
      .then(function(r){ if(!r.ok) throw new Error('status '+r.status); return r.json(); })
      // Programme names and levels come from the course rows, so wait for them first.
      .then(function(d){ return Promise.resolve(window.loadCourseBooks ? window.loadCourseBooks() : null).then(function(){ return d; }); })
      .then(function(d){
        if(!d || !Array.isArray(d.rows) || !d.sessions) throw new Error('shape');
        DATA=d; TOTAL=0; for(var k in d.sessions) TOTAL+=d.sessions[k];
        // Sub-papers and Oriya variants list under their base course; each row keeps its own code (r[3]) for its link label.
        if(window.SearchRank && SearchRank.paperBase) d.rows.forEach(function(r){ r[3]=r[1]; r[1]=SearchRank.paperBase(r[1]); });
        setNote();
        fillFilters();
        restoreFilters();
        renderPyq();
        openSharedPaper();
        return d;
      })
      .catch(fail);
    return LOADING;
  }
  // Programme and session filters, as on the Assignments screen: programmes by name, sessions newest first.
  function fillFilters(){
    if(!DATA || pprog.options.length>1) return;
    var seen={}, progs=[];
    DATA.rows.forEach(function(r){ var k=progOf(r[1]); if(!seen[k]){ seen[k]=true; progs.push(k); } });
    progs.sort(function(a,b){ return groupTitle(a).localeCompare(groupTitle(b), 'en', {numeric:true}); });
    progs.forEach(function(k){
      var code=k.indexOf('C:')===0 ? '' : k;
      var name=groupTitle(k);
      var o=document.createElement('option'); o.value=k;
      var full=(typeof PROG_NAMES!=='undefined' && code && PROG_NAMES[code]) || '';
      o.textContent = full ? full+' ('+code+')' : name;
      pprog.appendChild(o);
    });
    Object.keys(DATA.sessions).forEach(function(k){
      var o=document.createElement('option'); o.value=k; o.textContent=label(k); psess.appendChild(o);
    });
  }
  pprog.addEventListener('change', function(){ renderPyq(); });
  psess.addEventListener('change', function(){ renderPyq(); });
  document.getElementById('pclear').addEventListener('click', function(){ pq.value=''; pprog.value=''; psess.value=''; [pprog, psess].forEach(function(x){ x.dispatchEvent(new Event('change')); }); load().then(function(d){ if(d) renderPyq(); }); });
  function setNote(){
    if(!DATA) return; // keep the error text until the data is in
    var f=tx('pyqNote');
    pnote.textContent = typeof f==='function' ? f(TOTAL.toLocaleString('en-IN')) : 'Papers from IGNOU’s session lists: '+TOTAL.toLocaleString('en-IN')+' in all.';
  }
  document.addEventListener('uilang', function(){ setNote(); if(DATA) renderPyq(); });
  // Programme of a course, from the Course books list (data-progs): by exact code, then by code with
  // leading zeros dropped, then by the letter prefix when only one programme uses that prefix.
  var CODE_PROG=null;
  function codeProg(){
    if(CODE_PROG) return CODE_PROG;
    var exact={}, canon={}, pref={};
    document.querySelectorAll('#res li[data-progs]').forEach(function(li){
      var b=li.querySelector('b'); if(!b) return;
      var code=b.textContent.trim().toUpperCase();
      var pg=(li.getAttribute('data-progs')||'').split(' ')[0];
      if(!code||!pg) return;
      if(!exact[code]) exact[code]=pg;
      var m=code.match(/^([A-Z]+)-?0*(\d+)/);
      if(m && !canon[m[1]+'-'+m[2]]) canon[m[1]+'-'+m[2]]=pg;
      var pr=(code.match(/^[A-Z]+/)||[''])[0];
      if(pr){ (pref[pr]=pref[pr]||{})[pg]=1; }
    });
    var prefOne={};
    Object.keys(pref).forEach(function(pr){ var ks=Object.keys(pref[pr]); if(ks.length===1) prefOne[pr]=ks[0]; });
    var map={exact:exact, canon:canon, pref:prefOne};
    // Cache only once the course list partial is in place; an earlier call would see no courses.
    if(document.documentElement.getAttribute('data-partials')=='ready') CODE_PROG=map;
    return map;
  }
  var OWN_GROUP={CFN:1,CDM:1,CHR:1,DNHE:1,SSB:1,CBKG:1};
  function progOf(course){
    var u=String(course).toUpperCase().replace(/^\d+\s+/,'');
    var m=u.match(/^([A-Z]+)-?0*(\d+)/);
    var map=codeProg();
    var own=(u.match(/^[A-Z]+/)||[''])[0];
    // Papers of these codes stay in their own group, even where the programme guides list them under another programme.
    if(OWN_GROUP[own]) return 'C:'+own;
    var base=(u.match(/^[A-Z]+-?\d+/)||[''])[0];
    if(map.exact[base]) return map.exact[base];
    if(m && map.canon[m[1]+'-'+m[2]]) return map.canon[m[1]+'-'+m[2]];
    var pr=(u.match(/^[A-Z]+/)||[''])[0];
    if(pr && map.pref[pr]) return map.pref[pr];
    return 'C:'+pr;
  }
  // Heading for a group: a programme name, or for courses not in the Course books list, their course-code prefix.
  function groupKey(course){
    var k=progOf(course);
    return k.indexOf('C:')===0 ? k : progLabel(k);
  }
  // Names for course-code groups whose subject is confirmed in the programme guides.
  var CODE_LABEL={BBYCT:'Botany (BBYCT)', BCHCT:'Chemistry (BCHCT)', BCHS:'Chemistry skills (BCHS)', BECC:'Economics (BECC)', BECE:'Economics electives (BECE)', BECM:'Economics minor (BECM)', BLIE:'Library and Information Science (BLIE)', AEC:'Ability enhancement courses (AEC)'};
  function groupTitle(key){
    if(key.indexOf('C:')===0){ var pr=key.slice(2); if(EXTRA_NAMES[pr]) return EXTRA_NAMES[pr]+' ('+pr+')'; return CODE_LABEL[pr] || (typeof PROG_NAMES!=='undefined' && PROG_NAMES[pr] ? PROG_NAMES[pr]+' ('+pr+')' : pr) || 'Other papers'; }
    if(EXTRA_NAMES[key]) return EXTRA_NAMES[key]+' ('+key+')';
    return key;
  }
  function progLabel(pg){
    return (typeof PROG_NAMES!=='undefined' && PROG_NAMES[pg]) || EXTRA_NAMES[pg] || pg;
  }
  var LEVEL_EN=["Bachelor's Programmes","Master's Programmes","PG Diploma Programmes","PG Certificate Programmes","Diploma Programmes","Certificate Programmes"];
  var OTHER_EN="Other programmes";
  function levelNames(){
    var v=tx('levels');
    var out=(Array.isArray(v) && v.length===6) ? v.slice() : LEVEL_EN.slice();
    out.push(OTHER_EN);
    return out;
  }
  // Programmes whose published name is missing or does not state the level, where the level is known from IGNOU's own listing.
  var LEVEL_BY_CODE={BBA:0, BLIE:0,
    // Found on IGNOU's pages or in third-party listings (names below), moved out of Other programmes.
    BAL:5, CVG:5, BCOS:5, CBCS:0, MAJY:1, MDJ:1, MJY:1, MJM:1, MHA:1, MDE:1, MWG:1};
  // Names for the codes above, as found (certification courses from third-party listings).
  var EXTRA_NAMES={BAL:'Basics of Arabic (certification course)', CVG:'Certificate in Vedic Ganit', BCOS:'E-Commerce (certification course)',
    MAJY:'MA Jyotish', MDJ:'MA Development Journalism', MJY:'MA Jyotish', MJM:'MA Journalism and Mass Communication', MHA:'Master in Hospital Administration',
    MDE:'MA Distance Education', MWG:'MA Women and Gender Studies'};
  // The level is read from the programme's name, as published. Otherwise the known code list applies. Anything else goes under Other programmes.
  function levelByName(name){
    if(/PG Diploma|Post[- ]?Graduate Diploma|Postgraduate Diploma/i.test(name)) return 2;
    if(/PG Certificate|Post[- ]?Graduate Certificate|Postgraduate Certificate/i.test(name)) return 3;
    if(/^(Bachelor|B\.?(A|Sc|Com|B\.?A|Ed|Lib|Voc)\b)/i.test(name)) return 0;
    if(/^(Master|M\.?(A|Sc|Com|Ed|Lib|Phil|Tech|C\.?A|B\.?A)\b|MBA|MCA)/i.test(name)) return 1;
    if(/^Diploma|Diploma in/i.test(name)) return 4;
    if(/Certificate/i.test(name)) return 5;
    // Hindi names, as published: स्नातकोत्तर = postgraduate (master's), स्नातक = graduate (bachelor's), प्रमाण पत्र = certificate.
    if(/स्नातकोत्तर डिप्लोमा/.test(name)) return 2;
    if(/स्नातकोत्तर/.test(name)) return 1;
    if(/^स्नातक/.test(name)) return 0;
    if(/प्रमाण पत्र/.test(name)) return 5;
    return -1;
  }
  // Programmes whose level was found in a web search for "IGNOU <name>" (sources listed in the commit message). Used only where the published name does not state the level.
  var LEVEL_BY_TEXT={
    "CJL": 5,
    "MSCDFSM": 1,
    "MSCENV": 1,
    "MSCMACS": 1,
    "Nurse Manager (Qualification Pack)": 5,
    "PGDCJ-OLD": 2,
    "PGDWGS": 2,
    "अनुप्रयुक्त संस्कृत में स्नातक उपाधि": 0,
    "अनुप्रयुक्त हिंदी में स्नातक उपाधि": 0,
    "कला स्नातक (संस्कृत)": 0,
    "कला स्नातक (हिंदी)": 0,
    "BENGALI": 0,
    "Botany (BBYCT)": 0,
    "BPHE": 0,
    "CDM": 5,
    "CFN": 5,
    "CHR": 5,
    "CLT": 5,
    "DNHE": 4,
    "MAEE": 1,
    "MAJY": 1,
    "MCH": 2,
    "MDJ": 1
  };
  function levelOf(code){
    var base=String(code||'').replace(/^C:/,'');
    var name=(typeof PROG_NAMES!=='undefined' && PROG_NAMES[base]) || '';
    if(name){ var l=levelByName(name); if(l>=0) return l; }
    var root=base.split('-')[0];
    if(LEVEL_BY_CODE.hasOwnProperty(root)) return LEVEL_BY_CODE[root];
    // Otherwise the programme code's first letters decide: PG = PG Diploma, B = Bachelor's, M = Master's, D = Diploma, C = Certificate.
    if(/^PG/.test(root)) return 2;
    if(/^B/.test(root)) return 0;
    if(/^M/.test(root)) return 1;
    if(/^D/.test(root)) return 4;
    if(/^C/.test(root)) return 5;
    return 6;
  }
  // One course row: code, paper count, sessions; its paper links are filled on open.
  function courseRow(c){
    var order=Object.keys(DATA.sessions);
    var lst='';
    groups[c].sort(function(a,b){ return order.indexOf(a[0])-order.indexOf(b[0]); }).forEach(function(r){
      lst+='<li data-paper="'+esc(r[0])+'"><a href="https://www.ignou.ac.in'+esc(r[2])+'" target="_blank" rel="noopener"><b>'+esc(label(r[0]))+'</b><span>'+esc(r[3] && r[3]!==r[1] ? r[3] : 'PDF')+'</span></a></li>';
    });
    pyqLists.push(lst);
    var nPap=groups[c].length, sessTxt=groups[c].map(function(r){ return label(r[0]); }).filter(function(v,i,a){ return a.indexOf(v)===i; }).join(', ');
    var word=nPap===1 ? (tx('paperWord')||'paper') : (tx('papersWord')||'papers');
    return '<details class="pyq-course" data-course="'+esc(c)+'" data-k="'+(pyqLists.length-1)+'"><summary><b class="pc-code">'+esc(c)+'</b><span class="pc-main"><span class="pc-n">'+nPap+' '+esc(word)+'</span><small>'+esc(sessTxt)+'</small></span></summary><ul class="res"></ul></details>';
  }
  var groups={};
  function renderPyq(){
    pyqLists=[];
    if(!DATA) return;
    saveState();
    var w=pq.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    // rows are [session, course, path]; the PDF lives at ignou.ac.in + path
    // A search matches the course code or title, and also the programme's code or name (e.g. BCA, or Computer Applications).
    var HAY=renderPyq.hay || (renderPyq.hay={});
    var pp=pprog.value, ps=psess.value;
    var hits=DATA.rows.filter(function(r){
      if(pp && progOf(r[1])!==pp) return false;
      if(ps && r[0]!==ps) return false;
      if(!w.length) return true;
      var h=HAY[r[1]];
      if(h===undefined){
        var pg=progOf(r[1]);
        h=(r[1]+' '+(pg.indexOf('C:')===0 ? groupTitle(pg) : pg+' '+progLabel(pg))).toLowerCase();
        HAY[r[1]]=h;
      }
      return w.every(function(x){ return window.SearchRank ? SearchRank.wordHit(h, x) : h.indexOf(x)>-1; });
    });
    var shown=hits;
    pyqLast=hits; pyqTerms=w;
    pcount.textContent = hits.length+(hits.length===1?' paper':' papers');
    // Group by programme (as on the Course books tab); under each programme, one heading per course with a link per session.
    var order=Object.keys(DATA.sessions);
    var collate=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
    var names=[]; groups={};
    shown.forEach(function(r){
      if(!groups[r[1]]){ groups[r[1]]=[]; names.push(r[1]); }
      groups[r[1]].push(r);
    });
    var byProg={}, progs=[];
    var codeOf={};
    names.forEach(function(c){
      var key=groupKey(c);
      if(!byProg[key]){ byProg[key]=[]; progs.push(key); codeOf[key]=progOf(c); }
      byProg[key].push(c);
    });
    if(w.length){
      // A search groups matches by programme, programmes in alphabetical order, courses by code; no level headings.
      // Matching courses are listed flat, sorted by course code, as in the reference; no programme or level headings.
      if(pnote) pnote.hidden=true;
      pres.classList.add('is-search');
      var sh='';
      names.slice().sort(function(x,y){ return collate.compare(x.replace(/^\d+\s+/,''), y.replace(/^\d+\s+/,'')); }).forEach(function(c){ sh+=courseRow(c); });
      var cn=tx('coursesN');
      pcount.textContent = cn ? cn(names.length) : names.length+' courses';
      pres.innerHTML=sh;
      return;
    }
    if(pnote) pnote.hidden=false;
    pres.classList.remove('is-search');
    var phrase=pq.value.trim().toLowerCase().replace(/\s+/g,' ');
    var phraseProg={};
    hits.forEach(function(r){ if(phrase && (renderPyq.hay[r[1]]||'').indexOf(phrase)!==-1) phraseProg[groupKey(r[1])]=true; });
    progs.sort(function(a,b){
      var pa=phraseProg[a]?0:1, pb=phraseProg[b]?0:1;
      if(pa!==pb) return pa-pb;
      var ca=a.indexOf('C:')===0, cb=b.indexOf('C:')===0;
      if(ca!==cb) return ca?1:-1;
      return collate.compare(groupTitle(a), groupTitle(b));
    });
    // Six level headers, as on the Assignments screen; each holds its programmes, and each programme its courses.
    var LVL=levelNames();
    var buckets=[[],[],[],[],[],[],[]];
    progs.forEach(function(grp){
      var li=levelOf(codeOf[grp]);
      if(li===6 && LEVEL_BY_TEXT.hasOwnProperty(groupTitle(grp))) li=LEVEL_BY_TEXT[groupTitle(grp)];
      buckets[li].push(grp);
    });
    if(levelView===null){
      // No level chosen: one card per level, each opening its own page (papers/level-<slug>.html) in this tab, as Assignments does.
      var cards='';
      buckets.forEach(function(list, li){
        if(!list.length) return;
        var lp=0;
        list.forEach(function(grp){ byProg[grp].forEach(function(c){ lp+=groups[c].length; }); });
        cards+='<a class="lvl-card" href="papers/level-'+LEVEL_SLUG[li]+'.html"><span>'+esc(LVL[li])+'</span><small>'+list.length+' programmes, '+lp+' papers</small></a>';
      });
      pres.innerHTML=cards;
      return;
    }
    var html='<p class="pyq-back"><a href="?#pyq" data-level-back>← Back to Question papers</a></p>';
    buckets.forEach(function(list, li){
      if(!list.length || li!==levelView) return;
      var lvlPapers=0;
      list.forEach(function(grp){ byProg[grp].forEach(function(c){ lvlPapers+=groups[c].length; }); });
      html+='<details class="pyq-lvl" open><summary class="pyq-level">'+esc(LVL[li])+' <span class="pyq-n">('+list.length+' programmes, '+lvlPapers+' papers)</span></summary>';
      list.forEach(function(grp){
        var papers=0; byProg[grp].forEach(function(c){ papers+=groups[c].length; });
        // Programme card: its own page, opened in a new tab.
        html+='<a class="lvl-card" href="papers/'+paperSlug(codeOf[grp])+'.html" target="_blank" rel="noopener"><span>'+esc(groupTitle(grp))+'</span><small>'+papers+(papers===1?' paper':' papers')+'</small></a>';
      });
      html+='</details>';
    });
    pres.innerHTML=html;
    pres.querySelectorAll('details.pyq-course[open]').forEach(fillPaper);
  }
  // Keep the chosen tab visible in the sideways-scrolling tab bar.
  document.querySelectorAll('.tabs2 .tab').forEach(function(t){
    t.addEventListener('click', function(){ t.scrollIntoView({block:'nearest', inline:'nearest'}); });
  });
  (function(){
    var strip=document.querySelector('.top .tabs2');
    if(!strip) return;
    function updateFade(){
      var max=strip.scrollWidth-strip.clientWidth;
      strip.classList.toggle('fade-start', strip.scrollLeft>2);
      strip.classList.toggle('fade-end', max>2 && strip.scrollLeft<max-2);
      var hdr=document.querySelector('header.top');
      if(hdr){
        hdr.classList.toggle('more-tabs', max>2 && strip.scrollLeft<max-2);
        hdr.classList.toggle('more-tabs-start', strip.scrollLeft>2);
      }
    }
    strip.addEventListener('scroll', updateFade, {passive:true});
    window.addEventListener('resize', updateFade);
    updateFade();
  })();
  var tab=document.querySelector('.tab[data-tab="pyq"]');
  if(tab) tab.addEventListener('click', load);
  window.addEventListener('hashchange', function(){ if(location.hash==='#pyq') load(); });
  var pqTimer;
  pq.addEventListener('input', function(){ clearTimeout(pqTimer); pqTimer=setTimeout(function(){ load().then(function(d){ if(d) renderPyq(); }); }, 90); });
  window.partialsReady.then(function(){ if(location.hash==='#pyq') load(); });
})();
