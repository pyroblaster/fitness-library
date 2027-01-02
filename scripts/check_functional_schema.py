"""Validate functional catalogue v2 and the inverse fields used by the static pilot."""
import copy
import datetime
import json
import re
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlparse

if not __debug__:
    raise RuntimeError('Run validation with assertions enabled')

ROOT = Path(__file__).resolve().parents[1]
PENDING = 'source-summary-pending-independent-review'
ROLE_TYPES = {'prime': 'muscle', 'assist': 'muscle', 'opposing': 'muscle',
              'transfer': 'tendon', 'support': 'bone', 'passive': 'ligament'}
# Relation name -> expected target type(s). "attachments" on ligaments is localized prose.
FIELDS = {
    'muscle': {'originBones': 'bone', 'insertionBones': 'bone', 'tendons': 'tendon', 'crosses': 'joint'},
    'tendon': {'muscles': 'muscle', 'originBones': 'bone', 'insertionBones': 'bone', 'crosses': 'joint'},
    'ligament': {'attachmentBones': 'bone', 'stabilizes': 'joint'},
    'bone': {'joints': 'joint', 'articulates': 'bone', 'attachments': ('muscle', 'tendon', 'ligament')},
    'joint': {'bones': 'bone', 'associated': ('muscle', 'tendon', 'ligament')},
}
ATTACHMENTS = ('originBones', 'insertionBones', 'attachmentBones')
LANGUAGES = {'hr', 'en'}
PILOT = set("""tibia fibula talus heel mt1 proximal distal sesamoids navicular cuboid medial
intermediate lateral femur ankle hindfoot mtp ip fhl fhlT ehl ehlT gastro soleus achilles
ta taT tp tpT fl flT fb fbT atfl cfl deltoid""".split())
PILOT.update(f'{base}{n}' for base in ('mt', 'proximal', 'middle', 'distal') for n in range(2, 6))


def read(name):
    def unique(pairs):
        obj = dict(pairs)
        if len(obj) != len(pairs):
            raise ValueError(f'Duplicate key in {name}')
        return obj
    return json.loads((ROOT/'data'/f'{name}.json').read_text(encoding='utf8'), object_pairs_hook=unique)


def identifiers(values, valid, field):
    assert isinstance(values, list) and all(isinstance(v, str) for v in values), field
    assert len(set(values)) == len(values) and set(values) <= valid, field
    return set(values)


def localized(value, keys, field):
    assert isinstance(value, dict) and set(value) == keys, field
    assert all(isinstance(v, str) and v.strip() for v in value.values()), field


def validate(db, manifests, exercises):
    assert type(db['version']) is int and db['version'] == 2 and db['region'] == 'right-ankle'
    assert db['regions'][db['region']]['manifest'] == 'atlas-ankle'
    graph, regions, sources = db['structures'], db['regions'], db['sources']
    assert PILOT <= graph.keys() and db['roleTypes'] == ROLE_TYPES
    study = db['romStudies']['soucie2011']
    assert study['type']=='passive' and study['unit']=='deg' and study['instrument']=='universal-goniometer'
    assert study['ages']==[[2,8],[9,19],[20,44],[45,69]] and study['columns']==['female','male']
    assert study['sources']==['S6','CDC'] and study['nStudy']==674 and study['agesStudy']==[2,69]
    for motion in study['motions'].values():
        localized(motion['name'], LANGUAGES, 'ROM')
        assert len(motion['means'])==4 and all(len(row)==2 for row in motion['means'])
    values = [n for m in study['motions'].values() for pair in m['means'] for n in pair]
    assert values == [26.2,28.3,20.5,18.2,18.1,17.4,16.7,13.5,140.8,131.1,134.9,135.2,133.8,130.4,130.8,127.2,152.6,147.8,142.3,142.2,141.9,137.7,137.8,132.9,5.4,1.6,2.4,1.8,1.6,1,1.2,0.5,24.8,22.8,17.3,16.3,13.8,12.7,11.6,11.9,67.1,55.8,57.3,52.8,62.1,54.6,56.5,49.4,178.6,177.8,171.8,170.9,172,168.8,168.1,164,152.9,151.4,149.7,148.3,150,144.6,148.3,143.5,6.8,2.2,6.4,5.3,4.7,0.8,3.6,-0.7,84.6,79.6,81.2,79.8,82,76.9,80.8,77.7,93.7,86.4,90,87.8,90.6,85,87.2,82.4]
    for code, (title, url) in sources.items():
        assert code and title.strip() and urlparse(url).scheme == 'https' and urlparse(url).netloc, code

    def evidence(record):
        assert identifiers(record['sources'], sources.keys(), 'sources')
        assert record['review'] in {PENDING, 'pending-independent-review', 'independently-reviewed'}
        if record['reviewed'] is None:
            assert record['review'] == 'pending-independent-review'
        else:
            assert datetime.date.fromisoformat(record['reviewed'])

    # IDs identify catalogue nodes. A manifest can repeat an ID across distinct source parts.
    bound = set()
    atlas = read('atlas')
    aliases = set()
    for region, entry in regions.items():
        assert re.fullmatch('[a-z][a-z0-9-]*', region)
        assert entry['side'] in {'left', 'right', 'midline', 'mixed'}
        assert entry['attachmentScope'] == 'bone-only' and entry['landmarkIds'] is None
        assert identifiers(entry['sources'], sources.keys(), region)
        assert type(entry['motionSupported']) is bool, region
        if entry['motionSupported']:
            assert entry['manifest'] and any(m['region']==region for m in db['movements']), region
        if entry['manifest'] is None:
            continue
        assert re.fullmatch('atlas-[a-z0-9-]+', entry['manifest']), region
        manifest = manifests[entry['manifest']]
        assert manifest['region'] == region and manifest['parts']
        parts = set()
        for part in manifest['parts']:
            key = part['id']
            # The knee reuses the original right leg and foot IDs without moving their profiles.
            owner=graph[key]['region']
            shared=(region in ('right-knee','right-hip') and graph[key]['type']=='bone' and
                    (owner=='right-ankle' or (region=='right-hip' and key=='patella')))
            # The right forearm follows the humerus without duplicating profiles.
            shared |= region=='right-elbow' and key=='humerus'
            shared |= region=='right-shoulder' and owner=='right-elbow' and key in ('radius','ulna')
            assert (owner==region or shared) and graph[key]['type']!='joint', key
            assert part['source'] and (part['source'], part['atlasId']) not in parts, key
            if region == db['region']:
                assert part['source'].endswith('.r'), key
            if part['atlasId'] is not None:
                code = part['atlasId']
                assert type(code) is int and code not in aliases and 1 <= code <= len(atlas), key
                aliases.add(code)
                row = atlas[code-1]
                assert row['name'] == part['source'][:-2] and row['side'] == graph[key]['side'], key
            parts.add((part['source'], part['atlasId']))
            bound.add(key)

    links = defaultdict(set)
    actions = defaultdict(set)
    attached = defaultdict(set)
    associated = defaultdict(set)
    relation_names = set().union(*FIELDS.values())
    for key, p in graph.items():
        kind = p['type']
        if key in PILOT:
            assert p['region'] == db['region'] and p['side'] == 'right', key
        assert key == p['id'] and re.fullmatch('[A-Za-z][A-Za-z0-9_-]*', key), key
        assert kind in FIELDS and p['region'] in regions, key
        localized(p['name'], LANGUAGES | {'latin'}, key)
        evidence(p)
        assert p.get('status', 'profile') in {'profile', 'context'}
        side = p['side']
        assert side in {'right', 'left', 'midline'} and regions[p['region']]['side'] in {side, 'mixed'}, key
        peer = p['counterpart']
        assert set(peer) == {'status', 'id'}, key
        if peer['status'] == 'paired':
            other = graph[peer['id']]
            assert other['type'] == kind and {side, other['side']} == {'left', 'right'}, key
            assert other['counterpart'] == {'status':'paired', 'id':key}, key
        else:
            assert peer['status'] in {'midline', 'unilateral', 'not-catalogued', 'unknown'} and peer['id'] is None
            assert (side == 'midline') == (peer['status'] == 'midline'), key

        # No relation can silently migrate to another tissue type.
        for field in relation_names - FIELDS[kind].keys():
            if field in p:
                assert field == 'attachments' and kind == 'ligament'
        for field, targets in FIELDS[kind].items():
            if field=='originBones' and kind=='tendon' and field not in p:
                continue
            ids = identifiers(p[field], graph.keys(), f'{key}.{field}')
            allowed = (targets, ) if isinstance(targets, str) else targets
            for target in ids:
                dest = graph[target]
                assert key != target and dest['type'] in allowed, (key, field, target)
                assert {side, dest['side']} != {'left', 'right'}, (key, field, target)
                links[key].add(target)
                links[target].add(key)
                if field in ATTACHMENTS:
                    attached[target].add(key)
                if field in ('crosses', 'stabilizes'):
                    associated[target].add(key)
                if field in ('bones', 'joints'):
                    reverse = 'bones' if field == 'joints' else 'joints'
                    assert key in dest[reverse], (key, field, target)
                if field == 'articulates':
                    assert key in dest['articulates'], (key, target)
                if field in ('muscles', 'tendons'):
                    reverse = 'muscles' if field == 'tendons' else 'tendons'
                    assert key in dest[reverse], (key, target)
        if kind == 'joint':
            assert len(p['bones']) >= 2
            if p['rom'] is not None:
                assert key in {'ankle','left-ankle'} and p['rom']['study']=='soucie2011' and p['rom']['active'] is None
                assert identifiers(p['rom']['sources'], sources.keys(), key)
        if kind == 'ligament':
            assert len(p['attachmentBones']) >= 2, key
            localized(p['attachments'], LANGUAGES, key)
        for field, value in p.items():
            if isinstance(value, dict) and LANGUAGES.intersection(value) and field != 'name':
                localized(value, LANGUAGES, key+'.'+field)

    move_ids = set()
    for term, names in db['actionTerms'].items():
        localized(names, LANGUAGES, term)
    pilot_terms = {'plantar':'plantarflexion', 'dorsi':'dorsiflexion', 'invert':'inversion',
                   'evert':'eversion', 'mtp-flex':'flexion', 'mtp-extend':'extension',
                   'ip-flex':'flexion', 'ip-extend':'extension'}
    for movement in db['movements']:
        key, joint = movement['id'], movement['joint']
        assert regions[movement['region']]['motionSupported'] is True, key
        assert re.fullmatch('[a-z][a-z0-9-]*', key) and key not in move_ids and key not in graph, key
        move_ids.add(key)
        assert graph[joint]['type'] == 'joint' and graph[joint]['region'] == movement['region'], key
        if movement['region'] == db['region']:
            assert movement['term'] in db['actionTerms'] and movement['term'] == pilot_terms[key]
            assert movement['animation'] == 'right.'+key and movement['rig'] == joint, key
        evidence(movement)
        for field in ('name', 'description'):
            localized(movement[field], LANGUAGES, key+'.'+field)
        identifiers(movement['exercises'], exercises, key)
        assert movement['roles'].keys() == ROLE_TYPES.keys(), key
        assigned = set()
        for role, ids in movement['roles'].items():
            for member in identifiers(ids, graph.keys(), key+'.'+role):
                assert graph[member]['type'] == ROLE_TYPES[role] and member not in assigned, (key, member)
                assert {graph[joint]['side'], graph[member]['side']} != {'left', 'right'}
                if ROLE_TYPES[role] == 'bone':
                    assert member in graph[joint]['bones'], (key, member)
                assigned.add(member)
                actions[member].add((key, role))
    assert {m['id'] for m in db['movements'] if m['region'] == db['region']} == {
        'plantar', 'dorsi', 'invert', 'evert', 'mtp-flex', 'mtp-extend', 'ip-flex', 'ip-extend'
    }
    for key, p in graph.items():
        assert identifiers(p['links'], graph.keys(), key+'.links') == links[key], key
        if p['type'] == 'bone':
            assert set(p['attachments']) == attached[key], key
        if p['type'] == 'joint':
            assert set(p['associated']) == associated[key], key
        reverse = [(a['movement'], a['role']) for a in p.get('actions', [])]
        assert len(set(reverse)) == len(reverse) and set(reverse) == actions[key], key
        if p['region'] in ('right-ankle','left-ankle'):
            assert (key in bound) == (p['type'] != 'joint'), key
    return sum(map(len, attached.values())), sum(map(len, actions.values()))


def check_fixtures(data, assets, exercises):
    # Synthetic copies exist only in this test. They exercise another region without a mesh.
    example = copy.deepcopy(data)
    example['regions']['test-region'] = dict(example['regions']['right-ankle'], manifest=None, side='mixed', motionSupported=False)
    nodes = example['structures']
    for side, other in [('left', 'right'), ('right', 'left')]:
        nodes[side] = dict(nodes['fhl'], id=side, region='test-region', side=side,
                           counterpart={'status':'paired', 'id':other}, links=[], actions=[],
                           originBones=[], insertionBones=[], tendons=[], crosses=[])
    validate(example, assets, exercises)

    def rejected(name, change):
        altered, meshes = copy.deepcopy(example), copy.deepcopy(assets)
        change(altered['structures'], altered['movements'][0], meshes['atlas-ankle']['parts'])
        try:
            validate(altered, meshes, exercises)
        except (AssertionError, KeyError, TypeError, ValueError):
            return
        raise AssertionError('Accepted malformed '+name)

    rejected('counterpart', lambda g, m, p: g['left']['counterpart'].update(id='left'))
    rejected('nonreciprocal side', lambda g, m, p: g['right']['counterpart'].update(status='unknown', id=None))
    rejected('unknown source key', lambda g, m, p: g['fhl'].update(sources=['not-a-source']))
    rejected('unnamed Latin label', lambda g, m, p: g['talus']['name'].update(latin=''))
    rejected('invalid review', lambda g, m, p: g['atfl'].update(review='unverified-claim'))
    rejected('incorrect attachment type', lambda g, m, p: g['fhl'].update(originBones=['ankle']))
    rejected('orphan attachment ID', lambda g, m, p: g['fhl'].update(originBones=['missing']))
    rejected('wrong side', lambda g, m, p: g['left'].update(side='right'))
    rejected('missing attachment inverse', lambda g, m, p: g['fibula']['attachments'].remove('fhl'))
    rejected('missing joint inverse', lambda g, m, p: g['talus']['joints'].remove('ankle'))
    rejected('missing stabilizer inverse', lambda g, m, p: g['ankle']['associated'].remove('atfl'))
    rejected('muscle tendon mismatch', lambda g, m, p: g['fhlT'].update(muscles=[]))
    rejected('invalid role tissue', lambda g, m, p: m['roles']['prime'].append('talus'))
    rejected('unrelated support bone', lambda g, m, p: m['roles']['support'].append('distal'))
    rejected('stale movement inverse', lambda g, m, p: g['fhl'].update(actions=[]))
    rejected('extra reverse edge', lambda g, m, p: g['mt2']['links'].append('atfl'))
    rejected('duplicate part', lambda g, m, p: p.append(p[0]))
    rejected('unknown structure', lambda g, m, p: p[0].update(id='missing'))
    rejected('legacy animation', lambda g, m, p: m.update(animation='right.wrong'))
    rejected('wrong joint', lambda g, m, p: m.update(joint='fhl'))
    rejected('stale part alias', lambda g, m, p: p[0].update(atlasId=207))
    rejected('unsupported landmark claim', lambda g, m, p: g['mt2'].update(landmarks={'hr':'x'}))
    rejected('exercise reference', lambda g, m, p: m['exercises'].append('missing'))


if __name__ == '__main__':
    data = read('functional-atlas')
    assets = {r['manifest']:read(r['manifest']) for r in data['regions'].values() if r['manifest']}
    exercise_ids = {e['id'] for e in read('exercises')['exercises']}
    import gzip, hashlib
    left_mesh = assets['atlas-ankle-left']
    raw = gzip.decompress((ROOT/'assets/atlas-ankle-left.bin.gz').read_bytes())
    assert len(raw)==left_mesh['bytes'] and hashlib.sha256(raw).hexdigest()==left_mesh['sha256']
    expected_parts = {(k,x['id'],x['source']) for k,p in data['structures'].items() if p['region']=='left-ankle'
                      for x in p['geometry']['parts']}
    assert len(expected_parts)==len(left_mesh['parts'])==54
    assert {(p['id'],p['pairId'],p['source']) for p in left_mesh['parts']}==expected_parts
    knee = data['regions']['right-knee']
    assert knee['manifest']=='atlas-knee' and knee['side']=='right'
    from build_knee import extract
    expected,raw_knee=extract()
    assert assets['atlas-knee']==expected
    assert gzip.decompress((ROOT/'assets/atlas-knee.bin.gz').read_bytes())==raw_knee
    graph = data['structures']
    profiles = {k:p for k,p in graph.items() if p['region']=='right-knee'}
    assert len(profiles)==9 and set(knee['landmarks'])=={'femur','tibia','fibula'}
    pairs = {entry['id']:entry for entry in read('atlas-pairs')['entries']}
    for bone,detail in knee['landmarks'].items():
        localized(detail, LANGUAGES, bone)
        assert graph[bone]['type']=='bone' and graph[bone]['side']=='right'
    assert set(graph['knee']['bones'])=={'femur','tibia','patella'}
    actions={m['id']:m for m in data['movements'] if m['region']=='right-knee'}
    assert set(actions)=={'knee-flex','knee-extend'}
    for key,m in actions.items():
        assert m['joint']==m['rig']=='knee' and m['animation']=='right.'+key
        assert m['term']==('flexion' if key=='knee-flex' else 'extension')
        assert m['illustration']==32 and set(m['sources'])=={'S1','S2b','S3b'}
    assert set(graph['lcl']['attachmentBones'])=={'fibula','femur'}
    assert set(graph['knee']['sources'])=={'S2b','S3b'}
    for key,p in profiles.items():
        assert p['reviewed'] is None and p['side']=='right' and not p.get('actions')
        assert set(p['sources']) & {'S2b','S3b'}
        if p['type']=='ligament':
            assert p['stabilizes']==['knee'] and p['restraint'] and 'S2b' in p['sources']
        for part in p['geometry']['parts']:
            target=pairs[part['id']]
            assert target['side']=='right' and target['type']==p['type']
    assert all(not graph[key]['geometry']['parts'] for key in ('mcl','patellarT','quadT','knee'))
    assert graph['quadT']['insertionBones']==graph['patellarT']['originBones']==['patella']
    assert graph['patellarT']['insertionBones']==['tibia']
    hip_region = data['regions']['right-hip']
    hip = graph['hip']
    hip_records = [p for p in graph.values() if p['region']=='right-hip']
    assert len(hip_records)==11 and set(hip_region['landmarks'])=={'femur'}
    localized(hip_region['landmarks']['femur'],LANGUAGES,'hip.femur')
    assert set(hip_region['sources'])<=set(data['sources'])
    assert set(hip['bones'])=={'hipBone','femur'} and hip_region['manifest']=='atlas-hip'
    assert hip['rom'] is None
    from build_hip import build
    hip_pack,hip_bytes=build()
    assert assets['atlas-hip']==hip_pack
    assert gzip.decompress((ROOT/'assets/atlas-hip.bin.gz').read_bytes())==hip_bytes
    assert {p['id'] for p in hip_pack['parts']}=={p['id'] for p in assets['atlas-knee']['parts']
        if graph[p['id']]['type']=='bone'}|{'hipBone','pubofemoral','ischiofemoral'}
    hip_moves={m['id']:m for m in data['movements'] if m['region']=='right-hip'}
    hip_bindings={'hip-flex':('hip','flexion',30),'hip-extend':('hip','extension',-8),
                  'hip-abduct':('hip-frontal','abduction',18),'hip-adduct':('hip-frontal','adduction',-5)}
    assert hip_moves.keys()==hip_bindings.keys()
    for key,move in hip_moves.items():
        assert move['joint']=='hip' and move['animation']=='right.'+key
        assert (move['rig'],move['term'],move['illustration'])==hip_bindings[key]
        refs={'S1','OS83','S2b','S3b'}
        if move['rig']=='hip-frontal':
            refs.add('S2a')
            assert move['review']=='pending-independent-review' and move['reviewed'] is None
            assert not move['exercises'] and not any(move['roles'].values())
        assert set(move['sources'])==refs
    for field in ('flexion','extension','rotation','abduction','adduction','stability','passive'):
        localized(hip[field],LANGUAGES,field)
    surfaces=set()
    for entry in hip_records:
        assert entry['side']=='right' and entry['reviewed'] is None and not entry.get('actions')
        assert entry['sources'] and entry['review']=='pending-independent-review'
        if entry['type']=='ligament':
            assert set(entry['attachmentBones'])==set(hip['bones'])
            assert entry['stabilizes']==['hip'] and entry['sources'][0]=='S2b'
        if entry['type']=='muscle':
            assert 'hip' in entry['crosses'] and 'S3b' in entry['sources']
        for part in entry['geometry']['parts']:
            target=pairs[part['id']]
            assert target['side']=='right' and target['type']==entry['type']
            assert part['id'] not in surfaces
            surfaces.add(part['id'])
    assert len(surfaces)==10 and not graph['iliofemoral']['geometry']['parts']
    assert len(graph['iliopsoas']['geometry']['parts'])==2
    assert graph['semitendinosus']['originBones']==['hipBone']
    assert 'semitendinosus' in graph['knee']['associated']
    head = {k:p for k,p in graph.items() if p['region']=='head-neck'}
    assert len(head)==12 and not any(m['joint'] in head for m in data['movements'])
    contacts={'atlantoOccipital':{'atlasC1','occipitalBone'},'atlantoAxial':{'atlasC1','axisC2'},
              'jawJoint':{'mandible','temporalBone'}}
    assert {k:set(p['bones']) for k,p in head.items() if p['type']=='joint'}==contacts
    assert set(head['alarLigament']['attachmentBones'])=={'axisC2','occipitalBone'}
    assert head['alarLigament']['sources'][0]=='alar24'
    assert head['masseter']['crosses']==['jawJoint'] and len(head['masseter']['geometry']['parts'])==2
    assert not head['alarLigament']['geometry']['parts']
    for key,p in head.items():
        assert p['review']=='pending-independent-review' and p['reviewed'] is None
        if key in contacts:
            assert p['rom'] is None and not p['geometry']['parts']
            localized(p['articularMotion'],LANGUAGES,key+'.articularMotion')
        if p['type']=='muscle':
            assert 'OS113' in p['sources']
        for part in p['geometry']['parts']:
            target=pairs[part['id']]
            assert target['side']==p['side'] and target['source']==part['source'] and target['type']==p['type']
    assert graph['cervical']['geometry']['parts'][:2]==[head[k]['geometry']['parts'][0] for k in ('atlasC1','axisC2')]

    assert {k for k,r in data['regions'].items() if r['motionSupported']}=={'left-ankle','right-ankle','right-knee','right-hip','right-shoulder','right-elbow','right-hand'}
    hand = {k:p for k,p in graph.items() if p['region']=='right-hand'}
    from build_pip import build as build_pip
    pack,raw=build_pip()
    assert assets['atlas-pip']==pack and gzip.decompress((ROOT/'assets/atlas-pip.bin.gz').read_bytes())==raw
    assert {p['id'] for p in pack['parts']}=={'indexProximal','indexMiddle'}
    assert len(hand)==12
    assert [(m['joint'],m['id'],m['illustration']) for m in data['movements'] if m['region']=='right-hand']==[
        ('indexPIP','pip-flex',35),('indexPIP','pip-extend',35)]
    expected_hand={'radiocarpal':{'radius','scaphoid'},'thumbCMC':{'trapezium','firstMetacarpal'},
                   'indexMCP':{'secondMetacarpal','indexProximal'},'indexPIP':{'indexProximal','indexMiddle'}}
    assert {k:set(p['bones']) for k,p in hand.items() if p['type']=='joint'}==expected_hand
    assert hand['flexorDigitorumSuperficialis']['insertionBones']==['indexMiddle']
    assert hand['extensorDigitorum']['insertionBones']==[]
    for key,p in hand.items():
        assert p['side']=='right' and {'S2a','OS115'}<=set(p['sources'])
        if key in expected_hand:
            assert p['rom'] is None and not p['geometry']['parts']
            localized(p['articularMotion'],LANGUAGES,key+'.articularMotion')
        else:
            assert p['geometry']['parts']
            for part in p['geometry']['parts']:
                target=pairs[part['id']]
                assert target['source']==part['source'] and target['type']==p['type'] and target['side']=='right'

    arm = {k:p for k,p in graph.items() if p['region']=='right-elbow'}
    roles = data['regions']['right-elbow']['roles']
    assert roles=={'flexion':['biceps','brachialis'],'extension':['triceps'],
                   'pronation':['pronatorTeres','pronatorQuadratus'],'supination':['supinator','biceps']}
    examples=[m for m in data['movements'] if 'explorer' in m]
    assert [m['id'] for m in examples]==['elbow-flex']
    spec=examples[0]['explorer']
    assert spec['fixed']==['humerus'] and set(spec['moving'])=={'radius','ulna'}
    assert set(spec['fixed']+spec['moving'])==set(graph['elbow']['bones'])
    assert [s['at'] for s in spec['stages']]==[0,.5,1]
    for stage in spec['stages']:
        for field in ('label','note'):
            assert all(stage[field][lang].strip() for lang in ('hr','en'))
    assert len(arm)==11
    from build_elbow import build as elbow_build
    pack,raw=elbow_build()
    assert assets['atlas-elbow']==pack and gzip.decompress((ROOT/'assets/atlas-elbow.bin.gz').read_bytes())==raw
    moves=[m for m in data['movements'] if m['region']=='right-elbow']
    assert [m['id'] for m in moves]==['elbow-flex','elbow-extend','forearm-pronate','forearm-supinate']
    for m in moves:
        assert m['joint']==m['rig']
        assert [m['joint'],m.get('partnerJoint')]==(['elbow',None] if m['illustration']==60 else ['proximalRadioulnar','distalRadioulnar'])
    for key,p in arm.items():
        assert p['side']=='right' and p['review']=='pending-independent-review'
        assert 'OS115' in p['sources'] and 'S2a' in p['sources']
        if p['type']=='joint':
            assert not p['geometry']['parts'] and p['rom'] is None
            assert set(p['bones'])==({'humerus'} if key=='elbow' else set())|{'radius','ulna'}
            localized(p['articularMotion'],LANGUAGES,key+'.articularMotion')
        for part in p['geometry']['parts']:
            target=pairs[part['id']]
            assert target['source']==part['source'] and target['side']=='right' and target['type']==p['type']
    for muscle,bone in [('biceps','radius'),('triceps','ulna'),('brachialis','ulna'),
                        ('pronatorQuadratus','radius'),('pronatorTeres','radius'),('supinator','radius')]:
        assert arm[muscle]['insertionBones']==[bone] and muscle in graph[bone]['attachments']
    for muscle,source in [('biceps','distalBiceps'),('triceps','distalTriceps')]:
        assert source in arm[muscle]['sources'] and data['sources'][source][1]==read('anatomy')['tendons'][source]['url']
    assert 'elbow' in graph['humerus']['joints']
    assert {'biceps','triceps'}<=set(graph['scapula']['attachments'])

    shoulder = {k:p for k,p in graph.items() if p['region']=='right-shoulder'}
    region = data['regions']['right-shoulder']
    assert region['manifest']=='atlas-shoulder' and len(shoulder)==12
    from build_shoulder import build as shoulder_build
    pack,raw_gh=shoulder_build()
    assert assets['atlas-shoulder']==pack
    assert gzip.decompress((ROOT/'assets/atlas-shoulder.bin.gz').read_bytes())==raw_gh
    assert {p['id'] for p in pack['parts']}=={'manubrium','clavicle','scapula','humerus','radius','ulna'}
    for part in pack['parts']:
        assert part['nativeId']==graph[part['id']]['geometry']['parts'][0]['id']
        assert part['source']==graph[part['id']]['geometry']['parts'][0]['source']
    assert pack['fit']['unit']=='mm' and 0<pack['fit']['rms']<1
    assert set(region['sources'])<=set(data['sources'])
    joints = {'glenohumeral':{'scapula','humerus'}, 'acromioclavicular':{'clavicle','scapula'},
              'sternoclavicular':{'clavicle','manubrium'}}
    assert {k for k,p in shoulder.items() if p['type']=='joint'}==joints.keys()
    gh={m['id']:m for m in data['movements'] if m['joint'] in shoulder or m['region']=='right-shoulder'}
    assert set(gh)=={'gh-flex','gh-extend'}
    for key,m in gh.items():
        assert m['region']=='right-shoulder' and m['animation']=='right.'+key
        assert m['joint']==m['rig']=='glenohumeral'
        assert (m['term'],m['illustration'])==(('flexion',24) if key=='gh-flex' else ('extension',-10))
        assert not m['exercises'] and not any(m['roles'].values())
        assert m['review']=='pending-independent-review' and m['reviewed'] is None
        assert set(m['sources'])=={'S1','OS81','OS82','S2a','S2b','OS115'}
    cuff = {'supraspinatus','infraspinatus','teresMinor','subscapularis'}
    assert identifiers(region['cuff'],shoulder.keys(),'cuff')==cuff
    assert set(shoulder['glenohumeral']['associated'])==cuff|{'deltoidMuscle'}
    assert graph['deltoid']['type']=='ligament' and graph['left-deltoid']['type']=='ligament'
    surfaces=set()
    for key,p in shoulder.items():
        assert p['reviewed'] is None and p['review']=='pending-independent-review'
        assert p['side']==('midline' if key=='manubrium' else 'right') and not p.get('actions')
        if key in joints:
            assert set(p['bones'])==joints[key] and p['rom'] is None and not p['geometry']['parts']
            localized(p['coordination'],LANGUAGES,key+'.coordination')
            localized(p['articularMotion'],LANGUAGES,key+'.articularMotion')
            assert p['geometry']['status']=='missing'
        else:
            assert p['geometry']['status']=='detailed' and p['geometry']['parts']
            assert 'S1' in p['sources']
        if p['type']=='muscle':
            assert p['crosses']==['glenohumeral'] and p['insertionBones']==['humerus']
            assert p['primary'] and p['insertion'] and p['origin'] and 'OS115' in p['sources']
            if key in cuff:
                assert p['originBones']==['scapula'] and 'S2b' in p['sources']
                localized(p['groupName'],LANGUAGES,key+'.groupName')
                assert p['note']
        for part in p['geometry']['parts']:
            target=pairs[part['id']]
            assert target['side']==p['side'] and target['type']==p['type']
            assert target['source']==part['source'] and part['id'] not in surfaces
            surfaces.add(part['id'])
    assert {k for k,p in shoulder.items() if p.get('groupName')}==cuff
    assert {k for k,p in shoulder.items() if p.get('coordination')}==set(joints)|{'scapula'}
    assert set(shoulder['manubrium']['joints'])=={'sternoclavicular'}
    assert shoulder['deltoidMuscle']['anatomyId']=='shoulders'
    assert len(surfaces)==11 and len(shoulder['deltoidMuscle']['geometry']['parts'])==3
    assert set(shoulder['deltoidMuscle']['originBones'])=={'clavicle','scapula'}
    legacy=read('anatomy')['muscles'][shoulder['deltoidMuscle']['anatomyId']]
    assert legacy['latin']==shoulder['deltoidMuscle']['name']['latin']
    assert 'S2b' in shoulder['glenohumeral']['sources'] and shoulder['glenohumeral']['stability']
    assert shoulder['scapula']['coordination'] and 'manubrium' not in shoulder['scapula']['articulates']
    spine = {k:p for k,p in graph.items() if p['region']=='spine-trunk'}
    spine_region = data['regions']['spine-trunk']
    assert len(spine)==12 and spine_region['manifest'] is None
    assert spine_region['side']=='mixed' and set(spine_region['sources'])<=set(data['sources'])
    identifiers(spine_region['compare'],spine.keys(),'spine comparisons')
    ids=set()
    for k,p in spine.items():
        assert p['reviewed'] is None and p['review']=='pending-independent-review'
        assert p['sources'] and not p.get('actions')
        if p['type']=='joint':
            assert not p['geometry']['parts'] and p['rom'] is None
            assert set(p['bones'])=={'cervical','thoracic','lumbar'}
            for f in ('segment','whole','stability'):
                localized(p[f],LANGUAGES,k+'.'+f)
        if p['type']=='muscle':
            assert p['side']=='right' and p['segment'] and p['whole']
            assert 'OS113' in p['sources'] or 'OS114' in p['sources']
            assert not p['crosses']
        if p['type']=='ligament':
            assert p['stabilizes']==['interbody'] and 'OS73' in p['sources']
            assert p['restraint'] and set(p['attachmentBones'])==set(spine['interbody']['bones'])
        if p['type']=='bone':
            localized(p['regional'],LANGUAGES,k+'.regional')
            assert set(p['joints'])=={'interbody','facet'}
        for part in p['geometry']['parts']:
            target=pairs[part['id']]
            assert target['side']==p['side'] and target['type']==p['type']
            assert target['source']==part['source'] and part['id'] not in ids
            ids.add(part['id'])
    assert len(ids)==42 and not any(m['joint'] in spine for m in data['movements'])
    assert set(spine['interbody']['associated'])=={'anteriorLongitudinal','posteriorLongitudinal'}
    assert not spine['facet']['associated']
    # Profile counterparts include a joint and a whole ligament without standalone meshes.
    left_hip = {k for k,p in graph.items() if p['region']=='left-hip'}
    assert left_hip == {'left-'+p['id'] for p in hip_records}
    assert not data['regions']['left-hip']['motionSupported']
    assert data['regions']['left-hip']['manifest'] is None
    assert not any(m['region']=='left-hip' for m in data['movements'])
    assert graph['left-hip']['rom'] is None
    native = set()
    for right in hip_records:
        key = right['id']
        left = graph['left-'+key]
        assert left['derivedFrom']==left['counterpart']['id']==key
        assert left['review']=='pending-independent-review' and left['sources']==right['sources']
        for field in [*FIELDS[right['type']], 'links']:
            # The knee is still right-only. The ankle supplies the shared left femur.
            assert left.get(field,[])==['left-'+ref for ref in right.get(field,[]) if ref!='knee'], (key,field)
        if key in {'hip','iliofemoral'}:
            assert left['geometry']=={'status':'missing','parts':[]}
            continue
        assert left['geometry']['status']=='detailed'
        expected = []
        for part in right['geometry']['parts']:
            r = pairs[part['id']]
            l = pairs[r['counterpartId']]
            assert r['side']=='right' and l['side']=='left' and l['counterpartId']==r['id']
            assert r['type']==l['type']==left['type'] and l['source']==r['source'][:-2]+'.l'
            assert l['id'] not in native
            native.add(l['id'])
            expected.append({'id':l['id']})
        assert expected and left['geometry']['parts']==expected, key
    assert len(native)==10

    from build_left_ankle import generate
    assert sum(p['region']=='left-ankle' for p in graph.values())==52
    assert sum(p['side']=='left' for p in graph.values())==63
    assert {p['id'] for p in data['structures'].values() if p['type']=='joint' and p['side']=='left'}=={
        'left-ankle','left-hindfoot','left-mtp','left-ip','left-hip'}
    by_id = {m['id']: m for m in data['movements']}
    for move in data['movements']:
        if move['region']=='left-ankle':
            right = by_id[move['derivedFrom']]
            assert move['animation']=='left.'+right['id'] and move['rig']==move['joint']=='left-'+right['joint']
            assert move['illustration']==right['illustration'] and move['illustration']!=0
            assert move['term']==by_id[move['derivedFrom']]['term']
    assert generate(copy.deepcopy(data))==data, 'Stale ankle counterpart or animation binding'
    attachments, roles = validate(data, assets, exercise_ids)
    from check_elbow_integrity import check as check_elbow
    check_elbow(data, pairs, assets['atlas-elbow'])
    check_fixtures(data, assets, exercise_ids)
    print(f"v2: {len(data['structures'])} structures, {attachments} checked bone attachments, "
          f"{roles} reciprocal roles, multiple regions and malformed input checks passed.")
