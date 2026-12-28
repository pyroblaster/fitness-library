"""Task 08: check shipped references and fail-closed pairing decisions."""
from collections import Counter
from copy import deepcopy

from build_atlas_pairs import catalogue, index, pair, validate

stored = catalogue('atlas-pairs')
assert stored == index()
rows = stored['entries']
by_id = {p['id']: p for p in rows}
assert set(by_id) == set(range(1, 700)) | {
    p['id'] for layer in ('bones', 'ligaments')
    for p in catalogue('atlas-'+layer)['parts']
}
assert Counter((p['type'], p['status']) for p in rows) == {
    ('muscle','paired'): 460, ('tendon','paired'): 236,
    ('bone','paired'): 174, ('ligament','paired'): 226,
    ('muscle','midline'): 2, ('tendon','midline'): 1,
    ('bone','midline'): 36, ('ligament','midline'): 8,
}
# Distinct heads and their two surfaces must never collapse to a parent-level link.
for left,right in [(325,327),(326,328),(549,551),(550,552),(253,254)]:
    assert by_id[left]['counterpartId'] == right
assert by_id[253]['atlasSide'] == catalogue('atlas')[252]['side'] == 'mid'
assert by_id[253]['side'] == 'left'
for key in ('bone.parietal-bone.l','bone.first-rib.l','ligament.anterior-talofibular-ligament.l'):
    assert by_id[key]['counterpartId'] == key[:-1]+'r'
for k in (109,110,655):
    assert by_id[k]['status'] == 'midline' and by_id[k]['counterpartId'] is None


def rejected(records):
    try:
        validate(records)
    except (AssertionError, KeyError):
        return
    raise AssertionError('Invalid pair accepted')


# Synthetic metadata only. Exercise failure paths absent from this complete revision.
a, b = by_id[325], by_id[327]
boxes = {325: [(1,3),(10,40),(20,30)], 327: [(-3,-1),(10,40),(20,30)]}
only = [deepcopy(a)]
pair(only, boxes)
validate(only)
assert only[0]['status'] == 'missing' and only[0]['counterpartId'] is None
for field in ('region','material','mesh'):
    conflict = [deepcopy(a),dict(b,**{field:'conflict'})]
    pair(conflict,boxes)
    validate(conflict)
    assert all(p['status']=='unresolved' and p['counterpartId'] is None for p in conflict)
rejected([dict(a,counterpartId=325)])
rejected([a])
rejected([a,dict(b,counterpartId=None,status='missing',reason='test')])
rejected([a,b,a])
rejected([dict(only[0],counterpartId=327),b])
print('All 1,143 IDs, 548 reciprocal pairs, 47 central entries and missing/conflict checks passed.')
