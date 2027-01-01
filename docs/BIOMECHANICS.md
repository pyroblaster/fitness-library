# Task 49 - Offline rig geometry pilot

From the repository root, reuse this command for Tasks 50-53 with Python 3.10+, NumPy, Playwright and local Edge:

```sh
python -B scripts/check_biomechanics.py
```

The command writes JSON to stdout. Exit zero means the fixtures behaved as expected and the measured peaks match the [current named errors](../scripts/biomechanics_baseline.json). It does not certify geometric correctness. New hard failures, changed or resolved baseline peaks and failed controls require review. The script never updates the baseline. Compare peaks within 1e-8 m for numerical repeatability only. Each entry reports the worst sample over both sides per invariant, with one representative normalized phase. A peak can hide smaller changes elsewhere.

## Scope and evidence

[Catalogue animations](../data/exercises.json) supply the actual IDs and complete variant objects. Only the bilateral standing B hinge (rdl) and squat (standard) are allowed. The [Explorer dispatch](../js/functional-atlas.js) uses explorer-walk without a variant. Support events come from [walking.stages](../data/functional-atlas.json). [The adapter](../scripts/check_biomechanics.py) calls [motionPose](../js/motion-pose.js) on a blank page at 0 through 1 inclusive by 0.01 plus 1e-7 and 1 minus 1e-7. The [player](../js/movement.js) wraps phase modulo one. A sampled seam cannot exclude jumps elsewhere.

- Metres, Y up, +Z forward. Sixteen column-major affine rest-to-world transforms feed the renderer. Slots 0-2 are trunk, pelvis and head. Slots 3-8 and 9-14 are the two arm/leg chains. Slot 15 is identity. Rigid transforms use 16 float32 epsilons for orthogonality and determinant arithmetic. The [shared mesh reader](../scripts/motion_clearance.py) decodes signed positions in 0.0001 m bins. The point budget is one bin per axis at each of two ends (0.34641 mm), doubled for changes between two spans. These are engineering tolerances.
- The bar is a moving cylinder between two endpoints. The variant's grasp width and wrist offset define each contact. Plates use the same sampled skin test as [clearance](../scripts/check_motion_clearance.py), with its 1 mm end and 2 mm radial allowances. Arm skin is excluded. Sampled intersections are advisory here. The original CLI keeps its assertions.
- Only the two standing cases anchor heel and toe to their initial positions. Walking uses the [existing gait check](../scripts/check_functional_atlas.py) and walkingFoot tracking frame (0.72 m per illustrated cycle), switching from heel to toe at local phase 0.44 during support. Swing and scrolling ground ticks are excluded from fixed contact. Release, ballistic and moving-bench constraints are unimplemented.
- Relative elbow and knee frame excursions from phase zero are warnings without a clinical threshold. The [ISB lower-body](https://pubmed.ncbi.nlm.nih.gov/11934426/) and [upper-limb](https://pubmed.ncbi.nlm.nih.gov/15844264/) conventions are reference context. No anatomical coordinate calibration or participant measurements are available. These illustrations do not estimate [force or torque](https://openstax.org/books/college-physics-2e/pages/9-6-forces-and-torques-in-muscles-and-joints), loads, activation or injury risk. Independent review remains pending.

## Observed baseline

The three cases yielded 309 frames. The identity control passed. Displaced elbow, reflected rotation, displaced shaft, whole-rig support slide, pre-wrap jump and nonfinite entry were rejected. The default clearance CLI reported 118 animations and 1,743 samples before and after the helper extraction.

At Task 49 both lifts had elbow and knee gaps of about 0.475 and 0.366 mm. Walking has elbow and wrist gaps of about 0.399 and 7.769 mm. The target link lengths in variantPose and the walking arm offsets differ from rest-pivot distances. For example, the walking forearm target spans about 247.49 mm versus 255.26 mm between its rig landmarks. Review those offsets before changing the baseline. Geometry and animation remain unchanged.

### Task 51 - Reviewed baseline change

The [standing barbell RDL check](rdl/README.md) found the nominal link lengths left small knee and elbow gaps. After deriving these lengths from the rest pivots, the validator reported the two old peaks as resolved. Removed only those two expected errors from the JSON. Both control cases and all thresholds are unchanged. At that checkpoint four squat and walking issues remained open.

### Task 53 - Standing barbell squat

The [standing squat comparison](squat/README.md) records the viewer and stance regression. Solving with rest-pivot lengths resolved only the standing squat elbow and knee errors. The pilot rejected those two stale expectations before their removal. The walking entries and tolerances are unchanged.
