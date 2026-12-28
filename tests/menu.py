"""Browser test of the menu: the bar on every kind of page, the six drop-downs and everything in them, the marks, keys, a phone, no scripts, another language, the search and the town in it, a press that comes too early, and that nothing is drawn behind it.

Serve the site folder, then run:  python tests/menu.py http://127.0.0.1:8111/
Only some parts:                  python tests/menu.py http://127.0.0.1:8111/ keys phone
Parts: bar open all same marks go own keys names phone plain words calm exact seams town early rest typing lost large given picks walked
Needs Playwright for Python and Chrome.
"""
import json
import re
import sys
from collections import Counter
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
ROOT = Path(__file__).resolve().parents[1]
STILL = '?rigq=-2&rush'   # The 3D pages draw nothing here.
FLAT = ['index.html', 'course.html', 'practice.html', 'build.html', 'inside.html', 'library.html', 'instructor.html', 'class.html', 'paper.html', 'report.html', 'data-center.html', 'map.html', '404.html']
FULL = ['course/cycle.html', 'bench.html', 'exam.html', 'faults.html', 'simulator.html', 'system.html', 'design.html']
VIEWS = ['learn', 'pass', 'teach', 'design', 'build', 'safety']
SIZES = [(1366, 768), (768, 1024), (390, 844)]
text = (ROOT / 'menu.data.js').read_text('utf8')
DATA = json.JSONDecoder().raw_decode(text[text.index('{'):])[0]
WAYS = {w['id']: w for w in DATA['ways']}
PATH = [h for s in WAYS['learn']['sec'] for h in s['l'] if h.startswith('course/')]   # The 25 lessons in order.
SLUG = {h: h[7:-5] for h in PATH}

# A made-up student. Each try: what it is about, how many questions, which were wrong, and where they stopped if they did not finish.
MAKE = r'''tries=>{localStorage.clear();for(const t of tries){const a=Record.begin({kind:t.kind||'lesson',ref:t.ref,title:t.title||t.ref,of:t.of||13});for(let i=0;i<(t.did??t.of??13);i++)a.answer({id:(t.id||t.ref)+'/s'+i,ok:!(t.bad||[]).includes(i),tries:1});if(t.place)a.place(t.place);if(!t.open)a.end()}
 const o={};for(let i=0;i<localStorage.length;i++)o[localStorage.key(i)]=localStorage.getItem(localStorage.key(i));return o}'''
LEARNED = [{'ref': 'heat', 'of': 14, 'bad': [3]}, {'ref': 'cycle'}, {'ref': 'superheat', 'of': 11}, {'ref': 'recovery', 'bad': [8, 9, 10, 11, 12]}, {'ref': 'charging', 'did': 4, 'place': {'step': 4}, 'open': True}]


def dash(t):
    return re.sub(r'[^a-z0-9]+', '-', re.sub(r"<[^>]+>|['’]", '', t.lower()).replace('&amp;', 'and')).strip('-')


class Test:
    def __init__(self, browser):
        self.browser, self.errors, self.outside = browser, [], []

    def page(self, w=1366, h=768, tries=(), **more):
        """A new browser window with a student in it."""
        c = self.browser.new_context(viewport={'width': w, 'height': h}, is_mobile=w < 700, has_touch=w < 700, **more)
        if tries:
            q = c.new_page()
            q.goto(BASE + 'report.html')
            q.evaluate(MAKE, list(tries))
            q.close()
        q = c.new_page()
        q.on('pageerror', lambda e: self.errors.append(f'{q.url}: {e}'))
        q.on('console', lambda m: self.errors.append(f'{q.url}: {m.text}') if m.type == 'error' and 'net::ERR_ABORTED' not in m.text else None)
        q.on('request', lambda r: self.outside.append(r.url) if not r.url.startswith((BASE, 'data:', 'blob:')) else None)
        return q

    def go(self, q, name):
        head, _, tail = name.partition('#')
        q.goto(BASE + head + STILL + ('#' + tail if tail else ''))
        q.wait_for_function('window.Menu')

    def slow(self, q):
        """From now on every file takes half a second and more."""
        c = q.context.new_cdp_session(q)
        c.send('Network.enable')
        c.send('Network.emulateNetworkConditions', {'offline': False, 'latency': 500, 'downloadThroughput': 400_000, 'uploadThroughput': 100_000})

    def open(self, q, view):
        q.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
        q.evaluate('v=>Menu.open(v)', view)
        self.shown(q, view)

    def press(self, q, spot, finger=False):
        """A real press at a place on the screen. locator.tap() may scroll the page first, and that is what we are looking for."""
        b = spot.bounding_box()
        (q.touchscreen.tap if finger else q.mouse.click)(b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)

    def shown(self, q, view):
        try:
            q.wait_for_function('v=>Menu.view===v&&!Menu.panel.hidden', arg=view)
        except Exception:
            raise AssertionError((q.url, view, 'did not open', q.evaluate("[Menu.view,scrollY,innerWidth]"))) from None


# What has the focus, also inside the panel: [its words, where it is].
AT = r'''()=>{let a=document.activeElement;while(a?.shadowRoot?.activeElement)a=a.shadowRoot.activeElement;
 const c=a.cloneNode(true);for(const x of c.querySelectorAll('[aria-hidden]'))x.remove();
 return[(a.getAttribute('aria-label')||c.textContent||'').replace(/\s+/g,' ').trim(),document.querySelector('.mn').contains(a)?'bar':a.getRootNode()!==document?'panel':a===document.body?'body':'page']}'''


def bar(t):
    """Every kind of page, from a wide screen to a small phone: nothing in the bar overlaps, leaves the screen or is too small for a thumb."""
    for name in ['index.html', 'report.html', '404.html', *FULL]:
        q = t.page(1440, 800, tries=LEARNED)
        t.go(q, name)
        for w in (1920, 1520, 1480, 1440, 1420, 1366, 1352, 1280, 1276, 1200, 1070, 1024, 980, 900, 768, 761, 760, 414, 390, 360, 339, 320):
            q.set_viewport_size({'width': w, 'height': 800})
            q.wait_for_timeout(40)
            if name == 'design.html':   # It has a bar of its own, with a Menu link in it.
                bad = q.evaluate("(()=>{const l=[...document.querySelectorAll('.mnDock')].filter(a=>a.getClientRects().length).map(a=>a.getBoundingClientRect());return l.length&&l.every(b=>b.height>=44&&b.width>=44&&b.left>=0&&b.right<=innerWidth)?[]:[l.length]})()")
            else:
                bad = q.evaluate(r'''()=>{const l=[...document.querySelectorAll('.mn :is(a,button,.mnAt)')].filter(a=>a.getClientRects().length&&!a.parentElement.closest('.mn a')).map(a=>[a.className||a.textContent,a.getBoundingClientRect()]).sort((a,b)=>a[1].left-b[1].left),out=[];
                 l.forEach(([n,b],i)=>{if((b.height<44||b.width<44)&&n!=='mnAt')out.push(n+' '+Math.round(b.width)+'x'+Math.round(b.height));if(b.right>innerWidth+.5||b.left<-.5)out.push(n+' is off the screen');if(i&&b.left<l[i-1][1].right-.5)out.push(n+' is on top of '+l[i-1][0])});
                 for(const b of document.querySelectorAll('.mn nav b'))if(b.getClientRects().length&&b.scrollWidth>b.clientWidth+1)out.push('cut off: '+b.textContent);return out}''')
            assert not bad, (name, w, bad)
            assert q.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0 or name in ('design.html', 'simulator.html'), (name, w)
        q.context.close()
    return 'the bar fits on 10 kinds of pages at 22 widths'


def open_(t):
    """The mouse. Each of the six drop-downs opens under its name on each kind of page, inside the window. The page behind stays where it is, and all the ways out work."""
    for name in ['index.html', 'report.html', 'safety.html', 'course/con-falls.html', *FULL]:
        q = t.page(tries=LEARNED)
        t.go(q, name)
        if name == 'design.html':   # The first visit starts in a dialog. The dialog steps aside for the menu and comes back.
            q.locator('#choose .mnDock').click()
            t.shown(q, 'design')
            assert not q.evaluate("document.querySelector('#choose').open") and q.locator('.mn').is_visible()
            q.keyboard.press('Escape')
            assert q.evaluate("Menu.view===''&&document.querySelector('#choose').open&&document.activeElement.matches('#choose .mnDock')")
            q.click('#closeChoose')
            q.locator('.mnDock:visible').first.click()
            t.shown(q, 'design')
            q.locator('.mn nav a').first.click()
            t.shown(q, 'learn')
            q.keyboard.press('Escape')
            assert not q.locator('.mn').is_visible() and q.evaluate("document.activeElement.className") == 'mnDock'
            q.context.close()
            continue
        q.wait_for_load_state('load')
        q.evaluate('scrollTo(0,420)' if name != 'simulator.html' else 'scrollTo(0,0)')
        q.wait_for_timeout(80)
        top = q.evaluate('scrollY')
        for view in VIEWS:
            opener = q.locator(f'.mn nav [data-view={view}]').first
            t.press(q, opener)
            t.shown(q, view)
            assert opener.get_attribute('aria-expanded') == 'true' and opener.get_attribute('role') == 'button', (name, view)
            box, bar_, at = (q.evaluate(f"(b=>[b.left,b.top,b.right,b.bottom])({e}.getBoundingClientRect())") for e in ("Menu.panel.querySelector('.mnDrop')", "document.querySelector('.mn')", f"document.querySelector('.mn nav [data-view={view}]')"))
            assert box[0] >= 0 and box[2] <= 1366 and box[3] <= 768 and abs(box[1] - bar_[3]) < 2, (name, view, 'inside the window, right under the bar', box, bar_)
            assert box[0] <= at[0] and box[2] >= at[2] - 1, (name, view, 'under its own name', box, at)
            assert q.locator('.mnHome').get_attribute('href').split('/')[-1] == WAYS[view]['h'], (name, view)
            assert not q.evaluate("[...document.body.children].some(e=>e.classList.contains('mnGone'))"), (name, view, 'the page stays')
            q.keyboard.press('Escape')
            assert q.evaluate("Menu.view===''&&Menu.panel.hidden"), (name, view)
            assert opener.get_attribute('aria-expanded') == 'false' and opener.evaluate('e=>e===document.activeElement'), (name, view, 'the focus goes back')
            assert q.evaluate('scrollY') == top, (name, view, 'the page did not move')
        if name == 'index.html':   # The other ways out, and from one name to the next.
            learn, build = q.locator('.mn nav [data-view=learn]'), q.locator('.mn nav [data-view=build]')
            learn.click()
            t.shown(q, 'learn')
            learn.click()
            assert q.evaluate("Menu.view") == '', 'pressed again, it closes'
            learn.hover()
            q.wait_for_timeout(300)
            assert q.evaluate("Menu.view") == '', 'a pointer alone opens nothing'
            learn.click()
            t.shown(q, 'learn')
            build.hover()
            t.shown(q, 'build')
            q.mouse.click(30, 700)
            assert q.evaluate("Menu.view") == '', 'a press on the page closes it'
        q.context.close()
    # The simulator: the bar is on the title screen, and in the lab there is a Menu link.
    q = t.page()
    t.go(q, 'simulator.html')
    q.locator('.mn nav [data-view=learn]').first.click()
    t.shown(q, 'learn')
    q.keyboard.press('Escape')
    assert q.evaluate("!!document.querySelector('.mn').closest('#startScreen,#opening')"), 'the bar is back on the title screen'
    q.get_by_role('button', name='Start service call').click()
    q.locator('.mnDock:visible').first.click()
    t.shown(q, 'learn')
    assert q.locator('.mn').is_visible()
    q.keyboard.press('Escape')
    assert q.evaluate("document.activeElement.className").startswith('mnDock')
    q.context.close()
    return f'six drop-downs open and close on {len(FULL) + 4} kinds of pages'


def all_(t):
    """Everything is in the menu, one press away: each section shows its pages, each page what is under it, and pointing is enough. The same on a phone, by pressing."""
    q = t.page()
    t.go(q, 'library.html')
    seen, deep = set(), 0
    links = lambda col: [h.removeprefix(BASE) for h in q.evaluate("c=>[...Menu.panel.querySelectorAll(`[data-col=\"${c}\"] a`)].filter(a=>a.getClientRects().length).map(a=>a.href)", col)]
    for view, w in WAYS.items():
        t.open(q, view)
        tabs = q.locator('.mnSec').count()
        assert tabs in (0, len(w['sec']))
        for i, s in enumerate(w['sec']):
            if tabs:
                q.locator('.mnSec').nth(i).click()
            here = links('1' if tabs else '0')
            assert [h for h in here if h in s['l']] == s['l'], (view, s['t'], here)
            seen |= set(s['l'])
            for h in s['l']:
                p = DATA['pages'][h]
                n = len(p.get('st') or p.get('k') or [])
                b = q.locator(f'[data-do=kids][data-for="{h}"]')
                assert b.count() == bool(n), (view, h, 'an arrow when there is more under it')
                if n:
                    q.evaluate("h=>Menu.panel.querySelector(`[data-do=kids][data-for=\"${CSS.escape(h)}\"]`).click()", h)
                    under = links('2')
                    assert len(under) == n and len(set(under)) == n, (view, h, len(under), n)
                    if p.get('st'):
                        assert all(u.startswith(h + '#') for u in under), (h, under[:3])
                    deep += n
    assert seen == set(DATA['pages']), set(DATA['pages']) - seen
    # Pointing at a section and at a page opens the list beside it.
    t.open(q, 'learn')
    q.locator('.mnSec').nth(2).hover()
    q.wait_for_function("t=>Menu.panel.querySelector('[data-col=\"1\"] h3').textContent===t", arg=WAYS['learn']['sec'][2]['t'])
    third = WAYS['learn']['sec'][2]['l'][2]
    q.locator(f'.mnRow[data-row="{third}"] a').hover()
    q.wait_for_function("h=>Menu.panel.querySelector('[data-col=\"2\"]').dataset.of===h", arg=third)
    step = q.locator('[data-col="2"] a').nth(4)
    to = step.evaluate('a=>a.href').removeprefix(BASE)
    step.click()
    q.wait_for_url('**/' + to)
    q.wait_for_function('window.Menu?.here().step===5', timeout=60_000)
    q.context.close()
    return f'{len(seen)} pages and {deep} steps, rooms, calls, topics and lessons under them'


SAME = r'''()=>{const P=['display','position','width','height','marginTop','marginLeft','marginRight','paddingLeft','paddingRight','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','backgroundColor','textDecorationLine','textTransform','opacity','visibility','borderRadius','boxShadow'];
 const out={};for(const e of document.querySelectorAll('.mn a,.mn button,.mn b,.mn small,.mn svg,.mn img,.mn nav')){if(!e.getClientRects().length||e.closest('.mnAt'))continue;const c=getComputedStyle(e),k=(e.closest('a,button,nav')?.className||e.closest('a')?.dataset.view||'nav')+' '+e.tagName+(e.className.baseVal??e.className);if(!e.childElementCount&&!e.textContent&&!/svg|img/i.test(e.tagName))continue;out[k]=P.map(p=>p+': '+c[p])}
 return out}'''


SEARCH = r'''()=>{const P=['display','position','marginTop','marginBottom','marginLeft','marginRight','paddingTop','paddingBottom','paddingLeft','paddingRight','fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','textAlign','color','backgroundColor','textDecorationLine','textTransform','borderRadius','borderTopWidth','listStyleType'],out={};
 const k=e=>e.tagName+'.'+(e.className.baseVal??e.className);for(const e of document.querySelectorAll('.fdBox,.fdBox *')){const c=getComputedStyle(e);(out[k(e.parentElement)+' > '+k(e)]??=[]).push(P.map(p=>p+':'+c[p]).join('; '))}return out}'''


def same(t):
    """The bar and the search look the same on every page: no page's own rules reach into them. The panel has a shadow root for that."""
    found = None
    for name in ['report.html', *[p for p in FLAT if p != 'report.html'], *FULL]:
        q = t.page(1366, 800, reduced_motion='reduce')
        t.go(q, name)
        q.wait_for_function("document.fonts.status==='loaded'")
        q.evaluate("Menu.find(document.querySelector('.mnFind')||document.querySelector('.mnDock'),'txv')")
        q.wait_for_function("window.Find?.on&&Find.list&&document.querySelector('.fdPane h2')?.textContent.startsWith('Thermostatic')&&[...document.querySelectorAll('.fdBox img')].every(i=>i.complete)")
        q.wait_for_timeout(250)   # the end of the list is drawn a moment later
        got = q.evaluate(SEARCH)
        found = found or got
        assert len(got.keys() & found.keys()) > 60, (name, 'the search has other parts', len(got), len(found))
        bad = [(k, [w for w in b.split('; ') if w not in found[k][0]]) for k in found for b in got.get(k, []) if b not in found[k]]   # In a lesson the search finds other rows, so what counts is how each kind of part looks.
        assert not bad, (name, 'a rule of the page reaches into the search', bad[:6])
        q.context.close()
    n = 0
    for w in (1366, 768, 390):
        first = None
        for name in ['report.html', *[p for p in FLAT if p != 'report.html'], *FULL]:
            q = t.page(w, 800, tries=LEARNED, reduced_motion='reduce')
            t.go(q, name)
            q.wait_for_function("document.fonts.status==='loaded'")
            q.wait_for_function("document.querySelector('.mnGo b').textContent.startsWith('Charging')")
            got = q.evaluate(SAME)
            first = first or got
            for k, look in first.items():
                if k in got and 'mnLogo' not in k:   # The home page and the 404 page have a wider logo on a phone.
                    ways = k.startswith('nav') or any(v in k for v in VIEWS) or 'mnGo' in k   # The way this page belongs to is brighter. Keep going takes the room that is left.
                    bad = [f'{a} -> {b}' for a, b in zip(look, got[k]) if a != b and not (ways and a.startswith(('color', 'width', 'marginRight'))) and not (w < 700 and a.startswith(('width', 'marginRight')))]
                    assert not bad, (name, w, k, bad)
            n += 1
            q.context.close()
    return f'the bar looks the same on {n // 3} pages at 3 sizes, and the search on {len(FLAT) + len(FULL)}'


def marks(t):
    """What the menu knows about a student: a tick on what is done, half a ring on what is open, and it opens where they are."""
    q = t.page()
    t.go(q, 'index.html')
    assert q.locator('.mnGo').inner_text().split('\n')[0] == 'Start here' and q.locator('.mnGo').get_attribute('href').endswith('course/heat.html')
    t.open(q, 'learn')
    q.wait_for_function('window.Tally&&window.Catalog')
    q.wait_for_timeout(150)
    assert q.locator('.mnDone,.mnHalf').count() == 0, 'a first visit has no marks'
    q.context.close()
    q = t.page(tries=[*LEARNED, {'ref': 'con-falls', 'of': 12}])
    t.go(q, 'index.html')
    t.open(q, 'learn')
    q.wait_for_selector('.mnDone', state='attached')
    ok = "s=>[...Menu.panel.querySelectorAll('.mnRow')].filter(r=>r.querySelector(s)).map(r=>r.dataset.row)"
    assert q.evaluate(ok, '.mnDone') == ['course/heat.html', 'course/cycle.html', 'course/superheat.html'], q.evaluate(ok, '.mnDone')
    q.locator('.mnSec').nth(2).click()
    assert q.evaluate(ok, '.mnDone') == ['course/recovery.html'] and q.evaluate(ok, '.mnHalf') == ['course/charging.html']
    t.open(q, 'safety')
    assert q.locator('[data-col="2"] .mnDone').count() == 1, 'the safety lessons have marks too'
    q.context.close()
    # You are here, down to the step, and it moves while they work.
    for h, view in (('course/airflow.html', 'learn'), ('course/con-dig.html', 'safety')):
        q = t.page(tries=LEARNED)
        t.go(q, h)
        q.evaluate("document.dispatchEvent(new CustomEvent('play:step',{detail:{step:6,id:'x'}}))")
        t.open(q, view)
        here = q.evaluate("[...Menu.panel.querySelectorAll('[aria-current=page]')].map(a=>a.href)")
        here = [h.removeprefix(BASE) for h in here]
        assert len(here) == 2 and here[0] == h and here[1].startswith(h + '#'), here
        assert q.evaluate("[...Menu.panel.querySelectorAll('.mnKids a')].findIndex(a=>a.matches('[aria-current]'))") == 6
        assert q.locator(f'.mn nav a[aria-current]').get_attribute('data-view') == view
        q.set_viewport_size({'width': 390, 'height': 800})
        assert f'step 7 of {DATA["pages"][h]["n"]}' in q.locator('.mnAt small').inner_text(), q.locator('.mnAt small').inner_text()
        q.context.close()
    # After a lesson of a course comes the next one of the same course.
    q = t.page()
    c = DATA['pages']['safety.html#gi10']['k']
    t.go(q, 'course/%s.html' % c[1])
    q.goto(BASE + f'course/{c[1]}.html?for=gi10&rush&rigq=-2')
    q.wait_for_function("window.Menu&&window.MenuData")
    assert q.evaluate('Menu.go().h') == f'course/{c[2]}.html?for=gi10', q.evaluate('Menu.go()')
    q.context.close()
    # All done: the mock exam is next, and nothing says start here.
    q = t.page(tries=[{'ref': SLUG[h], 'of': 5} for h in PATH])
    t.go(q, 'index.html')
    assert 'All lessons done' in q.locator('.mnGo').inner_text() and q.locator('.mnGo').get_attribute('href').endswith('exam.html#exam')
    q.context.close()
    # A broken or old record never breaks the menu.
    q = t.page()
    q.add_init_script("localStorage.setItem('frostline-try-x','{');localStorage.setItem('frostline-try-y',JSON.stringify({id:'y',kind:'lesson',ref:'gone',of:9,items:[{id:'gone/a',ok:true}],start:1}))")
    t.go(q, 'course.html')
    for view in VIEWS:
        t.open(q, view)
        assert q.locator('.mnPanel a').count() > 5
    q.context.close()
    return 'a first visit, half way, here, the next lesson of a course, all done and a broken record'


def go(t):
    """Keep going opens the exact place where they stopped, whatever it was."""
    for one, want in [
        ({'ref': 'superheat', 'of': 11, 'did': 4, 'place': {'step': 4}}, 'course/superheat.html#' + dash(DATA['pages']['course/superheat.html']['st'][4])),
        ({'kind': 'bench', 'ref': 'bench-evacuate', 'of': 12, 'did': 3}, 'bench.html#evacuate'),
        ({'kind': 'fault', 'ref': 'call', 'title': 'Service call 103', 'of': 3, 'did': 0, 'place': {'call': 103, 'checks': 2}}, 'faults.html?call=103'),
        ({'kind': 'lab', 'ref': 'inspect', 'of': 5, 'did': 1}, 'design.html#inspect'),
    ]:
        q = t.page(tries=[{'ref': 'heat', 'of': 14}, {**one, 'open': True}])
        t.go(q, 'library.html')
        q.wait_for_function('window.MenuData')
        q.locator('.mn').hover()
        q.wait_for_function('window.Tally&&window.Catalog')
        q.wait_for_timeout(120)
        got = q.locator('.mnGo').evaluate('a=>a.href').removeprefix(BASE)
        assert got == want, (one, got)
        assert q.locator('.mnGo small').inner_text().startswith('Keep going'), one
        q.locator('.mnGo').click()
        q.wait_for_url(BASE + want)
        q.wait_for_function('window.Menu')
        if want.startswith('course/'):   # The lesson itself opens on that step.
            q.wait_for_function("Menu.here().step===5", timeout=60_000)
        q.context.close()
    # On the page they stopped on, the bar offers the next lesson, not this one.
    q = t.page(tries=[{'ref': 'heat', 'of': 14, 'did': 3, 'place': {'step': 3}, 'open': True}])
    t.go(q, 'course/heat.html')
    assert q.locator('.mnGo').get_attribute('href').endswith('course/cycle.html') and q.locator('.mnGo small').inner_text() == 'Next lesson'
    q.context.close()
    return 'a lesson, the bench, a service call and a lab open where they stopped'


def own(t):
    """A page has buttons and marks of its own. The menu writes its words only on what is the menu's, and a press on a button of the page does what the page says."""
    q = t.page(tries=LEARNED)
    words = "[...document.querySelectorAll('main button,main a,.top button')].map(b=>b.textContent.trim()).filter(s=>/^(Keep going|Next lesson)/.test(s))"
    for name in ('system.html', 'simulator.html', 'course.html'):
        t.go(q, name)
        q.wait_for_timeout(400)
        said = q.evaluate(words)
        assert len(said) <= (name == 'course.html'), (name, said)   # the page of all lessons has one card for it
        if name == 'system.html':
            assert q.locator('.top [data-go] b').all_text_contents()[:4] == ['House', 'School', 'Data center', 'Main Street']
    t.go(q, 'class.html')
    box = q.locator('label.it:visible').first
    box.scroll_into_view_if_needed()
    box.click()
    q.wait_for_timeout(300)
    assert box.locator('input').is_checked() and not q.evaluate('!!window.Find?.on||Menu.view'), 'class.html: a press on a piece of work'
    t.go(q, 'design.html')
    q.locator('#closeChoose').click()
    q.evaluate("document.querySelector('[data-find]')?.click()")
    q.wait_for_timeout(300)
    assert not q.evaluate('!!window.Find?.on||Menu.view'), 'design.html: a press on something the check found'
    q.context.close()
    return 'the buttons of five pages keep their names and do their own work'


def keys(t):
    """No mouse at all."""
    q = t.page(tries=LEARNED)
    t.go(q, 'library.html')
    at = lambda: q.evaluate(AT)
    q.locator('.mn nav [data-view=learn]').focus()
    q.keyboard.press('ArrowRight')
    assert at()[0].startswith('608 Practice') and at()[1] == 'bar', at()
    q.keyboard.press('ArrowLeft')
    q.keyboard.press('ArrowLeft')
    assert at()[0].startswith('Safety Center'), 'around the end'
    q.keyboard.press('ArrowRight')
    q.keyboard.press('Space')
    t.shown(q, 'learn')
    assert at()[1] == 'bar', 'the name keeps the focus, and a reader says that it is open'
    q.keyboard.press('ArrowDown')
    assert at() == ['All 25 lessons', 'panel'], at()
    q.keyboard.press('Shift+Tab')
    assert at()[0].startswith('Learn') and at()[1] == 'bar', at()
    q.keyboard.press('Tab')
    q.keyboard.press('ArrowDown')
    q.keyboard.press('ArrowDown')
    assert at()[0] == WAYS['learn']['sec'][1]['t'] or at()[0] == WAYS['learn']['sec'][0]['t'], at()
    name = at()[0]
    q.keyboard.press('ArrowRight')
    sec = next(s for s in WAYS['learn']['sec'] if s['t'] == name)
    assert at()[0] == DATA['pages'][sec['l'][0]]['t'], ('into the pages of ' + name, at())
    q.keyboard.press('ArrowDown')
    q.keyboard.press('ArrowRight')
    assert at()[0].endswith(DATA['pages'][sec['l'][1]]['st'][0]), ('into the steps', at())
    q.keyboard.press('End')
    seen = "(()=>{const a=document.activeElement.shadowRoot.activeElement,b=a.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight+.5&&getComputedStyle(a).outlineStyle!=='none'})()"
    assert at()[0].endswith(DATA['pages'][sec['l'][1]]['st'][-1]) and q.evaluate(seen), 'what has the focus is on the screen, with a ring around it'
    q.keyboard.press('ArrowLeft')
    assert at()[0] == DATA['pages'][sec['l'][1]]['t'], at()
    q.keyboard.press('ArrowLeft')
    assert at()[0] == name, at()
    q.keyboard.press('ArrowLeft')
    assert at()[1] == 'bar' and q.evaluate('Menu.view') == 'learn', at()
    q.keyboard.press('ArrowRight')
    t.shown(q, 'pass')
    # Tab goes through all of the list, then on to the next name, and the list closes.
    has = q.evaluate("[...Menu.panel.querySelectorAll('a[href],button')].filter(e=>e.getClientRects().length).length")
    n = 0
    for _ in range(120):
        q.keyboard.press('Tab')
        if at()[1] != 'panel':
            break
        n += 1
    assert n == has and at()[0].startswith('Teach') and q.evaluate("Menu.view") == '', (n, has, at())
    q.keyboard.press('ArrowDown')
    t.shown(q, 'teach')
    q.keyboard.press('Escape')
    assert q.evaluate("Menu.view") == '' and at()[0].startswith('Teach'), at()
    # Enter goes there.
    q.locator('.mn nav [data-view=learn]').focus()
    q.keyboard.press('ArrowDown')
    t.shown(q, 'learn')
    q.locator('.mnSec').first.click()
    q.locator('[data-col="1"] a').nth(2).focus()
    q.keyboard.press('Enter')
    q.wait_for_url(BASE + PATH[2] + '*')
    q.context.close()

    # A lesson listens to the arrows too. Not while they are in the menu.
    q = t.page()
    t.go(q, 'course/cycle.html')
    q.evaluate("window.heard=0;document.addEventListener('keydown',()=>heard++)")
    t.open(q, 'learn')
    q.locator('.mnRow a').first.focus()
    for k in ('ArrowDown', 'ArrowRight', 'Escape'):
        q.keyboard.press(k)
    assert q.evaluate('heard') == 0
    q.context.close()
    return 'arrows, End, Tab, Space, Enter and Escape'


def names(t):
    """What a screen reader says: every link, button and list has a name, and the headings go down one at a time."""
    for w in (1366, 390):
        q = t.page(w, 800, tries=LEARNED)
        t.go(q, 'course/cycle.html')
        ax = q.context.new_cdp_session(q)
        for view in ['', *VIEWS]:
            if view:
                t.open(q, view)
            nodes = [n for n in ax.send('Accessibility.getFullAXTree')['nodes'] if not n.get('ignored')]
            say = lambda n, k: (n.get(k) or {}).get('value') or ''
            bad = [(say(n, 'role'), n['nodeId']) for n in nodes if say(n, 'role') in ('link', 'button', 'combobox', 'navigation', 'region', 'checkbox', 'DisclosureTriangle') and not str(say(n, 'name')).strip()]
            assert not bad, (w, view, bad)
            if view:
                regions = [say(n, 'name') for n in nodes if say(n, 'role') == 'region']
                assert WAYS[view]['t'] in regions, regions
                if w == 390:
                    assert not [n for n in nodes if say(n, 'role') == 'main'], 'the page behind is out of the way'
                levels = q.evaluate("[...Menu.panel.querySelectorAll('h2,h3,h4')].filter(h=>!h.closest('[aria-hidden]')).map(h=>+h.tagName[1])")
                assert levels and all(b - a <= 1 for a, b in zip(levels, levels[1:])), levels
        q.context.close()
    return 'every link and button has a name in every view'


SHIFT = "window.moved=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)moved.push([e.value,...e.sources.map(s=>s.node?.nodeName+'.'+(s.node?.className||''))])}).observe({type:'layout-shift',buffered:false})"


def phone(t):
    """A phone: one button, six names that open in place, and a page that never moves under a finger."""
    for w, h in ((390, 844), (320, 568)):
        q = t.page(w, h, tries=LEARNED)
        t.go(q, 'course/heat.html')
        q.wait_for_load_state('load')
        q.wait_for_function('window.MenuData')
        q.evaluate("scrollTo(0,900)")
        q.wait_for_function("document.querySelector('.mn').getBoundingClientRect().bottom<=0", timeout=3000)   # reading down, the bar steps aside
        # The card of the step gets shorter while it settles, and the browser moves the page to keep the place. That is not reading up.
        q.evaluate("()=>new Promise(done=>{let y=-1,n=0;const k=setInterval(()=>{n=scrollY===y?n+1:0;y=scrollY;if(n>5){clearInterval(k);done()}},100)})")
        assert q.evaluate("document.querySelector('.mn').getBoundingClientRect().bottom<=0"), 'the page settled, and the bar is still aside'
        q.evaluate(SHIFT)
        y = q.evaluate('scrollY')
        q.evaluate("scrollBy(0,-60)")
        q.wait_for_function("document.querySelector('.mn').getBoundingClientRect().top===0", timeout=3000)   # going up, it is back
        assert q.evaluate('scrollY') == y - 60
        menu = q.locator('.mnSite')
        t.press(q, menu, True)
        t.shown(q, 'learn')   # it opens where they are
        assert 'Close' in menu.inner_text() if w > 339 else menu.is_visible()
        assert q.locator('.mnWay').count() == 6 and [x == 'true' for x in q.locator('.mnWay').evaluate_all("l=>l.map(b=>b.getAttribute('aria-expanded'))")] == [True] + [False] * 5
        behind = q.evaluate("[...document.body.children].filter(e=>!e.inert&&!e.matches('[data-menu],#mn-panel,script,style,link,template')).map(e=>e.tagName+'.'+e.className)")
        assert not behind, ('still in reach', behind)
        for i, view in enumerate(VIEWS):
            b = q.locator('.mnWay').nth(i)
            if b.get_attribute('aria-expanded') == 'false':
                b.tap()
            q.wait_for_timeout(120)
            assert q.locator('.mnWay[aria-expanded=true]').count() == 1, 'one at a time'
            for s in q.locator('.mnSec:visible').all()[:3]:
                if s.get_attribute('aria-expanded') == 'false':
                    s.tap()
            kid = q.locator('[data-do=kids][aria-expanded=false]:visible')
            if kid.count():
                kid.first.tap()
                q.wait_for_timeout(80)
                assert q.locator('.mnKids:visible a').count() > 1, view
            wide = q.evaluate("(p=>[...p.querySelectorAll('.mnTree *')].filter(e=>e.getClientRects().length&&!e.closest('.sr,svg')&&(e.getBoundingClientRect().right>innerWidth+.5||e.getBoundingClientRect().left<-.5)).map(e=>e.className+':'+e.textContent.slice(0,30)))(Menu.panel)")
            assert not wide, (w, view, wide[:4])
            small = q.evaluate("(p=>[...p.querySelectorAll('a,button')].filter(e=>e.getClientRects().length&&!e.closest('p')&&(e.getBoundingClientRect().height<43.5||e.getBoundingClientRect().width<43.5)).map(e=>e.className+':'+e.textContent.slice(0,30)))(Menu.panel)")
            assert not small, (w, view, small[:5])
        q.evaluate('Menu.panel.scrollTo(0,0)')
        t.press(q, menu, True)
        q.wait_for_function("Menu.view===''")
        q.wait_for_timeout(300)
        assert q.evaluate('scrollY') == y - 60, ('closed, and the page is where it was', y - 60, q.evaluate('scrollY'))
        assert q.evaluate("document.activeElement.className").startswith('mnSite')
        moved = [m for m in q.evaluate('moved') if m[0] > .0005]
        assert not moved, ('something moved', moved)
        q.context.close()
    # A walk covers the whole screen of a phone, so the way to the menu is in the walk.
    q = t.page(390, 844)
    t.go(q, 'system.html#hospital?inside=1')
    link = q.locator('.in-head .mnDock')
    link.wait_for(timeout=60_000)
    link.tap()
    t.shown(q, 'all')
    assert q.locator('.mnTree').is_visible() and q.evaluate("document.elementFromPoint(195,30).closest('.mn')!==null"), 'the bar is on top of the walk'
    t.press(q, q.locator('.mnSite'), True)
    q.wait_for_function("Menu.view===''")
    assert link.is_visible() and q.evaluate("document.querySelector('.mn').inert&&!document.querySelector('.inside').closest('[inert]')"), 'back in the walk, as it was'
    q.context.close()
    return 'two phones, the six names and what is in them, a walk, and nothing moved'


def plain(t):
    """No JavaScript: the bar is links, and the whole site is one page of links."""
    c = t.browser.new_context(java_script_enabled=False, viewport={'width': 1366, 'height': 768})
    q = c.new_page()
    for w in (1366, 390):
        q.set_viewport_size({'width': w, 'height': 768})
        for name in ('course/heat.html', 'exam.html', 'index.html'):
            q.goto(BASE + name)
            shown = q.locator('.mn a:visible')
            links = shown.evaluate_all("l=>l.map(a=>a.href)") if False else [a.get_attribute('href') for a in shown.all()]
            assert len(links) >= (3 if w < 700 else 8) and all(re.fullmatch(r'(\.\./)?[\w-]+\.html', h) for h in links), (name, w, links)
            assert not q.locator('.mn button:visible').count(), 'nothing that needs a script'
    q.goto(BASE + 'map.html')
    have = set(re.findall(r'href="([^"]+)"', q.content().replace('&amp;', '&')))
    missing = [h for h in DATA['pages'] if h not in have and h != 'map.html']
    assert not missing, ('not on the whole-site page', missing)
    c.close()
    return f'{len(DATA["pages"])} places are plain links on map.html'


def words(t):
    """Every word goes through T, so another language needs a table and nothing else. And longer words still fit."""
    for w in (1366, 390, 320):
        q = t.page(w, 800, tries=LEARNED)
        q.route('**/words.js', lambda r: r.fulfill(content_type='text/javascript', body=r"window.T=(t,s)=>{t=String(t??'');return s?t.replace(/\{(\w+)\}/g,(m,k)=>k in s?s[k]:m)+'\u200b~':t+'\u200b~'.repeat(1)+(t.length>12?' '+'xx '.repeat(Math.ceil(t.length/13)).trim():'')}"))   # A made-up language, about a third longer. ~ marks what went through.
        t.go(q, 'course.html')
        for view in VIEWS:
            t.open(q, view)
            raw = q.evaluate(r'''()=>{const out=[],w=document.createTreeWalker(Menu.panel,4);let n;while(n=w.nextNode()){const s=n.data.trim();if(/[a-z]{2}/i.test(s)&&!s.includes('~')&&!n.parentElement.closest('svg,[aria-hidden]')&&!(n.parentElement.closest('.mnMade')?.textContent||'').includes('~')&&!(n.parentElement.closest('small,p,b,h2,h3,a,button,label,option,optgroup')?.textContent||'').includes('~'))out.push(s.slice(0,50))}return out}''')
            assert not raw, (w, view, 'not through T', raw[:6])
            cut = q.evaluate(r'''()=>[...Menu.panel.querySelectorAll('b,small,h2,h3,p,a,button,em')].filter(e=>e.getClientRects().length&&!e.closest('.mnPeek,.sr')&&!e.querySelector('.mnDial')&&e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'&&getComputedStyle(e).textOverflow!=='ellipsis'&&getComputedStyle(e).clipPath==='none').map(e=>e.className+' '+e.textContent.slice(0,40)+' '+e.scrollWidth+'>'+e.clientWidth)''')
            assert not cut, (w, view, 'does not fit', cut[:6])
            assert q.evaluate("(l=>l.every(s=>s.scrollWidth<=s.clientWidth))([...Menu.panel.querySelectorAll('.mnCol'),Menu.panel])"), (w, view)
        q.context.close()
    return 'every word goes through T, and words a third longer fit'


def calm(t):
    """Less motion: nothing in the bar or the panel moves by itself."""
    q = t.page(tries=LEARNED, reduced_motion='reduce')
    t.go(q, 'index.html')
    for view in VIEWS:
        t.open(q, view)
        q.wait_for_timeout(120)
        run = q.evaluate("[...Menu.panel.getAnimations({subtree:true}),...document.querySelector('.mn').getAnimations({subtree:true})].filter(a=>a.playState==='running').length")
        assert not run, (view, run)
    q.context.close()
    return 'nothing moves for somebody who asked for less motion'


def exact(t):
    """You are here: the building, the walk, the part of the exam, the page of a class."""
    for at, view, name in (('system.html#mine', 'build', 'Gold mine'), ('system.html#data?climate=reno&grid=local&inside=1', 'build', 'The data center'), ('exam.html#section=type2', 'pass', 'Type II: high pressure'), ('class.html', 'teach', DATA['pages']['class.html']['t']), ('design.html#build', 'design', 'Build the lab')):
        q = t.page(tries=LEARNED)
        t.go(q, at)
        q.wait_for_function('window.MenuData')
        t.open(q, view)
        here = q.locator('.mnRow a[aria-current=page]')
        assert here.count() == 1 and name in here.inner_text(), (at, here.all_inner_texts())
        q.context.close()
    return 'the menu knows the building, the walk, the lab, the part of the exam and the page of a class'


def seams(t):
    """The places where the search, the town and another language plug in."""
    q = t.page(tries=LEARNED)
    q.route('**/city.js', lambda r: r.fulfill(content_type='text/javascript', body="""window.City={show(box,o){window.town=o;window.got={n:o.places.length,one:o.places.find(p=>p.h==='course/heat.html'),half:o.places.find(p=>p.h==='course/charging.html').state,here:o.here,next:o.next,go:typeof o.go,words:o.words};
      box.innerHTML='<button id=inTown>Shop</button>';return{stop(){window.stopped=1},back(){return false}}}}"""))
    q.route('**/words.js', lambda r: r.continue_())
    t.go(q, 'index.html')
    q.locator('.townPic').scroll_into_view_if_needed()
    q.wait_for_function('window.got')
    got = q.evaluate('got')
    assert got['n'] == len(DATA['pages']) - sum(len(s['l']) for s in WAYS['safety']['sec']) and got['go'] == 'function' and got['one']['state'] == 'done' and got['half'] == 'open' and got['next'] == 'course/charging.html', got
    assert got['words']['here'] == 'You are here'
    q.evaluate("town.go('course/charging.html')")   # The town only knows the page. The menu knows the step.
    q.wait_for_url('**/course/charging.html#*')
    q.context.close()

    q = t.page()
    t.go(q, 'index.html')
    q.locator('.mnFind').click()
    q.wait_for_function('window.Find&&Find.on')
    q.keyboard.press('Escape')
    assert q.evaluate("document.activeElement.className") == 'mnFind'
    t.open(q, 'learn')
    q.keyboard.press('/')   # the menu makes room for the search
    q.wait_for_function("Find.on&&Menu.view===''")
    q.context.close()

    q = t.page()
    t.go(q, 'course.html')
    other = q.locator('link[rel=alternate][hreflang=es]').count()
    assert q.locator('.mnLang').is_visible() == bool(other), 'the language switch shows when there is another language, not before'
    if not other:
        q.route('**/course.html*', lambda r: r.fulfill(content_type='text/html', body=(ROOT / 'course.html').read_text('utf8').replace('</head>', '<link rel="alternate" hreflang="es" href="es/course.html">\n</head>')))
        t.go(q, 'course.html')
        a = q.locator('.mnLang')
        assert a.is_visible() and a.evaluate('a=>a.href') == BASE + 'es/course.html' and a.get_attribute('lang') == 'es' and a.get_attribute('aria-label') == 'Español'
    q.context.close()
    return 'the town, the search and the language switch have their places'


IN_TOWN = "document.querySelector('.townPic .city-card:not([hidden])')?.shadowRoot.querySelector('h3').textContent||''"


def town(t):
    """The town at three sizes: into the hospital, the mine and the trade school and back, with a mouse, with keys only and with a finger. Then into a page."""
    names = {'hospital': 'Hospital', 'mine': 'Gold mine', 'trade': DATA['town']['places']['trade']}
    for w, h in SIZES:
        q = t.page(w, h, tries=LEARNED, reduced_motion='reduce')
        t.go(q, 'index.html')
        q.locator('.townPic').scroll_into_view_if_needed()
        q.wait_for_selector('.townPic .city-tag', state='attached')
        q.evaluate("document.querySelector('.townPic').scrollIntoView({block:'center'})")
        q.wait_for_timeout(300)
        finger = w < 700
        for name in names.values():
            t.press(q, q.locator(f'.city-tag[title="{name}"]'), finger)
            q.wait_for_function(f'{IN_TOWN}==={json.dumps(name)}')
            card = q.locator('.city-card')
            box = card.bounding_box()
            assert box['x'] >= 0 and box['x'] + box['width'] <= w and box['y'] >= 0 and box['y'] + box['height'] <= h, (w, name, box)
            assert card.locator('a').count() and q.evaluate("(b=>document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)?.closest('.city-card')!=null)(document.querySelector('.city-card').shadowRoot.querySelector('a').getBoundingClientRect())"), (w, name, 'the first link can be pressed')
            t.press(q, card.locator('.city-shut'), finger)
            assert not card.is_visible(), (w, name)
        # Keys only: Tab into the town, arrows from place to place, Enter goes in, Escape comes back.
        q.locator('.townPic .city-list button[tabindex="0"]').first.focus()
        assert q.evaluate("!!document.activeElement.closest('.city-list')"), (w, 'the Tab key finds the town', q.evaluate(AT))
        names_all, ways = q.evaluate("""()=>{const L=[...document.querySelectorAll('.townPic .city-list button')],from=document.activeElement,out=L.map(b=>['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].map(key=>{b.focus();b.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));return L.indexOf(document.activeElement)}));from.focus();return[L.map(b=>b.textContent.split('.')[0]),out]}""")
        for name in names.values():
            at, goal = names_all.index(q.evaluate("document.activeElement.textContent.split('.')[0]")), names_all.index(name)
            before, todo = {at: None}, [at]
            for n in todo:   # The shortest way there, then real presses.
                for key, to in zip(('ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'), ways[n]):
                    if to not in before:
                        before[to] = (n, key)
                        todo.append(to)
            assert len(before) == len(names_all), (w, 'out of reach of the arrows', [n for i, n in enumerate(names_all) if i not in before])
            way = []
            while before[goal]:
                goal, key = before[goal]
                way.insert(0, key)
            for key in way:
                q.keyboard.press(key)
            assert q.evaluate("document.activeElement.textContent.split('.')[0]") == name, (w, name, way)
            q.keyboard.press('Enter')
            q.wait_for_function(f'{IN_TOWN}==={json.dumps(name)}')
            q.keyboard.press('Tab')
            assert q.evaluate("!!document.activeElement.closest('.city-card')"), (w, name, 'Tab goes into the card')
            q.keyboard.press('Escape')
            assert q.evaluate("document.activeElement.textContent.split('.')[0]") == name, (w, name, 'Escape goes back to the place', q.evaluate("document.activeElement.outerHTML.slice(0,200)"))
        # A page out of the town: the hospital opens.
        q.evaluate("Menu.city.open('hospital')")
        t.press(q, q.locator('.city-card a').first, finger)
        q.wait_for_url('**/system.html#hospital*')
        q.context.close()
    # A door in the trade school leads to the page it names.
    q = t.page(tries=LEARNED, reduced_motion='reduce')
    t.go(q, 'index.html')
    q.locator('.townPic').scroll_into_view_if_needed()
    q.wait_for_function('Menu.city')
    q.evaluate("Menu.city.open('trade')")
    assert q.locator('.city-card li').count() < 9, q.locator('.city-card li').all_inner_texts()
    q.locator('.city-card a[data-h="course.html"]').click()
    q.wait_for_url('**/course.html')
    q.context.close()
    return 'the hospital, the mine and the trade school and back at 3 sizes'


def early(t):
    """A press that comes before menu.js does is kept and answered. When menu.js never comes, the bar is plain links."""
    for name in ('simulator.html', 'course/heat.html', 'index.html'):
        for what, done in (('view', "window.Menu?.view==='learn'"), ('/', 'window.Find?.on'), ('Control+k', 'window.Find?.on')):
            q = t.page(tries=LEARNED)
            hold = []
            q.route('**/menu.js', lambda r: hold.append(r))
            q.goto(BASE + name + STILL, wait_until='commit')
            q.locator('.mn nav [data-view=learn]').wait_for()
            q.wait_for_function('document.documentElement.classList.contains("mnWait")')
            if what == 'view':
                t.press(q, q.locator('.mn nav [data-view=learn]'))
            else:
                q.keyboard.press(what)
            assert q.locator('.mnSoon').count() == 1 and name in q.url, (name, what, 'the press shows')
            for _ in range(100):
                if hold:
                    break
                q.wait_for_timeout(50)
            hold[0].continue_()
            q.unroute('**/menu.js')
            q.wait_for_function(done)
            q.wait_for_function("!document.querySelector('.mnSoon')")
            q.context.close()
    q = t.page()
    q.route('**/menu.js', lambda r: r.abort())
    q.goto(BASE + 'course/heat.html' + STILL, wait_until='commit')
    q.locator('.mn nav [data-view=learn]').click()
    q.wait_for_url('**/course.html')
    q.context.close()
    t.errors = [e for e in t.errors if 'ERR_FAILED' not in e]
    return 'a click, "/" and Ctrl K before menu.js are answered, and without menu.js the links work'


DRAWS = """(()=>{window.draws=0;for(const C of [window.WebGL2RenderingContext,window.WebGLRenderingContext])if(C)for(const f of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
 const was=C.prototype[f];if(was)C.prototype[f]=function(...a){window.draws++;return was.apply(this,a)}}})()"""


def rest(t):
    """Nothing is drawn behind the search, and the page's own picture goes on afterwards. Slow without a graphics chip."""
    for name in ('index.html', 'course/cycle.html', 'system.html#hospital?inside=1', 'faults.html'):
        q = t.page(tries=LEARNED)
        q.set_default_timeout(120_000)
        q.add_init_script(DRAWS)
        q.goto(BASE + name)
        q.wait_for_function('window.Menu&&draws>0')
        q.wait_for_timeout(3000)

        def drawn():
            a = q.evaluate('draws')
            q.wait_for_timeout(1500)
            return q.evaluate('draws') - a
        moving = drawn()
        for start, done, stop in (("Menu.find(document.querySelector('.mnFind'),'')", 'window.Find?.on', 'Find.close()'),):
            q.evaluate(start)
            q.wait_for_function(done)
            q.wait_for_timeout(1500)
            assert drawn() == 0, (name, start, 'something is drawn behind it')
            q.evaluate(stop)
            q.wait_for_timeout(1000)
            if moving:
                a = q.evaluate('draws')
                q.wait_for_function('a=>draws>a', arg=a)
        q.context.close()
    return 'nothing is drawn behind the search on 4 kinds of pages'


def typing(t):
    """What is typed right after "/" is in the field, all of it, and the page behind gets nothing. Nobody waits for window.Find here."""
    for name, open_with, wait in (('index.html', '/', 3000), ('exam.html#section=core', '/', 1500), ('library.html', 'Control+k', 0), ('design.html#build', '/', 800), ('simulator.html#calls', '/', 800)):
        q = t.page(tries=LEARNED[:1])
        t.slow(q)   # the search, its style and its list come late
        head, _, tail = name.partition('#')
        q.goto(BASE + head + STILL + ('#' + tail if tail else ''), wait_until='commit' if not wait else 'load')
        q.wait_for_selector('.mnFind', state='attached')
        q.wait_for_function("document.body&&document.querySelector('.mnLogo')")
        q.wait_for_timeout(wait)
        n = len(q.evaluate("window.Record?Record.tries():[]"))
        q.keyboard.press(open_with)
        q.keyboard.type('410a leak', delay=35)
        q.wait_for_function("window.Find?.on&&document.querySelector('.fdBox')?.hidden===false", timeout=20000)
        q.wait_for_timeout(100)
        assert q.evaluate("document.querySelector('.fdBox input').value") == '410a leak', (name, q.evaluate("document.querySelector('.fdBox input').value"))
        assert len(q.evaluate("window.Record?Record.tries():[]")) == n, (name, 'a letter answered something on the page behind')
        q.keyboard.press('Escape')
        q.wait_for_function('!Find.on')
        q.context.close()
    # A word and Enter at once open the best hit for the whole word.
    q = t.page()
    t.slow(q)
    t.go(q, 'library.html')
    q.keyboard.press('/')
    q.keyboard.type('txv', delay=20)
    q.keyboard.press('Enter')
    q.wait_for_url(re.compile('compressors'), timeout=20000)
    q.context.close()
    # Escape takes back a press that is still on its way, for the search and for the menu.
    q = t.page()
    t.slow(q)
    t.go(q, 'library.html')
    q.keyboard.press('/')
    q.keyboard.press('Escape')
    q.locator('.mn nav [data-view=learn]').click()
    q.keyboard.press('Escape')
    q.wait_for_timeout(1800)
    assert q.evaluate("[Menu.view,window.Find?.on||false]") == ['', False], q.evaluate("[Menu.view,window.Find?.on||false]")
    # Enter in an empty field opens nothing, until a row is picked.
    q.keyboard.press('/')
    q.wait_for_function('window.Find?.on&&Find.list')
    q.keyboard.press('Enter')
    q.wait_for_timeout(400)
    assert q.url.split('?')[0] == BASE + 'library.html' and q.evaluate('Find.on')
    q.context.close()
    return 'on 5 kinds of pages every letter after "/" is in the search, and none on the page'


def lost(t):
    """The focus is never lost, and while the menu or the search is open the page behind has no keys, wherever the focus went."""
    at = lambda: q.evaluate(AT)
    q = t.page()
    t.go(q, 'exam.html#section=core')
    q.keyboard.press('/')
    q.wait_for_function('window.Find?.on&&Find.list')
    q.keyboard.type('compressor')
    q.wait_for_timeout(400)
    n = len(q.evaluate('Record.tries()'))
    q.locator('.fdPane .fdLine').first.click()
    q.keyboard.press('4')
    assert q.evaluate("document.querySelector('.fdBox input').value") == 'compressor4' and len(q.evaluate('Record.tries()')) == n, 'a click on plain text, then a digit'
    q.evaluate("document.activeElement.blur()")
    q.keyboard.press('2')
    assert len(q.evaluate('Record.tries()')) == n, 'the focus is on nothing, and the exam still hears nothing'
    q.evaluate("document.activeElement.blur()")
    q.keyboard.press('Escape')
    assert not q.evaluate('Find.on'), 'Escape closes it from everywhere'
    q.context.close()
    # The first screen of the lab design is a dialog. It steps aside for the search, and comes back.
    q = t.page()
    t.go(q, 'design.html')
    q.wait_for_function("document.querySelector('#choose')?.open")
    for start, stop in (('/', 'Escape'), ('', 'Escape')):
        if start:
            q.keyboard.press(start)
            q.wait_for_function("window.Find?.on&&document.activeElement.matches('.fdBox input')")
            q.keyboard.type('ada')
            assert q.evaluate("document.querySelector('.fdBox input').value") == 'ada'
        else:
            q.locator('#choose .mnDock').click()
            t.shown(q, 'design')
        assert not q.evaluate("document.querySelector('#choose').open")
        q.keyboard.press(stop)
        q.wait_for_function("document.querySelector('#choose').open&&!document.documentElement.classList.contains('mnOpen')")
    q.context.close()
    # A page with a Menu link of its own: the bar comes, and has the focus.
    q = t.page()
    t.go(q, 'simulator.html#calls')
    dock = q.locator('.mnDock:visible').first
    dock.focus()
    q.keyboard.press('Enter')
    t.shown(q, 'learn')
    q.wait_for_timeout(80)
    assert at()[1] == 'bar', at()   # the name on the bar has it, and the list is one key away
    q.keyboard.press('Escape')
    assert q.evaluate("document.activeElement.matches('.mnDock')")
    q.context.close()
    # On a phone: back from a hit is on the row it came from, and the Back button closes one thing at a time and stays on the page.
    q = t.page(390, 844)
    t.go(q, 'course.html')
    q.goto(BASE + 'library.html')
    q.wait_for_function('window.Menu&&window.Find')
    t.press(q, q.locator('.mnFind'), True)
    q.wait_for_function('Find.on&&Find.list')
    q.keyboard.type('txv')
    q.keyboard.press('Enter')
    q.wait_for_selector('.fdDeep')
    q.keyboard.press('Escape')
    assert q.evaluate("Find.on&&!!document.activeElement.closest('.fdBox')"), 'the focus stays in the search'
    q.keyboard.press('Escape')
    assert not q.evaluate('Find.on')
    q.wait_for_timeout(300)
    t.press(q, q.locator('.mnSite'), True)
    t.shown(q, 'learn')
    q.go_back()
    q.wait_for_function("Menu.view===''")
    assert q.url == BASE + 'library.html', q.url
    t.press(q, q.locator('.mnSite'), True)
    t.shown(q, 'learn')
    q.locator('.mnHome:visible').first.tap()
    q.wait_for_url(re.compile('course.html'))
    q.go_back()
    q.wait_for_function("window.Menu&&Menu.view===''")
    assert q.url == BASE + 'library.html', q.url
    # Turning it from tall to wide leaves the menu open.
    t.press(q, q.locator('.mnSite'), True)
    t.shown(q, 'learn')
    q.set_viewport_size({'width': 844, 'height': 390})
    q.wait_for_function("Menu.view==='learn'&&!!Menu.panel.querySelector('.mnDrop')")
    q.set_viewport_size({'width': 390, 'height': 844})
    q.wait_for_function("Menu.view==='learn'&&!!Menu.panel.querySelector('.mnTree')")
    q.context.close()
    return 'the search, the menu and their dialogs never lose the focus, on a desk and on a phone'


def large(t):
    """Large letters in the browser: nothing runs off the side, closed or open, and no word of the tabs touches the next one."""
    from playwright.sync_api import Error
    wide = "(()=>{const d=document.documentElement;return[d.scrollWidth-d.clientWidth,Math.max(0,...[...document.querySelectorAll('.mn a,.mn button')].filter(e=>e.getClientRects().length).map(e=>e.getBoundingClientRect().right-innerWidth))]})()"
    n = 0
    for px in (20, 24, 32):
        b = t.browser.browser_type.launch(channel='chrome', args=[f'--blink-settings=defaultFontSize={px}'])
        for w, h in ((1366, 768), (1280, 720), (390, 844), (320, 640)):
            c = b.new_context(viewport={'width': w, 'height': h})
            q = c.new_page()
            q.goto(BASE + 'library.html')
            q.wait_for_function('window.Menu')
            assert q.evaluate("parseFloat(getComputedStyle(document.documentElement).fontSize)") == px
            over = q.evaluate(wide)
            assert over[1] <= .5, (px, w, 'the bar is wider than the window', over)
            assert q.evaluate("document.querySelector('.mnFind').getBoundingClientRect().width>20&&['.mnSite','.mn nav'].some(s=>document.querySelector(s).getBoundingClientRect().width>20)"), (px, w)
            for v in VIEWS:
                q.evaluate('v=>Menu.open(v)', v)
                t.shown(q, v)
                bad = q.evaluate("""[...Menu.panel.querySelectorAll('a,button,h3')].filter(e=>e.getClientRects().length&&!e.closest('.sr')).filter(e=>{const r=e.getBoundingClientRect();return r.right>innerWidth+1||r.left<-1||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'}).map(e=>e.textContent.slice(0,40))""")
                assert not bad, (px, w, v, bad[:4])
                n += 1
            c.close()
        b.close()
    return f'letters at 125, 150 and 200 percent on four windows: {n} views, nothing runs off the side'


def given(t):
    """A teacher's list: the menu says when it is due and opens the next thing on it. And what "Keep going" says about an exam."""
    q = t.page(tries=[{'ref': 'heat', 'of': 14}])
    soon = q.evaluate("(()=>{const d=new Date(Date.now()+2*864e5);return[`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`,d.toLocaleDateString('en-US',{weekday:'long'})]})()")
    q.goto(BASE + f'report.html#list=lesson/heat,exam/core&due={soon[0]}&class=HVAC%20101')
    q.wait_for_function('window.Menu')
    for name in ('course.html', 'index.html'):
        t.go(q, name)
        q.wait_for_function("window.Tally&&window.Catalog&&document.querySelector('.mnGo small').textContent.startsWith('Due')")
        assert q.evaluate("document.querySelector('.mnGo small').textContent") == 'Due ' + soon[1]
        assert 'Core' in q.evaluate("document.querySelector('.mnGo b').textContent")
    q.context.close()
    # Three questions of Core: the bar names the test and the question, and the first press opens that question, from any page.
    q = t.page(tries=[{'kind': 'exam', 'ref': 'core', 'id': 'exam/core', 'of': 78, 'did': 3, 'open': True}])
    t.slow(q)
    t.go(q, 'course.html')
    q.locator('.mnGo').click()
    q.wait_for_url(re.compile(r'exam\.html#section=core'), wait_until='commit', timeout=5000)   # the press, not the machine that loads after it
    t.go(q, 'course.html')
    q.wait_for_function("document.querySelector('.mnGo small').textContent.includes('question 4')&&document.querySelector('.mnGo b').textContent==='Practice exam: Core'")
    q.context.close()
    return 'a due date and the next thing on a list, and the exact question of an exam'


def picks(t):
    """A teacher finds a test in the picker of the class page, and the answers of the service calls stay out of sight until they are asked for."""
    q = t.page()
    q.goto(BASE + 'class.html')
    f = q.locator('[data-in=find]')
    f.click()
    q.wait_for_function('window.Find?.list', timeout=20000)
    shown = "[...document.querySelectorAll('.it')].filter(e=>e.getClientRects().length).map(e=>e.dataset.k)"
    for word, want in (('test', 'exam/core'), ('quiz', 'exam/core'), ('608', 'exam/core'), ('practice test', 'mock/core+type2'), ('final', 'mock/core+type2'), ('freon', 'lesson/refrigerants'), ('txv', 'lesson/compressors')):
        f.fill(word)
        q.wait_for_function(f'({shown}).includes({json.dumps(want)})', timeout=3000)
    assert not q.locator('.it em:visible').count(), 'no answers on the wall'
    f.fill('leak')
    for g in q.locator('[data-g]:visible').all():
        n = g.locator('.it:visible').count()
        says = g.locator('.s').inner_text()
        assert says.startswith(f'{n} ') or says.startswith('1 to pick'), (n, says)
    f.fill('zzz')
    assert 'Nothing here is called that' in q.locator('.pickNone').inner_text()
    f.fill('')
    assert q.locator('.quick [data-add]').count() == 3
    q.locator('.quick [data-add]').first.click()
    assert q.evaluate("document.querySelector('.it input[value=\"exam/core\"]').checked")
    q.context.close()
    return 'test, quiz, 608, final, freon and txv find what a teacher means'


def walked(t):
    """A walk is remembered from the first move to another stop, also when no question was answered."""
    q = t.page()
    q.goto(BASE + 'system.html' + STILL + '#mine?inside=1')
    q.wait_for_function('window.Inside?.now?.ready', timeout=60000)   # the cover has lifted. Before that nobody can press anything, and a move would be lost
    assert q.evaluate("localStorage.getItem('frostline-walk-1')") is None, 'coming in is not a move'
    to = q.evaluate("Inside.places('mine')[2][0]")
    q.evaluate('s=>Inside.go(s)', to)
    q.wait_for_function("s=>JSON.parse(localStorage.getItem('frostline-walk-1')||'{}').stop===s", arg=to, timeout=60000)   # on a slow machine a stop on the way may be written first
    t.go(q, 'index.html')
    assert q.evaluate('Menu.go().why') == 'back' and q.evaluate('Menu.go().h') == f'system.html#mine?inside={to}', q.evaluate('Menu.go()')
    q.context.close()
    return 'the way back opens the room they were in'


PARTS = {'bar': bar, 'open': open_, 'all': all_, 'same': same, 'marks': marks, 'go': go, 'own': own, 'keys': keys, 'names': names, 'phone': phone, 'plain': plain, 'words': words, 'calm': calm, 'exact': exact, 'seams': seams, 'town': town, 'early': early, 'rest': rest, 'typing': typing, 'lost': lost, 'large': large, 'given': given, 'picks': picks, 'walked': walked}
if __name__ == '__main__':
    wanted = sys.argv[2:] or list(PARTS)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome')
        test, failed = Test(browser), 0
        for name in wanted:
            try:
                say = PARTS[name](test)
                assert not test.errors, test.errors[:4]
                assert not test.outside, test.outside[:4]
                print(f'{name}: {say}', flush=True)
            except Exception as e:
                failed += 1
                line = next((f.lineno for f in reversed(__import__('traceback').extract_tb(e.__traceback__)) if f.filename == __file__), 0)
                print(f'{name} FAILED at line {line}: {type(e).__name__} {str(e)[:600]}', flush=True)
            test.errors, test.outside = [], []
        browser.close()
    if failed:
        sys.exit(f'{failed} of {len(wanted)} parts of the menu test failed')
    print(f'The menu passed: {", ".join(wanted)}.')
