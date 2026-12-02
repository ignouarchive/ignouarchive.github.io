/* Shared UI controls: colour palette and interface language. Choices are stored per viewer. */
(function(){
  var PALETTES=[['system','Follow system'],['light','Classic light'],['dark','Classic dark'],['amoled','AMOLED black'],['latte','Catppuccin Latte'],['mocha','Catppuccin Mocha'],['tokyo','Tokyo Night'],['nord','Nord'],['gruvbox','Gruvbox'],['rose','Rosé Pine'],['solar','Solarized Light'],['sakura','Sakura'],['ocean','Ocean'],['lavender','Lavender'],['sandstone','Sandstone'],['forest','Forest']];
  var LANGS=[['en','English'],['hi','हिन्दी'],['or','ଓଡ଼ିଆ']];
  var T={
    en:{skip:'Skip to links',navLinks:'Links',navBooks:'Course books',navContacts:'Contacts',navAssign:'Assignments',theme:'Theme',language:'Language',
        searchLabel:'Search links and course codes',searchPh:'Admission, assignment, MCS-202',quickLinks:'Quick links',contactsH:'Regional Centre contacts',
        catStudent:'Student services',catAdmission:'Admission',catAssign:'Assignments',catBooks:'Books and reading',catStatus:'Status',catExams:'Exams and results',catFaq:'FAQs',
        coursesFound:function(n){return n+(n===1?' course':' courses')+' found';},noCourse:'No course matches. Use Search eGyanKosh to look it up there.',
        empty:'Nothing matches. Try a shorter word or a course code.',searchEg:'Search eGyanKosh',asPh:'Course code or title, e.g. MCS-202'},
    hi:{skip:'लिंक पर जाएँ',navLinks:'लिंक',navBooks:'पाठ्यपुस्तकें',navContacts:'संपर्क',navAssign:'असाइनमेंट',theme:'थीम',language:'भाषा',
        searchLabel:'लिंक और कोर्स कोड खोजें',searchPh:'प्रवेश, असाइनमेंट, MCS-202',quickLinks:'त्वरित लिंक',contactsH:'क्षेत्रीय केंद्र संपर्क',
        catStudent:'छात्र सेवाएँ',catAdmission:'प्रवेश',catAssign:'असाइनमेंट',catBooks:'किताबें और पढ़ाई',catStatus:'स्थिति',catExams:'परीक्षा और परिणाम',catFaq:'अक्सर पूछे जाने वाले प्रश्न',
        coursesFound:function(n){return n+' कोर्स मिले';},noCourse:'कोई कोर्स नहीं मिला। eGyanKosh पर खोजें।',
        empty:'कोई मेल नहीं मिला। छोटा शब्द या कोर्स कोड आज़माएँ।',searchEg:'eGyanKosh पर खोजें',asPh:'कोर्स कोड या शीर्षक, जैसे MCS-202'},
    or:{skip:'ଲିଙ୍କ୍‌କୁ ଯାଆନ୍ତୁ',navLinks:'ଲିଙ୍କ୍',navBooks:'କୋର୍ସ ବହି',navContacts:'ଯୋଗାଯୋଗ',navAssign:'ଆସାଇନମେଣ୍ଟ',theme:'ଥିମ୍',language:'ଭାଷା',
        searchLabel:'ଲିଙ୍କ୍ ଓ କୋର୍ସ କୋଡ୍ ଖୋଜନ୍ତୁ',searchPh:'ନାମଲେଖା, ଆସାଇନମେଣ୍ଟ, MCS-202',quickLinks:'ଦ୍ରୁତ ଲିଙ୍କ୍',contactsH:'ଆଞ୍ଚଳିକ କେନ୍ଦ୍ର ଯୋଗାଯୋଗ',
        catStudent:'ଛାତ୍ର ସେବା',catAdmission:'ନାମଲେଖା',catAssign:'ଆସାଇନମେଣ୍ଟ',catBooks:'ବହି ଓ ପଢ଼ା',catStatus:'ସ୍ଥିତି',catExams:'ପରୀକ୍ଷା ଓ ଫଳାଫଳ',catFaq:'ପ୍ରଶ୍ନୋତ୍ତର',
        coursesFound:function(n){return n+' ଟି କୋର୍ସ ମିଳିଲା';},noCourse:'କୌଣସି କୋର୍ସ ମେଳ ଖାଉନାହିଁ। eGyanKosh ରେ ଖୋଜନ୍ତୁ।',
        empty:'କିଛି ମେଳ ଖାଉନାହିଁ। ଛୋଟ ଶବ୍ଦ ବା କୋର୍ସ କୋଡ୍ ଚେଷ୍ଟା କରନ୍ତୁ।',searchEg:'eGyanKosh ରେ ଖୋଜନ୍ତୁ',asPh:'କୋର୍ସ କୋଡ୍ ବା ଶିରୋନାମା, ଯେପରି MCS-202'}
  };
  var store={get:function(k){try{return localStorage.getItem(k)}catch(e){return null}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
  function lang(){return document.documentElement.lang||'en';}
  function t(key){var L=T[lang()]||T.en; var v=(L[key]!==undefined?L[key]:T.en[key]); return v;}
  function applyLang(l){
    if(!T[l]) l='en';
    document.documentElement.lang=l;
    document.querySelectorAll('[data-i18n]').forEach(function(el){var v=t(el.dataset.i18n); if(typeof v==='string') el.textContent=v;});
    document.querySelectorAll('[data-i18n-ph]').forEach(function(el){el.placeholder=t(el.dataset.i18nPh);});
    var s=document.getElementById('lang'); if(s) s.value=l;
    document.dispatchEvent(new CustomEvent('uilang',{detail:l}));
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
  });
})();
