// Pure analysis of the FL1 draft. Each set row represents one planned set.
// The engine receives canonical IDs and a movement-family resolver from the
// existing library, so it can also be exercised with small test fixtures.
const workoutAnalysis=(()=>{
  const loadTypes={
    D:'weighted',K:'weighted',B:'weighted',C:'weighted',M:'weighted',P:'weighted',A:'weighted',
    N:'bodyweight',T:'bodyweight',L:'bodyweight',R:'band',J:'other'
  };
  const blankTarget=()=>({min:'',high:'',max:''});
  const defaults=()=>({
    scope:'session',frequency:'',goal:'focused',mapMode:'auto',equipment:'used',difficulty:'any',
    targets:{session:{default:blankTarget(),muscles:{}},week:{default:blankTarget(),muscles:{}}}
  });
  const groups={
    upper:['horizontalPush','horizontalPull','verticalPush','verticalPull'],
    lower:['kneeDominant','hipDominant']
  };
  const muscleGroups={
    upper:[['chest'],['back','upperBack'],['shoulders']],
    lower:[['quadriceps'],['hamstrings','glutes']]
  };
  const patterns={
    chestpress:'horizontalPush',pushup:'horizontalPush',fly:'chestFly',dip:'verticalPush',
    row:'horizontalPull',pullapart:'horizontalPull',pulldown:'verticalPull',pullup:'verticalPull',
    press:'verticalPush',squat:'kneeDominant',lunge:'kneeDominant',stepup:'kneeDominant',
    hinge:'hipDominant',bridge:'hipDominant'
  };
  const nonNegative=value=>{
    if(value===null||value===undefined||!['string','number'].includes(typeof value)||String(value).trim()==='')return null;
    const n=Number(value);
    return Number.isFinite(n)&&n>=0?n:null;
  };
  const sumValue=(old,value)=>value===null?old:(old??0)+value;
  function cleanTarget(raw){
    const result=blankTarget();
    for(const key of Object.keys(result)){
      const n=nonNegative(raw?.[key]);
      if(n!==null&&n<=42000&&Number.isInteger(n))result[key]=String(n);
    }
    return result;
  }
  function normalizeSettings(raw,ids){
    const settings=defaults();
    if(!raw||typeof raw!=='object')return settings;
    if(['relative','targets','auto'].includes(raw.mapMode))settings.mapMode=raw.mapMode;
    if(typeof raw.equipment==='string'&&raw.equipment.length<=100)settings.equipment=raw.equipment;
    if(['any','beginner','intermediate','advanced'].includes(raw.difficulty))settings.difficulty=raw.difficulty;
    if(raw.scope==='week')settings.scope='week';
    const frequency=nonNegative(raw.frequency);
    if(Number.isInteger(frequency)&&frequency>=1&&frequency<=14)settings.frequency=String(frequency);
    if(['focused','full','upper','lower'].includes(raw.goal))settings.goal=raw.goal;
    for(const scope of ['session','week']){
      const item=raw.targets?.[scope];
      settings.targets[scope].default=cleanTarget(item?.default);
      for(const id of ids){
        if(item?.muscles&&Object.hasOwn(item.muscles,id))settings.targets[scope].muscles[id]=cleanTarget(item.muscles[id]);
      }
    }
    return settings;
  }
  function targetFor(settings,id){
    const scope=settings.targets[settings.scope];
    const raw=scope.muscles[id]||scope.default;
    const min=nonNegative(raw.min),max=nonNegative(raw.max),high=nonNegative(raw.high)??max;
    const configured=min!==null&&max!==null&&high!==null&&min<=high&&high<=max;
    return {min,max,high,configured,invalid:!configured&&Object.values(raw).some(x=>x!==''),override:Object.hasOwn(scope.muscles,id)};
  }
  function kindOf(e){
    const categories=e?.categories,v=e?.media?.animation?.variant;
    if(!Array.isArray(categories)||!categories.length)return 'unknown';
    const mobility=categories.some(x=>['mobility','flexibility','stretching'].includes(x))||e.type==='mobility';
    const resistance=categories.includes('strength')||categories.includes('hypertrophy');
    if(v?.timing==='hold'&&mobility&&!resistance&&!categories.includes('isometric'))return 'mobility';
    if(v?.timing==='hold'||e.type==='isometric'||categories.includes('isometric'))return 'hold';
    if(v?.timing==='rhythm')return 'conditioning';
    if(v?.pattern==='pole'&&e.sports?.some(x=>x.sport==='poledance'&&['basics','spins','climbs'].includes(x.group)))return 'skill';
    if(resistance){
      return ['compound','isolation'].includes(e.type)?'working':'unknown';
    }
    if(mobility)return 'mobility';
    if(categories.includes('endurance'))return 'conditioning';
    if(categories.includes('stability'))return 'stability';
    return 'unknown';
  }
  function loadOf(e){
    const code=e?.media?.animation?.variant?.load;
    if(code)return loadTypes[code]||'unknown';
    const equipment=e?.equipment?.en;
    if(typeof equipment!=='string')return 'unknown';
    if(/dumbbell|barbell|kettlebell|weight plate|ankle weight|machine/i.test(equipment))return 'weighted';
    if(/resistance band/i.test(equipment))return 'band';
    if(/bodyweight|mat|chair|bench|support|wall|pull-up bar/i.test(equipment))return 'bodyweight';
    return 'unknown';
  }
  function incompleteSet(e,set){
    const kind=kindOf(e),entered=key=>nonNegative(set?.[key])!==null;
    if(kind==='working')return !entered('r')||loadOf(e)==='weighted'&&!entered('w');
    if(kind==='hold'||e?.media?.animation?.variant?.timing==='hold')return !entered('d');
    if(kind==='conditioning')return !['r','d','dist'].some(entered);
    return !['r','d'].some(entered);
  }
  function externalLoad(e,set){
    const load=loadOf(e);
    return kindOf(e)==='working'&&(load==='weighted'||load==='bodyweight'&&nonNegative(set?.w)!==null);
  }
  function emptyRole(){
    return {working:0,bodyweight:0,band:0,other:0,unknown:0,reps:null,repSets:0,volume:null,loadSets:0,loadEligible:0,unknownLoad:0,otherReps:null,otherRepSets:0,duration:null,durationSets:0,distance:null,distanceSets:0};
  }
  function summarize(entry,e){
    const kind=kindOf(e),load=loadOf(e),sets=Array.isArray(entry.sets)?entry.sets:null;
    const counts=emptyRole();
    if(!sets)return {kind,load,counts,missingSets:true};
    for(const set of sets){
      if(kind==='unknown'){counts.unknown++;continue;}
      if(kind!=='working'){
        counts.other++;
        const duration=nonNegative(set?.d),distance=kind==='conditioning'?nonNegative(set?.dist):null;
        if(duration!==null){counts.duration=sumValue(counts.duration,duration);counts.durationSets++;}
        if(distance!==null){counts.distance=sumValue(counts.distance,distance);counts.distanceSets++;}
        if(kind!=='hold'&&e.media?.animation?.variant?.timing!=='hold'){
          const reps=nonNegative(set?.r);
          if(reps!==null){counts.otherReps=sumValue(counts.otherReps,reps);counts.otherRepSets++;}
        }
        continue;
      }
      counts.working++;
      if(load==='bodyweight')counts.bodyweight++;
      if(load==='band')counts.band++;
      if(load==='unknown')counts.unknownLoad++;
      const r=nonNegative(set?.r),w=nonNegative(set?.w);
      if(r!==null){counts.reps=sumValue(counts.reps,r);counts.repSets++;}
      if(externalLoad(e,set)){
        counts.loadEligible++;
        if(r!==null&&w!==null){counts.volume=sumValue(counts.volume,r*w);counts.loadSets++;}
      }
    }
    return {kind,load,counts,missingSets:false};
  }
  function merge(total,counts){
    for(const key of Object.keys(total)){
      if(key==='reps'||key==='volume'||key==='otherReps'||key==='duration'||key==='distance')total[key]=sumValue(total[key],counts[key]);
      else total[key]+=counts[key];
    }
  }
  function rolesFor(e,ids,resolve){
    const primary=new Set(),secondary=new Set();
    let incomplete=false;
    for(const [role,result] of [['primary',primary],['secondary',secondary]]){
      if(!Array.isArray(e?.muscles?.[role])){incomplete=true;continue;}
      for(const id of e.muscles[role]){
        let canonical;
        try{canonical=resolve(e,id);}catch{canonical=null;}
        if(ids.has(canonical))result.add(canonical);
        else incomplete=true;
      }
    }
    if(!primary.size)incomplete=true;
    for(const id of primary)secondary.delete(id);
    return {primary,secondary,incomplete};
  }
  function statusFor(m,target,factor,coverageUnknown){
    const incomplete=m.primary.unknown||m.secondary.unknown||m.entries.some(entry=>entry.missingSets);
    const count=factor===null||(incomplete&&!m.primary.working)?null:m.primary.working*factor;
    if(!m.entries.length)return {key:coverageUnknown?'unknown':'untargeted',count};
    if(incomplete)return {key:'unknown',count};
    if(!m.primary.working&&!m.secondary.working)return {key:m.primary.other||m.secondary.other?'other':'noSets',count};
    if(!m.primary.working)return {key:'secondaryOnly',count};
    if(coverageUnknown)return {key:'unknown',count};
    if(factor===null||!target.configured)return {key:'unconfigured',count};
    if(count>target.max)return {key:'above',count};
    if(count<target.min)return {key:'low',count};
    if(count>=target.high)return {key:'high',count};
    return {key:'within',count};
  }
  function analyze(draft,catalogue,options){
    if(draft?.ex?.some(entry=>plannerSequences.isInstance(entry)))draft=plannerSequences.resolve(draft);
    const ids=new Set(options.ids),resolve=options.resolve,familyOf=options.familyOf;
    const settings=normalizeSettings(options.settings,[...ids]);
    const factor=settings.scope==='week'?nonNegative(settings.frequency):1;
    const muscles=Object.fromEntries([...ids].map(id=>[id,{id,primary:emptyRole(),secondary:emptyRole(),entries:[],exerciseIds:new Set()}]));
    const byId=catalogue instanceof Map?catalogue:new Map(catalogue.map(e=>[e.id,e]));
    const entries=[],unknown=[],total=emptyRole();
    for(const [index,entry] of (draft?.ex||[]).entries()){
      const e=byId.get(entry?.i),summary=summarize(entry||{},e);
      const roles=rolesFor(e,ids,resolve);
      let family=e?familyOf(e):null;
      if(family==='other')family=null;
      const item={id:entry?.i,index,origin:entry.origin,exercise:e,family,pattern:patterns[family]||family,...summary,primary:[...roles.primary],secondary:[...roles.secondary],incomplete:roles.incomplete};
      entries.push(item);merge(total,item.counts);
      if(roles.incomplete||summary.kind==='unknown'||summary.missingSets||!e||(summary.kind==='working'&&(summary.load==='unknown'||!family)))unknown.push(item);
      for(const role of ['primary','secondary']){
        for(const id of item[role]){
          const m=muscles[id];
          merge(m[role],item.counts);m.exerciseIds.add(item.id);m.entries.push({...item,role});
        }
      }
    }
    const coverageUnknown=unknown.some(item=>item.incomplete||!item.exercise);
    for(const m of Object.values(muscles)){
      m.exerciseCount=m.exerciseIds.size;
      delete m.exerciseIds;
      m.target=targetFor(settings,m.id);
      m.status=statusFor(m,m.target,factor,coverageUnknown);
    }
    const peak=Math.max(0,...Object.values(muscles).map(m=>m.primary.working));
    for(const m of Object.values(muscles)){
      const ratio=peak?m.primary.working/peak:0;
      m.relative=ratio===0?m.status.key:ratio<=1/3?'relativeLow':ratio<=2/3?'relativeMid':'relativeHigh';
      if(m.status.key==='unknown')m.relative='unknown';
    }
    const working=entries.filter(item=>item.counts.working>0);
    const expected=settings.goal==='full'?[...groups.upper,...groups.lower]:groups[settings.goal]||[];
    const missingPatterns=expected.filter(pattern=>!working.some(item=>item.pattern===pattern));
    const overlaps=[];
    const equipmentOf=options.equipmentOf||((e)=>[e.equipment?.en||loadOf(e)]);
    const usedEquipment=new Set(entries.filter(item=>item.exercise).flatMap(item=>equipmentOf(item.exercise)));
    const selected=new Set(entries.map(e=>e.id));
    const difficultyRank={beginner:1,intermediate:2,advanced:3};
    for(const m of Object.values(muscles)){
      const grouped=new Map();
      for(const entry of m.entries.filter(item=>item.counts.working>0&&item.pattern)){
        if(!grouped.has(entry.pattern))grouped.set(entry.pattern,[]);
        grouped.get(entry.pattern).push(entry);
      }
      for(const [pattern,list] of grouped){
        const direct=list.filter(item=>item.role==='primary');
        if(list.length<2||!direct.length)continue;
        const source=direct.filter(item=>!item.origin?.stepId).at(-1)||direct.at(-1),sourceEquipment=equipmentOf(source.exercise);
        const candidates=[...byId.values()].filter(e=>{
          if(selected.has(e.id)||kindOf(e)!=='working')return false;
          const family=familyOf(e),candidate=patterns[family]||family;
          const available=settings.equipment==='used'?equipmentOf(e).every(key=>usedEquipment.has(key)):
            settings.equipment==='any'||equipmentOf(e).includes(settings.equipment)&&equipmentOf(e).every(key=>key===settings.equipment||usedEquipment.has(key));
          const difficulty=settings.difficulty==='any'||difficultyRank[e.difficulty]<=difficultyRank[settings.difficulty];
          return available&&difficulty&&family&&family!=='other'&&candidate!==pattern&&rolesFor(e,ids,resolve).primary.has(m.id);
        });
        const score=e=>{
          const roles=rolesFor(e,ids,resolve);
          const family=familyOf(e);
          return source.primary.filter(id=>roles.primary.has(id)).length*5+
            (missingPatterns.includes(patterns[family]||family)?4:0)+
            (equipmentOf(e).some(key=>sourceEquipment.includes(key))?3:0)+
            (source.exercise.difficulty===e.difficulty?2:0);
        };
        candidates.sort((a,b)=>score(b)-score(a));
        const replacement=candidates[0];
        overlaps.push({muscle:m.id,pattern,entries:list,sets:direct.reduce((sum,e)=>sum+e.counts.working,0),secondarySets:list.filter(item=>item.role==='secondary').reduce((sum,e)=>sum+e.counts.working,0),replacement,replaceIndex:source.index,source});
      }
    }
    const canAssess=working.length&&!coverageUnknown&&!entries.some(item=>item.kind==='unknown'||item.missingSets||(item.counts.working&&!item.pattern));
    const gaps=canAssess?missingPatterns:[];
    const expectedMuscles=settings.goal==='full'?[...muscleGroups.upper,...muscleGroups.lower]:muscleGroups[settings.goal]||[];
    const muscleGaps=canAssess?expectedMuscles.filter(group=>group.every(id=>ids.has(id))&&!group.some(id=>muscles[id].primary.working>0||muscles[id].secondary.working>0)):[];
    const above=Object.values(muscles).filter(m=>m.status.key==='above');
    const incompleteSets=entries.flatMap(item=>item.exercise&&Array.isArray(draft.ex[item.index].sets)?draft.ex[item.index].sets.flatMap((set,index)=>incompleteSet(item.exercise,set)?[{entry:item.index,set:index,exercise:item.exercise,origin:item.origin}]:[]):[]);
    return {settings,factor,peak,incompleteSets,muscles,entries,total,unknown,coverageUnknown,overlaps,above,gaps,muscleGaps};
  }
  return {defaults,normalizeSettings,targetFor,kindOf,loadOf,externalLoad,incompleteSet,analyze};
})();
