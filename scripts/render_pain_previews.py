"""Regenerate the pain-map views using the existing transparent 3D atlas."""
import base64
import functools
import http.server
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
server = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
)
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True)
        page = browser.new_page(viewport={"width": 1200, "height": 900}, reduced_motion="reduce")
        page.route("https://**", lambda route: route.abort())
        page.goto(f"http://127.0.0.1:{server.server_port}/#library")
        page.wait_for_function("()=>data.length>0")
        page.evaluate("""async()=>{
          const host=document.createElement('div');
          host.style.cssText='position:fixed;top:0;left:0;width:360px;height:640px';
          document.body.append(host);
          explore.muscle='unselected';explore.tendons=false;explore.exercise=null;explore.zoom=1;
          await body3D.mount(host);
          host.querySelector('canvas').style.cssText='width:360px;height:640px;display:block';
        }""")
        for side in ("front", "rear"):
            encoded = page.evaluate("""async side=>{
              body3D.face(side);
              await new Promise(resolve=>requestAnimationFrame(()=>{
                const cv=document.createElement('canvas');cv.width=360;cv.height=640;
                cv.getContext('2d').drawImage(document.querySelector('#body3d'),0,0,360,640);
                window.painCapture=cv.toDataURL('image/webp',.94).split(',')[1];
                resolve();
              }));
              return window.painCapture;
            }""", side)
            (ROOT / "assets/pain" / f"{side}.webp").write_bytes(base64.b64decode(encoded))
        browser.close()
        print("Rendered transparent front and rear pain-map views")
finally:
    server.shutdown()
