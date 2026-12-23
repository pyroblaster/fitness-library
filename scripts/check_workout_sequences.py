"""Exercise reusable sequence definitions and independent instances under a GitHub Pages-style repository path.

Development only. Requires Playwright and Edge.
"""
import argparse
import base64
import functools
import http.server
import json
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--channel", default="msedge")
parser.add_argument("--screenshots", type=Path)
args = parser.parse_args()


class RepoHandler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if path.startswith("/fitness-library/"):
            path = path[len("/fitness-library"):]
        return super().translate_path(path)

    def log_message(self, *_):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass


def code_for(value):
    return "FL"+str(value["v"])+"." + base64.urlsafe_b64encode(
        json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    ).decode("ascii").rstrip("=")


def stored(page):
    return page.evaluate("JSON.parse(localStorage.getItem('fitness.planner.v1'))")


def set_value(page, exercise, row, key, value):
    page.locator(f'[data-entry="{exercise}"][data-set="{row}"][data-value="{key}"]').fill(value)


def select_exercise(page, exercise_id, query):
    page.fill("#plannerPickerQuery", query)
    page.click(f'[data-add-id="{exercise_id}"]')


def viewport(page, width, height=900):
    page.set_viewport_size({"width": width, "height": height})
    page.wait_for_function("(w)=>document.documentElement.scrollWidth<=w", arg=width)


def set_theme(page, theme):
    if page.evaluate("document.documentElement.dataset.theme") != theme:
        page.click("#themeToggle")
    assert page.evaluate("localStorage.getItem('fitness.theme')") == theme


server = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(RepoHandler, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/fitness-library/"

try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=args.channel,headless=True)
        context=browser.new_context(viewport={"width":1440,"height":960},reduced_motion="reduce")
        context.route("https://**",lambda route:route.abort())
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(base+"#planner")
        page.wait_for_selector("#plannerWorkspace")
        page.locator('button[lang="en"]').click()
        page.click('.sequence-toolbar [data-seq-action="create"]')
        page.fill("#sequenceName","Mobility Flow")
        for exercise,query in [
          ("ankle-rock","ankle rock"),
          ("calf-stretch-wall-n-s","straight-knee calf stretch"),
          ("hip-flexor-stretch-halfkneel-n-s","half-kneeling bodyweight hip flexor stretch")
        ]:
            page.fill("#sequenceSearch",query)
            page.click(f'[data-seq-action="step-add"][data-exercise="{exercise}"]')
        assert page.locator("#sequenceSteps .sequence-step").count()==3
        page.locator("#sequenceSteps .planner-thumb").first.click()
        page.wait_for_selector("#plannerPreviewScreen canvas")
        page.click("#plannerPreviewClose")
        for field in page.locator('#sequenceSteps [data-key="d"]').all():
            field.fill("20")
        page.click("#sequenceSave")
        initial=stored(page)
        assert initial["v"]==3 and len(initial["defs"])==1 and not initial["ex"]
        definition=initial["defs"][0]
        ref=definition["id"]
        step_ids=[step["id"] for step in definition["steps"]]
        for _ in range(2):
            page.click(f'[data-seq-action="insert"][data-ref="{ref}"]')
        assert page.locator(".sequence-card").count()==2
        assert page.locator(".sequence-card details[data-seq-card][open]").count()==0
        def card(index):
            return page.locator(f'[data-workout-entry="{index}"]')
        def open_card(index):
            if not card(index).locator("[data-seq-card]").evaluate("el=>el.open"):
                card(index).locator("[data-seq-card] summary").first.click()
        def open_overrides(index):
            open_card(index)
            if not card(index).locator("[data-seq-overrides]").evaluate("el=>el.open"):
                card(index).locator("[data-seq-overrides] summary").click()
        def set_instance(index,key,value):
            open_card(index)
            field=card(index).locator(f'[data-seq-input="{key}"]')
            if key=="side":field.select_option(value)
            else:field.fill(value)
        def bulk(index,value):
            open_overrides(index)
            card(index).locator("[data-seq-bulk]").fill(value)
            card(index).locator('[data-seq-action="bulk"]').click()
        set_instance(0,"side","right")
        set_instance(0,"rounds","2")
        set_instance(0,"between","5")
        set_instance(0,"roundRest","10")
        bulk(0,"30")
        set_instance(1,"side","left")
        set_instance(1,"between","0")
        bulk(1,"45")
        saved=stored(page)
        assert len(saved["defs"])==1
        assert all(e["ref"]==ref for e in saved["ex"])
        assert saved["ex"][0]["sid"]!=saved["ex"][1]["sid"]
        assert all(p["d"]=="30" for p in saved["ex"][0]["overrides"].values())
        assert all(p["d"]=="45" for p in saved["ex"][1]["overrides"].values())
        assert page.inner_text("#plannerSetCount")=="9"
        assert page.inner_text("#analysisSummary strong").splitlines()[0]=="0"
        assert page.locator("#analysisSummary strong").nth(1).inner_text()=="9"
        assert "345" in page.inner_text("#plannerSequenceTime")
        assert not page.locator(f'[data-seq-action="delete"][data-ref="{ref}"]').is_enabled()
        print("Saved one shared definition; independent right/left instances, rest, timed analysis and execution count passed.")

        # Both executes all rounds on right, followed by all rounds on left.
        set_instance(1,"side","both")
        set_instance(1,"rounds","2")
        set_instance(1,"roundRest","15")
        card(1).locator("[data-seq-preview] summary").click()
        page.wait_for_selector('[data-execution-side="right"]')
        assert card(1).locator("[data-execution-side]").evaluate_all("(els)=>els.map(e=>e.dataset.executionSide)")==["right","right","left","left"]
        assert card(1).locator("[data-execution-round]").evaluate_all("(els)=>els.map(e=>e.dataset.executionRound)")==["1","2","1","2"]
        assert card(1).locator("[data-execution-step]").count()==12
        assert page.inner_text("#plannerSetCount")=="18"
        # Reordering the template retains override keys and changes every referenced instance's order.
        page.locator(f'#sequencePanel [data-seq-action="edit"][data-ref="{ref}"]').click()
        page.click(f'[data-seq-action="step-up"][data-step="{step_ids[2]}"]')
        page.click("#sequenceSave")
        reordered=stored(page)
        assert [s["id"] for s in reordered["defs"][0]["steps"]]==[step_ids[0],step_ids[2],step_ids[1]]
        assert reordered["ex"][0]["overrides"]==saved["ex"][0]["overrides"]
        assert reordered["ex"][1]["overrides"]==saved["ex"][1]["overrides"]
        assert card(1).locator("[data-execution-step]").first.get_attribute("data-execution-step")==step_ids[0]
        assert card(1).locator("[data-execution-step]").nth(1).get_attribute("data-execution-step")==step_ids[2]
        open_card(0)
        card(0).locator('[data-seq-action="duplicate"]').click()
        duplicated=stored(page)
        assert len(duplicated["defs"])==1 and len(duplicated["ex"])==3
        assert duplicated["ex"][0]["sid"]!=duplicated["ex"][1]["sid"]
        assert duplicated["ex"][0]["overrides"]==duplicated["ex"][1]["overrides"]
        set_instance(1,"rounds","1")
        assert stored(page)["ex"][0]["rounds"]==2
        select_exercise(page,"floor-press","dumbbell floor press")
        set_value(page,3,0,"r","10")
        set_value(page,3,0,"w","12.5")
        page.click('[data-entry="3"][data-action="exercise-up"]')
        mixed=stored(page)
        assert mixed["ex"][2]["i"]=="floor-press"
        assert page.inner_text("#plannerVolume")=="125 kg·rep"
        assert page.locator("#analysisSummary strong").first.inner_text()=="1"
        assert page.locator("#analysisSummary strong").nth(1).inner_text()=="21"
        print("Both-side order, reorder-safe overrides, duplicate instance, individual exercise mixing and volume passed.")

        # Remove a step and verify obsolete overrides are removed from each instance.
        page.locator(f'#sequencePanel [data-seq-action="edit"][data-ref="{ref}"]').click()
        page.click(f'[data-seq-action="step-remove"][data-step="{step_ids[2]}"]')
        page.click("#sequenceSave")
        saved=stored(page)
        assert len(saved["defs"][0]["steps"])==2
        assert all(step_ids[2] not in e["overrides"] for e in saved["ex"] if "ref" in e)
        # Add unused saved definition; sharing must exclude it.
        page.locator('.sequence-toolbar [data-seq-action="create"]').click()
        page.fill("#sequenceName","Unused definition")
        page.fill("#sequenceSearch","ankle rock")
        page.click('[data-seq-action="step-add"][data-exercise="ankle-rock"]')
        page.click("#sequenceSave")
        assert len(stored(page)["defs"])==2
        page.click("#plannerShare")
        exported=page.input_value("#plannerCodeField")
        assert exported.startswith("FL3.")
        payload=json.loads(base64.urlsafe_b64decode(exported[4:]+"="*(-len(exported[4:])%4)))
        assert len(payload["defs"])==1 and payload["ex"]==saved["ex"]
        page.click("#plannerCodeClose")
        page.reload()
        page.wait_for_selector(".sequence-card")
        assert len(stored(page)["defs"])==2 and stored(page)["ex"]==saved["ex"]
        recipient=browser.new_context(viewport={"width":1440,"height":960})
        recipient.route("https://**",lambda route:route.abort())
        q=recipient.new_page()
        q.on("pageerror",lambda error:errors.append(str(error)))
        q.goto(base+"#planner/import/"+exported)
        q.wait_for_selector(".sequence-card")
        assert stored(q)==payload
        # A conflicting local definition with the same ID is kept intact.
        collision=json.loads(json.dumps(payload))
        collision["defs"][0]["name"]="Unrelated local sequence"
        q.goto(base+"#planner/import/"+code_for(collision))
        q.wait_for_selector(".sequence-card")
        merged=stored(q)
        assert len(merged["defs"])==2
        assert {d["name"] for d in merged["defs"]}=={"Mobility Flow","Unrelated local sequence"}
        assert all(e["ref"]!=ref for e in merged["ex"] if "ref" in e)
        before=stored(q)
        invalid=[]
        bad=json.loads(json.dumps(payload));bad["ex"][0]["ref"]="missing";invalid.append(bad)
        bad=json.loads(json.dumps(payload));bad["ex"][0]["rounds"]=0;invalid.append(bad)
        bad=json.loads(json.dumps(payload));bad["ex"][0]["side"]="up";invalid.append(bad)
        bad=json.loads(json.dumps(payload));bad["ex"][0]["between"]="-1";invalid.append(bad)
        bad=json.loads(json.dumps(payload));bad["ex"][0]["overrides"]["missing"]={"d":"5"};invalid.append(bad)
        bad=json.loads(json.dumps(payload));bad["ex"][1]["sid"]=bad["ex"][0]["sid"];invalid.append(bad)
        bad=json.loads(json.dumps(payload));bad["defs"][0]["steps"][0]["i"]="missing";invalid.append(bad)
        for bad in invalid:
            q.click("#plannerImport")
            q.fill("#plannerCodeField",code_for(bad))
            q.click("#plannerConfirmImport")
            assert q.is_visible("#plannerCodeDialog[open]") and stored(q)==before
            q.click("#plannerCodeClose")
        legacy={"v":1,"n":"Legacy","notes":"","ex":[{"i":"demo-push-up","sets":[{"r":"10","w":"0","t":""}]}]}
        q.goto(base+"#planner/import/"+code_for(legacy))
        q.wait_for_selector("#plannerWorkspace")
        assert stored(q)["ex"]==legacy["ex"] and len(stored(q)["defs"])==2
        q.click("#plannerShare")
        assert q.input_value("#plannerCodeField").startswith("FL1.")
        q.click("#plannerCodeClose")
        q.click('.sequence-toolbar [data-seq-action="library"]')
        assert q.locator('[data-seq-action="delete"]').first.is_enabled()
        q.once("dialog",lambda dialog:dialog.accept())
        q.locator('[data-seq-action="delete"]').first.click()
        assert len(stored(q)["defs"])==1
        print("Definition removal, persistent library, self-contained FL3, collision isolation, malformed imports and legacy FL1 passed.")
        # Pure analysis: repetition of a single step is one entry with multiple sets.
        result=page.evaluate("""()=>{
          const def={id:'strength',name:'Strength',steps:[{id:'one',i:'floor-press',p:{r:'10',w:'2.5'}}]};
          const first={...plannerSequences.instance(def.id),side:'both',rounds:2,between:'0',roundRest:'0'};
          const second={...plannerSequences.instance(def.id),rounds:1,overrides:{one:{w:'0'}}};
          const options={ids:['chest','triceps','shoulders'],resolve:regionId,familyOf:trainingMovementFamily};
          const one=workoutAnalysis.analyze({v:3,defs:[def],ex:[first]},data,options);
          const two=workoutAnalysis.analyze({v:3,defs:[def],ex:[first,second]},data,options);
          return {one:{sets:one.total.working,volume:one.total.volume,overlaps:one.overlaps.length},
            two:{sets:two.total.working,volume:two.total.volume,overlaps:two.overlaps.length}};
        }""")
        assert result["one"]=={"sets":4,"volume":100,"overlaps":0}
        assert result["two"]["sets"]==5 and result["two"]["volume"]==100 and result["two"]["overlaps"]>=1
        print("Resistance sequence working sets, explicit zero load and redundancy analysis passed.")

        for width in (1440,768,390):
            viewport(page,width)
            for mode in ("light","dark"):
                set_theme(page,mode)
                for lang in ("hr","en"):
                    if page.evaluate("document.documentElement.lang")!=lang:page.locator(f'button[lang="{lang}"]').click()
                    page.wait_for_function("(w)=>document.documentElement.scrollWidth<=w",arg=width)
                    assert page.locator(".sequence-card").count()==3
                    if args.screenshots and width in (1440,390) and lang=="en" and mode=="dark":
                        args.screenshots.mkdir(parents=True,exist_ok=True)
                        page.locator(".sequence-card").first.scroll_into_view_if_needed()
                        page.screenshot(path=args.screenshots/f"sequences-{width}.png")
        assert not errors,errors
        print("Responsive desktop/tablet/mobile, HR/EN, both themes, no uncaught errors passed.")
        browser.close()
finally:
    server.shutdown()
