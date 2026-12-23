"""Exercise the real planner UI under a GitHub Pages-style repository path.

Development only. Requires Playwright and Edge. Pass --screenshots to save
the requested viewport images from an isolated browser's test draft.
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
CATALOGUE_COUNT = str(len(json.loads((ROOT / "data/exercises.json").read_text(encoding="utf-8"))["exercises"]))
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
    return "FL1." + base64.urlsafe_b64encode(
        json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    ).decode("ascii").rstrip("=")


def stored(page):
    return page.evaluate("JSON.parse(localStorage.getItem('fitness.planner.v1'))")


def set_value(page, exercise, row, key, value):
    page.locator(f'[data-entry="{exercise}"][data-set="{row}"][data-value="{key}"]').fill(value)


def select_exercise(page, exercise_id, query):
    page.fill("#plannerPickerQuery", query)
    page.click(f'[data-add-id="{exercise_id}"]')


def wait_images(page):
    # Capture only images visible inside the viewport and scrollable picker.
    # The app still uses lazy thumbnails; make the screenshot wait for its
    # visible images even when the headless browser defers their decoding.
    page.evaluate("""async()=>{
      const imgs=[...document.querySelectorAll('.planner-thumb img')].filter(e=>{
        const r=e.getBoundingClientRect(),list=e.closest('#plannerPickerList');
        const clip=list?.getBoundingClientRect();
        return e.offsetWidth&&r.bottom>0&&r.top<innerHeight&&
          (!clip||(r.bottom>clip.top&&r.top<clip.bottom));
      });
      await Promise.all(imgs.map(e=>{e.loading='eager';return e.decode().catch(()=>{});}));
    }""")


def capture(page, name):
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
        page.evaluate("document.activeElement?.blur()")
        wait_images(page)
        page.screenshot(path=args.screenshots / name, animations="disabled")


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
        browser = pw.chromium.launch(channel=args.channel, headless=True)
        context = browser.new_context(viewport={"width": 1440, "height": 960}, reduced_motion="reduce")
        context.grant_permissions(["clipboard-read", "clipboard-write"])
        context.route("https://**", lambda route: route.abort())
        page = context.new_page()
        errors, requests = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda request: requests.append(request.url))
        page.set_default_timeout(12000)
        page.goto(base + "#planner")
        page.wait_for_selector("#plannerWorkspace")
        assert page.locator(".planner-exercise").count() == 0
        assert page.locator(".planner-picker-row").count() == 30
        assert CATALOGUE_COUNT in page.inner_text("#plannerPickerCount")
        assert not any("movement.bin.gz" in url for url in requests)
        page.locator('button[lang="en"]').click()
        # Disclosure navigation, keyboard support and outside dismissal.
        page.click('[data-nav-menu="exercises"]')
        assert page.is_visible("#mega-exercises")
        page.keyboard.press("Escape")
        assert page.is_hidden("#mega-exercises")
        assert page.evaluate("document.activeElement.dataset.navMenu") == "exercises"
        page.keyboard.press("ArrowDown")
        assert page.evaluate("document.activeElement.closest('#mega-exercises')!==null")
        page.mouse.click(15,170)
        assert page.is_hidden("#mega-exercises")
        page.click('[data-nav-menu="planner"]')
        page.click('#mega-planner a[href="#planner/share"]')
        page.wait_for_selector("#plannerCodeDialog[open]")
        assert page.input_value("#plannerCodeField").startswith("FL1.")
        page.click("#plannerCodeClose")
        page.click('[data-nav-menu="planner"]')
        page.click('#mega-planner a[href="#planner/import"]')
        page.wait_for_selector("#plannerCodeDialog[open]")
        page.click("#plannerCodeClose")
        assert page.locator(".planner-exercise").count()==0
        page.click('#themeToggle')
        assert page.evaluate("document.documentElement.dataset.theme") == "light"
        page.reload()
        page.wait_for_selector("#plannerWorkspace")
        assert page.evaluate("document.documentElement.dataset.theme") == "light"
        assert page.evaluate("document.documentElement.lang") == "en"
        # Search, filters, sets and weights; all initial values are blank.
        page.fill("#plannerPickerQuery", "čučanj")
        assert page.locator('[data-add-id="demo-bodyweight-squat"]').count() == 1
        page.select_option("#plannerMuscle", "quadriceps")
        page.select_option("#plannerEquipment", "Bodyweight")
        page.click('[data-add-id="demo-bodyweight-squat"]')
        assert all(page.locator(f'[data-value="{key}"]').first.input_value() == "" for key in ("r", "w", "t"))
        set_value(page, 0, 0, "r", "8")
        set_value(page, 0, 0, "w", "12.5")
        set_value(page, 0, 0, "t", "45")
        page.click('[data-action="set-add"][data-entry="0"]')
        set_value(page, 0, 1, "r", "10")
        set_value(page, 0, 1, "w", "0")
        set_value(page, 0, 1, "t", "0")
        page.click('[data-action="set-up"][data-entry="0"][data-set="1"]')
        assert stored(page)["ex"][0]["sets"][0]["w"] == "0"
        page.click('[data-action="set-add"][data-entry="0"]')
        page.click('[data-action="set-remove"][data-entry="0"][data-set="2"]')
        page.select_option("#plannerMuscle", "")
        page.select_option("#plannerEquipment", "")
        select_exercise(page, "dumbbell-row", "bent over dumbbell row")
        set_value(page, 1, 0, "r", "5")
        page.click('[data-action="exercise-up"][data-entry="1"]')
        assert stored(page)["ex"][0]["i"] == "dumbbell-row"
        select_exercise(page, "calf-raise", "calf raise")
        page.click('[data-action="exercise-remove"][data-entry="2"]')
        page.click('[data-action="set-remove"][data-entry="0"][data-set="0"]')
        assert stored(page)["ex"][0]["sets"]==[]
        page.click('[data-action="set-add"][data-entry="0"]')
        set_value(page,0,0,"r","5")
        set_value(page,0,0,"w","-1")
        assert page.input_value('[data-entry="0"][data-set="0"][data-value="w"]')==""
        page.fill("#plannerName", "Gym session")
        page.fill("#plannerNotes", "Ugodan raspon.\nTest: <notes> & čučanj.")
        expected = stored(page)
        assert expected["ex"][0]["sets"][0] == {"r": "5", "w": "", "t": ""}
        assert expected["ex"][1]["sets"] == [
            {"r": "10", "w": "0", "t": "0"}, {"r": "8", "w": "12.5", "t": "45"}
        ]
        assert page.inner_text("#plannerExerciseCount") == "2"
        assert page.inner_text("#plannerSetCount") == "3"
        assert page.inner_text("#plannerVolume") == "100 kg·rep"
        page.reload()
        page.wait_for_selector(".planner-exercise")
        assert stored(page) == expected
        assert page.input_value("#plannerName") == expected["n"]
        assert page.input_value("#plannerNotes") == expected["notes"]
        print("Navigation, bilingual search, filters, edit/reorder, zero/empty/fractional values and reload passed.")
        # Preview request should be the first movement mesh request.
        assert not any("movement.bin.gz" in url for url in requests)
        page.fill("#plannerPickerQuery", "")
        page.locator('.planner-picker-row .planner-thumb').first.hover()
        page.wait_for_selector("#plannerPreviewScreen canvas")
        assert page.inner_text("#plannerPreviewPlay") == "Play"
        assert page.locator("#movement").count() == 1
        page.locator("#plannerPreviewPanel").hover()
        page.wait_for_timeout(400)
        assert page.is_visible("#plannerPreview")
        page.click("#plannerPreviewPlay")
        page.wait_for_function("Number(document.querySelector('#plannerPreviewPhase').value)>0")
        page.click("#plannerPreviewPlay")
        page.keyboard.press("Escape")
        assert page.is_hidden("#plannerPreview")
        assert stored(page) == expected
        assert sum("movement.bin.gz" in url for url in requests) == 1
        # Rapid hover changes, explicit keyboard activation and scroll retention.
        thumbs=page.locator(".planner-picker-row .planner-thumb")
        thumbs.nth(1).hover()
        page.wait_for_timeout(80)
        thumbs.nth(2).hover()
        page.wait_for_selector("#plannerPreviewScreen canvas")
        assert page.inner_text("#plannerPreviewTitle") == page.evaluate("data.find(e=>e.id===document.querySelectorAll('.planner-picker-row .planner-thumb')[2].dataset.previewId).name.en")
        page.keyboard.press("Escape")
        anchor=page.locator(".planner-exercise .planner-thumb").first
        anchor.focus()
        y=page.evaluate("scrollY")
        anchor.press("Enter")
        page.wait_for_selector("#plannerPreviewScreen canvas")
        page.keyboard.press("Escape")
        assert page.evaluate("scrollY") == y
        assert page.evaluate("document.activeElement.matches('.planner-exercise .planner-thumb')")
        anchor.press("Space")
        page.wait_for_selector("#plannerPreviewScreen canvas")
        page.keyboard.press("Escape")
        print("Lazy WebGL, single renderer, hover retention, rapid switching, keyboard and reduced motion passed.")
        # Export code and URL; clipboard and strict failed-import preservation.
        page.click("#plannerShare")
        shared=page.input_value("#plannerCodeField")
        share_url=page.input_value("#plannerLinkField")
        assert share_url.startswith(base+"#planner/import/FL1.")
        assert json.loads(base64.urlsafe_b64decode(shared[4:]+"="*((4-len(shared[4:])%4)%4))) == expected
        page.click("#plannerCopyCode")
        page.wait_for_function("(code)=>navigator.clipboard.readText().then(s=>s===code)",arg=shared)
        page.click("#plannerCopyLink")
        page.wait_for_function("(url)=>navigator.clipboard.readText().then(s=>s===url)",arg=share_url)
        page.click("#plannerCodeClose")
        page.click("#plannerImport")
        bad_codes=["FL2.bad", "FL1.%%%%", "FL1."+("A"*100001),
            code_for({**expected,"v":2}),
            code_for({**expected,"ex":[{"i":"unknown-exercise","sets":[]}]}),
            code_for({**expected,"ex":[{"i":"demo-push-up","sets":[{"r":"10","w":"-1","t":""}]}]}),
            code_for({**expected,"ex":[{"i":"demo-push-up","sets":[{"r":"10","w":"1","t":None}]}]})]
        for bad in bad_codes:
            page.fill("#plannerCodeField",bad)
            page.click("#plannerConfirmImport")
            assert page.is_visible("#plannerCodeDialog")
            assert page.inner_text("#plannerCodeStatus").strip()
            assert stored(page)==expected
        prototype={"v":1,"n":"Prototip","notes":"", "ex":[{"i":"demo-push-up","sets":[{"r":"0","w":"","t":"30"}]}]}
        page.fill("#plannerCodeField",code_for(prototype))
        page.click("#plannerConfirmImport")
        assert stored(page)==prototype
        page.click("#plannerImport")
        page.fill("#plannerCodeField",share_url)
        page.click("#plannerConfirmImport")
        assert stored(page)==expected
        # Direct URL import with the repository prefix, Back, legacy link.
        second=context.new_page()
        second.on("pageerror",lambda error: errors.append(str(error)))
        second.goto(share_url)
        second.wait_for_selector(".planner-exercise")
        assert stored(second)==expected and second.url.endswith("#planner")
        second.goto(base+"#home")
        second.wait_for_selector("#overview")
        second.evaluate("(c)=>location.hash='planner/import/'+c",shared)
        second.wait_for_selector(".planner-exercise")
        assert stored(second)==expected
        second.go_back()
        second.wait_for_selector("#overview")
        second.evaluate("(c)=>location.hash='workout='+c",code_for(prototype))
        second.wait_for_selector(".planner-exercise")
        assert stored(second)==prototype
        second.evaluate("(c)=>location.hash='planner/import/'+c",shared)
        second.wait_for_function("(x)=>JSON.parse(localStorage.getItem('fitness.planner.v1')).n===x",arg=expected["n"])
        second.evaluate("(c)=>location.hash='planner/import/'+c",bad_codes[4])
        second.wait_for_selector("#plannerCodeDialog[open]")
        assert stored(second)==expected
        assert second.inner_text("#plannerCodeStatus").strip()
        second.click("#plannerCodeClose")
        second.close()
        print("FL1 code, copy, invalid imports, prototype compatibility, direct repository-subpath URL and Back passed.")
        # Viewport/theme/language checks. Screenshots are from this temporary draft.
        page.fill("#plannerPickerQuery","")
        for theme in ("dark","light"):
            viewport(page,1440,960)
            set_theme(page,theme)
            page.evaluate("window.scrollTo(0,0)")
            capture(page,f"planner-desktop-{theme}.png")
            for width in (768,390):
                viewport(page,width,850)
                for lang in ("hr","en"):
                    page.locator(f'button[lang="{lang}"]').click()
                    assert page.evaluate("document.documentElement.scrollWidth")<=width
                assert page.is_hidden("#plannerPicker")
                page.locator("#plannerWorkspace [data-picker-toggle]").click()
                assert page.is_visible("#plannerPicker")
                page.locator(".planner-picker-row .planner-thumb").first.hover()
                page.wait_for_timeout(350)
                assert page.is_hidden("#plannerPreview")
                page.locator("#plannerViewWorkout").click()
                assert page.is_hidden("#plannerPicker")
            page.evaluate("window.scrollTo(0,0)")
            capture(page,f"planner-mobile-{theme}.png")
        page.locator(".planner-exercise .planner-thumb").first.click()
        page.wait_for_selector("#plannerPreviewScreen canvas")
        assert page.get_attribute("#plannerPreviewPanel","aria-modal")=="true"
        capture(page,"planner-mobile-preview.png")
        page.click("#plannerPreviewClose")
        assert stored(page)==expected
        page.click("#menu")
        page.click('[data-nav-menu="guides"]')
        page.keyboard.press("Escape")
        assert page.is_hidden("#primaryNav")
        viewport(page,1440,960)
        set_theme(page,"dark")
        page.locator(".planner-exercise .planner-thumb").first.hover()
        page.wait_for_selector("#plannerPreviewScreen canvas")
        capture(page,"planner-desktop-preview.png")
        page.keyboard.press("Escape")
        # Existing routes and the shared renderer's two other consumers.
        page.keyboard.press("Control+k")
        page.fill("#globalQuery","diaphragm")
        page.locator("#globalQuery").press("Enter")
        page.wait_for_selector("#breathingMatches a")
        page.click("#reset")
        page.wait_for_selector("#cards .card")
        assert page.inner_text("#count").endswith(CATALOGUE_COUNT)
        page.click('#browseSections a[href="#library/chest"]')
        assert page.is_visible("#movementLinks")
        page.click("#cards .card")
        page.wait_for_selector("#exerciseDialog canvas")
        page.keyboard.press("Escape")
        page.goto(base+"#groups/atlas")
        page.wait_for_selector("#atlasStage canvas",timeout=30000)
        page.wait_for_selector("#atlasStage > [role=status]",state="hidden",timeout=30000)
        page.goto(base+"#breathing")
        page.wait_for_selector("#respiratoryCanvas")
        page.wait_for_selector("#breathPose canvas")
        page.goto(base+"#pain/low-back")
        page.wait_for_selector("#painTitle")
        page.locator(".pain-exercise").first.click()
        page.wait_for_selector("#exerciseDialog canvas")
        page.keyboard.press("Escape")
        # Sport collections preserve the library filters, routes and planner IDs.
        page.click('[data-nav-menu="sports"]')
        page.click('#mega-sports a[href="#sports/poledance"]')
        page.wait_for_function("active==='sports'&&browseSection==='poledance'")
        assert page.inner_text("h1")=="Pole Dance"
        pole_count=page.evaluate("data.filter(e=>e.sports?.some(s=>s.sport==='poledance')).length")
        assert page.inner_text("#count").endswith(str(pole_count))
        assert page.locator("#cards .card").first.get_attribute("data-id").startswith("pole-")
        page.click('#movementLinks a[href="#sports/poledance/spins"]')
        page.select_option("#equipment","Dance pole")
        assert page.inner_text("#count").endswith("2")
        assert page.evaluate("location.hash")=="#sports/poledance/spins"
        page.click("#reset")
        assert page.evaluate("location.hash")=="#sports/poledance/spins"
        page.go_back()
        page.wait_for_function("browseFamily===''")
        page.fill("#query","chair spin")
        page.click('[data-id="pole-chair-spin-l-s"]')
        page.wait_for_selector("#exerciseDialog canvas")
        assert page.locator('dialog a[href="https://polepedia.com/moves/chair-spin/"]').count()==1
        page.keyboard.press("Escape")
        page.goto(base+"#planner")
        page.fill("#plannerPickerQuery","poledance")
        assert page.inner_text("#plannerPickerCount").endswith(str(pole_count))
        page.select_option("#plannerEquipment","Dance pole")
        page.fill("#plannerPickerQuery","chair spin")
        page.click('[data-add-id="pole-chair-spin-l-s"]')
        assert stored(page)["ex"][-1]["i"]=="pole-chair-spin-l-s"
        print("Sports navigation, pole filters, Back, animated detail and planner integration passed.")
        for theme in ("dark","light"):
            set_theme(page,theme)
            for path,selector in [("home","#overview"),("library","#cards"),("groups/muscles","#region"),
                                  ("breathing","#respiratoryCanvas"),("pain","#painTitle"),("sports/poledance","#cards"),("planner","#plannerWorkspace")]:
                page.goto(base+"#"+path)
                page.wait_for_selector(selector)
                for width in (1440,768,390):
                    viewport(page,width)
        print("Both themes and languages at 1440, 768 and 390px; global search, library, atlas, breathing and pain routes passed.")
        # Delayed mesh load and the static image fallback, in clean contexts.
        slow=browser.new_context(viewport={"width":1440,"height":960},reduced_motion="reduce")
        slow.route("https://**",lambda route:route.abort())
        raced=slow.new_page()
        raced.on("pageerror",lambda error:errors.append(str(error)))
        raced.add_init_script("""const realFetch=window.fetch;window.fetch=async(...args)=>{
          if(String(args[0]).includes('movement.bin.gz'))await new Promise(r=>setTimeout(r,950));
          return realFetch(...args);
        };""")
        raced.goto(base+"#planner")
        raced.wait_for_selector(".planner-thumb")
        raced.locator(".planner-thumb").nth(0).hover()
        raced.wait_for_timeout(400)
        raced.locator(".planner-thumb").nth(1).hover()
        raced.wait_for_function("document.querySelector('#plannerPreviewTitle')?.textContent===data[1].name[language]")
        raced.wait_for_selector("#plannerPreviewScreen canvas")
        assert raced.inner_text("#plannerPreviewTitle")==raced.evaluate("data[1].name[language]")
        raced.evaluate("location.hash='home'")
        raced.wait_for_selector("#overview")
        assert raced.is_hidden("#plannerPreview")
        slow.close()
        fallback=browser.new_context(viewport={"width":390,"height":844})
        fallback.route("https://**",lambda route:route.abort())
        q=fallback.new_page()
        q.on("pageerror",lambda error:errors.append(str(error)))
        q.add_init_script("""const context=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(kind,...args){
            return kind==='webgl2'?null:context.call(this,kind,...args);
          };""")
        q.goto(base+"#planner")
        q.wait_for_selector("#plannerWorkspace")
        q.locator("#plannerWorkspace [data-picker-toggle]").first.click()
        q.locator(".planner-thumb").first.click()
        q.wait_for_function("document.querySelector('#plannerPreviewScreen img')?.naturalWidth>0")
        assert q.is_hidden("#plannerPreviewControls")
        q.click("#plannerPreviewClose")
        assert q.locator(".planner-exercise").count()==0
        q.evaluate("""Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error('denied'))}})""")
        q.click("#plannerShare")
        q.click("#plannerCopyCode")
        q.wait_for_function("""()=>{const el=document.querySelector('#plannerCodeField');
          return el.selectionStart===0&&el.selectionEnd===el.value.length}""")
        q.click("#plannerCodeClose")
        assert not errors,errors
        print("Delayed-load race, leaving the planner, WebGL fallback and no uncaught browser errors passed.")
        browser.close()
finally:
    server.shutdown()
