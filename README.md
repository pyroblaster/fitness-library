# Fitness Library

Fitness Library is a free, non-commercial exercise and anatomy reference. The interface defaults to Croatian and can be switched to English. The README and development documentation are in English.

## Run locally

Serve the project root over HTTP. With Python 3 installed, run

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [Fitness Library](http://127.0.0.1:8000/) or use VS Code Live Server. Opening the HTML file directly can block the JSON request. No build step, backend or user account is required. Keep relative paths intact when publishing to GitHub Pages.

## Explore the library

Fitness Library uses a shared Sports Science Journal design across every route, with warm ivory and charcoal themes, locally hosted Playfair Display, Inter and DM Mono fonts, and compact functional controls. The approved editorial homepage uses the original front/back anatomical renders. Search from the full-width homepage field or press Ctrl+K (Cmd+K on Mac) to open global search. The anatomy, movement and practice columns link directly to the existing modules, with shortcuts to all populated exercise categories. See the [desktop light](docs/screenshots/homepage-desktop-light.png) and [mobile dark](docs/screenshots/homepage-mobile-dark.png) test screenshots. The sticky navigation groups Anatomy, Exercises, Sports, Guides and Workout Planner into disclosure menus. Choose an exercise body group or training category, then use the contextual library browser to refine movement families such as presses, curls, squats, mobility, balance and conditioning drills. Counts show the catalogue totals for each menu, and the result count reflects active filters and search. Combine these controls and select a result to read instructions, muscle roles, common mistakes and breathing cues. On phones the header becomes a compact expandable menu. The browser remembers the language and light/dark theme when local storage is available.

Compare the unified design across the homepage, library, anatomy, sports, breathing, pain map and planner in [desktop screenshots](docs/screenshots/journal-desktop-comparison.png) and [mobile screenshots](docs/screenshots/journal-mobile-comparison.png), each in both themes. The approved homepage desktop-light and mobile-dark screenshot baselines remain pixel-identical.

## Workout Planner

Open **Workout Planner → Create Workout**, or visit `#planner`. Search all 1104 exercises in Croatian or English, filter by muscle and equipment, and add exercises in the desired order. Each exercise begins with one empty set. Add, remove or move exercises and individual sets. Add set copies the immediately preceding set, including blank values, while a first set starts empty. Fields adapt to resistance, timed holds, mobility and conditioning. Strength load means total external kg across all implements, with optional RIR (repetitions in reserve). Duration and rest are independent. Fractional weights, zero and blank values are preserved. Volume reports entered resistance reps multiplied by external kg, with completion counts for partial totals. The current draft is automatically saved in this browser.

Hover over an exercise thumbnail to open an animated preview, or click, tap, Enter or Space to open it explicitly. Escape or the close button dismisses it. Both the picker and workspace use the existing exercise images and a single WebGL exercise player. Animations load on demand, start paused with reduced motion, and fall back to the existing static image when the renderer is unavailable.

**Share workout** produces a portable `FL1.` code for legacy fields, `FL2.` for extended set parameters, or `FL3.` for workouts containing sequence instances and, for reasonably sized codes, a shareable link at `#planner/import/<code>`. **Import code** accepts the code or link, including the prototype's older `#workout=...` links. Valid imports restore the stored values and order. Invalid imports preserve the current draft. Codes contain exercise IDs and workout values. They are readable portable data, so share them with the people you intend to have access to the workout. The planner stores one draft and a reusable sequence library locally per browser origin. Saved workouts, weekly schedules and completed session history are stored separately in this browser. Account-based synchronization remains outside the current feature.

### Reusable sequences

Choose **Create sequence** in the Workout Planner, name it, search and add catalogue exercises, order the steps, enter optional defaults and save. Choose **Add sequence** to insert any saved definition as many times as needed. Expand an instance to select its side and rounds, set between-exercise and between-round rest, override individual step parameters or apply a duration to all compatible timed steps. The execution preview lists every round in order. Both sides executes all right-side rounds before all left-side rounds. Edit shared definitions explicitly; reordering preserves each instance's overrides by step ID. Duplicate, move and remove instances independently. Saved definitions survive workout imports, and referenced definitions cannot be deleted. FL3 shares each referenced definition once and protects unrelated local definitions during import. The existing library's exercise data is used; sequences can combine resistance, mobility, timed and conditioning exercises. See [data schema](docs/DATA_SCHEMA.md) and [analysis rules](docs/WORKOUT_ANALYSIS.md).

The [desktop dark](docs/screenshots/planner-desktop-dark.png), [desktop light](docs/screenshots/planner-desktop-light.png), [mobile dark](docs/screenshots/planner-mobile-dark.png), [mobile light](docs/screenshots/planner-mobile-light.png), [desktop 3D preview](docs/screenshots/planner-desktop-preview.png) and [mobile 3D preview](docs/screenshots/planner-mobile-preview.png) screenshots show a test draft created in an isolated browser. A new planner starts empty.

## Movement Science

Open **Guides → Evidence Library** (`#evidence`) to search 34 curated publications by topic, title, author, PMID or DOI. Each record includes design, population, sample information, findings, applications, limitations, source and verification date. Direct exercise evidence, indirect evidence and general training guidance are labeled on links. Bibliographic metadata and public abstracts were checked on 2026-12-23. Independent scientific and translation review is pending. The initial biomechanics and functional anatomy profiles cover five exercise records and all 17 existing muscle groups. Other exercises retain the existing guidance and explicitly indicate that exercise-specific review is pending. The illustrations are qualitative, with no measured joint forces or activation percentages.

**Exercises → Exercise comparison** (`#compare`) compares up to three catalogue entries and provides direct planner add/standalone replacement. Related exercise names open the existing animation dialog. **Guides → Knowledge Center** (`#knowledge`) contains seven bilingual articles with expandable scientific detail and linked publications.

**Workout Planner → Weekly planner** (`#weekly`) saves named drafts, duplicates workouts and assigns workouts to dates within navigable weeks. Scheduled working sets are counted by primary and secondary muscle roles; mobility, isometric, stability, endurance and skill executions are reported separately. Optional user-entered weekly primary-set targets apply to the scheduled totals. Shared sequence definitions remain reusable and are resolved in execution order.

**Workout mode** (`#workout`) starts a saved workout and logs each set or sequence execution. Planned values are displayed next to blank actual-input fields, with optional explicit copying. Rest and timed-hold timers, RIR/RPE, and exercise animations are available. An active session survives reload. **Training history** (`#history`) stores completed sessions with separate planned and actual parameters, and plots entered external resistance volume, repetitions, duration and distance by session or selected exercise. Export and validated JSON backup import are available in the weekly planner and history. The existing FL1–FL3 sharing formats are unchanged.

Run `python scripts/check_movement_science.py` with Playwright and Edge to verify the new routes, local training state and workflow. See [data schema](docs/DATA_SCHEMA.md) and [source register](docs/DATA_SOURCES.md).

## Exercise demonstrations

The bodybuilding expansion adds 168 exercise variations across 53 movement families, including preacher and Bayesian curls, face pulls, Arnold presses, decline presses, dips, cable flyes, Bulgarian split squats, good mornings, hanging leg raises and other targeted strength movements. Search bodybuilding or use the Hypertrophy filter. Exercise details include movement-specific anatomy and technique context, illustrative training ranges, rest, progression and related catalogue variations. Training examples for healthy adults link to the 2026 ACSM position stand and a 2023 resistance-training review; adapt them to individual experience and tolerance.

The library includes 1104 exercises and variations across beginner, intermediate and advanced levels. The catalogue has 121 mobility, 185 stability, 81 endurance, 183 isometric, 110 flexibility, 53 stretching and 670 hypertrophy records. Categories can overlap. Open **Exercises → Gym machines** (`#library/machines`) for 47 machine variations spanning chest and shoulder presses, pec deck, rows and pulldowns, biceps and triceps machines, leg press, extension and curl, Smith and hack squats, hip machines, calf raises, core machines and assisted pull-ups. Choose the Machine equipment filter in either the library or planner to include weight and cable machines. Specific machine names remain searchable and appear in exercise details. The Flexibility and Stretching training categories provide dedicated views (`#flexibility` and `#stretching`), with active range-of-motion drills and static or dynamic stretches grouped by body area. Filter by muscle, equipment, training category or difficulty. Search accepts multiple words and Croatian text with or without diacritics. Browse results in pages of 24. Each card shows a transparent rendered WebP preview. The image and live 3D stage use the theme surface in both themes. Open one to play, pause, scrub, slow down or rotate the exercise. Isometric demonstrations show held positions and rhythmic exercises use shorter loops. Playback duration illustrates the movement and does not prescribe a training interval. The player starts paused when reduced motion is enabled. If WebGL 2 or the model is unavailable, the preview and instructions remain visible.

The interface uses a burgundy and red accent palette. Inside anatomical demonstrations, lime marks primary target muscles, blue marks secondary muscles and gold marks selected associated tendon surfaces. For stretches the primary highlight identifies the target tissue. Tendon view shows these surfaces through surrounding tissue. Skeleton view hides the muscle and tendon layers. Colors remain constant throughout the repetition and apply to both sides of paired structures. They do not measure activation, tendon load or phase-specific recruitment.

The movements are illustrative poses on a simplified [Z-Anatomy model](assets/Z-ANATOMY.md). They have not been independently reviewed for clinical or rehabilitation use.

Generated free-weight movements use clearance volumes fitted to the anatomy mesh and equipment dimensions. A barbell has one shared shaft and two synchronized hand grips. Dumbbells, kettlebells and plates use clearance checks against the torso, head, legs, support equipment and the other free weight. Elbow bending keeps the upper and lower arm frames coordinated, and supported push-ups use reachable hand positions. Machine movements use illustrative seats, pads, guide rails, handles and levers linked to the limb poses. Machine configurations vary by manufacturer. These are geometric animation constraints; mesh deformation and complex contact still require visual review.

## Sports

Open **Sports → Pole Dance** (`#sports/poledance`) to browse 37 exercise records, including 19 new pole-specific demonstrations and 18 existing conditioning or flexibility exercises. Subgroups cover fundamentals and grips, spins, climbs and holds, conditioning, and flexibility and stretching. Pole-specific techniques appear first, and the same muscle, difficulty, category and equipment filters apply. The collection includes baseball and half-bracket grips, pole walks and dip turns, chair and fireman spins, low climbing and sitting preparation, pole-supported strength drills, tuck/pike/straddle raises and mobility work.

The original 3D demonstrations use a fixed vertical pole with articulated grips, turns around its axis and highlighted anatomical regions. These are illustrative, unreviewed animations. For off-floor skills, practise low with an appropriate crash mat and qualified instructor. The source links in individual records connect to technique references. Sports collections share stable exercise IDs with the ordinary library and the Workout Planner, where searching Pole Dance or selecting Dance pole finds relevant entries.

## Breathing exercises

Open **Breathing** from Guides or the Overview shortcut. The module has 25 additional bilingual drills for foundations, pacing and relaxation, posture and mobility, and core coordination. Select an exercise and start the optional phase guide to see inhalation, exhalation and body-position motion in two synchronized 3D viewers. Adjust the demonstration speed, scrub the cycle, rotate the respiratory cutaway, or switch among lungs, diaphragm, ribs, core and pelvic close-up. The box-breathing drill offers optional short pauses that can be skipped. Timings are illustrative and can be adapted to a comfortable rhythm.

The learning guide explains how the lungs, diaphragm and intercostal muscles cooperate during breathing, how abdominal pressure and trunk stabilization relate to the pelvis and hips, and the distinction between respiratory movement and tendon loading. Each drill has technique, muscle and posture context, reminders and linked sources. The cutaway uses lung lobes, airways, skeletal and muscle surfaces adapted from the same licensed Z-Anatomy archive. Motion magnitude and airflow markers are illustrative rather than clinical measures. If WebGL is unavailable, an animated 2D respiratory schematic and rendered posture references remain usable.

## Anatomy Explorer

Open the interactive Anatomical atlas from the homepage or use Anatomy in the navigation. Visit `#anatomy` for the group overview. Drag horizontally to turn the 3D figure and vertically to move it. You can also focus the figure and use the arrow keys. Use the zoom buttons or scroll the mouse wheel over the 3D box for a closer look. Select the fullscreen button (⛶) in either 3D view to expand the model; exit with the same button or Escape. The 2D diagrams remain available when WebGL 2 or the model is unavailable.

In **Group overview**, select a region on the figure or use the dropdown. Muscle profiles link to exercise instructions and previews. The overview's Tendons layer covers the Achilles, quadriceps, distal biceps and distal triceps tendons. Only the Achilles has its own mesh in this overview. The other three highlights show approximate attachment regions. Choose the connected muscle to explore related exercises.

Open **Detailed atlas** for the [Z-Anatomy model](assets/Z-ANATOMY.md). It loads a separate compressed asset of about 20 MB on demand. Search by source name, filter by tissue, region or side, and click a structure to highlight it. Choose **Focus selection** for a close-up, **Isolate** to hide surrounding tissue or **Full body** to restore the figure. Use the arrow keys to rotate and tilt, + and − to zoom and Home to reset the camera. Select the pan button (✥) or hold Shift while dragging to move the body across the viewport; the reset button restores the original camera.

Selected structures link to available **Foot & ankle** profiles. The four joint shortcuts and global search use the same structure links, for example [FHL](#groups/functional/fhl), [talus](#groups/functional/talus) and [ATFL](#groups/functional/atfl). Coverage is right-sided. Context geometry, grouped surfaces, related muscle profiles and gaps are labeled separately. Use **Return to selection** or browser Back to resume the Detailed Atlas selection in the same tab.

Select a paired structure and choose **Left**, **Right** or **Both sides**. **Focus selection** and **Isolate** apply to the selected side or the exact pair, including the same head and tissue. Use one click, tap, Enter or Space. Filters keep the current selection even when the directory has no matching rows. Midline structures and entries without a verified counterpart stay single.

Choose **Bones** in the [Detailed Atlas](#groups/atlas) or enable **Show bones** to load the 3.32 MB [bone layer](data/atlas-bones.json) on demand. Adjust opacity and select a bone on the model or in the directory. Use **Isolate** for an individual object and **Full body** to leave isolation. Without WebGL 2 the searchable list remains available.

Choose **Ligaments** or enable **Show ligaments** to load the separate [ligament layer](data/atlas-ligaments.json). Adjust its opacity independently of bones. Search for ATFL or CFL to find the right ankle meshes linked to the regional atlas. The list includes 234 source objects with English names. Grouped, missing and ambiguous surfaces remain excluded.

The directory includes 462 muscle pieces and 237 tendon surfaces. These counts include sides and individual heads. They do not represent unique muscles or tendons. The source labels remain in English and anatomical terminology. Only existing group profiles provide localized explanations and exercise links. Deep selections are drawn over surrounding tissue.

The 3D model loads on entry to the explorer (about 14 MB). [Écorché](https://github.com/Charleeh/ecorche) is licensed under [CC BY-SA 4.0](assets/CC-BY-SA-4.0.txt). Based on BodyParts3D, © The Database Center for Life Science, CC BY 4.0, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0. See the [full credits](assets/ECORCHE-ATTRIBUTION.md).

## Pain map

Open **Pain map** from Guides, Overview or search results. The rotatable 3D anatomical map and front/back 2D fallback cover 19 approximate body regions and 29 pain presentations, including neck and back pain, tendon-related pain, osteoarthritis, muscle strains, ankle instability, plantar heel pain, frozen shoulder, carpal tunnel symptoms, jaw pain, headache and forefoot pain. Select a region or search for a condition; some regions offer multiple presentations. Each entry describes common symptoms, affected structures and function, relevant exercise approaches, research findings and evidence limitations. It includes local assessment reminders and links to the original papers, guidelines and clinical resources. The examples link to existing animated exercises and written movement examples where appropriate.

The map describes educational examples, not individual diagnoses or guaranteed cures. It identifies symptoms requiring assessment and includes entries such as unexplained chest pain and suspected sciatica where a generic exercise list is inappropriate. The cited studies apply to their specific populations and programs. The original bilingual summaries and exercise associations need independent clinical and translation review.

## Project structure

- `index.html` contains the responsive shell and main views.
- `css/theme.css` is the shared source of palette, typography, spacing, surface, radius and semantic color tokens. `css/styles.css` defines shared controls and responsive layouts. `css/home.css` retains the approved homepage composition.
- `js/navigation.js`, `css/navigation.css` and `css/theme.css` provide central navigation, global search and theme controls.
- `js/planner.js` and `css/planner.css` provide the workout draft, picker, input controls, previews and FL1/FL2/FL3 import/export. `js/planner-sets.js` defines exercise-specific field layouts and replacement parameter handling.
- `js/app.js` handles navigation, search, filters and details.
- `js/exercise-menu.js` defines the exercise groups and movement families used in the submenus.
- `js/translations.js` holds Croatian and English interface strings.
- `js/anatomy.js`, `css/anatomy.css` and `data/anatomy.json` define the interactive diagrams, presentation and referenced muscle profiles.
- `js/body3d.js` renders the bundled `assets/ecorche.glb` model with WebGL 2.
- `js/atlas.js` renders the indexed Z-Anatomy surfaces in `assets/atlas.bin.gz` using `data/atlas.json`.
- `data/exercises.json` contains bilingual exercise records and muscle names in Croatian, English and Latin.
- `js/motion-pose.js` defines exercise movements. `js/movement.js` plays them on `assets/movement.bin.gz`. Card previews are in `assets/exercises/`.
- `scripts/exercise_families.tsv`, `scripts/conditioning_families.tsv` and `scripts/expand_exercises.py` define and generate the expanded catalogue. `scripts/render_previews.py` renders its previews in a local browser. These development tools are optional for serving the static site.
- `scripts/check_motion_clearance.py` checks sampled anatomy vertices against solid weights and chest-support benches, verifies shared barbell grips and arm lengths, and verifies the decline push-up support position. The optional `--all-weights` flag includes the generated free-weight catalogue.
- Run `python -B scripts/check_biomechanics.py` for the [three-case pose QA pilot](docs/BIOMECHANICS.md). A successful regression run still reports the named joint gaps.
- `js/planner-sequences.js` validates and resolves shared definitions and instances; `js/planner-sequence-ui.js` and `css/planner-sequences.css` provide the editor and cards.
- `scripts/check_workout_sequences.py` tests the real sequence editor, mixed workout analysis, FL3 import/export and responsive UI in Playwright.
- `scripts/check_design_system.py` verifies shared colors, typography, header geometry, active navigation, contrast, responsive routes and key interactive controls in both themes and languages. Pass `--screenshots <directory>` for visual comparison.
- `scripts/check_homepage.py` tests homepage links, local assets, search, keyboard navigation, languages, themes and responsive layout under the repository subpath. Pass `--screenshots <directory>` to capture desktop and mobile references.
- `scripts/check_workout_planner.py` tests the real planner and existing routes under a repository subpath using Playwright and Edge. Pass `--screenshots docs/screenshots` to capture the test draft at desktop and mobile sizes.
- `data/breathing.json`, `js/breathing.js`, `js/breathing-anatomy.js` and `css/breathing.css` provide the respiratory learning module. `scripts/build_breathing_anatomy.py` and `scripts/render_breathing_previews.py` generate its model and images.
- `data/pain.json`, `js/pain.js` and `css/pain.css` provide the pain-area reference and research-linked exercise examples. The map reuses the 3D anatomical model, with front and back views in `assets/pain/` as fallback.

## Documentation

- [Product specification](docs/PROJECT_SPEC.md) and [design system](docs/DESIGN_SYSTEM.md)
- [Data schema](docs/DATA_SCHEMA.md) and [sources and licensing](docs/DATA_SOURCES.md)
- [Implementation status and roadmap](docs/ROADMAP.md), [approved decisions](docs/DECISIONS.md) and [coding agent instructions](AGENTS.md)

## Workout Anatomy

A sticky **Workout Anatomy** panel sits beside the workout editor on desktop. On mobile, use the Workout/Workout Anatomy switch. Inspect the muscles targeted by the current draft without losing the workout. Front/back diagrams and an optional shared 3D view show direct and secondary working sets, entered repetitions, external-load volume, and similar movement patterns. The default relative heatmap compares planned primary set counts within the draft. Configure optional session or explicitly repeated weekly targets, coverage goal, equipment and difficulty preferences in Details and setup. Recommendations can be inspected or confirmed as replacements after reviewing the impact and cleared parameters. The analysis is local and preserves FL1 sharing while supporting FL2. See [calculation rules and limitations](docs/WORKOUT_ANALYSIS.md).

The planner now exposes Save workout and Start workout directly. Global search groups research, knowledge, anatomy, guides and exercises with word-aware matching. Comparison provides a practical explanation of the push-up and flat barbell bench press and links to the matched-low-load study.


The mobile workout mode displays current set, next execution, planned and previously logged values, a persistent adjustable timer, and a sticky logging action. The Monday–Sunday calendar provides date-specific scheduling, moving and duplication with planned and completed weekly counts and an interactive role-selectable anatomical map. Completed coverage derives from completed local history.

## Functional anatomy pilot

Open Anatomy → Foot & ankle (`#groups/functional`). Switch sides using the counterpart link. Search the selected side in Croatian, English or Latin. Select a structure or joint, then choose a movement. Rotate by dragging or using arrow keys, zoom with the wheel or +/−, and use Home to reset the camera. The keyboard-accessible structure list also works with the Canvas 2D projection. Animation starts paused.

Each side has 52 records including contextual bones, four joints and eight actions. Left profiles link to existing Detailed Atlas parts. Both sides use the same regional viewer and load their own mesh on demand. Joint angles are examples. Independent review is pending. See the [schema](docs/DATA_SCHEMA.md), [references](docs/DATA_SOURCES.md) and [model credits](assets/Z-ANATOMY.md). Run `python scripts/check_functional_atlas.py` with Playwright and Edge for the regional regression.

Open the [right knee](#groups/functional/knee) from the Detailed Atlas joint links or search. The nine new profiles share the existing femur, tibia and fibula. Active actions and passive ligament restraints are listed separately. Records are awaiting independent review. This region has no animation.

Open [Spine and trunk](#groups/functional/interbody) from the Detailed Atlas joint links or search. Compare movement between adjacent vertebrae with motion of the neck or trunk. The 12 profiles use existing midline surfaces and right-side muscle examples. The two joint entries describe repeated joints. No individual lumbar angles or pain predictions are provided.

Open the [right shoulder and girdle](#groups/functional/glenohumeral) to compare humeral motion relative to the scapula with scapulothoracic coordination. The 12 profiles include the GH, AC and SC joints. Search for **rotator cuff** or **rotatorna manšeta** to reach its four muscles. The three deltoid surfaces lead to one muscle profile.

The [right hip and pelvis](#groups/functional/hip) covers the acetabulum, shared femur, six muscle profiles and three capsular ligaments. Switch between the existing atlas surfaces and the bilingual profiles via the Detailed Atlas. The descriptions distinguish active movements and muscle support from passive restraint. Verification gaps are marked in each record.

### Task 22 - Right elbow and forearm

The [right elbow and forearm](https://pyroblaster.github.io/fitness-library/#groups/functional/elbow) profiles compare bending the elbow with turning the forearm at both radioulnar joints.

### Task 23 - Right wrist and hand

The [right wrist and hand](https://pyroblaster.github.io/fitness-library/#groups/functional/radiocarpal) profiles compare wrist deviation, thumb opposition and index finger MCP and PIP movement.

### Task 24 - Head and neck

The [head and neck profiles](https://pyroblaster.github.io/fitness-library/#groups/functional/atlantoAxial) compare nodding, turning, tilting and jaw movement. Select C1 or C2 in the detailed atlas to open the individual bone or the cervical overview.

### Task 25 - Hallux IP flexion

Open [FHL](https://pyroblaster.github.io/fitness-library/#groups/functional/fhl), isolate with attachments and move the angle slider from Home to End and back. The lower muscle belly shortens as the big toe bends. The tendon follows its existing route. Zoom in on the lower calf to see the small change.

### Task 26 - FHL attachment and route

In the [FHL tendon profile](https://pyroblaster.github.io/fitness-library/#groups/functional/fhlT), compare the neutral and flexed positions with the slider. The plantar tendon end turns with the distal phalanx. The native mesh shows the insertion region only.

### Task 27 - Regional movement definitions

The regional player shares playback controls for [isolated hallux IP flexion](https://pyroblaster.github.io/fitness-library/#groups/functional/fhl) and [hindfoot inversion](https://pyroblaster.github.io/fitness-library/#groups/functional/hindfoot). The right knee also uses this player.

### Right knee - Task 28

Open the [right knee](https://pyroblaster.github.io/fitness-library/#groups/functional/knee). Choose flexion or extension, then play or scrub. The femur stays fixed. The leg below the knee and the foot turn together. Use the bone opacity slider to see ACL, PCL and LCL. The optional patella stays at its neutral position.

### Right hip - Task 29

In the [right hip viewer](https://pyroblaster.github.io/fitness-library/#groups/functional/hip), select **Hip abduction** to move the thigh away from the midline or **Hip adduction** to move it toward the midline. Both start at the original pose with the right hip bone fixed. The camera faces the model when you switch to this plane. The existing flexion and extension examples use the side view. Changing direction resets the phase.

### Right shoulder - Task 31

In the [right shoulder viewer](https://pyroblaster.github.io/fitness-library/#groups/functional/glenohumeral), choose flexion to swing the upper arm forward or extension to move it back. Scrub from the same starting pose and toggle the girdle layer to see the fixed reference. Full arm elevation also involves shoulder blade motion, which this example omits.

The right [elbow](index.html#groups/functional/elbow) shows flexion and extension. Both [radioulnar profiles](index.html#groups/functional/proximalRadioulnar) offer separate radius rotation with a stationary ulna.

Select [right index PIP](index.html#groups/functional/indexPIP) to bend and straighten the middle phalanx. Use the movement menu and the angle slider.

[Posterior kinetic chain](index.html#knowledge/posterior-chain) links regional anatomy to the two reviews in the Evidence Library.

[Anterior kinetic chain](index.html#knowledge/anterior-chain) pairs trunk, hip and knee roles with atlas links and three exercise examples.

[Movement Explorer](index.html#groups/explorer) opens one right elbow flexion example under Anatomy. Choose a stop, scrub the angle, or play once. With reduced motion use manual controls.

[Walking](index.html#groups/explorer/walk) in Movement Explorer uses a body-following camera. Select a contact or toe-off to inspect support and swing. Ground marks travel past the model.

In [Walking](index.html#groups/explorer/walk), choose a contact or toe-off to see support, control, propulsion and swing. Expand the cycle overview for muscle groups without event-specific timing.

[Running](index.html#groups/explorer/run) shows one repeating stride with two flight intervals. Choose either landing, midstance or toe-off. At 1x the example travels 1.8 m in 0.8 s (2.25 m/s). Speed options rescale the same poses.

In [Running](index.html#groups/explorer/run), land or select midstance to compare braking and propulsion with the opposite leg in swing. Expand the late stance anatomy note for the Achilles tendon and heel. During flight both feet are in swing.

[Sit-to-stand](index.html#groups/explorer/rise) plays one chair rise and stops upright. Choose forward lean, seat-off, extension or stabilization to open related atlas profiles.

The [pain-to-atlas crosswalk](data/pain-atlas.json) supplies Related injuries in matching anatomical profiles. Open [Achilles](index.html#groups/functional/achilles) or the [anterior talofibular ligament](index.html#groups/functional/atfl), then select a topic. The Pain Map header links back to the selected side. Validate with `python -B scripts/check_pain_atlas.py`.

Performance check: run `python -B scripts/check_functional_atlas.py` with the existing HTTP browser test setup. It reports fresh-context request counts and transfer bytes for home, Detailed Atlas and the knee viewer. Exercise records are deferred until needed. With WebGL off, the atlas offers searchable text and the regional model uses Canvas 2D.

Run `python -B scripts/check_elbow_integrity.py` for the first regional scientific gate ([right elbow](index.html#groups/functional/elbow)). It reports catalogue coverage and review gaps. Passing checks preserves a source summary. Independent anatomical review is pending.
