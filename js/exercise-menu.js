// Browse by movement family. Each exercise belongs to one menu section;
// the muscle filter still includes all primary and secondary associations.
const exerciseSections = {
  chest: ['chestpress','pushup','fly','dip'],
  back: ['row','pulldown','pullup','straightpull','shrug','pullapart'],
  shoulders: ['press','raise','upright','rotation'],
  arms: ['curl','extension','kickback','wrist'],
  lower: ['squat','lunge','hinge','stepup','bridge','legextension','legcurl',
    'calf','toeRaise','hipExtension','hipAbduction','hipAdduction','hipFlexion'],
  core: ['crunch','legraise','plankhold','bird','sidebend','hollow','pallof'],
  mobility: ['balance','jointMobility','spineMobility','shoulderMobility','wristMobility'],
  machines: ['machinePush','machinePull','machineLegs','machineCore'],
  flexibility: ['activeHip','activeUpper','activeSpine','activeAnkle'],
  stretching: ['stretchHip','stretchUpper','stretchSpine','stretchAnkle'],
  pole: ['poleBasics','poleSpins','poleClimbs','poleConditioning','poleFlexibility'],
  conditioning: ['carry','cardioSteps','cardioJumps','cardioUpper'],
  other: ['other']
};

const originalExerciseFamilies = {
  'demo-push-up':'pushup', 'demo-bodyweight-squat':'squat',
  'demo-glute-bridge':'bridge', 'split-squat':'lunge', 'hip-hinge':'hinge',
  'calf-raise':'calf', 'band-row':'row', 'standing-press':'press',
  'dead-bug':'bird', 'side-plank':'plankhold', 'bird-dog':'bird',
  'wall-sit':'squat', 'single-leg-balance':'balance', 'ankle-rock':'jointMobility',
  'wrist-flexion':'wrist', 'dumbbell-curl':'curl', 'triceps-kickback':'kickback',
  'lateral-raise':'raise', 'front-raise':'raise', 'dumbbell-row':'row',
  'floor-press':'chestpress', 'band-pulldown':'pulldown', 'reverse-lunge':'lunge',
  'dumbbell-rdl':'hinge', 'single-leg-bridge':'bridge', 'standing-leg-curl':'legcurl',
  'seated-extension':'legextension', 'plank-reach':'plankhold',
  'standing-march':'balance', 'heel-slide':'jointMobility', 'hammer-curl':'curl',
  'dumbbell-squat':'squat', 'weighted-calf-raise':'calf',
  'lying-extension':'extension', 'single-arm-press':'press',
  'flutter-kicks':'legraise', 'standing-hip-extension':'hipExtension',
  'seated-calf-raise':'calf', 'close-grip-push-up':'pushup',
  'band-pull-apart':'pullapart'
};

const familySections = Object.fromEntries(
  Object.entries(exerciseSections).flatMap(([section,families]) =>
    families.map(family => [family,section]))
);

function exerciseFamily(exercise) {
  const variant = exercise.media?.animation?.variant;
  if (!variant) return originalExerciseFamilies[exercise.id] || 'other';
  if(variant.pattern==='pole'){
    const group=exercise.sports?.find(entry=>entry.sport==='poledance')?.group;
    return group?'pole'+group[0].toUpperCase()+group.slice(1):'other';
  }
  if(variant.pattern==='machine'){
    if(['chestPress','chestNeutral','chestIncline','pecDeck','shoulderPress','shoulderNeutral','lateralRaise','tricepsDip'].includes(variant.style))return 'machinePush';
    if(['reverseDeck','rowNeutral','rowWide','latWide','latUnder','latClose','preacherCurl','assistedPullup'].includes(variant.style))return 'machinePull';
    if(['abCrunch','backExtension'].includes(variant.style))return 'machineCore';
    return 'machineLegs';
  }
  if(variant.pattern==='flexibility'||(variant.pattern==='mobility'&&exercise.categories.includes('flexibility'))){
    const prefix=exercise.categories.includes('stretching')?'stretch':'active';
    const style=variant.style;
    if(['neckSide','neckTurn','sideBend','catcow','thoracic','trunkRoll','openBook','childPose'].includes(style))return prefix+'Spine';
    if(['pointFlex','anklePlantar','toeTuck','ankle','ankleCircle','calfStretch','soleusStretch'].includes(style))return prefix+'Ankle';
    if(['tricepsStretch','wallChest','latBench','wallAngel','proneArmLift','armcircle','shoulderroll','wallSlide','overheadReach','crossBody','chestOpen'].includes(style)||style.startsWith('wrist'))return prefix+'Upper';
    return prefix+'Hip';
  }
  if (variant.pattern === 'hip') {
    const hips = {extension:'hipExtension',bentExtension:'hipExtension',abduction:'hipAbduction',fireHydrant:'hipAbduction',adduction:'hipAdduction',flexion:'hipFlexion'};
    return hips[variant.style] || 'other';
  }
  if (variant.pattern === 'mobility') {
    if (['catcow','thoracic','trunkRoll','openBook','childPose','rockback'].includes(variant.style)) return 'spineMobility';
    if (['armcircle','shoulderroll','chestOpen','crossBody','wallSlide','overheadReach'].includes(variant.style)) return 'shoulderMobility';
    if (variant.style.startsWith('wrist')) return 'wristMobility';
    return 'jointMobility';
  }
  if(variant.pattern==='aerobic'){
    if(['jack','sealJack','pogo','rope','squatJump'].includes(variant.style)) return 'cardioJumps';
    if(['boxing','squatPress','squatReach'].includes(variant.style)) return 'cardioUpper';
    return 'cardioSteps';
  }
  if(variant.pattern==='wallhold') return 'squat';
  if(variant.pattern==='deadbug') return 'bird';
  if(['sideplank','bear'].includes(variant.pattern)) return 'plankhold';
  return Object.hasOwn(familySections,variant.pattern) ? variant.pattern : 'other';
}

function exerciseSection(exercise) {
  return familySections[exerciseFamily(exercise)];
}

function exerciseMenuCounts(exercises) {
  const counts = {sections:{},families:{}};
  for (const exercise of exercises) {
    const family = exerciseFamily(exercise);
    const section = familySections[family];
    counts.families[family] = (counts.families[family] || 0) + 1;
    counts.sections[section] = (counts.sections[section] || 0) + 1;
  }
  return counts;
}


// Sports are collections over the same catalogue, including exercises also
// available in ordinary muscle and movement browsing.
const sportSections = {
  poledance:['basics','spins','climbs','conditioning','flexibility']
};

function sportMenuCounts(exercises){
  const sections={},families={};
  let total=0;
  for(const exercise of exercises){
    const memberships=(exercise.sports||[]).filter(entry=>sportSections[entry.sport]?.includes(entry.group));
    if(memberships.length)total++;
    for(const {sport,group} of memberships){
      sections[sport]=(sections[sport]||0)+1;
      families[sport]??={};
      families[sport][group]=(families[sport][group]||0)+1;
    }
  }
  return {sections,families,total};
}

// Keep the full equipment names in exercise details and search, while
// presenting all resistance machines as one equipment filter.
function equipmentFilterEntries(exercise,language){
  const localized=exercise.equipment[language].split(' + ');
  return exercise.equipment.en.split(' + ').map((name,index)=>
    /\bmachine\b/i.test(name)?['Machine',translations[language].machineEquipment]:[name,localized[index]||name]);
}

// Normalize machine-specific movement families for analysis and technique
// guidance while keeping the machine browser's existing categories intact.
const machineMovementFamilies={
  chestPress:'chestpress',chestNeutral:'chestpress',chestIncline:'chestpress',pecDeck:'fly',reverseDeck:'raise',
  shoulderPress:'press',shoulderNeutral:'press',lateralRaise:'raise',rowNeutral:'row',rowWide:'row',
  latWide:'pulldown',latUnder:'pulldown',latClose:'pulldown',preacherCurl:'curl',tricepsDip:'dip',
  legExtension:'legextension',seatedCurl:'legcurl',lyingCurl:'legcurl',legPress:'squat',legPressIncline:'squat',
  hackSquat:'squat',smithSquat:'squat',smithCalf:'calf',hipAbduction:'hipAbduction',hipAdduction:'hipAdduction',
  standingCalf:'calf',seatedCalf:'calf',abCrunch:'crunch',backExtension:'hinge',gluteKickback:'hipExtension',
  hipThrust:'bridge',assistedPullup:'pullup'
};
function trainingMovementFamily(e){
  const v=e.media?.animation?.variant;
  return v?.pattern==='machine'?machineMovementFamilies[v.style]||'other':exerciseFamily(e);
}
