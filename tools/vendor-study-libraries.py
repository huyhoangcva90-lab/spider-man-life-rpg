"""Copy pinned, integrity-checked browser libraries from the public npm registry.

No package lifecycle scripts are run. Only explicitly named distribution files
and license files are written to the independent study Sites.
"""
import base64
import hashlib
import io
import json
from pathlib import Path
import tarfile
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
PACKAGES = [
    ('d3-path', '3.1.0', 'dist/d3-path.min.js', ['sectograph-test']),
    ('d3-shape', '3.2.0', 'dist/d3-shape.min.js', ['sectograph-test']),
    ('ical.js', '2.2.1', 'dist/ical.js', ['sectograph-test']),
    ('rrule', '2.8.1', 'dist/es5/rrule.js', ['hello-habit-test', 'sectograph-test']),
]

for name, version, member, sites in PACKAGES:
    with urllib.request.urlopen(f'https://registry.npmjs.org/{name}/{version}') as r:
        meta = json.load(r)
    with urllib.request.urlopen(meta['dist']['tarball']) as r:
        binary = r.read()
    integrity = meta['dist']['integrity']
    algorithm, expected = integrity.split('-', 1)
    actual = base64.b64encode(hashlib.new(algorithm, binary).digest()).decode()
    if actual != expected:
        raise ValueError(f'Integrity failed for {name}')
    with tarfile.open(fileobj=io.BytesIO(binary), mode='r:gz') as archive:
        data = archive.extractfile('package/' + member).read()
        license_name = next(n for n in archive.getnames()
                            if n.lower() in ('package/license', 'package/licence', 'package/license.txt'))
        license_data = archive.extractfile(license_name).read()
    filename = {'ical.js': 'ical.js', 'rrule': 'rrule.js'}.get(name, member.rsplit('/', 1)[-1])
    for site in sites:
        destination = ROOT / 'sites' / site / 'dist' / 'vendor'
        destination.mkdir(parents=True, exist_ok=True)
        (destination / filename).write_bytes(data)
        (destination / (name.replace('.', '-') + '-LICENSE.txt')).write_bytes(license_data)
    print(name, version, len(data), 'integrity verified')
