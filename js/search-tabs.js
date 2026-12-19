// Runs once the quick links and Regional Centre contacts are in the page (see js/partials.js).
partialsReady.then(function(){
const $=s=>document.querySelector(s);
const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{/* storage unavailable */}}};

const q=$('#q'), cats=[...document.querySelectorAll('.cat:not(.search-cat)')], empty=$('#empty');
const PROG_NAMES={"MSCENV":"MSCENV","CPY":"Certificate Programme in Yoga","BAFEDU":"Bachelor of Arts (Education)","CNIN":"Certificate in Newborn and Infant Nursing","CULOL":"Certificate in Urdu Language (Online)","BSCAEY":"Bachelor of Science (Applied Science - Energy)","BASOH":"Bachelor of Arts (Honours) Sociology","CCH":"Certificate in Community Health","MAJDMOL":"Master of Arts (Journalism and Digital Media) (Online)","MBAOL":"Master of Business Administration (Online)","PGDIDMOL":"PG Diploma in Digital Media (Online)","PGDWAM":"Post Graduate Diploma in Waste Management","PGDPSM":"Post Graduate Diploma in Pharmaceutical Sales Management","MAHI":"Master of Arts (History)","DCYP":"Diploma in Youth in Development Work","PGDIBO":"Post Graduate Diploma in International Business Operations","PGCAP":"Post Graduate Certificate in Agriculture Policy","CSLC":"Certificate in Spanish Language & Culture","MAEVS":"Master of Arts (Environmental Studies)","MBA":"Master of Business Administration","BAG(CBCS)":"Bachelor of Arts (General) CBCS","BAAUD":"Bachelor of Arts in Applied Urdu","BAPCH":"Bachelor of Arts (Honours) Psychology","CPAHM":"Certificate in Performing Arts Hindustani Music","CPF":"Certificate in Poultry Farming","BCA_NEW":"Bachelor of Computer Applications","CSWATT":"Certificate in Solid Wastes Treatment Techniques","PGCAPOL":"PG Certificate in Agriculture Policy (Online)","MHDOL":"Master of Arts (Hindi) (Online)","BAFVTM":"Bachelor of Arts (Vocational Studies) Tourism Management","MEG":"Master of Arts (English)","DCEOL":"Diploma in Creative Writing in English (Online)","MAUD":"Master of Arts (Urdu)","MSCAST":"Master of Science (Applied Statistics)","CMCHN":"Certificate in Maternal and Child Health Nursing","BAVTM":"Bachelor of Arts (Vocational Studies) Tourism Management","MSCBCH":"Master of Science (Biochemistry)","DBPOFA":"Diploma in Business Process Outsourcing - Finance and Accounting","CIB":"Certificate in Beekeeping","PGDIOM":"Post Graduate Diploma in Operations Management","BAVMSME":"Bachelor of Arts (Vocational Studies) MSME","DECE":"Diploma in Early Childhood Care and Education","MBAOM":"Master of Business Administration – Operations Management","MSK":"स्नातकोत्तर कला उपाधि (संस्कृत) (एम.एस.के)","DVAPFV":"Diploma in Value Added Products from Fruits & Vegetables","CSLCOL":"Certificate in Spanish Language and Culture (Online)","CCJSW":"Certificate in Criminal Justice Social Work","PGDNOV":"Post Graduate Diploma in The Novel","MAEGOY":"Master of Arts (English) (Online)","MAAN":"Master of Arts (Anthropology)","CES":"Certificate in Environmental Studies","DDT":"Diploma in Dairy Technology","MP":"Management Programme","PGDFSQM":"Post Graduate Diploma in Food Safety and Quality Management","MAPY":"Master of Arts (Philosophy)","BAFEC":"Bachelor of Arts(Economics)","PGDMIDI":"Post Graduate Diploma in Migration and Diaspora","MAANY":"Master of Arts (Anthropology)","MBF":"Master of Business Administration (Banking and Finance)","DTG":"Diploma in Teaching German as a Foreign Language","PGDIFM":"Post Graduate Diploma in Financial Management","PGJMC":"Post Graduate Diploma in Journalism and Mass Communication","PGDHUE":"PG Diploma in Human Values and Ethics","BCA_NEWOL":"Bachelor of Computer Applications (Online)","PGDEMA":"Post Graduate Diploma in Educational Management and Administration","DTH":"Diploma in Theatre Arts","DACM":"Diploma in Agricultural Cost Management","MCAOL":"Master of Computer Applications (Online)","PGCMHT":"Post Graduate Certificate in Malayalam-Hindi Translation","MSCIS":"Master of Science (Information Security)","CTRBSOL":"Certificate in Tribal Studies (Online)","PGDHE":"Post Graduate Diploma in Higher Education","BSCFFAD":"Bachelor of Science (Fabric and Apparel Design)","MSCHSC":"Master of Science (Home Science-Community Development and Extension Management)","BAFHSC":"Bachelor of Arts (Home Science)","CCP":"Certificate in Consumer Protection","MAAUD":"Master of Arts (Applied Urdu)","CTRBS":"Certificate in Tribal Studies","PGDDM":"Post Graduate Diploma in Disaster Management","PGJMCOL":"PG Diploma in Journalism and Mass Communication (Online)","MABGS":"स्नातकोत्तर कला उपाधि (भगवद्गीता अध्ययन) (एम.ए.बी.जी.एस)","MAPS":"Master of Arts (Political Science)","PGCCC":"Post Graduate Certificate in Climate Change","MAHD":"स्नातकोत्तर कला उपाधि (हिंदी) (एम.ए.एच.डी)","MAEG":"Master of Arts (English)","PGDSHST":"Post Graduate Diploma in Sindhi-Hindi-Sindhi Translation","MSWC":"Master of Social Work (Counselling)","PGDECFE":"Post Graduate Diploma in Early Childhood and Foundational Stage Education","BAMSAPS":"Bachelor of Arts (Applied Skills-MSME)","PGDIMM":"Post Graduate Diploma in Marketing Management","MSCCFT":"Master of Science (Counselling and Family Therapy)","PGDAB":"Post Graduate Diploma in Agribusiness","MFAP":"Master of Fine Arts - Painting","BSW":"Bachelor of Social Work","CWHM":"Certificate in Water Harvesting & Management","MADVSOY":"Master of Arts (Development Studies) (Online)","MTTM":"Master of Tourism and Travel Management","BAFJDM":"Bachelor of Arts (Journalism and Digital Media)","PGDENOHOL":"PG Diploma in Environmental and Occupational Health (Online)","CJL":"CJL","CIS":"Certificate in Sericulture","BSWGOL":"Bachelor of Social Work (Online)","DCCN":"Diploma in Critical Care Nursing","CMAD":"Certificate in Mobile Application Development","CSWM":"Certificate in Solid Waste Management","BASKH":"Bachelor of Arts (Honours) Sanskrit","MAUS":"Master of Arts (Urban Studies)","BAFSK":"कला स्नातक (संस्कृत)","B.ED":"Bachelor of Education","BCOMG":"Bachelor of Commerce (General) CBCS","MSCGG":"Master of Science (Geography)","MAJEM":"Master of Arts (Journalism and Electronic Media)","CFE":"Certificate in Functional English (Basic Level)","MBAABM":"Master of Business Administration (Agribusiness Management)","CVG":"वैदिक गणित में प्रमाण पत्र कार्यक्रम","MAAE":"Master of Arts (Adult Education)","ACISE":"Advanced Certificate in Information Security","BAFUD":"Bachelor of Arts(Urdu)","PGDPFHS":"Post Graduate Diploma in Population and Family Health Studies","DTS":"Diploma in Tourism Studies","DPVE":"Diploma in Value Education","BSCG":"Bachelor of Science (General) CBCS","PGDEME":"Post Graduate Diploma in Electronic Media","BSCFBC":"Bachelor of Science (Biochemistry)","BSCANH":"Bachelor of Science (Honours) Anthropology","BAFFSM":"Bachelor of Arts (Facility and Services Management)","PGDCA_NEW":"Post Graduate Diploma in Computer Applications","PGDWI":"Post Graduate Diploma in Writings from India","CBCS":"CBCS (mixed programmes: B.A. and BSCANH CBCS pages)","MHD":"Master of Arts (Hindi)","MAMIDI":"Master of Arts Migration and Diaspora","MSCIDS":"Master of Science (Industrial Safety)","MAJMC":"Master of Arts (Journalism and Mass Communication)","DULOL":"Diploma in Urdu Language (Online)","PGDWM":"Post Graduate Diploma in Writings from the Margins","BAAHD":"अनुप्रयुक्त हिंदी में स्नातक उपाधि","PGDRPC":"Post Graduate Diploma in Rehabilitation Psychology","PGDIPR":"Post Graduate Diploma in Intellectual Property Rights","CPDT":"Certificate in Professional Development of Teachers","MSCFSQM":"Master of Science in Food Safety and Quality Management","PGDCSR":"Post Graduate Diploma in Corporate Social Responsibility","PGDEML":"Post Graduate Diploma in Environmental Management & Law","BTSOL":"Bachelor of Tourism Studies (Online)","BFSW":"Bachelor of Social Work","CPAKM":"Certificate in Performing Arts Karnatak Music","MADP":"Master of Arts (Drawing & Painting)","ACPSD":"Appreciation Course on Population and Sustainable Development","CFDE":"Certificate in Fashion Design","PGDBP":"Post Graduate Diploma in Book Publishing","CGSL":"Certificate in Gender in Law","PGDWGSR":"Post Graduate Diploma in Women’s & Gender Studies","BCOMOL":"Bachelor of Commerce (Online)","MSW":"Master of Social Work","PGDAML":"Post Graduate Diploma in American Literature","CLTA":"Certificate Programme on Life and Thought of Dr.B.R. Ambedkar","MEGOL":"Master of Arts (English) (Online)","PGDINDS":"Post Graduate Diploma in Industrial Safety","DAQ":"Diploma in Aquaculture","MSCRWEE":"Master of Science (Renewable Energy and Environment)","MPS":"Master of Arts (Political Science)","BAFPS":"Bachelor of Arts(Political Science)","MBAHM":"Master of Business Administration – Human Resource Management","CLIS":"Certificate in Library and Information Science","CTS":"Certificate in Tourism Studies","BAG":"Bachelor of Arts (General) CBCS","CGHC":"Certificate in Geriatric Health and Care","BAFHD":"कला स्नातक (हिंदी)","PGDBLT":"Post Graduate Diploma in British Literature","PGDHHM":"Post Graduate Diploma in Hospital and Health Management","MSCPH":"Master of Science (Physics)","MSKOL":"Master of Arts (Sanskrit) (Online)","PGCINDS":"Post Graduate Certificate in Industrial Safety","PGDAST":"Post Graduate Diploma in Applied Statistics","CSWCJS":"Certificate in Social Work and Criminal Justice System","BSCFAN":"Bachelor of Science (Anthropology)","BAFHI":"Bachelor of Arts(History)","MAENOH":"Master of Arts (Environmental and Occupational Health)","BAUDH":"Bachelor of Arts Urdu (Honours)","MCA_NEW":"Master of Computer Applications","BAHIH":"Bachelor of Arts (Honours) History","BDPP":"Bachelor's Degree Programme","PGDT":"Post Graduate Diploma in Translation","MAPFHS":"Master of Arts (Population and Family Health Studies)","DMT":"Diploma in Meat Technology","PGDDRRM":"Post Graduate Diploma in Disaster Risk Reduction and Management","MSCMACS":"MSCMACS","CITOL":"Certificate in Information Technology (Online)","PGDET":"Post Graduate Diploma in Educational Technology","PGDGM":"Post Graduate Diploma in Geriatric Medicine","DWM":"Diploma in Watershed Management","MPA":"Master of Arts (Public Administration)","DIPP":"Diploma in Paralegal Practice","PGDISM":"Post Graduate Diploma in Services Management","MTTM_NEW":"Master of Tourism and Travel Management","DOHRT":"Diploma in Horticulture","CHCWM":"Certificate in Health Care Waste Management","PGDWGS":"PGDWGS","PGDFCS":"Post Graduate Diploma in Folklore and Culture Studies","PGDIHRM":"Post Graduate Diploma in Human Resource Management","BBARIL":"Bachelor of Business Administration (Retailing)","BBA":"Bachelor of Business Administration","CTSOL":"Certificate in Tourism Studies (Online)","BAPSH":"Bachelor of Arts (Honours) Political Science","DUL":"Diploma in Urdu Language","BAGS":"Bachelor of Arts (Gender Studies)","BSCFMT":"Bachelor of Science (Mathematics)","BAFSO":"Bachelor of Arts(Sociology)","BAFPC":"Bachelor of Arts (Psychology) FYUP","MCOM":"Master of Commerce","CGAS":"Certificate in Gender, Agriculture and Sustainable Development","COF":"Certificate in Organic Farming","BAM(FYUP)":"Bachelor of Arts (FYUP)","PGDNLEG":"Post Graduate Diploma in New Literatures in English","MSCCHEM":"Master of Science (Chemistry)","BSCM":"Bachelor of Science","PGCBHT":"Post Graduate Certificate in Bangla-Hindi Translation","PGDESD":"Post Graduate Diploma in Environment and Sustainable Development","DMOP":"Diploma in Modern Office Practice","MARD":"Master of Arts (Rural Development)","MARDOL":"Master of Arts (Rural Development) (Online)","MATS":"Master of Arts (Translation Studies)","DTSOL":"Diploma in Tourism Studies (Online)","BDP":"Bachelor of Arts Four Year Undergraduate Programme (FYUG)","CVAP":"Certificate in Visual Arts – Painting","MAJMCOL":"Master of Arts (Journalism and Mass Communication) (Online)","MBACN":"Master of Business Administration (Construction Management)","BAAPS":"Bachelor of Arts (Applied Skills)","MSO":"Master of Arts (Sociology)","MADVS":"Master of Arts (Development Studies)","MSCAIML":"Master of Science (Artificial Intelligence and Machine Learning)","BFTTM":"Bachelor of Tourism and Travel Management","BPAFHM":"Bachelor of Performing Arts–Hindustani Music","PGDSLM":"Post Graduate Diploma in School Leadership and Management","PGDTRBS":"Post Graduate Diploma in Tribal Studies","BAECH":"Bachelor of Arts (Honours) Economics","DAFE":"Diploma in HIV and Family Education","MSWOL":"Master of Social Work (Online)","BTS":"Bachelor of Arts in Tourism Studies","PGDCFT":"PG Diploma in Counselling and Family Therapy","MAHV":"स्नातकोत्तर कला उपाधि (हिंदी व्यावसायिक लेखन) (एम.ए.एच.वी.)","MAWGSR":"Master of Arts (Women and Gender Studies)","PGDUPDL":"Post Graduate Diploma in Urban Planning and Development","PGDENOH":"Post Graduate Diploma in (Environmental and Occupational Health)","CESEIHI":"Certificate in Early Childhood Special Education Enabling Inclusion- Hearing Impairment","BSCFFSQM":"Bachelor of Science (Food Safety and Quality Management)","CPATHA":"Certificate in Performing Arts – Theatre Arts","CPEL":"Certificate in Persian Language","PGDCOUN":"Post Graduate Diploma in Social Work Counselling","PGJMCT":"PG Diploma in Journalism and Mass Communication (Tamil)","MARUS":"Master of Arts (Russian)","MBALS":"Master of Business Administration (Logistics & Supply Chain Management)","CSCDM":"Certificate in Smart City Development and Management","CUL":"Certificate in Urdu Language","BSCAPS":"Bachelor of Science (Applied Skills)","CVAA":"Certificate in Visual Arts – Applied Art","BCAOL":"Bachelor of Computer Applications (Online)","BAFPY":"Bachelor of Arts(Philosophy)","ACPDM":"Advanced Certificate in Power Distribution Management","PGDIDM":"Post Graduate Diploma in Digital Media","MCOMOL":"Master of Commerce (Online)","BAMSME":"Bachelor of Arts (Micro, Small & Medium Enterprises)","MAPSOY":"Master of Arts (Political Science) (Online)","BAEGH":"Bachelor of Arts English (Honours)","MSCANCHEM":"Master of Science (Analytical Chemistry)","MIL":"Modern Indian Languages","MAJDM":"Master of Arts (Journalism and Digital Media)","MAEDU":"Master of Arts (Education)","MAHUE":"Master of Arts in Human Values and Ethics","MAEC":"Master of Arts (Economics)","MLIS":"Master of Library and Information Science","BAFSM":"Bachelor of Arts (Facility and Services Management)","DFDR":"Diploma in Fashion Design and Retail","QPNM":"Nurse Manager (Qualification Pack)","CAFE":"Certificate in HIV and Family Education","BAHDH":"Bachelor of Arts (Honours) Hindi","MAER":"Master of Arts (Entrepreneurship)","BFTTMOL":"Bachelor of Tourism & Travel Management (Online)","MASO":"Master of Arts (Sociology)","CFL":"Certificate in French Language","MBAFM":"Master of Business Administration –Financial Management","DSCDM":"Diploma in Smart City Development and Management","DWED":"Diploma in Women’s Empowerment and Development","CTE":"Certificate in Teaching of English as a Second Language","CAHC":"Certificate in Adolescent Health and Counseling","PGDMCH":"Post Graduate Diploma in Maternal and Child Health","MBAHCHM":"Master of Business Administration (Health Care and Hospital Management)","PGDIS":"Post Graduate Diploma in Information Security","PGDAW":"Post Graduate Diploma in Animal Welfare","PGDHRM":"PG Diploma in Human Resource Management","MACSR":"Master of Arts (Corporate Social Responsibility)","MAH":"Master of Arts (History)","DCE":"Diploma in Creative Writing in English","BTMAPS":"Bachelor of Arts (Applied Skills-Tourism Management)","MBAMM":"Master of Business Administration – Marketing Management","PGSKT":"Post Graduate Diploma in Sanskrit Sahitya mein Vigyan (संस्कृत साहित्य में विज्ञान में स्नातकोत्तर डिप्लोमा)","BAFEG":"Bachelor of Arts (English)","MAGD":"Master of Arts (Gender and Development Studies)","BAFPA":"Bachelor of Arts(Public Administration)","BSCN(PB)":"Bachelor of Science Nursing (Post Basic)","PGCMDM":"Post Graduate Certificate in Medical Management of CBRNE Disasters","PGCAR":"Post Graduate Certificate in Anuvaad evam Rupantaran mein Snatakottar Pramanpatra","DAPMER":"Diploma in Apparel Merchandising","CIT":"Certificate in Information Technology","BAPAH":"Bachelor of Arts (Honours) Public Administration","CFLOL":"Certificate in French Language (Online)","PGCPP":"Post Graduate Certificate in Patent Practice","BAASK":"अनुप्रयुक्त संस्कृत में स्नातक उपाधि","MPATHA":"Master of Performing Arts (Theatre Arts)","BAM":"Bachelor of Arts","MATSOL":"Master of Arts (Translation Studies) (Online)","CNCC":"Certificate in Nutrition and Child Care","MAFCS":"Master of Arts (Folklore and Culture Studies)","BCOMF":"Bachelor of Commerce","MAPC":"Master of Arts (Psychology)","MAFL":"Master of Arts (French)","BCOMAPS":"Bachelor of Commerce (Applied Skills)","CPSCM":"Certificate in Peace Studies and Conflict Management","PGDDVS":"Post Graduate Diploma in Development Studies","MSCDSA":"Master of Science (Data Science and Analytics)","PGDMH":"Post Graduate Diploma in Mental Health","CFN":"Certificate in Food and Nutrition","CDM":"Certificate in Disaster Management","CHR":"Certificate in Human Rights","SSB":"Certificate in Communicative Sanskrit","CBKG":"Certificate in Indian Calendrical Reckoning","DNHE":"Diploma in Nutrition & Health Education","BBA-Retailing-Old":"Bachelor of Business Administration (Retailing) (Old scheme)","MCOM-Old":"Master of Commerce (Old scheme)","PGDCJ-Old":"PG Diploma in Criminal Justice (Old scheme)","MScDFSM":"Master of Science in Food and Nutrition","BLIS":"Bachelor of Library and Information Science","BCA":"Bachelor of Computer Applications (Pre-Revised)","MAHN":"Master of Arts (Hindu Studies)","MAJY":"Master of Arts (Jyotish)","MAVS":"Master of Arts (Vedic Studies)","MAHIOY":"Master of Arts (History) (Online)","PGDVS":"PG Diploma in Vastu Shastra","DPLAD":"Diploma in Panchayat Level Administration and Development","CHBHC":"Certificate in Home Based Health Care","CAL":"Certificate in Arabic Language","CRD":"Certificate in Rural Development","MADE":"Master of Arts in Distance Education","MASS":"Master of Arts (Sustainability Science)","PGDDC":"Post Graduate Diploma in Development Communication","PGDDE":"Post Graduate Diploma in Distance Education","MAARB":"Master of Arts (Arabic)","MADJ":"Master of Arts (Development Journalism)","MSCGI":"Master of Science (Geoinformatics)","PGDGI":"Post Graduate Diploma in Geoinformatics","PGCGI":"PG Certificate in Geoinformatics","PGDSS":"Post Graduate Diploma (Sustainability Science)","DEVMT":"Diploma in Event Management","PGDRD":"Post Graduate Diploma in Rural Development","PGDAIC":"Post Graduate Diploma in Advertising and Integrated Communication","PGCAIC":"PG Certificate in Advertising and Integrated Communication","PGDEVS":"Post Graduate Diploma in Environmental Studies","BSCBCH":"B.Sc. (Hons.) Biochemistry","CIHL":"Certificate in International Humanitarian Law","CALOL":"Certificate in Arabic Language (Online)","CFNOL":"Certificate in Food and Nutrition (Online)","CRDOL":"Certificate in Rural Development (Online)","DNHEOL":"Diploma in Nutrition and Health Education (Online)","MADEOL":"Master of Arts in Distance Education (Online)","MASSOL":"Master of Arts (Sustainability Science) (Online)","PGDDCOL":"Post Graduate Diploma in Development Communication (Online)","PGDDEOL":"Post Graduate Diploma in Distance Education (Online)","MAARBOL":"Master of Arts (Arabic) (Online)","MADJOL":"Master of Arts (Development Journalism) (Online)","MSCGIOL":"Master of Science (Geoinformatics) (Online)","PGDGIOL":"Post Graduate Diploma in Geoinformatics (Online)","PGCGIOL":"PG Certificate in Geoinformatics (Online)","PGDSSOL":"Post Graduate Diploma (Sustainability Science) (Online)","DEVMTOL":"Diploma in Event Management (Online)","PGDRDOL":"Post Graduate Diploma in Rural Development (Online)","PGDAICOL":"Post Graduate Diploma in Advertising and Integrated Communication (Online)","PGCAICOL":"PG Certificate in Advertising and Integrated Communication (Online)","PGDEVSOL":"Post Graduate Diploma in Environmental Studies (Online)","BSCBCHOL":"B.Sc. (Hons.) Biochemistry (Online)","CIHLOL":"Certificate in International Humanitarian Law (Online)","BCOMFOL":"Bachelor of Commerce (Online)","BLISOL":"Bachelor of Library and Information Science (Online)"};
window.PROG_NAMES=PROG_NAMES; // shared with the question papers search (js/pyq.js)
const courses=$('#courses'), res=$('#res'), found=$('#found');
// Course rows come from data/course-books.html, fetched on first use (see loadCourseBooks).
let rows=[], courseItems=[], codeSorted=[];
const norm=t=>t.toLowerCase().replace(/[^a-z0-9]/g,'');
// Index once: lower-cased text and normalised codes are computed up front, not on every keystroke.
const linkItems=[...document.querySelectorAll('.cat li')].map(li=>({li, s:li.textContent.toLowerCase()}));
// pc: programme codes this course belongs to (from the assignments data), so a programme code such as MAEG finds its courses.
// codes: the current code plus any older code for the same course (e.g. MEDS-41 for MEDS-041).
function indexCourses(){
// Course rows are shown in natural code order (MEG-04 before MEG-10).
rows=[...res.querySelectorAll('li')].sort((a,b)=>a.querySelector('b').textContent.localeCompare(b.querySelector('b').textContent,'en',{numeric:true}));
rows.forEach(li=>res.appendChild(li));
courseItems=rows.map((li,idx)=>{
  const codes=[li.querySelector('b').textContent, ...(li.dataset.alias||'').split(' ').filter(Boolean)].map(norm);
  const label=li.querySelector('b').textContent.trim().toLowerCase();
  const title=(li.querySelector('span')||{}).textContent||'';
  const titleLc=title.trim().toLowerCase();
  // words: every word of the code and title, for word-to-word ranking.
  const words=(label+' '+titleLc).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  return {li, idx, label, title:titleLc, words, code:codes[0], codes, s:(li.textContent+" "+(li.dataset.progs||"").split(" ").filter(Boolean).map(c=>(window.SearchRank?SearchRank.progText(PROG_NAMES[c]||""):"")).join(" ")).toLowerCase(), units:[li.textContent.toLowerCase()].concat((li.dataset.progs||"").split(" ").filter(Boolean).map(c=>(window.SearchRank?SearchRank.progText(PROG_NAMES[c]||""):""))), pc:new Set((li.dataset.progs||'').split(' ').filter(Boolean))};
});
// Course-code index: items sorted by normalised code, so a code query finds its matches by binary search.
codeSorted=courseItems.flatMap(it=>it.codes.map(c=>({code:c,it}))).sort((a,b)=>a.code<b.code?-1:(a.code>b.code?1:0));
}
let coursesLoading=null;
// Fetches the course rows once and indexes them. Resolves when they are ready (or could not be loaded).
function loadCourseBooks(){
  if(!coursesLoading) coursesLoading=fetch('data/course-books.html')
    .then(r=>{ if(!r.ok) throw new Error('course books'); return r.text(); })
    .then(html=>{
      const t=document.createElement('template'); t.innerHTML=html;
      res.appendChild(t.content);
      indexCourses();
      document.dispatchEvent(new Event('courseslisted'));
    })
    .catch(()=>{ coursesLoading=null; });
  return coursesLoading;
}
window.loadCourseBooks=loadCourseBooks;
function codePrefix(prefix){
  let lo=0,hi=codeSorted.length;
  while(lo<hi){const mid=(lo+hi)>>1; if(codeSorted[mid].code<prefix) lo=mid+1; else hi=mid;}
  const out=new Set();
  for(let k=lo;k<codeSorted.length&&codeSorted[k].code.startsWith(prefix);k++) out.add(codeSorted[k].it);
  return out;
}
// Each tab has its own path (#links, #courses, #contacts), so it can be linked and the back button works.
const TABS=['links','courses','contacts','assignments','pyq','notices'];
function tabFromHash(){ const h=location.hash.slice(1); return TABS.includes(h)?h:'links'; }
function showTab(name, mode){
  if(name==='courses') loadCourseBooks();
  document.querySelectorAll('[data-panel]').forEach(p=>{p.hidden = p.dataset.panel!==name;});
  document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-pressed', String(b.dataset.tab===name)));
  // mode: true = already reflects the URL, 'replace' = search switching tabs (no new history entry), default = a user click.
  if(name==='assignments' && window.ensureAssignments) window.ensureAssignments();
  // Assignments, Question papers, Links and Contacts have no header search, so hide it there.
  // Clearing the query on those tabs stops a stale filter from hiding their lists.
  const heroSearch=document.querySelector('.hero .search');
  const noSearch = name==='assignments' || name==='pyq' || name==='links' || name==='contacts';
  if(heroSearch) heroSearch.style.display = noSearch ? 'none' : '';
  if(noSearch && q.value){ q.value=''; runSearch(); }
  if(mode!==true && location.hash!=='#'+name){
    // Some embedded views refuse address changes; the tab still switches.
    try{ history[mode==='replace'?'replaceState':'pushState'](null,'','#'+name); }catch{/* address bar unavailable */}
  }
}
document.querySelectorAll('.tab[data-tab]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.tab)));
// Start cards under the search open their section.
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>showTab(b.dataset.go)));
// Tabs are buttons that name the panel they show; Left/Right, Home and End move between them (WAI-ARIA tab keys).
const tabBtns=[...document.querySelectorAll('.tab[data-tab]')];
tabBtns.forEach(b=>{
  b.setAttribute('aria-controls', b.dataset.tab);
  b.addEventListener('keydown',e=>{
    const i=tabBtns.indexOf(b); let n=null;
    if(e.key==='ArrowRight') n=(i+1)%tabBtns.length;
    else if(e.key==='ArrowLeft') n=(i-1+tabBtns.length)%tabBtns.length;
    else if(e.key==='Home') n=0;
    else if(e.key==='End') n=tabBtns.length-1;
    if(n===null) return;
    e.preventDefault(); tabBtns[n].focus(); tabBtns[n].click();
  });
});
window.addEventListener('popstate',()=>showTab(tabFromHash(), true));
showTab(tabFromHash(), true);
// eGyanKosh index: loaded once, on the first search of three or more characters.
let EXT=null, extLoading=null, extToken=0;
function loadExt(){
  if(EXT) return Promise.resolve(EXT);
  if(!extLoading) extLoading=fetch('egk-index.json').then(r=>r.json()).then(j=>{EXT=j.map(([t,p])=>({t,p,s:t.toLowerCase()})); return EXT;}).catch(()=>{EXT=[]; return EXT;});
  return extLoading;
}
// Course codes first (by prefix, then number), then other titles A-Z.
const EGK_CODE=/^([A-Z]{2,})-?\s?(\d+)/;
function egkOrder(a,b){
  const ma=EGK_CODE.exec(a.t), mb=EGK_CODE.exec(b.t);
  if(ma&&mb) return ma[1].localeCompare(mb[1]) || (+ma[2]-+mb[2]) || a.t.localeCompare(b.t);
  if(ma) return -1;
  if(mb) return 1;
  return a.t.localeCompare(b.t);
}
// An eGyanKosh result is a duplicate when the same page is already listed as a course row,
// or when it is a programme page for a programme whose group header is already shown.
// Course code as letters + number, leading zeros dropped (MEG-05 and MEG-005 match).
function codeKey(x){ var m=/^([a-z]+)0*(\d+)/i.exec(String(x||'').replace(/[^a-z0-9]/gi,'')); return m ? (m[1]+m[2]).toLowerCase() : ''; }
function isDupEgk(it){
  const href='https://egyankosh.ac.in'+it.p;
  if(courseItems.some(c=>{ const a=c.li.querySelector('a'); return a && a.getAttribute('href')===href; })) return true;
  const lead=/^([A-Za-z]+-?\s?\d+)/.exec(it.t||'');
  const key=lead ? codeKey(lead[1]) : '';
  if(key && courseItems.some(c=>codeKey(c.li.querySelector('b').textContent)===key)) return true;
  const shownCodes=[...document.querySelectorAll('#grp summary b')].flatMap(b=>b.textContent.split(',').map(x=>x.trim().toUpperCase()));
  const m=/\(([A-Za-z][A-Za-z0-9]*)\)\s*$/.exec(it.t||'');
  return !!(m && shownCodes.indexOf(m[1].toUpperCase())!==-1);
}
function renderExt(w, raw, allowTab){
  const token=++extToken, ext=document.getElementById('ext'), extFound=document.getElementById('extFound');
  if(!raw || raw.length<3 || !w.length){ ext.hidden=true; extFound.hidden=true; ext.textContent=''; return; }
  loadExt().then(list=>{
    if(token!==extToken) return;
    const rq=raw.toLowerCase().trim();
    const contig=it=>(rq&&it.s.includes(rq))?1:0;
    const all=list.filter(it=>w.every(x=>(window.SearchRank?SearchRank.wordHit(it.s,x):it.s.includes(x)))&&!isDupEgk(it)).sort((a,b)=>(contig(b)-contig(a))||egkOrder(a,b));
    const total=all.length, hits=all.slice(0,100);
    ext.textContent='';
    for(const it of hits){
      const li=document.createElement('li'), a=document.createElement('a');
      a.href='https://egyankosh.ac.in'+it.p; a.target='_blank'; a.rel='noopener';
      const span=document.createElement('span'); span.textContent=it.t; a.appendChild(span); li.appendChild(a); ext.appendChild(li);
    }
    ext.hidden=!hits.length; extFound.hidden=!total;
    extFound.textContent=total? UI.t('moreEgk')(total, hits.length) : '';
    if(allowTab && total && courses.hidden) { showTab('courses','replace'); autoTab=true; }
  });
}
function renderGroups(nraw, raw){
  const box=$('#grp'), hits=[];
  const qcsv=document.getElementById('qcsv');
  if(nraw.length>=2){
    const byName=new Map();
    for(const [code,name] of Object.entries(PROG_NAMES)){
      const c=norm(code);
      if(!(c.startsWith(nraw)||(nraw.length>=3&&c.includes(nraw))||code===raw.toUpperCase())) continue;
      if(!byName.has(name)) byName.set(name,[]);
      byName.get(name).push(code);
    }
    for(const [name,codes] of byName) for(const [code,nm] of Object.entries(PROG_NAMES)) if(nm===name&&!codes.includes(code)) codes.push(code);
    for(const [name,codes] of byName){
      const members=courseItems.filter(it=>!it.li.hidden&&codes.some(c=>it.pc.has(c)));
      if(members.length) hits.push({name,codes,n:members.length,members});
    }
    hits.sort((a,b)=>b.n-a.n);
  }
  box.textContent='';
  const placed=new Set();
  for(const g of hits.slice(0,3)){
    const det=document.createElement('details'); det.className='grp-group';
    const sum=document.createElement('summary'); sum.className='grp-row';
    const ic=document.createElement('span'); ic.className='gi'; ic.setAttribute('aria-hidden','true');
    const mid=document.createElement('div');
    const codes=document.createElement('b'); codes.textContent=g.codes.join(', ');
    const name=document.createElement('span'); name.textContent=g.name;
    mid.append(codes,name);
    const cnt=document.createElement('small'); cnt.textContent=UI.t('coursesN')(g.n);
    sum.append(ic,mid,cnt);
    const ul=document.createElement('ul'); ul.className='grp-list';
    g.members.forEach(it=>{ ul.appendChild(it.li.cloneNode(true)); placed.add(it.li); });
    det.append(sum,ul); box.appendChild(det);
  }
  courseItems.forEach(it=>it.li.classList.toggle('ingrp', placed.has(it.li)));
  const remaining=courseItems.filter(it=>!it.li.hidden&&!placed.has(it.li)).length;
  res.hidden=remaining===0;
  box.hidden=!hits.length;
  if(qcsv){ qcsv.hidden = !raw.trim() || (box.hidden && res.hidden); var qo=document.getElementById('qopts'); if(qo) qo.hidden = qcsv.hidden; }
}
function courseCsvCell(v){ return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
function saveCourseCsv(name, lines){ var blob = new Blob([lines.join('\r\n') + '\r\n'], {type:'text/csv;charset=utf-8'}); var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000); }
document.getElementById('qcsv').addEventListener('click', function(){
  var cols = [].slice.call(document.querySelectorAll('#qopts input[name=qcol]:checked')).map(function(i){ return i.value; });
  if (!cols.length) return;
  var which = document.getElementById('qrows').value;
  var rows = [];
  var seen = new Set();
  if (which !== 'egk') {
    [].slice.call(document.querySelectorAll('#res li:not(.ingrp), #grp .grp-list li')).forEach(function(li){
      if (li.hidden) return;
      var a = li.querySelector('a'); var href = a ? a.getAttribute('href') : '';
      var key = href || li.textContent; if (seen.has(key)) return; seen.add(key);
      var b = li.querySelector('b'), sp = li.querySelector('span'), sub = li.querySelector('em.sub');
      rows.push({source:'IGNOU Archive', code:b ? b.textContent.trim() : '', title:sp ? sp.textContent.trim() : '', programmes:li.getAttribute('data-progs') || '', programme_name:sub ? sub.textContent.trim() : '', url:href});
    });
  }
  var ext = document.getElementById('ext');
  if (which !== 'course' && ext && !ext.hidden) [].slice.call(ext.querySelectorAll('a')).forEach(function(a){
    var href = a.getAttribute('href') || ''; if (seen.has(href)) return; seen.add(href);
    rows.push({source:'eGyanKosh', code:'', title:a.textContent.trim(), programmes:'', programme_name:'', url:href});
  });
  if (!rows.length) return;
  var lines = [cols.join(',')];
  rows.forEach(function(r){ lines.push(cols.map(function(c){ return courseCsvCell(r[c]); }).join(',')); });
  var t = document.getElementById('q').value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  saveCourseCsv('ignou-course-search' + (t ? '-' + t : '') + '.csv', lines);
});
function runSearch(){
  const allowTab=typed; typed=false;
  const raw=q.value.trim(), w=raw.toLowerCase().split(/\s+/).filter(Boolean);
  let linkHits=0, courseHits=0;
  for(const it of linkItems){ const ok=!w.length||w.every(x=>(window.SearchRank?SearchRank.wordHit(it.s,x):it.s.includes(x))); if(it.li.hidden!==!ok) it.li.hidden=!ok; if(ok) linkHits++; }
  // Links: the earlier the typed text appears in a link, the higher it sits within its group (original order breaks ties).
  const linkByParent=new Map();
  for(const it of linkItems){ const p=it.li.parentNode; if(!linkByParent.has(p)) linkByParent.set(p,[]); linkByParent.get(p).push(it); }
  for(const [p,list] of linkByParent){
    list.map((it,i)=>({it, p:raw?SearchRank.pos(it.s,raw):0, i})).sort((a,b)=>(a.p-b.p)||(a.i-b.i)).forEach(x=>p.appendChild(x.it.li));
  }
  cats.forEach(c=>{c.hidden=!c.querySelector('li:not([hidden])'); c.open=true;});
  const nraw=norm(raw);
  const codeQuery=/^[a-z]+\d/.test(nraw);
  const codeHits=codeQuery?codePrefix(nraw):null;
  // A typed course code or programme code matches exactly; other text keeps the word and prefix matching.
  const exactQ=nraw!==''&&courseItems.some(it=>it.codes.includes(nraw)||it.pc.has(raw.toUpperCase()));
  const uHit=!!window.SearchRank&&courseItems.some(it=>SearchRank.unitMatch(it.units,raw));
  for(const it of courseItems){
    const exactHit=it.codes.includes(nraw)||it.pc.has(raw.toUpperCase());
    const ok=exactQ?exactHit:(codeQuery?codeHits.has(it):(w.length>0&&((window.SearchRank?(SearchRank.unitMatch(it.units,raw)||(!uHit&&SearchRank.mixedMatch(it.s,raw))):w.every(x=>it.s.includes(x)))||(nraw!==''&&it.codes.some(c=>c.includes(nraw)))||it.pc.has(raw.toUpperCase()))));
    if(it.li.hidden!==!ok) it.li.hidden=!ok; if(ok) courseHits++;
  }
  // Order: 0 starts with the typed text (code or title); 1 word-to-word (every typed word starts a word);
  // 2 the typed text appears inside a word; 3 the rest. Original order breaks ties.
  const rawLc=raw.toLowerCase();
  const rankOf=it=>{
    if(!raw) return 3;
    if(it.label.startsWith(rawLc)||it.title.startsWith(rawLc)||it.codes.some(c=>c.startsWith(nraw))) return 0;
    if(w.every(x=>it.words.some(t=>t.startsWith(x)))) return 1;
    if(it.label.includes(rawLc)||it.title.includes(rawLc)||it.codes.some(c=>c.includes(nraw))) return 2;
    return 3;
  };
  const byParent=new Map();
  for(const it of courseItems){ const p=it.li.parentNode; if(!byParent.has(p)) byParent.set(p,[]); byParent.get(p).push(it); }
  // Within a group, the earlier the typed text appears, the higher (search "b": B… before …B).
  const posOf=it=>{
    let best=Math.min(SearchRank.pos(it.label,raw), SearchRank.pos(it.title,raw));
    for(const c of it.codes){ const i=SearchRank.pos(c,nraw); if(i<best) best=i; }
    return best;
  };
  for(const [p,list] of byParent){
    list.map(it=>({it, r:rankOf(it), p:posOf(it)})).sort((a,b)=>a.r-b.r||a.p-b.p||a.it.idx-b.it.idx).forEach(x=>p.appendChild(x.it.li));
  }
  res.hidden=!courseHits;
  renderGroups(nraw, raw);
  found.textContent=!raw?'':courseHits?UI.t('coursesFound')(courseHits):UI.t('noCourse');
  const m=raw.match(/^([a-z]+)[\s-]*(\d+)$/i);
  const query=m?m[1].toUpperCase()+'-'+m[2]:raw;
  empty.hidden=!raw||linkHits+courseHits>0;
  empty.textContent=UI.t('empty');
  renderExt(w, raw, allowTab);
  if(allowTab&&raw&&courseHits&&courses.hidden){ showTab('courses','replace'); autoTab=true; }
  if(!raw&&autoTab){ showTab('links','replace'); autoTab=false; }
}
let pending=0, autoTab=false, typed=false;
q.addEventListener('input',()=>{ typed=true; loadCourseBooks(); clearTimeout(pending); pending=setTimeout(runSearch,90); });
// Once the rows arrive, a search typed before them is run again (keeps the auto-switch to Course books).
document.addEventListener('courseslisted',()=>{ if(q.value.trim()){ typed=true; runSearch(); } });
document.addEventListener('uilang',runSearch);
q.addEventListener('keydown',e=>{
  if(e.key!=='Enter') return;
  const hits=courseItems.filter(it=>!it.li.hidden).map(it=>it.li.querySelector('a'));
  if(hits.length===1&&!document.querySelector('.cat li:not([hidden])')) hits[0].click();
});
const sel=$('#state');
function showState(){
  document.querySelectorAll('.state').forEach(d=>d.hidden=d.dataset.state!==sel.value);
  store.set('state',sel.value);
}
sel.value=store.get('state')||'';
if(sel.selectedIndex<0) sel.value='';
sel.addEventListener('change',showState);

// Recently viewed courses, kept in this browser only.
var RECENT_KEY = 'recent';
// Only web links are kept; anything else stored in localStorage is dropped before it reaches a link.
function safeWebUrl(u){
  try{ var p = new URL(String(u)); return (p.protocol === 'https:' || p.protocol === 'http:') ? p.href : null; }catch{ return null; }
}
function readRecent(){
  try{
    var v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    if (!Array.isArray(v)) return [];
    return v.map(function(x){
      var url = x ? safeWebUrl(x.url) : null;
      return url ? { url: url, code: String(x.code || ''), title: String(x.title || '') } : null;
    }).filter(Boolean);
  }catch{ return []; }
}
function rememberRecent(item){
  var list = readRecent().filter(function(x){ return x.url !== item.url; });
  list.unshift(item);
  try{ localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 8))); }catch{/* storage unavailable */}
  renderRecent();
}
function renderRecent(){
  var box = document.getElementById('recent');
  if (!box) return;
  var list = readRecent();
  box.textContent = '';
  box.hidden = !!q.value.trim() || !list.length;
  if (box.hidden) return;
  var h = document.createElement('h3');
  h.textContent = UI.t('recent');
  box.appendChild(h);
  var ul = document.createElement('ul');
  ul.className = 'res';
  list.forEach(function(x){
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.href = x.url;
    a.target = '_blank';
    a.rel = 'noopener';
    var b = document.createElement('b');
    b.textContent = x.code || '';
    var s = document.createElement('span');
    s.textContent = x.title || '';
    a.appendChild(b);
    a.appendChild(s);
    li.appendChild(a);
    ul.appendChild(li);
  });
  box.appendChild(ul);
}
res.addEventListener('click', function(e){
  var a = e.target.closest && e.target.closest('a');
  if (!a) return;
  var li = a.closest('li');
  if (!li) return;
  var b = li.querySelector('b');
  var s = li.querySelector('span');
  rememberRecent({ code: b ? b.textContent : '', title: s ? s.textContent : '', url: a.href });
});

// Shareable search: the term is kept in the address as ?q=, so a search can be sent as a link.
function syncQuery(){
  try{
    const u=new URL(location.href), v=q.value.trim();
    if(v) u.searchParams.set('q',v); else u.searchParams.delete('q');
    history.replaceState(history.state,'',u);
  }catch{/* address bar unavailable */}
}
q.addEventListener('input',syncQuery);
q.addEventListener('input',renderRecent);
renderRecent();
(function(){
  let initQ='';
  try{ initQ=new URLSearchParams(location.search).get('q')||''; }catch{}
  if(!initQ) return;
  q.value=initQ;
  // On another tab (for example #assignments), keep that tab; the search would switch to Course books.
  if(location.hash && tabFromHash()!=='courses') return;
  if(!location.hash) showTab('courses','replace');
  loadCourseBooks();
  runSearch();
})();

// "/" moves the cursor to the search box, unless the user is already typing somewhere.
document.addEventListener('keydown',function(e){
  if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey) return;
  const t=e.target;
  if(t && t.closest && t.closest('input,textarea,select,[contenteditable="true"]')) return;
  e.preventDefault();
  if(!q.offsetParent) showTab('courses');
  q.focus();
  q.select();
});
showState();
});
