// Shared definitions and ordered instances. FL3 serializes referenced definitions once.
const plannerSequences=(()=>{
  const maxDefinitions=100,maxSteps=30,maxRounds=20,maxExecutions=12000;
  const sides=['na','left','right','both'];
  const id=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
  const validId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(value)&&!['__proto__','constructor','prototype'].includes(value);
  const isInstance=entry=>Object.hasOwn(entry||{},'ref');
  const definitions=draft=>draft.defs||[];
  const definition=(draft,ref)=>definitions(draft).find(d=>d.id===ref);
  const fields=e=>[...new Set([...plannerSets.fields(e).filter(key=>key!=='side'),'t'])];
  const invalid=()=>{throw Error('invalidCode');};
  function params(value,e,numberValue){
    if(!value||typeof value!=='object'||Array.isArray(value))invalid();
    const result={};
    for(const key of fields(e)){
      if(!Object.hasOwn(value,key))continue;
      const val=numberValue(value[key],key);
      if(val!=='')result[key]=val;
    }
    if(Object.keys(value).some(key=>!fields(e).includes(key)))invalid();
    return result;
  }
  function validateDefinitions(raw,byId,numberValue){
    if(!Array.isArray(raw)||raw.length>maxDefinitions)invalid();
    const ids=new Set();
    return raw.map(d=>{
      if(!d||!validId(d.id)||ids.has(d.id)||typeof d.name!=='string'||!d.name.trim()||d.name.length>80||/[\r\n]/.test(d.name)||!Array.isArray(d.steps)||!d.steps.length||d.steps.length>maxSteps)invalid();
      ids.add(d.id);const stepIds=new Set();
      return {id:d.id,name:d.name,steps:d.steps.map(step=>{
        if(!step||Object.hasOwn(step,'ref')||!validId(step.id)||stepIds.has(step.id)||!byId.has(step.i))invalid();
        stepIds.add(step.id);return {id:step.id,i:step.i,p:params(Object.hasOwn(step,'p')?step.p:{},byId.get(step.i),numberValue)};
      })};
    });
  }
  function validateInstance(entry,defs,byId,numberValue,ids){
    const def=defs.find(d=>d.id===entry.ref);
    if(!def||!validId(entry.sid)||ids.has(entry.sid)||!sides.includes(entry.side)||!Number.isInteger(entry.rounds)||entry.rounds<1||entry.rounds>maxRounds)invalid();
    ids.add(entry.sid);
    const raw=Object.hasOwn(entry,'overrides')?entry.overrides:{};
    if(!raw||typeof raw!=='object'||Array.isArray(raw))invalid();
    const overrides={};
    for(const [key,value] of Object.entries(raw)){
      const step=def.steps.find(s=>s.id===key);
      if(!step)invalid();
      const p=params(value,byId.get(step.i),numberValue);
      if(Object.keys(p).length)Object.defineProperty(overrides,key,{value:p,enumerable:true,writable:true,configurable:true});
    }
    return {sid:entry.sid,ref:def.id,side:entry.side,rounds:entry.rounds,between:numberValue(Object.hasOwn(entry,'between')?entry.between:'','t'),roundRest:numberValue(Object.hasOwn(entry,'roundRest')?entry.roundRest:'','t'),overrides};
  }
  function instance(ref){return {sid:id(),ref,side:'na',rounds:1,between:'',roundRest:'',overrides:{}};}
  const sideOrder=side=>side==='both'?['right','left']:[side];
  const executions=(entry,def)=>def.steps.length*entry.rounds*sideOrder(entry.side).length;
  function parameters(entry,step,side){
    const p={...plannerSets.blank(),...step.p,...(Object.hasOwn(entry.overrides,step.id)?entry.overrides[step.id]:{})};
    if(side!=='na')p.side=side;
    return p;
  }
  function schedule(entry,def){
    const order=sideOrder(entry.side),rows=[];
    for(const side of order)for(let round=1;round<=entry.rounds;round++){
      for(const [index,step] of def.steps.entries()){
        const set=parameters(entry,step,side),lastStep=index===def.steps.length-1;
        const final=lastStep&&round===entry.rounds&&side===order.at(-1);
        const restAfter=final?'':lastStep?entry.roundRest:set.t!==''?set.t:entry.between;
        rows.push({step,side,round,set:{...set,t:restAfter},restAfter,lastStep,final});
      }
    }
    return rows;
  }
  function resolve(draft){
    const ex=[];
    for(const [workoutIndex,entry] of draft.ex.entries()){
      if(!isInstance(entry)){ex.push({...entry,origin:{workoutIndex}});continue;}
      const def=definition(draft,entry.ref);
      if(!def)invalid();
      const steps=new Map(def.steps.map(step=>[step.id,{i:step.i,sets:[],origin:{workoutIndex,stepId:step.id,instanceId:entry.sid,sequenceName:def.name,sequenceSide:entry.side}}]));
      for(const row of schedule(entry,def))steps.get(row.step.id).sets.push(row.set);
      ex.push(...steps.values());
    }
    return {...draft,ex};
  }
  function executionCount(draft){
    return draft.ex.reduce((sum,e)=>sum+(isInstance(e)?executions(e,definition(draft,e.ref)):e.sets.length),0);
  }
  function knownTime(draft){
    let seconds=0,entered=0,missing=0;
    function add(value){if(value===undefined||value===''){missing++;return;}seconds+=Number(value);entered++;}
    for(const e of draft.ex){
      if(isInstance(e)){
        for(const row of schedule(e,definition(draft,e.ref))){add(row.set.d);if(!row.final)add(row.restAfter);}
      }else for(const [i,set] of e.sets.entries()){
        add(set.d);if(i<e.sets.length-1)add(set.t);
      }
    }
    return {seconds,entered,missing};
  }
  function version(draft){
    if(definitions(draft).length||draft.ex.some(isInstance))return 3;
    return draft.ex.some(e=>e.sets.some(set=>plannerSets.keys.slice(3).some(key=>plannerSets.entered(set,key))))?2:1;
  }
  function shareDraft(draft){
    const refs=new Set(draft.ex.filter(isInstance).map(e=>e.ref)),next={...draft};
    if(refs.size)next.defs=definitions(draft).filter(d=>refs.has(d.id));else delete next.defs;
    next.v=version(next);return next;
  }
  function mergeImported(local,incoming){
    const defs=definitions(local).slice(),mapping=new Map(),used=new Set(defs.map(d=>d.id));
    for(const def of definitions(incoming)){
      const prev=defs.find(d=>d.id===def.id);
      if(prev&&JSON.stringify(prev)===JSON.stringify(def)){mapping.set(def.id,def.id);continue;}
      let ref=def.id;
      while(used.has(ref))ref=id();
      mapping.set(def.id,ref);used.add(ref);defs.push({...def,id:ref});
    }
    if(defs.length>maxDefinitions)throw Error('tooLarge');
    const next={...incoming,ex:incoming.ex.map(e=>isInstance(e)?{...e,ref:mapping.get(e.ref)||e.ref}:e)};
    if(defs.length)next.defs=defs;else delete next.defs;
    next.v=version(next);return next;
  }
  function updateDefinition(draft,def){
    const defs=definition(draft,def.id)?definitions(draft).map(d=>d.id===def.id?def:d):definitions(draft).concat(def);
    const validSteps=new Set(def.steps.map(s=>s.id));
    const ex=draft.ex.map(e=>!isInstance(e)||e.ref!==def.id?e:{...e,overrides:Object.fromEntries(Object.entries(e.overrides).filter(([key])=>validSteps.has(key)))});
    return {...draft,defs,ex,v:3};
  }
  return {maxDefinitions,maxSteps,maxRounds,maxExecutions,id,isInstance,definitions,definition,fields,params,validateDefinitions,validateInstance,instance,sideOrder,executions,schedule,resolve,executionCount,knownTime,version,shareDraft,mergeImported,updateDefinition};
})();
