"""Browser test of the menu: the bar on every kind of page, the panel, the path and what it knows, keys, a phone, no scripts, another language, the search and the town in it, a press that comes too early, and that nothing is drawn behind it.

Serve the site folder, then run:  python tests/menu.py http://127.0.0.1:8111/
Only some parts:                  python tests/menu.py http://127.0.0.1:8111/ keys phone
Parts: bar open same path go own keys names phone plain words calm exact seams town early rest typing lost large given picks walked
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
VIEWS = ['learn', 'pass', 'teach', 'build', 'site']
SIZES = [(1366, 768), (768, 1024), (390, 844)]
text = (ROOT / 'menu.data.js').read_text('utf8')
DATA = json.JSONDecoder().raw_decode(text[text.index('{'):])[0]
PATH = [h for g in DATA['groups'] for h in g['l']]   # The 25 lessons in order.
SLUG = {h: h[7:-5] for h in PATH}

# A made-up student. Each try: what it is about, how many questions, which were wrong, and where they stopped if they did not finish.
MAKE = r'''tries=>{localStorage.clear();for(const t of tries){const a=Record.begin({kind:t.kind||'lesson',ref:t.ref,title:t.title||t.ref,of:t.of||13});for(let i=0;i<(t.did??t.of??13);i++)a.answer({id:(t.id||t.ref)+'/s'+i,ok:!(t.bad||[]).includes(i),tries:1});if(t.place)a.place(t.place);if(!t.open)a.end()}
 const o={};for(let i=0;i<localStorage.length;i++)o[localStorage.key(i)]=localStorage.getItem(localStorage.key(i));return o}'''
LEARNED = [{'ref': 'heat', 'of': 14, 'bad': [3]}, {'ref': 'cycle'}, {'ref': 'superheat', 'of': 11}, {'ref': 'recovery', 'bad': [8, 9, 10, 11, 12]}, {'ref': 'charging', 'did': 4, 'place': {'step': 4}, 'open': True}]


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
    """The mouse. Each of the five views opens from each kind of page, everything behind it is out of reach, and it all comes back."""
    for name in ['index.html', 'report.html', *FULL]:
        q = t.page(tries=LEARNED)
        t.go(q, name)
        if name == 'design.html':   # The first visit starts in a dialog. The dialog steps aside for the menu and comes back.
            link = q.locator('#choose .mnDock')
            link.click()
            t.shown(q, 'build')
            assert not q.evaluate("document.querySelector('#choose').open")
            q.keyboard.press('Escape')
            assert q.evaluate("Menu.view===''&&document.querySelector('#choose').open&&document.activeElement.matches('#choose .mnDock')")
            q.click('#closeChoose')
            q.locator('.mnDock:visible').first.click()
            t.shown(q, 'site')
            assert q.locator('.mn').is_visible() and q.locator('.mnTown').is_visible()
            q.locator('.mn nav a').first.click()
            t.shown(q, 'learn')
            q.keyboard.press('Escape')
            assert not q.locator('.mn').is_visible() and q.evaluate("document.activeElement.className") == 'mnDock'
            q.context.close()
            continue
        q.wait_for_load_state('load')
        for view in VIEWS:
            opener = q.locator(f'.mn [data-view={view}]')
            q.evaluate('scrollTo(0,420)')   # Not every page is that long, and the bar of the simulator scrolls away.
            if name == 'simulator.html':
                q.evaluate('scrollTo(0,0)')
            q.wait_for_timeout(50)
            top = q.evaluate('scrollY')
            t.press(q, opener)
            t.shown(q, view)
            assert opener.get_attribute('aria-expanded') == 'true' and opener.get_attribute('role') == 'button', (name, view)
            assert q.locator('.mn').is_visible() and q.locator('.mnName').is_visible(), (name, view, 'the bar stays')
            behind = q.evaluate("[...document.body.children].filter(e=>!e.inert&&!e.matches('[data-menu],#mn-panel,script,style,link,template')).map(e=>e.tagName+'.'+e.className)")
            assert not behind, (name, view, 'still in reach', behind)
            assert q.evaluate("[...document.querySelectorAll('canvas')].filter(c=>!c.closest('[data-town]')&&c.getClientRects().length).every(c=>c.getBoundingClientRect().right<=0)"), (name, view, 'a 3D picture out of sight rests')   # The part "rest" counts it.
            assert q.evaluate("(s=>s.scrollWidth-s.clientWidth)(Menu.panel.querySelector('.mnScroll'))") <= 0, (name, view, 'sideways')
            q.keyboard.press('Escape')
            assert q.evaluate("Menu.view===''&&Menu.panel.hidden"), (name, view)
            assert opener.get_attribute('aria-expanded') == 'false' and opener.evaluate('e=>e===document.activeElement'), (name, view, 'the focus goes back')
            assert not q.evaluate("[...document.body.children].some(e=>e.inert||e.classList.contains('mnGone'))"), (name, view, 'everything is back')
            assert q.evaluate('scrollY') == top, (name, view, 'the page did not move')
        if name == 'index.html':   # The other ways out, and from one view to the next.
            learn, site = q.locator('.mn [data-view=learn]'), q.locator('.mn [data-view=site]')
            learn.click()
            t.shown(q, 'learn')
            learn.click()
            assert q.evaluate("Menu.view") == '', 'pressed again, it closes'
            learn.click()
            t.shown(q, 'learn')
            site.click()
            t.shown(q, 'site')
            q.locator('.mnName button').click()
            assert q.evaluate("Menu.view===''") and site.evaluate('e=>e===document.activeElement'), 'the button that opened the last view has the focus'
        q.context.close()
    # The simulator: the bar is on the title screen, and in the lab there is a Menu link.
    q = t.page()
    t.go(q, 'simulator.html')
    q.locator('.mn [data-view=learn]').click()
    t.shown(q, 'learn')
    assert q.evaluate("document.querySelector('.mn').parentNode===document.body")
    q.keyboard.press('Escape')
    assert q.evaluate("!!document.querySelector('.mn').closest('#startScreen,#opening')"), 'the bar is back on the title screen'
    q.get_by_role('button', name='Start service call').click()
    q.locator('.mnDock:visible').first.click()
    t.shown(q, 'site')
    assert q.locator('.mn').is_visible()
    q.keyboard.press('Escape')
    assert q.evaluate("document.activeElement.className").startswith('mnDock')
    q.context.close()
    return f'five views open and close on {len(FULL) + 2} kinds of pages'


SAME = r'''()=>{const P=['display','position','width','height','marginTop','marginLeft','marginRight','paddingLeft','paddingRight','fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','backgroundColor','textDecorationLine','textTransform','opacity','visibility','borderRadius','boxShadow'];
 const out={};for(const e of document.querySelectorAll('.mn a,.mn button,.mn b,.mn small,.mn svg,.mn img,.mn nav')){if(!e.getClientRects().length||e.closest('.mnAt'))continue;const c=getComputedStyle(e),k=(e.closest('a,button,nav')?.className||e.closest('a')?.dataset.view||'nav')+' '+e.tagName+(e.className.baseVal??e.className);if(!e.childElementCount&&!e.textContent&&!/svg|img/i.test(e.tagName))continue;out[k]=P.map(p=>p+': '+c[p])}
 return out}'''


SEARCH = r'''()=>{const P=['display','position','marginTop','marginBottom','marginLeft','marginRight','paddingTop','paddingBottom','paddingLeft','paddingRight','fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','textAlign','color','backgroundColor','textDecorationLine','textTransform','borderRadius','borderTopWidth','listStyleType'],out={};
 const k=e=>e.tagName+'.'+(e.className.baseVal??e.className);for(const e of document.querySelectorAll('.fdBox,.fdBox *')){const c=getComputedStyle(e);(out[k(e.parentElement)+' > '+k(e)]??=[]).push(P.map(p=>p+':'+c[p]).join('; '))}return out}'''


TOWN = r'''()=>{const P=['display','position','width','height','marginTop','marginBottom','marginLeft','marginRight','paddingTop','paddingBottom','paddingLeft','paddingRight','fontFamily','fontSize','fontWeight','fontStyle','lineHeight','letterSpacing','textAlign','color','backgroundColor','textDecorationLine','textTransform','opacity','borderRadius','boxShadow','borderTopWidth','listStyleType','overflowX'],
 L=['.city-lay','.city-lead','.city-list','.city-top','.city-tag[title="Hospital"]','.city-tag[title="Hospital"] *','.city-card'].flatMap(s=>[...document.querySelectorAll('[data-town] '+s)]).concat([...document.querySelector('[data-town] .city-card').shadowRoot.querySelectorAll('*:not(style)')]),out={};
 L.forEach((e,i)=>{const c=getComputedStyle(e);out[i+' '+e.tagName+'.'+(e.className.baseVal??e.className)]=P.map(p=>p+':'+c[p])});return out}'''


def same(t):
    """The bar, the town and the search look the same on every page: no page's own rules reach into them. The panel has a shadow root for that."""
    first = found = None
    for name in ['report.html', *[p for p in FLAT if p != 'report.html'], *FULL]:
        q = t.page(1366, 800, reduced_motion='reduce')
        t.go(q, name)
        t.open(q, 'site')
        q.wait_for_function('Menu.city')
        q.wait_for_function("document.fonts.status==='loaded'")
        q.evaluate("Menu.city.open('hospital')")
        got = q.evaluate(TOWN)
        first = first or got
        assert got.keys() == first.keys(), (name, 'the town has other parts', set(got) ^ set(first))
        bad = [(k, f'{a} -> {b}') for k in first for a, b in zip(first[k], got[k]) if a != b]
        assert not bad, (name, 'a rule of the page reaches into the town', bad[:6])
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
    return f'the bar looks the same on {n // 3} pages at 3 sizes, and the town and the search on {len(FLAT) + len(FULL)}'


STOPS = r'''()=>[...Menu.panel.querySelectorAll('.mnStop')].map(e=>[e.className.replace(/mnStop\s*/,'').trim(),e.textContent.replace(/\s+/g,' ').trim(),e.querySelector('a').getAttribute('href').split('/').slice(-2).join('/')])'''


def path(t):
    """What the path says: nothing done, half way, a weak spot, all done, and you are here."""
    # A first visit is honest: 25 empty glasses, one of them says start here, and no weak spots.
    q = t.page()
    t.go(q, 'index.html')
    assert q.locator('.mnGo').inner_text().split('\n')[0] == 'Start here' and q.locator('.mnGo').get_attribute('href').endswith('course/heat.html')
    t.open(q, 'learn')
    stops = q.evaluate(STOPS)
    assert [s[2] for s in stops] == PATH and len(stops) == 25, 'the 25 lessons in order'
    assert [s[0] for s in stops] == ['nx'] + [''] * 24 and 'Start here' in stops[0][1], stops[:2]
    assert q.locator('.mnCard.weak').count() == 0 and 'nothing locked' in q.locator('.mnName').inner_text()
    assert q.locator('.mnMain .mnT').inner_text() == DATA['pages'][PATH[0]]['t']
    t.open(q, 'pass')
    assert q.locator('.mnGauge.new').count() == 4 and q.locator('.mnGauge').first.inner_text().count('Not started') == 1
    q.context.close()

    # Half way: four done, one open at step 5, one weak.
    q = t.page(tries=LEARNED)
    t.go(q, 'index.html')
    t.open(q, 'learn')
    stops = {s[2]: s for s in q.evaluate(STOPS)}
    assert [h for h, s in stops.items() if 'done' in s[0]] == ['course/heat.html', 'course/cycle.html', 'course/superheat.html', 'course/recovery.html']
    assert 'here' in stops['course/charging.html'][0] and 'You stopped at step 5' in stops['course/charging.html'][1]
    assert 'weak' in stops['course/recovery.html'][0] and 'Weak spot: 8 of 13 right' in stops['course/recovery.html'][1]
    assert 'weak' not in stops['course/heat.html'][0], 'one wrong answer is not a weak spot'
    after = PATH[PATH.index('course/charging.html') + 1]
    assert [h for h, s in stops.items() if 'nx' in s[0]] == [after] and q.locator('.mnThen').get_attribute('href').endswith(after), 'next is the one after the lesson they are in'
    assert '4 of 25 lessons done' in q.locator('.mnName').inner_text()
    card = q.locator('.mnCard.weak')
    assert 'Recovery' in card.inner_text() and card.locator('a').first.get_attribute('href').split('/')[-1].startswith('recovery.html')
    assert q.locator('.mnMain .mnT').inner_text() == DATA['pages']['course/charging.html']['t'] and 'Step 5 of 13' in q.locator('.mnMain').inner_text()
    q.context.close()

    # You are here, down to the step, and it moves while they work.
    q = t.page(tries=LEARNED)
    t.go(q, 'course/airflow.html')
    of = DATA['pages']['course/airflow.html']['n']
    q.evaluate("document.dispatchEvent(new CustomEvent('play:step',{detail:{step:6,id:'x'}}))")
    t.open(q, 'learn')
    here = [s for s in q.evaluate(STOPS) if 'here' in s[0]]
    assert len(here) == 1 and here[0][2] == 'course/airflow.html' and 'You are here, step 7' in here[0][1], here
    assert q.locator('.mnStop [aria-current=page]').count() == 1 and f'Step 7 of {of}' in q.locator('.mnMain').inner_text()
    assert q.evaluate("(h=>[h.h,h.way,h.n,h.all,h.step])(Menu.here())") == ['course/airflow.html', 'learn', PATH.index('course/airflow.html') + 1, 25, 7]
    q.set_viewport_size({'width': 390, 'height': 800})
    assert q.locator('.mnAt small').inner_text() == f"Lesson {PATH.index('course/airflow.html') + 1} of 25, step 7 of {of}"
    q.context.close()

    # All done: the mock exam is next, and nothing says start here.
    q = t.page(tries=[{'ref': SLUG[h], 'of': 5} for h in PATH])
    t.go(q, 'index.html')
    assert 'All lessons done' in q.locator('.mnGo').inner_text() and q.locator('.mnGo').get_attribute('href').endswith('exam.html#exam')
    t.open(q, 'learn')
    assert all('done' in s[0] for s in q.evaluate(STOPS)) and 'mock exam' in q.locator('.mnMain').inner_text()
    q.context.close()

    # A broken or old record never breaks the menu.
    q = t.page()
    q.add_init_script("localStorage.setItem('frostline-try-x','{');localStorage.setItem('frostline-try-y',JSON.stringify({id:'y',kind:'lesson',ref:'gone',of:9,items:[{id:'gone/a',ok:true}],start:1}));localStorage.setItem('frostline-try-z',JSON.stringify({id:'z',kind:'walk',ref:'x',items:[{id:'walk/<b>/x'}],start:2,place:{step:'a'}}))")
    t.go(q, 'course.html')
    for view in VIEWS:
        t.open(q, view)
        assert q.locator('.mnPanel a').count() > 8
    q.context.close()
    return 'a first visit, half way, a weak spot, here, all done and a broken record'


def go(t):
    """Keep going opens the exact place where they stopped, whatever it was."""
    for one, want in [
        ({'ref': 'superheat', 'of': 11, 'did': 4, 'place': {'step': 4}}, 'course/superheat.html#' + DATA['pages']['course/superheat.html']['s'][4]),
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
    t.go(q, 'course.html')
    at = lambda: q.evaluate(AT)
    q.locator('.mn [data-view=learn]').focus()
    q.keyboard.press('ArrowRight')
    assert at() == ['Pass the 608608', 'bar'], at()
    q.keyboard.press('ArrowLeft')
    q.keyboard.press('ArrowLeft')
    assert at()[0].startswith('See how buildings work'), 'around the end'
    q.keyboard.press('ArrowRight')
    q.keyboard.press('Space')
    t.shown(q, 'learn')
    title = lambda name: at()[1] == 'panel' and at()[0].startswith(name) and q.evaluate("document.activeElement.shadowRoot.activeElement.matches('.mnName h2')")
    assert title('Learn the trade'), ('the name of the panel has the focus, so a reader says it', at())
    q.keyboard.press('Shift+Tab')
    assert at() == ['Learn the tradeLearn', 'bar'], ('back to the button it came from', at())
    q.keyboard.press('ArrowDown')
    assert title('Learn the trade'), at()
    q.keyboard.press('ArrowRight')
    t.shown(q, 'pass')
    q.wait_for_timeout(60)
    assert title('Pass the 608'), at()
    q.keyboard.press('ArrowLeft')
    t.shown(q, 'learn')
    q.wait_for_timeout(60)
    q.keyboard.press('Tab')
    assert at()[1] == 'panel' and at()[0].startswith('My record'), at()
    # Arrows go where they point. From the first stop, down is the second, right is a stop in the next group.
    q.locator('.mnStop a').first.focus()
    q.keyboard.press('ArrowDown')
    assert at()[0].startswith('Lesson 2'), at()
    q.keyboard.press('ArrowRight')
    first, second = (len(g['l']) for g in DATA['groups'][:2])
    number = lambda: int(re.match(r'Lesson (\d+):', at()[0])[1])
    assert first < number() <= first + second, at()
    q.keyboard.press('ArrowLeft')
    assert number() <= first, at()
    # Home and End are the first and the last thing. Nothing else on the page hears these keys.
    q.keyboard.press('End')
    last = at()
    seen = "(()=>{const a=document.activeElement.shadowRoot.activeElement,b=a.getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight+.5&&getComputedStyle(a).outlineStyle!=='none'})()"
    assert q.evaluate(seen), 'what has the focus is on the screen, with a ring around it'
    q.keyboard.press('Home')
    assert at()[1] == 'panel' and at() != last and q.evaluate(seen)
    for _ in range(12):
        q.keyboard.press('ArrowUp')
    assert at()[1] == 'bar', 'up and out of the panel is the bar'
    # Tab goes through the bar, then through all of the panel, then out to the browser. It never lands on the page behind.
    has = q.evaluate("[...Menu.panel.querySelectorAll('a[href],button,select')].filter(e=>e.getClientRects().length).length")
    q.locator('.mnLogo').focus()
    seen = []
    for _ in range(140):
        q.keyboard.press('Tab')
        seen.append(at())
        if seen[-1][1] == 'body':
            break
    where = [w for _, w in seen]
    assert 'page' not in where and where[-1] == 'body', Counter(where)
    assert where.index('panel') == where.count('bar') and where.count('panel') == has, (has, Counter(where))
    assert len({n for n, w in seen if w == 'panel' and n.startswith('Lesson ')}) >= 25
    q.locator('.mnStop a').last.focus()
    q.keyboard.press('Escape')
    assert q.evaluate("Menu.view") == '' and at()[1] == 'bar', at()
    # Enter on a stop goes there.
    q.locator('.mn [data-view=learn]').focus()
    q.keyboard.press('Enter')
    t.shown(q, 'learn')
    q.locator('.mnStop a').nth(2).focus()
    q.keyboard.press('Enter')
    q.wait_for_url(BASE + PATH[2] + '*')
    q.context.close()

    # A lesson listens to the arrows too. Not while the menu is open.
    q = t.page()
    t.go(q, 'course/cycle.html')
    q.evaluate("window.heard=0;document.addEventListener('keydown',()=>heard++)")
    t.open(q, 'learn')
    q.locator('.mnStop a').first.focus()
    for k in ('ArrowDown', 'ArrowRight', 'Escape'):
        q.keyboard.press(k)
    assert q.evaluate('heard') == 0
    q.context.close()
    return 'arrows, Home, End, Tab, Space, Enter and Escape'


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
                assert regions[0] == q.evaluate("Menu.panel.querySelector('.mnName b').textContent"), regions
                assert not [n for n in nodes if say(n, 'role') == 'main'], 'the page behind is out of the way'
                levels = q.evaluate("[...Menu.panel.querySelectorAll('h2,h3,h4')].filter(h=>!h.closest('[aria-hidden]')).map(h=>+h.tagName[1])")
                assert levels and (view == 'site' or levels[0] == 2) and all(b - a <= 1 for a, b in zip(levels, levels[1:])), levels
        q.context.close()
    return 'every link and button has a name in every view'


SHIFT = "window.moved=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)moved.push([e.value,...e.sources.map(s=>s.node?.nodeName+'.'+(s.node?.className||''))])}).observe({type:'layout-shift',buffered:false})"


def phone(t):
    """A phone: one button, five tabs, groups that fold, and a page that never moves under a finger."""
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
        t.shown(q, 'site')
        assert 'Close' in menu.inner_text() if w > 339 else menu.is_visible()
        tabs = q.locator('.mnTabs a')
        assert tabs.count() == 5 and tabs.evaluate_all("l=>l.every(a=>{const b=a.getBoundingClientRect();return b.height>=44&&b.width>=44&&b.bottom<=innerHeight+.5&&b.left>=0&&b.right<=innerWidth+.5})")
        for view in VIEWS:
            t.press(q, q.locator(f'.mnTabs [data-view={view}]'), True)
            t.shown(q, view)
            assert q.locator('.mnTabs [aria-current]').get_attribute('data-view') == view
            wide = q.evaluate("(p=>[...p.querySelectorAll('.mnScroll *')].filter(e=>e.getClientRects().length&&!e.closest('.mnScene,.mnTown,.sr,svg,select')&&!/^(I|IMG)$/.test(e.tagName)&&(e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1)).map(e=>e.className+' '+e.textContent.slice(0,30)))(Menu.panel)")
            assert not wide, (w, view, wide[:4])
            small = q.evaluate("(p=>[...p.querySelectorAll('a,button,summary,select')].filter(e=>e.getClientRects().length&&!e.closest('p,.mnCard li')&&(e.getBoundingClientRect().height<43.5||e.getBoundingClientRect().width<43.5)).map(e=>e.textContent.slice(0,30)+' '+Math.round(e.getBoundingClientRect().height)))(Menu.panel)")
            assert not small, (w, view, small[:5])
        # Groups fold.
        t.press(q, q.locator('.mnTabs [data-view=learn]'), True)
        t.shown(q, 'learn')
        fold = q.locator('.mnFold')
        assert fold.count() == 6 and [x == 'true' for x in fold.evaluate_all("l=>l.map(b=>b.getAttribute('aria-expanded'))")].count(True) == 1, 'only the group they are in is open'
        fold.nth(3).tap()
        assert fold.nth(3).get_attribute('aria-expanded') == 'true' and q.locator('.mnStop').nth(13).is_visible()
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
    t.shown(q, 'site')
    assert q.locator('.mnTabs').is_visible() and q.evaluate("document.elementFromPoint(195,30).closest('.mn')!==null"), 'the bar is on top of the walk'
    t.press(q, q.locator('.mnSite'), True)
    q.wait_for_function("Menu.view===''")
    assert link.is_visible() and q.evaluate("document.querySelector('.mn').inert&&!document.querySelector('.inside').closest('[inert]')"), 'back in the walk, as it was'
    q.context.close()
    return 'two phones, the tabs, the folds, a walk, and nothing moved'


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
            assert q.evaluate("(s=>s.scrollWidth-s.clientWidth)(Menu.panel.querySelector('.mnScroll'))") <= 0, (w, view)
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
    """You are here: the building, the walk, the job on the bench, the part of the exam. And one press closes the menu and leaves them there."""
    for at, view, name in (('system.html#mine', 'build', 'Gold mine'), ('system.html#data?climate=reno&grid=local&inside=1', 'build', 'The data center'), ('exam.html#section=type2', 'pass', 'Type II: high pressure'), ('class.html', 'teach', 'Give out work')):
        q = t.page(tries=LEARNED)
        t.go(q, at)
        q.wait_for_function('window.MenuData')
        t.open(q, view)
        here = q.locator('.mnIn [aria-current=page]')
        assert here.count() == 1 and name in here.inner_text() and 'You are here' in q.locator('.mnIn').inner_text(), (at, here.all_inner_texts())
        if view != 'teach':
            assert q.locator('.mnMain .mnT').inner_text() == name and q.locator('.mnMain .mnK').inner_text().startswith('You are here'), at
            was = q.url
            q.locator('.mnMain .mnBtn').first.click()
            q.wait_for_function("Menu.view===''")
            assert q.url == was and q.evaluate("document.activeElement!==document.body&&!document.querySelector('.mn').contains(document.activeElement)"), (was, q.url, 'back in the page')
        q.context.close()
    return 'the menu knows the building, the walk, the part of the exam and the page of a class'


def seams(t):
    """The places where the search, the town and another language plug in."""
    q = t.page(tries=LEARNED)
    if DATA['has'].get('city'):   # The real town: a card closes before the menu does.
        t.go(q, 'index.html')
        t.open(q, 'site')
        q.wait_for_selector('[data-town] .city-list button', state='attached')
        q.evaluate("document.querySelector('[data-town] .city-list button[tabindex=\"0\"]').focus()")
        q.keyboard.press('Enter')
        assert q.locator('.city-card a').count() and q.evaluate("Menu.view") == 'site'
        q.keyboard.press('Escape')
        assert not q.locator('.city-card').is_visible() and q.evaluate("Menu.view") == 'site'
        q.keyboard.press('Escape')
        assert q.evaluate("Menu.view") == ''
    else:   # Until city.js is there, a picture and the list.
        t.go(q, 'index.html')
        t.open(q, 'site')
        assert q.locator('.mnTown img').evaluate('i=>i.complete&&i.naturalWidth>600') and q.locator('.mnShelf').count() >= 9
        q.keyboard.press('Escape')
    # What the menu hands to the town, whoever draws it.
    t.go(q, 'course.html')   # The front page has a town of its own.
    q.evaluate("""window.T0=window.T;window.T=(s,v)=>'~'+T0(s,v);window.City={show(box,o){window.town=o;window.got={size:[box.clientWidth,box.clientHeight],n:o.places.length,one:o.places.find(p=>p.h==='course/heat.html'),
      half:o.places.find(p=>p.h==='course/charging.html').state,here:o.here,next:o.next,go:typeof o.go,calm:o.calm,still:o.still.tagName,words:o.words};
      box.innerHTML='<button id=inTown>Shop</button>';window.card=1;return{stop(){window.stopped=1},back(){const was=card;window.card=0;return!!was}}}}""")
    t.open(q, 'site')
    got = q.evaluate('got')
    assert got['size'][0] == 1366 and got['size'][1] > 400 and got['n'] == len(DATA['pages']) and got['go'] == 'function' and got['still'] == 'IMG', got
    assert got['one']['state'] == 'done' and got['one']['part'] == 1 and got['half'] == 'open' and got['here'] == 'course.html' and got['next'] == 'course/charging.html', got
    said = []

    def each(x):
        for y in x.values() if isinstance(x, dict) else x:
            said.append(y) if isinstance(y, str) else each(y)
    each(got['words'])
    assert len(said) > 25 and all(w.startswith('~') for w in said) and got['words']['here'] == '~You are here', said
    assert q.evaluate("(b=>document.elementFromPoint(b.left+4,b.top+4)?.id)(document.querySelector('#inTown').getBoundingClientRect())") == 'inTown', 'what the town draws can be pressed'
    q.keyboard.press('Escape')
    assert q.evaluate('[card,Menu.view]') == [0, 'site'], 'a card on the town closes before the menu does'
    q.keyboard.press('Escape')
    assert q.evaluate('stopped') == 1 and not q.locator('#inTown').count() and q.evaluate('Menu.view') == ''
    q.evaluate("town.go('course/charging.html')")   # The town only knows the page. The menu knows the step.
    q.wait_for_url('**/course/charging.html#*')
    q.context.close()

    q = t.page()
    t.go(q, 'index.html')
    if not DATA['has'].get('find'):   # Until find.js is there, the search button opens the list of everything.
        q.locator('.mnFind').click()
        t.shown(q, 'site')
        q.keyboard.press('Escape')
        q.evaluate("window.Find={open(o,s){window.asked=[o.className,s];document.dispatchEvent(new CustomEvent('find:open'))},close(){}}")
        t.open(q, 'learn')
        q.locator('.mnFind').click()
        q.wait_for_function('window.asked')
        assert q.evaluate('asked') == ['mnFind', ''] and q.evaluate("Menu.view===''"), 'the menu makes room for the search'
    else:
        q.locator('.mnFind').click()
        q.wait_for_function('window.Find&&Find.on')
        q.keyboard.press('Escape')
        assert q.evaluate("document.activeElement.className") == 'mnFind'
        q.keyboard.press('/')
        q.wait_for_function('Find.on')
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


IN_TOWN = "document.querySelector('[data-town] .city-card:not([hidden])')?.shadowRoot.querySelector('h3').textContent||''"


def town(t):
    """The town at three sizes: into the hospital, the mine and the trade school and back, with a mouse, with keys only and with a finger. Then into a page."""
    names = {'hospital': 'Hospital', 'mine': 'Gold mine', 'trade': DATA['town']['places']['trade']}
    for w, h in SIZES:
        q = t.page(w, h, tries=LEARNED, reduced_motion='reduce')
        t.go(q, 'course/cycle.html')
        t.open(q, 'site')
        q.wait_for_selector('[data-town] .city-tag', state='attached')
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
            assert not card.is_visible() and q.evaluate('Menu.view') == 'site', (w, name)
        # Keys only: Tab into the town, arrows from place to place, Enter goes in, Escape comes back.
        q.locator('.mnName button' if not finger else '.mnSite').focus()
        for _ in range(8):
            q.keyboard.press('Tab')
            if q.evaluate("!!document.activeElement.closest('.city-list')"):
                break
        assert q.evaluate("!!document.activeElement.closest('.city-list')"), (w, 'the Tab key finds the town', q.evaluate(AT))
        names_all, ways = q.evaluate("""()=>{const L=[...document.querySelectorAll('[data-town] .city-list button')],from=document.activeElement,out=L.map(b=>['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].map(key=>{b.focus();b.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));return L.indexOf(document.activeElement)}));from.focus();return[L.map(b=>b.textContent.split('.')[0]),out]}""")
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
            assert q.evaluate('Menu.view') == 'site' and q.evaluate("document.activeElement.textContent.split('.')[0]") == name, (w, name, 'Escape goes back to the place')
        # Nothing of the town is left when the menu closes.
        q.keyboard.press('Escape')
        assert q.evaluate("Menu.view===''&&!Menu.city&&!document.querySelector('[data-town] .city-lay')"), w
        # A page out of the town: the hospital opens, and the menu is gone.
        t.open(q, 'site')
        q.wait_for_function('Menu.city')
        q.evaluate("Menu.city.open('hospital')")
        t.press(q, q.locator('.city-card a').first, finger)
        q.wait_for_url('**/system.html#hospital*')
        q.context.close()
    # The trade school shows doors to the long lists, not the lists. A door opens that way of the menu, not another page.
    q = t.page(tries=LEARNED, reduced_motion='reduce')
    t.go(q, 'library.html')
    t.open(q, 'site')
    q.wait_for_function('Menu.city')
    q.evaluate("Menu.city.open('trade')")
    assert q.locator('.city-card li').count() < 9, q.locator('.city-card li').all_inner_texts()
    q.locator('.city-card a[data-h="course.html"]').click()
    t.shown(q, 'learn')
    # One town for the front page and the menu: the menu takes it and gives it back.
    t.go(q, 'index.html')
    q.locator('.townPic').scroll_into_view_if_needed()
    q.wait_for_function("Menu.city&&document.querySelector('.townPic .city-tag')")
    t.open(q, 'site')
    q.wait_for_function("document.querySelectorAll('.city-lay').length===1&&!!document.querySelector('[data-town] .city-tag')")
    q.keyboard.press('Escape')
    q.wait_for_function("document.querySelectorAll('.city-lay').length===1&&!!document.querySelector('.townPic .city-tag')")
    q.context.close()
    return 'the hospital, the mine and the trade school and back at 3 sizes, and one town for the menu and the front page'


def early(t):
    """A press that comes before menu.js does is kept and answered. When menu.js never comes, the bar is plain links."""
    for name in ('simulator.html', 'course/heat.html', 'index.html'):
        for what, done in (('view', "window.Menu?.view==='learn'"), ('/', 'window.Find?.on'), ('Control+k', 'window.Find?.on')):
            q = t.page(tries=LEARNED)
            hold = []
            q.route('**/menu.js', lambda r: hold.append(r))
            q.goto(BASE + name + STILL, wait_until='commit')
            q.locator('.mn [data-view=learn]').wait_for()
            q.wait_for_function('document.documentElement.classList.contains("mnWait")')
            if what == 'view':
                t.press(q, q.locator('.mn [data-view=learn]'))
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
    q.locator('.mn [data-view=learn]').click()
    q.wait_for_url('**/course.html')
    q.context.close()
    t.errors = [e for e in t.errors if 'ERR_FAILED' not in e]
    return 'a click, "/" and Ctrl K before menu.js are answered, and without menu.js the links work'


DRAWS = """(()=>{window.draws=0;for(const C of [window.WebGL2RenderingContext,window.WebGLRenderingContext])if(C)for(const f of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
 const was=C.prototype[f];if(was)C.prototype[f]=function(...a){window.draws++;return was.apply(this,a)}}})()"""


def rest(t):
    """Nothing is drawn behind the menu or the search, and the page's own picture goes on afterwards. Slow without a graphics chip."""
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
        for start, done, stop in (("Menu.open('learn')", "Menu.view==='learn'", 'Menu.close()'), ("Menu.find(document.querySelector('.mnFind'),'')", 'window.Find?.on', 'Find.close()')):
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
    return 'nothing is drawn behind the menu and the search on 4 kinds of pages'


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
    q.locator('.mn [data-view=learn]').click()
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
            t.shown(q, 'build')
        assert not q.evaluate("document.querySelector('#choose').open")
        q.keyboard.press(stop)
        q.wait_for_function("document.querySelector('#choose').open&&!document.documentElement.classList.contains('mnOpen')")
    q.context.close()
    # A page with a Menu link of its own: the panel has the focus, not nothing.
    q = t.page()
    t.go(q, 'simulator.html#calls')
    dock = q.locator('.mnDock:visible').first
    dock.focus()
    q.keyboard.press('Enter')
    t.shown(q, 'site')
    q.wait_for_timeout(80)
    assert at()[1] == 'panel', at()
    q.keyboard.press('Escape')
    assert q.evaluate("document.activeElement.matches('.mnDock')")
    q.context.close()
    # "Keep going" on the page they are on goes back to where they were, or to the step of the lesson.
    q = t.page()
    t.go(q, 'course/cycle.html')
    q.wait_for_selector('.play h2')
    q.locator('.mn [data-view=learn]').focus()
    q.keyboard.press('Enter')
    t.shown(q, 'learn')
    q.locator('[data-do=stay]').focus()
    q.keyboard.press('Enter')
    assert q.evaluate("Menu.view===''&&!!document.activeElement.closest('.play')&&scrollY<200"), q.evaluate("[document.activeElement.outerHTML.slice(0,200),scrollY]")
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
    t.shown(q, 'site')
    q.go_back()
    q.wait_for_function("Menu.view===''")
    assert q.url == BASE + 'library.html', q.url
    t.press(q, q.locator('.mnSite'), True)
    t.shown(q, 'site')
    q.locator('.mnTabs [data-view=learn]').tap()
    t.shown(q, 'learn')
    q.locator('.mnMain .mnBtn').first.tap()
    q.wait_for_url(re.compile('course/'))
    q.go_back()
    q.wait_for_function("window.Menu&&Menu.view===''")
    assert q.url == BASE + 'library.html', q.url
    # Turning it keeps the focus, the open groups and the place.
    t.press(q, q.locator('.mnSite'), True)
    t.shown(q, 'site')
    q.locator('.mnTabs [data-view=learn]').tap()
    t.shown(q, 'learn')
    q.locator('.mnFold').nth(3).click()
    q.set_viewport_size({'width': 844, 'height': 390})
    q.wait_for_timeout(200)
    assert at()[1] == 'panel', at()
    q.set_viewport_size({'width': 390, 'height': 844})
    q.wait_for_timeout(200)
    assert at()[1] == 'panel', at()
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
            assert q.evaluate("['.mnFind','.mnSite'].every(s=>document.querySelector(s).getBoundingClientRect().width>20)"), (px, w)
            for v in VIEWS:
                q.evaluate('v=>Menu.open(v)', v)
                t.shown(q, v)
                bad = q.evaluate("""(()=>{const s=Menu.panel.querySelector('.mnScroll'),W=innerWidth,out=[];
 for(const e of s.querySelectorAll('.mnIn a,.mnIn button,.mnIn h2,.mnIn h3')){if(e.closest('.sr,[data-town],.mnTown')||e.matches('.sr')||!e.getClientRects().length)continue;const r=e.getBoundingClientRect();if(r.right>W+1||r.left<-1)out.push([e.textContent.slice(0,30),Math.round(r.left),Math.round(r.right)])}
 const t=[...Menu.panel.querySelectorAll('.mnTabs b')].filter(e=>e.getClientRects().length).map(e=>{const g=document.createRange();g.selectNodeContents(e);return g.getBoundingClientRect()});for(let i=0;i<t.length;i++)if(t[i].right>W||i&&t[i].left-t[i-1].right<2)out.push(['tab '+i,Math.round(t[i].left),Math.round(t[i].right)]);return out})()""")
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
    for v in ('learn', 'pass'):
        t.open(q, v)
        card = q.evaluate("Menu.panel.querySelector('.given').textContent")
        assert 'HVAC 101' in card and '1 of 2 done' in card and 'Core' in card, card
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
    # Core comes first until most of it was asked. Then the student picks a type, and Type II is the first one offered.
    first = "(()=>{const m=Menu.panel.querySelector('.mnMain');return[m.querySelector('.mnT').textContent,m.querySelector('.mnBtn').getAttribute('href').split('#')[1]]})()"
    for did, bad, want in ((20, [1, 2, 3, 4], 'section=core'), (60, [1, 2, 3], 'section=type2')):
        q = t.page(tries=[{'kind': 'exam', 'ref': 'core', 'id': 'exam/core', 'of': did, 'bad': bad}])
        t.go(q, 'course.html')
        # The ids of a made-up try are not real questions, so they get real ones here.
        q.evaluate("n=>{const k=Object.keys(localStorage).find(k=>k.startsWith('frostline-try-')),d=JSON.parse(localStorage[k]);d.items.forEach((x,i)=>x.id='exam/core-'+String(i+1).padStart(2,'0'));localStorage[k]=JSON.stringify(d)}", did)
        t.go(q, 'course.html')
        t.open(q, 'pass')
        assert q.evaluate(first)[1] == want, (did, q.evaluate(first))
        q.context.close()
    return 'a due date and the next thing on a list, the exact question of an exam, and Core before the types'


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


PARTS = {'bar': bar, 'open': open_, 'same': same, 'path': path, 'go': go, 'own': own, 'keys': keys, 'names': names, 'phone': phone, 'plain': plain, 'words': words, 'calm': calm, 'exact': exact, 'seams': seams, 'town': town, 'early': early, 'rest': rest, 'typing': typing, 'lost': lost, 'large': large, 'given': given, 'picks': picks, 'walked': walked}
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
