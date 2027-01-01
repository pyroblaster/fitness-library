"""Check equipment clearance and arm geometry in the browser's real poses.

Development dependencies: NumPy, Playwright and Edge/Chromium. The checks
sample visible geometry, so they complement inspection of the full animation.
"""
import argparse
import functools
import http.server
import threading
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright

from motion_clearance import cylinder_hits, load_skin


ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--channel", default="msedge")
parser.add_argument("--all-weights", action="store_true", help="Include every generated free-weight variant")
args = parser.parse_args()

posed_vertices = load_skin(ROOT / "assets/movement.bin.gz", stride=10 if args.all_weights else 3)


def box_hits(points, prop):
    center, size = map(np.asarray, prop[:2])
    rotation = np.asarray(prop[4] if len(prop) > 4 else np.eye(3))
    local = (points - center) @ rotation
    return np.count_nonzero(np.all(np.abs(local) < size * .5 - .004, axis=1))


def check_arm(matrices, side):
    arm = 3 if side == 1 else 9
    shoulder = (matrices[arm] @ [side * .173, 1.38, -.029, 1])[:3]
    elbow = (matrices[arm + 1] @ [side * .216, 1.104, -.038, 1])[:3]
    wrist = (matrices[arm + 2] @ [side * .26, .858, .014, 1])[:3]
    grip = (matrices[arm + 2] @ [side * .26, .790, .044, 1])[:3]
    assert abs(np.linalg.norm(elbow - shoulder) - .279) < .003
    assert abs(np.linalg.norm(wrist - elbow) - .255) < .003
    return shoulder, wrist, grip


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


server = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(QuietHandler, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, headless=True)
        page = browser.new_page(reduced_motion="reduce")
        page.route("https://**", lambda route: route.abort())
        page.goto(f"http://127.0.0.1:{server.server_port}/#library")
        page.wait_for_function("data.length>0")
        records = page.evaluate("""allWeights=>data.filter(e=>{
          const v=e.media.animation.variant;
          return v&&(v.load==='B'||['machine','pole'].includes(v.pattern)||v.position==='chestbench'||
            e.id==='decline-pushup-step-n-b'||e.id==='sumo-deadlift-stand-k-b'||
            (allWeights&&['D','K','P'].includes(v.load)));
        }).map(e=>({id:e.id,variant:e.media.animation.variant}))""", args.all_weights)
        sample_count = 0
        for record in records:
            exercise_id, variant = record["id"], record["variant"]
            pole = variant["pattern"] == "pole"
            phases = 24 if pole else 7 if args.all_weights else 13
            sample_count += phases
            poses = page.evaluate("""([e,count,full])=>Array.from({length:count},(_,i)=>
              motionPose(e.id,full?i/count:i/((count-1)*2),e.variant))""", [record, phases, pole])
            for step, pose in enumerate(poses):
                matrices = np.asarray(pose["bones"]).reshape(16, 4, 4).transpose(0, 2, 1)
                assert np.isfinite(matrices).all(), exercise_id
                points = posed_vertices(matrices)
                for prop in pose["props"]:
                    if prop[2] and prop[3] == 3:
                        assert not cylinder_hits(points, prop), (exercise_id, step, "weight")
                    elif not prop[2] and (variant["position"] == "chestbench" or variant["pattern"] == "machine"):
                        assert not box_hits(points, prop), (exercise_id, step, "support")
                if variant["load"] == "B":
                    bar = next(prop for prop in pose["props"] if prop[2] == .015
                               and np.linalg.norm(np.asarray(prop[1]) - prop[0]) > 1.3)
                    for side in (-1, 1):
                        _, _, grip = check_arm(matrices, side)
                        assert np.linalg.norm(grip[1:] - np.asarray(bar[0])[1:]) < .001, (exercise_id, step, "grip")
                if pole:
                    for side in (-1, 1):
                        _, _, grip = check_arm(matrices, side)
                        if side == 1 or variant["style"] not in ("walk", "dip"):
                            assert np.linalg.norm(grip[[0,2]]) < .001, (exercise_id, step, "pole grip")
                if exercise_id == "decline-pushup-step-n-b":
                    for side in (-1, 1):
                        shoulder, wrist, _ = check_arm(matrices, side)
                        assert abs(wrist[1] - .04) < .001 and shoulder[1] > wrist[1] + .15, (exercise_id, step, "support")
        browser.close()
        print(f"Checked {len(records)} animations across {sample_count} phase samples")
finally:
    server.shutdown()
