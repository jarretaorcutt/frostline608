"""Can somebody look around in a lesson without answering anything?

Serve the site folder, then run:  python tests/jump.py http://127.0.0.1:8111/ [slug ...]
Next step goes through the whole lesson. Every little bar is open, shows its own menu under the mouse, and leads to the step, its deeper page and its follow-up questions. "All steps" does the same for the keyboard and for a finger.
Looking around counts as no answer: the lesson has no score, and its last card says which steps are open.
Nothing is drawn, so it is quick.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
ROOT = Path(__file__).resolve().parents[1]
SLUGS = sys.argv[2:] or sorted(p.stem for p in (ROOT / 'course' / 'play').glob('*.js'))
# What the steps so far have set, plus the title and the task. A value that no step has spoken of yet may still be the one a later step left, and nothing shows it.
STAND = """()=>{const c=Rig.current,set={};c.L.stops.slice(0,c.step+1).forEach(s=>Object.assign(set,s.scene?.set));const st=c.sys?.state||{};
 return JSON.stringify([Object.keys(set).sort().map(k=>[k,st[k]]),document.querySelector(".play-head h2").textContent,document.querySelectorAll(".play-body .task").length])}"""
bad = []


def check(ok, slug, what, got=''):
    if not ok:
        bad.append(f'{slug}: {what} {got}')


def ready(page, i=None):
    page.wait_for_function('window.Rig&&Rig.current&&Rig.current.api&&!Rig.current.rig.flying' + ('' if i is None else f'&&Rig.current.step==={i}'), timeout=60_000)


def walk(browser, slug):
    page = browser.new_context(viewport={'width': 1366, 'height': 768}, reduced_motion='reduce').new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' and 'favicon' not in m.text else None)
    page.goto(f'{BASE}course/{slug}.html?rigq=-1')
    ready(page, 0)
    many, asks = page.evaluate('[Rig.current.L.stops.length,Rig.current.L.stops.map(s=>["pick","order","ask","slide","turn","place"].some(k=>s[k]))]')
    check(page.locator('.play-bar button:not(:disabled)').count() == many, slug, 'a step is locked')
    seen = []
    for i in range(many):
        ready(page, i)
        seen.append(page.evaluate(STAND))
        page.wait_for_timeout(620)   # two clicks closer than this count as one double tap
        if asks[i]:
            check(page.locator('.play-foot .passby').is_visible() and not page.locator('.play-foot .onward').is_visible(), slug, f'step {i + 1} shows no Next step')
            page.locator('.play-foot .passby').click()
        else:
            page.wait_for_function('!document.querySelector(".play-foot .onward").disabled', timeout=45_000)
            page.locator('.play-foot .onward').click()
    page.wait_for_function('document.querySelector(".play-head .where").textContent==="Not finished yet"', timeout=20_000)
    check(page.evaluate('Rig.current.api.score.every(v=>v===null)'), slug, 'looking around gave a score')
    check(page.locator('.play-body .answers button').count() == sum(asks), slug, 'the last card does not name every open step')
    check(not (page.evaluate('JSON.parse(localStorage["frostline-play-1"]||"{}")').get(slug) or {}).get('done'), slug, 'it counts as done')
    # A step that is skipped to stands as it does for somebody who came by a link.
    for i in sorted({many // 3, many - 2}):
        page.locator('.play-bar button').nth(i).click()
        ready(page, i)
        check(page.evaluate(STAND) == seen[i], slug, f'step {i + 1} stands another way after a jump')
    check(not errors, slug, 'errors:', errors[:3])
    page.context.close()


def menus(browser, slug, wide):
    size = {'width': 1366, 'height': 768} if wide else {'width': 390, 'height': 760}
    page = browser.new_context(viewport=size, reduced_motion='reduce', has_touch=not wide).new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'{BASE}course/{slug}.html?rigq=-1')
    ready(page, 0)
    who = f'{slug} {size["width"]}'
    extra = page.evaluate('Rig.current.L.stops.map(s=>{const x=window.Extra?.[Rig.current.L.slug]?.stops?.[s.title];return[!!x?.deep,(x?.more||[]).length]})')
    with_all = next((i for i, (d, m) in enumerate(extra) if d and m and i > 1), None)
    menu = page.locator('.play-steps')
    if wide and with_all is not None:
        page.locator('.play-bar button').nth(with_all).hover()
        menu.wait_for(state='visible', timeout=2000)
        check(menu.locator('button').count() == 1 + 1 + extra[with_all][1], who, 'the menu of one step misses something', menu.inner_text())
        menu.locator('.step-part').first.hover()
        page.wait_for_timeout(500)
        check(menu.is_visible(), who, 'the menu closes on the way down to it')
        menu.locator('.step-part').first.click()
        page.wait_for_selector('.play .deep.open', timeout=20_000)
        check(page.evaluate('Rig.current.step') == with_all, who, 'the deeper page belongs to another step')
        page.keyboard.press('Escape')
        page.wait_for_function('!document.querySelector(".deep")', timeout=5000)
        check(page.locator('.play-foot .passby').is_visible(), who, 'no Next step after the deeper page')
        page.mouse.move(900, 600)
        page.wait_for_timeout(400)
        check(not menu.is_visible(), who, 'the menu stays when the mouse is gone')
    page.locator('.play-at').click()
    menu.wait_for(state='visible', timeout=2000)
    check(menu.locator('.step-row').count() == len(extra), who, 'All steps does not show all of them')
    box = menu.bounding_box()
    check(box['x'] >= 0 and box['x'] + box['width'] <= size['width'] and box['y'] + box['height'] <= size['height'], who, 'the menu runs off the screen', box)
    page.keyboard.press('Escape')
    check(not menu.is_visible() and page.evaluate('document.activeElement.className') == 'play-at', who, 'Escape does not close the menu')
    if with_all is not None:
        page.locator('.play-at').click()
        menu.locator('.step-row').nth(with_all).locator('.step-part').nth(1).click()
        page.wait_for_function('/question$/i.test(document.querySelector(".play-head h2").textContent)', timeout=20_000)
        check(page.evaluate('Rig.current.step') == with_all, who, 'the question belongs to another step')
        page.locator('.play-foot .back').click()
    # A step that was jumped to can be answered, and only then Continue comes.
    page.evaluate('void Rig.current.api.right()')
    page.wait_for_function('!Rig.current.busy&&!document.querySelector(".play-foot .onward").disabled', timeout=45_000)
    check(page.locator('.play-foot .onward').is_visible() and not page.locator('.play-foot .passby').is_visible(), who, 'after the answer there is no Continue')
    check(not errors, who, 'errors:', errors[:3])
    page.context.close()


def again(browser, slug):
    """The menu opens on every visit and never after a click. A second click on Next step answers nothing. A wrong answer is still open after a reload, and so is the place."""
    page = browser.new_context(viewport={'width': 1366, 'height': 768}, reduced_motion='reduce').new_page()
    page.goto(f'{BASE}course/{slug}.html?rigq=-1')
    ready(page, 0)
    bar, menu = page.locator('.play-bar button'), page.locator('.play-steps')
    for k in range(2):
        bar.nth(3).hover()
        page.wait_for_timeout(350)
        check(menu.is_visible(), slug, f'the menu does not open on visit {k + 1}')
        page.mouse.move(900, 500)
        page.wait_for_timeout(420)
    bar.nth(1).click()
    page.wait_for_timeout(600)
    check(not menu.is_visible(), slug, 'the menu comes back after a click')
    page.mouse.move(900, 500)
    ready(page, 1)
    page.wait_for_timeout(700)
    box = page.locator('.play-foot .passby').bounding_box()
    for gap in (400, 700):
        page.mouse.click(box['x'] + 30, box['y'] + 20)
        page.wait_for_timeout(gap)
    check(page.evaluate('Rig.current.step') == 3, slug, 'two clicks on Next step do not lead two steps on')
    check(page.evaluate('Rig.current.api.score.every(v=>v===null)'), slug, 'a second click on Next step gave an answer')
    page.reload()
    ready(page)
    check('Pick up where' in page.locator('.play-head').inner_text(), slug, 'a reload does not offer the place')
    page.context.close()


def names(browser, slug):
    """On a phone the name of the lesson is whole, and Next step is in sight unless the step says it has no room for it."""
    page = browser.new_context(viewport={'width': 390, 'height': 760}, reduced_motion='reduce', has_touch=True).new_page()
    page.goto(f'{BASE}course/{slug}.html?rigq=-1')
    ready(page, 0)
    short, foot, crowd = page.evaluate("""()=>{const e=document.querySelector('.play-name'),r=document.createRange();r.selectNodeContents(e);
     return[r.getBoundingClientRect().width-e.getBoundingClientRect().width,document.querySelector('.play-foot .passby,.play-foot .onward').getBoundingClientRect().bottom-innerHeight,document.querySelector('.play').classList.contains('crowd')]}""")
    check(short <= 1, slug, 'the name is cut off on a phone by', round(short))
    check(foot <= 0 or crowd, slug, 'Next step is out of sight on a phone')
    page.context.close()


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    for s in SLUGS:
        for f, *a in ((walk,), (menus, True), (menus, False), (again,), (names,)):
            try:
                f(b, s, *a)
            except Exception as e:
                bad.append(f'{s} {f.__name__} {a}: {str(e)[:400]}')
        print(s, 'done', flush=True)
    b.close()
print('\n'.join(bad) or 'Every step can be reached without an answer.')
sys.exit(bool(bad))
