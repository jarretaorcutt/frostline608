"""Drive Design the System in a real browser. Run: python tests/system.py [http://127.0.0.1:8111/]
Needs Playwright for Python and Chrome, with the site served at that address."""
import sys
from playwright.sync_api import sync_playwright

URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/') + 'system.html'
GPU = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
bad = []


def watch(page):
    page.on('pageerror', lambda e: bad.append(str(e)))
    page.on('console', lambda m: bad.append(m.text) if m.type == 'error' else None)
    return page


def check(ok, what):
    assert ok, what
    print('  ok', what)


def ready(page, where=''):
    page.goto('about:blank')
    page.goto(URL + where)
    page.wait_for_function('window.Frostline')


def score(page):
    return page.inner_text('#tab-test .score')


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=GPU)
    print('Desktop')
    g = watch(b.new_context(viewport={'width': 1440, 'height': 900}, permissions=['clipboard-read', 'clipboard-write']).new_page())
    ready(g)
    check(score(g) == '1/6', 'the house starts with one check passing')
    g.wait_for_selector('.pin:not([hidden])')
    check(g.locator('.pin:not([hidden])').count() >= 8, 'parts have labels you can press')
    # Fix the house the way a student would.
    g.get_by_label('Cold-climate heat pump').check()
    check(g.locator('[name=fire]').count() == 0, 'a heat pump has no furnace size to pick')
    g.focus('[name=tons]')
    for _ in range(4):
        g.keyboard.press('ArrowLeft')
    g.get_by_label('10×20 in').check()
    g.wait_for_function('document.querySelector(".score").textContent==="6/6"')
    check(True, 'a better house passes all six')
    g.click('text=Test this design')
    check('All 6 checks pass' in g.inner_text('#p-test'), 'the test page agrees')
    g.click('text=Copy a link to it')
    g.wait_for_function('document.querySelector(".done").textContent')
    link = g.evaluate('navigator.clipboard.readText()')
    g.click('text=Step up to the school')
    check(g.get_attribute('[data-go=school]', 'aria-pressed') == 'true' and score(g) == '0/7', 'it steps up to the school')
    # Layers, parts, weather.
    g.wait_for_timeout(4200)
    for layer in ['heat', 'equip', 'air', 'water', 'refrig', 'controls', 'power']:
        g.click(f'[data-layer={layer}]')
        check(len(g.inner_text('.caption')) > 20 and g.locator('.pin:not([hidden])').count() > 0, f'{layer} layer')
    g.click('[data-layer=water]')
    g.get_by_role('button', name='Cooling tower', exact=True).focus()
    g.keyboard.press('Enter')
    check('evaporates' in g.inner_text('.card'), 'a part explains itself from the keyboard')
    g.keyboard.press('Escape')
    check(g.locator('.card').is_hidden(), 'Escape closes it')
    g.get_by_role('radio', name='Rooftop units').check()
    check(g.locator('[name=tower]').count() == 0 and g.evaluate('Frostline.S.d.school.n*Frostline.S.d.school.size') >= 160, 'rooftop units replace the plant and keep the tons')
    g.evaluate('document.querySelector("#temp").value=10;document.querySelector("#temp").dispatchEvent(new Event("input"))')
    g.wait_for_timeout(200)
    check('Heat needed' in g.inner_text('#p-design .live'), 'winter needs heat')
    # Every service call in every building.
    for k in ['house', 'school', 'data']:
        g.click(f'[data-go={k}]')
        g.click('#tab-calls')
        for i in range(3):
            g.locator('#p-calls .jobs button').nth(i).click()
            right = g.evaluate('SystemContent.CALLS[Frostline.S.at].list.find(c=>c.id===Frostline.S.call.id).right')
            g.click(f'[data-pick="{(right + 1) % 4}"]')
            assert 'does not fit' in g.inner_text('#p-calls')
            g.click(f'[data-pick="{right}"]')
            assert g.locator('.why.good').count() == 1
            g.click('text=Take another call')
        check(g.locator('#p-calls .jobs b', has_text='Solved').count() == 3, f'{k} service calls')
    g.reload()
    g.wait_for_function('window.Frostline')
    g.click('#tab-calls')
    check(g.locator('#p-calls .jobs b', has_text='Solved').count() == 3, 'progress is still there after a reload')
    g.click('[data-go=all]')
    try:
        g.wait_for_function("document.querySelectorAll('.pin.big:not([hidden])').length === 3", timeout=15000)
    except Exception:
        pass
    check(g.locator('.pin.big:not([hidden])').count() == 3, 'all three buildings are labeled from above')
    g.click('[data-go=park]')
    try:
        g.wait_for_function("document.querySelectorAll('.pin.big:not([hidden])').length === 5", timeout=15000)
    except Exception:
        pass
    check(g.locator('.pin.big:not([hidden])').count() == 5, 'all five park buildings are labeled from above')
    g.click('[data-go=all]')
    try:
        g.wait_for_function("document.querySelectorAll('.pin.big:not([hidden])').length === 3", timeout=15000)
    except Exception:
        pass
    g.locator('.pin.big', has_text='House').dispatch_event('click')
    check(g.get_attribute('[data-go=house]', 'aria-pressed') == 'true', 'a label flies you to the building')
    # A shared link opens the same design in a fresh browser. Nonsense in a link is ignored.
    h = watch(b.new_page())
    h.goto(link)
    h.wait_for_function('window.Frostline')
    check(score(h) == '6/6', 'a shared link carries the design')
    ready(h, '#house?tons=900&sys=%3Cscript%3E&duct=huge&shell=__proto__')
    check(h.evaluate('JSON.stringify(Frostline.S.d.house)===JSON.stringify(SystemModel.START.house)'), 'bad links fall back to the first design')
    # Dragging a slider stays smooth.
    ready(h, '#school')
    h.wait_for_timeout(500)
    ms = h.evaluate('''()=>{const t=performance.now();for(let n=1;n<=6;n++){Frostline.S.d.school.n=n;Frostline.update()}return(performance.now()-t)/6}''')
    check(ms < 120, f'redrawing the school takes {ms:.0f} ms')

    # The zoom buttons stay clear of everything else at every width.
    for w in [1600, 1181, 1180, 1000, 900]:
        h.set_viewport_size({'width': w, 'height': 800})
        h.wait_for_timeout(150)
        clear = h.evaluate('''()=>[...document.querySelectorAll('.look button,.year,.sites button')].every(b=>{const r=b.getBoundingClientRect();return[.1,.5,.9].every(x=>b.contains(document.elementFromPoint(r.x+r.width*x,r.y+r.height/2)))})''')
        assert clear, f'something covers a button at {w}'
    check(True, 'no button is covered from 900 to 1600 px')

    print('Lessons')
    w = watch(b.new_context(viewport={'width': 1440, 'height': 900}).new_page())
    ready(w, '#school')
    tasks = w.evaluate('SystemLessons')
    w.get_by_role('radio', name='Rooftop units').check()
    w.wait_for_timeout(200)
    mine = w.evaluate("localStorage['frostline-system-1']")
    for slug, t in tasks.items():
        ready(w, f'#{t["at"]}?lesson={slug}')
        assert w.inner_text('.task h2') == t['title'], slug
        if t.get('call'):
            assert w.locator('#p-calls .quote').count() == 1, slug
        elif t.get('need'):
            assert w.locator('.lack').is_visible() and w.locator('.card').is_hidden(), slug
        elif t.get('part'):
            assert w.locator('.card').is_visible() and w.input_value('#temp') == str(t['T']), slug
        with w.expect_navigation():
            w.click('.task a')
        assert w.url.endswith(f'/course/{slug}.html') and w.locator('.built h2').inner_text() == t['title'], slug
    check(True, f'{len(tasks)} lessons open their building, show the task and lead back')
    check(w.evaluate("localStorage['frostline-system-1']") == mine, 'a lesson leaves the saved design alone')
    with w.expect_navigation():
        w.click('.built a')
    w.wait_for_function('window.Frostline')
    check(w.locator('.task').is_visible(), 'the button in a lesson opens its task')
    ready(w, '#school?lesson=evaporative')
    w.get_by_role('radio', name='Chillers and towers').check()
    w.wait_for_function("!document.querySelector('.card').hidden")
    check(w.locator('.lack').is_hidden() and w.inner_text('.card h2') == 'Cooling tower', 'a missing part opens once you add it')
    w.focus('.task .x')
    w.keyboard.press('Enter')
    check(w.locator('.task').is_hidden() and w.evaluate('document.activeElement.id') == 'tab-design', 'the keyboard can close a task')
    w.evaluate("location.hash='#house?lesson=motors'")
    w.wait_for_function("document.querySelector('.task h2')?.textContent.includes('motor')")
    w.click('.sites [data-go=data]')
    check(w.locator('.task').is_hidden(), 'another building ends the task')
    ready(w, '#house?lesson=nonsense')
    check(w.locator('.task').is_hidden() and w.evaluate('Frostline.S.at') == 'house', 'an unknown lesson is ignored')

    print('Motion')
    ready(h, '#house')
    h.wait_for_timeout(3500)
    clock = 'SystemKit.U.time.value'
    h.click('[data-look=hold]')
    h.wait_for_timeout(300)
    t = h.evaluate(clock)
    h.wait_for_timeout(500)
    check(h.evaluate(clock) == t and h.get_attribute('[data-look=hold]', 'aria-label') == 'Play the motion', 'the pause button stops everything that moves')
    h.click('[data-look=hold]')
    h.wait_for_timeout(500)
    check(h.evaluate(clock) > t, 'and starts it again')
    far = h.evaluate('Frostline.scene.S.cam.dist')
    h.click('#tab-test')
    h.click('.checks .no button >> nth=0')
    h.wait_for_timeout(1800)
    check(h.evaluate('Frostline.scene.S.cam.dist') < far * .8 and h.locator('.pin.bad').count() == 1, 'a failed check moves in on its part and marks it')
    h.keyboard.press('Escape')
    h.wait_for_timeout(1800)
    check(abs(h.evaluate('Frostline.scene.S.cam.dist') / far - 1) < .02, 'closing the part moves back out')

    print('Phone')
    c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    m = watch(c.new_page())
    for w in [390, 320]:
        m.set_viewport_size({'width': w, 'height': 844})
        for k in ['house', 'school', 'data', 'all']:
            ready(m, '#' + k)
            for t in ['design', 'test', 'calls'] if k != 'all' else []:
                m.tap('#tab-' + t)
                assert m.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'{k} {t} is wider than {w}'
            assert m.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'{k} at {w}'
        check(True, f'nothing runs off the side at {w} px')
    ready(m, '#school?lesson=evaporative')
    m.wait_for_timeout(1500)
    check(m.locator('.card').is_hidden() and m.locator('.task .tap').is_visible() and m.inner_text('.pin.on') == 'Cooling tower' and m.evaluate('document.documentElement.scrollWidth<=innerWidth'), 'on a phone the task points at the part and nothing covers it')
    ready(m, '#house')
    m.evaluate('scrollTo(0,700)')
    m.wait_for_timeout(200)
    check(abs(m.evaluate('document.querySelector(".glass").getBoundingClientRect().top')) < 1, 'the building stays in view while you scroll the choices')

    print('Less motion, and no 3D')
    r = watch(b.new_context(reduced_motion='reduce').new_page())
    ready(r, '#house')
    r.wait_for_timeout(3000)
    f = r.evaluate('Frostline.scene.info().frame')
    r.wait_for_timeout(500)
    check(r.evaluate('Frostline.scene.info().frame') == f and r.locator('[data-look=hold]').is_hidden(), 'the picture holds still when you ask for less motion')
    b.close()
    b = p.chromium.launch(channel='chrome', args=['--disable-gpu', '--disable-3d-apis'])
    n = b.new_page()
    n.on('pageerror', lambda e: bad.append(str(e)))
    ready(n, '#school')
    before = score(n)
    n.get_by_role('radio', name='Rooftop units').check()
    check(score(n) != before and n.evaluate('Frostline.scene===null'), 'the choices and tests work without 3D')
    check('Press a dot' not in n.inner_text('.caption'), 'no labels are promised without 3D')
    check(n.evaluate('''()=>fetch(getComputedStyle(document.querySelector("#view")).backgroundImage.slice(5,-2)).then(r=>r.ok)'''), 'a still picture stands in')
    # A dropped download must not take the whole page with it.
    w = b.new_page()
    w.on('pageerror', lambda e: bad.append(str(e)))
    w.route('**/system/scene.js', lambda r: r.abort())
    ready(w, '#data')
    check(score(w).count('/') == 2 and w.locator('.flat').count() == 1, 'a lost 3D file falls back to the still picture')  # the data center shows two counts: equipment and neighbors
    b.close()
assert not bad, bad
print('Design the System passed.')
