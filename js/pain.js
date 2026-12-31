// Educational region map. Topics describe researched presentations; selection
// does not infer a diagnosis from a pain location or symptom.
const painMap = (() => {
  let payload, loading, failed=false, chosen, side='front', use3D=true;
  const ui=key=>t('painUi')[key];
  const local=value=>safe(value?.[language]||'');
  const regionFor=topic=>payload.regions.find(region=>region.id===topic.region);
  const topicsFor=region=>payload.topics.filter(topic=>topic.region===region.id);
  function load(){
    if(payload)return Promise.resolve(payload);
    loading??=fetch('data/pain.json').then(response=>{
      if(!response.ok)throw Error(response.status);
      return response.json();
    }).then(result=>payload=result).catch(error=>{
      failed=true;loading=null;console.error(error);throw error;
    });
    return loading;
  }
  function matches(topic,value){
    const words=normalizeSearch(value);
    if(!words)return true;
    const region=regionFor(topic);
    const haystack=normalizeSearch([topic.name,region.name,topic.pattern,topic.impact,topic.approach]
      .flatMap(Object.values).join(' ')+' '+ui(topic.kind));
    return relevance(Object.values(topic.name).concat(Object.values(region.name)),haystack,words)>=0;
  }
  function searchLinks(value){
    if(!payload||!normalizeSearch(value))return '';
    const list=payload.topics.filter(topic=>matches(topic,value));
    if(!list.length)return '';
    return `<h3>${ui('matches')} · ${list.length}</h3>
      <div class="pain-search-links">${list.slice(0,8).map(topic=>
        `<a href="#pain/${topic.id}">${local(topic.name)} ${icon('arrow')}</a>`).join('')}</div>`;
  }
  function sourceLinks(ids){
    return ids.map(id=>payload.sources[id]).filter(Boolean).map(source=>
      `<a class="pain-source" href="${safe(source.url)}" target="_blank" rel="noopener">
        <span class="pain-source-type">${ui(source.type)}</span>
        <span>${safe(source.title)}</span><span aria-hidden="true">↗</span></a>`).join('');
  }
  function marker(region){
    const selected=region.id===chosen.region;
    const number=payload.regions.indexOf(region)+1;
    return `<button class="pain-marker" style="--x:${region.x}%;--y:${region.y}%"
      data-pain-region="${region.id}" aria-pressed="${selected}" aria-label="${local(region.name)}"
      title="${local(region.name)}">${number}</button>`;
  }
  function paintMap(){
    const host=$('#painBody');
    host.classList.remove('pain-3d-ready');
    host.innerHTML=`<img src="assets/pain/${side}.webp" alt="${ui(side)}">
      ${payload.regions.filter(region=>use3D||region.side===side).map(marker).join('')}`;
    const buttons=[...host.querySelectorAll('.pain-marker')];
    for(const button of buttons)button.hidden=payload.regions.find(region=>region.id===button.dataset.painRegion).side!==side;
    all('[data-pain-side]').forEach(button=>button.setAttribute('aria-pressed',button.dataset.painSide===side));
    $('#painViewToggle').textContent=ui(use3D?'view2d':'view3d');
    $('#painViewToggle').setAttribute('aria-pressed',use3D);
    filter();
    if(!use3D)return;
    const fallback=()=>{
      if(!host.isConnected||page!=='pain')return;
      use3D=false;paintMap();
    };
    const mode={label:ui('rotate3d'),fallback,project:(project,angle)=>{
      if(!host.isConnected||page!=='pain'||!use3D)return;
      host.classList.add('pain-3d-ready');
      const facing=Math.cos(angle);
      if(Math.abs(facing)>.10)side=facing>0?'front':'rear';
      all('[data-pain-side]').forEach(button=>button.setAttribute('aria-pressed',Math.abs(facing)>.10&&button.dataset.painSide===side));
      for(const button of buttons){
        const region=payload.regions.find(item=>item.id===button.dataset.painRegion),point=project(region);
        button.hidden=!point.visible;
        button.style.setProperty('--x',point.x+'%');button.style.setProperty('--y',point.y+'%');
      }
    }};
    body3D.mountPain(host,side,mode).catch(fallback);
  }
  function filter(){
    if(!payload||!$('#painRegions'))return;
    const value=query.value.trim();
    const matching=payload.topics.filter(topic=>matches(topic,value));
    const regionIds=new Set(matching.map(topic=>topic.region));
    all('.pain-marker').forEach(button=>button.classList.toggle('pain-marker-muted',!regionIds.has(button.dataset.painRegion)));
    $('#painCount').textContent=value ? ui('matches')+' · '+matching.length :
      payload.regions.length+' '+ui('areas')+' · '+payload.topics.length+' '+ui('presentations');
    $('#painRegions').innerHTML=payload.regions.filter(region=>regionIds.has(region.id)).map(region=>{
      const number=payload.regions.indexOf(region)+1;
      return `<button data-pain-region="${region.id}" aria-pressed="${region.id===chosen.region}">
        <span class="pain-region-number">${number}</span><span>${local(region.name)}</span></button>`;
    }).join('')||`<p>${ui('empty')}</p>`;
    $('#painSearchResults').hidden=!value;
    $('#painSearchResults').innerHTML=value?matching.map(topic=>
      `<button data-pain-topic="${topic.id}" aria-pressed="${chosen===topic}">${local(topic.name)} ${icon('arrow')}</button>`).join(''):'';
  }
  function exerciseCard(example){
    if(example.exercise){
      const record=data.find(item=>item.id===example.exercise);
      if(!record)return '';
      return `<button class="pain-exercise" data-pain-exercise="${safe(record.id)}">
        <img src="${safe(record.media.image)}" alt="" loading="lazy">
        <span><strong>${local(record.name)}</strong><small>${local(example.why)}</small>
          <span class="pain-open-motion">${ui('openExercise')} ${icon('arrow')}</span></span></button>`;
    }
    return `<article class="pain-written"><h4>${local(example.name)}</h4><p>${local(example.how)}</p>
      <p class="pain-why">${local(example.why)}</p>${sourceLinks([example.source])}</article>`;
  }
  let atlasOrigin;
  function rememberProfile(topicId,profile){
    atlasOrigin={topicId,profile};
  }
  function paintDetail(){
    const back=atlasOrigin?.topicId===chosen.id?atlasOrigin.profile:null;
    const side=back&&functionalAtlas.label(back.side==='left'?'Left side':'Right side');
    if(!back)atlasOrigin=null;
    const region=regionFor(chosen);
    const topics=topicsFor(region);
    $('#painDetail').innerHTML=`
      <div class="pain-detail-header"><small>${local(region.name)}${back?` · <a href="#groups/functional/${back.id}">${local(back.name)} (${side}) ↩</a>`:''}</small>
        <h2 id="painTitle" tabindex="-1">${local(chosen.name)}</h2>
        <span class="pain-kind">${ui(chosen.kind)}</span></div>
      ${topics.length>1?`<div class="pain-topic-list" role="group" aria-label="${ui('presentations')}">
        ${topics.map(topic=>`<button data-pain-topic="${topic.id}" aria-pressed="${chosen===topic}">${local(topic.name)}</button>`).join('')}</div>`:''}
      <div class="pain-facts">
        ${[['pattern','pattern'],['impact','impact'],['approach','approach']].map(([label,key])=>
          `<section><h3>${ui(label)}</h3><p>${local(chosen[key])}</p></section>`).join('')}
      </div>
      <aside class="pain-alert"><h3>${ui('assessmentAlert')}</h3><p>${local(chosen.alert)}</p></aside>
      <section class="pain-research">
        <h3>${ui('research')}</h3><p>${local(chosen.evidence)}</p>
        <h4>${ui('limitations')}</h4><p>${local(chosen.limits)}</p>
        <div class="pain-source-list">${sourceLinks(chosen.sources)}</div>${chosen.sources.includes('back')?'<p><a href="#evidence/34580864">'+science.l("Evidence Library · Hayden et al. (2021)")+' ↗</a></p>':''}
      </section>
      <section class="pain-examples">
        <h3>${ui('exerciseExamples')}</h3>
        <p>${chosen.exercises.length?ui('examplesIntro'):ui('noExamples')}</p>
        ${chosen.exercises.length?`<div class="pain-exercise-list">${chosen.exercises.map(exerciseCard).join('')}</div>`:''}
      </section>
      <button class="pain-back-map" data-pain-back>${ui('backMap')} ↑</button>`;
  }
  function select(topic,focusDetail=false){
    if(!topic)return;
    chosen=topic;side=regionFor(topic).side;
    painSelection=topic.id;
    const hash='#pain/'+topic.id;
    if(location.hash!==hash)history.pushState(null,'',hash);
    paintMap();paintDetail();
    if(focusDetail){
      $('#painTitle').focus({preventScroll:true});
      if(matchMedia('(max-width: 900px)').matches)$('#painDetail').scrollIntoView({block:'start'});
    }
  }
  function render(id){
    const root=$('#painPage');
    if(!root||page!=='pain')return;
    if(!payload){
      root.innerHTML=`<p role="status">${failed?ui('loadError'):ui('loading')}</p>`;
      if(!failed)load().then(()=>{if(page==='pain')render(painSelection);}).catch(()=>{
        if(page==='pain')root.textContent=ui('loadError');
      });
      return;
    }
    const topic=payload.topics.find(item=>item.id===id)||payload.topics.find(item=>item.region==='back')||payload.topics[0];
    if(topic!==chosen){chosen=topic;side=regionFor(topic).side;}
    root.innerHTML=`<div class="pain-intro"><p>${ui('intro')}</p>
      <a href="#groups">${t('groups')} ${icon('arrow')}</a></div>
      <aside class="pain-safety"><strong>${ui('safetyTitle')}</strong><p>${ui('safety')}</p>
        <details><summary>${ui('urgentTitle')}</summary><p>${ui('urgent')}</p>
          <div class="pain-source-list">${sourceLinks(['urgentBack','urgentJoint','urgentChest','urgentClot'])}</div></details></aside>
      <div class="pain-layout">
        <section class="pain-panel pain-map" aria-labelledby="painMapTitle">
          <h2 id="painMapTitle" tabindex="-1">${ui('mapTitle')}</h2><p>${ui('mapHelp')}</p>
          <div class="pain-side-controls" role="group" aria-label="${ui('view')}">
            ${['front','rear'].map(view=>`<button data-pain-side="${view}" aria-pressed="${view===side}">${ui(view)}</button>`).join('')}
          </div>
          <button id="painViewToggle" class="pain-back-map" aria-pressed="true"></button>
          <div id="painBody" class="pain-body"></div>
          <p class="pain-map-credit">${ui('placement')} <a href="assets/ECORCHE-ATTRIBUTION.md" target="_blank" rel="noopener">Écorché · CC BY-SA 4.0 ↗</a></p>
          <p id="painCount" role="status"></p><div id="painRegions"></div>
          <div id="painSearchResults" hidden></div>
        </section>
        <article class="pain-panel pain-detail" id="painDetail" aria-labelledby="painTitle"></article>
      </div>
      <section class="pain-panel pain-learning">
        <h2>${ui('typesTitle')}</h2>
        <div class="pain-types">${['nociceptive','neuropathic','nociplastic'].map(key=>
          `<article><h3>${ui(key)}</h3><p>${ui(key+'Info')}</p></article>`).join('')}</div>
        <p>${ui('typesNote')}</p><div class="pain-source-list">${sourceLinks(['pain'])}</div>
      </section>`;
    paintMap();paintDetail();
    root.onclick=event=>{
      const button=event.target.closest('button');
      if(!button)return;
      if(button.id==='painViewToggle'){use3D=!use3D;paintMap();return;}
      if(button.dataset.painSide){
        side=button.dataset.painSide;paintMap();return;
      }
      if(button.dataset.painRegion){
        const region=payload.regions.find(item=>item.id===button.dataset.painRegion);
        const first=topicsFor(region).find(item=>matches(item,query.value))||topicsFor(region)[0];
        select(chosen.region===region.id&&matches(chosen,query.value)?chosen:first,true);return;
      }
      if(button.dataset.painTopic){
        select(payload.topics.find(item=>item.id===button.dataset.painTopic),true);return;
      }
      if(button.dataset.painExercise){
        const record=data.find(item=>item.id===button.dataset.painExercise);
        if(record)details(record);return;
      }
      if(button.hasAttribute('data-pain-back')){
        $('#painMapTitle').focus({preventScroll:true});
        $('#painMapTitle').scrollIntoView({block:'start'});
      }
    };
  }
  return {load,render,filter,searchLinks,rememberProfile};
})();
