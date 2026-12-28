// Detailed atlas uses Z-Anatomy's own material assignments, independently
// of the exercise overview. Array indices are local to this asset version.
const atlas = {items:[], chosen:null, area:'', side:'', tissue:'muscle', query:'', isolate:false};
const at = key => t('atlas')[key];
function atlasTabs() {
  return `<div class="atlas-tabs tools">
    <button data-summary aria-pressed="${!explore.detailed}">${at('overview')}</button>
    <button data-atlas="all" aria-pressed="${!!explore.detailed}">${at('detailed')}</button>
    <a class="regional-tab" href="#groups/functional">${functionalAtlas.label("Foot & ankle")}</a>
  </div>`;
}
function switchAtlas(detailed){
  explore.detailed=detailed;
  if(detailed && atlas.lastGroup!==explore.muscle) {
    atlas.lastGroup=explore.muscle;
    atlas.tissue=explore.tendons?'tendon':'muscle';
    atlas.query=atlas.area=atlas.side='';
    atlas.chosen=null;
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
function atlasList(){
  const query=atlas.query.trim().toLowerCase().split(/\s+/);
  const items=atlas.items.filter(item=>{
    if(atlas.area && item.area!==atlas.area || atlas.side && item.side!==atlas.side) return false;
    if(atlas.tissue!=='all' && item.tendon!==(atlas.tissue==='tendon')) return false;
    const search=[item.name,at(item.area),at(item.side),item.side,item.area,item.alias,item.tendon?'tendon tetiva':'muscle mišić'].join(' ').toLowerCase();
    return query.every(word=>search.includes(word));
  }).sort((a,b)=>a.name.localeCompare(b.name) || a.side.localeCompare(b.side));
  $('#atlasCount').textContent=items.length?at('results')+' · '+items.length:at('empty');
  $('#atlasList').innerHTML=items.map(item=>`<button data-index="${item.id}" aria-pressed="${item===atlas.chosen}" class="${item.tendon?'tissue-gold':'tissue-lime'}">
    <span>${safe(atlasName(item))}</span><small>${at(item.side)}</small></button>`).join('');
  return items;
}
function atlasSelect(item,fit=false){
  if(!item) return;
  atlas.chosen=item;
  $('#atlasTag').innerHTML=`<span class="${item.tendon?'gold':'primary'}">${at(item.side)} · ${item.tendon?t('layerTendons'):t('layerMuscles')}</span> ${safe(item.name)}`;
  const mate=atlas.items.find(other=>other.name===item.name && other.side===item.side && other.tendon!==item.tendon);
  const respiratory=/diaphragm|intercostal|abdominis|abdominal oblique|scalenus|sternocleidomastoid|pubococcygeus|iliococcygeus|coccygeus|psoas major/i.test(item.name);
  $('#atlasSelection').innerHTML=`<small>${at(item.area)} · ${at(item.side)}</small>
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
  all('#atlasList [data-index]').forEach(button=>button.setAttribute('aria-pressed',+button.dataset.index===item.id));
  atlasScene.select(item,fit);
}
function atlasReveal(item,fit){
  atlas.query=$('#atlasQuery').value='';
  if(atlas.area!==item.area) atlas.area=$('#atlasArea').value='';
  if(atlas.side!==item.side) atlas.side=$('#atlasSide').value='';
  if(atlas.tissue!=='all') atlas.tissue=item.tendon?'tendon':'muscle';
  atlasFilters();
  atlasList();
  atlasSelect(item,fit);
  const row=$('#atlasList [aria-pressed=true]');
  if(row) $('#atlasList').scrollTop=row.offsetTop;
}
function atlasFilters(){
  all('[data-tissue]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.tissue===atlas.tissue));
}
function atlasFilterChanged(){
  atlasFilters();
  const matches=atlasList();
  if(!matches.includes(atlas.chosen) && matches.length) {
    if(!atlas.isolate) atlasScene.full();
    atlasSelect(matches[0],atlas.isolate);
  }
  if(!matches.length){
    atlas.chosen=null;
    $('#atlasSelection').textContent=$('#atlasTag').textContent=at('empty');
    atlasScene.full();
  }
  $('#atlasList').scrollTop=0;
}
async function renderAtlas(root){
  root.onclick=null;
  root.innerHTML=`<div class="atlas detailed">
    ${atlasTabs()}
    <div class="tools atlas-actions">
      <button id="full">${at('full')}</button>
      <button id="focus">${at('focus')}</button>
      <button id="isolate" aria-pressed="${atlas.isolate}">${at('isolate')}</button>
    </div>
    <div id="atlasStage"><span role="status">${t('loading3d')}</span>
      <div id="atlasTag"></div>
      <div class="tools camera"><button data-turn="-1" aria-label="${at('left')}">↶</button><button data-turn="1" aria-label="${at('right')}">↷</button>
      <button id="atlasPan" aria-label="${at('pan')}" title="${at('pan')}" aria-pressed="false">✥</button><button id="atlasReset" aria-label="${at('resetView')}" title="${at('resetView')}">↺</button><button id="out" aria-label="${t('zoomOut')}">−</button><button id="in" aria-label="${t('zoomIn')}">+</button></div>
    </div>
    <div id="atlasSelection" aria-live="polite"></div>
    <small>${at('rotate')} ${at('xray')}</small>
    <small class="credit"><a href="assets/Z-ANATOMY.md">Z-Anatomy · Gauthier Kervyn · BodyParts3D © DBCLS · CC BY-SA 4.0 ↗</a></small>
    </div>
    <section class="info directory">
      <div class="tools"><button data-tissue="muscle">${t('layerMuscles')}</button><button data-tissue="tendon">${t('layerTendons')}</button><button data-tissue="all">${at('all')}</button></div>
      <input id="atlasQuery" type="search" placeholder="${at('search')}" aria-label="${at('search')}">
      <div class="areaPick"><select id="atlasArea" aria-label="${at('regions')}"><option value="">${at('regions')}</option>
      ${['head','neck','back','thorax','abdomen','pelvis','upper','hand','lower','foot'].map(key=>`<option value="${key}">${at(key)}</option>`).join('')}</select>
      <select id="atlasSide" aria-label="${at('showAll')}"><option value="">${at('showAll')}</option>
      ${['left','right','mid'].map(side=>`<option value="${side}">${at(side)}</option>`).join('')}</select></div>
      <small id="atlasCount" role="status"></small><div id="atlasList"></div>
      <small>${at('note')} ${t('educational')}</small>
    </section>`;
  $('[data-summary]').onclick=()=>switchAtlas(false);
  const stage=$('#atlasStage');
  setupAnatomyViewport(stage,atlasScene.zoom);
  try{
    if(!atlas.items.length){
      const items=await loadJSON('atlas');
      if(!stage.isConnected) return;
      atlas.items=items.map((item,index)=>{
        const group=atlasGroup(item);
        const profile=anatomy.muscles[group] || anatomy.tendons[group];
        return {...item,id:index+1,group,alias:profile?[profile.hr,profile.en,profile.latin].join(' '):''};
      });
    }
    $('#atlasQuery').value=atlas.query;
    $('#atlasArea').value=atlas.area;
    $('#atlasSide').value=atlas.side;
    $('#atlasQuery').oninput=e=>{atlas.query=e.target.value;atlasFilterChanged();};
    $('#atlasArea').onchange=e=>{atlas.area=e.target.value;atlasFilterChanged();};
    $('#atlasSide').onchange=e=>{atlas.side=e.target.value;atlasFilterChanged();};
    all('[data-tissue]').forEach(btn=>btn.onclick=()=>{
      atlas.tissue=btn.dataset.tissue;
      atlas.query=$('#atlasQuery').value='';
      atlasFilterChanged();
    });
    $('#atlasList').onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn) return;
      atlasSelect(atlas.items[+btn.dataset.index-1],true);
      if(innerWidth<=980) $('#atlasStage').scrollIntoView({block:'center'});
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
    atlasFilters();
    const matches=atlasList();
    const initialGroup={quadTendon:'quadriceps',distalBiceps:'biceps',distalTriceps:'triceps'}[explore.muscle] || explore.muscle;
    const first=matches.find(item=>item.group===initialGroup && /sternocostal/i.test(item.name))
      || matches.find(item=>item.group===initialGroup) || matches[0];
    atlasSelect(matches.includes(atlas.chosen)?atlas.chosen:first || atlas.chosen);
    const row=$('#atlasList [aria-pressed=true]');
    if(row) $('#atlasList').scrollTop=Math.max(0,row.offsetTop-70);
    await atlasScene.mount(stage);
    stage.querySelector('[role=status]').remove();
  }catch(error){
    if(!stage.isConnected) return;
    console.warn(error);
    stage.querySelector('[role=status]').textContent=at('unavailable');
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
      if(highlight) base=tissue==2?vec3(1.,.72,.10):vec3(.64,1.,.13);
      pixel=vec4(base*shade+edge*(highlight?.49:.12)+.14*pow(max(0.,N.z),18.),1.);
    }`;
  async function load(){
    const response=await fetch('assets/atlas.bin.gz');
    if(!response.ok) throw Error(response.status);
    let bytes=await response.arrayBuffer();
    if(new DataView(bytes).getUint16(0)===0x1f8b){
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      bytes=await new Response(stream).arrayBuffer();
    }
    const split=4+12*new DataView(bytes).getUint32(0,true);
    total=(bytes.byteLength-split)/4;
    const last=atlas.items.at(-1);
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
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bytes,4,split-4),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(bytes,split),gl.STATIC_DRAW);
    for(const [loc,size,type,at] of [[0,3,gl.SHORT,0],[1,3,gl.BYTE,6],[2,1,gl.UNSIGNED_BYTE,9],[3,1,gl.UNSIGNED_SHORT,10]]){
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,size,type,loc===1,12,at);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.DITHER);
  }
  function draw(pick=false){
    if(!program || !canvas.clientWidth) return;
    const ratio=Math.min(2,Math.max(1.5,devicePixelRatio));
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(w!==canvas.width || h!==canvas.height){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const u=name=>gl.getUniformLocation(program,name);
    gl.uniform3fv(u('pivot'),pivot);
    gl.uniform2f(u('zoom'),scale*h/w,scale);
    gl.uniform2fv(u('shift'),shift);
    gl.uniform4f(u('spin'),Math.cos(angle),Math.sin(angle),Math.cos(tilt),Math.sin(tilt));
    gl.uniform1i(u('tendonMode'),atlas.tissue==='tendon');
    gl.uniform1i(u('picking'),pick);
    gl.uniform1i(u('highlight'),false);
    if(!atlas.isolate || !atlas.chosen) gl.drawElements(gl.TRIANGLES,total,gl.UNSIGNED_INT,0);
    const item=atlas.chosen;
    if(item){
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(u('highlight'),true);
      gl.drawElements(gl.TRIANGLES,item.count,gl.UNSIGNED_INT,4*item.start);
    }
  }
  function refresh(){
    cancelAnimationFrame(pending);
    pending=requestAnimationFrame(()=>draw());
  }
  function full(){
    angle=tilt=0;
    pivot=[0,.86,0];
    scale=1.1;shift=[0,0];
    refresh();
  }
  function select(item,fit){
    if(fit && item){
      const [x,y,z,extent]=item.center;
      pivot=[x,y,z];shift=[0,0];
      angle=z<-.035?Math.PI:0;
      tilt=0;
      const aspect=canvas.clientWidth/canvas.clientHeight || .75;
      scale=Math.min(110,(atlas.isolate?1.48:1.04)*Math.min(1,aspect)/extent);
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
    if(item) atlasReveal(item,false);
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
  canvas.onwebglcontextlost=e=>{e.preventDefault();program=loading=null;};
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
  return {mount,select,zoom,turn,full,panMode};
})();
