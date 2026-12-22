# Fitness Library

Fitness Library is a free, non-commercial exercise and anatomy reference. The interface defaults to Croatian and can be switched to English. The README and development documentation are in English.

## Run locally

Serve the project root over HTTP. With Python 3 installed, run

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [Fitness Library](http://127.0.0.1:8000/) or use VS Code Live Server. Opening the HTML file directly can block the JSON request. No build step, backend or user account is required. Keep relative paths intact when publishing to GitHub Pages.

## Explore the library

Start on Overview or press Ctrl+K (Cmd+K on Mac) to search. Expand Exercise Library in the sidebar or choose one of the eight browse groups in the library. Each group opens movement submenus such as presses, curls, squats, mobility, balance and conditioning drills. Direct sidebar links lead to Mobility, Stability, Endurance and Isometric exercises. Use the compact dropdown menus on phones. Counts show the catalogue totals for each menu, and the result count reflects active filters and search. Combine these controls and select a result to read instructions, muscle roles, common mistakes and breathing cues. The browser remembers the language when local storage is available.

## Exercise demonstrations

The library includes 836 exercises and variations across beginner, intermediate and advanced levels. The latest 336 additions expand mobility, stability, endurance and isometric work. The catalogue has 85 mobility, 167 stability, 80 endurance and 180 isometric records. Categories can overlap. Filter by muscle, equipment, training category or difficulty. Search accepts multiple words and Croatian text with or without diacritics. Browse results in pages of 24. Each card shows a rendered preview. Open one to play, pause, scrub, slow down or rotate the exercise. Isometric demonstrations show held positions and rhythmic exercises use shorter loops. Playback duration illustrates the movement and does not prescribe a training interval. The player starts paused when reduced motion is enabled. If WebGL 2 or the model is unavailable, the preview and instructions remain visible.

The interface uses a burgundy and red accent palette. Inside anatomical demonstrations, lime marks primary target muscles, blue marks secondary muscles and gold marks selected associated tendon surfaces. For stretches the primary highlight identifies the target tissue. Tendon view shows these surfaces through surrounding tissue. Skeleton view hides the muscle and tendon layers. Colors remain constant throughout the repetition and apply to both sides of paired structures. They do not measure activation, tendon load or phase-specific recruitment.

The movements are illustrative poses on a simplified [Z-Anatomy model](assets/Z-ANATOMY.md). They have not been independently reviewed for clinical or rehabilitation use.

Generated free-weight movements use clearance volumes fitted to the anatomy mesh and equipment dimensions. A barbell has one shared shaft and two synchronized hand grips. Dumbbells, kettlebells and plates use clearance checks against the torso, head, legs, support equipment and the other free weight. Elbow bending keeps the upper and lower arm frames coordinated, and supported push-ups use reachable hand positions. These are geometric animation constraints; mesh deformation and complex contact still require visual review.

## Breathing exercises

Open **Breathing** from the sidebar or the Overview shortcut. The module has 25 additional bilingual drills for foundations, pacing and relaxation, posture and mobility, and core coordination. Select an exercise and start the optional phase guide to see inhalation, exhalation and body-position motion in two synchronized 3D viewers. Adjust the demonstration speed, scrub the cycle, rotate the respiratory cutaway, or switch among lungs, diaphragm, ribs, core and pelvic close-up. The box-breathing drill offers optional short pauses that can be skipped. Timings are illustrative and can be adapted to a comfortable rhythm.

The learning guide explains how the lungs, diaphragm and intercostal muscles cooperate during breathing, how abdominal pressure and trunk stabilization relate to the pelvis and hips, and the distinction between respiratory movement and tendon loading. Each drill has technique, muscle and posture context, reminders and linked sources. The cutaway uses lung lobes, airways, skeletal and muscle surfaces adapted from the same licensed Z-Anatomy archive. Motion magnitude and airflow markers are illustrative rather than clinical measures. If WebGL is unavailable, an animated 2D respiratory schematic and rendered posture references remain usable.

## Anatomy Explorer

Open the first Overview tile or visit `#anatomy`. Drag horizontally to turn the 3D figure and vertically to move it. You can also focus the figure and use the arrow keys. Use the zoom buttons for a closer look. The 2D diagrams remain available when WebGL 2 or the model is unavailable.

In **Group overview**, select a region on the figure or use the dropdown. Muscle profiles link to exercise instructions and previews. The overview's Tendons layer covers the Achilles, quadriceps, distal biceps and distal triceps tendons. Only the Achilles has its own mesh in this overview. The other three highlights show approximate attachment regions. Choose the connected muscle to explore related exercises.

Open **Detailed atlas** for the [Z-Anatomy model](assets/Z-ANATOMY.md). It loads a separate compressed asset of about 20 MB on demand. Search by source name, filter by tissue, region or side, and click a structure to highlight it. Choose **Focus selection** for a close-up, **Isolate** to hide surrounding tissue or **Full body** to restore the figure. Use the arrow keys to rotate and tilt, + and − to zoom and Home to reset the camera.

The directory includes 462 muscle pieces and 237 tendon surfaces. These counts include sides and individual heads. They do not represent unique muscles or tendons. The source labels remain in English and anatomical terminology. Only existing group profiles provide localized explanations and exercise links. Deep selections are drawn over surrounding tissue.

The 3D model loads on entry to the explorer (about 14 MB). [Écorché](https://github.com/Charleeh/ecorche) is licensed under [CC BY-SA 4.0](assets/CC-BY-SA-4.0.txt). Based on BodyParts3D, © The Database Center for Life Science, CC BY 4.0, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0. See the [full credits](assets/ECORCHE-ATTRIBUTION.md).

## Pain map

Open **Pain map** from the sidebar, Overview or search results. The front and back anatomical views cover 16 approximate body regions and 20 pain presentations, including neck and back pain, tendon-related pain, osteoarthritis, muscle strains, ankle instability and plantar heel pain. Select a region or search for a condition; some regions offer multiple presentations. Each entry describes common symptoms, affected structures and function, relevant exercise approaches, research findings and evidence limitations. It includes local assessment reminders and links to the original papers, guidelines and clinical resources. The 40 exercise examples include 25 distinct existing animated exercise records and four written movement examples.

The map describes educational examples, not individual diagnoses or guaranteed cures. It identifies symptoms requiring assessment and includes entries such as unexplained chest pain and suspected sciatica where a generic exercise list is inappropriate. The cited studies apply to their specific populations and programs. The original bilingual summaries and exercise associations need independent clinical and translation review.

## Project structure

- `index.html` contains the responsive shell and main views.
- `css/styles.css` defines the theme and responsive layouts.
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
- `data/breathing.json`, `js/breathing.js`, `js/breathing-anatomy.js` and `css/breathing.css` provide the respiratory learning module. `scripts/build_breathing_anatomy.py` and `scripts/render_breathing_previews.py` generate its model and images.
- `data/pain.json`, `js/pain.js` and `css/pain.css` provide the pain-area reference and research-linked exercise examples. The map uses front and back views in `assets/pain/`.

## Documentation

- [Product specification](docs/PROJECT_SPEC.md) and [design system](docs/DESIGN_SYSTEM.md)
- [Data schema](docs/DATA_SCHEMA.md) and [sources and licensing](docs/DATA_SOURCES.md)
- [Implementation status and roadmap](docs/ROADMAP.md), [approved decisions](docs/DECISIONS.md) and [coding agent instructions](AGENTS.md)
