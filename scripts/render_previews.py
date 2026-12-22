"""Render variant previews using the actual browser WebGL exercise player.

Development-only tool: install Playwright and an Edge/Chromium browser first.
Run from the repository root. No browser automation dependency ships with the site.
"""
import argparse
import base64
import functools
import http.server
import json
from pathlib import Path
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--channel", default="msedge", help="Playwright browser channel")
parser.add_argument("--original", action="store_true", help="Render only the original demonstrations")
parser.add_argument("--missing", action="store_true", help="Skip previews that exist")
parser.add_argument("--match", action="append", default=[], help="Only render IDs containing one of these strings (repeatable)")
args = parser.parse_args()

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
records = json.loads((ROOT / "data/exercises.json").read_text(encoding="utf-8"))["exercises"]
variants = [e for e in records if (not args.match or any(part in e["id"] for part in args.match))
            and (not args.original or "variant" not in e["media"]["animation"])]

CAPTURE = """([phase,dual,portrait])=>{
  const range=document.querySelector('#phase'),source=document.querySelector('#movement');
  const cv=document.createElement('canvas');
  cv.width=portrait?450:810;cv.height=portrait?600:450;
  const width=dual?405:cv.width;
  source.style.width=width+'px';
  source.style.height=cv.height+'px';
  source.style.maxWidth='none';
  const ctx=cv.getContext('2d');
  const paint=(value,x)=>{
    range.value=value;range.dispatchEvent(new Event('input'));
    ctx.drawImage(source,x,0,width,cv.height);
  };
  if(dual){paint(0,0);paint(phase,405);}
  else paint(phase,0);
  source.removeAttribute('style');
  return cv.toDataURL('image/webp',.92).split(',')[1];
}"""

try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, headless=True)
        page = browser.new_page(viewport={"width": 1400, "height": 960}, reduced_motion="reduce")
        page.route("https://**", lambda route: route.abort())
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(f"http://127.0.0.1:{server.server_port}/#library")
        page.wait_for_function("(count)=>data.length===count", arg=len(records))
        invalid = page.evaluate("""()=>{
          const invalid=[];
          for(const e of data) for(let step=0;step<24;step++){
            const {bones,props}=motionPose(e.id,step/24,e.media.animation.variant);
            if(bones.length!==256||!bones.every(Number.isFinite)||!props.flat(Infinity).every(Number.isFinite)){
              invalid.push([e.id,step]);break;
            }
          }
          return invalid;
        }""")
        assert not invalid, invalid
        for index, exercise in enumerate(variants, 1):
            path = ROOT / exercise["media"]["image"]
            if args.missing and path.exists():
                continue
            config = {"mode":"b","style":"","pattern":"","position":"", **exercise["media"]["animation"].get("variant",{})}
            page.evaluate("(id)=>details(data.find(e=>e.id===id))", exercise["id"])
            page.wait_for_selector("#movement", timeout=20000)
            phase = .25 if config["mode"] == "a" or config["style"] in ("hipcircle", "armcircle", "shoulderroll") else .5
            if config["style"] in ("ankleCircle", "wristCircle", "hipRotation", "legSwingFront", "legSwingSide"):
                phase = .125 if config["mode"] == "a" else .25
            if config.get("timing") == "rhythm" and (config["pattern"] == "carry" or config["style"] == "pogo"):
                phase = .25
            dual = config["position"] in ("stand", "seat", "step", "kneel", "hinge") and config["pattern"] not in ("fly", "pullup", "pushup", "machine", "flexibility", "pole")
            if config.get("timing") == "hold" and (config["pattern"] in ("carry", "plankhold") or config["style"] == "tandem"):
                dual = False
            if "variant" not in exercise["media"]["animation"]:
                if exercise["id"] in {"bird-dog", "dead-bug", "standing-march", "single-leg-balance", "plank-reach", "flutter-kicks"}:
                    phase = .25
                dual = exercise["id"] not in {"demo-push-up", "close-grip-push-up", "demo-glute-bridge", "single-leg-bridge", "side-plank", "bird-dog", "dead-bug", "plank-reach", "flutter-kicks", "floor-press", "heel-slide", "lying-extension", "wall-sit", "single-leg-balance"}
            encoded = page.evaluate(CAPTURE, [phase, dual, config["pattern"] == "pole"])
            path.write_bytes(base64.b64decode(encoded))
            page.evaluate("dialog.close()")
            if index % 25 == 0 or index == len(variants):
                print(f"Rendered {index}/{len(variants)} exercise previews", flush=True)
        browser.close()
        assert not errors, errors
finally:
    server.shutdown()
