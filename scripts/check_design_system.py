"""Verify the shared Sports Science Journal design under a GitHub Pages-style repository path.

Development only. Requires Playwright and Edge. Pass --screenshots to save
module screenshots in both themes.
"""
import argparse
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


server=http.server.ThreadingHTTPServer(
    ("127.0.0.1",0),functools.partial(RepoHandler,directory=ROOT))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f"http://127.0.0.1:{server.server_port}/fitness-library/"
routes=[
    ("home","#overview",""),
    ("library","#library","exercises"),
    ("category/strength","#library","exercises"),
    ("category/hypertrophy","#library","exercises"),
    ("mobility","#library","exercises"),
    ("flexibility","#library","exercises"),
    ("stretching","#library","exercises"),
    ("stability","#library","exercises"),
    ("isometric","#library","exercises"),
    ("endurance","#library","exercises"),
    ("muscle/chest","#library","exercises"),
    ("groups/muscles/chest","#region","anatomy"),
    ("groups/tendons","#region","anatomy"),
    ("groups/atlas","#atlasList","anatomy"),
    ("sports/poledance","#library","sports"),
    ("breathing","#respiratoryCanvas","guides"),
    ("pain/low-back","#painTitle","guides"),
    ("planner","#plannerWorkspace","planner")
]
captures={"home","library","groups/muscles/chest","groups/atlas","sports/poledance","breathing","pain/low-back","planner"}


def mode(page,value):
    if page.evaluate("document.documentElement.dataset.theme")!=value:
        page.click("#themeToggle")


def language(page,value):
    if page.evaluate("document.documentElement.lang")!=value:
        page.locator(f'button[lang="{value}"]').click()


def header_signature(page):
    return page.evaluate("""()=>{
      const style=e=>getComputedStyle(e);
      const header=document.querySelector('#siteHeader'),bar=document.querySelector('.topbar');
      const brand=document.querySelector('.brand'),button=document.querySelector('[data-nav-menu]'),action=document.querySelector('#themeToggle');
      return [style(header).backgroundColor,style(header).borderBottomColor,style(bar).paddingInlineStart,
        style(bar).gap,style(bar).maxWidth,style(brand).fontFamily,style(brand).fontSize,style(button).fontFamily,
        style(button).fontSize,style(button).borderRadius,style(action).borderRadius,style(action).backgroundColor,
        style(action).width];
    }""")


def capture(page,name):
    if not args.screenshots:return
    args.screenshots.mkdir(parents=True,exist_ok=True)
    page.evaluate("document.fonts.ready")
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path=args.screenshots/f"{name}.png",animations="disabled")


def contrast(page):
    return page.evaluate("""()=>{
      const css=getComputedStyle(document.documentElement);
      const luminance=name=>{
        const color=css.getPropertyValue(name).trim().replace('#','');
        const rgb=(color.length===3?color.split('').map(c=>c+c).join(''):color).match(/../g).slice(0,3).map(n=>parseInt(n,16)/255);
        return rgb.map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
      };
      return [['--text','--bg'],['--muted','--bg'],['--accent','--bg'],['--on-accent','--accent'],
        ['--warning-text','--warning-bg'],['--danger-text','--danger-bg']].map(([a,b])=>{
          const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
      });
    }""")


try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel=args.channel,headless=True)
        context=browser.new_context(viewport={"width":1440,"height":960},reduced_motion="reduce")
        context.route("https://**",lambda route:route.abort())
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(base+"#home")
        page.wait_for_function("data.length>0")
        # For each route test actual theme switching and localization at desktop,
        # tablet and phone sizes. The header's visual design must always match home.
        for width in (1440,768,390):
            page.set_viewport_size({"width":width,"height":960 if width>900 else 850})
            for theme in ("light","dark"):
                page.goto(base+"#home")
                page.wait_for_selector("#overview")
                mode(page,theme)
                for lang in ("hr","en"):
                    language(page,lang)
                    page.evaluate("document.fonts.ready")
                    signature=header_signature(page)
                    expected="rgb(249, 246, 240)" if theme=="light" else "rgb(23, 23, 21)"
                    assert min(contrast(page))>=4.5,contrast(page)
                    for route,selector,group in routes:
                        page.goto(base+"#"+route)
                        page.wait_for_selector(selector,timeout=30000)
                        page.wait_for_function("(w)=>document.documentElement.scrollWidth<=w",arg=width)
                        assert page.evaluate("getComputedStyle(document.body).backgroundColor")==expected,(width,theme,lang,route)
                        assert page.evaluate("getComputedStyle(document.body).fontFamily.includes('Journal Inter')")
                        assert page.evaluate("getComputedStyle(document.querySelector('h1')).fontFamily.includes('Journal Playfair')")
                        assert header_signature(page)==signature,(route,theme,lang,header_signature(page),signature)
                        active=page.locator('[data-nav-menu][aria-current="true"]')
                        assert (active.get_attribute("data-nav-menu") if active.count() else "")==group
                        assert page.locator(".brand").get_attribute("aria-current")==("page" if route=="home" else None)
                        assert page.evaluate("document.documentElement.lang")==lang
                        if route in captures and lang=="en" and width in (1440,390):
                            if route=="groups/atlas":
                                page.wait_for_selector("#atlasStage canvas",timeout=30000)
                                page.wait_for_selector("#atlasStage > [role=status]",state="hidden",timeout=30000)
                            capture(page,f"{route.replace('/','-')}-{width}-{theme}")
                    page.goto(base+"#home")
                    page.wait_for_selector("#overview")
        print("Shared palette, editorial type, identical header, active navigation, accessible palette contrast and 18 routes at 1440/768/390px in both themes/languages passed.")

        # Actual filter and dialog controls, plus the compact planner tools.
        page.set_viewport_size({"width":1440,"height":960})
        language(page,"en")
        mode(page,"light")
        page.goto(base+"#library")
        page.wait_for_selector("#cards .card")
        page.select_option("#category","strength")
        page.fill("#query","floor press")
        page.locator('[data-id="floor-press"]').click()
        page.wait_for_selector("#exerciseDialog[open]")
        page.wait_for_selector("#movement")
        assert page.evaluate("getComputedStyle(document.querySelector('dialog[open]')).backgroundColor")=="rgb(249, 246, 240)"
        assert page.evaluate("getComputedStyle(document.querySelector('dialog[open] h2')).fontFamily.includes('Journal Playfair')")
        capture(page,"exercise-detail-1440-light")
        page.keyboard.press("Escape")
        page.goto(base+"#groups/muscles/chest")
        page.wait_for_selector("#region")
        page.click('[data-mode="2"]')
        page.wait_for_selector("#figures svg")
        page.select_option("#region","quadriceps")
        page.click("#larger")
        page.click('[data-mode="3"]')
        page.wait_for_selector("#body3d")
        page.click("#larger")
        page.click("#reset3d")
        page.goto(base+"#groups/atlas")
        page.wait_for_selector("#atlasStage canvas",timeout=30000)
        page.wait_for_selector("#atlasStage > [role=status]",state="hidden",timeout=30000)
        page.click('[data-tissue="tendon"]')
        page.fill("#atlasQuery","Achilles")
        page.wait_for_selector("#atlasList button")
        page.locator("#atlasList button").first.click()
        page.click("#focus")
        page.click("#atlasPan")
        assert page.get_attribute("#atlasPan","aria-pressed")=="true"
        page.click("#atlasReset")
        page.goto(base+"#planner")
        page.wait_for_selector("#plannerWorkspace")
        page.fill("#plannerPickerQuery","floor press")
        page.click('[data-add-id="floor-press"]')
        page.fill('[data-entry="0"][data-set="0"][data-value="r"]',"10")
        page.fill('[data-entry="0"][data-set="0"][data-value="w"]',"12.5")
        page.click('[data-action="set-add"][data-entry="0"]')
        assert page.inner_text("#plannerVolume")=="250 kg·rep"
        page.click('.sequence-toolbar [data-seq-action="create"]')
        page.fill("#sequenceName","Mobility")
        page.fill("#sequenceSearch","ankle rock")
        page.click('[data-seq-action="step-add"][data-exercise="ankle-rock"]')
        page.locator('#sequenceSteps [data-key="d"]').fill("30")
        page.click("#sequenceSave")
        page.locator('[data-seq-action="insert"]').first.click()
        assert page.locator(".sequence-card").count()==1
        page.locator('#sequencePanel [data-seq-action="close"]').click()
        capture(page,"planner-mixed-1440-light")
        mode(page,"dark")
        page.set_viewport_size({"width":390,"height":850})
        page.click("#plannerAnalysis")
        page.wait_for_selector("#analysisMap2d")
        capture(page,"analysis-390-dark")
        page.click("#plannerWorkoutTab")
        assert page.is_visible("#plannerWorkspace")
        saved=page.evaluate("JSON.parse(localStorage.getItem('fitness.planner.v1'))")
        assert len(saved["ex"])==2 and len(saved["defs"])==1
        assert not errors,errors
        print("Exercise details, filters, 2D/3D atlas controls, sequence planner, mobile analysis and saved draft passed.")
        browser.close()
finally:
    server.shutdown()
