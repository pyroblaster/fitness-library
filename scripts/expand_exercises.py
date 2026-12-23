"""Rebuild the curated exercise variants while preserving the original records.

Run from the repository root with Python 3. Render the new previews afterwards.
The catalogue specifies permitted equipment and movement configurations explicitly.
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data/exercises.json"
atlas = json.loads((ROOT / "data/anatomy.json").read_text(encoding="utf-8"))["muscles"]
payload = json.loads(DATA.read_text(encoding="utf-8"))
original = [e for e in payload["exercises"] if "variant" not in e["media"]["animation"]]
for exercise in original:
    exercise.pop("sports", None)  # Rebuild memberships from the curated table.

# (Croatian equipment label, English equipment label, setup cue HR, setup cue EN)
equipment = {
    "D": ("Bučice ili lagani teret", "Dumbbells or light load", "Uzmi bučicu ili bučice odgovarajuće težine.", "Choose dumbbells of a manageable weight."),
    "K": ("Girje", "Kettlebells", "Uzmi girju ili girje odgovarajuće težine.", "Choose kettlebells of a manageable weight."),
    "B": ("Šipka s utezima", "Barbell", "Pripremi šipku s odgovarajućim opterećenjem.", "Prepare a barbell with a manageable load."),
    "R": ("Elastična traka", "Resistance band", "Sigurno učvrsti traku u prikazanom smjeru otpora.", "Secure the band in the illustrated direction of resistance."),
    "C": ("Sajla i kolotur", "Cable machine", "Namjesti kolotur u prikazani položaj i odaberi opterećenje.", "Set the pulley at the illustrated position and choose the load."),
    "N": ("Bez opreme", "Bodyweight", "Zauzmi prikazani početni položaj.", "Set up in the illustrated starting position."),
    "A": ("Utezi za gležnjeve", "Ankle weights", "Učvrsti lagane utege oko gležnjeva.", "Secure light ankle weights around your ankles."),
    "P": ("Ploča s utezima", "Weight plate", "Drži ploču sigurnim hvatom.", "Hold the weight plate with a secure grip."),
    "T": ("Vratilo", "Pull-up bar", "Uhvatiti vratilo objema rukama.", "Grasp the pull-up bar with both hands."),
    "J": ("Uže za preskakanje", "Jump rope", "Pripremi uže odgovarajuće duljine i slobodan prostor.", "Choose a rope of suitable length and clear space."),
    "L": ("Plesna šipka", "Dance pole", "Provjeri stabilnost šipke prema uputama proizvođača. Za pokrete bez oslonca stopala koristi strunjaču i nadzor trenera.", "Check pole stability according to the manufacturer’s instructions. For off-floor skills use a crash mat and instructor supervision."),
    "M": ("Sprava s opterećenjem", "Weight machine", "Prilagodi sjedalo, hvatišta i opterećenje svojoj građi i ugodnom rasponu.", "Adjust the seat, contact pads and resistance for your body and comfortable range."),
}
positions = {
    "stand": ("u stajanju", "standing", "", ""),
    "seat": ("sjedeći", "seated", "Stabilna stolica", "Stable chair"),
    "hinge": ("u pretklonu", "bent-over", "", ""),
    "supine": ("na leđima", "supine", "", ""),
    "bench": ("na ravnoj klupi", "flat bench", "Klupa", "Bench"),
    "incline": ("na kosoj klupi", "incline bench", "Kosa klupa", "Incline bench"),
    "decline": ("na negativno kosoj klupi", "decline bench", "Negativno kosa klupa", "Decline bench"),
    "hang": ("u visu", "hanging", "", ""),
    "prone": ("ležeći potrbuške", "prone", "", ""),
    "chestbench": ("s osloncem prsa", "chest-supported", "Klupa", "Bench"),
    "quad": ("četveronožno", "quadruped", "", ""),
    "side": ("na boku", "side-lying", "", ""),
    "kneel": ("klečeći", "kneeling", "", ""),
    "plank": ("u izdržaju", "plank", "", ""),
    "wall": ("uz zid", "wall", "Zid", "Wall"),
    "step": ("na povišenju", "on a step", "Stabilno povišenje", "Stable step"),
    "floorseat": ("sjedeći na podu", "floor-seated", "", ""),
    "halfkneel": ("u polukleku", "half-kneeling", "", ""),
}
mode_names = {
    "b": ("", ""),
    "s": ("jednostrano", "single-side"),
    "a": ("naizmjenično", "alternating"),
}
load_names = {
    "D": ("bučice", "dumbbell"), "K": ("girje", "kettlebell"),
    "B": ("šipka", "barbell"), "R": ("traka", "band"), "C": ("sajla", "cable"),
    "N": ("vlastita težina", "bodyweight"), "A": ("utezi za gležnjeve", "ankle weight"),
    "P": ("ploča", "plate"), "T": ("vratilo", "pull-up bar"), "J": ("uže", "jump-rope"),
    "M": ("sprava", "machine"),
    "L": ("plesna šipka", "pole"),
}
existing = {
    ("curl", "stand", "supinated", "D", "b"),
    ("curl", "stand", "neutral", "D", "b"),
    ("raise", "stand", "front", "D", "b"),
    ("raise", "stand", "lateral", "D", "b"),
    ("press", "stand", "standard", "D", "b"),
    ("press", "stand", "standard", "D", "s"),
    ("kickback", "hinge", "neutral", "D", "b"),
    ("chestpress", "supine", "standard", "D", "b"),
    ("extension", "supine", "lying", "D", "b"),
    ("row", "hinge", "close", "D", "b"),
    ("row", "stand", "close", "R", "b"),
    ("pulldown", "stand", "wide", "R", "b"),
    ("squat", "stand", "standard", "D", "b"),
    ("squat", "stand", "standard", "N", "b"),
    ("hinge", "stand", "rdl", "D", "b"),
    ("hinge", "stand", "rdl", "N", "b"),
    ("calf", "stand", "standard", "N", "b"),
    ("calf", "stand", "standard", "D", "b"),
    ("calf", "seat", "standard", "N", "b"),
    ("lunge", "stand", "reverse", "N", "s"),
    ("lunge", "stand", "split", "N", "s"),
    ("legcurl", "stand", "standard", "N", "s"),
    ("legextension", "seat", "standard", "N", "s"),
    ("hip", "stand", "extension", "N", "s"),
    ("bridge", "supine", "standard", "N", "b"),
    ("bridge", "supine", "standard", "N", "s"),
    ("pushup", "plank", "standard", "N", "b"),
    ("pushup", "plank", "close", "N", "b"),
    ("wrist", "seat", "flexion", "N", "b"),
}

def localized(hr, en):
    return {"hr": hr, "en": en}

def bilingual_list(hr, en):
    return localized(hr, en)

def catalogue():
    families = []
    for filename in ("exercise_families.tsv", "conditioning_families.tsv", "machine_families.tsv", "flexibility_families.tsv", "pole_families.tsv", "bodybuilding_families.tsv"):
        with (ROOT / "scripts" / filename).open(encoding="utf-8", newline="") as file:
            families.extend(csv.DictReader(file, delimiter="\t"))
    return families

def make_record(f, load, mode):
    pattern, position, style = (f[k] for k in ("pattern", "position", "style"))
    key = (pattern, position, style, load, mode)
    timing = f.get("timing", "")
    if key in existing and not timing:
        return None
    eid = "-".join((f["id"], load.lower(), mode))
    hr_load, en_load = load_names[load]
    hr_mode, en_mode = mode_names[mode]
    hr_pos, en_pos, support_hr, support_en = positions[position]
    hr_title = f["name_hr"]
    if not hr_title.endswith(hr_pos):
        hr_title += " " + hr_pos
    hr_title = hr_title.replace("u kleku klečeći", "klečeći")
    if load == "R":
        hr_title = hr_title.replace("sa sajlom", "s trakom").replace("sajlom", "trakom")
    en_title = f["name_en"]
    if position == "decline" and en_title.startswith("decline "):
        en_title = en_title.removeprefix("decline ")
    name = localized(
        f'{hr_title} – {hr_load}' + (f", {hr_mode}" if hr_mode else ""),
        f'{en_pos.capitalize()} {en_load} {en_title}' + (f" ({en_mode})" if en_mode else ""),
    )
    if pattern == "machine":
        title = f["name_en"]
        english = title[0].upper() + title[1:] if title.startswith("Smith") else "Machine " + title
        name = localized(
            f'{f["name_hr"]} – sprava' + (f", {hr_mode}" if hr_mode else ""),
            english + (f" ({en_mode})" if en_mode else ""),
        )
    elif pattern in ("flexibility", "pole"):
        hr_title, en_title = f["name_hr"], f["name_en"]
        if pattern == "flexibility" and style == "sideBend":
            hr_title += " " + hr_pos
            en_title = en_pos + " " + en_title
        name = localized(
            hr_title + (f", {hr_mode}" if hr_mode else ""),
            en_title[0].upper() + en_title[1:] + (f" ({en_mode})" if en_mode else ""),
        )
        if style == "latBench":
            support_hr, support_en = "Stabilna klupa", "Stable bench"
    eq_hr, eq_en, cue_hr, cue_en = equipment[load]
    if pattern == "dip":
        support_hr, support_en = "Paralelne ruče", "Parallel bars"
    if pattern == "curl" and style in ("preacher", "preacherNeutral"):
        support_hr, support_en = "Scott klupa", "Preacher bench"
    if style == "bulgarian":
        support_hr, support_en = "Stabilna klupa", "Stable bench"
    if style == "frontElevated":
        support_hr, support_en = "Stabilno povišenje", "Stable step"
    if style == "heelsUp":
        support_hr, support_en = "Podložak za pete", "Heel support"
    if style == "box" and pattern == "squat":
        support_hr, support_en = "Stabilna klupa", "Stable bench"
    if load == "M":
        eq_hr = f"{eq_hr} + {f['machine_hr']}"
        eq_en = f"{eq_en} + {f['machine_en']}"
    elif support_hr:
        eq_hr = support_hr if load == "N" else f"{eq_hr} + {support_hr}"
        eq_en = support_en if load == "N" else f"{eq_en} + {support_en}"
    if timing == "hold":
        finish_hr = "Zadrži položaj uz ravnomjerno disanje pa se kontrolirano vrati."
        finish_en = "Hold the position while breathing steadily, then return under control."
        if mode == "s":
            finish_hr += " Ponovi drugom stranom."
            finish_en += " Repeat on the other side."
    elif mode == "s":
        finish_hr = "Izvedi seriju drugom stranom."
        finish_en = "Repeat the set on the other side."
    elif mode == "a":
        finish_hr = "Izmjenjuj strane kroz ponavljanja."
        finish_en = "Alternate sides across repetitions."
    else:
        finish_hr = "Kontrolirano se vrati u početni položaj."
        finish_en = "Return under control to the starting position."
    primary = f["primary"].split()
    secondary = f["secondary"].split()
    categories = f["category"].split()
    stabilizing = "stability" in categories or "isometric" in categories
    mobility = any(category in categories for category in ("mobility", "flexibility", "stretching"))
    if mode in ("s", "a") and position in ("stand", "plank") and "core" not in primary + secondary:
        secondary.append("core")
    ids = primary + secondary
    names = {m: {lang: atlas[m][lang] for lang in ("hr", "en", "latin")} for m in ids}
    hr_role = ", ".join(atlas[m]["hr"] for m in primary)
    en_role = ", ".join(atlas[m]["en"] for m in primary)
    hr_secondary = ", ".join(atlas[m]["hr"] for m in secondary)
    en_secondary = ", ".join(atlas[m]["en"] for m in secondary)
    activation = localized(
        f"Glavne ciljane skupine: {hr_role}." + (f" Pomoć i stabilizacija: {hr_secondary}." if secondary else ""),
        f"Main target groups: {en_role}." + (f" Assistance and stabilization: {en_secondary}." if secondary else ""),
    )
    if "stretching" in categories:
        activation = localized(
            f"Cilj istezanja: {hr_role}. Istaknute strukture prikazuju područje istezanja.",
            f"Stretch target: {en_role}. Highlighted structures identify the region being stretched.",
        )
    summary = localized(f["move_hr"], f["move_en"])
    if categories == ["strength"]:
        categories.append("hypertrophy")
    difficulty = f["level"]
    if load == "B" and difficulty == "beginner":
        difficulty = "intermediate"
    variant = {"pattern": pattern, "position": position, "style": style,
               "load": load, "mode": mode}
    if timing:
        variant["timing"] = timing
    if f.get("range"):
        variant["range"] = float(f["range"])
    duration = float(f["duration"]) if f.get("duration") else 6 if mode == "a" else 4
    result = {
        "id": eid, "status": "sample", "name": name, "summary": summary,
        "muscles": {"primary": primary, "secondary": secondary, "names": names},
        "equipment": localized(eq_hr, eq_en), "difficulty": difficulty,
        "categories": categories, "type": f["type"],
        "instructions": bilingual_list(
            [cue_hr, f["start_hr"], f["move_hr"], finish_hr],
            [cue_en, f["start_en"], f["move_en"], finish_en],
        ),
        "commonMistakes": bilingual_list(
            [f["mistake_hr"], "Gubitak kontrole pri povratku."],
            [f["mistake_en"], "Losing control on the return."],
        ),
        "breathing": localized(
            "Diši ravnomjerno bez zadržavanja daha." if mobility or stabilizing or timing=="rhythm" else "Izdah pri naporu, udah pri kontroliranom povratku.",
            "Breathe steadily without holding your breath." if mobility or stabilizing or timing=="rhythm" else "Exhale during the effort and inhale on the controlled return.",
        ),
        "media": {
            "image": f"assets/exercises/{eid}.webp",
            "animation": {
                "id": eid, "angle": int(f["angle"]), "duration": duration,
                "tendons": f["tendons"].split(),
                "variant": variant,
            },
            "license": "Z-Anatomy adaptation, CC BY-SA 4.0. See assets/Z-ANATOMY.md.",
        },
        "anatomy": {"muscleIds": ids, "views": ["front", "back"]},
        "description": localized(f'{f["start_hr"]} {f["move_hr"]}', f'{f["start_en"]} {f["move_en"]}'),
        "muscleActivation": activation,
    }
    if f.get("sport") and f.get("sport_group"):
        result["sports"] = [{"sport": f["sport"], "group": f["sport_group"], "specific": True}]
    if f.get("source_url"):
        result["sources"] = [{"label": f["source_title"], "url": f["source_url"]}]
    return result

generated = []
for family in catalogue():
    for spec in family["variants"].split():
        load, modes = spec.split(":")
        for mode in modes:
            record = make_record(family, load, mode)
            if record:
                generated.append(record)

records = original + generated
# Memberships reference existing exercise IDs, so conditioning recommendations
# reuse the original record and animation in both the library and planner.
by_id = {exercise["id"]: exercise for exercise in records}
with (ROOT / "scripts" / "sport_memberships.tsv").open(encoding="utf-8", newline="") as file:
    for membership in csv.DictReader(file, delimiter="\t"):
        exercise = by_id[membership["id"]]
        entry = {"sport": membership["sport"], "group": membership["group"]}
        memberships = exercise.setdefault("sports", [])
        if entry not in memberships:
            memberships.append(entry)

stretch_styles = {"calfStretch", "soleusStretch", "hipFlexorStretch", "hipFlexorReach",
    "hamstringStretch", "quadStretch", "figureFour", "butterfly", "kneeChest", "childPose",
    "crossBody", "wristStretchExt", "wristStretchFlex", "adductorRock", "hamstringFloss",
    "legSwingFront", "legSwingSide", "chestOpen"}
active_range_styles = {"thoracic", "catcow", "openBook", "trunkRoll", "rockback", "hipcircle",
    "hipRotation", "ankle", "ankleCircle", "armcircle", "shoulderroll", "wallSlide",
    "overheadReach", "wristCircle"}
canonical_muscle_names = {
    "Musculus triceps brachii": ("Troglavi nadlaktični mišić", "Triceps brachii"),
    "Musculus quadriceps femoris": ("Četveroglavi bedreni mišić", "Quadriceps femoris"),
    "Musculus latissimus dorsi": ("Široki leđni mišić", "Latissimus dorsi"),
    "Musculus biceps brachii": ("Dvoglavi nadlaktični mišić", "Biceps brachii"),
}
for exercise in records:
    if exercise["id"] == "split-squat":
        exercise["name"] = localized("Iskoračni čučanj", "Split squat")
    for muscle in exercise["muscles"]["names"].values():
        canonical = canonical_muscle_names.get(muscle["latin"])
        if canonical:
            muscle["hr"], muscle["en"] = canonical
    variant = exercise["media"]["animation"].get("variant", {})
    categories = exercise["categories"]
    if variant.get("pattern") == "mobility" and variant.get("style") in stretch_styles | active_range_styles:
        for category in ("flexibility", "stretching") if variant["style"] in stretch_styles else ("flexibility",):
            if category not in categories:
                categories.append(category)
    if "stretching" in categories:
        hr_role = ", ".join(exercise["muscles"]["names"][m]["hr"] for m in exercise["muscles"]["primary"])
        en_role = ", ".join(exercise["muscles"]["names"][m]["en"] for m in exercise["muscles"]["primary"])
        exercise["muscleActivation"] = localized(
            f"Cilj istezanja: {hr_role}. Istaknute strukture prikazuju područje istezanja.",
            f"Stretch target: {en_role}. Highlighted structures identify the region being stretched.",
        )
    if exercise["id"] in {"ankle-rock", "heel-slide"} and "flexibility" not in categories:
        categories.append("flexibility")
configs = [tuple(e["media"]["animation"]["variant"].values()) for e in generated]
assert len(set(configs)) == len(configs), "Duplicate motion configuration"
assert len({e["id"] for e in records}) == len(records), "Duplicate exercise ID"
assert len({e["name"]["en"].casefold() for e in records}) == len(records), "Duplicate English name"
assert len({e["name"]["hr"].casefold() for e in records}) == len(records), "Duplicate Croatian name"
from collections import Counter
print(f"{len(original)} original + {len(generated)} variants = {len(records)} exercises")
print(Counter(e["media"]["animation"].get("variant", {}).get("pattern", "original") for e in records))
if __name__ == "__main__":
    payload["exercises"] = records
    DATA.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
