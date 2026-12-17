"""The moving stage on the home page and the simulator title screen.
Run: python tests/stage.py http://127.0.0.1:8111/   (needs the site running at that address)"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
import sys

BASE = sys.argv[1]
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

    home = visit(BASE)
    seen = []
    for _ in range(46):
        run(home, 1000)
        if not seen or seen[-1] != shown(home):
            seen.append(shown(home))
    assert seen[:5] == [0, 1, 2, 3, 0], seen
    home.locator('.stagePause').click()
    at = shown(home)
    run(home, 20000)
    assert shown(home) == at, 'Pause must hold the stage'
    home.locator('[data-stage]').nth(2).click()
    run(home, 4000)
    assert shown(home) == 2 and home.locator('.showPins.on .pin').count() == 3

    calm = visit(BASE, reduced_motion='reduce')
    run(calm, 20000)
    assert shown(calm) == 0 and calm.locator('.stagePause').is_hidden()

    # A folder copy cannot use WebGL pictures. It must still show and change them.
    folder = visit((ROOT / 'index.html').as_uri())
    run(folder, 12000)
    assert folder.locator('.show.flat :is(.showPic,.showLive).on').count() == 1 and shown(folder) == 1

    sim = visit(BASE + 'simulator.html')
    run(sim, 3000)
    sim.wait_for_selector('#splash', state='detached')
    first = sim.locator('#rigName').inner_text()
    run(sim, 8500)
    assert sim.locator('#rigName').inner_text() != first
    name = sim.locator('#rigName').inner_text()
    sim.locator('.launchMain').hover()           # Aiming at the button must freeze the choice.
    run(sim, 15000)
    assert sim.locator('#rigName').inner_text() == name
    sim.locator('.launchMain').click()
    assert sim.evaluate("rigs=['Split system','Window A/C','Centrifugal chiller'],rigs[state.career.current.family]") == name
    browser.close()
assert not errors, errors
print('Stage passed: tour, pause, labels, reduced motion, folder copy and simulator choice.')
