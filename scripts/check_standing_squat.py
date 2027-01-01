"""Standing barbell squat only. Reuse the offline Task 49 catalogue and skin sampler."""
from math import atan2, degrees

import numpy as np
from playwright.sync_api import sync_playwright

from check_biomechanics import ROOT, cases, chains, point
from motion_clearance import load_skin


def tilt(vector):
    return degrees(atan2(vector[2], -vector[1]))


def inspect(frames):
    skin = load_skin(ROOT / "assets/movement.bin.gz", 1)
    initial = None
    samples = []
    for step, frame in enumerate(frames):
        bones = np.asarray(frame["bones"]).reshape(16, 4, 4).transpose(0, 2, 1)
        if initial is None:
            initial = bones
        shaft, *plates = frame["props"]
        center = np.mean(shaft[:2], axis=0)
        assert np.allclose(np.subtract(shaft[1], shaft[0]), [1.4, 0, 0])
        assert frame["shaftGrip"] == shaft[2] == .015
        assert len(plates) == 2 and all(abs(p[0][1]-center[1]) < 1e-7 for p in plates)
        assert center[1] > max(p[2] for p in plates)
        body = skin(bones)
        assert np.min(body[:, 1]) >= -1e-5
        assert np.max(abs(body[:, 0])) < min(abs(p[0][0]) for p in plates)
        # Task 49 skips the arms. Require a near tangent here, not just no hits.
        gap = np.linalg.norm(body[:, 1:]-center[1:], axis=1).min()-shaft[2]
        assert 0 <= gap < .001, (step, "rack clearance", gap)
        assert -.03 < center[2] < .11, (step, "shaft outside illustrated stance")

        for side in (-1, 1):
            arm, leg = chains(side)
            hand, _, grip = arm[-1]
            assert np.linalg.norm(point(bones[hand], grip)-center-[side*.335, 0, 0]) < 1e-6
            foot = leg[-1][0]
            assert np.allclose(bones[foot], initial[foot], atol=1e-8, rtol=0)
            h, k, a = [point(bones[idx], pivot) for idx, _, pivot in leg[:3]]
            assert abs((k-a) @ bones[foot, :3, 0]) < 1e-6, (step, side, "knee tracking")
            thigh, shin = k-h, a-k
            assert np.linalg.norm(np.cross(thigh, shin)) > .01
            hip = tilt(thigh)-tilt(-bones[1, :3, 1])
            knee = tilt(thigh)-tilt(shin)
            ankle = -tilt(bones[foot, :3, :3].T @ shin)
            angles = [hip, knee, ankle, -tilt(-bones[0, :3, 1])]
            if side == -1:
                samples.append([*angles, center[1], center[2], gap])
            else:
                assert np.allclose(angles, samples[-1][:4], atol=1e-6)
    rows = np.array(samples)
    assert np.isfinite(rows).all() and np.allclose(rows, rows[::-1], atol=1e-7)
    descent = rows[:201]
    assert (np.diff(descent[:, :3], axis=0) > 0).all()
    assert (np.diff(descent[:, 4]) < 0).all()
    assert np.abs(np.diff(rows[:, :4], axis=0)).max() < 1
    print("phase%, hip, knee, ankle, trunk (deg), shaft Y/Z, non-arm gap (m)")
    for i in range(0, 401, 100):
        print(i//4, *rows[i].round(6))
    print("minimum and maximum", rows.min(0).round(6), rows.max(0).round(6))


if __name__ == "__main__":
    record, = (r for r in cases() if r["id"] == "squat-stand-b-b")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge")
        page = browser.new_page()
        page.add_script_tag(path=str(ROOT / "js/motion-pose.js"))
        poses = page.evaluate("""r=>Array.from({length:401},(_,i)=>{
            const pose=motionPose(r.id,i/400,r.variant);
            return {bones:Array.from(pose.bones),props:pose.props,shaftGrip:pose.shaftGrip};
        })""", record)
        browser.close()
    inspect(poses)
