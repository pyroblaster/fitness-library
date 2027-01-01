# Task 50 - Walking in Movement Explorer

[Open walking](../../index.html#groups/explorer/walk). This is an educational rig illustration. Independent review is pending.

[The walk](../../js/motion-pose.js) computes both ankle targets before building the trunk. Each leg limits the height of its hip socket to ankle height plus the vertical component of the available leg reach. Subtract the rotated socket offset to obtain a common pelvis bound. A smooth minimum blends the two bounds through double support. A small allowance avoids the straight-leg IK singularity and a twice-per-cycle loading dip allows initial flexion. The reduced toe roll and earlier swing lift keep the same heel and toe anchors. The existing two-link solver chooses the knee. The offsets and timings are illustration choices.

## Matched Explorer captures

Left to right: **0%** initial contact, **10%** loading response boundary, **25%** midstance, **70%** early swing. The right leg leads at zero. These are native side-view canvas captures at 90 degrees, skeletal layer, identical slider phases and reduced motion at 1440 x 960. The stage was center-cropped and normalized to the same height. Both image sets use the existing automatic cycle framing. Use the joint coordinates for distances.

[Before (Task 49)](before.png)

![Original side views, phases 0, 10, 25 and 70 percent](before.png)

[After](after.png)

![Corrected side views, phases 0, 10, 25 and 70 percent](after.png)

## Rig calculations

Sample motionPose('explorer-walk', phase) with phase in [0,1]. Project the hip, knee and ankle pivots into Y up, Z forward. For a proximal-to-distal vector v set tilt = atan2(v.z, -v.y) in degrees. Hip flexion = thigh tilt minus downward pelvic-axis tilt. Knee flexion = thigh tilt minus shank tilt. Ankle dorsiflexion = negative shank tilt minus toe-down sole pitch. Negative values denote the opposite direction. These are projected illustration angles with a level foot and vertical shank defining ankle zero. Reach is the 3D hip-to-ankle distance in metres.

Each cell lists **hip / knee / ankle** in degrees. Both legs are sampled at the same global phase. Left initial contact occurs at 50%.

| Cycle | Right before | Right after | Left before | Left after | Right reach before / after |
|---|---|---|---|---|---|
| 0% | 31.51 / 38.99 / 19.48 | 15.41 / 5.60 / 2.19 | 10.07 / 47.31 / 28.39 | -1.89 / 20.27 / 16.46 | 0.72835 / 0.77155 |
| 10% | 26.03 / 36.41 / 10.44 | 15.94 / 15.23 / -0.65 | 10.72 / 55.69 / 17.04 | -0.16 / 33.30 / 15.52 | 0.73398 / 0.76568 |
| 25% | 16.62 / 33.47 / 16.85 | 6.82 / 12.20 / 5.38 | 22.27 / 66.34 / 28.73 | 22.72 / 66.04 / 24.92 | 0.73998 / 0.76812 |
| 40% | 10.85 / 38.50 / 27.59 | -3.85 / 5.66 / 9.44 | 34.70 / 50.39 / 21.37 | 20.07 / 20.32 / 5.38 | 0.72953 / 0.77153 |
| 60% | 10.72 / 55.69 / 17.04 | -0.16 / 33.30 / 15.52 | 26.03 / 36.41 / 10.44 | 15.94 / 15.23 / -0.65 | 0.68338 / 0.74018 |
| 70% | 14.38 / 60.36 / 24.27 | 12.86 / 57.19 / 24.17 | 19.45 / 33.85 / 14.44 | 10.55 / 14.75 / 4.24 | 0.66820 / 0.67864 |

## Phase comparison and limits

[Fukuchi et al., 2018, Figure 3G](https://doi.org/10.7717/peerj.4640) shows the young group's measured overground ensemble. Reading the dashed comfortable trace visually gives roughly 10-15 degrees at 10%, about 10 at 25%, a few degrees at 40%, about 30 at 60% and around 60 at 70%. These approximate readings describe a small loading bend, extension and a larger swing bend. The illustration retains more flexion at contact and through parts of stance. It now reproduces the order of those events. No trace fitting, dataset import or measured activation. The [angle example](https://learning-kinematics-of-walking.netlify.app/step05) and [event example](https://learning-kinematics-of-walking.netlify.app/step09) inform sign and phase conventions. Here contacts are authored events, and the landmarks are rig pivots.

The [walking block](../../scripts/check_functional_atlas.py) passed locally on Edge for 1,001 samples per side, including contact in the moving reference frame, swing clearance, loop, joint continuity, segment lengths and phase order. Its midstance guards require removing at least half the old bend and recovering half the lost reach. They are regression checks specific to this model. The pre-change pose failed phase order. [Task 49](../BIOMECHANICS.md) retained its six named errors. The walking arm gaps remain unresolved. Explorer smoke covered HR desktop reduced motion and EN mobile emulation, phase, speed, playback, layers and camera. Independent anatomical review and synchronized measurement remain pending.
