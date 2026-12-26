"""The page for schools (schools.html), and whether what it promises is still true.

Serve the site folder, then run:  python tests/schools_page.py http://127.0.0.1:8111/ [page paper promises]
  page      from a wide window to a small phone: no sideways scrolling, every picture described, the code and the buttons
  paper     the button prints it on one sheet, US letter and A4
  promises  the size of a lesson and of a copy, no cookies, no other address, no 3D, how many tests there are
"""
import gzip
import re
import subprocess
import sys
import zlib
from pathlib import Path
from urllib.parse import unquote, urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = next((a for a in sys.argv[1:] if '://' in a), 'http://127.0.0.1:8111/')
PARTS = [a for a in sys.argv[1:] if '://' not in a] or ['page', 'paper', 'promises']
TEXT = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', (ROOT / 'schools.html').read_text('utf8').split('<main', 1)[1].split('</main>')[0]))
bad = checks = 0


def check(ok, what, more=''):
    global bad, checks
    checks += 1
    if not ok:
        bad += 1
        print('FAIL', what, more, flush=True)


def launch(p, *more):
    args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', *more] if not more else list(more)
    try:
        return p.chromium.launch(channel='chrome', args=args)
    except Exception:
        return p.chromium.launch(args=args)


def visitor(browser, w=1366, h=768, flat=False):
    """A page that complains about script errors and keeps a list of what it asks for. flat: a browser with no 3D, where three.js itself says so in the console."""
    c = browser.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce')
    g = c.new_page()
    g.asked = set()
    g.on('pageerror', lambda e: check(False, 'no script error', str(e)[:300]))
    g.on('console', lambda m: check(False, 'nothing in the console', m.text[:200]) if m.type == 'error' and 'favicon' not in m.text and not (flat and 'WebGL' in m.text) else None)
    g.on('request', lambda r: g.asked.add(r.url))
    return g


def only_here(g, what):
    out = [u for u in g.asked if not u.startswith((BASE, 'data:', 'blob:'))]
    check(not out, f'{what} asks no other address', out[:3])


def said(pattern, what):
    """A number the page tells people."""
    m = re.search(pattern, TEXT)
    check(m, f'the page says {what}', pattern)
    return float(m[1].replace(',', '')) if m else 0


def look(p):
    b = launch(p)
    for w, h in ((1440, 900), (1024, 768), (390, 844), (320, 568)):
        g = visitor(b, w, h)
        g.goto(BASE + 'schools.html')
        g.wait_for_timeout(500)
        size = f'{w}x{h}'
        check(g.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'{size}: no sideways scrolling')
        for y in range(0, g.evaluate('document.body.scrollHeight'), h):
            g.evaluate(f'scrollTo(0,{y})')
            g.wait_for_timeout(60)
        g.wait_for_timeout(300)
        shots = g.evaluate("[...document.querySelectorAll('main img')].map(i=>[i.getAttribute('src'),i.alt.length,i.naturalWidth,i.clientWidth])")
        check(len(shots) == 4 and all(alt > 40 and wide >= shown for _, alt, wide, shown in shots), f'{size}: four pictures, each described and sharp', shots)
        check(g.locator('[data-paper]').is_visible(), f'{size}: the button to print')
        check(g.locator('.schCode').is_visible() == (w > 760), f'{size}: the code is there for a phone to scan, but not on a phone')
        check(g.locator('[data-code]').get_attribute('data-code').endswith('/frostline608/demo.html') and g.evaluate("(b=>{const same=document.createElement('div');same.innerHTML=QR.svg(b.dataset.code,'A code that opens the five-minute demo');return b.innerHTML===same.innerHTML&&!!b.querySelector('svg')})(document.querySelector('[data-code]'))"), f'{size}: the code opens the demo')
        check(g.evaluate("matchMedia('print').matches") is False and g.evaluate("(()=>{let n=0;window.print=()=>n++;document.querySelector('[data-paper]').click();return n})()") == 1, f'{size}: the button prints')
        only_here(g, size)
        gone = g.evaluate("[...document.querySelectorAll('main a[href]')].map(a=>a.getAttribute('href')).filter(h=>!/^https?:/.test(h))")
        check(len(gone) > 5 and all((ROOT / u.split('#')[0]).is_file() for u in gone), f'{size}: every page it leads to exists', gone)
        g.context.close()
    b.close()


def paper(p):
    b = launch(p)
    for size in ('letter', 'A4'):
        g = visitor(b)
        g.goto(BASE + 'schools.html')
        g.wait_for_timeout(500)
        if size == 'A4':
            g.add_style_tag(content='@media print{@page{size:A4}}')
        n = len(re.findall(rb'/Type\s*/Page\b', g.pdf(prefer_css_page_size=True)))
        check(n == 1, f'one sheet on {size}', n)
        g.emulate_media(media='print')
        for what, there in (('.schAsk', True), ('.schTried', True), ('[data-code] svg', True), ('.cited', True), ('.shot', False), ('.schGo', False), ('.mn', False), ('[data-paper]', False)):
            check(g.locator(what).first.is_visible() == there, f'{size}: {what} is {"" if there else "not "}on paper')
        g.context.close()
    b.close()


def weight(g):
    """What the page brought down, as it would travel: text files packed, the way GitHub Pages sends them."""
    size = 0
    for u in g.asked:
        f = ROOT / (unquote(urlsplit(u).path).lstrip('/') or 'index.html')
        if u.startswith(BASE) and f.is_file():
            d = f.read_bytes()
            size += len(gzip.compress(d, 6)) if f.suffix in ('.js', '.css', '.html', '.json', '.svg', '.webmanifest') else len(d)
    return size / 1e6


def promises(p):
    b = launch(p)
    lesson, copy = said(r'About ([\d.]+) MB for a lesson', 'how big a lesson is'), said(r'about (\d+) MB\)', 'how big a copy is')
    heavy = {}
    for slug in sorted(f.stem for f in (ROOT / 'course' / 'play').glob('*.js')):
        g = visitor(b)
        g.goto(f'{BASE}course/{slug}.html?rigq=-2')
        g.wait_for_function('window.Rig&&Rig.current&&Rig.current.api', timeout=60_000)
        g.wait_for_load_state('networkidle')
        heavy[slug] = round(weight(g), 2)
        only_here(g, slug)
        check(not g.context.cookies(), f'{slug} sets no cookie')
        g.context.close()
    check(all(abs(v - lesson) <= .15 for v in heavy.values()), f'every lesson is about {lesson} MB', heavy)
    for u in ('exam.html#topic=core.hfc', 'class.html#sample', 'bench.html', 'faults.html?call=101', 'demo.html', 'report.html'):
        g = visitor(b)
        g.goto(BASE + u)
        g.wait_for_timeout(2500)
        only_here(g, u)
        check(not g.context.cookies(), f'{u} sets no cookie')
        g.context.close()
    b.close()
    # A copy, packed file by file like the download on GitHub.
    names = subprocess.run(['git', 'ls-files', '-z'], cwd=ROOT, capture_output=True).stdout.decode('utf8').split('\0')
    if len(names) > 100:
        size = sum(len(zlib.compress(f.read_bytes(), 6)) + 200 for n in names if n and (f := ROOT / n).is_file()) / 1e6
        check(abs(size - copy) <= 2.5, f'a copy is about {copy:.0f} MB', round(size, 1))
    tests = subprocess.run([sys.executable, str(ROOT / 'tests' / 'all.py'), '--list'], capture_output=True, text=True).stdout.split()
    check(len(tests) > said(r'more than (\d+) automatic tests', 'how many tests there are'), 'as many tests as it says', len(tests))
    b = launch(p, '--disable-3d-apis')
    g = visitor(b, flat=True)
    g.goto(BASE + 'course/cycle.html')
    g.wait_for_timeout(2500)
    check(not g.evaluate("!!document.createElement('canvas').getContext('webgl2')"), 'this browser has no 3D')
    check('written lesson below' in g.inner_text('.play-none') and g.locator('main h2').first.is_visible() and g.locator('#flat > details').count() >= 12 and len(g.locator('#flat').text_content().split()) > 3000, 'without 3D a lesson shows its written version, with the deeper page of each step')
    g.context.close()
    g = visitor(b, flat=True)
    g.goto(BASE + 'exam.html#q=core-48')
    g.wait_for_selector('.room.flat #view svg', timeout=20_000)
    check(g.locator('.ans').count() == 4, 'without 3D the exam draws its picture flat')
    b.close()


with sync_playwright() as p:
    for part in PARTS:
        {'page': look, 'paper': paper, 'promises': promises}[part](p)
if bad:
    sys.exit(f'{bad} of {checks} checks failed.')
print(f'{checks} checks passed.')
