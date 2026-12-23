"""Exercise the workout anatomy analysis under a GitHub Pages-style repository path.

Development only. Requires Playwright and Edge.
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
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--channel", default="msedge")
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
        context = browser.new_context(viewport={"width": 1440, "height": 960})
        context.route("https://**", lambda route: route.abort())
        page = context.new_page()
        errors, requests = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("request", lambda request: requests.append(request.url))
        page.goto(base + "#planner")
        page.wait_for_selector("#analysisPanel")
        page.locator('button[lang="en"]').click()
        assert "Add exercises" in page.inner_text("#analysisFeedback")
        assert not any("ecorche.glb" in url for url in requests)
        result = page.evaluate("""()=>{
          const make=(id,family,load,primary,secondary=[],categories=['strength'],type='compound',timing='reps')=>({
            id,family,muscles:{primary,secondary},categories,type,media:{animation:{variant:{load,timing}}}
          });
          const catalogue=[
            make('press','chestpress','B',['chest','chest'],['chest','triceps','triceps']),
            make('push','pushup','N',['chest'],['triceps']),
            make('fly','fly','D',['chest']),
            make('hold','pushup','N',['chest'],[],['isometric'],'isometric','hold'),
            make('stretch','fly','N',['chest'],[],['mobility'],'mobility'),
            make('unknown','other','N',['chest'],[],['other'],'other')
          ];
          const settings=workoutAnalysis.defaults();
          const opts={ids:['chest','triceps','back'],resolve:(_,id)=>id,familyOf:e=>e.family,settings};
          const run=(ex)=>workoutAnalysis.analyze({ex},catalogue,opts);
          const ex=(i,...sets)=>({i,sets});
          const set=(r='',w='',t='')=>({r,w,t});
          const draft=[ex('press',set('10','2.5'),set('0','0'),set('3','')),
            ex('push',set('8','', '60')),ex('hold',set('20','30','90')),ex('stretch',set('5'))];
          const expect=(condition,message)=>{if(!condition)throw Error(message);};
          let a=run([]);
          expect(a.total.working===0&&a.muscles.chest.status.key==='untargeted','empty');
          a=run(draft);
          expect(a.total.working===4&&a.total.other===2,'activity separation');
          expect(a.total.reps===21&&a.total.volume===25&&a.total.loadSets===2&&a.total.loadEligible===3,'entered volume');
          expect(a.total.otherReps===5&&a.total.otherRepSets===1,'mobility reps');
          expect(a.muscles.chest.primary.working===4&&a.muscles.chest.secondary.working===0,'dedupe');
          expect(a.muscles.triceps.secondary.working===4&&a.muscles.chest.exerciseCount===4,'secondary');
          expect(a.overlaps.length===1&&a.overlaps[0].replacement.id==='fly','overlap alternative');
          expect(a.gaps.length===0,'focused goal');
          settings.targets.session.default={min:'5',high:'6',max:'7'};
          expect(run(draft).muscles.chest.status.key==='low','low');
          settings.targets.session.default={min:'3',high:'5',max:'6'};
          expect(run(draft).muscles.chest.status.key==='within','within');
          settings.targets.session.default={min:'3',high:'4',max:'6'};
          expect(run(draft).muscles.chest.status.key==='high','high');
          settings.targets.session.muscles.chest={min:'1',high:'2',max:'3'};
          expect(run(draft).muscles.chest.status.key==='above','override above');
          settings.scope='week';
          expect(run(draft).muscles.chest.status.count===null,'no frequency');
          settings.frequency='3';
          expect(run(draft).muscles.chest.status.count===12,'weekly projection');
          settings.goal='full';
          expect(run(draft).gaps.includes('hipDominant'),'coverage');
          a=run([...draft,ex('unknown',set()),ex('missing',set())]);
          expect(a.unknown.length===2&&a.muscles.chest.status.key==='unknown'&&a.gaps.length===0,'unknown coverage');
          expect(run([ex('press')]).muscles.chest.status.key==='noSets','zero planned sets');
          return 'engine fixtures passed';
        }""")
        print(result)
        select_exercise(page, "demo-push-up", "push-up")
        set_value(page, 0, 0, "r", "12")
        page.click('[data-action="set-add"][data-entry="0"]')
        page.locator("#analysisPanel").scroll_into_view_if_needed()
        assert "2" in page.inner_text("#analysisSummary")
        page.locator("#analysisSettings summary").click()
        page.fill('[data-analysis-target="min"]', "1")
        page.fill('[data-analysis-target="high"]', "2")
        page.fill('[data-analysis-target="max"]', "3")
        assert "High / near upper target" in page.inner_text("#analysisMuscleDetail")
        assert "12" in page.inner_text("#analysisMuscleDetail")
        page.click('[data-action="set-remove"][data-entry="0"][data-set="1"]')
        assert "Within target" in page.inner_text("#analysisMuscleDetail")
        page.click('[data-action="set-add"][data-entry="0"]')
        assert "High / near upper target" in page.inner_text("#analysisMuscleDetail")
        page.locator('[data-analysis-muscle="triceps"]').first.focus()
        page.keyboard.press("Enter")
        assert "Secondary work only" in page.inner_text("#analysisMuscleDetail")
        page.select_option("#analysisMuscle", "chest")
        page.select_option("#analysisScope", "week")
        assert "Enter the number" in page.inner_text("#analysisFeedback")
        page.fill("#analysisFrequency", "3")
        assert "3 identical sessions" in page.inner_text("#analysisFeedback")
        page.select_option("#analysisScope", "session")
        expected = stored(page)
        page.click("#analysisView3d")
        page.wait_for_function("document.querySelector('#analysisMap2d').hidden")
        assert any("ecorche.glb" in url for url in requests)
        page.click("#analysisView2d")
        assert stored(page) == expected
        page.goto(base + "#planner/import/" + code_for(expected))
        page.wait_for_selector("#analysisPanel")
        assert stored(page) == expected
        assert page.evaluate("JSON.parse(localStorage.getItem('fitness.analysis.v1')).frequency") == "3"
        for width in (1440, 768, 390):
            viewport(page, width)
            page.evaluate("document.querySelector('#analysisPanel').open=true")
            for theme in ("light", "dark"):
                set_theme(page, theme)
                for lang in ("hr", "en"):
                    if page.evaluate("document.documentElement.lang") != lang:
                        page.locator(f'button[lang="{lang}"]').click()
                    page.evaluate("document.querySelector('#analysisPanel').open=true")
                    page.wait_for_function("(w)=>document.documentElement.scrollWidth<=w", arg=width)
                    assert page.is_visible("#analysisMap2d")
        assert not errors, errors
        print("Browser analysis, 3D, draft persistence, localization and responsive themes passed")
        fallback = browser.new_context()
        fallback.add_init_script("""const original=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type==='webgl2'?null:original.call(this,type,...args);
          };""")
        fallback.route("https://**", lambda route: route.abort())
        q=fallback.new_page()
        q.goto(base+"#planner")
        q.wait_for_selector("#analysisPanel")
        q.evaluate("document.querySelector('#analysisPanel').open=true")
        q.click("#analysisView3d")
        q.wait_for_function("document.querySelector('#analysisMap3d').hidden")
        assert q.is_visible("#analysisMap2d")
        print("WebGL fallback passed")
        browser.close()
finally:
    server.shutdown()
