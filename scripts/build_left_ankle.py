"""Bind verified left profiles and authored actions to the native regional asset."""
from copy import deepcopy
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
REGION = 'left-ankle'


def read(name):
    return json.loads((ROOT/'data'/f'{name}.json').read_text(encoding='utf8'))


def generate(db):
    from check_functional_schema import FIELDS
    graph = db['structures']
    pilot = db['region']
    original = {k:p for k,p in graph.items() if p['region']==pilot}
    moves = [m for m in db['movements'] if m['region']==pilot]
    index = {x['id']:x for x in read('atlas-pairs')['entries']}
    manifest = read('atlas-ankle')
    parts = {k:[] for k in original}
    for part in manifest['parts']:
        # A muscle and its tendon can share the same Blender object name.
        matches = [r for r in index.values() if r['source']==part['source']
                   and (part['atlasId'] is None or r['id']==part['atlasId'])]
        assert len(matches)==1, part
        right = matches[0]
        left = index[right['counterpartId']]
        assert right['status']==left['status']=='paired' and left['counterpartId']==right['id']
        assert right['side']=='right' and left['side']=='left'
        assert right['type']==left['type'] and right['source'].endswith('.r')
        assert left['source']==right['source'][:-2]+'.l'
        parts[part['id']].append({'id':left['id'],'source':left['source'],'rightId':right['id']})

    def peer(key):
        return 'left-'+key

    db['regions'][REGION] = dict(db['regions'][pilot],side='left',manifest='atlas-ankle-left')
    for key,p in original.items():
        joint = p['type']=='joint'
        assert joint == (not parts[key]), key
        p['counterpart'] = {'status':'paired','id':peer(key)}
        other = deepcopy(p)
        other.update(id=peer(key),side='left',region=REGION,counterpart={'status':'paired','id':key},
                     geometry={'status':'missing' if joint else 'regional','parts':parts[key]},
                     derivedFrom=key)
        for field in [*FIELDS[p['type']], 'links']:
            # A shared pilot bone may also point to a right-only region.
            if field in p:
                other[field] = [peer(ref) for ref in p[field] if ref in original]
        for action in other.get('actions',[]):
            action['movement'] = peer(action['movement'])
        if joint:
            assert all(parts[b] for b in p['bones'])
        # The ankle owns the shared femur. Retain its independently verified hip edges.
        if key=='femur' and 'left-hip' in db['regions']:
            for field in [*FIELDS['bone'], 'links']:
                other[field].extend(ref for ref in graph[peer(key)][field]
                                    if graph[ref]['region']=='left-hip')
        graph[peer(key)] = other

    db['movements'] = [m for m in db['movements'] if m['region']!=REGION]
    for m in moves:
        other = deepcopy(m)
        other.update(id=peer(m['id']),joint=peer(m['joint']),region=REGION,derivedFrom=m['id'],
                     animation='left.'+m['id'],rig=peer(m['joint']),illustration=m['illustration'],exercises=[])
        other['roles'] = {role:list(map(peer,ids)) for role,ids in m['roles'].items()}
        db['movements'].append(other)
    return db


if __name__=='__main__':
    assert read('atlas-ankle-left')['region']==REGION, 'Build and verify the left pack first'
    path = ROOT/'data/functional-atlas.json'
    data = generate(read('functional-atlas'))
    path.write_bytes((json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode())
