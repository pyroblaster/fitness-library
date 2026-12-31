const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const icons = {
  home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  groups:'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M9 9 4 11 2 19M15 9 20 11 22 19M7 13 9 21H15L17 13M12 9V17',
  library:'M8 5H4V22H20V5H16M8 3H16V7H8ZM8 12H16M8 16H13',
  stability:'M12 3V21M6 21H18M3 6H21M5 6 1 15Q5 19 9 15ZM19 6 15 15Q19 19 23 15Z',
  mobility:'M13 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 11 9 7 14 9 17 12 22 10M13 9 9 15 15 16 17 22M9 15 6 20H2',
  flexibility:'M12 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4M3 9 12 11 21 9M12 7V15M12 15 5 21M12 15 19 21',
  stretching:'M8 3a2 2 0 1 0 0 4 2 2 0 1 0 0-4M8 7 11 13 20 18M11 13 6 21H2M11 13 17 10 21 11',
  strength:'M2 12H5M8 12H16M19 12H22M5 6H8V18H5ZM16 6H19V18H16ZM2 9V15M22 9V15',
  hypertrophy:'M3 18 5 7 9 3 12 5 10 8 8 7 8 13Q12 9 15 13Q20 9 22 16Q17 24 3 18Z',
  isometric:'M2 7 12 2 22 7 12 12ZM2 12 12 17 22 12M2 17 12 22 22 17',
  endurance:'M3 14a9 9 0 1 0 18 0 9 9 0 1 0-18 0M10 1H14M12 5V1M12 14 16 10M19 7 21 5',
  breathing:'M12 2V12M12 8 9 10M12 8 15 10M10 6Q8 4 6 8L3 15Q1 21 8 21Q10 20 10 16V10M14 6Q16 4 18 8L21 15Q23 21 16 21Q14 20 14 16V10',
  pain:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 7V13M12 17v.1',
  search:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M15 15 21 21',
  chevron:'M6 9 12 15 18 9',
  menu:'M3 5H21M3 12H21M3 19H21',
  arrow:'M3 12H21M14 5 21 12 14 19',
  arrowUpRight:'M5 19 19 5M8 5H19V16',
  close:'M5 5 19 19M5 19 19 5',
  planner:'M6 4H18V21H6ZM9 2H15V6H9ZM9 11H15M9 15H15',
  sun:'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10M12 1V4M12 20V23M1 12H4M20 12H23M4 4 6 6M18 18 20 20M4 20 6 18M18 6 20 4',
  moon:'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z',
  plus:'M12 5V19M5 12H19',
  up:'M6 14 12 8 18 14',
  down:'M6 10 12 16 18 10'
};
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[key]}"/></svg>`;
const safe=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
let language = 'hr';
try { if (localStorage.getItem('fitness.language') === 'en') language = 'en'; } catch {}
const t = key => translations[language][key];
const query = $('#query');
const dialog = $('#exerciseDialog');
const trainingModules = ['stability','mobility','endurance','isometric','flexibility','stretching'];
const navModules = ['groups','library',...trainingModules,'breathing','pain','planner','sports',...science.routes];
const filters = ['muscle','category','equipment','level'];
const mobile = matchMedia('(max-width: 760px)');
let data = [];
let page = 'home';
let active = 'home';
let breathingSelection = '';
let painSelection = '';
let browseSection = '';
let browseFamily = '';
let menuCounts = exerciseMenuCounts([]);
let sportsCounts = sportMenuCounts([]);
const pageSize = 24;
let resultPage = 0;

function browseHash(section='',family='') {
  return '#library' + (section?'/'+section:'') + (family?'/'+family:'');
}

function sportHash(section='',family=''){
  return '#sports'+(section?'/'+section:'')+(family?'/'+family:'');
}

function browseContext(){
  if(active==='sports')return {
    sections:sportSections,sectionLabels:t('sportNames'),familyLabels:t('sportGroups'),
    sectionCounts:sportsCounts.sections,familyCounts:sportsCounts.families[browseSection]||{},
    allLabel:t('allSports'),total:sportsCounts.total,hash:sportHash
  };
  return {
    sections:exerciseSections,sectionLabels:t('exerciseSections'),familyLabels:t('exerciseFamilies'),
    sectionCounts:menuCounts.sections,familyCounts:menuCounts.families,
    allLabel:t('allExercises'),total:data.length,hash:browseHash
  };
}

function browseLink(section='',family=''){
  const context=browseContext();
  const name=family?context.familyLabels[family]:section?context.sectionLabels[section]:context.allLabel;
  const count=family?context.familyCounts[family]:section?context.sectionCounts[section]:context.total;
  const selected=section===browseSection&&(!family||family===browseFamily);
  const current=page==='library'&&['library','sports'].includes(active)&&selected;
  return `<a href="${context.hash(section,family)}" data-browse
    ${current?'aria-current="'+(!family&&browseFamily?'location':'page')+'"':''}>
    <span>${safe(name)}</span><span class="browse-count">${count}</span></a>`;
}

function renderNavigation() {
  navigation.render();
}

function syncNavigation() {
  navigation.sync();
}

function renderBrowse(){
  const context=browseContext();
  $('#browseTitle').textContent=active==='sports'?t('sports'):t('browseExercises');
  $('#browseSectionLabel').textContent=active==='sports'?t('sports'):t('browseBodyArea');
  $('#browseSections').setAttribute('aria-label',active==='sports'?t('sports'):t('browseExercises'));
  const sections=Object.keys(context.sections).filter(id=>context.sectionCounts[id]);
  $('#browseSections').innerHTML=browseLink()+sections.map(section=>browseLink(section)).join('');
  const sectionSelect=$('#sectionSelect');
  sectionSelect.replaceChildren(new Option(context.allLabel+' ('+context.total+')',''),
    ...sections.map(id=>new Option(context.sectionLabels[id]+' ('+context.sectionCounts[id]+')',id)));
  sectionSelect.value=browseSection;
  $('#browseMovements').hidden=!browseSection;
  const families=browseSection?context.sections[browseSection].filter(id=>context.familyCounts[id]):[];
  $('#movementLinks').innerHTML=!browseSection?'':
    `<a href="${context.hash(browseSection)}" data-browse ${!browseFamily?'aria-current="page"':''}>
      <span>${t('allMovements')}</span><span class="browse-count">${context.sectionCounts[browseSection]}</span></a>`+
    families.map(family=>browseLink(browseSection,family)).join('');
  const movementSelect=$('#movementSelect');
  movementSelect.replaceChildren(new Option(t('allMovements'),''),...families.map(id=>
    new Option(context.familyLabels[id]+' ('+context.familyCounts[id]+')',id)));
  movementSelect.value=browseFamily;
}

// The header and journal need only navigation IDs before the first browse.
const journalOrder=['strength','hypertrophy','mobility','stability','endurance','flexibility','stretching','isometric'];
function categoryMenuIds(){
  return Object.keys(t('categoriesMap')).filter(id=>data.length?
    data.some(e=>e.categories.includes(id)):journalOrder.includes(id));
}
function translate() {
  document.documentElement.lang = language;
  all('[data-science-text]').forEach(el=>el.textContent=science.l(el.dataset.scienceText));
  all('[data-text]').forEach(el => el.textContent = t(el.dataset.text));
  all('[data-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.label)));
  all('button[lang]').forEach(el => el.setAttribute('aria-pressed',el.lang === language));
  query.placeholder = t('search');
  all('[data-alt]').forEach(el => el.alt = t(el.dataset.alt));
  catalogueLabels();
  render();
}

function catalogueLabels(){
  renderNavigation();
  const categories=categoryMenuIds();
  const shortcuts=[...journalOrder.filter(id=>categories.includes(id)),...categories.filter(id=>!journalOrder.includes(id))];
  $('#categories').innerHTML = shortcuts.map(id =>
    `<a href="${categoryHash(id)}" title="${safe(t('categoryDescriptions')[id])}">${t('categoriesMap')[id]}</a>`).join('');
  const ids = [...new Set(data.flatMap(e => [...e.muscles.primary,...e.muscles.secondary,...regions(e,'primary'),...regions(e,'secondary')]))];
  const muscles = Object.fromEntries(ids.map(id => [id,t('muscles')[id] || id]));
  options('muscle', 'allGroups', {upper:t('upperBody'),lower:t('lowerBody'),full:t('fullBody'),...muscles});
  options('category','allCategories',Object.fromEntries(categories.map(id => [id,t('categoriesMap')[id]])));
  const equipment=Object.fromEntries(data.flatMap(e=>equipmentFilterEntries(e,language)));
  options('equipment','allEquipment',equipment);
  options('level','allLevels',Object.fromEntries(data.map(e => [e.difficulty,t('levels')[e.difficulty]])));
}

function options(id, label, entries) {
  const select = $('#'+id);
  const old = select.value;
  select.replaceChildren(new Option(t(label),''));
  for (const [value,name] of Object.entries(entries)) select.add(new Option(name,value));
  if (Object.hasOwn(entries,old)) select.value = old;
}

const normalizeSearch = value => String(value).toLowerCase().normalize('NFD')
  .replace(/\p{Diacritic}/gu,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').replace(/\bpushup\b/g,'push up').replace(/\bpullup\b/g,'pull up').replace(/\bbenchpress\b/g,'bench press').trim();
function relevance(names,body,value){
  const q=normalizeSearch(value);if(!q)return 0;
  const terms=q.split(' '),titles=names.map(normalizeSearch),text=normalizeSearch(body),haystack=titles.join(' ')+' '+text;
  const words=haystack.split(' ');
  if(!terms.every(term=>words.some(word=>word===term||(term.length>=4&&word.startsWith(term)))))return -1;
  return titles.includes(q)?100:titles.some(title=>(' '+title+' ').includes(' '+q+' '))?80:terms.every(term=>titles.some(title=>title.split(' ').includes(term)))?60:terms.every(term=>words.includes(term))?20:5;
}
const commonExerciseAliases={
  'chest-press-bench-b-b':['bench press','barbell bench press','flat bench press','potisak s klupe','ravni potisak','potisak s ravne klupe'],
  'demo-push-up':['push up','sklek'],
  'squat-stand-b-b':['barbell squat','back squat','cucanj sa sipkom'],
  'deadlift-stand-b-b':['deadlift','conventional deadlift','mrtvo dizanje']
};
function exerciseSearchNames(e){return [...Object.values(e.name),...(commonExerciseAliases[e.id]||[])];}
function exerciseSearchRank(e,q){return relevance(exerciseSearchNames(e),'',q);}
function matches(e) {
  if(active==='sports'){
    if(!e.sports?.some(entry=>(!browseSection||entry.sport===browseSection)&&(!browseFamily||entry.group===browseFamily)))return false;
  }else{
    if(browseSection&&exerciseSection(e)!==browseSection)return false;
    if(browseFamily&&exerciseFamily(e)!==browseFamily)return false;
  }
  const muscles = [...e.muscles.primary,...e.muscles.secondary];
  const group = $('#muscle').value;
  const regions = {upper:['chest','shoulders','arms','biceps','triceps','back','upperBack','forearms','serratus','wristExtensors'],
    arms:['arms','biceps','triceps','forearms','wristExtensors'],
    lower:['legs','quadriceps','hamstrings','calves','glutes','hipFlexors','adductors','tibialis']};
  if (group && !(group === 'full' ? muscles.length >= 4 :
    muscles.some(id => (regions[group] || [group]).includes(id) || regionId(e,id) === group))) return false;
  if ($('#category').value && !e.categories.includes($('#category').value)) return false;
  if ($('#equipment').value && !equipmentFilterEntries(e,language).some(([key])=>key===$('#equipment').value)) return false;
  if ($('#level').value && e.difficulty !== $('#level').value) return false;
  const terms = [e.name,e.summary,e.description,e.equipment,...Object.values(e.muscles.names)]
    .flatMap(item => Object.values(item));
  terms.push(...muscles,...muscles.map(id => t('muscles')[id]),...e.categories.flatMap(id =>
    [translations.hr.categoriesMap[id],translations.en.categoriesMap[id]]));
  terms.push(...(e.sports||[]).flatMap(({sport,group})=>[translations.hr.sportNames[sport],translations.en.sportNames[sport],translations.hr.sportGroups[group],translations.en.sportGroups[group],sport]));
  if(e.categories.includes('hypertrophy'))terms.push('bodybuilding','body building','bodibilding','izgradnja mišića');
  const search = normalizeSearch(query.value);
  if (!search) return true;
  const haystack = normalizeSearch(terms.join(' '));
  return relevance(exerciseSearchNames(e),haystack,search)>=0;
}

function results() {
  const list=data.filter(matches);
  if(query.value.trim())list.sort((a,b)=>exerciseSearchRank(b,query.value)-exerciseSearchRank(a,query.value));
  if(active==='sports'){
    // Show sport-specific technique before the supporting gym exercises.
    const dedicated=exercise=>exercise.sports?.some(entry=>entry.specific&&(!browseSection||entry.sport===browseSection));
    list.sort((a,b)=>Number(!!dedicated(b))-Number(!!dedicated(a)));
  }
  const breathingLinks=active==='sports'?'':breathing.searchLinks(query.value);
  $('#breathingMatches').hidden=!breathingLinks;
  $('#breathingMatches').innerHTML=breathingLinks;
  const painLinks=active==='sports'?'':painMap.searchLinks(query.value);
  $('#painMatches').hidden=!painLinks;
  $('#painMatches').innerHTML=painLinks;
  $('#guideSearchHeading').hidden=!(breathingLinks||painLinks);
  const anatomyLinks=active==='sports'?'':science.anatomySearch(query.value)+
    (query.value.trim()?functionalAtlas.searchLinks(query.value):'');
  $('#anatomyMatches').hidden=!anatomyLinks;$('#anatomyMatches').innerHTML=anatomyLinks;
  const researchLinks=active==='sports'?'':science.searchLinks(query.value);
  $('#researchMatches').hidden=!researchLinks;$('#researchMatches').innerHTML=researchLinks;
  $('#exerciseSearchHeading').hidden=!query.value.trim();
  const pages = Math.ceil(list.length/pageSize);
  resultPage = Math.max(0, Math.min(resultPage, pages-1));
  $('#count').textContent = list.length ? t('results')+' · '+list.length : t('empty');
  $('#pagination').hidden = pages <= 1;
  $('#previousPage').disabled = resultPage === 0;
  $('#nextPage').disabled = resultPage >= pages-1;
  $('#pageNumber').textContent = t('pageNumber')+' '+(resultPage+1)+' / '+pages;
  $('#cards').innerHTML = list.slice(resultPage*pageSize,(resultPage+1)*pageSize).map(e => `<button class="card" data-id="${safe(e.id)}">
    <img loading="lazy" src="${safe(e.media.image)}" alt="">
    ${e.media.animation?'<span class="motion-badge" aria-hidden="true">▶ 3D</span>':''}
    <strong>${safe(e.name[language])}</strong>
    <small>${safe(e.name[language==='en'?'hr':'en'])}</small>
    <span>${safe(t('muscles')[e.muscles.primary[0]])} · ${safe(e.equipment[language])} · ${t('levels')[e.difficulty]}</span>
    </button>`).join('');
}

function categoryHash(id){return ['flexibility','stretching'].includes(id)?'#'+id:'#category/'+id;}

function details(e) {
  const local = key => safe(e[key][language]);
  const list = key => e[key][language].map(line => `<li>${safe(line)}</li>`).join('');
  const muscles = key => e.muscles[key].map(id => {
    const names = e.muscles.names[id];
    return `<li>${safe(names[language])} · ${safe(names[language==='en'?'hr':'en'])} <em>${safe(names.latin)}</em></li>`;
  }).join('');
  dialog.innerHTML = `<button class="close" aria-label="${t('return')}" autofocus>${icon('close')}</button>
    <h2 id="exerciseTitle">${local('name')}</h2>
    <small>${e.categories.map(id => t('categoriesMap')[id]).join(' · ')}</small>
    ${movement.html(e)}
    <p>${local('description')}</p>
    <p>${t('equipment')}: ${local('equipment')} · ${t('level')}: ${t('levels')[e.difficulty]}</p>
    <h3>${t('instructions')}</h3><ol>${list('instructions')}</ol>
    <h3>${t('breathing')}</h3><p>${local('breathing')}</p>
    <h3>${t('mistakes')}</h3><ul>${list('commonMistakes')}</ul>
    ${['primary','secondary'].map(key => `<h3>${t(key==='primary'&&e.categories.includes('stretching')?'stretchTarget':key)}</h3><ul>${muscles(key)}</ul>`).join('')}
    <h3>${t('activation')}</h3><p>${local('muscleActivation')}</p>
    ${exerciseGuidance.html(e)}
    ${science.exerciseHTML(e)}
    ${e.sources?.length?'<h3>'+t('source')+'</h3><ul>'+e.sources.map(source=>'<li><a href="'+safe(source.url)+'" target="_blank" rel="noopener noreferrer">'+safe(source.label)+'</a></li>').join('')+'</ul>':''}
    <small>${t('aboutLead')}</small>`;
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.querySelectorAll('[data-related-exercise]').forEach(button=>button.onclick=()=>{
    details(data.find(item=>item.id===button.dataset.relatedExercise));
    dialog.querySelector('.close').focus({preventScroll:true});
  });
  dialog.showModal();
  movement.mount(e);
  dialog.scrollTop = 0;
}

function render() {
  functionalAtlas.suspend();
  const home = page === 'home';
  document.body.classList.toggle('home',home);
  document.body.classList.toggle('pain-page',page==='pain');
  $('#overview').hidden = !home;
  $('#groups').hidden = page !== 'groups';
  $('#breathingPage').hidden = page !== 'breathing';
  $('#painPage').hidden = page !== 'pain';
  $('#library').hidden = page !== 'library';
  $('#plannerPage').hidden = page !== 'planner';
  document.body.classList.toggle('planner-page',page==='planner');
  $('#sciencePage').hidden=!science.routes.includes(page);
  $('#contextSearch').hidden = page==='planner'||science.routes.includes(page);
  query.placeholder = home?t('journalSearch'):page==='breathing'?t('respirationUi').search:page==='pain'?t('painUi').search:t('search');
  query.setAttribute('aria-label',query.placeholder);
  $('h1').innerHTML = home ? `${t('title')}<br><span>${t('accent')}</span>` :
    page==='breathing'?t('respirationTitle'):
    active==='sports'?safe(t('sportNames')[browseSection]||t('sports')):
    trainingModules.includes(active) ? t('trainingTitles')[active] : science.title(page)||t(page);
  $('#trainingInfo').hidden = !['flexibility','stretching','sports'].includes(active);
  $('#trainingInfo').textContent=active==='sports'?t('sportIntro')[browseSection]||t('sportIntro').all:t('categoryDescriptions')[active]||'';
  const context=browseContext();
  document.title=(browseFamily?context.familyLabels[browseFamily]+' · ':
    browseSection?context.sectionLabels[browseSection]+' · ':'')+(science.title(active)||t(active))+' | Fitness Library';
  navigation.themeLabel();
  syncNavigation();
  if(page==='breathing')breathing.render(breathingSelection);
  else breathing.suspend();
  if(page==='planner')planner.render();
  else planner.suspend();
  if(page==='pain')painMap.render(painSelection);
  training.suspend();
  if(science.routes.includes(page))science.render(page,location.hash.split('/')[1]);
  if (page === 'library') {
    renderBrowse();
    results();
  }
  if (page === 'groups' && anatomy) renderAnatomy();
}

function clearFilters() {
  resultPage = 0;
  for (const key of filters) $('#'+key).value = '';
}

function navigate(hash, preserveFilters=false) {
  const legacyCode=hash.startsWith('#workout=')?hash.slice(9):'';
  const [path,value,family] = hash.slice(1).split('/');
  const route = legacyCode?'planner':path === 'anatomy' ? 'groups' : path;
  if (route === 'about' || route === 'banner') return;
  // Only an actual catalogue consumer should block on the exercise records.
  const independent=!route||route==='home'||(route==='groups'&&['atlas','explorer','functional'].includes(value));
  if(!independent&&!data.length){
    catalogueReady().then(ready=>{
      if(ready&&location.hash===hash)navigate(hash,preserveFilters);
    });
    return;
  }
  active = navModules.includes(route) ? route : ['category','muscle'].includes(route) ? 'library' : 'home';
  page = ['groups','home','breathing','pain','planner',...science.routes].includes(active) ? active : 'library';
  if(route==='groups'&&['muscles','atlas','tendons'].includes(value)){
    explore.detailed=value==='atlas';
    explore.tendons=value==='tendons';
    explore.muscle=value==='tendons'?(['quadTendon','distalBiceps','distalTriceps','achilles'].includes(family)?family:'achilles'):value==='muscles'&&family&&(faces.front[family]||faces.rear[family])&&family!=='neutral'&&!['quadTendon','distalBiceps','distalTriceps','achilles'].includes(family)?family:'chest';
    explore.exercise=null;
    explore.zoom=1;
    if(value==='atlas'&&!functionalAtlas.returning()){atlas.tissue='all';if(family){try{atlas.query=decodeURIComponent(family);}catch{atlas.query='';}atlas.area=atlas.side='';atlas.chosen=null;}}
    if(value==='muscles')body3D.focus();
  }
  breathingSelection = route==='breathing'?value||'':'';
  painSelection = route==='pain'?value||'':'';
  const context=browseContext();
  browseSection=['library','sports'].includes(route)&&Object.hasOwn(context.sections,value)&&context.sectionCounts[value]?value:'';
  const families=browseContext().familyCounts;
  browseFamily=browseSection&&context.sections[browseSection].includes(family)&&families[family]?family:'';
  if (!preserveFilters) {
    clearFilters();
    query.value = '';
  } else resultPage = 0;
  if (trainingModules.includes(active)) $('#category').value = active;
  if (route === 'category' || route === 'muscle') $('#'+route).value = value;
  render();
  if(page==='planner')planner.route(legacyCode?'import':value,legacyCode||family||'');
  window.scrollTo(0,0);
}

function navigateBrowse(hash) {
  const preserveFilters=page==='library'&&(active==='sports')===hash.startsWith('#sports');
  if (location.hash !== hash) history.pushState(null,'',hash);
  navigate(hash,preserveFilters);
}

function search() {
  if(page==='breathing'){
    breathing.filter();
    return;
  }
  if(page==='pain'){
    painMap.filter();
    return;
  }
  if (page !== 'library') {
    history.pushState(null,'','#library');
    navigate('#library',true);
  } else results();
}

async function globalSearch(value) {
  if(dialog.open)dialog.close();
  if(location.hash!=='#library')history.pushState(null,'','#library');
  if(!data.length){
    const ready=await catalogueReady();
    if(!ready||location.hash!=='#library')return;
  }
  navigate('#library');
  query.value=value;
  results();
  $('#libraryResults').scrollIntoView({block:'start'});
  query.focus({preventScroll:true});
}

all('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
all('button[lang]').forEach(button => button.onclick = () => {
  language = button.lang;
  try { localStorage.setItem('fitness.language',language); } catch {}
  translate();
});
navigation.init();
$('#sectionSelect').onchange = event => navigateBrowse(browseContext().hash(event.target.value));
$('#movementSelect').onchange = event => navigateBrowse(browseContext().hash(browseSection,event.target.value));
document.addEventListener('keydown',event => {
  if (document.querySelector('dialog[open]')) return;
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    navigation.openSearch();
  }
});
document.addEventListener('click',event => {
  const link = event.target.closest('a');
  if (!link) return;
  if (link.hasAttribute('data-browse') && !event.ctrlKey && !event.metaKey &&
      !event.shiftKey && !event.altKey && event.button === 0) {
    event.preventDefault();
    const browseContainer = link.closest('#browseSections,#movementLinks');
    const hash = link.hash;
    navigation.close();
    navigateBrowse(hash);
    if (browseContainer) {
      // The menu is recreated after navigation. Restore focus to its active link.
      browseContainer.querySelector('a[href="'+hash+'"]')?.focus({preventScroll:true});
    } else $('h1').focus({preventScroll:true});
    return;
  }
  if(link.closest('#siteHeader'))navigation.close();
  if (link.hash === location.hash) navigate(link.hash);
});
window.onhashchange = () => {
  if (dialog.open) dialog.close();
  navigation.close();
  navigate(location.hash);
  if (!['#about','#banner'].includes(location.hash)) $('h1').focus({preventScroll:true});
};
query.oninput = () => { resultPage=0; if (page === 'library') results(); else if(page==='breathing')breathing.filter(); else if(page==='pain')painMap.filter(); };
$('#contextSearch').onsubmit = event => {
  event.preventDefault();
  if(page==='home'){globalSearch(query.value.trim());return;}
  search();
  $(page==='breathing'?'#breathExercises':page==='pain'?'#painRegions':'#count')?.scrollIntoView({block:'nearest'});
};
$('.filters').onchange = () => {
  resultPage = 0;
  if (active!=='sports'&&!/^#library(?:\/|$)/.test(location.hash)) {
    active = 'library';
    history.replaceState(null,'','#library');
  }
  render();
};
$('#reset').onclick = () => {
  clearFilters();
  query.value = '';
  if (active==='sports'||(active==='library'&&browseSection)) render();
  else {
    history.replaceState(null,'','#library');
    navigate('#library');
  }
};
$('#cards').onclick = event => {
  const button = event.target.closest('button');
  if (button) details(data.find(e => e.id === button.dataset.id));
};
function changePage(delta){
  resultPage += delta;
  results();
  $('#cards').querySelector('.card')?.focus({preventScroll:true});
  $('#count').scrollIntoView({block:'start'});
}
$('#previousPage').onclick = () => changePage(-1);
$('#nextPage').onclick = () => changePage(1);
dialog.onclose = () => {if(!dialog.open) movement.stopDialog();};
dialog.onclick = event => {
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
};

translate();
science.load();
async function loadJSON(file) {
  const response = await fetch('./data/'+file+'.json');
  if (!response.ok) throw Error(response.status);
  return response.json();
}
loadJSON('anatomy').then(payload => {
  anatomy = payload;
  if (page === 'groups') renderAnatomy();
  if (page === 'library'&&query.value)results();
}).catch(error => {
  console.error(error);
  $('#groups').textContent = t('error');
});
let catalogueRequest;
function catalogueReady(){
  return catalogueRequest??=loadJSON('exercises').then(payload=>{
    data=payload.exercises;
    menuCounts=exerciseMenuCounts(data);
    sportsCounts=sportMenuCounts(data);
    planner.setCatalogue(data);
    training.load();
    catalogueLabels();
    return true;
  }).catch(error=>{
    catalogueRequest=null;
    console.error(error);
    $('#error').hidden=false;
    return false;
  });
}
navigate(location.hash);
// Lightweight breathing text is searchable globally; 3D assets load on entry.
breathing.load().then(()=>{
  if(page==='library'&&query.value)results();
}).catch(()=>{});
painMap.load().then(()=>{
  if(page==='library'&&query.value)results();
}).catch(()=>{});
