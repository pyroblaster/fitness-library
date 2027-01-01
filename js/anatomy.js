// Original bilateral schematic. Paths describe the viewer's left half.
const contour = 'M100 6 Q81 5 82 29 L84 37 90 45 89 53 73 60 Q48 60 46 86 L37 123 Q28 137 24 164 L19 182 9 193 Q5 199 12 196 L17 192 11 212 Q14 218 22 209 L29 195 30 180 Q47 152 51 130 L63 103 72 146 66 181 Q57 211 66 253 L73 284 Q69 312 73 334 L81 379 77 395 68 406 Q65 413 85 411 L96 404 94 384 96 337 93 296 99 222 100 216';
const shared = {
  shoulders:'M71 61Q47 59 46 91Q52 84 61 85Q64 72 71 61Z',
  neutral:[
    'M90 45L89 53 73 60 98 68Z',
    'M48 91L37 124 48 129 61 91Z',
    'M37 125Q26 142 22 177L29 180 49 130Z',
    'M68 184Q55 219 74 280L83 291 94 278 99 218Z',
    'M75 299Q68 319 82 380L92 381 94 312 91 299Z'
  ]
};
const front = {
  ...shared,
  chest:'M98 73Q83 65 72 63L61 86Q69 104 96 98Q100 88 98 73Z',
  biceps:'M50 89Q56 84 61 87Q59 108 44 124Q39 114 50 89Z',
  forearms:'M48 128Q36 128 33 142L25 177Q44 153 48 128Z',
  core:[
    'M70 101L83 109 81 146 91 172 72 159 73 143Z',
    'M98 102L86 105 85 120 98 118Z',
    'M98 121L85 123 85 138 98 136Z',
    'M98 139L85 141 87 154 98 154Z',
    'M98 157L88 157 98 185Z'
  ],
  hipFlexors:'M72 164 Q87 171 94 194L90 205Q71 186 72 164Z',
  quadriceps:[
    'M68 188Q79 215 78 261Q58 231 68 188Z',
    'M71 191Q92 213 85 272Q77 251 71 191Z',
    'M96 226Q97 265 90 277Q81 275 96 226Z'
  ],
  adductors:'M93 204Q100 217 98 247L91 260Q88 234 93 204Z',
  tibialis:'M91 303Q94 333 91 376L85 375Q82 339 91 303Z',
  serratus:'M64 98L71 103 69 114 76 117 72 125 76 130 69 138 65 124Z'
};
const rear = {
  ...shared,
  upperBack:'M99 48L89 51 68 62 91 83 99 122Z',
  triceps:'M49 89L61 86Q60 102 49 125L42 117Z',
  wristExtensors:'M45 129Q38 130 33 144L25 178 31 173Q43 150 45 129Z',
  back:'M64 87Q79 98 88 87L98 127 96 154Q68 136 64 87Z',
  glutes:'M70 171Q81 166 98 182L98 211Q86 223 65 209Z',
  hamstrings:[
    'M65 213Q77 222 81 221L77 279Q65 243 65 213Z',
    'M83 221L98 215Q96 263 89 280Q80 258 83 221Z'
  ],
  calves:[
    'M75 297Q86 311 81 344Q66 335 75 297Z',
    'M90 296Q102 332 86 348Q80 329 90 296Z'
  ]
};
front.quadTendon='M76 269L90 269 88 283 79 283Z';
front.distalBiceps='M44 118L50 119 46 136 42 134Z';
rear.achilles='M81 342L89 342 91 387 85 387Z';
rear.distalTriceps='M43 112L52 114 48 129 42 128Z';
const faces = {front,rear};
const explore = {muscle:'chest', three:true, tendons:false,view:'both',zoom:1,exercise:null};
let anatomy;
function profiles() {
  return explore.tendons ? anatomy.tendons : anatomy.muscles;
}
function fallbackToMap() {
  explore.three=false;
  explore.failed=true;
  explore.zoom=1;
  if(page==='groups') renderAnatomy();
}

function regionId(e,id) {
  // Some records share a group ID but name different muscles.
  const latin = e.muscles.names[id]?.latin;
  if (id === 'arms') return latin?.includes('triceps') ? 'triceps' : latin?.includes('biceps') ? 'biceps' : id;
  if (id === 'legs') return latin?.includes('quadriceps') ? 'quadriceps' : latin?.includes('ischiocrurales') ? 'hamstrings' : id;
  return id;
}
function regions(e,role) {
  return e.muscles[role].map(id => regionId(e,id));
}

function bodyFigure(side) {
  const paths = Object.entries(faces[side]).map(([id,shapes]) => {
    if(anatomy.tendons[id] && !explore.tendons) return '';
    const title = profiles()[id]?.[language];
    return `<g ${title ? `data-region="${id}"><title>${safe(title)}</title>` : '>'}
      ${[shapes].flat().map(d => `<path d="${d}"/>`).join('')}</g>`;
  }).join('');
  const half = `<path d="${contour}Z" fill="url(#${side}-skin)" stroke="none"/>${paths}`;
  return `<figure data-side="${side}"><svg aria-hidden="true" viewBox="0 0 200 420">
    <defs>${[['skin','#35404b','#788697'],['base','#4f5c69','#c3ced7'],['lime','#639712','#ceff65'],['blue','#16739d','#68d7ff'],['gold','#e59426','#ffeb91']].map(([key,a,b]) =>
      `<linearGradient id="${side}-${key}" x2="95%" y2="30%"><stop stop-color="${a}"/><stop offset=".52" stop-color="${b}"/><stop offset="1" stop-color="${a}"/></linearGradient>`).join('')}</defs>
    ${half}<g transform="translate(200 0) scale(-1 1)">${half}</g>
    <path d="M100 6Q74 7 87 40L95 48H105L113 40Q126 7 100 6Z" fill="url(#${side}-skin)"/>
    </svg><figcaption>${t(side)}</figcaption></figure>`;
}

function paintMap() {
  const e = explore.exercise;
  all('[data-side]').forEach(figure => {
    const side = figure.dataset.side;
    figure.hidden = explore.view !== 'both' && explore.view !== side;
    figure.querySelectorAll('[data-region]').forEach(el => {
      const id = el.dataset.region;
      const primary = e ? regions(e,'primary').includes(id) : id === explore.muscle;
      const secondary = e && regions(e,'secondary').includes(id);
      const color = explore.tendons ? (primary?'gold':'base') : primary ? 'lime' : secondary ? 'blue' : 'base';
      el.setAttribute('fill',`url(#${side}-${color})`);
      el.classList.toggle('marked',primary || secondary);
    });
  });
  all('[data-view]').forEach(el => el.setAttribute('aria-pressed',el.dataset.view === explore.view));
  if(explore.three) body3D.refresh();
  $('#figures').style.setProperty('--zoom',explore.zoom);
  $('#larger').disabled = explore.zoom >= (explore.three?4:2);
  $('#smaller').disabled = explore.zoom <= 1;
}

function selectMuscle(id,focus=true) {
  if(!profiles()[id]) {
    if(!anatomy.tendons[id]) return;
    explore.tendons=true;
    explore.muscle=id;
    explore.exercise=null;
    renderAnatomy();
    return;
  }
  if(explore.three && explore.view!=='both') explore.view=front[id]?'front':'rear';
  explore.muscle = id;
  explore.exercise = null;
  if (explore.view !== 'both' && !faces[explore.view][id]) explore.view = front[id] ? 'front' : 'rear';
  if(explore.three && focus) body3D.focus();
  $('#region').value = id;
  renderMuscle();
}
function renderMuscle() {
  const id = explore.muscle;
  const m = profiles()[id];
  const related = data.filter(e => ['primary','secondary'].some(role => regions(e,role).includes(id)));
  const other = language === 'hr' ? 'en' : 'hr';
  $('#profile').innerHTML = `<small>${safe(m.location[language])}</small>
    <h2>${safe(m[language])}</h2><p lang="${other}">${safe(m[other])}</p>
    <em lang="la">${safe(m.latin)}</em>
    <h3>${t('action')}</h3><p>${safe(m.action[language])}</p>
    <a class="source" href="${safe(m.url || anatomy.sources[m.source])}" target="_blank" rel="noopener">${t('source')} · ${m.url ? "AAOS OrthoInfo" : "Anatomy &amp; Physiology"} ↗</a>
    ${explore.tendons ? `<h3>${t('connected')}</h3>
      <button class="linked" data-linked="${m.muscle}">${safe(anatomy.muscles[m.muscle][language])} ${icon('arrow')}</button>
      <small>${id==='achilles' && explore.three ? t('gold') : t('approximate')}</small>` : ''}
    ${explore.tendons ? '' : `<details class="anatomy-section" open><summary>${science.l('Anatomy')}</summary>${science.muscleHTML(id)}</details><details class="anatomy-section"><summary>${science.l('Exercises')} (${related.length})</summary><h3>${t('related')} (${related.length})</h3>
    <label class="anatomy-role-filter">${science.l('Muscle role')}<select id="anatomyRole"><option value="">${science.l('All roles')}</option><option value="primary">${t('primaryRole')}</option><option value="secondary">${t('secondaryRole')}</option></select></label><div id="anatomyRelated"></div>
    ${related.length ? `<a class="libraryLink" href="#muscle/${id}">${t('viewLibrary')} ${icon('arrow')}</a>` : ''}</details><details class="anatomy-section"><summary>${science.l('Evidence')}</summary>${science.muscleEvidence(id)}</details>`}`;
  if(!explore.tendons){
    const select=$('#anatomyRole');
    const paint=()=>{
      const list=related.filter(e=>!select.value||(regions(e,'primary').includes(id)?'primary':'secondary')===select.value);
      $('#anatomyRelated').innerHTML=list.slice(0,12).map(e=>{
        const role=regions(e,'primary').includes(id)?'primary':'secondary';
        return `<div class="related"><button data-open="${safe(e.id)}">${safe(e.name[language])}
          <span class="${role}">${t(role+'Role')}</span></button>
          <button data-map="${safe(e.id)}" aria-pressed="false" aria-label="${t('showMap')} · ${safe(e.name[language])}" title="${t('showMap')}">${icon('groups')}</button></div>`;
      }).join('')||'<p>'+t('empty')+'</p>';
      updateLegend();
    };
    select.onchange=paint;paint();
  }else updateLegend();
}

function updateLegend() {
  const e = explore.exercise;
  all('[data-map]').forEach(btn => btn.setAttribute('aria-pressed',btn.dataset.map === e?.id));
  $('#legend').innerHTML = e ? `<strong>${safe(e.name[language])}</strong>` +
    ['primary','secondary'].map(role => `<p><b class="${role}">${t(role)}:</b> ${regions(e,role).map(id => safe(anatomy.muscles[id]?.[language] || t('muscles')[id])).join(', ')}</p>`).join('')
    : `<b class="${explore.tendons?'gold':'primary'}">${t(explore.tendons?'selectedTendon':'selected')}:</b> ${safe(profiles()[explore.muscle][language])}`;
  paintMap();
}

// The same viewport controls are used by both anatomical models.
let expandedAnatomyStage=null;
function closeExpandedAnatomy(){
  if(!expandedAnatomyStage)return;
  expandedAnatomyStage.classList.remove('anatomy-expanded');
  expandedAnatomyStage=null;
  document.documentElement.classList.remove('anatomy-scroll-lock');
}
function setupAnatomyViewport(stage,zoom){
  const button=document.createElement('button');
  button.type='button';
  button.className='anatomy-fullscreen';
  const expanded=()=>document.fullscreenElement===stage||expandedAnatomyStage===stage;
  const sync=()=>{
    const active=expanded();
    button.textContent=active?'↙':'⛶';
    button.title=t(active?'exitFullscreen':'fullscreen');
    button.setAttribute('aria-label',button.title);
    button.setAttribute('aria-pressed',active);
  };
  stage.append(button);
  sync();
  button.onclick=async()=>{
    if(document.fullscreenElement===stage)await document.exitFullscreen();
    else if(expandedAnatomyStage===stage)closeExpandedAnatomy();
    else{
      try{
        if(!stage.requestFullscreen)throw Error('Fullscreen unavailable');
        await stage.requestFullscreen();
      }catch{
        if(!stage.isConnected)return;
        expandedAnatomyStage=stage;
        stage.classList.add('anatomy-expanded');
        document.documentElement.classList.add('anatomy-scroll-lock');
      }
    }
    sync();
  };
  stage.addEventListener('wheel',event=>{
    if(!event.deltaY||event.ctrlKey)return;
    event.preventDefault();
    const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?stage.clientHeight:1);
    zoom(Math.exp(-Math.max(-240,Math.min(240,delta))*.003));
  },{passive:false});
  // Sync native Escape and browser fullscreen transitions.
  const controller=new AbortController();
  document.addEventListener('fullscreenchange',sync,{signal:controller.signal});
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&expandedAnatomyStage===stage){closeExpandedAnatomy();sync();button.focus();}
  },{signal:controller.signal});
  const observer=new MutationObserver(()=>{
    if(!stage.isConnected||stage.closest('[hidden]')){
      if(expandedAnatomyStage===stage)closeExpandedAnatomy();
      if(document.fullscreenElement===stage)document.exitFullscreen().catch(()=>{});
      controller.abort();observer.disconnect();
    }
  });
  observer.observe($('#groups'),{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  return button;
}

function renderAnatomy() {
  const root = $('#groups');
  if(['#groups/explorer','#groups/explorer/walk','#groups/explorer/run','#groups/explorer/rise'].includes(location.hash))return functionalAtlas.mount(root,true);
  if(location.hash.startsWith('#groups/functional')){
    root.onclick=null;
    root.innerHTML=atlasTabs('functional')+'<div class="fa-content"></div>';
    return functionalAtlas.mount(root.querySelector('.fa-content'));
  }
  if(explore.detailed) return renderAtlas(root);
  root.innerHTML = `${atlasTabs()}<div class="atlas">
    <div class="tools modes" role="group" aria-label="${t('layer')}">
      <button data-layer="muscle" aria-pressed="${!explore.tendons}">${t('layerMuscles')}</button>
      <button data-layer="tendon" aria-pressed="${explore.tendons}">${t('layerTendons')}</button>
      <button data-mode="3" aria-pressed="${explore.three}">3D</button>
      <button data-mode="2" aria-pressed="${!explore.three}">2D</button></div>
    <div class="tools">${(explore.three?['front','rear']:['both','front','rear']).map(side => `<button data-view="${side}">${t(side)}</button>`).join('')}
      ${explore.three?`<button id="reset3d" aria-label="${t('resetView')}" title="${t('resetView')}">↺</button>`:''}
      <button id="smaller" aria-label="${t('zoomOut')}">−</button><button id="larger" aria-label="${t('zoomIn')}">+</button></div>
    <div id="stage" ${explore.three?'':'hidden'}><span role="status">${t('loading3d')}</span></div>
    <div class="viewport" ${explore.three?'hidden':''} tabindex="0" role="region" aria-label="${t('groupInfo')}"><div id="figures">${bodyFigure('front')}${bodyFigure('rear')}</div></div>
    <div id="legend" aria-live="polite"></div><small>${explore.three?t('rotate'):t('schematic')} ${explore.failed?t('error3d'):''}</small>
    ${explore.three?`<small class="credit">${t('educational')} <a href="https://github.com/Charleeh/ecorche">Écorché</a> · <a href="assets/CC-BY-SA-4.0.txt">CC BY-SA 4.0</a> · <a href="assets/ECORCHE-ATTRIBUTION.md">BodyParts3D © DBCLS &amp; Z-Anatomy · Gauthier Kervyn</a></small>`:''}
    </div><div class="info"><label for="region">${t(explore.tendons?'chooseTendon':'choose')}</label>
    <select id="region">${Object.entries(profiles()).map(([id,m]) => `<option value="${id}">${safe(m[language])}</option>`).join('')}</select>
    <div id="profile"></div></div>`;
  $('#region').onchange = event => selectMuscle(event.target.value);
  $('#region').value = explore.muscle;
  if(explore.three){
    const stage=$('#stage');
    const zoom=factor=>{
      explore.zoom=Math.max(1,Math.min(4,explore.zoom*factor));
      paintMap();
    };
    setupAnatomyViewport(stage,zoom);
    const controls=document.createElement('div');
    controls.className='tools camera overview-fullscreen-tools';
    controls.innerHTML=`<button aria-label="${t('zoomOut')}" data-fullscreen-zoom=".75">−</button><button aria-label="${t('zoomIn')}" data-fullscreen-zoom="1.35">+</button><button aria-label="${t('resetView')}" data-fullscreen-reset>↺</button>`;
    controls.onclick=event=>{
      const button=event.target.closest('button');
      if(!button)return;
      if(button.hasAttribute('data-fullscreen-reset')){explore.zoom=1;body3D.focus();paintMap();}
      else zoom(+button.dataset.fullscreenZoom);
    };
    stage.append(controls);
    body3D.mount(stage).then(()=>stage.querySelector('span').remove()).catch(error=>{
      console.warn(error);
      if(stage.isConnected) fallbackToMap();
    });
  }
  root.onclick = event => {
    const el = event.target.closest('button,[data-region]');
    if (!el) return;
    if(el.dataset.atlas) return switchAtlas(true);
    const {view,region,open,map} = el.dataset;
    const {layer,mode,linked}=el.dataset;
    if(layer || mode || linked){
      if(layer || linked){
        explore.tendons=layer==='tendon';
        explore.muscle=linked || (explore.tendons?'achilles':'chest');
        explore.exercise=null;
      }
      if(mode) {
        explore.three=mode==='3';
        explore.failed=false;
      }
      explore.view='both';
      explore.zoom=explore.three && explore.tendons ? 1.5 : 1;
      body3D.focus();
      renderAnatomy();
      const target=linked?'#region':mode?'[data-mode="'+mode+'"]':'[data-layer="'+layer+'"]';
      $(target).focus({preventScroll:true});
      if(linked && mobile.matches) $('.atlas').scrollIntoView();
      return;
    }
    if (region) return selectMuscle(region);
    if (open) return details(data.find(e => e.id === open));
    if (map) {
      explore.exercise = explore.exercise?.id === map ? null : data.find(e => e.id === map);
      explore.view = 'both';
      updateLegend();
      if (mobile.matches) $('.atlas').scrollIntoView();
      return;
    }
    if(el.id==='reset3d'){
      explore.zoom=1;
      explore.view='both';
      body3D.focus();
    }
    if (view) {
      if(explore.three) {
        body3D.face(view);
        body3D.zoom();
      }
      explore.view = view;
      if (view !== 'both' && !explore.exercise && !faces[view][explore.muscle]) {
        selectMuscle(explore.tendons ? (view==='front'?'quadTendon':'achilles') : (view==='front'?'chest':'upperBack'));
      }
    }
    if (el.id === 'larger') explore.zoom = Math.min(explore.three?4:2,explore.zoom+.5);
    if (el.id === 'smaller') explore.zoom = Math.max(1,explore.zoom-.5);
    if(explore.three && ['larger','smaller'].includes(el.id)) body3D.zoom();
    paintMap();
    const box = $('.viewport');
    box.scrollLeft = (box.scrollWidth - box.clientWidth)/2;
  };
  renderMuscle();
}
