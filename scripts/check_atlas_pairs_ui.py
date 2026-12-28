"""Task 09 · single and bilateral Detailed Atlas selection over HTTP."""
import functools
import json
import http.server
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
        page = browser.new_page(viewport={"width":1440,"height":920}, has_touch=True, reduced_motion="reduce")
        page.set_default_timeout(12000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(base+'#groups/atlas')
        page.wait_for_function("document.querySelector('#atlasBones')?.disabled===false")

        def choose(key):
            page.locator(f'#atlasList [data-source-id="{key}"]').click()

        def verify(*keys):
            pressed = page.locator('#atlasList [aria-pressed=true]').evaluate_all(
                'rows=>rows.map(r=>r.dataset.sourceId)')
            assert sorted(pressed)==sorted(map(str,keys)),(keys,pressed)
            assert set(page.evaluate('atlasSelected().map(atlasKey)'))==set(keys)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

        def verify_pixels():
            # Read the actual picking framebuffer immediately after a pointer release.
            # In isolation every non-background pixel must belong to the requested set.
            assert page.evaluate('atlas.isolate')
            page.locator('#atlasStage canvas').scroll_into_view_if_needed()
            result=page.evaluate("""()=>{
              const el=document.querySelector('#atlasStage canvas'),gl=el.getContext('webgl2');
              const r=el.getBoundingClientRect();
              const drag={clientX:r.left+1,clientY:r.top+1,pointerId:1};
              el.dispatchEvent(new PointerEvent('pointerdown',drag));
              el.dispatchEvent(new PointerEvent('pointerup',drag));
              const buf=new Uint8Array(el.width*el.height*4),hits=new Set();
              gl.readPixels(0,0,el.width,el.height,gl.RGBA,gl.UNSIGNED_BYTE,buf);
              for(let i=0;i<buf.length;i+=4){
                const code=buf[i]+256*buf[i+1];
                if(code)hits.add(code);
              }
              return [[...hits],atlasSelected().map(p=>p.id),gl.getError()];
            }""")
            assert set(result[0])==set(result[1]) and result[2]==0,result

        for width,lang in [(1440,'hr'),(390,'en')]:
            page.set_viewport_size(dict(width=width,height=890))
            if lang=='en':
                page.click('button[lang="en"]')
                page.click('#themeToggle')
                page.wait_for_function("document.querySelector('#atlasBones')?.disabled===false")
            page.click('[data-tissue=muscle]')
            page.fill('#atlasQuery','long head of biceps brachii')
            choose(325)
            both=page.locator('[data-pick-side=both]')
            assert both.inner_text()==('Obje strane' if lang=='hr' else 'Both sides')
            both.press('Enter')
            assert page.locator('#atlasPair [aria-pressed=true]').count()==1
            assert page.evaluate('atlas.items.filter(x=>x.opposite).length')==1096
            assert page.evaluate('atlas.items.filter(x=>x.central).length')==47
            verify(325,327)
            page.click('#isolate')
            verify_pixels()
            page.select_option('#atlasArea','upper')
            verify(325,327)
            page.select_option('#atlasArea','')
            right=page.locator('[data-pick-side=right]')
            right.press('Space')
            verify(327)
            verify_pixels()
            page.select_option('#atlasSide','left')
            verify(325)
            both.tap()
            verify(325,327)
            assert page.input_value('#atlasSide')==''
            page.fill('#atlasQuery','short head of biceps brachii')
            assert page.evaluate('[325,327].includes(atlas.chosen.id)')
            assert page.locator('#atlasList button[aria-pressed=true]').count()==0
            page.fill('#atlasQuery','long head of biceps brachii')
            verify(325,327)
            page.click('#mate')
            verify(326,328)
            verify_pixels()
            if lang=='hr':
                page.click('button[lang="en"]')
                page.wait_for_function("document.querySelector('#atlasBones')?.disabled===false")
                verify(326,328)
                assert page.get_attribute('#isolate','aria-pressed')=='true'
                page.click('button[lang="hr"]')
                page.wait_for_function("document.querySelector('#atlasBones')?.disabled===false")
                verify(326,328)
            page.click('#full')
            page.click('[data-tissue=bone]')
            choose('bone.femur.r')
            both.click()
            page.wait_for_function('!!atlasLayers.bone.vao')
            page.click('#focus')
            verify('bone.femur.l','bone.femur.r')
            page.click('#isolate')
            verify_pixels()
            page.click('#full')
            choose('bone.body-of-sternum')
            verify('bone.body-of-sternum')
            assert page.is_hidden('#atlasPair')
            assert page.evaluate("document.querySelector('#atlasSelection').textContent.includes(at('soloStructure'))")
            page.click('#isolate')
            verify_pixels()
            page.click('#full')
            page.click('[data-tissue=ligament]')
            choose('ligament.anterior-talofibular-ligament.r')
            page.wait_for_function('!!atlasLayers.ligament.vao')
            both.tap()
            page.click('#isolate')
            verify('ligament.anterior-talofibular-ligament.r','ligament.anterior-talofibular-ligament.l')
            verify_pixels()
            page.click('#full')
            page.click('[data-tissue=muscle]')
            choose(253)
            assert page.get_attribute('[data-pick-side=left]','aria-pressed')=='true'
            both.click()
            verify(253,254)
            choose(109)
            assert page.is_hidden('#atlasPair')
            verify(109)

        # An asymmetric link must never cause a name-only fallback.
        broken=json.loads((ROOT/'data/atlas-pairs.json').read_text(encoding='utf8'))
        next(x for x in broken['entries'] if x['id']==327)['counterpartId']=326
        page.route('**/data/atlas-pairs.json',lambda route:route.fulfill(json=broken))
        page.goto(base+'?conflict#groups/atlas')
        page.wait_for_function("document.querySelector('#atlasBones')?.disabled===false")
        page.click('[data-tissue=muscle]')
        choose(325)
        assert page.is_hidden('#atlasPair')
        verify(325)
        page.unroute('**/data/atlas-pairs.json')

        page.route('**/data/atlas-pairs.json',lambda r:r.fulfill(status=503))
        page.goto(base+'?missing-index#groups/atlas')
        page.wait_for_function("document.querySelector('#atlasBones')?.disabled===false")
        page.click('[data-tissue=muscle]')
        choose(325)
        assert page.is_hidden('#atlasPair')
        assert page.evaluate("document.querySelector('#atlasSelection').textContent.includes(at('noPeer'))")
        verify(325)
        assert not errors,errors
        print('Paired and central picking, focus, isolation, side filters, keyboard, touch, HR/EN, mobile and missing index passed')
        browser.close()
finally:
    server.shutdown()
