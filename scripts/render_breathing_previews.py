"""Render breathing position thumbnails and the respiratory overview locally.

Requires Playwright and Edge for development; run after building the meshes.
"""
import base64
import functools
import http.server
import json
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
records = json.loads((ROOT / "data/breathing.json").read_text(encoding="utf-8"))["exercises"]
output = ROOT / "assets/breathing"
output.mkdir(exist_ok=True)

class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def copyfile(self, source, outputfile):
        try:
            super().copyfile(source, outputfile)
        except (BrokenPipeError, ConnectionResetError):
            pass

server = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(QuietHandler, directory=ROOT)
)
threading.Thread(target=server.serve_forever, daemon=True).start()
CAPTURE = """([dual,amount])=>{
  const source=document.querySelector('#breathPose #movement');
  const cv=document.createElement('canvas');cv.width=810;cv.height=450;
  const width=dual?405:810;
  source.style.width=width+'px';source.style.height='450px';source.style.maxWidth='none';
  const ctx=cv.getContext('2d');ctx.fillStyle='#0e1319';ctx.fillRect(0,0,810,450);
  const paint=(value,x)=>{movement.previewFrame(.35,value);ctx.drawImage(source,x,0,width,450);};
  if(dual){paint(0,0);paint(1,405);}else paint(amount,0);
  source.removeAttribute('style');
  return cv.toDataURL('image/webp',.94).split(',')[1];
}"""
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel="msedge",headless=True)
        page=browser.new_page(viewport={"width":1440,"height":960},reduced_motion="reduce")
        page.route("https://**",lambda route:route.abort())
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(f"http://127.0.0.1:{server.server_port}/#breathing")
        page.wait_for_selector("#respiratoryCanvas",timeout=30000)
        invalid=page.evaluate("""(records)=>records.flatMap(e=>{
          for(let i=0;i<24;i++){
            const pose=motionPose(e.pose.id,i/24,e.pose.variant);
            if(pose.bones.length!==256||!pose.bones.every(Number.isFinite)||!pose.props.flat(Infinity).every(Number.isFinite))return [e.id];
          }return [];
        })""",records)
        assert not invalid,invalid
        page.wait_for_selector("#breathPose #movement",timeout=30000)
        for exercise in records:
            page.evaluate("(id)=>{location.hash='breathing/'+id;}",exercise["id"])
            page.wait_for_function("(name)=>document.querySelector('#breathCurrentTitle')?.textContent===name",arg=exercise["name"]["hr"])
            page.wait_for_selector("#breathPose #movement",timeout=30000)
            moving=exercise["movement"]!="none"
            dual=moving and exercise["pose"]["variant"]["position"] in ("stand","seat")
            encoded=page.evaluate(CAPTURE,[dual,1 if moving else 0])
            (ROOT/exercise["preview"]).write_bytes(base64.b64decode(encoded))
        page.evaluate("()=>{location.hash='breathing/supine-diaphragm';}")
        page.wait_for_selector("#respiratoryCanvas",timeout=30000)
        page.wait_for_function("(name)=>document.querySelector('#breathCurrentTitle')?.textContent===name",arg=records[0]["name"]["hr"])
        page.wait_for_selector("#respiratoryCanvas",timeout=30000)
        encoded=page.evaluate("""()=>{
          const source=document.querySelector('#respiratoryCanvas');
          source.style.width='450px';source.style.height='450px';
          breathingAnatomy.setMode('overview');breathingAnatomy.setAngle(12);
          breathingAnatomy.update({volume:.75,direction:1,progress:.6,emphasis:'relaxed'});
          const cv=document.createElement('canvas');cv.width=cv.height=450;
          cv.getContext('2d').drawImage(source,0,0,450,450);
          source.removeAttribute('style');
          return cv.toDataURL('image/webp',.94).split(',')[1];
        }""")
        (output/"overview.webp").write_bytes(base64.b64decode(encoded))
        assert not errors,errors
        browser.close()
        print(f"Rendered {len(records)} breathing positions and the respiratory overview")
finally:
    server.shutdown()
