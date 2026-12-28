"""Does every step teach before it asks? `first` in src/extra/SLUG.json and safety/SLUG.json is what a beginner has to know for the question.

Serve the site folder, then run:  python tests/learn.py http://127.0.0.1:8111/ [slug ...]
On each of those steps the card comes first, the question is out of sight, and nothing in the picture counts as an answer. One button leads to the question. "Read it again" leads back, and to the question once more.
All of it at the size of a laptop, and the first card of each lesson on a phone, too.
Other lesson tests open the lessons with ?rush, which leaves these cards out. &learn brings them back.
"""
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
ROOT = Path(__file__).resolve().parents[1]
SLUGS = sys.argv[2:] or sorted(p.stem for p in (ROOT / 'course' / 'play').glob('*.js'))
SEEN = """()=>{const v=s=>{const e=document.querySelector('.play-card '+s);return!!e&&e.getClientRects().length>0},b=document.querySelector('.play-card .got')?.getBoundingClientRect();
 return{first:v('.learnFirst'),got:v('.got'),task:v('.task'),again:v('.reread'),held:Rig.current.api.held,solved:!!Rig.current.api.task?.solved,tags:[...document.querySelectorAll('.rig-tag')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible').length,size:b&&[Math.round(b.width),Math.round(b.height)]}}"""
bad = []


def check(ok, *what):
    if not ok:
        bad.append(what)


def lesson(browser, slug):
    own = ROOT / f'src/extra/{slug}.json'
    stops = json.loads((own if own.exists() else ROOT / f'safety/{slug}.json').read_text('utf8'))['stops']
    plain = {re.sub(r'<[^>]+>', '', t): s for t, s in stops.items()}
    page = browser.new_page(viewport={'width': 1366, 'height': 768}, reduced_motion='reduce')
    errors, n = [], 0
    page.on('pageerror', lambda e: errors.append(str(e)))
    ready = lambda i: page.wait_for_function(f'window.Rig?.current?.api&&Rig.current.step==={i}', timeout=60_000)
    page.goto(f'{BASE}course/{slug}.html?rigq=-1&rush&learn')
    ready(0)
    titles = page.evaluate("Rig.current.L.stops.map(s=>s.title.replace(/<[^>]+>/g,''))")
    check(set(plain) <= set(titles), slug, 'a card for a step that is not there', set(plain) - set(titles))
    for i, title in enumerate(titles):
        page.evaluate('i=>Rig.current.api.go(i)', i)
        ready(i)
        page.wait_for_timeout(60)
        at = page.evaluate(SEEN)
        if not plain.get(title, {}).get('first'):
            check(not at['first'] and not at['held'], slug, title, 'no card is written, and one shows', at)
            continue
        n += 1
        check(at['first'] and at['got'] and at['held'] and not at['task'] and not at['again'] and not at['tags'], slug, title, 'the card comes first', at)
        check(at['size'] and at['size'][1] >= 44, slug, title, 'the button is too small', at['size'])
        page.mouse.click(1000, 380)
        page.keyboard.press('1')
        page.wait_for_timeout(30)
        at = page.evaluate(SEEN)
        check(at['held'] and not at['solved'], slug, title, 'something was answered while they read', at)
        page.locator('.play-card .got').click()
        at = page.evaluate(SEEN)
        check(not at['first'] and not at['held'] and at['task'] and at['again'] and not at['solved'], slug, title, 'then the question', at)
        page.locator('.play-card .reread').click()
        at = page.evaluate(SEEN)
        check(at['first'] and at['got'] and not at['task'], slug, title, 'read it again', at)
        page.locator('.play-card .got').click()
        check(page.evaluate(SEEN)['task'], slug, title, 'and back to the question')
    check(not errors, slug, errors[:3])
    page.close()
    page = browser.new_page(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    i = next((i for i, t in enumerate(titles) if plain.get(t, {}).get('first')), None)
    if i is not None:
        page.goto(f'{BASE}course/{slug}.html?rigq=-1&rush&learn')
        ready(0)
        page.evaluate('i=>Rig.current.api.go(i)', i)
        ready(i)
        page.wait_for_timeout(150)
        wide = page.evaluate("(b=>[b.left,b.right,document.documentElement.scrollWidth-innerWidth])(document.querySelector('.play-card .learnFirst').getBoundingClientRect())")
        check(wide[0] >= 0 and wide[1] <= 390 and wide[2] <= 0, slug, 'the card on a phone', wide)
    page.close()
    return n


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome')
        cards = sum(lesson(browser, s) for s in SLUGS)
        browser.close()
    for b in bad:
        print('BAD', *b)
    if bad:
        sys.exit(f'{len(bad)} things are wrong')
    print(f'{len(SLUGS)} lessons teach first on {cards} steps, and then ask.')
