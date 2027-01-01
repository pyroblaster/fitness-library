"""Three offline geometry checks for the illustrative motion rig. JSON to stdout."""
import argparse
import json
from copy import deepcopy
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright

from motion_clearance import cylinder_hits, load_skin

ROOT = Path(__file__).resolve().parents[1]
# Include both seam limits (before the phase modulo) and exact contact events.
PHASES = sorted({i / 100 for i in range(101)} | {1e-7, 1 - 1e-7})
POINT = 2 * np.sqrt(3) / 10000  # two endpoints, one position bin per axis each
ROT = 16 * np.finfo(np.float32).eps  # dot products/determinant of GPU float matrices
BAR = {
    ("hinge", "stand", "rdl", "B", "b"): .225,
    ("squat", "stand", "standard", "B", "b"): .335,
}


def cases():
    records = json.loads((ROOT / "data/exercises.json").read_text("utf8"))["exercises"]
    db = json.loads((ROOT / "data/functional-atlas.json").read_text("utf8"))
    for key in ("romanian-deadlift-stand-b-b", "squat-stand-b-b"):
        record, = [e for e in records if e["id"] == key]
        animation = record["media"]["animation"]
        v = animation["variant"]
        signature = tuple(v[k] for k in ("pattern", "position", "style", "load", "mode"))
        yield dict(id=animation["id"], family=v["pattern"], variant=v, grip=BAR[signature])
    # Explorer dispatches by player ID, without a catalogue variant.
    yield dict(id="explorer-walk", family="walking", variant=None, stages=db["walking"]["stages"])


def sample(page, case):
    # Load the unmodified classic script into about:blank. No application or network.
    return page.evaluate("""({id,variant,phases}) => phases.map(t => {
        const {bones,props}=motionPose(id,t,variant);
        return {bones:Array.from(bones),props};
    })""", dict(case, phases=PHASES))


def chains(side):
    # Each tuple names the parent frame followed by the child's rest pivot.
    arm = 3 if side == 1 else 9
    leg = arm + 3
    return [
        [(0, "shoulder", [side*.173, 1.38, -.029]), (arm, "elbow", [side*.216, 1.104, -.038]),
         (arm+1, "wrist", [side*.26, .858, .014]), (arm+2, "grip", [side*.26, .790, .044])],
        [(1, "hip", [side*.087, .85, -.016]), (leg, "knee", [side*.08, .434, -.032]),
         (leg+1, "ankle", [side*.074, .078, -.038]), (leg+2, "sole", [side*.074, .001, -.038])],
    ]


def point(matrix, rest):
    return matrix[:3, :3] @ rest + matrix[:3, 3]


def support(case, t, side, foot, neutral, check):
    if "stages" not in case:
        # Only the two allowlisted bilateral standing variants have fixed feet.
        for tip in (-.052, .16):
            landmark = [side*.074, .001, tip-.038]
            drift = np.linalg.norm(point(foot, landmark) - point(neutral, landmark))
            check("planted", drift, POINT, "m", "standing heel/toe vs phase zero")
        return
    stage = next(s for s in reversed(case["stages"]) if t >= s["at"])
    if stage["support"] not in ("both", "right" if side == -1 else "left"):
        return
    # walkingFoot: tracking camera, roll heel to toe, free swing after toe-off.
    u = (t + (.5 if side == 1 else 0)) % 1
    tip = -.052 if u < .44 else .16
    pivot = point(foot, [side*.074, .001, tip-.038])
    target = [side*.078, 0, .18 - .72*u + tip]
    check("stance", np.linalg.norm(pivot - target), POINT, "m", "walkingFoot stance pivot vs moving ground")


def validate(case, frames, skin=None):
    peaks = {}
    first = None
    props0 = None
    for t, frame in zip(PHASES, frames, strict=True):
        def check(name, value, limit, units, reason, advisory=False):
            if name in peaks and peaks[name]["observed"] >= round(float(value), 10):
                return
            severity = "ok"
            if limit is None or value > limit:
                severity = "warning" if advisory else "error"
            peaks[name] = dict(phase=t, invariant=name, observed=round(float(value), 10),
                               units=units, threshold=None if limit is None else float(limit), severity=severity, rationale=reason)

        bones = np.asarray(frame["bones"], dtype=float).reshape(16, 4, 4).transpose(0, 2, 1)
        props = frame["props"]
        finite_props = all(np.isfinite(np.asarray(v, float)).all() for prop in props for v in prop)
        if not np.isfinite(bones).all() or not finite_props:
            check("nonfinite", 1, 0, "flag", "all transforms and props must be finite")
            continue
        rotations = bones[:, :3, :3]
        error = max(np.abs(rotations.transpose(0, 2, 1) @ rotations - np.eye(3)).max(),
                    np.abs(np.linalg.det(rotations) - 1).max(),
                    np.abs(bones[:, 3] - [0, 0, 0, 1]).max())
        check("rigid", error, ROT, "ratio", "proper affine rotation, 16 float32 epsilons")
        if first is None:
            first = bones
            props0 = props
        if t in (1e-7, 1-1e-7, 1):
            check("loop", np.abs(bones - first).max(), POINT, "m",
                  "maximum component displacement of origins and unit basis vectors across wrap")

            # Tracking-view ticks wrap offscreen. Only the support box is persistent.
            fixed = 1 if "stages" in case else len(props0)
            if len(props[:fixed]) != fixed or ("grip" in case and len(props) != fixed):
                check("prop.count", 1, 0, "flag", "persistent prop missing at seam")
            else:
                drift = max((np.abs(np.subtract(a[:2], b[:2])).max()
                             for a,b in zip(props[:fixed], props0[:fixed])), default=0)
                check("prop.loop", drift, POINT, "m", "persistent endpoints or support across wrap")

        if "grip" in case:
            shafts = [p for p in props if p[2] == .015 and p[3] == 3 and np.linalg.norm(np.subtract(p[1], p[0])) > 1.3]
            check("shaft", abs(len(shafts)-1), 0, "count", "one continuous B shaft per clearance contract")
            if skin:
                points = skin(bones)
                hits = sum(cylinder_hits(points, p) for p in props if p[2] and p[3] == 3)
                check("clearance", hits, 0, "vertices", "check_motion_clearance sampled skin, arm contact excluded", True)
        check("trunk", np.linalg.norm(point(bones[0], [0,.85,-.016])-point(bones[1], [0,.85,-.016])),
              POINT, "m", "shared trunk/pelvis pivot")
        check("neck", np.linalg.norm(point(bones[0], [0,1.488,0])-point(bones[2], [0,1.488,0])),
              POINT, "m", "shared head pivot")
        for side in (-1, 1):
            arm, leg = chains(side)
            for chain in (arm, leg):
                for i, (parent, joint, rest) in enumerate(chain[:-1]):
                    child, segment, tip = chain[i+1]
                    start = point(bones[child], rest)
                    gap = np.linalg.norm(point(bones[parent], rest) - start)
                    check(joint, gap, POINT, "m", "shared rest pivot per adjacent frame, two vertex bins")
                    length = np.linalg.norm(point(bones[child], tip) - start)
                    check("length."+segment, abs(length-np.linalg.norm(np.subtract(tip, rest))),
                          POINT, "m", "rigid rest span, two vertex bins")
                    # An IK chain can drift even when each individual matrix is rigid.
                    if i+2 < len(chain):
                        distal = chain[i+2][0]
                        span = np.linalg.norm(point(bones[distal], tip) - start)
                        initial = np.linalg.norm(point(first[distal], tip) - point(first[child], rest))
                        check("span."+segment, abs(span-initial), 2*POINT, "m",
                              "pivot span vs phase zero, two endpoint pairs")
            # Rest-frame rotation change only. No anatomical angle convention assumed.
            for parent, joint, _ in (arm[1], leg[1]):
                child = parent + 1
                neutral = first[parent, :3, :3].T @ first[child, :3, :3]
                current = rotations[parent].T @ rotations[child]
                cosine = (np.trace(neutral.T @ current)-1)/2
                check("proxy."+joint, np.degrees(np.arccos(np.clip(cosine, -1, 1))), None,
                      "deg", "relative rig orientation from phase zero; no validated joint limit", True)
            hand, _, grip = arm[-1]
            foot = leg[-1][0]
            if "grip" in case and len(shafts) == 1:
                a, b = np.asarray(shafts[0][:2])
                axis = (b-a) / np.linalg.norm(b-a)
                target = (a+b)/2 + side*case["grip"]*axis
                check("grip", np.linalg.norm(point(bones[hand], grip)-target), POINT, "m",
                      "grasp offset and variantPose half-width in moving shaft frame")
            support(case, t, side, bones[foot], first[foot], check)
    return peaks


def baseline():
    path = Path(__file__).with_name("biomechanics_baseline.json")
    return json.loads(path.read_text(encoding="utf8"))["samples"]


def controls():
    # Synthetic identity rig, neutral grip points on a stationary shaft.
    frame = dict(bones=np.tile(np.eye(4).ravel(), 16).tolist(),
                 props=[[[-.7,.790,.044],[.7,.790,.044],.015,3]])
    case = dict(grip=.26)
    frames = [frame] * len(PHASES)

    def errors(samples):
        return {k for k,v in validate(case, samples).items() if v["severity"] == "error"}

    if errors(frames):
        raise AssertionError("identity control failed")
    tests = {}
    for target in ("elbow", "rigid", "grip", "planted", "loop", "nonfinite"):
        bad = deepcopy(frame)
        index = PHASES.index(.5)
        if target == "elbow":
            bad["bones"][4*16+12] += .01
        elif target == "rigid":
            bad["bones"][15*16] = -1  # orthogonal reflection, not a rotation
        elif target == "grip":
            for end in bad["props"][0][:2]:
                end[1] += .01
        elif target == "planted":
            # Translate the whole connected rig with the bar: only support should fail.
            for index_bone in range(16):
                bad["bones"][index_bone*16+14] += .01
            for end in bad["props"][0][:2]:
                end[2] += .01
        elif target == "loop":
            index = -2
            bad["bones"][15*16+12] += .01
        else:
            bad["bones"][0] = float("nan")
        altered = frames.copy()
        altered[index] = bad
        failures = errors(altered)
        if target not in failures:
            raise AssertionError("missed " + target)
        if target == "elbow" and "span.elbow" not in failures:
            raise AssertionError("missed segment drift")
        tests[target] = "rejected"
    return dict(identity="passed", **tests)


def run(channel):
    result = dict(controls=controls(), phases=PHASES, samples=[], unexpected=[])
    skin = load_skin(ROOT / "assets/movement.bin.gz")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=channel)
        page = browser.new_page()
        page.add_script_tag(path=str(ROOT / "js/motion-pose.js"))
        for case, reference in zip(cases(), baseline(), strict=True):
            for field in ("id", "family", "variant"):
                if case[field] != reference[field]:
                    raise ValueError(f"Pilot metadata changed: {field} for {case['id']}")
            peaks = validate(case, sample(page, case), skin)
            expected = {issue["invariant"]: issue for issue in reference["issues"]}
            for key, row in peaks.items():
                if row["severity"] != "error":
                    continue
                # Compare only the named peak, down to 1/10000 of a vertex bin.
                if key in expected and abs(row["observed"] - expected[key]["observed"]) <= 1e-8:
                    row["expected_issue"] = expected[key]["expected_issue"]
                else:
                    result["unexpected"].append([case["id"], key])
            for key in expected:
                if not peaks.get(key, {}).get("expected_issue"):
                    result["unexpected"].append([case["id"], "baseline changed: "+key])
            result["samples"].append(dict(id=case["id"], family=case["family"],
                                          variant=case["variant"], peaks=list(peaks.values())))
        browser.close()
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--channel", default="msedge")
    report = run(parser.parse_args().channel)
    print(json.dumps(report, allow_nan=False, sort_keys=True))
    raise SystemExit(1 if report["unexpected"] else 0)
