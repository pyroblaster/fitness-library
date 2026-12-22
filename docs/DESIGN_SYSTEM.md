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

The decorative Overview hero and anatomy shortcut use a red-toned CSS treatment to match the interface. Educational model highlights retain their established tissue colors.
- Secondary accent: #38BDF8
- Primary text: #F5F5F5
- Secondary text: #94A3B8

## Typography

- Headings: Space Grotesk.
- Body text: Inter.
- Clear visual hierarchy.
- Readable typography across all screen sizes.

## Visual Style

- Dark mode.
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

Desktop sidebar:

- Overview.
- Anatomy Explorer.
- Exercise Library.
- Joint & Tendon Health.
- Mobility.
- Favorites.

Top navigation:

- Global search.
- Language selector.
- Future account and settings controls when implemented.

Mobile navigation should adapt appropriately to smaller screens.

## Category Colors

- Strength: Burgundy/red.
- Hypertrophy: Burgundy/red.
- Mobility: Blue.
- Stability: Orange.
- Isometric: Purple.
- Proprioception: Turquoise.
- Endurance: Yellow.

Colors must not be the only way of communicating categories or states.

## Design References

Two AI-generated visual mockups have been created during the project planning discussion.

Both mockups were supplied during Phase 1. Follow the first Overview for the double-slash wordmark, left navigation, large search field, right-aligned hero, four illustrated shortcuts and colored category icons. Use the second reference for library filters, bilingual cards and exercise detail hierarchy. Show only destinations supported by current data. On phones, collapse the navigation and reflow shortcuts into two columns.

Use these mockups as the primary visual direction for:

- Overview dashboard.
- Anatomy Explorer.
- Exercise Library.
- Individual exercise pages.
- Sidebar navigation.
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
