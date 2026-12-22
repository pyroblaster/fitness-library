// Respiratory cutaway of the licensed project atlas with illustrative deformation.
// The deformation is illustrative rather than a physiological simulation.
const breathingAnatomy = (() => {
  const canvas = document.createElement('canvas');
  canvas.id = 'respiratoryCanvas';
  canvas.setAttribute('role','img');
  let gl, program, model, particleArray, particleBuffer, parts, paths, ready, host, fallback;
  let angle = 18, zoom=1, mode = 'overview', state = {volume:0, progress:0, direction:1, emphasis:'relaxed'};
  const layouts = {
    overview: [
      ['rightLung',1],['leftLung',1],['diaphragm',1],['centralTendon',1],['airway',1],
      ['skeleton',.48]
    ],
    diaphragm: [
      ['diaphragm',1],['centralTendon',1],['airway',.65],['rightLung',.16],
      ['leftLung',.16],['skeleton',.30]
    ],
    ribs: [
      ['externalIntercostals',1],['diaphragm',.70],['centralTendon',.75],
      ['internalIntercostals',.32],['skeleton',.82],['rightLung',.13],['leftLung',.13],['accessory',.65]
    ],
    core: [
      ['diaphragm',1],['centralTendon',1],['pelvicFloor',1],['hipFlexors',.80],
      ['deepAbdominals',.40],['abdominalWall',.19],['skeleton',.46]
    ],
    pelvis: [
      ['pelvicFloor',1],['hipFlexors',.82],['deepAbdominals',.26],['skeleton',.48]
    ]
  };
  // These are illustrative motion coefficients, never recruitment or lung-volume measurements.
  const emphases = {relaxed:[1,.8,.8,.18],rib:[.85,1.3,1,.22],
    core:[.9,.85,.66,.20],effort:[1.15,1.16,.85,.65]};
  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in float groupId;
    uniform vec3 pivot;
    uniform vec2 projection;
    uniform vec2 spin;
    uniform float volume;
    uniform vec4 emphasis;
    uniform bool points;
    flat out int group;
    out vec3 n;
    out vec3 rest;
    void main() {
      vec3 p=position*.0001;
      rest=p;
      group=int(groupId);
      float chest=smoothstep(1.055,1.17,p.y)*(1.-smoothstep(1.44,1.54,p.y));
      float side=max(smoothstep(.018,.11,abs(p.x)),smoothstep(-.075,.035,p.z));
      if(group==0||group==3||group==4) {
        float weight=chest*side*volume*emphasis.y;
        p.x*=1.+.055*weight;
        p.z*=1.+.045*weight;
        p.y+=.012*weight;
      }
      if(group==1||group==2) {
        float dome=smoothstep(1.13,1.255,p.y);
        p.y-=.027*volume*emphasis.x*dome;
        p.x*=1.+.035*volume*emphasis.y;
        p.z*=1.+.025*volume*emphasis.y;
      }
      if(group==10||group==11) {
        float basal=1.-smoothstep(1.19,1.435,p.y);
        p.y-=.028*volume*emphasis.x*basal;
        p.x*=1.+.048*volume*emphasis.y;
        p.z*=1.+.046*volume*emphasis.y;
      }
      if(group==5||group==6) {
        float abdomen=smoothstep(.84,.94,p.y)*(1.-smoothstep(1.15,1.26,p.y));
        p.x*=1.+.035*volume*emphasis.z*abdomen;
        p.z+=.013*volume*emphasis.z*abdomen*smoothstep(-.045,.075,p.z);
      }
      if(group==7) p.y-=.0045*volume*emphasis.z;
      if(group==9) p.y+=.006*volume*emphasis.w;
      mat3 rot=mat3(spin.x,0.,-spin.y,0.,1.,0.,spin.y,0.,spin.x);
      vec3 q=rot*(p-pivot);
      gl_Position=vec4(q.xy*projection,-q.z*.6,1.);
      gl_PointSize=points?6.:1.;
      n=rot*normal;
    }`;
  const fragment = `#version 300 es
    precision highp float;
    flat in int group;
    in vec3 n;
    in vec3 rest;
    uniform float opacity;
    uniform float volume;
    uniform float direction;
    uniform bool points;
    uniform bool cutFront;
    out vec4 pixel;
    void main() {
      if(points){
        float d=length(gl_PointCoord-.5);
        if(d>.5)discard;
        pixel=vec4(.35,.86,1.,1.-smoothstep(.2,.5,d));return;
      }
      // The respiratory cutaway omits anterior rib surfaces in organ views.
      // Select Ribs & muscles to see the full cage.
      if(cutFront&&group==0&&rest.y>1.04&&rest.y<1.455&&rest.z>.012)discard;
      vec3 N=normalize(n);
      if(N.z<0.)N=-N;
      float light=.48+.60*max(dot(N,normalize(vec3(-.55,.70,.9))),0.);
      float rim=pow(1.-clamp(N.z,0.,1.),2.);
      vec3 color=vec3(.68,.70,.72);
      if(group==1)color=mix(vec3(.48,.72,.18),vec3(.67,.93,.24),volume);
      if(group==2)color=vec3(.98,.78,.28);
      if(group==3)color=vec3(.18,.66,.89);
      if(group==4)color=vec3(.37,.45,.65);
      if(group==5)color=vec3(.15,.55,.72);
      if(group==6)color=vec3(.65,.31,.29);
      if(group==7)color=vec3(.41,.90,.63);
      if(group==8)color=vec3(.58,.30,.23);
      if(group==9)color=vec3(.55,.35,.29);
      if(group==10||group==11)color=mix(vec3(.66,.34,.40),vec3(.88,.52,.56),volume);
      if(group==12)color=vec3(.60,.82,.91);
      pixel=vec4(color*light+rim*.10+.07*pow(max(0.,N.z),13.),opacity);
    }`;
  const u = name => gl.getUniformLocation(program,name);
  function attribute(loc,size,type,normalized,stride,offset){
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,size,type,normalized,stride,offset);
  }
  async function load() {
    const [response, manifest] = await Promise.all([
      fetch('assets/breathing-anatomy.bin.gz'), fetch('data/breathing-anatomy.json').then(r=>{
        if(!r.ok)throw Error(r.status);return r.json();
      })
    ]);
    if(!response.ok) throw Error(response.status);
    let bytes=await response.arrayBuffer();
    if(new DataView(bytes).getUint16(0)===0x1f8b){
      const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      bytes=await new Response(stream).arrayBuffer();
    }
    const vertices=new DataView(bytes).getUint32(0,true);
    const offset=4+vertices*12;
    if(vertices!==manifest.vertices||manifest.parts.at(-1).start+manifest.parts.at(-1).count!==(bytes.byteLength-offset)/4)
      throw Error('Respiratory mesh mismatch');
    parts=Object.fromEntries(manifest.parts.map(part=>[part.id,part]));
    paths=manifest.airwayPaths;
    program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    model=gl.createVertexArray();gl.bindVertexArray(model);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Uint8Array(bytes,4,offset-4),gl.STATIC_DRAW);
    attribute(0,3,gl.SHORT,false,12,0);
    attribute(1,3,gl.BYTE,true,12,6);
    attribute(2,1,gl.UNSIGNED_SHORT,false,12,10);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint8Array(bytes,offset),gl.STATIC_DRAW);
    particleArray=gl.createVertexArray();gl.bindVertexArray(particleArray);
    particleBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,particleBuffer);
    attribute(0,3,gl.FLOAT,false,12,0);
    gl.vertexAttrib3f(1,0,0,1);gl.vertexAttrib1f(2,13);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(0,0,0,0);
  }

  function updateFallback() {
    if(!fallback)return;
    const v=state.volume;
    fallback.querySelectorAll('.fallback-lung').forEach((el,i)=>
      el.setAttribute('transform',`translate(${i?116:84} 92) scale(${1+.05*v} ${1+.12*v}) translate(${i?-116:-84} -92)`));
    fallback.querySelector('.fallback-diaphragm').setAttribute('d',`M44 145 Q72 ${103+19*v} 100 ${119+14*v} Q128 ${103+19*v} 156 145`);
    fallback.querySelector('.fallback-pelvic').setAttribute('transform',`translate(0 ${4*v})`);
    fallback.querySelector('.fallback-air').setAttribute('transform',state.direction<0?'rotate(180 100 31)':'');
    fallback.querySelector('.fallback-air').style.opacity=state.direction===0?'0':'1';
    fallback.dataset.mode=mode;
  }
  function showFallback() {
    if(!host||!host.isConnected)return;
    const ui=t('respirationUi');
    host.innerHTML=`<svg class="respiratory-fallback" viewBox="0 0 200 240" role="img" aria-label="${safe(ui.modelAlt)}">
      <path d="M75 10L63 28Q33 40 31 79L39 132Q45 173 45 191L65 224H135L155 191Q155 173 161 132L169 79Q167 40 137 28L125 10" fill="#19242c" stroke="#71808b" stroke-width="1.5"/>
      <g fill="none" stroke="#a9b5b9" opacity=".48">${[44,56,68,80,92,104,116,128].map(y=>`<path d="M40 ${y}Q100 ${y+28} 160 ${y}"/>`).join('')}</g>
      <path class="fallback-lung" d="M85 34Q48 42 45 107Q43 141 85 134Q97 130 96 87V43Z" fill="#c47d86" stroke="#e9a1aa"/>
      <path class="fallback-lung" d="M115 34Q152 42 155 107Q157 141 115 134Q103 130 104 87V43Z" fill="#c47d86" stroke="#e9a1aa"/>
      <path d="M100 8V56L81 82M100 56L119 82" stroke="#bce6f6" stroke-width="5" fill="none"/>
      <path class="fallback-air" d="M100 17V43M94 37L100 44 106 37" stroke="#38bdf8" stroke-width="2.5" fill="none"/>
      <path class="fallback-diaphragm" fill="none" stroke="#b6f23b" stroke-width="6" stroke-linecap="round"/>
      <g class="fallback-core"><path d="M51 149Q53 184 70 200M149 149Q147 184 130 200" stroke="#38bdf8" stroke-width="10" opacity=".6" fill="none"/>
      <path class="fallback-pelvic" d="M62 205Q100 220 138 205" stroke="#71d5ac" stroke-width="7" stroke-linecap="round" fill="none"/></g>
      </svg><span class="breath-fallback-note">${safe(ui.schematic)}</span>`;
    fallback=host.querySelector('svg');
    for(const id of ['breathAngle','breathResetAngle','breathZoomIn','breathZoomOut']){
      const control=document.getElementById(id);if(control)control.disabled=true;
    }
    updateFallback();
  }
  function airflow() {
    if((mode!=='overview'&&mode!=='diaphragm')||state.direction===0)return;
    const dots=[];
    for(const path of paths||[]) for(let i=0;i<5;i++){
      let a=(state.progress+i/5)%1;
      if(state.direction<0)a=1-a;
      const progress=a*(path.length-1),index=Math.min(path.length-2,Math.floor(progress)),q=progress-index;
      const p=path[index].map((v,k)=>v*(1-q)+path[index+1][k]*q);
      dots.push(...p.map(v=>v*10000));
    }
    gl.bindVertexArray(particleArray);
    gl.bindBuffer(gl.ARRAY_BUFFER,particleBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(dots),gl.DYNAMIC_DRAW);
    gl.uniform1i(u('points'),true);
    gl.disable(gl.DEPTH_TEST);
    gl.depthMask(false);
    gl.uniform1f(u('opacity'),1);
    gl.drawArrays(gl.POINTS,0,dots.length/3);
    gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  }
  function draw() {
    if(!host||!host.isConnected)return;
    if(fallback){updateFallback();return;}
    if(!program||!canvas.clientWidth)return;
    const ratio=Math.min(1.6,Math.max(1,devicePixelRatio));
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(program);
    const radians=angle*Math.PI/180,scale=(mode==='pelvis'?4.5:mode==='core'?2.16:3.12)*zoom;
    gl.uniform3f(u('pivot'),0,mode==='pelvis'?.955:mode==='core'?1.145:1.285,0);
    gl.uniform2f(u('projection'),scale*h/w,scale);
    gl.uniform2f(u('spin'),Math.cos(radians),Math.sin(radians));
    gl.uniform1f(u('volume'),state.volume);
    gl.uniform4fv(u('emphasis'),emphases[state.emphasis]||emphases.relaxed);
    gl.uniform1f(u('direction'),state.direction);
    gl.uniform1i(u('points'),false);
    gl.uniform1i(u('cutFront'),mode!=='ribs');
    gl.bindVertexArray(model);
    gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    for(const [id,opacity] of layouts[mode]){
      const part=parts[id];
      gl.depthMask(opacity===1);
      gl.enable(gl.CULL_FACE);
      gl.uniform1f(u('opacity'),opacity);
      gl.drawElements(gl.TRIANGLES,part.count,gl.UNSIGNED_INT,4*part.start);
    }
    gl.depthMask(true);
    gl.disable(gl.CULL_FACE);
    airflow();
    gl.disable(gl.BLEND);
  }
  async function mount(target) {
    host=target;fallback=null;
    canvas.setAttribute('aria-label',t('respirationUi').modelAlt);
    try {
      gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
      if(!gl)throw Error('WebGL 2');
      ready??=load().catch(error=>{ready=null;program=null;throw error;});
      await ready;
      if(host!==target||!target.isConnected)return false;
      target.replaceChildren(canvas);draw();return true;
    }catch(error){
      console.warn('Respiratory cutaway:',error);
      if(host===target)showFallback();
      return false;
    }
  }
  let drag;
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId);drag=[e.clientX,angle];
  };
  canvas.onpointermove=e=>{
    if(!drag)return;
    setAngle(drag[1]+(e.clientX-drag[0])*.65);
    const input=document.querySelector('#breathAngle');if(input)input.value=angle;
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onwebglcontextlost=e=>{e.preventDefault();program=ready=null;showFallback();};
  new ResizeObserver(draw).observe(canvas);
  function setAngle(value){angle=(value+540)%360-180;draw();}
  function setMode(value){if(Object.hasOwn(layouts,value)){mode=value;zoom=1;draw();}}
  function adjustZoom(factor){zoom=Math.max(1,Math.min(1.75,zoom*factor));draw();return zoom;}
  function update(next){state=next;draw();}
  function stop(){host=null;fallback=null;}
  return {mount,update,setMode,setAngle,adjustZoom,stop};
})();
