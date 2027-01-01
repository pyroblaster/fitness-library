# Fitness Library design system

The approved Sports Science Journal is the single visual identity for Fitness Library. The application uses an editorial grid, scientific anatomy figures, locally hosted type, calm warm surfaces and compact functional controls.

## Shared color and typography tokens

`css/theme.css` is the canonical theme source across all routes. The sole persisted theme is `document.documentElement.dataset.theme`.

| Token | Light | Dark |
| --- | --- | --- |
| Background and panel | #F9F6F0 | #171715 |
| Primary text | #1F2429 | #F2EEE4 |
| Secondary text | #665F56 | #B9B2A7 |
| Divider and panel borders | #CFC8BD | #45423B |
| Accent and primary action | #862442 | #F18AAB |
| Card and interactive surface | #F0EBE3 | #211F1C |
| Selected surface | #F4E7EC | #33232D |
| Input/control border | #8B8174 | #797165 |

Use the approved Playfair Display regular for page titles and major reference headings, Inter for body, navigation, controls and compact planner headings, and DM Mono for figure captions and editorial labels. The original fonts and SIL OFL 1.1 notices are bundled in `assets/fonts/`.

Keep anatomical tissue highlights independent of burgundy brand colors: lime primary, blue secondary, gold tendon, and the existing respiratory and workout heatmap palettes. Use separate warning and danger tokens for safety information and excessive configured volume. Transparent model previews use the shared warm media surface in each theme; overlay labels have a dark surface and high-contrast text. The approved homepage figure plate retains its dark background. Use the accent focus outline, explicit text labels and selected-state borders.

## Component styling

- Use thin borders, flat surfaces, restrained 4px control/panel radii and shared spacing tokens.
- Primary actions use the accent fill with the contrasting on-accent text. Secondary controls use warm card surfaces. Selected tabs and filters use the selected surface, accent text and an accent border. Semantic tissue selections retain their own colors.
- Search, selects, text fields, dialog surfaces, exercise cards, planner panels and sequence cards reuse the same tokens. Reference pages use a common title/context-search grid on desktop and a stacked layout at smaller widths. The approved homepage hero and compact planner retain their particular compositions.
- Use purposeful whitespace and readable text. Keep tools dense and comfortable to operate; use serif section headings for educational articles and sans-serif headings for dense controls. Avoid gradients, decorative shadows and unnecessary animation. Preserve visible focus, native keyboard controls and reduced-motion behavior.

## Navigation

The same sticky header on every route places the existing wordmark on the left, the Anatomy, Exercises, Sports, Guides and Workout Planner disclosure buttons centrally, and global search, HR/EN and theme toggles on the right. Mega menus contain real destinations, grouped by function. The current module is marked by accent text, a selected surface, an underline and aria-current. The planner menu has Create Workout, Import Workout and Share Workout actions. Escape restores the trigger, Arrow Down enters a menu, and clicking outside closes it. At smaller widths the menu is expandable. The exercise library retains contextual group and movement navigation alongside results on desktop and compact dropdowns on phones.

The workout planner uses a searchable, filterable exercise picker on the left, a draft workspace in the center and a sticky analysis panel on the right at large desktop widths. At intermediate widths the picker is expandable and the workspace and map remain side by side. At tablet and phone sizes the workspace is first, with an explicit button to expand the picker. Actual exercise images serve as focusable preview buttons, separate from Add actions. Desktop hover previews are nonmodal and delayed. Click, tap or keyboard activation opens the shared player with close and playback controls. Maintain input focus and scroll position when dismissing a preview. Show empty fields and metrics without invented workouts or training values.

## Semantic color use

Training categories are identified by their translated text. Muscle role, tendon and respiratory colors, warning colors and the workout analysis heatmap retain their established meanings and visible text cues.

## Design References

Two AI-generated visual mockups have been created during the project planning discussion.

Both mockups were supplied during Phase 1. The approved Sports Science Journal references supersede the earlier Overview visual identity across all routes while retaining the double-slash wordmark and prominent search field. Existing library filters, bilingual cards and exercise detail hierarchy remain functional. The later Workout Planner HTML prototype informs the centered header and picker/workspace layout. Show only destinations supported by current data. On phones, collapse navigation and stack the editorial columns; let category shortcuts wrap.

Use these mockups as the primary visual direction for:

- Overview dashboard.
- Anatomy Explorer.
- Exercise Library.
- Individual exercise pages.
- Central and contextual navigation.
- Card layouts.
- Visual hierarchy.
- Typography.
- Color palette.

The mockups are visual references, not verified anatomical assets or functional interface specifications.

Do not simply embed the mockup images as website backgrounds. Implement actual responsive and interactive components.

## Component behavior

- Keep global navigation separate from library filters. Mark the current destination with text or an icon and expose it to assistive technology. On small screens, support opening and dismissing navigation by keyboard and returning focus to its trigger.
- Keep search and language switching reachable across views. Localize accessible names, errors and empty states. Allow longer Croatian labels to wrap.
- Use the Overview to link directly to available modules and filtered results. Use verified imagery with appropriate alternative text. Omit unavailable actions.
- Exercise cards should make the exercise name, target muscles, difficulty and equipment easy to scan. Show selection and keyboard focus distinctly. Preserve a clear route back to results from details.
- Pair lime primary and blue secondary muscle highlights with labeled lists. Provide a keyboard-accessible muscle selector equivalent to the body map. Keep hover temporary and selection persistent until changed.
- Check contrast and focus visibility on every surface. Respect reduced motion, including programmatic scrolling. Test desktop, tablet and phone layouts in HR and EN.

The Sports menu lists available disciplines. A sport opens a collection with the familiar library filters and sport-specific movement groups. Display dedicated sport techniques before related conditioning exercises; use the existing cards, transparent previews and localized labels.

The detailed atlas provides an explicit pan mode (✥), shift-drag and camera reset. The Pain Map defaults to rotatable 3D anatomy and retains an accessible region list and 2D front/back alternative.

Both 3D anatomy viewports support fullscreen and mouse-wheel zoom while the pointer is over the model. Keep the exit control and camera actions available in fullscreen.

Exercise detail cards include a compact training application section with movement-specific cues, illustrative training ranges, rest and progression plus relevant existing variations. The pain map canvas is clipped to its own aspect ratio and marker buttons remain within the map surface.

## Workout Anatomy

Use the existing planner surfaces, typography and theme tokens. The sticky, compact analysis panel includes front/back maps, optional shared 3D view, a recommendation summary, expandable muscle details and guided target setup. A sticky Workout/Analysis switch provides direct mobile access. Use separate relative and personal-target legends, with non-color involvement cues. Explicit confirmation previews replacement impact and cleared values. Set inputs adapt to exercise metadata and visibly distinguish incomplete input from missing metadata. Map colors distinguish untargeted, low, within, high and above-target volume; every status also has a textual label. Keep controls keyboard-operable and provide 2D fallback. See [Workout Anatomy](WORKOUT_ANALYSIS.md).

## Sports Science Journal homepage

The approved homepage composition remains in `css/home.css`, using shared palette, type and radius tokens. Its header, footer and theme are shared with every module. The original light desktop and dark phone reference screenshots were pixel-identical after extraction. Compare the [desktop](screenshots/journal-desktop-comparison.png) and [mobile](screenshots/journal-mobile-comparison.png) captures of the shared design across all major modules in both themes.

Use separated text links rather than illustrated promotional cards, generous whitespace, simple rectangular CTA and full-width search. Keep the anatomy figure neutral and show its source and license. At 1000px and below, move to a two-column grid with application content spanning the width; at 640px and below, stack all columns. Keep the existing centered disclosure navigation, language, global search and theme controls. All available category shortcuts remain visible by wrapping.

## Reusable sequence cards

The planner workspace adds compact Create sequence and Add sequence controls beside the existing individual-exercise workflow. The saved library and definition editor are inline expandable panels using the existing search and thumbnail preview components. Distinguish shared definitions from instance execution with localized headings and explanatory copy. Each instance has a burgundy-bordered collapsed card with name, step count, side, rounds, execution count and reorder/remove actions. Expand for parameters, individual overrides, duplication and chronological preview. Keep the existing light/dark tokens, responsive layout and native keyboard-operable controls.

## Movement science modules

`css/science.css` extends the journal tokens for research records, compact form toolbars, responsive comparison tables, weekly schedule, execution cards and accessible native progress meters. Publication records use editorial headings and thin dividers; planner controls retain compact sans-serif form fields. Tables scroll within their container on narrow screens. Anatomy and exercise demonstrations reuse the existing media and semantic colors.

Science routes use consistent bordered inputs, accent primary controls, neutral secondary controls and semantic destructive controls. Functional anatomy, exercises and evidence use native disclosure sections. The workout mode displays progress and planned versus actual fields.

Active workout controls use a mobile bottom sticky action, large numeric inputs, current and next movement context and a prominent timer. Weekly calendar condenses to a seven-day agenda on mobile. Research cards expose key findings and expand for methods and limitations.

## Functional atlas

Keep the journal controls and a dark model field in both themes. Pair each example color with a text role. The selected surface uses a separate yellow depth pass. Keep playback paused until requested, with keyboard selection, manual scrubbing and a stacked mobile layout.

### Detailed Atlas bone layer

The Bones directory filter and Show bones checkbox share the existing atlas stage. The opacity slider controls the ivory overlay. A cyan highlight, pressed list row and named selection identify the selected bone. Zero opacity hides bones and clears a bone selection. Full body exits isolation, while camera reset preserves the layer settings. Controls and regions use HR/EN labels. The source model supplies English object names.

### Detailed Atlas ligament layer

Ligaments use a violet overlay and pink selection highlight. The directory row, stage tag and selection panel identify tissue in text. The highlighted structure is drawn and picked last across all four tissues. Changing another layer preserves the selection and isolation. Hiding the selected layer clears its selection and exits isolation. Full body retains layer settings.

### Functional atlas · selected structure

The regional atlas shows a checkmark in the structure selector and on every pressed structure button for the active ID. Search filters candidates without clearing the selection. Motion buttons use a separate pressed state and underline. Switching language or theme keeps the current structure and motion on the same route.

### Detailed Atlas · selection side

Left, Right and Both sides apply to the selected structure. A checkmark and pressed state identify the current choice and selected rows. Both keeps both exact rows visible when one matches. Directory filters retain the model selection and report when it falls outside the results. Full body exits isolation. Midline and unverified items show a single-selection message instead of a side switch.

Movement Explorer uses the regional figure and layered controls. With reduced motion the keyboard slider and teaching stops replace timed playback. Without a model the written roles and manual stages remain available.

Walking reuses the Explorer scrubber and speed settings with four event buttons, a support caption and manual stops in reduced motion. The event guide remains available without WebGL.

The running view shares the Explorer controls. Six bilingual event stops remain available during reduced motion. The displayed speed refers to the moving belt in the selected playback setting.

Related injuries uses the existing profile dividers, bilingual topic titles and underlined publication links. The Pain Map return link sits inline in the existing region caption and preserves the selected side.

Detailed atlas: Enter or Space keeps the selected directory row in view. Pointer selection on small screens still brings the model into view. The active tissue filter shares the side and structure checkmark. The timeline label names the slider independently of the changing output.

### Task 59 - Anatomy navigation

The three Anatomy views use a single labelled navigation row of equal-width links. The current page uses aria-current, an accent border and a bottom rule. Mobile labels wrap within the same row. Regional profiles link back to the directory and across to Movement Explorer, which has its own motion selector. See [desktop light](screenshots/task-59/1440-en-light.png), [desktop dark](screenshots/task-59/1440-en-dark.png), [mobile light](screenshots/task-59/390-hr-light.png) and [mobile dark](screenshots/task-59/390-hr-dark.png).
