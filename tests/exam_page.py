"""Uses the Section 608 practice exam the way a student would. Run: python tests/exam_page.py [http://127.0.0.1:8111/] [practice|mock|small|3d ...] [loop gauges ...]
Needs Playwright for Python and Chrome, with the site served at that address.
The first three use the drawn pictures, so they are quick. 3d answers one question on each of the 16 machines, or only on the ones you name. The default does all four.
"""
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
PARTS = [a for a in sys.argv[2:] if a in ('practice', 'mock', 'small', '3d')] or ['practice', 'mock', 'small', '3d']
MACHINES = [a for a in sys.argv[2:] if a not in PARTS]
ROOT = Path(__file__).resolve().parents[1]
BANK = json.loads((ROOT / 'src' / 'exam' / 'bank.json').read_text(encoding='utf-8'))
Q = {q['q']: q for q in BANK['questions']}
bad = []


def watch(page):
    page.on('pageerror', lambda e: bad.append(str(e)))
    page.on('console', lambda m: bad.append(m.text) if m.type == 'error' else None)
    return page


def check(ok, what):
    assert ok, what
    print('  ok', what, flush=True)


def launch(p):
    try:
        return p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] if sys.platform == 'win32' else ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    except Exception:
        return p.chromium.launch(channel='chrome')


def key_for(g, right=True):
    """The number key of the right answer to the question on the page, or of a wrong one."""
    q = Q[g.inner_text('h2.ask').strip()]
    shown = [t.strip() for t in g.locator('.ans > span').all_inner_texts()]
    i = shown.index(q['a'][q['c']])
    return str(i + 1 if right else (i + 1) % 4 + 1), q


def go(g, where, query='?flat=1'):
    g.goto('about:blank')
    g.goto(BASE + 'exam.html' + query + where)
    g.wait_for_function('window.Frost608||document.querySelector("noscript")')


def sideways(g):
    return g.evaluate('document.scrollingElement.scrollWidth-innerWidth')


def practice(b):
    print('Three ways in')
    g = watch(b.new_context(viewport={'width': 1280, 'height': 800}).new_page())
    go(g, '')
    check(g.locator('.ways .way').count() == 3 and str(len(BANK['questions'])) in g.inner_text('.lede'), f"{len(BANK['questions'])} questions and three ways in")
    check('Nothing to fix' in (g.click('.way[href="#misses"]') or g.wait_for_selector('.acts') and g.inner_text('#page')), 'Fix my misses says so when there is nothing to fix')
    go(g, '#practice')
    check(g.locator('.pickSec').count() == 4 and g.locator('.pickSec .topics a').count() == sum(len(s['topics']) for s in BANK['sections']), 'every section and topic can be picked')
    g.click('.seg a[href="#walk"]')
    g.wait_for_selector('.machines a')
    check(g.locator('.machines a').count() == 16 and sum(int(re.search(r'(\d+) question', t)[1]) for t in g.locator('.machines a').all_inner_texts()) == len(BANK['questions']), '16 machines hold every question')

    print('Practice, by keyboard')
    go(g, '#walk=cylinder')
    n = int(re.search(r'of (\d+)', g.inner_text('.where'))[1])
    check(not g.locator('#reason h3').count() and g.inner_text('.caption') and g.locator('.pips i').count() == n, 'the situation shows first, with no answer in it')
    key, q = key_for(g, False)
    check(q['see']['say'] not in g.inner_text('.stage'), 'the picture does not give the answer away')
    g.keyboard.press(key)
    g.wait_for_selector('#reason h3')
    check(g.evaluate('document.activeElement.closest("#reason")!==null') and 'Not quite' in g.inner_text('#reason h3'), 'a wrong answer moves the reader to the verdict')
    text = g.inner_text('#reason')
    check(q['why'] in text and q['not'][int(g.get_attribute('.ans.wrong', 'data-pick'))] in text and re.search('Sources?:', text) and g.locator('#reason .src a').count() and 'Skill' in text and 'Something wrong?' in text, 'it gives the reason, why your answer was wrong, a source you can open, the skill, and a way to report a mistake')
    check(q['see']['say'] in g.inner_text('.caption'), 'the caption says what the picture shows')
    check(g.evaluate('scrollY===0&&document.scrollingElement.scrollHeight<=innerHeight'), 'only the words scroll, the page itself stays put')
    g.wait_for_function('document.querySelector("#say").textContent.length>20')
    check('The answer is' in g.inner_text('#say'), 'a screen reader hears it')
    g.keyboard.press('Enter')
    for i in range(n - 1):
        g.keyboard.press(key_for(g)[0])
        g.wait_for_selector('#reason h3.good')
        g.keyboard.press('Enter')
    check(f'{n - 1} of {n} right' in g.inner_text('#page'), f'all {n} questions on the cylinder, back to back')
    t = g.evaluate("Record.tries({kind:'exam',ref:'walk.cylinder'})")
    check(len(t) == 1 and t[0]['end'] and (t[0]['right'], t[0]['done'], t[0]['of']) == (n - 1, n, n) and t[0]['items'][0]['ok'] is False, 'My record has the same score')

    print('Fix my misses')
    for turn, left in ((1, 'One more round'), (2, 'All fixed')):
        go(g, '#misses')
        check(g.inner_text('h2.ask').strip() == q['q'], f'the miss comes back, time {turn}')
        g.keyboard.press(key_for(g)[0])
        g.keyboard.press('Enter')
        check(left in g.inner_text('#page h1'), left)
    go(g, '')
    check(not g.locator('.way[href="#misses"] em').count(), 'right twice, and it is off the list')
    g.locator('.progress summary').first.click()
    check('right' in g.inner_text('.progress details[open]'), 'progress shows by topic')

    print('The AIM Act')
    go(g, '#q=core-30')
    check('not on the 608 test' in g.inner_text('.job'), 'a question about the AIM Act says it is not on the test')
    g.keyboard.press(key_for(g)[0])
    g.wait_for_selector('#reason h3')
    check('AIM Act' in g.inner_text('#reason .why') and 'list of 608 test topics' in g.inner_text('#reason .why'), 'and the reason says so too')
    go(g, '#q=core-28')
    check(not g.locator('.job').count(), 'the others have no such tag')

    print('Sliding a value')
    go(g, '#q=type2-44')
    check(g.locator('.dial').is_hidden(), 'no slider before the answer')
    g.keyboard.press(key_for(g)[0])
    g.wait_for_selector('.dial:not([hidden])')
    check('201 psig' in g.inner_html('#view'), 'R-410A at 70 degrees reads 201 psig')
    g.focus('.dial input')
    for _ in range(4):
        g.keyboard.press('ArrowLeft')
    check(g.inner_text('.dial output') == '66°F' and '201 psig' not in g.inner_html('#view'), 'the pressure follows the temperature you slide')


def mock(b):
    print('A whole mock exam, by keyboard')
    g = watch(b.new_context(viewport={'width': 1280, 'height': 800}).new_page())
    go(g, '#mock')
    check(g.locator('.secs input').first.is_disabled() and g.locator('.secs input').first.is_checked() and g.locator('[data-do=begin]').is_disabled(), 'Core is always in it, and it needs at least one type')
    g.get_by_label('Type II', exact=False).first.check()
    check('50 questions' in g.inner_text('.total') and '18 of 25' in g.inner_text('.total'), 'two sections make 50 questions, 18 of 25 to pass')
    g.click('[data-do=all]')
    g.wait_for_selector('.sheet h2.ask')
    check(g.locator('.map li').count() == 100 and g.locator('.map ol').count() == 4, 'all four sections make 100')
    dealt = [next(q for q in BANK['questions'] if q['id'] == i) for i in g.evaluate('Frost608.store.run.ids')]
    check(not any(q.get('job') for q in dealt) and {q['topic'] for q in dealt} == {q['topic'] for q in BANK['questions'] if not q.get('job')}, 'every topic comes up, and nothing about the AIM Act')
    check(not g.locator('.stage').is_visible() and not g.locator('#reason').count(), 'no pictures and no answers during the exam')
    g.wait_for_timeout(1100)
    check(g.inner_text('.clock b') != '0:00', 'the clock runs')
    g.click('[data-do=clock]')
    check(not g.locator('.clock b').count() and g.evaluate('document.activeElement.dataset.do') == 'clock', 'and can be hidden')
    # Core 18 right, Type I all but one, Type II 17, Type III 18. The real pass mark is 18.
    aim, count, misses = {'core': 18, 'type1': 24, 'type2': 17, 'type3': 18}, {}, 0
    for i in range(100):
        key, q = key_for(g)
        s = q['section']
        count[s] = count.get(s, 0) + 1
        ok = count[s] <= aim[s]
        misses += not ok
        g.keyboard.press(key if ok else key_for(g, False)[0])
        if i == 40:   # Leave in the middle and come back.
            before = g.inner_text('.map b')
            go(g, '')
            check('41 of 100' in g.inner_text('.way.go'), 'the front page offers to go on')
            g.click('.way.go')
            g.wait_for_selector('.sheet h2.ask')
            check(g.inner_text('.map b') == before and g.inner_text('h2.ask').strip() == q['q'], 'it opens on the same question with every answer kept')
        if i < 99:
            g.keyboard.press('Enter')
    check(count == {k: 25 for k in aim}, '25 questions in each section')
    g.keyboard.press('Enter')
    check(g.evaluate('document.querySelector("dialog[open]")!==null') and 'Every question has an answer' in g.inner_text('dialog'), 'it asks before it finishes')
    g.keyboard.press('Enter')
    g.wait_for_selector('.cards')
    cards = g.locator('.cards li').all_inner_texts()
    check([re.search(r'(\d+)\s+of 25', c)[1] for c in cards] == ['18', '24', '17', '18'], 'the result counts each section')
    check([bool(re.search('Pass', c)) for c in cards] == [True, True, False, True] and '1 more to pass' in cards[2], '18 of 25 passes and 17 does not')
    check('You passed' in g.inner_text('#page h1') and 'Type I and Type III' in g.inner_text('.lede'), 'it says what this would earn')
    check(f'What I missed ({misses})' in g.inner_text('.seg'), f'{misses} misses to walk through')
    t = g.evaluate("Record.tries({kind:'mock'})")
    check(len(t) == 1 and t[0]['ref'] == 'core+type1+type2+type3' and t[0]['end'] and (t[0]['right'], t[0]['done']) == (100 - misses, 100), 'My record has one mock exam, with every answer, though the page was left halfway')

    print('The review')
    names = g.locator('.machines b').all_inner_texts()
    check(len(names) == len(set(names)), 'misses are grouped by machine')
    g.locator('.machines button').first.click()
    g.wait_for_selector('#reason h3')
    check(g.locator('.ans.right').count() == 1 and g.locator('.ans.wrong').count() == 1 and g.inner_text('.caption'), 'each shows your answer, the right one and the picture')
    seen = 0
    while g.locator('#reason').count():
        seen += 1
        g.keyboard.press('Enter')
        g.wait_for_timeout(20)
    check(seen == misses and g.locator('.cards').count(), f'Enter walks through all {misses} and back to the result')
    check(g.evaluate('JSON.parse(localStorage["frostline-exam"]).mocks.length') == 1, 'the result is kept in this browser')


def small(b):
    print('Small screens, reduced motion, no script')
    m = watch(b.new_context(viewport={'width': 320, 'height': 640}, has_touch=True, is_mobile=True, reduced_motion='reduce').new_page())
    for where in ('', '#practice', '#walk', '#mock', '#walk=paper', '#q=core-28', '#q=core-30', '#misses'):
        go(m, where)
        check(sideways(m) <= 0, f'no sideways scroll at 320 px: {where or "front page"}')
    go(m, '#q=core-28')
    m.locator('.ans').first.tap()
    m.wait_for_selector('#reason h3')
    check(sideways(m) <= 0 and m.locator('.look-for').is_visible(), 'after an answer too, with the caption under the reason')
    box = m.locator('.ans').first.bounding_box()
    check(box['height'] >= 44, 'answers are big enough to tap')
    go(m, '#mock')
    m.locator('[data-do=all]').tap()
    m.wait_for_selector('.sheet h2.ask')
    check(sideways(m) <= 0, 'the mock exam fits too')
    for w, h in ((667, 375), (844, 390), (683, 384)):
        m = watch(b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce').new_page())
        go(m, '#section=core')
        m.wait_for_selector('h2.ask')
        one, desk, stage = m.locator('.ans').first.bounding_box(), m.locator('.desk').bounding_box(), m.locator('.room .stage').bounding_box()
        check(sideways(m) <= 0 and one['y'] + one['height'] < h - 50 and desk['x'] >= stage['x'] + stage['width'] - 1, f'a phone on its side, {w}x{h}: the question and its first answer are on the first screen, beside the picture')
        m.keyboard.press(key_for(m, False)[0])
        m.wait_for_selector('#reason h3')
        m.wait_for_timeout(300)
        top = m.locator('#reason h3').bounding_box()['y']
        check(0 <= top < h / 3 and m.locator('.foot .button.next').bounding_box()['y'] < h - 40, 'and after an answer the reason stands at the top, with the button on')
    n = b.new_context(java_script_enabled=False).new_page()
    n.goto(BASE + 'exam.html')
    check('needs JavaScript' in n.inner_text('#page') and n.locator('#page a').count() >= 3, 'without JavaScript it says so and points to pages that work')


def solid(b):
    print('One question on each machine, in 3D')
    g = watch(b.new_context(viewport={'width': 1000, 'height': 640}).new_page())
    go(g, '', '?rigq=-1')
    if g.evaluate('!Frost608.stage'):
        return print('  -- no WebGL here, so the 3D part was skipped')
    first = {}
    for q in BANK['questions']:
        if not MACHINES or q['see']['scene'] in MACHINES:
            first.setdefault(q['see']['scene'], q['id'])
    for scene, i in first.items():
        go(g, '#q=' + i, '?rigq=-1')
        g.wait_for_function(f'Frost608.stage?.scene==="{scene}"&&!document.querySelector(".curtain.on")', timeout=30000)
        key, q = key_for(g)
        g.keyboard.press(key)
        g.wait_for_selector('#reason h3.good')
        # Wait for the answer to play to its end. A computer without a graphics chip takes its time.
        g.wait_for_function(f'Frost608.stage.done==="{i}"', timeout=90000)
        lit = g.evaluate('Frost608.stage.lit()')
        inside = [b for b in lit['list'] if b['x'] > -4 and b['y'] > -4 and b['x'] + b['w'] < lit['W'] + 4 and b['y'] + b['h'] < lit['H'] + 4]
        # A label can be small, and so can a part with a bright edge. What is lit up in any other way has to be big enough to read.
        seen = [b for b in inside if b.get('label') or b['w'] > lit['W'] * (.05 if b.get('part') else .16) and b['h'] > 24]
        check(g.inner_text('.caption') == q['see']['say'] and seen, f"{scene}: the answer plays out, and what it points at is in the picture ({', '.join(b.get('label') or b.get('part') or 'lit up' for b in seen[:3])})")


with sync_playwright() as p:
    b = launch(p)
    for part in PARTS:
        {'practice': practice, 'mock': mock, 'small': small, '3d': solid}[part](b)
    b.close()
assert not bad, bad
print('Practice exam passed.')
