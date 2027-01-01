"""Right foot regional graph, pose and browser checks."""
import functools
import http.server
import json
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from check_functional_schema import read, validate

ROOT = Path(__file__).resolve().parents[1]
import gzip
import hashlib

catalogue = read("functional-atlas")
manifest = read("atlas-ankle")
raw = gzip.decompress((ROOT/"assets/atlas-ankle.bin.gz").read_bytes())
assert hashlib.sha256(raw).hexdigest()==manifest["sha256"]
assert (ROOT/"assets/CC-BY-SA-4.0.txt").is_file()
graph = catalogue["structures"]
exercises = {e["id"] for e in json.loads((ROOT/"data/exercises.json").read_text(encoding="utf-8"))["exercises"]}
assets = {"atlas-ankle": manifest}
for region in catalogue["regions"].values():
    if region["manifest"] and region["manifest"] not in assets:
        assets[region["manifest"]] = read(region["manifest"])
validate(catalogue, assets, exercises)

# Right foot pilot: compare independently stored muscle, tendon and joint edges.
for key, muscle in graph.items():
    if muscle['region']!='right-ankle' or muscle['type']!='muscle':
        continue
    for tendon in muscle['tendons']:
        assert key in graph[tendon]['muscles']
        for field in ('insertionBones','crosses'):
            assert set(muscle[field])==set(graph[tendon][field]), (key,tendon,field)
for move in catalogue['movements']:
    if move['region']!='right-ankle':
        continue
    roles=move['roles']
    owners=roles['prime']+roles['assist']+roles['opposing']
    assert {t for owner in owners for t in graph[owner]['tendons']}==set(roles['transfer'])
    assert set(roles['support'])==set(graph[move['joint']]['bones'])
for key in ('fhlT','ehlT'):
    assert graph[key]['insertionBones']==['distal'] and set(graph[key]['crosses']) >= {'mtp','ip'}
assert 'fhlT' not in graph['sesamoids']['attachments']
assert {part['source'] for part in manifest['parts'] if part['id']=='deltoid'}=={
    'Posterior tibiotalar ligament.r','Tibiocalcaneal ligament.r','Tibionavicular ligament.r'}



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
        # Fresh contexts per route: no shared browser cache or installed worker.
        for path,marker,mesh in [('', '#categories a',None),('#groups/atlas','#atlasList button','atlas.bin.gz'),
                                 ('#groups/functional/knee','#fa-host canvas','atlas-knee.bin.gz')]:
            cold=browser.new_page(reduced_motion='reduce')
            paths=[]
            cold.on('request',lambda r:paths.append(r.url.split('?')[0].split('/')[-1]))
            cold.goto(base+path)
            cold.wait_for_selector(marker)
            cold.wait_for_load_state('networkidle')
            entries=cold.evaluate('''()=>[...performance.getEntriesByType("navigation"),...performance.getEntriesByType("resource")]
              .filter(e=>e.name.startsWith(location.origin)).map(e=>[e.name.split('/').pop(),e.transferSize])''')
            print(path or 'home',len(entries),'requests',sum(size for _,size in entries),'transfer bytes',flush=True)
            assert 'exercises.json' not in paths,path
            meshes=[x for x in paths if x.endswith(('.bin.gz','.glb'))]
            assert meshes==([mesh] if mesh else []),(path,meshes)
            if not path:
                before=cold.evaluate('()=>Array.from(document.querySelectorAll("#primaryNav a,#categories a"),a=>a.hash)')
                cold.goto(base+'#library')
                cold.wait_for_function('data.length>0')
                assert paths.count('exercises.json')==1
                assert before==cold.evaluate('()=>Array.from(document.querySelectorAll("#primaryNav a,#categories a"),a=>a.hash)')
            else:
                cold.goto(base+'#home')
                cold.wait_for_selector('#categories a')
                cold.wait_for_selector('#groups',state='hidden')
                # The detailed scene retains its mesh but stops drawing while hidden.
                assert not cold.locator('#fa-host canvas,#atlasStage canvas:visible').count()
                assert 'exercises.json' not in paths
            cold.close()
        no_gl=browser.new_page(reduced_motion='reduce')
        no_gl.add_init_script('''const get=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(type,...args){
            return type.includes('webgl')?null:get.call(this,type,...args);
          }''')
        no_gl.goto(base+'#groups/atlas')
        no_gl.wait_for_selector('#atlasList button')
        no_gl.wait_for_function('document.querySelector("#atlasStage [role=status]")?.innerText.includes("WebGL")')
        no_gl.fill('#atlasQuery','talofibular')
        no_gl.locator('#atlasList button').first.click()
        no_gl.wait_for_selector('#atlasSelection h2')
        assert 'talofibular' in no_gl.inner_text('#atlasSelection h2').lower()
        assert not no_gl.evaluate('performance.getEntriesByType("resource").some(r=>r.name.endsWith(".bin.gz"))')
        no_gl.close()
        # The profile catalogue must also resolve through global search on a cold home page.
        page.goto(base)
        page.keyboard.press('Control+k')
        page.fill('#globalQuery','FHL')
        page.press('#globalQuery','Enter')
        page.locator('#anatomyMatches a[href="#groups/functional/fhl"]').click()
        page.wait_for_selector('#fa-host canvas')
        assert page.input_value('#fa-list')=='fhl'
        assert 'desna strana' in page.locator('#fa-profile small').first.inner_text().lower()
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
        page.check('#fa-browse')
        page.select_option('#fa-motion','invert')
        selected('hindfoot','hr')
        assert 'Inverzija' in page.inner_text('#fa-caption')
        page.uncheck('#fa-browse')
        page.select_option('#fa-list','fhlT')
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
        assert "Shematski" in page.inner_text("#fa-fhl")
        page.locator('#fa-phase').press('End')
        assert page.input_value('#fa-phase')=='100'
        page.locator('#fa-phase').press('Home')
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
        assert "FHL schematic" in page.inner_text('#fa-fhl')
        page.select_option('#fa-motion','ip-extend')
        assert not page.locator('#fa-fhl').count()
        page.select_option('#fa-motion','ip-flex')
        page.evaluate("""async()=>{
          const mesh=await functionalScene.asset(),rig=motionPose.footRig(mesh.parts,mesh.points.slice());
          const db=await loadJSON('functional-atlas');
          const ip=db.movements.find(m=>m.id==='ip-flex');
          for(const bad of [{...ip,rig:'mtp'},{...ip,rig:'left-ip'},{...ip,illustration:null},
                            {...ip,region:'right-knee',joint:'knee',rig:'knee'},{...ip,region:'right-hip',joint:'hip',rig:'hip'}]){
            if(motionPose.regionalMovement(db,bad).supported)throw Error('Unsupported motion exposed');
          }
          const disabled={...db,regions:{...db.regions,[ip.region]:{...db.regions[ip.region],motionSupported:false}}};
          if(motionPose.regionalMovement(disabled,ip).supported)throw Error('Regional opt-out ignored');
          for(const m of db.movements){
            const resolved=motionPose.regionalMovement(db,m);
            if(!resolved.supported)throw Error('Missing binding '+m.id);
            const {binding,controls}=resolved;
            const reverse=['knee-extend','elbow-extend','forearm-supinate','pip-extend'].includes(m.id);
            if(controls.angle(m,reverse?1:0)!==0||controls.angle(m,reverse?0:1)!==m.illustration||
               controls.steps!==Number(document.querySelector('#fa-phase').max)||
               String(controls.speeds)!==Array.from(document.querySelector('#fa-speed').options,o=>o.value).join())
              throw Error('Playback contract '+m.id);
            if(!['ip-flex','invert'].includes(m.derivedFrom||m.id))continue;
            const prefix=m.region==='left-ankle'?'left-':'';
            const localMesh=await functionalScene.asset(prefix?'left':'right');
            const localRig=motionPose.footRig(localMesh.parts,localMesh.points.slice(),prefix?'left':'right');
            const at=phase=>localRig.deform(binding.joint,controls.angle(m,phase)).slice();
            const base=at(0),half=at(.5),end=at(1);
            const toe=(m.derivedFrom||m.id)==='ip-flex';
            const sign=prefix?-1:1;
            const axis=toe?[1,0,0]:[.34,sign*.62,sign*.78];
            const pivot=toe?[-sign*.079,.016,.110]:[-sign*.077,.055,-.05];
            const len=Math.hypot(...axis);
            if(axis.some((v,i)=>Math.abs(v/len-binding.axis[i])>1e-8||binding.anchor[i]!==pivot[i]))
              throw Error('Regional axis or anchor '+m.id);
            for(const p of localMesh.parts){
              const key=p.id.slice(prefix.length),isBone=db.structures[p.id].type==='bone';
              const changed=v=>v.subarray(3*p.first,3*(p.first+p.size)).some((x,i)=>Math.abs(x-base[3*p.first+i])>1e-7);
              if(isBone){
                const moving=toe?key==='distal':!['talus','femur','tibia','fibula'].includes(key);
                if(binding.boneMoves(key)!==moving||changed(half)!==moving||changed(end)!==moving)
                  throw Error('Regional bone mask '+m.id+' '+key);
              }else if(!toe&&(key==='atfl'||p.source.startsWith('Posterior tibiotalar'))&&changed(end)){
                throw Error('Hindfoot restraint moved '+m.id);
              }
            }
            if(!at(0).every((v,i)=>v===base[i]))throw Error('Regional reset '+m.id);
          }
          const neutral=rig.deform('ankle',0).slice();
          for(const m of db.movements.filter(m=>m.region===db.region)){
            const v=rig.deform(m.rig,m.illustration);
            const moves=id=>mesh.parts.filter(p=>p.id===id).some(p=>v.subarray(3*p.first,3*(p.first+p.size)).some((x,i)=>Math.abs(x-neutral[i+3*p.first])>1e-6));
            if(moves('tibia')||moves('fibula')||!moves('distal')||!moves('fhlT')||!moves('ehlT'))throw Error(m.id);
            if(moves('heel')!==['ankle','hindfoot'].includes(m.rig)||moves('talus')!==(m.rig==='ankle')||moves('proximal')===(m.rig==='ip'))throw Error('pivot '+m.id);
          }
        }""")
        page.locator('#fa-browse').press('Space')
        for motion in catalogue["movements"]:
            if motion["region"]!=catalogue["region"]:
                continue
            page.select_option('#fa-motion',motion['id'])
            selected(motion['joint'],'en')
            assert catalogue['actionTerms'][motion['term']]['en'] in page.inner_text('#fa-caption')
            for role, ids in motion['roles'].items():
                assert page.locator(f'#fa-roles [data-role="{role}"] + button').count()==int(bool(ids))
        page.locator('#fa-roles [data-pick="fhl"]').first.click()
        selected('fhl','en')
        assert page.input_value('#fa-motion')=='ip-extend'
        page.uncheck('#fa-browse')
        for motion in catalogue["movements"]:
            if motion["region"]!=catalogue["region"]:
                continue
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
            if(x.region!==db.region)continue;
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
        def profile(key):
            return page.locator(f'#atlasSelection a[href="#groups/functional/{key}"]')

        def select_entry(tissue, key):
            page.click(f'[data-tissue="{tissue}"]')
            page.locator(f'#atlasList [data-source-id="{key}"]').click()

        def restored(key):
            page.wait_for_selector('#atlasStage canvas')
            page.wait_for_function("key=>document.querySelector('#atlasList [aria-pressed=true]')?.dataset.sourceId===key",arg=key)

        def check_record(key, lang, fields):
            panel=page.locator(f'#atlasSelection .atlas-profile[data-profile-id="{key}"]')
            panel.wait_for()
            profile_data=graph[key]
            assert panel.locator("h3").first.inner_text()==profile_data["name"][lang]
            assert profile_data['name']['latin'] in panel.inner_text()
            for field in fields:
                dd=panel.locator(f'[data-field="{field}"] + dd')
                assert dd.count()==1 and dd.inner_text().strip(),(key,field)
                value=profile_data.get(field)
                if isinstance(value,dict) and lang in value:
                    assert value[lang] in dd.inner_text(),(key,field)
            refs=set(panel.locator('a[href^="https:"]').evaluate_all("aa=>aa.map(a=>a.getAttribute('href'))"))
            assert {catalogue['sources'][k][1] for k in profile_data['sources']}<=refs
            assert not panel.locator('[data-profile-exercise]').count()
            assert ('pending verification' if lang=='en' else 'čekaju provjeru') in panel.inner_text()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            return panel

        page.go_back()
        restored('207')
        fhl_panel=check_record('fhl','en',['note','origin','insertion','innervation','primary','secondary'])
        fhl_panel.locator('[data-related-profile="fhlT"]').press('Enter')
        tendon_panel=check_record('fhlT','en',['note','muscles','path','attachment','crosses','transmits'])
        assert graph['fhl']['name']['en'] in tendon_panel.inner_text()
        assert graph['fhlT']['transmits'][0]['en'] in tendon_panel.inner_text()
        assert page.evaluate('atlas.chosen.id')==207
        # A structure relationship is not an exercise endorsement.
        assert not page.locator('#atlasSelection [data-profile-exercise]').count()
        tendon_panel.locator('[data-selected-profile]').press('Space')
        check_record('fhl','en',['originBones'])
        page.click('[data-pick-side=both]')
        assert profile('left-fhl').count()==1 and profile('fhl').count()==1
        profile('fhl').press('Enter')
        page.wait_for_selector('#fa-host canvas')
        page.click('#fa-back')
        page.wait_for_function('document.querySelectorAll("#atlasList [aria-pressed=true]").length===2')
        assert page.evaluate('atlas.both&&atlas.chosen.id===207')
        page.click('[data-pick-side=left]')
        check_record('left-fhl','en',['originBones','insertionBones'])
        assert not profile('fhl').count()
        profile('left-fhl').click()
        page.wait_for_selector('#fa-host canvas')
        assert page.input_value('#fa-list')=='left-fhl'
        # The two exported surfaces were paired by source. Check signed displacements,
        # not just the unsigned angle shown to readers.
        page.evaluate("""async()=>{
          const db=await loadJSON('functional-atlas');
          const moves=db.movements.filter(m=>m.region==='left-ankle');
          const [l,r]=await Promise.all(['left','right'].map(async side=>{
            const mesh=await functionalScene.asset(side),rig=motionPose.footRig(mesh.parts,mesh.points.slice(),side);
            const neutral=rig.deform(side==='left'?'left-ankle':'ankle',0).slice();
            return {mesh,rig,neutral};
          }));
          // Bind only the native FHL seam. Measure changes relative to neutral,
          // including any source gap at the plantar insertion.
          for(const {mesh,rig,neutral} of [l,r]){
            const prefix=mesh===l.mesh?'left-':'';
            const ids=k=>mesh.parts.filter(p=>p.id===prefix+k)
              .flatMap(p=>Array.from({length:p.size},(_,i)=>3*(p.first+i)));
            const belly=ids('fhl'),tendon=ids('fhlT'),shaft=ids('fibula'),bone=ids('distal');
            const distance=(v,i,j)=>Math.hypot(v[i]-v[j],v[i+1]-v[j+1],v[i+2]-v[j+2]);
            const nearest=(i,points)=>points.reduce((a,b)=>distance(neutral,i,a)<distance(neutral,i,b)?a:b);
            const seam=belly.filter(i=>neutral[i+1]<.108).map(i=>[i,nearest(i,tendon)])
              .filter(([i,j])=>distance(neutral,i,j)===0);
            const origins=belly.filter(i=>neutral[i+1]>=.120);
            const contacts=belly.filter(i=>neutral[i+1]<.120&&distance(neutral,i,nearest(i,shaft))<.002);
            const arch=tendon.filter(i=>neutral[i+2]>.065&&neutral[i+2]<.078);
            if(!arch.length)throw Error('Missing plantar route');
            // The quantised packs have no landmark annotations. These are native
            // vertex neighbourhoods in metres, not measured attachment footprints.
            const mean=(v,list,k)=>{
              if(!list.length)throw Error('Missing FHL landmark section');
              return list.reduce((sum,i)=>sum+v[i+k],0)/list.length;
            };
            const minimum=(list,k)=>Math.min(...list.map(i=>neutral[i+k]));
            const maximum=(list,k)=>Math.max(...list.map(i=>neutral[i+k]));
            const baseZ=minimum(bone,2);
            const end=tendon.filter(i=>neutral[i+2]>=baseZ);
            const tip=tendon.map(i=>[i,nearest(i,bone)]).filter(([i,j])=>distance(neutral,i,j)<.002);
            const originBand=belly.filter(i=>neutral[i+1]>.120&&distance(neutral,i,nearest(i,shaft))<.002);
            if(!originBand.length||!tip.length||!end.length||
               originBand.some(i=>neutral[i+1]>maximum(shaft,1))||
               tip.some(([i])=>neutral[i+2]<baseZ||neutral[i+2]>baseZ+.011||neutral[i+1]>=mean(neutral,bone,1)))
              throw Error('FHL fibular or plantar base neighbourhood');
            const tibia=ids('tibia'),heel=ids('heel'),talus=ids('talus');
            const malleolus=tibia.filter(i=>neutral[i+1]<minimum(tibia,1)+.006);
            const behind=tendon.filter(i=>Math.abs(neutral[i+1]-mean(neutral,malleolus,1))<.004);
            const section=z=>tendon.filter(i=>Math.abs(neutral[i+2]-z)<.003);
            const shelf=heel.filter(i=>Math.abs(neutral[i+2]+.038)<.006&&Math.abs(neutral[i])<.064);
            const tunnel=section(-.038),ip=section(rig.anchors[prefix+'ip'][2]);
            const mtp=section(rig.anchors[prefix+'mtp'][2]);
            // Recover the two sesamoids from the original indexed triangles.
            const ses=mesh.parts.find(p=>p.id===prefix+'sesamoids');
            const neighbors=new Map();
            for(let f=ses.start;f<ses.start+ses.count;f+=3){
              const tri=Array.from(mesh.faces.subarray(f,f+3),x=>3*x);
              for(const i of tri){
                if(!neighbors.has(i))neighbors.set(i,new Set());
                for(const j of tri)neighbors.get(i).add(j);
              }
            }
            const groups=[];
            while(neighbors.size){
              const group=new Set([neighbors.keys().next().value]);
              for(const i of group){
                for(const j of neighbors.get(i))group.add(j);
                neighbors.delete(i);
              }
              groups.push([...group]);
            }
            if(groups.length!==2)throw Error('Expected two hallux sesamoids');
            groups.sort((a,b)=>mean(neutral,a,0)-mean(neutral,b,0));
            const channel=section((Math.max(...groups.map(x=>minimum(x,2)))+
              Math.min(...groups.map(x=>maximum(x,2))))/2);

            if(!tendon.some(i=>distance(neutral,i,nearest(i,talus))<.002)||!shelf.length||!mtp.length||!ip.length)throw Error('Missing FHL route samples');
            const fixed=mesh.parts.filter(p=>db.structures[p.id].type==='bone'&&p.id!==prefix+'distal');
            const angle=db.movements.find(m=>m.id===prefix+'ip-flex').illustration;
            const pivot=rig.anchors[prefix+'ip'];
            if(!seam.length||!tip.length||!origins.length||!shaft.length)throw Error('Missing native FHL anchors');
            const center=(v,indices)=>indices.reduce((s,i)=>s+v[i+1],0)/indices.length;
            const ends=seam.map(([i])=>i);
            let previous=0;
            for(const phase of [0,.25,.5,.75,1]){
              const frame=rig.deform(prefix+'ip',angle*phase);
              const still=i=>[0,1,2].every(k=>frame[i+k]===neutral[i+k]);
              if(!contacts.every(still)||!origins.every(still)||fixed.some(p=>!ids(p.id.slice(prefix.length)).every(still)))throw Error('FHL support drift');
              // Compare the same native samples throughout the movement.
              if(!originBand.every(still))throw Error('FHL proximal anchor drift');
              // The tendon glides at the ankle. Only its origin is fixed here.
              if(mean(frame,behind,2)>=minimum(malleolus,2)||
                 mean(frame,tunnel,1)>=minimum(shelf,1)||
                 mean(frame,channel,0)<=mean(frame,groups[0],0)||
                 mean(frame,channel,0)>=mean(frame,groups[1],0)||
                 mean(frame,mtp,1)>=rig.anchors[prefix+'mtp'][1]||mean(frame,ip,1)>=pivot[1])
                throw Error('FHL left its posterior or plantar corridor at '+phase);
              // A single closest-point distance cannot detect tangential slip.
              // Check every tip vertex against the prescribed IP rotation instead.
              const theta=angle*phase*Math.PI/180;
              for(const i of end){
                const y=neutral[i+1]-pivot[1],z=neutral[i+2]-pivot[2];
                if(Math.hypot(frame[i]-neutral[i],frame[i+1]-pivot[1]-Math.cos(theta)*y+Math.sin(theta)*z,
                    frame[i+2]-pivot[2]-Math.sin(theta)*y-Math.cos(theta)*z)>1e-7)
                  throw Error('FHL plantar base slip '+phase);
              }
              if(seam.some(([i,j])=>distance(frame,i,j)>1e-7))throw Error('FHL seam opened');
              if(tip.some(([i,j])=>Math.abs(distance(frame,i,j)-distance(neutral,i,j))>1e-7))throw Error('FHL insertion drift');
              const shortening=center(neutral,ends)-center(frame,ends);
              if(phase&&!(shortening>previous))throw Error('FHL belly did not shorten');
              const displacement=i=>Math.hypot(frame[i]-neutral[i],frame[i+1]-neutral[i+1],frame[i+2]-neutral[i+2]);
              if(phase&&(!arch.some(i=>frame[i+2]>neutral[i+2])||shortening>=.002))throw Error('FHL glide');
              if(tendon.some(i=>!Number.isFinite(displacement(i))))throw Error('Invalid FHL coordinates');
              previous=shortening;
              for(const i of bone){
                const radius=v=>Math.hypot(v[i+1]-pivot[1],v[i+2]-pivot[2]);
                if(Math.abs(radius(frame)-radius(neutral))>1e-7)throw Error('IP pivot drift');
              }
            }
            // Scrub backwards at every slider step. A discontinuity would be
            // missed by inspecting just the five landmark frames.
            const pathVertices=[...tendon,...ends];
            let prior=rig.deform(prefix+'ip',angle).slice();
            for(let step=99;step>=0;step--){
              const sample=rig.deform(prefix+'ip',angle*step/100);
              for(const i of pathVertices){
                const jump=Math.hypot(sample[i]-prior[i],sample[i+1]-prior[i+1],sample[i+2]-prior[i+2]);
                if(!(jump<.0001))throw Error('FHL slider discontinuity at '+step);
              }
              prior.set(sample);
            }
            if(!rig.deform(prefix+'ip',0).every((x,i)=>x===neutral[i]))throw Error('FHL reset');
            const extension=rig.deform(prefix+'ip',-angle);
            if(!belly.every(i=>extension[i+1]===neutral[i+1]))throw Error('FHL extension leak');
          }
          if(moves.length!==8||l.mesh.parts.length!==54)throw Error('left coverage');
          const part=id=>l.mesh.parts.find(p=>p.id==='left-'+id);
          const vertices=p=>Array.from({length:p.size},(_,i)=>3*(p.first+i));
          const end=(key,dim,dir)=>vertices(part(key)).reduce((a,b)=>dir*(l.neutral[a+dim]-l.neutral[b+dim])>0?a:b);
          const distance=(v,i,j)=>Math.hypot(v[i]-v[j],v[i+1]-v[j+1],v[i+2]-v[j+2]);
          const tip=end('distal',2,1);
          for(const m of moves){
            const ref=db.movements.find(t=>t.id===m.derivedFrom);
            if(m.rig!=='left-'+ref.rig||m.illustration!==ref.illustration)throw Error('binding '+m.id);
            for(const phase of [.25,.5,.75,1]){
              const v=l.rig.deform(m.rig,m.illustration*phase);
              const other=r.rig.deform(ref.rig,ref.illustration*phase);
              for(let i=0;i<v.length;i++){
                if(!(Math.abs(v[i]-(i%3===0?-other[i]:other[i]))<.0004))throw Error('parity '+m.id+' '+i);
              }
              const dy=i=>v[i+1]-l.neutral[i+1];
              const moved=id=>vertices(part(id)).some(i=>[0,1,2].some(k=>Math.abs(v[i+k]-l.neutral[i+k])>1e-6));
              if(moved('tibia')||moved('fibula')||!moved('distal')||
                 moved('proximal')!==(ref.rig!=='ip')||moved('mt1')!==['ankle','hindfoot'].includes(ref.rig)||
                 moved('talus')!==(ref.rig==='ankle'))throw Error('isolation '+m.id);
              if(ref.rig==='hindfoot'){
                if((dy(end('mt1',2,1))-dy(end('mt5',2,1)))*m.illustration<=0)throw Error('inversion sign');
              }else if(dy(tip)*m.illustration>=0)throw Error('flexion sign '+m.id);
              // The registered toe ends and heel end must follow the same rigid
              // transform as the bone. The upper ends stay on the fixed calf.
              for(const key of ['fhlT','ehlT','achilles']){
                const heel=key==='achilles',dist=end(key,heel?1:2,heel?-1:1),top=end(key,1,1);
                const bone=heel?'heel':'distal';
                // IP flexion moves the shared FHL seam, checked against the belly above.
                const sliding=key==='fhlT'&&ref.id==='ip-flex';
                if(!sliding&&[0,1,2].some(k=>Math.abs(v[top+k]-l.neutral[top+k])>1e-6))throw Error('proximal drift '+key);
                for(const j of [end(bone,0,1),end(bone,1,1),end(bone,2,1)]){
                  if(Math.abs(distance(v,dist,j)-distance(l.neutral,dist,j))>1e-6)throw Error('separation '+key+' '+m.id);
                }
              }
            }
          }
        }""")
        page.check('#fa-browse')
        for move in catalogue['movements']:
            if move['region']!='left-ankle':
                continue
            page.select_option('#fa-motion',move['id'])
            page.locator('#fa-phase').press('End')
            assert page.input_value('#fa-list')==move['joint']
            assert page.input_value('#fa-phase')=='100'
            assert page.inner_text('#fa-angle')==str(abs(move['illustration']))+'\u00b0'
        page.select_option('#fa-motion','left-ip-flex')
        page.locator('#fa-phase').press('Home')
        page.click('#fa-play')
        page.wait_for_function("document.querySelector('#fa-phase').value>0")
        page.click('#fa-play')
        page.click('#fa-reset')
        assert page.input_value('#fa-phase')=='0'
        page.uncheck('#fa-browse')
        assert page.locator('#fa-list option').count()==52
        for key,record in graph.items():
            if record['side']!='left':
                continue
            page.select_option('#fa-list',key)
            page.wait_for_function('title=>document.querySelector("#fa-profile h2").textContent===title',arg=record['name']['en'])
            assert page.locator('[data-geometry]').count()==len(record['geometry']['parts'])
            assert not page.locator('#fa-profile a[href^="#groups/functional/"]:not([href^="#groups/functional/left-"])').count()
        for key in ('ankle','hindfoot','mtp','ip'):
            page.select_option('#fa-list','left-'+key)
            page.wait_for_function('key=>document.querySelector("#fa-profile h2").textContent===key',arg=graph[key]['name']['en'])
            assert not page.locator('#fa-profile a[href^="#groups/functional/"]:not([href^="#groups/functional/left-"])').count()
            for move in catalogue['movements']:
                if move['joint']=='left-'+key:
                    assert move['name']['en'] in page.inner_text('#fa-profile')
            assert page.locator('#fa-play:enabled').count()==1
            assert page.locator('#fa-host canvas').count()==1
        page.select_option('#fa-list','left-fhl')
        page.click('[data-geometry="0"]')
        restored('205')
        select_entry('tendon','208')
        check_record('fhlT','en',['note','muscles','path','attachment','crosses','transmits'])
        select_entry('tendon','296')
        assert not page.locator('.atlas-profile').count()
        assert 'Related muscle profile only' in page.inner_text('.atlas-functional')
        assert profile('gastro').count()==1
        select_entry('bone','bone.tibia.r')
        tibia=check_record('tibia','en',['landmarks','articulates','attachments','joints'])
        tibia.locator('[data-related-profile="ankle"]').click()
        ankle=check_record('ankle','en',['actions','planes','axes','rom','active'])
        assert '13.8°' in ankle.inner_text() and '62.1°' in ankle.inner_text()
        assert 'Unknown' in ankle.locator('[data-field=active] + dd').inner_text()
        assert 'Plantarflexion' in ankle.inner_text()
        assert '20–44' in ankle.inner_text() and '674' in ankle.inner_text()
        assert ankle.locator('.fa-rom:visible').count()==2
        ankle.locator('[data-field=rom]+dd summary').press('Enter')
        assert ankle.locator('.fa-rom:visible tbody tr').count()==44
        assert '-0.7\u00b0' in ankle.inner_text()
        assert '13.8' not in ankle.locator('[data-field=illustration]+dd').inner_text()
        assert graph['ankle']['rom']['active'] is None
        assert ankle.locator('[data-field=rom]+dd a').count()==len(graph['ankle']['rom']['sources'])
        ankle.locator('[data-related-profile="talus"]').click()
        talus=check_record('talus','en',['articulates','landmarks'])
        talus.locator('[data-related-profile="hindfoot"]').click()
        no_rom=check_record('hindfoot','en',['rom','active'])
        assert '°' not in no_rom.locator('[data-field=rom]+dd').inner_text()
        no_rom.locator('[data-selected-profile]').click()
        tibia.locator('[data-related-profile="ankle"]').click()
        ankle.locator('[data-related-profile="atfl"]').click()
        check_record('atfl','en',['attachments','restraint','stabilizes','position'])
        page.wait_for_selector('#atlasSelection [data-injuries="atfl"] a[href="#pain/ankle-sprain"]')
        select_entry('bone','bone.talus.r')
        profile('talus').click()
        page.wait_for_selector('#fa-host canvas')
        selected('talus','en')
        page.click('#fa-back')
        restored('bone.talus.r')
        page.set_viewport_size(dict(width=390,height=844))
        tissue=page.locator('[data-tissue="ligament"]')
        tissue.press('Enter')
        assert tissue.get_attribute('aria-pressed')=='true'
        assert tissue.evaluate("b=>getComputedStyle(b,'::before').content.includes(String.fromCharCode(10003))")
        row=page.locator('#atlasList [data-source-id="ligament.anterior-talofibular-ligament.r"]')
        for action in ['Enter','Space']:
            row.evaluate('b=>b.scrollIntoView({block:"center"})')
            row.press(action)
            page.wait_for_timeout(350)
            assert row.evaluate('b=>b===document.activeElement && b.matches(":focus-visible") && b.getBoundingClientRect().top>=0 && b.getBoundingClientRect().bottom<=innerHeight')
            assert row.get_attribute('aria-pressed')=='true'
        page.set_viewport_size(dict(width=1440,height=900))
        select_entry('ligament','ligament.anterior-talofibular-ligament.r')
        assert profile('ankle').count()==1
        check_record('atfl','en',['attachments','restraint','stabilizes','position'])
        page.wait_for_selector('#atlasSelection [data-injuries="atfl"] a[href="#pain/ankle-sprain"]')
        profile('atfl').click()
        page.wait_for_selector('#fa-host canvas')
        selected('atfl','en')
        page.go_back()
        restored('ligament.anterior-talofibular-ligament.r')
        page.click('#atlasJoints [href$="/ankle"]')
        page.wait_for_selector('#fa-host canvas')
        selected('ankle','en')
        page.click('#fa-back')
        restored('ligament.anterior-talofibular-ligament.r')
        select_entry('ligament','ligament.tibiocalcaneal-ligament.r')
        assert 'Grouped regional profile' in page.inner_text('.atlas-functional')
        assert profile('deltoid').count()==1
        assert 'incomplete' in check_record('deltoid','en',['attachments','restraint','stabilizes','position']).inner_text()
        select_entry('bone','bone.second-metatarsal-bone.r')
        assert 'Context only' in page.inner_text('.atlas-functional')
        context=check_record('mt2','en',['landmarks'])
        assert 'Pending documentation' in context.locator('[data-field=landmarks] + dd').inner_text()
        profile('mt2').click()
        page.wait_for_selector('#fa-host canvas')
        selected('mt2','en')
        page.click('#fa-back')
        head={k:p for k,p in graph.items() if p['region']=='head-neck'}
        for key,p in head.items():
            for part in p['geometry']['parts']:
                select_entry(p['type'],str(part['id']))
                assert profile(key).count()==1
                if key in ('atlasC1','axisC2'):
                    assert profile('cervical').count()==1
                else:
                    check_record(key,'en',['origin','primary'] if p['type']=='muscle' else ['landmarks'])
        hand={k:p for k,p in graph.items() if p['region']=='right-hand'}
        for key,p in hand.items():
            for part in p['geometry']['parts']:
                select_entry(p['type'],str(part['id']))
                assert profile(key).count()==1
                check_record(key,'en',['origin','insertion'] if p['type']=='muscle' else ['landmarks'])
        arm={k:p for k,p in graph.items() if p['region']=='right-elbow'}
        for key,p in arm.items():
            for part in p['geometry']['parts']:
                select_entry(p['type'],str(part['id']))
                assert profile(key).count()==1
                check_record(key,'en',['origin','primary'] if p['type']=='muscle' else ['landmarks'])
        shoulder={k:p for k,p in graph.items() if p['region']=='right-shoulder'}
        for key,p in shoulder.items():
            for part in p['geometry']['parts']:
                select_entry(p['type'],str(part['id']))
                assert profile(key).count()==1
                check_record(key,'en',['origin','insertion','primary'] if p['type']=='muscle' else ['landmarks','function'])
                assert not profile('deltoid').count()
                if key=='manubrium':
                    assert 'Midline' in page.inner_text('.atlas-profile')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.keyboard.press('Control+k')
        page.fill('#globalQuery','rotator cuff')
        page.press('#globalQuery','Enter')
        for muscle in catalogue['regions']['right-shoulder']['cuff']:
            page.wait_for_selector(f'#anatomyMatches a[href$="/{muscle}"]')
        page.locator('#anatomyMatches a[href$="/teresMinor"]').click()
        page.wait_for_selector('#fa-profile [data-field=primary]')
        page.locator('#fa-profile a[href$="/glenohumeral"]').first.press('Enter')
        def check_shoulder(lang):
            page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=graph['glenohumeral']['name'][lang])
            assert page.locator('#fa-list option').count()==12
            page.wait_for_selector('#fa-glenohumeral canvas')
            assert page.locator('#fa-motion option').evaluate_all('(xs)=>xs.map(o=>o.value)')==['gh-flex','gh-extend']
            assert ('fixed scapula' if lang=='en' else 'lopatica miruje') in page.inner_text('#fa-glenohumeral').lower()
            assert '24°' in page.inner_text('#fa-plane') and '10°' in page.inner_text('#fa-plane')
            page.select_option('#fa-speed','1.5')
            page.click('#fa-play')
            page.wait_for_function("()=>Number(document.querySelector('#fa-phase').value)>0")
            page.click('#fa-play')
            for m in [m for m in catalogue['movements'] if m['region']=='right-shoulder']:
                page.select_option('#fa-motion',m['id'])
                assert page.inner_text('#fa-glenohumeral-action')==m['description'][lang]
                page.locator('#fa-phase').press('Home')
                assert page.inner_text('#fa-angle')=='0°'
                page.locator('#fa-phase').press('End')
                assert page.inner_text('#fa-angle')==str(abs(m['illustration']))+'°'
                page.locator('#fa-host canvas').press('ArrowRight')
                for group in ['arm','girdle']:
                    page.locator('[data-layer="'+group+'"]').press('Space')
                    page.locator('[data-layer="'+group+'"]').press('Space')
                    page.locator('[data-alpha="'+group+'"]').press('ArrowLeft')
                page.click('#fa-focus')
                page.click('#fa-reset')
                assert page.input_value('#fa-phase')=='0'
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            for key,record in shoulder.items():
                page.select_option('#fa-list',key)
                page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=record['name'][lang])
                assert record['name']['latin'] in page.inner_text('#fa-profile')
                if key=='glenohumeral':
                    page.wait_for_selector('#fa-glenohumeral canvas')
                else:
                    assert not page.locator('#fa-host canvas,#fa-play,#fa-motion').count()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert all(page.locator('#fa-profile a[href="'+catalogue['sources'][src][1]+'"]').count() for src in record['sources'])
                for field in ('coordination','articularMotion','stability','primary','insertion'):
                    if record.get(field):
                        assert record[field][lang] in page.inner_text(f'[data-field={field}]+dd')
                targets=set(page.locator('#fa-profile a[href^="#groups/functional/"]').evaluate_all("aa=>aa.map(a=>a.hash.split('/')[2])"))
                assert targets<=shoulder.keys()|set(record['links'])
                if key=='glenohumeral':
                    owners=page.locator('[data-field=cuff]+dd a').evaluate_all("aa=>aa.map(a=>a.hash.split('/')[2])")
                    assert set(owners)==set(catalogue['regions']['right-shoulder']['cuff'])
                    assert not page.locator('.fa-rom').count()
            page.select_option('#fa-list','glenohumeral')
            page.wait_for_selector('#fa-profile [data-field=stability]')
        # The evidence response can finish after the functional route replaces the muscle overview.
        assert not page.locator('#profile').count()
        page.evaluate('()=>science.load()')
        assert page.input_value('#fa-list')=='glenohumeral'
        def check_head(lang):
            page.goto(base+'#groups/functional/atlantoAxial')
            page.wait_for_selector('#fa-profile [data-field=articularMotion]')
            assert page.locator('#fa-list option').count()==12
            for key,entry in head.items():
                page.select_option('#fa-list',key)
                page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=entry['name'][lang])
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert not page.locator('#fa-play,#fa-motion,#fa-host canvas').count()
                for field in ('articularMotion','restraint','attachments','primary','secondary','function'):
                    if entry.get(field) and isinstance(entry[field],dict):
                        assert entry[field][lang] in page.inner_text(f'[data-field={field}]+dd')
                assert all(page.locator('#fa-profile a[href="'+catalogue['sources'][src][1]+'"]').count() for src in entry['sources'])
            page.select_option('#fa-list','atlantoAxial')
            page.locator('[data-field=associated]+dd a[href$="/alarLigament"]').press('Enter')
            page.wait_for_selector('#fa-profile [data-field=restraint]')
            assert page.locator('[data-field=attachmentBones]+dd a').count()==2
            page.goto(base+'#groups/functional/glenohumeral')
        def check_hand(lang):
            page.goto(base+'#groups/functional/radiocarpal')
            page.wait_for_selector('#fa-profile [data-field=passive]')
            assert page.locator('#fa-list option').count()==12
            for key,entry in hand.items():
                page.select_option('#fa-list',key)
                page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=entry['name'][lang])
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                if entry['type']=='joint':
                    assert entry['articularMotion'][lang] in page.inner_text('[data-field=articularMotion]+dd')
                    assert page.locator('[data-field=compare]+dd a').count()==3
                    if key=='indexPIP':
                        page.wait_for_selector('#fa-indexPIP canvas')
                        for action,angles in [('pip-flex',['0\u00b0','35\u00b0']),('pip-extend',['35\u00b0','0\u00b0'])]:
                            page.select_option('#fa-motion',action)
                            for button,angle in zip(['Home','End'],angles):
                                page.locator('#fa-phase').press(button)
                                assert page.inner_text('#fa-angle')==angle
                        layer=page.locator('[data-layer="indexMiddle"]')
                        for expected in [False,True]:
                            layer.locator('..').click()
                            assert layer.is_checked()==expected
                    else:
                        assert not page.locator('#fa-play,#fa-motion').count()
            page.select_option('#fa-list','indexPIP')
            page.locator('[data-field=compare]+dd a[href$="/thumbCMC"]').press('Enter')
            page.wait_for_function("()=>document.querySelector('#fa-list').value==='thumbCMC'")
            page.goto(base+'#groups/functional/glenohumeral')
        def check_explorer(lang,width):
            page.set_viewport_size(dict(width=width,height=870))
            page.goto(base+'#groups/explorer')
            page.wait_for_selector('#fa-explorer canvas')
            assert page.locator('#fa-motion option').count()==4
            timeline=page.get_by_role('slider',name='Illustrative angle' if lang=='en' else 'Ilustrativni kut',exact=True)
            assert timeline.get_attribute('id')=='fa-phase'
            timeline.press('ArrowRight')
            assert timeline.input_value()=='1' and timeline.evaluate('e=>e.matches(":focus-visible")')
            timeline.press('Home')
            assert page.input_value('#fa-motion')=='elbow-flex'
            assert page.locator('#fa-explorer h2').inner_text()==('Structures and roles' if lang=='en' else 'Strukture i uloge')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            for n,pct in enumerate([0,50,100]):
                page.locator(f'[data-stop="{n}"]').press('Enter')
                assert page.input_value('#fa-phase')==str(pct)
                assert str(pct)+'%' in page.inner_text('#me-stage')
                assert page.inner_text('#fa-angle')==str(60*pct//100)+chr(176)
            for view in page.locator('[data-camera]').all():
                view.click()
            for bone in ('radius','ulna','humerus'):
                layer=page.locator('[data-layer="'+bone+'"]')
                layer.locator('..').click()
                assert not layer.is_checked()
                layer.locator('..').click()
            assert page.locator('#me-note').is_visible()
            page.emulate_media(reduced_motion='no-preference')
            page.wait_for_selector('#fa-play')
            page.select_option('#fa-speed','0.5')
            page.click('#fa-play')
            page.wait_for_function('Number(document.querySelector("#fa-phase").value)>0 && Number(document.querySelector("#fa-phase").value)<100')
            page.click('#fa-play')
            frozen=page.input_value('#fa-phase')
            page.wait_for_timeout(120)
            assert page.input_value('#fa-phase')==frozen
            page.emulate_media(reduced_motion='reduce')
            page.wait_for_selector('#me-note')
            page.locator('#fa-explorer a[href$="/brachialis"]').first.click()
            page.wait_for_function('document.querySelector("#fa-list")?.value==="brachialis"')
            page.go_back()
            page.wait_for_selector('#fa-explorer canvas')
            page.goto(base+'#groups/functional/elbow')
            page.wait_for_selector('#fa-elbow canvas')
            assert page.locator('#fa-motion option').count()==2
        def check_arm(lang):
            page.goto(base+'#groups/functional/elbow')
            def pending():
                return page.evaluate('functionalAtlas.label("Source summary · independent review pending")')
            page.wait_for_selector('#fa-profile [data-field=flexion]')
            for key,entry in arm.items():
                page.select_option('#fa-list',key)
                page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=entry['name'][lang])
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert pending() in page.inner_text('#fa-profile')
                for source in entry['sources']:
                    url=catalogue['sources'][source][1]
                    assert page.locator('#fa-profile a[href="'+url+'"]').count(),(key,source)
                if entry['type']=='joint':
                    assert entry['articularMotion'][lang] in page.inner_text('[data-field=articularMotion]+dd')
                    page.wait_for_selector('#fa-'+key+' canvas')
                    assert page.inner_text('#fa-plane')==page.evaluate(
                        'functionalAtlas.label("Fixed model axes and playback angles are illustrative, not measured mobility.")')
                    actions=['elbow-flex','elbow-extend'] if key=='elbow' else ['forearm-pronate','forearm-supinate']
                    for action in actions:
                        page.select_option('#fa-motion',action)
                        page.locator('#fa-phase').press('End')
                        assert page.input_value('#fa-phase')=='100'
                        page.locator('#fa-reset').click()
                    assert page.locator('[data-field=compare]+dd a').count()==2
                    assert bool(page.locator('[data-field=pronation]').count())==(key!='elbow')
            page.select_option('#fa-list','elbow')
            page.wait_for_selector('[data-field=flexion]')
            page.locator('[data-field=flexion]+dd a[href$="/biceps"]').press('Enter')
            page.wait_for_selector('[data-field=secondary]')
            page.goto(base+'#groups/functional/glenohumeral')
        page.evaluate("""async()=>{
          const mesh=await functionalScene.asset('right-elbow'),rest=mesh.points;
          const rig=motionPose.elbowRig(mesh.parts,rest.slice());
          const part=id=>mesh.parts.find(p=>p.id===id);
          const mm=name=>mesh.centersMM[name].map(x=>x/1000);
          const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
          const pt=(v,j)=>Array.from(v.subarray(j,j+3));
          const db=await loadJSON('functional-atlas');
          for(const hinge of [true,false]){
            const [forward,back]=db.movements.filter(m=>m.region==='right-elbow'&&(m.joint==='elbow')===hinge);
            const {controls,binding}=motionPose.regionalMovement(db,forward);
            const a=mm(hinge?'trochlea':'radialHead'),b=mm(hinge?'capitulum':'ulnarHead');
            const axis=b.map((x,i)=>(hinge?1:-1)*(x-a[i])/dist(a,b));
            if(dist(axis,binding.axis)>1e-6||dist(a,binding.anchor)>1e-6)throw Error('Axis fit');
            const tip=part('radius');
            let j=3*tip.first;
            for(let k=j;k<3*(tip.first+tip.size);k+=3)if(rest[k+1]<rest[j+1])j=k;
            let previous=pt(rest,j);
            for(let step=0;step<=100;step++){
              const angle=controls.angle(forward,step/100);
              const frame=rig.deform(forward.rig,angle).slice();
              const reverse=rig.deform(back.rig,controls.angle(back,1-step/100));
              const end=pt(frame,j);
              if(dist(previous,end)>.004||step===50&&end[2]<=rest[j+2])throw Error('Forearm direction or jump');
              previous=end;
              for(const p of mesh.parts){
                const fixed=p.id==='humerus'||(!hinge&&p.id==='ulna');
                for(let i=3*p.first;i<3*(p.first+p.size);i++){
                  if(!Number.isFinite(frame[i])||Math.abs(frame[i]-reverse[i])>1e-6||
                    ((fixed||!step)&&frame[i]!==rest[i]))throw Error('Incorrect return or reference '+p.id);
                  if(i%3===0&&!fixed&&step%10===0){
                    for(const pivot of [a,b])if(Math.abs(dist(pt(frame,i),pivot)-dist(pt(rest,i),pivot))>1e-6)
                      throw Error('Axis drift');
                  }
                }
              }
              for(const sample of Object.values(mesh.probes)){
                const k=3*(part(sample.bone).first+sample.vertex);
                if(Math.abs(dist(pt(frame,k),end)-dist(pt(rest,k),pt(rest,j)))>1e-6&&
                   (hinge||sample.bone==='radius'))throw Error('Insertion drift');
              }
            }
            if(hinge?previous[2]<.14:previous[0]-rest[j]<.016)throw Error('Insufficient distal sweep');
          }
        }""")
        check_shoulder('en')
        page.evaluate('''async()=>{
          const db=await loadJSON('functional-atlas'),mesh=await functionalScene.asset('right-shoulder');
          const rig=motionPose.shoulderRig(mesh.parts,mesh.points.slice()),base=mesh.points;
          const [px,py,pz]=rig.anchors.glenohumeral,fit=mesh.fit;
          const byId=Object.fromEntries(mesh.parts.map(p=>[p.id,p]));
          const vertices=id=>Array.from({length:byId[id].size},(_,i)=>3*(byId[id].first+i));
          const moving=['humerus','ulna','radius'],fixed=['scapula','clavicle','manubrium'];
          if(mesh.parts.length!==6||!moving.concat(fixed).every(k=>byId[k]))throw Error('Shoulder ownership');
          const radius=i=>Math.hypot(base[i]-px,base[i+1]-py,base[i+2]-pz);
          const head=vertices('humerus').filter(i=>base[i]>-.169&&base[i+1]>1.370&&base[i+2]<-.018);
          const rim=vertices('scapula').filter(i=>radius(i)<.0255);
          const rms=Math.sqrt(head.reduce((s,i)=>s+(radius(i)*1000-fit.radius)**2,0)/head.length);
          if(fit.unit!=='mm'||head.length!==fit.headSamples||rms>1||rim.length<60||
             Math.hypot(...fit.head.map((v,k)=>v-1000*rig.anchors.glenohumeral[k]))>.001)
            throw Error('Shoulder pivot mismatch');
          const upper=vertices('humerus').filter(i=>radius(i)<.033);
          const elbow=vertices('humerus').reduce((i,j)=>base[i+1]<base[j+1]?i:j);
          const actions=db.movements.filter(m=>m.region==='right-shoulder');
          if(actions.length!==2)throw Error('Unexpected shoulder action');
          const first=actions[0];
          for(const bad of [{...first,id:'gh-abduct'},{...first,id:'gh-rotate'},{...first,rig:'hip'},
                            {...first,joint:'acromioclavicular'}]){
            if(motionPose.regionalMovement(db,bad).supported)throw Error('Unexpected shoulder binding');
          }
          for(const move of actions){
            const {binding,controls}=motionPose.regionalMovement(db,move);
            if(binding.joint!=='glenohumeral'||String(binding.axis)!=='-1,0,0')throw Error('Shoulder axis');
            const old=base.slice();
            for(let step=0;step<=controls.steps;step++){
              const angle=controls.angle(move,step/controls.steps);
              const frame=rig.deform(move.rig,angle),a=-angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
              if(!step&&!frame.every((v,i)=>base[i]===v))throw Error('Shoulder neutral');
              if(step&&(frame[elbow+2]-old[elbow+2])*angle<=0)throw Error('Wrong arm direction');
              if(frame.some((x,i)=>!Number.isFinite(x)||Math.abs(x-old[i])>.003))throw Error('Frame jump');
              for(const k of fixed.concat(moving)){
                const part=byId[k],mobile=moving.includes(k);
                if(binding.boneMoves(k)!==mobile)throw Error('Arm mask '+k);
                for(let i=3*part.first;i<3*(part.first+part.size);i+=3){
                  if(frame[i]!==base[i])throw Error('Out of plane '+k);
                  if(!mobile){
                    if(frame[i+1]!==base[i+1]||frame[i+2]!==base[i+2])throw Error('Shoulder girdle drift');
                    continue;
                  }
                  const y=base[i+1]-py,z=base[i+2]-pz;
                  if(Math.hypot(frame[i+1]-py-c*y+s*z,frame[i+2]-pz-s*y-c*z)>2e-7)
                    throw Error('Rigid arm or pivot drift '+k);
                }
              }
              if(step%25===0){
                // Surface sampling QA only. No cartilage or joint-space measurement.
                let best=Infinity;
                for(const i of rim)for(const j of upper){
                  const dx=frame[i]-frame[j],dy=frame[i+1]-frame[j+1],dz=frame[i+2]-frame[j+2];
                  best=Math.min(best,dx*dx+dy*dy+dz*dz);
                }
                if(!(best>0&&best<.004**2))throw Error('Socket separation '+step);
              }
              old.set(frame);
            }
            if(!rig.deform(move.rig,0).every((v,i)=>v===base[i]))throw Error('Shoulder reset');
          }
        }''')
        page.evaluate("""async()=>{
          const db=await loadJSON('functional-atlas');
          const pose=t=>motionPose('explorer-walk',t).bones;
          const point=(b,i,x,y,z)=>[0,1,2].map(k=>{
            const j=i*16+k;
            return b[j]*x+b[j+4]*y+b[j+8]*z+b[j+12];
          });
          const dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));
          const start=pose(0),last=pose(1);
          for(const t of [.00001,.99999]){
            if(!pose(t).every((x,i)=>Math.abs(x-start[i])<.001))throw Error('Whole-body seam');
          }
          for(const t of [0,.125,.25,.5,.75]){
            const marks=motionPose('explorer-walk',t).props.slice(1);
            if(!marks.some(([xyz])=>Math.abs(xyz[2]+.72*t-.18)<1e-6))throw Error('Ground reference');
          }
          if(!start.every((v,i)=>Math.abs(v-last[i])<1e-8))throw Error('Loop mismatch');
          for(const s of [-1,1]){
            const leg=s===1?6:12;
            const foot=(b,z)=>point(b,leg+2,s*.074,.001,z-.038);
            const H=[s*.087,.85,-.016],K=[s*.08,.434,-.032],A=[s*.074,.078,-.038];
            // Sagittal projection: +Z forward, flexion positive. Each leg starts
            // its own clock at heel contact. Bounds below are rig regressions.
            const tilt=(a,b)=>Math.atan2(b[2]-a[2],a[1]-b[1])*180/Math.PI;
            const flex=[];
            let midReach;
            const reach=dist(H,K)+dist(K,A);
            let prev=pose(s===1?.5:0);
            for(let i=0;i<=1000;i++){
              const u=i/1000,t=(u+(s===1?.5:0))%1,b=pose(t);
              if(!b.every(Number.isFinite))throw Error('Invalid pose');
              const h=point(b,1,...H),k=point(b,leg,...K),a=point(b,leg+2,...A);
              if(dist(h,point(b,leg,...H))>1e-6||dist(k,point(b,leg+1,...K))>1e-6||
                 dist(a,point(b,leg+1,...A))>.0005)throw Error('Leg continuity '+i);
              flex.push(tilt(h,k)-tilt(k,a));
              if(Math.abs(dist(h,k)-dist(H,K))>1e-6||Math.abs(dist(k,a)-dist(K,A))>1e-6||
                 dist(h,a)>=reach-.0001)throw Error('Walking reach '+i);
              if(i===250)midReach=dist(h,a);
              if(dist(h,point(prev,1,...H))>.004||dist(k,point(prev,leg,...K))>.004||
                 dist(a,point(prev,leg+2,...A))>.004)throw Error('Walking joint jump '+i);
              const heel=foot(b,-.052),toe=foot(b,.16);
              const low=Math.min(heel[1],toe[1]);
              if(i<=600){
                if(Math.abs(low)>1e-6)throw Error('Stance height '+i);
                const pivot=i<440?heel:toe;
                if(Math.abs(pivot[2]+.72*u-.18-(i<440?-.052:.16))>1e-6)throw Error('Sliding '+i);
              }else if(i<1000&&low<=0)throw Error('Swing clearance '+i);
              if(dist(foot(prev,.16),toe)>.004)throw Error('Toe jump '+i);
              if(!i){
                const wrist=point(b,leg-1,s*.26,.858,.014);
                if(wrist[2]>=0||a[2]<=0)throw Error('Arm opposition');
              }
              const stage=db.walking.stages.findLast(x=>x.at<=t);
              const support=t<.1||t>=.5&&t<.6?'both':t<.5?'right':'left';
              if(stage.support!==support)throw Error('Support mismatch');
              prev=b;
            }
            // Loading, extension, then renewed flexion into swing (Fukuchi Fig 3G).
            if(!(flex[100]>flex[0]+3 && flex[100]>flex[250]+1 &&
                 flex[250]>flex[400]+1 && flex[500]>flex[400]+5 &&
                 flex[600]>flex[500]+5 && flex[700]>flex[600]+5 &&
                 flex[950]<flex[700]))throw Error('Walking phase order '+s);
            // Recover at least half the old midstance deficit in both measures.
            if(midReach<(reach+.73998)/2)throw Error('Midstance reach regression');
            if(flex[250]>33.47/2)throw Error('Retained crouch '+s);
          }
        }""")
        roles=catalogue['walking']['roles']
        for row in roles['both']+roles['single']:
            assert row['source'] in catalogue['sources']
            for key in row['profiles']:
                peer=graph[key]['counterpart']['id']
                assert graph[key]['side']=='right' and graph[peer]['side']=='left'
                assert graph[peer]['counterpart']['id']==key
            for key in row.get('rightOnly',[]):
                assert graph[key]['side']=='right' and not graph[key]['counterpart']['id']
        assert all(k in graph for k in roles['examples'])
        page.evaluate("""async()=>{
          const db=await loadJSON('functional-atlas');
          const pose=t=>motionPose('explorer-run',t).bones;
          const point=(b,i,x,y,z)=>[0,1,2].map(k=>{
            const j=i*16+k;
            return b[j]*x+b[j+4]*y+b[j+8]*z+b[j+12];
          });
          const dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));
          const start=pose(0),last=pose(1);
          for(const t of [.00001,.99999])
            if(!pose(t).every((v,i)=>Math.abs(v-start[i])<.001))throw Error('Running seam');
          for(const t of [0,.16,.50,.66]){
            const marks=motionPose('explorer-run',t).props.slice(1);
            const footZ=.15-1.8*(t%0.5);
            if(!marks.some(([xyz])=>Math.abs(xyz[2]-footZ)<1e-6))throw Error('Running ground');
          }
          if(!start.every((v,i)=>Math.abs(v-last[i])<1e-8))throw Error('Loop mismatch');
          for(const s of [-1,1]){
            const leg=s===1?6:12;
            const foot=(b,z)=>point(b,leg+2,s*.074,.001,z-.038);
            const H=[s*.087,.85,-.016],K=[s*.08,.434,-.032],A=[s*.074,.078,-.038];
            // Flexion proxies in the YZ plane, aligned to this leg's contact.
            // Ratios distinguish loading from heel recovery on this rig only.
            const tilt=v=>Math.atan2(v[2],-v[1])*180/Math.PI;
            const knee=[],ankle=[],hip=[];
            let prev=pose(s===1?.5:0);
            for(let i=0;i<=1000;i++){
              const u=i/1000,t=(u+(s===1?.5:0))%1,b=pose(t);
              if(!b.every(Number.isFinite))throw Error('Invalid pose');
              const h=point(b,1,...H),k=point(b,leg,...K),a=point(b,leg+2,...A);
              if(dist(h,point(b,leg,...H))>1e-6||dist(k,point(b,leg+1,...K))>1e-6||
                 dist(a,point(b,leg+1,...A))>.0005)throw Error('Leg continuity '+s+' '+i+' '+dist(a,point(b,leg+1,...A)));
              const thigh=tilt(k.map((v,j)=>v-h[j])),shin=tilt(a.map((v,j)=>v-k[j]));
              const sole=(leg+2)*16;
              knee.push(thigh-shin);
              hip.push(thigh);
              ankle.push(Math.atan2(b[sole+9],b[sole+10])*180/Math.PI-shin);
              if(Math.abs(dist(h,k)-dist(H,K))>1e-6||Math.abs(dist(k,a)-dist(K,A))>1e-6||
                 dist(h,a)>=dist(H,K)+dist(K,A)-.0001)throw Error('Run reach '+s+' '+i);
              const heel=foot(b,-.052),toe=foot(b,.16);
              const low=Math.min(heel[1],toe[1]);
              if(i<=320){
                if(Math.abs(low)>1e-6)throw Error('Stance height '+i);
                const pivot=i<150?heel:toe;
                if(Math.abs(pivot[2] +1.8*u-.235-(i<150?-.052:.16))>1e-6)throw Error('Sliding '+i);
              }else if(i<1000&&low<=0)throw Error('Swing clearance '+i);
              if(dist(foot(prev,.16),toe)>.004)throw Error('Toe jump '+i);
              if(!i){
                const wrist=point(b,leg-1,s*.26,.858,.014);
                if(wrist[2]>=0||a[2]<=0)throw Error('Arm opposition');
              }
              const stage=db.running.stages.findLast(x=>x.at<=t);
              const support=t<.32?'right':t>=.5&&t<.82?'left':'flight';
              if(stage.support!==support)throw Error('Support mismatch');
              prev=b;
            }
            const peak=Math.max(...knee),when=knee.indexOf(peak);
            if(!(knee[0]<knee[160] && knee[160]>knee[320] &&
                 peak>knee[160] && when>500 && when<820 && knee[900]<peak &&
                 hip[0]>hip[320] && hip[750]>hip[320]))throw Error('Running recovery order '+s);
            if(!(ankle[160]>ankle[0] && ankle[410]<0 && ankle[700]>ankle[410]))
              throw Error('Run ankle reversal '+s);
            // Reject the old deep crouch and early overfold without prescribing ROM.
            if(knee[160]>=66 || peak>=120)throw Error('Running crouch regression '+s);
          }
        }""")
        run=catalogue['running']
        roles_run=run['roles']
        assert [x['role'] for x in run['stages']]==['early','late','flight']*2
        assert catalogue['sources']['hamnerRun2010'][1]=='https://pubmed.ncbi.nlm.nih.gov/20691972/'
        for kind in ('early','late','swing'):
            row=roles_run[kind]
            assert row['source'] in catalogue['sources']
            for key in row['profiles']+row.get('related',[]):
                peer=graph[key]['counterpart']['id']
                assert graph[key]['side']=='right' and graph[peer]['side']=='left'
                assert graph[peer]['counterpart']['id']==key
            for key in row.get('rightOnly',[]):
                assert graph[key]['side']=='right' and graph[key]['counterpart']['id'] is None
            for field in ('title','body'):
                assert all(row[field][lang] for lang in ('hr','en'))
        rise=catalogue['sitToStand']
        assert rise['sources'][0]=='chairRise' and catalogue['sources']['chairRise'][1].endswith('/2217543/')
        for stop in rise['stages']:
            for key in stop['profiles']:
                assert key in graph and graph[key]['sources']
                assert all(graph[key]['name'][lang] for lang in ('hr','en'))
            assert all(stop[k][lang] for k in ('label','note') for lang in ('hr','en'))
        page.evaluate("""()=>{
          const pose=t=>motionPose('explorer-rise',t);
          const point=(b,i,x,y,z)=>[0,1,2].map(k=>{
            const j=i*16+k;
            return b[j]*x+b[j+4]*y+b[j+8]*z+b[j+12];
          });
          const dist=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));
          const first=pose(0),seat=JSON.stringify(first.props);
          let high=0,peak=0,prev;
          for(let i=0;i<=200;i++){
            const p=pose(i/200),b=p.bones;
            if(!b.every(Number.isFinite)||JSON.stringify(p.props)!==seat||p.props.length!==1)throw Error('Seat moved');
            if(prev&&b.some((v,j)=>Math.abs(v-prev[j])>.05))throw Error('Rise jump');
            prev=b;
            for(const s of [-1,1]){
              const j=s===1?6:12,H=[s*.087,.85,-.016],K=[s*.08,.434,-.032],A=[s*.074,.078,-.038];
              const hip=point(b,1,...H),knee=point(b,j,...K);
              if(dist(hip,point(b,j,...H))>1e-6||dist(knee,point(b,j+1,...K))>1e-6||
                 dist(point(b,j+1,...A),point(b,j+2,...A))>.0001)throw Error('Disconnected leg '+i);
              if(dist(point(b,j+2,...A),[s*.087,.078,.40])>1e-6)throw Error('Foot drift');
              if(knee[2]>high){high=knee[2];peak=i;}
              const shoulder=point(b,0,s*.173,1.38,-.029);
              if(i<=52&&Math.abs(hip[2])>.03)throw Error('Seat position');
              if(i===52&&shoulder[2]-hip[2]<.2)throw Error('Forward lean');
              if(i<=52&&Math.abs(hip[1]-.484)>.003)throw Error('Seated height');
              if(i>52&&hip[1]<=.483)throw Error('Seat clearance');
              if(i>=176&&(hip[1]<.848||Math.abs(hip[2]-.4)>.001))throw Error('Upright');
            }
          }
          if(peak!==86||high<.49)throw Error('Dorsiflexion stop');
        }""")
        def check_injuries(lang):
            index=read('pain-atlas')
            pain=read('pain')
            topics={t['id']:t for t in pain['topics']}
            for key in ['gastro','achilles','left-achilles','atfl','left-atfl','cfl','left-cfl']:
                page.goto(base+'#groups/functional/'+key)
                page.wait_for_function('k=>document.querySelector("#fa-list")?.value===k',arg=key)
                page.wait_for_selector('#fa-host canvas')
                if key=='gastro':
                    assert page.locator('[data-injuries]').count()==0
                    continue
                panel=page.locator('[data-injuries="'+key+'"]')
                panel.wait_for(state='visible')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                rows=[r for r in index['relationships'] if key in r['structureIds']]
                assert panel.locator('li').count()==len(rows)
                assert panel.locator('h3').inner_text()==('Related injuries' if lang=='en' else 'Povezane ozljede')
                for i,row in enumerate(rows):
                    line=panel.locator('li').nth(i)
                    tid=row['topicId']
                    assert line.locator('[data-injury-topic]').inner_text()==topics[tid]['name'][lang]
                    assert row['functionMayChange'][lang] in line.inner_text()
                    urls=[pain['sources'][row['conditionSource']]['url']]
                    if row['associationSource']!=row['conditionSource']:
                        urls.append(index['sources'][row['associationSource']][1])
                    assert line.locator('a[target="_blank"]').evaluate_all('xs=>xs.map(a=>a.href)')==urls
                panel.locator('[data-injury-topic]').last.press('Enter')
                page.wait_for_selector('#painTitle')
                assert page.inner_text('#painTitle')==topics[rows[-1]['topicId']]['name'][lang]
                page.locator('#painDetail small a[href="#groups/functional/'+key+'"]').press('Enter')
                page.wait_for_function('k=>document.querySelector("#fa-list")?.value===k',arg=key)
                panel.wait_for(state='visible')
            page.goto(base+'#pain/plantar-heel')
            page.wait_for_selector('#painTitle')
            assert page.locator('#painDetail a[href^="#groups/functional/"]').count()==0
        def check_rise(lang,width):
            page.set_viewport_size(dict(width=width,height=870))
            page.goto(base+'#groups/explorer/rise')
            page.wait_for_selector('#fa-explorer canvas')
            assert page.input_value('#fa-motion')=='explorer-rise'
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert not page.locator('#fa-play').is_visible()
            for i,event in enumerate(rise['stages']):
                page.locator('[data-event="'+str(i)+'"]').press('Enter')
                assert page.input_value('#fa-phase')==str(round(event['at']*100))
                assert event['label'][lang] in page.inner_text('#me-stage')
                panel=page.locator('.rise-roles [data-interval]:visible')
                assert panel.count()==1
                assert [v.split('/')[-1] for v in panel.locator('a').evaluate_all('xs=>xs.map(a=>a.hash)')]==event['profiles']
                assert page.inner_text('#walk-support')==rise['support'][event['support']][lang]
            page.emulate_media(reduced_motion='no-preference')
            page.wait_for_selector('#fa-play:enabled')
            page.select_option('#fa-speed','1.5')
            page.locator('#fa-phase').press('Home')
            page.click('#fa-play')
            page.wait_for_function('document.querySelector("#fa-phase").value==="100"')
            page.wait_for_timeout(140)
            assert page.input_value('#fa-phase')=='100'
            assert rise['stages'][-1]['label'][lang] in page.inner_text('#me-stage')
            page.click('#fa-play')
            page.wait_for_function('Number(document.querySelector("#fa-phase").value)<25')
            page.emulate_media(reduced_motion='reduce')
            page.select_option('#fa-motion','explorer-walk')
            page.wait_for_selector('.walk-roles')
            page.select_option('#fa-motion','explorer-rise')
            page.wait_for_selector('.rise-roles')
            page.click('[data-event="2"]')
            page.click('.rise-roles a[href$="/gluteMax"]')
            page.wait_for_function('document.querySelector("#fa-list")?.value==="gluteMax"')
        def check_run(lang,width):
            page.set_viewport_size(dict(width=width,height=870))
            page.goto(base+'#groups/explorer/run')
            page.wait_for_selector('#fa-explorer canvas')
            assert page.input_value('#fa-motion')=='explorer-run'
            assert page.locator('.run-roles').count()==1
            assert not page.locator('#fa-play').is_visible()
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            for i,t in enumerate([0,16,32,50,66,82]):
                page.locator('[data-event="'+str(i)+'"]').press('Enter')
                assert page.input_value('#fa-phase')==str(t)
                event=catalogue['running']['stages'][i]
                assert event['label'][lang] in page.inner_text('#me-stage')
                assert page.inner_text('#walk-support')==catalogue['running']['support'][event['support']][lang]
                panel=page.locator('.run-roles dl:visible')
                assert panel.count()==1 and int(panel.get_attribute('data-interval'))==i
                assert page.locator('.run-roles h3').inner_text()==roles_run['title'][lang]
                assert roles_run['scope'][lang] in page.inner_text('.run-roles')
                if event['support']=='flight':
                    assert roles_run['flight'][lang] in panel.inner_text()
                    assert not panel.locator('[data-leg]').count()
                else:
                    side=event['support']
                    other='left' if side=='right' else 'right'
                    row=panel.locator('[data-leg="'+side+'"]')
                    assert roles_run[event['role']]['body'][lang] in row.inner_text()
                    assert roles_run['swing']['body'][lang] in panel.locator('[data-leg="'+other+'"]').inner_text()
                    assert row.locator('a[href$="/20691972/"]').count()==1
                    if event['role']=='late':
                        row.locator('summary').press('Enter')
                        assert roles_run['late']['anatomy'][lang] in row.inner_text()
                    elif side=='left':
                        assert roles_run['missing'][lang] in row.inner_text()
                    for link in panel.locator('a[href^="#groups/functional/"]').all():
                        key=link.get_attribute('href').split('/')[-1]
                        assert graph[key]['side']==link.locator('xpath=ancestor::div[@data-leg]').get_attribute('data-leg')
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.locator('#fa-phase').press('End')
            assert page.locator('.run-roles [data-interval="0"]').is_visible()
            assert page.locator('[data-event="0"]').get_attribute('aria-pressed')=='true'
            page.emulate_media(reduced_motion='no-preference')
            page.wait_for_selector('#fa-play:enabled')
            for speed in ['0.5','1','1.5']:
                page.select_option('#fa-speed',speed)
                shown=page.inner_text('#run-speed').replace(',','.').split()[-2]
                assert abs(float(shown)-2.25*float(speed))<.0051
            page.click('#fa-play')
            page.wait_for_function('0<Number(document.querySelector("#fa-phase").value)&&Number(document.querySelector("#fa-phase").value)<80')
            page.click('#fa-play')
            page.emulate_media(reduced_motion='reduce')
            page.select_option('#fa-motion','explorer-walk')
            page.wait_for_selector('.walk-roles')
            page.select_option('#fa-motion','explorer-run')
            page.wait_for_selector('[data-event="5"]')
            assert page.locator('#fa-host canvas').count()<=1
            page.goto(base+'#groups/explorer')
            page.wait_for_selector('#fa-explorer canvas')
        def check_walking(lang,width):
            page.set_viewport_size(dict(width=width,height=860))
            page.goto(base+'#groups/explorer')
            page.wait_for_selector('#fa-explorer canvas')
            page.select_option('#fa-motion','explorer-walk')
            page.wait_for_selector('#fa-explorer [data-event="0"]')
            page.wait_for_selector('#fa-explorer canvas')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert not page.locator('#fa-play').is_visible()
            for i,t in enumerate([0,10,50,60]):
                page.locator('[data-event="'+str(i)+'"]').press('Enter')
                assert page.input_value('#fa-phase')==str(t)
                assert page.locator('#walk-support').inner_text()==catalogue['walking']['support'][catalogue['walking']['stages'][i]['support']][lang]
                panel=page.locator('.walk-roles dl:visible')
                assert panel.count()==1 and int(panel.get_attribute('data-interval'))==i
                assert page.locator('.walk-roles h3').inner_text()==roles['title'][lang]
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                for side in ['right','left']:
                    row=panel.locator('[data-leg="'+side+'"]')
                    assert row.count()>=1
                    for href in row.locator('a[href^="#groups/functional/"]').evaluate_all('xs=>xs.map(a=>a.hash)'):
                        assert graph[href.split('/')[-1]]['side']==side
                if i in (0,2):
                    target='left-soleus' if i==0 else 'soleus'
                    assert panel.locator('a[href$="/'+target+'"]').count()==1
                else:
                    assert roles['single'][-1]['body'][lang] in panel.inner_text()
            page.locator('.walk-roles summary').press('Enter')
            assert page.locator('.walk-roles details a[href$="/semitendinosus"]').is_visible()
            page.locator('#fa-phase').press('End')
            assert page.locator('[data-interval="0"]').is_visible()
            assert page.locator('[data-event="0"]').get_attribute('aria-pressed')=='true'
            page.click('[data-angle="0"]')
            page.select_option('#walk-layer',index=1)
            page.emulate_media(reduced_motion='no-preference')
            page.wait_for_selector('#fa-play:enabled')
            page.select_option('#fa-speed','1.5')
            page.click('#fa-play')
            page.wait_for_function('0<Number(document.querySelector("#fa-phase").value)&&Number(document.querySelector("#fa-phase").value)<80')
            page.click('#fa-play')
            page.emulate_media(reduced_motion='reduce')
            page.select_option('#fa-motion','elbow-flex')
            page.wait_for_selector('#fa-explorer [data-stop="0"]')
        check_injuries('en')
        check_rise('en',1440)
        check_run('en',1440)
        check_walking('en',1440)
        check_explorer('en',1440)
        check_arm('en')
        page.evaluate("""async()=>{
          const mesh=await functionalScene.asset('right-hand'),rest=mesh.points;
          const rig=motionPose.pipRig(mesh.parts,rest.slice());
          const db=await loadJSON('functional-atlas');
          const [flex,extend]=db.movements.filter(m=>m.joint==='indexPIP');
          const {controls,binding}=motionPose.regionalMovement(db,flex);
          const [b,a]=mesh.axisMM.map(p=>p.map(x=>x/1000));
          const dist=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i]));
          const axis=b.map((v,k)=>(v-a[k])/dist(a,b));
          if(dist(binding.anchor,a)>1e-7||dist(binding.axis,axis)>1e-6)throw Error('PIP axis');
          const point=(v,i)=>Array.from(v.subarray(i,i+3));
          const middle=mesh.parts.find(p=>p.id==='indexMiddle');
          let tip=3*middle.first;
          for(let j=tip;j<3*(middle.first+middle.size);j+=3)
            if(dist(point(rest,j),a)>dist(point(rest,tip),a))tip=j;
          let last=point(rest,tip);
          for(let step=0;step<=100;step++){
            const frame=rig.deform(flex.rig,controls.angle(flex,step/100)).slice();
            const back=rig.deform(extend.rig,controls.angle(extend,1-step/100));
            for(const p of mesh.parts)for(let i=3*p.first;i<3*(p.first+p.size);i+=3){
              const v=point(frame,i),q=point(rest,i);
              if(!v.every(Number.isFinite)||dist(v,point(back,i))>1e-7||
                 ((!step||p.id==='indexProximal')&&dist(q,v)>0))throw Error('PIP relative motion');
              for(const x of [a,b])if(Math.abs(dist(v,x)-dist(q,x))>2e-7)throw Error('PIP drift');
            }
            const now=point(frame,tip);
            if(step&&(now[2]<=last[2]||dist(last,now)>.00025))throw Error('PIP direction');
            last=now;
          }
          if(dist(last,point(rest,tip))<.009)throw Error('Stationary middle phalanx');
        }""")
        check_hand('en')
        check_head('en')
        page.set_viewport_size(dict(width=1440,height=900))
        page.click('button[lang="hr"]')
        page.click('#themeToggle')
        check_shoulder('hr')
        page.set_viewport_size(dict(width=390,height=844))
        check_injuries('hr')
        check_rise('hr',390)
        check_run('hr',390)
        check_walking('hr',390)
        check_explorer('hr',390)
        check_arm('hr')
        check_hand('hr')
        check_head('hr')
        page.keyboard.press('Control+k')
        page.fill('#globalQuery','rotatorna manšeta')
        page.press('#globalQuery','Enter')
        page.locator('#anatomyMatches a[href$="/infraspinatus"]').click()
        page.wait_for_selector('#fa-profile [data-field=origin]')
        page.locator('#fa-profile a[href$="/glenohumeral"]').first.press('Enter')
        page.wait_for_selector('#fa-profile [data-field=coordination]')
        page.locator('[data-field=cuff]+dd a[href$="/supraspinatus"]').press('Enter')
        page.wait_for_selector('#fa-profile [data-field=origin]')
        page.locator('[data-field=originBones]+dd a[href$="/scapula"]').press('Enter')
        page.wait_for_selector('[data-field=coordination]')
        assert page.locator('#fa-profile a[href$="/acromioclavicular"]').count()
        page.click('button[lang="en"]')
        page.click('#themeToggle')
        page.set_viewport_size(dict(width=390,height=844))
        page.click('#fa-back')
        page.wait_for_selector('#atlasStage canvas')
        expected={k for k,p in graph.items() if p['type']=='joint'}
        assert set(page.locator('#atlasJoints a').evaluate_all("aa=>aa.map(a=>a.hash.split('/')[2])"))==expected
        assert page.evaluate("document.documentElement.scrollWidth<=390")
        for key,p in graph.items():
            if p['region']!='right-knee':
                continue
            for mesh in p['geometry']['parts']:
                select_entry(p['type'],str(mesh['id']))
                assert profile(key).count()==1
                check_record(key,'en',['attachments','restraint'] if p['type']=='ligament' else [])
                assert profile('knee').count()==1
        for key,p in graph.items():
            if p['region']!='right-hip':
                continue
            for mesh in p['geometry']['parts']:
                select_entry(p['type'],str(mesh['id']))
                assert profile(key).count()==1
                check_record(key,'en',['attachments','restraint'] if p['type']=='ligament' else [])
                assert profile('hip').count()==1
        spine={k:p for k,p in graph.items() if p['region']=='spine-trunk'}
        for key,p in spine.items():
            for mesh in p['geometry']['parts']:
                select_entry(p['type'],str(mesh['id']))
                assert profile(key).count()==1
                check_record(key,'en',['attachments','restraint'] if p['type']=='ligament' else ['segment'])
                if p['side']=='midline':
                    assert 'Midline' in page.inner_text('.atlas-profile')
        page.click('#atlasJoints [href$="/interbody"]')
        def check_spine(lang):
            page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=graph['interbody']['name'][lang])
            assert page.locator('#fa-list option').count()==12
            for key,record in spine.items():
                page.select_option('#fa-list',key)
                page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=record['name'][lang])
                assert record['name']['latin'] in page.inner_text('#fa-profile')
                assert not page.locator('#fa-host canvas,#fa-play,#fa-motion').count()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert all(page.locator('#fa-profile a[href="'+catalogue['sources'][src][1]+'"]').count() for src in record['sources'])
                for field in ('segment','whole','regional','restraint','stability'):
                    if record.get(field):
                        assert record[field][lang] in page.inner_text(f'[data-field={field}]+dd')
                assert '\u00b0' not in page.inner_text('#fa-profile')
                assert all(href.split('/')[-1] in spine for href in page.locator('#fa-profile a[href^="#groups/functional/"]').evaluate_all('a=>a.map(x=>x.hash)'))
        check_spine('en')
        page.locator('#fa-profile a[href$="/interbody"]').first.press('Enter')
        page.wait_for_selector('#fa-profile [data-field=stability]')
        page.set_viewport_size(dict(width=1440,height=900))
        page.click('button[lang="hr"]')
        page.click('#themeToggle')
        check_spine('hr')
        page.click('button[lang="en"]')
        page.click('#themeToggle')
        page.set_viewport_size(dict(width=390,height=844))
        page.click('#fa-back')
        page.wait_for_selector('#atlasStage canvas')
        page.click('#atlasJoints [href$="/hip"]')
        def check_hip(lang):
            page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=graph['hip']['name'][lang])
            assert page.locator('#fa-list option').count()==11
            page.wait_for_selector('#fa-hip canvas')
            assert page.locator('#fa-motion option').count()==4
            timeline=page.get_by_role('slider',name='Illustrative angle' if lang=='en' else 'Ilustrativni kut',exact=True)
            assert timeline.get_attribute('id')=='fa-phase'
            timeline.press('ArrowRight')
            assert timeline.input_value()=='1' and timeline.evaluate('e=>e.matches(":focus-visible")')
            timeline.press('Home')
            assert '30°' in page.inner_text('#fa-hip') and '8°' in page.inner_text('#fa-hip')
            assert not page.locator('#fa-hip [data-layer=reference]').count()
            page.select_option('#fa-speed','1.5')
            page.click('#fa-play')
            page.wait_for_function("()=>Number(document.querySelector('#fa-phase').value)>0")
            page.click('#fa-play')
            for motion in [m for m in catalogue['movements'] if m['region']=='right-hip']:
                page.select_option('#fa-motion',motion['id'])
                assert page.input_value('#fa-phase')=='0'
                frontal=motion['rig']=='hip-frontal'
                assert ('18°' in page.inner_text('#fa-plane'))==frontal
                assert page.locator('#fa-hip a[href="'+catalogue['sources']['S2a'][1]+'"]').count()
                assert page.inner_text('#fa-hip-action')==motion['description'][lang]
                page.locator('#fa-phase').press('Home')
                assert page.inner_text('#fa-angle')=='0°'
                page.locator('#fa-phase').press('End')
                assert page.inner_text('#fa-angle')==str(abs(motion['illustration']))+'°'
                if frontal:
                    assert '5°' in page.inner_text('#fa-plane')
                    page.locator('#fa-phase').press('Home')
                    page.locator('#fa-phase').press('ArrowRight')
                    assert page.input_value('#fa-phase')=='1'
                page.locator('#fa-host canvas').press('ArrowRight')
                page.locator('[data-layer="ligament"]').press('Space')
                page.locator('[data-layer="ligament"]').press('Space')
                page.click('#fa-focus')
                page.click('#fa-reset')
                assert page.input_value('#fa-phase')=='0'
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            for field in ('flexion','extension','rotation','abduction','adduction','stability','passive'):
                assert graph['hip'][field][lang] in page.inner_text(f'[data-field={field}]+dd')
            for key,record in graph.items():
                if record['region']!='right-hip':
                    continue
                page.select_option('#fa-list',key)
                page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=record['name'][lang])
                assert record['name']['latin'] in page.inner_text('#fa-profile')
                if key=='hip':
                    page.wait_for_selector('#fa-hip canvas')
                else:
                    assert not page.locator('#fa-host canvas,#fa-play').count()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
                assert all(page.locator('#fa-profile a[href="'+catalogue['sources'][k][1]+'"]').count() for k in record['sources'])
            page.select_option('#fa-list','iliofemoral')
            page.wait_for_selector('#fa-profile [data-field=geometry]')
            assert page.inner_text('[data-field=geometry]+dd').strip()
        check_hip('en')
        page.evaluate('''async()=>{
          const mesh=await functionalScene.asset('right-hip');
          const db=await loadJSON('functional-atlas');
          const rig=motionPose.hipRig(mesh.parts,mesh.points.slice());
          const base=mesh.points,parts=Object.fromEntries(mesh.parts.map(p=>[p.id,p]));
          const [cx,cy,cz]=rig.anchors.hip;
          const gap=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]));
          if(gap([cx,cy,cz],mesh.fit.head.map(v=>v/1000))>.000001||
             gap(mesh.fit.head,mesh.fit.socket)>2)throw Error('Hip pivot disagreement');
          const ids=k=>Array.from({length:parts[k].size},(_,i)=>3*(parts[k].first+i));
          const dist=(i,j)=>Math.hypot(base[i]-base[j],base[i+1]-base[j+1],base[i+2]-base[j+2]);
          const held=[],edges=[];
          for(const k of ['pubofemoral','ischiofemoral']){
            const band=parts[k];
            for(const bone of db.structures[k].attachmentBones){
              const samples=ids(bone);
              const patch=band.binding[bone==='hipBone'?'pelvis':'femur'];
              if(!patch.length||new Set(patch).size!==patch.length)throw Error('Missing native patch '+k+bone);
              for(const index of patch){
                const i=3*(band.first+index);
                if(index<0||index>=band.size||!samples.some(j=>dist(i,j)<.003))throw Error('Hip contact '+k+bone);
                held.push([i,bone==='hipBone']);
              }
            }
            // Visual regression for this pack: detect local edge collapse or
            // abrupt stretching, never use these thresholds as strain values.
            for(let f=band.start;f<band.start+band.count;f+=3){
              for(let k=0;k<3;k++){
                const i=3*mesh.faces[f+k],j=3*mesh.faces[f+(k+1)%3],length=dist(i,j);
                if(length>.0005)edges.push([i,j,length]);
              }
            }
          }
          if(!edges.length)throw Error('No capsular triangles');
          const bony=mesh.parts.filter(p=>db.structures[p.id].type==='bone');
          const head=ids('femur').filter(i=>base[i]>-.090&&base[i+1]>.852);
          if(head.length!==mesh.fit.headSamples)throw Error('Head sample drift');
          const knee=ids('femur').reduce((i,j)=>base[i+1]<base[j+1]?i:j);
          const rejected=db.movements.find(m=>m.id==='hip-abduct');
          for(const bad of [{...rejected,rig:'hip'},{...rejected,id:'hip-rotate'},
                            {...rejected,id:'hip-flex'},{...rejected,rig:'hip-rotate'}]){
            if(motionPose.regionalMovement(db,bad).supported)throw Error('Cross-axis binding accepted');
          }
          for(const m of db.movements.filter(m=>m.region==='right-hip')){
            const {controls,binding}=motionPose.regionalMovement(db,m);
            const frontal=['hip-abduct','hip-adduct'].includes(m.id);
            if(binding.joint!=='hip'||String(binding.axis)!==(frontal?'0,0,-1':'-1,0,0')||
               gap(binding.anchor,rig.anchors.hip)>1e-8)throw Error('Hip axis or centre');
            const moving=frontal?knee:knee+2;
            rig.deform(frontal?'hip':'hip-frontal',12);
            const old=base.slice();
            for(let step=0;step<=controls.steps;step++){
              const deg=controls.angle(m,step/controls.steps);
              const frame=rig.deform(m.rig,deg),theta=-deg*Math.PI/180;
              if(frontal&&!frame.every((v,i)=>i%3!==2||v===base[i]))throw Error('Hip depth changed');
              if(!step&&!frame.every((v,i)=>v===base[i]))throw Error('Hip neutral');
              if(step&&(frame[moving]-old[moving])*deg*(frontal?-1:1)<=0)throw Error('Thigh direction');
              if(frame.some((v,i)=>!Number.isFinite(v)||Math.abs(v-old[i])>.006))throw Error('Hip frame jump');
              for(const [i,j,rest] of edges){
                const d=Math.hypot(frame[i]-frame[j],frame[i+1]-frame[j+1],frame[i+2]-frame[j+2]);
                if(d<rest*.5||d>rest*1.5)throw Error('Hip capsule continuity '+step);
              }
              if(step%25===0){
                const c=Math.cos(theta),s=Math.sin(theta);
                function check(i,fixed){
                  const x=base[i]-cx,y=base[i+1]-cy,z=base[i+2]-cz;
                  let X=base[i],Y=base[i+1],Z=base[i+2];
                  if(!fixed){
                    if(frontal){X=cx+c*x-s*y;Y=cy+s*x+c*y;}
                    else{Y=cy+c*y-s*z;Z=cz+s*y+c*z;}
                  }
                  if(Math.hypot(frame[i]-X,frame[i+1]-Y,frame[i+2]-Z)>1e-7)throw Error('Rigid hip reference drift '+m.id);
                }
                for(const p of bony)for(const i of ids(p.id))check(i,p.id==='hipBone');
                for(const [i,fixed] of held)check(i,fixed);
                for(const i of head){
                  const radius=v=>Math.hypot(v[i]-cx,v[i+1]-cy,v[i+2]-cz);
                  if(Math.abs(radius(frame)-radius(base))>1e-7)throw Error('Hip head drift');
                }
              }
              old.set(frame);
            }
            if(!rig.deform(m.rig,0).every((v,i)=>v===base[i]))throw Error('Hip reset');
          }
        }''')
        page.goto(base+'#groups/functional/hip')
        page.set_viewport_size(dict(width=1440,height=900))
        page.click('button[lang="hr"]')
        page.click('#themeToggle')
        check_hip('hr')
        page.locator('#fa-profile a[href$="/femur"]').first.press('Enter')
        page.wait_for_selector('#fa-host canvas')
        assert catalogue['regions']['right-hip']['landmarks']['femur']['hr'] in page.inner_text('[data-field=hip]+dd')
        page.locator('#fa-profile a[href$="/knee"]').first.click()
        page.wait_for_selector('#fa-profile [data-field=passive]')
        page.click('button[lang="en"]')
        page.click('#themeToggle')
        page.set_viewport_size(dict(width=390,height=844))
        page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=graph['knee']['name']['en'])
        page.wait_for_selector('#fa-profile [data-field=passive]')
        assert page.locator('#fa-list option').count()==9
        def check_knee(lang):
            page.wait_for_selector('#fa-knee canvas')
            assert page.locator('#fa-motion option').count()==2
            assert page.inner_text('#fa-knee-action')==next(m['description'][lang] for m in catalogue['movements'] if m['id']=='knee-flex')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            page.select_option('#fa-speed','1.5')
            page.click('#fa-play')
            page.wait_for_function("()=>Number(document.querySelector('#fa-phase').value)>0")
            page.click('#fa-play')
            page.locator('#fa-phase').press('End')
            assert page.inner_text('#fa-angle')=='32°'
            page.select_option('#fa-motion','knee-extend')
            assert page.inner_text('#fa-angle')=='32°'
            page.locator('#fa-phase').press('End')
            assert page.inner_text('#fa-angle')=='0°'
            page.locator('#fa-host canvas').press('ArrowRight')
            for layer in ['ligament','bone','reference']:
                page.locator('[data-layer="'+layer+'"]').press('Space')
                page.locator('[data-layer="'+layer+'"]').press('Space')
            page.locator('[data-alpha="bone"]').press('Home')
            assert not page.locator('[data-layer="bone"]').is_checked()
            page.locator('[data-alpha="bone"]').press('End')
            assert page.locator('[data-layer="bone"]').is_checked()
            page.click('#fa-focus')
            page.click('#fa-reset')
            assert page.input_value('#fa-phase')=='0'
            page.select_option('#fa-motion','knee-flex')
        check_knee('en')
        page.evaluate('''async()=>{
          const mesh=await functionalScene.asset('right-knee');
          const rig=motionPose.kneeRig(mesh.parts,mesh.points.slice());
          const db=await loadJSON('functional-atlas');
          const moves=db.movements.filter(m=>m.region==='right-knee');
          const at=(m,x)=>rig.deform(m.rig,motionPose.regionalMovement(db,m).controls.angle(m,x)).slice();
          const [flex,extend]=['knee-flex','knee-extend'].map(id=>moves.find(m=>m.id===id));
          const base=mesh.points,parts=Object.fromEntries(mesh.parts.map(p=>[p.id,p]));
          const vertices=id=>Array.from({length:parts[id].size},(_,i)=>3*(parts[id].first+i));
          const [x,y,z]=rig.anchors.knee;
          if(x!==-.083||y!==.455||z!==-.032)throw Error('Knee hinge drift');
          const distance=(i,j)=>Math.hypot(base[i]-base[j],base[i+1]-base[j+1],base[i+2]-base[j+2]);
          const held=[];
          for(const key of ['acl','pcl','lcl']){
            for(const bone of db.structures[key].attachmentBones){
              const points=vertices(bone);
              const contacts=vertices(key).filter(i=>points.some(j=>distance(i,j)<.003));
              if(!contacts.length)throw Error('No native end '+key+bone);
              for(const i of contacts)held.push([i,bone==='femur']);
            }
          }
          for(const phase of [0,.25,.5,.75,1]){
            const a=at(flex,phase),b=at(extend,1-phase);
            if(!a.every((v,i)=>Number.isFinite(v)&&v===b[i]&&(phase||v===base[i])))throw Error('Knee reverse');
            const t=phase*32*Math.PI/180;
            function verify(i,fixed){
              const h=base[i+1]-y,d=base[i+2]-z;
              const Y=fixed?base[i+1]:y+Math.cos(t)*h-Math.sin(t)*d;
              const Z=fixed?base[i+2]:z+Math.sin(t)*h+Math.cos(t)*d;
              if(a[i]!==base[i]||Math.hypot(a[i+1]-Y,a[i+2]-Z)>1e-7)throw Error('Knee block drift '+i);
            }
            for(const part of mesh.parts)if(db.structures[part.id].type==='bone'){
              for(const i of vertices(part.id))verify(i,['femur','patella'].includes(part.id));
            }
            for(const [i,fixed] of held)verify(i,fixed);
          }
          if(!at(flex,0).every((v,i)=>v===base[i]))throw Error('Knee reset');
        }''')
        assert 'hamstring' in page.inner_text('[data-field=flexion]+dd').lower()
        assert 'quadriceps' in page.inner_text('[data-field=extension]+dd').lower()
        assert 'cruciate' in page.inner_text('[data-field=passive]+dd').lower()
        for key,p in graph.items():
            if p['region']!='right-knee':
                continue
            page.select_option('#fa-list',key)
            page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=p['name']['en'])
            assert p['name']['latin'] in page.inner_text('#fa-profile')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if key=='knee':
                page.wait_for_selector('#fa-knee canvas')
            else:
                assert not page.locator('#fa-host canvas').count()
            assert all(page.locator('#fa-profile a[href="'+catalogue['sources'][src][1]+'"]').count() for src in p['sources'])
        page.select_option('#fa-list','acl')
        page.wait_for_selector('#fa-profile [data-field=restraint]')
        page.locator('#fa-profile a[href$="/tibia"]').first.press('Enter')
        page.wait_for_selector('#fa-host canvas')
        page.locator('#fa-profile a[href$="/knee"]').first.click()
        page.wait_for_selector('#fa-profile [data-field=passive]')
        page.click('button[lang="hr"]')
        page.click('#themeToggle')
        page.wait_for_function('t=>document.querySelector("#fa-profile h2")?.textContent===t',arg=graph['knee']['name']['hr'])
        check_knee('hr')
        assert graph['knee']['flexion']['hr'] in page.inner_text('[data-field=flexion]+dd')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert page.inner_text('#fa-profile h2')==graph['knee']['name']['hr']
        page.click('button[lang="en"]')
        page.click('#themeToggle')
        page.goto(base+'#groups/atlas/Flexor%20hallucis%20longus')
        page.wait_for_selector('#atlasQuery')
        page.click('[data-source-id="207"]')
        profile('fhl').click()
        page.wait_for_selector('#fa-host canvas')
        page.go_back()
        restored('207')
        assert page.input_value('#atlasQuery').lower()=='flexor hallucis longus'
        for lang,term,key in [('en','FHL','fhl'),('en','Talus','talus'),
                              ('en','Anterior talofibular ligament','atfl'),
                              ('hr','Gornji nožni zglob','ankle')]:
            if lang=='hr':
                page.click('button[lang="hr"]')
                page.click('#themeToggle')
                page.set_viewport_size(dict(width=1440,height=900))
            page.keyboard.press('Control+k')
            page.fill('#globalQuery',term)
            page.press('#globalQuery','Enter')
            page.locator(f'#anatomyMatches a[href="#groups/functional/{key}"]').click()
            page.wait_for_selector('#fa-host canvas')
            selected(key,lang)
        page.set_viewport_size(dict(width=390,height=844))
        page.click('#fa-peer')
        page.wait_for_selector('#fa-profile [data-field=illustration]')
        page.wait_for_function("()=>document.querySelector('#fa-list')?.value==='left-ankle'")
        page.wait_for_selector('#fa-host canvas')
        page.select_option('#fa-motion','left-plantar')
        page.locator('#fa-phase').press('End')
        assert page.inner_text('#fa-angle')==str(abs(next(m['illustration'] for m in catalogue['movements'] if m['id']=='plantar')))+'\u00b0'
        assert 'Lijeva strana' in page.inner_text('.fa-region h1')
        assert '13,8\u00b0' in page.inner_text('#fa-profile')
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.set_viewport_size(dict(width=1440,height=900))
        page.click('#fa-back')
        page.wait_for_selector('#atlasStage canvas')
        select_entry('muscle','207')
        hr=check_record('fhl','hr',['note','origin','insertion','innervation','primary'])
        hr.locator('[data-related-profile="ankle"]').press('Enter')
        joint=check_record('ankle','hr',['actions','axes','planes','rom'])
        joint.locator('[data-field=rom]+dd summary').click()
        assert joint.locator('.fa-rom:visible').count()==11
        assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth')
        assert '13,8°' in joint.inner_text()
        page.goto(base+'#groups/functional/bad-id')
        page.wait_for_selector('#groups a[href="#groups/functional"]')
        assert not page.locator('#fa-host canvas').count()
        page.click('button[lang="en"]')
        page.add_init_script("""const context=HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext=function(type,...args){return type.includes('webgl')?null:context.call(this,type,...args)};""")
        page.goto(base+"?fallback#groups/functional/atfl")
        page.wait_for_selector("#fa-host canvas")
        assert page.locator("#fa-host canvas").evaluate("c=>!!c.getContext('2d')")
        selected("atfl","en")
        page.locator("#fa-phase").press("ArrowRight")
        page.click('#fa-peer')
        page.wait_for_selector('#fa-host canvas')
        page.wait_for_function("()=>document.querySelector('#fa-list')?.value==='left-atfl'")
        assert page.locator('#fa-host canvas').evaluate("c=>!!c.getContext('2d')")
        page.select_option('#fa-motion','left-ip-flex')
        page.locator('#fa-phase').press('End')
        assert page.input_value('#fa-motion')=='left-ip-flex'
        page.click('#fa-peer')
        page.wait_for_function("document.querySelector('#fa-list')?.value==='atfl' && document.querySelector('#fa-host canvas')")
        assert not errors,errors
        print("Five profile types, citations, ROM gaps, linked records, navigation, HR/EN, mobile, motion and fallback passed")
        # A missing native mesh must never borrow a cached right rig.
        missing=browser.new_page(viewport={'width':390,'height':844})
        missing.route('**/assets/atlas-ankle-left.bin.gz',lambda route:route.abort())
        missing.goto(base+'?missing-left#groups/functional/left-ip')
        missing.wait_for_selector('#fa-play:disabled')
        assert missing.locator('#fa-phase:disabled').count()==1
        assert not missing.locator('#fa-host canvas').count()
        assert missing.input_value('#fa-list')=='left-ip'
        missing.click('#fa-peer')
        missing.wait_for_selector('#fa-host canvas')
        assert missing.input_value('#fa-list')=='ip'
        missing.close()
        browser.close()
finally:
    server.shutdown()
