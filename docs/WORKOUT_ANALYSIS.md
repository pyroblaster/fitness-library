# Workout Anatomy

The Planner analysis reads the current FL1/FL2 draft and existing exercise records. It updates when the draft changes. Analysis preferences are saved separately in `fitness.analysis.v1` and do not change shared workout codes.

## Calculation rules

- Every set row counts as one planned set, even when reps and weight are blank. A removed row does not count.
- Dynamic compound and isolation strength/hypertrophy entries count as working sets. Holds, rhythm exercises, mobility, flexibility, stretching, non-resistance stability, endurance and pole skills are separate activities.
- Primary and secondary muscle groups use the library's canonical region mapping. An exercise contributes once to each distinct group in each set, with primary taking precedence over secondary. Secondary sets are reported separately without a fractional multiplier.
- A muscle's exercise count counts distinct exercise IDs. Global working sets count set rows without duplicating them across muscle groups.
- Recorded reps accumulate entered values. External-load volume in kg-reps uses entered reps multiplied by entered kg for external weighted equipment or explicitly entered added weight on a bodyweight resistance exercise. Weight means combined external kg across all implements, with legacy entered weights retained as recorded. Zero is a valid entry and blank is unavailable. Body mass and band resistance are not estimated. Other activity repetitions, entered duration and conditioning distance are reported separately when appropriate. The rest field is never interpreted as exercise duration.
- Unknown exercise IDs, missing muscle metadata, unsupported activity or load classification, and missing set arrays are flagged. Known partial counts may still be useful. Missing muscle coverage prevents confident target comparisons and missing movement classification prevents coverage-gap inference.

## Targets and feedback

Targets are optional and user-defined for a single session or a weekly projection. Each period has a default target and optional per-muscle overrides. Minimum and maximum must be nonnegative integers and ordered. The optional high threshold must be between them and defaults to maximum. Weekly projection multiplies primary working sets by the explicitly entered number of identical sessions (1–14); it does not aggregate other sessions.

The default automatic view uses relative volume when no target is configured or a weekly repeat frequency is missing. Shades of blue compare each muscle's primary set count to the largest such count in the draft: up to one third, up to two thirds, and above two thirds. This describes the distribution. Users may explicitly choose relative volume or target comparison. In target comparison, gray indicates no applicable comparison, blue below target, green from minimum up to high, orange from high through maximum, and red above maximum. Secondary and other activity involvement use separate outlines on the 2D map, with textual counts/statuses in both 2D and 3D. A configured comparison applies to primary working sets of targeted groups only.

Similar normalized movements with a shared muscle, at least one primary role and at least two planned working entries produce overlap feedback. Direct and secondary overlapping sets and the contributing exercise roles are reported separately. An alternative must share that primary muscle, use a different known movement family, fit available equipment and the selected maximum difficulty, and not already appear in the draft. Alternatives are prioritized by overlapping primary muscles, missing goal patterns, compatible equipment and matching difficulty. The default equipment preference uses equipment already present in the draft; the machine filter is grouped, so check the specific machine shown in the recommendation. Focused workout overlap may be intentional. View exercise opens the existing exercise detail. Replace opens a confirmation dialog showing muscle set counts, total working sets, overlap count and entered load volume before and after the proposed replacement. Confirm preserves set count and compatible repetitions/rest, clears weight, duration, distance, RIR and side for review, then saves the draft. Cancel leaves it intact. Focused or unspecified goals do not generate missing-pattern feedback. Explicit full-, upper- or lower-body goals check horizontal and vertical pushing/pulling and/or knee- and hip-dominant patterns. Group coverage also checks chest, back/upper back and shoulders for upper-body goals, and quadriceps and hamstrings/glutes for lower-body goals, including primary or secondary working sets. These checks are descriptive coverage heuristics.

## Set parameters and completeness

- Strength and hypertrophy use reps, total external kg, rest and optional RIR. Reps are required and external kg is required for weighted movements.
- Isometrics use hold duration, optional kg and rest. Duration is required. A static stretch remains in mobility and asks for duration and optional side.
- Mobility and non-resistance stability use repetitions or duration and optional side. Conditioning uses reps, seconds or metres and optional rest. Ambiguous exercises use a flexible reps/duration/load/rest/side layout. Missing required inputs are listed by exercise and set, with a direct link to the row. Missing metadata is reported separately.
- New rows duplicate all entered parameters from the immediately preceding row, with the first row blank. Entered-volume totals show the number of eligible sets with values so partial sums are not confused with zero. No required value is automatically filled or inferred from a missing field.

## Interaction and limitations

Both diagrams use the existing muscle-group regions, with front and rear selection by hover, touch and keyboard. The optional 3D view loads the existing model on demand and uses the existing shared body renderer. If WebGL fails, the diagrams remain available. Opening an exercise animation returns analysis to 2D so resources can be shared. The compact desktop panel is sticky with expandable settings and muscle details, and a feedback summary jumps to recommendations. At tablet/phone widths the sticky Workout/Analysis switch provides direct access to either view. Both themes and languages are supported.

The analysis describes a plan. Group labels and movement classifications are approximate and do not measure actual muscle recruitment, mechanical tension, load distribution, exertion, fatigue or recovery. It does not estimate injury risk, diagnose conditions, prescribe optimal volume or infer training history. Repetitions and entered kg-reps remain session values even when the map displays a weekly set projection.

Run the browser checks with `python scripts/check_workout_analysis.py` (Playwright and Edge required).
