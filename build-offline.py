"""Regenerate the offline resource list after changing game files."""
from pathlib import Path
from hashlib import sha256
import json

root = Path(__file__).parent
files = ['index.html','mobile.css','mobile.js','manifest.webmanifest','zarrosim.js','zarrosim.wasm','LICENSE']
for pattern in ('app/*','resources/js/*.js','resources/css/*.css','resources/css/*.woff*',
                'resources/bitmaps/**/*.png','resources/bitmaps/list.json','resources/icons/**/*.gif',
                'resources/icons/**/*.png','resources/icons/1.ico','resources/menus/*.json',
                'resources/dialogs/includes/*.inc.html','resources/strings/*.json','resources/wavs/*.wav'):
    files.extend(p.relative_to(root).as_posix() for p in sorted(root.glob(pattern)))
digest = sha256((root/'offline-worker.js').read_bytes())
for name in files:
    digest.update(name.encode())
    digest.update(sha256((root/name).read_bytes()).digest())
(root/'sw.js').write_text('const CACHE = "tabboz-' + digest.hexdigest()[:16] + '";\nconst FILES = ' +
                          json.dumps(files, indent=2) + ';\n' + (root/'offline-worker.js').read_text())
