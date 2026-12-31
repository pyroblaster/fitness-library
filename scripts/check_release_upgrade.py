"""Upgrade a synthetic sequence and training history in a disposable Edge context."""
import http.server
import json
from pathlib import Path
import subprocess
import threading
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = 'c2181a19fdb283e34080de2b153558fb20350d36'


def old(path):
    return subprocess.check_output(['git','show',BASE + ':' + path], cwd=ROOT)


def ids(e):return [v['id'] for v in e['exercises']]

a=ids(json.loads(old('data/exercises.json')))
b=ids(json.load((ROOT / 'data/exercises.json').open(encoding='utf8')))
assert len(set(a))==len(a) and len(set(b))==len(b) and set(a)<=set(b)
print(len(a),len(b),'IDs retained',flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args):pass


s=http.server.ThreadingHTTPServer(('127.0.0.1',0),lambda *args: Handler(*args, directory=ROOT))
threading.Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel='msedge')
    c=browser.new_context(reduced_motion='reduce')
    p=c.new_page()
    p.set_default_timeout(6500)
    p.on('pageerror',lambda e: print(str(e)[:100]))
    def historic(route):
        if not route.request.url.startswith(url):
            route.abort()
            return
        path=urlsplit(route.request.url).path.lstrip('/')
        if not path or path.startswith('js/') or path=='data/exercises.json':
            route.fulfill(body=old(path or 'index.html'),content_type='text/html' if not path else 'application/javascript' if path.endswith('.js') else 'application/json')
        else:route.continue_()
    p.route('**',historic)
    p.goto(url+'#planner')
    p.wait_for_selector('#plannerWorkspace')
    p.evaluate("""()=>planner.openSaved({v:3,n:'Previous',notes:'',defs:[{id:'review-sequence',name:'Review sequence',steps:[{id:'first',i:'demo-push-up',p:{r:'6',w:'0'}},{id:'second',i:'demo-bodyweight-squat',p:{r:'8',w:'0'}}]}],ex:[{sid:'instance-1',ref:'review-sequence',side:'both',rounds:2,between:'3',roundRest:'5',overrides:{}}]})""")
    p.goto(url+'#weekly')
    p.fill('#savedName','Previous')
    p.click('[data-training=save]')
    p.locator('[data-training=start]').last.click()
    for i in range(8):
        p.fill('[data-actual=r]',str(i+1))
        p.click('[data-training=complete]')
    p.click('[data-training=finish]')
    p.wait_for_selector('#trainingBackup')
    state=lambda:p.evaluate("JSON.parse(localStorage['fitness.training.v1'])")
    before=state()
    assert len(before['history'][0]['done'])==8
    draft=p.evaluate('planner.snapshot()')
    p.unroute('**',historic)
    p.route('**',lambda route: route.continue_() if route.request.url.startswith(url) else route.abort())
    p.reload()
    p.wait_for_function("document.querySelector('#trainingBackup') && document.querySelector('details')")
    p.wait_for_selector('#trainingBackup')
    assert p.locator('details').count() and state()==before
    p.goto(url+'#weekly')
    p.wait_for_selector('[data-training=start]')
    p.goto(url+'#planner')
    p.wait_for_selector('.sequence-card')
    assert p.evaluate('planner.snapshot()')==draft
    print('old history, saved workout and sequence passed')
    browser.close()
s.shutdown()
s.server_close()
