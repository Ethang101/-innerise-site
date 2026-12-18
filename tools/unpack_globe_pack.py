"""Unpack an InneRISE map pack (IRPK format 1, as read by MapPack.swift / MapEngine.kt) into static files for the website:
<out>/<id>/<version>/index.json and <out>/<id>/<version>/(dem|tex)/z/x/y. Each tile's SHA-256 is checked."""
import hashlib, json, os, struct, sys
src, out = sys.argv[1], sys.argv[2]
raw = open(src, 'rb').read()
assert raw[:4] == b'IRPK' and struct.unpack('<HH', raw[4:8]) == (1, 0)
ml = struct.unpack('<I', raw[8:12])[0]
m = json.loads(raw[12:12 + ml]); d0 = 12 + ml
base = os.path.join(out, m['id'], str(m['version']))
for k, (o, n, h) in m['tiles'].items():
    b = raw[d0 + o:d0 + o + n]
    assert hashlib.sha256(b).hexdigest() == h, k
    p = os.path.join(base, k); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'wb').write(b)
idx = {k: m.get(k) for k in ['id', 'version', 'scene', 'bounds', 'minzoom', 'maxzoom', 'dem', 'tex', 'exaggeration']}
idx['keys'] = sorted(m['tiles'])
json.dump(idx, open(os.path.join(base, 'index.json'), 'w'), separators=(',', ':'))
print(m['id'], m['version'], len(m['tiles']), 'tiles')
