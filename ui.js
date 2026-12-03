/* Shared UI controls: colour palette and interface language. Choices are stored per viewer. */
(function(){
  // Apply the saved theme and language now, while the head is parsed, so the page never paints in the default light theme first.
  try{
    var sp=localStorage.getItem('palette'), sl=localStorage.getItem('lang');
    document.documentElement.setAttribute('data-palette', sp||'system');
    if(sl) document.documentElement.lang=sl;
  }catch{ document.documentElement.setAttribute('data-palette','system'); }
  var PALETTES=[['system','Follow system'],['light','Classic light'],['dark','Classic dark'],['amoled','AMOLED black'],['latte','Catppuccin Latte'],['mocha','Catppuccin Mocha'],['tokyo','Tokyo Night'],['nord','Nord'],['gruvbox','Gruvbox'],['rose','Rosé Pine'],['solar','Solarized Light'],['sakura','Sakura'],['ocean','Ocean'],['lavender','Lavender'],['sandstone','Sandstone'],['forest','Forest']];
  var LANGS=[['en','English'],['hi','हिन्दी'],['or','ଓଡ଼ିଆ']];
  var T={
    en:{skip:'Skip to links',navLinks:'Links',navBooks:'Course books',navContacts:'Contacts',navAssign:'Assignments',theme:'Theme',language:'Language',
        searchLabel:'Search links and course codes',searchPh:'Admission, assignment, MCS-202',quickLinks:'Quick links',contactsH:'Regional Centre contacts',
        catStudent:'Student services',catAdmission:'Admission',catAssign:'Assignments',catBooks:'Books and reading',catStatus:'Status',catExams:'Exams and results',catFaq:'FAQs',
        coursesFound:function(n){return n+(n===1?' item':' items')+' found';},noCourse:'No course matches. Use Search eGyanKosh to look it up there.',
        empty:'Nothing matches. Try a shorter word or a course code.',searchEg:'Search eGyanKosh',asPh:'Course code or title, e.g. MCS-202',moreEgk:function(n,shown){return n+' more on eGyanKosh'+(n>shown?' (first '+shown+' shown)':'');},allProgs:'All programmes',allSess:'All sessions',allMeds:'All mediums',byProg:'By programme',bySess:'By session',progsH:'Programme pages',fine:'Unofficial. Not run by or affiliated with IGNOU.',hintSearch:'Search a course code or title, or choose a programme or session.',nothing:'Nothing matches. Try a shorter code, such as MCS-202, or clear the filters.',notStated:'Session not stated',showing:function(n){return ' · showing the first '+n+'. Narrow the search to see the rest.';},assignmentsN:function(n){return n+(n===1?' assignment':' assignments');},coursesN:function(n){return n+(n===1?' course':' courses');},sessionsN:function(n){return n+' sessions';},pagesN:function(n){return n+(n===1?' page':' pages');},noPages:'No programme pages.',noPagesMatch:'No programme pages match.',levels:["Bachelor's Programmes","Master's Programmes",'PG Diploma Programmes','PG Certificate Programmes','Diploma Programmes','Certificate Programmes']},
    hi:{skip:'लिंक पर जाएँ',navLinks:'लिंक',navBooks:'पाठ्यपुस्तकें',navContacts:'संपर्क',navAssign:'असाइनमेंट',theme:'थीम',language:'भाषा',
        searchLabel:'लिंक और कोर्स कोड खोजें',searchPh:'प्रवेश, असाइनमेंट, MCS-202',quickLinks:'त्वरित लिंक',contactsH:'क्षेत्रीय केंद्र संपर्क',
        catStudent:'छात्र सेवाएँ',catAdmission:'प्रवेश',catAssign:'असाइनमेंट',catBooks:'किताबें और पढ़ाई',catStatus:'स्थिति',catExams:'परीक्षा और परिणाम',catFaq:'अक्सर पूछे जाने वाले प्रश्न',
        coursesFound:function(n){return n+' आइटम मिले';},noCourse:'कोई कोर्स नहीं मिला। eGyanKosh पर खोजें।',
        empty:'कोई मेल नहीं मिला। छोटा शब्द या कोर्स कोड आज़माएँ।',searchEg:'eGyanKosh पर खोजें',asPh:'कोर्स कोड या शीर्षक, जैसे MCS-202',moreEgk:function(n,shown){return 'eGyanKosh पर '+n+' और'+(n>shown?' (पहले '+shown+' दिखाए गए)':'');},allProgs:'सभी कार्यक्रम',allSess:'सभी सत्र',allMeds:'सभी माध्यम',byProg:'कार्यक्रम के अनुसार',bySess:'सत्र के अनुसार',progsH:'कार्यक्रम पृष्ठ',fine:'अनौपचारिक। IGNOU द्वारा संचालित या संबद्ध नहीं।',hintSearch:'कोर्स कोड या शीर्षक खोजें, या कार्यक्रम या सत्र चुनें।',nothing:'कोई मेल नहीं मिला। MCS-202 जैसा छोटा कोड आज़माएँ, या फ़िल्टर हटाएँ।',notStated:'सत्र उल्लेखित नहीं',showing:function(n){return ' · पहले '+n+' दिखाए गए। बाकी देखने के लिए खोज सीमित करें।';},assignmentsN:function(n){return n+' असाइनमेंट';},coursesN:function(n){return n+' कोर्स';},sessionsN:function(n){return n+' सत्र';},pagesN:function(n){return n+' पृष्ठ';},noPages:'कोई कार्यक्रम पृष्ठ नहीं।',noPagesMatch:'कोई कार्यक्रम पृष्ठ नहीं मिला।',levels:['स्नातक कार्यक्रम','स्नातकोत्तर कार्यक्रम','पीजी डिप्लोमा कार्यक्रम','पीजी सर्टिफिकेट कार्यक्रम','डिप्लोमा कार्यक्रम','सर्टिफिकेट कार्यक्रम']},
    or:{skip:'ଲିଙ୍କ୍‌କୁ ଯାଆନ୍ତୁ',navLinks:'ଲିଙ୍କ୍',navBooks:'କୋର୍ସ ବହି',navContacts:'ଯୋଗାଯୋଗ',navAssign:'ଆସାଇନମେଣ୍ଟ',theme:'ଥିମ୍',language:'ଭାଷା',
        searchLabel:'ଲିଙ୍କ୍ ଓ କୋର୍ସ କୋଡ୍ ଖୋଜନ୍ତୁ',searchPh:'ନାମଲେଖା, ଆସାଇନମେଣ୍ଟ, MCS-202',quickLinks:'ଦ୍ରୁତ ଲିଙ୍କ୍',contactsH:'ଆଞ୍ଚଳିକ କେନ୍ଦ୍ର ଯୋଗାଯୋଗ',
        catStudent:'ଛାତ୍ର ସେବା',catAdmission:'ନାମଲେଖା',catAssign:'ଆସାଇନମେଣ୍ଟ',catBooks:'ବହି ଓ ପଢ଼ା',catStatus:'ସ୍ଥିତି',catExams:'ପରୀକ୍ଷା ଓ ଫଳାଫଳ',catFaq:'ପ୍ରଶ୍ନୋତ୍ତର',
        coursesFound:function(n){return n+' ଟି ଆଇଟମ୍ ମିଳିଲା';},noCourse:'କୌଣସି କୋର୍ସ ମେଳ ଖାଉନାହିଁ। eGyanKosh ରେ ଖୋଜନ୍ତୁ।',
        empty:'କିଛି ମେଳ ଖାଉନାହିଁ। ଛୋଟ ଶବ୍ଦ ବା କୋର୍ସ କୋଡ୍ ଚେଷ୍ଟା କରନ୍ତୁ।',searchEg:'eGyanKosh ରେ ଖୋଜନ୍ତୁ',asPh:'କୋର୍ସ କୋଡ୍ ବା ଶିରୋନାମା, ଯେପରି MCS-202',moreEgk:function(n,shown){return 'eGyanKosh ରେ ଆହୁରି '+n+' ଟି'+(n>shown?' (ପ୍ରଥମ '+shown+' ଦେଖାଯାଉଛି)':'');},allProgs:'ସମସ୍ତ ପ୍ରୋଗ୍ରାମ',allSess:'ସମସ୍ତ ସେସନ୍',allMeds:'ସମସ୍ତ ମାଧ୍ୟମ',byProg:'ପ୍ରୋଗ୍ରାମ ଅନୁସାରେ',bySess:'ସେସନ୍ ଅନୁସାରେ',progsH:'ପ୍ରୋଗ୍ରାମ ପୃଷ୍ଠା',fine:'ଅନଧିକୃତ। IGNOU ଦ୍ୱାରା ପରିଚାଳିତ ବା ସଂଯୁକ୍ତ ନୁହେଁ।',hintSearch:'କୋର୍ସ କୋଡ୍ ବା ଶିରୋନାମା ଖୋଜନ୍ତୁ, କିମ୍ବା ପ୍ରୋଗ୍ରାମ ବା ସେସନ୍ ବାଛନ୍ତୁ।',nothing:'କିଛି ମେଳ ଖାଉନାହିଁ। MCS-202 ପରି ଛୋଟ କୋଡ୍ ଚେଷ୍ଟା କରନ୍ତୁ, କିମ୍ବା ଫିଲ୍ଟର୍ ସଫା କରନ୍ତୁ।',notStated:'ସେସନ୍ ଉଲ୍ଲେଖ ନାହିଁ',showing:function(n){return ' · ପ୍ରଥମ '+n+' ଦେଖାଯାଉଛି। ବାକିଗୁଡ଼ିକ ଦେଖିବାକୁ ଖୋଜ ସୀମିତ କରନ୍ତୁ।';},assignmentsN:function(n){return n+' ଟି ଆସାଇନମେଣ୍ଟ';},coursesN:function(n){return n+' ଟି କୋର୍ସ';},sessionsN:function(n){return n+' ଟି ସେସନ୍';},pagesN:function(n){return n+' ଟି ପୃଷ୍ଠା';},noPages:'କୌଣସି ପ୍ରୋଗ୍ରାମ ପୃଷ୍ଠା ନାହିଁ।',noPagesMatch:'କୌଣସି ପ୍ରୋଗ୍ରାମ ପୃଷ୍ଠା ମେଳ ଖାଉନାହିଁ।',levels:['ସ୍ନାତକ ପ୍ରୋଗ୍ରାମ','ସ୍ନାତକୋତ୍ତର ପ୍ରୋଗ୍ରାମ','ପିଜି ଡିପ୍ଲୋମା ପ୍ରୋଗ୍ରାମ','ପିଜି ସର୍ଟିଫିକେଟ୍ ପ୍ରୋଗ୍ରାମ','ଡିପ୍ଲୋମା ପ୍ରୋଗ୍ରାମ','ସର୍ଟିଫିକେଟ୍ ପ୍ରୋଗ୍ରାମ']}
  };
  var store={get:function(k){try{return localStorage.getItem(k)}catch{return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch{}}};
  function lang(){return document.documentElement.lang||'en';}
  function t(key){var L=T[lang()]||T.en; var v=(L[key]!==undefined?L[key]:T.en[key]); return v;}
  function applyLang(l){
    if(!T[l]) l='en';
    document.documentElement.lang=l;
    document.querySelectorAll('[data-i18n]').forEach(function(el){var v=t(el.dataset.i18n); if(typeof v==='string') el.textContent=v;});
    document.querySelectorAll('[data-i18n-ph]').forEach(function(el){el.placeholder=t(el.dataset.i18nPh);});
    applyQuick(l);
    var s=document.getElementById('lang'); if(s) s.value=l;
    document.dispatchEvent(new CustomEvent('uilang',{detail:l}));
  }
var QUICK={"Student services": {"hi": "छात्र सेवाएँ", "or": "ଛାତ୍ର ସେବା"}, "Updates and notices": {"hi": "अपडेट और सूचनाएँ", "or": "ଅପଡେଟ୍ ଓ ସୂଚନା"}, "Prospectus": {"hi": "प्रॉस्पेक्टस", "or": "ପ୍ରସ୍ପେକ୍ଟସ୍"}, "Open and distance learning (ODL)": {"hi": "मुक्त एवं दूरस्थ शिक्षा (ODL)", "or": "ମୁକ୍ତ ଓ ଦୂରତ୍ୱ ଶିକ୍ଷା (ODL)"}, "Online programmes (OL)": {"hi": "ऑनलाइन कार्यक्रम (OL)", "or": "ଅନଲାଇନ୍ ପ୍ରୋଗ୍ରାମ (OL)"}, "Fixed intake": {"hi": "निश्चित प्रवेश सत्र", "or": "ନିର୍ଦ୍ଧାରିତ ନାମଲେଖା"}, "Student portal after admission": {"hi": "प्रवेश के बाद छात्र पोर्टल", "or": "ନାମଲେଖା ପରେ ଛାତ୍ର ପୋର୍ଟାଲ"}, "Re-registration": {"hi": "पुनः पंजीकरण", "or": "ପୁନର୍ପଞ୍ଜୀକରଣ"}, "Programme-wise assignments": {"hi": "कार्यक्रम-वार असाइनमेंट", "or": "ପ୍ରୋଗ୍ରାମ ଅନୁସାରେ ଆସାଇନମେଣ୍ଟ"}, "Current assignments": {"hi": "वर्तमान असाइनमेंट", "or": "ବର୍ତ୍ତମାନର ଆସାଇନମେଣ୍ଟ"}, "eGyanKosh (official)": {"hi": "ई-ज्ञानकोश (आधिकारिक)", "or": "ଇ-ଜ୍ଞାନକୋଶ (ଅଧିକୃତ)"}, "Reader": {"hi": "रीडर", "or": "ରିଡର୍"}, "Android app": {"hi": "एंड्रॉइड ऐप", "or": "ଆଣ୍ଡ୍ରଏଡ୍ ଆପ୍"}, "Parcel status": {"hi": "पार्सल स्थिति", "or": "ପାର୍ସଲ ସ୍ଥିତି"}, "Assignment, project and practical marks": {"hi": "असाइनमेंट, प्रोजेक्ट और प्रैक्टिकल अंक", "or": "ଆସାଇନମେଣ୍ଟ, ପ୍ରୋଜେକ୍ଟ ଓ ପ୍ରାକ୍ଟିକାଲ ନମ୍ବର"}, "Results and grade card": {"hi": "परिणाम और ग्रेड कार्ड", "or": "ଫଳାଫଳ ଓ ଗ୍ରେଡ୍ କାର୍ଡ"}, "Previous question papers": {"hi": "पिछले प्रश्न पत्र", "or": "ପୂର୍ବ ପ୍ରଶ୍ନପତ୍ର"}, "Degree services": {"hi": "डिग्री सेवाएँ", "or": "ଡିଗ୍ରୀ ସେବା"}, "Learner FAQs": {"hi": "शिक्षार्थी अक्सर पूछे प्रश्न", "or": "ଶିକ୍ଷାର୍ଥୀ ପ୍ରଶ୍ନୋତ୍ତର"}, "Samarth FAQ": {"hi": "समर्थ FAQ", "or": "ସମର୍ଥ FAQ"}};
  var QNOTE={"ignou.ac.in · find your code with Ctrl+F": {"hi": "ignou.ac.in · अपना कोड खोजने के लिए Ctrl+F दबाएँ", "or": "ignou.ac.in · Ctrl+F ଦବାଇ ନିଜ କୋଡ୍ ଖୋଜନ୍ତୁ"}};
  function applyQuick(l){
    document.querySelectorAll('.cat a').forEach(function(a){
      var tn=a.firstChild, sm=a.querySelector('small');
      if(!a.dataset.en){
        a.dataset.en=(tn&&tn.nodeType===3?tn.textContent:'').trim();
        a.dataset.enNote=sm?sm.textContent:'';
      }
      var en=a.dataset.en;
      var tr=(QUICK[en]&&l!=='en')?QUICK[en][l==="hi"?"hi":"or"]:en;
      if(tn&&tn.nodeType===3) tn.textContent=tr+' ';
      if(sm){ var nt=a.dataset.enNote; sm.textContent=(QNOTE[nt]&&l!=='en')?QNOTE[nt][l==="hi"?"hi":"or"]:nt; }
    });
  }
  function applyPalette(p){ document.documentElement.setAttribute('data-palette',p); var s=document.getElementById('palette'); if(s) s.value=p; }
  function fill(sel,list){ if(!sel) return; list.forEach(function(x){var o=document.createElement('option');o.value=x[0];o.textContent=x[1];sel.appendChild(o);}); }
  window.UI={t:t,lang:lang};
  document.addEventListener('DOMContentLoaded',function(){
    var ps=document.getElementById('palette'), ls=document.getElementById('lang');
    fill(ps,PALETTES); fill(ls,LANGS);
    applyPalette(store.get('palette')||'system');
    var saved=store.get('lang');
    var nav=(navigator.language||'en').slice(0,2);
    applyLang(saved||(T[nav]?nav:'en'));
    if(ps) ps.addEventListener('change',function(){applyPalette(ps.value); store.set('palette',ps.value);});
    if(ls) ls.addEventListener('change',function(){applyLang(ls.value); store.set('lang',ls.value);});
    // Keep every open page of this site on the same theme and language.
    window.addEventListener('storage',function(e){
      if(e.key==='palette' && e.newValue) applyPalette(e.newValue);
      if(e.key==='lang' && e.newValue) applyLang(e.newValue);
    });
  });
})();
