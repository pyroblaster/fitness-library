# Fitness Library development instructions

## Before changing files

Read [README.md](README.md), [product requirements](docs/PROJECT_SPEC.md) and [approved decisions](docs/DECISIONS.md). Consult the relevant documents below **before editing** and inspect the affected code, data and assets. Distinguish planned features from working behavior.

- For scope, sequencing and regression checks, read the [roadmap](docs/ROADMAP.md).
- For layouts, controls, navigation or visuals, read the [design system](docs/DESIGN_SYSTEM.md).
- For exercises, anatomy, localization, search or imports, read the [data schema](docs/DATA_SCHEMA.md).
- For content, media, health claims or third-party sources, read the [source register](docs/DATA_SOURCES.md).

## Implementation

- Work in small, requested increments. Preserve working features during redesigns. Present the assessment and plan before a major redesign. For major architectural changes or stack migrations, explain trade-offs, risks and dependencies and obtain approval before implementation.
- Keep the site static and compatible with GitHub Pages project URLs. Use relative paths, HTML5, CSS3, vanilla JavaScript, JSON and SVG. Avoid unnecessary dependencies, backends, authentication and required external services.
- Default to Croatian and support English throughout. Keep translations separate from logic. Preserve stable IDs and distinguish primary and secondary muscles.
- Verify licenses and provenance before importing. Never invent missing content, statistics or medical claims. Keep education distinct from personal rehabilitation advice.
- Build responsive, keyboard-accessible controls with visible focus, non-color cues and reduced motion support. Only expose functional actions.

## Before finishing

Check affected flows over HTTP in both languages and at relevant screen sizes. For data changes validate IDs, references, translations and media paths. For documentation changes check links and consistency. Update affected docs with approved decisions and implementation progress. Report what changed, what was tested and any remaining gaps.
