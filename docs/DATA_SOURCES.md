# Data sources and licensing

## Verification register

The 3D asset review is recorded below. No external exercise dataset has been verified for import. The existing README and JSON describe local SVGs as original schematic illustrations. Independent rights review and educational content review remain open.

### Detailed atlas

The coding agent checked the [Z-Anatomy repository and license](https://github.com/Z-Anatomy/Models-of-human-anatomy) on 2026-12-21. The source archive at revision `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97` had SHA-256 `e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736`. Blender was used offline with embedded scripts disabled. The adapted model and index remain separate from exercise data and carry the [source credits and CC BY-SA 4.0 terms](../assets/Z-ANATOMY.md). Preserve these credits in the viewer and distribution. The license permits redistribution and modification with attribution, indication of changes and share-alike licensing. No Blender code or external runtime is required by the site.

The index uses source object names and material assignments. Ambiguous regions, anatomical completeness, translations and individual muscle functions have not received independent review. The group overview's approximate regions are separate from the detailed model.

### Exercise demonstrations

On 2026-12-21 the coding agent adapted the detailed atlas into a reduced joint-weighted mesh and 15 rendered previews under the [same attribution and share-alike terms](../assets/Z-ANATOMY.md). No third-party motion clips were imported. Exercise descriptions guided the movement cycles. The standing press arm label was corrected to triceps to match the record's elbow extension description.

The next 15 exercises use original bilingual descriptions, hand-authored motion cycles and another 15 previews rendered from the same licensed model. General movement references included the [ACE Exercise Library](https://www.acefitness.org/resources/everyone/exercise-library/), [CUH knee exercises](https://www.cuh.nhs.uk/patient-information/early-knee-exercises/) and [University Hospitals Sussex standing exercises](https://www.uhsussex.nhs.uk/resources/standing-exercises/). No external media or exercise text was imported. These references do not validate the animations.

Tendon overlays show selected material surfaces associated with the listed muscles. They can span more than one attachment. The references below support identification of structures. The movement paths, joint weights, timing and exercise-specific selections have not undergone biomechanical or independent clinical review.

### Écorché 3D model

On 2026-12-21 the coding agent checked the [upstream model and usage notes](https://github.com/Charleeh/ecorche), [attribution](../assets/ECORCHE-ATTRIBUTION.md) and [CC BY-SA 4.0 license](../assets/CC-BY-SA-4.0.txt). The bundled `assets/ecorche.glb` is the unmodified quantized model from main, SHA-256 `9744D3DFFCED835961104447D23A781AD469588289CE322D84D000E0D498326C`.

Écorché is based on BodyParts3D, © The Database Center for Life Science, CC BY 4.0, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0. Preserve the credits and license links in the viewer, README and distribution. Redistribution and adaptation are permitted with attribution. Identify changes and share adapted models under CC BY-SA 4.0. The viewer adds temporary colors and selection overlays. No upstream viewer code was imported.

The model represents one adult male. The calcaneal tendon has dedicated meshes. Quadriceps, distal biceps and distal triceps highlights are approximate surface regions of muscle meshes. All 2D tendon paths are schematic. Neither representation is clinically validated.

For the bilingual attachment summaries the coding agent consulted AAOS OrthoInfo on 2026-12-21 for [Achilles](https://orthoinfo.aaos.org/en/diseases--conditions/achilles-tendon-rupture-tear/), [quadriceps](https://orthoinfo.aaos.org/en/diseases--conditions/quadriceps-tendon-tear/), [distal biceps](https://orthoinfo.aaos.org/en/diseases--conditions/biceps-tendon-tear-at-the-elbow/) and [distal triceps](https://orthoinfo.aaos.org/en/diseases--conditions/triceps-tendon-tear-at-the-elbow/). No article text or artwork was imported. Independent review of translations and placements is pending.

## Overview illustrations

`assets/overview.png` and `assets/modules.png` were generated with OpenAI ImageGen for this project during Phase 1. They were decorative artwork only and are no longer referenced by the homepage. The editorial homepage reuses the neutral front and rear WebP renders from `assets/pain/`, derived from the bundled licensed Ecorche model. See [model attribution](../assets/ECORCHE-ATTRIBUTION.md) for source and adaptation details.

## Homepage fonts

Original Playfair Display, Inter and DM Mono TTF files are locally hosted in `assets/fonts/`. They were obtained from the official Google Fonts open-source repository directories [Playfair Display](https://github.com/google/fonts/tree/main/ofl/playfairdisplay), [Inter](https://github.com/google/fonts/tree/main/ofl/inter) and [DM Mono](https://github.com/google/fonts/tree/main/ofl/dmmono), with their accompanying SIL Open Font License 1.1 text files. The files are used unmodified and loaded locally across all routes of the shared design system.

## Anatomy Explorer

The front and back SVG paths in `js/anatomy.js` are original schematic drawings for this project. They are approximate and have not undergone independent anatomical review. Exercise associations reflect the existing sample classifications. They are not measurements of muscle activation.

On 2026-12-21 the coding agent consulted OpenStax Anatomy & Physiology via the University of Hawaiʻi for the original bilingual summaries of [abdominal muscles](https://pressbooks-dev.oer.hawaii.edu/anatomyandphysiology/chapter/axial-muscles-of-the-abdominal-wall-and-thorax/), [upper limb and shoulder muscles](https://pressbooks-dev.oer.hawaii.edu/anatomyandphysiology/chapter/muscles-of-the-pectoral-girdle-and-upper-limbs/) and [lower limb and pelvic muscles](https://pressbooks-dev.oer.hawaii.edu/anatomyandphysiology/chapter/appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs/). Each profile links to its chapter. No textbook artwork, tables or passages were imported. Clinical and translation review remain open.

## Candidates

Potential exercise and anatomy data sources identified during research:

### wger

https://wger.de/

https://github.com/wger-project/wger

Potential primary source for structured exercise information.

### RepDB

https://github.com/RepDB/exercise-dataset

Potential source for exercise data and illustrations.

### Open Exercise Illustrations

https://github.com/hitmanrepo/open-exercise-illustrations

Potential source for exercise illustrations.

### OpenExerciseBase

https://www.openexercisebase.at/documentation

Potential reference for exercise information and professionally reviewed content.

These are candidate sources, not automatically approved dependencies.

Before importing content:

- Verify that the source exists and is maintained.
- Verify the current license.
- Verify whether redistribution is permitted.
- Verify whether modification and translation are permitted.
- Check individual image and media licenses.
- Identify attribution requirements.
- Identify share-alike requirements.
- Check compatibility between different licenses.
- Document the verification process.

The application is non-commercial, but this does not remove copyright or attribution obligations.

Do not scrape or redistribute proprietary exercise photographs, videos or illustrations without permission.

Maintain source provenance for imported content.

## How to record a review

Add one entry per source version and separate entries for assets with different terms. Record the source URL, author, version, affected record or asset IDs, verification date, reviewer and evidence links. Include the license name and version, permitted uses, translation and modification rights, required credit text and placement, share-alike obligations and compatibility findings. Record the outcome and unresolved questions. Keep uncertain items out of imports.

Track factual review separately from permission to publish. Link claims to reliable references and record review status and date. Identify unreviewed content clearly. Never use generated illustrations to verify anatomy or present general exercises as personal rehabilitation plans.

The third batch adds ten original bilingual demonstrations with previews rendered from the same CC BY-SA 4.0 model.

The 500-record expansion adds 460 original bilingual exercise configurations defined in the family catalogue. General exercise categories, equipment and movement terminology were checked against the [ACE Exercise Library](https://www.acefitness.org/resources/everyone/exercise-library/) and the [Muscle & Strength exercise directory](https://www.muscleandstrength.com/exercises/all.html). The implementation uses original descriptions, illustrative parametric movements, and locally rendered WebP previews from the same Z-Anatomy adaptation. No external exercise database, photographs, video or instruction text was imported. All generated entries retain sample status. Their technique cues, regional muscle and tendon associations, and simplified motion geometry require independent review.

On 2026-12-22, the conditioning catalogue adds 336 original bilingual records with movement or held-position demonstrations. General references include NHS [flexibility exercises](https://www.nhs.uk/live-well/exercise/flexibility-exercises/), [balance exercises](https://www.nhs.uk/live-well/exercise/balance-exercises/), [post-exercise stretches](https://www.nhs.uk/live-well/exercise/how-to-stretch-after-exercising/), ACE [core training](https://www.acefitness.org/continuing-education/certified/august-2023/8401/building-the-body-s-foundation-how-to-safely-progress-core-training/) and [at-home workouts](https://www.acefitness.org/resources/everyone/blog/7855/a-guide-to-at-home-workouts-for-beginners/). The new anatomy profiles were cross-checked against OpenStax Anatomy & Physiology 2e, [upper limb and shoulder muscles](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs) and [lower limb and pelvic muscles](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs). The code uses original cues and illustrative geometry with local previews under the existing Z-Anatomy attribution and share-alike terms. No source artwork or instruction text was imported. Independent review remains pending. Stretch highlights identify target tissue, and the isometric demonstration duration does not prescribe a hold interval.

### Breathing and respiratory mechanics

On 2026-12-22, the respiratory cutaway was adapted from the same Z-Anatomy archive at revision `4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97`. The archive SHA-256 was checked again and matched `e029688545627bd0214b269e1063143abb580aad72b2c2445d6d8a9a0d9da736`. Blender scripts were disabled. The adaptation uses the actual five lung lobes, trachea, main and lobar bronchi, selected ribs, spine and pelvis, diaphragm, central tendon, intercostals, abdominal and pelvic-floor tissues and selected hip and neck muscles. Quantization, selected anatomical surfaces, modeled deformation, position previews and airflow markers are local adaptations distributed under the original CC BY-SA 4.0 terms. The respiratory mesh is educational and does not model clinical pressure, lung volumes, activation or airflow measurements.

The 25 drill records and learning guide contain original bilingual explanations, with source references stored per record and lesson in `data/breathing.json`. Physiological mechanisms were checked against [NHLBI How the Lungs Work](https://www.nhlbi.nih.gov/health/lungs), [OpenStax respiratory mechanics](https://openstax.org/books/anatomy-and-physiology-2e/pages/22-3-the-process-of-breathing) and [thoracic muscles](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-4-axial-muscles-of-the-abdominal-wall-and-thorax). General technique references include [Cleveland Clinic diaphragmatic breathing](https://my.clevelandclinic.org/health/treatments/9445-diaphragmatic-breathing), [pursed-lip breathing](https://my.clevelandclinic.org/health/treatments/9443-pursed-lip-breathing), [NHS breathing exercises](https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/), [pelvic-floor relaxation](https://www.plymouthhospitals.nhs.uk/display-pil/pil-pelvic-floor-relaxation-5338/), [breathing and exercise coordination](https://www.wchc.nhs.uk/services/pelvic-health/learn-to-breathe/), and [supported positions](https://www.cuh.nhs.uk/patient-information/breathing-pattern-disorders-and-physiotherapy/). The guide describes the limits of posture-related conclusions using [Hodges and Gandevia](https://pmc.ncbi.nlm.nih.gov/articles/PMC2269747/), [Talasz et al.](https://doi.org/10.1007/s00192-010-1240-z) and the [trial comparing breath ratios](https://pubmed.ncbi.nlm.nih.gov/36871835/). Independent clinical and translation review remains pending. No source illustrations or instruction text were imported.

### Pain-area map

On 2026-12-22, the coding agent researched 20 presentations across 16 body regions. The complete 41-entry source register is embedded in [data/pain.json](../data/pain.json). Its topic-level IDs associate original summaries and limitations with the relevant studies, guidelines and safety references. Examples include Cochrane reviews of [neck exercise](https://pubmed.ncbi.nlm.nih.gov/25629215/), [chronic low-back pain](https://pubmed.ncbi.nlm.nih.gov/34580864/), [hip osteoarthritis](https://www.cochrane.org/evidence/CD007912_exercise-effective-therapy-hip-osteoarthritis) and [knee osteoarthritis](https://www.cochrane.org/evidence/CD004376_exercise-effective-therapy-treat-knee-osteoarthritis), clinical guidance for [rotator cuff tendinopathy](https://pubmed.ncbi.nlm.nih.gov/40165544/), [lateral elbow tendinopathy](https://pubmed.ncbi.nlm.nih.gov/36453071/), [Achilles tendinopathy](https://pubmed.ncbi.nlm.nih.gov/39611662/) and [plantar heel pain](https://pubmed.ncbi.nlm.nih.gov/38037331/), and randomized trials for [gluteal tendinopathy](https://www.bmj.com/content/361/bmj.k1662), [adductor-related groin pain](https://pubmed.ncbi.nlm.nih.gov/9989713/) and [patellar tendon loading](https://pubmed.ncbi.nlm.nih.gov/33219115/). Evidence limitations are explicit for thoracic pain, shin splints, sciatica and calf strain. Pain-mechanism definitions were checked against [IASP terminology](https://www.iasp-pain.org/resources/terminology/). NHS and AAOS guidance informs the assessment reminders. No study text, tables, figures, external images or full exercise protocols were imported.

The front and rear WebP images in `assets/pain/` are neutral, orthographic rendered views of the existing Écorché GLB, using the project's renderer. Their approximate marker coordinates are original interface annotations. The rendered images are CC BY-SA 4.0; see [Écorché attribution](../assets/ECORCHE-ATTRIBUTION.md). Evidence selection, exercise associations, translations and marker placement require independent review.

### Machine exercise and flexibility expansion

On 2026-12-22, 47 machine variations and 34 additional flexibility and stretching variations were authored as original bilingual entries, with reference links embedded in the exercise records and their family TSV files. General machine technique references include the [ACE Exercise Library](https://www.acefitness.org/resources/everyone/exercise-library/), [ACE seated chest press](https://www.acefitness.org/resources/everyone/exercise-library/188/seated-chest-press/) and [Mayo Clinic strength training](https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/strength-training/art-20046031). Flexibility and stretching movement ideas were cross-checked against Dani Winks' [Flexopedia](https://www.daniwinksflexibility.com/flexopedia), NHS [flexibility exercises](https://www.nhs.uk/live-well/exercise/flexibility-exercises/) and Mayo Clinic [basic stretches](https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/stretching/art-20546848). Instruction wording, equipment geometry and pose definitions are original implementations. No third-party photos, illustrations, instructional text or video were imported. The anatomical previews remain subject to the existing CC BY-SA 4.0 attribution and share-alike terms. Independent technique, muscle and tendon association, and contact review remain pending.

### Pole Dance collection

The 19 pole-specific records use original bilingual cues and original kinematic poses. References include PolePedia's [beginner grips](https://polepedia.com/moves/baseball-grip/), [half-bracket grip](https://polepedia.com/moves/half-bracket-grip/), [push-pull method](https://polepedia.com/push-pull-method/), [chair spin](https://polepedia.com/moves/chair-spin/), [fireman spin](https://polepedia.com/moves/fireman-spin/), [basic climb](https://polepedia.com/moves/basic-pole-climb/), [pole sit](https://polepedia.com/moves/pole-sit/), [pole conditioning](https://polepedia.com/pole-dance-conditioning/) and [pole abs](https://polepedia.com/pole-abs/), and Skillwell's [dip turn and pole walk](https://goskillwell.com/pole/dip-turn/). Per-record links appear in the detail view. No third-party illustrations, instructional text or video were imported. Eighteen existing exercise records are additionally referenced as supporting conditioning and mobility, preserving their original data and assets. The transparent previews retain the existing Z-Anatomy licensing and attribution. Independent pole technique, tissue, and contact review remain pending.

### Pain map expansion, 2026-12-23

Nine original bilingual presentations were added using 12 additional sources, including the [UK FROST trial](https://pubmed.ncbi.nlm.nih.gov/33010843/), [insertional Achilles rehabilitation trial](https://pubmed.ncbi.nlm.nih.gov/40011018/), [iliotibial band syndrome review](https://pubmed.ncbi.nlm.nih.gov/39247485/), [cervicogenic headache review](https://pubmed.ncbi.nlm.nih.gov/35596553/) and [TMD guideline](https://pubmed.ncbi.nlm.nih.gov/38101929/). NHS clinical information guides the remaining assessment and conservative-care topics. The source register is embedded in data/pain.json; exercise examples illustrate approaches and await independent review.

### Bodybuilding and training guidance expansion

On 2026-12-23, 168 original bilingual bodybuilding exercise variations were added using the [ACE Exercise Library](https://www.acefitness.org/resources/everyone/exercise-library/) and [Muscle & Strength cable directory](https://www.muscleandstrength.com/exercises/cable) for movement terminology and reference. General resistance training examples are informed by the [2026 ACSM position stand](https://pubmed.ncbi.nlm.nih.gov/41843416/) and the [2023 Bayesian network meta-analysis](https://pubmed.ncbi.nlm.nih.gov/37414459/). The example set, repetition and rest ranges are illustrative practical applications for healthy adults and require individual adaptation. Original cues, motion geometry and transparent previews are local implementations. Independent technique, joint contact and anatomical review remain pending.

## Movement Science evidence catalogue

On 2026-12-23, bibliographic metadata was checked against Europe PMC and the linked PubMed records. Public abstract findings were summarized in original HR/EN wording. The curated catalogue contains thirty-four records with DOI, PMID, scope, limitations and dates. Independent scientific and translation review is pending. Scientific claims remain educational and illustrative anatomy is sourced separately.

- [ACSM position stand (2026)](https://pubmed.ncbi.nlm.nih.gov/41843416/), [Currier et al. (2023)](https://pubmed.ncbi.nlm.nih.gov/37414459/), [Schoenfeld et al. (2017)](https://pubmed.ncbi.nlm.nih.gov/27433992/) for resistance training and volume.
- [Kubo et al. (2019)](https://pubmed.ncbi.nlm.nih.gov/31230110/) and [Lauver et al. (2016)](https://pubmed.ncbi.nlm.nih.gov/25799093/) for squat depth and bench angle. Acute EMG findings do not establish growth or muscle force.
- [Konrad et al. (2024)](https://pubmed.ncbi.nlm.nih.gov/37301370/), [Pallarés et al. (2021)](https://pubmed.ncbi.nlm.nih.gov/34170576/), [Afonso et al. (2021)](https://pubmed.ncbi.nlm.nih.gov/33917036/) for range of motion and stretching.
- [Refalo et al. (2023)](https://pubmed.ncbi.nlm.nih.gov/36334240/), [Walsh et al. (2021)](https://pubmed.ncbi.nlm.nih.gov/33144349/) and [Gastin (2001)](https://pubmed.ncbi.nlm.nih.gov/11547894/) for effort, recovery and energy systems.
- Anatomical references: [upper limb](https://www.ncbi.nlm.nih.gov/books/NBK482410/), [pectoralis major](https://www.ncbi.nlm.nih.gov/books/NBK525991/), [femoral region](https://www.ncbi.nlm.nih.gov/books/NBK538501/) and [gluteus maximus](https://www.ncbi.nlm.nih.gov/books/NBK538193/). [OpenStax torque](https://openstax.org/books/university-physics-volume-1/pages/10-6-torque) supports the original schematic moment-arm illustration.

- [Lesinski et al. (2015)](https://pubmed.ncbi.nlm.nih.gov/25430598/) for balance, [Helms et al. (2016)](https://pubmed.ncbi.nlm.nih.gov/27531969/) for RIR-based effort ratings, [Zaccaro et al. (2018)](https://pubmed.ncbi.nlm.nih.gov/30245619/) for slow breathing, and [Hayden et al. (2021)](https://pubmed.ncbi.nlm.nih.gov/34580864/) for chronic nonspecific low back pain.

The other muscle profiles use NCBI Bookshelf references linked individually in `data/movement-science.json`, including deltoid, forearm, rectus sheath, iliopsoas, extrinsic back muscle, femur, Achilles tendon, foot muscle, and serratus anatomy. Group profiles identify representative structures where the atlas combines multiple muscles.

- [Kikuchi and Nakazato (2017)](https://pubmed.ncbi.nlm.nih.gov/29541130/) compares bench pressing at low load with adjusted push-up positions over eight weeks in 18 young men. The comparison summary avoids inconsistent numerical values and distinguishes the studied protocol from other variations.

## Supplied evidence expansion

The 18 supplied PMID/DOI pairs were matched to Europe PMC original publication metadata and abstracts on 2026-12-23. The existing 16 records were retained. No additional literature search or independent full-text editorial review was performed. Direct links refer to studied movements; variants and protocol mismatches use indirect links. Acute EMG and modeled joint mechanics are distinguished from longitudinal adaptations. All 18 additions and their bilingual limitations are in `data/research.json`.

- Volume and effort: [Remmert](https://pubmed.ncbi.nlm.nih.gov/43155272/), [Pelland](https://pubmed.ncbi.nlm.nih.gov/41343037/), [Robinson](https://pubmed.ncbi.nlm.nih.gov/38970765/).
- Equipment and limb configuration: [Haugen](https://pubmed.ncbi.nlm.nih.gov/37582807/), [Kassiano](https://pubmed.ncbi.nlm.nih.gov/39794667/).
- Pressing and pulling: [Calatayud](https://pubmed.ncbi.nlm.nih.gov/24983847/), [Chaves](https://pubmed.ncbi.nlm.nih.gov/32922646/), [Saeterbakken and Fimland](https://pubmed.ncbi.nlm.nih.gov/23096062/), [Andersen](https://pubmed.ncbi.nlm.nih.gov/24662157/), [Fenwick](https://pubmed.ncbi.nlm.nih.gov/19620925/).
- Lower body: [Swinton](https://pubmed.ncbi.nlm.nih.gov/21659894/), [Plotkin](https://pubmed.ncbi.nlm.nih.gov/37877099/), [Krause Neto](https://pubmed.ncbi.nlm.nih.gov/40276368/), [Kinoshita knee extension](https://pubmed.ncbi.nlm.nih.gov/41630124/), [Maeo hamstrings](https://pubmed.ncbi.nlm.nih.gov/33009197/), [Kinoshita calf raises](https://pubmed.ncbi.nlm.nih.gov/38156065/).
- Arms: [Maeo triceps](https://pubmed.ncbi.nlm.nih.gov/35819335/), [Attarieh](https://pubmed.ncbi.nlm.nih.gov/40082069/).

## Functional foot and ankle

The [regional source dictionary](../data/functional-atlas.json) connects each profile and movement to its citations. [Model provenance and derivative terms](../assets/Z-ANATOMY.md) apply to the exported meshes. FIPAT is a terminology reference. OpenStax and supplemental anatomy texts inform action and joint summaries. [FHL anatomy](https://www.ncbi.nlm.nih.gov/books/NBK539776/) informs the plantar path. [Colville et al.](https://pubmed.ncbi.nlm.nih.gov/2343988/) describe position-dependent ligament behavior in ten cadaver ankles. Extrapolation to individual injury risk is outside scope.

[Soucie et al.](https://pubmed.ncbi.nlm.nih.gov/21070485/) and the [CDC tables](https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html) supply 11 passive motions across five joints ([DOI](https://doi.org/10.1111/j.1365-2516.2010.02399.x)). Physical therapists measured both sides with universal goniometers in 674 healthy participants aged 2-69. Only age/sex group means are stored. Confidence intervals describe uncertainty in the means and cannot define individual limits. The illustrative rig has no calibrated force, strain, activation, length or moment-arm output. Profiles are educational summaries pending independent review.

### Ligament inventory

[Source and redistribution terms](../assets/Z-ANATOMY.md) and [per-object evidence](../data/atlas-ligaments.json) use the pinned Z-Anatomy Blender member. Candidate discovery checks object and collection names containing ligament and mesh material slots named Ligament. Inclusion requires a singular named surface with matching face assignment in Joints or the explicit muscular-system exceptions listed in the [exporter](../scripts/build_ligaments.py). Directory regions reflect source collections. Sides use source suffixes and reviewed midline names, checked against atlas X. The lateral temporomandibular pair conflicts with the atlas side convention. Two other source pairs have missing side suffixes. They remain excluded. Labels, patches, groups, partial bands, unrelated material matches and missing exact meshes provide no selectable geometry. This inventory documents model evidence only. Independent anatomical review is pending.

### Task 05 · source assignment audit

The [audit script](../scripts/audit_atlas_tissues.py) checks the [pinned model and attribution](../assets/Z-ANATOMY.md) against the Detailed Atlas directory and binary. It scans mesh candidates from the muscular system, Tendon material slots and explicit tendon or tendinous object names. Non-candidate system meshes and faceless markers without slots are counted separately. Mapping requires object identity, side and geometry. Name normalization removes parentheses for lookup only. Attachment patches, sheaths and unassigned material slots cannot supply standalone tendon geometry. This is a source comparison, not an assessment of anatomical completeness.

### Task 06 · classification evidence

The [six-pair review](../data/atlas-tissue-review.json) links the [iliotibial tract](https://pmc.ncbi.nlm.nih.gov/articles/PMC7311375/), [digastric intermediate tendon](https://www.ncbi.nlm.nih.gov/books/NBK544352/), [annulus of Zinn](https://pubmed.ncbi.nlm.nih.gov/35157253/), [epicranial aponeurosis](https://www.ncbi.nlm.nih.gov/books/NBK551565/), [superior oblique pulley](https://pmc.ncbi.nlm.nih.gov/articles/PMC2268111/) and [levator ani arch](https://pmc.ncbi.nlm.nih.gov/articles/PMC8467746/) to anatomical references. These references support the named classes. Blender face assignments and mesh boundaries remain separate model evidence. The pelvic review reports variation in female specimens.

### Task 08 · model laterality

The [pairing index](../data/atlas-pairs.json) combines the [tissue inventory](../data/atlas-tissue-inventory.json), [bone](../data/atlas-bones.json) and [ligament](../data/atlas-ligaments.json) object identifiers from the [pinned Z-Anatomy model](../assets/Z-ANATOMY.md). Matching requires opposite side, exact source stem, same tissue and region, and corresponding bounds in shipped coordinates. The 6 mm per-bound guard covers this revision’s largest difference (5.9 mm). It is a model check, not an anatomical threshold. Central objects must span X = 0. No geometry is created.

A source check with Blender scripts disabled confirmed that the unsuffixed Iliocostalis colli object and its right peer share the same mesh data with opposite transform determinants. Row 253 lies entirely at positive atlas X and corresponds vertex by vertex to 254 within one 0.1 mm grid step. Its original mid tag remains in atlasSide. The two parietal bones have different mesh data blocks, corroborated as a pair by the bilateral bone export registration, head region, sided source IDs and corresponding bounds.

No unilateral or unresolved **exported** objects remain. The ligament inventory excludes the unresolved head-of-rib and ulnopisiform pairs and the lateral temporomandibular pair with conflicting side evidence. They have no selectable IDs here. The pilot’s right-only joint profiles and grouped regional aliases are outside this directory.

### Task 11 · functional relationships

The [v2 records](../data/functional-atlas.json) retain the existing right-ankle summaries and citations. Bone-to-joint references invert the existing joint membership lists. Attachment checks establish that cited records reference existing bone IDs in both directions. Independent verification of the anatomical claims and insertion landmarks is pending. Movement roles remain illustrative and unreviewed. No new clinical source or left-side profile was introduced.

### Movement terminology

[OpenStax 9.5](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements) defines movement vocabulary, including forearm pronation and supination. [OpenStax 9.6](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints) distinguishes ankle motion from combined intertarsal motion. Hindfoot is a regional illustration. Individual role assignments retain their existing movement references and await independent review.

### Task 15 - right foot and ankle source audit

Source keys follow the [regional catalogue](../data/functional-atlas.json). OpenStax 11.6 (S3b) supports the fibular shaft origin and calf actions. FHL (S4) and hallux sesamoids (toe) distinguish tendon passage from insertion. Colville et al. (S5) describe ATFL and CFL strain in ten cadaver ankles. Band-specific deltoid observations (medial) cannot be read from the three grouped surfaces in the [regional manifest](../data/atlas-ankle.json). The tibionavicular band is absent. The native EHL insertion surface is missing.

### Right knee - Task 18

[OpenStax 9.6](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints) (S2b) supports the joint, bone relationships and ligament restraints. [OpenStax 11.6](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs) (S3b) supports quadriceps and hamstring actions and the extensor pathway. The patellar tendon profile uses the synonym patellar ligament for the portion below the patella. Source summaries await independent review. Atlas surfaces identify structures only. No component tendon or meniscopatellar ligament was substituted for a missing standalone mesh.

### Task 19 - Right hip and pelvis

[OpenStax 8.3](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-3-the-pelvic-girdle-and-pelvis) (OS83) covers pelvic composition and landmarks. [OpenStax 11.6](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs) (S3b) supports the muscle summaries. The gluteus minimus action in Figure 11.30 needs independent verification. Its role remains pending. [OpenStax 9.6](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints) (S2b) supports the acetabular labrum and shared capsular attachments and tension in extension. Exact band footprints are unverified. S1 identifies the original model and its mesh IDs.

### Spine and trunk - Task 20

[OpenStax 11.3](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-3-axial-muscles-of-the-head-neck-and-back) (OS113) covers back muscle groups and segmental support. The text identifies interspinales and intertransversarii as examples. The stabilizing contribution of a single multifidus slip remains unverified. [11.4](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-4-axial-muscles-of-the-abdominal-wall-and-thorax) (OS114) supports abdominal wall actions and compression.

[7.3](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-3-the-vertebral-column) (OS73) covers vertebral landmarks and longitudinal ligaments. [9.3](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-3-cartilaginous-joints) (OS93) describes interbody symphyses. [9.4](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-4-synovial-joints) (OS94) distinguishes regional constraints and plane joints. Existing 9.5 (S2a) and 9.6 (S2b) support combined movements and upper cervical rotation. S1 provides surface identity. Summaries await independent review.

### Right shoulder - Task 21

[OpenStax 9.6](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints) (S2b) covers the glenoid, humeral head, capsule and cuff support. [11.5](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs) (OS115) supports the deltoid and cuff summaries, muscle origins and scapular positioning. The cuff insertion is described at the humeral tubercle group level. Individual footprints need review.

[8.1](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-1-the-pectoral-girdle) (OS81) establishes clavicle connections and the lack of a scapula-to-rib articulation. [8.2](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-2-bones-of-the-upper-limb) (OS82) identifies the deltoid tuberosity. Existing 9.4 (OS94) and 9.5 (S2a) support synovial classes and movement directions. S1 provides model provenance. All summaries await independent review.

### Task 22 - Right elbow and forearm

Right elbow and forearm profiles use OpenStax [9.5](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements) for rotation, 11.5 for muscle roles, 8.2 for bones and 9.6 for collateral and annular support. Follow the section text and 9.5 for supination where figure wording conflicts. AAOS distalBiceps and distalTriceps links in the catalogue support the radial tuberosity and olecranon insertions.

### Task 23 - Right wrist and hand

Right hand profiles use OpenStax 8.2 and 9.4 for bones and joint types, [9.5](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements) for opposition and deviation, and [11.5](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs) for muscle actions. StatPearls records wrist23, handFlex and handExt in the atlas catalogue cover radial collateral support and tendon courses. Independent review pending.

### Task 24 - Head and neck

Head and neck profiles use OpenStax 7.2, 7.3, [9.5](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements), 9.6 and [11.3](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-3-axial-muscles-of-the-head-neck-and-back). The [dissection study](https://pubmed.ncbi.nlm.nih.gov/22968541/) supports dens and occipital attachments. [Biomechanical evidence](https://pubmed.ncbi.nlm.nih.gov/3357093/) supports rotational restraint. Exact footprints and individual segment angles remain unassigned.

### Task 25 - Hallux IP flexion

Existing regional sources [S4](https://www.ncbi.nlm.nih.gov/books/NBK539776/) and toe support the FHL action, route and plantar insertion. Z-Anatomy surfaces supply the shape. The interpolation, anchor masks and apparent shortening are schematic. No measured excursion, activation, force or strain data are available here.

### Task 26 - FHL attachment and route

[StatPearls S4](https://www.ncbi.nlm.nih.gov/books/NBK539776/) and [hallux sesamoids](https://pmc.ncbi.nlm.nih.gov/articles/PMC4017307/) describe the FHL route. The existing regional Z-Anatomy packs supply surface samples. The 2 mm vertex neighbourhood and coordinate slices in the regression check are pack-specific filters. Exact attachment boundaries, the membrane origin and clearance between surfaces remain unverified.

### Task 27 - Regional movement definitions

Regional bindings reuse the existing ankle packs and movement citations. Pivots, oblique axes, masks and tissue weights are inherited schematic choices. Agreement with prior frames checks software compatibility only. Individual axes, attachment footprints and clinical ranges remain unverified.

### Right knee - Task 28

[OpenStax 9.6](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints) (S2b) supports flexion, extension and the attachment bones. S3b supports the existing muscle descriptions. The [regional manifest](../data/atlas-knee.json) records the source parts. The schematic +X hinge at (−83, 455, −32) mm approximates the distal femoral condyles. It omits rolling and sliding. End patches use vertices within 3 mm of their named bone samples. This threshold, interpolation and 32° stop are display choices. Exact footprints, clinical angles and tissue loads are unverified.

### Right hip - Task 29

OS83 identifies the acetabulum. [OpenStax 9.6](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints) and [11.6](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs) support the joint relationships and movement directions. The [builder](../scripts/build_hip.py) fits a sphere to 116 medial superior femoral vertices and checks 168 socket vertices in the same frame. The centres differ by about 1.28 mm. This is model agreement only. The socket sample window uses the head fit. The transverse axis and stops are illustrative. A 3 mm proximity filter within the terminal fifth of each projected band identifies display patches. Exact footprints and tissue behaviour remain unverified.

### Right hip abduction and adduction - Task 30

[OpenStax 9.5](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-5-types-of-body-movements) (S2a) defines movement away from and toward the midline in the coronal plane. OS83 and S2b identify the articulating bones. S3b supports the hip actions. The [existing fit](../data/atlas-hip.json) supplies the common pivot. The front-to-back axis through that point is an idealized teaching axis. The stops are drawing choices. No subject-specific axis or clinical mobility is established.

### Right shoulder - Task 31

[OpenStax 8.1](https://openstax.org/books/anatomy-and-physiology-2e/pages/8-1-the-pectoral-girdle), 8.2, 9.5, [9.6](https://openstax.org/books/anatomy-and-physiology-2e/pages/9-6-anatomy-of-selected-synovial-joints) and 11.5 support the head, glenoid, shoulder girdle and movement descriptions. The [builder](../scripts/build_shoulder.py) fits a sphere to 142 native humeral cap samples (0.54 mm radial RMS residual) and checks the facing scapular surface. The fixed lateral axis and drawing stops of 24° forward and 10° backward are model choices. The socket sample check measures visual continuity only. Sliding, muscle and tendon motion, independent review and coordinated scapular movement remain outside this illustration.

Right elbow illustration uses S1, S2a/b, OS115 and existing attachment profiles. [Flexion axis variation](https://pubmed.ncbi.nlm.nih.gov/12793560/) and [forearm rotation](https://pubmed.ncbi.nlm.nih.gov/20696507/) inform the simplifications. Fixed model axes through fitted trochlea and capitulum or radial and ulnar heads omit translation. Stops are drawing choices.

Right index PIP uses existing OS82, OS94 and S2a references for phalanges, hinge classification and motion direction. S1 provides the mesh. The contact sample cutoff (2.2 mm), fixed pivot and stops are modelling decisions. Independent review is pending.
Native right flexor digitorum superficialis (244) and extensor digitorum (142) tendon samples on opposite sides of the PIP served as a direction check only.

Posterior chain. Wilke et al. [PMID 26281953](https://pubmed.ncbi.nlm.nih.gov/26281953/) covers dissection continuity. Krause et al. [PMID 27001027](https://pubmed.ncbi.nlm.nih.gov/27001027/) covers local tension experiments. The anatomical examples use heel, achilles, gastro, semitendinosus and erectorSpinae profile sources. No continuous force pathway or symptom prediction is inferred.

Anterior chain uses the existing OpenStax 11.4 and 11.6 sources and right functional profiles. [Kinoshita et al.](https://pubmed.ncbi.nlm.nih.gov/41630124/) concerns knee extension versus leg press muscle growth only. Exercise group tags do not establish isolation, force transmission or fascial causation.

Explorer reuses elbow-flex citations and right elbow flexion roles (OpenStax 11.5). The midpoint divides slider travel for teaching. Timing, muscle activation and force are undocumented.

Walking uses [gait cycle terminology](https://pmc.ncbi.nlm.nih.gov/articles/PMC8595292/) and [reciprocal arm swing](https://pmc.ncbi.nlm.nih.gov/articles/PMC2817299/). Existing whole-body rig credits apply. The model uses schematic heel and forefoot points, a moving ground reference and chosen angles. No measured contact surface, physiological timing, force or tissue activity.

[Liu et al. 2008, PMID 18822415](https://pubmed.ncbi.nlm.nih.gov/18822415/) simulated eight participants at four speeds. The vasti and contralateral soleus example illustrates concurrent loading and push-off. General contributors are not timed activation estimates. [Gluteus medius](https://www.ncbi.nlm.nih.gov/books/NBK557509/) supports the pelvic stability explanation. Foot contact and swing follow the existing walking guide. No forces are inferred from the rig.

[Novacheck 1998, The biomechanics of running](https://pubmed.ncbi.nlm.nih.gov/10200378/) informs contact, toe-off, stance, swing and flight terminology. The running example uses the existing exercise rig and an author-chosen trajectory, arm swing, trunk twist, contact schedule and playback speed. None are measured targets. Contact checks refer to virtual heel and toe anchors.

[Hamner et al. 2010, PMID 20691972](https://pubmed.ncbi.nlm.nih.gov/20691972/) supports qualitative simulated contributions to body acceleration during stance. The Explorer midpoint is illustrative. Existing runCycle and rig provide swing context. S3b and the Achilles profiles describe the anatomical connection only. No phase-specific tissue loads or measured activation are assigned.

[Schenkman et al. (1990)](https://pubmed.ncbi.nlm.nih.gov/2217543/) described four chair-rise phases in nine people. Ankle dorsiflexion marks the transfer boundary. S3b and existing gluteMax and rectusFemoris profiles support the anatomical actions. The seat, foot placement, arms and joint trajectories are drawing choices. No balance or muscle recruitment data.

Pain crosswalk: [midportion guideline](https://pubmed.ncbi.nlm.nih.gov/39611662/) names pain, stiffness and muscle power deficits. The [insertional trial](https://pubmed.ncbi.nlm.nih.gov/40011018/) evaluated pain and function under differing compression conditions. Compression is a study variable. [Lateral sprain guideline](https://doi.org/10.2519/jospt.2021.0302) uses pain key ankle. [Assessment of the Injured Ankle in the Athlete](https://pmc.ncbi.nlm.nih.gov/articles/PMC164372/) supports ATFL and CFL as possible inversion sprain structures. Residual instability alone cannot identify a ligament. Condition sources and atlas citations have separate namespaces.

Knee Pain Map update: knee (Cochrane), patella (Neal), patellar (Breda) and itbReview cover the existing four topics. urgentKnee supplies urgent and persistent symptom assessment guidance, including lateral knee pain. The atlas knee, patella and patellarT records plus [OpenStax 11.6](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs) provide anatomy context. Group outcomes cannot diagnose a reader or verify an individual library exercise.

### Task 47: Right elbow and forearm evidence audit

| Register keys | Evidence and permitted use |
| --- | --- |
| S1 | Source geometry, side and original part names only. A surface does not verify its function. |
| OS82, S2a, S2b | OpenStax 8.2, 9.5 and 9.6: forearm landmarks, free-hand rotation and joint relationships. Individual ligament descriptions remain pending specialist review. |
| OS115 | OpenStax 11.5: muscle attachments at bone level, elbow flexion and extension, pronation and supination. The lists are partial and do not rank recruitment. |
| distalBiceps, distalTriceps | AAOS patient guidance cited for distal attachment context only. Detailed footprints and unsourced clinical inferences remain unverified. |
| [elbowAxis](https://pubmed.ncbi.nlm.nih.gov/12793560/), [forearmAxis](https://pubmed.ncbi.nlm.nih.gov/20696507/) | In vivo motion measurements: flexion axis variation and forearm rotation. The fitted fixed model axes simplify the observed movement. |
| Local illustration | The 60-degree and 90-degree playback stops and Explorer teaching intervals are drawing choices. No participant-level angles, universal motion limits or muscle activity are assigned. |

No cadaveric, EMG or physiological simulation evidence is assigned to these regional action links. No direct EMG, tendon force, injury diagnosis or treatment inference is supported here. The check is offline. It cannot certify translation accuracy, source availability or clinical validity.
