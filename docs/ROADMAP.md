# Development roadmap

## Phase 1 progress

The responsive shell and shared Sports Science Journal visual identity are implemented across all routes, with the approved editorial homepage preserved. The approved desktop and mobile references guide the hero, search, anatomical figure, text links and category shortcuts. The second guided the bilingual library cards and filters. The shortcuts include Anatomy Explorer and stability results. Dedicated joint content remains planned.

The library supports combined group, category, equipment and difficulty filters, bilingual search, keyboard selection and a detail dialog. Language preference persists when local storage is available. Damaged Croatian characters were restored. The schema remains at 0.1.0.

The sticky central navigation provides Anatomy, Exercises, Sports, Guides and Workout Planner disclosure menus, site-wide search, persisted light/dark themes and a compact mobile menu. The library retains its contextual exercise-group browser and movement submenus.

All 1104 exercise records have 3D previews and interactive demonstrations with skeletal, muscle and tendon layers. The original SVGs are no longer displayed. Browser checks cover both languages, playback, reduced motion, fallback and responsive layouts. Remaining work includes physical-device and screen reader testing, independent movement and tissue review, and deployment testing.

The catalogue now includes 47 machine variations from 32 movement families and 34 newly authored flexibility and stretching variations. Existing mobility entries were classified where appropriate, so flexibility and stretching contain 107 and 52 records respectively. All exercise, breathing and pain-map WebPs were regenerated with transparent backgrounds, and live anatomy and movement surfaces follow the theme. Further work includes independent review of exercise poses, anatomical associations and machine-specific contacts.

A Sports collection is implemented with Pole Dance as the first discipline. It includes 19 new pole-specific demonstrations and 18 existing conditioning and flexibility exercises with reusable metadata and stable IDs. The new pole model and fixed-grip motion use the shared renderer. Additional disciplines and independently reviewed higher-level skills remain future work.

The Pain Map now covers 19 regions and 29 pain presentations with 53 source entries. Interactive 3D rotation and markers reuse the anatomical model, with a 2D fallback. The detailed atlas supports pan and reset controls. Independent clinical review remains pending.

The bodybuilding expansion adds 168 variations across 53 movement families, bringing the hypertrophy filter to 670 records. All exercise details now include movement-family guidance, example training ranges, progression and related movements. The pain-map canvas is constrained to its view area.

## Pre-redesign baseline

These observations describe the original source files before the Phase 1 changes. The inspected workspace had no Git metadata.

| Area | Preserve | Gap against the [design system](DESIGN_SYSTEM.md) and [specification](PROJECT_SPEC.md) |
| --- | --- | --- |
| Shell | Responsive sidebar, mobile menu, Escape and Ctrl/Cmd+K | The landing view opens the library. Sidebar filters occupy the space intended for module navigation. Compact, status and grid buttons lack handlers. |
| Styling | Responsive grid and stacked details on smaller screens | Navy, purple, cyan, Manrope and DM Sans differ from the approved charcoal, lime, blue, Space Grotesk and Inter. Some card labels are only 7px. |
| Library | 15 records, SVGs, category counts, muscle and category filters, search, empty state, keyboard card activation and exercise details | Equipment and difficulty indicators lack filtering behavior. List view, favorites and the expanded search scope remain planned. |
| Localization | HR default, EN toggle and multilingual muscle search | Language selection resets on reload. Some accessible labels and errors are English only. Check damaged Croatian characters in exercise text. |
| Architecture | Static loading with relative URLs | One script combines translations, rendering, state and events. Inline muscle names repeat across records. |

## First milestone checklist

Keep the current library usable throughout.

1. Capture desktop, tablet and phone baselines in both languages. Compare the two mockups when supplied. Map existing event handlers to the controls that will replace them.
2. Introduce the approved CSS tokens, readable type scale, consistent icons, focus styles and reusable navigation, card and section styles. Verify contrast and wrapping.
3. Separate interface translations from rendering. Include accessible labels and loading errors. Remember the language locally and retain the Croatian default when storage is unavailable.
4. Build the responsive shell around the existing library. Separate module navigation from filters. Connect search to results, preserve shortcuts and return keyboard focus after closing mobile navigation.
5. Maintain the editorial homepage with the existing licensed anatomical figure, category shortcuts and direct module links. Connect joint, tendon and mobility shortcuts as destinations become available. Omit dead links.
6. Verify both languages, mobile navigation, search shortcuts, combined filtering, reset, no results, card selection with Enter and Space, detail content and return to results. Check reduced motion, screen reader labels, relative paths under a repository subdirectory and media loading. Report remaining differences before expanding scope.

## Delivery phases

### Phase 1 — Foundation and Visual Identity

- Inspect the existing project.
- Document current implementation.
- Establish design tokens.
- Create reusable UI components.
- Redesign the application shell.
- Implement responsive navigation.
- Implement the Overview dashboard.
- Establish localization architecture.

### Phase 2 — Exercise Library

The initial 40 records include direct arm exercises, dumbbell presses and rows, a band pulldown, unilateral leg work and mobility exercises. The expanded catalogue adds 460 exercise variations with explicit equipment, posture, movement and side configurations. Shared joint-space motions and equipment geometry support these variations, and each has a rendered preview, bilingual technique cues and muscle associations. Difficulty labels are editorial estimates. Search accepts multiple words, equipment filters include combinations with benches and chairs, and the library displays 24 results per page. The anatomy overview lists up to 12 related exercises and links to the full filtered result set.

The exercise library provides contextual sidebar navigation and in-page browsing in eight groups and 46 movement families. Each exercise belongs to one browse family. Menu counts come from the full catalogue, while search and filters narrow the current selection. Deep links use `#library/<group>/<family>`. The phone layout uses compact native dropdowns. The existing anatomy and training-category links remain supported.

The conditioning expansion adds 336 records covering static holds, controlled mobility, balance, anti-rotation, core control, carries and rhythmic drills. The category totals are 85 mobility, 167 stability, 80 endurance and 180 isometric, with overlapping classifications. The Exercises menu exposes the training categories. The interface uses the requested burgundy and red palette.

The animation correction introduces free-weight clearance constraints, a rigid two-handed barbell path, corrected chest-supported bench geometry and coordinated elbow frames for rows, push-ups and plank variations. The affected previews are regenerated from the corrected poses. Additional visual and anatomical validation remains open for other complex equipment and body contacts.

- Finalize the data schema.
- Verify candidate data sources.
- Develop data import and validation tools.
- Implement exercise cards.
- Implement search and filters.
- Implement individual exercise pages.
- Implement favorites.

### Phase 3 — Anatomy Explorer

Group overview covers 17 muscle regions and four tendon profiles, including the added adductors, tibialis anterior, serratus anterior and wrist extensors. Detailed atlas adds a separate searchable Z-Anatomy view with 462 muscle pieces and 237 tendon surfaces. The rotatable WebGL 2 models complement the original SVGs and exercise links. Independent anatomy review, expanded translated profiles, additional source geometry and broader coverage of origins and insertions remain open.

- Research licensed anatomical assets.
- Implement interactive front and back body maps.
- Connect muscles to the exercise database.
- Implement muscle information panels.
- Add primary and secondary muscle highlighting.
- Test 3D performance on physical mobile devices and retain the 2D fallback.

### Phase 4 — Joint, Tendon and Mobility Modules

Breathing and respiratory mechanics are implemented as a dedicated module with 25 bilingual drills, synchronized respiratory and body-position animation, five anatomical viewing modes, adjustable demonstration pacing, searchable cards and a sourced comparison and learning guide. The cutaway uses the verified Z-Anatomy lung lobes, airways, torso bones and respiratory muscles. A schematic animated fallback remains available. Independent clinical and movement review remains open.

The pain-area map covers 16 selectable regions and 20 bilingual clinical presentations with original evidence summaries, limitations, assessment guidance, 41 linked scientific and clinical sources, and 40 exercise examples. Existing exercise references open the established 3D player. The map also explains nociceptive, neuropathic and nociplastic pain. Independent clinical and translation review remains open.

- Establish the classification system.
- Research reliable educational sources.
- Create structured joint and tendon content.
- Integrate mobility exercises.
- Implement relevant filters and anatomical navigation.

### Phase 5 — Quality Assurance and Deployment

- Test functionality.
- Test desktop and mobile layouts.
- Validate accessibility.
- Validate translations.
- Audit data and media licenses.
- Optimize performance.
- Deploy to GitHub Pages.

### Phase 6 — Future Fitness Management Features

The initial Workout Planner is implemented at `#planner`. It includes a searchable, filtered exercise picker, existing animated previews, a single local draft, ordered exercises and sets, optional notes and rest, entered-volume metrics, and portable FL1/FL2 code and URL sharing. It supports light/dark themes and both languages. Further work includes workout history, physical-device and assistive-technology testing, and account-free multi-draft workflows if requested.

The browser regression suite verifies the planner at 1440, 768 and 390 pixels, both themes and languages, set and exercise editing, local draft reload, exact code round trips, invalid imports, clipboard actions, repository-subpath links and browser history, shared preview switching with delayed loading, reduced motion and WebGL fallback. It also checks the existing library, detailed atlas, breathing and pain-map routes. The test screenshots are in `docs/screenshots/`.

Potential future modules:

- Workout logging.
- Personal records.
- Training history.
- Training volume analytics.
- Bodyweight tracking.
- Body measurements.
- Nutrition tracking.
- Calorie and macronutrient tracking.
- Progress charts.
- Personalized dashboards.
- User accounts.
- Cross-device synchronization.

These remaining features are future scope.

## Workout Anatomy (implemented)

The Planner now includes a sticky desktop analysis panel and mobile Workout/Analysis switch, relative and target heatmaps, exercise-specific set parameters, duplication, optional direct-set targets, explicit weekly projections, movement-overlap feedback, goal-dependent coverage checks and confirmed replacement previews. Existing FL1 links remain supported and extended parameters use FL2. It reuses existing anatomy and exercise metadata. Future work can evaluate finer anatomical mapping and physical-device accessibility. See [rules and limitations](WORKOUT_ANALYSIS.md).

## Reusable sequences (implemented)

The Planner supports saved shared definitions, independent instances, mixed workout ordering, per-step defaults and overrides, side/round/rest execution preview, a known-time estimate, FL3 self-contained sharing and sequence-aware muscle analysis. The exercise database and FL1/FL2 formats remain compatible. Further catalogue expansion can add additional yoga, circuit and sport-specific exercises using the existing movement pipeline.

## Shared design system (implemented)

The reference library, anatomical atlas, sports, breathing, pain map, planner, analysis and sequence components share the approved warm themes and local typography. Navigation, form controls, selected states, media and alerts use common tokens. The browser design regression verifies the same header and palette across 18 routes at desktop, tablet and phone widths in HR/EN and both themes.

## Movement science foundation

Implemented the initial evidence library, comparison, 17 functional muscle-group profiles and curated biomechanics, weekly saved-workout scheduling, execution mode, local history and seven knowledge articles. Further editorial review and broader exercise-specific and anatomical coverage are incremental content work. Future improvements include additional direct studies, advanced quantitative biomechanical visualizations supported by measured data, richer progress metrics and per-muscle weekly target overrides.

## Functional atlas pilot

Implemented regional selection, four layers, Croatian and English profiles, linked citations and eight right-side demonstrations. Pending work includes independent anatomical review, additional native insertion geometry for EHL, complete medial ligament coverage, additional ROM sources and further regions. Quantitative models require documented validation and assumptions.

### Functional atlas · Task 01

Exported 210 independently indexed right, left and midline bone objects. Counts follow source grouping, including three sternum parts and one grouped sesamoid object per foot. The pilot directory excludes teeth, cartilage, sinus and ethmoid cavity surfaces, labels and landmarks. Additional structures without independent meshes remain unavailable. See the [bone manifest](../data/atlas-bones.json).

### Functional atlas · Task 02

Detailed Atlas now exposes the 210 bone objects as an optional X-ray overlay. Enabling the layer or selecting a bone requests its compressed mesh. Search, side and region filters, mesh picking, focus, isolation and camera controls share the existing atlas. WebGL 2 is required for rendering. The source-name list remains available without it. Reviewed bilingual names beyond the source directory remain pending.

### Functional atlas · Task 03

Exported [234 individually indexed ligament meshes](../data/atlas-ligaments.json) with 191 excluded candidates and seven checked standalone-name gaps. Existing ankle group IDs remain unchanged.

### Functional atlas · Task 04

The Detailed Atlas loads the [ligament asset](../data/atlas-ligaments.json) on demand. All 234 exported objects support list and mesh selection, focus and isolation in the existing viewer. Layer visibility and opacity are independent of bones. The next dependency is reviewed bilingual terminology keyed to the source IDs.

### Functional atlas · Task 05

The [tissue inventory](../data/atlas-tissue-inventory.json) accounts for all 699 Detailed Atlas rows. No eligible source-only muscle or tendon mesh was confirmed. Twelve surfaces were flagged, including four existing rows.

### Functional atlas · Task 06

The [six-pair review](../data/atlas-tissue-review.json) classifies all twelve source names. The iliotibial tract, epicranial aponeurosis and superior oblique pulley are resolved. Further source-level review is needed for digastric mesh identity, annular origin boundaries and the levator ani arch’s fascial continuity. No row or tissue assignment changed.

### Functional atlas · Task 08

[Offline counterpart directory](../data/atlas-pairs.json) covers all 1,143 Detailed Atlas surfaces with 548 reciprocal pairs and 47 central entries. No exported lateral entry lacks a peer.

### Functional atlas · Task 09

The [Detailed Atlas](../README.md) uses the [counterpart index](../data/atlas-pairs.json) for left, right and bilateral selection, picking, isolation and camera focus. A central entry or an unavailable or conflicting reference stays single. The next coverage dependency is verified sided source geometry for excluded structures.

### Functional atlas · Task 10

Detailed Atlas selection, four joint regions and bilingual global search now link directly to the regional viewer. The [current catalogue](../data/functional-atlas.json) covers the right foot and ankle, with 36 profiles including joints and 16 context-only structures. Wider coverage depends on reviewed profiles and explicit mesh references.

### Functional atlas · Task 11

The [v2 data contract](DATA_SCHEMA.md) supports multiple regions and multipart surfaces. The only populated region remains the right foot and ankle. The [schema check](../scripts/check_functional_schema.py) verifies the pilot and a second-region fixture. New regions require sourced anatomy, reviewed attachment references and verified manifest bindings before viewer integration.

### Functional atlas · Task 12

The Detailed Atlas selection panel now displays [source-backed records](../data/functional-atlas.json) for the right ankle pilot. Linked structures and joints open in place with a return to the selected record. The next dependency for contextual exercise links is independent review of the specific movement–exercise references. Unrecorded ROM and attachment details remain pending.

### Functional atlas ? Task 13

Browse by movement starts at the joint and retains the movement when following role links. Eight right foot and ankle records cover four joints. Additional terms require sourced regional records and review before becoming selectable.

### Functional atlas - Task 14

The ankle profile includes passive ROM tables and expandable knee, hip, elbow and shoulder references. Active values require a separate sourced measurement protocol.

### Functional atlas - Task 15

Checked all 52 right-side records for internal relationships and updated ten bilingual summaries. All eight muscle-to-tendon paths agree on insertion bones and crossed joints. All eight movement records match their participating bones and transmitting tendons. Passage beside a bone creates no attachment. See the [source audit](DATA_SOURCES.md).

Open gaps: all 52 await independent review. The 16 lesser-toe context bones lack full profiles. Tibialis posterior slips need individual attachment evidence, fibularis paths need variant review, and the Achilles record covers only two modeled contributors. EHL and deltoid geometry remain incomplete. Role examples still need task-specific review.

### Functional atlas - Task 16

The [bilateral catalogue](DATA_SCHEMA.md) includes 52 left profiles, four joints and eight textual actions. Left profiles link to 54 verified Detailed Atlas parts. Source review status and existing coverage gaps carry forward. A separate validated left regional asset and coordinate convention are required before any left movement playback.

### Functional atlas - Task 17

The [regional viewer](../js/functional-atlas.js) now shares all eight authored actions across the two native packs. [Pose checks](../scripts/check_functional_atlas.py) cover direction, isolation and registered endpoints. The gap at the original EHL insertion and incomplete deltoid coverage remain. Further attachment validation requires source landmarks and independent review.

### Functional atlas - Task 18

Twelve right knee structures are covered, including three existing shared bones. Standalone MCL, patellar tendon and common quadriceps tendon surfaces await exact source mapping. Hamstrings and the three vasti have group context only. Independent review and source-verified IDs are the next dependencies for additional profiles.

### Functional atlas - Task 19

The right hip batch contains 11 new records and the shared femur. Ten existing surfaces are linked. The iliofemoral ligament is text-only. Next gaps are independent review, a confirmed iliofemoral surface, gluteus minimus action and insertion evidence, then the remaining proximal hamstrings and adductors.

### Functional atlas - Task 20

Twelve [spine and trunk profiles](DATA_SCHEMA.md) cover the three mobile vertebral regions, two joint families, five muscle records and two longitudinal ligaments. No motion rig is assigned. Next dependency: independently sourced segment-level muscle attachments, verified disc and facet surface identities, and review of the remaining joint-specific descriptions.

### Functional atlas - Task 21

The [right shoulder](../data/functional-atlas.json) has 12 source profiles. Scapulothoracic coordination is separate from the three synovial articulations. Next dependencies are verified per-tendon footprints, attachment records for pectoralis major and latissimus dorsi, and independently reviewed serratus anterior and trapezius roles.

### Task 22 - Right elbow and forearm

Right elbow and forearm profiles reuse 12 existing surfaces across eight records and link the shared humerus. Independent review, detailed ligament footprints and separate tissue mappings remain pending.

### Task 23 - Right wrist and hand

Right wrist, thumb base and index profiles reuse nine surfaces. Before extending the batch, verify individual tendon slips, remaining carpal contacts and phalanx IDs for the thumb IP and index DIP joints.

### Task 24 - Head and neck

Head and neck profiles reuse nine surfaces. Independent review, a verified alar surface, the transverse ligament of the atlas, the jaw disc and left-side mappings remain pending.

### Task 25 - Hallux IP flexion

One FHL flexion illustration uses the existing ankle packs and phase control. Another motion requires independently checked native attachment continuity and a route specific to that action.

### Task 26 - FHL attachment and route

FHL IP flexion checks cover the fibular shaft, posterior ankle, calcaneal shelf, paired sesamoids and plantar distal base on each side. The next dependency for finer placement is a source-labelled footprint and tendon guide landmarks registered to the regional surfaces.

### Task 27 - Regional movement definitions

The bilateral ankle packs established shared playback. Isolated IP flexion and hindfoot inversion exercise the shared interface. The next region needs a verified parts manifest, joint-specific anchors, axes, bone masks and tissue bindings with neutral and end-frame checks before enabling playback.

### Right knee - Task 28

Right knee flexion and extension share regional playback and both rendering paths. A verified patellofemoral trajectory and native extensor attachments are prerequisites for patellar tracking. MCL, patellar tendon and quadriceps tendon surfaces remain unmapped.

### Right hip - Task 29

Right hip flexion and extension use the shared leg controls. Pelvis, knee and ankle compensation are excluded. Further attachment refinement requires source-labelled capsular footprints and a verified independent iliofemoral surface.

### Right hip abduction and adduction - Task 30

Right hip abduction and adduction now play separately with a fixed pelvic reference. Exact capsular footprints and a separate verified iliofemoral surface remain missing. Axial rotation remains a separate review milestone.

### Right shoulder - Task 31

Right glenohumeral flexion and extension use the shared regional player. The scapula, clavicle and manubrium remain fixed. The next pair requires independent content and geometry checks for its own axis and scapular assumptions.

Right elbow and forearm playback added. Moving joint axes and soft tissue paths still need independently verified landmarks and tracking.

Right index PIP flexion and return extension use the shared player. Tip motion requires a separately verified DIP profile and pivot.

Posterior chain guide published in Knowledge Center. A separate verified plantar fascia profile is needed for direct selection of that tissue.

Anterior chain guide added. Individual muscle recruitment claims would require exercise-specific evidence beyond catalogue group tags.

Movement Explorer now exposes right elbow flexion. Adding another movement requires validated regional bindings and a reviewed role map and cue set.

Walking loop added to Movement Explorer. A quantitative contact comparison requires a synchronized reference recording and verified heel and forefoot landmarks.

Walking roles added. Exact vasti profiles and left hip and knee bindings remain pending. More detailed swing roles need phase-specific evidence.

One illustrative aerial running stride is available. Comparing the rig against recorded motion would require a synchronized stride and verified shoe or foot landmarks.

Running phase guide added. Further detail requires verified left knee and quadriceps profiles, individual vasti profiles and running-specific evidence for swing muscle roles.

Sit-to-stand added using existing seated support geometry. Left hip and knee profiles await verified bindings.

Pain atlas schema covers four educational relationships across three ankle and Achilles topics. A dedicated plantar fascia profile and a structure-specific forefoot record are pending. Detailed and functional profiles now show cited relationships. A verified muscle association is still needed before showing the panel on a muscle.

Updated four existing Croatian and English knee topics. The iliotibial band stays under the movement category because there is no separate fascia kind. A verified structure-specific record is required before linking knee topics to the injury panel.

Atlas and Explorer audit at 390 and 1440 px covered focus, selection, layer controls and scrubbing. Separate follow-up candidates are the 32 px timeline target and the distance between the mobile directory and profile.

Cold local Edge over static HTTP (fresh browser context per URL, requests / transfer bytes): home 52 / 6,613,086 to 51 / 2,477,742. #groups/atlas 58 / 27,357,584 to 57 / 23,222,240. #groups/functional/knee 54 / 7,161,088 to 53 / 3,025,744. These Resource Timing totals include the document. Local JSON was uncompressed. Pages compression and caches can differ. The detailed renderer retains its hidden scene for return visits. Regional abort stops frames, disconnects observation and releases rendering buffers. In-flight downloads and shared asset caches may survive a route change.

Right elbow integrity inventory: 11 bilingual profiles (six muscles, two regional bones and three text-only joints), 12 native surface parts across eight records and four bone-only clips. There are no independent approvals among these 15 records, no joint ROM tables, no separate linked tendon profiles or muscle innervation summaries and no catalogued left profile peers. Independent review of the source-to-claim and HR/EN mappings is pending.

### Task 48 - Release acceptance

Passed at c022108. Run [upgrade regression](../scripts/check_release_upgrade.py) with Python, Playwright, Edge and Git history including c2181a1. It serves the older HTML, JS and catalogue with current static assets on loopback. A disposable context retained the saved workout, eight actual logs, shared definition and sequence instance across reload into current code. All 1,104 historical exercise IDs were unique and retained. Separate planner, analysis, sequences and movement science checks covered FL1/2/3 imports, invalid codes, scheduled execution, backup and history.

Homepage and design checks covered HR/EN, both themes, 390/768/1440 CSS pixels and 18 design routes. Atlas checks covered selected and paired structures, isolation, hallux IP pivot, source links and missing WebGL. Walking and running passed timeline and loop checks. Motion clearance sampled 118 animations at 1,743 phases. The bone UI suite passed in isolation after one connection refusal in a concurrent run. Physical devices and every possible saved payload remain untested.

Counts from data/functional-atlas.json (structures / movement records, grouped by owning region and action joint):

- Right and left ankle: 52 / 8 each. Lesser-toe context bones lack full profiles. EHL and deltoid ligament geometry remain incomplete.
- Right knee 9 / 2, right hip 11 / 4. Hip axial rotation is absent.
- Right shoulder 12 / 2, right elbow 11 / 4, right hand 12 / 2. Shoulder rotation and abduction are absent. Hand playback covers a single finger PIP joint.
- Spine/trunk 12 / 0 and head/neck 12 / 0 have profiles only. Left regional equivalents beyond the ankle are missing.

All 183 records await independent review. Schema and playback acceptance do not establish clinical validity. Next dependency: independent review of the [right elbow source audit](DATA_SOURCES.md) before promoting its editorial status.

### Task 59 - Anatomy navigation

Use `#groups/functional/regions` for the [Anatomy directory](DESIGN_SYSTEM.md#task-59---anatomy-navigation). The original `#groups/functional` still opens the ankle pilot. Nine regional entries share eight groups, with both ankle sides together. Coverage describes the region. An individual profile may lack playback even when another joint in the same region has it. Spine/trunk and head/neck have profiles only. Illustrations and pending review status retain their existing scope.

Targeted local HTTP checks passed in Edge at 390 and 1440 CSS pixels in HR/EN and light/dark. Checked the menu, three current states, keyboard focus and Enter, pointer and emulated touch, equal sizing and overflow. Followed all nine links, FHL and knee bookmarks, ankle side switch, Explorer round trip and Detailed atlas return with both FHL sides selected. The directory fetched no mesh or exercise catalogue. Cold knee deferred exercises, summary loaded them. With WebGL disabled the detailed status and knee 2D fallback remained accessible. Physical devices, clinical review and full release regression were outside this check.

### Task 50 - Walking only

[Walking comparison and controls](walking/README.md) records the bilateral reach solve, phase-aligned angles and matched Explorer frames. The original loop failed the added knee phase check. The revised walk passed the 2,002-sample walking block and matched Task 49's named baseline. Review remains pending.

### Task 52 - Running recovery

[Side views and phase comparison](running/README.md) document the running-only pelvis and foot correction. The 2,002-position running block passed with the added recovery regression. Existing support times and role mapping remain intact. Rig offsets and independent review remain open.
