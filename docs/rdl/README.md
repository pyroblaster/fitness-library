# Task 51 - Standing barbell Romanian deadlift

Exercise `romanian-deadlift-stand-b-b` only. Educational animation, pending independent review. Open the exercise library and search for the standing barbell Romanian deadlift. [Before](before.png) and [after](after.png) show the real viewer at 90 degrees, phase 0, 25 and 50%, left to right.

![Original standing barbell Romanian deadlift](before.png)

![Updated standing barbell Romanian deadlift](after.png)

## Geometry and evidence

[NSCA technique](https://www.nsca.com/education/articles/kinetic-select/romanian-deadlift-rdl/) informed the backward hip travel, slight knee bend, straight arms and close bar. Its depth cue is just below the knees or the limit of a neutral spine. The deeper position here illustrates the reachable geometry of this rig only. [Lee et al. (2018)](https://pubmed.ncbi.nlm.nih.gov/30662500/) compared acute EMG and kinetics. Neither source supplies these keyframes, training outcomes or injury thresholds.

The [pose](../../js/motion-pose.js) solves both legs from fixed feet. Trunk and head turn together. For a common shaft Z, subtract lateral reach from the extended arm length in quadrature. Solve the vertical drop and wrist pitch including the rotated grip offset. Both elbows lie on the respective shoulder-to-wrist lines. The [viewer](../../js/movement.js) curls fingers around this grip axis only when the pose supplies a shaft radius.

## Local checks

Metres, +Z forward. Hip flexion uses thigh relative to pelvis, knee flexion the thigh/shank bend, trunk the forward tilt from vertical. The last column is trunk minus pelvis pitch, a continuity proxy. These are illustrated sagittal angles in degrees. There are no separate lumbar vertebrae in this rig.

| Phase | Old bar Y / Z | New bar Y / Z | Hip | Knee | Trunk | Relative pitch |
|---|---|---|---:|---:|---:|---:|
| 0% | .830 / .170 | .783 / .091 | 7.0 | 14.0 | 0 | 0 |
| 25% | .696 / .235 | .639 / .057 | 60.8 | 19.5 | 43.5 | 2.175 |
| 50% | .424 / .331 | .264 / .046 | 114.65 | 25.0 | 87 | 4.35 |
| 75% | .696 / .235 | .639 / .057 | 60.8 | 19.5 | 43.5 | 2.175 |
| 100% | .830 / .170 | .783 / .091 | 7.0 | 14.0 | 0 | 0 |

- Compared 401 evenly spaced phases against the pre-change main pose. Forward excursion on descent fell from 160.66 mm to zero. The shaft travels 45 mm rearward as the legs recede. At the bottom the ankle and knee centres are 77 and 430 mm high. The shaft is about 11 mm above their midpoint. Hip travel is 257 mm rearward. The largest adjacent trunk step was 0.684 degrees or less. Both feet had constant transforms, with extended elbows and maximum bilateral grip-anchor error below 1e-7 m at +/-225 mm along the shaft. Endpoints matched.
- At those phases a local offline mesh probe applied the shipped vertex blends and reproduced the RDL grip curl. Minimum projected triangle distance from the shaft axis minus the 15 mm radius was 9.17-29.33 mm across the leg samples. Minimum hand margin was about 0.27 mm. A further non-hand vertex check found no penetration. The lateral body envelope stayed within 259 mm of centre, inside the plate starts at 550 mm. The 145 mm plates cleared the ground by at least 119 mm. Mesh sole samples were about 6 mm above the plane at the fixed rig support. Sampled clearances cannot exclude all inter-frame intersections or establish contact pressure.
- [Task 49](../BIOMECHANICS.md) matched the revised baseline with no new errors. The [clearance CLI](../../scripts/check_motion_clearance.py) was restricted in memory to this exercise and the conventional standing barbell deadlift (26 samples). Before/after poses and props matched at 101 phases each for conventional and sumo deadlift, single-leg RDL, good morning and another RDL. An identical config under a different ID also retained its old poses. The exercise dialog was checked locally in Edge at desktop HR and emulated mobile EN, including a switch to the conventional lift and grip reset.
