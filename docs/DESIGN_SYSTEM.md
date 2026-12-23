# Fitness Library design system

The approved visual direction is a combination of:

PREMIUM ATHLETIC + ANATOMY & SCIENCE

The application should feel like a professional sports science platform with a premium athletic identity.

## Color Palette

- Main background: #0B0D10
- Secondary background: #12161C
- Card background: #191E25
- Primary interface accent: #F06472 for readable text, links and icons.
- Burgundy action fill: #8D2446 with light text, #AD3456 on hover.
- Selected surface: #351D29 with #A34C67 border.
- Primary anatomical highlight: #B6F23B.

Educational model highlights retain their established tissue colors. The editorial homepage uses the existing neutral anatomical renders on a single dark scientific figure plate.
- Secondary accent: #38BDF8
- Primary text: #F5F5F5
- Secondary text: #94A3B8

The light theme uses #F4F6F8 for the page, #FFFFFF for panels, #F0F2F5 for cards, #19212A for text, #516170 for secondary text and #8D2446 for readable burgundy accents and action fills. Shared CSS tokens define both themes. Preserve anatomical tissue colors in both themes. Render anatomy and exercise WebP previews with alpha transparency and use the shared media surface token for canvas and thumbnail backgrounds. The light theme uses #E9EDF1 for media surfaces. Provide readable light-theme alternatives for tissue labels, selected controls and alert surfaces.

## Typography

- Headings: Space Grotesk.
- Body text: Inter.
- Clear visual hierarchy.
- Readable typography across all screen sizes.

## Visual Style

- Dark and light modes, with the selected preference stored locally.
- Premium and professional.
- Subtle borders.
- Moderately rounded corners.
- Clean spacing.
- High-quality anatomical visuals.
- High-quality exercise imagery.
- Consistent iconography.
- Restrained use of accent colors.
- Subtle, functional animations.

Avoid:

- Excessive gradients.
- Excessive neon glow.
- Glassmorphism overuse.
- Generic AI-generated website aesthetics.
- Oversized marketing headlines.
- Excessively rounded cards.
- Unnecessary decorative badges.
- Excessive emoji usage.

## Navigation

The sticky header places the existing wordmark on the left, the Anatomy, Exercises, Sports, Guides and Workout Planner disclosure buttons centrally, and global search, HR/EN and theme toggles on the right. Mega menus contain real destinations, grouped by function. The planner menu has Create Workout, Import Workout and Share Workout actions. Escape restores the trigger, Arrow Down enters a menu, and clicking outside closes it. At smaller widths the menu is expandable. The exercise library retains contextual group and movement navigation alongside results on desktop and compact dropdowns on phones.

The workout planner uses a searchable, filterable exercise picker on the left, a draft workspace in the center and a sticky analysis panel on the right at large desktop widths. At intermediate widths the picker is expandable and the workspace and map remain side by side. At tablet and phone sizes the workspace is first, with an explicit button to expand the picker. Actual exercise images serve as focusable preview buttons, separate from Add actions. Desktop hover previews are nonmodal and delayed. Click, tap or keyboard activation opens the shared player with close and playback controls. Maintain input focus and scroll position when dismissing a preview. Show empty fields and metrics without invented workouts or training values.

## Category Colors

- Strength: Burgundy/red.
- Hypertrophy: Burgundy/red.
- Mobility: Blue.
- Stability: Orange.
- Isometric: Purple.
- Proprioception: Turquoise.
- Endurance: Yellow.

Flexibility uses teal and stretching uses soft violet, with darker shades in light mode. Gym machines are a movement browser section with equipment-specific filters.

Colors must not be the only way of communicating categories or states.

## Design References

Two AI-generated visual mockups have been created during the project planning discussion.

Both mockups were supplied during Phase 1. The approved Sports Science Journal references supersede the first Overview mockup for the homepage while retaining the double-slash wordmark and prominent search field. Use the second reference for library filters, bilingual cards and exercise detail hierarchy. The later Workout Planner HTML prototype informs the centered header and picker/workspace layout. Show only destinations supported by current data. On phones, collapse navigation and stack the editorial columns; let category shortcuts wrap.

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

The homepage palette is scoped to `body.home` in `css/home.css`. Other routes retain the shared application design. Light background #F9F6F0, primary text #1F2429, secondary #665F56, borders #CFC8BD and burgundy #862442. Dark background #171715, primary #F2EEE4, secondary #B9B2A7, borders #45423B and accent #F18AAB. Use Playfair Display regular for headings, Inter for body and navigation, DM Mono for editorial labels and figure captions. Original fonts and their SIL OFL 1.1 notices are bundled in `assets/fonts/`.

Use separated text links rather than illustrated promotional cards, generous whitespace, simple rectangular CTA and full-width search. Keep the anatomy figure neutral and show its source and license. At 1000px and below, move to a two-column grid with application content spanning the width; at 640px and below, stack all columns. Keep the existing centered disclosure navigation, language, global search and theme controls. All available category shortcuts remain visible by wrapping.

## Reusable sequence cards

The planner workspace adds compact Create sequence and Add sequence controls beside the existing individual-exercise workflow. The saved library and definition editor are inline expandable panels using the existing search and thumbnail preview components. Distinguish shared definitions from instance execution with localized headings and explanatory copy. Each instance has a burgundy-bordered collapsed card with name, step count, side, rounds, execution count and reorder/remove actions. Expand for parameters, individual overrides, duplication and chronological preview. Keep the existing light/dark tokens, responsive layout and native keyboard-operable controls.
