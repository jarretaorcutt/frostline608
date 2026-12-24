"""Combine studio/data/*.json into studio/data.js so the studio also opens from a local folder. Python 3.9+."""
from pathlib import Path
import json

here = Path(__file__).resolve().parent
read = lambda n: json.loads((here/'data'/f'{n}.json').read_text('utf8'))
data = {'catalog': read('catalog'), 'packs': {p: read(p) for p in ['safety-hvac', 'access']}, **read('challenges'), 'starts': read('starts'), 'methods': read('methods')}
(here/'data.js').write_text('/* Built by bundle_data.py from studio/data. Edit the JSON, not this file. */\nwindow.STUDIO_DATA='
                            + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', 'utf8')
print('studio/data.js', (here/'data.js').stat().st_size)
