# Exercise and anatomy data

## Current format

`data/exercises.json` contains `schemaVersion` (0.1.0), `notice` and an `exercises` array. The current renderer reads this array directly. Preserve the format until readers and data can be migrated together.

| Fields | Current representation |
| --- | --- |
| `id`, `status`, `difficulty`, `type`, `categories` | Identifier and metadata, with multiple category IDs |
| `name`, `summary`, `description`, `muscleActivation`, `equipment`, `breathing` | Text keyed by `hr` and `en` |
| `instructions`, `commonMistakes` | Lists keyed by language |
| `muscles.primary`, `muscles.secondary` | ID lists with inline `muscles.names` entries for HR, EN and Latin |
| `anatomy` | Muscle IDs and body views |
| `media` | Transparent WebP preview path, animation settings and license text |
| `sources` | Optional array of source labels and direct HTTPS URLs |
| `sports` | Optional array of sport memberships with stable `sport`, `group` and optional boolean `specific` |

The machine and flexibility catalogues are defined in `scripts/machine_families.tsv` and `scripts/flexibility_families.tsv`. Equipment labels use the existing bilingual separator, with a shared Weight machine label followed by the specific machine type. The library and planner normalize both weight and cable machines to the single Machine filter while retaining the original equipment labels for details and search. The `machine` and `flexibility` pose patterns use explicit styles and retain the same 16-bone pose and prop format. Stretching entries identify the target tissues. The `flexibility` and `stretching` classifications overlap with mobility, and the active flexibility and stretching movement families provide region-specific browsing. Regenerate the catalogue using `python scripts/expand_exercises.py`; keep existing IDs stable.

Regenerate transparent previews using `python scripts/render_previews.py`, `python scripts/render_breathing_previews.py` and `python scripts/render_pain_previews.py`. All use local browser rendering of the bundled anatomy.

The Sports directory is defined by `sportSections` in `js/exercise-menu.js` and localized names and group labels in `js/translations.js`. The route is `#sports/<sport>/<group>`, with the group optional. A specific sport exercise declares membership in its family TSV, and `scripts/sport_memberships.tsv` references existing exercise IDs for supporting conditioning. The optional `specific` flag determines whether a technique appears before general conditioning. Keep membership independent of ordinary movement-family classification.

The pole-specific `scripts/pole_families.tsv` defines the `pole` pose pattern and dance-pole equipment code L. Its cylindrical apparatus uses a fixed world-space axis, coordinated hand grip coordinates, and orbit rotation for continuous turns. Render with `python scripts/render_previews.py --match pole-` and run the geometry regression.

## Anatomy profiles

`data/anatomy.json` maps stable region IDs to HR, EN and Latin names, localized location and action fields, and a zero-based index into the reference URL list. The diagram and related results use these same IDs. The existing `arms` and `legs` exercise IDs can represent multiple muscles. The explorer resolves those by each record's Latin name while retaining broad filters. Replace this compatibility step with specific IDs during migration.

The `tendons` dictionary uses bilingual names, location and action fields, a Latin label, a direct reference URL and a `muscle` ID. Exercise relationships belong to the muscle. The 3D renderer maps named meshes to profiles and identifies approximate regions by model height. Check names, coordinate units, vertex layout, masks and picking whenever replacing the bundled GLB.

### Detailed atlas asset pair

Deploy `data/atlas.json` and `assets/atlas.bin.gz` together. The stable lookup key in this revision is the combination of source name, side and tendon flag. A one-based row index identifies geometry in the renderer only. The center array holds XYZ and maximum extent in metres. Start and count are index offsets and lengths. Standalone distinguishes a tendon-only source object from a material patch on a mixed mesh.

After gzip decoding, the little-endian binary starts with a uint32 vertex count. Each 12-byte vertex stores XYZ as three int16 values in 0.1 mm units, three normalized int8 normals, a tissue byte (0 skeleton, 1 muscle, 2 tendon) and a uint16 row ID (0 for background skeleton). Remaining bytes are uint32 triangle indices. Verify each range against the ID and tissue of every referenced vertex before replacing either file.

## Exercise motion

The generated pose renderer in `js/motion-pose.js` uses anatomical clearance volumes in the bones' local coordinate systems, support-box geometry and the size of the equipment to resolve free-weight positions. Barbell variants use a single shared bar path with fixed hand spacing and a common grip coordinate frame. Individual weights and the shared goblet, plate and bridge loads have their own clearances. Recalculate arm joints when adjusting weight positions so equipment remains in the grasp. Push-up and row poses use a coherent elbow bending plane. Include phase-by-phase contact checks and visual inspection from several angles when changing these movements. The volumes approximate the mesh and the constraints are kinematic rather than a full contact simulation.

Each `media.animation` contains the exercise ID, initial camera angle in degrees, loop duration in seconds and a list of associated tendon region IDs. Alternating movements include both sides in a loop. The original exercise muscle lists drive the primary and secondary colors via the region resolver. Add a corresponding pose, localized labels and a rendered poster when adding an animated exercise.

The expanded records have an optional `media.animation.variant` object with `pattern`, `position`, `style`, `load` and `mode`. The joint-space player uses these settings to generate the appropriate movement and equipment. Mode `b` indicates bilateral execution, `s` demonstrates one side and `a` alternates sides. Optional `timing` values describe held positions (`hold`) or rhythmic cycles (`rhythm`), and optional numeric `range` adjusts the demonstration's motion range. The loop duration is illustrative. Equipment codes correspond to the explicit choices in `scripts/expand_exercises.py`. Each combination is declared in `scripts/exercise_families.tsv` or `scripts/conditioning_families.tsv`. Equipment labels that require a support use ` + ` between the equipment and support so each can be filtered individually. Records without the variant object retain their individual motion definitions.

To expand or revise the generated catalogue, edit the family table and run `python scripts/expand_exercises.py` from the repository root. The script preserves individual records and checks unique IDs and names. With Playwright and Edge installed for development, run `python scripts/render_previews.py` to validate joint transforms and render the WebP previews. Use `--missing` only when existing poses and preview files remain valid. Deploy the JSON and its preview assets together. The website itself remains static.

#### Task 08 · anatomical counterparts

[Offline pairing index](../data/atlas-pairs.json) covers the four Detailed Atlas layers. The Detailed Atlas resolves each reciprocal link by its typed ID before converting to the current session’s picking codes. Muscle and tendon IDs are the existing one-based meshId integers. The name, original side (atlasSide when present, otherwise side) and tendon flag derived from type recover the existing soft-tissue lookup. Bone and ligament IDs are the unchanged manifest strings. Avoid the renderer’s temporary overlay picking numbers. The regional right ankle and movement assets reuse these structures and do not supply extra full-body entries.

A paired entry points to its opposite by counterpartId. Require a reciprocal reference before use. Midline records have null links. Missing means the opposite object or slot is absent. Unresolved means conflicting metadata or position. Reserve unilateral for explicit source evidence of a one-sided structure. These three gap states require a reason and a null link. Source stems retain complete heads and part names. Material slots and source mesh keys distinguish muscles from their tendon surfaces, including grouped surfaces under review. Existing tissue flags describe atlas layers only.

Rebuild with `python scripts/build_atlas_pairs.py`. Use `python scripts/build_atlas_pairs.py --check` to compare with the committed index and `python scripts/check_atlas_pairs.py` for positive and negative fixtures. Neither operation exports geometry.

#### Task 05 · muscle and tendon audit

[Inventory](../data/atlas-tissue-inventory.json) is offline metadata. Traverse byRegion → region → side → object → surfaces. Source is the exact Blender object name, mesh the Blender data-block name, and slot a zero-based index in materials. MeshId (JSON `meshId`) is the original one-based directory row. It is absent for unrepresented surfaces. The existing stable key remains name, side and tendon flag. Region and side follow the original row where available. Otherwise they use source collections and suffixes, with unknown for unresolved regions. The unsuffixed Iliocostalis colli entry retains its original mid code. The Task 08 index records its reviewed side separately.

Status counts describe evidence records. **mapped** indicates a matched surface, **missing** an eligible source surface without a row, **ambiguous** a classification or duplicate requiring review even if mapped, and **unavailable** a non-target or unused assignment. The missing array indexes confirmed omissions. Unused slots carry zero triangles. Repeated slot references are object flags, separate from duplicate triangle sets. The atlasTissue field reports the shipped layer. A material-patch record provides no proof of a separate tendon. No anatomy or workout IDs are allocated.

Rebuild using the existing Blender Python setup with `python scripts/audit_atlas_tissues.py --blend PATH_TO_VERIFIED_BLEND`. Append `--check` to compare without writing. Each mapped triangle set must match the pinned mesh on the 0.1 mm grid or agree in original triangle order within one grid unit per coordinate. The diaphragm uses subdivision level zero in memory to reproduce the shipped mesh. Manifest checksums use LF line endings.

#### Task 06 · anatomical review

The twelve original ambiguous surfaces now point through `reviewId` to `pairs` in the [review file](../data/atlas-tissue-review.json) named by `reviewFile`. Join on exact source object and assigned zero-based slot. A null meshId denotes an unmapped object. Each pair records the anatomical class of the name, bilingual rationale, reference and any unresolved field. Status and counts in the original audit retain their source-only meaning. Review status applies to both sides. A resolved classification does not verify individual mesh boundaries or imply a new export.

### Browse menus

`js/exercise-menu.js` maps each exercise to one movement family and one browse group. Generated records use their existing pattern and, for hip and mobility movements, the style. Individual records use the original exercise ID map. Unmapped records appear in Other until classified. Maintain these mappings and the bilingual labels in `js/translations.js` when adding movement patterns. This classification drives the menus independently of the primary and secondary muscle filters.

The movement mesh shares the detailed atlas directory's row IDs and uses a 16-byte vertex stride. The first 12 bytes follow the atlas layout. Bytes 12 and 13 are joint indices, byte 14 gives the second joint's normalized weight, and byte 15 is reserved for the runtime region index. The index buffer contains uint32 triangles. Regenerate the movement asset and posters when changing atlas IDs or the rest pose.

## Breathing module

`data/breathing.json` contains a separate `exercises` array, `lessons`, `comparisons`, a bilingual safety statement and keyed `sources`. Each drill has a stable ID, group, bilingual name, position, summary, ordered instructions, effects, muscle roles and reminders. Each source reference resolves to a direct link in the source dictionary. Phase entries contain a kind and example seconds. Optional pause phases can be omitted from the guided loop. The pose configuration uses the existing movement renderer and `breath` motion pattern, plus selected viewing angle and optional muscle colors. The `movement` field synchronizes position changes with inhalation or exhalation; `emphasis` selects illustrative respiratory movement coefficients. The `view` field sets the initial cutaway mode. Every drill references a locally rendered position preview.

The respiratory cutaway is `assets/breathing-anatomy.bin.gz` with `data/breathing-anatomy.json`. Its binary starts with a little-endian uint32 vertex count, followed by 12-byte vertices (three int16 coordinates in 0.1 mm units, three normalized int8 normals, a tissue byte and a uint16 group), and uint32 triangle indices. The manifest contains index ranges and source airway centerline paths used for illustrative airflow particles. Use the verified original Z-Anatomy source and existing atlas files to regenerate the cutaway with `python scripts/build_breathing_anatomy.py --blend path/to/source.blend` (development Blender Python and NumPy required). Run `python scripts/render_breathing_previews.py` with Playwright and Edge to render the position images and home shortcut. The site has no runtime Python requirement.

## Pain-area map

`data/pain.json` contains a source dictionary, `regions` and `topics` arrays. Region IDs map to bilingual names and approximate marker percentages (`x`, `y`) on a `front` or `rear` image. Topic IDs are stable deep links at `#pain/<topic-id>`; several topics may reference the same region. Every topic has a bilingual name, pattern, impact, approach, evidence, limits and alert, a presentation-kind key localized in `painUi`, and an array of source IDs. Source records include original publication titles, evidence type and direct URLs. The research date represents desk research; it is separate from clinical review.

Exercise examples reference an existing `data/exercises.json` exercise ID and bilingual explanation of its relevance, or provide an original bilingual name, instructions, rationale and source ID for a written example. Evidence summaries refer to the relevant studied interventions and populations. The sample movements illustrate components of those approaches; they are not validated copies of trial protocols. An empty example array represents a presentation for which assessment should precede exercise selection. Validate every region and topic ID, translated field, source reference, image path and exercise reference when editing or expanding the module.

## Workout Planner draft and export

The planner stores a version-one, version-two or version-three object in `localStorage` under `fitness.planner.v1`. Its compact shape is `{"v":1,"n":"","notes":"","ex":[{"i":"exercise-id","sets":[{"r":"","w":"","t":""}]}]}`. The example depicts the format only. Every exercise ID resolves to an existing catalogue record, and list order is significant for both exercises and sets. Names and notes are optional strings, with limits of 80 and 300 characters. Set values are numeric strings or the empty string. Zero and empty remain distinct, and valid fractional weights are preserved. Missing optional rest is normalized to empty. Allow 100 exercises and up to 30 sets each. Validate finite, nonnegative numbers within the prototype's bounds (reps 999, kg 2000, seconds 3600).

`FL1.` followed by unpadded URL-safe Base64 of UTF-8 JSON uses the supplied prototype's version-one schema. Code imports accept the raw code, `#planner/import/<code>` links and legacy `#workout=<code>` links. The 100,000-character code cap protects decoding. Link generation is limited to codes of 16,000 characters for portability; larger valid codes can be copied directly. Imported data is validated against the loaded catalogue before replacing the current draft. On successful or invalid routed imports the router consumes the fragment and replaces it with `#planner`, preserving browser Back behavior. A planner exercise may contain zero sets during editing. Earlier prototype exports with one or more valid sets per exercise remain importable. No image, anatomy model or exercise description is embedded in the code.

Version two uses `FL2.` and payload `v:2` with the same shape and optional set fields: `d` (duration seconds, 0 to 86400), `dist` (distance metres, 0 to 100000), `rir` (repetitions in reserve, 0 to 20), and `side` (left/right/both). Blank optional extensions are omitted; zero is distinct from blank. `r`, `w` and `t` retain their original meaning and limits. Weight is total entered external kilograms including both dumbbells when used together, and `t` remains rest in seconds. Legacy values are preserved as entered; previously entered repetitions for a timed exercise are never interpreted as seconds. The version and FL prefix must match on import. The unchanged localStorage key accepts all three versions. Export uses FL1 when no new values are present and FL2 when any extended parameter is entered. Unknown or invalid values in supported fields fail validation before draft replacement.

### Version three: reusable sequences

`FL3.` uses the same URL-safe encoding with `v:3`. The ordered `ex` array may contain existing individual exercise entries or sequence instances. The local persisted draft includes `defs`, a list of saved sequence definitions that serves as the single source of truth. For export, include only definitions referenced by the workout, each once. An exercise-only workout is exported in FL1/FL2 even if unrelated local definitions exist.

- Definition: `{"id":"stable-id","name":"Mobility flow","steps":[{"id":"stable-step-id","i":"exercise-id","p":{"d":"30"}}]}`. Step IDs are unique within the definition. `p` contains optional valid exercise-specific numeric parameters (`r,w,t,d,dist,rir` as applicable); rest `t` is available for all steps. Side is controlled by the instance.
- Instance: `{"sid":"instance-id","ref":"stable-id","side":"both","rounds":2,"between":"5","roundRest":"15","overrides":{"stable-step-id":{"d":"45"}}}`. `sid` is unique within the workout, `ref` resolves to one definition, and side is na/left/right/both. Rounds are integer 1 to 20 per selected side. Rest values are numeric strings or blank. Overrides use stable step IDs, take precedence over defaults and omit blank values to inherit.
- Validate catalogue IDs, unique definition/step/instance IDs, parameter bounds, references and structure before saving or importing. No nested sequences. Limit 100 saved definitions, 30 ordered steps per definition, 100 mixed workout entries and 12,000 expanded executions across the draft. Existing code length and URL limits apply.
- Import validates the complete payload, then merges definitions with the local library. Identical IDs and content reuse the existing definition. A conflicting ID is remapped to a new ID and all incoming instance references update together. Existing definitions are retained when importing FL1/FL2 or FL3 workouts. Unused definitions may be deleted only after confirmation; referenced definitions cannot be deleted. Editing the shared definition updates every instance; removing a step drops overrides for that stable ID.
- Execution order is the complete ordered sequence for each round on the right, then every round on the left when side is both. Left/right/na execute one side pass. Between exercises use the step's effective rest when entered, otherwise the instance between-exercise rest. Between rounds (including a side transition) use round rest; the final execution has no trailing rest.

## Target architecture

Use stable and unique identifiers for exercises, muscles, equipment, joints and classifications.

Separate the data layer from presentation and application logic.

The exercise schema should support:

- Unique ID.
- Slug.
- Localized names.
- Alternative names.
- Localized descriptions.
- Primary muscle IDs.
- Secondary muscle IDs.
- Joint IDs.
- Equipment IDs.
- Difficulty.
- Movement pattern.
- Exercise classifications.
- Localized execution instructions.
- Localized breathing instructions.
- Localized common mistakes.
- Training parameters.
- Exercise variations.
- Alternative exercise IDs.
- Media assets.
- Data source.
- License.
- Attribution.
- Review status.
- Last verification date.

Use relationships between entities rather than duplicating muscle and equipment information across every exercise.

Plan for:

- Data validation.
- Duplicate detection.
- Import scripts.
- Translation workflows.
- Source tracking.
- Missing data handling.
- Efficient filtering of large exercise collections.

## Relationships and validation

- Keep IDs independent of translated names. Reference shared muscle, equipment, joint and classification records by ID. Store HR/EN names and Latin anatomical terms on the corresponding entities.
- Connect front and back map regions to muscle IDs. Allow location, function, origin, insertion and related muscle references. Use the same relationships for map selection and exercise filtering.
- Support localized starting position, technique and safety notes, training objectives, laterality and resistance type. Represent multiple media items with individual paths, types, accessible descriptions and rights records.
- Before migration, check unique IDs and slugs, potential duplicates across aliases, unresolved references, overlapping primary and secondary IDs, missing translations and damaged characters. Verify local paths and [source records](DATA_SOURCES.md). Flag gaps for review and omit absent content from display.
- Preserve exercise IDs used for favorites. Check filters, details and search against the migrated dataset before retiring the previous format.

The pain map projects front/rear marker coordinates onto the existing rotatable Écorché view. Marker placement remains approximate. The same region list and 2D images remain usable when WebGL is unavailable.

The bodybuilding family table is `scripts/bodybuilding_families.tsv`. It expands the existing pose patterns and selected new movement styles. The detail view uses shared bilingual movement-family guidance in `js/exercise-guidance.js` and category-specific illustrative training ranges. Related variants resolve to stable existing exercise IDs.

## Workout analysis preferences

The independent localStorage record `fitness.analysis.v1` stores `scope` (session/week), `frequency` (optional identical sessions per week), `goal` (focused/full/upper/lower), and `targets` keyed by session/week. Each period holds a default target and optional canonical muscle overrides; target values are optional strings `min`, `high`, `max`. Additional preferences are `mapMode` (auto/relative/targets), `equipment` (used/any or existing filter key), and `difficulty` (any/beginner/intermediate/advanced). This record is excluded from FL1, FL2 and FL3 exports. All analysis results are derived from the current draft and catalogue. See [Workout Anatomy](WORKOUT_ANALYSIS.md).

## Evidence and movement science

`data/research.json` is a collection of citable publication records keyed by PMID. Each contains title, author string, year, journal, DOI, PMID, source URL, HR/EN design, population, sample, findings, implications and limitations, topic IDs, catalogue category and muscle IDs, explicit direct/indirect exercise IDs, review date and verification status. `verified-abstract` means bibliographic metadata and public abstract checked; independent scientific and translation review remains pending. Category links are general evidence, muscle associations indirect, and explicit exercise relations take precedence.

`data/movement-science.json` contains curated exercise biomechanics keyed by stable exercise ID, functional anatomy keyed by atlas group, and knowledge articles keyed by topic. Each reviewed profile has bilingual fields and an anatomical reference URL. Knowledge records link research IDs. Absent curated profiles display a review-pending message; existing exercise and anatomy data remain available.

The separate `fitness.training.v1` localStorage record stores version 1, saved workouts (ID, name, validated draft), dated schedule entries, user-defined weekly target bounds, an optional active session and completed history. Saved drafts use the existing FL1–FL3 data structures; referenced sequence definitions are retained for portability and current local shared definitions resolve by stable ID. A session freezes ordered tasks and planned set parameters at start. Actual parameters are separate, optional strings including RIR and RPE. A history record is created only after all executions have been logged and the user finishes. Timers persist deadlines and paused milliseconds. Backup JSON validates IDs, set values, dates and size before explicit replacement; the current planner's independent draft and FL1–FL3 import/export remain available.

Workout sessions can now include optional scheduleId and timerDuration fields. Older sessions and backups remain valid. Calendar completed coverage counts logged executions from finished sessions on their local completion date. The schedule remains the source of planned volume.

Research records optionally reference exercise pairs through `comparison`; `comparisonScope: "indirect"` marks a comparison whose catalogue variants differ from the studied protocol. PMID and DOI remain unique.

## Functional regions

[Bilateral ankle catalogue](../data/functional-atlas.json) keys structures by stable ID. A profile holds type, localized name, Latin name, source keys, review date and editorial status. Source summaries await independent review. Typed fields describe attachments, articulation, actions, tendon paths and supporting structures. Symmetric links permit reverse browsing. Attachment and role lists cover the pilot only. Empty lists mean no documented pilot link. Context bones can have null landmarks. Joint ROM is optional and separate from illustration angles.

#### Functional atlas v2 · Task 11

[Catalogue](../data/functional-atlas.json) keeps the v1 default region, structure dictionary, movement list, sources and `#groups/functional/<id>` routes. Version 2 adds regions, typed roles and explicit laterality. Reject other major versions during validation. Never recycle structure or movement IDs. Keep legacy slugs globally unique and qualify future IDs by region and side. HR/EN/Latin names belong to the anatomical node. Movement labels are HR/EN. Profile and movement source keys resolve to the existing citation dictionary. Review status and dates are editorial metadata. A null date means no recorded review.

Each structure declares region and side. A region can be left, right, mixed or midline. A paired counterpart must link back to the same tissue on the opposite side. A null counterpart ID requires an explicit status. **not-catalogued** means out of this catalogue, **unknown** means unverified, and **midline** or **unilateral** require positive anatomical evidence. The separate [full-body pair index](../data/atlas-pairs.json) describes selectable surfaces. It cannot establish that a left regional profile exists.

- Muscle originBones and insertionBones, tendon insertionBones and ligament attachmentBones resolve to bone IDs. The bone attachments array is the exact reverse union. Ligament attachments is bilingual prose. Current attachmentScope is bone-only. Precise attachment landmark IDs are unknown (null).
- Joint bones and bone joints are reciprocals. Crossings and stabilizers invert into joint associations. Bone articulations are symmetric. Muscle tendons invert to tendon muscles. Links are the exact undirected union of these typed relationships.
- Movement joint references a joint ID. `roleTypes` constrains prime, assist and opposing to muscles, passive to ligaments, transfer to tendons and support to participating bones. Actions are the exact reverse movement/role pairs. An illustrative role does not establish a new attachment or joint crossing.
- Inapplicable typed fields are omitted. Nullable facts use null for unknown. An empty list means no recorded relationship in scope. It cannot establish anatomical absence. Do not invent endpoints from prose.
- Regions reference a manifest stem or null for unavailable geometry. Multiple part records may name one structure using different (source, atlasId) bindings. Non-null atlasId aliases must resolve to the exact original object and side. Joints use referenced bones. Never use a vertex offset, picking code or part number as an anatomical ID.

Run `python scripts/check_functional_schema.py` for the [offline validator](../scripts/check_functional_schema.py), including reverse checks and in-memory invalid fixtures. The [browser checks](../scripts/check_functional_atlas.py) also validate the shipped graph before serving it.


Movements reference a joint, regional rig, animation key, signed illustrative endpoint in degrees, localized description, role lists, exercise IDs and citations. The structure actions invert these role lists. Roles are examples within a selected movement. The ankle links to romStudies.soucie2011. Each motion stores four age rows in study order with female then male passive means in degrees. Other joint tables are reference-only. Active ROM is unknown. The illustration field remains an independent signed animation endpoint.

[Regional manifest](../data/atlas-ankle.json) maps one or more parts to each non-joint ID. atlasId points to a one-based detailed atlas entry when available. Joints select articular bones. The uncompressed binary has a little-endian uint32 vertex count, signed int16 XYZ in 0.1 mm units, then absolute uint32 triangle indices. Parts specify vertex first/size and index start/count. The digest covers uncompressed bytes. Rebuild with Blender Python using `python scripts/build_functional_atlas.py --blend PATH_TO_VERIFIED_BLEND` and the existing atlas files.

### Full-body bone asset

[Manifest](../data/atlas-bones.json) and [gzip geometry](../assets/atlas-bones.bin.gz) use the regional format. Little-endian uint32 vertex count, XYZ int16 triples at 10,000 units per metre, then uint32 absolute triangle indices. Blender XYZ maps to X, Z, −Y. Each independent part owns vertex first/size and index start/count. Use the stable namespaced id for selection, source for Blender lookup and optional regionalId for existing ankle links. Side and region are directory keys. SHA-256 and bytes refer to decompressed data, compressedSha256 and compressedBytes to transport. Run python scripts/build_bones.py --blend PATH_TO_VERIFIED_BLEND with the existing Blender Python setup and python scripts/check_bones.py with NumPy.

### Ligament asset · Task 03

The [manifest](../data/atlas-ligaments.json) and [gzip geometry](../assets/atlas-ligaments.bin.gz) follow the bone binary format and coordinate frame above. Each part has an independent index range and a stable ligament-prefixed source key. Preserve the source name, side, region, original collections and material. Optional regionalId is a cross-reference to the existing right ankle directory. Several distinct objects can share a regionalId. Never key picking by that alias. Inventory rows are excluded source entries. Missing rows are explicit unsuccessful standalone queries. Neither owns geometry.

Use the same pinned Blender Python setup as the bone exporter. Run `python scripts/build_ligaments.py --blend PATH_TO_VERIFIED_BLEND` then `python scripts/check_ligaments.py` with NumPy.

### Task 10 · Functional Atlas navigation

The canonical route remains `#groups/functional`. A third segment identifies an exact [regional structure](../data/functional-atlas.json) including joints. Directory links use [regional parts](../data/atlas-ankle.json) and one-based atlasId for soft tissue. Bone and ligament links require both regionalId and original source object. Left selections require a verified [right counterpart](../data/atlas-pairs.json) and state the right-only scope. Related joints use existing graph references. Navigation retains the originating selection, pair mode and filters in page memory. A fresh deep link has no prior selection.

#### Task 12 · selection profiles

The [shared reader](../js/functional-atlas.js) uses the existing v2 field names, typed IDs and citations for both atlas views. The Detailed Atlas follows the regional manifest bindings described above. Related profile buttons browse the graph in place and preserve model selection, including joint profiles without a selectable mesh. Grouped records, context-only surfaces and related muscle aliases keep their coverage labels. Missing fields are pending. Joint ROM uses only cited passive group means from the record, with active values pending. No animation endpoints are used.

Detailed profile exercise links require an explicit movement–joint match, completed independent movement review with date and citations, and a resolvable exercise ID from that movement. A role or shared muscle alone is insufficient. None currently qualifies.

### Task 13 ? Joint actions

In [v2](../data/functional-atlas.json), actionTerms holds HR/EN vocabulary. Each regional movement retains its ID and links one term to one joint. Only movements populate the selector. The roles index maps prime (prime mover), assist (assistant), opposing (antagonist), passive (passive stabilizer), transfer (transmitting tendon) and support (participating bone) to IDs. Structure actions store reciprocal movement and role pairs. A missing mapping means undocumented participation. Roles are illustrative and task-dependent.

### Task 16 - Left foot and ankle

Run `python -B scripts/build_left_ankle.py` from the repository root after changing pilot records or pair inputs. The [builder](../scripts/build_left_ankle.py) resolves each right manifest part by exact source and numeric atlas ID where present, then requires a reciprocal typed [pair](../data/atlas-pairs.json). A grouped structure retains all part IDs. Left geometry.parts retains the original Detailed Atlas IDs; four joints use paired participating bones and have no discrete mesh. The left regional manifest is described below.

Structure counterpart IDs connect the original ID to its left- prefixed peer. Left movements retain the source term and HR/EN names via derivedFrom, with side-local joint, roles and reverse actions. Task 17 binds those records to the left rig. ROM remains a shared study reference. Validate with `python -B scripts/check_functional_schema.py`.

### Task 17 - Regional movement parity

Run `python -B scripts/build_left_ankle_mesh.py` with the existing export environment before publishing updated bindings. The [exporter](../scripts/build_left_ankle_mesh.py) reads the three full-body geometry layers and checks every native left part against its paired right reference within one coordinate storage unit. The [left manifest](../data/atlas-ankle-left.json) uses pairId for the stable Detailed Atlas key. Joint records have no standalone joint surface.

The [shared rig](../js/motion-pose.js) uses +X anatomical left, +Y superior and +Z anterior. The left pivot changes X sign. The sagittal axes remain +X. The oblique hindfoot axis retains X and reverses Y and Z. Signed illustration endpoints keep the pilot convention. Lateral ligament weights and the illustrative EHL registration use side-local X. These are teaching poses with no measured subject-specific axes or loads.

### Task 18 - right knee profiles

The [catalogue](../data/functional-atlas.json) shares the existing right femur, tibia and fibula with the ankle. Region landmarks add localized knee details and sources to those three records. Only the original regional relations are eligible for copying into the left ankle. The fibular head anchors the LCL outside the joint surfaces. The optional tendon originBones field connects the patellar tendon to the patella.

The nine right-knee IDs use the existing functional profile route. The joint has a regional teaching rig. geometry.parts stores exact typed IDs in the [pair index](../data/atlas-pairs.json) where verified. The joint uses separate flexion, extension and passive summaries. Exercises, strain values and joint ROM are unassigned.

### Task 19 - Hip and pelvis

The [catalogue](../data/functional-atlas.json) reuses the femur and its existing ankle and knee relationships. The right-hip region adds a localized proximal landmark description for that bone. Eleven records share the lower-limb profile reader. Hip action text has separate rotation, abduction, adduction, active stability and passive fields. The right hip has isolated flexion, extension, abduction and adduction playback. No ROM or exercise mapping is assigned. Both verified muscle IDs for iliacus and psoas major resolve to one iliopsoas profile. The ischial attachment of semitendinosus links to the hip bone. Its reciprocal joint links include the knee.

Task 54A · `#groups/functional/left-hip` exposes 11 counterpart profiles with the same registered sources and pending independent review. The [pair index](../data/atlas-pairs.json) resolves ten native surfaces across nine profiles, including both iliopsoas components. The joint and whole iliofemoral ligament have no standalone binding. The left femur retains ankle ownership. Left knee linkage, regional playback and ROM remain unavailable. Ligaments describe passive support.

`python -B -X utf8 scripts/check_functional_schema.py` and `python -B -X utf8 scripts/check_atlas_pairs.py` passed (194 structures, 548 mesh pairs). Edge over HTTP passed directory entry, left hip bone and gluteus maximus selection, counterpart navigation and selection return in HR at 390 px and EN at 1440 px. The right hip canvas loaded in both.

### Task 20 - Spine and trunk

The [catalogue](../data/functional-atlas.json) uses the profile reader for spine-trunk (mixed side, null manifest). Cervical, thoracic and lumbar records group 24 existing bone IDs. Interbody and facet are repeated joint types. Their bone references and the longitudinal ligament attachmentBones arrays denote regional examples. They do not identify a single articulation spanning all regions or point attachments. Only exact IDs from the [pair register](../data/atlas-pairs.json) resolve to the 42 existing surfaces. Muscle examples and the facet profile use the right side. Midline records retain midline status.

Localized segment, regional, whole and stability fields separate adjacent-level behavior from the combined movement. The region compare list is reading navigation. It creates no attachment, movement role, activation estimate or pose. Missing level-specific evidence remains pending.

### Task 21 - Right shoulder girdle

The [catalogue](../data/functional-atlas.json) uses right-shoulder with a shared midline manubrium and a regional manifest for the GH joint. Scapula, clavicle and humerus connect through typed reciprocal links. Each joint has articularMotion and coordination. The scapula also has coordination text. The scapulothoracic interface has no joint ID. Only the glenohumeral joint has playback here. Individual ROM remains unset.

Eleven typed [existing surfaces](../data/atlas-pairs.json) serve nine records. The three deltoid parts share deltoidMuscle and retain the anatomy.json key shoulders. The ankle ligament ID deltoid remains distinct. The cuff array is a reading group with four HR/EN search aliases. It carries no recruitment, loading or exercise ranking.

### Task 22 - Right elbow and forearm

The right-elbow region adds three joints, two bones and six muscles. The shared humerus retains its shoulder ID. Regional roles link muscles to actions at both ends of the forearm. The crosses field records anatomical span. Ligament and tendon descriptions do not create selectable tissue records.

### Task 23 - Right wrist and hand

The right-hand region has six bones, four joints and two muscles. Bone links cover the selected contacts only. The radius, ulna and humerus retain their original IDs. Crosses records anatomical span. The index middle phalanx illustrates one superficial flexor attachment. Extensor expansions have no separate tendon IDs here.

### Task 24 - Head and neck

The mixed head-neck region contains five bones, three joint records, three muscles and one ligament. C1 and C2 share existing mesh IDs with the cervical overview, which keeps first selection. The alar ligament attaches to C2 and the occiput. Joint support links describe a different relationship from bone attachments.

### Task 25 - Hallux IP flexion

Only positive IP flexion uses the FHL drawing on each foot. The existing regional mesh supplies the path and seam. A smoothed direction field follows the tendon from calf to toe. The neutral plantar offset scaled by the sine of the illustrative angle drives glide. The distal contact follows the bone pivot. Returning to neutral restores source coordinates. No new movement or storage fields.

### Task 26 - FHL attachment and route

For FHL IP flexion only, the smallest anterior coordinate of the distal phalanx in the neutral pack sets the end of the bend transition. Beyond that plane the native tendon end rotates rigidly with the phalanx. Preserve the source gap. A replacement pack must pass the bilateral surface checks before reuse.

### Task 27 - Regional movement definitions

Each region declares motionSupported as a boolean. The ankle regions, right-knee, right-hip and right-shoulder opt in. In js/motion-pose.js, regionalMovement(db, move) returns supported false for disabled regions, missing or mismatched bindings and invalid illustration angles. A supported binding supplies a stable joint ID, anchor in pack metres, unit axis, bone membership and tissue policy. Catalogue angles stay signed. Controls provide phase steps, speeds, duration in ms and angle conversion for the slider, WebGL and software projection.

### Right knee - Task 28

The right-knee manifest reuses right-ankle bone IDs and existing patella, ACL, PCL and LCL IDs. Their profile ownership and pair IDs stay intact. The knee-flex and knee-extend records share the knee binding. Phase maps to 0–32° and back along the identical path. The endpoint is a drawing parameter. Clinical ROM stays unset.

### Right hip - Task 29

right-hip reuses the established right leg bone IDs and adds the existing hipBone, pubofemoral and ischiofemoral surfaces to the regional player. hip-flex and hip-extend use the hip rig with signed drawing stops of +30° and −8° from the source pose. Clinical ROM stays unset. Running `python -B scripts/build_hip.py` reproduces the [manifest](../data/atlas-hip.json) and compressed pack. The manifest stores fit coordinates in mm, binding indices local to each part and source identifiers. Runtime positions use metres.

### Task 30 - Right hip frontal plane

The joint ID stays `hip`. The two independent catalogue entries `hip-abduct` and `hip-adduct` choose `hip-frontal` with the same pivot as `hip`. Regional bindings use the rig key for lookup and the joint ID for ownership. In the native frame +X points to anatomical left, +Y superior and +Z anterior. The negative Z axis swings the right thigh laterally for a positive angle. Both poses read from neutral. No other axis is applied. Signed drawing stops are +18° and −5°. The viewer shows the magnitude alongside the selected direction. Measured ROM remains unset.

### Right shoulder - Task 31

right-shoulder loads [atlas-shoulder](../data/atlas-shoulder.json) only on the glenohumeral profile. gh-flex and gh-extend use the existing glenohumeral ID and one fixed axis. The native radius and ulna retain their elbow IDs and share the humerus transform. Clinical ROM, exercise links and muscle roles are unset. Build with `python -B scripts/build_shoulder.py` from the existing bone pack.

For right-elbow, partnerJoint makes the same two forearm clips accessible at the distal joint. The proximal joint owns the rig. The 60° hinge and 90° rotation reverse from their respective stops. Run python -B scripts/build_elbow.py to refit native sections and repack the three bones. probes are near-surface vertex checks against five insertion records, not measured footprints.

Only indexPIP enables right-hand playback. Run `python -B scripts/build_pip.py` after bone extraction. atlas-pip contains two original surfaces. axisMM stores two points on a schematic axis through the mean of two circular fits to the proximal head, oriented across the digit using the adjacent proximal phalanx. The adjacent digit is only a direction reference. The 35? display stop leaves ROM unknown.

The posterior-chain knowledge article orders regions geographically. links reference functional atlas IDs, labels mirror profile names, and captions pair with refs in order. The links do not encode tissue adjacency.

Anterior regions reuse the knowledge disclosures and functional profile IDs. Each exercise ID must include the stated group in primary muscles and anatomy. Source keys resolve to matching atlas citations. Ordered links within a region follow existing reciprocal structure links.

Movement Explorer uses optional explorer metadata on elbow-flex only. fixed and moving contain existing bone IDs. stages contains ordered normalized at positions 0, 0.5 and 1 with bilingual label and note. Each cue applies until the next stop. The existing regional controller owns the illustrative angle and duration. Flexor names resolve through regional roles.

functional-atlas.walking is an Explorer-only cycle, separate from joint movements and exercise IDs. stages.at is normalized display progress. support resolves to both, right or left. At the final frame the initial contact repeats. The 1800 ms cycle and offsets are illustration settings.

Walking stages map functional leg labels to a side. Double support uses leading/trailing and single support uses stance/swing. Role profiles reference right atlas IDs with reciprocal left counterparts. rightOnly links stay off the left side. Missing coverage remains pending.

functional-atlas.running has separate bilingual stages, support keys, sources and playback duration. explorer-run is a viewer preset only. The right reference leg starts in contact. Stops at 0, 16, 32, 50, 66 and 82 are drawing ticks out of 100. The end wraps to right contact. The pose and speed readout share runningStride in metres.

running.stages[].role selects early, late or flight independently of support. The stance row uses the support side and the swing row uses the opposite side. profiles and related resolve the left side through reciprocal structure IDs. rightOnly entries show a gap on the left. Simulation roles and qualitative anatomy have separate source keys.

sitToStand reuses the event list with localized labels, notes, support keys and profile IDs. Playback of explorer-rise clamps at the last pose. The 3.2 s duration and timeline stops are illustrative.

[Pain-to-atlas v1](../data/pain-atlas.json) is an optional sidecar. topicId resolves to pain.topics[].id. conditionSource is a key on that topic in pain.sources and supplies the condition-level functionMayChange. associationSource resolves to the same entry or a local supplemental reference for the tissue association and mechanism. A null mechanism is undocumented. structureIds are reciprocal right and left profile alternatives, not an assertion of bilateral involvement. Scope distinguishes midportion, calcaneal insertion and possible involvement. The first two share one tendon per side without segment geometry. Pending topics carry only a bilingual reason, never selectable IDs. Existing profile review status and citations remain authoritative. No diagnostic inference or recommendation is encoded.

Profile views consume only v1 relationships. Pending entries and indirect muscle owners never generate links. Source names retain their publication titles. The optional Pain Map return link remembers the originating profile in memory for that topic only. No changes to the saved schema or route syntax.

### Right elbow integrity gate

`scripts/check_functional_schema.py` also calls the right-elbow gate. The stable inventory is radius and ulna, elbow and both radioulnar joints, and six muscles. The gate checks reciprocal links, bone attachments, regional crossings, action terms, source identifiers, side and native parts. The seven action associations live in regional roles. Empty profile actions, unassigned clip roles and absent exercise links do not establish inactivity. The radius and ulna belong to the region. The humerus and scapula are shared shoulder records and excluded from its profile count.

Run `python -B scripts/check_elbow_integrity.py` for coverage and negative controls. The SHA-256 baseline covers these profiles, movement records, regional metadata and their source entries. A mismatch means unassessed change. Inspect both language versions and claim-specific citations before deliberately replacing the baseline with the reported digest. Never use a matching digest as independent sign-off. The existing schema validator additionally checks packed geometry and exercise references.
