"""Make the simulator into one self-contained HTML file that plays offline. Run make_site.py first. Uses only Python 3.9+."""
from base64 import b64encode
from pathlib import Path
import json
import re
import sys

root = Path(__file__).resolve().parent

def inline(path):
    media = 'image/svg+xml' if path.suffix == '.svg' else 'image/webp'
    return f'data:{media};base64,' + b64encode(path.read_bytes()).decode('ascii')

def build(target):
    assets = {p.stem: inline(p) for p in sorted((root/'assets').glob('*.webp')) if not p.name.startswith(('lab-', 'system-', 'home-', 'city'))}
    page = (root/'simulator.html').read_text(encoding='utf-8')
    # A standalone file cannot reach the home-screen icons or manifest beside it.
    page = re.sub(r'^<link [^>]*href="(?:icons/|manifest\.webmanifest)[^>]*>\n', '', page, flags=re.M)
    page = page.replace('<link rel="stylesheet" href="service.css">', '<style>'+(root/'service.css').read_text(encoding='utf-8')+'</style>')
    page = page.replace('<link rel="stylesheet" href="showcase.css">', '<style>'+(root/'showcase.css').read_text(encoding='utf-8')+'</style>')
    page = page.replace('<link rel="stylesheet" href="opening.css">', '<style>'+(root/'opening.css').read_text(encoding='utf-8')+'</style>')
    page = page.replace('<body class="atHome">','<body class="atHome bundle">')
    page = page.replace('<link rel="stylesheet" href="menu.css">\n', '')
    page = re.sub(r'<header class="mn.*?</header><script>.*?</script>|<a class="mnDock".*?</a>', '', page, flags=re.S)   # the site's menu: one file has nowhere else to go
    page = re.sub(r'<a class="hostLink[^>]*>[^<]*</a>', '',page)
    page = re.sub(r'<a ([^>]*class="labBrand[^"]*"[^>]*?) href="[^"]*"', r'<a \1', page)   # the logo has no home page to go to offline
    page = re.sub(r'<a( class="[^"]*")? href="(?:index|system|design|course|library|instructor)\.html"[^>]*>[^<]*</a>', '', page)   # nor do the site links
    styles = (root/'lab.css').read_text(encoding='utf-8')
    page = page.replace('<link rel="stylesheet" href="lab.css">','<style>'+styles+'</style>')
    page = page.replace('<script src="record.js"></script>', '<script>'+(root/'record.js').read_text(encoding='utf-8')+'</script>')
    for filename in ['words.js','sound.js','training.js','lab.js','vendor/three.js','workshop.js','service.js','references.js','showcase-depth.js','showcase.js','opening.js']:
        code = (root/filename).read_text(encoding='utf-8')
        if filename == 'lab.js':
            code, changed = re.subn(r'^const assets=.*?;$',lambda _: 'const assets='+json.dumps(assets)+';',code,flags=re.M)
            assert changed == 1, 'Asset declaration changed. Update the bundler.'
        page = page.replace(f'<script src="{filename}"></script>', '<script>'+code+'</script>')
    page = re.sub(r'<div class="row" data-hosted>.*?</div>', '', page)
    page = re.sub(r'<noscript>.*?</noscript>', '', page, flags=re.S)
    page = re.sub(r'<aside data-hosted>.*?</aside>', '', page, flags=re.S)
    page = page.replace('assets/mark.svg', inline(root/'assets/mark.svg'))
    # The author's terms travel with every copy, because this file is often passed around alone.
    page, changed = re.subn(r'^<!doctype html>\n', lambda m: m[0]+'<!--\n'+(root/'LICENSE').read_text(encoding='utf-8').strip()+'\n-->\n', page, count=1, flags=re.I)
    assert changed == 1, 'Doctype line changed. Update the bundler.'
    assert 'assets/' not in page and 'href="icons/' not in page and 'manifest.webmanifest' not in page and '<script src=' not in page and len(assets)==9
    target.parent.mkdir(exist_ok=True, parents=True)
    target.write_text(page,encoding='utf-8')
    print(f'Created {target.name} ({target.stat().st_size:,} bytes)')

if __name__ == '__main__':
    build(Path(sys.argv[1]) if len(sys.argv)>1 else root/'dist'/'Frostline608.html')
