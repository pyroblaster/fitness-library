"""Detailed atlas layer and mesh picking regression over HTTP."""
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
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
        page.on("console", lambda m: errors.append(m.text) if m.type=="error" and "404" not in m.text and "503" not in m.text else None)
        page.set_default_timeout(10000)
        def check_pick(key):
            # Read a visible pixel from the combined picking pass without selection highlighting.
            page.locator('#atlasStage canvas').scroll_into_view_if_needed()
            xy=page.evaluate("""()=>{
              const canvas=document.querySelector('#atlasStage canvas');
              const gl=canvas.getContext('webgl2');
              const rect=canvas.getBoundingClientRect();
              const code=atlas.chosen.id;
              atlas.chosen=null;
              atlas.isolate=false;
              const drag={clientX:rect.left+3,clientY:rect.top+3};
              canvas.dispatchEvent(new PointerEvent('pointerdown',{...drag,pointerId:1}));
              canvas.dispatchEvent(new PointerEvent('pointerup',{...drag,pointerId:1}));
              const w=canvas.width,h=canvas.height,buf=new Uint8Array(w*h*4);
              gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);
              const hit=i=>buf[4*i]+256*buf[4*i+1]===code;
              for(let i=0;i<w*h;i++){
                if(hit(i)&&hit(i+4)&&hit(i-4)&&hit(i-4*w)&&hit(i+4*w))
                  return [(i%w+.5)*rect.width/w,(h-Math.floor(i/w)-.5)*rect.height/h];
              }
            }""")
            assert xy,key
            page.evaluate('atlas.chosen=null')
            page.locator('#atlasStage canvas').click(position=dict(x=xy[0],y=xy[1]))
            assert page.evaluate('atlas.chosen[atlasTissue(atlas.chosen)]')==key

        requests = []
        page.on('request', lambda r: requests.append(r.url) if 'atlas-bones.bin.gz' in r.url else None)
        lig_requests = []
        page.on('request', lambda r: lig_requests.append(r.url) if 'atlas-ligaments.bin.gz' in r.url else None)
        page.goto(base+'#groups/atlas')
        page.wait_for_function("document.querySelector('#atlasBones')?.disabled===false")
        assert not requests
        for width, lang in [(1440,'hr'),(390,'en')]:
            page.set_viewport_size(dict(width=width,height=890))
            if lang=='en':
                page.click('button[lang="en"]')
                page.click('#themeToggle')
                page.wait_for_function("document.querySelector('#atlasBones')?.disabled===false")
            assert page.inner_text('[data-tissue=bone]')==('Kosti' if lang=='hr' else 'Bones')
            page.click('[data-tissue=bone]')
            page.wait_for_function("atlasLayers.bone.entries.at(-1).center!==undefined")
            assert page.locator('#atlasList button').count()==210
            page.locator('#atlasBoneOpacity').press('Home')
            assert not page.is_checked('#atlasBones')
            page.locator('#atlasBoneOpacity').press('End')
            assert page.is_checked('#atlasBones')
            if lang=='hr':
                assert not lig_requests
            page.click('[data-source-id="bone.femur.l"]')
            prior=page.evaluate('atlas.chosen.id')
            page.check('#atlasLigaments')
            page.wait_for_function('atlasLayers.ligament.entries.at(-1).center!==undefined')
            assert page.evaluate('atlas.chosen.id')==prior
            page.locator('#atlasLigamentOpacity').press('Home')
            assert not page.is_checked('#atlasLigaments')
            assert page.evaluate('atlas.chosen.id')==prior
            page.locator('#atlasLigamentOpacity').press('End')
            page.locator('#atlasLigamentOpacity').press('ArrowLeft')
            assert page.input_value('#atlasBoneOpacity')=='100'
            page.click('[data-tissue=ligament]')
            assert page.locator('#atlasList button').count()==234
            page.fill('#atlasQuery','atfl')
            assert page.locator('#atlasList button').count()==1
            page.fill('#atlasQuery','')
            for key in ['ligament.anterior-talofibular-ligament.r',
                        'ligament.calcaneofibular-ligament.r','ligament.anterior-cruciate-ligament.l']:
                page.click('[data-source-id="'+key+'"]')
                tissue='Ligament'
                assert tissue in page.inner_text('#atlasTag')
                assert tissue in page.inner_text('#atlasSelection')
                assert not page.locator('#mate').count()
                page.click('#focus')
                page.click('#isolate')
                assert page.evaluate('atlas.isolate && atlas.chosen.ligament')==key
                check_pick(key)
                page.uncheck('#atlasBones')
                assert page.evaluate('atlas.chosen.ligament')==key
                page.check('#atlasBones')
                assert page.evaluate('atlas.chosen.ligament')==key
                page.click('#full')
                page.click('#atlasReset')
                assert not page.evaluate('atlas.isolate')
            page.uncheck('#atlasLigaments')
            page.click('[data-tissue=bone]')
            for key in ['bone.vertebra-t6','bone.humerus.r','bone.femur.l']:
                page.click('[data-source-id="'+key+'"]')
                page.click('#focus')
                page.click('#isolate')
                assert page.evaluate('atlas.isolate && atlas.chosen.bone')==key
                check_pick(key)
                page.click('#full')
                page.click('#atlasReset')
                assert not page.evaluate('atlas.isolate')
            page.check('#atlasLigaments')
            assert page.evaluate('atlas.chosen.bone')==key
            page.uncheck('#atlasLigaments')
            assert page.evaluate('atlas.chosen.bone')==key
            page.uncheck('#atlasBones')
            for layer in ('muscle','tendon'):
                page.click('[data-tissue="'+layer+'"]')
                page.locator('#atlasList button').first.click()
                assert page.evaluate('atlasTissue(atlas.chosen)')==layer
                page.check('#atlasBones')
                page.check('#atlasLigaments')
                assert page.evaluate('atlasTissue(atlas.chosen)')==layer
                page.click('#isolate')
                assert page.evaluate('atlas.isolate && atlasTissue(atlas.chosen)')==layer
                page.click('#full')
                page.uncheck('#atlasLigaments')
                page.uncheck('#atlasBones')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert len(lig_requests)==len(requests)==1
        page.route("**/atlas-bones.bin.gz",lambda route:route.fulfill(status=503))
        page.goto(base+'?missing#groups/atlas')
        page.wait_for_function("document.querySelector('#atlasBones')?.disabled===false")
        page.check('#atlasBones')
        page.wait_for_function("document.querySelector('#atlasBoneStatus').textContent===at('boneError')")
        assert not page.is_checked('#atlasBones')
        page.click('[data-tissue=muscle]')
        page.locator('#atlasList button').first.click()
        assert page.evaluate('atlasTissue(atlas.chosen)')=='muscle'
        page.unroute("**/atlas-bones.bin.gz")
        page.route("**/atlas-ligaments.bin.gz",lambda route:route.fulfill(status=503))
        page.goto(base+'?missing-ligament#groups/atlas')
        page.wait_for_function("document.querySelector('#atlasLigaments')?.disabled===false")
        page.click('[data-tissue=bone]')
        page.click('[data-source-id="bone.humerus.r"]')
        page.check('#atlasLigaments')
        page.wait_for_function("document.querySelector('#atlasLigamentStatus').textContent===at('ligamentError')")
        assert page.evaluate("atlas.chosen.bone==='bone.humerus.r'&&atlasLayers.bone.visible")
        assert not page.is_checked('#atlasLigaments')
        page.unroute("**/atlas-ligaments.bin.gz")
        requests.clear()
        lig_requests.clear()
        page.add_init_script("""const context=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(t,...a){return t.includes('webgl')?null:context.call(this,t,...a)}""")
        page.goto(base+'?nogl#groups/atlas')
        page.wait_for_function("document.querySelector('#atlasStage [role=status]')?.textContent===at('unavailable')")
        page.click('[data-tissue=bone]')
        page.click('[data-source-id="bone.humerus.r"]')
        assert page.is_disabled('#atlasBones') and not requests
        assert 'Humerus' in page.inner_text('#atlasSelection')
        assert page.is_disabled("#atlasLigaments") and not lig_requests
        assert not errors,errors
        print("Ligament and bone layer selection, opacity, camera, soft tissues, HR/EN, mobile and missing WebGL passed")
        browser.close()
finally:
    server.shutdown()
