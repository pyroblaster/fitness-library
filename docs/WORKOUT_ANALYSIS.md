# Workout Anatomy

The Planner analysis reads the current FL1 draft and existing exercise records. It updates when the draft changes. Analysis preferences are saved separately in `fitness.analysis.v1` and do not change shared workout codes.

## Calculation rules

- Every set row counts as one planned set, even when reps and weight are blank. A removed row does not count.
- Dynamic compound and isolation strength/hypertrophy entries count as working sets. Holds, rhythm exercises, mobility, flexibility, stretching, non-resistance stability, endurance and pole skills are separate activities.
- Primary and secondary muscle groups use the library's canonical region mapping. An exercise contributes once to each distinct group in each set, with primary taking precedence over secondary. Secondary sets are reported separately without a fractional multiplier.
- A muscle's exercise count counts distinct exercise IDs. Global working sets count set rows without duplicating them across muscle groups.
- Recorded reps accumulate entered values. External-load volume in kg-reps uses entered reps multiplied by entered kg for external weighted equipment only. Zero is a valid entry and blank is unavailable. Body mass and band resistance are not estimated. Dynamic mobility/stability repetitions are shown separately when entered. The rest field is never interpreted as exercise duration.
- Unknown exercise IDs, missing muscle metadata, unsupported activity or load classification, and missing set arrays are flagged. Known partial counts may still be useful. Missing muscle coverage prevents confident target comparisons and missing movement classification prevents coverage-gap inference.

## Targets and feedback

Targets are optional and user-defined for a single session or a weekly projection. Each period has a default target and optional per-muscle overrides. Minimum and maximum must be nonnegative integers and ordered. The optional high threshold must be between them and defaults to maximum. Weekly projection multiplies primary working sets by the explicitly entered number of identical sessions (1?14); it does not aggregate other sessions.

The map uses gray for untargeted, no planned sets or incomplete coverage, blue below target, green from minimum up to high, orange from high through maximum, and red above maximum. Targeted activity without a comparison uses purple; secondary-only work uses muted blue-gray. Labels accompany all colors. A target comparison applies to primary working sets of targeted groups only.

Similar normalized movement patterns with the same primary muscle and at least two planned working entries produce overlap feedback. An optional alternative is drawn from existing exercise records with the same primary muscle and compatible load class, a different known movement family, and no existing entry in the draft. It is an option to inspect, never an automatic substitution. Focused or unspecified goals do not generate missing-pattern feedback. Explicit full-, upper- or lower-body goals check horizontal and vertical pushing/pulling and/or knee- and hip-dominant patterns. Group coverage also checks chest, back/upper back and shoulders for upper-body goals, and quadriceps and hamstrings/glutes for lower-body goals, including primary or secondary working sets. These checks are descriptive coverage heuristics.

## Interaction and limitations

Both diagrams use the existing muscle-group regions, with front and rear selection by hover, touch and keyboard. The optional 3D view loads the existing model on demand and uses the existing shared body renderer. If WebGL fails, the diagrams remain available. Opening an exercise animation returns analysis to 2D so resources can be shared. The panel collapses on smaller screens and works in both themes and languages.

The analysis describes a plan. Group labels and movement classifications are approximate and do not measure actual muscle recruitment, mechanical tension, load distribution, exertion, fatigue or recovery. It does not estimate injury risk, diagnose conditions, prescribe optimal volume or infer training history. Repetitions and entered kg-reps remain session values even when the map displays a weekly set projection.

Run the browser checks with `python scripts/check_workout_analysis.py` (Playwright and Edge required).
