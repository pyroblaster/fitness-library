// Reuses the planner's search, thumbnail and preview controls. Editor changes
// are held in a private working copy until the user saves the shared definition.
const plannerSequenceUI=(()=>{
  function create(ctx){
    const model=plannerSequences,ui=key=>t('sequenceUi')[key],pu=key=>t('plannerUi')[key];
    const state=ctx.getState,panel=()=>$('#sequencePanel');
    let mode='',editor=null,search='',visible=12;
    const expanded=new Set(),overridesOpen=new Set(),previewOpen=new Set();
    const button=(action,label,attrs='',style='planner-secondary')=>`<button type="button" class="${style}" data-seq-action="${action}" ${attrs}>${safe(label)}</button>`;
    const lookup=entry=>model.definition(state(),entry.ref);
    const sideLabel=side=>ui(side);
    const countLabel=(entry,def)=>ui(entry.side==='na'?'cardCountNA':'cardCount').replace('{steps}',def.steps.length).replace('{side}',sideLabel(entry.side)).replace('{rounds}',entry.rounds).replace('{executions}',model.executions(entry,def));
    const inputLabel=key=>pu(plannerSets.labels[key]);
    function field(key,value,attrs,placeholder=''){
      return `<label class="sequence-field"><span>${safe(inputLabel(key))}</span><input type="number" min="0" max="${plannerSets.limits[key]}" step="any" inputmode="decimal" value="${safe(value??'')}" placeholder="${safe(placeholder||'–')}" ${attrs}></label>`;
    }
    function close(){mode='';editor=null;search='';visible=12;expanded.clear();overridesOpen.clear();previewOpen.clear();if(panel())panel().hidden=true;}
    function show(next){
      ctx.closePreview();ctx.showWorkspace();mode=next;renderPanel();
      panel()?.scrollIntoView({block:'nearest'});
      (panel()?.querySelector('input')||panel()?.querySelector('button'))?.focus({preventScroll:true});
    }
    function discardEditor(){
      if(mode!=='editor'||!editor)return true;
      const previous=model.definition(state(),editor.id);
      if(previous?JSON.stringify(previous)===JSON.stringify(editor):!editor.name&&!editor.steps.length)return true;
      return confirm(ui('discard'));
    }
    function openEditor(def){
      if(!discardEditor())return;
      editor=def?structuredClone(def):{id:model.id(),name:'',steps:[]};
      search='';visible=12;show('editor');
    }
    function libraryHTML(){
      const defs=model.definitions(state());
      return `<div class="sequence-panel-heading"><h3>${ui('library')}</h3>${button('close',pu('close'))}</div>
        <p class="sequence-muted">${ui('libraryHelp')}</p>
        ${defs.length?defs.map(def=>{
          const refs=state().ex.filter(e=>model.isInstance(e)&&e.ref===def.id).length+training.references(def.id);
          return `<article class="sequence-library-row"><div><strong>${safe(def.name)}</strong><small>${ui('stepCount').replace('{n}',def.steps.length)} · ${ui('instances').replace('{n}',refs)}</small></div>
          <div class="sequence-actions">${button('insert',ui('add'),`data-ref="${def.id}"`,'planner-primary')}${button('edit',ui('editDefinition'),`data-ref="${def.id}"`)}${button('delete',ui('deleteDefinition'),`data-ref="${def.id}" ${refs?'disabled title="'+safe(ui('referenced'))+'"':''}`)}</div></article>`;
        }).join(''):`<p class="sequence-muted">${ui('emptyLibrary')}</p>`}
        ${button('create',ui('create'))}`;
    }
    function editorHTML(){
      return `<div class="sequence-panel-heading"><h3>${ui(model.definition(state(),editor.id)?'editDefinition':'create')}</h3>${button('cancel',pu('cancel'))}</div>
        <p class="sequence-muted">${ui('sharedHelp')}</p>
        <label class="sequence-field"><span>${ui('name')}</span><input id="sequenceName" data-seq-input="name" maxlength="80" value="${safe(editor.name)}" placeholder="${safe(ui('namePlaceholder'))}"></label>
        <div id="sequenceSteps"></div>
        <label class="sequence-field"><span>${pu('search')}</span><input type="search" id="sequenceSearch" data-seq-input="search" value="${safe(search)}" placeholder="${safe(pu('search'))}"></label>
        <div id="sequenceSearchResults" class="sequence-results"></div>
        <button type="button" data-seq-action="more" id="sequenceMore" class="planner-more">${pu('showMore')}</button>
        <p id="sequenceEditorStatus" role="status" class="sequence-muted"></p>
        <div class="sequence-actions">${button('save',ui('save'),'id="sequenceSave"','planner-primary')}${button('cancel',pu('cancel'))}</div>`;
    }
    function renderPanel(){
      if(!panel())return;
      panel().hidden=!mode;
      if(!mode){panel().innerHTML='';return;}
      panel().innerHTML=mode==='editor'?editorHTML():libraryHTML();
      if(mode==='editor'){renderSteps();renderResults();}
    }
    function refreshLibrary(){if(mode==='library')renderPanel();}
    function renderSteps(){
      $('#sequenceSteps').innerHTML=editor.steps.map((step,index)=>{
        const e=ctx.exercise(step.i);
        return `<article class="sequence-step" data-seq-step="${step.id}"><div class="sequence-step-heading">
          <span class="sequence-step-number">${index+1}</span>${ctx.thumb(e)}<div><strong>${safe(e.name[language])}</strong><small>${safe(e.equipment[language])}</small></div>
          <div class="sequence-actions">${stepAction('step-up',pu('moveUp'),'up',step.id,index===0)}${stepAction('step-down',pu('moveDown'),'down',step.id,index===editor.steps.length-1)}${stepAction('step-remove',pu('remove'),'close',step.id)}</div></div>
          <div class="sequence-fields">${model.fields(e).map(key=>field(key,step.p[key],`data-seq-input="default" data-step="${step.id}" data-key="${key}"`)).join('')}</div></article>`;
      }).join('')||`<p class="sequence-muted">${ui('emptySteps')}</p>`;
    }
    function stepAction(action,label,iconName,step,disabled=false){
      return `<button type="button" class="planner-icon" data-seq-action="${action}" data-step="${step}" aria-label="${safe(label)}" title="${safe(label)}" ${disabled?'disabled':''}>${icon(iconName)}</button>`;
    }
    function renderResults(){
      const words=normalizeSearch(search).split(' ').filter(Boolean);
      const matches=ctx.records().filter(e=>ctx.matchesWords(e,words));
      if(words.length)matches.sort((a,b)=>exerciseSearchRank(b,search)-exerciseSearchRank(a,search));
      $('#sequenceSearchResults').innerHTML=matches.slice(0,visible).map(e=>`<article class="planner-picker-row">${ctx.thumb(e)}<div class="picker-copy"><strong>${safe(e.name[language])}</strong><small>${safe(e.equipment[language])}</small></div>${button('step-add',pu('add'),`data-exercise="${safe(e.id)}" aria-label="${safe(pu('add')+' · '+e.name[language])}"`,'planner-add')}</article>`).join('')||`<p class="sequence-muted">${pu('emptyResults')}</p>`;
      $('#sequenceMore').hidden=matches.length<=visible;
    }
    function card(entry,index){
      const def=lookup(entry),attrs=`data-instance="${index}"`;
      return `<article class="planner-exercise sequence-card" data-workout-entry="${index}" data-sequence-id="${entry.sid}">
        <div class="sequence-card-heading"><div><strong>${safe(def.name)}</strong><small>${ui('sequence')}</small></div><div class="planner-exercise-actions">
          ${ctx.control('exercise-up',index,null,'up',pu('moveUp')+' · '+def.name,index===0)}
          ${ctx.control('exercise-down',index,null,'down',pu('moveDown')+' · '+def.name,index===state().ex.length-1)}
          ${ctx.control('exercise-remove',index,null,'close',pu('remove')+' · '+def.name)}
        </div></div>
        <p class="sequence-count" data-seq-count>${safe(countLabel(entry,def))}</p>
        <details data-seq-card ${expanded.has(entry.sid)?'open':''}><summary>${ui('executionSettings')}</summary>
          <div class="sequence-fields sequence-instance-fields">
            <label class="sequence-field"><span>${ui('side')}</span><select data-seq-input="side" ${attrs}>${['na','left','right','both'].map(s=>`<option value="${s}" ${s===entry.side?'selected':''}>${sideLabel(s)}</option>`).join('')}</select></label>
            <label class="sequence-field"><span>${ui('rounds')}</span><input type="number" min="1" max="${model.maxRounds}" step="1" inputmode="numeric" value="${entry.rounds}" data-seq-input="rounds" ${attrs}></label>
            <label class="sequence-field"><span>${ui('between')}</span><input type="number" min="0" max="3600" step="any" value="${safe(entry.between)}" placeholder="–" data-seq-input="between" ${attrs}></label>
            <label class="sequence-field"><span>${ui('roundRest')}</span><input type="number" min="0" max="3600" step="any" value="${safe(entry.roundRest)}" placeholder="–" data-seq-input="roundRest" ${attrs}></label>
          </div><p class="sequence-muted">${ui('instanceHelp')}</p>
          <details data-seq-overrides ${overridesOpen.has(entry.sid)?'open':''}><summary>${ui('overrides')}</summary>
            <p class="sequence-muted">${ui('overrideHelp')}</p>
            ${def.steps.some(step=>model.fields(ctx.exercise(step.i)).includes('d'))?`<div class="sequence-bulk"><label class="sequence-field"><span>${ui('bulkDuration')}</span><input type="number" min="0" max="86400" step="any" data-seq-bulk placeholder="–"></label>${button('bulk',ui('applyDuration'),attrs)}</div>`:''}
            <div data-seq-override-list>${overridesOpen.has(entry.sid)?overrideRows(entry,def,index):''}</div>
          </details>
          <details data-seq-preview ${previewOpen.has(entry.sid)?'open':''}><summary>${ui('preview')}</summary><div data-seq-preview-content>${previewOpen.has(entry.sid)?previewHTML(entry,def):''}</div></details>
          <div class="sequence-actions">${button('edit',ui('editDefinition'),`data-ref="${def.id}"`)}${button('duplicate',ui('duplicate'),attrs)}</div>
        </details>
      </article>`;
    }
    function overrideRows(entry,def,index){
      return def.steps.map(step=>{
        const e=ctx.exercise(step.i),p=Object.hasOwn(entry.overrides,step.id)?entry.overrides[step.id]:{};
        return `<article class="sequence-step" data-seq-override-step="${step.id}">
          <div class="sequence-override-heading">${ctx.thumb(e)}<strong>${safe(e.name[language])}</strong></div>
          <div class="sequence-fields">${model.fields(e).map(key=>field(key,p[key],`data-seq-input="override" data-instance="${index}" data-step="${step.id}" data-key="${key}"`,step.p[key]??(key==='t'?entry.between:ui('inherit')))).join('')}</div>
        </article>`;
      }).join('');
    }
    function previewHTML(entry,def){
      const rows=model.schedule(entry,def),groups=[];
      for(const row of rows){
        if(!groups.length||groups.at(-1).side!==row.side||groups.at(-1).round!==row.round)groups.push({side:row.side,round:row.round,rows:[]});
        groups.at(-1).rows.push(row);
      }
      return groups.map(g=>`<section class="sequence-preview-round" data-execution-side="${g.side}" data-execution-round="${g.round}"><h4>${sideLabel(g.side)} · ${ui('round')} ${g.round}</h4>
        <ol>${g.rows.map(row=>{
          const values=model.fields(ctx.exercise(row.step.i)).filter(k=>k!=='t'&&plannerSets.entered(row.set,k)).map(k=>safe(inputLabel(k))+': '+safe(row.set[k]));
          if(row.restAfter!=='')values.push(safe(pu('rest'))+': '+safe(row.restAfter));
          return `<li data-execution-step="${row.step.id}">${safe(ctx.exercise(row.step.i).name[language])}${values.length?`<small>${values.join(' · ')}</small>`:''}</li>`;
        }).join('')}</ol></section>`).join('');
    }
    function bindDetails(){
      for(const card of all('.sequence-card')){
        const sid=card.dataset.sequenceId;
        for(const [selector,set] of [['[data-seq-card]',expanded],['[data-seq-overrides]',overridesOpen],['[data-seq-preview]',previewOpen]]){
          const el=card.querySelector(selector);
          el.ontoggle=()=>{
            if(el.open)set.add(sid);else set.delete(sid);
            if(selector==='[data-seq-overrides]'&&el.open){
              const index=state().ex.findIndex(e=>e.sid===sid);
              if(index>=0&&!el.querySelector('[data-seq-override-list]').childElementCount){
                const entry=state().ex[index];el.querySelector('[data-seq-override-list]').innerHTML=overrideRows(entry,lookup(entry),index);
              }
            }
            if(selector==='[data-seq-preview]'&&el.open){
              const entry=state().ex.find(e=>e.sid===sid);if(entry)el.querySelector('[data-seq-preview-content]').innerHTML=previewHTML(entry,lookup(entry));
            }
          };
        }
      }
    }
    function refreshCard(index){
      const entry=state().ex[index],def=lookup(entry),card=$(`[data-workout-entry="${index}"]`);
      if(!card)return;
      card.querySelector('[data-seq-count]').textContent=countLabel(entry,def);
      for(const field of card.querySelectorAll('[data-seq-input="override"][data-key="t"]')){
        const step=def.steps.find(s=>s.id===field.dataset.step);
        field.placeholder=step.p.t??(entry.between||'–');
      }
      if(card.querySelector('[data-seq-preview]').open)card.querySelector('[data-seq-preview-content]').innerHTML=previewHTML(entry,def);
    }
    function changeEntry(index,patch,render=false){
      const current=state().ex[index];if(!model.isInstance(current))return false;
      const next={...state(),ex:state().ex.map((e,i)=>i===index?{...e,...patch}:e)};
      const ok=ctx.commit(next,render);
      if(ok&&!render)refreshCard(index);
      return ok;
    }
    function status(message){const el=$('#sequenceEditorStatus');if(el)el.textContent=message;}
    function click(el){
      const action=el.dataset.seqAction,ref=el.dataset.ref,index=Number(el.dataset.instance);
      if(action==='create'){openEditor(null);return;}
      if(action==='library'){if(discardEditor())show(mode==='library'?'':'library');return;}
      if(action==='close'||action==='cancel'){mode='';editor=null;renderPanel();$('#plannerWorkspace [data-seq-action="library"]')?.focus();return;}
      if(action==='edit'){const def=model.definition(state(),ref);if(def)openEditor(def);return;}
      if(action==='insert'||action==='duplicate'){
        const source=action==='duplicate'?state().ex[index]:null;
        const entry=source?{...structuredClone(source),sid:model.id()}:model.instance(ref);
        if(!model.definition(state(),entry.ref))return;
        const list=state().ex.slice();list.splice(source?index+1:list.length,0,entry);
        if(ctx.commit({...state(),ex:list})){
          if(source)$('[data-sequence-id="'+entry.sid+'"] summary')?.focus({preventScroll:true});
          else panel()?.querySelector(`[data-seq-action="insert"][data-ref="${ref}"]`)?.focus({preventScroll:true});
        }
        return;
      }
      if(action==='delete'){
        if(state().ex.some(e=>model.isInstance(e)&&e.ref===ref)||training.references(ref))return;
        if(!confirm(ui('deleteConfirm')))return;
        ctx.commit({...state(),defs:model.definitions(state()).filter(d=>d.id!==ref)});return;
      }
      if(action==='bulk'){
        const card=el.closest('.sequence-card'),value=card.querySelector('[data-seq-bulk]').value;
        if(value===''||!card.querySelector('[data-seq-bulk]').validity.valid)return;
        const entry=state().ex[index],def=lookup(entry),overrides=structuredClone(entry.overrides);
        for(const step of def.steps)if(model.fields(ctx.exercise(step.i)).includes('d'))overrides[step.id]={...(overrides[step.id]||{}),d:value};
        if(changeEntry(index,{overrides},true))return;
      }
      if(!editor)return;
      if(action==='more'){visible+=12;renderResults();return;}
      if(action==='step-add'){
        if(editor.steps.length>=model.maxSteps){status(ui('stepLimit'));return;}
        ctx.closePreview();editor.steps.push({id:model.id(),i:el.dataset.exercise,p:{}});renderSteps();status('');return;
      }
      if(action.startsWith('step-')){
        const at=editor.steps.findIndex(s=>s.id===el.dataset.step);
        if(at<0)return;
        ctx.closePreview();
        if(action==='step-remove')editor.steps.splice(at,1);
        else{const to=at+(action==='step-up'?-1:1);if(to>=0&&to<editor.steps.length)[editor.steps[at],editor.steps[to]]=[editor.steps[to],editor.steps[at]];}
        renderSteps();($('#sequenceSteps')?.querySelector(`[data-step="${el.dataset.step}"][data-seq-action="${action}"]:not([disabled])`)||$('#sequenceSearch'))?.focus();return;
      }
      if(action==='save'){
        if([...panel().querySelectorAll('input')].some(el=>!el.validity.valid)){status(ui('invalid'));return;}
        if(!editor.name.trim()||!editor.steps.length){status(ui('required'));return;}
        const next=model.updateDefinition(state(),{...editor,name:editor.name.trim()});
        const saved=editor;mode='library';editor=null;
        if(!ctx.commit(next)){editor=saved;mode='editor';renderPanel();status(ui('saveError'));}
        else panel()?.querySelector(`[data-seq-action="insert"][data-ref="${saved.id}"]`)?.focus({preventScroll:true});
      }
    }
    function input(event){
      const el=event.target,kind=el.dataset.seqInput;
      if(!kind)return;
      if(kind==='name'){editor.name=el.value;return;}
      if(kind==='search'){search=el.value;visible=12;ctx.closePreview();renderResults();return;}
      if(!el.validity.valid){el.setAttribute('aria-invalid','true');return;}
      el.removeAttribute('aria-invalid');
      if(kind==='default'){
        const step=editor.steps.find(s=>s.id===el.dataset.step);
        if(!step)return;
        if(el.value==='')delete step.p[el.dataset.key];else step.p[el.dataset.key]=el.value;
        return;
      }
      const index=Number(el.dataset.instance),entry=state().ex[index];
      if(!model.isInstance(entry))return;
      if(kind==='rounds'&&el.value==='')return;
      if(kind==='override'){
        const overrides=structuredClone(entry.overrides),step=el.dataset.step,key=el.dataset.key;
        const next={...(overrides[step]||{})};
        if(el.value==='')delete next[key];else next[key]=el.value;
        if(Object.keys(next).length)overrides[step]=next;else delete overrides[step];
        changeEntry(index,{overrides});return;
      }
      if(['side','rounds','between','roundRest'].includes(kind))changeEntry(index,{[kind]:kind==='rounds'?Number(el.value):el.value});
    }
    function change(event){
      const el=event.target,kind=el.dataset.seqInput;
      if(kind)el.removeAttribute('aria-invalid');
      if(kind==='rounds'||kind==='between'||kind==='roundRest'){
        const entry=state().ex[Number(el.dataset.instance)];if(entry)el.value=entry[kind];
      }
      if(kind==='override'){
        const entry=state().ex[Number(el.dataset.instance)];if(entry)el.value=entry.overrides[el.dataset.step]?.[el.dataset.key]??'';
      }
      if(kind==='default'&&!el.validity.valid){const step=editor?.steps.find(s=>s.id===el.dataset.step);if(step)el.value=step.p[el.dataset.key]??'';status(ui('invalid'));}
    }
    function focusStep(origin){
      const card=$(`[data-workout-entry="${origin.workoutIndex}"]`);
      if(!card)return;
      card.querySelector('[data-seq-card]').open=true;card.querySelector('[data-seq-overrides]').open=true;
      const list=card.querySelector('[data-seq-override-list]'),entry=state().ex[origin.workoutIndex];
      if(!list.childElementCount)list.innerHTML=overrideRows(entry,lookup(entry),origin.workoutIndex);
      const row=card.querySelector(`[data-seq-override-step="${origin.stepId}"]`);
      row?.scrollIntoView({block:'center'});row?.querySelector('input')?.focus({preventScroll:true});
    }
    return {card,renderPanel,refreshLibrary,bindDetails,click,input,change,close,focusStep};
  }
  return {create};
})();
