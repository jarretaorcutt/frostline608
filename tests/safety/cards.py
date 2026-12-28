"""The front page pictures, taken from the lessons themselves: safety/SLUG.webp, 640 by 400.

    python tests/safety/cards.py http://127.0.0.1:8141/ [SLUG ...]"""
import sys
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
# lesson: the step whose scene makes the picture
SHOT = {'con-falls': 'three-ways-to-stop-a-fall', 'con-shock': 'how-far-does-the-crane-stay', 'con-struck': 'where-the-driver-sees-you', 'con-caught': 'slope-it-shore-it-shield-it', 'con-gear': 'before-the-gate', 'con-dust': 'wet-or-dry', 'your-rights': 'whose-job-is-it', 'ladders-and-roofs': 'one-out-four-up', 'get-out': 'where-do-you-stand', 'live-parts': 'whose-lock-is-it', 'suit-up': 'the-last-piece', 'whats-in-the-bottle': 'the-bottle-with-no-name',
        'lead-plan': 'five-minutes-at-seven', 'move-it': 'lead-the-lift', 'tight-space': 'three-jobs-at-one-hole', 'lockout': 'six-people-one-box', 'forklift': 'how-low-can-you-go', 'hot-work': 'pull-it-away-from-the-face', 'con-stairs': 'the-highest-step', 'con-road': 'frame-up-belt-on',
        'lead-learn': 'ask-do-not-blame', 'con-scaffold': 'nobody-rides', 'con-dig': 'a-box-and-a-slope', 'guards': 'the-gap-at-the-grinder', 'con-tools': 'the-guard-that-sticks-open', 'con-steel': 'who-has-to-hook-up', 'con-fire': 'one-spot-for-the-heater', 'con-concrete': 'does-it-match-the-drawing', 'blood': 'whose-blood-is-it', 'con-crane': 'set-the-legs', 'hazmat': 'how-full-may-the-cabinet-be', 'air-and-noise': 'where-does-the-hood-go', 'body-work': 'bring-it-close'}
base, only = sys.argv[1], sys.argv[2:] or list(SHOT); out = Path(__file__).resolve().parents[2] / 'safety'
with sync_playwright() as p:
    br = p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    for slug in only:
        pg = br.new_page(viewport={'width': 1280, 'height': 860}); pg.goto(f'{base}course/{slug}.html#{SHOT[slug]}')
        pg.wait_for_function('window.Rig&&Rig.current&&Rig.current.rig', timeout=60000); pg.wait_for_timeout(2500)
        c = pg.evaluate('''()=>{const v=[...document.querySelectorAll('canvas')].sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0];for(let e=v;e&&e!==document.body;e=e.parentElement)for(const s of e.parentElement.children)if(s!==e)s.style.visibility='hidden';const r=v.getBoundingClientRect();return [r.x,r.y,r.width,r.height]}''')
        pg.wait_for_timeout(300); im = Image.open(BytesIO(pg.screenshot())).convert('RGB').crop((int(c[0]), int(max(0, c[1])), int(c[0] + c[2]), int(min(860, c[1] + c[3]))))
        w, h = im.size; k = min(w, h * 1.6) * .8; x = min(w - k, w * .6 - k / 2 + w * .05); y = (h - k / 1.6) / 2
        im.crop((int(x), int(y), int(x + k), int(y + k / 1.6))).resize((640, 400), Image.LANCZOS).save(out / f'{slug}.webp', quality=82); print(slug, (out / f'{slug}.webp').stat().st_size); pg.close()
    br.close()
