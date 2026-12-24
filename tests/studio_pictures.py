"""Take the pictures the Lab Design Studio uses: one of every piece for the list, and one of each starting lab for the start panel.

Serve the site folder, then run:  python tests/studio_pictures.py http://127.0.0.1:8111/ [pieces|labs]
Run it again after changing a model, the catalog or a layout. Needs Pillow.
"""
import io
import json
import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
WHAT = sys.argv[2] if len(sys.argv) > 2 else 'all'
ROOT = Path(__file__).resolve().parent.parent
CAT = json.loads((ROOT / 'studio/data/catalog.json').read_text('utf8'))
W, H, COLS = 176, 132, 6
FLAT = {'extinguisher', 'alarm', 'monitor', 'shutoff', 'panel', 'sink', 'door', 'firstaid', 'eyewash'}   # wall pieces, seen nearly face on
NEAR = {'extinguisher': [2, 4.2], 'alarm': [6.8, 8.1], 'monitor': [4.3, 5.9], 'shutoff': [3, 5.2]}   # small things on a wall: from this height to that one, in feet
LABS = {'inspect': ('broken', '-34,33,72,2,1.5,0'), 'accommodate': ('section2', '-30,32,78,0,1.5,0'), 'budget': ('budget', '-32,32,70,0,1.5,0'), 'build': ('empty', '-30,32,78,0,1.5,0'),
        'sandbox': ('model', '-30,32,92,0,1.5,0'), 'quick': ('hero', '-24,22,44,-6,2,2')}
# An empty room says little, so these two cards show the job starting: the first benches in, the rest still to come.
STARTED = {'build': [['station', 38, 52, 0], ['station', 52, 52, 0], ['station', 66, 52, 0], ['station', 38, 64, 0], ['station', 52, 64, 0], ['condenser', 80, 40, 90], ['rooftop', 80, 52, 90], ['furnace', 80, 63, 90], ['instructor', 24, 34, 0], ['brazing', 40, 1.5, 0], ['brazing', 50, 1.5, 0]],
           'budget': [['station', 20, 40, 0], ['station', 34, 40, 0], ['station', 20, 52, 0], ['station', 34, 52, 0], ['brazing', 20, 1.5, 0], ['brazing', 30, 1.5, 0], ['brazing', 40, 1.5, 0], ['condenser', 50, 44, 90], ['instructor', 14, 24, 0]]}

with sync_playwright() as p:
    browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    if WHAT in ('all', 'pieces'):
        page = browser.new_page(viewport={'width': W * 2, 'height': H * 2}, reduced_motion='reduce')
        page.set_default_timeout(120000)   # a busy machine draws slowly
        page.goto(BASE + 'tests/lab_gear.html?booth=1&rigq=3')
        page.wait_for_function('window.ready')
        rows = -(-len(CAT) // COLS)
        sheet = Image.new('RGB', (W * COLS, H * rows))
        for i, c in enumerate(CAT):
            page.evaluate('([t,o,v])=>pose(t,o,v)', [c['id'], {o['key']: o['choices'][0]['v'] for o in c.get('options', [])}, {'yaw': -20, 'pitch': 7, 'fill': 1, **({'y': NEAR[c['id']]} if c['id'] in NEAR else {})} if c['id'] in FLAT else {}])
            page.wait_for_timeout(900)
            shot = Image.open(io.BytesIO(page.screenshot())).convert('RGB').resize((W, H), Image.LANCZOS)
            sheet.paste(shot, (i % COLS * W, i // COLS * H))
        sheet.save(ROOT / 'studio/pieces.webp', quality=84, method=6)
        print('pieces.webp', len(CAT), (ROOT / 'studio/pieces.webp').stat().st_size // 1024, 'KB')
    if WHAT in ('all', 'labs'):
        out = ROOT / 'studio/pics'
        out.mkdir(exist_ok=True)
        for name, (lab, view) in {**LABS, 'tour': ('hero', None)}.items():
            page = browser.new_page(viewport={'width': 1280, 'height': 800 if name not in ('quick', 'tour') else 720}, reduced_motion='reduce')
            page.set_default_timeout(120000)
            page.goto(BASE + f'tests/view3d_stage.html?rigq=3&l={lab}' + (f'&view={view}' if view else '&eye=i25&h=5.3&turn=18'))
            page.wait_for_function('window.ready')
            if name in STARTED:
                page.evaluate('l=>{l.forEach(([t,x,y,r],i)=>L.items.push(R.settle({id:"n"+i,t,x,y,r,o:{}},L.room)));view.build()}', STARTED[name])
            page.wait_for_timeout(2500)
            im = Image.open(io.BytesIO(page.screenshot())).convert('RGB')
            im = im.resize((640, 360) if name in ('quick', 'tour') else (480, 300), Image.LANCZOS)
            im.save(out / f'{name}.webp', quality=82, method=6)
            print(name, (out / f'{name}.webp').stat().st_size // 1024, 'KB')
            page.close()
    browser.close()
