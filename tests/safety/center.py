"""The Safety Training Center: the front page, every course and trade, the next button, and the practice test.

Serve the site folder, then run:  python tests/safety/center.py http://127.0.0.1:8151/
Takes about a minute with one browser. The 3D is left out, except for one link from the test into a step. tests/play.py plays the lessons themselves.
"""
import json
import re
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8151/'
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))
import make_safety as made   # noqa: E402  the builder knows what is written

COURSE = json.loads((ROOT / 'safety/course.json').read_text('utf-8'))
READY = made.ready
LISTS = {p['id']: [(x['slug'], x['topic']) for x in made.both(p)] for p in COURSE['paths']} | {t['id']: [(x['slug'], x['topic']) for x in made.of_trade(t)] for t in COURSE['trades']}
NAMES = {p['id']: p['name'] for p in COURSE['paths']} | {t['id']: 'My trade: ' + t['name'] for t in COURSE['trades']}
WIDE, WIDTHS = {'width': 1366, 'height': 768}, (320, 390, 768, 1366)
n, bad = 0, []


def check(ok, what, got=''):
    global n
    n += 1
    if not ok:
        bad.append(f'{what} {got}')
        print('FAIL', what, got)


def new(browser, **how):
    """A window of its own, with an empty memory. Every error and every request to another place counts."""
    context = browser.new_context(**{'viewport': WIDE, 'reduced_motion': 'reduce', **how})
    context.set_default_timeout(60_000)
    page = context.new_page()
    page.on('pageerror', lambda e: check(False, 'an error on the page', f'{page.url} {e}'))
    page.on('console', lambda m: check(False, 'an error in the console', f'{page.url} {m.text}') if m.type == 'error' else None)
    page.on('request', lambda r: check(r.url.startswith((BASE, 'file:', 'data:', 'blob:', 'about:')), 'a request to another place', r.url))
    return page


def no_3d(page):
    page.route(re.compile(r'/(rig|vendor/three|extra|course/play)[/.].*\.js'), lambda r: r.fulfill(body='', content_type='text/javascript'))


def fits(page, what):
    for w in WIDTHS:
        page.set_viewport_size({'width': w, 'height': 800})
        check(page.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0, f'{what} runs off the side at {w}')
    page.set_viewport_size(WIDE)


def front(browser):
    page = new(browser)
    page.add_init_script('window.moved=0;new PerformanceObserver(l=>l.getEntries().forEach(e=>{if(!e.hadRecentInput)moved+=e.value})).observe({type:"layout-shift",buffered:true})')
    page.goto(BASE + 'safety.html', wait_until='networkidle')
    size = page.evaluate("[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].filter(r=>/\\/safety[^?]*\\.(html|js|css)/.test(r.name)).map(r=>r.decodedBodySize).reduce((a,b)=>a+b)")
    check(40_000 < size < 150_000, 'the front page weighs too much', size)
    print(f'The front page: {size / 1000:.0f} KB of its own')
    check(page.evaluate('moved') < .02, 'something jumps while the page loads', page.evaluate('moved'))
    check(page.evaluate("[...document.images].filter(i=>i.src.includes('safety/')&&i.loading!=='lazy').length") == 1, 'only the big picture may load at once')
    check(page.evaluate("document.querySelector('.asks').getBoundingClientRect().bottom<innerHeight"), 'the three choices are not on the first screen')
    fits(page, 'the front page')
    order = page.evaluate("[...document.querySelectorAll('.path')].map(p=>[p.id,[...p.querySelectorAll('li')].map(l=>[l.querySelector('a')?.getAttribute('href')||'',(l.querySelector('a')||l.querySelector('span')).firstChild.data.trim()])])")
    check([p for p, _ in order] == [p['id'] for p in COURSE['paths']], 'the four courses', order)
    for pid, rows in order:
        check(rows == [[f'course/{s}.html?for={pid}' if s in READY else '', t] for s, t in LISTS[pid]], f'the list of {pid}', rows)
    for t in COURSE['trades']:
        page.goto(BASE + 'safety.html#' + t['id'])
        page.wait_for_function('id=>document.getElementById(id).open', arg=t['id'])
        got = page.evaluate("id=>[...document.querySelectorAll('#'+id+' li')].map(l=>[l.querySelector('a')?.getAttribute('href')||'',l.querySelector('b').textContent.replace(/^\\d+\\. /,'')])", t['id'])
        check(got == [[f'course/{s}.html?for={t["id"]}' if s in READY else '', x] for s, x in LISTS[t['id']]], f'the list of {t["id"]}', got)
        check(page.locator('.trade[open]').count() == 1, 'more than one trade is open')
    fits(page, 'the front page with a list open')
    small = page.evaluate("[...document.querySelectorAll('.asks a,.button,summary,#find,.mn a')].filter(e=>e.offsetParent&&e.getBoundingClientRect().height<43.5).map(e=>e.textContent.slice(0,30))")
    check(not small, 'too small to tap', small)
    # The search, with the keyboard
    shown = lambda: page.evaluate("[...document.querySelectorAll('#topics [data-words]')].filter(e=>!e.hidden).map(e=>e.querySelector('h3,b').textContent)")
    topics = {x['slug']: x['topic'] for x in COURSE['lessons']}
    check(len(shown()) == len(topics), 'the search starts with every topic')
    page.locator('#find').focus()
    for ask, want in (('ladder', ['ladders-and-roofs', 'con-stairs']), ('TRENCHES', ['con-caught', 'con-dig']), ('hvac noise', ['suit-up']), ('welding', ['hot-work'])):
        page.keyboard.press('Control+a')
        page.keyboard.type(ask)
        got = shown()
        check(all(topics[s] in got for s in want) and len(got) < len(topics) / 1.5, f'the search for {ask}', got)
        check(page.locator('#found').inner_text() == f'{len(got)} topic{"s" if len(got) != 1 else ""}', 'the search says how many')
    page.keyboard.press('Control+a')
    page.keyboard.type('zzz')
    check(page.locator('#none').is_visible() and not shown(), 'the search says when there is nothing')
    page.keyboard.press('Escape')
    check(len(shown()) == len(topics), 'Escape clears the search')
    # What the student did shows on the page
    page.evaluate("()=>{localStorage['frostline-course-1']='{\"your-rights\":90}';localStorage['frostline-play-1']='{\"con-falls\":{\"step\":4}}';localStorage['frostline-safety-test-1']='{\"last\":{\"con10\":{\"ok\":15,\"of\":20}}}'}")
    page.goto(BASE + 'safety.html')
    check(page.locator('.tile .seen.done').inner_text() == 'Done' and page.locator('.tile .seen.part').inner_text() == 'Step 5 of 12', 'the marks on the pictures')
    check(page.locator('#con10 [data-go]').get_attribute('href') == 'course/con-falls.html?for=con10' and page.locator('#con10 [data-go]').inner_text() == 'Keep going', 'the course goes on where they stopped')
    check('1 of them done' in page.locator('#con10 .far').inner_text() and '15 of 20' in page.locator('#con10 .lastTest').inner_text(), 'the course says how far they are')
    check(page.locator('.resume h2').inner_text() == topics['con-falls'], 'the big card offers the lesson they began')
    page.context.close()


def words():
    """What every page has to say, and what none may say."""
    for f in ['safety.html', 'safety-test.html', *(f'course/{s}.html' for s in READY)]:
        t = (ROOT / f).read_text('utf-8')
        body = re.sub(r'<(script|style)\b.*?</\1>|<[^>]+>', ' ', t[t.index('<body'):], flags=re.S)
        body = re.sub(r'\s+', ' ', body)
        own = re.sub(r'<(script|style)\b.*?</\1>|<[^>]+>', ' ', t[t.index('<main'):t.index('</main>')], flags=re.S)
        for must in ('Created by Jarret Orcutt', 'all rights reserved', 'It does not give the OSHA 10 or OSHA 30 card', 'not made or approved by OSHA'):
            check(must in body, f'{f} has to say', must)
        check('Private sample' not in body and 'noindex' not in t, f'{f} still says it is private')
        if not f.startswith('course/'):
            check(not re.search(r'—|–|\'|OSHA training center|\bcertified\b|\bofficial\b|the OSHA test', own, re.I), f'{f} has a word or a mark that may not be there')
    for q in (q for l in json.loads(re.search(r'window.TEST=(.+);', (ROOT / 'safety/test.data.js').read_text('utf-8'), re.S)[1]).values() for q in l['q']):
        check(not re.search(r'\blike this one\b|\bthis (whole )?lesson\b|\bsame roof\b', q['q'], re.I) or q['id'].startswith('live-parts/who-may-open-it'), 'a question needs its picture. List its step under not_in_test in safety/course.json', q['id'])


def lessons(browser):
    """Every lesson in every course and trade: the name, the place, the list and the way on."""
    page = new(browser)
    no_3d(page)
    for pid, rows in LISTS.items():
        for i, (slug, topic) in enumerate(rows):
            if slug not in READY:
                continue
            page.goto(f'{BASE}course/{slug}.html?for={pid}', wait_until='domcontentloaded')
            got = page.evaluate("({bar:document.querySelector('.paper .where a').textContent,where:[...document.querySelector('.paper .where').childNodes].slice(0,2).map(n=>n.textContent).join(''),rail:[...document.querySelectorAll('.rail li')].map(l=>[l.querySelector('a')?.getAttribute('href')||'',(l.querySelector('a')||l).firstChild.data.trim()]),here:document.querySelectorAll('.rail [aria-current]').length,go:[...document.querySelectorAll('.do a')].map(a=>[a.textContent,a.getAttribute('href')]),notes:[...document.querySelectorAll('[data-for]')].filter(e=>!e.hidden).length})")
            check(got['bar'] == NAMES[pid] and got['where'] == f'Lesson {i + 1} of {len(rows)}{topic}' and got['here'] == 1, f'{slug} in {pid}: the name and the place', got)
            check(got['rail'] == [[f'../course/{s}.html?for={pid}' if s in READY else '', t] for s, t in rows], f'{slug} in {pid}: the list', got['rail'])
            after = next(((s, t) for s, t in rows[i + 1:] if s in READY), None)
            check(got['go'][0] == ([f'Next topic: {after[1]}', f'../course/{after[0]}.html?for={pid}'] if after else ['Back to all topics', f'../safety.html#{pid}']), f'{slug} in {pid}: the next button', got['go'])
            check(len(got['go']) == (2 if pid in ('con10', 'gi10', 'con30', 'gi30') else 1), f'{slug} in {pid}: the practice test', got['go'])
            check(got['notes'] == sum(bool(x.get('note')) for p in COURSE['paths'] if p['id'] == pid for x in made.both(p) if x['slug'] == slug), f'{slug} in {pid}: the note')
    page.goto(f'{BASE}course/your-rights.html?for=nonsense', wait_until='domcontentloaded')
    check(page.locator('.paper .where a').inner_text() == NAMES['con10'], 'a course that is not there falls back to the first one')
    page.goto(f'{BASE}course/whats-in-the-bottle.html?for=con30')
    fits(page, 'a lesson')
    page.context.close()
    # Without scripts the page shows the first course that has the lesson
    page = new(browser, java_script_enabled=False)
    for slug in READY:
        pid = next(p['id'] for p in COURSE['paths'] if any(s == slug for s, _ in LISTS[p['id']]))
        t = (ROOT / f'course/{slug}.html').read_text('utf-8')
        check(f'<a href="../safety.html#{pid}">{NAMES[pid]}</a></p>' in t and re.findall(r'<a href="\.\./course/([a-z-]+)\.html\?for=' + pid + '" data-m', t) == [s for s, _ in LISTS[pid] if s in READY], f'{slug} without scripts')
    page.goto(BASE + 'safety.html')
    page.locator('#welding summary').click()
    check(page.locator('#welding li').first.is_visible(), 'a trade opens without scripts')
    page.context.close()


def quiz(browser, where, pid, long, wrong=()):
    """One test from start to finish, with nothing but the keyboard."""
    page = new(browser)
    page.goto(where + f'safety-test.html?for={pid}' + ('' if long else '&n=10'))
    want = next(p['test'] for p in COURSE['paths'] if p['id'] == pid) if long else 10
    button = page.locator('form .button')
    for _ in range(20):
        page.keyboard.press('Tab')
        if button.evaluate('e=>e===document.activeElement'):
            break
    page.keyboard.press('Enter')
    page.wait_for_selector('.ask')
    test = page.evaluate("JSON.parse(localStorage['frostline-safety-test-1']).now")
    ids, have = [i for i, _ in test['list']], {s for s, _ in LISTS[pid] if s in READY}
    check(len(ids) == want == len(set(ids)), f'{pid}: how many questions', len(ids))
    asked = {i.split('/')[0] for i in ids}
    check(asked <= have and len(asked) == min(want, len(have)), f'{pid}: every topic is in it', have - asked)
    check(len({o.index(min(o)) for _, o in test['list']}) > 1, f'{pid}: the answers are shuffled')
    for i, (qid, order) in enumerate(test['list']):
        q = page.evaluate("id=>TEST[id.split('/')[0]].q.find(q=>q.id===id)", qid)
        check(page.locator('.ask h1').inner_text() == q['q'] and page.locator('.answers button span').all_inner_texts() == [q['a'][k] for k in order], f'{pid}: question {i + 1}')
        k = next(k for k in order if (k == q['c']) != (i in wrong))
        if i % 2:
            page.keyboard.press(str(order.index(k) + 1))
        else:   # with Tab and Enter, from the question down
            for _ in range(order.index(k) + 1):
                page.keyboard.press('Tab')
            page.keyboard.press('Enter')
        told = page.locator('.told').inner_text()
        check(told.startswith('Not quite.' if i in wrong else 'Right.') and q['why'] in told and (i not in wrong or q['a'][q['c']].rstrip('.') in told), f'{pid}: the reason after question {i + 1}', told)
        slug, step = qid.split('/')[:2]
        link = page.locator('.told a').get_attribute('href')
        check(link == f'{"course/" if page.evaluate("document.body.dataset.course") else ""}{slug}.html?for={pid}#{"main" if step == "check" else step}', f'{pid}: the way to the step', link)
        if i == 3 and long:   # Closed by accident: it goes on where it was
            page.reload()
            check(page.locator('.goOn button').inner_text() == f'Go on with question 5 of {want}', 'the test remembers its place')
            page.locator('.goOn button').focus()
            page.keyboard.press('Enter')
            continue
        page.keyboard.press('Enter')
    page.wait_for_selector('.end')
    check(page.locator('.score b').inner_text() == f'{want - len(wrong)} of {want}', f'{pid}: the score', page.locator('.score').inner_text())
    rows = page.evaluate("[...document.querySelectorAll('.by tbody tr')].map(r=>[r.cells[0].textContent,...r.cells[2].textContent.split(' of ').map(Number)])")
    check([r[0] for r in rows] == [t for s, t in LISTS[pid] if s in asked] and sum(r[1] for r in rows) == want - len(wrong) and sum(r[2] for r in rows) == want, f'{pid}: the score by topic', rows)
    check(page.locator('.missed li').count() == len(wrong) and page.locator('.over a').count() == sum(r[1] < r[2] for r in rows), f'{pid}: what to go over')
    fits(page, 'the score')
    page.emulate_media(media='print')
    check(page.locator('.paperOnly').is_visible() and not page.locator('.end .acts').is_visible() and page.evaluate("getComputedStyle(document.body).backgroundColor") == 'rgb(255, 255, 255)', 'the printed page')
    page.context.close()


def step(browser):
    """One link from the test into the real lesson, with the 3D on."""
    page = new(browser)
    title = made.named('con-falls')[1][3]
    page.goto(f'{BASE}course/con-falls.html?for=con30&rigq=-2&rush#{made.slugged(title)}')
    page.wait_for_function('window.Rig&&Rig.current&&Rig.current.api', timeout=90_000)
    check(page.evaluate('Rig.current.step') == 3 and '?for=con30' in page.url, 'the link opens the step and keeps the course', page.url)
    page.context.close()


def disk(browser):
    """From a folder on the disk, without a server."""
    quiz(browser, ROOT.as_uri() + '/', 'gi10', False, (1, 2))


if __name__ == '__main__':
    began = time.time()
    with sync_playwright() as p:
        try:
            b = p.chromium.launch(channel='chrome', timeout=120_000)
        except Exception:
            b = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], timeout=120_000)
        for name, run in (('words', words), ('front page', lambda: front(b)), ('lessons in every course', lambda: lessons(b)), ('practice tests', lambda: [quiz(b, BASE, 'con10', True, (0, 5, 19)), quiz(b, BASE, 'gi10', True), quiz(b, BASE, 'con30', True, (2, 3, 4)), quiz(b, BASE, 'gi30', True, tuple(range(40))), quiz(b, BASE, 'con30', False)]), ('a step', lambda: step(b)), ('from the disk', lambda: disk(b))):
            was = time.time()
            run()
            print(f'{name}: {time.time() - was:.0f} s')
        b.close()
    print(f'The center: {n - len(bad)} of {n} checks pass, {time.time() - began:.0f} s')
    sys.exit(1 if bad else 0)
