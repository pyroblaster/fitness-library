# Detailed atlas credits

The geometry in atlas.bin.gz and the associated data/atlas.json directory are adaptations of [Z-Anatomy, the libre 3D atlas of anatomy](https://www.z-anatomy.com/), by Gauthier Kervyn and contributors, based on BodyParts3D by Kousaku Okubo and the Database Center for Life Science. BodyParts3D © The Database Center for Life Science, [CC BY-SA 2.1 Japan](https://creativecommons.org/licenses/by-sa/2.1/jp/).

Source archive [Z-Anatomy.zip](https://github.com/Z-Anatomy/Models-of-human-anatomy/tree/4a317a3b751835be3f4dcbc5550d3b7cd2cb8e97) from Z-Anatomy, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Fitness Library distributes these adapted atlas assets under [CC BY-SA 4.0](CC-BY-SA-4.0.txt). Retain credit and license information, indicate changes and share further adaptations under the same license. No endorsement is implied.

## Changes

For the exercise model in `movement.bin.gz`, the project reduced the atlas mesh within each tissue surface, added joint weights, posed the figure, added equipment and rendered 836 WebP exercise previews with color overlays. These adaptations are also distributed under CC BY-SA 4.0.

The respiratory cutaway in `breathing-anatomy.bin.gz` and `data/breathing-anatomy.json` also adapts the verified source's five lung lobes, trachea, bronchial curves, torso bones and selected muscle and tendon surfaces. It adds illustrative deformation and airflow markers, plus 25 position previews and a respiratory overview image in `assets/breathing/`. The respiratory and position animations, meshes and rendered previews are distributed under CC BY-SA 4.0. The visualization is not a physiological simulation.

Selected muscular and skeletal geometry from the source Blender file. Separated material groups, omitted unrelated tissues, triangulated surfaces, converted axes, recomputed normals, quantized coordinates, compressed geometry and indexed parts by name, side, region and tissue. The viewer applies its own colors, lighting and visibility rules.

The model is an educational illustration. Its tendon material can include sheet-like connective tissue. A selectable surface is not necessarily a distinct anatomical tendon. This is not a complete or clinically validated inventory.

## Right foot and ankle

The same archived Z-Anatomy core human anatomy credits and share-alike terms above apply to [the right foot asset](atlas-ankle.bin.gz) and its [part directory](../data/atlas-ankle.json). The archive's Startup.blend is identified by SHA-256 in the directory. Only regional human bones, ligament sheets and selected muscle and tendon surfaces are included. The [regional exporter](../scripts/build_functional_atlas.py) evaluates the bone and ligament surfaces, extracts existing muscle and tendon assignments, converts coordinates and quantizes, reindexes and compresses the geometry. The pose code deforms the surfaces and repositions the short distal extensor hallucis longus surface for illustration. Native distal insertion geometry is unavailable. The adaptations are distributed under [CC BY-SA 4.0](CC-BY-SA-4.0.txt).

## Full-body bone export

The [bone mesh](atlas-bones.bin.gz) and [manifest](../data/atlas-bones.json) use the same credited core model and CC BY-SA 4.0 terms above. The exporter selects individual bone objects from the pinned archive, evaluates and triangulates them, converts axes, quantizes positions and removes zero-area faces. Source object boundaries and original names are retained.

## Full-body ligament export

[Independent ligament surfaces](atlas-ligaments.bin.gz) and [inventory](../data/atlas-ligaments.json) are adaptations of the same credited core model above under [CC BY-SA 4.0](CC-BY-SA-4.0.txt). The exporter preserves named object boundaries, evaluates and triangulates surfaces, transforms axes and removes triangles of zero area on the atlas grid. No replacement surfaces were constructed.

## Tissue inventory

The [surface inventory](../data/atlas-tissue-inventory.json) adapts object names, mesh identifiers and material assignments from the same credited archive under [CC BY-SA 4.0](CC-BY-SA-4.0.txt). It adds comparisons and uncertainty flags. It contains no geometry.

## Left foot and ankle

The [left regional pack](atlas-ankle-left.bin.gz) and [manifest](../data/atlas-ankle-left.json) share the right regional asset's archived source, credits and CC BY-SA 4.0 terms above. The [packing script](../scripts/build_left_ankle_mesh.py) selects 54 left parts from the existing bone, ligament and muscle/tendon layers, reindexes their triangles and compresses the result. No reflected right surfaces are exported. The viewer registers the short EHL surface for illustration on both sides.

### Right knee - Task 28

The [knee pack](atlas-knee.bin.gz) reuses the credited right regional bone vertices, right patella and three right ligament surfaces under the same CC BY-SA 4.0 terms. [Repacking](../scripts/build_knee.py) selects parts and rebases triangle indices. [Native identifiers](../data/atlas-knee.json) and the original source hash are retained. The demonstration uses a simplified pose and interpolated ligament surfaces.

### Right hip - Task 29

The [hip pack](atlas-hip.bin.gz) and [manifest](../data/atlas-hip.json) inherit the same archived source, credits and CC BY-SA 4.0 terms. [Repacking](../scripts/build_hip.py) reuses the native right hip bone, pubofemoral and ischiofemoral ligaments, and existing right leg bones. Original coordinates and faces are retained with rebased indices. The fit, bindings and illustrative poses are project adaptations.

### Right shoulder - Task 31

The [shoulder pack](atlas-shoulder.bin.gz) and [manifest](../data/atlas-shoulder.json) reuse the credited bone atlas under the same CC BY-SA 4.0 terms. [Repacking](../scripts/build_shoulder.py) selects the right scapula, clavicle, humerus, radius, ulna and shared manubrium. It preserves the vertices and faces with rebased indices. The head fit and illustrative poses are project adaptations.

atlas-elbow.bin.gz reindexes the native right humerus, radius and ulna from atlas-bones without changing coordinates. Same Z-Anatomy / BodyParts3D credits and CC BY-SA 4.0 terms as above.

atlas-pip.bin.gz reindexes the native right index proximal and middle phalanges from atlas-bones, with coordinates preserved under the same Z-Anatomy / BodyParts3D credits and CC BY-SA 4.0 terms above.
