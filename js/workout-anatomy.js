// Planner analysis UI. The draft stays owned by planner.js, while analysis
// settings have an independent localStorage record and are never exported.
const workoutAnatomy=(()=>{
  const storageKey='fitness.analysis.v1';
  const ids=[...new Set(Object.keys(faces.front).concat(Object.keys(faces.rear)))].filter(id=>
    !['neutral','quadTendon','distalBiceps','distalTriceps','achilles'].includes(id));
  const colors={
    untargeted:'#89939e',low:'#3997d5',within:'#49b778',high:'#ed9a2c',above:'#e45362',
    unconfigured:'#9c81cf',secondaryOnly:'#7897aa',other:'#9c81cf',unknown:'#89939e',noSets:'#89939e'
  };
  const stateCodes={untargeted:4,low:5,within:6,high:7,above:8,unconfigured:9,secondaryOnly:10,other:9,unknown:4,noSets:4};
  const ui=key=>t('analysisUi')[key];
  const root=()=>$('#workoutAnatomy');
  const fmt=n=>n===null||n===undefined?'–':new Intl.NumberFormat(language==='hr'?'hr-HR':'en',{maximumFractionDigits:2}).format(n);
  const name=id=>anatomy?.muscles?.[id]?.[language]||t('muscles')[id]||id;
  const exerciseName=e=>e?.name?.[language]||ui('unknownExercise');
  const patternName=pattern=>ui('patterns')[pattern]||t('exerciseFamilies')[pattern]||ui('unknownPattern');
  let settings=workoutAnalysis.defaults(),report,records=[],draft,selected='chest',pinned=false,editorTarget='default';
  let initialized=false,view3d=false,mountToken=0,expanded;

  function readSettings(){
    if(initialized)return;
    initialized=true;
    try{settings=workoutAnalysis.normalizeSettings(JSON.parse(localStorage.getItem(storageKey)),ids);}
    catch{}
  }
  function persist(){
    try{localStorage.setItem(storageKey,JSON.stringify(settings));}catch{}
  }
  function body(side,mini=false){
    const regionPaths=Object.entries(faces[side]).filter(([id])=>ids.includes(id)).map(([id,shapes])=>{
      const path=[shapes].flat().map(d=>`<path d="${d}"/>`).join('');
      const selectedClass=id===selected?' selected':'';
      const attributes=mini?'':`data-analysis-muscle="${id}" tabindex="0" role="button" aria-label="${safe(name(id))}"`;
      return `<g ${attributes} class="analysis-region${selectedClass}" fill="${mini?(id===selected?colors[report.muscles[id].status.key]:'#89939e'):colors.untargeted}"><title>${safe(name(id))}</title>
        ${path}<g transform="translate(200 0) scale(-1 1)">${path}</g></g>`;
    }).join('');
    return `<svg viewBox="0 0 200 420" class="analysis-body-svg" ${mini?'aria-hidden="true"':'role="group" aria-label="'+safe(t(side))+'"'}><g class="analysis-silhouette">
      <path d="${contour}Z"/><path d="${contour}Z" transform="translate(200 0) scale(-1 1)"/>
      <path d="M100 6Q74 7 87 40L95 48H105L113 40Q126 7 100 6Z"/>
    </g>${regionPaths}</svg>`;
  }
  function settingsHTML(){
    return `<details class="analysis-settings" id="analysisSettings"><summary>${ui('configure')}</summary>
      <div class="analysis-config-grid">
        <label>${ui('goal')}<select id="analysisGoal">${['focused','full','upper','lower'].map(id=>`<option value="${id}">${ui(id)}</option>`).join('')}</select></label>
        <label>${ui('scope')}<select id="analysisScope"><option value="session">${ui('session')}</option><option value="week">${ui('week')}</option></select></label>
        <label id="analysisFrequencyLabel">${ui('frequency')}<input id="analysisFrequency" type="number" min="1" max="14" step="1" placeholder="–" inputmode="numeric"></label>
      </div>
      <p class="analysis-muted">${ui('scopeHelp')}</p>
      <label class="analysis-target-select">${ui('editTarget')}<select id="analysisTargetMuscle"><option value="default">${ui('defaultTarget')}</option>${ids.map(id=>`<option value="${id}">${safe(name(id))}</option>`).join('')}</select></label>
      <div class="analysis-config-grid">
        ${[['min','targetMin'],['high','targetHigh'],['max','targetMax']].map(([key,label])=>`<label>${ui(label)}<input data-analysis-target="${key}" type="number" min="0" max="42000" step="1" inputmode="numeric" placeholder="–"></label>`).join('')}
      </div>
      <button type="button" id="analysisClearTarget" class="planner-secondary">${ui('clearTarget')}</button>
      <p id="analysisTargetMessage" role="status" class="analysis-muted"></p>
      <p class="analysis-muted">${ui('targetHelp')}</p>
    </details>`;
  }
  function mount(){
    readSettings();
    const el=root();
    if(!el)return;
    if(expanded===undefined)expanded=!matchMedia('(max-width: 900px)').matches;
    el.innerHTML=`<details id="analysisPanel" ${expanded?'open':''}>
      <summary class="analysis-heading"><div><h2>${ui('title')}</h2><p>${ui('subtitle')}</p></div><span class="analysis-chevron" aria-hidden="true">${icon('chevron')}</span></summary>
      <div class="analysis-content">
        <div id="analysisSummary" class="analysis-summary" aria-live="polite"></div>
        ${settingsHTML()}
        <div class="analysis-grid">
          <section class="analysis-map-panel" aria-label="${ui('map')}">
            <div class="analysis-map-heading"><h3>${ui('map')}</h3><div class="analysis-view-buttons">
              <button type="button" class="planner-secondary" id="analysisView2d" aria-pressed="true">2D</button>
              <button type="button" class="planner-secondary" id="analysisView3d" aria-pressed="false">3D</button>
            </div></div>
            <div id="analysisMap2d" class="analysis-figures">
              ${['front','rear'].map(side=>`<figure>${body(side)}<figcaption>${t(side)}</figcaption></figure>`).join('')}
            </div>
            <div id="analysisMap3d" hidden><div class="analysis-view-buttons">
              <button type="button" class="planner-secondary" data-analysis-side="front">${t('front')}</button>
              <button type="button" class="planner-secondary" data-analysis-side="rear">${t('rear')}</button></div>
              <div id="analysis3dHost" class="analysis-3d-host"></div>
            </div>
            <p id="analysis3dStatus" class="analysis-muted" role="status"></p>
            <div class="analysis-legend">${['untargeted','low','within','high','above','unconfigured','secondaryOnly','other','noSets','unknown'].map(key=>`<span><i style="--swatch:${colors[key]}"></i>${ui(key)}</span>`).join('')}</div>
            <p class="analysis-muted">${ui('mapHelp')}</p>
          </section>
          <section class="analysis-detail-panel" aria-label="${ui('muscleDetail')}">
            <label for="analysisMuscle">${ui('muscleDetail')}</label>
            <select id="analysisMuscle">${ids.map(id=>`<option value="${id}">${safe(name(id))}</option>`).join('')}</select>
            <div id="analysisMuscleDetail"></div>
          </section>
        </div>
        <section class="analysis-feedback"><h3>${ui('feedback')}</h3><div id="analysisFeedback"></div></section>
        <details class="analysis-table-wrap"><summary>${ui('allMuscles')}</summary><div id="analysisTable"></div></details>
        <p class="analysis-limits">${ui('limitsHelp')}</p>
      </div></details>`;
    $('#analysisPanel').ontoggle=()=>{
      expanded=$('#analysisPanel').open;
      if(!expanded)stop3d();
    };
    $('#analysisMuscle').onchange=e=>choose(e.target.value,true);
    for(const node of el.querySelectorAll('[data-analysis-muscle]')){
      node.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')choose(node.dataset.analysisMuscle,false);});
      node.addEventListener('focus',()=>choose(node.dataset.analysisMuscle,true));
      node.addEventListener('click',()=>choose(node.dataset.analysisMuscle,true));
      node.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(node.dataset.analysisMuscle,true);}});
    }
    $('#analysisGoal').onchange=e=>{settings.goal=e.target.value;changed();};
    $('#analysisScope').onchange=e=>{settings.scope=e.target.value;syncSettings();changed();};
    $('#analysisFrequency').oninput=e=>{settings.frequency=e.target.value;changed();};
    $('#analysisTargetMuscle').onchange=e=>{editorTarget=e.target.value;syncSettings();};
    for(const input of el.querySelectorAll('[data-analysis-target]'))input.oninput=()=>{
      const scope=settings.targets[settings.scope];
      const values=Object.fromEntries([...el.querySelectorAll('[data-analysis-target]')].map(field=>[field.dataset.analysisTarget,field.value]));
      if(editorTarget==='default')scope.default=values;else scope.muscles[editorTarget]=values;
      changed();
    };
    $('#analysisClearTarget').onclick=()=>{
      const scope=settings.targets[settings.scope];
      if(editorTarget==='default')scope.default={min:'',high:'',max:''};
      else delete scope.muscles[editorTarget];
      syncSettings();changed();
    };
    $('#analysisView2d').onclick=()=>stop3d();
    $('#analysisView3d').onclick=()=>start3d();
    el.onclick=event=>{
      const button=event.target.closest('button');
      if(!button)return;
      if(button.dataset.analysisSide&&view3d)body3D.face(button.dataset.analysisSide);
      if(button.dataset.analysisSelect){
        choose(button.dataset.analysisSelect,true);
        $('#analysisMuscle').scrollIntoView({block:'nearest'});
        $('#analysisMuscle').focus({preventScroll:true});
      }
      if(button.dataset.analysisExercise){
        const exercise=records.find(e=>e.id===button.dataset.analysisExercise);
        if(exercise){stop3d();details(exercise);}
      }
    };
    syncSettings();
  }
  function syncSettings(){
    $('#analysisGoal').value=settings.goal;
    $('#analysisScope').value=settings.scope;
    $('#analysisFrequency').value=settings.frequency;
    $('#analysisFrequencyLabel').hidden=settings.scope!=='week';
    $('#analysisTargetMuscle').value=editorTarget;
    const scope=settings.targets[settings.scope];
    const target=editorTarget==='default'?scope.default:scope.muscles[editorTarget]||{min:'',high:'',max:''};
    for(const input of root().querySelectorAll('[data-analysis-target]'))input.value=target[input.dataset.analysisTarget];
  }
  function changed(){
    settings=workoutAnalysis.normalizeSettings(settings,ids);
    persist();
    $('#analysisFrequencyLabel').hidden=settings.scope!=='week';
    calculate();
  }
  function targetMessage(){
    const scope=settings.targets[settings.scope];
    const raw=editorTarget==='default'?scope.default:scope.muscles[editorTarget];
    const check=workoutAnalysis.targetFor(settings,editorTarget);
    $('#analysisTargetMessage').textContent=([...root().querySelectorAll('[data-analysis-target]')].some(input=>!input.validity.valid)||raw&&check.invalid)?ui('invalidTarget'):
      !raw?ui('inheritedTarget'):check.configured?ui('targetSaved'):ui('noTarget');
  }
  function update(next,catalogue){
    draft=next;records=catalogue;
    const el=root();
    if(!el)return;
    if(!$('#analysisPanel'))mount();
    calculate();
  }
  function calculate(){
    if(!draft||!root()||!$('#analysisPanel'))return;
    report=workoutAnalysis.analyze(draft,records,{ids,resolve:regionId,familyOf:trainingMovementFamily,settings});
    if(!pinned&&!report.muscles[selected].entries.length){
      selected=ids.find(id=>report.muscles[id].primary.working>0)||ids.find(id=>report.muscles[id].entries.length)||selected;
    }
    $('#analysisSummary').innerHTML=`<div><span>${ui('workingSets')}</span><strong>${fmt(report.total.unknown&&!report.total.working?null:report.total.working)}</strong></div>
      <div><span>${ui('otherSets')}</span><strong>${fmt(report.total.other)}</strong></div>
      <div><span>${ui('unknownMetadata')}</span><strong>${fmt(report.unknown.length)}</strong></div>`;
    targetMessage();paintMap();paintDetail();paintFeedback();paintTable();
  }
  function choose(id,explicit){
    if(!report?.muscles[id]||selected===id){if(explicit)pinned=true;return;}
    selected=id;if(explicit)pinned=true;
    paintMap();paintDetail();
  }
  function paintMap(){
    for(const node of root().querySelectorAll('[data-analysis-muscle]')){
      const id=node.dataset.analysisMuscle,m=report.muscles[id],status=m.status.key;
      const label=`${name(id)} · ${ui('primary')} ${m.primary.working} · ${ui('secondary')} ${m.secondary.working} · ${ui(status)}`;
      node.setAttribute('fill',colors[status]);node.setAttribute('aria-label',label);
      node.setAttribute('aria-pressed',String(id===selected));
      node.classList.toggle('selected',id===selected);
      node.querySelector('title').textContent=label;
    }
    $('#analysisMuscle').value=selected;
    if(view3d)body3D.refreshAnalysis();
  }
  function stats(role){
    const reps=role.reps===null?'–':fmt(role.reps);
    const volume=role.loadEligible?role.volume===null?'–':fmt(role.volume)+' kg·rep':role.unknownLoad?'?':ui('notApplicable');
    return `<p class="analysis-role-stats">${ui('reps')} <strong>${reps}</strong>
      ${role.working?`<small>(${role.repSets}/${role.working} ${ui('entered')})</small>`:''} ·
      ${ui('externalLoad')} <strong>${volume}</strong>${role.loadEligible?` <small>(${role.loadSets}/${role.loadEligible} ${ui('entered')})</small>`:''}</p>`;
  }
  function exerciseRows(entries){
    return entries.length?entries.map(e=>`<li><button type="button" data-analysis-exercise="${safe(e.id)}">${safe(exerciseName(e.exercise))}</button>
      <small>${safe(patternName(e.pattern))} · ${fmt(e.counts.working)} ${ui('workingSets')}${e.counts.other?' · '+fmt(e.counts.other)+' '+ui('otherSets'):''}${e.counts.unknown?' · '+ui('unknownMetadata'):''}</small></li>`).join(''):`<li class="analysis-muted">${ui('none')}</li>`;
  }
  function roleCount(m,role){
    const r=m[role];
    return !r.working&&(r.unknown||m.entries.some(e=>e.role===role&&e.missingSets))?null:r.working;
  }
  function roleBlock(m,role){
    const r=m[role];
    return `<section class="analysis-role"><h4>${ui(role)} <strong>${fmt(roleCount(m,role))} ${ui('sets')}</strong></h4>
      <p class="analysis-muted">${ui('bodyweight')}: ${fmt(r.bodyweight)} · ${ui('band')}: ${fmt(r.band)} · ${ui('otherSets')}: ${fmt(r.other)}${r.unknown?' · '+fmt(r.unknown)+' '+ui('unknownMetadata'):''}${r.unknownLoad?' · '+fmt(r.unknownLoad)+' '+ui('unknownLoad'):''}</p>
      ${stats(r)}${r.otherRepSets?`<p class="analysis-muted">${ui('otherReps')}: ${fmt(r.otherReps)} (${r.otherRepSets} ${ui('entered')})</p>`:''}<ul>${exerciseRows(m.entries.filter(e=>e.role===role))}</ul></section>`;
  }
  function paintDetail(){
    const m=report.muscles[selected],target=m.target,status=m.status.key,side=faces.front[selected]?'front':'rear';
    const count=m.status.count===null?'–':fmt(m.status.count);
    $('#analysisMuscleDetail').innerHTML=`<div class="analysis-selected"><div class="analysis-mini-body">${body(side,true)}</div>
      <div><h3>${safe(name(selected))}</h3><small>${safe(anatomy?.muscles?.[selected]?.latin||'')}</small>
      <p class="analysis-status" style="--swatch:${colors[status]}"><i></i>${ui(status)}</p>
      <p>${fmt(m.exerciseCount)} ${ui('distinctExercises')}</p></div></div>
      <p class="analysis-target-value">${ui(report.settings.scope)} · ${ui('directTarget')} <strong>${count}</strong>
        ${target.configured?' / '+fmt(target.min)+'–'+fmt(target.max):' · '+ui('noTarget')}</p>
      ${roleBlock(m,'primary')}${roleBlock(m,'secondary')}
      ${report.overlaps.some(x=>x.muscle===selected)?`<p class="analysis-muted">${ui('overlapDetail')} ${report.overlaps.filter(x=>x.muscle===selected).map(x=>safe(patternName(x.pattern))+' ('+x.entries.length+')').join(' · ')}</p>`:''}
      <div class="analysis-links"><a href="#groups/muscles/${selected}">${ui('anatomyLink')} ${icon('arrow')}</a><a href="#muscle/${selected}">${ui('libraryLink')} ${icon('arrow')}</a></div>`;
  }
  function paintFeedback(){
    const items=[];
    if(!report.entries.length)items.push(`<p>${ui('empty')}</p>`);
    else if(!report.total.working)items.push(`<p>${ui('noWorking')}</p>`);
    if(report.settings.scope==='week'){
      items.push(`<p>${report.factor===null?ui('weeklyMissing'):ui('weeklyProjection').replace('{n}',report.factor)}</p>`);
    }
    if(report.unknown.length)items.push(`<p class="analysis-notice">${ui('metadataNotice').replace('{n}',report.unknown.length)}</p>`);
    for(const item of report.above){
      items.push(`<article class="analysis-message above"><strong>${safe(name(item.id))}</strong><p>${ui('aboveReason').replace('{n}',fmt(item.status.count)).replace('{max}',fmt(item.target.max))}</p>
        <button type="button" class="planner-secondary" data-analysis-select="${item.id}">${ui('inspect')}</button></article>`);
    }
    for(const item of report.overlaps){
      const reason=ui('overlapReason').replace('{n}',item.entries.length).replace('{pattern}',safe(patternName(item.pattern))).replace('{muscle}',safe(name(item.muscle))).replace('{sets}',fmt(item.sets));
      items.push(`<article class="analysis-message"><strong>${safe(patternName(item.pattern))} · ${safe(name(item.muscle))}</strong>
        <p>${reason}</p><small>${item.entries.map(entry=>safe(exerciseName(entry.exercise))).join(' · ')}</small>
        ${item.replacement?`<p>${ui('alternativeReason')}</p><button class="planner-secondary" type="button" data-analysis-exercise="${safe(item.replacement.id)}">${safe(exerciseName(item.replacement))} ${icon('arrow')}</button>`:''}</article>`);
    }
    if(report.gaps.length)items.push(`<article class="analysis-message"><strong>${ui('goalCoverage')}</strong><p>${ui('gapReason')} ${report.gaps.map(pattern=>safe(patternName(pattern))).join(' · ')}.</p></article>`);
    if(report.muscleGaps.length)items.push(`<article class="analysis-message"><strong>${ui('muscleCoverage')}</strong><p>${ui('muscleGapReason')} ${report.muscleGaps.map(group=>group.map(id=>safe(name(id))).join(' / ')).join(' ? ')}.</p></article>`);
    if(report.total.working&&!report.above.length&&!report.overlaps.length&&!report.gaps.length&&!report.muscleGaps.length)items.push(`<p>${ui('noneFlagged')}</p>`);
    $('#analysisFeedback').innerHTML=items.join('');
  }
  function paintTable(){
    const rows=Object.values(report.muscles).sort((a,b)=>b.primary.working-a.primary.working||b.secondary.working-a.secondary.working);
    $('#analysisTable').innerHTML=`<table><thead><tr><th>${ui('muscle')}</th><th>${ui('primary')}</th><th>${ui('secondary')}</th><th>${ui('otherSets')}</th><th>${ui('status')}</th></tr></thead><tbody>${rows.map(m=>`<tr>
      <th><button data-analysis-select="${m.id}">${safe(name(m.id))}</button></th><td>${fmt(roleCount(m,'primary'))}</td><td>${fmt(roleCount(m,'secondary'))}</td>
      <td>${fmt(m.primary.other+m.secondary.other)}</td><td><span class="analysis-status" style="--swatch:${colors[m.status.key]}"><i></i>${ui(m.status.key)}</span></td></tr>`).join('')}</tbody></table>`;
  }
  function open(){
    const panel=$('#analysisPanel');
    if(!panel)return;
    panel.open=true;panel.scrollIntoView({block:'start'});panel.querySelector('summary').focus({preventScroll:true});
  }
  async function start3d(){
    if(view3d)return;
    view3d=true;const token=++mountToken;
    $('#analysisView2d').setAttribute('aria-pressed','false');
    $('#analysisView3d').setAttribute('aria-pressed','true');
    $('#analysisMap3d').hidden=false;
    $('#analysis3dStatus').textContent=ui('loading3d');
    try{
      await body3D.mountAnalysis($('#analysis3dHost'),{
        label:ui('rotate3d'),state:id=>stateCodes[report.muscles[id]?.status.key||'untargeted'],
        select:id=>{if(ids.includes(id))choose(id,true);},fallback:()=>stop3d(ui('fallback3d'))
      });
      if(token!==mountToken||!view3d)return;
      $('#analysisMap2d').hidden=true;$('#analysis3dStatus').textContent='';
      body3D.refreshAnalysis();
    }catch{if(token===mountToken)stop3d(ui('fallback3d'));}
  }
  function stop3d(message=''){
    if(!view3d)return;
    view3d=false;mountToken++;body3D.detachAnalysis();
    if(!$('#analysisMap2d'))return;
    $('#analysisMap2d').hidden=false;$('#analysisMap3d').hidden=true;
    $('#analysisView2d').setAttribute('aria-pressed','true');
    $('#analysisView3d').setAttribute('aria-pressed','false');
    $('#analysis3dStatus').textContent=message;
  }
  function beforePreview(){
    if(view3d)stop3d(ui('preview2d'));
  }
  return {update,open,stop3d,beforePreview};
})();
