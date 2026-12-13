"""Builds the self-hosted Maple Mono files in src/assets/fonts/ from config/fonts.json.

Run from the repo root after changing the config: python3 tools/fonts.py
Needs Python with fonttools, brotli and opentype-feature-freezer:
  pip install fonttools brotli opentype-feature-freezer

Steps: download the pinned release and check its hash, freeze the chosen OpenType features into
the glyph map (so they apply everywhere, link-preview images included), then subset to the
listed characters. Ligatures (calt, liga) are not kept, so code and numbers show as typed.
Writes woff2 for the pages and woff for the link-preview images (satori cannot read woff2).
"""

import hashlib
import io
import json
import subprocess
import tempfile
import urllib.request
import zipfile
from pathlib import Path

from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent.parent
config = json.loads((root / 'config/fonts.json').read_text())
out = root / 'src/assets/fonts'

data = urllib.request.urlopen(config['release']).read()
if hashlib.sha256(data).hexdigest() != config['sha256']:
    raise SystemExit('the release zip does not match config/fonts.json sha256')
archive = zipfile.ZipFile(io.BytesIO(data))

out.mkdir(parents=True, exist_ok=True)
(out / 'OFL-MapleMono.txt').write_bytes(archive.read(config['licence']))

with tempfile.TemporaryDirectory() as work:
    work = Path(work)
    for key, name in config['files'].items():
        font = TTFont(io.BytesIO(archive.read(name)))
        font.flavor = None
        plain, frozen = work / f'{key}.ttf', work / f'{key}-frozen.ttf'
        font.save(plain)
        subprocess.run(
            ['pyftfeatfreeze', '-f', ','.join(config['freeze']), str(plain), str(frozen)],
            check=True,
            capture_output=True,
        )
        for flavor in ('woff2', 'woff'):
            subprocess.run(
                [
                    'pyftsubset', str(frozen),
                    f'--unicodes={config["unicodes"]}',
                    f'--layout-features={config["layoutFeatures"]}',
                    f'--flavor={flavor}',
                    f'--output-file={out / f"maple-mono-{key}.{flavor}"}',
                ],
                check=True,
            )
        print(f'maple-mono-{key}')
