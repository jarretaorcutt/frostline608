"""Go inside the buildings in a real browser. Run: python tests/inside.py [http://127.0.0.1:8111/]
Needs Playwright for Python and Chrome, with the site served at that address.
Most pages open with ?rigq=-2. Everything runs there but no picture is drawn, so this is quick without a graphics chip."""
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
GPU = ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist']
bad = []


def watch(page):
    page.on('pageerror', lambda e: bad.append(str(e)))
    page.on('console', lambda m: bad.append(m.text) if m.type == 'error' else None)
    page.set_default_timeout(60000)          # a busy machine is slow, not broken
    page.set_default_navigation_timeout(180000)
    return page


def check(ok, what):
    assert ok, what
    print('  ok', what, flush=True)


def inside(page, where, draw=-2):
    page.goto('about:blank')
    page.goto(f'{BASE}system.html?rigq={draw}#{where}')
    page.wait_for_function('window.Inside&&Inside.now&&(Inside.now.ready||Inside.now.flat)', timeout=120000)


def cut(page, stop):
    page.evaluate('s=>{Inside.now.walk.visit(s,"cut")}', stop)
    page.wait_for_function('s=>Inside.now.card&&Inside.now.card.stop===s', arg=stop)


def plain(text):
    """No code or missing number may reach a reader."""
    return not any(w in text for w in ('undefined', 'NaN', '[object', 'null', '${', '\u2014'))


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=GPU)

    # Every stop and every thing in every building, with reduced motion: no gliding, so this part is fast.
    c = watch(b.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce').new_page())
    c.goto(f'{BASE}system.html')
    c.wait_for_function('window.Frostline&&window.Inside')
    kinds = c.evaluate('[...new Set([...document.querySelectorAll("[data-go]")].map(b=>b.dataset.go))].filter(k=>Inside.has(k))')
    check('data' in kinds, f'buildings you can go inside: {", ".join(kinds)}')
    for k in kinds:
        inside(c, f'{k}?inside=1')
        stops = c.evaluate('Inside.now.walk.place.stops.map(s=>s.id)')
        for s in stops:
            cut(c, s)
            t = c.inner_text('.in-card')
            assert len(t) > 40 and plain(t), (k, s, t)
            assert c.inner_text('.in-where').strip(), (k, s, 'no room name')
        check(True, f'{k}: all {len(stops)} stops say where you are')
        things = c.evaluate('Inside.now.walk.place.things.filter(t=>!(t.hide&&t.hide())).map(t=>t.id)')
        for t in things:
            c.evaluate('t=>{const n=Inside.now;n.card=null;n.walk.use(t)}', t)
            lift = t.startswith(('up', 'call', 'down')) and c.evaluate('!!Inside.now.walk.place.lift.car')   # a button of the elevator: the ride answers with a short card of its own
            c.wait_for_function('([t,lift])=>Inside.now.card&&(Inside.now.card.thing===t||lift&&/^ride/.test(Inside.now.card.thing))', arg=[t, lift])
            words = c.inner_text('.in-card')
            assert len(words) > (20 if lift else 40) and plain(words), (k, t, words)
            name = c.evaluate('t=>{const g=Inside.now.walk.place.thing[t];return typeof g.verb==="function"?g.verb():g.verb}', t)
            assert name and plain(name), (k, t, name)
        check(True, f'{k}: all {len(things)} things can be used and explain themselves')
        c.keyboard.press('Escape')   # closes what is open, or leaves when nothing is
        if c.evaluate('!!Inside.now'):
            c.click('.in-out')
        check(c.evaluate('!Inside.now&&location.hash') == '#' + k and c.evaluate('document.activeElement.matches(".in-door")'), f'{k}: leaving puts you back at the button you came in by')

    # The keyboard alone.
    g = watch(b.new_context(viewport={'width': 1440, 'height': 900}).new_page())
    inside(g, 'data?inside=lobby')
    g.focus('.walk')
    at = g.evaluate('[Inside.now.walk.body.x,Inside.now.walk.body.z,Inside.now.walk.body.yaw]')
    # Hold each key until it has done its work. A busy computer draws few pictures a second, and you walk a little with each one.
    g.keyboard.down('ArrowUp')
    g.wait_for_function('([x,z])=>{const b=Inside.now.walk.body;return Math.abs(b.x-x)+Math.abs(b.z-z)>1}', arg=at[:2], timeout=20000)
    g.keyboard.up('ArrowUp')
    g.keyboard.down('ArrowLeft')
    g.wait_for_function('y=>Math.abs(Inside.now.walk.body.yaw-y)>.1', arg=at[2], timeout=20000)
    g.keyboard.up('ArrowLeft')
    check(True, 'arrow keys walk and turn')
    g.focus('.walk-next')
    g.keyboard.press('Enter')
    g.wait_for_function('Inside.now.card&&Inside.now.card.stop&&Inside.now.card.stop!=="lobby"')
    check(True, 'the Next button walks to the next place')

    # A power failure, from the first second to the last.
    g.evaluate('Inside.now.walk.visit("power","cut");setTimeout(()=>Inside.now.def.act("drill",Inside.now),600)')
    g.wait_for_function('document.querySelector(".in-note").textContent.includes("Street power is gone")')
    g.wait_for_function('document.querySelector(".in-note").textContent.includes("generators have the building")', timeout=40000)
    g.wait_for_function('document.querySelector(".in-note").textContent.includes("compressors start again")', timeout=60000)
    g.wait_for_function('Inside.now.st.drill==null', timeout=60000)
    check(True, 'the power failure drill runs to the end')

    # The two ways to see what the eye cannot.
    cut(g, 'cold')
    for name in ['See the air', 'Heat camera']:
        g.get_by_role('button', name=name, exact=True).click()
        check(g.get_by_role('button', name=name, exact=True).get_attribute('aria-pressed') == 'true', f'{name} turns on')
    g.wait_for_function('document.querySelector(".in-head").innerText.includes("Where you look")', timeout=10000)   # it reads a few times a second
    check(g.evaluate('!Inside.now.st.air&&!!Inside.now.over'), 'one at a time, and the camera reads the spot you look at')
    cut(g, 'lobby')
    check(g.evaluate('!Inside.now.over&&!document.querySelector(".in-scale")'), 'the camera goes away when you leave the hall')

    # Night at the lot line, then a chapter, then its own controls.
    cut(g, 'lot')
    g.get_by_role('button', name='Make it night').click()
    check(g.evaluate('Inside.now.st.night===true') and 'dBA' in g.inner_text('.inside'), 'night falls and the sound level is on the screen')
    g.evaluate('Inside.read("noise")')
    g.wait_for_selector('.dp')
    was = g.evaluate('JSON.stringify(Inside.now.own.d)')
    for tab in ['science', 'good', 'limits']:
        g.evaluate('t=>Deeper.now.go("noise",t)', tab)
        g.wait_for_timeout(500)
        assert g.locator('.dp').is_visible(), tab
    g.keyboard.press('Escape')
    g.wait_for_function('!window.Deeper.now')
    check(g.evaluate('JSON.stringify(Inside.now.d)') == was and g.evaluate('Inside.now.st.night===true'), 'closing the chapter gives back your own design and your night')

    # A phone: nothing wider than the screen, and the buttons are big enough for a thumb.
    for w in (320, 400):
        n = watch(b.new_context(viewport={'width': w, 'height': 780}, has_touch=True, is_mobile=True).new_page())
        inside(n, 'data?inside=lot')
        assert n.evaluate('document.documentElement.scrollWidth') <= w, w
        small = n.evaluate('''[...document.querySelectorAll(".inside button")].filter(b=>b.offsetParent&&!b.closest(".walk-sr")).map(b=>[b.textContent.trim()||b.getAttribute("aria-label")||b.className,b.getBoundingClientRect()]).filter(([,r])=>r.width&&(r.height<36||r.left<0||r.right>innerWidth+1)).map(([t,r])=>t+" "+Math.round(r.width)+"x"+Math.round(r.height))''')
        check(not small, f'{w} px: every button fits and can be pressed {small or ""}')

    # No 3D at all: the same walk in words.
    f = watch(b.new_context(viewport={'width': 1280, 'height': 800}).new_page())
    f.add_init_script('const G=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:G.call(this,t,...a)}')
    f.goto(f'{BASE}system.html#data')
    f.wait_for_function('window.Frostline&&window.Inside')
    f.click('.in-door')
    f.wait_for_selector('.in-text')
    t = f.inner_text('.in-text')
    check(f.locator('.in-text h3').count() > 14 and plain(t), 'without 3D the walk is there in words')
    f.click('.in-out')
    check(f.locator('.in-text').is_hidden(), 'and you can leave it')
    # The questions on the hospital walk, the first answer to each one, and what My record keeps of them.
    f.goto('about:blank')
    f.goto(f'{BASE}system.html#hospital')
    f.wait_for_function('window.Frostline&&window.Inside')
    f.click('.in-door')
    f.wait_for_selector('.in-text .hq')
    n = f.locator('.in-text .hq').count()
    for i in range(n):
        q = f.locator('.in-text .hq').nth(i)
        if q.locator('.hq-open').count() and q.locator('.hq-open').get_attribute('aria-expanded') != 'true':
            q.locator('.hq-open').click()
        for j in range(q.locator('[data-a]').count()):
            if not q.locator('.hq-a.done').count():
                q.locator(f'[data-a="{j}"]').click()
    kept = f.evaluate("Record.tries({kind:'walk',ref:'hospital'}).map(t=>[t.end>0,t.done,t.items.every(i=>i.ok===(i.tries===1))])")
    check(kept == [[True, n, True]] and n > 10, f'all {n} questions on the hospital walk are in My record')
    b.close()

# Chrome itself says so when a page asks for 3D and there is none.
bad = [e for e in bad if 'WebGL' not in e]
assert not bad, bad
print('Inside the buildings passed.')
