// Dedicated breathing catalogue and a shared clock for respiratory anatomy,
// paced phase cues and the full-body position reference.
const breathing = (() => {
  let payload, loading, failed=false, selected, group='all', playing=false;
  let elapsed=0, cycles=0, speed=1, animationFrame=0, last=0, revision=0, skipPauses=false;
  let mode='overview', angle=18, mounted=false;
  const ui=key=>t('respirationUi')[key];
  const local=value=>safe(value?.[language]||'');
  const stop=()=>{
    playing=false;
    cancelAnimationFrame(animationFrame);
    animationFrame=0;
    const button=$('#breathPlay');
    if(button)button.textContent=ui('play');
  };
  function suspend(){
    if(!mounted)return;
    stop();revision++;mounted=false;
    breathingAnatomy.stop();movement.stopPreview();
  }
  async function load(){
    if(payload)return payload;
    loading??=fetch('data/breathing.json').then(r=>{
      if(!r.ok)throw Error(r.status);
      return r.json();
    }).then(data=>{
      payload=data;failed=false;return data;
    }).catch(error=>{
      failed=true;loading=null;console.error(error);throw error;
    });
    return loading;
  }
  function sourceLinks(ids){
    return `<div class="breath-sources"><span>${ui('sources')}</span>
      ${ids.map(id=>payload.sources[id]).filter(Boolean).map(source=>
        `<a href="${safe(source.url)}" target="_blank" rel="noopener">${local(source.label)} ↗</a>`).join('')}</div>`;
  }
  function paceText(exercise){
    return exercise.phases.map(p=>`${ui(p.kind)} ${p.seconds}s`).join(' · ');
  }
  function activePhases(){
    return skipPauses?selected.phases.filter(p=>p.kind==='inhale'||p.kind==='exhale'):selected.phases;
  }
  function selectedDuration(){return activePhases().reduce((sum,p)=>sum+p.seconds,0);}
  function paceLabels(){
    return activePhases().map((p,i)=>`<span data-phase-number="${i}">${ui(p.kind)} ${p.seconds}s</span>`).join('');
  }
  function phaseAt(time){
    let remaining=Math.min(selectedDuration()-1e-6,Math.max(0,time));
    const phases=activePhases();
    for(let i=0;i<phases.length;i++){
      const phase=phases[i];
      if(remaining<phase.seconds||i===phases.length-1){
        const progress=Math.max(0,Math.min(1,remaining/phase.seconds));
        const smooth=.5-.5*Math.cos(Math.PI*progress);
        const volume=phase.kind==='inhale'?smooth:phase.kind==='exhale'?1-smooth:phase.kind==='pauseIn'?1:0;
        const direction=phase.kind==='inhale'?1:phase.kind==='exhale'?-1:0;
        return {...phase,progress,volume,direction,index:i,remaining:phase.seconds-remaining};
      }
      remaining-=phase.seconds;
    }
  }
  function update(){
    if(!mounted||!selected||!$('#breathPhaseLabel'))return;
    const phase=phaseAt(elapsed);
    const phaseLabel=$('#breathPhaseLabel');
    const label=ui(phase.kind);
    if(phaseLabel.textContent!==label)phaseLabel.textContent=label;
    $('#breathSeconds').textContent=Math.max(1,Math.ceil(phase.remaining/speed))+'s';
    $('#breathCycle').textContent=ui('cycle')+' '+(cycles+1);
    $('#breathPhaseProgress').style.width=(phase.progress*100)+'%';
    all('#breathPace [data-phase-number]').forEach((el,i)=>
      el.classList.toggle('is-current',i===phase.index));
    const seek=$('#breathSeek');
    seek.value=elapsed/selectedDuration();
    seek.setAttribute('aria-valuetext',label+' '+Math.round(phase.progress*100)+'%');
    breathingAnatomy.update({...phase,emphasis:selected.emphasis});
    const amount=selected.movement==='inhale'?phase.volume:selected.movement==='exhale'?1-phase.volume:0;
    movement.previewFrame(phase.volume,amount);
  }
  function tick(now){
    if(!playing||!mounted||page!=='breathing')return;
    if(document.hidden){stop();return;}
    if(now-last>=32){
      elapsed+=Math.min(.10,(now-last)/1000)*speed;
      last=now;
      const duration=selectedDuration();
      while(elapsed>=duration){elapsed-=duration;cycles++;}
      update();
    }
    animationFrame=requestAnimationFrame(tick);
  }
  function play(){
    if(playing){stop();return;}
    playing=true;last=performance.now();
    $('#breathPlay').textContent=ui('pause');
    animationFrame=requestAnimationFrame(tick);
  }
  function searchable(exercise){
    return [exercise.name,exercise.summary,exercise.position,...exercise.instructions,
      exercise.effects,exercise.muscleRoles].flatMap(value=>Object.values(value)).join(' ');
  }
  function textMatches(exercise,value){
    const words=normalizeSearch(value);
    if(!words)return true;
    const haystack=normalizeSearch(searchable(exercise)+' '+ui(exercise.group));
    return relevance(Object.values(exercise.name),haystack,words)>=0;
  }
  function searchLinks(value){
    if(!payload||!normalizeSearch(value))return '';
    const matches=payload.exercises.filter(e=>textMatches(e,value));
    if(!matches.length)return '';
    return `<h3>${ui('matchingBreaths')} · ${matches.length}</h3>
      <div class="breath-search-links">${matches.slice(0,6).map(e=>
        `<a href="#breathing/${e.id}">${local(e.name)} ${icon('arrow')}</a>`).join('')}</div>`;
  }
  function filter(){
    if(!payload||!$('#breathCards'))return;
    const list=payload.exercises.filter(e=>(group==='all'||e.group===group)&&textMatches(e,query.value));
    $('#breathCount').textContent=list.length?t('results')+' · '+list.length:t('empty');
    all('[data-breath-group]').forEach(button=>button.setAttribute('aria-pressed',button.dataset.breathGroup===group));
    $('#breathCards').innerHTML=list.map(e=>`<a class="breath-card" href="#breathing/${e.id}" ${e===selected?'aria-current="page"':''}>
      <div class="breath-card-art"><img loading="lazy" src="${safe(e.preview)}" alt="">
        <span class="breath-card-tag">${ui(e.group)}</span></div>
      <div class="breath-card-copy"><strong>${local(e.name)}</strong>
        <small>${local(e.position)}</small><p>${local(e.summary)}</p>
        <span class="breath-card-pace">${safe(paceText(e))} ${icon('arrow')}</span></div>
      </a>`).join('');
  }
  function lessons(){
    return `<section class="breath-learn" id="breathLearn" aria-labelledby="breathLearnTitle">
      <h2 id="breathLearnTitle">${ui('learnTitle')}</h2>
      <div class="breath-comparison" aria-label="${ui('comparisonTitle')}">
        <h3>${ui('comparisonTitle')}</h3>
        <p>${ui('comparisonIntro')}</p>
        <div class="comparison-grid">${payload.comparisons.map(item=>`<article>
          <strong>${local(item.name)}</strong>
          <p>${local(item.feel)}</p>
          <dl><dt>${ui('mechanism')}</dt><dd>${local(item.mechanism)}</dd>
            <dt>${ui('use')}</dt><dd>${local(item.use)}</dd></dl>
        </article>`).join('')}</div>
        ${sourceLinks(['mechanics','diaphragm','pelvic','lips','posture'])}
      </div>
      <div class="breath-lessons">${payload.lessons.map(lesson=>`<article id="breath-lesson-${lesson.id}">
        <h3>${local(lesson.title)}</h3>${lesson.paragraphs.map(p=>`<p>${local(p)}</p>`).join('')}
        ${sourceLinks(lesson.sources)}</article>`).join('')}</div>
    </section>`;
  }
  function render(drillId){
    const root=$('#breathingPage');
    if(!root||page!=='breathing')return;
    if(!payload){
      root.innerHTML=`<p role="status">${failed?ui('loadError'):ui('loading')}</p>`;
      if(!failed)load().then(()=>{if(page==='breathing')render(drillId);}).catch(()=>{
        if(page==='breathing')root.textContent=ui('loadError');
      });
      return;
    }
    const exercise=payload.exercises.find(e=>e.id===drillId)||payload.exercises[0];
    if(exercise!==selected){
      selected=exercise;elapsed=cycles=0;speed=1;mode=selected.view;angle=18;skipPauses=false;
      if(group!=='all'&&group!==exercise.group)group='all';
    }
    stop();movement.stopPreview();breathingAnatomy.stop();
    mounted=true;
    const token=++revision;
    const groups=['all',...new Set(payload.exercises.map(e=>e.group))];
    root.innerHTML=`
      <div class="breath-lead"><p>${ui('intro')}</p>
        <div class="breath-jumps"><button data-breath-jump="breathExercises">${ui('browse')}</button>
          <button data-breath-jump="breathLearn">${ui('learn')}</button></div></div>
      <div class="breath-studio">
        <section class="breath-panel breath-main" aria-labelledby="breathCurrentTitle">
          <div class="breath-heading"><div><span class="breath-category">${ui(selected.group)}</span>
            <h2 id="breathCurrentTitle">${local(selected.name)}</h2><p>${local(selected.summary)}</p></div></div>
          <div class="breath-clock">
            <div class="breath-phase-heading"><div><span id="breathCycle"></span>
              <strong id="breathPhaseLabel" role="status" aria-live="polite"></strong></div>
              <span id="breathSeconds"></span></div>
            <div class="breath-progress"><span id="breathPhaseProgress"></span></div>
            <div id="breathPace">${paceLabels()}</div>
          </div>
          ${selected.phases.some(p=>p.kind.startsWith('pause'))?`<label class="breath-skip-pauses"><input type="checkbox" id="breathSkipPauses" ${skipPauses?'checked':''}> ${ui('skipPauses')}</label>`:''}
          <div class="breath-controls">
            <button id="breathPlay">${ui('play')}</button>
            <button id="breathRestart" aria-label="${ui('restart')}" title="${ui('restart')}">↺</button>
            <input id="breathSeek" type="range" min="0" max="1" step=".001" value="0" aria-label="${ui('progress')}">
            <select id="breathSpeed" aria-label="${ui('speed')}"><option value=".75">0.75×</option><option value="1" selected>1×</option><option value="1.25">1.25×</option></select>
          </div>
          <p class="breath-timing-note">${ui('timingNote')}</p>
          <div id="respiratoryHost" class="respiratory-model"><span role="status">${ui('loadingModel')}</span></div>
          <div class="breath-layer-controls" role="group" aria-label="${ui('anatomyLayers')}">
            ${['overview','diaphragm','ribs','core','pelvis'].map(id=>`<button data-resp-mode="${id}" aria-pressed="${mode===id}">${ui(id)}</button>`).join('')}
          </div>
          <div class="breath-angle"><label for="breathAngle">${ui('angle')}</label>
            <input id="breathAngle" type="range" min="-180" max="180" value="${angle}">
            <button id="breathResetAngle">${ui('front')}</button>
            <button id="breathZoomOut" aria-label="${t('zoomOut')}" disabled>−</button>
            <button id="breathZoomIn" aria-label="${t('zoomIn')}">+</button></div>
          <div class="breath-legend">
            ${[['lungs','lungs'],['diaphragm','diaphragm'],['tendon','centralTendon'],['ribs','intercostals'],['pelvic','pelvicFloor'],['abdominals','deepAbdominals'],['hips','hipFlexors'],['accessory','accessory']].map(([color,key])=>
              `<span><i class="breath-swatch ${color}"></i>${ui(key)}</span>`).join('')}
          </div>
          <small class="breath-model-note">${ui('modelNote')} <a href="assets/Z-ANATOMY.md" target="_blank" rel="noopener">Z-Anatomy · CC BY-SA 4.0 ↗</a>
            · <a href="#groups">${t('groups')} ${icon('arrow')}</a></small>
        </section>
        <aside class="breath-panel breath-guide">
          <h2>${ui('position')}</h2><p class="breath-position-label">${local(selected.position)}</p>
          <div id="breathPose" class="breath-position"><img src="${safe(selected.preview)}" alt="${local(selected.position)}"></div>
          <h3>${ui('instructions')}</h3>
          <ol>${selected.instructions.map(line=>`<li>${local(line)}</li>`).join('')}</ol>
          <h3>${ui('effects')}</h3><p>${local(selected.effects)}</p>
          <h3>${ui('muscleRoles')}</h3><p>${local(selected.muscleRoles)}</p>
          <h3>${ui('avoid')}</h3><p>${local(selected.avoid)}</p>
          ${sourceLinks(selected.sources)}
        </aside>
      </div>
      <div class="breath-safety"><strong>${ui('safety')}</strong><p>${local(payload.safety)}</p>
        ${sourceLinks(['safety','stress'])}<p><a href="#evidence/30245619">${science.l("Research on slow breathing · Zaccaro et al. (2018)")} ↗</a></p></div>
      <section id="breathExercises" class="breath-exercises" aria-labelledby="breathExercisesTitle">
        <h2 id="breathExercisesTitle">${ui('browse')} · ${payload.exercises.length}</h2>
        <div class="breath-filters" role="group" aria-label="${ui('browse')}">
          ${groups.map(id=>`<button data-breath-group="${id}" aria-pressed="${group===id}">${ui(id)}</button>`).join('')}</div>
        <p id="breathCount" role="status"></p><div id="breathCards"></div>
      </section>
      ${lessons()}`;
    filter();
    $('#breathPlay').onclick=play;
    $('#breathRestart').onclick=()=>{stop();elapsed=cycles=0;update();};
    $('#breathSpeed').value=String(speed);
    $('#breathSpeed').onchange=e=>{speed=+e.target.value;update();};
    $('#breathSeek').oninput=e=>{
      stop();elapsed=+e.target.value*selectedDuration();update();
    };
    if($('#breathSkipPauses'))$('#breathSkipPauses').onchange=e=>{
      stop();skipPauses=e.target.checked;elapsed=cycles=0;
      $('#breathPace').innerHTML=paceLabels();update();
    };
    $('#breathAngle').oninput=e=>{angle=+e.target.value;breathingAnatomy.setAngle(angle);};
    $('#breathResetAngle').onclick=()=>{angle=0;$('#breathAngle').value=0;breathingAnatomy.setAngle(0);};
    function zoom(factor){
      const value=breathingAnatomy.adjustZoom(factor);
      $('#breathZoomOut').disabled=value<=1;
      $('#breathZoomIn').disabled=value>=1.75;
    }
    $('#breathZoomOut').onclick=()=>zoom(.8);
    $('#breathZoomIn').onclick=()=>zoom(1.25);
    all('[data-resp-mode]').forEach(button=>button.onclick=()=>{
      mode=button.dataset.respMode;breathingAnatomy.setMode(mode);
      $('#breathZoomOut').disabled=true;
      $('#breathZoomIn').disabled=!$('#respiratoryCanvas');
      all('[data-resp-mode]').forEach(el=>el.setAttribute('aria-pressed',el===button));
    });
    all('[data-breath-group]').forEach(button=>button.onclick=()=>{group=button.dataset.breathGroup;filter();});
    all('[data-breath-jump]').forEach(button=>button.onclick=()=>
      $('#'+button.dataset.breathJump).scrollIntoView({block:'start'}));
    breathingAnatomy.setMode(mode);breathingAnatomy.setAngle(angle);
    breathingAnatomy.mount($('#respiratoryHost')).then(ok=>{
      if(token!==revision)return;
      $('#breathAngle').disabled=$('#breathResetAngle').disabled=$('#breathZoomIn').disabled=!ok;update();
    });
    movement.mountPreview($('#breathPose'),selected.pose,selected.position[language],selected.preview).then(()=>{
      if(token===revision)update();
    });
    update();
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&mounted)stop();});
  return {load,render,suspend,filter,searchLinks};
})();
