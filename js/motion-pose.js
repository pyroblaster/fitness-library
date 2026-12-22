// Metres, Y up, +Z forward. Pose the existing atlas in joint space.
const motionPose=(()=>{
  const {sin,cos,hypot,PI}=Math;
  const rad=d=>d*PI/180, add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const mul=(a,s)=>a.map(v=>v*s),unit=a=>mul(a,1/(hypot(...a)||1));
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
  const length=v=>hypot(...v);
  const xRot=d=>{const c=cos(rad(d)),s=sin(rad(d));return [[1,0,0],[0,c,-s],[0,s,c]];};
  const yRot=d=>{const c=cos(rad(d)),s=sin(rad(d));return [[c,0,s],[0,1,0],[-s,0,c]];};
  const zRot=d=>{const c=cos(rad(d)),s=sin(rad(d));return [[c,-s,0],[s,c,0],[0,0,1]];};
  const apply=(m,v)=>m.map(r=>dot(r,v)),transpose=m=>m[0].map((_,i)=>m.map(r=>r[i]));
  const product=(a,b)=>a.map(row=>apply(transpose(b),row));
  const origin=[0,.85,-.016],I=xRot(0);
  function frame(axis,reference=[1,0,0]){
    const up=unit(mul(axis,-1)),forward=unit(cross(reference,up));
    return transpose([cross(up,forward),up,forward]);
  }
  function joint(root,end,a,b,pole){
    const v=sub(end,root),d=Math.min(a+b-.0001,Math.max(Math.abs(a-b)+.0001,hypot(...v)));
    const dir=unit(v),u=(a*a-b*b+d*d)/(2*d);
    let bend=sub(pole,mul(dir,dot(pole,dir)));
    if(length(bend)<.00001){
      const reference=Math.abs(dir[0])<.9?[1,0,0]:[0,0,1];
      bend=sub(reference,mul(dir,dot(reference,dir)));
    }
    bend=unit(bend);
    return add(root,add(mul(dir,u),mul(bend,Math.sqrt(Math.max(0,a*a-u*u)))));
  }
  const link=(p,angle,l)=>add(p,apply(xRot(-angle),[0,-l,0]));
  const ease=f=>.5-.5*cos(2*PI*f);
  const hold=f=>Math.min(1,ease(f)*1.85);
  // The atlas uses metre coordinates. These overlapping volumes approximate
  // its solid torso, pelvis, head and legs in their respective bone frames.
  // Their dimensions were taken from the bundled movement mesh. They are
  // clearance proxies for the props, not a medical or rigid-body simulation.
  const bodyVolumes=[
    [0,[0,1.075,.012],[.139,.154,.115]],
    [0,[0,1.25,-.004],[.166,.164,.133]],
    [0,[0,1.385,-.028],[.229,.077,.089]],
    [0,[0,1.46,0],[.058,.064,.073]],
    [1,[0,.915,-.018],[.157,.143,.115]],
    [2,[0,1.598,-.002],[.083,.113,.103]],
    ...[1,-1].flatMap(s=>{
      const leg=s===1?6:12;
      return [
        [leg,[s*.083,.663,-.025],[.079,.229,.090]],
        [leg+1,[s*.08,.275,-.045],[.066,.207,.066]],
        [leg+2,[s*.098,.045,.021],[.050,.042,.116]]
      ];
    })
  ];
  function transformPoint(matrix,p){
    return [0,1,2].map(i=>matrix[i]*p[0]+matrix[i+4]*p[1]+matrix[i+8]*p[2]+matrix[i+12]);
  }
  function volumesFor(bones,props){
    return [
      ...bodyVolumes.map(([index,center,radii])=>{
        const m=bones[index];
        return {center:transformPoint(m,center),radii,rotation:[[m[0],m[1],m[2]],[m[4],m[5],m[6]],[m[8],m[9],m[10]]]};
      }),
      ...props.filter(part=>part[2]===0).map(([center,size,,,rotation=I])=>
        ({center,radii:mul(size,.5),rotation:transpose(rotation),box:true}))
    ];
  }
  function penetration(point,radius,volumes){
    let depth=0;
    for(const volume of volumes){
      const p=apply(volume.rotation,sub(point,volume.center));
      const expanded=volume.radii.map(v=>v+radius);
      if(volume.box){
        const gaps=expanded.map((v,i)=>v-Math.abs(p[i]));
        depth=Math.max(depth,Math.min(...gaps));
      }else{
        const distance=hypot(...p.map((v,i)=>v/expanded[i]));
        depth=Math.max(depth,(1-distance)*Math.min(...expanded));
      }
    }
    return depth;
  }
  function weightDepth(center,axis,type,volumes){
    // Sample the shaft and plates separately, including the space occupied
    // by their diameter. A plate can rest on the floor; it cannot sink in.
    let depth=0;
    const sample=(offset,radius)=>{
      const p=add(center,mul(axis,offset));
      depth=Math.max(depth,penetration(p,radius+.009,volumes),radius-p[1]);
    };
    if(type==='B'){
      for(let i=-6;i<=6;i++)sample(i*.09,.016);
      for(const s of [-1,1])sample(s*.595,.145);
    }else if(type==='P'){
      // The plate is a thin disc, so sample its face and circumference
      // instead of treating its entire radius as its thickness.
      const u=unit(cross(axis,Math.abs(axis[0])<.9?[1,0,0]:[0,1,0]));
      const v=cross(axis,u);
      for(const a of [-.028,0,.028]){
        for(const radius of [0,.072,.142]){
          for(let j=0;j<(radius?12:1);j++){
            const angle=2*PI*j/12;
            const p=add(add(center,mul(axis,a)),add(mul(u,radius*cos(angle)),mul(v,radius*sin(angle))));
            depth=Math.max(depth,penetration(p,.008,volumes),.008-p[1]);
          }
        }
      }
    }else if(type==='K'){
      sample(0,.018);
      for(const y of [-.107,-.076,-.045]){
        const bell=add(center,[0,y,0]);
        depth=Math.max(depth,penetration(bell,.083,volumes),.071-bell[1]);
      }
    }else{
      sample(0,.014);
      for(const s of [-1,1])sample(s*.092,.054);
    }
    return depth;
  }
  function clearWeight(center,axis,type,volumes,directions,reachable){
    // Resolve in the intended movement directions, keeping the load and
    // its grasp together. Prefer the shortest reachable clear position.
    const score=p=>weightDepth(p,axis,type,volumes)+reachable(p);
    let best=center,bestScore=score(center);
    if(bestScore<.001)return best;
    for(let distance=.015;distance<=.225;distance+=.015){
      for(const direction of directions){
        const candidate=add(center,mul(unit(direction),distance));
        const value=score(candidate);
        if(value<bestScore){best=candidate;bestScore=value;}
        if(value<.001){
          let lo=Math.max(0,distance-.015),hi=distance;
          for(let step=0;step<5;step++){
            const mid=(lo+hi)/2;
            const point=add(center,mul(unit(direction),mid));
            if(score(point)<.001)hi=mid;else lo=mid;
          }
          return add(center,mul(unit(direction),hi));
        }
      }
    }
    return best;
  }
  // Rotate both arm segments about the same elbow bending plane. This keeps
  // the humeral and forearm frames coherent as the elbow opens and closes.
  function elbowFrames(S,E,W,shoulder,elbow,wrist,pole){
    const restUpper=sub(E,S),restLower=sub(W,E),upper=sub(elbow,shoulder),lower=sub(wrist,elbow);
    const restNormal=unit(cross(restUpper,restLower));
    let normal=cross(upper,lower);
    if(length(normal)<.00001)normal=cross(pole,upper);
    if(length(normal)<.00001)normal=[1,0,0];
    normal=unit(normal);
    return [product(frame(upper,normal),transpose(frame(restUpper,restNormal))),
      product(frame(lower,normal),transpose(frame(restLower,restNormal)))];
  }
  function pose(id,phase,variant){
    if(variant) return variantPose(variant,phase);
    const t=ease(phase),h=hold(phase),alt=phase<.5?1:-1,w=ease(2*phase);
    let hip=[0,.85,0],lean=0,roll=0,pelvis=0,head,feet=.105;
    const bones=[],props=[];
    const stick=(a,b,r,type=3)=>props.push([a,b,r,type]);
    const box=(p,size)=>props.push([p,size,0,4]);
    const set=(i,r,from,to)=>{
      const shift=sub(to,apply(r,from));
      bones[i]=[...transpose(r).flatMap(col=>[...col,0]),...shift,1];
    };
    const segment=(i,base,tip,start,end,ref)=>{
      const rot=product(frame(sub(end,start),ref),transpose(frame(sub(tip,base))));
      set(i,rot,base,start);
    };
    switch(id){
      case 'dumbbell-row':
      case 'triceps-kickback':
        hip=[0,.748,-.21];lean=58;pelvis=48;break;
      case 'dumbbell-rdl':
        hip=[0,.83-.124*t,-.055-.208*t];lean=63*t;pelvis=55*t;break;
      case 'flutter-kicks':
      case 'lying-extension':
      case 'floor-press':
      case 'heel-slide':
        hip=[0,.128,0];lean=pelvis=-90;break;
      case 'reverse-lunge':
        hip=[0,.842-.385*t,-.29*Math.min(1,t*1.6)];lean=10*t;pelvis=6*t;break;
      case 'standing-march':
        hip=[-.09*alt*w,.84,0];break;
      case 'standing-leg-curl':
        hip=[-.085*t,.84,0];break;
      case 'standing-hip-extension':hip=[-.07*t,.84,0];lean=8;pelvis=5;break;
      case 'seated-calf-raise':
      case 'seated-extension':
        hip=[0,.49,0];box([0,.202,.042],[.46,.404,.37]);break;
      case 'plank-reach':
        hip=[-.055*alt*w,.389,-.05];lean=pelvis=72;break;
      case 'dumbbell-squat':
      case 'demo-bodyweight-squat':
        hip=[0,.844-.362*t,-.214*t];lean=34*t;pelvis=26*t;feet=.166;break;
      case 'hip-hinge':
        hip=[0,.826-.112*t,-.065-.205*t];lean=64*t;pelvis=54*t;break;
      case 'wall-sit':
        hip=[0,.735-.281*h,0];box([0,.79,-.172],[.7,1.58,.045]);break;
      case 'weighted-calf-raise':
      case 'calf-raise':hip=[0,.85+.078*t,.048*t];break;
      case 'single-leg-balance':hip=[-.093*alt*w,.844,0];break;
      case 'split-squat':hip=[0,.767-.33*t,-.012+.048*t];lean=9;pelvis=6;break;
      case 'ankle-rock':hip=[0,.749-.068*t,.038+.13*t];lean=12;pelvis=7;box([0,.83,.54],[.74,1.66,.018]);break;
      case 'single-leg-bridge':
      case 'demo-glute-bridge':
        lean=-90-28*h;pelvis=lean;
        hip=[0,.132+.247*h,.53*(cos(rad(28*h))-1)];head=xRot(-90);break;
      case 'dead-bug':hip=[0,.126,0];lean=pelvis=-90;break;
      case 'close-grip-push-up':
      case 'demo-push-up':{
        lean=pelvis=72+15*t;
        hip=[0,.148+.78*cos(rad(lean)),-.8+.78*sin(rad(lean))];break;
      }
      case 'bird-dog':hip=[0,.483,-.14];lean=pelvis=82;break;
      case 'side-plank':
        roll=54+18*h;hip=[.115,.134+.191*h,0];break;
      case 'wrist-flexion':hip=[0,.486,0];box([0,.204,-.025],[.46,.408,.38]);break;
    }
    const trunk=product(zRot(roll),xRot(lean)),hips=product(zRot(roll),xRot(pelvis));
    const local=(p,rot=trunk)=>add(hip,apply(rot,sub(p,origin)));
    set(0,trunk,origin,hip);set(1,hips,origin,hip);
    set(2,head||trunk,[0,1.488,0],local([0,1.488,0]));
    for(const s of [1,-1]){
      const arm=s===1?3:9,leg=arm+3;
      const H=[s*.087,.85,-.016],K=[s*.08,.434,-.032],A=[s*.074,.078,-.038];
      const S=[s*.173,1.38,-.029],E=[s*.216,1.104,-.038],W=[s*.26,.858,.014];
      const root=local(H,hips),shoulder=local(S);
      let ankle=[s*feet,.077,0],knee,foot=I,pole=[s*.05,0,1];
      let elbow,wrist,hand,elbowPole=[s*.22,-1,-.8],ref=[1,0,0];
      const armsForward=(a,b=a)=>{
        elbow=link(shoulder,a,.279);
        wrist=link(elbow,b,.255);
        hand=xRot(-b);
      };
      const dumbbell=(axis=[1,0,0])=>{
        const center=add(wrist,apply(hand,[0,-.071,.031]));
        const at=x=>add(center,mul(axis,x));
        stick(at(-.114),at(.114),.013);
        for(const d of [-1,1]) stick(at(d*.071),at(d*.112),.054);
      };
      switch(id){
        case 'hammer-curl':
          armsForward(4,9+122*t);
          elbow[0]=wrist[0]=s*.245;
          hand=product(hand,yRot(-s*90));dumbbell(apply(hand,[1,0,0]));break;
        case 'dumbbell-squat':
          pole=[s*.31,0,1];foot=yRot(s*13);
          armsForward(0);elbow[0]=wrist[0]=s*.31;
          hand=yRot(-s*90);dumbbell([0,0,1]);break;
        case 'seated-calf-raise':
          knee=link(root,90+9*t,.416);foot=xRot(30*t);
          ankle=add([s*.09,.01,.55],apply(foot,[0,.067,-.143]));
          armsForward(23,65);break;
        case 'flutter-kicks':{
          const a=106+11*s*sin(4*PI*phase);
          knee=link(root,a,.416);ankle=link(knee,a-3,.356);
          armsForward(75,88);hand=product(xRot(-90),yRot(180));break;
        }
        case 'lying-extension':
          ankle=[s*.123,.077,.535];armsForward(188,260-72*t);
          elbow[0]=wrist[0]=s*.21;dumbbell();break;
        case 'standing-hip-extension':
          if(s>0){knee=link(root,-27*t,.416);ankle=link(knee,-31*t,.356);foot=xRot(27*t);}
          armsForward(48,70);break;
        case 'band-pull-apart':{
          const a=rad(8+73*t),out=[s*sin(a),0,cos(a)];
          elbow=add(shoulder,mul(out,.279));wrist=add(elbow,mul(out,.255));
          hand=product(yRot(s*(8+73*t)),xRot(-90));
          const end=add(wrist,mul(out,.07));
          if(s===1)stick(end,[-end[0],end[1],end[2]],.009,5);
          break;
        }
        case 'dumbbell-curl':
          armsForward(4,9+122*t);
          elbow[0]=wrist[0]=s*.235;
          dumbbell();break;
        case 'triceps-kickback':
          armsForward(-60,18-78*t);
          elbow[0]=wrist[0]=s*.235;
          hand=product(hand,yRot(-s*90));
          dumbbell(apply(hand,[1,0,0]));break;
        case 'front-raise':
          armsForward(9+72*t,17+72*t);
          elbow[0]=wrist[0]=s*.212;
          hand=product(hand,yRot(180));
          dumbbell();break;
        case 'lateral-raise':{
          const a=12+75*t;
          elbow=add(shoulder,[s*.279*sin(rad(a)),-.279*cos(rad(a)),0]);
          wrist=add(elbow,[s*.25*sin(rad(a)),-.25*cos(rad(a)),.05]);
          hand=product(zRot(s*a),yRot(-s*90));
          dumbbell([0,0,1]);break;
        }
        case 'dumbbell-row':
          armsForward(4-81*t,8-8*t);
          elbow[0]=wrist[0]=s*.24;
          hand=product(hand,yRot(-s*90));
          dumbbell(apply(hand,[1,0,0]));break;
        case 'dumbbell-rdl':
          armsForward(18-15*t);
          wrist[0]=elbow[0]=s*.214;
          hand=product(hand,yRot(180));
          dumbbell();break;
        case 'floor-press':{
          ankle=[s*.123,.077,.535];
          const a=rad(-16+102*t);
          elbow=add(shoulder,[s*.211*cos(a),.279*sin(a),.182*cos(a)]);
          wrist=add(elbow,[-s*.024,.253,0]);
          hand=xRot(180);
          dumbbell();break;
        }
        case 'band-pulldown':{
          const a=rad(155-127*t);
          elbow=add(shoulder,[s*.258*sin(a),-.279*cos(a),.105*sin(a)]);
          wrist=add(elbow,[-s*.045,.238,.078]);
          hand=xRot(180);
          stick(add(wrist,[0,.07,0]),[0,2.13,.19],.008,5);break;
        }
        case 'reverse-lunge':{
          const step=Math.min(1,t*1.6);
          if(s<0){
            ankle=[s*.11,.077+.073*step+.07*sin(PI*step),-.68*step];
            foot=xRot(60*step);
          }
          armsForward(10,110);break;
        }
        case 'single-leg-bridge':
          if(s>0) ankle=[s*.127,.077,.535];
          else { knee=link(root,146-27*h,.416);ankle=link(knee,146-27*h,.356);foot=xRot(-30); }
          armsForward(75,88);hand=product(xRot(-90),yRot(180));break;
        case 'standing-leg-curl':
          if(s>0){knee=link(root,0,.416);ankle=link(knee,-88*t,.356);foot=xRot(86*t);}
          armsForward(55,75);break;
        case 'seated-extension':
          knee=link(root,90,.416);
          ankle=link(knee,s>0?86*t:0,.356);
          foot=xRot(s>0?-86*t:0);
          armsForward(25,63);break;
        case 'plank-reach':
          ankle=[s*.18,.148,-.78];foot=xRot(68);
          if(s===alt){
            armsForward(105*w);
            hand=product(xRot(-90),yRot(180));
          }else{
            wrist=[s*.173,.041,.45];elbowPole=[s*.2,0,-1];hand=product(xRot(-90),yRot(180));
          }
          break;
        case 'standing-march':
          if(s===alt){knee=link(root,85*w,.416);ankle=link(knee,0,.356);}
          armsForward(4-s*alt*31*w,77-s*alt*32*w);break;
        case 'heel-slide':
          ankle=[s*.116,.073,s>0?.756-.357*t:.756];
          foot=xRot(s>0?-86+59*t:-86);
          armsForward(75,88);hand=product(xRot(-90),yRot(180));break;
        case 'demo-bodyweight-squat':
          pole=[s*.31,0,1];foot=yRot(s*13);armsForward(20+68*t,32+60*t);break;
        case 'hip-hinge': armsForward(4,9);break;
        case 'wall-sit': ankle[2]=.398;armsForward(65,96);break;
        case 'split-squat':
          if(s>0) ankle[2]=.34;
          else {ankle=[s*.1,.148,-.372];foot=xRot(59);}
          armsForward(15,124);break;
        case 'ankle-rock':
          if(s>0) ankle[2]=.269;
          else {ankle=[s*.105,.138,-.23];foot=xRot(46);}
          wrist=[s*.196,1.235,.49];hand=product(xRot(180),yRot(180));break;
        case 'weighted-calf-raise':
        case 'calf-raise':
          if(id==='weighted-calf-raise'){
            armsForward(0);elbow[0]=wrist[0]=s*.265;
            hand=yRot(-s*90);dumbbell([0,0,1]);
          }
          foot=xRot(36*t);
          ankle=add([s*feet,.01,.143],apply(foot,[0,.067,-.143]));break;
        case 'single-leg-balance':
          if(s===alt){knee=link(root,49*w,.416);ankle=link(knee,-28*w,.356);}
          break;
        case 'demo-glute-bridge':
          ankle=[s*.123,.077,.535];armsForward(75,88);hand=product(xRot(-90),yRot(180));break;
        case 'dead-bug':{
          const reach=s===alt?w:0;
          knee=link(root,180-77*reach,.416);
          ankle=link(knee,90+9*reach,.356);
          foot=xRot(0);
          armsForward(180+(s===-alt?77*w:0));break;
        }
        case 'close-grip-push-up':
        case 'demo-push-up':
          ankle=[s*.09,.148,-.8];foot=xRot(68);
          const narrow=id==='close-grip-push-up';
          wrist=[s*(narrow?.14:.246),.041,.5];elbowPole=[s*(narrow?.18:.65),.05,-1];
          hand=product(xRot(-90),yRot(180));break;
        case 'bird-dog':{
          const reach=s===alt?w:0;
          knee=link(root,-90*reach,.416);
          ankle=link(knee,-90-.5*reach,.356);foot=xRot(177-82*reach);
          armsForward(s===-alt?90*w:0);
          hand=product(xRot(-90),yRot(180));
          break;
        }
        case 'side-plank':
          ankle=[.86,.057+(s+1)*.056,0];
          knee=add(root,mul(sub(ankle,root),.54));
          foot=zRot(90);
          if(s<0){
            elbow=[-.46,.042,0];wrist=add(elbow,[0,0,.255]);hand=product(xRot(-90),yRot(180));
          }else{
            elbow=add(shoulder,[.278,.012,0]);wrist=add(elbow,[.252,.012,0]);hand=zRot(90);
          }
          break;
        case 'band-row':
          wrist=[s*.19,1.226-.112*t,.489-.392*t];
          elbowPole=[s*.23,-1,-.85];
          stick(add(wrist,[0,0,.074]),[0,1.19,1.015],.009,5);hand=xRot(-90);break;
        case 'single-arm-press':
        case 'standing-press':{
          if(id==='single-arm-press'&&s<0)break;
          const a=63+112*t;
          elbow=add(shoulder,[s*.279*sin(rad(a)),-.279*cos(rad(a)),.045*(1-t)]);
          wrist=add(elbow,[-s*.044*(1-t),.25,.012]);
          hand=zRot(s*180);
          const weight=add(wrist,[0,.061,0]);
          const at=x=>add(weight,[x,0,0]);
          stick(at(-.13),at(.13),.015);
          for(const d of [-1,1]) stick(at(d*.074),at(d*.128),.065);
          break;
        }
        case 'wrist-flexion':
          ankle=[s*.135,.077,.402];elbow=add(shoulder,[s*.045,-.275,0]);
          wrist=add(elbow,[0,0,.255]);hand=xRot(-72-64*t);
          box([s*.22,elbow[1]-.074,.1],[.14,.056,.28]);
          box([s*.22,(elbow[1]-.102)/2,.1],[.06,elbow[1]-.102,.06]);break;
      }
      if(!wrist){
        elbow=add(shoulder,[s*.061,-.27,.018]);
        wrist=add(elbow,[s*.028,-.249,.055]);
      }
      knee??=joint(root,ankle,.416,.356,pole);
      elbow??=joint(shoulder,wrist,.279,.255,elbowPole);
      if(id==='lateral-raise'){
        const a=12+75*t;
        set(arm,zRot(s*(a-9)),S,shoulder);
        set(arm+1,zRot(s*(a-10)),E,elbow);
      }else if(id==='standing-press'||(id==='single-arm-press'&&s>0)){
        const r=zRot(s*(63+112*t-9));
        set(arm,r,S,shoulder);set(arm+1,zRot(s*(180-9*t)),E,elbow);
      }else{
        segment(arm,S,E,shoulder,elbow,ref);
        segment(arm+1,E,W,elbow,wrist,ref);
      }
      set(arm+2,hand||I,W,wrist);
      const lateral=id==='side-plank'?[0,1,0]:[1,0,0];
      segment(leg,H,K,root,knee,lateral);
      segment(leg+1,K,A,knee,ankle,lateral);
      set(leg+2,foot,A,ankle);
    }
    set(15,I,[0,0,0],[0,0,0]);
    return {bones:bones.flat(),props};
  }
  // Parametric movements for the expanded catalogue. The catalogue explicitly
  // selects supported combinations of posture, movement, resistance and side.
  function variantPose(config,phase){
    const {pattern,position,style,load,mode}=config;
    const cycle=mode==='a'?phase*2:phase;
    const t=(config.timing==='hold'?hold(cycle):ease(cycle))*(config.range??1);
    const side=mode==='a'&&phase>=.5?-1:1;
    const active=s=>mode==='b'||s===side;
    const amount=s=>active(s)?t:0;
    const equipped=s=>mode!=='s'||s===side;
    const props=[],bones=[],hands=[],armParts=[],freeWeights=[];
    const stick=(a,b,r,type=3)=>props.push([a,b,r,type]);
    const box=(p,size,r=I)=>props.push([p,size,0,4,r]);
    const set=(i,r,from,to)=>{
      bones[i]=[...transpose(r).flatMap(col=>[...col,0]),...sub(to,apply(r,from)),1];
    };
    const segment=(i,base,tip,start,end)=>{
      const ref=Math.abs(unit(sub(end,start))[0])>.9?[0,0,1]:[1,0,0];
      set(i,product(frame(sub(end,start),ref),transpose(frame(sub(tip,base),ref))),base,start);
    };
    const sphere=(p,r,type=3)=>stick(add(p,[0,-r*.45,0]),add(p,[0,r*.45,0]),r,type);
    const bench=(center,size,rotation=I)=>{
      box(center,size,rotation);
      box([0,Math.max(.09,center[1]-.23),center[2]],[.16,.22,.27]);
    };
    const weight=(center,axis,type)=>{
      const at=x=>add(center,mul(axis,x));
      if(type==='K'){
        stick(at(-.055),at(.055),.014);
        sphere(add(center,[0,-.076,0]),.071);
        for(const d of [-1,1]) stick(at(d*.05),add(at(d*.045),[0,-.061,0]),.014);
      }else if(type==='B'){
        stick(at(-.7),at(.7),.015);
        for(const d of [-1,1]) stick(at(d*.55),at(d*.64),.145);
      }else if(type==='P'){
        stick(at(-.028),at(.028),.145);
      }else{
        stick(at(-.114),at(.114),.013);
        for(const d of [-1,1]) stick(at(d*.071),at(d*.112),.054);
      }
    };
    let hip=[0,.85,0],lean=0,pelvis=0,roll=0,yaw=0,feet=.105,head,pelvisRoll=0;
    const legLoad=['legcurl','legextension','hip','legraise','bird'].includes(pattern);
    const lower=['squat','lunge','hinge','stepup','calf','bridge'].includes(pattern);
    const upperLoad=['curl','press','raise','extension','kickback','chestpress','fly','row',
      'upright','pulldown','straightpull','shrug','rotation','wrist'];
    const seat=position==='seat',quadruped=position==='quad';
    const anchor=(s)=>{
      if(pattern==='pulldown'||pattern==='straightpull'||(pattern==='extension'&&style==='pushdown'))
        return [s*.18,position==='kneel'?1.65:2.05,.48];
      if(pattern==='extension'&&style==='overhead') return [s*.13,.09,-.36];
      if(pattern==='row'||pattern==='kickback') return [s*.2,position==='seat'?.78:pattern==='kickback'?.45:1.16,.92];
      if(['chestpress','fly'].includes(pattern)) return [s*.65,seat?.95:1.27,-.53];
      if(pattern==='rotation') return [style==='internal'?s*.82:-s*.65,seat?.77:1.12,.08];
      if(pattern==='hip') return style==='adduction'?[s*.74,.07,.02]:
        [style==='abduction'?-s*.38:s*.11,.07,style==='flexion'?-.66:.65];
      if(pattern==='pallof') return [-side*.80,hip[1]+.38,.05];
      if(pattern==='legcurl') return [s*.11,.08,position==='prone'?-1.12:.53];
      if(pattern==='legextension') return [s*.1,.08,-.14];
      if(pattern==='raise'&&style==='rear') return [s*.25,.22,.46];
      if(pattern==='crunch') return [s*.15,.18,-.7];
      if(pattern==='sidebend') return [-side*.75,.04,0];
      if(pattern==='hinge'&&load==='C') return [0,.08,.72];
      if(load==='C'){
        if(pattern==='raise'&&(style==='lateral'||style==='scaption')) return [-s*.48,.08,.25];
        return [s*.18,.08,.65];
      }
      return [s*.12,.025,position==='seat'?.43:.02];
    };
    if(seat){
      hip=[0,.49,0];
      bench([0,.20,.01],[.46,.40,.42]);
    }else if(position==='hinge'){
      hip=[0,.75,-.19];lean=58;pelvis=46;
    }else if(position==='supine'){
      hip=[0,.128,0];lean=pelvis=-90;
    }else if(position==='bench'||position==='incline'){
      hip=[0,.54,0];lean=pelvis=position==='incline'?-55:-90;
      if(pattern==='bridge'){
        hip=[0,.16+.28*t,.02];lean=pelvis=-54-36*t;
        bench([0,.24,-.54],[.38,.36,.78]);
      }else if(position==='incline'){
        bench([0,.377,.02],[.38,.09,.38]);
        bench([0,.67,-.29],[.38,.68,.085],xRot(-47));
      }else bench([0,.38,-.16],[.38,.075,1.05]);
    }else if(position==='chestbench'){
      hip=[0,.63,-.13];lean=pelvis=58;
      // The top face belongs against the anterior chest, rather than
      // intersecting the torso along its centreline.
      const rotation=xRot(58);
      const pad=add(hip,apply(rotation,[0,.405,.186]));
      box(pad,[.30,.40,.075],rotation);
      const support=add(pad,apply(rotation,[0,0,.045]));
      box([0,support[1]/2,support[2]],[.085,support[1],.10]);
      box([0,.035,support[2]],[.37,.07,.22]);
    }else if(position==='prone'){
      hip=[0,.14,0];lean=pelvis=90;
    }else if(position==='side'){
      hip=[0,.16,0];roll=90;
    }else if(quadruped){
      hip=[0,.48,-.17];lean=pelvis=86;
    }else if(position==='kneel'){
      hip=[0,.49,0];
    }else if(position==='halfkneel'){
      hip=[-.025*side,.49,0];
    }else if(position==='floorseat'){
      hip=[0,.14,0];
    }else if(position==='wall'){
      const behind=['wallhold','wallSlide','toeRaise'].includes(pattern)||style==='wallSlide';
      box([0,.95,behind?-.21:.57],[.92,1.90,.04]);
    }

    switch(pattern){
      case 'squat':{
        feet=style==='wide'?.25:style==='narrow'?.075:.16;
        const depth=style==='box'?.31:.36;
        hip=[0,.845-depth*t,-.21*t];
        lean=(style==='front'||style==='goblet'?19:33)*t;pelvis=25*t;
        if(style==='box') bench([0,.235,-.32],[.41,.4,.36]);
        break;
      }
      case 'lunge':
        if(style==='lateral'){
          hip=[side*.24*t,.845-.235*t,-.11*t];lean=24*t;pelvis=17*t;
        }else if(style==='split'){
          hip=[0,.767-.33*t,-.01+.045*t];lean=9;pelvis=6;
        }else{
          hip=[0,.84-.34*t,(style==='forward'?.28:-.24)*Math.min(1,t*1.6)];lean=9*t;pelvis=6*t;
        }
        break;
      case 'hinge':{
        const lift=style==='deadlift'||style==='sumo'?1-t:t;
        const squat=style==='deadlift'||style==='sumo';
        hip=[style==='single'?-side*.075*t:0,.84-(squat?.28:.12)*lift,-.21*lift];
        lean=(style==='single'?66:squat?53:64)*lift;pelvis=lean*.87;
        if(style==='sumo') feet=.245;
        break;
      }
      case 'stepup':
        hip=[-.025*side*(1-t),.844+.24*t,.38*t];
        bench([0,.125,.43],[.57,.25,.40]);break;
      case 'calf':
        if(!seat) hip=[mode==='s'?side*.065:0,.85+(position==='step'?.16:0)+.078*t-(style==='bent'?.10:0),.04*t];
        if(position==='step') box([0,.08,.18],[.52,.16,.30]);
        break;
      case 'bridge':
        if(style==='standard'){
          lean=pelvis=-90-28*t;hip=[0,.132+.247*t,.53*(cos(rad(28*t))-1)];head=xRot(-90);
        }else if(style==='march'){
          lean=pelvis=-118;hip=[0,.379,-.062];head=xRot(-90);
        }
        break;
      case 'wallhold':
        feet=style==='wide'?.22:.13;
        hip=[style==='single'?side*.045*t:0,.835-.30*t,-.04];
        break;
      case 'pullup':
        hip=[0,.97+.30*t,0];stick([-.58,2.025,0],[.58,2.025,0],.025);
        break;
      case 'crunch':
        if(style==='reverse'){hip=[0,.13+.065*t,0];pelvis=-90-14*t;}
        else{lean=-90+27*t;pelvis=-90;}
        break;
      case 'pushup':
      case 'plankhold':{
        if(quadruped&&style==='scapPush'){
          hip=[0,.48,-.17];lean=pelvis=84+t;break;
        }
        const knees=['knees','kneeForearm'].includes(style),incline=style==='incline',decline=style==='decline';
        lean=pelvis=pattern==='pushup'?72+15*t:72;
        const length=knees?.43:.78,base=decline?.398:knees?.07:.148;
        const z=decline?-.78:knees?-.48:-.8;
        if(incline){lean=pelvis=55+(pattern==='pushup'?14*t:0);box([0,.18,.53],[.58,.36,.48]);}
        if(decline){lean=pelvis=pattern==='pushup'?84+13*t:84;box([0,.125,-.83],[.58,.25,.43]);}
        if(pattern==='pushup'&&style==='wide')lean=pelvis=74+13*t;
        if(style==='longLever')lean=pelvis=74;
        if(style==='forearm'||style==='kneeForearm') lean=pelvis=87;
        if(style==='scapPush') lean=pelvis=72+t;
        hip=[0,base+length*cos(rad(lean)),z+length*sin(rad(lean))];break;
      }
      case 'mobility':
        if(style==='catcow'){lean=86+15*sin(phase*2*PI);pelvis=86-8*sin(phase*2*PI);}
        if(style==='thoracic') yaw=side*45*t;
        if(['calfStretch','soleusStretch'].includes(style)){
          hip=[0,.80-.08*t,.10+.13*t];lean=10+12*t;pelvis=8*t;
        }
        if(['legSwingFront','legSwingSide'].includes(style)) hip=[-.075*side,.84,0];
        if(['hipFlexorStretch','hipFlexorReach'].includes(style)){
          if(position==='halfkneel') hip=[-.025*side,.49,.10*t];
          else hip=[0,.77-.045*t,.065+.08*t];
        }
        if(['rockback','childPose','adductorRock'].includes(style)){
          hip=[0,.48-(style==='childPose'?.29:.20)*t,-.17-.26*t];lean=pelvis=86+8*t;
        }
        if(style==='hamstringStretch'&&position!=='supine'){
          lean=position==='stand'?38*t:24*t;pelvis=lean*.65;
          if(position==='stand') hip=[0,.82-.08*t,-.09*t];
        }
        if(style==='quadStretch'&&position==='stand') hip=[-.07*side,.84,0];
        if(style==='figureFour'&&seat){lean=21*t;pelvis=13*t;}
        if(style==='trunkRoll') pelvisRoll=side*32*t;
        if(style==='openBook') roll=90-43*t;
        if(style==='wallSlide') hip=[0,.85,.025];
        if(style==='wristStretchExt'&&quadruped){hip=[0,.48,-.17+.12*t];lean=pelvis=83;}
        break;
      case 'sidebend':
        roll=side*22*t;break;
      case 'balance':
        if(style==='tandem') hip=[0,.83,0];
        else if(['reachFront','reachSide','reachBack'].includes(style)){
          hip=[-.07*side,.84-.13*t,-.095*t];lean=18*t;pelvis=13*t;
        }else if(['singleLoad','singleOverhead'].includes(style)){
          hip=[-.075*side*t,.84,0];
        }else if(['stepDown','lateralStepDown','hipHike'].includes(style)){
          const lateral=style!=='stepDown';
          box([0,.11,.08],[lateral?.45:.60,.22,.46]);
          hip=[-.085*side,.85+.22-(style==='hipHike'?.035:.18)*t,.05];
          if(style==='hipHike') pelvisRoll=side*8*t;
          lean=style==='hipHike'?0:13*t;pelvis=lean*.5;
        }else if(style==='stepKnee'){
          box([0,.125,.43],[.57,.25,.40]);
          hip=[side*.035*t,.844+.24*t,.38*t];
        }
        break;
      case 'deadbug':hip=[0,.128,0];lean=pelvis=-90;break;
      case 'bear':
        hip=[0,.50+.06*(style==='hold'?t:1),-.17];lean=pelvis=86;break;
      case 'sideplank':{
        const knees=style==='knees',lift=style==='dip'?1-t:config.timing==='hold'?t:1;
        roll=58+18*lift;hip=[.12,(knees?.12:.16)+.20*lift,0];break;
      }
      case 'hollow':
        hip=[0,.128,0];lean=-90+20*t;pelvis=-90;break;
      case 'carry':
        if(config.timing!=='hold') hip=[0,.846+.024*Math.abs(sin(phase*2*PI)),0];
        break;
      case 'aerobic':{
        if(['jog','highKnees','buttKicks'].includes(style)) hip[1]+=.055*Math.abs(sin(phase*2*PI));
        if(['jack','sealJack','pogo','rope'].includes(style)) hip[1]+=.105*Math.abs(sin(phase*(style==='rope'?PI:2*PI)));
        if(['stepTouch','skater','shuffle','stepJack'].includes(style)&&!seat){
          hip[0]=side*.20*t;hip[1]-=style==='shuffle'?.16:style==='skater'?.15*t:.045*t;lean=style==='skater'?20*t:7*t;
        }
        if(['squatReach','squatPress','squatJump'].includes(style)){
          feet=.16;hip=[0,.844-.30*t+(style==='squatJump'?.12*Math.max(0,cos(phase*2*PI)):0),-.18*t];
          lean=27*t;pelvis=22*t;
        }
        if(style==='boxing') yaw=side*20*t;
        if(style==='toeTap') box([0,.075,.39],[.57,.15,.32]);
        break;
      }
      case 'breath':{
        // Position reference for a respiratory exercise. The separate cutaway
        // illustrates diaphragm and rib motion; this pose shows the setup.
        if(style==='wall'){
          hip=[0,.85,.025];box([0,.95,-.22],[.80,1.90,.04]);
        }else if(style==='supported'){
          lean=23;pelvis=12;hip=[0,.49,-.035];
        }else if(style==='ninety'){
          box([0,.275,.35],[.43,.44,.55]);
        }else if(style==='child'){
          hip=[0,.245,-.34];lean=pelvis=94;
        }else if(style==='pelvicTilt'){
          pelvis=-90-9*t;hip=[0,.128+.012*t,0];lean=-90;
        }else if(style==='bridge'){
          lean=pelvis=-90-25*t;hip=[0,.132+.22*t,.53*(cos(rad(25*t))-1)];head=xRot(-90);
        }else if(style==='squat'){
          feet=.16;hip=[0,.845-.29*t,-.17*t];lean=26*t;pelvis=21*t;
        }else if(style==='sitStand'){
          hip=[0,.49+.355*t,.04];lean=22*sin(PI*t);pelvis=lean*.65;
        }else if(style==='sideReach') roll=-16*t;
        else if(style==='openBook') roll=90-43*t;
        break;
      }
    }
    const torso=product(yRot(yaw),product(zRot(roll),xRot(lean)));
    const hips=product(zRot(pattern==='sideplank'?roll:position==='side'?90:pelvisRoll),xRot(pelvis));
    const local=(p,rotation=torso)=>add(hip,apply(rotation,sub(p,origin)));
    set(0,torso,origin,hip);set(1,hips,origin,hip);
    set(2,head||torso,[0,1.488,0],local([0,1.488,0]));
    for(const s of [1,-1]){
      const arm=s===1?3:9,leg=arm+3,x=amount(s);
      const H=[s*.087,.85,-.016],K=[s*.08,.434,-.032],A=[s*.074,.078,-.038];
      const S=[s*.173,1.38,-.029],E=[s*.216,1.104,-.038],W=[s*.26,.858,.014];
      const root=local(H,hips),shoulder=local(S);
      let knee,ankle=[s*feet,.077,0],foot=I,pole=[s*.08,0,1];
      let elbow,wrist,hand,elbowPole=[s*.24,-1,-.8],holdLoad=equipped(s);
      const arms=(a,b=a,width=.23)=>{
        elbow=link(shoulder,a,.279);wrist=link(elbow,b,.255);
        elbow[0]=wrist[0]=s*width;hand=xRot(-b);
      };
      const armVector=(direction,bend=direction)=>{
        elbow=add(shoulder,mul(unit(direction),.279));
        wrist=add(elbow,mul(unit(bend),.255));
      };
      const reach=(p,bend=elbowPole)=>{
        const delta=sub(p,shoulder);
        wrist=add(shoulder,mul(unit(delta),Math.min(.532,length(delta))));
        elbowPole=bend;
        elbow=joint(shoulder,wrist,.279,.255,bend);
      };
      const thigh=(a,b=a)=>{
        knee=link(root,a,.416);ankle=link(knee,b,.356);foot=xRot(-b);
      };
      if(seat){knee=link(root,90,.416);ankle=link(knee,0,.356);}
      if(position==='supine'||position==='bench'||position==='incline'){
        ankle=[s*.125,.077,.53];
        arms(75,88);holdLoad=equipped(s);
      }
      if(position==='prone'){
        thigh(-90);foot=xRot(90);arms(143,102);
      }
      if(position==='side'){
        knee=add(root,[.416,0,0]);ankle=add(knee,[.356,0,0]);foot=zRot(90);
        if(s<0) reach([-.32,.045,.30]);else reach([-.03,.22,.21]);
      }
      if(position==='kneel'||quadruped){
        knee=link(root,0,.416);ankle=link(knee,-90,.356);foot=xRot(90);
        if(quadruped){reach([s*.18,.04,.36]);hand=product(xRot(-90),yRot(180));}
      }
      if(position==='halfkneel'){
        if(s===side) ankle=[s*.13,.077,.46];
        else {knee=[s*.10,.075,-.12];ankle=[s*.10,.075,-.47];foot=xRot(90);}
      }
      if(position==='floorseat'){
        knee=link(root,90,.416);ankle=link(knee,90,.356);foot=xRot(-90);
      }
      switch(pattern){
        case 'curl':{
          const base=position==='incline'?-20:4;
          arms(base,9+122*x);
          if(style==='neutral') hand=product(hand,yRot(-s*90));
          if(style==='reverse') hand=product(hand,yRot(180));
          break;
        }
        case 'press':{
          const a=rad((style==='neutral'?41:63)+(style==='neutral'?132:111)*x);
          armVector([s*sin(a),-cos(a),style==='neutral'?.30*(1-x):.10*(1-x)],[0,1,.04]);
          hand=style==='neutral'?product(zRot(s*180),yRot(-s*90)):zRot(s*180);
          break;
        }
        case 'raise':{
          if(style==='front'){arms(7+78*x,14+76*x,load==='P'?.13:.23);hand=product(hand,yRot(180));}
          else{
            const a=rad(8+78*x);
            armVector([s*sin(a),-cos(a),style==='scaption'?.48*sin(a):0],[s*sin(a+.035),-cos(a+.035),.10]);
            if(style==='rear') hand=product(frame(sub(wrist,elbow),[0,0,1]),yRot(s*90));
          }
          break;
        }
        case 'extension':
          if(style==='overhead') arms(172,267-87*x,.205);
          else if(style==='lying') arms(180+(position==='incline'?12:0),260-80*x,.205);
          else arms(0,91-91*x);
          break;
        case 'kickback':
          arms(-57,16-73*x);hand=product(hand,yRot(-s*90));break;
        case 'chestpress':{
          const push=apply(torso,[0,0,1]);
          const spread=style==='neutral'?.17:.245;
          const start=add(shoulder,[s*spread,-.13*cos(rad(lean)),.02]);
          const target=add(add(shoulder,mul(push,.50)),[s*.03,0,0]);
          reach(add(mul(start,1-x),mul(target,x)),[s*(style==='neutral'?.3:1),-.1,-.3]);
          hand=style==='neutral'?product(frame(sub(wrist,elbow)),yRot(-s*90)):frame(sub(wrist,elbow));
          break;
        }
        case 'fly':{
          const a=rad(78*(1-x)+5);
          const forward=apply(torso,[0,0,1]);
          const dir=add([s*sin(a),0,0],mul(forward,cos(a)));
          armVector(dir,add(mul(dir,.9),mul(forward,.14)));
          break;
        }
        case 'row':
          if(position==='hinge'||position==='chestbench'){
            const wide=style==='wide';
            const start=add(shoulder,[s*.105,-.485,.035]);
            const end=local([s*(wide?.41:.275),wide?1.25:1.13,.155]);
            reach(add(mul(start,1-x),mul(end,x)),[s*(wide?.9:.28),-.15,-1]);
          }else{
            const start=add(shoulder,[s*.025,-.13,.48]);
            const end=add(shoulder,[s*(style==='wide'?.27:.025),-.18,.06]);
            reach(add(mul(start,1-x),mul(end,x)),[s*(style==='wide'?1:.2),-.36,-1]);
          }
          hand=frame(sub(wrist,elbow));
          if(style==='wide') hand=product(hand,yRot(180));
          else hand=product(hand,yRot(-s*90));
          break;
        case 'upright':
          reach(add(shoulder,[s*.055,-.50+.32*x,.15]),[s*1,-.15,0]);
          hand=product(frame(sub(wrist,elbow)),yRot(180));break;
        case 'pulldown':
        case 'pullup':{
          const width=style==='wide'?.31:.20;
          if(pattern==='pullup'){
            reach([s*width,1.97,-.01],[s*.75,-1,.12]);
            thigh(0,-12);
          }else{
            const a=rad(165-131*x);
            armVector([s*sin(a)*(style==='wide'?1:.55),-cos(a),.16],[0,1,.15]);
          }
          hand=style==='under'?zRot(s*180):product(zRot(s*180),yRot(180));
          break;
        }
        case 'straightpull':
          arms(144-144*x,150-146*x);hand=product(hand,yRot(180));break;
        case 'shrug':
          arms(0);elbow[1]+=.055*x;wrist[1]+=.055*x;
          hand=yRot(-s*90);
          // Raise the upper-arm anchor with the shoulder girdle.
          shoulder[1]+=.055*x;break;
        case 'rotation':{
          if(position==='side'){
            elbow=add(shoulder,[.275,0,0]);
            const a=rad(5+78*x);
            wrist=add(elbow,[0,.255*sin(a),.255*cos(a)]);
          }else{
            elbow=add(shoulder,[s*.04,-.273,0]);
            const a=rad(style==='internal'?72-97*x:-22+95*x);
            wrist=add(elbow,[s*.255*sin(a),0,.255*cos(a)]);
          }
          break;
        }
        case 'wrist':
          elbow=add(shoulder,[s*.025,-.273,.04]);
          wrist=add(elbow,[0,-.06,.247]);
          hand=style==='flexion'?xRot(-72-55*x):product(xRot(-98+55*x),yRot(180));
          break;
        case 'squat':
          foot=yRot(s*(style==='wide'?28:12));pole=[s*.30,0,1];
          break;
        case 'wallhold':
          ankle=[s*feet,.077,.37];
          pole=[s*.12,0,1];
          if(style==='single'&&s!==side){
            knee=link(root,82,.416);ankle=link(knee,55*t,.356);foot=xRot(-55*t);
          }
          if(load==='P') reach([s*.10,hip[1]+.37,.15]);
          else if(load==='N') arms(20,88);
          else{arms(0,8,.27);hand=yRot(-s*90);}
          break;
        case 'lunge':{
          const step=Math.min(1,t*1.6);
          if(style==='split'){
            ankle=[s*.105,s===side?.077:.148,s===side?.34:-.372];
            if(s!==side)foot=xRot(59);
          }else if(active(s)){
            if(style==='lateral') ankle=[s*(.105+.50*step),.077+.08*sin(PI*step),0];
            else{
              ankle=[s*.105,.077+.07*sin(PI*step)+(style==='reverse'?.071*step:0),(style==='reverse'?-.68:.65)*step];
              if(style==='reverse') foot=xRot(60*step);
            }
          }else if(style==='forward'&&t>.25){foot=xRot(55*t);ankle[1]+=.055*t;}
          break;
        }
        case 'hinge':
          if(style==='single'&&s===side){
            thigh(-66*t,-66*t);
          }
          if(style==='sumo'){foot=yRot(s*28);pole=[s*.44,0,1];}
          break;
        case 'stepup':{
          const progress=Math.min(1,s===side?t*2.7:Math.max(0,(t-.38)*1.62));
          ankle=[s*.12,.077+.25*progress+.08*sin(PI*progress),.43*progress];
          break;
        }
        case 'calf':
          if(seat){
            knee=link(root,90+9*x,.416);foot=xRot(30*x);
            ankle=add([s*.09,.01,.55],apply(foot,[0,.067,-.143]));
          }else if(mode==='s'&&!active(s)){
            thigh(15,-60);
          }else{
            foot=xRot(35*x);
            ankle=add([s*feet,.01+(position==='step'?.16:0),.143],apply(foot,[0,.067,-.143]));
          }
          break;
        case 'legcurl':
          if(position==='prone') thigh(-90,-90-85*x);
          else if(active(s)) thigh(0,-85*x);
          break;
        case 'legextension':
          knee=link(root,90,.416);ankle=link(knee,86*x,.356);foot=xRot(-86*x);
          break;
        case 'hip':
          if(style==='extension'){
            if(quadruped){thigh(-90*x,-90);foot=xRot(90);}
            else if(position==='prone') thigh(-90-12*x,-90-12*x);
            else if(active(s)) thigh(-26*x,-30*x);
          }else if(style==='abduction'&&active(s)){
            const direction=position==='side'?[cos(rad(33*x)),sin(rad(33*x)),0]:[s*sin(rad(32*x)),-cos(rad(32*x)),0];
            knee=add(root,mul(direction,.416));ankle=add(knee,mul(direction,.356));
          }else if(style==='flexion'&&active(s)){
            thigh((seat?90:0)+64*x,seat?0:10*x);
          }else if(style==='adduction'){
            if(position==='side'){
              if(s<0){
                const dir=[cos(rad(22*t)),sin(rad(22*t)),0];
                knee=add(root,mul(dir,.416));ankle=add(knee,mul(dir,.356));
              }else{
                knee=add(root,[.20,.12,.32]);ankle=[.38,.075,.36];
              }
            }else if(active(s)){
              const dir=[-s*.30*x,-1,.10*x];
              knee=add(root,mul(unit(dir),.416));ankle=add(knee,mul(unit(dir),.356));
            }
          }
          break;
        case 'bridge':
          if(style==='march'&&active(s)){
            thigh(90+58*x,10+30*x);
          }else if(mode==='s'&&!active(s)) thigh(146-22*t);
          else ankle=[s*.123,.077,.535];
          break;
        case 'pushup':
        case 'plankhold':{
          if(quadruped&&style==='scapPush'){
            knee=[s*.09,.065,-.17];ankle=[s*.09,.075,-.50];
            shoulder[1]+=.02*t;
            reach([s*.18,.04,.36]);hand=product(xRot(-90),yRot(180));break;
          }
          const width=style==='wide'?.32:.19;
          ankle=[s*(style==='tap'?.18:.10),style==='decline'?.398:.148,-.8];foot=xRot(68);
          if(['knees','kneeForearm'].includes(style)){knee=[s*.10,.065,-.48];ankle=[s*.10,.07,-.835];foot=xRot(90);}
          const support=style==='incline'?.40:.04;
          if(['forearm','kneeForearm'].includes(style)){
            elbow=[s*.17,.05,.27];wrist=[s*.17,.045,.51];
          }else{
            reach([s*width,support,style==='longLever'?.64:.50],[s*.5,0,-1]);
            if(style==='tap'&&active(s)){
              const target=add(local([-s*.15,1.35,-.015]),[0,.05,.03]);
              reach(add(mul(wrist,1-x),mul(target,x)),[s*.75,-1,0]);
            }
          }
          hand=product(xRot(-90),yRot(180));
          if(style==='climber'&&active(s)){
            thigh(0+82*x,-84);foot=xRot(84);
          }else if(style==='crossClimber'&&active(s)){
            knee=add(root,[-s*.16*x,-.29*(1-x)-.12*x,.34*x-.28*(1-x)]);
            ankle=add(knee,[s*.04,-.04,-.35]);foot=xRot(82);
          }else if(style==='legLift'&&active(s)){
            thigh(-95-12*x);foot=xRot(88);
          }else if(style==='sideStep'||style==='plankJack'){
            ankle[0]=s*(.10+.24*x);
            if(style==='plankJack') ankle[1]+=.08*sin(PI*x);
          }else if(style==='scapPush'){
            shoulder[1]+=.012*t;
            reach([s*.19,.04,.50],[s*.1,.08,-1]);
          }
          break;
        }
        case 'crunch':
          if(style==='reverse'){thigh(173+22*t,88+32*t);}
          else{
            const target=local([-s*.10,1.30,.09]);
            reach(target,[s*.75,-.4,0]);ankle=[s*.12,.077,.53];
          }
          break;
        case 'legraise':
          if(style==='straight') thigh(92+75*x,92+75*x);
          else thigh(105+66*x,12+45*x);
          arms(75,90);break;
        case 'bird':
          if(style!=='armOnly'&&active(s)) thigh(-90*x,-90);
          if(style!=='legOnly'&&(style==='sameSide'||style==='armOnly'?active(s):!active(s))){
            arms(90*t,90*t);hand=product(xRot(-90),yRot(180));
          }
          break;
        case 'deadbug':{
          const leg=active(s)&&style!=='armReach'?x:0;
          const reachArm=(style==='armReach'?active(s):style==='crossReach'&&!active(s))?t:0;
          if(style==='heelTap') thigh(178-79*leg,90-50*leg);
          else thigh(178-82*leg,90+9*leg);
          arms(180+73*reachArm);
          break;
        }
        case 'bear':{
          const hover=style==='hold'?t:1;
          knee=link(root,4,.416);ankle=add(knee,[0,-.045-.025*hover,-.35]);foot=xRot(74);
          reach([s*.18,.04,.36]);hand=product(xRot(-90),yRot(180));
          if(style==='tap'&&active(s)){
            const target=local([-s*.15,1.35,0]);
            reach(add(mul(wrist,1-x),mul(target,x)),[s*.75,-.6,0]);
          }
          if(style==='crawl'){
            if(active(s)){knee[2]+=.16*x;ankle[2]+=.16*x;ankle[1]+=.07*x;}
            else reach([s*.18,.04+.08*t,.36+.17*t]);
          }
          break;
        }
        case 'sideplank':{
          const knees=style==='knees';
          ankle=[knees?.61:.87,.057+(s+1)*.056,0];
          knee=knees?[.50,.075+(s+1)*.04,0]:add(root,mul(sub(ankle,root),.54));
          foot=zRot(90);
          if(s<0){elbow=[-.43,.045,0];wrist=add(elbow,[0,0,.255]);hand=product(xRot(-90),yRot(180));}
          else{
            armVector([0,1,.08]);hand=zRot(180);
            if(['legLift','star'].includes(style)){
              const dir=[cos(rad(24*t)),sin(rad(24*t)),0];
              knee=add(root,mul(dir,.416));ankle=add(knee,mul(dir,.356));
            }
          }
          break;
        }
        case 'hollow':
          if(style==='tuck'){thigh(105+50*t,18+61*t);arms(95,110);}
          else{thigh(91+25*t,91+25*t);arms(235,249);}
          break;
        case 'pallof':{
          const target=add(local([0,1.24,.05]),[s*.035,style==='overhead'?.24*t:0,.14+.32*t]);
          reach(target,[s*.8,-1,0]);
          hand=product(frame(sub(wrist,elbow)),yRot(-s*90));
          break;
        }
        case 'balance':{
          const free=s===side;
          if(style==='tandem'){
            ankle=[s*.024,.077,s===side?.16:-.12];pole=[s*.03,0,1];
          }else if(['reachFront','reachSide','reachBack'].includes(style)&&free){
            ankle=[s*(style==='reachSide'?.105+.40*x:.105),.077+.035*sin(PI*x),
              style==='reachFront'?.49*x:style==='reachBack'?-.49*x:0];
          }else if(['singleLoad','singleOverhead'].includes(style)&&free){
            thigh((style==='singleOverhead'?60:22)*x,-48*x);
          }else if(['stepDown','lateralStepDown','hipHike'].includes(style)){
            const lateral=style!=='stepDown';
            ankle=[s*.10,.297,.08];
            if(free){
              ankle=[s*(lateral?.31:.10),.28-(style==='hipHike'?.08:.20)*x,lateral?.08:.40];
            }
          }else if(style==='stepKnee'){
            if(free){
              const progress=Math.min(1,t*2.7);
              ankle=[s*.12,.077+.25*progress+.08*sin(PI*progress),.43*progress];
            }else if(t>.38){
              const lift=(t-.38)/.62;
              thigh(65*lift,-12*lift);
            }
          }
          if(load==='N'){
            if(style==='singleOverhead'&&free) arms(175*x,175*x);
            else arms(15,35);
          }else if(style==='singleOverhead'&&free) arms(175*x,175*x);
          else {arms(0,8,.27);hand=yRot(-s*90);}
          break;
        }
        case 'carry':{
          if(config.timing!=='hold'){
            const lift=Math.max(0,s*sin(phase*2*PI));
            thigh(28*lift,-37*lift);
          }
          if(style==='overhead'&&equipped(s)) arms(175,175);
          else if(style==='rack'&&equipped(s)) arms(22,166,.20);
          else if(style==='goblet') reach([s*.09,hip[1]+.41,.20]);
          else{arms(0,8,.27);hand=yRot(-s*90);}
          break;
        }
        case 'toeRaise':
          if(seat) {knee=link(root,90,.416);ankle=link(knee,0,.356);}
          foot=xRot(-24*x);
          ankle[1]=.077+.022*x;
          arms(5,12);break;
        case 'mobility':
          if(style==='hipcircle'&&active(s)){
            const angle=phase*(mode==='a'?4:2)*PI;
            const dir=[s*.35*(1-cos(angle)),-.90,.35*sin(angle)];
            knee=add(root,mul(unit(dir),.416));ankle=link(knee,-58,.356);
          }
          if(style==='thoracic'){
            if(quadruped&&active(s)) armVector([s*sin(rad(85*x)),-cos(rad(85*x)),0]);
            else if(!quadruped) arms(60,140);
          }
          if(style==='ankle') foot=xRot(-22+44*x);
          if(style==='armcircle'&&active(s)){
            const a=phase*2*PI;armVector([s*.90,.36*sin(a),.36*cos(a)]);
          }
          if(style==='shoulderroll'){
            const a=phase*2*PI;
            shoulder[1]+=.035*(1-cos(a));shoulder[2]+=.032*sin(a);
            arms(0,8);
          }
          if(style==='ankleCircle'){
            if(position==='supine') thigh(102,102);
            else if(active(s)){knee=link(root,90,.416);ankle=link(knee,22,.356);}
            if(active(s)){
              const a=cycle*2*PI;
              foot=product(zRot(14*sin(a)),xRot(18*cos(a)-7));
            }
          }
          if(['calfStretch','soleusStretch'].includes(style)){
            ankle=[s*.105,.077,s===side?-.49:.25];
            if(style==='soleusStretch'&&s===side) ankle[2]=-.35;
            reach([s*.18,1.20,.535]);
            hand=xRot(180);
          }
          if(style==='legSwingFront'&&active(s)){
            const a=42*sin(cycle*2*PI);
            thigh(a,a-9);foot=xRot(-a);
          }
          if(style==='legSwingSide'&&active(s)){
            const a=rad(28*(.45+sin(cycle*2*PI)));
            const dir=[s*sin(a),-cos(a),.12];
            knee=add(root,mul(unit(dir),.416));ankle=add(knee,mul(unit(dir),.356));
          }
          if(['legSwingFront','legSwingSide'].includes(style)&&position==='wall'){
            reach([s*.19,1.18,.54]);hand=xRot(180);
          }
          if(style==='hipRotation'){
            const a=rad((active(s)?28*sin(cycle*2*PI):0));
            knee=link(root,position==='supine'?175:90,.416);
            if(position==='supine') ankle=add(knee,[s*.356*sin(a),0,.356*cos(a)]);
            else ankle=add(knee,[s*.356*sin(a),-.356*cos(a),0]);
          }
          if(style==='butterfly'){
            const wide=.22+.12*t;
            knee=add(root,[s*wide,position==='supine'?.21*(1-t):.035,.25]);
            ankle=[s*.04,.077,.47];foot=product(yRot(s*56),xRot(-10));
            reach([s*.06,.24,.42],[s*.75,-1,0]);
          }
          if(['hipFlexorStretch','hipFlexorReach'].includes(style)){
            if(position==='stand'){
              ankle=[s*.115,s===side?.077:.145,s===side?.30:-.40];
              if(s!==side)foot=xRot(58);
            }
            if(style==='hipFlexorReach'&&s!==side) arms(155+20*t);
            else arms(15,35);
          }
          if(['rockback','childPose','adductorRock'].includes(style)){
            knee=[s*.10,.065,-.17];ankle=[s*.10,.07,-.52];foot=xRot(90);
            if(style==='adductorRock'&&active(s)){
              const dir=unit([s*.91,-.31,.03]);
              knee=add(root,mul(dir,.416));ankle=add(knee,mul(dir,.356));
            }
            reach([s*.18,.04,style==='childPose'?.46:.36]);hand=product(xRot(-90),yRot(180));
          }
          if(style==='hamstringStretch'){
            if(position==='supine'){
              if(active(s)) thigh(120+45*x,120+45*x);
              const target=link(local([side*.087,.85,-.016],hips),120+45*t,.35);
              reach(add(target,[s*.055,.045,.02]));
            }else if(active(s)){
              if(position==='stand'){
                ankle=[s*.12,.077,.41];foot=xRot(-20*x);
              }else{
                knee=link(root,90-10*x,.416);
                ankle=link(knee,position==='floorseat'?90:62*x,.356);foot=xRot(-25*x);
              }
              arms(30+18*x,36+18*x);
            }
          }
          if(style==='hamstringFloss'){
            if(active(s)) thigh(172,90+80*x);
            const target=link(local([side*.087,.85,-.016],hips),172,.31);
            reach(add(target,[s*.06,-.015,.035]));
          }
          if(style==='quadStretch'&&active(s)){
            if(position==='stand') thigh(-8,-105*x);
            else if(position==='prone') thigh(-90,-90-90*x);
            else{knee=add(root,[.40,0,0]);ankle=add(knee,[.35*cos(rad(143*x)),0,-.35*sin(rad(143*x))]);}
            reach(add(ankle,[0,.04,.025]),[s*.3,-1,-.8]);
          }
          if(style==='figureFour'){
            if(active(s)){
              knee=add(root,[s*.32,position==='seat'?-.04:.28,.27]);
              ankle=[-s*.12,position==='seat'?.47:.36,.39];foot=yRot(s*75);
            }else if(position==='supine') thigh(110+30*t,30+25*t);
            reach([s*.14,position==='seat'?.55:.39,.37]);
          }
          if(style==='kneeChest'){
            if(active(s)) thigh(110+80*x,20+55*x);
            const targetSide=mode==='b'?s:side;
            const target=link(local([targetSide*.087,.85,-.016],hips),110+80*t,.37);
            reach(add(target,[s*.06,-.02,.08]));
          }
          if(style==='trunkRoll'){
            const angle=rad(side*55*t);
            knee=add(root,[.34*sin(angle),.34*cos(angle),.19]);
            ankle=add(knee,[.30*sin(angle),-.30*cos(angle),.17]);
            armVector([s,0,.03]);hand=zRot(s*90);
          }
          if(style==='openBook'){
            knee=add(root,[.27,0,.30]);ankle=add(knee,[.25,0,-.25]);
            if(s>0){
              const a=rad(150*t);
              armVector([.04,sin(a),cos(a)]);
            }else armVector([0,0,1]);
          }
          if(style==='chestOpen'){
            const a=rad(82*x);
            armVector([s*sin(a),0,cos(a)]);
          }
          if(style==='crossBody'){
            if(active(s)) armVector([-s*.77*x,-.06,.80],[ -s*.92*x,-.05,.46]);
            else reach(add(local([side*.06,1.34,.05]),[-s*.06,.015,.25]));
          }
          if(style==='wallSlide'){
            const a=rad(80+85*x);
            armVector([s*sin(a),-cos(a),-.03],[s*.04,1,-.04]);hand=zRot(s*180);
          }
          if(style==='overheadReach') arms(175*x,175*x);
          if(style==='wristCircle'){
            arms(10,90);
            const a=cycle*2*PI;
            hand=product(xRot(-90+22*sin(a)*Number(active(s))),zRot(20*cos(a)*Number(active(s))));
          }
          if(['wristStretchExt','wristStretchFlex'].includes(style)){
            if(quadruped){
              reach([s*.18,.04,.36]);hand=product(xRot(-90),yRot(180));
            }else if(active(s)){
              arms(90,90);
              hand=xRot(-90+(style==='wristStretchExt'?-65:65)*x);
            }else{
              const target=add(local([side*.17,1.38,0]),[0,0,.51]);
              reach(target,[s*.7,-1,0]);
            }
          }
          break;
        case 'aerobic':{
          const alternating=['powerMarch','jog','highKnees','buttKicks','heelDig','frontKick','crossKnee','toeTap'];
          if(alternating.includes(style)){
            if(active(s)){
              if(style==='buttKicks') thigh(0,-95*x);
              else if(style==='heelDig'){
                if(seat){knee=link(root,90,.416);ankle=link(knee,55*x,.356);}
                else ankle=[s*.105,.077+.03*sin(PI*x),.38*x];
                foot=xRot(-23*x);
              }else if(style==='toeTap') ankle=[s*.105,.077+.15*x+.05*sin(PI*x),.39*x];
              else if(style==='frontKick') thigh(65*x,70*x);
              else{
                const a=(seat?90:0)+(seat?28:style==='highKnees'?84:style==='jog'?38:60)*x;
                thigh(a,seat?0:style==='jog'?-48*x:-16*x);
              }
            }
            if(style==='crossKnee'){
              if(s!==side) reach(add(local([side*.10,1.16,0]),[0,.01,.23]));
              else arms(35,110);
            }else arms(8+(active(s)?-23:36)*t,90);
          }
          if(['stepTouch','skater','shuffle','stepJack'].includes(style)){
            if(seat){
              knee=link(root,90,.416);
              ankle=[s*(.105+(active(s)?.20*x:0)),.077,.38];
            }else{
              ankle=[s*(.105+(active(s)?.36*x:.03*t)),.077+.035*sin(PI*x),
                style==='skater'&&!active(s)?-.28*t:0];
            }
            if(style==='stepJack'){
              const a=rad(8+155*t);
              armVector([s*sin(a),-cos(a),0]);
            }else if(style==='skater') arms(s===side?40*t:-30*t,90);
            else arms(10,42+35*t);
          }
          if(['jack','sealJack','pogo','rope'].includes(style)){
            const bounce=.105*Math.abs(sin(phase*(style==='rope'?PI:2*PI)));
            ankle=[s*(.09+(['jack','sealJack'].includes(style)?.25*t:0)),.077+bounce,0];
            if(style==='jack'){
              const a=rad(8+157*t);
              armVector([s*sin(a),-cos(a),0]);
            }else if(style==='sealJack'){
              const a=rad(5+79*t);
              armVector([s*sin(a),0,cos(a)]);
            }else if(style==='rope'){
              arms(12,65,.31);hand=product(xRot(-65),yRot(-s*90));
            }else arms(6,64);
          }
          if(['squatReach','squatPress','squatJump'].includes(style)){
            pole=[s*.28,0,1];foot=yRot(s*13);
            if(style==='squatJump') ankle[1]+=.12*Math.max(0,cos(phase*2*PI));
            if(style==='squatPress'){
              const a=rad(62+111*(1-t));
              armVector([s*sin(a),-cos(a),.08*t],[0,1,.04]);
              hand=zRot(s*180);
            }else arms(175-122*t,175-72*t);
          }
          if(style==='boxing'){
            const target=add(shoulder,[s*.01,-.10,.17+.33*x]);
            reach(target,[s*.35,-1,0]);
            hand=frame(sub(wrist,elbow));
          }
          break;
        }
        case 'breath':{
          const touch=(p,bend=[s*.6,-.6,0])=>reach(local(p),bend);
          if(style==='hands'){
            // A hand on the upper chest and the other on the abdomen.
            touch([s*.075,s===1?1.31:1.04,.138]);
            hand=product(torso,yRot(180));
          }else if(style==='ribHands'||style==='wall'||style==='brace'||style==='ninety'){
            touch([s*.11,1.18,.09],[s*.75,-.6,.15]);
            hand=product(torso,yRot(-s*90));
          }else if(style==='supported'){
            reach([s*.13,.60,.29],[s*.25,-1,0]);
          }else if(style==='prone'){
            thigh(-90);foot=xRot(90);
            reach([s*.075,.115,.70]);hand=product(xRot(-90),yRot(180));
          }else if(style==='side'){
            knee=add(root,[.27,0,.29]);ankle=add(knee,[.25,0,-.24]);
            if(s>0) touch([s*.115,1.19,.08]);
            else reach([-.32,.045,.30]);
          }else if(style==='child'){
            knee=[s*.10,.065,-.17];ankle=[s*.10,.075,-.52];foot=xRot(90);
            reach([s*.18,.04,.45]);hand=product(xRot(-90),yRot(180));
          }else if(style==='quad'){
            knee=[s*.10,.065,-.17];ankle=[s*.10,.075,-.52];foot=xRot(90);
            reach([s*.18,.04,.36]);hand=product(xRot(-90),yRot(180));
          }else if(style==='pelvicTilt'||style==='bridge'){
            ankle=[s*.123,.077,.535];arms(75,88);hand=product(xRot(-90),yRot(180));
            if(style==='pelvicTilt') touch([s*.09,1.01,.12]);
          }else if(style==='heelTap'){
            if(s>0)thigh(178-79*t,90-50*t);
            else thigh(178,90);
            arms(180);
          }else if(style==='armReach'){
            arms(35+58*t,55+38*t);
          }else if(style==='sideReach'){
            if(s<0)arms(30+140*t,35+140*t);else arms(0,8);
          }else if(style==='openBook'){
            knee=add(root,[.27,0,.29]);ankle=add(knee,[.25,0,-.24]);
            if(s>0){const a=rad(150*t);armVector([.04,sin(a),cos(a)]);}
            else armVector([0,0,1]);
          }else if(style==='squat'){
            pole=[s*.28,0,1];foot=yRot(s*13);
            arms(22+55*t,42+45*t);
          }else if(style==='sitStand'){
            ankle=[s*.125,.077,.29];
            knee=undefined;arms(20+30*(1-t),62);
          }else{
            if(position==='seat') reach([s*.14,.55,.31]);
            else arms(0,8);
          }
          if(style==='ninety'){
            knee=link(root,178,.416);ankle=link(knee,90,.356);foot=xRot(-90);
          }
          break;
        }
      }
      if(lower&&pattern!=='bridge'){
        if(pattern==='calf'&&seat){
          reach([s*.13,.57,.33]);
        }else if(pattern==='squat'&&style==='goblet'||load==='P'){
          reach([s*.075,hip[1]+.39,.16], [s*.5,-1,0]);
        }else if(pattern==='squat'&&(style==='front'||load==='B')){
          const front=style==='front';
          reach(add(shoulder,[s*.13,.03,front?.12:-.09]),[s*.8,-1,front?1:-.7]);
        }else if(load==='N'){
          arms(pattern==='hinge'?7:40,pattern==='hinge'?12:106);
        }else{
          arms(pattern==='hinge'?7:0,pattern==='hinge'?8:2,
            pattern==='squat'&&style==='wide'?.32:.258);
          if(load==='D'||load==='K') hand=yRot(-s*90);
        }
      }
      if(pattern==='bridge'){
        if(load==='N') arms(75,88);
        else reach([s*.14,hip[1]+.12,hip[2]+.025]);
      }
      if(pattern==='crunch'&&load==='P') reach([s*.10,shoulder[1]+.10,shoulder[2]+.1]);
      if(pattern==='crunch'&&load==='R') reach(add(shoulder,[s*.08,.08,.1]));
      if(legLoad&&['stand','seat'].includes(position)){
        arms(12,75);
        if(pattern==='legextension') reach([s*.21,.46,.02]);
      }
      if(pattern==='sidebend'){arms(s===side?0:15,s===side?0:143);}
      if(mode==='s'&&!active(s)&&upperLoad.includes(pattern)&&position!=='side'){
        if(position==='supine'||position==='bench'||position==='incline') arms(75,88);
        else arms(0,8);
      }
      if(!wrist){arms(0,8);}
      hand??=frame(sub(wrist,elbow),Math.abs(unit(sub(wrist,elbow))[0])>.9?[0,0,1]:[1,0,0]);
      knee??=joint(root,ankle,.416,.356,pole);
      elbow??=joint(shoulder,wrist,.279,.255,elbowPole);
      if(['row','pushup','plankhold'].includes(pattern)){
        const [upper,lower]=elbowFrames(S,E,W,shoulder,elbow,wrist,elbowPole);
        set(arm,upper,S,shoulder);set(arm+1,lower,E,elbow);
      }else{
        segment(arm,S,E,shoulder,elbow);segment(arm+1,E,W,elbow,wrist);
      }
      set(arm+2,hand,W,wrist);
      segment(leg,H,K,root,knee);segment(leg+1,K,A,knee,ankle);set(leg+2,foot,A,ankle);
      const grip=add(wrist,apply(hand,[0,-.068,.030]));
      const cuff=add(ankle,mul(unit(sub(knee,ankle)),.07));
      hands.push(grip);
      const part={arm,s,S,E,W,shoulder,elbow,wrist,hand,elbowPole};
      armParts.push(part);
      if(load==='A'){
        stick(cuff,add(cuff,mul(unit(sub(knee,ankle)),.075)),.062);
      }else if(load==='R'||load==='C'){
        const end=legLoad?cuff:grip;
        if(holdLoad){
          const a=anchor(s);
          stick(end,a,load==='R'?.009:.005,load==='R'?5:3);
          if(load==='C'||a[1]>.10||Math.abs(a[2])>.44||Math.abs(a[0])>.3){
            const depth=a[2]+(a[2]>=0?.045:-.045),height=Math.max(.15,a[1]+.08);
            // Place tall support posts beyond the figure so they cannot hide
            // the anatomy in the default view. Only the short pulley bracket
            // extends to the actual anchor; floor anchors use a compact base.
            const postX=a[1]>.3?Math.sign(a[0]||s)*Math.max(Math.abs(a[0])+.2,.82):a[0];
            box([postX,height/2,depth],[.035,height,.05]);
            box([postX,.025,depth],[.15,.05,.20]);
            if(postX!==a[0])box([(postX+a[0])/2,a[1],depth],[Math.abs(postX-a[0]),.038,.04]);
            box(a,[.06,.06,.06]);
          }
        }
      }else if((load==='D'||load==='K')&&holdLoad&&!legLoad&&pattern!=='bridge'){
        if(!(['squat','carry'].includes(pattern)&&style==='goblet')){
          const center=pattern==='calf'&&seat?[s*.12,.615,.32]:
            pattern==='hinge'&&style==='sumo'&&load==='K'?add(grip,[0,.025,.06]):grip;
          freeWeights.push({center,axis:unit(apply(hand,[1,0,0])),part});
        }
      }
    }
    const gripOffset=[0,-.068,.030];
    function grasp(part,center,hand,pole){
      const wrist=sub(center,apply(hand,gripOffset));
      const elbow=joint(part.shoulder,wrist,.279,.255,pole);
      const [upper,lower]=elbowFrames(part.S,part.E,part.W,part.shoulder,elbow,wrist,pole);
      set(part.arm,upper,part.S,part.shoulder);
      set(part.arm+1,lower,part.E,elbow);
      set(part.arm+2,hand,part.W,wrist);
      return wrist;
    }
    if(load==='B'){
      const rack=['squat','lunge','calf'].includes(pattern)&&!seat;
      const frontRack=pattern==='squat'&&style==='front';
      const anterior=apply(torso,[0,0,1]);
      const shoulderY=armParts[0].shoulder[1],shoulderZ=armParts[0].shoulder[2];
      let center=mul(add(hands[0],hands[1]),.5),width=.235;
      let hand=yRot(180),direction=[0,0,1],pole=s=>[s*.40,-.2,-1];
      if(rack){
        center=local([0,1.402,frontRack?.162:-.155]);
        width=frontRack?.27:.335;
        hand=product(torso,frontRack?xRot(180):zRot(180));
        direction=mul(anterior,frontRack?1:-1);
        pole=s=>[s*.75,-1,frontRack?1:-.7];
      }else if(pattern==='row'){
        const wide=style==='wide';
        const start=[0,shoulderY-.535,shoulderZ+.075];
        const end=local([0,wide?1.25:1.105,.171]);
        center=add(mul(start,1-t),mul(end,t));
        width=wide?.32:.227;hand=yRot(180);direction=anterior;
        pole=s=>[s*(wide?1:.25),-.10,-1];
      }else if(pattern==='hinge'||pattern==='shrug'){
        center=[0,shoulderY-.54+(pattern==='shrug'?.055*t:0),Math.max(.17,shoulderZ+.07)];
        width=style==='sumo'?.20:.225;
      }else if(pattern==='press'){
        center=[0,shoulderY+.095+.49*t,.195-.07*t];
        width=.30;hand=zRot(180);pole=s=>[s*.9,-.9,.05];
      }else if(pattern==='chestpress'){
        center=local([0,1.30,.195+.385*t]);width=.295;
        hand=frame(anterior,[1,0,0]);direction=anterior;pole=s=>[s*.8,-.25,-.2];
      }else if(pattern==='extension'){
        center=local([0,1.58-.11*t,.235+.32*t]);width=.19;
        hand=frame(anterior,[1,0,0]);direction=anterior;pole=s=>[s*.12,-.1,-1];
      }else if(pattern==='curl'){
        const elbow=link([0,shoulderY,shoulderZ],4,.279);
        hand=product(xRot(-9-122*t),style==='reverse'?yRot(180):I);
        center=add(link(elbow,9+122*t,.255),apply(hand,gripOffset));
        center[2]=Math.max(center[2],.155);
        pole=s=>[s*.10,-1,-.2];
      }else if(pattern==='upright'){
        center=[0,shoulderY-.51+.36*t,.18];
        width=.23;pole=s=>[s*.95,.25,-.15];
      }else if(pattern==='wrist'){
        center=[0,hip[1]+.205+.045*t,.465];width=.23;
        hand=style==='flexion'?xRot(-72-55*t):product(xRot(-98+55*t),yRot(180));
        direction=[0,1,0];pole=s=>[s*.15,-1,0];
      }else if(pattern==='bridge'){
        center=local([0,.875,.15],hips);width=.245;
        hand=frame([0,0,1]);direction=apply(hips,[0,0,1]);pole=s=>[s*.5,-.4,.15];
      }
      const axis=[1,0,0],volumes=volumesFor(bones,props);
      const offset=apply(hand,gripOffset);
      const reachCost=p=>Math.max(0,...armParts.map(part=>
        (length(sub(sub(add(p,[part.s*width,0,0]),offset),part.shoulder))-.532)*4));
      // Keep a single continuous shaft: both hands solve to points on its axis.
      // Project the starting target into the common reachable sagittal plane.
      const shoulder=mul(add(armParts[0].shoulder,armParts[1].shoulder),.5);
      const yz=sub(sub(center,offset),shoulder);yz[0]=0;
      const reachableLength=Math.sqrt(Math.max(.01,.531**2-(width-.173)**2));
      if(length(yz)>reachableLength)center=add(add(shoulder,mul(unit(yz),reachableLength)),offset);
      center[0]=0;
      center=clearWeight(center,axis,load,volumes,
        [direction,add(direction,[0,.55,0]),[0,1,0],[0,0,1],add(direction,[0,-.5,0])],reachCost);
      for(const part of armParts)grasp(part,add(center,[part.s*width,0,0]),hand,pole(part.s));
      weight(center,axis,load);
    }else if(load==='P'||((load==='D'||load==='K')&&((['squat','carry'].includes(pattern)&&style==='goblet')||pattern==='bridge'))){
      const anterior=apply(torso,[0,0,1]),pelvisFront=apply(hips,[0,0,1]);
      let center=mul(add(hands[0],hands[1]),.5),axis=[1,0,0],direction=anterior;
      let width=load==='P'?.116:.065,gripHeight=0;
      if(pattern==='bridge'){
        center=local([0,.875,load==='K'?.28:load==='P'?.17:.19],hips);
        direction=pelvisFront;axis=load==='P'?pelvisFront:[1,0,0];
      }else if(pattern==='calf'&&seat){
        center=[0,.635+.045*t,.32];axis=[0,1,0];direction=[0,1,0];
      }else if(load==='P'){
        axis=anterior;
        if(pattern==='raise'){
          const a=rad(8+78*t);
          center=add(mul(add(armParts[0].shoulder,armParts[1].shoulder),.5),
            [0,-.49*cos(a),.18+.36*sin(a)]);
        }else center=local([0,pattern==='crunch'?1.25:1.20,.20]);
      }else{
        // Goblet grip: the dumbbell is upright; the kettlebell hangs
        // from its shared handle in front of the upper chest.
        center=local([0,load==='D'?1.17:1.25,.25]);
        if(load==='D'){axis=[0,1,0];gripHeight=.082;}
      }
      const gripPoints=armParts.map(part=>{
        const target=add(center,[part.s*width,gripHeight,0]);
        const dir=unit(sub(target,part.shoulder));
        const hand=frame(dir,Math.abs(dir[0])>.9?[0,0,1]:[1,0,0]);
        return {part,hand,offset:apply(hand,gripOffset),relative:[part.s*width,gripHeight,0]};
      });
      const reachCost=p=>Math.max(0,...gripPoints.map(({part,offset,relative})=>
        (length(sub(sub(add(p,relative),offset),part.shoulder))-.532)*4));
      center=clearWeight(center,axis,load,volumesFor(bones,props),
        [direction,add(direction,[0,1,0]),[0,1,0],[0,0,1]],reachCost);
      for(const {part,hand,relative} of gripPoints)grasp(part,add(center,relative),hand,[part.s*.75,-1,-.15]);
      weight(center,axis,load);
    }
    if(freeWeights.length){
      const volumes=volumesFor(bones,props);
      for(const {center,axis,part} of freeWeights){
        const offset=apply(part.hand,gripOffset);
        const reachable=p=>Math.max(0,(length(sub(sub(p,offset),part.shoulder))-.532)*4);
        const outward=[part.s,0,0],forward=apply(torso,[0,0,1]);
        const reachVector=sub(sub(center,offset),part.shoulder);
        const start=length(reachVector)>.532?add(add(part.shoulder,mul(unit(reachVector),.531)),offset):center;
        const fitted=clearWeight(start,axis,load,volumes,
          [outward,add(outward,forward),forward,add(outward,[0,1,0]),add(forward,[0,1,0]),[0,1,0]],reachable);
        const armAxis=unit(sub(part.wrist,part.shoulder));
        const bend=sub(sub(part.elbow,part.shoulder),mul(armAxis,dot(sub(part.elbow,part.shoulder),armAxis)));
        grasp(part,fitted,part.hand,length(bend)>.008?bend:part.elbowPole);
        weight(fitted,axis,load);
        // The second weight must clear the first one as well.
        if(load==='D'){
          for(const d of [-1,1])volumes.push({center:add(fitted,mul(axis,d*.092)),radii:[.054,.054,.054],rotation:I});
        }else volumes.push({center:add(fitted,[0,-.076,0]),radii:[.071,.071,.071],rotation:I});
      }
    }
    if(pattern==='aerobic'&&style==='rope'){
      const a=phase*2*PI;
      let previous=hands[0];
      for(let j=1;j<=20;j++){
        const u=j/20,arc=sin(PI*u);
        const point=add(mul(hands[0],1-u),mul(hands[1],u));
        point[1]=Math.max(.018,point[1]+1.02*cos(a)*arc);
        point[2]+=1.02*sin(a)*arc;
        stick(previous,point,.005,5);previous=point;
      }
    }
    set(15,I,[0,0,0],[0,0,0]);
    return {bones:bones.flat(),props};
  }
  return pose;
})();
