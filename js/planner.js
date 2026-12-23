// One local workout draft with reversible, versioned UTF-8 JSON sharing.
const planner=(()=>{
  const storageKey='fitness.planner.v1',maxCode=100000,maxExercises=100,maxSets=30;
  const limits=plannerSets.limits;
  const ui=key=>t('plannerUi')[key];
  const blankSet=plannerSets.blank;
  const blank=()=>({v:1,n:'',notes:'',ex:[]});
  const compact=matchMedia('(max-width: 900px)');
  const mobile=compact;
  const narrowPicker=matchMedia('(max-width: 1199px)');
  const hover=matchMedia('(hover: hover) and (pointer: fine)');
  let state=blank(),catalogue=[],byId=new Map(),initialized=false,mounted=false,renderedLanguage='';
  let pickerQuery='',pickerMuscle='',pickerEquipment='',visible=30,pickerOpen=false,analysisMode=false,storageStatus='draft';
  let previewAnchor=null,pendingAnchor=null,previewPinned=false,openTimer=0,closeTimer=0;
  const root=()=>$('#plannerPage');
  const codeDialog=()=>$('#plannerCodeDialog');
  const preview=()=>$('#plannerPreview');
  const fail=key=>{throw new Error(key);};
  function numberValue(value,key){
    if(value==='')return '';
    if(typeof value!=='string'&&typeof value!=='number')fail('invalidValues');
    const string=String(value);
    if(string.length>24||!/^(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(string)||
      !Number.isFinite(Number(string))||Number(string)<0||Number(string)>limits[key])fail('invalidValues');
    return string;
  }
  function validate(value){
    if(!value||![1,2,3].includes(value.v)||!Array.isArray(value.ex))fail('invalidCode');
    if(value.ex.length>maxExercises)fail('tooLarge');
    const name=Object.hasOwn(value,'n')?value.n:'',notes=Object.hasOwn(value,'notes')?value.notes:'';
    if(typeof name!=='string'||typeof notes!=='string'||name.length>80||notes.length>300||/[\r\n]/.test(name))fail('invalidCode');
    const defs=value.v===3?plannerSequences.validateDefinitions(value.defs??[],byId,numberValue):[];
    const instanceIds=new Set();
    const normalized={v:1,n:name,notes,ex:value.ex.map(entry=>{
      if(value.v===3&&plannerSequences.isInstance(entry))return plannerSequences.validateInstance(entry,defs,byId,numberValue,instanceIds);
      if(!entry||!byId.has(entry.i))fail('unknownExercise');
      if(!Array.isArray(entry.sets))fail('invalidCode');
      if(entry.sets.length>maxSets)fail('tooLarge');
      return {i:entry.i,sets:entry.sets.map(set=>{
        if(!set||!Object.hasOwn(set,'r')||!Object.hasOwn(set,'w'))fail('invalidValues');
        const result={r:numberValue(set.r,'r'),w:numberValue(set.w,'w'),t:numberValue(Object.hasOwn(set,'t')?set.t:'','t')};
        if(value.v>=2)for(const key of ['d','dist','rir','side']){
          if(!Object.hasOwn(set,key))continue;
          const val=key==='side'?set[key]:numberValue(set[key],key);
          if(key==='side'&&!['','left','right','both'].includes(val))fail('invalidValues');
          if(val!=='')result[key]=val;
        }
        return result;
      })};
    })};
    if(defs.length)normalized.defs=defs;
    if(plannerSequences.executionCount(normalized)>plannerSequences.maxExecutions)fail('tooLarge');
    normalized.v=plannerSequences.version(normalized);
    return normalized;
  }
  function encode(){
    const validated=validate(plannerSequences.shareDraft(state));
    const bytes=new TextEncoder().encode(JSON.stringify(validated));
    let binary='';
    for(const byte of bytes)binary+=String.fromCharCode(byte);
    const code='FL'+validated.v+'.'+btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/g,'');
    if(code.length>maxCode)fail('tooLarge');
    return code;
  }
  function decode(raw){
    let code=String(raw).trim();
    if(code.length>maxCode+2048)fail('tooLarge');
    if(code.includes('#'))code=code.slice(code.indexOf('#')+1);
    if(code.startsWith('planner/import/'))code=code.slice(15);
    else if(code.startsWith('workout='))code=code.slice(8);
    if(code.length>maxCode)fail('tooLarge');
    if(!/^FL[123]\.[A-Za-z0-9_-]+$/.test(code))fail('invalidCode');
    let value;
    try{
      let payload=code.slice(4).replace(/-/g,'+').replace(/_/g,'/');
      payload+='='.repeat((4-payload.length%4)%4);
      const bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0));
      value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
    }catch{fail('invalidCode');}
    if(value?.v!==Number(code[2]))fail('invalidCode');
    return plannerSequences.mergeImported(state,validate(value));
  }
  function setCatalogue(records){
    catalogue=records;
    byId=new Map(records.map(e=>[e.id,e]));
    if(initialized)return;
    initialized=true;
    try{
      const saved=localStorage.getItem(storageKey);
      if(saved){state=validate(JSON.parse(saved));storageStatus='saved';}
    }catch{storageStatus='draftInvalid';}
  }
  function metrics(){
    const resolved=plannerSequences.resolve(state);
    const sets=resolved.ex.flatMap(entry=>entry.sets.map(set=>({set,e:byId.get(entry.i)})));
    const eligible=sets.filter(({e,set})=>workoutAnalysis.externalLoad(e,set));
    const entered=eligible.filter(({set})=>set.r!==''&&set.w!=='');
    const incomplete=sets.filter(({e,set})=>plannerSets.missing(e,set));
    $('#plannerExerciseCount').textContent=resolved.ex.length;
    $('#plannerSetCount').textContent=sets.length;
    $('#plannerVolume').textContent=entered.length?new Intl.NumberFormat(language==='hr'?'hr-HR':'en',{maximumFractionDigits:6}).format(entered.reduce((sum,{set})=>sum+Number(set.r)*Number(set.w),0))+' kg·rep':'–';
    $('#plannerVolumeCoverage').textContent=ui('volumeCoverage').replace('{n}',entered.length).replace('{total}',eligible.length);
    const time=plannerSequences.knownTime(state);
    $('#plannerSequenceTime').hidden=!state.ex.some(plannerSequences.isInstance);
    $('#plannerSequenceTime').textContent=t('sequenceUi').knownTime.replace('{n}',time.entered?new Intl.NumberFormat(language).format(time.seconds):'–')+(time.missing?' · '+t('sequenceUi').partialTime:'');
    $('#plannerSequenceExecutions').hidden=!state.ex.some(plannerSequences.isInstance);
    $('#plannerSequenceExecutions').textContent=t('sequenceUi').executions.replace('{n}',sets.length);
    $('#plannerIncomplete').textContent=incomplete.length?ui('incompleteSets')+' · '+incomplete.length:'';
    for(const node of root().querySelectorAll('[data-set-status]')){
      const entry=state.ex[Number(node.dataset.entry)],set=entry?.sets[Number(node.dataset.set)];
      const missing=set&&plannerSets.missing(byId.get(entry.i),set);
      node.textContent=missing?ui('incompleteSet'):'';
      node.closest('.planner-set-row').classList.toggle('incomplete',!!missing);
    }
    workoutAnatomy.update(state,catalogue);
  }
  function persist(){
    state.v=plannerSequences.version(state);
    try{localStorage.setItem(storageKey,JSON.stringify(state));storageStatus='saved';}
    catch{storageStatus='storageUnavailable';}
    if(mounted){$('#plannerSaved').textContent=ui(storageStatus);metrics();}
  }
  function announce(key){
    const status=$('#plannerStatus');
    if(status)status.textContent=ui(key);
  }
  function thumb(e){
    return `<button type="button" class="planner-thumb" data-preview-id="${safe(e.id)}" aria-haspopup="dialog" aria-expanded="false"
      aria-controls="plannerPreview" aria-label="${ui('thumbnail')} · ${safe(e.name[language])}" title="${ui('thumbnail')}">
      <img src="${safe(e.media.image)}" alt="" loading="lazy" decoding="async">
      <span class="planner-thumb-play" aria-hidden="true">▶</span></button>`;
  }
  function muscleIds(e){
    return [...new Set([...e.muscles.primary,...e.muscles.secondary,...regions(e,'primary'),...regions(e,'secondary')])];
  }
  function fillPickerFilters(){
    const muscle=Object.fromEntries([...new Set(catalogue.flatMap(muscleIds))].sort().map(id=>[id,t('muscles')[id]||id]));
    const equipment=Object.fromEntries(catalogue.flatMap(e=>equipmentFilterEntries(e,language)));
    options('plannerMuscle','allGroups',muscle);
    options('plannerEquipment','allEquipment',equipment);
    $('#plannerMuscle').value=pickerMuscle;
    $('#plannerEquipment').value=pickerEquipment;
  }
  function matchesWords(e,words){
      const text=normalizeSearch([...exerciseSearchNames(e),e.equipment.hr,e.equipment.en,e.categories.includes('hypertrophy')?'bodybuilding body building bodibilding izgradnja mišića hypertrophy hipertrofija':'',...Object.values(e.muscles.names).map(m=>m.latin),...(e.sports||[]).flatMap(({sport})=>[sport,translations.hr.sportNames[sport],translations.en.sportNames[sport]])].join(' '));
      return words.every(word=>text.includes(word));

  }
  function pickerResults(resetScroll=false){
    closePreview();
    const words=normalizeSearch(pickerQuery).split(' ').filter(Boolean);
    const matches=catalogue.filter(e=>{
      if(pickerMuscle&&!muscleIds(e).includes(pickerMuscle))return false;
      if(pickerEquipment&&!equipmentFilterEntries(e,language).some(([key])=>key===pickerEquipment))return false;
      return matchesWords(e,words);
    });
    if(words.length)matches.sort((a,b)=>exerciseSearchRank(b,pickerQuery)-exerciseSearchRank(a,pickerQuery));
    $('#plannerPickerCount').textContent=t('results')+' · '+matches.length;
    $('#plannerPickerList').innerHTML=matches.slice(0,visible).map(e=>`<article class="planner-picker-row">
      ${thumb(e)}<div class="picker-copy"><strong>${safe(e.name[language])}</strong>
        <small lang="${language==='en'?'hr':'en'}">${safe(e.name[language==='en'?'hr':'en'])}</small>
        <small>${safe(e.equipment[language])}</small></div>
      <button type="button" class="planner-add" data-add-id="${safe(e.id)}" aria-label="${ui('add')} · ${safe(e.name[language])}">${icon('plus')} <span>${ui('add')}</span></button></article>`).join('')||
      `<p class="planner-picker-empty">${ui('emptyResults')}</p>`;
    $('#plannerMore').hidden=visible>=matches.length;
    if(resetScroll)$('#plannerPickerList').scrollTop=0;
  }
  function control(action,entry,set,iconName,label,disabled=false){
    const attr=set===null?'':` data-set="${set}"`;
    return `<button type="button" class="planner-icon" data-action="${action}" data-entry="${entry}"${attr}
      aria-label="${safe(label)}" title="${safe(label)}" ${disabled?'disabled':''}>${icon(iconName)}</button>`;
  }
  function setRow(set,j,entry,k){
    const name=byId.get(entry.i).name[language],number=j+1;
    return `<div class="planner-set-row">
      <span class="planner-set-number" aria-label="${ui('set')} ${number}">${number}</span>
      <div class="planner-set-fields">${[...new Set([...plannerSets.fields(byId.get(entry.i)),...plannerSets.keys.filter(key=>plannerSets.entered(set,key))])].map(key=>{
        const title=ui(plannerSets.labels[key]),attributes=`data-value="${key}" data-entry="${k}" data-set="${j}" aria-label="${safe(name)} · ${ui('set')} ${number} · ${title}"`;
        return `<label class="planner-set-value"><span>${title}</span>${key==='side'?
          `<select ${attributes}><option value="">–</option>${['left','right','both'].map(side=>`<option value="${side}" ${set.side===side?'selected':''}>${ui(side)}</option>`).join('')}</select>`:
          `<input type="number" inputmode="decimal" min="0" max="${limits[key]}" step="any" value="${safe(set[key]??'')}" placeholder="–" ${attributes}>`}</label>`;
      }).join('')}</div>
      <span class="planner-set-status" data-set-status data-entry="${k}" data-set="${j}"></span>
      <div class="planner-set-actions">
        ${control('set-up',k,j,'up',ui('moveUp')+' · '+ui('set')+' '+number,j===0)}
        ${control('set-down',k,j,'down',ui('moveDown')+' · '+ui('set')+' '+number,j===entry.sets.length-1)}
        ${control('set-remove',k,j,'close',ui('removeSet')+' '+number)}
      </div></div>`;
  }
  function renderWorkout(){
    $('#plannerExercises').innerHTML=state.ex.length?state.ex.map((entry,k)=>{
      if(plannerSequences.isInstance(entry))return sequenceUI.card(entry,k);
      const e=byId.get(entry.i);
      return `<article class="planner-exercise" data-workout-entry="${k}">
        <div class="planner-exercise-heading">${thumb(e)}<div class="planner-exercise-name">
          <strong>${safe(e.name[language])}</strong><small>${safe(e.equipment[language])}</small></div>
          <div class="planner-exercise-actions">
            ${control('exercise-up',k,null,'up',ui('moveUp')+' · '+e.name[language],k===0)}
            ${control('exercise-down',k,null,'down',ui('moveDown')+' · '+e.name[language],k===state.ex.length-1)}
            ${control('exercise-remove',k,null,'close',ui('remove')+' · '+e.name[language])}</div></div>

        ${entry.sets.map((set,j)=>setRow(set,j,entry,k)).join('')}
        <button type="button" class="planner-add-set" data-action="set-add" data-entry="${k}">${icon('plus')} ${ui('addSet')}</button>
      </article>`;
    }).join(''):`<div class="planner-empty"><div class="planner-empty-icon">${icon('planner')}</div>
      <h3>${ui('emptyTitle')}</h3><p>${ui('emptyText')}</p>
      <button type="button" class="planner-secondary" data-picker-toggle aria-controls="plannerPicker">${ui('choose')} ${icon('arrow')}</button></div>`;
    sequenceUI.bindDetails();
  }
  function applyDraft(next){
    closePreview();
    state=next;
    if(mounted){
      $('#plannerName').value=state.n;
      $('#plannerNotes').value=state.notes;
      renderWorkout();sequenceUI.renderPanel();
    }
    persist();
  }
  function reorder(list,from,to){
    if(to<0||to>=list.length)return;
    const [item]=list.splice(from,1);list.splice(to,0,item);
  }
  function modify(button){
    closePreview();
    const {action,entry,set}=button.dataset,k=+entry,j=+set;
    const workout=state.ex[k];
    if(!workout)return;
    let nextEntry=k,nextSet=j,nextAction=action;
    if(action==='exercise-remove'){
      state.ex.splice(k,1);
      nextEntry=Math.min(k,state.ex.length-1);
      nextAction='set-add';announce('removed');
    }else if(action==='exercise-up'||action==='exercise-down'){
      nextEntry=k+(action==='exercise-up'?-1:1);reorder(state.ex,k,nextEntry);
    }else if(action==='set-add'){
      if(workout.sets.length>=maxSets||plannerSequences.executionCount(state)>=plannerSequences.maxExecutions){announce('limitSets');return;}
      workout.sets.push(workout.sets.length?{...workout.sets.at(-1)}:blankSet());
    }else if(action==='set-remove'){
      workout.sets.splice(j,1);nextAction='set-add';
    }else if(action==='set-up'||action==='set-down'){
      nextSet=j+(action==='set-up'?-1:1);reorder(workout.sets,j,nextSet);
    }
    renderWorkout();sequenceUI.refreshLibrary();persist();
    const setSelector=nextAction.startsWith('set-')&&nextAction!=='set-add'? `[data-set="${nextSet}"]`:'';
    const focus=root().querySelector(`[data-action="${nextAction}"][data-entry="${nextEntry}"]${setSelector}`);
    (focus&&!focus.disabled?focus:root().querySelector(`[data-action="set-add"][data-entry="${nextEntry}"]`)||root().querySelector(`[data-workout-entry="${nextEntry}"] summary`)||$('#plannerWorkoutTitle'))?.focus({preventScroll:true});
  }
  function addExercise(id){
    if(state.ex.length>=maxExercises||plannerSequences.executionCount(state)>=plannerSequences.maxExecutions){announce('limitExercises');return;}
    if(!byId.has(id))return;
    closePreview();
    state.ex.push({i:id,sets:[blankSet()]});
    renderWorkout();persist();announce('added');
  }
  function pickerVisibility(){
    const isOpen=(!narrowPicker.matches||pickerOpen)&&!(mobile.matches&&analysisMode);
    $('#plannerPicker').hidden=!isOpen;
    $('#plannerWorkspace').hidden=mobile.matches&&analysisMode;
    const hideAnalysis=mobile.matches&&!analysisMode;
    if(hideAnalysis)workoutAnatomy.stop3d();
    $('#workoutAnatomy').hidden=hideAnalysis;
    $('#plannerAnalysis').setAttribute('aria-pressed',String(analysisMode));
    $('#plannerWorkoutTab').setAttribute('aria-pressed',String(!analysisMode));
    all('[data-picker-toggle]').forEach(button=>button.setAttribute('aria-expanded',isOpen));
  }
  function openPicker(){
    analysisMode=false;pickerOpen=true;pickerVisibility();
    $('#plannerPicker').scrollIntoView({block:'start'});
    $('#plannerPickerQuery').focus({preventScroll:true});
  }
  function collapsePicker(){
    pickerOpen=false;closePreview();pickerVisibility();
    $('#plannerWorkoutTitle').scrollIntoView({block:'start'});
    $('#plannerWorkoutTitle').focus({preventScroll:true});
  }
  function render(){
    if(!initialized){root().innerHTML=`<p role="status">${ui('loading')}</p>`;return;}
    if(mounted&&renderedLanguage===language)return;
    closePreview();workoutAnatomy.stop3d();
    mounted=true;renderedLanguage=language;
    root().innerHTML=`<div class="planner-toolbar">
      <span id="plannerSaved" class="planner-saved" role="status">${ui(storageStatus)}</span>
      <div class="planner-toolbar-actions">
        <button type="button" id="plannerWorkoutTab" class="planner-secondary planner-mobile-only" aria-controls="plannerWorkspace">${ui('workout')}</button>
        <button type="button" id="plannerAnalysis" class="planner-secondary" aria-controls="workoutAnatomy">${t('analysisUi').title}</button>
        <button type="button" id="plannerImport" class="planner-secondary">${ui('importCode')}</button>
        <button type="button" id="plannerShare" class="planner-primary">${ui('share')} ${icon('arrow')}</button>
      </div></div>
      <div class="planner-layout">
        <section id="plannerPicker" class="planner-panel" aria-labelledby="plannerPickerTitle">
          <div class="planner-panel-heading"><h2 id="plannerPickerTitle">${ui('picker')}</h2>
            <button type="button" id="plannerViewWorkout" class="planner-secondary planner-mobile-only">${ui('viewWorkout')}</button></div>
          <div class="planner-picker-filters">
            <label class="planner-search">${icon('search')}<input type="search" id="plannerPickerQuery" placeholder="${ui('search')}" aria-label="${ui('search')}" value="${safe(pickerQuery)}" autocomplete="off"></label>
            <div class="planner-selects"><select id="plannerMuscle" aria-label="${t('filterGroups')}"></select>
              <select id="plannerEquipment" aria-label="${t('equipment')}"></select></div>
            <p id="plannerPickerCount" role="status"></p></div>
          <div id="plannerPickerList"></div>
          <button type="button" id="plannerMore" class="planner-more">${ui('showMore')}</button>
        </section>
        <section id="plannerWorkspace" class="planner-panel" aria-labelledby="plannerWorkoutTitle">
          <div class="planner-panel-heading"><h2 id="plannerWorkoutTitle" tabindex="-1">${ui('workout')}</h2>
            <button type="button" class="planner-primary planner-mobile-only" data-picker-toggle aria-controls="plannerPicker">${icon('plus')} ${ui('choose')}</button></div>
          <div class="planner-workout-form">
            <label for="plannerName">${ui('name')}</label><input id="plannerName" maxlength="80" placeholder="${ui('namePlaceholder')}" value="${safe(state.n)}">
            <div class="planner-workflow"><button type="button" class="planner-secondary" id="plannerSaveWorkout">${science.l("Save workout")}</button><button type="button" class="planner-primary" id="plannerStartWorkout">${science.l("Start workout")}</button><a href="#weekly">${science.l("Open saved workouts")} ${icon("arrow")}</a></div><div class="planner-metrics" aria-label="${ui('workout')}">
              <div><span>${ui('exerciseCount')}</span><strong id="plannerExerciseCount">0</strong></div>
              <div><span>${ui('setCount')}</span><strong id="plannerSetCount">0</strong></div>
              <div title="${ui('volumeHelp')}"><span>${ui('volume')}</span><strong id="plannerVolume">–</strong></div>
            </div>
            <p id="plannerVolumeCoverage" class="planner-volume-help"></p><p class="planner-volume-help">${ui('volumeHelp')}</p><p id="plannerIncomplete" role="status"></p>
            <p id="plannerSequenceTime" class="planner-volume-help" hidden></p>
            <p id="plannerSequenceExecutions" class="planner-volume-help" hidden></p>
            <div class="sequence-toolbar"><button type="button" class="planner-secondary" data-seq-action="create">${t('sequenceUi').create}</button><button type="button" class="planner-secondary" data-seq-action="library">${t('sequenceUi').add}</button></div>
            <section id="sequencePanel" class="sequence-panel" hidden></section>
            <p id="plannerStatus" role="status" aria-live="polite"></p>
            <div id="plannerExercises"></div>
            <label for="plannerNotes">${ui('notes')}</label><textarea id="plannerNotes" rows="3" maxlength="300" placeholder="${ui('notesPlaceholder')}">${safe(state.notes)}</textarea>
          </div>
        </section>
      <section id="workoutAnatomy" class="planner-panel" aria-label="${t('analysisUi').title}"></section></div>`;
    fillPickerFilters();pickerResults();renderWorkout();sequenceUI.renderPanel();metrics();pickerVisibility();
    $('#plannerNotes').value=state.notes;
    $('#plannerSaveWorkout').onclick=()=>{$('#plannerStatus').textContent=training.saveDraft()?science.l("Workout saved. Schedule it or start now."):science.l("Build a workout in the planner first.");};
    $('#plannerStartWorkout').onclick=()=>{if(!plannerSequences.executionCount(state))$('#plannerStatus').textContent=science.l("Build a workout in the planner first.");else training.startDraft();};
    $('#plannerName').oninput=e=>{state.n=e.target.value;persist();};
    $('#plannerNotes').oninput=e=>{state.notes=e.target.value;persist();};
    $('#plannerPickerQuery').oninput=e=>{pickerQuery=e.target.value;visible=30;pickerResults(true);};
    $('#plannerMuscle').onchange=e=>{pickerMuscle=e.target.value;visible=30;pickerResults(true);};
    $('#plannerEquipment').onchange=e=>{pickerEquipment=e.target.value;visible=30;pickerResults(true);};
    $('#plannerMore').onclick=()=>{visible+=30;pickerResults();};
    $('#plannerViewWorkout').onclick=collapsePicker;
    $('#plannerAnalysis').onclick=()=>{analysisMode=true;pickerVisibility();workoutAnatomy.open();};
    $('#plannerWorkoutTab').onclick=()=>{analysisMode=false;workoutAnatomy.stop3d();pickerVisibility();$('#plannerWorkoutTitle').scrollIntoView({block:'start'});$('#plannerWorkoutTitle').focus({preventScroll:true});};
    $('#plannerImport').onclick=()=>openCode('import');
    $('#plannerShare').onclick=()=>openCode('share');
    root().onclick=event=>{
      const button=event.target.closest('button');
      if(!button)return;
      if(button.dataset.previewId){openPreview(button,true);return;}
      if(button.dataset.addId){addExercise(button.dataset.addId);return;}
      if(button.dataset.seqAction){sequenceUI.click(button);return;}
      if(button.dataset.action){modify(button);return;}
      if(button.hasAttribute('data-picker-toggle'))openPicker();
    };
    $('#plannerExercises').oninput=event=>{
      const input=event.target.closest('[data-value]');
      if(!input)return;
      const set=state.ex[+input.dataset.entry]?.sets[+input.dataset.set],key=input.dataset.value;
      if(!set)return;
      try{
        if(input.validity.badInput)fail('invalidValues');
        if(key==='side'){if(!['','left','right','both'].includes(input.value))fail('invalidValues');if(input.value)set.side=input.value;else delete set.side;}
        else{const value=numberValue(input.value,key);if(value===''&&plannerSets.keys.slice(3).includes(key))delete set[key];else set[key]=value;}
        persist();
        $('#plannerStatus').textContent='';
      }catch{input.value=set[key]??'';announce('invalidValues');}
    };
    root().oninput=event=>sequenceUI.input(event);
    root().onchange=event=>sequenceUI.change(event);
    root().onpointerover=event=>{
      const button=event.target.closest('[data-preview-id]');
      if(button&&event.pointerType==='mouse'&&hover.matches&&!compact.matches&&!button.contains(event.relatedTarget))queuePreview(button);
    };
    root().onpointerout=event=>{
      const button=event.target.closest('[data-preview-id]');
      if(button&&!button.contains(event.relatedTarget)){
        if(pendingAnchor===button){
          clearTimeout(openTimer);pendingAnchor=null;
          if(previewAnchor&&!preview().contains(event.relatedTarget)&&!previewAnchor.contains(event.relatedTarget))scheduleClose();
        }
        if(previewAnchor===button&&!preview()?.contains(event.relatedTarget))scheduleClose();
      }
    };
    root().onfocusin=event=>{
      if(previewAnchor&&!previewPinned&&event.target.matches('#plannerWorkspace input,#plannerWorkspace textarea'))closePreview();
    };
  }
  function shareUrl(code){
    const url=new URL(location.href);
    url.hash='planner/import/'+code;
    return url.href;
  }
  async function copy(field){
    if(!field?.value)return;
    try{await navigator.clipboard.writeText(field.value);$('#plannerCodeStatus').textContent=ui('copied');}
    catch{field.focus();field.select();$('#plannerCodeStatus').textContent=ui('copyManual');}
  }
  function openCode(kind,raw='',error=''){
    closePreview();
    const dlg=codeDialog(),sharing=kind==='share';
    let code='',url='';
    if(sharing){
      try{code=encode();url=code.length<=16000?shareUrl(code):'';}
      catch(err){error=err.message;}
    }
    dlg.innerHTML=`<button type="button" class="close" id="plannerCodeClose" aria-label="${ui('close')}">${icon('close')}</button>
      <h2 id="plannerCodeTitle">${ui(sharing?'shareTitle':'importTitle')}</h2>
      <p>${ui(sharing?'shareDesc':'importDesc')}</p>
      <label for="plannerCodeField">${ui('code')}</label>
      <textarea id="plannerCodeField" rows="5" spellcheck="false" ${sharing?'readonly':''}>${safe(sharing?code:raw)}</textarea>
      ${sharing&&url?`<label for="plannerLinkField">${ui('link')}</label><textarea id="plannerLinkField" rows="2" readonly spellcheck="false">${safe(url)}</textarea>`:''}
      <p id="plannerCodeStatus" role="status">${error?ui(error)||ui('invalidCode'):sharing&&code&&!url?ui('longLink'):''}</p>
      <div class="planner-code-actions">${sharing?
        `<button type="button" id="plannerCopyCode" class="planner-primary" ${code?'':'disabled'}>${ui('copyCode')}</button>
          ${url?`<button type="button" id="plannerCopyLink" class="planner-secondary">${ui('copyLink')}</button>`:''}`:
        `<button type="button" id="plannerConfirmImport" class="planner-primary">${ui('import')}</button>`}</div>`;
    $('#plannerCodeClose').onclick=()=>dlg.close();
    if(sharing){
      $('#plannerCopyCode').onclick=()=>copy($('#plannerCodeField'));
      if($('#plannerCopyLink'))$('#plannerCopyLink').onclick=()=>copy($('#plannerLinkField'));
    }else $('#plannerConfirmImport').onclick=()=>{
      try{
        const next=decode($('#plannerCodeField').value);
        sequenceUI.close();applyDraft(next);dlg.close();announce('imported');
      }catch(err){$('#plannerCodeStatus').textContent=ui(err.message)||ui('invalidCode');}
    };
    if(!dlg.open)dlg.showModal();
    $('#plannerCodeField').focus();
    if(sharing)$('#plannerCodeField').select();
  }
  function route(action,code){
    if(!initialized)return;
    if(action==='import'||action==='share'){
      history.replaceState(null,'','#planner');
      if(action==='import'&&code){
        try{const next=decode(code);sequenceUI.close();applyDraft(next);announce('imported');}
        catch(error){openCode('import',code,error.message);}
      }else openCode(action);
    }
  }
  function cancelTimers(){
    clearTimeout(openTimer);clearTimeout(closeTimer);pendingAnchor=null;
  }
  function queuePreview(button){
    clearTimeout(closeTimer);
    if(previewPinned||previewAnchor===button)return;
    clearTimeout(openTimer);pendingAnchor=button;
    openTimer=setTimeout(()=>{if(pendingAnchor===button&&button.isConnected&&mounted)openPreview(button,false);},300);
  }
  function scheduleClose(){
    clearTimeout(closeTimer);
    if(!previewPinned)closeTimer=setTimeout(()=>closePreview(),240);
  }
  function positionPreview(){
    if(!previewAnchor||preview().hidden||compact.matches)return;
    const anchor=previewAnchor.getBoundingClientRect(),panel=$('#plannerPreviewPanel');
    if(anchor.bottom<0||anchor.top>innerHeight){closePreview();return;}
    const width=panel.offsetWidth,height=panel.offsetHeight;
    let left,top;
    if(previewAnchor.closest('#plannerPicker')){
      // Leave the entire thumbnail column reachable while the pointer moves
      // down the picker, and avoid covering the selected row's Add button.
      left=anchor.right+8;
      top=anchor.bottom+height+8<=innerHeight-10?anchor.bottom+8:anchor.top-height-8;
    }else{
      left=anchor.left-width-8>=10?anchor.left-width-8:anchor.right+8;
      top=anchor.top-24;
    }
    panel.style.left=Math.max(10,Math.min(left,innerWidth-width-10))+'px';
    panel.style.top=Math.max(10,Math.min(top,innerHeight-height-10))+'px';
  }
  function closePreview(restore=false){
    cancelTimers();
    if(!previewAnchor)return;
    const anchor=previewAnchor,focusWasInside=preview().contains(document.activeElement);
    anchor.setAttribute('aria-expanded','false');
    previewAnchor=null;previewPinned=false;
    movement.stopPlanner();
    preview().hidden=true;preview().replaceChildren();
    if(restore&&(focusWasInside||anchor.isConnected))anchor.focus({preventScroll:true});
  }
  function openPreview(button,explicit){
    workoutAnatomy.beforePreview();
    if(!mounted||page!=='planner')return;
    if(previewAnchor===button&&explicit){
      previewPinned=true;$('#plannerPreviewClose').focus({preventScroll:true});return;
    }
    closePreview();
    const e=byId.get(button.dataset.previewId);
    if(!e)return;
    previewAnchor=button;previewPinned=explicit;
    button.setAttribute('aria-expanded','true');
    const overlay=preview();
    overlay.innerHTML=`<section id="plannerPreviewPanel" role="dialog" aria-modal="${compact.matches}" aria-labelledby="plannerPreviewTitle">
      <div class="planner-preview-heading"><strong id="plannerPreviewTitle">${safe(e.name[language])}</strong>
        <button type="button" id="plannerPreviewClose" class="planner-icon" aria-label="${ui('closePreview')}">${icon('close')}</button></div>
      <div id="plannerPreviewScreen" class="screen"><img src="${safe(e.media.image)}" alt="${safe(e.name[language])}">
        <span role="status">${t('motion').loading}</span></div>
      <div id="plannerPreviewControls" class="planner-preview-controls" hidden>
        <button type="button" id="plannerPreviewPlay" class="planner-primary"></button>
        <input id="plannerPreviewPhase" type="range" min="0" max="1" step=".001" value="0" aria-label="${t('motion').progress}">
      </div></section>`;
    overlay.hidden=false;positionPreview();
    $('#plannerPreviewClose').onclick=()=>closePreview(true);
    overlay.onpointerenter=()=>clearTimeout(closeTimer);
    overlay.onpointerleave=event=>{if(!button.contains(event.relatedTarget))scheduleClose();};
    overlay.onclick=event=>{if(event.target===overlay)closePreview(true);};
    if(explicit)$('#plannerPreviewClose').focus({preventScroll:true});
    if(e.media.animation)movement.mountExercisePreview(e,$('#plannerPreviewScreen'),{
      root:$('#plannerPreviewControls'),play:$('#plannerPreviewPlay'),phase:$('#plannerPreviewPhase')
    });
    else $('#plannerPreviewScreen [role=status]').textContent=ui('unavailable');
  }
  function suspend(){
    if(!mounted)return;
    mounted=false;sequenceUI.close();
    workoutAnatomy.stop3d();
    closePreview();if(codeDialog().open)codeDialog().close();if($('#plannerReplaceDialog').open)$('#plannerReplaceDialog').close();
  }
  compact.addEventListener('change',()=>{
    closePreview();if(mounted)pickerVisibility();
  });
  mobile.addEventListener('change',()=>{if(mounted)pickerVisibility();});
  narrowPicker.addEventListener('change',()=>{if(mounted)pickerVisibility();});
  document.addEventListener('pointerdown',event=>{
    if(previewAnchor&&!preview().contains(event.target)&&!previewAnchor.contains(event.target)&&!event.target.closest('[data-preview-id]'))closePreview();
  });
  document.addEventListener('keydown',event=>{
    if(!previewAnchor)return;
    if(event.key==='Escape'){event.preventDefault();closePreview(previewPinned||preview().contains(document.activeElement));}
    else if(event.key==='Tab'&&compact.matches){
      const buttons=[...preview().querySelectorAll('button:not([disabled]),input')].filter(el=>el.offsetParent);
      if(!buttons.length)return;
      if(event.shiftKey&&document.activeElement===buttons[0]){event.preventDefault();buttons.at(-1).focus();}
      else if(!event.shiftKey&&document.activeElement===buttons.at(-1)){event.preventDefault();buttons[0].focus();}
    }
  });
  window.addEventListener('resize',positionPreview);
  document.addEventListener('scroll',positionPreview,true);
  function confirmReplacement(index,id,describe){
    const origin=plannerSequences.resolve(state).ex[index]?.origin;
    if(!origin)return;
    if(origin.stepId){focusSet(index,0);return;}
    index=origin.workoutIndex;
    const source=state.ex[index],target=byId.get(id);
    if(!source||!target)return;
    const original=byId.get(source.i),next={...state,ex:state.ex.map((entry,i)=>i===index?{i:id,sets:plannerSets.replacementSets(original,target,entry.sets)}:entry)};
    const dlg=$('#plannerReplaceDialog');
    closePreview();
    dlg.innerHTML=`<h2 id="plannerReplaceTitle">${ui('replaceTitle')}</h2><p>${safe(original.name[language])} · ${safe(target.name[language])}</p>
      ${describe(next)}<p>${ui('replaceParameters')}</p><div class="planner-code-actions"><button type="button" class="planner-secondary" id="plannerCancelReplace">${ui('cancel')}</button><button type="button" class="planner-primary" id="plannerConfirmReplace">${ui('replace')}</button></div>`;
    $('#plannerCancelReplace').onclick=()=>dlg.close();
    $('#plannerConfirmReplace').onclick=()=>{applyDraft(next);dlg.close();announce('replaced');$('#analysisFeedback').querySelector('button')?.focus({preventScroll:true});};
    dlg.showModal();$('#plannerCancelReplace').focus();
  }
  function focusSet(index,set){
    analysisMode=false;pickerVisibility();
    const origin=plannerSequences.resolve(state).ex[index]?.origin;
    if(!origin)return;
    if(origin.stepId){sequenceUI.focusStep(origin);return;}
    const row=root().querySelector(`[data-set-status][data-entry="${origin.workoutIndex}"][data-set="${set}"]`)?.closest('.planner-set-row');
    row?.scrollIntoView({block:'center'});
    row?.querySelector('input,select')?.focus({preventScroll:true});
  }
  function sequenceCommit(next,render=true){
    try{
      const normalized=validate(next);
      if(render)applyDraft(normalized);else{state=normalized;persist();}
      return true;
    }catch(error){announce(error.message);return false;}
  }
  const sequenceUI=plannerSequenceUI.create({
    getState:()=>state,records:()=>catalogue,exercise:id=>byId.get(id),
    matchesWords,thumb,control,commit:sequenceCommit,closePreview,
    showWorkspace:()=>{analysisMode=false;pickerVisibility();}
  });
  function addFromComparison(id){
    if(!byId.has(id)||state.ex.length>=maxExercises||plannerSequences.executionCount(state)>=plannerSequences.maxExecutions)return false;
    applyDraft({...state,ex:state.ex.concat({i:id,sets:[blankSet()]})});return true;
  }
  function replaceFromComparison(index,id){
    const source=state.ex[index],target=byId.get(id);
    if(!source?.i||!target)return false;
    if(!confirm((language==='en'?'Replace ':'Zamijeni ')+byId.get(source.i).name[language]+' → '+target.name[language]+'?'))return false;
    applyDraft({...state,ex:state.ex.map((entry,i)=>i===index?{i:id,sets:plannerSets.replacementSets(byId.get(entry.i),target,entry.sets)}:entry)});return true;
  }
  function openSaved(draft){applyDraft(validate(plannerSequences.mergeImported(state,validate(draft))));}
  return {setCatalogue,render,route,suspend,confirmReplacement,focusSet,closePreview,snapshot:()=>structuredClone(state),validateDraft:validate,openSaved,addFromComparison,replaceFromComparison};
})();
