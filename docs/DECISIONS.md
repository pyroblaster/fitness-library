# Approved decisions

These decisions come from [product specification v1.0](PROJECT_SPEC.md). Track implementation separately in the [roadmap](ROADMAP.md).

| Area | Decision | Reason |
| --- | --- | --- |
| Purpose | Keep the educational library free, public and non-commercial, with no advertising planned. | Make training and anatomy information broadly accessible. |
| First milestone | Prioritize the responsive shell and Overview. Preserve working library features. | Improve discovery without disrupting exercise lookup. |
| Design | Follow the [athletic and sports science visual direction](DESIGN_SYSTEM.md). | Keep navigation and anatomical cues consistent. |
| Delivery | Use HTML5, CSS3, vanilla JS, JSON, SVG, Git, GitHub and GitHub Pages with relative paths. No initial backend, database server, authentication, paid APIs or mandatory external services. | Support static deployment under a repository URL. |
| Preferences | Default to Croatian, support English and include Latin anatomical terms. Use localStorage for language and initial favorites. | Support bilingual use without accounts. |
| Data | Use stable IDs, shared entities and multiple classifications. | Support filtering and reuse across modules as the collection grows. |
| Content | Verify provenance, rights and evidence separately. | Permission to reuse an asset does not establish anatomical accuracy. |
| Future scope | Implement the local Workout Planner; defer workout history, accounts and synchronization. | Support creating and sharing workouts within the static educational library. |

On 2026-12-22, the project owner requested a burgundy, maroon and red interface palette and a substantial expansion of mobility, stability, endurance and isometric exercises. The UI accent is updated in the design system. The established lime, blue and gold anatomical highlight meanings remain in use so muscles and tendons can be distinguished from interface controls.

On 2026-12-22, the project owner requested a dedicated breathing module with animated exercises and explanations of the lungs, diaphragm, muscles, tendons, posture and hips. The new catalogue is separate from the 836 exercise records and is accessible through navigation, the Overview shortcut and global search. It uses the project atlas and sourced educational explanations with illustrative breathing timing.

On 2026-12-22, the project owner requested an evidence-informed pain-area map explaining pain patterns, affected structures and exercise approaches. The map reuses the licensed anatomy renderer's front and back views and the existing exercise library. Each presentation includes its own evidence summary, limits, assessment guidance and primary references. It is an educational reference; the selected location does not constitute a diagnosis or rehabilitation prescription.

On 2026-12-22, the project owner approved a centered sticky navigation bar, structured disclosure menus, local light/dark theme selection and a Workout Planner. The supplied HTML prototype establishes the visual reference and version-one FL1 code format. The existing app, exercise IDs, images, pose definitions and single shared WebGL player are reused. The planner begins with an empty draft, stores entered values locally, permits manual code and link import, and validates before replacing a draft. The local planner is an approved part of the current scope.

## Development workflow

ChatGPT is used for:

- Product planning.
- Feature specifications.
- Design concepts.
- Research.
- Data architecture discussions.
- Reviewing implementation proposals.

Codex is used for:

- Inspecting the actual codebase.
- Implementing features.
- Editing project files.
- Testing.
- Debugging.
- Refactoring.
- Git and GitHub workflows.

Development should proceed incrementally.

Before major architectural changes:

1. Inspect the existing implementation.
2. Explain the proposed changes.
3. Identify risks and dependencies.
4. Obtain approval.
5. Implement and test.
6. Summarize the changes.

Do not implement the entire roadmap at once.

Do not introduce unnecessary dependencies.

Do not remove working functionality during visual redesigns.

Present the assessment and plan before a major redesign. Record subsequent approved changes here with the date, rationale, scope and any superseded decision. Update the relevant specifications, roadmap, README and [agent guidance](../AGENTS.md) together.

## Gym machines, flexibility, stretching and transparent media

On 2026-12-22, the project owner requested additional gym-machine exercises, separate flexibility and stretching sections and improved light-theme image backgrounds. Machine movement families use the existing pose renderer with a machine-specific equipment code and illustrative moving mechanisms. Flexibility and stretching are overlapping training categories with dedicated routes and body-area movement families. Existing exercise IDs and import compatibility are preserved. The site's generated WebP previews and live renderers use alpha transparency and theme-aware surfaces, with a luminance mask for decorative Overview imagery in light mode.

## Sport-specific exercise collections

On 2026-12-22, the project owner requested a separate Sports menu, starting with Pole Dance. Sports use collections over the existing exercise catalogue, with optional sport and movement-group membership. Pole technique entries have a dedicated pose pattern; gym conditioning records retain their existing IDs and movement classifications. The Sports disclosure menu and routes use the same accessible browsing and filters as the library. All exercise records remain available to the Workout Planner and anatomy links.

The project owner requested one Machine equipment filter in the library and planner. The specific machine names remain in the exercise data, searchable text and detail views.

## Pain map expansion and atlas camera

On 2026-12-23, the project owner requested additional research-linked pain presentations, a 3D pain map and atlas pan/reset controls. The pain map reuses the existing 3D body renderer and retains 2D fallback and region-list selection. The detailed atlas supports independent screen-space translation in addition to rotation and zoom.

The owner requested fullscreen and mouse-wheel zoom in Anatomy Explorer. Both 3D viewports provide native fullscreen with an expanded-overlay alternative and preserve their camera controls.

## Bodybuilding catalogue expansion

The owner requested more bodybuilding exercises, more relevant exercise details and a correction to pain-map overflow. Add genuine movement variations using the existing anatomy renderer and stable catalogue, and provide bilingual category-aware training examples and movement-family guidance in details. Training examples remain educational and do not prefill the Workout Planner. Constrain the shared 3D canvas and markers to the pain map surface.

## Workout Anatomy

On 2026-12-23, the project owner requested Smart Workout Analysis. Use deterministic planned-set analysis with separated primary and secondary roles, optional user-defined targets, explicit weekly projections, and non-prescriptive movement feedback. Keep FL1 unchanged and analyze the existing catalogue without adding dependencies or editing the draft automatically. Reuse 2D regions and the shared 3D body renderer. The [calculation rules](WORKOUT_ANALYSIS.md) document classification and limitations.

## Integrated planner analysis and typed sets

On 2026-12-23 the project owner requested the compact sticky analysis and mobile switch, relative heatmap, guided target setup, set duplication and exercise-specific parameters. Preserve the existing draft key and FL1 code format; use FL2 when new optional values are entered. Record combined external kg, separate duration and rest, report incomplete sets independently from metadata, and preview replacement impact before explicit confirmation. Clear load and specialized parameters on replacement for user review. See [Workout Anatomy](WORKOUT_ANALYSIS.md).

## Sports Science Journal homepage

On 2026-12-23 the project owner approved a homepage-only editorial redesign based on the provided desktop light and phone dark references. This supersedes the earlier illustrated Overview dashboard and light-theme decorative-art masking. Use the existing licensed neutral anatomical figures, locally hosted open-source type, a three-column responsive grid, and the cream/charcoal palette. The existing contextual banner search submits through the established global search on the homepage. Preserve navigation menus and all other route designs.

## Shared sequence definitions and independent instances

The project owner requested reusable sequences in the Workout Planner. Store one library of stable definitions inside the existing local draft record, with logical references from each instance and no copied step list. Use FL3 when exporting instances, include only referenced definitions once, and merge validated imports atomically with collision remapping. Resolve full right-side rounds followed by full left-side rounds for Both. Analyze each planned execution while preserving exercise-specific activity classification and stable step overrides. The existing exercise catalogue is unchanged.

## Unified Sports Science Journal design system

The project owner requested the approved homepage visual identity across all routes. Promote its exact cream/charcoal palette, original local fonts and shared header into `css/theme.css`, shared styles and navigation. This supersedes the earlier homepage-only styling decision and the former navy/gray athletic palette. Preserve homepage appearance, existing module layouts and functionality; use common editorial page title and contextual search layout, compact planner controls, restrained borders, consistent media surfaces and semantic anatomical, heatmap and warning colors.

## Movement science and local training history

The project owner requested an evidence-informed movement science platform. Store curated research and qualitative profiles separately from existing exercise records and atlas meshes. Distinguish direct, indirect and general evidence, display bibliographic verification and editorial review status, and leave absent exercise-specific content pending review. Use the existing exercise dialog and shared palette for comparison and demonstrations.

Keep saved workouts, dated schedules, active session and history in a separate versioned local record. Retain the FL1–FL3 contract, sequence definitions and independent analysis preferences. Resolve shared definitions for planning and freeze execution parameters when starting a session. Weekly primary and secondary set totals count dated scheduled executions, while completed logs store independently entered actual values. Backups are explicit and validated.

The science module refinement uses the existing journal controls, direct draft save/start actions, scoped reference search, anatomy disclosures and concise evidence-based comparison summaries. Existing training storage and code formats remain unchanged.

The latest usability refinement adds a compact weekly calendar, day agenda, role-selectable weekly map using Workout Anatomy geometry and separate completed counts. Timer and current session values remain local. The supplied 18 studies were checked by exact PubMed metadata and abstracts; modeled set dose-response estimates do not change target defaults.

## Regional anatomy rendering

Load the requested side’s regional mesh on demand and share the existing foot rig. Use native counterpart parts and explicit per-side pivots and axes. Share mesh decompression, motion math and fullscreen behavior with existing viewers. Use a single pose for rendering, hit testing and projected fallback. Preserve exercise poses, routes and storage.

Catalogue startup: keep the full exercise records out of home and atlas-only startup. Share one in-flight request across catalogue consumers. Resolve actual linked exercises on demand, and ignore stale navigation after changing routes. The initial journal category and menu IDs must match the loaded catalogue. Recheck cold links when changing exercise coverage. No asset fidelity, saved format or source changes.
