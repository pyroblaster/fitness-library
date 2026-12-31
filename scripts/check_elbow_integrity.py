"""Offline editorial gate for the right elbow only. See docs/DATA_SOURCES.md."""
from copy import deepcopy
from hashlib import sha256
import json
import re


REGION = 'right-elbow'
JOINTS = {'elbow': {'humerus','radius','ulna'},
          'proximalRadioulnar': {'radius','ulna'}, 'distalRadioulnar': {'radius','ulna'}}
# OS115 and S2a: bone-level summaries and action membership, never EMG.
# The crossing lists are the current regional subset, not exhaustive anatomy.
MUSCLES = {
    'biceps': ('scapula', 'radius', 'elbow', 'flexion supination'),
    'brachialis': ('humerus', 'ulna', 'elbow', 'flexion'),
    'triceps': ('humerus scapula', 'ulna', 'elbow', 'extension'),
    'pronatorTeres': ('humerus ulna', 'radius', 'elbow proximalRadioulnar', 'pronation'),
    'pronatorQuadratus': ('ulna', 'radius', 'distalRadioulnar', 'pronation'),
    'supinator': ('humerus ulna', 'radius', 'proximalRadioulnar', 'supination')
}
CLIPS = {'elbow-flex':'flexion','elbow-extend':'extension',
         'forearm-pronate':'pronation','forearm-supinate':'supination'}
# Pin scope as well as identity: a study of axes cannot establish a normal stop.
REFERENCES = {
    'S1': ('geometry','github.com/'),
    'S2a': ('anatomy','/9-5-types-of-body-movements'),
    'S2b': ('anatomy','/9-6-anatomy-of-selected-synovial-joints'),
    'OS82': ('anatomy','/8-2-bones-of-the-upper-limb'),
    'OS115': ('anatomy','/11-5-muscles-of-the-pectoral-girdle-and-upper-limbs'),
    'distalBiceps': ('attachment only','/biceps-tendon-tear-at-the-elbow/'),
    'distalTriceps': ('attachment only','/triceps-tendon-tear-at-the-elbow/'),
    'elbowAxis': ('measured in vivo','pubmed.ncbi.nlm.nih.gov/12793560/'),
    'forearmAxis': ('measured in vivo','pubmed.ncbi.nlm.nih.gov/20696507/')
}
# Changes to either translation, citations or bindings require a fresh content audit.
BASELINE = 'bfb3a1b58340d235b65380332b2f2d2fefd193eb1f78a82a4e2638cb963f364b'


def require(ok,field):
    if not ok:
        raise ValueError(f'{REGION}: {field}')


def check(db,pairs,pack):
    graph=db['structures']
    region=db['regions'][REGION]
    arm={k:p for k,p in graph.items() if p['region']==REGION}
    clips=[m for m in db['movements'] if m['region']==REGION]
    require(set(arm)==set(JOINTS)|set(MUSCLES)|{'radius','ulna'},'profile IDs')
    require(len(clips)==len(CLIPS) and {m['id'] for m in clips}==set(CLIPS),'clip IDs')
    parts=set()
    used=set(region['sources'])
    for p in [*arm.values(),*clips]:
        key=p['id']
        require(p['review']=='pending-independent-review' and p['reviewed'] is None,key+' review')
        require(p['sources'] and len(p['sources'])==len(set(p['sources'])),key+' citations')
        used.update(p['sources'])
        for field,v in p.items():
            if isinstance(v,dict) and ('hr' in v or 'en' in v):
                require(all(v.get(lang,'').strip() for lang in ('hr','en')),key+'.'+field)
        # Numerical metadata (IDs, URLs, source geometry and display stops)
        # is checked separately. Neither translation may silently add a value.
        for field,v in p.items():
            if isinstance(v,dict) and 'hr' in v:
                for lang in ('hr','en'):
                    require(not re.search(r'[0-9%\u00b0]',v[lang]), key+'.'+field+'.'+lang+' number')
    require(used==REFERENCES.keys(),'unclassified or lost source')
    for key,(_,locator) in REFERENCES.items():
        title,url=db['sources'][key]
        require(title and url.startswith('https://') and locator in url,key+' locator')
    for key,p in arm.items():
        kind='muscle' if key in MUSCLES else 'joint' if key in JOINTS else 'bone'
        require(p['id']==key and p['type']==kind and p['side']=='right',key+' identity')
        require(p['name']['latin'].strip() and not p['counterpart']['id'],key+' name or pending peer')
        for target in p['links']:
            require(target in graph and graph[target]['side']=='right' and key in graph[target]['links'],key+' link '+target)
        geo=p['geometry']
        require(bool(geo['parts'])==(kind!='joint'),key+' coverage')
        for part in geo['parts']:
            ref=pairs[part['id']]
            require(part['id'] not in parts and ref['side']=='right' and ref['type']==kind and
                    ref['source']==part['source'] and 'S1' in p['sources'],key+' native part')
            parts.add(part['id'])
        if kind=='joint':
            require(set(p['bones'])==JOINTS[key] and 'S2b' in p['sources'],key+' joint')
            require(p['rom'] is None and p['axes'] is None and p['planes'] is None,key+' unverified measurement')
            for bone in p['bones']:
                require(key in graph[bone]['joints'],key+' reverse joint')
        if kind=='muscle':
            origins,end,span,actions=MUSCLES[key]
            require(set(p['originBones'])==set(origins.split()) and p['insertionBones']==[end],key+' attachment')
            require(set(p['crosses'])==set(span.split()),key+' span')
            require({'OS115','S2a'}<=set(p['sources']),key+' action references')
            for bone in p['originBones']+p['insertionBones']:
                require(key in graph[bone]['attachments'] and graph[bone]['side']=='right',key+' reverse attachment')
            for joint in p['crosses']:
                require(key in graph[joint]['associated'],key+' reverse span')
            actual={term for term,members in region['roles'].items() if key in members}
            require(actual==set(actions.split()),key+' actions')
    for term,members in region['roles'].items():
        require(len(members)==len(set(members)) and set(members)<=MUSCLES.keys(),term+' members')
    require(len(parts)==12,'surface count')
    require({x['id'] for x in pack['parts']}=={'humerus','radius','ulna'},'rendered bones')
    for part in pack['parts']:
        require(part['nativeId'] in [v['id'] for v in graph[part['id']]['geometry']['parts']],part['id']+' rig binding')
    for m in clips:
        key=m['id']
        hinge=key.startswith('elbow-')
        joint='elbow' if hinge else 'proximalRadioulnar'
        axis='elbowAxis' if hinge else 'forearmAxis'
        require(m['joint']==m['rig']==joint and m['term']==CLIPS[key] and m['animation']=='right.'+key,key+' binding')
        require(m.get('partnerJoint')==(None if hinge else 'distalRadioulnar'),key+' partner')
        require(axis in m['sources'] and {'S1','S2a','S2b','OS115'}<=set(m['sources']),key+' evidence')
        require(m['illustration']==(60 if hinge else 90) and not any(m['roles'].values()) and not m['exercises'],key+' unsupported assignment')
    # No new prose can bypass review via euphemisms, spelling numbers out or translating.
    payload=[arm,clips,region,{k:db['sources'][k] for k in sorted(used)}]
    fingerprint=sha256(json.dumps(payload,sort_keys=True,ensure_ascii=False,separators=(',',':')).encode()).hexdigest()
    require(fingerprint==BASELINE,'unassessed change to source summary or bindings: '+fingerprint)
    return arm,clips


def rejected_changes(db,pairs,pack):
    def clip(db):
        return next(x for x in db['movements'] if x['id']=='elbow-flex')

    cases = {
        'side': lambda d:d['structures']['radius'].update(side='left'),
        'attachment': lambda d:d['structures']['triceps'].update(insertionBones=['radius']),
        'reverse attachment': lambda d:d['structures']['scapula']['attachments'].remove('biceps'),
        'role': lambda d:d['regions'][REGION]['roles']['flexion'].append('triceps'),
        'source': lambda d:d['sources']['forearmAxis'].reverse(),
        'status': lambda d:d['structures']['elbow'].update(review='independently-reviewed'),
        'measurement': lambda d:d['structures']['elbow'].update(rom={'invalid':True}),
        'activation': lambda d:clip(d)['roles']['prime'].append('brachialis'),
        'number': lambda d:clip(d).update(illustration=61),
        'diagnostic drift': lambda d:d['structures']['elbow']['function'].update(en='Unsupported diagnostic claim.'),
        'numeric drift': lambda d:clip(d)['description'].update(en='Unverified 42%.'),
        'prose': lambda d:d['structures']['radius']['function'].update(hr='Nepotvrđena promjena.'),
    }
    for name,change in cases.items():
        bad=deepcopy(db)
        change(bad)
        try:
            check(bad,pairs,pack)
        except ValueError:
            continue
        raise ValueError('Accepted malformed case: '+name)
    print(len(cases),'altered records rejected')


if __name__=='__main__':
    from check_functional_schema import read
    db=read('functional-atlas')
    pairs={p['id']:p for p in read('atlas-pairs')['entries']}
    pack=read('atlas-elbow')
    arm,clips=check(db,pairs,pack)
    print('Right elbow: pending independent review. HR and EN source summaries.')
    for key,p in arm.items():
        print(key,p['type'],len(p['geometry']['parts']),'parts',len(p['sources']),'citations')
    print('Drawn angles only:',[(m['id'],m['illustration']) for m in clips])
    print('Muscle innervation:',sum(bool(arm[k].get('innervation')) for k in MUSCLES),'/ 6')
    print('Regional action memberships:',sum(map(len,db['regions'][REGION]['roles'].values())))
    print('Joint ROM: 0 / 3. No independently reviewed records. Roles describe anatomical actions.')
    for source,(category,_) in REFERENCES.items():
        print(source,category,db['sources'][source][1])
    print('No cadaver, EMG, physiological simulation or general guidance used as action evidence.')
    rejected_changes(db,pairs,pack)
