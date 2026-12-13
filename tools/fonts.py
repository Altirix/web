"""Builds the self-hosted Maple Mono files in src/assets/fonts/ from config/fonts.json.

Run from the repo root after changing the config: python3 tools/fonts.py
Needs Python with fonttools, brotli and opentype-feature-freezer:
  pip install fonttools brotli opentype-feature-freezer

Steps: download the pinned release and check its hash, freeze the chosen glyph variants into the
glyph map (so they apply everywhere, link-preview images included), then subset each build to
the listed characters. A build without ligatures drops calt and liga, so amounts and code show
as typed. A build with ligatures keeps them and the ligature sets, which are contextual and
cannot be frozen, so CSS switches them on. Writes woff2 for the pages, and woff where a build
lists it, for the link-preview images (satori cannot read woff2).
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


def frozen(name: str, work: Path) -> Path:
    """The release file with the glyph variants frozen in, as a TTF."""
    font = TTFont(io.BytesIO(archive.read(name)))
    font.flavor = None
    plain, result = work / f'{name}.ttf', work / f'{name}-frozen.ttf'
    if not result.exists():
        font.save(plain)
        subprocess.run(
            ['pyftfeatfreeze', '-f', ','.join(config['freeze']), str(plain), str(result)],
            check=True,
            capture_output=True,
        )
    return result


with tempfile.TemporaryDirectory() as tmp:
    work = Path(tmp)
    for build in config['builds']:
        features = config['layoutFeatures']
        if build['ligatures']:
            features = ','.join([features, 'calt', 'liga', *config['ligatureSets']])
        for key, name in build['files'].items():
            flavors = ['woff2'] + (['woff'] if key in build['woff'] else [])
            for flavor in flavors:
                subprocess.run(
                    [
                        'pyftsubset', str(frozen(name, work)),
                        f'--unicodes={config["unicodes"]}',
                        f'--layout-features={features}',
                        f'--flavor={flavor}',
                        f'--output-file={out / f"{build["name"]}-{key}.{flavor}"}',
                    ],
                    check=True,
                )
            print(f'{build["name"]}-{key}: {", ".join(flavors)}')
