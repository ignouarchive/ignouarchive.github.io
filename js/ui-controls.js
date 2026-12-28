/* Shared UI controls: colour palette and interface language. Choices are stored per viewer. */
(function(){
  // Apply the saved theme and language now, while the head is parsed, so the page never paints in the default light theme first.
  function normPal(p){return (!p||p==='system'||p==='dynamic')?'light':p;}
  var FIXED={light:'light',dark:'dark',ledger:'dark',amoled:'dark',latte:'light',mocha:'dark',tokyo:'dark',nord:'dark',gruvbox:'dark',rose:'dark',solar:'light',sakura:'light',ocean:'dark',lavender:'dark',sandstone:'light',forest:'dark',greenapple:'dark',midnight:'dark',strawberry:'dark',tako:'dark',teal:'dark',tidal:'dark',yinyang:'dark',yotsuba:'dark',mono:'dark'};
  try{
    var sp=localStorage.getItem('palette'), sl=localStorage.getItem('lang');
    var ul=new URLSearchParams(location.search).get('lang'); if(ul && /^(bn|en|gu|hi|kn|ml|mr|or|pa|ta|te|ur)$/.test(ul)) sl=ul;
    document.documentElement.setAttribute('data-palette', normPal(sp));
    document.documentElement.setAttribute('data-mode', FIXED[normPal(sp)]||'dark');
    if(sl){document.documentElement.lang=sl;document.documentElement.dir=(sl==='ur')?'rtl':'ltr';}
  }catch{ document.documentElement.setAttribute('data-palette','light'); document.documentElement.setAttribute('data-mode','light'); }
  var THEMES=[["light", "Classic light", "#163B32", "#FFFFFF", "#7A5414", "#9A6E22"], ["dark", "Classic dark", "#1E1E1E", "#EDEDED", "#8AB4F8", "#B5D0FA"], ["ledger", "Ledger green", "#111916", "#E9EFEA", "#DFB358", "#ACBDB5"],["amoled", "AMOLED black", "#07080A", "#F2F2F4", "#E2B75B", "#A5A8B0"], ["latte", "Catppuccin Latte", "#2E344D", "#EFF1F5", "#0840AF", "#094CD0"], ["mocha", "Catppuccin Mocha", "#1E1E2E", "#E1E7F8", "#DDBEFF", "#C2C9E2"], ["tokyo", "Tokyo Night", "#1A1B26", "#DBE1F9", "#A8C5FC", "#BCC3DF"], ["nord", "Nord", "#2E3440", "#FFFFFF", "#D6EEF4", "#E6EAEF"], ["gruvbox", "Gruvbox", "#282828", "#F2E8CE", "#FAC341", "#D3CAB8"], ["rose", "Ros\u00e9 Pine", "#191724", "#E0DEF4", "#EBBCBA", "#B2AFC9"], ["solar", "Solarized Light", "#073642", "#FDF6E3", "#5F4800", "#705400"], ["sakura", "Sakura", "#5C243C", "#FFF7F9", "#8A264F", "#9D2C5B"], ["ocean", "Ocean", "#0B1B29", "#E0F2FE", "#61D6CB", "#A4C9DC"], ["lavender", "Lavender", "#171324", "#E3E5EF", "#D2C2FF", "#B9B6CD"], ["sandstone", "Sandstone", "#4F3824", "#F5EFE6", "#643E15", "#7C4D1A"], ["forest", "Forest", "#0F1E18", "#DCEEE6", "#8BCFAD", "#ABC8BC"], ["greenapple", "Green Apple", "#111A13", "#E3E5EF", "#A5E6B2", "#B3C2B6"], ["midnight", "Midnight Dusk", "#181216", "#E3E5EF", "#FFACC7", "#C1B2BA"], ["strawberry", "Strawberry Daiquiri", "#241718", "#E3E5EF", "#FFB5BD", "#CEBCBD"], ["tako", "Tako", "#1C1B24", "#E3E5EF", "#FFD18C", "#C4C2D2"], ["teal", "Teal & Turquoise", "#131C1C", "#E3E5EF", "#84F5E6", "#B3C6C6"], ["tidal", "Tidal Wave", "#0B1D33", "#E3E5EF", "#85D0F5", "#B7C9DD"], ["yinyang", "Yin & Yang", "#141414", "#F2F2F2", "#F5F5F5", "#B8B8B8"], ["yotsuba", "Yotsuba", "#1E1714", "#F2ECE9", "#FFC0A6", "#C8B8B1"], ["mono", "Monochrome", "#0A0A0A", "#F5F5F5", "#FFFFFF", "#B0B0B0"]];
  var LANGS=[['bn','বাংলা'],['en','English'],['gu','ગુજરાતી'],['hi','हिन्दी'],['kn','ಕನ್ನಡ'],['ml','മലയാളം'],['mr','मराठी'],['or','ଓଡ଼ିଆ'],['pa','ਪੰਜਾਬੀ'],['ta','தமிழ்'],['te','తెలుగు'],['ur','اردو']];
  var T={en: {
      "menuInfo": "Information",
      "menuFaqs": "FAQs",
      "myProfile": "My profile",
      "back": "Back",
      "selectStudyCentre": "Select study centre",
      "codeLabel": "Code",
      "inactive": "Inactive",
      "programmesLabel": "Programmes",
      "noPhoneEmail": "No phone or email listed for this centre.",
      "noContactYet": "No contact details listed on this site yet. See IGNOU’s Regional Centres page for this centre.",
      "noCentreMatch": "No centre matches that city.",
      "noResultsLabel": "No results",
      "matchesLabel": "Matches",
      "studyListed": "Study centres listed for this Regional Centre",
      "narrowStudy": "More study centres match. Type more of the name to narrow it.",
      "linkCopied": "Link copied.",
      "linkCopyFail": "Could not copy. Copy the address from the address bar.",
      "showAllNotices": "Show all notices",
      "allStudyCentres": "All study centres",
      "rcBoth": "Bhubaneswar and Rairangpur",
      "curOrEarlier": "Current or earlier years",
      "yrCurrent": "Current",
      "yrEarlier": "Earlier years",
      "assignAria": "Search by course code, programme or session",
      "filterProg": "Filter by programme",
      "filterSess": "Filter by session",
      "filterMed": "Filter by medium",
      "noNotices": "No notices for these choices.",
      "joinLabel": "Join",
      "joinOwnCentre": "Students are requested to join on the link of their study centre only.",
      "shareTitle": "Share this page",
      "shareItem": "Copy link to this item",
      "blocksUnits": "Blocks and units",
      "settingsLabel": "Settings",
      "moreLabel": "More options",
      "navMain": "Main",
      "cityAria": "Find a regional centre by city",
      "cityPh": "City, e.g. Pune",
      "pqAria": "Search question papers by course code",
      "pqPh": "Course code, like MEG-01",
      "jumpAria": "Courses on this page",
      "pyqH": "Question papers",
      "selState": "Select state",
      "helpdesk": "All India helpdesk numbers",
      "pyqErr": "Question papers could not be loaded. Try again later.",
      "pyqNote": function(n){return "Papers from IGNOU’s session lists: "+n+" in all.";},
      "skip": "Skip to links",
      "navLinks": "Find",
      "navPyq": "Papers",
      "navBooks": "Books",
      "coursesH": "Course books",
      "showAll": "Show all",
      "ignouContacts": "IGNOU contacts",
      "contactArchive": "Contact the archive",
      "rcRow": "Regional Centres, study centres and help desks",
      "rcRowSub": "Phone numbers, emails and websites",
      "paperWord": "paper",
      "papersWord": "papers",
      "navAssign": "Assignments",
      "themeSystem": "System",
      "themeLight": "Light",
      "themeDark": "Dark",
      "themeDone": "Done",
      "theme": "Theme",
      "language": "Language",
      "searchLabel": "Search course codes and titles",
      "searchPh": "Course code, like BEGC-131",
      "quickLinks": "Quick links",
      "contactsH": "Regional Centre contacts",
      "catStudent": "Student services",
      "catAdmission": "Admission",
      "catAssign": "Assignments",
      "catBooks": "Books and reading",
      "catStatus": "Status",
      "catExams": "Exams and results",
      "catFaq": "FAQs",
      "coursesFound": function(n){return n+(n===1?' item':' items')+' found';},
      "noCourse": "No course matches.",
      "empty": "Nothing matches. Try a shorter word or a course code.",
      "assignPh": "Course, programme or session",
      "moreEgk": function(n,shown){return n+' more on eGyanKosh'+(n>shown?' (first '+shown+' shown)':'');},
      "allProgs": "All programmes",
      "allSess": "All sessions",
      "chipMoreSess": "More sessions",
      "allMeds": "All mediums",
      "byProg": "By programme",
      "bySess": "By session",
      "progsH": "Programme pages",
      "fine": "Unofficial. Not run by or affiliated with IGNOU.",
      "nothing": "Nothing matches. Try a shorter code, such as MCS-202, or clear the filters.",
      "notStated": "Session not stated",
      "showing": function(n){return ' · showing the first '+n+'. Narrow the search to see the rest.';},
      "assignmentsN": function(n){return n+(n===1?' assignment':' assignments');},
      "coursesN": function(n){return n+(n===1?' course':' courses');},
      "sessionsN": function(n){return n+' sessions';},
      "pagesN": function(n){return n+(n===1?' page':' pages');},
      "noPages": "No programme pages.",
      "noPagesMatch": "No programme pages match.",
      "levels": ["Bachelor's Programmes","Master's Programmes","PG Diploma Programmes","PG Certificate Programmes","Diploma Programmes","Certificate Programmes"],
      "signIn": "Sign in",
      "signOut": "Sign out",
      "deleteData": "Delete my data",
      "deleteAsk": "This permanently deletes your saved student details from our server and signs you out on this device. It cannot be undone.",
      "deleteYes": "Delete",
      "deleteErr": "Could not delete your data. Please try again.",
      "saveCourse": "Save course",
      "unsaveCourse": "Remove from saved",
      "savedOnly": "Saved only",
      "recent": "Recently viewed",
      "loadingDetails": "Loading details…",
      "noDetails": "No student details saved yet.",
      "addEnroll": "Add enrollment no.",
      "editDetails": "Edit details",
      "save": "Save",
      "cancel": "Cancel",
      "saving": "Saving…",
      "saveErr": "Could not save. Check your connection and try again.",
      "loadErr": "Details could not be loaded. Try again later.",
      "fEnroll": "Enrollment no.",
      "fName": "Name",
      "fProg": "Programme",
      "fCourses": "Course codes",
      "fSession": "Session",
      "fRc": "Regional Centre",
      "fStudy": "Study Centre",
      "chooseProg": "Choose a programme",
      "progLoading": "Loading programmes…",
      "progErr": "Programme list could not be loaded",
      "chooseFirst": "Choose a programme to see its courses.",
      "account": "Account",
      "errState": "The sign-in link expired. Please try again.",
      "feedbackTitle": "Send feedback",
      "feedbackAria": "Send feedback",
      "fbHead": "Send feedback",
      "fbMsg": "Your feedback",
      "fbMail": "Your email (optional, for a reply)",
      "fbSend": "Send",
      "fbCancel": "Cancel",
    "fbSelectType": "Select type of feedback",
    "fbNeedType": "Select a type of feedback before sending.",
    "kbFocusSearch": "Focus the search box on this tab",
    "kbClearSearch": "Clear the search box you are typing in",
    "kbGoLinks": "Go to Quick links",
    "kbGoBooks": "Go to Course books",
    "kbGoAssign": "Go to Assignments",
    "kbGoPapers": "Go to Question papers",
    "kbGoNotices": "Go to Notices",
    "kbGoContacts": "Go to Contacts",
    "kbToggleHelp": "Show or hide this list",
    "shortcutsTitle": "Keyboard shortcuts",
    "shortcutsClose": "Close",
    "showAllCentres": "Show all regional centres in this state",
    "showAllHelpdesk": "Show all helpdesk numbers",
      "fbType": "Type",
      "fbTypeBug": "Report a bug or error",
      "fbTypeSuggestion": "Suggestion",
      "fbTypeQuery": "Query",
      "fbTypeOther": "Others",
      "fbSending": "Sending…",
      "fbDone": "Thank you. Your feedback has been sent.",
      "fbFail": "Feedback could not be sent. Please try again.",
      "fbOff": "Feedback is not set up on this site yet.",
      "fbNeedMsg": "Write your feedback first.",
      "websiteLabel": "Website",
      "statusLabel": "Status",

      "dueJuneLabel": "Due for June Term-End",
      "dueDecLabel": "Due for Dec Term-End",
      "updatedLabel": "Updated",
      "secNotices": "Notices",



      "findCentreCity": "Find a centre by city",
      "fineprint": "An unofficial student guide, not run by IGNOU.",
      "privacyLink": "Privacy",
      "menuTitle": "Menu", "menuOpen": "Open menu", "menuClose": "Close menu", "menuPages": "Pages", "menuTools": "Tools", "menuCommunities": "Communities", "menuCommunity": "Community", "menuStudyGroups": "Study Groups", "menuContact": "Contact us", "menuLegal": "Legal", "menuPrivacyPolicy": "Privacy Policy", "menuTelegram": "Telegram", "menuEmail": "Email the archive", "menuTelegramChannel": "Telegram channel", "menuWhatsappChannel": "WhatsApp channel", "menuWhatsappGroup": "WhatsApp group (All India)", "menuWhatsappOdisha": "WhatsApp Odisha community", "menuTgArchive": "IGNOU Archive channel", "menuTgStudents": "IGNOU Archive Students Group", "menuWaArchive": "IGNOU Archive channel", "menuWaAllIndia": "IGNOU Archive group (All India students)", "menuWaOdisha": "IGNOU Odisha community", "menuWhatsapp": "WhatsApp",
      "fineProgramme": "IGNOU Archive is an unofficial student guide. Check the official IGNOU website for the authoritative list.",
      "catPrevPapers": "Previous year papers",
      "periodBefore": "Before 2024",
      "periodAfter": "After 2024",
      "clearFilters": "Clear filters",
      "signOutAsk": "Sign out of IGNOU Archive on this device?",
      "deleteType": "Type DELETEMYDATA to confirm",
      "deleteWrong": "Type DELETEMYDATA exactly as shown.",
      "savedHeading": "Saved courses",
      "savedRemove": "Remove"
    }};
  var store={get:function(k){try{return localStorage.getItem(k)}catch{return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch{/* storage unavailable */}}};
  function lang(){return document.documentElement.lang||'en';}
  function t(key){var L=T[lang()]||T.en; var v=(L[key]!==undefined?L[key]:T.en[key]); return v;}
  // Each language other than English is a separate file (js/i18n/<code>.js), loaded the first time it is chosen.
  var LOADED={en:true}, LOADING={}, QL={}, QN={};
  function isLang(l){ return LANGS.some(function(x){ return x[0]===l; }); }
  // Script files for each language, written out as fixed paths: the script URL never includes the requested code.
  var LANG_SRC={bn:'js/i18n/bn.js',gu:'js/i18n/gu.js',hi:'js/i18n/hi.js',kn:'js/i18n/kn.js',ml:'js/i18n/ml.js',mr:'js/i18n/mr.js',or:'js/i18n/or.js',pa:'js/i18n/pa.js',ta:'js/i18n/ta.js',te:'js/i18n/te.js',ur:'js/i18n/ur.js'};
  // The site root, found from this script's own URL: programme pages sit one folder down, so a plain relative path would miss.
  var SCRIPT_ROOT=(function(){ var me=document.currentScript||document.querySelector('script[src$="ui-controls.js"]'); return me&&me.src?new URL('../',me.src).href:''; })();
  function loadLang(l){
    if(LOADED[l]) return Promise.resolve(true);
    if(!isLang(l)) return Promise.resolve(false);
    if(!Object.prototype.hasOwnProperty.call(LANG_SRC,l)) return Promise.resolve(false);
    if(!LOADING[l]) LOADING[l]=new Promise(function(resolve){
      var s=document.createElement('script');
      s.src=SCRIPT_ROOT?new URL(LANG_SRC[l],SCRIPT_ROOT).href:LANG_SRC[l];
      s.onload=function(){
        var d=(window.UI_LANG_DATA||{})[l];
        if(d){ T[l]=d.ui; QL[l]=d.quick||{}; QN[l]=d.note||{}; LOADED[l]=true; resolve(true); }
        else resolve(false);
      };
      s.onerror=function(){ resolve(false); };
      document.head.appendChild(s);
    });
    return LOADING[l];
  }
  function applyLang(l){
    if(!LOADED[l]){
      loadLang(l).then(function(ok){ applyLang(ok?l:'en'); });
      return;
    }
    document.documentElement.lang=l;
    document.documentElement.dir=(l==='ur')?'rtl':'ltr';
    document.querySelectorAll('[data-i18n]').forEach(function(el){var v=t(el.dataset.i18n); if(typeof v==='string') el.textContent=v;});
    document.querySelectorAll('[data-i18n-ph]').forEach(function(el){el.placeholder=t(el.dataset.i18nPh);});
    document.querySelectorAll('[data-i18n-title]').forEach(function(el){var v=t(el.dataset.i18nTitle); if(typeof v==='string') el.title=v;});
    document.querySelectorAll('[data-i18n-aria]').forEach(function(el){var v=t(el.dataset.i18nAria); if(typeof v==='string') el.setAttribute('aria-label',v);});
    applyQuick(l);
    refreshThemeNames();
    var s=document.getElementById('lang'); if(s) s.value=l;
    document.dispatchEvent(new CustomEvent('uilang',{detail:l}));
  }
  function applyQuick(l){
    document.querySelectorAll('.cat a').forEach(function(a){
      if(a.dataset.i18n) return; // translated by its own key above
      var tn=a.firstChild, sm=a.parentElement.querySelector(':scope > small');
      if(!a.dataset.en){
        a.dataset.en=(tn&&tn.nodeType===3?tn.textContent:'').trim();
        a.dataset.enNote=sm?sm.textContent:'';
      }
      var en=a.dataset.en;
      var tr=(QL[l]&&QL[l][en])||en;
      if(tn&&tn.nodeType===3) tn.textContent=tr+' ';
      if(sm){ var nt=a.dataset.enNote; sm.textContent=(QN[l]&&QN[l][nt])||nt; }
    });
  }
  function themeName(th){ return th[1]; }
  function refreshThemeNames(){
    document.querySelectorAll('#themeGrid .tcard').forEach(function(b){
      var th=THEMES.filter(function(x){return x[0]===b.dataset.palette;})[0]; if(!th) return;
      b.title=themeName(th); var nm=b.querySelector('.tname'); if(nm) nm.textContent=themeName(th);
    });
    var cur=document.documentElement.getAttribute('data-palette'); if(cur) updateThemeBtn(cur);
  }
  function updateThemeBtn(p){
    var b=document.getElementById('themeBtn'); if(!b) return;
    var th=THEMES.filter(function(x){ return x[0]===p; })[0];
    var name=th?themeName(th):p;
    b.textContent=name;
    b.setAttribute('aria-label', (t('theme')||'Theme')+': '+name);
  }
  function applyPalette(p){
    document.documentElement.setAttribute('data-palette',p);
    updateThemeBtn(p);
    document.documentElement.setAttribute('data-mode', FIXED[p]||'dark');
    document.querySelectorAll('#themeGrid .tcard').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.palette===p)); });
  }
  function applyMode(m){
    if(m!=='light'&&m!=='dark') m='system';
    document.querySelectorAll('#themeGrid .tcard').forEach(function(b){ b.hidden = (m!=='system' && FIXED[b.dataset.palette]!==m); });
    document.querySelectorAll('[data-mode-set]').forEach(function(b){ b.setAttribute('aria-pressed', String(b.dataset.modeSet===m)); });
    // Light or Dark switches the page to a palette of that mode when the current one is of the other kind, so the page and the picker agree.
    if(m!=='system'){
      var cur=document.documentElement.getAttribute('data-palette');
      if(FIXED[cur]!==m){ var pick=THEMES.find(function(th){ return FIXED[th[0]]===m; }); if(pick){ applyPalette(pick[0]); store.set('palette',pick[0]); } }
    }
    store.set('mode',m);
  }
  function buildThemes(){
    var grid=document.getElementById('themeGrid'); if(!grid) return;
    THEMES.forEach(function(th){
      var b=document.createElement('button'); b.type='button'; b.className='tcard'; b.dataset.palette=th[0];
      b.title=themeName(th);
      var sw=document.createElement('span'); sw.className='tsw';
      sw.style.setProperty('--sw-dk',th[2]); sw.style.setProperty('--sw-lt',th[3]);
      sw.style.setProperty('--sw-acc',th[4]); sw.style.setProperty('--sw-acc2',th[5]);
      var nm=document.createElement('span'); nm.className='tname'; nm.textContent=themeName(th);
      b.append(sw,nm);
      b.addEventListener('click',function(){
        applyPalette(th[0]); store.set('palette',th[0]);
      });
      grid.appendChild(b);
    });
  }
  function fill(sel,list){ if(!sel) return; list.forEach(function(x){var o=document.createElement('option');o.value=x[0];o.textContent=x[1];sel.appendChild(o);}); }
  // A share link carries the language as ?lang=<code>; English is the default, so it adds nothing.
  function withLang(url){ var l=lang(); var u=new URL(url, location.href); if(isLang(l) && l!=='en') u.searchParams.set('lang', l); else u.searchParams.delete('lang'); return u.toString(); }
  window.UI={t:t,lang:lang,withLang:withLang};
  // The quick links arrive after load (js/partials.js); translate them once they are in place.
  document.addEventListener('partials-ready',function(){ applyLang(lang()); });
  document.addEventListener('DOMContentLoaded',function(){
    var ls=document.getElementById('lang');
    fill(ls,LANGS); buildThemes();
    var pal=normPal(store.get('palette')); applyPalette(pal); store.set('palette',pal);
    applyMode(store.get('mode')||'system',false);
    var tb=document.getElementById('themeBtn'), sheet=document.getElementById('themeSheet'), done=document.getElementById('themeDone');
    if(tb&&sheet&&sheet.showModal){
      tb.addEventListener('click',function(){ sheet.showModal(); var cur=document.querySelector('#themeGrid .tcard[aria-pressed="true"]'); if(cur) cur.focus(); });
      // Done closes the palette window and the settings panel it was opened from; focus returns to the settings summary.
      if(done) done.addEventListener('click',function(){
        sheet.close();
        var st=tb.closest('details.settings');
        if(st){ st.open=false; var sm=st.querySelector('summary'); if(sm) sm.focus(); } else tb.focus();
      });
      sheet.addEventListener('click',function(e){ if(e.target===sheet) sheet.close(); });
    }
    document.querySelectorAll('[data-mode-set]').forEach(function(b){ b.addEventListener('click',function(){ applyMode(b.dataset.modeSet,true); }); });
    // A ?lang= link opens in that language for this visit; it does not replace the viewer's saved choice.
    var fromLink=new URLSearchParams(location.search).get('lang');
    var saved=isLang(fromLink)?fromLink:store.get('lang');
    var nav=(navigator.language||'en').slice(0,2);
    applyLang(saved||(isLang(nav)?nav:'en'));
    if(ls) ls.addEventListener('change',function(){applyLang(ls.value); store.set('lang',ls.value);});
    // Keep every open page of this site on the same theme and language.
    window.addEventListener('storage',function(e){
      if(e.key==='palette' && e.newValue) applyPalette(normPal(e.newValue));
      if(e.key==='mode' && e.newValue) applyMode(e.newValue,false);
      if(e.key==='lang' && e.newValue) applyLang(e.newValue);
    });
  });
})();

