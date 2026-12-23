// Optional FL2 fields are stored only when entered. Legacy fields remain intact.
const plannerSets=(()=>{
  const limits={r:999,w:2000,t:3600,d:86400,dist:100000,rir:20};
  const keys=['r','w','t','d','dist','rir','side'];
  const labels={r:'reps',w:'weight',t:'rest',d:'duration',dist:'distance',rir:'rir',side:'side'};
  const blank=()=>({r:'',w:'',t:''});
  function fields(e){
    const kind=workoutAnalysis.kindOf(e);
    if(kind==='working')return ['r','w','t','rir'];
    if(kind==='hold')return ['d','w','t',...(e.media?.animation?.variant?.mode==='s'?['side']:[])];
    if(kind==='mobility'||kind==='stability')return ['r','d','side'];
    if(kind==='conditioning')return ['d','dist','r','t'];
    return ['r','d','w','t','side'];
  }
  const entered=(set,key)=>set?.[key]!==undefined&&set[key]!=='';
  function replacementSets(source,target,sets){
    const sameKind=workoutAnalysis.kindOf(source)===workoutAnalysis.kindOf(target);
    return sets.map(old=>{
      const next=blank();
      if(entered(old,'t')&&fields(target).includes('t'))next.t=old.t;
      if(sameKind&&entered(old,'r')&&fields(target).includes('r'))next.r=old.r;
      return next;
    });
  }
  return {limits,keys,labels,blank,fields,entered,missing:workoutAnalysis.incompleteSet,replacementSets};
})();
