const training=(()=>{
  const key='fitness.training.v1';
  const empty=()=>({v:1,workouts:[],schedule:[],history:[],session:null,targets:{min:'',max:''}});
  let state=empty(),ready=false,week=0,tick=0,storageError=false;
  const l=science.l,root=()=>$('#sciencePage'),id=()=>plannerSequences.id();
  const exercise=i=>data.find(e=>e.id===i);
  const local=e=>safe(e?.name?.[language]||'');
  const get=i=>state.workouts.find(w=>w.id===i);
  const button=(action,label,ref='',disabled=false)=>'<button type="button" '+(disabled?'disabled ':'')+'class="science-button '+(['save','start','startDraft','startScheduled','complete','finish','schedule','timerStart'].includes(action)?'science-primary':['delete','discard','unschedule'].includes(action)?'science-danger':'science-secondary')+'" data-training="'+action+'" data-ref="'+safe(ref)+'">'+label+'</button>';
  const links=()=>'<nav class="science-toolbar science-tabs" aria-label="'+l("Training tools")+'"><a href="#planner">'+t('planner')+'</a><a href="#weekly">'+science.title('weekly')+'</a><a href="#workout">'+science.title('workout')+'</a><a href="#history">'+science.title('history')+'</a></nav>';
  const message=text=>{const el=$('#trainingStatus');if(el)el.textContent=text;};
  function persist(){try{localStorage.setItem(key,JSON.stringify(state));storageError=false;return true;}catch(error){storageError=true;message(l("Local storage failed. Export a backup."));return false;}}
  function validNumber(value,max){return value===''||(typeof value==='string'||typeof value==='number')&&String(value).trim()!==''&&Number.isFinite(Number(value))&&Number(value)>=0&&Number(value)<=max;}
  function validate(raw){
    if(!raw||raw.v!==1||!Array.isArray(raw.workouts)||!Array.isArray(raw.schedule)||!Array.isArray(raw.history)||raw.workouts.length>200||raw.schedule.length>3000||raw.history.length>2000)throw Error('format');
    const ids=new Set(),scheduleIds=new Set(),historyIds=new Set();
    const validId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(value);
    const workouts=raw.workouts.map(w=>{if(!validId(w.id)||ids.has(w.id)||typeof w.name!=='string'||w.name.length>80)throw Error('workout');ids.add(w.id);return {id:w.id,name:w.name,draft:planner.validateDraft(w.draft)};});
    const schedule=raw.schedule.map(s=>{if(!ids.has(s.workoutId)||!validId(s.id)||scheduleIds.has(s.id)||!/^\d{4}-\d{2}-\d{2}$/.test(s.date)||!Number.isFinite(Date.parse(s.date))||new Date(s.date).toISOString().slice(0,10)!==s.date)throw Error('schedule');scheduleIds.add(s.id);return {id:s.id,workoutId:s.workoutId,date:s.date};});
    function task(row){
      if(!row||!exercise(row.i)||!row.plan||typeof row.plan!=='object')throw Error('task');
      for(const field of Object.keys(plannerSets.limits))if(row.plan[field]!==undefined&&!validNumber(row.plan[field],plannerSets.limits[field]))throw Error('task value');
      return row;
    }
    function session(s,complete){
      if(!s||!validId(s.id)||historyIds.has(s.id)||typeof s.name!=='string'||s.name.length>80||!Number.isFinite(s.startedAt)||!Array.isArray(s.tasks)||s.tasks.length>plannerSequences.maxExecutions||!Array.isArray(s.done)||s.done.length>s.tasks.length||complete&&s.done.length!==s.tasks.length)throw Error('session');
      s.tasks.forEach(task);historyIds.add(s.id);
      for(const [index,row] of s.done.entries()){
        if(row.index!==index||!row.actual||typeof row.actual!=='object')throw Error('log');
        for(const [field,value] of Object.entries(row.actual))if(!validNumber(value,field==='rpe'?10:plannerSets.limits[field]??-1))throw Error('actual value');
      }
      if(complete&&!Number.isFinite(s.finishedAt))throw Error('date');
      if(s.scheduleId!=null&&!validId(s.scheduleId))throw Error('schedule reference');
      if(s.timerDuration!==undefined&&!validNumber(s.timerDuration,86400))throw Error('timer duration');
      if(!complete&&s.timer&&(!Number.isFinite(s.timer.ms)||s.timer.ms<0||s.timer.ms>86400000||s.timer.end!==null&&!Number.isFinite(s.timer.end)))throw Error('timer');
      return s;
    }
    const targets={min:'',max:''};for(const k of Object.keys(targets)){if(!validNumber(raw.targets?.[k]??'',1000))throw Error('target');targets[k]=String(raw.targets?.[k]??'');}
    if(targets.min!==''&&targets.max!==''&&Number(targets.min)>Number(targets.max))throw Error('target order');
    return {v:1,workouts,schedule,history:raw.history.map(s=>session(s,true)),session:raw.session?session(raw.session,false):null,targets};
  }
  function load(){if(ready)return;ready=true;try{const raw=localStorage.getItem(key);if(raw)state=validate(JSON.parse(raw));}catch(error){console.error('Training data could not be loaded',error);ready=false;}}
  function snapshot(w){
    let draft=structuredClone(w.draft);draft.n=w.name;
    for(const def of plannerSequences.definitions(planner.snapshot())){
      if(plannerSequences.definition(draft,def.id))draft=plannerSequences.updateDefinition(draft,def);
    }
    return planner.validateDraft(draft);
  }
  function tasks(w){
    const draft=snapshot(w),rows=[];
    for(const entry of draft.ex){
      if(plannerSequences.isInstance(entry)){
        const def=plannerSequences.definition(draft,entry.ref);
        for(const row of plannerSequences.schedule(entry,def))rows.push({i:row.step.i,plan:row.set,sequence:def.name,round:row.round,side:row.side});
      }else entry.sets.forEach((set,index)=>rows.push({i:entry.i,plan:set,set:index+1}));
    }
    return rows;
  }
  function dates(){
    const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7)+week*7);
    return Array.from({length:7},(_,i)=>{const a=new Date(d);a.setDate(d.getDate()+i);return {date:[a.getFullYear(),String(a.getMonth()+1).padStart(2,'0'),String(a.getDate()).padStart(2,'0')].join('-'),label:a.toLocaleDateString(language,{weekday:'short',day:'numeric',month:'short'})};});
  }
  const kindLabel=k=>({working:l("Resistance"),hold:l("Isometric"),mobility:l("Mobility"),conditioning:l("Endurance"),stability:l("Stability"),skill:l("Skill"),unknown:l("Unclassified")})[k];
  function dateKey(ms){const d=new Date(ms);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');}
  function coverageRows(rows){
    const total={},muscles=Object.fromEntries([...new Set(Object.keys(faces.front).concat(Object.keys(faces.rear)))].filter(i=>!['neutral','quadTendon','distalBiceps','distalTriceps','achilles'].includes(i)).map(i=>[i,{primary:0,secondary:0}]));let incomplete=0;
    for(const task of rows){
      const e=exercise(task.i),kind=workoutAnalysis.kindOf(e);
      total[kind]=(total[kind]||0)+1;
      if(kind!=='working')continue;
      if(workoutAnalysis.incompleteSet(e,task.plan))incomplete++;
      const primary=new Set(regions(e,'primary')),secondary=new Set(regions(e,'secondary').filter(x=>!primary.has(x)));
      for(const [role,ids] of [['primary',primary],['secondary',secondary]])for(const mid of ids){muscles[mid]??={primary:0,secondary:0};muscles[mid][role]++;}
    }
    return {total,muscles,incomplete};
  }
  function coverage(scheduled){return coverageRows(scheduled.flatMap(s=>{const w=get(s.workoutId);return w?tasks(w):[];}));}
  function completedRows(sessions){return sessions.flatMap(s=>s.done.map(row=>({i:s.tasks[row.index].i,plan:row.actual})));}
  function weekly(){
    const ds=dates(),scheduled=state.schedule.filter(s=>ds.some(d=>d.date===s.date));
    const completed=state.history.filter(s=>ds.some(d=>d.date===dateKey(s.finishedAt)));
    const {total,muscles,incomplete}=coverage(scheduled),actual=coverageRows(completedRows(completed));
    const dayOptions=selected=>ds.map(d=>'<option value="'+d.date+'" '+(d.date===selected?'selected':'')+'>'+safe(d.label)+'</option>').join('');
    const activities=counts=>Object.entries(counts).map(([k,n])=>kindLabel(k)+': '+n).join(' · ')||'—';
    const calendar=ds.map(d=>'<section class="weekly-day"><h3>'+safe(d.label)+'</h3>'+scheduled.filter(s=>s.date===d.date).map(s=>'<article class="weekly-event"><strong>'+safe(get(s.workoutId)?.name||l("Untitled workout"))+'</strong><span class="science-kicker">'+l("Planned")+(state.history.some(h=>h.scheduleId===s.id)?' · '+l("Completed"):'')+'</span><div class="weekly-event-actions">'+button('startScheduled',l("Start"),s.id)+button('unschedule',l("Remove"),s.id)+'</div><details><summary>'+l("Move or duplicate")+'</summary><label>'+l("Schedule day")+'<select data-move-day="'+safe(s.id)+'">'+dayOptions(s.date)+'</select></label>'+button('moveScheduled',l("Move"),s.id)+button('duplicateScheduled',l("Duplicate"),s.id)+'</details></article>').join('')+completed.filter(s=>dateKey(s.finishedAt)===d.date).map(s=>'<article class="weekly-event weekly-completed"><strong>'+safe(s.name||l("Untitled workout"))+'</strong><span>'+l("Completed")+' · '+s.done.length+' '+l("completed executions")+'</span><a href="#history">'+l("Training history")+'</a></article>').join('')+'</section>').join('');
    root().innerHTML=links()+'<section class="science-block weekly-calendar"><h2>'+l("Weekly schedule")+'</h2><div class="science-toolbar weekly-week-nav">'+button('previous',l("Previous week"))+'<strong>'+ds[0].date+' – '+ds[6].date+'</strong>'+button('next',l("Next week"))+button('thisWeek',l("This week"))+'</div><div class="science-week">'+calendar+'</div></section>'+
    '<section class="science-block"><h2>'+l("Saved workouts")+'</h2><div class="science-toolbar"><label>'+l("Workout name")+'<input id="savedName" maxlength="80" value="'+safe(planner.snapshot().n)+'"></label>'+button('save',l("Save current draft"))+'</div>'+(!state.workouts.length?emptyState(l("No saved workouts yet.")):'')+'<div class="weekly-library">'+state.workouts.map(w=>'<article class="science-row weekly-saved"><div><strong>'+safe(w.name||l("Untitled workout"))+'</strong><small>'+tasks(w).length+' '+l("planned executions")+'</small></div><div class="weekly-event-actions">'+button('start',l("Start"),w.id)+button('open',l("Open in planner"),w.id)+'</div><div class="weekly-event-actions"><label>'+l("Schedule day")+'<select data-training-day="'+safe(w.id)+'">'+dayOptions('')+'</select></label>'+button('schedule',l("Schedule"),w.id)+'</div><details><summary>'+l("Manage workout")+'</summary><div class="weekly-event-actions">'+button('update',l("Update from draft"),w.id)+button('duplicate',l("Duplicate"),w.id)+button('delete',l("Delete"),w.id)+'</div></details></article>').join('')+'</div></section>'+
    '<section class="science-block"><h2>'+l("Planned weekly coverage")+'</h2><div class="weekly-totals"><div><strong>'+l("Planned")+'</strong><p>'+activities(total)+'</p><p>'+l("Resistance sets with missing inputs")+': '+incomplete+'</p></div><div><strong>'+l("Completed")+'</strong><p>'+activities(actual.total)+'</p><p>'+l("Resistance sets with missing inputs")+': '+actual.incomplete+'</p></div></div>'+workoutAnatomy.weeklyMap()+'<p class="science-kicker"><a href="#evidence/41343037">Pelland et al. (2026)</a> · <a href="#evidence/43155272">Remmert et al. (2026)</a></p><details><summary>'+l("Weekly working-set totals")+'</summary><div class="science-toolbar"><label>'+l("Target primary sets minimum")+'<input type="number" min="0" max="1000" id="targetMin" value="'+safe(state.targets.min)+'"></label><label>'+l("Target maximum")+'<input type="number" min="0" max="1000" id="targetMax" value="'+safe(state.targets.max)+'"></label>'+button('targets',l("Save targets"))+'</div><div class="science-table"><table><thead><tr><th>'+l("Muscle group")+'</th><th>'+l("Planned")+' · '+l("Primary / secondary working sets")+'</th><th>'+l("Completed")+' · '+l("Primary / secondary working sets")+'</th><th>'+l("Target status")+'</th></tr></thead><tbody>'+Object.entries(muscles).map(([m,c])=>'<tr><th>'+safe(t('muscles')[m]||m)+'</th><td>'+c.primary+' / '+c.secondary+'</td><td>'+(actual.muscles[m]?.primary||0)+' / '+(actual.muscles[m]?.secondary||0)+'</td><td>'+(state.targets.min!==''&&c.primary<Number(state.targets.min)?l("Below target"):state.targets.max!==''&&c.primary>Number(state.targets.max)?l("Above target"):state.targets.min!==''||state.targets.max!==''?l("Within target"):'—')+'</td></tr>').join('')+'</tbody></table></div></details></section>'+backup()+'<p id="trainingStatus" role="status"></p>';
    workoutAnatomy.bindWeeklyMap(muscles,actual.muscles);
  }
  function emptyState(text){return '<div class="science-empty"><p>'+text+'</p><a class="science-button science-primary" href="#planner">'+l("Create workout")+'</a></div>';}
  function backup(){return '<section class="science-block"><h2>'+l("Local backup")+'</h2>'+button('backup',l("Export training data"))+'<label>'+l("Import backup JSON")+'<input type="file" id="trainingBackup" accept=".json,application/json"></label></section>';}
  function saveDraft(name=planner.snapshot().n){
    if(!ready||state.workouts.length>=200||!plannerSequences.executionCount(planner.snapshot()))return false;
    const draft=planner.validateDraft(plannerSequences.shareDraft({...planner.snapshot(),n:name.trim()}));
    const saved={id:id(),name:draft.n,draft};state.workouts.push(saved);
    if(!persist()){state.workouts.pop();return false;}return true;
  }
  function startDraft(){
    if(!ready)return false;
    return start({id:null,name:planner.snapshot().n,draft:planner.snapshot()});
  }
  function start(w,scheduleId=null){if(!w)return false;if(state.session&&!confirm(l("Discard the active session and start another?")))return false;const rows=tasks(w);if(!rows.length){message(l("This workout has no sets."));return false;}
    const previous=state.session;state.session={id:id(),workoutId:w.id,scheduleId,name:w.name,startedAt:Date.now(),tasks:rows,done:[],input:{},timer:null};if(!persist()){state.session=previous;return false;}if(page==='workout')render('workout');else location.hash='#workout';return true;}
  const fieldLabel=k=>k==='rpe'?'RPE':t('plannerUi')[plannerSets.labels[k]]||k;
  function remaining(timer){return !timer?0:Math.max(0,timer.end===null?timer.ms:timer.end-Date.now());}
  function timerPaint(){const el=$('#trainingTimer');if(el)el.textContent=Math.ceil(remaining(state.session?.timer)/1000)+' s';}
  function previousPerformance(s,task){
    const match=session=>session.done.slice().reverse().find(row=>session.tasks[row.index].i===task.i&&(!task.side||task.side==='na'||session.tasks[row.index].side===task.side));
    const current=match(s);if(current)return current.actual;
    for(const item of state.history.slice().reverse()){const row=match(item);if(row)return row.actual;}
    return null;
  }
  function workout(){
    const s=state.session;
    if(!s){root().innerHTML=links()+'<p>'+l("Start a saved workout.")+'</p>'+(!state.workouts.length?emptyState(l("No saved workouts yet.")):'')+(plannerSequences.executionCount(planner.snapshot())?button('startDraft',l("Start workout")):'')+state.workouts.map(w=>'<p>'+safe(w.name)+' '+button('start',l("Start"),w.id)+'</p>').join('')+'<p id="trainingStatus" role="status"></p>';return;}
    const task=s.tasks[s.done.length],e=task&&exercise(task.i),next=s.tasks[s.done.length+1];
    const previous=task?previousPerformance(s,task):null;
    const setNumber=task?task.set??s.tasks.slice(0,s.done.length+1).filter(row=>row.i===task.i&&row.sequence===task.sequence&&row.side===task.side).length:0;
    const timer='<section class="science-block workout-timer"><div><h3>'+l("Rest / hold timer")+'</h3><strong id="trainingTimer" aria-live="off"></strong></div><div class="science-toolbar"><label>'+l("Seconds")+'<input type="number" inputmode="numeric" id="timerSeconds" min="0" max="86400" value="'+safe(s.timerDuration??(task?.plan.d||task?.plan.t||''))+'"></label>'+button('timerStart',l("Start timer"))+button('timerPause',l(s.timer?.end===null?"Resume timer":"Pause timer"),'',!s.timer)+button('timerClear',l("Skip timer"))+'</div></section>';
    const actual=task?'<h3>'+l("Actual performance")+'</h3>'+(!previous?'<p class="science-kicker">'+l("No previous performance logged.")+'</p>':'')+'<div class="science-toolbar science-actual">'+[...new Set([...plannerSets.fields(e).filter(k=>!['t','side'].includes(k)),'rir','rpe'])].map(k=>'<label>'+safe(fieldLabel(k))+' <small>'+l("Planned")+' · '+safe(task.plan[k]!==''&&task.plan[k]!==undefined?task.plan[k]:'—')+'</small><small>'+l("Previous")+' · '+safe(previous?.[k]!==''&&previous?.[k]!==undefined?previous[k]:'—')+'</small><input inputmode="decimal" type="number" data-actual="'+k+'" min="0" max="'+(k==='rpe'?10:plannerSets.limits[k])+'" step="any" value="'+safe(s.input?.[k]??'')+'"></label>').join('')+'</div>'+button('copyPlan',l("Copy planned values"))+'<p class="science-kicker"><a href="#knowledge/effort">RIR / RPE</a> · <a href="#evidence/38970765">Robinson et al. (2024)</a></p>':'';
    const current=task?'<article class="science-session"><img src="'+safe(e.media.image)+'" alt=""><div><span class="science-kicker">'+l("Current set")+' · '+setNumber+'</span><h3>'+local(e)+'</h3><p>'+safe(task.sequence||'')+' '+(task.round?l("Round")+' '+task.round:'')+' '+safe((task.side||task.plan.side)==='na'?'':t('sequenceUi')[task.side||task.plan.side]||'')+'</p>'+button('demo',l("View demonstration"),task.i)+'</div></article>':'';
    const upcoming=next?'<p class="workout-next"><strong>'+l("Next")+'</strong> · '+local(exercise(next.i))+(next.set?' · '+l("Set")+' '+next.set:next.round?' · '+l("Round")+' '+next.round:'')+'</p>':'';
    root().innerHTML=links()+'<section class="workout-active"><h2>'+safe(s.name||l("Untitled workout"))+'</h2><p role="status">'+s.done.length+' / '+s.tasks.length+' '+l("completed executions")+'</p><progress class="science-progress" max="'+s.tasks.length+'" value="'+s.done.length+'" aria-label="'+l("completed executions")+'"></progress>'+current+upcoming+timer+actual+'<div class="workout-sticky">'+(task?button('complete',l("Log set and continue")):button('finish',l("Finish workout")))+'</div>'+button('discard',l("Discard session"))+'<p id="trainingStatus" role="status"></p></section>';
    root().insertAdjacentHTML('beforeend','<section class="science-block"><h3>'+l("Execution order")+'</h3><ol start="'+(s.done.length+1)+'">'+s.tasks.slice(s.done.length,s.done.length+6).map(row=>'<li>'+local(exercise(row.i))+' '+(row.round?l("Round")+' '+row.round:'')+' '+safe(row.side==='na'?'':t('sequenceUi')[row.side]||'')+'</li>').join('')+'</ol>'+(s.done.length?button('undo',l("Edit previous logged set")):'')+'</section>');
    timerPaint();clearInterval(tick);tick=setInterval(timerPaint,250);
    root().oninput=event=>{const key=event.target.dataset.actual;if(key&&validNumber(event.target.value,key==='rpe'?10:plannerSets.limits[key])){s.input??={};s.input[key]=event.target.value;persist();}if(event.target.id==='timerSeconds'&&validNumber(event.target.value,86400)){s.timerDuration=event.target.value;persist();}};
  }
  function progressValue(s,exerciseId='',metric='volume'){
    let total=null;
    for(const row of s.done){const task=s.tasks[row.index],e=exercise(task.i),v=row.actual;
      if(exerciseId&&task.i!==exerciseId)continue;
      if(metric==='volume'&&workoutAnalysis.externalLoad(e,v)&&v.r!==''&&v.r!==undefined&&v.w!==''&&v.w!==undefined)total=(total??0)+Number(v.r)*Number(v.w);
      if(metric!=='volume'&&v[metric]!==''&&v[metric]!==undefined)total=(total??0)+Number(v[metric]);
    }
    return total;
  }
  function chartHTML(sessions,exerciseId='',metric='volume'){
    const values=sessions.map(s=>({s,value:progressValue(s,exerciseId,metric)})),max=Math.max(1,...values.map(x=>x.value??0));
    return values.map(({s,value})=>'<div class="science-chart"><span>'+new Date(s.finishedAt).toLocaleDateString(language)+'</span>'+(value===null?'<span>—</span>':'<meter min="0" max="'+max+'" value="'+value+'"></meter>')+'<span>'+(value===null?'—':value.toLocaleString(language))+'</span></div>').join('');
  }
  function history(){
    const sessions=state.history.slice().reverse(),chart=sessions.slice(0,20).reverse(),exerciseIds=[...new Set(sessions.flatMap(s=>s.tasks.map(task=>task.i)))];
    root().innerHTML=links()+'<p>'+l("Completed sessions contain actual logs separately from their planned values.")+'</p><section class="science-block"><h2>'+l("Training progress")+'</h2><p>'+l("Charts use entered actual values. Missing values are shown as a dash.")+'</p>'+'<label>'+l("Filter progress by exercise")+'<select id="historyExercise"><option value="">'+l("All exercises")+'</option>'+exerciseIds.map(i=>'<option value="'+safe(i)+'">'+local(exercise(i))+'</option>').join('')+'</select></label><label>'+l("Metric")+'<select id="historyMetric"><option value="volume">'+l("External resistance volume (kg × reps)")+'</option><option value="r">'+l("Repetitions")+'</option><option value="d">'+l("Duration (s)")+'</option><option value="dist">'+l("Distance (m)")+'</option></select></label><div id="historyChart">'+chartHTML(chart)+'</div>'+'</section>'+(!sessions.length?emptyState(l("No completed sessions yet.")):'')+sessions.map(s=>'<details class="science-paper"><summary>'+safe(s.name)+' · '+new Date(s.finishedAt).toLocaleString(language)+' · '+s.done.length+' '+l("sets")+'</summary><div class="science-table"><table><thead><tr><th>'+l("Exercise")+'</th><th>'+l("Planned")+'</th><th>'+l("Actual")+'</th></tr></thead><tbody>'+s.done.map(row=>{const task=s.tasks[row.index];const format=obj=>Object.entries(obj).filter(([k,v])=>v!==''&&k!=='side').map(([k,v])=>safe(fieldLabel(k))+' '+safe(v)).join(' · ')||'—';return '<tr><td>'+local(exercise(task.i))+'</td><td>'+format(task.plan)+'</td><td>'+format(row.actual)+'</td></tr>';}).join('')+'</tbody></table></div></details>').join('')+backup()+'<p id="trainingStatus" role="status"></p>';
  }
  function download(){const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='fitness-training-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function render(route){
    suspend();const el=root();el.oninput=null;
    if(!ready){el.innerHTML='<p role="alert">'+l("Training storage is unavailable or invalid. Existing data has been preserved.")+'</p>';return;}
    try{if(route==='weekly')weekly();else if(route==='history')history();else workout();}catch(error){console.error(error);el.textContent=l("Unable to display training data.");return;}
    el.querySelector('.science-tabs a[href="#'+route+'"]')?.setAttribute('aria-current','page');
    if(storageError)message(l("Local storage failed. Export a backup."));
    el.onchange=async event=>{if(['historyExercise','historyMetric'].includes(event.target.id)){$('#historyChart').innerHTML=chartHTML(state.history.slice(-20),$('#historyExercise').value,$('#historyMetric').value);return;}if(event.target.id!=='trainingBackup')return;try{const file=event.target.files[0];if(!file||file.size>10000000)throw Error('size');const next=validate(JSON.parse(await file.text()));if(confirm(l("Replace local training data with this backup?"))){state=next;persist();render(route);}}catch(error){message(l("Invalid backup. Current data is preserved."));}};
    el.onclick=event=>{const b=event.target.closest('[data-training]');if(!b)return;const action=b.dataset.training,ref=b.dataset.ref,w=get(ref),s=state.session;
      try{
        if(action==='backup'){download();return;}
        if(action==='save'){if(!saveDraft($('#savedName').value))throw Error();}
        else if(action==='open'){if(!confirm(l("Replace current planner draft with saved workout?")))return;planner.openSaved(snapshot(w));location.hash='#planner';return;}
        else if(action==='update'){if(!confirm(l("Update this saved workout from current draft?")))return;w.draft=plannerSequences.shareDraft({...planner.snapshot(),n:w.name});}
        else if(action==='duplicate'){if(state.workouts.length>=200)throw Error();state.workouts.push({...structuredClone(w),id:id(),name:(w.name+' '+l("(copy)")).trim().slice(0,80)});}
        else if(action==='delete'){if(!confirm(l("Delete saved workout and its scheduled dates?")))return;state.workouts=state.workouts.filter(x=>x.id!==ref);state.schedule=state.schedule.filter(x=>x.workoutId!==ref);}
        else if(action==='schedule'){if(state.schedule.length>=3000)throw Error();state.schedule.push({id:id(),workoutId:ref,date:el.querySelector('[data-training-day="'+ref+'"]').value});}
        else if(action==='startScheduled'){const entry=state.schedule.find(x=>x.id===ref);start(get(entry?.workoutId),entry?.id);return;}
        else if(['moveScheduled','duplicateScheduled'].includes(action)){const entry=state.schedule.find(x=>x.id===ref),date=el.querySelector('[data-move-day="'+ref+'"]').value;if(action==='moveScheduled')entry.date=date;else{if(state.schedule.length>=3000)throw Error();state.schedule.push({...entry,id:id(),date});}}
        else if(action==='unschedule')state.schedule=state.schedule.filter(x=>x.id!==ref);
        else if(action==='previous')week--;
        else if(action==='next')week++;
        else if(action==='thisWeek')week=0;
        else if(action==='targets'){const min=$('#targetMin').value,max=$('#targetMax').value;if(!validNumber(min,1000)||!validNumber(max,1000)||min!==''&&max!==''&&Number(min)>Number(max))throw Error();state.targets={min,max};}
        else if(action==='startDraft'){startDraft();return;}
        else if(action==='start'){start(w);return;}
        else if(action==='demo'){details(exercise(ref));return;}
        else if(action==='copyPlan'){const plan=s.tasks[s.done.length].plan;s.input={};for(const k of ['r','w','d','dist','rir'])if(plan[k]!==undefined)s.input[k]=plan[k];}
        else if(action==='complete'){const task=s.tasks[s.done.length],actual={};for(const input of el.querySelectorAll('[data-actual]')){const k=input.dataset.actual;if(!validNumber(input.value,k==='rpe'?10:plannerSets.limits[k]))throw Error();actual[k]=input.value;}s.done.push({index:s.done.length,actual});s.input={};s.timerDuration=task.plan.t??'';s.timer=Number(task.plan.t)>0?{ms:Number(task.plan.t)*1000,end:Date.now()+Number(task.plan.t)*1000}:null;}
        else if(action==='undo'){const last=s.done.pop();if(!last)return;s.input={...last.actual};s.timer=null;}
        else if(action==='finish'){if(s.done.length!==s.tasks.length)return;if(state.history.length>=2000)throw Error('history limit');state.history.push({...s,finishedAt:Date.now(),timer:null,input:{}});state.session=null;if(!persist()){state.history.pop();state.session=s;return;}location.hash='#history';return;}
        else if(action==='discard'){if(!confirm(l("Discard this session?")))return;state.session=null;}
        else if(action==='timerStart'){const v=$('#timerSeconds').value;if(v===''||!validNumber(v,86400))throw Error();s.timerDuration=v;s.timer={ms:Number(v)*1000,end:Date.now()+Number(v)*1000};}
        else if(action==='timerPause'&&s.timer){const ms=remaining(s.timer);s.timer={ms,end:s.timer.end===null?Date.now()+ms:null};}
        else if(action==='timerClear')s.timer=null;
        persist();render(route);
        if(['schedule','moveScheduled','duplicateScheduled','unschedule'].includes(action))$('.weekly-calendar')?.scrollIntoView({block:'start'});
        if(['complete','undo'].includes(action)){const heading=root().querySelector('.science-session h3')||root().querySelector('.workout-active h2');heading?.setAttribute('tabindex','-1');heading?.focus({preventScroll:true});if(innerWidth<=600)heading?.scrollIntoView({block:'center'});}
      }catch(error){console.error(error);message(l("The action could not be completed. Check values and limits."));}
    };
  }
  function suspend(){clearInterval(tick);tick=0;}
  const references=ref=>state.workouts.filter(w=>w.draft.ex.some(e=>plannerSequences.isInstance(e)&&e.ref===ref)).length;
  return {load,render,suspend,references,saveDraft,startDraft};
})();