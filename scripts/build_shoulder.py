'''Right glenohumeral viewer. Repack the native bone surfaces and audit the head fit.'''
import gzip
import json
import math
import struct
from build_knee import ROOT, extract
from build_hip import sphere


def build():
    meta, raw = extract('right-shoulder')

    def vertices(key):
        p, = [part for part in meta['parts'] if part['id']==key]
        start = 4+6*p['first']
        return [tuple(x/10 for x in v) for v in struct.iter_unpack('<hhh',raw[start:start+6*p['size']])]

    # Pack coordinates in mm, not universal landmark thresholds. Sample the
    # medial superior cap, excluding the shaft and anterior tubercles.
    arm, scapula = vertices('humerus'), vertices('scapula')
    cap = [p for p in arm if p[0]>-169 and p[1]>1370 and p[2]<-18]
    centre = sphere(cap)
    radius = sum(math.dist(x,centre) for x in cap)/len(cap)
    residual = math.sqrt(sum((math.dist(p,centre)-radius)**2 for p in cap)/len(cap))
    # Cross-check the facing scapular surface. The shallow glenoid is not
    # a second spherical head. Do not equate vertex spacing with cartilage.
    window = [p for p in scapula if -158<p[0]<-135 and 1361<p[1]<1396 and -52<p[2]<-24]
    shell = [math.dist(centre,p) for p in window]
    nearest = min(shell)
    if not (20<radius<23 and residual<1 and 0<nearest-radius<3 and
            sum(d<radius+4 for d in shell)>60 and min(p[0] for p in window)>centre[0]):
        raise ValueError('Recheck the humeral cap and glenoid in the native pack')
    meta['fit'] = dict(unit='mm',head=[round(x,3) for x in centre],headSamples=len(cap),
                       radius=round(radius,3),rms=round(residual,3),nearestSocket=round(nearest,3))
    return meta, raw


if __name__=='__main__':
    manifest, raw = build()
    (ROOT/'assets/atlas-shoulder.bin.gz').write_bytes(gzip.compress(raw,compresslevel=9,mtime=0))
    (ROOT/'data/atlas-shoulder.json').write_bytes((json.dumps(manifest,indent=2)+'\n').encode())
    print(len(manifest['parts']), manifest['fit'])
