const functionalAtlas=(()=>{
  let controller, directory, active, catalogue, profiles, directoryOrigin, searchPending;
  const label=k=>language==='hr'?functionalLabels[k]||k:k;
  function suspend(){
    controller?.abort();
    if(!location.hash.startsWith('#groups/functional'))directoryOrigin=undefined;
    if(active?.route!==location.hash)active=null;
  }
  function loadProfiles(){
    return catalogue??=loadJSON('functional-atlas').then(db=>{
      profiles=db.structures;
      return db;
    }).catch(()=>{catalogue=null;return null;});
  }
  function coverage(profile){
    if(profile.status==='context')return label('Context only · no functional profile');
    return label(profile.type==='joint'?'Regional joint profile':'Functional profile');
  }
  const sideTitle=p=>label(p.side==='midline'?'Midline':p.side==='left'?'Left side':'Right side');
  function profileLink(profile){
    return `<a href="#groups/functional/${profile.id}">${safe(profile.name[language])} ↗</a>`;
  }
  function searchLinks(query){
    if(!profiles){
      searchPending??=loadProfiles().then(db=>{
        searchPending=null;
        if(db&&page==='library'&&$('#query').value.trim())results();
      });
      return '';
    }
    const matches=Object.values(profiles).map(p=>({
      p,score:relevance([p.id,...Object.values(p.name),...Object.values(p.groupName||{})],'',query)
    })).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score).slice(0,6);
    if(!matches.length)return '';
    return '<h3>'+label('Functional anatomy')+' · '+'</h3>'+
      '<div class="science-search-links">'+matches.map(({p})=>
        `<a href="#groups/functional/${p.id}">${safe(p.name[language])} <small>${sideTitle(p)} · ${coverage(p)}</small></a>`
      ).join('')+'</div>';
  }
  function rememberDirectory(e){
    if(e.target.closest('a[href^="#groups/functional"]')&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
      directoryOrigin=location.hash;
    }
  }
  // The detailed scene retains its selected object, camera and layer settings in memory.
  function returning(){
    return directoryOrigin!==undefined&&(location.hash===directoryOrigin||location.hash==='#groups/atlas');
  }
  function citations(db,keys){
    return [...new Set(keys)].map(key=>{
      const [title,url]=db.sources[key];
      return '<a href="'+safe(url)+'" target="_blank" rel="noopener">'+safe(title)+' ↗</a>';
    }).join(' · ');
  }
  function profileFields(db,p,link){
    const L=label,local=v=>v?.[language];
    const pending='<em>'+L('Pending documentation')+'</em>';
    const rows=[];
    function field(key,title,value){
      rows.push('<dt data-field="'+key+'">'+L(title)+'</dt><dd>'+(value||pending)+'</dd>');
    }
    const headings={primary:'Primary actions',secondary:'Secondary actions',position:'Position dependence',
                    transmits:'Transmitted actions',restraint:'Constraint',attachment:'insertion'};
    function prose(...fields){
      for(const key of fields){
        const value=p[key];
        const text=Array.isArray(value)?value.map(local).filter(Boolean).join(' · '):local(value);
        field(key,headings[key]||key,safe(text));
      }
    }
    function related(key,title){
      field(key,title,p[key]?.map(link).join(' '));
    }
    if(p.type==='muscle'){
      prose('origin','insertion','innervation','primary','secondary');
      related('tendons','Tendons');
      related('crosses','Crosses');
      related('originBones','Bone of origin');
      related('insertionBones','Bone of insertion');
    }else if(p.type==='tendon'){
      if(p.originBones)related('originBones','Bone of origin');
      related('muscles','Owner muscles');
      prose('path','attachment');
      related('insertionBones','Bone of insertion');
      related('crosses','Crosses');
      prose('transmits');
    }else if(p.type==='ligament'){
      prose('attachments','restraint');
      related('attachmentBones',p.region==='spine-trunk'?'Regional examples':'Attachment bones');
      related('stabilizes','Stability');
      prose('position');
    }else if(p.type==='bone'){
      prose('landmarks','function');
      for(const [region,key,title] of [['right-knee','knee','Knee landmarks'],['right-hip','hip','Hip landmarks'],['left-hip','hip','Hip landmarks'],['right-elbow','elbow','Elbow landmarks']]){
        const record=db.regions[region],detail=record?.landmarks?.[p.id];
        if(detail)field(key,title,safe(local(detail))+'<br>'+citations(db,record.sources));
      }
      related('articulates','Articulations');
      related('joints','Joint membership');
      related('attachments','attachments');
    }else if(p.type==='joint'){
      const moves=db.movements.filter(m=>m.joint===p.id||m.partnerJoint===p.id);
      const names=moves.map(m=>safe(local(m.name))).join(' · ');
      if(p.articularMotion){
        field('articularMotion',p.id==='glenohumeral'?'Arm movement at the glenohumeral joint':'Motion at this joint',
          safe(local(p.articularMotion)));
        if(p.region==='right-elbow'){
          const roles=db.regions[p.region].roles;
          const actions=p.id==='elbow'?{flexion:'Active flexion',extension:'Active extension'}:
            {pronation:'Forearm pronation',supination:'Forearm supination'};
          for(const [key,title] of Object.entries(actions))field(key,title,roles[key].map(link).join(' '));
        }
        if(['right-elbow','right-hand','head-neck'].includes(p.region)){
          field('compare','Compare joints',Object.values(db.structures)
            .filter(x=>x.region===p.region&&x.type==='joint'&&x.id!==p.id).map(x=>link(x.id)).join(' '));
        }
        if(p.stability)field('stability','Rotator cuff support',safe(local(p.stability))+'<br>'+citations(db,p.sources));
        if(p.passive)field('passive','Passive support',safe(local(p.passive)));
      }else if(p.segment){
        field('stability','Segmental support',safe(local(p.stability)));
      }else if(p.flexion){
        const actions={flexion:'Active flexion',extension:'Active extension',rotation:'Rotation',
          abduction:'Abduction',adduction:'Adduction',stability:'Active stability',passive:'Passive restraints'};
        for(const [key,title] of Object.entries(actions)){
          if(p[key])field(key,title,safe(local(p[key]))+'<br>'+citations(db,p.sources));
        }
      }else field('actions','Joint actions',names&&names+'<br>'+citations(db,moves.flatMap(m=>m.sources)));
      prose('function','planes','axes');
      related('bones',p.region==='spine-trunk'?'Regional examples':'Participating bones');
      related('associated','Associated structures');
      const study=db.romStudies?.[p.rom?.study];
      const unknown=L('Unknown');
      if(study?.type==='passive'){
        const table=key=>{
          const record=study.motions[key];
          if(!record)return unknown;
          const rows=study.ages.map(([low,high],i)=>{
            const cells=record.means[i].map(n=>Number.isFinite(n)?n.toLocaleString(language,{minimumFractionDigits:1})+'°':unknown);
            return `<tr><th scope="row">${low}–${high}</th><td>${cells[0]}</td><td>${cells[1]}</td></tr>`;
          });
          return `<table class="fa-rom"><caption>${safe(local(record.name))}</caption>
            <thead><tr>${['Age (years)','Females','Males'].map(t=>'<th scope="col">'+L(t)+'</th>').join('')}</tr></thead>
            <tbody>${rows.join('')}</tbody></table>`;
        };
        const other=Object.keys(study.motions).filter(key=>!moves.some(m=>(m.derivedFrom||m.id)===key));
        field('rom','Passive range of motion',[
          L('Group means')+' · '+L('Degrees')+' (°)',
          L('Passive motion measured on both sides by physical therapists using universal goniometers.'),
          L('All participants')+' '+study.nStudy+' ('+study.agesStudy.join('–')+' '+L('years')+')',
          L('Group means are not individual limits.'),citations(db,study.sources),
          moves.map(m=>table(m.derivedFrom||m.id)).join(''),
          '<details><summary>'+L('Knee, hip, elbow and shoulder')+'</summary>'+other.map(table).join('')+'</details>'
        ].join('<br>'));
      }else field('rom','Passive range of motion',unknown);
      field('active','Active range of motion',unknown);
      if(!moves.length||moves.some(m=>!motionPose.regionalMovement(db,m).supported))field('illustration','Animation limits',L('No regional animation available.'));
      else field('illustration','Animation limits',moves.map(m=>safe(local(m.name))+' · '+
        (Number.isFinite(m.illustration)?Math.abs(m.illustration)+'°':unknown)).join('<br>')+
        '<br>'+L('Illustration only. These angles do not measure joint mobility.'));
    }
    if(p.geometry?.status==='missing'&&p.region!=='left-ankle'){
      const animated=p.type==='joint'&&db.movements.some(m=>m.joint===p.id&&motionPose.regionalMovement(db,m).supported);
      const message=animated?'Joint shown with the existing bone surfaces.':
        p.type==='joint'?'No dedicated joint mesh or animation.':'No verified standalone atlas surface.';
      field('geometry','Detailed atlas',L(message));
    }
    if(p.region==='spine-trunk'){
      if(p.regional)field('regional','Regional movement',safe(local(p.regional)));
      if(p.segment)field('segment','At a motion segment',safe(local(p.segment)));
      if(p.whole)field('whole','Whole-trunk action',safe(local(p.whole)));
      if(p.geometry.parts.length>1)field('surfaces','Grouped atlas surfaces',
        p.geometry.parts.map(part=>safe(part.source)).join('<br>'));
      const compare=db.regions[p.region].compare.filter(k=>k!==p.id);
      field('compare','Compare profiles',compare.map(link).join(' '));
    }
    const cuff=db.regions[p.region].cuff;
    if(cuff&&(p.id==='glenohumeral'||cuff.includes(p.id))){
      field('cuff','Rotator cuff',cuff.filter(id=>id!==p.id).map(link).join(' '));
    }
    if(p.coordination)field('coordination','Scapulothoracic coordination',
      safe(local(p.coordination))+'<br>'+citations(db,p.sources));
    if(p.note)prose('note');
    return '<dl class="fa-record">'+rows.join('')+'</dl>';
  }
  let crosswalk;
  function relatedInjuries(profile){
    if(!['tendon','ligament'].includes(profile.type))return '';
    return '<aside class="fa-injuries" data-injuries="'+safe(profile.id)+'" hidden></aside>';
  }
  async function fillInjuries(host,profile){
    const panel=host.querySelector('[data-injuries]');
    if(!panel)return;
    try{
      crosswalk??=loadJSON('pain-atlas').catch(error=>{crosswalk=null;throw error;});
      const index=await crosswalk;
      if(index.schemaVersion!=='1.0'||!panel.isConnected)return;
      const rows=index.relationships.filter(row=>!row.pending&&(!row.status||row.status==='verified')&&row.structureIds.includes(profile.id));
      if(!rows.length)return;
      const pain=await painMap.load();
      if(!panel.isConnected)return;
      const body=rows.map(row=>{
        const topic=pain.topics.find(item=>item.id===row.topicId);
        if(!topic?.sources.includes(row.conditionSource))return '';
        const source=pain.sources[row.conditionSource];
        const extra=row.associationSource!==row.conditionSource?index.sources[row.associationSource]:null;
        if(!source||(!extra&&row.associationSource!==row.conditionSource))return '';
        const site={'midportion':'Middle of the tendon','calcaneal-insertion':'Attachment to the heel bone',
          'possible-involvement':'Possible ligament involvement'}[row.scope];
        if(!site||!row.functionMayChange?.[language]||!topic.name[language])return '';
        if(!source.url?.startsWith('https://')||(extra&&!extra[1]?.startsWith('https://')))return '';
        const cite=(url,title)=>`<a href="${safe(url)}" target="_blank" rel="noopener">${safe(title)} ↗</a>`;
        return `<li><a href="#pain/${safe(topic.id)}" data-injury-topic="${safe(topic.id)}">${safe(topic.name[language])}</a>
          <p><strong>${label(site)}</strong> · ${safe(row.functionMayChange[language])}</p>
          <small>${cite(source.url,source.title)}${extra?' · '+cite(extra[1],extra[0]):''}</small></li>`;
      }).join('');
      if(!body)return;
      panel.innerHTML=`<h3>${label('Related injuries')}</h3>
        <small>${safe(profile.name[language])} · ${label('An association does not identify an injury.')}</small>
        <ul>${body}</ul>`;
      panel.onclick=event=>{
        const link=event.target.closest('[data-injury-topic]');
        if(link&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey)
          painMap.rememberProfile(link.dataset.injuryTopic,profile);
      };
      panel.hidden=false;
    }catch{
      // The optional crosswalk must not interrupt atlas navigation.
    }
  }
  function profileSources(db,p){
    const status=p.review==='independently-reviewed'?'Independent review complete':'Source summary · independent review pending';
    return '<h3>'+label('Sources')+'</h3><small>'+label(status)+
      ' · '+safe(p.reviewed||label('Pending review'))+'</small><p>'+citations(db,p.sources)+'</p>';
  }
  function directoryProfile(host,db,selected){
    const L=label;
    const link=id=>'<button type="button" data-related-profile="'+id+'">'+safe(db.structures[id].name[language])+'</button>';
    function show(p){
      const related=p!==selected;
      const title=related?L('Related profile · model selection retained'):coverage(p);
      // Exercises are authored on movements only. A tissue role alone cannot verify a prescription.
      const verified=db.movements.filter(m=>m.joint===p.id&&m.review==='independently-reviewed'&&
        m.reviewed&&m.sources.length&&m.exercises.length);
      const keys=new Set(verified.flatMap(m=>m.exercises));
      if(keys.size&&!data.length)catalogueReady().then(ready=>{
        if(ready&&host.isConnected&&host.dataset.profileId===p.id)show(p);
      });
      const exercises=keys.size?data.filter(e=>keys.has(e.id)).map(e=>
        '<button type="button" data-profile-exercise="'+e.id+'">'+safe(e.name[language])+'</button>'):[];
      host.dataset.profileId=p.id;
      host.innerHTML=`<small>${title}</small>
        <h3 tabindex="-1">${safe(p.name[language])}</h3>
        <small>${sideTitle(p)} · ${L(p.type)} · <i lang="la">${safe(p.name.latin)}</i></small>
        ${related?'<button type="button" data-selected-profile>'+L('Selected profile')+'</button> '+profileLink(p):''}
        ${related&&p.status==='context'?'<p>'+coverage(p)+'</p>':''}
        ${profileFields(db,p,link)}
        <h3>${L('Exercises')}</h3>
        ${exercises.length?exercises.join(' ')+' '+citations(db,verified.flatMap(m=>m.sources)):'<em>'+L('Exercise links pending verification')+'</em>'}
        ${relatedInjuries(p)}
        ${profileSources(db,p)}`;
      fillInjuries(host,p);
    }
    host.onclick=e=>{
      const control=e.target.closest('button');
      if(!control)return;
      const exercise=control.dataset.profileExercise;
      if(exercise){
        const record=data.find(x=>x.id===exercise);
        if(record)details(record);
        return;
      }
      const next=control.hasAttribute('data-selected-profile')?selected:db.structures[control.dataset.relatedProfile];
      if(!next)return;
      show(next);
      host.querySelector('h3').focus();
    };
    show(selected);
  }
  async function linkFromDirectory(item){
    const panel=$('#atlasSelection');
    const [db,manifest]=await Promise.all([loadProfiles(),
      directory??=loadJSON('atlas-ankle').catch(()=>{directory=null;return null;})]);
    if(!panel.isConnected||atlas.chosen!==item||panel.querySelector('.atlas-functional'))return;
    const nav=$('#atlasJoints');
    if(db&&nav&&!nav.childElementCount){
      nav.innerHTML='<small>'+label('Joint regions')+'</small>'+
        Object.keys(db.regions).map(key=>{
          const joints=Object.values(db.structures).filter(p=>p.type==='joint'&&p.region===key);
          return joints.length ? `<div><small>${regionTitle(key)}</small>${joints.map(profileLink).join(' ')}</div>` : '';
        }).join('');
    }
    const unavailable=label('Functional detail unavailable for this structure.');
    let content=unavailable,selectedProfile;
    const side=item.pairSide||item.side;
    const matchesByMesh=db?Object.values(db.structures).filter(p=>p.geometry?.status==='detailed'&&
      p.geometry.parts.some(mesh=>mesh.id===atlasKey(item))):[];
    const direct=matchesByMesh[0];
    const right=side==='right'?item:side==='left'?atlasOther(item):null;
    if(!db||!manifest){
      content=label('Functional directory unavailable.');
    }else if(direct||right?.side==='right'){
      // Exact full-body mesh references only. A regional alias can group multiple parts.
      const part=!direct&&manifest.parts.find(p=>right.layer
        ?p.id===right.regionalId&&p.source===right.source
        :p.atlasId===right.id);
      const paired=part&&db.structures[part.id];
      const id=direct?.id||(side==='left'?paired?.counterpart.id:paired?.id);
      const profile=db.structures[id];
      const matches=direct||side==='right'||profile?.geometry?.parts.some(x=>x.id===atlasKey(item));
      if(profile&&matches){
        if(profile.type===atlasTissue(item))selectedProfile=profile;
        const grouped=direct?.geometry.parts.length>1||part&&manifest.parts.filter(p=>p.id===part.id).length>1;
        const scope=profile.type!==atlasTissue(item)?label('Related muscle profile only'):
          grouped?label('Grouped regional profile'):coverage(profile);
        const joints=Object.values(db.structures).filter(j=>j.type==='joint'&&(
          j.bones?.includes(id)||j.associated?.includes(id)||
          profile.crosses?.includes(j.id)||profile.stabilizes?.includes(j.id)));
        content=scope+' · '+sideTitle(profile)+'<br>'+profileLink(profile);
        if(atlas.both&&profile.counterpart.id){
          const peer=db.structures[profile.counterpart.id];
          content+='<br>'+sideTitle(peer)+' · '+profileLink(peer);
        }
        // C1 and C2 keep the regional spine selection and also expose their individual records.
        for(const extra of matchesByMesh.slice(1))content+='<br>'+profileLink(extra);
        if(joints.length)content+='<br>'+label('Related joints')+' · '+joints.map(profileLink).join(' ');
      }
    }
    panel.insertAdjacentHTML('beforeend','<div class="atlas-functional">'+content+'</div>');
    if(selectedProfile){
      const host=document.createElement('section');
      host.className='atlas-functional atlas-profile';
      host.setAttribute('aria-label',label('Functional profile'));
      panel.append(host);
      directoryProfile(host,db,selectedProfile);
    }
  }
  // Keep the profile directory and mount a regional stage only for an available joint.
  const readers={
    'right-knee':{heading:'Right knee',list:'Knee profiles',home:'knee'},
    'left-hip':{heading:'Left hip and pelvis',list:'Hip profiles',home:'left-hip'},
    'right-hip':{heading:'Right hip and pelvis',list:'Hip profiles',home:'hip'},
    'spine-trunk':{heading:'Spine and trunk',list:'Spine and trunk profiles'},
    'head-neck':{heading:'Head and neck',list:'Head and neck profiles',home:'atlantoAxial'},
    'right-hand':{heading:'Right wrist and hand',list:'Wrist and hand profiles',home:'radiocarpal'},
    'right-elbow':{heading:'Right elbow and forearm',list:'Elbow and forearm profiles',home:'elbow'},
    'right-shoulder':{heading:'Right shoulder and girdle',list:'Shoulder profiles',home:'glenohumeral'}
  };
  function playTools(controls,L,option){
    return `<div class="fa-tools"><button id="fa-play">${L('Play')}</button>
      <select id="fa-speed" aria-label="${L('Speed')}">${controls.speeds.map(n=>option(n,n+'×')).join('')}</select>
      <label for="fa-phase"><span id="fa-phase-label">${L(controls.rise?'Rise progress':controls.running?'Running cycle':controls.cycle?'Walking cycle':'Illustrative angle')} </span><output id="fa-angle" for="fa-phase"></output><input id="fa-phase" aria-labelledby="fa-phase-label" type="range" min="0" max="${controls.steps}" value="0"></label></div>`;
  }
  function playback(q,state,signal,refresh,once=false){
    const {controls}=state;
    const phase=q('#fa-phase'),play=q('#fa-play'),L=label;
    let frame,last,direction=1;
    function pause(){
      cancelAnimationFrame(frame);frame=0;play.textContent=L('Play');
    }
    signal.addEventListener('abort',pause);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();},{signal});
    function update(){
      phase.value=Math.round(state.phase*controls.steps);
      const angle=state.walk?phase.value+'%':Math.round(Math.abs(controls.angle(state.move,state.phase)))+'°';
      q('#fa-angle').value=angle;
      phase.setAttribute('aria-valuetext',state.walk?angle:phase.value+'% · '+angle);
      refresh();
    }
    function tick(now){
      state.phase+=direction*Math.min(100,now-last)*Number(q('#fa-speed').value)/controls.duration;
      last=now;
      if(state.walk&&!once)state.phase%=1;
      else if(state.phase>=1||state.phase<=0){state.phase=Math.max(0,Math.min(1,state.phase));direction=state.phase===1?-1:1;}
      update();
      if(once&&state.phase===1)return pause();
      frame=requestAnimationFrame(tick);
    }
    play.onclick=()=>{
      if(frame)return pause();
      if(once&&state.phase===1){restart();update();}
      play.textContent=L('Pause');last=performance.now();frame=requestAnimationFrame(tick);
    };
    phase.oninput=()=>{pause();state.phase=phase.value/controls.steps;direction=!state.walk&&state.phase===1?-1:1;update();};
    function restart(){pause();state.phase=0;direction=1;}
    return {pause,update,restart};
  }

  function walkingRoles(db){
    const {roles,stages}=db.walking;
    const local=value=>safe(value[language]);
    const links=ids=>ids.map(id=>profileLink(db.structures[id])).join(' · ');
    const panels=stages.map((stage,index)=>{
      const rows=stage.support==='both'?roles.both:roles.single;
      const lines=rows.map(row=>{
        const side=stage.legs[row.leg];
        const ids=row.profiles.map(id=>side==='right'?id:db.structures[id].counterpart.id);
        const extra=row.rightOnly||[];
        if(side==='right')ids.push(...extra);
        const gap=side==='left'&&extra.length?local(roles.missing):'';
        return `<div data-leg="${side}"><dt>${local(roles.side[side])} · ${local(row.title)}</dt>
          <dd>${local(row.body)} ${gap}
          ${row.source==='liuWalk2008'?'':citations(db,[row.source])}
          <br>${links(ids)}</dd></div>`;
      });
      return `<dl data-interval="${index}" hidden>${lines.join('')}</dl>`;
    });
    return `<section class="walk-roles">
      <h3>${local(roles.title)}</h3>
      <p>${local(roles.scope)} ${citations(db,['liuWalk2008'])}</p>
      ${panels.join('')}
      <details><summary>${local(roles.overview)}</summary>
        <p>${local(roles.context)}</p><p>${links(roles.examples)}</p>
        <p>${local(roles.pending)}</p></details>
    </section>`;
  }
  function runningRoles(db){
    const {roles,stages}=db.running;
    const local=pair=>safe(pair[language]);
    function row(role,side){
      const resolve=id=>db.structures[side==='right'?id:db.structures[id].counterpart.id];
      const ids=role.profiles.map(id=>resolve(id).id);
      if(side==='right')ids.push(...(role.rightOnly||[]));
      const gap=side==='left'&&role.rightOnly?local(roles.missing):'';
      const links=ids.map(id=>profileLink(db.structures[id])).join(' · ');
      const anatomy=role.anatomy?`<details><summary>${role.related.map(id=>local(resolve(id).name)).join(' · ')}</summary>
        ${local(role.anatomy)} ${citations(db,[role.reference])}
        <p>${role.related.map(id=>profileLink(resolve(id))).join(' · ')}</p>
        </details>`:'';
      return `<div data-leg="${side}"><dt>${local(roles.side[side])} · ${local(role.title)}</dt>
        <dd>${local(role.body)} ${gap} ${citations(db,[role.source])}
        ${links?`<br>${links}`:''}${anatomy}</dd></div>`;
    }
    const panels=stages.map((stage,index)=>{
      const side=stage.support;
      const lines=side==='flight'?
        `<dt>${local(roles.swing.title)}</dt><dd>${local(roles.flight)} ${citations(db,['runCycle'])}</dd>`:
        row(roles[stage.role],side)+row(roles.swing,side==='right'?'left':'right');
      return `<dl hidden data-interval="${index}">${lines}</dl>`;
    });
    return `<section class="walk-roles run-roles"><h3>${local(roles.title)}</h3>
      <p>${local(roles.scope)}</p>${panels.join('')}<small>${local(roles.timing)}</small></section>`;
  }
  function riseRoles(db){
    const clip=db.sitToStand;
    return `<section class="walk-roles rise-roles">
      ${clip.stages.map((stage,index)=>`<div data-interval="${index}" hidden>
        <h3>${safe(stage.label[language])}</h3>
        ${stage.profiles.map(id=>profileLink(db.structures[id])).join(' · ')}
      </div>`).join('')}
      <p>${safe(clip.gap[language])}</p>
    </section>`;
  }
  async function gaitPlayer(root,db,signal,chosen){
    const L=label,q=s=>root.querySelector(s),clip=chosen.motion;
    const running=chosen.id==='explorer-run',rise=chosen.id==='explorer-rise';
    const controls={cycle:true,running,rise,steps:100,duration:clip.duration,speeds:[.5,1,1.5]};
    const state={controls,phase:0,walk:true};
    const option=(id,title)=>`<option value="${id}">${safe(title)}</option>`;
    root.innerHTML=`<div class="fa-stage">
      <div id="fa-host"></div>
      <div class="fa-controls">
        <select id="fa-motion" aria-label="${L('Movement')}"></select>
        ${playTools(controls,L,option)}
        <div class="fa-tools me-stages walk-events">${clip.stages.map((s,i)=>`<button data-event="${i}">${safe(s.label[language])}</button>`).join('')}</div>
        <strong id="me-stage"></strong>
        <p id="me-note" hidden>${L('Reduced motion · use the slider or stage buttons.')}</p>
      </div></div>
      <div>
        <h2>${L(rise?'Support points':'Foot contact')}</h2>
        <div class="fa-tools"><button data-angle="90">${L('Side view')}</button>
        <button data-angle="0">${L('Front view')}</button>
        <button data-angle="55">${L('Oblique view')}</button></div>
        <label>${L('Layers')}<select id="walk-layer">${db.walking.layers.map((x,i)=>option(i,x[language])).join('')}</select></label>
        <p id="walk-support"></p>
        <p>${safe(clip.note[language])}</p>
        ${rise?riseRoles(db):running?`<p id="run-speed"></p>${runningRoles(db)}`:walkingRoles(db)}
        <p>${citations(db,clip.sources)}</p>
        <a href="assets/Z-ANATOMY.md">${L('Model credits')} · Z-Anatomy · CC BY-SA 4.0 ↗</a>
      </div>`;
    const host=q('#fa-host');
    let angle=90,ready=false;
    const panels=root.querySelectorAll('[data-interval]');
    let previous;
    const show=()=>{
      const at=!rise&&state.phase===1?0:state.phase;
      if(running){
        const speed=(motionPose.runningStride*1000/controls.duration*Number(q('#fa-speed').value)).toFixed(2);
        q('#run-speed').textContent=L('Illustrative speed')+' · '+(language==='hr'?speed.replace('.',','):speed)+' m/s';
      }
      const stage=clip.stages.findLast(s=>s.at<=at);
      if(stage!==previous){
        previous=stage;
        for(const panel of panels)panel.hidden=clip.stages[panel.dataset.interval]!==stage;
      }
      q('#me-stage').textContent=stage.label[language]+' · '+stage.note[language];
      q('#walk-support').textContent=clip.support[stage.support][language];
      for(const b of root.querySelectorAll('[data-event]'))
        b.setAttribute('aria-pressed',String(clip.stages[b.dataset.event]===stage));
      if(ready)movement.walkFrame(host,at,angle,Number(q('#walk-layer').value)*2);
    };
    const {update,pause}=playback(q,state,signal,show,rise);
    // Keep a focused citation or profile visible while the user reads it.
    if(running||rise)q('.walk-roles').addEventListener('focusin',pause,{signal});
    q('#fa-speed').value='1';
    q('#fa-speed').onchange=show;
    q('#fa-play').disabled=true;
    q('#fa-phase').setAttribute('aria-describedby','me-stage walk-support');
    for(const b of root.querySelectorAll('[data-event]')){
      b.onclick=()=>{
        q('#fa-phase').value=clip.stages[b.dataset.event].at*controls.steps;
        q('#fa-phase').dispatchEvent(new Event('input'));
      };
    }
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function preference(){
      if(reduced.matches)pause();
      q('#fa-play').hidden=q('#fa-speed').hidden=reduced.matches;
      q('#me-note').hidden=!reduced.matches;
    }
    reduced.addEventListener('change',preference,{signal});
    preference();update();
    signal.addEventListener('abort',()=>movement.stopPreview(),{once:true});
    ready=await movement.mountPreview(host,{id:chosen.id,angle,tilt:3},clip.name[language]);
    if(signal.aborted)return;
    if(!ready){
      host.textContent=L('Model unavailable');
      root.querySelectorAll('[data-angle],#walk-layer,#fa-speed').forEach(el=>el.disabled=true);
      return;
    }
    for(const b of root.querySelectorAll('[data-angle]')){
      b.onclick=()=>{angle=Number(b.dataset.angle);show();};
    }
    q('#walk-layer').onchange=show;
    q('#fa-play').disabled=false;
    update();
  }
  function explorerPanel(root,db,state,signal){
    const L=label,q=s=>root.querySelector(s),spec=state.move.explorer;
    const steps=spec.stages;
    const names=ids=>ids.map(id=>profileLink(db.structures[id])).join(' · ');
    const flexors=db.regions[state.move.region].roles[state.move.term];
    q('#fa-phase').setAttribute('aria-describedby','me-stage');
    q('.fa-controls').insertAdjacentHTML('beforeend',`
      <div class="fa-tools me-stages">${steps.map((s,i)=>`<button data-stop="${i}">${safe(s.label[language])}</button>`).join('')}</div>
      <strong id="me-stage"></strong>
<p id="me-note" hidden>${L('Reduced motion · use the slider or stage buttons.')}</p>`);
    q('fieldset').insertAdjacentHTML('beforebegin',`
      <div class="fa-tools"><button data-camera="0">${L('Front view')}</button>
      <button data-camera="-1.57">${L('Side view')}</button></div>
      <h2>${L('Structures and roles')}</h2>
      <p>${L('Fixed reference')} · ${names(spec.fixed)}</p>
      <p>${L('Moving together')} · ${names(spec.moving)}</p>
      <p>${L('Elbow flexors · profiles only')} · ${names(flexors)}</p>
      <p>${L('Timeline stops are teaching cues. No measured phase timing or muscle activity is available.')}</p>`);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    function preference(){
      if(reduced.matches)q('#fa-phase').dispatchEvent(new Event('input'));
      q('#fa-play').hidden=q('#fa-speed').hidden=reduced.matches;
      q('#me-note').hidden=!reduced.matches;
    }
    reduced.addEventListener('change',preference,{signal});
    preference();
    for(const button of root.querySelectorAll('[data-stop]')){
      button.onclick=()=>{
        q('#fa-phase').value=steps[button.dataset.stop].at*state.controls.steps;
        q('#fa-phase').dispatchEvent(new Event('input'));
      };
    }
    return ()=>{
      const tick=Number(q('#fa-phase').value);
      const current=steps.findLastIndex(s=>tick>=s.at*state.controls.steps);
      const stage=steps[current];
      q('#me-stage').textContent=stage.label[language]+' · '+tick+'% · '+stage.note[language];
      for(const button of root.querySelectorAll('[data-stop]'))
        button.setAttribute('aria-pressed',String(Number(button.dataset.stop)===current));
    };
  }
  async function limbPlayer(root,db,signal,region,profile,explorer=false){
    const pip=profile==='indexPIP',elbow=region==='right-elbow',hinge=profile==='elbow';
    const hip=region==='right-hip',shoulder=region==='right-shoulder';
    const L=label,q=sel=>root.querySelector(sel);
    const moves=db.movements.filter(m=>(!explorer||m.explorer)&&m.region===region&&(m.joint===profile||m.partnerJoint===profile)&&motionPose.regionalMovement(db,m).supported);
    if(!moves.length){root.textContent=L('No regional animation available.');return;}
    const {controls}=motionPose.regionalMovement(db,moves[0]);
    const key=profile;
    const state={side:db.regions[moves[0].region].side,graph:db.structures,controls,move:moves[0],phase:0,view:{},
      selected:pip?'indexMiddle':elbow?'radius':shoulder?'humerus':hip?'hipBone':'femur',roles:{},path:new Set(),
      layers:pip?{indexProximal:1,indexMiddle:1}:elbow?{humerus:1,radius:1,ulna:1}:shoulder?{girdle:1,arm:1}:hip?{bone:1,ligament:1}:{bone:1,ligament:1,reference:0}};
    const option=(id,title)=>'<option value="'+id+'">'+title+'</option>';
    root.innerHTML=`<div class="fa-stage">
      <div id="fa-host" data-label="${L('Rotate with arrows or drag')}"><small></small></div>
      <div class="fa-controls">
        <select id="fa-motion" aria-label="${L('Movement')}">${moves.map(m=>option(m.id,safe(m.name[language]))).join('')}</select>
        ${playTools(controls,L,option)}
      </div></div>
      <div>
        <strong>${pip?L('Right index finger · PIP'):elbow?L(hinge?'Right elbow · fixed humerus':'Right forearm · fixed ulna'):shoulder?L('Right shoulder · fixed scapula'):hip?L('Right hip · pelvis fixed'):L('Illustrative hinge · right knee')}</strong>
        <p id="fa-${key}-action"></p>
        <p id="fa-plane">${pip?L('The hinge is fitted to the proximal phalanx head. The 35° stop illustrates direction only.'):elbow?L('Fixed model axes and playback angles are illustrative, not measured mobility.'):shoulder?L('The axis passes through the fitted humeral head centre. The 24° forward and 10° backward stops illustrate direction only. They are not measured limits.'):hip?'':L('The 32° stop is a drawing choice, not measured range of motion.')}</p>
        <p>${pip?L('Two-bone schematic. The fingertip, tendons and joint sliding are omitted.'):elbow?L(hinge?'Both forearm bones share one hinge. Forearm rotation stays fixed.':'The radius turns about a line between the radial and ulnar heads. The humerus and ulna stay still.'):shoulder?L('The scapula, clavicle and upper sternum stay still. The forearm follows the upper arm with the elbow angle fixed.'):hip?L('Only the right hip bone represents the pelvis. The knee, ankle and foot keep their starting angles. The spine is omitted.'):L('Fixed femur. The tibia, fibula and foot move together without ankle rotation. The axis and angles are schematic. Rolling, sliding and patellar tracking are omitted.')}</p>
        <div class="fa-tools"><button id="fa-reset">${L('Reset view')}</button>
          <button id="fa-out" aria-label="−">−</button><button id="fa-in" aria-label="+">+</button>
          <button id="fa-focus">${pip?L('Both phalanges'):elbow?L('Whole arm'):shoulder?L('Show forearm'):L('Whole leg')}</button></div>
        <fieldset><legend>${L('Layers')} · ${L('Opacity')}</legend>
          ${Object.entries(state.layers).map(([key,v])=>{
            const title=pip||elbow?safe(db.structures[key].name[language]):L(({reference:'Patella at neutral',girdle:'Stationary girdle',arm:'Upper arm and forearm'})[key]||key);
            return `<div><label><input type="checkbox" ${v?'checked':''} data-layer="${key}">${title}</label>
              <input type="range" min="0" max="100" value="${v*100}" data-alpha="${key}" aria-label="${title} · ${L('Opacity')}"></div>`;
          }).join('')}
        </fieldset>
        <p>${pip?L('The angle is illustrative and does not indicate individual mobility.'):elbow?L('See the linked profiles for attachments. Soft tissues, joint translation, wrist and fingers are omitted. No tendon tension is estimated.'):shoulder?L('In full arm elevation the shoulder blade also moves. This example omits that coordination, sliding of the head and muscle and tendon motion.'):hip?L('Pubofemoral and ischiofemoral surfaces follow the two bones at their ends. The middle is interpolated. Exact footprints are unverified. No separate iliofemoral surface or muscle tracking is available.'):L('ACL, PCL and LCL ends follow their bones. The middle is interpolated. No tension or strain is estimated. The patella is an optional neutral reference only.')}</p>
        <output id="fa-${key}-picked"></output>
        <p>${citations(db,[...new Set(moves.flatMap(m=>m.sources))])}</p>
        <p><a href="assets/Z-ANATOMY.md">${L('Model credits')} · Z-Anatomy · CC BY-SA 4.0 ↗</a></p>
      </div>`;
    let scene;
    const sync=explorer?explorerPanel(root,db,state,signal):null;
    const {restart,update}=playback(q,state,signal,()=>{sync?.();scene?.refresh();},explorer);
    const pick=id=>{
      state.selected=id;
      q('#fa-'+key+'-picked').textContent=L('Selected')+' · '+db.structures[id].name[language];
      if(explorer)q('#fa-'+key+'-picked').textContent+=' · '+L(state.move.explorer.fixed.includes(id)?'Fixed reference':'Moving together');
      scene?.refresh();
    };
    function changeLimbMove(id){
      const previousRig=state.move.rig;
      restart();
      state.move=moves.find(m=>m.id===id);
      q('#fa-'+key+'-action').textContent=state.move.description[language];
      if(hip){
        q('#fa-plane').textContent=state.move.rig==='hip-frontal'
          ?L('Front view · The thigh moves sideways around a front-to-back axis through the fitted head. Flexion and axial rotation stay fixed. The 18° and 5° stops are illustrative, not measured mobility.')
          :L('The pivot is fitted to the model. The fixed axis and stops at 30° forward and 8° back are illustrative, not measured mobility.');
        if(state.move.rig!==previousRig)scene?.reset();
      }
      update();
    };
    q('#fa-motion').onchange=e=>changeLimbMove(e.target.value);
    changeLimbMove(state.move.id);
    pick(state.selected);
    const host=q('#fa-host');
    try{
      scene=await functionalScene.mount(host,state,pick,signal,()=>host.querySelector('small').textContent=L('2D projection'));
      if(signal.aborted)return;
      if(explorer)for(const button of root.querySelectorAll('[data-camera]')){
        button.onclick=()=>{state.view.yaw=Number(button.dataset.camera);state.view.tilt=0;scene.refresh();};
      }
      setupAnatomyViewport(q('.fa-stage'),scene.zoom);
      q('#fa-reset').onclick=()=>{restart();scene.reset();update();};
      q('#fa-in').onclick=()=>scene.zoom(1.2);
      q('#fa-out').onclick=()=>scene.zoom(1/1.2);
      q('#fa-focus').onclick=()=>scene.fit(pip?['indexProximal','indexMiddle']:elbow?['humerus','radius','ulna']:shoulder?['scapula','humerus','ulna','radius']:hip?['hipBone','femur','tibia','fibula','heel','distal']:['femur','tibia','fibula','heel','distal']);
      for(const key of Object.keys(state.layers)){
        const box=q('[data-layer="'+key+'"]'),slider=q('[data-alpha="'+key+'"]');
        box.onchange=()=>{
          if(box.checked&&!Number(slider.value))slider.value=100;
          state.layers[key]=box.checked?slider.value/100:0;scene.refresh();
        };
        slider.oninput=()=>{box.checked=slider.value>0;box.onchange();};
      }
    }catch(error){
      if(signal.aborted)return;
      restart();
      if(explorer){
        q('#fa-host').textContent=L('Model unavailable');
        q('#fa-play').disabled=q('#fa-speed').disabled=true;
        root.querySelectorAll('fieldset,.fa-tools:has(#fa-reset),.fa-tools:has([data-camera])').forEach(el=>el.hidden=true);
        return;
      }
      q('.fa-stage').textContent=L('Model unavailable');
      root.querySelectorAll('button,input,select').forEach(el=>el.disabled=true);
      console.error(error);
    }
  }
  const regionsPath='#groups/functional/regions';
  function regionTitle(key){
    const reader=readers[key];
    return reader ? label(reader.heading) : label('Foot & ankle')+' \u00b7 '+label(key.startsWith('left-')?'Left side':'Right side');
  }
  function regionLinks(){
    return `<div class="fa-tools fa-links">
      <a href="${regionsPath}">&larr; ${label('Return to regions')}</a>
      <a href="#groups/explorer">${label('Movement Explorer')} &nearr;</a>
    </div>`;
  }
  function regionDirectory(root,db){
    const groups=new Map();
    for(const [key,region] of Object.entries(db.regions)){
      const area=key.replace(/^(left|right)-/,'');
      const records=Object.values(db.structures).filter(p=>p.region===key);
      const home=readers[key]?.home || records.find(p=>p.type==='joint')?.id;
      if(!home||!records.some(p=>p.id===home))continue;
      const animated=region.motionSupported && db.movements.some(m=>
        m.region===key && motionPose.regionalMovement(db,m).supported);
      if(!groups.has(area))groups.set(area,[]);
      groups.get(area).push(`<a href="#groups/functional/${home}">
        <strong>${regionTitle(key)}</strong>
        <span>${label(animated?'Profiles and selected animations':'Profiles only - no animation')}</span>
      </a>`);
    }
    root.innerHTML=`<section class="fa-region">
      <div class="fa-directory-heading"><h1>${label('Anatomical regions')}</h1>
        <a href="#groups/explorer">${label('Movement Explorer')} &nearr;</a></div>
      <nav class="fa-directory" aria-label="${label('Anatomical regions')}">
        ${Array.from(groups.values(),links=>`<div>${links.join('')}</div>`).join('')}
      </nav></section>`;
  }
  function regionalProfile(root,db,p){
    const L=label,local=v=>safe(v[language]);
    const reader=readers[p.region],joint=db.structures[reader.home];
    const records=Object.values(db.structures).filter(x=>x.region===p.region);
    if(joint)records.sort((a,b)=>Number(b===joint)-Number(a===joint));
    const options=records.map(x=>`<option value="${x.id}" ${x===p?'selected':''}>${local(x.name)}</option>`).join('');
    root.innerHTML=`<section class="fa-region">
      ${regionLinks()}
      <h1>${L(reader.heading)}</h1>
      ${p.region==='left-hip'?'<p>'+L('Profiles only - no animation')+'</p>':''}
      ${['left-hip','right-hip'].includes(p.region)?`<a id="fa-peer" href="#groups/functional/${p.counterpart.id}">${sideTitle(db.structures[p.counterpart.id])} · ${local(p.name)}</a>`:''}
      <label>${L(reader.list)}<select id="fa-list">${options}</select></label>
      ${((p===joint&&p.region!=='right-hand')||db.movements.some(m=>m.partnerJoint===p.id||m.joint===p.id))&&db.regions[p.region].motionSupported?`<div class="fa-grid fa-limb" id="fa-${p.id}"></div>`:''}
      <article id="fa-profile"><small>${sideTitle(p)} · ${L(p.type)} · <i lang="la">${safe(p.name.latin)}</i></small>
        <h2 tabindex="-1">${local(p.name)}</h2>
        ${!joint||p===joint?'':profileLink(joint)}
        ${profileFields(db,p,id=>profileLink(db.structures[id]))}
        ${relatedInjuries(p)}
        ${profileSources(db,p)}
      </article></section>`;
    fillInjuries(root,p);
    const player=root.querySelector('.fa-limb');
    if(player)limbPlayer(player,db,controller.signal,p.region,p.id);
    root.querySelector('#fa-list').onchange=e=>{location.hash='#groups/functional/'+e.target.value;};

  }
  async function mount(root,explorer=false){
    suspend();
    controller=new AbortController();
    const {signal}=controller,L=label,local=x=>x?.[language];
    root.onclick=null;
    root.innerHTML='<p>'+L('Loading')+'</p>';
    const db=await loadProfiles();
    if(signal.aborted)return;
    if(!db){
      root.innerHTML='<p role="status">'+L('Functional directory unavailable.')+'</p>'+
        (explorer ? '<a href="#groups/atlas">'+L('Detailed atlas')+'</a>' : '');
      return;
    }
    if(explorer){
      const move=db.movements.find(m=>m.explorer);
      root.innerHTML=`<section class="fa-region">
        <div class="fa-tools fa-links">
          <a href="${regionsPath}">${L('Functional atlas')} &nearr;</a>
          <a id="fa-example" href="#groups/functional/${move.joint}">${safe(db.structures[move.joint].name[language])} ↗</a>
        </div>
        <h1>${L('Movement Explorer')}</h1>
        <div class="fa-grid fa-limb" id="fa-explorer"></div></section>`;
      const player=root.querySelector('#fa-explorer');
      const options=[
        {motion:move,id:move.id,path:'#groups/explorer'},
        {motion:db.walking,id:'explorer-walk',path:'#groups/explorer/walk'},
        {motion:db.running,id:'explorer-run',path:'#groups/explorer/run'},
        {motion:db.sitToStand,id:'explorer-rise',path:'#groups/explorer/rise'}
      ];
      const chosen=options.find(item=>item.path===location.hash)||options[0];
      if(chosen.motion!==move)root.querySelector('#fa-example').remove();
      const mounted=chosen.motion===move?limbPlayer(player,db,signal,move.region,move.joint,true):
        gaitPlayer(player,db,signal,chosen);
      const selector=player.querySelector('#fa-motion');
      selector.innerHTML=options.map(item=>`<option value="${item.id}">${safe(item.motion.name[language])}</option>`).join('');
      selector.value=chosen.id;
      selector.onchange=()=>{location.hash=options.find(item=>item.id===selector.value).path;};
      return mounted;
    }
    if(location.hash===regionsPath)return regionDirectory(root,db);
    const requested=db.structures[location.hash.split('/')[2]];
    if(requested&&Object.hasOwn(readers,requested.region)){
      regionalProfile(root,db,requested);
      return;
    }
    const region=requested?.region||db.region;
    const side=db.regions[region].side,left=side==='left',sign=left?-1:1;
    const keyOf=id=>left?db.structures[id].derivedFrom:id;
    const graph=db.structures,moves=db.movements.filter(m=>m.region===region&&motionPose.regionalMovement(db,m).supported);
    if(!moves.length){
      root.innerHTML='<p role="status">'+L('No regional animation available.')+'</p>'+regionLinks();
      return;
    }
    const {controls}=motionPose.regionalMovement(db,moves[0]);
    const items=Object.values(graph).filter(p=>p.region===region);
    const name=id=>safe(local(graph[id].name));
    const option=(id,title)=>'<option value="'+id+'">'+title+'</option>';
    const button=(key,value,title)=>'<button data-'+key+'="'+value+'">'+title+'</button>';
    const link=id=>graph[id].region===region?button('pick',id,name(id)):profileLink(graph[id]);
    const refs=keys=>citations(db,keys);
    // Language changes remount the same route. Only carry stable IDs into the new graph.
    const previous=active;
    const state={route:location.hash,graph,side,controls,view:{},phase:0,layers:{bone:1,muscle:.55,tendon:1,ligament:1}};
    active=state;
    const layers=Object.keys(state.layers);
    root.innerHTML=`<section class="fa-region">
      ${regionLinks()}
      <h1>${L('Foot & ankle')} · ${L(left?'Left side':'Right side')}</h1>
      <a id="fa-peer">${L(left?'Right side':'Left side')}</a>
      <div class="fa-grid"><div>
      <label>${L('Search structures or joints')}<input type="search" id="fa-search"></label>
      <label>${L('Structure')}<select id="fa-list"></select></label>
      <div id="fa-joints">${items.filter(x=>x.type==='joint').map(x=>link(x.id)).join('')}</div>
      <div class="fa-stage"><div id="fa-host" data-label="${L('Rotate with arrows or drag')}"><small></small></div>
      <div class="fa-controls">
      <label><input id="fa-browse" type="checkbox"> ${L('Browse by movement')}</label>
      <select aria-label="${L('Movement')}" id="fa-motion">${moves.map(m=>option(m.id,name(m.joint)+' · '+local(m.name))).join('')}</select>
${playTools(controls,L,option)}
      </div></div>
      <div class="fa-tools"><button id="fa-focus">${L('Focus')}</button><button id="fa-sole">${L('Sole')}</button>
      <button id="fa-reset">${L('Reset view')}</button><button id="fa-out" aria-label="−">−</button><button id="fa-in" aria-label="+">+</button>
      <label><input id="fa-solo" type="checkbox"> ${L('Isolate with attachments')}</label></div>
      <fieldset><legend>${L('Layers')} · ${L('Opacity')}</legend>${layers.map(k=>`<label><input type="checkbox" checked data-layer="${k}">${L(k)}<input aria-label="${L(k)} · ${L('Opacity')}" type="range" data-alpha="${k}" min="0" max="100" value="${100*state.layers[k]}"></label>`).join('')}</fieldset>
      <p id="fa-caption"></p><div id="fa-roles"></div>
      <small>${L('Colors show example roles. Angle describes joint orientation, length follows the muscle and tendon path, and moment arm is the perpendicular distance from the axis to the line of pull. No activation, force or strain is measured.')}</small>
      </div><article id="fa-profile"></article></div>
      <hr><a href="assets/Z-ANATOMY.md">${L('Model credits')} · Z-Anatomy · CC BY-SA 4.0 ↗</a>
      </section>`;
    const q=s=>root.querySelector(s),list=q('#fa-list'),motion=q('#fa-motion');

    function filter(){
      const term=normalizeSearch(q('#fa-search').value);
      const matches=items.filter(x=>normalizeSearch([x.id,L(x.type),...Object.values(x.name)].join(' ')).includes(term));
      // Typing narrows candidates without cancelling the current anatomical selection.
      const current=graph[state.selected];
      const shown=matches.includes(current)?matches:[current,...matches];
      list.innerHTML=(matches.length?'':'<option disabled>'+L('No matches')+'</option>')+shown.map(x=>
        option(x.id,(x===current?'✓ ':'')+L(x.type)+' · '+name(x.id))).join('');
      list.value=state.selected;
      return matches;
    }
    q('#fa-search').oninput=filter;
    q('#fa-search').onkeydown=e=>{
      if(e.key!=='Enter'||e.isComposing)return;
      const [first]=filter();
      if(first){select(first.id);if(scene)camera();}
    };
    list.onchange=()=>{select(list.value);if(scene)camera();};
    let scene;
    const {pause,update,restart}=playback(q,state,signal,()=>scene?.refresh());
    const browse=q('#fa-browse');
    const actionsByStructure=new Map(items.map(p=>[p.id,new Set((p.actions||[]).map(a=>a.movement))]));
    function select(id,requested){
      state.browse=browse.checked;
      pause();
      const p=graph[id];
      if(!requested||state.selected!==id)q('#fa-search').value='';
      state.selected=id;
      const supported=m=>m.joint===id||actionsByStructure.get(id).has(m.id);
      const preferred={fhl:'ip-flex',fhlT:'ip-flex',ehl:'ip-extend',ehlT:'ip-extend',cfl:'dorsi',deltoid:'evert',tp:'invert',tpT:'invert'};
      const move=requested||(browse.checked&&moves.find(supported))||moves.find(m=>(m.derivedFrom||m.id)===preferred[keyOf(id)])||moves.find(m=>m.roles.prime.includes(id))||moves.find(supported)||moves[0];
      if(state.move!==move)restart();
      state.move=move;motion.value=move.id;
      state.roles=Object.fromEntries(Object.entries(move.roles).flatMap(([role,ids])=>ids.map(k=>[k,role])));
      state.path=new Set([id,...p.tendons||[],...p.muscles||[]]);
      state.context=new Set([id,...p.links,...Object.keys(state.roles)]);
      for(const k of state.path)for(const other of graph[k].links)state.context.add(other);
      for(const k of new Set(['bone',p.type==='joint'?'bone':p.type])){
        if(!state.layers[k]){state.layers[k]=1;q('[data-layer="'+k+'"]').checked=true;q('[data-alpha="'+k+'"]').value=100;}
      }
      filter();
      q('#fa-peer').href='#groups/functional/'+p.counterpart.id;
      const parts=p.geometry?.parts||[];
      const profile=q('#fa-profile');
      profile.innerHTML=`<small>${coverage(p)} · ${sideTitle(p)} · ${L(p.type)} · ${safe(p.name.latin)}</small><h2 tabindex="-1">${name(id)}</h2>
        ${moves.filter(supported).map(m=>'<button data-motion="'+m.id+'" aria-pressed="'+(move===m)+'">'+local(m.name)+'</button>').join('')}
        ${parts.map((part,i)=>`<button data-geometry="${i}">${L('Detailed atlas')} · ${safe(part.source)} · ${safe(String(part.id))}</button>`).join(' ')}
        ${profileFields(db,p,link)}
        ${keyOf(id)==='ehlT'||keyOf(id)==='ehl'?'<p>'+L('The distal EHL surface is repositioned for illustration. Native insertion unavailable.')+'</p>':''}
        ${relatedInjuries(p)}
        ${profileSources(db,p)}`;
      fillInjuries(profile,p);
      q('#fa-caption').innerHTML=link(move.joint)+' '+safe(local(move.description))+' '+refs(move.sources);
      if((move.derivedFrom||move.id)==='ip-flex'){
        q('#fa-caption').insertAdjacentHTML('beforeend',`<br><strong id="fa-fhl">${L('FHL schematic')}</strong> ${L('Move the slider from neutral to flexion to see the muscle belly shorten and the tendon glide. Return to lengthen the belly. This illustration does not estimate force, strain or activation.')}`);
      }
      if(browse.checked){
        const term=db.actionTerms[move.term];
        const sources=['S2a',...(['ankle','hindfoot'].includes(keyOf(move.joint))?['S2b']:[])];
        q('#fa-caption').insertAdjacentHTML('beforeend',`<br><strong>${safe(local(term))}</strong> ${refs(sources)}
          ${L('Other actions have no regional profiles.')} ${L('Example roles vary by task. Independent review pending.')}`);
      }
      q('#fa-roles').innerHTML='<b data-role="selected">'+L('Selected')+' · '+name(id)+'</b>'+Object.entries(move.roles).filter(([,ids])=>ids.length).map(([role,ids])=>'<div><b data-role="'+role+'">'+L(role)+'</b> '+ids.map(link).join('')+'</div>').join('');
      if(move.exercises.length&&!data.length){
        catalogueReady().then(ready=>{
          if(ready&&!signal.aborted&&state.move===move&&state.selected===id)select(id,move);
        });
      }
      for(const key of move.exercises){
        const e=data.find(x=>x.id===key);
        if(e)q('#fa-roles').insertAdjacentHTML('beforeend',button('exercise',key,L('Exercises')+' · '+safe(e.name[language])));
      }
      // The same structure may appear in several groups. Motion buttons have their own state.
      for(const control of root.querySelectorAll('[data-pick]')){
        control.setAttribute('aria-pressed',String(control.dataset.pick===state.selected));
      }
      update();
    }
    function camera(closeToe=false){
      scene.reset();
      if(['ip','mtp'].includes(keyOf(state.move.joint))&&(closeToe||!['muscle','tendon'].includes(graph[state.selected].type)))Object.assign(state.view,{center:[-sign*.078,.024,.094],span:.126});
      else if(!['muscle','tendon'].includes(graph[state.selected].type))Object.assign(state.view,{center:[-sign*.08,.078,.01],span:.27});
      scene.refresh();
    }
    function change(move){
      select(browse.checked?move.joint:state.selected,move);
      if(scene)camera(true);
    }
    browse.onchange=()=>browse.checked?change(state.move):select(state.selected,state.move);
    motion.onchange=()=>change(moves.find(m=>m.id===motion.value));
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      const {pick,motion,exercise}=b.dataset;
      if(pick){
        const fromRole=b.closest('#fa-roles');
        select(pick,fromRole?state.move:undefined);
        if(scene)camera();
        if(!b.isConnected){
          const pressed=fromRole?.querySelector('[aria-pressed=true]');
          (pressed||q('#fa-profile h2')).focus({preventScroll:true});
        }
      }
      if(motion){change(moves.find(m=>m.id===motion));q('[data-motion="'+motion+'"]').focus({preventScroll:true});}
      if(b.dataset.geometry!==undefined&&left){
        atlas.pendingLeftPart=graph[state.selected].geometry.parts[b.dataset.geometry].id;
        explore.detailed=true;
        location.hash='#groups/atlas';
      }
      if(exercise)details(data.find(x=>x.id===exercise));
    },{signal});
    const initial=location.hash.split('/')[2];
    const id=previous?.selected||initial;
    browse.checked=previous?.browse===true;
    const previousMove=moves.find(m=>m.id===previous?.move?.id);
    if(id&&!Object.hasOwn(graph,id)){
      root.innerHTML='<p role="status">'+L('Profile unavailable for this link.')+'</p>'+
        regionLinks();
      return;
    }
    select(id||(left?'left-fhl':'fhl'),previousMove);
    const host=q('#fa-host');
    try{
      scene=await functionalScene.mount(host,state,id=>{select(id);},signal,()=>host.querySelector('small').textContent=L('2D projection'));
      if(signal.aborted)return;
      if(explorer)for(const button of root.querySelectorAll('[data-camera]')){
        button.onclick=()=>{state.view.yaw=Number(button.dataset.camera);state.view.tilt=0;scene.refresh();};
      }
      setupAnatomyViewport(q('.fa-stage'),scene.zoom);
      camera();
      q('#fa-focus').onclick=()=>scene.fit([...state.path,...graph[state.selected].bones||[]]);
      q('#fa-sole').onclick=()=>{Object.assign(state.view,{center:[-sign*.08,.04,.027],span:.255,zoom:1,yaw:0,tilt:-1.55});scene.refresh();};
      q('#fa-reset').onclick=()=>{pause();state.phase=0;scene.reset();update();};
      q('#fa-in').onclick=()=>scene.zoom(1.2);
      q('#fa-out').onclick=()=>scene.zoom(1/1.2);
      q('#fa-solo').onchange=e=>{state.solo=e.target.checked;scene.refresh();};
      for(const k of layers){
        const box=q('[data-layer="'+k+'"]'),slider=q('[data-alpha="'+k+'"]');
        box.onchange=()=>{if(box.checked&&!Number(slider.value))slider.value=100;state.layers[k]=box.checked?slider.value/100:0;scene.refresh();};
        slider.oninput=()=>{box.checked=slider.value>0;box.onchange();};
      }
    }catch(error){
      if(signal.aborted)return;
      console.error(error);host.textContent=L('Model unavailable');
      root.querySelectorAll('.fa-controls button,.fa-controls input,.fa-tools button,fieldset input,#fa-solo,#fa-play,#fa-phase,#fa-speed').forEach(el=>el.disabled=true);
    }
  }
  return {mount,suspend,label,linkFromDirectory,searchLinks,rememberDirectory,returning};
})();
