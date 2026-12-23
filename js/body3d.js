// Renderer for the bundled quantized Écorché GLB. No external runtime.
const body3D = (() => {
  const matchers = {
    chest:/pectoralis major/, shoulders:/deltoid/, biceps:/biceps brachii/,
    triceps:/triceps brachii/, forearms:/flexor carpi|palmaris longus/,
    core:/abdominis|external oblique|internal oblique/, hipFlexors:/iliacus|psoas major/,
    quadriceps:/vastus|rectus femoris/, upperBack:/trapezius/, back:/latissimus dorsi/,
    glutes:/gluteus (maximus|medius|minimus)/, hamstrings:/biceps femoris|semitendinosus|semimembranosus/,
    calves:/soleus|gastrocnemius/, achilles:/calcaneal tendon/,
    adductors:/adductor (longus|brevis|magnus|minimus)|gracilis|pectineus/,
    tibialis:/tibialis anterior/, serratus:/serratus anterior/,
    wristExtensors:/extensor carpi/
  };
  const names = ['',...Object.keys(matchers),'quadTendon','distalBiceps','distalTriceps'];
  const canvas = document.createElement('canvas');
  canvas.id = 'body3d';
  canvas.tabIndex = 0;
  let gl, ready, program, count, angle = 0, center = .86, offset = 0, frame;
  let drag,painMode=null,analysisMode=null,lastAnalysisPick=0;
  const vertex = `#version 300 es
    layout(location=0) in vec3 position;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 pigment;
    layout(location=3) in float region;
    uniform vec4 camera;
    uniform vec2 pan;
    out vec3 n, color;
    out float height;
    flat out int part;
    void main(){
      vec3 p=position*.0001;
      float c=camera.x,s=camera.y;
      mat3 turn=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
      vec3 q=turn*p;
      gl_Position=vec4((q.xy-pan)*camera.zw,-q.z,1.);
      n=turn*normal;
      color=pigment;
      height=p.y;
      part=int(region);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    in vec3 n,color;
    in float height;
    flat in int part;
    uniform int state[${names.length}];
    uniform bool picking, tendons;
    out vec4 pixel;
    void main(){
      int id=part;
      // Surface proxies, not independent meshes. Heights in model metres.
      if(tendons){
        if(part==8 && height>.478 && height<.540) id=${names.indexOf('quadTendon')};
        if(part==3 && height<1.17) id=${names.indexOf('distalBiceps')};
        if(part==4 && height<1.18) id=${names.indexOf('distalTriceps')};
      }
      if(picking){pixel=vec4(float(id)/255.,0.,0.,1.);return;}
      vec3 N=normalize(n);
      vec3 base=sqrt(color);
      if(tendons) base=mix(base,vec3(dot(base,vec3(.3,.55,.15))),.78)*.8;
      if(tendons && (id==14 || id>=${names.indexOf('quadTendon')})) base=vec3(.46,.77,.91);
      if(state[id]==1) base=vec3(.69,.97,.18);
      if(state[id]==2) base=vec3(.16,.71,1.);
      if(state[id]==3) base=vec3(1.,.81,.22);
      if(state[id]==4) base=vec3(.54,.58,.62);
      if(state[id]==5) base=vec3(.18,.57,.84);
      if(state[id]==6) base=vec3(.22,.72,.44);
      if(state[id]==7) base=vec3(.93,.56,.14);
      if(state[id]==8) base=vec3(.88,.25,.32);
      if(state[id]==9) base=vec3(.54,.58,.62);
      if(state[id]==10) base=vec3(.54,.58,.62);
      if(state[id]==11) base=vec3(.45,.68,.80);
      if(state[id]==12) base=vec3(.19,.52,.76);
      if(state[id]==13) base=vec3(.07,.32,.65);
      float diffuse=max(0.,dot(N,normalize(vec3(-.5,.7,.9))));
      float rim=pow(max(0.,1.-abs(N.z)),3.);
      pixel=vec4(base*(.53+.62*diffuse)+vec3(.18,.28,.37)*rim,1.);
    }`;

  function init(bytes) {
    const length = new DataView(bytes).getUint32(12,true);
    const model = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
    const binary = 28+length;
    const primitives = model.meshes.map(m => m.primitives[0]);
    const size = key => primitives.reduce((sum,p) => sum+model.accessors[key(p)].count,0);
    const vertices = new Uint8Array(size(p => p.attributes.POSITION)*16);
    const indices = new Uint32Array(size(p => p.indices));
    let v = 0, i = 0;
    function start(a) {
      return binary + model.bufferViews[a.bufferView].byteOffset + (a.byteOffset || 0);
    }
    // Batch the model into a single draw. Position padding stores the region ID.
    model.meshes.forEach(({name,primitives:[p]}) => {
      const id = Math.max(0,names.findIndex(k => matchers[k]?.test(name.toLowerCase())));
      const attr = key => model.accessors[p.attributes[key]];
      const pos=attr('POSITION'), normals=attr('NORMAL'), colors=attr('COLOR_0');
      const index=model.accessors[p.indices];
      const input=new Uint16Array(bytes,start(index),index.count);
      for (const value of input) indices[i++] = v + value;
      const src=new Uint8Array(bytes);
      const a=start(pos), b=start(normals), c=start(colors);
      for(let j=0;j<pos.count;j++,v++){
        const out=v*16;
        for(let k=0;k<6;k++) vertices[out+k]=src[a+j*8+k];
        vertices[out+6]=id;
        for(let k=0;k<3;k++){
          vertices[out+8+k]=src[b+j*4+k];
          vertices[out+12+k]=src[c+j*4+k];
        }
      }
    });
    count=indices.length;
    program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    for(const [target,array] of [[gl.ARRAY_BUFFER,vertices],[gl.ELEMENT_ARRAY_BUFFER,indices]]){
      gl.bindBuffer(target,gl.createBuffer());
      gl.bufferData(target,array,gl.STATIC_DRAW);
    }
    function attribute(loc,num,type,normalized,at){
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc,num,type,normalized,16,at);
    }
    attribute(0,3,gl.SHORT,false,0);
    attribute(1,3,gl.BYTE,true,8);
    attribute(2,3,gl.UNSIGNED_BYTE,true,12);
    attribute(3,1,gl.UNSIGNED_BYTE,false,6);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.DITHER);
  }

  function draw(pick=false){
    if(!program || !canvas.clientWidth || !canvas.clientHeight) return;
    const ratio = Math.min(Math.max(1.5,devicePixelRatio),2);
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const u = key => gl.getUniformLocation(program,key);
    const scale=1.1*(painMode||analysisMode?1:explore.zoom);
    gl.uniform4f(u('camera'),Math.cos(angle),Math.sin(angle),scale*h/w,scale);
    gl.uniform2f(u('pan'),offset,center);
    gl.uniform1i(u('picking'),pick);
    gl.uniform1i(u('tendons'),!painMode&&!analysisMode&&explore.tendons);
    const e=explore.exercise;
    const states=names.map(id => {
      if(analysisMode)return analysisMode.state(id);
      if(painMode)return 0;
      if(e) return regions(e,'primary').includes(id)?1:regions(e,'secondary').includes(id)?2:0;
      if(explore.tendons) return id===explore.muscle?3:0;
      return id===explore.muscle?1:0;
    });
    gl.uniform1iv(u('state[0]'),states);
    gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0);
    if(painMode&&!pick)painMode.project((region)=>{
      const rear=region.side==='rear',sign=rear?-1:1;
      const x=sign*(region.x/100-.5)*2/1.1*360/640;
      const y=.86+(.5-region.y/100)*2/1.1;
      const z=sign*(Math.abs(x)<.16?.12:.045);
      const screenX=(Math.cos(angle)*x+Math.sin(angle)*z-offset)*scale*h/w;
      return {x:(screenX+1)*50,y:(1-(y-center)*scale)*50,
        visible:sign*Math.cos(angle)>.10};
    },angle);
  }
  function refresh(){
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(() => draw());
  }
  function face(side){
    angle=side==='rear'?Math.PI:0;
    offset=0;
    center=.86;
    refresh();
  }
  function focus(){
    const id=explore.muscle;
    face(front[id]?'front':'rear');
    if(explore.zoom>1){
      center=({achilles:.19,quadTendon:.51,distalBiceps:1.13,distalTriceps:1.13,
        calves:.29,quadriceps:.68,hamstrings:.68,glutes:.88,hipFlexors:.92,adductors:.70,tibialis:.30,
        chest:1.32,core:1.08,upperBack:1.35,back:1.2,shoulders:1.38,
        biceps:1.25,triceps:1.25,forearms:1.02,wristExtensors:1.02,serratus:1.23})[id] || .86;
      // Center the nearer limb when a narrow screen cannot fit both sides.
      const limb=({distalBiceps:.22,distalTriceps:.22,biceps:.20,triceps:.20,
        forearms:.25,shoulders:.18,achilles:.07,quadTendon:.08})[id];
      if(limb && canvas.clientWidth/(1.1*explore.zoom*canvas.clientHeight)<limb+.07) offset=limb;
    }
  }
  canvas.onpointerdown = event => {
    canvas.setPointerCapture(event.pointerId);
    drag={x:event.clientX,y:event.clientY,angle,center,offset};
  };
  function pickRegion(event){
    if(!program)return '';
    const rect=canvas.getBoundingClientRect(),pixel=new Uint8Array(4);
    draw(true);
    gl.readPixels(Math.floor((event.clientX-rect.left)*canvas.width/rect.width),
      canvas.height-1-Math.floor((event.clientY-rect.top)*canvas.height/rect.height),
      1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    refresh();
    return names[pixel[0]];
  }
  canvas.onpointermove = event => {
    if(!drag){
      if(analysisMode&&event.pointerType==='mouse'&&performance.now()-lastAnalysisPick>100){
        lastAnalysisPick=performance.now();analysisMode.select(pickRegion(event));
      }
      return;
    }
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(Math.hypot(dx,dy)<4 && !drag.moved) return;
    drag.moved=true;
    if(painMode||analysisMode){angle=drag.angle+dx*.012;refresh();return;}
    explore.view='both';
    all('[data-view]').forEach(button=>button.setAttribute('aria-pressed','false'));
    if(event.shiftKey) offset=Math.max(-.35,Math.min(.35,drag.offset-dx*.002));
    else angle=drag.angle+dx*.012;
    center=Math.max(.08,Math.min(1.63,drag.center+dy*1.82/(canvas.clientHeight*explore.zoom)));
    refresh();
  };
  canvas.onpointercancel = () => drag=null;
  canvas.onpointerup = event => {
    const click=drag && !drag.moved;
    drag=null;
    if(!click || !program || painMode) return;
    if(analysisMode){analysisMode.select(pickRegion(event));return;}
    const rect=canvas.getBoundingClientRect(),pixel=new Uint8Array(4);
    draw(true);
    gl.readPixels(Math.floor((event.clientX-rect.left)*canvas.width/rect.width),
      canvas.height-1-Math.floor((event.clientY-rect.top)*canvas.height/rect.height),
      1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
    const id=names[pixel[0]];
    if(id && (anatomy.tendons[id] || !explore.tendons)) selectMuscle(id,false);
    refresh();
  };
  canvas.onkeydown = event => {
    if(painMode||analysisMode){
      if(!['ArrowLeft','ArrowRight','Home'].includes(event.key))return;
      event.preventDefault();
      if(event.key==='Home')face('front');else{angle+=event.key==='ArrowLeft'?-.2:.2;refresh();}
      return;
    }
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    explore.view='both';
    all('[data-view]').forEach(button=>button.setAttribute('aria-pressed','false'));
    if(event.key==='ArrowLeft') angle-=.2;
    if(event.key==='ArrowRight') angle+=.2;
    if(event.key==='ArrowUp') center=Math.min(1.63,center+.08);
    if(event.key==='ArrowDown') center=Math.max(.08,center-.08);
    refresh();
  };
  new ResizeObserver(refresh).observe(canvas);
  async function mount(host,mode=null){
    analysisMode=mode?.kind==='analysis'?mode:null;
    painMode=analysisMode?null:mode;
    canvas.setAttribute('aria-label',mode?mode.label:t('rotate'));
    host.append(canvas);
    gl=canvas.getContext('webgl2',{antialias:false});
    if(!gl) throw Error('WebGL2 unavailable');
    ready ??= fetch('assets/ecorche.glb').then(response=>{
      if(!response.ok) throw Error(response.status);
      return response.arrayBuffer();
    }).then(init).catch(error=>{
      ready=null;
      program=null;
      throw error;
    });
    await ready;
    refresh();
  }
  canvas.onwebglcontextlost = event => {
    event.preventDefault();
    program=null;
    ready=null;
    if(analysisMode)analysisMode.fallback();else if(painMode)painMode.fallback();else if(explore.three) fallbackToMap();
  };
  function zoom(){
    const current=angle;
    focus();
    angle=current;
  }
  async function mountPain(host,side,mode){
    const pending=mount(host,mode);face(side);await pending;
  }
  async function mountAnalysis(host,mode){
    const pending=mount(host,{...mode,kind:'analysis'});face('front');await pending;
  }
  function detachAnalysis(){
    if(!analysisMode)return;
    cancelAnimationFrame(frame);analysisMode=null;drag=null;canvas.remove();
  }
  function refreshAnalysis(){if(analysisMode)refresh();}
  return {mount,mountPain,mountAnalysis,detachAnalysis,refreshAnalysis,refresh,face,focus,zoom};
})();
