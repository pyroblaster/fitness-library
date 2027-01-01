# Task 52 - Running, Movement Explorer

[Open Running](../../index.html#groups/explorer/run). Educational illustration, pending independent review. The tracking view still advances 1.8 m per 800 ms stride (2.25 m/s at 1x). Neither the playback rate nor the joint positions come from a participant trial.

**Matched side views** at 0% right contact, 16% midstance, 32% toe-off, 41% flight and 66% right mid-swing. Read left to right. Same Explorer camera (90 degrees), layer and slider values. Crops are normalized by canvas height.

[Before](before.png)

![Original run at five stride events](before.png)

[After](after.png)

![Revised run at the same five events](after.png)

## Reference and scope

[Fukuchi et al., 2017](https://doi.org/10.7717/peerj.3298) describes treadmill running in standardized neutral shoes. Only the **2.5 m/s** condition was inspected. The [companion files](https://doi.org/10.6084/m9.figshare.4543435) give a check on the comparison using just RBDS001, not a population target. No trial data ships with the app.

- Use right contact as 0% and next right contact as 100%. For the example, inspect RhipAngZ25, RkneeAngZ25 and RankleAngZ25 against PercGcycle in RBDS001processed.txt. For timing and height, use RBDS001runT25forces.txt and RBDS001runT25markers.txt. The local comparison used Fy above 35 N for more than 40 consecutive samples to flag contact, discarding partial edge bouts and identifying the lower heel at onset. This is a local event proxy. Interpolate the mean Y of both ASIS and both PSIS markers and right heel-bottom Y between right contacts, then take the phase-wise median ignoring missing samples (37 complete cycles).
- The contact order agrees: right stance, flight, left stance, flight. The example's median contact interval was about 37% of a stride. The rig releases earlier at 32% and repeats on the other side at 50%. The 32% and 82% ticks are the last toe contacts and the start of the flight labels. Open flight intervals are (32,50) and (82,100) percent. No timeline or role changes.
- The [rig](../../js/motion-pose.js) is shorter, has heel/toe proxies instead of shoe markers, and uses an authored pelvis pivot and two-link solve. The comparison uses projected Y-up, +Z-forward directions. Positive knee flexion is thigh tilt minus shank tilt, with tilt measured forward from downward vertical. Hip flexion is thigh tilt relative to the projected pelvis axis. The ankle proxy is negative shank tilt minus toe-down sole pitch. Different landmarks, frames, speeds and footwear preclude matching absolute angles. [Hamner et al.](https://pubmed.ncbi.nlm.nih.gov/20691972/) informs the existing qualitative phase roles only. No EMG, force or strain prediction.

## What changed

The earlier run passed the contact test but combined a low pelvis with a high swing arc. Running now has a higher, less oscillatory root. The recovering leg trails the body longer. Toe-down rotation lifts the heel, with a second smaller lift to avoid reaching beyond the rig during terminal swing. The same planted pivots and inverse kinematics determine joint positions.

| Right cycle comparison | Reference example | Original rig | Revised rig |
|---|---|---|---|
| Knee flexion at 0 / 16 / 32% | 13 / 42 / 22 degrees | 37 / 67 / 57 | 23 / 50 / 42 |
| Swing knee peak | 85 degrees at 70% | 121 at 64% | 90 at 66% |
| Hip | Extends into release, flexes again toward late swing | Excessive thigh lift, about 71 degrees at 70% | About 43 degrees there. Extension turns around earlier than in the example. |
| Ankle | Dorsiflexes during loading, plantarflexes around release, then recovers | Remained dorsiflexed at 41% and 50% | Returns through neutral into plantarflexion in flight, then dorsiflexes. Reversal remains late. |
| Lower-leg recovery | Heel marker highest near 60% | Heel proxy highest near 62%, excessive knee folding | Earlier heel rise, peak near 57%, less folding, later knee peak |
| Pelvis | Marker centroid dips near 16% and peaks near 43% | Root trough/crest 15/40%, 84 mm excursion | Timing unchanged, 44 mm excursion. Smaller than the roughly 102 mm marker excursion. |

These are qualitative waveform comparisons with rounded examples. The ankle and pelvis differences remain open. No curve was imported or fitted.

## Targeted checks

- The original [running block](../../scripts/check_functional_atlas.py) passed 2,002 poses on main. The new ankle reversal check rejected that pose. Both sides passed the expanded block after the change: finite transforms, support and tracking-frame heel/toe pivots, clearance, reach, lengths, continuity, phase order, arm opposition, ground ticks and seam. Regression bounds use the old crouch and peak as failure examples.
- Applied [Task 49](../BIOMECHANICS.md) geometry checks locally to the run using its own support rule. No new hard failures. The same pre-existing elbow (~0.399 mm) and wrist (~7.77 mm) gaps remain. No baseline exemptions were added. Arm rotations agreed within 1e-8 and walking bones and props matched at 101 phases.
- Edge over local HTTP: EN 1440 light and HR 390 dark emulation. Checked six stage buttons, reduced motion, speed, playback, layers, camera, support labels, both sides' profile references, simulation links, visible role panels, cycle wrap and an anatomy link. Sampled rig geometry does not establish full-surface shoe contact or dynamic loading.
