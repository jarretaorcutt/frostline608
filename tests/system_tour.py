"""Walk the guided tour of Design the System in a real browser.
Run: python tests/system_tour.py [http://127.0.0.1:8164/] [desk | phone | small | keys | widths:1/2 | widths:2/2] [shots=folder]   (no part means all of them)
Needs Playwright for Python and Chrome, with the site served at that address.
Playwright sets navigator.webdriver, so the tour never starts on its own here: the test opens it with ?tour and with the button."""
import sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8164/'
URL = BASE + 'system.html'
SHOTS = next((a[6:] for a in sys.argv[2:] if a.startswith('shots=')), None)
WANT = [a for a in sys.argv[2:] if not a.startswith('shots=')] or ['desk', 'phone', 'small', 'keys', 'widths:1/2', 'widths:2/2']
ARGS = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
bad = []


def check(ok, what):
    assert ok, what
    print('  ok', what)


def watch(page):
    page.on('pageerror', lambda e: bad.append(str(e)))
    page.on('console', lambda m: bad.append(m.text) if m.type == 'error' else None)
    return page


def no_overflow(page, where):
    w = page.evaluate('[document.documentElement.scrollWidth, innerWidth]')
    check(w[0] <= w[1], f'{where}: no sideways scroll ({w[0]} <= {w[1]})')


def card_ok(page, where):
    """The card is fully on screen and the highlighted element is not hidden behind it."""
    r = page.evaluate('''()=>{const c=document.querySelector('.tour-card').getBoundingClientRect(),h=document.querySelector('.tour-hole');const hr=h.getBoundingClientRect();
      return {c:[c.left,c.top,c.right,c.bottom],h:[hr.left,hr.top,hr.right,hr.bottom],hid:h.hidden,W:innerWidth,H:innerHeight}}''')
    c, W, H = r['c'], r['W'], r['H']
    check(c[0] >= 0 and c[1] >= 0 and c[2] <= W + 0.5 and c[3] <= H + 0.5, f'{where}: card on screen')
    check(not r['hid'] and r['h'][2] - r['h'][0] > 8 and r['h'][3] - r['h'][1] > 8, f'{where}: spotlight drawn')


def walk(page, building, label, shoot=False):
    page.goto('about:blank')
    page.goto(f'{URL}?tour#{building}')
    page.wait_for_function('window.FrostlineTour && FrostlineTour.open', timeout=20000)
    page.wait_for_timeout(5000)   # let the 3D settle
    check('tour' not in page.url, f'{label}: ?tour is dropped from the address once it starts')
    check(page.evaluate('document.activeElement.closest(".tour-card")!==null'), f'{label}: focus moves into the card')
    seen = []
    for n in range(14):
        step = page.evaluate('FrostlineTour.step')
        if step is None:
            break
        seen.append(step)
        page.wait_for_timeout(450)
        try:   # the spotlight is drawn with the 3D picture, and without a graphics chip that can take seconds
            page.wait_for_function('(()=>{const h=document.querySelector(".tour-hole"),r=h.getBoundingClientRect();return!h.hidden&&r.width>8&&r.height>8})()', timeout=12000)
        except Exception:
            pass   # card_ok says what is wrong
        card_ok(page, f'{label} {step}')
        no_overflow(page, f'{label} {step}')
        if shoot and SHOTS:
            page.screenshot(path=f'{SHOTS}/tour_{label}_{n + 1}_{step}.png')
        if step == 'slide':
            before = page.inner_text('.tour-card')
            check('Try it' in before, f'{label}: the slider step asks you to try it')
            page.click('.tour-try')
            check(page.evaluate('document.activeElement.type') == 'range', f'{label}: Try it puts focus on the slider')
            # Step away from whichever end the slider sits at.
            key = 'ArrowLeft' if page.evaluate('+document.activeElement.value >= +document.activeElement.max') else 'ArrowRight'
            page.keyboard.press(key)
            page.keyboard.press(key)
            page.wait_for_selector('.tour-ok:not([hidden])')
            check('Nice' in page.inner_text('.tour-ok'), f'{label}: moving the slider gets a reply')
            if shoot and SHOTS:
                page.screenshot(path=f'{SHOTS}/tour_{label}_{n + 1}_{step}_done.png')
            page.keyboard.press('Tab')
            check(page.evaluate('document.activeElement.closest(".tour-card")!==null'), f'{label}: Tab goes from the slider back to the card')
        page.click('.tour-next')
    check(not page.evaluate('FrostlineTour.open'), f'{label}: Finish closes the tour')
    check(page.query_selector('.tour') is None, f'{label}: the overlay is gone')
    return seen


with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', args=ARGS)
    for w, h, tag in [(1440, 900, 'desk'), (390, 844, 'phone')]:
        if tag not in WANT:
            continue
        print(f'{w}x{h}')
        g = watch(b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=1))
        house = walk(g, 'house', f'{tag}-house', shoot=True)
        check(house[:4] == ['sites', 'view', 'layers', 'slide'] and {'weather', 'test', 'link', 'calls'} <= set(house) and 'place' not in house, f'{tag}: the house tour has {len(house)} steps: {house}')
        check(7 <= len(house) <= 10, f'{tag}: 7 to 10 steps')
        check(g.evaluate('Frostline.S.tab') == 'design', f'{tag}: the tour goes back to the tab you were on')
        data = walk(g, 'data', f'{tag}-data', shoot=True)
        check('place' in data and 'power' in data and len(data) <= 10, f'{tag}: the data center adds a place and its power: {data}')
        mine = walk(g, 'mine', f'{tag}-mine', shoot=tag == 'desk')
        check('slide' in mine and 'test' in mine, f'{tag}: the mine tour works too: {mine}')
        g.close()

    if 'small' in WANT:
        print('320x640, with reduced motion')
        g = watch(b.new_page(viewport={'width': 320, 'height': 640}, device_scale_factor=1, reduced_motion='reduce'))
        small = walk(g, 'house', 'small-house', shoot=True)
        check(small[:4] == ['sites', 'view', 'layers', 'slide'] and {'weather', 'test', 'link', 'calls'} <= set(small) and 'place' not in small and 7 <= len(small) <= 10, f'a small phone gets the same steps: {small}')
        g.close()

    if 'keys' in WANT:
        print('Keyboard, Escape and the button')
        g = watch(b.new_page(viewport={'width': 1440, 'height': 900}))
        g.goto(URL + '#house')
        g.wait_for_function('window.FrostlineTour')
        g.wait_for_timeout(3000)
        check(not g.evaluate('FrostlineTour.open'), 'a test browser never starts the tour by itself')
        g.focus('.tour-go')
        g.keyboard.press('Enter')
        g.wait_for_function('FrostlineTour.open')
        check(g.evaluate('document.activeElement.className') == 'tour-next', 'the button opens it with focus on Next')
        for _ in range(4):   # Skip, Next, Skip, Next
            g.keyboard.press('Tab')
            check(g.evaluate('document.activeElement.closest(".tour-card")!==null'), 'Tab stays in the card')
        g.keyboard.press('Enter')
        check(g.evaluate('FrostlineTour.step') == 'view', 'Enter on Next goes to the next step')
        g.wait_for_function("document.getElementById('tour-say').textContent!==''")   # the words come a moment after the step
        check(g.inner_text('#tour-say') != '', 'each step is announced')
        g.keyboard.press('Escape')
        check(not g.evaluate('FrostlineTour.open'), 'Escape closes it')
        check(g.evaluate('document.activeElement.classList.contains("tour-go")'), 'focus goes back to the button')
        g.evaluate("localStorage.removeItem('frostline-tour-seen')")
        g.goto(URL + '#house?lesson=airflow')
        g.wait_for_timeout(1800)
        check(not g.evaluate('FrostlineTour.open'), 'a lesson link opens straight to the work')
        g.goto(URL + '#school?tour=1')
        g.wait_for_function('window.FrostlineTour && FrostlineTour.open', timeout=20000)
        check(g.evaluate('Frostline.S.at') == 'school' and g.url.endswith('#school'), '#school?tour=1 opens the school and the tour')
        g.keyboard.press('Escape')
        check(g.evaluate("localStorage.getItem('frostline-tour-seen')") == '1', 'the tour remembers it was seen')
        # The helper beside a design choice.
        g.hover('#p-design .slide')
        g.wait_for_selector('#tour-tip:not([hidden])')
        check(len(g.inner_text('#tour-tip')) > 20, 'hovering a slider shows a one-line helper')
        g.mouse.move(5, 500)
        g.wait_for_timeout(300)
        check(g.is_hidden('#tour-tip'), 'the helper goes away')
        g.close()

    if any(x.startswith('widths') for x in WANT):
        print('The button is never covered')
        sizes = [(320, 640), (390, 844), (900, 800), (1000, 800), (1180, 820), (1280, 800), (1440, 900), (1600, 900)]
        for w, h in [x for k in (1, 2) if f'widths:{k}/2' in WANT for x in sizes[k - 1::2]]:
            g = watch(b.new_page(viewport={'width': w, 'height': h}))
            for where in ['house', 'data', 'mine', 'all']:
                g.goto('about:blank')
                g.goto(f'{URL}#{where}')
                g.wait_for_function('window.FrostlineTour')
                g.wait_for_timeout(600)
                hit = g.evaluate('''()=>{const b=document.querySelector('.tour-go'),r=b.getBoundingClientRect(),pts=[[r.left+3,r.top+r.height/2],[r.right-3,r.top+r.height/2],[r.left+r.width/2,r.top+3],[r.left+r.width/2,r.bottom-3]];
                  const h=document.createRange();h.selectNodeContents(document.querySelector('#title'));const others=[h.getBoundingClientRect(),...[...document.querySelectorAll('.look,.sites,.layers,.weather')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect())],cross=others.some(o=>o.left<r.right&&r.left<o.right&&o.top<r.bottom&&r.top<o.bottom);
                  return {mine:pts.every(([x,y])=>b.contains(document.elementFromPoint(x,y))),cross,inside:r.left>=0&&r.right<=innerWidth&&r.top>=0}}''')
                check(hit['mine'] and not hit['cross'] and hit['inside'], f'{w}px {where}: the tour button is clear')
            no_overflow(g, f'{w}px')
            g.close()

    b.close()

check(not bad, 'no console errors' + ('' if not bad else ': ' + ' | '.join(bad[:5])))
print('All tour checks passed.')
