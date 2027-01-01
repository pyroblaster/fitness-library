// Detailed atlas uses Z-Anatomy's own material assignments, independently
// of the exercise overview. Array indices are local to this asset version.
const atlas = {items:[], chosen:null, both:false, area:'', side:'', tissue:'muscle', query:'', isolate:false};
const atlasLayers={
  bone:{key:'bone',label:'Bone',code:3,visible:false,opacity:85},
  ligament:{key:'ligament',label:'Ligament',code:4,visible:false,opacity:90}
};
const at = key => t('atlas')[key];
function atlasTabs(view = explore.detailed ? 'atlas' : 'muscles') {
  const tabs = [
    ['muscles', functionalAtlas.label('Muscle group overview'), 'data-summary'],
    ['atlas', functionalAtlas.label('Detailed atlas'), view === 'functional' ? 'id="fa-back"' : 'data-atlas="all"'],
    ['functional', functionalAtlas.label('Functional atlas'), '']
  ];
  return `<nav class="atlas-tabs" aria-label="${t('navigationUi').anatomy}">${tabs.map(([key,title,attr]) =>
    `<a href="#groups/${key === 'functional' ? 'functional/regions' : key}" ${attr}
      ${view === key ? 'aria-current="page"' : ''}>${title}</a>`).join('')}</nav>`;
}
function switchAtlas(detailed){
  explore.detailed=detailed;
  // In-place switches from structure actions can also open the exercise summary.
  if(!detailed&&!data.length)catalogueReady().then(ready=>{
    if(ready&&page==='groups'&&$('#groups #profile'))renderMuscle();
  });
  if(detailed && atlas.lastGroup!==explore.muscle) {
    atlas.lastGroup=explore.muscle;
    atlas.tissue=explore.tendons?'tendon':'muscle';
    atlas.query=atlas.area=atlas.side='';
    atlas.chosen=null;
    atlas.both=false;
    atlas.isolate=false;
    atlasScene.full();
  }
  renderAnatomy();
  $(detailed?'[data-atlas]':'[data-summary]').focus({preventScroll:true});
}
function atlasName(item){
  return item.tendon && !item.standalone ? item.name+' · '+at('tendon') : item.name;
}
function atlasGroup(item){
  const rules={chest:/pectoralis major/i, shoulders:/deltoid/i,biceps:/biceps brachii/i,
    triceps:/triceps brachii/i,forearms:/flexor carpi|palmaris longus/i,
    core:/abdominis|abdominal oblique/i,hipFlexors:/iliacus|psoas major/i,
    quadriceps:/vastus|rectus femoris/i,upperBack:/trapezius/i,back:/latissimus dorsi/i,
    glutes:/gluteus (maximus|medius|minimus)/i,hamstrings:/biceps femoris|semitendinosus|semimembranosus/i,
    calves:/soleus|gastrocnemius/i,achilles:/calcaneal tendon/i,
    adductors:/adductor (longus|brevis|magnus|minimus)|gracilis|pectineus/i,
    tibialis:/tibialis anterior/i,serratus:/serratus anterior/i,wristExtensors:/extensor carpi/i};
  return Object.keys(rules).find(key=>rules[key].test(item.name));
}
function atlasTissue(item){
  return item.layer || (item.tendon?'tendon':'muscle');
}
function atlasTypeLabel(item){
  return item.layer?at(item.layer+'Type'):item.tendon?t('layerTendons'):t('layerMuscles');
}
// The renderer assigns overlay codes in load order. Counterparts use manifest IDs.
const atlasKey=item=>item.layer?item[item.layer]:item.id;
function atlasIndex(directory){
  if(directory?.version!==1||!Array.isArray(directory.entries))return;
  const byId=new Map(atlas.items.map(item=>[atlasKey(item),item]));
  const entries=new Map(directory.entries.map(p=>[p?.id,p]));
  if(entries.size!==directory.entries.length)return;
  const matches=(part,entry)=>atlasTissue(part)===entry.type &&
    (part.layer?part.source===entry.source:part.name===entry.name&&part.area===entry.region) &&
    part.side===(entry.atlasSide||(entry.side==='midline'?'mid':entry.side));
  for(const item of atlas.items){
    const row=entries.get(atlasKey(item));
    if(!row||!matches(item,row))continue;
    item.central=row.status==='midline'&&item.side==='mid';
    if(row.status!=='paired')continue;
    const peer=entries.get(row.counterpartId),other=byId.get(row.counterpartId);
    if(!other||other===item||peer?.status!=='paired'||peer.counterpartId!==row.id)continue;
    if(peer.type!==row.type||peer.region!==row.region||peer.slot!==row.slot)continue;
    if(!['left','right'].includes(row.side)||peer.side!==(row.side==='left'?'right':'left'))continue;
    if(!matches(other,peer))continue;
    item.opposite=other.id;
    item.pairSide=row.side;
  }
}
function atlasOther(item){
  return item?.opposite?atlas.items[item.opposite-1]:null;
}
function atlasSelected(){
  const item=atlas.chosen,peer=atlas.both&&atlasOther(item);
  return peer?[item,peer]:item?[item]:[];
}
function atlasSideButtons(){
  const item=atlas.chosen,other=atlasOther(item);
  const control=$('#atlasPair');
  control.hidden=!other;
  for(const btn of control.querySelectorAll('button')){
    if(!other){
      btn.setAttribute('aria-pressed','false');
      btn.onclick=null;
      continue;
    }
    const key=btn.dataset.pickSide;
    btn.setAttribute('aria-pressed',String(key===(atlas.both?'both':item.pairSide)));
    btn.onclick=()=>{
      const next=key==='both'||key===item.pairSide?item:other;
      atlas.both=key==='both';
      if(atlas.side&&atlas.side!==key){
        atlas.side=atlas.both?'':key;
        $('#atlasSide').value=atlas.side;
      }
      atlasSelect(next,true);
      atlasList();
      const row=$('#atlasList [aria-pressed=true]');
      if(row)$('#atlasList').scrollTop=Math.max(0,row.offsetTop-70);
    };
  }
}
function atlasList(){
  const query=atlas.query.trim().toLowerCase().split(/\s+/);
  const items=atlas.items.filter(item=>{
    if(atlas.area && item.area!==atlas.area || atlas.side && (item.pairSide||item.side)!==atlas.side) return false;
    if(atlas.tissue!=='all' && atlasTissue(item)!==atlas.tissue) return false;
    const search=[item.name,item.regionalId,at(item.area),at(item.pairSide||item.side),item.pairSide||item.side,item.area,item.alias,item.ligament?'ligament ligamenti sveza':item.bone?'bone kosti kost':item.tendon?'tendon tetiva':'muscle mišić'].join(' ').toLowerCase();
    return query.every(word=>search.includes(word));
  }).sort((a,b)=>a.name.localeCompare(b.name) || a.side.localeCompare(b.side));
  const selection=atlasSelected();
  const outside=atlas.chosen&&!selection.some(p=>items.includes(p));
  if(atlas.both&&!outside){
    for(const part of selection)if(!items.includes(part))items.push(part);
  }
  $('#atlasCount').textContent=items.length?at('results')+' · '+items.length:at('empty');
  if(outside)$('#atlasCount').textContent+=' · '+at('outsideFilter');
  $('#atlasList').innerHTML=items.map(item=>`<button data-index="${item.id}" data-source-id="${item.bone||item.ligament||item.id}" aria-pressed="${selection.includes(item)}" class="${item.layer?'tissue-'+item.layer:item.tendon?'tissue-gold':'tissue-lime'}">
    <span>${safe(atlasName(item))}</span><small>${atlasTypeLabel(item)} · ${at(item.pairSide||item.side)}</small></button>`).join('');
  return items;
}
function atlasSelect(item,fit=false){
  if(!item) return;
  if(item.layer&&!atlasLayers[item.layer].visible)atlasLayerVisible(atlasLayers[item.layer],true);
  if(!atlas.chosen||!atlasOther(item))atlas.both=false;
  atlas.chosen=item;
  atlasSideButtons();
  const laterality=atlas.both?at('bothSides'):at(item.pairSide||item.side);
  const single=atlasOther(item)?'':' · '+at(item.central?'soloStructure':'noPeer');
  $('#atlasTag').innerHTML=`<span class="${item.tendon?'gold':'primary'}">${laterality} · ${atlasTypeLabel(item)}</span> ${safe(item.name)}`;
  const mate=!item.layer && atlas.items.find(other=>!other.layer && other.name===item.name && other.side===item.side && other.tendon!==item.tendon);
  const respiratory=/diaphragm|intercostal|abdominis|abdominal oblique|scalenus|sternocleidomastoid|pubococcygeus|iliococcygeus|coccygeus|psoas major/i.test(item.name);
  $('#atlasSelection').innerHTML=`<small>${at(item.area)} · ${laterality} · ${atlasTypeLabel(item)}${single}</small>
    <h2 class="${item.tendon?'gold':'primary'}">${safe(atlasName(item))}</h2>
    ${mate?`<button id="mate">${at(mate.tendon?'tendon':'muscle')} ${icon('arrow')}</button>`:''}
    ${item.group?`<button id="toGroup">${at('group')} ${icon('arrow')}</button>`:''}
    ${respiratory?`<a class="source" href="#breathing">${t('respirationTitle')} ${icon('arrow')}</a>`:''}`;
  functionalAtlas.linkFromDirectory(item);
  if(mate) $('#mate').onclick=()=>atlasReveal(mate,true);
  if(item.group) $('#toGroup').onclick=()=>{
    explore.tendons=!!anatomy.tendons[item.group];
    explore.exercise=null;
    explore.muscle=item.group;
    explore.zoom=1;
    explore.view='both';
    body3D.focus();
    switchAtlas(false);
  };
  const selection=atlasSelected();
  all('#atlasList [data-index]').forEach(button=>{
    button.setAttribute('aria-pressed',selection.includes(atlas.items[+button.dataset.index-1]));
  });
  atlasScene.select(item,fit);
}
function atlasReveal(item,fit){
  atlas.query=$('#atlasQuery').value='';
  if(atlas.area!==item.area) atlas.area=$('#atlasArea').value='';
  if(atlas.side!==(item.pairSide||item.side)) atlas.side=$('#atlasSide').value='';
  if(atlas.tissue!=='all') atlas.tissue=atlasTissue(item);
  atlasFilters();
  atlasSelect(item,fit);
  atlasList();
  const row=$('#atlasList [aria-pressed=true]');
  if(row) $('#atlasList').scrollTop=row.offsetTop;
}
function atlasFilters(){
  all('[data-tissue]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.tissue===atlas.tissue));
}
function atlasFilterChanged(){
  atlasFilters();
  const matches=atlasList();
  // Filtering changes the directory, never silently substitutes an unrelated mesh.
  if(!atlas.chosen&&matches.length)atlasSelect(matches[0],atlas.isolate);
  $('#atlasList').scrollTop=0;
}
// Source IDs stay separate from the atlas's dense 16-bit picking codes.
async function atlasDirectory(layer){
  if(layer.manifest)return;
  layer.directory??=loadJSON('atlas-'+layer.key+'s').then(manifest=>{
    if(manifest.parts.length!==manifest.objects || atlas.items.length+manifest.objects>65535)
      throw Error('Atlas directory size');
    const areas={'upper-limb':'upper','lower-limb':'lower'};
    layer.entries=manifest.parts.map((p,i)=>{
      if(!p.id.startsWith(layer.key+'.') || (layer.key==='ligament'&&p.type!=='ligament'))
        throw Error('Atlas tissue mismatch');
      return {...p,id:atlas.items.length+i+1,[layer.key]:p.id,layer:layer.key,
        name:p.source.replace(/\.[lr]$/,''),area:areas[p.region]||p.region,
        side:p.side==='midline'?'mid':p.side,alias:p.id};
    });
    atlas.items.push(...layer.entries);
    layer.manifest=manifest;
  }).catch(error=>{console.warn(error);layer.directory=null;});
  await layer.directory;
}

function atlasLayerControls(layer){
  const k=layer.key,id='atlas'+layer.label;
  return `<div class="atlas-layer" data-layer-name="${k}">
    <label><input id="${id}s" type="checkbox" disabled> ${at('show'+layer.label+'s')}</label>
    <label>${at(k+'Opacity')} <input id="${id}Opacity" type="range" min="0" max="100" disabled value="${layer.opacity}">
    <output for="${id}Opacity">${layer.opacity}%</output></label>
  </div><small id="${id}Status" role="status"></small>`;
}

function atlasLayerVisible(layer,enabled){
  layer.visible=enabled;
  if(enabled&&!layer.opacity)layer.opacity=layer.key==='bone'?85:90;
  const id='#atlas'+layer.label;
  $(id+'s').checked=enabled;
  $(id+'Opacity').value=layer.opacity;
  $(id+'Opacity').nextElementSibling.value=layer.opacity+'%';
  if(!enabled&&atlas.chosen?.layer===layer.key){
    atlas.chosen=null;
    atlas.both=false;
    atlas.isolate=false;
    $('#isolate').setAttribute('aria-pressed',false);
    $('#atlasPair').hidden=true;
    $('#atlasSelection').textContent=$('#atlasTag').textContent='';
    atlasList();
  }
  const status=$(id+'Status');
  status.textContent=enabled?at(layer.key+'Names')+(layer.key==='ligament'?' '+at('ligamentGap'):''):'';
  atlasScene.refresh();
  if(enabled&&atlasScene.available())atlasScene.loadLayer(layer).catch(error=>{
    if(!status.isConnected)return;
    console.warn(error);
    atlasLayerVisible(layer,false);
    status.textContent=at(layer.key+'Error');
  });
}

async function renderAtlas(root){
  root.onclick=functionalAtlas.rememberDirectory;
  root.innerHTML=`${atlasTabs()}<div class="atlas detailed">
    <div class="tools atlas-actions">
      <button id="full">${at('full')}</button>
      <button id="focus">${at('focus')}</button>
      <button id="isolate" aria-pressed="${atlas.isolate}">${at('isolate')}</button>
    </div>
    <div class="tools atlas-pair" id="atlasPair" role="group" aria-label="${at('selectionSide')}" hidden>
      ${['left','right','both'].map(key=>`<button data-pick-side="${key}" aria-pressed="false">${at(key==='both'?'bothSides':key)}</button>`).join('')}
    </div>
    ${Object.values(atlasLayers).map(atlasLayerControls).join('')}
    <div id="atlasStage"><span role="status">${t('loading3d')}</span>
      <div id="atlasTag"></div>
      <div class="tools camera"><button data-turn="-1" aria-label="${at('left')}">↶</button><button data-turn="1" aria-label="${at('right')}">↷</button>
      <button id="atlasPan" aria-label="${at('pan')}" title="${at('pan')}" aria-pressed="false">✥</button><button id="atlasReset" aria-label="${at('resetView')}" title="${at('resetView')}">↺</button><button id="out" aria-label="${t('zoomOut')}">−</button><button id="in" aria-label="${t('zoomIn')}">+</button></div>
    </div>
    <div id="atlasSelection" aria-live="polite"></div>
    <nav id="atlasJoints" aria-label="${functionalAtlas.label('Joint regions')}"></nav>
    <small>${at('rotate')} ${at('xray')}</small>
    <small class="credit"><a href="assets/Z-ANATOMY.md">Z-Anatomy · Gauthier Kervyn · BodyParts3D © DBCLS · CC BY-SA 4.0 ↗</a></small>
    </div>
    <section class="info directory">
      <div class="tools"><button data-tissue="muscle">${t('layerMuscles')}</button><button data-tissue="tendon">${t('layerTendons')}</button><button data-tissue="bone" disabled>${at('bones')}</button><button data-tissue="ligament" disabled>${at('ligaments')}</button><button data-tissue="all">${at('all')}</button></div>
      <input id="atlasQuery" type="search" placeholder="${at('search')}" aria-label="${at('search')}">
      <div class="areaPick"><select id="atlasArea" aria-label="${at('regions')}"><option value="">${at('regions')}</option>
      ${['head','neck','back','thorax','spine','abdomen','pelvis','upper','hand','lower','foot'].map(key=>`<option value="${key}">${at(key)}</option>`).join('')}</select>
      <select id="atlasSide" aria-label="${at('showAll')}"><option value="">${at('showAll')}</option>
      ${['left','right','mid'].map(side=>`<option value="${side}">${at(side)}</option>`).join('')}</select></div>
      <small id="atlasCount" role="status"></small><div id="atlasList"></div>
      <small>${at('note')} ${t('educational')}</small>
    </section>`;

  const stage=$('#atlasStage');
  setupAnatomyViewport(stage,atlasScene.zoom);
  try{
    if(!atlas.items.length){
      const items=await loadJSON('atlas');
      if(!stage.isConnected) return;
      atlas.softCount=items.length;
      atlas.items=items.map((item,index)=>{
        const group=atlasGroup(item);
        const profile=anatomy.muscles[group] || anatomy.tendons[group];
        return {...item,id:index+1,group,alias:profile?[profile.hr,profile.en,profile.latin].join(' '):''};
      });
    }
    const layers=Object.values(atlasLayers);
    const [directory]=await Promise.all([
      atlas.pairs??=loadJSON('atlas-pairs').catch(()=>{atlas.pairs=null;return null;}),
      ...layers.map(atlasDirectory)
    ]);
    if(!stage.isConnected)return;
    if(directory)atlasIndex(directory);
    for(const layer of layers){
      const id='#atlas'+layer.label,visibility=$(id+'s'),opacity=$(id+'Opacity');
      $('[data-tissue='+layer.key+']').disabled=!layer.manifest;
      visibility.checked=layer.visible;
      visibility.onchange=()=>atlasLayerVisible(layer,visibility.checked);
      opacity.oninput=()=>{
        layer.opacity=Number(opacity.value);
        atlasLayerVisible(layer,layer.opacity>0);
      };
    }
    $('#atlasQuery').value=atlas.query;
    $('#atlasArea').value=atlas.area;
    $('#atlasSide').value=atlas.side;
    $('#atlasQuery').oninput=e=>{atlas.query=e.target.value;atlasFilterChanged();};
    $('#atlasArea').onchange=e=>{atlas.area=e.target.value;atlasFilterChanged();};
    $('#atlasSide').onchange=e=>{
      atlas.side=e.target.value;
      const peer=atlasOther(atlas.chosen);
      if(!atlas.both&&peer?.pairSide===atlas.side)atlasSelect(peer,true);
      atlasFilterChanged();
    };
    all('[data-tissue]').forEach(btn=>btn.onclick=()=>{
      atlas.tissue=btn.dataset.tissue;
      if(atlasLayers[atlas.tissue])atlasLayerVisible(atlasLayers[atlas.tissue],true);
      atlas.query=$('#atlasQuery').value='';
      atlasFilterChanged();
    });
    $('#atlasList').onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn) return;
      atlas.both=false;
      atlasSelect(atlas.items[+btn.dataset.index-1],true);
      // A keyboard or assistive click keeps the focused directory row in view.
      if(e.detail>0&&innerWidth<=980) $('#atlasStage').scrollIntoView({block:'center'});
    };
    $('#full').onclick=()=>{atlas.isolate=false;$('#isolate').setAttribute('aria-pressed',false);atlasScene.full();};
    $('#focus').onclick=()=>atlasScene.select(atlas.chosen,true);
    $('#isolate').onclick=()=>{
      atlas.isolate=!atlas.isolate;
      $('#isolate').setAttribute('aria-pressed',atlas.isolate);
      atlasScene.select(atlas.chosen,true);
    };
    $('#atlasPan').onclick=()=>{const enabled=$('#atlasPan').getAttribute('aria-pressed')!=='true';atlasScene.panMode(enabled);$('#atlasPan').setAttribute('aria-pressed',enabled);};
    $('#atlasReset').onclick=()=>atlasScene.full();
    $('#out').onclick=()=>atlasScene.zoom(.75);
    $('#in').onclick=()=>atlasScene.zoom(1.35);
    all('[data-turn]').forEach(btn=>btn.onclick=()=>atlasScene.turn(+btn.dataset.turn*.35));
    if(atlas.pendingLeftPart!=null){
      const target=atlas.items.find(item=>atlasKey(item)===atlas.pendingLeftPart&&item.pairSide==='left');
      delete atlas.pendingLeftPart;
      if(target){
        atlas.both=false;
        atlas.query=atlas.area=atlas.side='';
        atlas.tissue='all';
        atlas.chosen=target;
      }
    }
    atlasFilters();
    const matches=atlasList();
    const initialGroup={quadTendon:'quadriceps',distalBiceps:'biceps',distalTriceps:'triceps'}[explore.muscle] || explore.muscle;
    const first=matches.find(item=>item.group===initialGroup && /sternocostal/i.test(item.name))
      || matches.find(item=>item.group===initialGroup) || matches[0];
    atlasSelect(atlas.chosen||first);
    const row=$('#atlasList [aria-pressed=true]');
    if(row) $('#atlasList').scrollTop=Math.max(0,row.offsetTop-70);
    await atlasScene.mount(stage);
    if(!stage.isConnected)return;
    stage.querySelector('[role=status]').remove();
    for(const layer of layers){
      const id='#atlas'+layer.label;
      if(layer.manifest){
        $(id+'s').disabled=$(id+'Opacity').disabled=false;
        atlasLayerVisible(layer,layer.visible);
      }else $(id+'Status').textContent=at(layer.key+'Error');
    }
  }catch(error){
    if(!stage.isConnected) return;
    console.warn(error);
    stage.querySelector('[role=status]').textContent=at('unavailable');
    root.querySelectorAll('.atlas-actions button,#atlasStage button').forEach(button=>button.disabled=true);
    $('#atlasLigamentStatus').textContent=at('ligamentNames');
  }
}

// Interleaved quantized coordinates, normal, tissue and 16-bit structure ID.
// A second depth pass reveals the selected part even behind larger muscles.
const atlasScene=(()=>{
  const canvas=document.createElement('canvas');
  canvas.tabIndex=0;
  let gl,program,loading,total,pending,drag;
  let angle=0,tilt=0,scale=1.1,pivot=[0,.86,0],shift=[0,0],panning=false;
  const vertex=`#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in float kind;
    layout(location=3) in float code;
    uniform vec3 pivot;
    uniform vec2 zoom;
    uniform vec2 shift;
    uniform vec4 spin;
    flat out int tissue;
    flat out int id;
    out vec3 n;
    void main(){
      float c=spin.x,s=spin.y,a=spin.z,b=spin.w;
      mat3 rot=mat3(1.,0.,0.,0.,a,b,0.,-b,a)*mat3(c,0.,-s,0.,1.,0.,s,0.,c);
      vec3 p=rot*(position*.0001-pivot);
      gl_Position=vec4(p.xy*zoom+shift,-p.z*.45,1.);
      n=rot*normal;
      id=int(code);
      tissue=int(kind);
    }`;
  const fragment=`#version 300 es
    precision highp float;
    flat in int id;
    flat in int tissue;
    in vec3 n;
    uniform bool highlight, picking, tendonMode;
    uniform float layerOpacity;
    out vec4 pixel;
    void main(){
      if(picking){pixel=vec4(float(id%256),float(id/256),0.,255.)/255.;return;}
      vec3 N=normalize(n);
      if(N.z<0.) N=-N;
      float shade=.39+.66*max(0.,dot(N,normalize(vec3(-.5,.75,.9))));
      float edge=pow(clamp(1.-N.z,0.,1.),2.);
      float stripe=fract(float(id)*.618);
      vec3 base=vec3(.58,.61,.64);
      if(tissue==1) base=tendonMode ? vec3(.26,.32,.38) : mix(vec3(.48,.16,.15),vec3(.86,.37,.31),stripe);
      if(tissue==2) base=tendonMode ? vec3(.96,.72,.44) : vec3(.86,.84,.77);
      if(tissue==4) base=vec3(.69,.49,.98);
      if(tissue==3) base=vec3(.95,.88,.72);
      if(highlight) base=tissue==4?vec3(1.,.47,.84):tissue==3?vec3(.22,.82,1.):tissue==2?vec3(1.,.72,.10):vec3(.64,1.,.13);
      pixel=vec4(base*shade+edge*(highlight?.49:.12)+.14*pow(max(0.,N.z),18.),tissue>=3?layerOpacity:1.);
    }`;
  const layers=Object.values(atlasLayers);
  async function load(){
    const bytes=await movement.meshBytes(await fetch('assets/atlas.bin.gz'));
    const split=4+12*new DataView(bytes).getUint32(0,true);
    total=(bytes.byteLength-split)/4;
    const last=atlas.items[atlas.softCount-1];
    if(last.start+last.count!==total) throw Error('Atlas version mismatch');
    program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    bindMesh(new Uint8Array(bytes,4,split-4),new Uint8Array(bytes,split));
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.DITHER);
  }
  function bindMesh(vertices,indices){
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    for(const [loc,size,type,at] of [[0,3,gl.SHORT,0],[1,3,gl.BYTE,6],[2,1,gl.UNSIGNED_BYTE,9],[3,1,gl.UNSIGNED_SHORT,10]]){
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,size,type,loc===1,12,at);
    }
  }

  async function uploadLayer(layer){
    const m=layer.manifest;
    const bytes=await movement.meshBytes(await fetch(m.asset));
    if(bytes.byteLength!==m.bytes||new DataView(bytes).getUint32(0,true)!==m.vertices)
      throw Error('Atlas layer size');
    if(globalThis.crypto?.subtle){
      const hash=await crypto.subtle.digest('SHA-256',bytes);
      if(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')!==m.sha256)
        throw Error('Atlas layer version');
    }
    const xyz=new Int16Array(bytes,4,m.vertices*3);
    const indices=new Uint32Array(bytes.slice(4+xyz.byteLength));
    const vertices=new Uint8Array(m.vertices*12),view=new DataView(vertices.buffer);
    const normals=new Float32Array(xyz.length);
    // Area-weighted vertex normals for the same lighting and picking layout as atlas.bin.
    for(let i=0;i<indices.length;i+=3){
      const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
      const x=xyz[b]-xyz[a],y=xyz[b+1]-xyz[a+1],z=xyz[b+2]-xyz[a+2];
      const u=xyz[c]-xyz[a],v=xyz[c+1]-xyz[a+1],w=xyz[c+2]-xyz[a+2];
      for(let j=i;j<i+3;j++){
        const k=3*indices[j];
        normals[k]+=y*w-z*v;
        normals[k+1]+=z*u-x*w;
        normals[k+2]+=x*v-y*u;
      }
    }
    for(const part of layer.entries){
      const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
      for(let i=part.first;i<part.first+part.size;i++){
        const len=Math.hypot(normals[i*3],normals[i*3+1],normals[i*3+2])||1;
        for(let axis=0;axis<3;axis++){
          const k=i*3+axis,x=xyz[k];
          min[axis]=Math.min(min[axis],x);
          max[axis]=Math.max(max[axis],x);
          view.setInt16(12*i+2*axis,x,true);
          view.setInt8(12*i+6+axis,Math.round(127*normals[k]/len));
        }
        vertices[12*i+9]=layer.code;
        view.setUint16(12*i+10,part.id,true);
      }
      const spans=max.map((x,k)=>x-min[k]);
      part.center=[...min.map((x,k)=>(x+max[k])/20000),Math.max(...spans)/10000];
    }
    if(!program||gl.isContextLost())return;
    layer.vao=gl.createVertexArray();
    gl.bindVertexArray(layer.vao);
    bindMesh(vertices,indices);
    gl.bindVertexArray(null);
    if(atlas.chosen?.layer===layer.key&&pendingFit===atlas.chosen)select(atlas.chosen,true);
    refresh();
  }
  let pendingFit;
  function loadLayer(layer){
    return layer.loading??=uploadLayer(layer).catch(error=>{layer.loading=null;throw error;});
  }
  const u=name=>gl.getUniformLocation(program,name);
  function drawOverlay(layer,pick){
    gl.bindVertexArray(layer.vao);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(u('layerOpacity'),layer.opacity/100);
    const translucent=!pick&&layer.opacity<100;
    if(translucent){
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      // Only blend the nearest surface of each layer.
      gl.colorMask(false,false,false,false);
      gl.drawElements(gl.TRIANGLES,layer.manifest.triangles*3,gl.UNSIGNED_INT,0);
      gl.colorMask(true,true,true,true);
      gl.depthFunc(gl.EQUAL);
    }
    gl.drawElements(gl.TRIANGLES,layer.manifest.triangles*3,gl.UNSIGNED_INT,0);
    gl.depthFunc(gl.LESS);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
  function draw(pick=false){
    if(!program || !canvas.clientWidth) return;
    const ratio=Math.min(2,Math.max(1.5,devicePixelRatio));
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(w!==canvas.width || h!==canvas.height){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform3fv(u('pivot'),pivot);
    gl.uniform2f(u('zoom'),scale*h/w,scale);
    gl.uniform2fv(u('shift'),shift);
    gl.uniform4f(u('spin'),Math.cos(angle),Math.sin(angle),Math.cos(tilt),Math.sin(tilt));
    gl.uniform1i(u('tendonMode'),atlas.tissue==='tendon');
    gl.uniform1i(u('picking'),pick);
    gl.uniform1i(u('highlight'),false);
    if(!atlas.isolate || !atlas.chosen) gl.drawElements(gl.TRIANGLES,total,gl.UNSIGNED_INT,0);
    const item=atlas.chosen;
    if(!atlas.isolate||!item){
      for(const layer of layers){
        if(layer.vao&&layer.visible)drawOverlay(layer,pick);
      }
    }
    // Draw and pick the selection last, including soft tissue under both overlays.
    const selected=item?.layer&&atlasLayers[item.layer];
    if(item&&(!selected||selected.visible&&selected.vao)){
      if(selected){
        gl.bindVertexArray(selected.vao);
        gl.uniform1f(u('layerOpacity'),selected.opacity/100);
        if(!pick&&selected.opacity<100){
          gl.enable(gl.BLEND);
          gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        }
      }
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(u('highlight'),true);
      for(const part of atlasSelected()){
        gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_INT,4*part.start);
      }
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }
  function refresh(){
    cancelAnimationFrame(pending);
    pending=requestAnimationFrame(()=>draw());
  }
  function full(){
    pendingFit=null;
    angle=tilt=0;
    pivot=[0,.86,0];
    scale=1.1;shift=[0,0];
    refresh();
  }
  function select(item,fit){
    pendingFit=fit&&item&&!item.center?item:null;
    if(fit && item?.center){
      const peer=atlas.both&&atlasOther(item);
      const [x,y,z,extent]=item.center;
      pivot=[x,y,z];shift=[0,0];
      angle=z<-.035?Math.PI:0;
      tilt=0;
      const aspect=canvas.clientWidth/canvas.clientHeight || .75;
      const margin=atlas.isolate?1.48:1.04;
      scale=Math.min(110,margin*Math.min(1,aspect)/extent);
      if(peer?.center){
        const [u,v,w,size]=peer.center;
        pivot=[(x+u)/2,(y+v)/2,(z+w)/2];
        const radius=Math.max(extent,size);
        scale=Math.min(110,margin*Math.min(aspect/(Math.abs(x-u)+radius),1/(Math.abs(y-v)+radius)));
      }
    }
    refresh();
  }
  function zoom(factor){scale=Math.max(.65,Math.min(160,scale*factor));refresh();}
  function turn(delta){angle+=delta;refresh();}
  function panMode(enabled){panning=enabled;canvas.classList.toggle('atlas-panning',enabled);}
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,angle,tilt,shift:[...shift],pan:panning||e.shiftKey};
  };
  canvas.onpointermove=e=>{
    if(!drag) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && Math.hypot(dx,dy)<4) return;
    drag.moved=true;
    if(drag.pan){shift=[drag.shift[0]+2*dx/canvas.clientWidth,drag.shift[1]-2*dy/canvas.clientHeight].map(v=>Math.max(-2,Math.min(2,v)));}
    else{angle=drag.angle+dx*.012;tilt=Math.max(-1.55,Math.min(1.55,drag.tilt+dy*.01));}
    refresh();
  };
  canvas.onpointercancel=()=>drag=null;
  canvas.onpointerup=e=>{
    const hit=drag && !drag.moved;
    drag=null;
    if(!hit || !program) return;
    const rect=canvas.getBoundingClientRect(),pixel=new Uint8Array(4);
    draw(true);
    gl.readPixels(Math.floor((e.clientX-rect.left)*canvas.width/rect.width),
      canvas.height-1-Math.floor((e.clientY-rect.top)*canvas.height/rect.height),
      1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    const item=atlas.items[pixel[0]+256*pixel[1]-1];
    if(item){atlas.both=false;atlasReveal(item,false);}
    refresh();
  };
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'].includes(e.key)) return;
    e.preventDefault();
    if(e.key==='Home') full();
    if(e.key==='+' || e.key==='-') zoom(e.key==='+'?1.3:.77);
    if((panning||e.shiftKey)&&e.key.startsWith('Arrow')){
      const axis=['ArrowLeft','ArrowRight'].includes(e.key)?0:1;
      shift[axis]=Math.max(-2,Math.min(2,shift[axis]+(['ArrowLeft','ArrowDown'].includes(e.key)?-.12:.12)));
    }else{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight')turn(e.key==='ArrowLeft'?-.18:.18);
      if(e.key==='ArrowUp'||e.key==='ArrowDown')tilt=Math.max(-1.55,Math.min(1.55,tilt+(e.key==='ArrowUp'?-.15:.15)));
    }
    refresh();
  };
  new ResizeObserver(refresh).observe(canvas);
  canvas.onwebglcontextlost=e=>{e.preventDefault();program=loading=null;for(const layer of layers)layer.loading=layer.vao=null;};
  canvas.onwebglcontextrestored=()=>{if(explore.detailed)renderAnatomy();};
  async function mount(host){
    canvas.setAttribute('aria-label',at('rotate'));
    host.prepend(canvas);panMode(false);
    gl=canvas.getContext('webgl2',{antialias:false});
    if(!gl) throw Error('WebGL 2');
    loading??=load().catch(error=>{program=loading=null;throw error;});
    await loading;
    refresh();
  }
  return {mount,select,zoom,turn,full,panMode,refresh,loadLayer,available:()=>!!program};
})();
