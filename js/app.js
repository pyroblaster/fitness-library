const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const icons = {
  home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  groups:'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M9 9 4 11 2 19M15 9 20 11 22 19M7 13 9 21H15L17 13M12 9V17',
  library:'M8 5H4V22H20V5H16M8 3H16V7H8ZM8 12H16M8 16H13',
  stability:'M12 3V21M6 21H18M3 6H21M5 6 1 15Q5 19 9 15ZM19 6 15 15Q19 19 23 15Z',
  mobility:'M13 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 11 9 7 14 9 17 12 22 10M13 9 9 15 15 16 17 22M9 15 6 20H2',
  strength:'M2 12H5M8 12H16M19 12H22M5 6H8V18H5ZM16 6H19V18H16ZM2 9V15M22 9V15',
  hypertrophy:'M3 18 5 7 9 3 12 5 10 8 8 7 8 13Q12 9 15 13Q20 9 22 16Q17 24 3 18Z',
  isometric:'M2 7 12 2 22 7 12 12ZM2 12 12 17 22 12M2 17 12 22 22 17',
  endurance:'M3 14a9 9 0 1 0 18 0 9 9 0 1 0-18 0M10 1H14M12 5V1M12 14 16 10M19 7 21 5',
  search:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M15 15 21 21',
  menu:'M3 5H21M3 12H21M3 19H21',
  arrow:'M3 12H21M14 5 21 12 14 19',
  close:'M5 5 19 19M5 19 19 5'
};
const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[key]}"/></svg>`;
const safe=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
let language = 'hr';
try { if (localStorage.getItem('fitness.language') === 'en') language = 'en'; } catch {}
const t = key => translations[language][key];
const query = $('#query');
const dialog = $('dialog');
const modules = ['groups','library','stability','mobility'];
const descriptions = ['groupInfo','libraryInfo','stableInfo','mobileInfo'];
const filters = ['muscle','category','equipment','level'];
const mobile = matchMedia('(max-width: 760px)');
let data = [];
let page = 'home';
let active = 'home';
const pageSize = 24;
let resultPage = 0;

function translate() {
  document.documentElement.lang = language;
  all('[data-text]').forEach(el => el.textContent = t(el.dataset.text));
  all('[data-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.label)));
  all('button[lang]').forEach(el => el.setAttribute('aria-pressed',el.lang === language));
  query.placeholder = t('search');
  $('nav').innerHTML = ['home',...modules].map(id =>
    `<a href="#${id}">${icon(id)}${t(id)}</a>`).join('');
  $('#modules').innerHTML = modules.map((id,i) =>
    `<a href="#${id}"><span class="art"></span><div><strong>${t(id)}</strong>
      <small>${t(descriptions[i])}</small>${icon('arrow')}</div></a>`).join('');
  const categories = Object.keys(t('categoriesMap')).filter(id => data.some(e => e.categories.includes(id)));
  $('#categories').innerHTML = categories.map(id =>
    `<a href="#category/${id}" class="${id}" title="${safe(t('categoryDescriptions')[id])}">${icon(id)}${t('categoriesMap')[id]}</a>`).join('');
  const ids = [...new Set(data.flatMap(e => [...e.muscles.primary,...e.muscles.secondary,...regions(e,'primary'),...regions(e,'secondary')]))];
  const muscles = Object.fromEntries(ids.map(id => [id,t('muscles')[id] || id]));
  options('muscle', 'allGroups', {upper:t('upperBody'),lower:t('lowerBody'),full:t('fullBody'),...muscles});
  options('category','allCategories',Object.fromEntries(categories.map(id => [id,t('categoriesMap')[id]])));
  const equipment = Object.fromEntries(data.flatMap(e => {
    const english = e.equipment.en.split(' + ');
    const localized = e.equipment[language].split(' + ');
    return english.map((name,i) => [name,localized[i]]);
  }));
  options('equipment','allEquipment',equipment);
  options('level','allLevels',Object.fromEntries(data.map(e => [e.difficulty,t('levels')[e.difficulty]])));
  render();
}

function options(id, label, entries) {
  const select = $('#'+id);
  const old = select.value;
  select.replaceChildren(new Option(t(label),''));
  for (const [value,name] of Object.entries(entries)) select.add(new Option(name,value));
  if (Object.hasOwn(entries,old)) select.value = old;
}

const normalizeSearch = value => String(value).toLowerCase().normalize('NFD')
  .replace(/\p{Diacritic}/gu,'').replace(/đ/g,'d').replace(/[^a-z0-9]+/g,' ').trim();
function matches(e) {
  const muscles = [...e.muscles.primary,...e.muscles.secondary];
  const group = $('#muscle').value;
  const regions = {upper:['chest','shoulders','arms','biceps','triceps','back','upperBack','forearms'],
    arms:['arms','biceps','triceps'],
    lower:['legs','quadriceps','hamstrings','calves','glutes','hipFlexors']};
  if (group && !(group === 'full' ? muscles.length >= 4 :
    muscles.some(id => (regions[group] || [group]).includes(id) || regionId(e,id) === group))) return false;
  if ($('#category').value && !e.categories.includes($('#category').value)) return false;
  if ($('#equipment').value && !e.equipment.en.split(' + ').includes($('#equipment').value)) return false;
  if ($('#level').value && e.difficulty !== $('#level').value) return false;
  const terms = [e.name,e.summary,e.description,e.equipment,...Object.values(e.muscles.names)]
    .flatMap(item => Object.values(item));
  terms.push(...muscles,...muscles.map(id => t('muscles')[id]),...e.categories.flatMap(id =>
    [translations.hr.categoriesMap[id],translations.en.categoriesMap[id]]));
  const search = normalizeSearch(query.value);
  if (!search) return true;
  const haystack = normalizeSearch(terms.join(' '));
  return search.split(' ').every(word => haystack.includes(word));
}

function results() {
  const list = data.filter(matches);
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
    ${['primary','secondary'].map(key => `<h3>${t(key)}</h3><ul>${muscles(key)}</ul>`).join('')}
    <h3>${t('activation')}</h3><p>${local('muscleActivation')}</p><small>${t('aboutLead')}</small>`;
  $('.close').onclick = () => dialog.close();
  dialog.showModal();
  movement.mount(e);
  dialog.scrollTop = 0;
}

function render() {
  const home = page === 'home';
  document.body.classList.toggle('home',home);
  $('#overview').hidden = !home;
  $('#groups').hidden = page !== 'groups';
  $('#library').hidden = page !== 'library';
  $('h1').innerHTML = home ? `${t('title')}<br><span>${t('accent')}</span>` : t(page);
  document.title = t(active)+' | Fitness Library';
  all('nav a').forEach(link => {
    if (link.hash === '#'+active) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  if (page === 'library') results();
  if (page === 'groups' && anatomy) renderAnatomy();
}

function clearFilters() {
  resultPage = 0;
  for (const key of filters) $('#'+key).value = '';
}

function navigate(hash) {
  const [path,value] = hash.slice(1).split('/');
  const route = path === 'anatomy' ? 'groups' : path;
  if (route === 'about' || route === 'banner') return;
  active = modules.includes(route) ? route : ['category','muscle'].includes(route) ? 'library' : 'home';
  page = ['groups','home'].includes(active) ? active : 'library';
  clearFilters();
  query.value = '';
  if (['stability','mobility'].includes(active)) $('#category').value = active;
  if (route === 'category' || route === 'muscle') $('#'+route).value = value;
  render();
  window.scrollTo(0,0);
}

function search() {
  if (page !== 'library') {
    history.pushState(null,'','#library');
    active = page = 'library';
    clearFilters();
    render();
  } else results();
}

function menu(open, restore = true) {
  $('#rail').inert = mobile.matches && !open;
  $('main').inert = open;
  $('#shade').hidden = !open;
  $('#menu').setAttribute('aria-expanded',open);
  if (open) $('nav a').focus();
  else if (restore) $('#menu').focus();
}

all('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));
all('button[lang]').forEach(button => button.onclick = () => {
  language = button.lang;
  try { localStorage.setItem('fitness.language',language); } catch {}
  translate();
});
$('#menu').onclick = () => menu(true);
$('#shade').onclick = () => menu(false);
mobile.onchange = () => menu(false,false);
$('#find').onclick = () => query.focus();
document.addEventListener('keydown',event => {
  if (dialog.open) return;
  if (event.key === 'Escape' && !$('#shade').hidden) menu(false);
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    menu(false,false);
    query.focus();
  }
});
document.addEventListener('click',event => {
  const link = event.target.closest('a');
  if (!link) return;
  menu(false,false);
  if (link.hash === location.hash) navigate(link.hash);
});
window.onhashchange = () => {
  if (dialog.open) dialog.close();
  navigate(location.hash);
  if (!['#about','#banner'].includes(location.hash)) $('h1').focus({preventScroll:true});
};
query.oninput = () => { resultPage=0; if (page === 'library') results(); };
$('form').onsubmit = event => {
  event.preventDefault();
  search();
  $('#count').scrollIntoView({block:'nearest'});
};
$('.filters').onchange = () => {
  resultPage = 0;
  if (location.hash !== '#library') {
    active = 'library';
    history.replaceState(null,'','#library');
  }
  render();
};
$('#reset').onclick = () => {
  history.replaceState(null,'','#library');
  navigate('#library');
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
dialog.onclose = () => {if(!dialog.open) movement.stop();};
dialog.onclick = event => {
  const box = dialog.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) dialog.close();
};

menu(false,false);
translate();
async function loadJSON(file) {
  const response = await fetch('./data/'+file+'.json');
  if (!response.ok) throw Error(response.status);
  return response.json();
}
loadJSON('anatomy').then(payload => {
  anatomy = payload;
  if (page === 'groups') renderAnatomy();
}).catch(error => {
  console.error(error);
  $('#groups').textContent = t('error');
});
loadJSON('exercises').then(payload => {
  data = payload.exercises;
  translate();
  navigate(location.hash);
}).catch(error => {
  console.error(error);
  $('#error').hidden = false;
});
