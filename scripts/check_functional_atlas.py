"""Right foot regional graph, pose and browser checks."""
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
import gzip
import hashlib

catalogue = json.loads((ROOT/"data/functional-atlas.json").read_text(encoding="utf-8"))
manifest = json.loads((ROOT/"data/atlas-ankle.json").read_text(encoding="utf-8"))
raw = gzip.decompress((ROOT/"assets/atlas-ankle.bin.gz").read_bytes())
assert hashlib.sha256(raw).hexdigest()==manifest["sha256"]
assert (ROOT/"assets/CC-BY-SA-4.0.txt").is_file()
graph = catalogue["structures"]
assert {p["id"] for p in manifest["parts"]}=={k for k,v in graph.items() if v["type"]!="joint"}
exercises = {e["id"] for e in json.loads((ROOT/"data/exercises.json").read_text(encoding="utf-8"))["exercises"]}
for key,entry in graph.items():
    assert key==entry["id"] and entry["sources"]
    assert set(entry["sources"])<=catalogue["sources"].keys()
    assert all(key in graph[n]["links"] for n in entry["links"])
    assert all(entry["name"][lang] for lang in ("hr","en","latin"))
for m in catalogue["movements"]:
    assert m["joint"] in graph and set(m["exercises"])<=exercises
    assert set(m["sources"])<=catalogue["sources"].keys()
    assert all(k in graph for ids in m["roles"].values() for k in ids)
    assert all(m[key][lang] for key in ("description","name") for lang in ("hr","en"))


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
        page = browser.new_page(viewport={"width": 1440, "height": 900}, reduced_motion="reduce", has_touch=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda m: errors.append(m.text) if m.type=="error" and "404" not in m.text else None)
        page.set_default_timeout(10000)
        page.goto(base+"#groups/functional")
        page.wait_for_selector("#fa-host canvas")
        def selected(key, lang):
            title = graph[key]["name"][lang]
            assert page.input_value("#fa-list")==key
            assert page.inner_text("#fa-profile h2")==title
            assert title in page.inner_text('#fa-roles [data-role="selected"]')
            assert page.inner_text('#fa-list option:checked').startswith("✓ ")
            assert page.evaluate("""key=>[...document.querySelectorAll('.fa-region [data-pick]')].every(b=>
              b.getAttribute('aria-pressed')===String(b.dataset.pick===key))""",key)
            assert page.evaluate("""()=>[...document.querySelectorAll('#fa-profile [data-motion]')].every(b=>
              b.getAttribute('aria-pressed')===String(b.dataset.motion===document.querySelector('#fa-motion').value))""")

        selected("fhl","hr")
        page.fill('#fa-search','atfl')
        selected("fhl","hr")
        page.press('#fa-search','Enter')
        selected("atfl","hr")
        assert page.locator('#fa-roles [aria-pressed=true]').first.evaluate(
            "b=>getComputedStyle(b,'::before').content.includes('✓')")
        assert page.locator('#fa-roles [data-pick="atfl"][aria-pressed=true]').count()
        page.select_option('#fa-list','fhl')
        page.locator('#fa-profile [data-pick="fhlT"]').press('Enter')
        selected("fhlT","hr")
        page.locator('#fa-roles [data-pick="fhl"]').press('Space')
        selected("fhl","hr")
        page.locator('#fa-profile [data-pick="fhlT"]').click()
        page.select_option('#fa-motion','plantar')
        selected("fhlT","hr")
        page.click('button[lang="en"]')
        page.wait_for_selector("#fa-host canvas")
        selected("fhlT","en")
        assert page.input_value('#fa-motion')=='plantar'
        page.click('#themeToggle')
        selected("fhlT","en")
        page.click('button[lang="hr"]')
        page.wait_for_selector("#fa-host canvas")
        page.click('#themeToggle')
        selected("fhlT","hr")
        page.select_option('#fa-list','fhl')
        assert "Dugi" in page.inner_text("#fa-profile")
        assert page.input_value("#fa-phase") == "0"
        page.locator("#fa-host canvas").press("ArrowLeft")
        page.click(".fa-stage .anatomy-fullscreen")
        page.wait_for_function("document.fullscreenElement||document.querySelector('.fa-stage.anatomy-expanded')")
        page.click(".fa-stage .anatomy-fullscreen")
        page.click("#fa-focus")
        page.click("#fa-sole")
        page.click("#fa-reset")
        page.click("#fa-solo")
        page.click("#fa-solo")
        page.click("#fa-play")
        page.wait_for_function("document.querySelector('#fa-phase').value>0")
        page.click("#fa-play")
        page.select_option("#fa-speed","2")
        page.click('button[lang="en"]')
        page.wait_for_selector("#fa-host canvas")
        page.click("#themeToggle")
        assert "Flexor hallucis longus" in page.inner_text("#fa-profile")
        page.evaluate("""async()=>{
          const mesh=await functionalScene.asset(),rig=motionPose.footRig(mesh.parts,mesh.points.slice());
          const db=await loadJSON('functional-atlas');
          const neutral=rig.deform('ankle',0).slice();
          for(const m of db.movements){
            const v=rig.deform(m.rig,m.illustration);
            const moves=id=>mesh.parts.filter(p=>p.id===id).some(p=>v.subarray(3*p.first,3*(p.first+p.size)).some((x,i)=>Math.abs(x-neutral[i+3*p.first])>1e-6));
            if(moves('tibia')||moves('fibula')||!moves('distal')||!moves('fhlT')||!moves('ehlT'))throw Error(m.id);
            if(moves('heel')!==['ankle','hindfoot'].includes(m.rig)||moves('talus')!==(m.rig==='ankle')||moves('proximal')===(m.rig==='ip'))throw Error('pivot '+m.id);
          }
        }""")
        for motion in catalogue["movements"]:
            page.select_option("#fa-motion",motion["id"])
            page.locator("#fa-phase").press("End")
            assert page.input_value("#fa-phase")=="100"
            assert page.inner_text("#fa-angle")==str(abs(motion["illustration"]))+"°"
        page.locator("#fa-search").fill("fibula")
        page.locator("#fa-search").press("Enter")
        assert page.input_value("#fa-list")=="fibula"
        page.locator('#fa-profile [data-pick="fhl"]').click()
        page.locator('#fa-profile [data-pick="fhlT"]').click()
        selected('fhlT','en')
        page.click("#fa-focus")
        page.evaluate("""async()=>{
          const db=await loadJSON('functional-atlas');
          const list=document.querySelector('#fa-list');
          for(const [key,x] of Object.entries(db.structures)){
            list.value=key;
            list.dispatchEvent(new Event('change'));
            if(list.value!==key||!document.querySelector('#fa-profile h2').textContent.includes(x.name.en))throw Error(key);
          }
        }""")
        page.set_viewport_size({"width":390,"height":844})
        page.click("#fa-sole")
        page.locator('#fa-joints button').first.click()
        selected("ankle","en")
        assert page.locator('#fa-joints [aria-pressed=true]').count()==1
        page.select_option('#fa-motion','ip-flex')
        selected("ankle","en")
        page.locator('#fa-joints button').first.click()
        for layer in ('muscle','tendon','ligament'):
            page.locator(f'[data-layer="{layer}"]').uncheck()
        canvas=page.locator('#fa-host canvas')
        canvas.scroll_into_view_if_needed()
        page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))")
        box=canvas.bounding_box()
        for x,y in ((.5,.5),(.5,.56),(.55,.46),(.48,.57)):
            canvas.tap(position={"x":box["width"]*x,"y":box["height"]*y})
            if page.input_value('#fa-list')!='ankle':
                break
        hit=page.input_value('#fa-list')
        assert graph[hit]['type']=='bone'
        selected(hit,'en')
        for layer in ('muscle','tendon','ligament'):
            page.locator(f'[data-layer="{layer}"]').check()
        page.locator('[data-layer="ligament"]').uncheck()
        page.locator('[data-alpha="ligament"]').press("End")
        page.click("#fa-in")
        page.click("#fa-out")
        assert page.evaluate("document.documentElement.scrollWidth<=390")
        page.click("#fa-back")
        page.wait_for_selector("#atlasSelection")
        page.evaluate("atlasSelect(atlas.items.find(i=>i.name.includes('Flexor hallucis longus')&&i.side==='right'&&!i.tendon))")
        page.click('#atlasSelection a[href$="/functional/fhl"]')
        page.wait_for_selector("#fa-host canvas")
        selected('fhl','en')
        page.add_init_script("""const context=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:context.call(this,type,...args)};""")
        page.goto(base+"?fallback#groups/functional/atfl")
        page.wait_for_selector("#fa-host canvas")
        assert page.locator("#fa-host canvas").evaluate("c=>!!c.getContext('2d')")
        selected("atfl","en")
        page.locator("#fa-phase").press("ArrowRight")
        assert not errors,errors
        print("Regional data, pivots, controls, HR/EN, reduced motion, fallback and mobile passed")
        browser.close()
finally:
    server.shutdown()
