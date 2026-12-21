"""Regenerate the offline resource list after changing game files."""
from pathlib import Path
from hashlib import sha256
import json
import re

root = Path(__file__).parent
files = ['index.html','mobile.css','mobile.js','manifest.webmanifest','zarrosim.js','zarrosim.wasm','LICENSE']
for pattern in ('app/*','resources/js/*.js','resources/css/*.css','resources/css/*.woff*',
                'resources/bitmaps/**/*.png','resources/bitmaps/list.json','resources/icons/**/*.gif',
                'resources/icons/**/*.png','resources/icons/1.ico','resources/menus/*.json',
                'resources/dialogs/includes/*.inc.html','resources/strings/*.json',
                'resources/packs/*.json','resources/packs/**/*.png','resources/wavs/*.wav'):
    files.extend(p.relative_to(root).as_posix() for p in sorted(root.glob(pattern)))

# Indirizzi con la versione (?v=) per i file che cambiano: Cloudflare tiene in cache per indirizzo,
# così una pubblicazione nuova non si mescola mai con copie vecchie di CSS e script.
short = lambda name: sha256((root/name).read_bytes()).hexdigest()[:10]
index = (root/'index.html').read_text()
index = re.sub(r'((?:href|src|content)="(?:https://[\w.]+/)?)(mobile\.css|mobile\.js|zarrosim\.js|resources/js/novantotto\.js|app/[\w.-]+)(?:\?v=\w+)?"',
               lambda m: f'{m.group(1)}{m.group(2)}?v={short(m.group(2))}"', index)
(root/'index.html').write_text(index)
versions = {name: short(name) for name in files}

digest = sha256((root/'offline-worker.js').read_bytes())
for name in files:
    digest.update(name.encode())
    digest.update(sha256((root/name).read_bytes()).digest())
(root/'sw.js').write_text('const CACHE = "tabboz-' + digest.hexdigest()[:16] + '";\nconst FILES = ' +
                          json.dumps(files, indent=2) + ';\nconst VERSIONS = ' + json.dumps(versions) + ';\n' +
                          (root/'offline-worker.js').read_text())
