// Planner analysis UI. The draft stays owned by planner.js, while analysis
// settings have an independent localStorage record and are never exported.
const workoutAnatomy=(()=>{
  const storageKey='fitness.analysis.v1';
  const ids=[...new Set(Object.keys(faces.front).concat(Object.keys(faces.rear)))].filter(id=>
    !['neutral','quadTendon','distalBiceps','distalTriceps','achilles'].includes(id));
  const colors={
    untargeted:'#89939e',low:'#3997d5',within:'#49b778',high:'#ed9a2c',above:'#e45362',
    unconfigured:'#89939e',secondaryOnly:'#89939e',other:'#89939e',unknown:'#89939e',noSets:'#89939e',relativeLow:'#87bedc',relativeMid:'#3786bb',relativeHigh:'#174f94'
  };
  const stateCodes={untargeted:4,low:5,within:6,high:7,above:8,unconfigured:9,secondaryOnly:10,other:9,unknown:4,noSets:4,relativeLow:11,relativeMid:12,relativeHigh:13};
  const ui=key=>t('analysisUi')[key];
  const root=()=>$('#workoutAnatomy');
  const fmt=n=>n===null||n===undefined?'–':new Intl.NumberFormat(language==='hr'?'hr-HR':'en',{maximumFractionDigits:2}).format(n);
  const name=id=>anatomy?.muscles?.[id]?.[language]||t('muscles')[id]||id;
  const exerciseName=e=>e?.name?.[language]||ui('unknownExercise');
  const sequenceOrigin=origin=>origin?.sequenceName?
    safe(origin.sequenceName)+' · #'+(origin.workoutIndex+1)+' · '+safe(t('sequenceUi')[origin.sequenceSide]):'';
  const patternName=pattern=>ui('patterns')[pattern]||t('exerciseFamilies')[pattern]||ui('unknownPattern');
  let settings=workoutAnalysis.defaults(),report,records=[],draft,selected='chest',pinned=false,editorTarget='default';
  let initialized=false,view3d=false,mountToken=0,expanded=true,detailOpen=false,mapSignature='';
  const equipmentOf=e=>equipmentFilterEntries(e,language).map(([key])=>key);
  const analyze=next=>workoutAnalysis.analyze(next,records,{ids,resolve:regionId,familyOf:trainingMovementFamily,settings,equipmentOf});
  const relativeMode=()=>settings.mapMode==='relative'||settings.mapMode==='auto'&&(report.factor===null||!Object.values(report.muscles).some(m=>m.target.configured));
  const mapStatus=m=>relativeMode()?m.relative:m.status.key;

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
      return `<g ${attributes} class="analysis-region${selectedClass}" fill="${mini?(id===selected?colors[mapStatus(report.muscles[id])]:'#89939e'):colors.untargeted}"><title>${safe(name(id))}</title>
        ${path}<g transform="translate(200 0) scale(-1 1)">${path}</g></g>`;
    }).join('');
    return `<svg viewBox="0 0 200 420" class="analysis-body-svg" ${mini?'aria-hidden="true"':'role="group" aria-label="'+safe(t(side))+'"'}><g class="analysis-silhouette">
      <path d="${contour}Z"/><path d="${contour}Z" transform="translate(200 0) scale(-1 1)"/>
      <path d="M100 6Q74 7 87 40L95 48H105L113 40Q126 7 100 6Z"/>
    </g>${regionPaths}</svg>`;
  }
  function settingsHTML(){
    return `<details class="analysis-settings" id="analysisSettings"><summary>${ui('configure')}</summary>
      <p class="analysis-muted">${ui('setupHelp')}</p>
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
      <div class="analysis-config-grid">
        <label>${ui('equipmentPreference')}<select id="analysisEquipment"><option value="used">${ui('usedEquipment')}</option><option value="any">${ui('anyEquipment')}</option>${Object.entries(Object.fromEntries(records.flatMap(e=>equipmentFilterEntries(e,language)))).sort((a,b)=>a[1].localeCompare(b[1])).map(([key,label])=>`<option value="${safe(key)}">${safe(label)}</option>`).join('')}</select></label>
        <label>${ui('difficultyPreference')}<select id="analysisDifficulty"><option value="any">${ui('anyDifficulty')}</option>${['beginner','intermediate','advanced'].map(key=>`<option value="${key}">${t('levels')[key]}</option>`).join('')}</select></label>
      </div>
    </details>`;
  }
  function mount(){
    readSettings();
    const el=root();
    if(!el)return;

    el.innerHTML=`<details id="analysisPanel" ${expanded?'open':''}>
      <summary class="analysis-heading"><div><h2>${ui('title')}</h2><p>${ui('subtitle')}</p></div><span class="analysis-chevron" aria-hidden="true">${icon('chevron')}</span></summary>
      <div class="analysis-content">
        <div id="analysisSummary" class="analysis-summary" aria-live="polite"></div>
        <button type="button" class="analysis-quick-feedback" id="analysisQuickFeedback"></button>
        <div class="analysis-controls"><label>${ui('heatmap')}<select id="analysisMapMode"><option value="auto">${ui('autoMode')}</option><option value="relative">${ui('relativeMode')}</option><option value="targets">${ui('targetMode')}</option></select></label></div>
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
            <div class="analysis-legend" id="analysisLegend"></div>
            <p id="analysisSelectedCompact" class="analysis-muted" aria-live="polite"></p>
            <details class="analysis-legend-details"><summary>${ui('legendDetails')}</summary><p class="analysis-muted" id="analysisInvolvement"></p><p class="analysis-muted">${ui('mapHelp')}</p><p><a href="#evidence/43155272">Remmert et al. (2026)</a> · <a href="#evidence/41343037">Pelland et al. (2026)</a></p></details>
          </section>
          <button type="button" class="planner-secondary" id="analysisExpand" aria-expanded="${detailOpen}">${ui('detailsToggle')}</button>
          <div class="analysis-expanded" ${detailOpen?'':'hidden'}>
          ${settingsHTML()}
          <section class="analysis-detail-panel" aria-label="${ui('muscleDetail')}">
            <label for="analysisMuscle">${ui('muscleDetail')}</label>
            <select id="analysisMuscle">${ids.map(id=>`<option value="${id}">${safe(name(id))}</option>`).join('')}</select>
            <div id="analysisMuscleDetail"></div>
          </section></div>
        </div>
        <section class="analysis-feedback"><h3>${ui('feedback')}</h3><div id="analysisFeedback" tabindex="-1"></div></section>
        <details class="analysis-table-wrap"><summary>${ui('allMuscles')}</summary><div id="analysisTable"></div></details>
        <p class="analysis-limits">${ui('limitsHelp')}</p>
      </div></details>`;
    $('#analysisPanel').ontoggle=()=>{
      expanded=$('#analysisPanel').open;
      if(!expanded)stop3d();
    };
    $('#analysisExpand').onclick=()=>toggleDetails(!detailOpen);
    $('#analysisQuickFeedback').onclick=()=>{
      $('#analysisFeedback').scrollIntoView({block:'start'});
      $('#analysisFeedback').focus({preventScroll:true});
    };
    $('#analysisMapMode').onchange=e=>{settings.mapMode=e.target.value;changed();};
    $('#analysisEquipment').onchange=e=>{settings.equipment=e.target.value;changed();};
    $('#analysisDifficulty').onchange=e=>{settings.difficulty=e.target.value;changed();};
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
      if(button.dataset.incompleteEntry!==undefined)planner.focusSet(Number(button.dataset.incompleteEntry),Number(button.dataset.incompleteSet));
      if(button.dataset.analysisSide&&view3d)body3D.face(button.dataset.analysisSide);
      if(button.dataset.analysisReplace){
        planner.confirmReplacement(Number(button.dataset.analysisIndex),button.dataset.analysisReplace,describeReplacement);
      }
      if(button.dataset.analysisSelect){
        toggleDetails(true);
        choose(button.dataset.analysisSelect,true);
        $('#analysisMuscle').scrollIntoView({block:'nearest'});
        $('#analysisMuscle').focus({preventScroll:true});
      }
      if(button.dataset.analysisExercise){
        const exercise=records.find(e=>e.id===button.dataset.analysisExercise);
        if(exercise){planner.closePreview();stop3d();details(exercise);}
      }
    };
    syncSettings();
  }
  function toggleDetails(open){
    detailOpen=open;
    const button=$('#analysisExpand');
    if(!button)return;
    button.setAttribute('aria-expanded',String(open));
    root().querySelector('.analysis-expanded').hidden=!open;
  }
  function syncSettings(){
    $('#analysisMapMode').value=settings.mapMode;
    $('#analysisEquipment').value=settings.equipment;
    $('#analysisDifficulty').value=settings.difficulty;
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
    report=analyze(draft);
    if(!pinned&&!report.muscles[selected].entries.length){
      selected=ids.find(id=>report.muscles[id].primary.working>0)||ids.find(id=>report.muscles[id].entries.length)||selected;
    }
    $('#analysisSummary').innerHTML=`<div><span>${ui('workingSets')}</span><strong>${fmt(report.total.unknown&&!report.total.working?null:report.total.working)}</strong></div>
      <div><span>${ui('otherSets')}</span><strong>${fmt(report.total.other)}</strong></div>
      <div><span>${ui('unknownMetadata')}</span><strong>${fmt(report.unknown.length)}</strong></div>`;
    $('#analysisQuickFeedback').textContent=ui('feedback')+' · '+ui('quickFeedback').replace('{overlaps}',report.overlaps.length).replace('{above}',report.above.length).replace('{missing}',report.incompleteSets.length);
    $('#analysisLegend').innerHTML='<strong>'+ui(relativeMode()?'relativeMode':'targetMode')+'</strong>'+(relativeMode()?['untargeted','relativeLow','relativeMid','relativeHigh']:['untargeted','low','within','high','above']).map(key=>`<span><i style="--swatch:${colors[key]}"></i>${ui(key)}</span>`).join('');
    $('#analysisInvolvement').textContent=ui(relativeMode()?'relativeHelp':'targetLegendHelp')+' '+ui('involvementHelp');
    targetMessage();paintMap();paintDetail();paintFeedback();paintTable();
  }
  function choose(id,explicit){
    if(!report?.muscles[id]||selected===id){if(explicit)pinned=true;return;}
    selected=id;if(explicit)pinned=true;
    paintMap();paintDetail();
  }
  function paintMap(){
    for(const node of root().querySelectorAll('[data-analysis-muscle]')){
      const id=node.dataset.analysisMuscle,m=report.muscles[id],status=mapStatus(m);
      const label=`${name(id)} · ${ui('primary')} ${fmt(roleCount(m,'primary'))} · ${ui('secondary')} ${fmt(roleCount(m,'secondary'))} · ${ui('otherSets')} ${m.primary.other+m.secondary.other} · ${ui(status)}`;
      node.setAttribute('fill',colors[status]);
      node.classList.toggle('secondary-involvement',m.secondary.working>0);
      node.classList.toggle('other-involvement',m.primary.other+m.secondary.other>0);
      node.classList.toggle('missing-involvement',m.status.key==='unknown');node.setAttribute('aria-label',label);
      node.setAttribute('aria-pressed',String(id===selected));
      node.classList.toggle('selected',id===selected);
      node.querySelector('title').textContent=label;
    }
    $('#analysisMuscle').value=selected;
    const m=report.muscles[selected];
    $('#analysisSelectedCompact').textContent=`${name(selected)} · ${ui('primary')} ${fmt(roleCount(m,'primary'))} · ${ui('secondary')} ${fmt(roleCount(m,'secondary'))} · ${ui(mapStatus(m))}${relativeMode()&&m.target.configured?' / '+ui(m.status.key):''}`;
    const signature=ids.map(id=>mapStatus(report.muscles[id])).join('|');
    if(view3d&&signature!==mapSignature)body3D.refreshAnalysis();
    mapSignature=signature;
  }
  function stats(role){
    const reps=role.reps===null?'–':fmt(role.reps);
    const volume=role.loadEligible?role.volume===null?'–':fmt(role.volume)+' kg·rep':role.unknownLoad?'–':ui('notApplicable');
    return `<p class="analysis-role-stats">${ui('reps')} <strong>${reps}</strong>
      ${role.working?`<small>(${role.repSets}/${role.working} ${ui('entered')})</small>`:''} ·
      ${ui('externalLoad')} <strong>${volume}</strong>${role.loadEligible?` <small>(${role.loadSets}/${role.loadEligible} ${ui('entered')})</small>`:''}</p>`;
  }
  function exerciseRows(entries){
    return entries.length?entries.map(e=>`<li><button type="button" data-analysis-exercise="${safe(e.id)}">${safe(exerciseName(e.exercise))}</button>${e.origin?.sequenceName?`<small>${sequenceOrigin(e.origin)}</small>`:''}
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
      ${stats(r)}${r.otherRepSets?`<p class="analysis-muted">${ui('otherReps')}: ${fmt(r.otherReps)} (${r.otherRepSets} ${ui('entered')})</p>`:''}${r.durationSets?`<p class="analysis-muted">${ui('activityDuration')}: ${fmt(r.duration)} s (${r.durationSets} ${ui('entered')})</p>`:''}${r.distanceSets?`<p class="analysis-muted">${ui('activityDistance')}: ${fmt(r.distance)} m (${r.distanceSets} ${ui('entered')})</p>`:''}<ul>${exerciseRows(m.entries.filter(e=>e.role===role))}</ul></section>`;
  }
  function paintDetail(){
    const m=report.muscles[selected],target=m.target,status=mapStatus(m),side=faces.front[selected]?'front':'rear';
    const count=m.status.count===null?'–':fmt(m.status.count);
    $('#analysisMuscleDetail').innerHTML=`<div class="analysis-selected"><div class="analysis-mini-body">${body(side,true)}</div>
      <div><h3>${safe(name(selected))}</h3><small>${safe(anatomy?.muscles?.[selected]?.latin||'')}</small>
      <p class="analysis-status" style="--swatch:${colors[status]}"><i></i>${ui(status)}${relativeMode()&&m.target.configured?' / '+ui(m.status.key):''}</p>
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
    if(report.incompleteSets.length)items.push(`<details class="analysis-notice"><summary>${ui('incompleteSets')} · ${report.incompleteSets.length}</summary><ul>${report.incompleteSets.map(item=>`<li><button type="button" data-incomplete-entry="${item.entry}" data-incomplete-set="${item.set}">${safe(exerciseName(item.exercise))}${item.origin?.sequenceName?' · '+sequenceOrigin(item.origin):''} · ${item.origin?.stepId?t('sequenceUi').execution:ui('set')} ${item.set+1}</button></li>`).join('')}</ul></details>`);
    if(report.unknown.length)items.push(`<p class="analysis-notice">${ui('metadataNotice').replace('{n}',report.unknown.length)}</p>`);
    for(const item of report.above){
      items.push(`<article class="analysis-message above"><strong>${safe(name(item.id))}</strong><p>${ui('aboveReason').replace('{n}',fmt(item.status.count)).replace('{max}',fmt(item.target.max))}</p>
        <button type="button" class="planner-secondary" data-analysis-select="${item.id}">${ui('inspect')}</button></article>`);
    }
    if(report.overlaps.length&&report.settings.goal==='focused')items.push(`<p>${ui('focusedOverlap')}</p>`);
    for(const item of report.overlaps){
      const reason=ui('overlapReason').replace('{n}',item.entries.length).replace('{pattern}',safe(patternName(item.pattern))).replace('{muscle}',safe(name(item.muscle))).replace('{sets}',fmt(item.sets)).replace('{secondary}',fmt(item.secondarySets));
      items.push(`<article class="analysis-message"><strong>${safe(patternName(item.pattern))} · ${safe(name(item.muscle))}</strong>
        <p>${reason}</p><small>${item.entries.map(entry=>safe(exerciseName(entry.exercise))+(entry.origin?.sequenceName?' · '+sequenceOrigin(entry.origin):'')+' ('+ui(entry.role)+')').join(' · ')}</small>
        ${item.replacement?`<p>${ui('alternativeReason')}</p><button class="planner-secondary" type="button" data-analysis-exercise="${safe(item.replacement.id)}">${ui('viewExercise')} · ${safe(exerciseName(item.replacement))} ${icon('arrow')}</button><small>${safe(item.replacement.equipment?.[language]||'')} · ${safe(t('levels')[item.replacement.difficulty]||'')}</small> <button type="button" class="planner-primary" data-analysis-replace="${safe(item.replacement.id)}" data-analysis-index="${item.replaceIndex}">${item.source.origin?.stepId?t('sequenceUi').sequenceInspect:ui('replaceExercise')} · ${safe(exerciseName(item.source.exercise))}</button>`:`<p>${ui('noAlternative')}</p>`}</article>`);
    }
    if(report.gaps.length)items.push(`<article class="analysis-message"><strong>${ui('goalCoverage')}</strong><p>${ui('gapReason')} ${report.gaps.map(pattern=>safe(patternName(pattern))).join(' · ')}.</p></article>`);
    if(report.muscleGaps.length)items.push(`<article class="analysis-message"><strong>${ui('muscleCoverage')}</strong><p>${ui('muscleGapReason')} ${report.muscleGaps.map(group=>group.map(id=>safe(name(id))).join(' / ')).join(' · ')}.</p></article>`);
    if(report.total.working&&!report.above.length&&!report.overlaps.length&&!report.gaps.length&&!report.muscleGaps.length)items.push(`<p>${ui('noneFlagged')}</p>`);
    const feedback=$('#analysisFeedback'),wasOpen=feedback.querySelector('details.analysis-notice')?.open;
    feedback.innerHTML=items.join('');
    if(wasOpen&&feedback.querySelector('details.analysis-notice'))feedback.querySelector('details.analysis-notice').open=true;
  }
  function describeReplacement(next){
    const future=analyze(next);
    const changed=Object.values(report.muscles).filter(m=>m.primary.working!==future.muscles[m.id].primary.working||m.secondary.working!==future.muscles[m.id].secondary.working);
    return `<p>${ui('replacementImpact')}</p><ul>${changed.map(m=>`<li>${safe(name(m.id))}: ${ui('primary')} ${m.primary.working} → ${future.muscles[m.id].primary.working}; ${ui('secondary')} ${m.secondary.working} → ${future.muscles[m.id].secondary.working}</li>`).join('')||`<li>${ui('unchangedMuscles')}</li>`}</ul><p>${ui('workingSets')} ${report.total.working} → ${future.total.working} · ${ui('overlapCount')} ${report.overlaps.length} → ${future.overlaps.length}</p><p>${ui('externalLoad')} ${fmt(report.total.volume)} → ${fmt(future.total.volume)} kg·rep</p>`;
  }
  function paintTable(){
    const rows=Object.values(report.muscles).sort((a,b)=>b.primary.working-a.primary.working||b.secondary.working-a.secondary.working);
    $('#analysisTable').innerHTML=`<table><thead><tr><th>${ui('muscle')}</th><th>${ui('primary')}</th><th>${ui('secondary')}</th><th>${ui('otherSets')}</th><th>${ui('status')}</th></tr></thead><tbody>${rows.map(m=>`<tr>
      <th><button data-analysis-select="${m.id}">${safe(name(m.id))}</button></th><td>${fmt(roleCount(m,'primary'))}</td><td>${fmt(roleCount(m,'secondary'))}</td>
      <td>${fmt(m.primary.other+m.secondary.other)}</td><td><span class="analysis-status" style="--swatch:${colors[mapStatus(m)]}"><i></i>${ui(mapStatus(m))}</span></td></tr>`).join('')}</tbody></table>`;
  }
  function open(){
    const panel=$('#analysisPanel');
    if(!panel)return;
    panel.open=true;panel.scrollIntoView({block:'start'});panel.querySelector('summary').focus({preventScroll:true});
  }
  async function start3d(){
    if(view3d)return;
    planner.closePreview();
    view3d=true;const token=++mountToken;
    $('#analysisView2d').setAttribute('aria-pressed','false');
    $('#analysisView3d').setAttribute('aria-pressed','true');
    $('#analysisMap3d').hidden=false;
    $('#analysis3dStatus').textContent=ui('loading3d');
    try{
      await body3D.mountAnalysis($('#analysis3dHost'),{
        label:ui('rotate3d'),state:id=>stateCodes[report.muscles[id]?mapStatus(report.muscles[id]):'untargeted'],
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
  function weeklyMap(){
    const l=science.l;
    return '<div class="weekly-map"><div class="weekly-map-figures">'+body('front')+body('rear')+'</div><div><div class="science-toolbar"><label>'+l("Coverage display")+'<select id="weeklyMapPeriod"><option value="planned">'+l("Planned")+'</option><option value="completed">'+l("Completed")+'</option></select></label><label>'+l("Muscle role")+'<select id="weeklyMapRole"><option value="primary">'+l("Primary working sets")+'</option><option value="secondary">'+l("Secondary working sets")+'</option></select></label></div><label>'+l("Muscle group")+'<select id="weeklyMuscle">'+ids.map(id=>'<option value="'+safe(id)+'">'+safe(name(id))+'</option>').join('')+'</select></label><p id="weeklyMuscleDetail" role="status"></p><p class="science-kicker">'+l("Map colors represent selected working-set counts. Completed counts are logged executions, never measured activation or recovery.")+'</p></div></div>';
  }
  function bindWeeklyMap(planned,completed){
    const map=$('.weekly-map');if(!map)return;
    const select=$('#weeklyMuscle'),period=$('#weeklyMapPeriod'),role=$('#weeklyMapRole');
    function paint(id){
      select.value=id;
      const p=planned[id]||{primary:0,secondary:0},c=completed[id]||{primary:0,secondary:0};
      $('#weeklyMuscleDetail').textContent=name(id)+' · '+science.l("Planned")+' '+p.primary+' / '+p.secondary+' · '+science.l("Completed")+' '+c.primary+' / '+c.secondary+' ('+science.l("Primary / secondary working sets")+')';
      const counts=period.value==='planned'?planned:completed,field=role.value,max=Math.max(1,...Object.values(counts).map(c=>c[field]));
      map.querySelectorAll('[data-analysis-muscle]').forEach(node=>{
        const mid=node.dataset.analysisMuscle,m=counts[mid]||{primary:0,secondary:0};
        const ratio=m[field]/max,status=!m[field]?'untargeted':ratio<=.33?'relativeLow':ratio<=.66?'relativeMid':'relativeHigh';
        node.setAttribute('fill',colors[status]);node.classList.toggle('selected',mid===id);node.classList.toggle('secondary-involvement',m.secondary>0);node.setAttribute('aria-pressed',String(mid===id));
        node.setAttribute('aria-label',name(mid)+' · '+m.primary+' / '+m.secondary);
      });
    }
    select.onchange=period.onchange=role.onchange=()=>paint(select.value);
    map.addEventListener('click',event=>{const node=event.target.closest('[data-analysis-muscle]');if(node)paint(node.dataset.analysisMuscle);});
    map.addEventListener('keydown',event=>{const node=event.target.closest('[data-analysis-muscle]');if(node&&['Enter',' '].includes(event.key)){event.preventDefault();paint(node.dataset.analysisMuscle);}});
    paint(ids.find(id=>planned[id]?.primary)||ids[0]);
  }
  return {update,open,stop3d,beforePreview,weeklyMap,bindWeeklyMap};
})();
