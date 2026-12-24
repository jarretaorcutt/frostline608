"""The live machine on the home page and the simulator title screen.
Run: python tests/stage.py http://127.0.0.1:8111/ [home | calm | folder | simulator]   (needs the site running at that address; no part means all of them)"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
import sys

BASE = sys.argv[1]
WANT = sys.argv[2:] or ['home', 'calm', 'folder', 'simulator']
ROOT = Path(__file__).resolve().parents[1]
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(channel=os.getenv('BROWSER_CHANNEL', 'chrome'))

    def visit(url, **kw):
        page = browser.new_context(**{'viewport': {'width': 1366, 'height': 768}, **kw}).new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.clock.install()
        page.goto(url)
        page.wait_for_function("document.querySelector('.show').matches('.ready')")
        return page

    def run(page, ms):
        for _ in range(ms // 100):
            page.clock.run_for(100)

    def shown(page):
        return page.locator('[data-stage]').evaluate_all("b=>b.findIndex(x=>x.getAttribute('aria-pressed')==='true')")

    if 'home' in WANT:
        # Home. The page is readable first. Then the machine opens over its picture and gives three small tasks.
        home = browser.new_context(viewport={'width': 1366, 'height': 768}).new_page()
        home.on('pageerror', lambda e: errors.append(str(e)))
        home.goto(BASE + 'index.html?rigq=-1')
        assert home.locator('.heroPic img').evaluate('i=>i.complete&&i.naturalWidth>0'), 'a picture stands there first'
        home.wait_for_selector('.hero.live', timeout=90000)
        ask, names, go = home.locator('.try .ask'), home.locator('.try .names'), home.locator('.try .go')
        names.get_by_role('button').nth(1).click()
        assert go.is_hidden() and 'Look low' in ask.inner_text(), 'a wrong part gets its name and a hint'
        names.get_by_role('button', name='Compressor').click()
        assert 'That is the compressor' in ask.inner_text()
        go.click()
        names.get_by_role('button').nth(1).click()
        assert 'That is the evaporator' in ask.inner_text()
        go.click()
        dial, head = home.locator('.dial input'), home.locator('.dial b')
        home.wait_for_function("+document.querySelector('.dial b').textContent>0")
        cool = int(head.inner_text())
        dial.evaluate("i=>{i.value=112;i.dispatchEvent(new Event('input'))}")
        home.wait_for_function(f"+document.querySelector('.dial b').textContent>{cool + 40}")   # The live model answers.
        assert 'Hotter air outside' in ask.inner_text() and go.inner_text() == 'Start the first lesson'
        go.click()
        home.wait_for_url('**/course/heat.html')
        home.context.close()

    if 'calm' in WANT:
        # Reduced motion: the picture stays, and the machine opens only when asked.
        calm = browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce').new_page()
        calm.on('pageerror', lambda e: errors.append(str(e)))
        calm.goto(BASE + 'index.html?rigq=-1')
        calm.wait_for_timeout(3000)
        assert calm.locator('.hero.live').count() == 0 and calm.evaluate('window.THREE===undefined'), 'nothing heavy loads by itself'
        calm.get_by_role('button', name='Open it in 3D').click()
        calm.wait_for_selector('.hero.live', timeout=90000)

        # The two data center designs show the numbers the design tool gives, and one exam question answers back.
        duo = calm.locator('.duo')
        duo.scroll_into_view_if_needed()
        calm.wait_for_selector('.duo .read + .read')
        first, good = (duo.locator('[data-design]').nth(k).locator('dd').all_inner_texts() for k in (0, 1))
        want = calm.evaluate("""()=>{const M=SystemModel,d={...M.START.data,climate:'reno',grid:'local'},o=M.RUN.data(d,M.climOf(d).hot);return Math.round(o.dbaHome)}""")
        assert first[0] == f'{want} dBA' and int(good[0].split()[0]) < want and good[1].startswith('0 gallons'), (first, good, want)
        one = calm.locator('[data-one]')
        right = int(one.get_attribute('data-c'))
        one.locator('button[value]').nth((right + 1) % 4).click()
        assert one.locator('.why').inner_text().startswith('Not quite.')
        one.locator('button[value]').nth(right).click()
        assert one.locator('.why').inner_text().startswith('Yes.')
        calm.context.close()

    if 'folder' in WANT:
        # A folder copy opens the machine too.
        folder = browser.new_context(viewport={'width': 1366, 'height': 768}).new_page()
        folder.on('pageerror', lambda e: errors.append(str(e)))
        folder.goto((ROOT / 'index.html').as_uri() + '?rigq=-1')
        folder.wait_for_selector('.hero.live', timeout=90000)
        folder.context.close()

    if 'simulator' in WANT:
        sim = visit(BASE + 'simulator.html')
        run(sim, 3000)
        sim.wait_for_selector('#splash', state='detached')
        first = sim.locator('#rigName').inner_text()
        run(sim, 8500)
        assert sim.locator('#rigName').inner_text() != first
        sim.locator('.launchMain').hover()           # Aiming at the button must freeze the choice.
        name = sim.locator('#rigName').inner_text()  # Read it once the pointer is there. The clock runs on while a slow computer moves it.
        run(sim, 15000)
        assert sim.locator('#rigName').inner_text() == name
        sim.locator('.launchMain').click()
        assert sim.evaluate("rigs=['Split system','Window A/C','Centrifugal chiller'],rigs[state.career.current.family]") == name
        sim.context.close()

    browser.close()
assert not errors, errors
print('Stage passed:', ', '.join({'home': 'the home page machine and its three tasks', 'calm': 'reduced motion, the two designs and one exam question', 'folder': 'folder copy', 'simulator': 'simulator choice'}[w] for w in WANT) + '.')
