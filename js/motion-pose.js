// Metres, Y up, +Z forward. Pose the existing atlas in joint space.
const motionPose=(()=>{
  const {sin,cos,hypot,PI}=Math;
  const rad=d=>d*PI/180, add=(a,b)=>a.map((v,i)=>v+b[i]), sub=(a,b)=>a.map((v,i)=>v-b[i]);
  const mul=(a,s)=>a.map(v=>v*s),unit=a=>mul(a,1/(hypot(...a)||1));
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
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
    const bend=unit(sub(pole,mul(dir,dot(pole,dir))));
    return add(root,add(mul(dir,u),mul(bend,Math.sqrt(Math.max(0,a*a-u*u)))));
  }
  const link=(p,angle,l)=>add(p,apply(xRot(-angle),[0,-l,0]));
  const ease=f=>.5-.5*cos(2*PI*f);
  const hold=f=>Math.min(1,ease(f)*1.85);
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
    const t=ease(mode==='a'?phase*2:phase);
    const side=mode==='a'&&phase>=.5?-1:1;
    const active=s=>mode==='b'||s===side;
    const amount=s=>active(s)?t:0;
    const equipped=s=>mode!=='s'||s===side;
    const props=[],bones=[],hands=[];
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
        for(const d of [-1,1]) stick(at(d*.05),add(center,[d*.045,-.061,0]),.014);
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
    let hip=[0,.85,0],lean=0,pelvis=0,roll=0,yaw=0,feet=.105,head;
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
      if(pattern==='hip') return [style==='abduction'?-s*.38:s*.11,.07,style==='flexion'?-.66:.65];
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
      bench([0,.73,.11],[.36,.74,.075],xRot(58));
    }else if(position==='prone'){
      hip=[0,.14,0];lean=pelvis=90;
    }else if(position==='side'){
      hip=[0,.16,0];roll=90;
    }else if(quadruped){
      hip=[0,.48,-.17];lean=pelvis=86;
    }else if(position==='kneel'){
      hip=[0,.49,0];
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
        }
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
        const knees=style==='knees',incline=style==='incline',decline=style==='decline';
        lean=pelvis=pattern==='pushup'?72+15*t:72;
        const length=knees?.43:.78,base=decline?.398:knees?.07:.148;
        const z=decline?-.78:knees?-.48:-.8;
        if(incline){lean=pelvis=55+14*t;box([0,.18,.53],[.58,.36,.48]);}
        if(decline){lean=pelvis=98+13*t;box([0,.125,-.83],[.58,.25,.43]);}
        if(style==='forearm') lean=pelvis=87;
        hip=[0,base+length*cos(rad(lean)),z+length*sin(rad(lean))];break;
      }
      case 'mobility':
        if(style==='catcow'){lean=86+15*sin(phase*2*PI);pelvis=86-8*sin(phase*2*PI);}
        if(style==='thoracic') yaw=side*45*t;
        break;
      case 'sidebend':
        roll=side*22*t;break;
    }
    const torso=product(yRot(yaw),product(zRot(roll),xRot(lean)));
    const hips=product(zRot(position==='side'?90:0),xRot(pelvis));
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
      const reach=(p,bend=elbowPole)=>{wrist=p;elbow=joint(shoulder,wrist,.279,.255,bend);};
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
          if(style==='front'){arms(7+78*x,14+76*x);hand=product(hand,yRot(180));}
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
            if(style==='wide'){
              const a=rad(5+64*x);
              armVector([s*sin(a),-cos(a),-.25*x],[0,-1,.16*x]);
            }else arms(3-81*x,8-8*x);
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
          }
          break;
        case 'bridge':
          if(mode==='s'&&!active(s)) thigh(146-22*t);
          else ankle=[s*.123,.077,.535];
          break;
        case 'pushup':
        case 'plankhold':{
          const width=style==='wide'?.32:.19;
          ankle=[s*(style==='tap'?.18:.10),style==='decline'?.398:.148,-.8];foot=xRot(68);
          if(style==='knees'){knee=[s*.10,.065,-.48];ankle=[s*.10,.07,-.835];foot=xRot(90);}
          const support=style==='incline'?.40:.04;
          if(style==='forearm'){
            elbow=[s*.17,.05,.27];wrist=[s*.17,.045,.51];
          }else{
            reach([s*width,support,.50],[s*.5,0,-1]);
            if(style==='tap'&&active(s)){
              const target=add(local([-s*.15,1.35,-.015]),[0,.05,.03]);
              reach(add(mul(wrist,1-x),mul(target,x)),[s*.75,-1,0]);
            }
          }
          hand=product(xRot(-90),yRot(180));
          if(style==='climber'&&active(s)){
            thigh(0+82*x,-84);foot=xRot(84);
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
          if(active(s)) thigh(-90*x,-90);
          if(!active(s)){arms(90*t,90*t);hand=product(xRot(-90),yRot(180));}
          break;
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
          break;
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
      segment(arm,S,E,shoulder,elbow);segment(arm+1,E,W,elbow,wrist);set(arm+2,hand,W,wrist);
      segment(leg,H,K,root,knee);segment(leg+1,K,A,knee,ankle);set(leg+2,foot,A,ankle);
      const grip=add(wrist,apply(hand,[0,-.068,.030]));
      const cuff=add(ankle,mul(unit(sub(knee,ankle)),.07));
      hands.push(grip);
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
        if(!(pattern==='squat'&&style==='goblet')){
          const center=pattern==='calf'&&seat?[s*.11,.55,.31]:grip;
          weight(center,unit(apply(hand,[1,0,0])),load);
        }
      }
    }
    if(load==='B'||load==='P'||((load==='D'||load==='K')&&((pattern==='squat'&&style==='goblet')||pattern==='bridge'))){
      let center=mul(add(hands[0],hands[1]),.5);
      if(pattern==='bridge') center=add(hip,[0,.14,.02]);
      if(pattern==='calf'&&seat) center=[0,.55,.32];
      if(pattern==='squat'&&load==='B'&&style!=='front') center=local([0,1.41,-.09]);
      weight(center,load==='P'?[0,0,1]:[1,0,0],load);
    }
    set(15,I,[0,0,0],[0,0,0]);
    return {bones:bones.flat(),props};
  }
  return pose;
})();
