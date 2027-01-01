# Task 53 - Standing barbell squat

In [Exercises](../../index.html#library), search for **Standing barbell squat** or **Čučanj u stajanju – šipka**. Only `squat-stand-b-b` uses this pose. Before and after were captured in the real viewer at 1440 x 960, orbit 90° and 0°, identical tilt and layer, automatic model framing. Read each strip left to right at 0, 25, 50, 75 and 100% of the four-second cycle.

| Camera | Before | After |
|---|---|---|
| Side | [Original cycle](before-side.png) | [Revised cycle](after-side.png) |
| Front | [Original cycle](before-front.png) | [Revised cycle](after-front.png) |

## Geometry

The old shaft followed the torso but floated about 30 mm behind the upper back. Its top projection was 88 mm behind the model heel proxy. Knee displacement across the foot plane went from 32 mm inward to 8 mm outward. The original curl intersected the shaft even though the grip anchors followed it.

[Pose code](../../js/motion-pose.js) now uses one 300 mm ankle spacing and 12° toe-out per side. A rest-mesh support plane fixes both heel and forefoot (ankle Y 67.55 mm, local X rotation -1.919°). Knees follow the fixed foot planes. Shank and thigh inclinations and rest lengths determine the pelvis. At the bottom the hip pivot remains 56 mm higher than the knee. The knee can travel beyond the toe. These choices suit this rig. [Escamilla et al.](https://pubmed.ncbi.nlm.nih.gov/11404665/) compared different stances. Their results do not define a universal depth, stance or knee limit.

The trunk rotates to keep its upper-back rack over +20 mm forward of the ankle line. Both arms solve to the same horizontal shaft at ±335 mm using rest link lengths. Only this ID additionally opts into the [existing bar grip](../../js/movement.js). The shaft projection stays inside the illustrated support span (about -35 to +112 mm). That is a static visual check. The model has no combined centre of mass or measured pressure.

## Projected illustration angles

Degrees, symmetric sides, +Y up, +Z forward. Hip flexion is thigh inclination behind vertical plus pelvic forward pitch. Knee flexion is the signed thigh/shank angle in side projection. Ankle dorsiflexion is forward shin inclination in the fixed foot frame relative to the rig's neutral axes. Trunk is forward pitch from vertical. These projections are not full [ISB joint coordinates](https://pubmed.ncbi.nlm.nih.gov/11934426/). No measured trial was fitted. Independent review is pending.

| Phase | Hip before / after | Knee before / after | Ankle before / after | Trunk before / after | Shaft height before / after (m) |
|---|---|---|---|---|---|
| 0% | 1.9 / 13.1 | 4.1 / 8.9 | 1.2 / 7.9 | 0 / 11.7 | 1.397 / 1.394 |
| 25% | 57.8 / 68.6 | 76.0 / 60.6 | 31.1 / 20.4 | 16.5 / 30.3 | 1.234 / 1.237 |
| 50% | 100.2 / 113.4 | 105.1 / 112.4 | 30.7 / 32.9 | 33 / 36.5 | 1.024 / 0.938 |
| 75% | 57.8 / 68.6 | 76.0 / 60.6 | 31.1 / 20.4 | 16.5 / 30.3 | 1.234 / 1.237 |
| 100% | 1.9 / 13.1 | 4.1 / 8.9 | 1.2 / 7.9 | 0 / 11.7 | 1.397 / 1.394 |

## Targeted local evidence

- Run `python -B scripts/check_standing_squat.py` from the repository root with the [Task 49 setup](../BIOMECHANICS.md). All 401 phases passed fixed foot, tracking, two-sided grip, clearance and motion checks. Flexion increased on descent and reversed on ascent. Largest adjacent joint step was under 0.83°. The trunk reached 36.8° shortly before the turnaround. No singular solve or endpoint jump was detected.
- A separate 401-frame mesh probe applied the shipped hand curl and skin weights. Shaft surface gaps to projected upper-back, arm and hand triangles were approximately 0.14, 33.9 and 0.27 mm respectively. Both grip landmarks stayed on the shaft within 0.001 mm. Skin stayed inside ±369 mm, plates began at ±550 mm and their lowest edge stayed 793 mm above ground (rounded). Sole minima were within 0.01 mm of the support plane. Sampled results cannot exclude between-frame intersections or establish pressure, forces, dynamic balance or individual safety.
- Task 49 passed with the two corrected squat gaps retired. The [clearance check](../../scripts/check_motion_clearance.py) was filtered in memory to this exercise and the front squat (26 samples). Front, box, hold, sumo and narrow control poses and props matched main before the change at 101 phases each, as did a different ID with this same configuration. Local Edge smoke covered Croatian desktop, English mobile emulation and resetting the grip on the front squat.
