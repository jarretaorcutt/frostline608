"""Plays "Find the fault" the way a student would: all eight faults, from the owner's complaint to the repair.

Serve the site folder, then run:  python tests/faults_page.py http://127.0.0.1:8111/
Needs Playwright for Python and Chrome. It draws nothing, so it takes about half a minute. The logic behind the page has its own test: node tests/faults.js

For every fault it takes the checks that prove it, names a wrong fault and picks a wrong repair once, then gets both right. It checks that each wrong answer explains itself and
costs time, that the readings go back to normal after the repair, and that the page says what settled it.
"""
import sys
import time
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
MOST_TRIANGLES, MOST_MESHES = 450_000, 300


def launch(p):
    try:
        return p.chromium.launch(channel='chrome')
    except Exception:
        return p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])


def ready(page):
    page.wait_for_function('!Rig.current.busy', timeout=20_000)


def solve(page, key, clean):
    """One call from start to finish. A clean run makes no mistakes."""
    clock = lambda: page.evaluate('Rig.current.clock')
    note = page.locator('.play-body .note')
    settle = page.locator('.kit button[data-k=settle]')
    assert settle.is_disabled(), (key, 'the shut-off test is open before the gauges are on')
    assert page.locator('.play-foot .onward').is_disabled(), (key, 'can be named before anything is checked')
    for k in page.evaluate('Rig.faults.best(Rig.current.call)'):
        before, rows = clock(), page.locator('.proof dt').count()
        page.locator(f'.kit button[data-k={k}]').click()
        ready(page)
        assert clock() > before and page.locator('.proof dt').count() > rows, (key, k, 'the check shows nothing')
        assert not page.locator(f'.kit button[data-k={k}]').count(), (key, k, 'can be done twice')
    stats = page.evaluate('Rig.current.rig.stats()')
    assert stats['triangles'] <= MOST_TRIANGLES and stats['meshes'] <= MOST_MESHES, (key, stats)
    page.locator('.play-foot .onward').click()
    if not clean:
        for wrong in ('.names8 button:not([data-k=' + key + '])', '.answers button:not([data-ok])'):
            before = clock()
            page.locator(wrong).first.click()
            assert len(note.inner_text()) > 30 and clock() > before, (key, wrong, 'a wrong answer has to say why and cost a little')
            if wrong.startswith('.names8'):
                page.locator(f'.names8 button[data-k={key}]').click()
    else:
        page.locator(f'.names8 button[data-k={key}]').click()
    assert page.evaluate('Rig.current.phase') == 'fix', key
    page.locator('.answers button[data-ok]').click()
    page.wait_for_function('Rig.current.phase==="done"&&!Rig.current.busy', timeout=30_000)
    off = page.evaluate('(()=>{const n=Rig.current.sys.now,w=Rig.current.call.well;return Math.max(Math.abs(n.suction-w.suction),Math.abs(n.head-w.head),Math.abs(n.superheat-w.superheat),Math.abs(n.subcool-w.subcool))})()')
    assert off < 1.5, (key, 'the repair did not bring the readings back', off)
    text = page.locator('.play').inner_text()
    assert 'What settled it' in text and 'Section 608' in text and 'NaN' not in text and 'undefined' not in text, (key, text[:400])
    stars = page.evaluate('Rig.current.call.stars')
    assert stars == (3 if clean else 1), (key, 'stars', stars)


def main():
    began = time.time()
    with sync_playwright() as p:
        browser = launch(p)
        page = browser.new_context(viewport={'width': 1366, 'height': 720}, reduced_motion='reduce').new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.goto(f'{BASE}faults.html?call=417&rigq=-2&rush')
        page.wait_for_function('window.Rig&&Rig.current&&Rig.current.call', timeout=60_000)
        assert page.evaluate('Rig.current.call.call') == 417, 'a call number in the address should open that call'
        first = page.evaluate('JSON.stringify([Rig.current.call.key,Rig.current.call.day])')
        page.evaluate('Rig.current.start(417)')
        assert page.evaluate('JSON.stringify([Rig.current.call.key,Rig.current.call.day])') == first, 'the same number should give the same call'
        calls = page.evaluate('''()=>{const o={};for(let n=100;n<999&&Object.keys(o).length<8;n++){Rig.current.start(n);const k=Rig.current.call.key;if(!o[k])o[k]=n}return o}''')
        assert len(calls) == 8, calls
        for key, n in calls.items():
            page.evaluate(f'Rig.current.start({n})')
            solve(page, key, clean=False)
            assert not errors, (key, errors)
        assert 'You have found all eight' in page.locator('.play-body').inner_text()
        page.locator('.play-foot .onward').click()
        key = page.evaluate('Rig.current.call.key')
        solve(page, key, clean=True)
        saved = page.evaluate('JSON.parse(localStorage.getItem("frostline-faults-1"))')
        assert saved['calls'] == 9 and saved['found'][key] == 3, saved
        kept = page.evaluate("Record.tries({kind:'fault'}).filter(t=>t.end&&!t.left).map(t=>[t.ref,t.right,t.done])")
        assert sorted(k[0] for k in kept) == sorted([*calls, key]) and [k[1:] for k in kept][-1] == [3, 3] and all(k[1] < k[2] == 3 for k in kept[:-1]), ('My record keeps every call, with what was wrong the first time', kept)
        # On a phone nothing runs off the side.
        for width in (390, 320):
            page.set_viewport_size({'width': width, 'height': 740})
            page.evaluate('Rig.current.start(102)')
            page.wait_for_timeout(300)
            wide = page.evaluate('document.documentElement.scrollWidth')
            assert wide <= width, (width, 'something runs off the side', wide)
        assert not errors, errors
        browser.close()
    print(f'Find the fault: all eight played through, nine calls, {time.time() - began:.0f} s')


main()
