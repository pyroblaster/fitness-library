# Fitness Library product specification

Version 1.0 · Approved product direction

These requirements describe the target experience. See the [roadmap](ROADMAP.md) for the implementation baseline and [decisions](DECISIONS.md) for change procedures.

## 1. Project Vision

Fitness Library is a public, non-commercial fitness and anatomy web application designed to become a comprehensive educational platform for exercise, human anatomy, strength training, mobility, joint stability and tendon conditioning.

The long-term vision is to create a personal encyclopedia of the human body, physical training and movement, eventually expanding into a complete fitness management application.

The application should combine the visual quality of a premium commercial fitness platform with the educational depth of a sports science and anatomy resource.

Core principles:

- Educational value.
- Anatomical accuracy.
- Evidence-informed content.
- High visual quality.
- Intuitive navigation.
- Free public access.
- No advertising or monetization currently planned.
- Long-term scalability.
- Respect for intellectual property and content licenses.

## 2. Target Users

The application is initially intended for the project owner and friends but will be publicly accessible.

Potential users include:

- Gym enthusiasts.
- Strength training athletes.
- Beginners learning exercise techniques.
- People interested in human anatomy.
- People interested in mobility, joint stability and injury prevention.
- Experienced athletes looking to expand their knowledge.

The application should be accessible to beginners without oversimplifying information for experienced users.

## 3. Core Features

### 3.1 Sports Science Journal homepage

The approved editorial homepage uses a Swiss-grid hierarchy, locally hosted type, thin rules, burgundy accents and dedicated cream/charcoal palettes. Its hero presents the movement-science headline, concise explanatory copy and a library link. The full-width search uses existing global results in Croatian and English.

The anatomy column includes the licensed existing front and rear anatomical renders and an atlas link. Movement and practice columns provide editorial text links to exercise categories, sports, the workout planner, breathing and pain map. Preserve access to every populated category in the compact goal shortcuts, alongside project information, educational guidance and asset attribution. Reflow the three columns to two on tablet and one on mobile. Every route uses the approved homepage palette, local typography, border and spacing tokens with the same navigation and footer. Preserve the approved homepage composition and adapt other module layouts to their reference or tool purpose without changing behavior.

### 3.2 Anatomy Explorer

The interactive anatomy explorer should become one of the application's signature features.

Requirements:

- Anatomically accurate human body visualization.
- Front and back views.
- Interactive muscle selection.
- Hover highlighting.
- Selected muscle highlighting.
- Zoom functionality.
- Muscle information panel.
- Croatian, English and Latin anatomical names.
- Related exercise recommendations.
- Primary and secondary muscle visualization.
- Support for future 3D anatomy integration.

Primary muscles should be highlighted in electric lime green and secondary muscles in blue.

When a user selects a muscle, the application should display information about that muscle and relevant exercises.

Muscle information should eventually include:

- Anatomical name.
- Location.
- Primary functions.
- Origin.
- Insertion.
- Related muscles.
- Relevant exercises.

Use anatomically accurate, appropriately licensed assets. Do not treat AI-generated anatomical illustrations as verified medical references.

### 3.3 Exercise Library

Build a comprehensive and expandable exercise database.

There is no predefined maximum number of exercises. The goal is to create the largest practical database while maintaining quality, accuracy and avoiding duplicates.

Exercise organization should include:

- Chest.
- Back.
- Shoulders.
- Biceps.
- Triceps.
- Forearms.
- Quadriceps.
- Hamstrings.
- Glutes.
- Calves.
- Adductors.
- Abductors.
- Core.
- Other individual muscles where applicable.

Exercise filters:

- Muscle group.
- Individual muscle.
- Primary and secondary muscle involvement.
- Equipment.
- Difficulty.
- Exercise type.
- Movement pattern.
- Training objective.
- Unilateral or bilateral movement.
- Bodyweight or external resistance.

Support both grid and list views.

Include search, sorting, filter combinations and a clear filter reset option.

### 3.4 Individual Exercise Pages

Each exercise should eventually contain:

- Croatian name.
- English name.
- Alternative names.
- Exercise photographs, illustrations, animations or videos where available.
- Primary muscles.
- Secondary muscles.
- Required equipment.
- Difficulty level.
- Movement pattern.
- Exercise classification.
- Starting position.
- Step-by-step execution instructions.
- Breathing instructions.
- Common mistakes.
- Technique recommendations.
- Suggested training parameters depending on training objectives.
- Exercise variations.
- Alternative exercises.
- Relevant safety considerations.
- Source references.
- Content and media licensing information.

Support multiple visual assets for each exercise.

Do not fabricate missing information or display unavailable media as functional content.

### 3.5 Joint & Tendon Health

Create a dedicated module covering joint stability, tendon conditioning and supporting musculature.

Anatomical regions:

- Neck.
- Shoulder.
- Elbow.
- Wrist.
- Spine.
- Hip.
- Knee.
- Ankle.
- Foot.

Exercise classifications:

- Strengthening.
- Isometric loading.
- Eccentric loading.
- Controlled progressive loading.
- Joint stability.
- Proprioception.
- Mobility.
- Flexibility.
- Stretching.
- Balance and motor control.

Clearly distinguish between muscles, tendons, ligaments and joints.

Do not imply that ligaments can be isolated and trained in the same manner as skeletal muscles.

Do not present general exercises as individualized rehabilitation prescriptions.

Medical and rehabilitation-related claims must be supported by reliable sources and clearly distinguish reviewed information from unverified content.

### 3.6 Mobility

Create a dedicated mobility module.

Users should be able to browse exercises by:

- Joint.
- Body region.
- Movement restriction.
- Target muscle.
- Active mobility.
- Passive mobility.
- Dynamic stretching.
- Static stretching.

Mobility exercises should also be accessible through the main exercise library.

### 3.7 Favorites

Allow users to save exercises to a favorites collection.

For the initial version, favorites can be stored locally in the browser using localStorage.

The architecture should support future synchronization across devices when user accounts are introduced.

### 3.8 Global Search

The global search should eventually support:

- Croatian exercise names.
- English exercise names.
- Alternative exercise names.
- Muscle names.
- Latin anatomical terminology.
- Equipment.
- Joint names.
- Exercise classifications.

### 3.9 Breathing and respiratory mechanics

The project owner requested a dedicated bilingual breathing module with guided breathing exercises, animated respiratory anatomy and body-position demonstrations. Explain inhalation, exhalation, the diaphragm, lungs and rib cage, abdominal pressure, trunk and pelvic-floor coordination, the role of hip positions, and the distinction between breathing practice and direct muscle or tendon loading. Compare breathing approaches and provide sources, comfortable pacing controls and accessible alternatives to 3D rendering. Keep educational practice separate from individualized treatment and identify illustrative motion and evidence limitations.

### 3.10 Pain-area map

Provide a bilingual, interactive front and back body map with a keyboard-accessible region list and searchable pain presentations. Describe the type and location of symptoms, affected anatomical structures and activities, the potential role of exercise and the research supporting the approach. Link appropriate examples to existing animated exercise records, and provide cited written examples where the library has no relevant demonstration. Distinguish clinical guidelines, systematic reviews, trials and other kinds of evidence. Include limitations and relevant medical-assessment reminders, and avoid inferring a diagnosis or promising a cure from a selected region. For presentations requiring assessment before exercise selection, explain why a generic exercise list is inappropriate.

### 3.11 Workout Planner and central navigation

Provide a sticky, centered navigation system with Anatomy, Exercises, Sports, Guides and Workout Planner menus, global search, language controls and a persistent light/dark theme. Retain the exercise library's contextual browsing controls. Implement a static bilingual planner that starts with an empty draft, uses existing exercise IDs, displays real thumbnails, offers an on-demand shared 3D preview, and supports ordering, blank per-set repetitions, fractional kg weights, optional rest, workout name and notes, entered-volume totals and local autosave. Support portable versioned URL-safe Base64 workout codes, manual import and shareable router fragments. Validate imported data before replacing the draft. Keep backend, registration, workout suggestions and sample data outside this scope.

Provide a Sports menu with discipline-specific collections and movement subgroups, beginning with Pole Dance. Reuse existing exercise records and animations for supporting training and allow sports techniques to be searched and added to workouts.

## 4. Exercise Classification System

Exercises should support multiple classifications rather than being restricted to a single category.

Main classifications:

- Strength.
- Hypertrophy.
- Mobility.
- Flexibility.
- Stretching.
- Stability.
- Isometric.
- Proprioception.
- Endurance.
- Rehabilitation-related exercises, where appropriately sourced and reviewed.

Exercise classifications should not imply guaranteed physiological outcomes.

## 5. User Experience

The primary objective is to simplify finding, understanding and selecting appropriate exercises.

A user should be able to:

1. Select a muscle on the anatomy explorer.
2. Immediately see relevant exercises.
3. Filter exercises based on available equipment and objectives.
4. Open an exercise and understand how to perform it.
5. Understand which muscles are involved.
6. Discover related exercises and alternatives.
7. Save useful exercises for future reference.

Navigation should remain consistent throughout the application.

Avoid:

- Unnecessary clicks.
- Overcrowded layouts.
- Excessive scrolling.
- Duplicate information.
- Unnecessary animations.
- Non-functional interface elements.
- Placeholder statistics presented as real data.

The application must work well on desktop computers, tablets and mobile devices.

## 6. Design preferences

Follow the [design system](DESIGN_SYSTEM.md) for the approved palette, typography, navigation, component behavior and reference imagery.

## 7. Languages and Localization

The application must support two complete interface languages:

- Croatian (HR).
- English (EN).

Croatian should be the default language.

Users should be able to switch languages at any time.

Requirements:

- Translatable navigation.
- Translatable interface elements.
- Translatable exercise descriptions.
- Translatable instructions.
- Translatable anatomical descriptions.
- Croatian and English exercise names.
- Latin anatomical names where appropriate.

Store translations separately from application logic.

Remember the selected language using localStorage.

Avoid hardcoding interface text directly into reusable components.

## 8. Data sources and licensing

Follow the [source register](DATA_SOURCES.md) for candidate sources, verification, licensing and attribution before importing any content.

## 9. Technical Requirements

Current agreed technical stack:

- HTML5.
- CSS3.
- Vanilla JavaScript.
- JSON data files.
- SVG for interactive anatomy where appropriate.
- localStorage for local user preferences.
- Git.
- GitHub.
- GitHub Pages.

Initial version:

- No backend.
- No database server.
- No authentication.
- No paid API dependencies.
- No mandatory external services.

The application must remain compatible with static hosting on GitHub Pages.

Use relative asset paths and ensure compatibility with repository-based GitHub Pages URLs.

Keep the architecture modular and maintainable.

If a different framework or architecture would provide substantial benefits, explain the trade-offs before introducing it.

Do not migrate the entire application to a new stack without approval.

## 10. Data architecture

The [data schema](DATA_SCHEMA.md) describes the current JSON format, target relationships and validation requirements.

## 11. Performance and Accessibility

The application should remain responsive as the exercise database grows.

Consider:

- Lazy loading images.
- Optimized image formats.
- Pagination or progressive loading.
- Efficient search and filtering.
- Caching where appropriate.
- Accessible keyboard navigation.
- Screen reader compatibility.
- Visible focus states.
- Sufficient color contrast.
- Reduced motion preferences.
- Accessible alternatives to interactive anatomy controls.

Avoid loading the entire media library when opening the home page.

## Workout Anatomy

The approved Planner extension provides a live view of planned muscle-group coverage and separate primary/secondary working-set counts, user-configurable targets, explicit weekly projections, and deterministic movement-overlap and goal-coverage feedback. The compact sticky desktop analysis and mobile switch support a relative heatmap by default, guided personal-target setup, exercise-specific set inputs and set duplication. The analysis may suggest existing exercise alternatives based on equipment and difficulty. It shows a replacement impact preview and changes the draft only after explicit confirmation. FL2 stores new optional parameters and FL1 remains importable and exportable for legacy fields. See [Workout Anatomy](WORKOUT_ANALYSIS.md).

## Reusable sequences

The approved planner extension provides locally reusable named sequence definitions with stable ordered exercise steps and optional defaults and independent instances with side, rounds, rest and step-specific parameters. The mixed workout list supports individual exercises and collapsed instances, shared definition editing, duplication and ordering. Both-side sequences complete every round right then left. FL3 exports each referenced definition once and preserves existing FL1/FL2 import/export. Resolve all executions for analysis using existing catalogue classification. No nested sequences, accounts or backend are required.

## Movement science extension

The initial evidence catalogue, comparison, functional anatomy and biomechanics profiles, weekly planner, workout execution/history and Knowledge Center are implemented as static routes with bilingual content. Research is curated and sourced, with absent scientific profiles explicitly pending review. Training state stays local and completed sessions remain distinct from planned drafts. Existing sharing and anatomical rendering contracts are preserved.

## Functional anatomy pilot

Both feet and ankles have text profiles. The following regional viewer applies to the right only. Four adjustable tissue layers, structure profiles and illustrative ankle, oblique hindfoot, first MTP and hallux IP motion are available through the atlas.
