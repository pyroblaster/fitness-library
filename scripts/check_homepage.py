"""Test the editorial homepage under a GitHub Pages-style repository path.

Development only. Requires Playwright and Edge. Pass --screenshots to save
homepage images in both themes.
"""
import argparse
import json
import functools
import http.server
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


server = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(RepoHandler, directory=ROOT))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/fitness-library/"


def home(page):
    page.locator(".brand").click()
    page.wait_for_selector("#overview")
    page.wait_for_function("document.body.classList.contains('home')")


def theme(page, value):
    if page.evaluate("document.documentElement.dataset.theme") != value:
        page.click("#themeToggle")


try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, headless=True)
        context = browser.new_context(viewport={"width":1440,"height":1080},reduced_motion="reduce")
        context.route("https://**", lambda route: route.abort())
        page=context.new_page()
        errors,requests=[],[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.on("request",lambda request:requests.append(request.url))
        page.goto(base)
        page.wait_for_selector("#categories a")
        page.evaluate("document.fonts.ready")
        assert page.evaluate("document.querySelector('h1').innerText")=="Ljudsko tijelo.\nRazumjeti pokret."
        assert page.input_value("#query")==""
        assert page.get_attribute("#query","placeholder")=="Pretraži vježbe, mišiće, opremu ili vodiče"
        assert page.evaluate("""[...document.querySelectorAll('.journal-plate img')].every(i=>i.complete&&i.naturalWidth&&i.alt)""")
        assert all(any(name in url for url in requests) for name in ("Inter.ttf","PlayfairDisplay.ttf","DMMono-Regular.ttf"))
        assert not any(name in url for url in requests for name in ("assets/overview.png","assets/modules.png","ecorche.glb","atlas.bin.gz"))
        assert not any('exercises.json' in url for url in requests)
        expected={key for item in json.loads((ROOT/'data/exercises.json').read_bytes())['exercises'] for key in item['categories']}
        links=page.evaluate("()=>Array.from(document.querySelectorAll('#categories a'),a=>a.hash)")
        assert set(links)==set(page.evaluate('ids=>ids.map(categoryHash)',sorted(expected)))
        assert page.evaluate("getComputedStyle(document.querySelector('h1')).fontFamily.includes('Journal Playfair')")
        for width in (1440,1024,768,390,320):
            page.set_viewport_size({"width":width,"height":1080 if width>1000 else 850})
            for mode in ("light","dark"):
                theme(page,mode)
                for lang in ("hr","en"):
                    page.locator(f'button[lang="{lang}"]').click()
                    page.wait_for_function("(w)=>document.documentElement.scrollWidth<=w",arg=width)
                    assert page.evaluate("document.documentElement.lang")==lang
                    expected="rgb(249, 246, 240)" if mode=="light" else "rgb(23, 23, 21)"
                    assert page.evaluate("getComputedStyle(document.body).backgroundColor")==expected
                    columns=page.evaluate("getComputedStyle(document.querySelector('.journal-grid')).gridTemplateColumns.split(' ').length")
                    assert columns==(3 if width>1000 else 2 if width>640 else 1)
                    assert page.is_visible("#contextSearch") and page.is_visible(".journal-primary")
                    assert not page.locator("#overview [data-text]").evaluate_all("(nodes)=>nodes.some(n=>!n.textContent.trim())")
                    if args.screenshots and width in (1440,390) and lang=="hr":
                        args.screenshots.mkdir(parents=True,exist_ok=True)
                        page.evaluate("window.scrollTo(0,0)")
                        page.screenshot(path=args.screenshots/f"homepage-{width}-{mode}.png",full_page=True)
        print("Homepage typography, original anatomy assets, both themes/languages and 320 to 1440px responsive grid passed.")

        page.set_viewport_size({"width":1440,"height":1080})
        page.locator('button[lang="hr"]').click()
        # Search from the homepage with Enter and exercise the shared results.
        page.fill("#query","čučanj")
        page.locator("#query").press("Enter")
        page.wait_for_selector("#library")
        assert page.locator("#cards .card").count()>0
        assert page.input_value("#query")=="čučanj"
        assert page.evaluate("document.activeElement.id")== "query"
        assert page.evaluate("getComputedStyle(document.body).backgroundColor")=="rgb(23, 23, 21)"
        home(page)
        page.locator('button[lang="en"]').click()
        page.fill("#query","diaphragm")
        page.click("#contextSearch button")
        page.wait_for_selector("#breathingMatches")
        home(page)
        page.keyboard.press("Control+k")
        assert page.is_visible("#globalSearchPanel")
        page.fill("#globalQuery","knee pain")
        page.locator("#globalQuery").press("Enter")
        page.wait_for_selector("#painMatches")
        assert page.is_hidden("#globalSearchPanel")
        home(page)
        page.click("#find")
        page.keyboard.press("Escape")
        assert page.is_hidden("#globalSearchPanel") and page.evaluate("document.activeElement.id")=="find"
        print("Homepage and navigation search, bilingual exercises, guides, Enter and Escape passed.")

        # Follow every distinct homepage module/category link through the real router.
        destinations=page.locator("#banner a[href^='#'], #overview a[href^='#']").evaluate_all("(nodes)=>[...new Set(nodes.map(n=>n.getAttribute('href')))]")
        for destination in destinations:
            home(page)
            page.locator(f'#banner a[href="{destination}"], #overview a[href="{destination}"]').first.click()
            page.wait_for_function("(h)=>location.hash===h&&!document.body.classList.contains('home')",arg=destination)
            if destination=="#groups/atlas":
                page.wait_for_selector("#atlasList")
            elif destination=="#planner":
                page.wait_for_selector("#plannerWorkspace")
            elif destination=="#breathing":
                page.wait_for_selector("#respiratoryCanvas")
            elif destination=="#pain":
                page.wait_for_selector("#painTitle")
            elif destination=="#evidence":
                page.wait_for_selector("#evidenceQuery")
            elif destination=="#knowledge":
                page.wait_for_selector("#knowledge-strength")
            else:
                page.wait_for_selector("#library")
                if destination.startswith("#category/"):
                    assert page.input_value("#category")==destination.split("/")[1]
                elif destination in ("#flexibility","#stretching","#mobility","#stability","#endurance","#isometric"):
                    assert page.input_value("#category")==destination[1:]
                assert page.locator("#cards .card").count()>0
            assert page.is_hidden("#overview")
        home(page)
        assert page.request.get(base+"assets/ECORCHE-ATTRIBUTION.md").ok
        page.locator('#about a[href="#banner"]').click()
        assert page.is_visible("#overview")
        print(f"All {len(destinations)} distinct internal homepage destinations, credits and footer anchor passed.")

        # Existing header controls remain reachable by keyboard and touch-size layouts.
        trigger=page.locator('[data-nav-menu="anatomy"]')
        trigger.focus()
        page.keyboard.press("ArrowDown")
        assert page.is_visible("#mega-anatomy")
        page.keyboard.press("Escape")
        assert page.is_hidden("#mega-anatomy")
        assert page.evaluate("document.activeElement.dataset.navMenu")=="anatomy"
        assert page.evaluate("getComputedStyle(document.activeElement).outlineStyle")=="solid"
        page.set_viewport_size({"width":390,"height":850})
        page.click("#menu")
        assert page.is_visible("#primaryNav")
        page.click('[data-nav-menu="planner"]')
        page.click('#mega-planner a[href="#planner"]')
        page.wait_for_selector("#plannerWorkspace")
        assert page.is_hidden("#primaryNav")
        assert not errors,errors
        print("Keyboard focus, mobile menu and unchanged planner route passed; no browser errors.")
        browser.close()
finally:
    server.shutdown()
