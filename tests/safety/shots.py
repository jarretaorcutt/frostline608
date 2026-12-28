"""Pictures of the steps of one lesson: a before the answer, c after it, d the deeper page. Then one sheet of them all.

    python tests/safety/shots.py http://127.0.0.1:8141/ SLUG [first last] [phone] [deep]
Pictures go to dist/shots/SLUG/, the sheets to dist/shots/SLUG-*.jpg. A whole lesson takes about two minutes: put no short time limit around it."""
import re, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
base, slug, rest = sys.argv[1], sys.argv[2], sys.argv[3:]
nums = [int(x) for x in rest if x.isdigit()]; phone = 'phone' in rest; deep = 'deep' in rest
out = Path(__file__).resolve().parents[2] / 'dist/shots' / slug; out.mkdir(parents=True, exist_ok=True)
SOLVE = '''()=>{const c=Rig.current,s=c.L.stops[c.step],q=x=>document.querySelector(x),tap=n=>{const l=Rig.PARTS[n][0],b=[...document.querySelectorAll('.task .names button')].find(b=>b.textContent===l);if(!b)throw Error('no button for '+n);b.click()};
 if(s.ask)document.querySelectorAll('.task .answers button')[s.ask.c].click();
 else if(s.pick||s.order){q('.task .names summary').click();[].concat((s.pick||s.order).want).forEach(tap)}
 else if(s.slide||s.turn){const e=q('.task input[type=range]');e.value=(s.slide||s.turn).best;for(const t of ['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}))}
 else if(s.place){q('.task .names summary').click();const sp=Object.keys(typeof s.place.spots==='function'?s.place.spots(c):s.place.spots);document.querySelectorAll('.task .names button')[sp.indexOf(s.place.want)].click()}}'''
tag = 'phone' if phone else 'wide'; made = []
with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    pg = br.new_page(viewport={'width': 390, 'height': 844} if phone else {'width': 1280, 'height': 800}, is_mobile=phone, has_touch=phone)
    err = []; pg.on('pageerror', lambda e: err.append(str(e)[:300])); pg.on('console', lambda m: m.type == 'error' and err.append(m.text[:300]))
    page = f'{base}course/{slug}.html'
    pg.goto(page); pg.wait_for_function('window.Rig&&Rig.current&&Rig.current.rig', timeout=60000)
    titles = pg.evaluate('Rig.current.L.stops.map(s=>s.title)')
    a, b = (nums + [1, len(titles)])[:2] if len(nums) == 2 else (1, len(titles))
    for i in range(a, b + 1):
        t = re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', re.sub(r"['’]", '', titles[i - 1].lower())))
        pg.goto('about:blank'); pg.goto(page + '#' + t); pg.wait_for_function('window.Rig&&Rig.current&&Rig.current.rig', timeout=60000); pg.wait_for_timeout(1900)
        if pg.evaluate('Rig.current.step') != i - 1: print('step', i, 'did not open at #' + t)
        f = lambda k: out / f'{tag}{i:02d}{k}.png'
        pg.screenshot(path=f('a')); pg.evaluate(SOLVE); pg.wait_for_selector('.dig-deep', timeout=60000); pg.wait_for_timeout(900)
        pg.screenshot(path=f('c')); made += [f('a'), f('c')]
        if deep and pg.locator('.dig-deep').count():
            pg.locator('.dig-deep').click(); pg.wait_for_function('document.querySelector(".deep.open")&&!Rig.current.rig.flying'); pg.wait_for_timeout(500); pg.evaluate('scrollTo(0,0)'); pg.screenshot(path=f('d')); made.append(f('d'))
    br.close()
cols, w = (8, 245) if phone else (3 if deep else 4, 640 if deep else 490); size = cols * (4 if not phone else 3)
for n in range(0, len(made), size):
    ims = [Image.open(m).convert('RGB') for m in made[n:n + size]]; h = int(w * ims[0].height / ims[0].width)
    s = Image.new('RGB', (cols * w, -(-len(ims) // cols) * h))
    for k, m in enumerate(ims): s.paste(m.resize((w, h)), (k % cols * w, k // cols * h))
    s.save(out.parent / f'{slug}-{tag}-{n // size + 1}.jpg', quality=88); print(out.parent / f'{slug}-{tag}-{n // size + 1}.jpg')
print('errors:', err[:4])
