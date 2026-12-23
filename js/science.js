const science=(()=>{
  let papers=[],content={biomechanics:{},muscles:{},knowledge:[]},loaded=false,failed=false,selected=[];
  const l=key=>language==='hr'?(scienceTranslations[key]||key):key;
  const local=value=>safe(value?.[language]??'');
  const title=route=>({evidence:l("Evidence Library"),compare:l("Exercise comparison"),knowledge:l("Knowledge Center"),weekly:l("Weekly planner"),workout:l("Workout mode"),history:l("Training history")})[route];
  const routes=['evidence','compare','knowledge','weekly','workout','history'];
  const pending=()=>l("Exercise-specific scientific review pending.");
  const find=id=>data.find(e=>e.id===id);
  const guideLinks=()=>({breathing:l("Breathing and posture"),pain:l("Pain map")});
  const scopeLabel=scope=>({direct:l("Direct exercise evidence"),indirect:l("Indirect evidence"),general:l("General training evidence")})[scope];
  const related=e=>papers.flatMap(p=>p.direct.includes(e.id)?[{p,scope:'direct'}]:p.indirect.includes(e.id)?[{p,scope:'indirect'}]:p.categories.some(c=>e.categories.includes(c))?[{p,scope:'general'}]:[]);
  const ref=(p,scope)=>'<li><a href="#evidence/'+safe(p.id)+'">'+safe(p.authors.split(',')[0])+' · '+p.year+' · '+safe(p.title)+'</a>'+ (scope?' <small>'+scopeLabel(scope)+'</small>':'')+'</li>';
  const refs=items=>items.length?'<ul class="science-refs">'+items.map(({p,scope})=>ref(p,scope)).join('')+'</ul>':'<p>'+pending()+'</p>';
  const exerciseButton=id=>find(id)?'<button type="button" class="science-link" data-science-exercise="'+safe(id)+'">'+local(find(id).name)+' ↗</button>':'';
  const fields=(obj,labels)=>'<dl class="science-fields">'+Object.entries(labels).map(([key,label])=>'<dt>'+label+'</dt><dd>'+local(obj[key])+'</dd>').join('')+'</dl>';
  const bioLabels=()=>({pattern:l("Movement pattern"),joints:l("Joint actions"),phases:l("Movement phases"),planes:l("Planes"),roles:l("Muscle roles"),resistance:l("Resistance direction"),rom:l("Range and stability"),variation:l("Mechanical variations")});
  function moment(){
    return '<figure class="science-moment"><svg viewBox="0 0 280 150" role="img" aria-label="'+l("Illustrative force and moment arm")+'"><line data-moment-limb x1="30" y1="110" x2="113" y2="64" stroke="currentColor" stroke-width="8"/><circle cx="30" cy="110" r="7" fill="var(--accent)"/><path data-moment-force d="M113 64V135m-7-10 7 10 7-10" stroke="var(--accent)" fill="none" stroke-width="3"/><path data-moment-arm d="M30 110H113" stroke="currentColor" stroke-dasharray="5 4"/><text data-moment-distance x="72" y="106" fill="currentColor">r⊥</text><text data-moment-label x="123" y="85" fill="currentColor">F</text></svg><label>'+l("Schematic arm angle")+'<input type="range" min="0" max="90" value="29" data-moment-angle></label><figcaption>'+l("Schematic: external moment = force × perpendicular distance. Illustrative geometry only; no measured values.")+' <a href="https://openstax.org/books/university-physics-volume-1/pages/10-6-torque" target="_blank" rel="noopener">OpenStax ↗</a></figcaption></figure>';
  }
  function exerciseHTML(e){
    const b=content.biomechanics[e.id];
    return '<section class="science-block"><h3>'+l("Exercise biomechanics")+'</h3>'+ (b?fields(b,bioLabels())+moment()+'<p><a href="'+safe(b.source)+'" target="_blank" rel="noopener">'+l("Anatomical reference")+' ↗</a> · '+l("Illustrative interpretation, reviewed 2026-12-23. Observe the phases in the animation above.")+'</p>': '<p>'+safe(t('exerciseFamilies')[exerciseFamily(e)]||exerciseFamily(e))+' · '+l("Catalogue classification")+'</p><p>'+pending()+'</p>')+
    '<p>'+e.muscles.primary.concat(e.muscles.secondary).map(id=>'<a href="'+(faces.front[regionId(e,id)]||faces.rear[regionId(e,id)]?'#groups/muscles/':'#muscle/')+safe(regionId(e,id))+'">'+safe(e.muscles.names[id]?.[language]||id)+'</a>').join(' · ')+'</p><h3>'+title('evidence')+'</h3>'+refs(related(e))+
    '<button data-compare-add="'+safe(e.id)+'">'+l("Compare exercise")+'</button></section>';
  }
  function muscleHTML(id){
    const m=content.muscles[id];
    return '<section class="science-block"><h3>'+l("Functional anatomy")+'</h3>'+(m?fields(m,{origin:l("Origin"),insertion:l("Insertion"),innervation:l("Innervation"),functions:l("Functions"),synergists:l("Synergists"),antagonists:l("Antagonists"),patterns:l("Movement patterns")})+'<p>'+[m.source,...(m.additionalSources||[])].map((url,i)=>'<a href="'+safe(url)+'" target="_blank" rel="noopener">'+l("Anatomical reference")+' '+(i+1)+' ↗</a>').join(' · ')+'</p><p><small>'+l("Anatomical reference checked 2026-12-23.")+'</small></p><p>'+l("Related anatomical structures")+' · '+(m.related||[]).map(mid=>'<a href="#groups/muscles/'+safe(mid)+'">'+safe(anatomy?.muscles?.[mid]?.[language]||t('muscles')[mid])+'</a>').concat((m.tendons||[]).map(tid=>'<a href="#groups/tendons/'+safe(tid)+'">'+safe(anatomy?.tendons?.[tid]?.[language]||tid)+'</a>')).join(' · ')+'</p>':'<p>'+l("Expanded anatomical profile awaits editorial review.")+'</p>')+'<p><a href="#groups/atlas">'+l("Open anatomical atlas")+' ↗</a></p><h3>'+title('evidence')+'</h3>'+refs(papers.filter(p=>p.muscles.includes(id)).map(p=>({p,scope:'indirect'})))+'</section>';
  }
  const matches=(value,query)=>normalizeSearch(query).split(' ').every(w=>normalizeSearch(value).includes(w));
  const searchPaper=(p,q)=>matches(JSON.stringify(p),q);
  function card(p){
    return '<article class="science-paper" id="research-'+p.id+'"><div class="science-kicker">'+safe(p.journal)+' · '+p.year+' · '+local(p.design)+'</div><h2>'+safe(p.title)+'</h2><p>'+safe(p.authors)+'</p><p><a href="'+p.url+'" target="_blank" rel="noopener">PMID '+p.pmid+' ↗</a> · <a href="https://doi.org/'+p.doi+'" target="_blank" rel="noopener">DOI '+p.doi+' ↗</a></p>'+fields(p,{population:l("Population"),sample:l("Sample"),findings:l("Main findings"),implications:l("Practical implications"),limitations:l("Limitations")})+
    '<p class="science-kicker">'+l("Bibliography and abstract checked")+' · '+p.reviewed+' · '+l("Independent editorial review pending")+'</p>'+
    '<p>'+p.direct.map(id=>scopeLabel('direct')+' · '+exerciseButton(id)).concat(p.indirect.map(id=>scopeLabel('indirect')+' · '+exerciseButton(id))).join('<br>')+'</p><p>'+(p.categories.length?scopeLabel('general')+' · ':'')+p.categories.map(c=>'<a href="'+categoryHash(c)+'">'+safe(t('categoriesMap')[c])+'</a>').join(' · ')+'</p><p>'+p.muscles.map(id=>'<a href="#groups/muscles/'+id+'">'+safe(t('muscles')[id])+'</a>').join(' · ')+'</p><p>'+content.knowledge.filter(k=>k.refs.includes(p.id)).map(k=>'<a href="#knowledge/'+k.id+'">'+local(k.title)+'</a>').concat((p.guides||[]).map(g=>'<a href="#'+g+'">'+guideLinks()[g]+'</a>')).join(' · ')+'</p></article>';
  }
  function evidence(root,id){
    root.innerHTML='<p>'+l("Curated research for movement and training. Scope labels describe the relevance of educational research.")+'</p><div class="science-toolbar"><label>'+l("Search research")+'<input type="search" id="evidenceQuery"></label><label>'+l("Topic")+'<select id="evidenceTopic"><option value="">'+l("All topics")+'</option>'+content.knowledge.map(k=>'<option value="'+k.id+'">'+local(k.title)+'</option>').concat(Object.entries(guideLinks()).map(([k,v])=>'<option value="'+k+'">'+v+'</option>')).join('')+'</select></label></div><div id="evidenceResults"></div>';
    function filter(){const q=$('#evidenceQuery').value,topic=$('#evidenceTopic').value;const list=papers.filter(p=>searchPaper(p,q)&&(!topic||p.topics.includes(topic)));$('#evidenceResults').innerHTML='<p role="status">'+list.length+' '+l("publications")+'</p>'+list.map(card).join('');}
    $('#evidenceQuery').oninput=filter;$('#evidenceTopic').onchange=filter;filter();
    if(id)requestAnimationFrame(()=>document.getElementById('research-'+id)?.scrollIntoView({block:'start'}));
  }
  function knowledge(root,id){
    root.innerHTML=content.knowledge.map(k=>'<article class="science-paper" id="knowledge-'+k.id+'"><h2>'+local(k.title)+'</h2><p>'+local(k.intro)+'</p><details><summary>'+l("Scientific detail")+'</summary><p>'+local(k.detail)+'</p></details>'+refs(k.refs.map(id=>({p:papers.find(p=>p.id===id),scope:'general'})).filter(x=>x.p))+'<small>'+l("Educational summary · reviewed")+' 2026-12-23</small></article>').join('');
    if(id)requestAnimationFrame(()=>document.getElementById('knowledge-'+id)?.scrollIntoView());
  }
  function compare(root){
    root.innerHTML='<p>'+l("Choose two or three exercises from the library.")+'</p><label>'+l("Find exercise")+'<input id="compareQuery" type="search"></label><div id="comparePicker" class="science-picker"></div><div id="compareTable"></div>';
    function paint(){
      const q=$('#compareQuery').value;
      $('#comparePicker').innerHTML=data.filter(e=>!selected.includes(e.id)&&matches(e.name.en+' '+e.name.hr,q)).slice(0,12).map(e=>'<button data-compare-add="'+safe(e.id)+'" '+(selected.length===3?'disabled':'')+'><img loading="lazy" src="'+safe(e.media.image)+'" alt="">'+local(e.name)+'</button>').join('');
      const es=selected.map(find).filter(Boolean);
      const row=(label,fn)=>'<tr><th scope="row">'+label+'</th>'+es.map(e=>'<td>'+fn(e)+'</td>').join('')+'</tr>';
      $('#compareTable').innerHTML=es.length?'<div class="science-table"><table><thead><tr><th>'+l("Exercise")+'</th>'+es.map(e=>'<th><img src="'+safe(e.media.image)+'" alt="">'+exerciseButton(e.id)+'<button data-compare-remove="'+safe(e.id)+'">'+l("Remove")+'</button></th>').join('')+'</tr></thead><tbody>'+
        row(l("Primary muscles"),e=>e.muscles.primary.map(id=>local(e.muscles.names[id])).join(', '))+row(l("Secondary muscles"),e=>e.muscles.secondary.map(id=>local(e.muscles.names[id])).join(', '))+row(l("Equipment / difficulty"),e=>local(e.equipment)+' · '+safe(t('levels')[e.difficulty]))+
        Object.entries(bioLabels()).filter(([k])=>['pattern','joints','rom','variation'].includes(k)).map(([k,label])=>row(label,e=>local(content.biomechanics[e.id]?.[k])||(k==='pattern'?safe(t('exerciseFamilies')[exerciseFamily(e)]||exerciseFamily(e))+' · '+l("Catalogue classification"):pending()))).join('')+
        row(l("Training applications"),e=>e.categories.map(c=>safe(t('categoriesMap')[c])).join(', '))+row(title('evidence'),e=>refs(related(e)))+
        row(l("Regression / progression / alternative"),e=>{const b=content.biomechanics[e.id];const labels={regression:l("Regression"),progression:l("Progression"),alternative:l("Alternative")};return Object.keys(labels).map(k=>'<p><strong>'+labels[k]+'</strong><br>'+(b&&b[k]?exerciseButton(b[k]):k==='alternative'?data.filter(x=>x.id!==e.id&&exerciseFamily(x)===exerciseFamily(e)&&x.muscles.primary.some(m=>e.muscles.primary.includes(m))).slice(0,2).map(x=>exerciseButton(x.id)).join('<br>')||pending():pending())+'</p>').join('');})+
        row(l("Workout Planner"),e=>'<button data-compare-plan="'+safe(e.id)+'">'+l("Add to draft")+'</button><label>'+l("Replace standalone exercise")+'<select data-comparison-replacement="'+safe(e.id)+'"><option value="">'+l("Select")+'</option>'+planner.snapshot().ex.map((entry,i)=>entry.i&&entry.i!==e.id?'<option value="'+i+'">'+local(find(entry.i)?.name)+'</option>':'').join('')+'</select></label><button data-compare-replace="'+safe(e.id)+'">'+l("Replace")+'</button>')+'</tbody></table></div>':'';
    }
    $('#compareQuery').oninput=paint;paint();
    root.onclick=event=>{const a=event.target.closest('[data-compare-add],[data-compare-remove],[data-compare-plan],[data-compare-replace]');if(!a)return;
      if(a.dataset.compareAdd){add(a.dataset.compareAdd);paint();}
      if(a.dataset.compareRemove){selected=selected.filter(id=>id!==a.dataset.compareRemove);paint();}
      if(a.dataset.comparePlan){if(planner.addFromComparison(a.dataset.comparePlan))location.hash='#planner';else alert(l("Planner limit reached."));}
      if(a.dataset.compareReplace){const i=root.querySelector('[data-comparison-replacement="'+a.dataset.compareReplace+'"]').value;if(i!==''){planner.replaceFromComparison(Number(i),a.dataset.compareReplace);paint();}}
    };
  }
  function add(id){if(find(id)&&!selected.includes(id)&&selected.length<3)selected.push(id);}
  function render(route,id){
    const root=$('#sciencePage');root.onclick=null;root.oninput=null;root.onchange=null;
    if(['weekly','workout','history'].includes(route)){training.render(route,id);return;}
    if(route==='compare'){compare(root);return;}
    if(!loaded){root.textContent=failed?l("Research catalogue could not be loaded."):l("Loading research…");return;}
    if(route==='evidence')evidence(root,id);else knowledge(root,id);
  }
  function searchLinks(q){if(!q.trim())return '';const found=papers.filter(p=>searchPaper(p,q)).slice(0,5),articles=content.knowledge.filter(k=>matches(JSON.stringify(k),q)).slice(0,5);return found.length||articles.length?'<h3>'+title('evidence')+' / '+title('knowledge')+'</h3>'+found.map(p=>'<p><a href="#evidence/'+p.id+'">'+safe(p.title)+'</a></p>').join('')+articles.map(k=>'<p><a href="#knowledge/'+k.id+'">'+local(k.title)+'</a></p>').join(''):'';}
  async function load(){try{[papers,content]=await Promise.all(['research','movement-science'].map(loadJSON));loaded=true;}catch(error){failed=true;console.error(error);}if(routes.includes(page)&&!['weekly','workout','history'].includes(page))render(page,location.hash.split('/')[1]);if(page==='library'&&query.value)results();if(page==='groups'&&anatomy)renderMuscle();}
  document.addEventListener('input',event=>{
    const input=event.target.closest('[data-moment-angle]');if(!input)return;
    const figure=input.closest('figure'),angle=Number(input.value)*Math.PI/180;
    const x=30+95*Math.cos(angle),y=110-95*Math.sin(angle);
    const limb=figure.querySelector('[data-moment-limb]');limb.setAttribute('x2',x);limb.setAttribute('y2',y);
    figure.querySelector('[data-moment-force]').setAttribute('d','M'+x+' '+y+'V135m-7-10 7 10 7-10');
    figure.querySelector('[data-moment-arm]').setAttribute('d','M30 110H'+x);
    figure.querySelector('[data-moment-distance]').setAttribute('x',Math.max(33,(30+x)/2));
    figure.querySelector('[data-moment-label]').setAttribute('x',x+10);
  });
  document.addEventListener('click',event=>{const button=event.target.closest('[data-science-exercise],[data-compare-add]');if(!button)return;if(button.dataset.scienceExercise){const e=find(button.dataset.scienceExercise);if(e)details(e);}else if(!button.closest('#sciencePage')){add(button.dataset.compareAdd);if(dialog.open)dialog.close();location.hash='#compare';}});
  return {routes,title,render,load,exerciseHTML,muscleHTML,searchLinks,l};
})();