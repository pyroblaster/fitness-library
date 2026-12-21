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
  function pose(id,phase){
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
  return pose;
})();
