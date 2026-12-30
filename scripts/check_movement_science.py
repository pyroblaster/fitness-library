"""Movement science and local training workflow browser regression."""
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
research = json.loads((ROOT / "data/research.json").read_text(encoding="utf-8"))
science = json.loads((ROOT / "data/movement-science.json").read_text(encoding="utf-8"))
catalogue = json.loads((ROOT / "data/exercises.json").read_text(encoding="utf-8"))["exercises"]
exercises = {e["id"] for e in catalogue}
assert len(exercises) == len(catalogue) == 1104
for lang in ("hr", "en"):
    assert len({e["name"][lang].casefold() for e in catalogue}) == len(catalogue)
assert next(e for e in catalogue if e["id"] == "split-squat")["name"]["en"] == "Split squat"
assert all("na povišenju na povišenju" not in e["name"]["hr"] for e in catalogue)
assert len(research) == 36
chain=next(a for a in science['knowledge'] if a['id']=='posterior-chain')
assert chain['refs']==['26281953','27001027']
graph=json.loads((ROOT/'data/functional-atlas.json').read_bytes())['structures']
anterior=next(a for a in science['knowledge'] if a['id']=='anterior-chain')
atlas=json.loads((ROOT/'data/functional-atlas.json').read_bytes())
for r in anterior['regions']:
    item=next(e for e in catalogue if e['id']==r['exercise'])
    assert r['group'] in item['muscles']['primary'] and r['group'] in item['anatomy']['muscleIds']
    assert anterior['sources'][r['source']]==atlas['sources'][r['source']]
    assert r['source'] in graph[r['links'][0]]['sources']
    for a,b in zip(r['links'],r['links'][1:]):
        assert b in graph[a]['links'] and a in graph[b]['links']
    for key in r['links']:
        for lang in ('hr','en'):
            assert anterior['labels'][key][lang]==graph[key]['name'][lang]
assert anterior['regions'][-1]['exercise'] in next(p for p in research if p['id']=='41630124')['direct']
for r in chain['regions']:
    for key in r['links']:
        assert graph[key]['side']=='right'
        for lang in ('hr','en'):
            assert chain['labels'][key][lang]==graph[key]['name'][lang]
            assert r['title'][lang] and r['text'][lang]
assert len({r["doi"].casefold() for r in research}) == len(research)
assert len({r["id"] for r in research}) == len(research)
for record in research:
    assert record["url"] == f"https://pubmed.ncbi.nlm.nih.gov/{record['pmid']}/"
    assert record["status"] == "verified-abstract"
    assert set(record["direct"] + record["indirect"] + record.get("comparison", [])) <= exercises
    for field in ("design", "population", "sample", "findings", "implications", "limitations"):
        assert all(record[field][lang] for lang in ("en", "hr"))
assert set(science["biomechanics"]) <= exercises
anatomy = json.loads((ROOT / "data/anatomy.json").read_text(encoding="utf-8"))
assert set(science["muscles"]) == set(anatomy["muscles"])
for profile in science["muscles"].values():
    assert set(profile.get("related", [])) <= set(anatomy["muscles"])
    assert set(profile.get("tendons", [])) <= set(anatomy["tendons"])
    for field in ("origin", "insertion", "innervation", "functions", "synergists", "antagonists", "patterns"):
        assert all(profile[field][lang] for lang in ("en", "hr"))
for article in science["knowledge"]:
    assert set(article["refs"]) <= {r["id"] for r in research}

class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        return super().translate_path(path.removeprefix("/fitness-library") if path.startswith("/fitness-library/") else path)

    def log_message(self, *_):
        pass

server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Handler, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/fitness-library/"
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True)
        page = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        for lang,width in [('hr',390),('en',1440)]:
            page.set_viewport_size(dict(width=width,height=890))
            page.goto(base+'#knowledge/posterior-chain')
            page.locator('button[lang="'+lang+'"]').click()
            article=page.locator('#knowledge-posterior-chain')
            assert article.locator('h2').inner_text()==chain['title'][lang]
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            for region in chain['regions']:
                for key in region['links']:
                    page.goto(base+'#knowledge/posterior-chain')
                    section=article.locator('details').filter(has_text=region['title'][lang])
                    if not section.evaluate('s=>s.open'):
                        section.locator('summary').press('Enter')
                    section.locator('a[href$="/'+key+'"]').click()
                    page.wait_for_function('k=>document.querySelector("#fa-list")?.value===k',arg=key)
            for ref in chain['refs']:
                page.goto(base+'#knowledge/posterior-chain')
                article.locator('a[href="#evidence/'+ref+'"]').click()
                page.wait_for_selector('#research-'+ref)
                page.select_option('#evidenceTopic','posterior-chain')
                assert page.locator('#evidenceResults article').count()==2
            page.goto(base+'#knowledge/anterior-chain')
            guide=page.locator('#knowledge-anterior-chain')
            page.wait_for_selector('#knowledge-anterior-chain')
            assert guide.locator('h2').inner_text()==anterior['title'][lang]
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            for region in anterior['regions']:
                box=guide.locator('details').filter(has_text=region['title'][lang])
                if not box.evaluate('e=>e.open'):
                    box.locator('summary').press('Enter')
                button=box.locator('[data-science-exercise="'+region['exercise']+'"]')
                button.click()
                page.wait_for_selector('#exerciseDialog[open]')
                page.keyboard.press('Escape')
                for key in region['links']:
                    page.goto(base+'#knowledge/anterior-chain')
                    if not box.evaluate('e=>e.open'):
                        box.locator('summary').press('Enter')
                    box.locator('a[href$="/'+key+'"]').click()
                    page.wait_for_function('k=>document.querySelector("#fa-list")?.value===k',arg=key)
                page.goto(base+'#knowledge/anterior-chain')
            guide.locator('a[href="#evidence/41630124"]').click()
            page.wait_for_selector('#research-41630124')
            page.select_option('#evidenceTopic','anterior-chain')
            assert page.locator('#evidenceResults article').count()==1
            page.click('#themeToggle')
        page.goto(base + "#evidence")
        page.wait_for_selector("#research-37414459")
        page.locator('button[lang="en"]').click()
        page.evaluate("globalSearch('bench press')")
        page.wait_for_selector("#cards .card")
        assert page.locator("#cards .card").first.get_attribute("data-id") == "chest-press-bench-b-b"
        page.evaluate("globalSearch('RIR')")
        page.wait_for_selector('#researchMatches a[href="#knowledge/effort"]')
        assert page.locator('#researchMatches a[href="#evidence/27531969"]').count() == 1
        assert page.locator("#breathingMatches").is_hidden()
        page.evaluate("globalSearch('Musculus biceps brachii')")
        page.wait_for_selector('#anatomyMatches a[href="#groups/muscles/biceps"]')
        page.evaluate("globalSearch('supraspinatus')")
        page.wait_for_selector('#anatomyMatches a[href^="#groups/atlas/"]')
        page.locator('#anatomyMatches a[href^="#groups/atlas/"]').first.click()
        page.wait_for_selector('#atlasQuery')
        page.wait_for_function("document.querySelector('#atlasQuery').value.toLowerCase().includes('supraspinatus')")
        page.goto(base + "#evidence")
        page.wait_for_selector("#evidenceQuery")
        page.fill("#evidenceQuery", "Lauver")
        assert page.locator(".science-paper").count() == 1
        page.locator('[data-science-exercise="chest-press-bench-b-b"]').click()
        page.wait_for_selector("#exerciseDialog[open]")
        assert "Exercise biomechanics" in page.locator("#exerciseDialog").inner_text()
        assert page.locator("[data-moment-angle]").count() == 1
        page.locator("[data-moment-angle]").fill("90")
        assert float(page.locator("[data-moment-limb]").get_attribute("x2")) < 31
        page.click('[data-compare-add="chest-press-bench-b-b"]')
        page.wait_for_selector("#compareQuery")
        page.fill("#compareQuery", "push-up")
        page.click('[data-compare-add="demo-push-up"]')
        assert not page.locator("#comparePickerPanel").evaluate("el=>el.open")
        assert page.locator("#compareTable table thead th").count() == 3
        assert page.locator(".science-differences").get_by_text("Key differences").count() == 1
        assert page.locator('.science-differences a[href="#evidence/29541130"]').count() == 1
        page.click('[data-compare-plan="demo-push-up"]')
        page.wait_for_selector("#plannerWorkspace")
        assert page.evaluate("planner.snapshot().ex[0].i") == "demo-push-up"
        page.locator('[data-value="r"][data-entry="0"][data-set="0"]').fill("8")
        page.locator('[data-value="w"][data-entry="0"][data-set="0"]').fill("2.5")
        page.fill("#plannerName", "Test session")
        page.click("#plannerSaveWorkout")
        assert "Workout saved" in page.locator("#plannerStatus").inner_text()
        page.goto(base + "#weekly")
        page.wait_for_selector("#savedName")
        page.click('[data-training="schedule"]')
        assert page.locator(".weekly-day").count() == 7
        page.select_option("#weeklyMuscle", "chest")
        assert "Planned 1 / 0" in page.locator("#weeklyMuscleDetail").inner_text()
        page.locator(".weekly-event details summary").first.click()
        move=page.locator("[data-move-day]").first
        dates=move.locator("option").evaluate_all("(nodes)=>nodes.map(n=>n.value)")
        move.select_option(dates[1])
        page.click('[data-training="moveScheduled"]')
        assert page.evaluate("JSON.parse(localStorage.getItem('fitness.training.v1')).schedule[0].date") == dates[1]
        assert "Resistance: 1" in page.locator("#sciencePage").inner_text()
        page.locator('.weekly-saved details summary').first.click()
        page.click('[data-training="duplicate"]')
        assert page.locator('[data-training="start"]').count() == 2
        page.locator('[data-training="startScheduled"]').first.click()
        page.wait_for_selector('[data-actual="r"]')
        assert "No previous performance logged." in page.locator(".workout-active").inner_text()
        assert page.locator(".workout-sticky").count() == 1
        page.fill('[data-actual="r"]', "9")
        page.fill('[data-actual="w"]', "0")
        page.fill('[data-actual="rir"]', "2")
        page.fill('[data-actual="rpe"]', "8")
        page.reload()
        page.wait_for_selector('[data-actual="r"]')
        assert page.locator('[data-actual="w"]').input_value() == "0"
        page.click('[data-training="complete"]')
        page.click('[data-training="finish"]')
        page.wait_for_selector(".science-chart")
        stored = page.evaluate("JSON.parse(localStorage.getItem('fitness.training.v1'))")
        assert stored["history"][0]["tasks"][0]["plan"]["r"] == "8"
        assert stored["history"][0]["done"][0]["actual"]["r"] == "9"
        assert stored["history"][0]["done"][0]["actual"]["w"] == "0"
        assert stored["session"] is None
        assert stored["history"][0]["scheduleId"] == stored["schedule"][0]["id"]
        page.select_option("#historyMetric", "r")
        assert page.locator("#historyChart meter").get_attribute("value") == "9"
        page.goto(base + "#weekly")
        page.wait_for_selector("#weeklyMapPeriod")
        page.select_option("#weeklyMapPeriod", "completed")
        page.select_option("#weeklyMapRole", "secondary")
        page.select_option("#weeklyMuscle", "chest")
        assert "Completed 1 / 0" in page.locator("#weeklyMuscleDetail").inner_text()
        assert page.locator(".weekly-completed").count() == 1
        page.locator('[data-training="start"]').first.click()
        page.wait_for_selector("[data-actual]")
        assert "Previous · 9" in page.locator(".science-actual").inner_text()
        assert page.locator('[data-actual="r"]').input_value() == ""
        page.once("dialog", lambda dialog: dialog.accept())
        page.click('[data-training="discard"]')
        page.goto(base + "#groups/muscles/biceps")
        page.wait_for_selector('#profile a[href="#groups/tendons/distalBiceps"]')
        page.locator('#profile .anatomy-section summary').nth(1).click()
        page.select_option('#anatomyRole','primary')
        assert page.locator('#anatomyRelated .secondary').count() == 0
        page.select_option('#anatomyRole','secondary')
        assert page.locator('#anatomyRelated .primary').count() == 0
        page.click('#profile a[href="#groups/tendons/distalBiceps"]')
        page.wait_for_function("explore.tendons && explore.muscle === 'distalBiceps'")
        page.goto(base + "#compare")
        page.wait_for_selector("#compareQuery")
        if not page.locator('[data-compare-replace="chest-press-bench-b-b"]').count():
            page.locator('#comparePickerPanel').evaluate('el=>el.open=true')
            page.fill("#compareQuery", "Flat bench barbell chest press")
            page.click('[data-compare-add="chest-press-bench-b-b"]')
        page.select_option('[data-comparison-replacement="chest-press-bench-b-b"]', "0")
        page.once("dialog", lambda dialog: dialog.accept())
        page.click('[data-compare-replace="chest-press-bench-b-b"]')
        assert page.evaluate("planner.snapshot().ex[0].i") == "chest-press-bench-b-b"
        page.goto(base + "#planner")
        page.wait_for_selector("#plannerStartWorkout")
        page.click("#plannerStartWorkout")
        page.wait_for_selector("[data-actual]")
        current = page.evaluate("JSON.parse(localStorage.getItem('fitness.training.v1')).session")
        assert current["workoutId"] is None
        assert current["tasks"][0]["i"] == "chest-press-bench-b-b"
        page.once("dialog", lambda dialog: dialog.accept())
        page.click('[data-training="discard"]')
        # A reusable sequence retains its side/round/step execution order.
        page.evaluate("""() => planner.openSaved({
            v:3,n:'Sequence session',notes:'',
            defs:[{id:'review-sequence',name:'Review sequence',steps:[
                {id:'first',i:'demo-push-up',p:{r:'6',w:'0'}},
                {id:'second',i:'demo-bodyweight-squat',p:{r:'8',w:'0'}}
            ]}],
            ex:[{sid:'instance-1',ref:'review-sequence',side:'both',rounds:2,between:'3',roundRest:'5',overrides:{}}]
        })""")
        page.goto(base + "#weekly")
        page.wait_for_selector("#savedName")
        page.click('[data-training="save"]')
        page.locator('[data-training="start"]').last.click()
        page.wait_for_selector('[data-actual="r"]')
        active = page.evaluate("JSON.parse(localStorage.getItem('fitness.training.v1')).session")
        assert [x["i"] for x in active["tasks"]] == ["demo-push-up", "demo-bodyweight-squat"] * 4
        assert [x["side"] for x in active["tasks"]] == ["right"] * 4 + ["left"] * 4
        assert [x["plan"]["t"] for x in active["tasks"]] == ["3", "5", "3", "5", "3", "5", "3", ""]
        assert "No previous performance logged." in page.locator(".workout-active").inner_text()
        page.fill("#timerSeconds", "45")
        page.click('[data-training="timerStart"]')
        assert page.evaluate("JSON.parse(localStorage.getItem('fitness.training.v1')).session.timer.end") is not None
        page.click('[data-training="timerPause"]')
        assert page.evaluate("JSON.parse(localStorage.getItem('fitness.training.v1')).session.timer.end") is None
        page.reload()
        page.wait_for_selector("#timerSeconds")
        assert page.locator("#timerSeconds").input_value() == "45"
        assert page.evaluate("JSON.parse(localStorage.getItem('fitness.training.v1')).session.timer.end") is None
        page.click('[data-training="timerClear"]')
        assert page.evaluate("JSON.parse(localStorage.getItem('fitness.training.v1')).session.timer") is None
        page.goto(base + "#history")
        page.wait_for_selector("#trainingBackup")
        with page.expect_download() as downloaded:
            page.click('[data-training="backup"]')
        assert downloaded.value.suggested_filename == "fitness-training-backup.json"
        previous = page.evaluate("localStorage.getItem('fitness.training.v1')")
        page.locator("#trainingBackup").set_input_files({"name":"bad.json","mimeType":"application/json","buffer":b'{"v":99}'})
        page.wait_for_function("document.querySelector('#trainingStatus').textContent.includes('Invalid backup')")
        assert page.evaluate("localStorage.getItem('fitness.training.v1')") == previous
        page.once("dialog", lambda dialog: dialog.accept())
        page.locator("#trainingBackup").set_input_files({"name":"valid.json","mimeType":"application/json","buffer":previous.encode()})
        page.wait_for_selector("#trainingBackup")
        assert json.loads(page.evaluate("localStorage.getItem('fitness.training.v1')")) == json.loads(previous)
        for width in (1440, 768, 390):
            page.set_viewport_size({"width": width, "height": 900})
            for lang in ("hr", "en"):
                page.locator(f'button[lang="{lang}"]').click()
                for theme in ("light", "dark"):
                    if page.evaluate("document.documentElement.dataset.theme") != theme:
                        page.click("#themeToggle")
                    for route in ("evidence", "compare", "knowledge", "weekly", "workout", "history"):
                        page.evaluate("(route)=>location.hash=route", route)
                        page.wait_for_function("(route)=>page===route", arg=route)
                        assert page.locator("#sciencePage").is_visible()
                        if route == "workout" and width == 390:
                            assert page.locator(".workout-sticky").evaluate("el=>getComputedStyle(el).position") == "fixed"
                        assert page.evaluate("document.documentElement.scrollWidth") <= width, (width, lang, theme, route)
        assert not errors, errors
        print("Research links, comparison, planner handoff, scheduling, duplicate, actual log vs plan, storage reload, sequence execution, timers, backup, all muscle profiles, six routes in both languages/themes and desktop/tablet/mobile passed.")
        browser.close()
finally:
    server.shutdown()