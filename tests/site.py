"""Browser test of every page that is mostly words and pictures: home, the doors, the course, the library and the teacher page.

Serve the site folder, then run:  python tests/site.py http://127.0.0.1:8111/
To go faster, run 1/3, 2/3 and 3/3 side by side:  python tests/site.py http://127.0.0.1:8111/ 1/3
Needs Playwright for Python and Chrome.
"""
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
ROOT = Path(__file__).resolve().parents[1]
PART, PARTS = map(int, (sys.argv[2] if len(sys.argv) > 2 else '1/1').split('/'))   # Each part takes a share of the pages. Part 1 also does everything after that.
STILL = '?rigq=-2&rush'   # The 3D lessons draw nothing here. tests/play.py and tests/lesson_fit.py look after them.
MODULES = sorted(p.stem for p in (ROOT / 'course').glob('*.html'))
HVAC = [m for m in MODULES if not (ROOT / 'safety' / f'{m}.json').exists()]
TOOLS = {'simulator.html', 'system.html', 'design.html'}   # These have their own part of the test below.
PAGES = sorted(p.name for p in ROOT.glob('*.html') if p.name not in TOOLS) + [f'course/{m}.html' for m in MODULES]
WAYS = ['Learn', '608 Practice', 'Teach', 'Design', 'Buildings', 'Safety Center']
SIZES = (1440, 768, 360, 320)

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

    # Every page loads, fits, has one h1, the same menu, no empty calculators and no broken picture.
    for width in SIZES:
        page.set_viewport_size({'width': width, 'height': 800})
        for name in PAGES[PART - 1::PARTS]:
            page.goto(BASE + name + (STILL if name not in ('lessons.html', '404.html') else ''))
            assert page.evaluate('document.documentElement.scrollWidth - innerWidth') <= 0, (name, width)
            assert page.locator('h1').count() == 1, name
            for calc in page.locator('[data-calc]').all():
                assert calc.locator('h3').count() == 1 and calc.locator('button,input,select').count() > 0, name
            menu = page.locator('.mn')   # tests/menu.py opens it. Here it only has to be there, whole and big enough.
            assert menu.count() == 1 and menu.locator('nav .mnWide').all_text_contents() == WAYS, name
            assert menu.locator('nav a[aria-current]').count() <= 1, name
            small = page.evaluate("[...document.querySelectorAll('.mn :is(a,button)')].filter(a=>a.getClientRects().length).map(a=>[a.className||a.textContent,a.getBoundingClientRect()]).filter(([n,b])=>b.height<44||b.width<44||b.right>innerWidth||b.left<0).map(([n,b])=>n+' '+Math.round(b.width)+'x'+Math.round(b.height))")
            assert not small, ('Part of the menu is too small for a thumb or off the screen', name, width, small)
            if width == SIZES[0]:   # Load the pictures further down too.
                page.evaluate("document.querySelectorAll('img[loading=lazy]').forEach(i=>i.loading='eager')")
                page.wait_for_function("[...document.images].every(i=>i.complete)")
                bad = page.evaluate("[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src)")
                assert not bad, (name, bad)

    # The simulator's start screen and the lab design page keep every link and button on the screen.
    for name, part in (('simulator.html', '#startScreen'), ('design.html', 'body'), ('system.html', 'body'))[PART - 1::PARTS]:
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

    assert not errors, errors
    assert not outside, outside
    if PART > 1:
        print(f'Part {PART} of {PARTS} passed: {len(PAGES[PART - 1::PARTS])} pages at {len(SIZES)} sizes.')
        sys.exit()

    # The old one-page addresses still work.
    page.goto(BASE + 'index.html#exam')
    page.wait_for_url('**/simulator.html*')

    # Finish one module: wrong answer first on question one, then right.
    page.goto(BASE + 'course/heat.html' + STILL)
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
    done = page.locator('.tile a.done')
    assert done.count() == 1 and done.get_attribute('href') == 'course/heat.html' and 'finished' in done.inner_text()
    assert page.locator('.tile .seen.done').count() == 1 and page.locator('.pipeRun .done').count() == 1
    assert page.locator('[data-group]').first.inner_text().startswith('1 of ') and page.locator('[data-count]').inner_text().startswith(f'1 of {len(HVAC)}')
    assert page.locator('[data-continue]').get_attribute('href') == 'course/cycle.html'
    page.goto(BASE + 'index.html' + STILL)
    assert page.locator('.path a.done').count() == 1
    page.wait_for_function("document.querySelector('[data-mn-go]').textContent.startsWith('Next lesson: ')")   # menu.js writes it: the same answer as on the bar
    assert page.locator('[data-mn-go]').evaluate('a=>a.href') == BASE + 'course/cycle.html' == page.locator('.mnGo').evaluate('a=>a.href')

    # Stop in the middle of a 3D lesson. Every page that lists lessons offers the same step again.
    page.goto(BASE + 'course.html')
    steps = int(page.locator('a[data-m=superheat]').get_attribute('data-n'))
    page.evaluate("localStorage.setItem('frostline-play-1',JSON.stringify({superheat:{step:4},auto:false}));localStorage.setItem('frostline-last-1',JSON.stringify({lesson:'superheat'}));Record.begin({kind:'lesson',ref:'superheat',title:'Superheat and subcooling',of:11}).place({step:4})")
    page.reload()
    card = page.locator('[data-resume]')
    assert 'Pick up where you left off' in card.inner_text() and f'Step 5 of {steps}' in card.inner_text()
    assert page.locator('[data-continue]').get_attribute('href') == 'course/superheat.html' and page.locator('.tile .seen.part').inner_text() == f'Step 5 of {steps}'
    page.goto(BASE + 'index.html' + STILL)
    page.wait_for_function("document.querySelector('[data-mn-go]').textContent.startsWith('Keep going: Superheat')")
    assert page.locator('[data-mn-go]').evaluate('a=>a.href').startswith(BASE + 'course/superheat.html')

    # All quizzes can be answered by keyboard.
    page.goto(BASE + 'course/superheat.html' + STILL)
    box = page.locator('.quiz fieldset').first
    box.locator('button').nth(int(box.get_attribute('data-c'))).focus()
    page.keyboard.press('Enter')
    assert box.locator('button.right').count() == 1

    # A slider changes the answer.
    page.goto(BASE + 'course/superheat.html' + STILL)
    slider = page.get_by_label(re.compile('Suction line'))
    slider.focus()
    for _ in range(3):
        page.keyboard.press('ArrowRight')
    assert '55 − 40 = 15' in page.locator('.calc dl').inner_text()

    # Cycle: go around the loop.
    page.goto(BASE + 'course/cycle.html' + STILL)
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
        page.goto(BASE + f'course/{name}.html' + STILL)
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
    page.goto(BASE + 'course/schematics.html' + STILL)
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

    # Starting over happens on My record, after a clear question. The course page then shows a clean slate.
    page.goto(BASE + 'report.html')
    page.locator('[data-do=over]').click()
    page.locator('.recAsk button[value=yes]').click()
    page.wait_for_selector('.recNone')
    page.goto(BASE + 'course.html')
    assert page.locator('.tile a.done').count() == 0 and page.locator('.seen:visible').count() == 0
    assert page.evaluate("JSON.parse(localStorage.getItem('frostline-play-1')).auto") is False, 'Clearing lessons keeps the settings'

    # Practice, Build and Go inside: every tile has a name, a line and a picture, and shows its own record.
    page.evaluate("localStorage.setItem('frostline-608-1',JSON.stringify({best:[90,0,0,0]}))")
    page.goto(BASE + 'practice.html')
    assert page.locator('.tile .seen.part').first.inner_text() == '1 of 4 calls done'
    for name in ('practice.html', 'build.html', 'inside.html'):
        page.goto(BASE + name)
        for box in page.locator('.tile').all():
            assert box.locator('h3 a').count() == 1 and box.locator('.pic :is(img,svg)').count() == 1 and len(box.locator('.txt p').first.inner_text()) > 20, name

    # The pictures further down arrive when a visitor scrolls, prints, or has no JavaScript.
    pics = set(re.findall(r'<img[^>]* src="([^"]+)"', (ROOT / 'course.html').read_text('utf-8')))
    for how in ('scroll', 'print', 'no scripts'):
        view = browser.new_context(viewport={'width': 1280, 'height': 800}, java_script_enabled=how != 'no scripts').new_page()
        got = set()
        view.on('requestfinished', lambda r: got.add(r.url.removeprefix(BASE)))
        view.goto(BASE + 'course.html')
        if how == 'print':
            view.pdf()
        for _ in range(60):
            if pics <= got:
                break
            if how == 'scroll':
                view.mouse.wheel(0, 500)
            view.wait_for_timeout(100)
        assert pics <= got, (how, pics - got)
        view.context.close()

    # The library: type to find a source, and a link to one line opens the group it is in.
    page.goto(BASE + 'library.html')
    total = page.locator('.groups li').count()
    page.get_by_label('Find a source').fill('leak repair')
    found = page.locator('.groups li:visible')
    assert 0 < found.count() < total and page.locator('.find output').inner_text() == f'{found.count()} found'
    page.get_by_label('Find a source').fill('zzz')
    assert found.count() == 0 and 'Nothing found' in page.locator('.find output').inner_text()
    last = page.locator('.groups li').last.get_attribute('id')
    page.goto(BASE + 'library.html#' + last)
    page.locator('#' + last).wait_for(state='visible')

    # Paper. The library shows every group. The teacher page starts each plan on a new page, and one plan can print alone.
    sheets = lambda: len(re.findall(rb'/Type\s*/Page\b(?!s)', page.pdf()))
    page.evaluate("dispatchEvent(new Event('beforeprint'))")
    assert page.locator('.groups details:not([open])').count() == 0
    page.goto(BASE + 'instructor.html')
    every = sheets()
    page.evaluate("window.print=()=>{}")
    page.locator('[data-print]').first.click()
    assert page.locator('.sheet.printing').count() == 1
    alone = sheets()  # making the pages ends the print, and that puts the other plans back
    assert alone < every / 2, (every, alone)
    assert page.locator('.sheet.printing').count() == 0 and sheets() == every

    # Without JavaScript the lessons still read and the calculators show their formula.
    plain = browser.new_context(java_script_enabled=False).new_page()
    plain.goto(BASE + 'course/airflow.html')
    assert 'cfm = Btu per hour' in plain.locator('.calc').inner_text()

    assert not errors, errors
    assert not outside, outside
    browser.close()
print(f'Site pages passed. {len(PAGES)} pages in {PARTS} part(s) at {len(SIZES)} sizes, the menu, progress, quizzes, decks and ladder faults. No outside requests.')
