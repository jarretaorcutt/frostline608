"""Browser test of the home, course, library and instructor pages.

Serve the site folder, then run:  python tests/site.py http://127.0.0.1:8111/
Needs Playwright for Python and Chrome.
"""
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
ROOT = Path(__file__).resolve().parents[1]
MODULES = sorted(p.stem for p in (ROOT / 'course').glob('*.html'))
PAGES = ['index.html', 'course.html', 'library.html', 'instructor.html', 'lessons.html'] + [f'course/{m}.html' for m in MODULES]

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome')
    context = browser.new_context(viewport={'width': 1440, 'height': 900})
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('requestfailed', lambda r: 'ABORTED' in (r.failure or '') or errors.append('failed ' + r.url))   # A redirect drops the rest of the old page.
    outside = []
    page.on('request', lambda r: outside.append(r.url) if not r.url.startswith((BASE, 'data:')) else None)

    # Every page loads, fits, has one h1 and no empty calculators.
    for width in (1440, 768, 360):
        page.set_viewport_size({'width': width, 'height': 800})
        for name in PAGES:
            page.goto(BASE + name)
            assert page.evaluate('document.documentElement.scrollWidth - innerWidth') <= 0, (name, width)
            assert page.locator('h1').count() == (1 if name != 'instructor.html' else 3), name
            for calc in page.locator('[data-calc]').all():
                assert calc.locator('h3').count() == 1 and calc.locator('button,input,select').count() > 0, name
            assert not page.evaluate("[...document.images].filter(i=>i.loading!=='lazy'&&!i.naturalWidth).length"), name

    # The simulator's start screen and the lab design page keep every link and button on the screen.
    for name, part in (('simulator.html', '#startScreen'), ('design.html', 'body'), ('system.html', 'body')):
        for width in (1440, 1024, 768, 390, 360, 320):
            page.set_viewport_size({'width': width, 'height': 800})
            page.goto(BASE + name)
            if part == '#startScreen':
                page.get_by_role('button', name='Start service call').wait_for()
            over = page.evaluate('''part=>[...document.querySelectorAll(part+' a,'+part+' button,'+part+' h1')]
                .filter(e=>{const r=e.getBoundingClientRect();
                  for(let q=e.parentElement;q&&!q.matches(part);q=q.parentElement)if(/auto|scroll/.test(getComputedStyle(q).overflowX))return false;
                  return r.width&&getComputedStyle(e).visibility!=='hidden'&&r.right>innerWidth+1})
                .map(e=>e.textContent.trim().slice(0,40))''', part)
            assert not over, (name, width, over)
    page.set_viewport_size({'width': 1440, 'height': 900})

    # The old one-page addresses still work.
    page.goto(BASE + 'index.html#exam')
    page.wait_for_url('**/simulator.html*')

    # Finish one module: wrong answer first on question one, then right.
    page.goto(BASE + 'course/heat.html')
    sets = page.locator('.quiz fieldset')
    for i in range(sets.count()):
        box = sets.nth(i)
        right = int(box.get_attribute('data-c'))
        if i == 0:
            box.locator('button').nth((right + 1) % 3).click()
            assert 'Not quite' in box.locator('.why').inner_text()
        box.locator('button').nth(right).click()
        assert box.locator('.why').inner_text().startswith('Yes.')
    assert 'You got 2 of 3 on the first try' in page.locator('.tally').inner_text()
    assert page.locator('.rail a.done').count() == 1 and f"1 of {page.locator('.rail a').count()}" in page.locator('.rail .count').inner_text()
    page.goto(BASE + 'course.html')
    assert page.locator('.stations a.done').count() == 1
    assert page.locator('[data-continue]').get_attribute('href') == 'course/cycle.html'
    page.goto(BASE + 'index.html')
    assert page.locator('.run a.done').count() == 1

    # All quizzes can be answered by keyboard.
    page.goto(BASE + 'course/superheat.html')
    box = page.locator('.quiz fieldset').first
    box.locator('button').nth(int(box.get_attribute('data-c'))).focus()
    page.keyboard.press('Enter')
    assert box.locator('button.right').count() == 1

    # A slider changes the answer.
    page.goto(BASE + 'course/superheat.html')
    slider = page.get_by_label(re.compile('Suction line'))
    slider.focus()
    for _ in range(3):
        page.keyboard.press('ArrowRight')
    assert '55 − 40 = 15' in page.locator('.calc dl').inner_text()

    # Cycle: go around the loop.
    page.goto(BASE + 'course/cycle.html')
    stops = []
    for _ in range(8):
        stops.append(page.locator('.calc dd').first.inner_text())
        page.get_by_role('button', name='Next stop').click()
    assert len(set(stops)) == 8 and page.locator('.calc dd').first.inner_text() == 'Compressor'
    page.locator('.calc svg [aria-label="Evaporator"]').focus()
    page.keyboard.press('Enter')
    assert page.locator('.calc dd').first.inner_text() == 'Evaporator'

    # Sorter, symbols and faults: play each deck to the end.
    for name, tool, cards in (('vehicles', 'sorter', 8), ('schematics', 'symbols', 10), ('charging', 'faults', 8)):
        page.goto(BASE + f'course/{name}.html')
        deck = page.locator(f'[data-calc={tool}]')
        for k in range(cards):
            for b in range(deck.locator('.choices button').count()):
                if deck.locator('[data-next]').is_visible():
                    break
                deck.locator('.choices button').nth(b).click()
            assert deck.locator('.choices .right').count() >= 1
            deck.locator('[data-next]').click()
        assert deck.locator('.foot span').inner_text() == f'1 of {cards}'

    # Ladder: close the thermostat, then find every hidden fault with the meter.
    page.goto(BASE + 'course/schematics.html')
    ladder = page.locator('[data-calc=ladder]')
    ladder.get_by_role('button', name=re.compile('^Thermostat, Y: open')).click()
    assert 'Running' in ladder.locator('dl').inner_text()
    for _ in range(6):
        ladder.locator('[data-f]').click()
        dead = None
        for point in range(4):
            ladder.locator(f'svg [data-p="{point}"]').click()
            if '0.0' == ladder.locator('dd').first.inner_text().replace('V', '').strip():
                dead = point
                break
        assert dead, 'the meter finds where the voltage stops'
        ladder.locator(f'[data-g="{dead - 1}"]').click()
        assert 'That is the open part' in ladder.locator('.tell').inner_text()

    # Clearing progress.
    page.goto(BASE + 'course.html')
    page.on('dialog', lambda d: d.accept())
    page.locator('[data-wipe]').click()
    assert page.locator('.stations a.done').count() == 0

    # Without JavaScript the lessons still read and the calculators show their formula.
    plain = browser.new_context(java_script_enabled=False).new_page()
    plain.goto(BASE + 'course/airflow.html')
    assert 'cfm = Btu per hour' in plain.locator('.calc').inner_text()

    assert not errors, errors
    assert not outside, outside
    browser.close()
print(f'Site pages passed. {len(PAGES)} pages at three sizes, progress, quizzes, decks and ladder faults. No outside requests.')
