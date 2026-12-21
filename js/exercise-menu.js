// Browse by movement family. Each exercise belongs to one menu section;
// the muscle filter still includes all primary and secondary associations.
const exerciseSections = {
  chest: ['chestpress','pushup','fly'],
  back: ['row','pulldown','pullup','straightpull','shrug','pullapart'],
  shoulders: ['press','raise','upright','rotation'],
  arms: ['curl','extension','kickback','wrist'],
  lower: ['squat','lunge','hinge','stepup','bridge','legextension','legcurl',
    'calf','hipExtension','hipAbduction','hipFlexion'],
  core: ['crunch','legraise','plankhold','bird','sidebend'],
  mobility: ['balance','jointMobility','spineMobility','shoulderMobility'],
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
  if (variant.pattern === 'hip') {
    const hips = {extension:'hipExtension',abduction:'hipAbduction',flexion:'hipFlexion'};
    return hips[variant.style] || 'other';
  }
  if (variant.pattern === 'mobility') {
    if (['catcow','thoracic'].includes(variant.style)) return 'spineMobility';
    if (['armcircle','shoulderroll'].includes(variant.style)) return 'shoulderMobility';
    return 'jointMobility';
  }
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
