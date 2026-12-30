// Regional renderer. One shared projection and pose for WebGL, CPU picking and the 2D fallback.
const functionalScene=(()=>{
  const regional=new Map();
  async function load(key,region){
    const [manifest,bytes]=await Promise.all([loadJSON(key),fetch('assets/'+key+'.bin.gz').then(movement.meshBytes)]);
    if(manifest.region!==region||bytes.byteLength!==manifest.bytes)throw Error('Regional mesh size');
    if(globalThis.crypto?.subtle){
      const hash=await crypto.subtle.digest('SHA-256',bytes);
      if(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')!==manifest.sha256)throw Error('Regional mesh version');
    }
    const n=new DataView(bytes).getUint32(0,true);
    const points=Float32Array.from(new Int16Array(bytes,4,n*3),x=>x/10000);
    const faces=new Uint32Array(bytes.slice(4+n*6));
    if(manifest.parts.at(-1).start+manifest.parts.at(-1).count!==faces.length)throw Error('Regional mesh indices');
    return {...manifest,points,faces};
  }
  function asset(side='right'){
    const region=side.startsWith('right-')?side:side+'-ankle';
    const key=region==='right-hand'?'atlas-pip':region==='right-elbow'?'atlas-elbow':region==='right-shoulder'?'atlas-shoulder':region==='right-hip'?'atlas-hip':region==='right-knee'?'atlas-knee':side==='left'?'atlas-ankle-left':'atlas-ankle';
    if(!regional.has(key))regional.set(key,load(key,region).catch(error=>{
      regional.delete(key);
      throw error;
    }));
    return regional.get(key);
  }

  function gpu(canvas,faces,length){
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(!gl)return null;
    const program=gl.createProgram();
    const vertex=`#version 300 es
      layout(location=0) in vec3 point;
      uniform float aspect;
      out vec3 v;
      void main(){v=point*vec3(aspect,1.,1.);gl_Position=vec4(point.xy,-point.z*.55,1.);}`;
    const fragment=`#version 300 es
      precision highp float;
      in vec3 v;
      uniform vec4 rgba;
      out vec4 pixel;
      void main(){
        vec3 n=normalize(cross(dFdx(v),dFdy(v)));
        if(n.z<0.)n=-n;
        float light=.48+.50*max(0.,dot(n,normalize(vec3(-.4,.65,1.))));
        pixel=vec4(rgba.rgb*light+vec3(.11)*pow(max(0.,n.z),12.),rgba.a);
      }`;
    for(const [kind,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(kind);gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buffer=gl.createBuffer(),index=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,length*4,gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
    const rgba=gl.getUniformLocation(program,'rgba'),aspect=gl.getUniformLocation(program,'aspect');
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    return {
      draw(points,parts){
        gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniform1f(aspect,canvas.width/canvas.height);gl.bufferSubData(gl.ARRAY_BUFFER,0,points);
        let last=0;
        for(const p of parts){
          if(last!==p.priority)gl.clear(gl.DEPTH_BUFFER_BIT);
          last=p.priority;
          gl.uniform4f(rgba,...p.tint,p.opacity);
          gl.drawElements(gl.TRIANGLES,p.count,gl.UNSIGNED_INT,p.start*4);
        }
      },
      destroy(){gl.deleteProgram(program);gl.deleteBuffer(buffer);gl.deleteBuffer(index);}
    };
  }
  // Painter's algorithm for browsers without WebGL. Use the same licensed surfaces and transforms.
  function flat(canvas,indices){
    const ctx=canvas.getContext('2d');
    if(!ctx)throw Error('Canvas 2D');
    return {draw(v,list){
      const w=canvas.width/2,h=canvas.height/2;
      ctx.clearRect(0,0,2*w,2*h);
      for(const p of list){
        const tris=[];
        for(let i=p.start;i<p.start+p.count;i+=3){
          const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
          const nx=(v[b+1]-v[a+1])*(v[c+2]-v[a+2])-(v[b+2]-v[a+2])*(v[c+1]-v[a+1]);
          const ny=(v[b+2]-v[a+2])*(v[c]-v[a])-(v[b]-v[a])*(v[c+2]-v[a+2]);
          const nz=(v[b]-v[a])*(v[c+1]-v[a+1])-(v[b+1]-v[a+1])*(v[c]-v[a]);
          if(nz<=0)continue;
          tris.push([v[a+2]+v[b+2]+v[c+2],a,b,c,.5+.5*Math.max(0,(-.4*nx+.65*ny+nz)/(1.26*Math.hypot(nx,ny,nz)))]);
        }
        ctx.globalAlpha=p.opacity;
        for(const [,a,b,c,light] of tris.sort((a,b)=>a[0]-b[0])){
          ctx.fillStyle='rgb('+p.tint.map(k=>Math.round(k*255*light)).join(',')+')';
          ctx.beginPath();ctx.moveTo(w*(1+v[a]),h*(1-v[a+1]));ctx.lineTo(w*(1+v[b]),h*(1-v[b+1]));ctx.lineTo(w*(1+v[c]),h*(1-v[c+1]));ctx.fill();
        }
      }
    },destroy(){}};
  }
  const palette={bone:[.90,.84,.72],muscle:[.77,.28,.21],tendon:[1,.79,.43],ligament:[.63,.47,.91],prime:[.69,.99,.17],assist:[.24,.75,1],opposing:[1,.49,.5],passive:[.8,.56,1],support:[.87,.85,.77],transfer:[1,.77,.24]};
  async function mount(host,state,onPick,signal,fallback){
    const knee=state.move?.region==='right-knee';
    const hip=state.move?.region==='right-hip';
    const pip=state.move?.region==='right-hand';
    const elbow=state.move?.region==='right-elbow';
    const shoulder=state.move?.region==='right-shoulder';
    const mesh=await asset(pip||elbow||knee||hip||shoulder?state.move.region:state.side);
    if(signal.aborted)return;
    if(state.side==='left'){
      // Bind only the verified per-surface IDs, including grouped calf and ligament parts.
      const expected=new Map();
      for(const entry of Object.values(state.graph)){
        if(entry.region!==mesh.region)continue;
        for(const part of entry.geometry.parts)expected.set(part.id,entry.id);
      }
      for(const part of mesh.parts){
        if(expected.get(part.pairId)!==part.id)throw Error('Left regional counterpart mismatch');
        expected.delete(part.pairId);
      }
      if(expected.size)throw Error('Incomplete left regional mesh');
    }
    const points=mesh.points.slice(),projected=new Float32Array(points.length);
    const rig=pip?motionPose.pipRig(mesh.parts,points):elbow?motionPose.elbowRig(mesh.parts,points):shoulder?motionPose.shoulderRig(mesh.parts,points):
      hip?motionPose.hipRig(mesh.parts,points):
      knee?motionPose.kneeRig(mesh.parts,points):motionPose.footRig(mesh.parts,points,state.side);
    if(hip||shoulder){
      const pivot=rig.anchors[state.move.joint];
      if(mesh.fit.unit!=='mm'||pivot.some((x,i)=>Math.abs(x*1000-mesh.fit.head[i])>.001))throw Error('Regional pivot mismatch');
    }
    let canvas,engine,visible=[],drag,frame=0;
    const view=state.view;
    function create(software){
      canvas=document.createElement('canvas');canvas.tabIndex=0;
      canvas.setAttribute('aria-label',host.dataset.label);
      if(!software)try{engine=gpu(canvas,mesh.faces,points.length);}catch(err){console.warn(err);}
      if(!engine){
        canvas=document.createElement('canvas');canvas.tabIndex=0;canvas.setAttribute('aria-label',host.dataset.label);
        engine=flat(canvas,mesh.faces);fallback();
      }
      host.prepend(canvas);
      canvas.onwebglcontextlost=event=>{
        event.preventDefault();if(signal.aborted)return;
        observer.disconnect();canvas.remove();engine=null;create(true);observer.observe(canvas);paint();
      };
      canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,false];};
      canvas.onpointermove=e=>{
        if(!drag)return;
        const dx=e.clientX-drag[0],dy=e.clientY-drag[1];
        if(!drag[2]&&Math.hypot(dx,dy)<4)return;
        drag=[e.clientX,e.clientY,true];
        view.yaw+=dx*.012;view.tilt=Math.max(-1.57,Math.min(1.57,view.tilt+dy*.012));refresh();
      };
      canvas.onpointercancel=()=>{drag=null;};
      canvas.onpointerup=e=>{
        const moved=drag?.[2];drag=null;
        if(moved)return;
        const box=canvas.getBoundingClientRect();
        const key=pick((e.clientX-box.left)*2/box.width-1,1-(e.clientY-box.top)*2/box.height);
        if(key)onPick(key);
      };
      canvas.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','-','='].includes(e.key))return;
        e.preventDefault();
        if(e.key==='Home')reset();
        else if(e.key.startsWith('Arrow')){
          const delta=['ArrowLeft','ArrowUp'].includes(e.key)?-.18:.18;
          if(e.key==='ArrowLeft'||e.key==='ArrowRight')view.yaw+=delta;
          else view.tilt=Math.max(-1.57,Math.min(1.57,view.tilt+delta));
        }else zoom(e.key==='-'?.8:1.25);
        refresh();
      };
    }
    function pick(x,y){
      let z=-Infinity,hit=null,priority=-1;
      const v=projected,f=mesh.faces;
      for(const p of visible){
        for(let i=p.start;i<p.start+p.count;i+=3){
          const a=f[i]*3,b=f[i+1]*3,c=f[i+2]*3;
          const dx=x-v[a],dy=y-v[a+1],bx=v[b]-v[a],by=v[b+1]-v[a+1],cx=v[c]-v[a],cy=v[c+1]-v[a+1];
          const det=bx*cy-cx*by;
          if(Math.abs(det)<1e-10)continue;
          const u=(dx*cy-dy*cx)/det,w=(bx*dy-by*dx)/det;
          if(u<0||w<0||u+w>1)continue;
          const depth=v[a+2]*(1-u-w)+v[b+2]*u+v[c+2]*w;
          if(p.priority>priority||depth>z){priority=p.priority;z=depth;hit=p.id;}
        }
      }
      return hit;
    }
    function paint(){
      if(signal.aborted||!canvas.clientWidth)return;
      const ratio=Math.min(2,devicePixelRatio||1),w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      const posed=rig.deform(state.move.rig,state.controls.angle(state.move,state.phase));
      const [px,py,pz]=view.center,cy=Math.cos(view.yaw),sy=Math.sin(view.yaw),ct=Math.cos(view.tilt),st=Math.sin(view.tilt);
      const scale=1.84*view.zoom/view.span,dx=scale*Math.min(1,h/w),dy=scale*Math.min(1,w/h);
      visible=[];
      const joint=state.graph[state.selected],marked=joint.type==='joint'?joint.bones:[joint.id];
      for(const part of mesh.parts){
        const type=state.graph[part.id].type,role=state.roles[part.id],highlight=marked.includes(part.id);
        // Tracking of the patella is outside this single tibiofemoral illustration.
        const layer=pip||elbow?part.id:shoulder?rig.layer(part.id):knee&&part.id==='patella'?'reference':type;
        const opacity=state.layers[layer];
        if(!opacity||state.solo&&!state.context.has(part.id))continue;
        // A selected structure is shown in a separate depth pass, like the full atlas.
        const priority=highlight?3:state.path.has(part.id)?2:opacity<1?1:0;
        visible.push({...part,priority,opacity,tint:highlight?[1,.92,.19]:palette[role]||palette[type]});
        for(let i=3*part.first;i<3*(part.first+part.size);i+=3){
          const a=posed[i]-px,b=posed[i+1]-py,c=posed[i+2]-pz,z=sy*a+cy*c;
          projected[i]=dx*(cy*a-sy*c);projected[i+1]=dy*(ct*b-st*z);projected[i+2]=st*b+ct*z;
        }
      }
      visible.sort((a,b)=>a.priority-b.priority);
      engine.draw(projected,visible);
    }
    function refresh(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;paint();});}
    function zoom(factor){view.zoom=Math.max(.35,Math.min(8,view.zoom*factor));refresh();}
    function reset(){
      const initial=pip?{center:[-.305,.744,.052],span:.081,zoom:1,yaw:1.27,tilt:-.18}:elbow?
        {center:[-.24,1.004,.012],span:.385,zoom:1,yaw:state.move.rig==='elbow'?-1.24:0,tilt:.04}:
        shoulder?{center:[-.163,1.257,-.03],span:.45,zoom:1,yaw:-1.18,tilt:.06}:
        hip?{center:[-.084,.705,-.005],span:.70,zoom:1,yaw:state.move.rig==='hip-frontal'?0:-1.26,tilt:state.move.rig==='hip-frontal'?0:.05}:
        knee?{center:[-.083,.435,-.032],span:.36,zoom:1,yaw:-1.23,tilt:.11}:
          {center:[state.side==='left' ? .082 : -.082,.197,0],span:.51,zoom:1,yaw:state.side==='left'?-1.19:1.19,tilt:.24};
      Object.assign(view,initial);
      refresh();
    }
    function fit(ids){
      const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
      const pose=rig.deform(state.move.rig,state.controls.angle(state.move,state.phase));
      for(const p of mesh.parts)if(ids.includes(p.id)){
        for(let i=3*p.first;i<3*(p.first+p.size);i+=3)for(let k=0;k<3;k++){
          min[k]=Math.min(min[k],pose[i+k]);max[k]=Math.max(max[k],pose[i+k]);
        }
      }
      view.center=min.map((x,k)=>(x+max[k])/2);
      view.span=Math.max(.032,Math.hypot(...min.map((x,k)=>x-max[k])));
      view.zoom=1;refresh();
    }
    const observer=new ResizeObserver(refresh);
    reset();create(false);observer.observe(canvas);
    signal.addEventListener('abort',()=>{cancelAnimationFrame(frame);observer.disconnect();engine?.destroy();canvas.remove();},{once:true});
    paint();
    return {refresh,zoom,fit,reset};
  }
  return {mount,asset};
})();
