"""Works the recovery bench the way a student would: the guided job, finding the problem, and the whole job alone.

Serve the site folder, then run:  python tests/bench_page.py http://127.0.0.1:8111/ [part ...]
Parts: recover repair evacuate find-leak find-wet find-oil job mistakes page fit clear written back moving. With none named it runs them all.
Add --read to print every reason the student is given, right and wrong. Add --all and the part back jumps from every step to every other.
Add --shots:FOLDER to save a picture of every deeper page.
Needs Playwright for Python and Chrome. Nothing else is drawn, so it is quick; look at pictures separately.
"""
import ast
import json
import re
import sys
import time
from pathlib import Path

from play import BASE, MOST_MESHES, MOST_TRIANGLES, TOUCH, launch
from playwright.sync_api import sync_playwright

GUIDED = ('recover', 'repair', 'evacuate', 'find-leak', 'find-wet', 'find-oil')
SHOTS = next((a[8:] for a in sys.argv if a.startswith('--shots:')), '')   # a folder for one picture of every deeper page
PARTS = [a for a in sys.argv[2:] if not a.startswith('--')] or [*GUIDED, 'job', 'mistakes', 'page', 'fit', 'clear', 'written', 'back', 'moving']


def visit(browser, part, **more):
    context = browser.new_context(**{'viewport': {'width': 1100, 'height': 700}, 'reduced_motion': 'reduce', **more})
    page, errors = context.new_page(), []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(f'{BASE}bench.html?rigq=-2&rush#{part}')
    page.wait_for_function('window.Bench&&Bench.page&&Bench.page.on&&Bench.page.on.rig', timeout=60_000)
    return context, page, errors


def light(page, where):
    stats = page.evaluate('Rig.current.rig.stats()')
    assert stats['triangles'] <= MOST_TRIANGLES and stats['meshes'] <= MOST_MESHES, (where, stats)
    return stats


def press(page, label):
    page.locator('.task .names button').filter(has_text=re.compile(f'^{re.escape(label)}$')).click()


# Text a student must never see: a number that is not there yet, or a piece of the program.
BROKEN = re.compile(r'NaN|undefined|\bnull\b|Infinity|\[object|=>|\$\{|[\u2013\u2014]')


def words(page, where, selector='.play-card, .play-reads'):
    """Everything on the card right now, and it has to make sense."""
    said = ' '.join(page.locator(selector).all_inner_texts())
    assert not BROKEN.search(said), (*where, 'broken text', BROKEN.search(said).group(), said[-400:])
    return said


def seen(page, where, wide=True):
    """What the code hides is gone, every button says what it does and can be tapped, and the buttons over the picture are inside it and clear of each other."""
    wrong = page.evaluate('''wide=>{const host=document.querySelector('.play'),box=host.getBoundingClientRect(),out=[],there=e=>{const r=e.getBoundingClientRect();return r.width>2&&r.height>2};
      for(const e of host.querySelectorAll('[hidden]'))if(there(e))out.push('hidden, but it shows: '+e.outerHTML.slice(0,100));
      for(const b of host.querySelectorAll('button'))if(there(b)&&!(b.textContent.trim()||b.getAttribute('aria-label')))out.push('a button that says nothing: '+b.outerHTML.slice(0,100));
      for(const b of document.querySelectorAll('.modes button,.chapters button,.play-tools button,.places button,.play-foot button')){const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,e=there(b)&&!b.disabled&&document.elementFromPoint(x,y);if(e&&!b.contains(e))out.push(`something is in the way of ${b.textContent||b.getAttribute('aria-label')}: ${e.outerHTML.slice(0,80)}`)}
      const list=wide?[...host.querySelectorAll('.play-tools button,.places button')].filter(there).map(b=>[b.textContent.trim()||b.getAttribute('aria-label'),b.getBoundingClientRect()]):[];
      for(const [n,r] of list)if(r.top<box.top||r.left<box.left||r.right>box.right||r.bottom>box.bottom)out.push('cut off: '+n);
      list.forEach(([a,r],i)=>{for(const [b,q] of list.slice(i+1))if(Math.min(r.right,q.right)-Math.max(r.left,q.left)>1&&Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top)>1)out.push(`${a} is on top of ${b}`)});
      return out}''', wide)
    assert not wrong, (*where, wrong)


def deeper(page, i, where):
    """The page behind Go deeper: nothing on it is broken, it opens, it fits, and closing it leaves the bench and the student where they were."""
    faults = page.evaluate(f'Rig.current.api.deep.check({i})')
    assert not faults, (*where, 'on the deeper page:', faults)
    page.wait_for_timeout(700)   # two taps on one spot within .6 s count as one
    before = page.evaluate(STANDS)
    page.locator('.dig-deep').click()
    page.wait_for_function('document.querySelector(".deep.open")&&!Rig.current.rig.flying')
    words(page, (*where, 'deeper'), '.deep')
    assert page.evaluate('(e=>e.scrollWidth-e.clientWidth)(document.querySelector(".deep-roll"))') <= 1, (*where, 'the deeper page runs off its side')
    if SHOTS:
        page.wait_for_timeout(700)   # with motion turned off the view comes up out of the dark
        page.evaluate('Rig.current.rig.frame(1)')
        page.screenshot(path=f'{SHOTS}/{where[0]}-{i + 1:02d}.png', timeout=120_000)
    page.keyboard.press('Escape')
    page.wait_for_function('!document.querySelector(".deep")&&!Rig.current.rig.flying')
    page.wait_for_timeout(300)
    after = page.evaluate(STANDS)
    moved = [k for k in {*before, *after} if k != 'puffs' and before.get(k) != after.get(k)]   # bubbles and vapor fade by themselves
    assert not moved, (*where, 'the bench does not stand as it did before the deeper page', [(k, before.get(k), after.get(k)) for k in moved[:6]])


def guided(browser, part, spot=None):
    """Every wrong answer on every step, then the right one. The lesson has to react, explain and move on."""
    if part == 'find-leak' and spot is None:
        # The leak hides in one of five places. Play them all.
        for n in range(5):
            guided(browser, part, n)
        return
    began = time.time()
    context, page, errors = visit(browser, part)
    if spot is not None:
        page.evaluate('v=>{const r=Math.random;Math.random=()=>v;Bench.page.open("find-leak");Math.random=r}', (spot + .5) / 5)
    stops, most, told_wrong = page.evaluate('Rig.current.L.stops.length'), {'meshes': 0, 'triangles': 0}, []
    for i in range(stops):
        page.wait_for_function(f'Rig.current.step==={i}&&!Rig.current.rig.flying')
        page.wait_for_timeout(250)
        where = (part, i + 1, page.locator('.play-head h2').inner_text(), *([] if spot is None else [f'leak {spot + 1}']))
        kind = page.evaluate('Rig.current.api.task&&Rig.current.api.task.kind')
        note, solved = page.locator('.task .note'), f'Rig.current.api.score[{i}]!==null'
        words(page, where)
        assert page.evaluate(f'(s=>!(s.play&&typeof s.why==="function"&&!s.late))(Rig.current.L.stops[{i}])'), (*where, 'the reason quotes the machine, so it has to wait for the machine: add late:true')

        def refused(what):
            """A wrong answer: it says why, and the step is still open."""
            said = note.inner_text().strip()
            assert len(said) > 12 and not page.evaluate(solved), (*where, what, 'has to be told why it is wrong', said)
            words(page, (*where, what))
            told_wrong.append(said)
        want = page.evaluate(f'(s=>[].concat((s.pick||s.order||{{}}).want||[]))(Rig.current.L.stops[{i}])')
        asked = page.locator('.task').inner_text() if kind else ''
        if kind == 'ask':
            right = page.evaluate(f'Rig.current.L.stops[{i}].ask.c')
            buttons = page.locator('.task .answers button')
            for n in range(buttons.count()):
                if n != right:
                    buttons.nth(n).click()
                    refused(buttons.nth(n).inner_text())
            buttons.nth(right).click()
        elif kind in ('pick', 'order'):
            page.wait_for_timeout(750)   # Slow walls and lids have to finish moving first.
            reach = page.evaluate(TOUCH)
            assert not reach['bad'], (*where, 'from this view', reach['bad'])
            page.locator('.task .names summary').click()
            told = {w: page.evaluate('n=>Rig.PARTS[n]?.[0]', w) for w in want}
            assert all(told.values()), (*where, 'a part with no name', told)
            names = page.evaluate('[...document.querySelectorAll(".task .names button")].map(b=>b.textContent)')
            if kind == 'pick':
                for n in names:
                    if n not in told.values():
                        press(page, n)
                        refused(n)
                page.mouse.click(*reach['spot'])
            else:
                # In an order step every other button is wrong at every point.
                for k, w in enumerate(want):
                    for n in names:
                        if n not in [told[x] for x in want[:k + 1]]:
                            press(page, n)
                            refused(n)
                    press(page, told[w])
        elif kind in ('slide', 'turn'):
            # All the way over at once: too much has to say so.
            if page.evaluate(f'(s=>{{const q=s.slide||s.turn;return q.goal(q.max??1,null,Rig.current)!==true}})(Rig.current.L.stops[{i}])'):
                page.evaluate('()=>{const e=document.querySelector(".task input[type=range]");e.value=e.max;e.dispatchEvent(new Event("input",{bubbles:true}))}')
                page.wait_for_timeout(600)
                refused('all the way over')
            for k in range(41):
                page.evaluate('k=>{const e=document.querySelector(".task input[type=range]");if(e){e.value=+e.min+(+e.max-+e.min)*k;e.dispatchEvent(new Event("input",{bubbles:true}))}}', k / 40)
                page.wait_for_timeout(420 if kind == 'slide' else 110)
                if page.evaluate(solved):
                    break
        elif kind == 'place':
            page.locator('.task .names summary').click()
            spots = page.evaluate(f'(s=>Object.keys(typeof s==="function"?s(Rig.current):s))(Rig.current.L.stops[{i}].place.spots)')
            right = page.evaluate(f'Rig.current.L.stops[{i}].place.want')
            buttons = page.locator('.task .names button')
            for s in [x for x in spots if x != right]:
                buttons.nth(spots.index(s)).click()
                page.wait_for_function('document.querySelector(".task .note.no")?.textContent.trim()', timeout=8000)
                refused(s)
                page.wait_for_timeout(1100)
            buttons.nth(spots.index(right)).click()
        if kind:
            page.wait_for_function(solved, timeout=12_000)
            assert page.locator('.play-body .why').inner_text().strip(), where
        page.wait_for_function('!Rig.current.busy', timeout=45_000)
        assert not errors, (*where, errors)
        said = words(page, where)
        if not spot:
            deeper(page, i, where)
        if kind == 'ask' and '--read' in sys.argv:
            told_wrong.insert(0, 'QUESTION ' + asked)
        if '--read' in sys.argv:
            print('\n'.join([f'  {i + 1}. {where[2]}', *(f'     wrong: {t}' for t in told_wrong), f'     right: {said}'.replace('\n', ' ')]))
        told_wrong.clear()
        stats = light(page, where)
        most = {k: max(most[k], stats[k]) for k in most}
        page.locator('.onward').last.click()
    page.wait_for_function('document.querySelector(".tallyPlay")')
    words(page, (part, 'the end'))
    assert page.evaluate('n=>JSON.parse(localStorage.getItem("frostline-play-1"))[n].done', 'bench-' + part)
    if part == 'evacuate':
        rows = page.locator('.record tr')
        assert rows.count() >= 10, rows.count()
    # Every move the lesson makes for the student is one the rules allow, and none of them is a mistake.
    refused = page.evaluate('Rig.current.refused||[]')
    assert not refused, (part, 'the lesson made a move the job turns down', refused)
    if not part.startswith('find'):
        told = page.evaluate('Rig.current.J.S.events.map(e=>e.id)')
        assert not told, (part, 'the lesson made a mistake', told)
    if part == 'evacuate' or part.startswith('find'):
        test = page.evaluate('(j=>[j.kind,Math.round(j.end)])(Rig.current.J.judge())')
        assert test[0] == 'tight' and test[1] < 500, (part, 'has to end tight and dry', test)
    context.close()
    print(f'{part}: {stops} steps, at most {most["meshes"]} pieces and {most["triangles"]:,} triangles, {time.time() - began:.0f} s')


class Hands:
    """The controls beside the picture, by the words a student reads."""

    def __init__(self, page):
        self.page = page

    def ctl(self, kind, label):
        return self.page.locator(f'.ctl:not([hidden]):has({kind})').filter(has=self.page.locator(f'span:text-is("{label}")')).locator(kind).first

    def go(self, place):
        self.page.locator('.places button').filter(has_text=re.compile(f'^{re.escape(place)}$')).click()
        seen(self.page, ('job', place))

    def do(self, label):
        self.page.locator('.ctl:not([hidden]) .do').filter(has_text=label).first.click()

    def switch(self, label):
        self.ctl('.sw', label).click()

    def choose(self, label, value):
        self.ctl('select', label).select_option(value)

    def slide(self, label, value):
        self.ctl('input', label).evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}', value)

    def run(self, minutes):
        self.page.evaluate('m=>{for(let t=0;t<m-1e-9&&!Rig.current.J.halt;t+=.25)Rig.current.run(.25)}', minutes)

    def until(self, test, most=90, step=.25):
        """Let the clock run until something is true of (r)eading and (S)tate."""
        return self.page.evaluate('([f,m,h])=>{const J=Rig.current.J,ok=new Function("r","S","return "+f);let t=0;while(t<m&&!J.halt&&!ok(J.read(),J.S)){Rig.current.run(h);t+=h}return ok(J.read(),J.S)}', [test, most, step])

    def back(self, title):
        """A mistake has stopped the clock. Read it and go on."""
        said = self.page.locator('.play-head h2').inner_text()
        assert said == title and self.page.locator('.cost').inner_text().strip(), (said, title)
        self.page.locator('.onward').filter(has_text='Back to work').click()

    def next(self):
        return self.page.evaluate('Rig.current.J.next()?.id')

    def events(self):
        return self.page.evaluate('Rig.current.J.S.events.map(e=>e.id)')


def hook_up(h):
    h.go('Truck'); h.do('Put on glasses and gloves')
    h.go('Unit and ports'); h.do('Read the data plate')
    for tool in ('Core tool, suction port', 'Core tool, liquid port', 'Suction core', 'Liquid core'):
        h.switch(tool)
    h.go('Gauge set'); h.choose('Blue hose', 'suction'); h.choose('Red hose', 'liquid')
    h.go('Unit and ports'); h.switch('Suction tool valve'); h.switch('Liquid tool valve')
    h.go('Cylinder and scale'); h.choose('Cylinder', 'A'); h.do('Zero the scale')
    h.go('Recovery machine'); h.choose('Gray hose', 'vapor')
    h.go('Gauge set'); h.choose('Yellow hose', 'in')


def purge_and_open(h):
    h.go('Gauge set'); h.slide('Blue valve', .2); h.do('Purge the yellow hose'); h.slide('Blue valve', 0)
    h.go('Cylinder and scale'); h.switch('Vapor valve')
    h.go('Recovery machine'); h.do('Purge the gray hose')
    h.go('Recovery machine'); h.switch('Outlet valve'); h.choose('Inlet valve', 'recover')
    h.go('Gauge set'); h.slide('Red valve', 1)
    h.go('Recovery machine'); h.switch('Power')


def job(browser, part='job'):
    """The whole job alone, through the controls, with no mistakes."""
    began = time.time()
    context, page, errors = visit(browser, 'job')
    h = Hands(page)
    light(page, 'job')
    hook_up(h); purge_and_open(h)
    assert h.until('r.liquid<.05', 30), 'liquid did not come out'
    h.go('Gauge set'); h.slide('Blue valve', 1)
    assert h.until('r.sys<=-8', 40), 'never reached the vacuum'
    h.go('Recovery machine'); h.switch('Power'); h.run(5); h.switch('Power'); h.until('r.sys<=-8', 20); h.switch('Power')
    h.go('Recovery machine'); h.choose('Inlet valve', 'purge'); h.switch('Power'); h.run(1.5); h.switch('Power'); h.choose('Inlet valve', 'closed'); h.switch('Outlet valve')
    h.go('Cylinder and scale'); h.switch('Vapor valve'); h.do('Write down the weight')
    print('  recovered', page.evaluate('Bench.record(Rig.current.J).slice(1,4).map(r=>r.join(": ")).join("; ")'), '| next', h.next(), '|', h.events())
    h.go('Gauge set'); h.slide('Blue valve', 0); h.slide('Red valve', 0)
    h.go('Truck'); h.choose('What is out on the slab', 'nitrogen')
    h.go('Gauge set'); h.choose('Yellow hose', 'n2')
    h.go('Nitrogen'); h.switch('Tank valve'); h.slide('Regulator', .005); h.go('Gauge set'); h.slide('Blue valve', .3); assert h.until('r.sys>=0', 5, .05), 'the vacuum was not broken'
    h.slide('Blue valve', 0); h.go('Nitrogen'); h.slide('Regulator', 0)
    h.go('Unit and ports'); h.do('Open the liquid line at the drier'); h.do('Fit the new drier, arrow toward the house')
    h.go('Gauge set'); h.slide('Red valve', 1); h.slide('Blue valve', 1); h.go('Nitrogen'); h.slide('Regulator', .625); h.run(3)
    h.go('Gauge set'); h.slide('Red valve', 0); h.slide('Blue valve', 0); h.run(15.5)
    h.go('Unit and ports'); h.do('Soap the joints you touched')
    assert 'Not a bubble' in page.locator('.play-body .note').inner_text()
    print('  tested at', page.evaluate('Math.round(Rig.current.J.read().sys)'), 'psig | next', h.next(), '|', h.events())
    h.go('Nitrogen'); h.switch('Tank valve'); h.switch('Bleed valve at the regulator'); h.slide('Regulator', 0); h.go('Gauge set'); h.slide('Blue valve', .3); h.run(6); assert h.next() == 'vac', h.next()
    h.slide('Blue valve', 0); h.choose('Blue hose', '')
    h.go('Unit and ports'); h.switch('Suction tool valve'); h.switch('Liquid tool valve')
    h.go('Truck'); h.choose('What is out on the slab', 'evacuate')
    h.go('Vacuum pump'); h.choose('1/2 inch hose', 'pump'); h.choose('Micron gauge', 'system'); h.switch('Gas ballast'); h.switch('Pump'); h.switch('Valve at the pump'); h.switch('Suction tool valve')
    assert h.until('r.microns<2000', 40), 'the pump did not pull down'
    h.switch('Gas ballast'); assert h.until('r.microns<260', 60), 'the pump did not finish'
    h.switch('Suction tool valve'); h.switch('Valve at the pump'); h.switch('Gas ballast'); h.switch('Pump'); h.do('Time the standing test'); h.run(10.5)
    print('  standing test', page.evaluate('Math.round(Rig.current.J.read().microns)'), 'microns | next', h.next(), '|', h.events())
    h.go('Unit and ports'); h.choose('Charge to weigh in', '6.5')
    assert '25 feet' in page.locator('.play-body .note').inner_text() and h.next() == 'set'
    h.choose('Charge to weigh in', '6.875')
    h.go('Truck'); h.choose('What is out on the slab', 'charge')
    h.go('New refrigerant'); h.switch('Cylinder'); h.switch('Cylinder stands'); h.go('Gauge set'); h.choose('Yellow hose', 'fresh')
    h.go('New refrigerant'); h.slide('Cylinder valve', .2); h.go('Gauge set'); h.slide('Red valve', 1); h.do('Purge the hoses at the liquid tool'); h.go('New refrigerant'); h.slide('Cylinder valve', 0); h.do('Zero the scale')
    h.go('Unit and ports'); h.switch('Liquid tool valve'); h.run(.5); h.go('New refrigerant')
    assert h.until('r.sys>=4', 1, .1), 'nothing went in'
    h.do('Take the micron gauge off'); h.slide('Cylinder valve', .5)
    assert h.until('S.fresh.given>=6.86', 30, .02), 'the charge did not go in'
    h.slide('Cylinder valve', 0); h.go('Unit and ports'); h.switch('Liquid tool valve'); h.go('Gauge set'); h.slide('Red valve', 0)
    print('  charged', page.evaluate('Rig.current.J.S.fresh.given.toFixed(2)'), '| next', h.next(), '|', h.events())
    h.go('Truck'); h.do('Finish the record')
    assert 'still hold' in page.locator('.play-body .note').inner_text(), 'the hoses are still full'
    h.choose('What is out on the slab', 'recover'); h.go('Recovery machine'); h.choose('Gray hose', 'vapor'); h.go('Cylinder and scale'); h.switch('Vapor valve'); h.go('Recovery machine'); h.do('Purge the gray hose'); h.switch('Outlet valve')
    h.go('Gauge set'); h.choose('Yellow hose', 'in'); h.slide('Red valve', 1); h.go('Recovery machine'); h.choose('Inlet valve', 'recover'); h.switch('Power')
    assert h.until('S.line<.01', 5), 'the hoses did not empty'
    h.choose('Inlet valve', 'purge'); h.run(1); h.switch('Power'); h.choose('Inlet valve', 'closed'); h.go('Cylinder and scale'); h.switch('Vapor valve')
    print('  hoses emptied | next', h.next(), '|', h.events())
    h.go('Truck'); h.do('Finish the record'); h.go('Gauge set'); h.choose('Red hose', '')
    h.go('Unit and ports'); h.switch('Suction core'); h.switch('Liquid core'); h.switch('Core tool, suction port'); h.switch('Core tool, liquid port'); h.do('Cap the ports')
    page.wait_for_function('document.querySelector(".record")', timeout=8000)
    print('  ', page.locator('.play-head h2').inner_text(), '|', page.locator('.tallyPlay').inner_text(), '|', h.events())
    assert not errors, errors
    assert not h.events() and page.locator('.record tr').count() >= 10, h.events()
    kept = page.evaluate("Record.tries({kind:'bench',ref:'bench-job'}).map(t=>[t.end>0,t.right,t.done,t.of])")
    assert len(kept) == 1 and kept[0][0] and kept[0][1] == kept[0][2] == kept[0][3] >= 10, ('My record keeps the job', kept)
    context.close()
    print(f'job: done alone with no mistakes, {time.time() - began:.0f} s')


def mistakes(browser, part='mistakes'):
    """The ones that matter. The clock stops, the card says what it cost, and the job can go on."""
    began = time.time()
    context, page, errors = visit(browser, 'job')
    h = Hands(page)
    h.go('Gauge set'); h.choose('Blue hose', 'suction')
    h.back('Gloves and glasses first')
    h.go('Truck'); h.do('Put on glasses and gloves'); h.go('Cylinder and scale')
    h.choose('Cylinder', 'C'); h.back('That cylinder holds R-22')
    h.choose('Cylinder', 'B'); h.back('Not enough room in that one')
    context.close()
    context, page, errors2 = visit(browser, 'job')
    h = Hands(page); hook_up(h)
    # The cylinder valve is still shut.
    h.go('Recovery machine'); h.switch('Outlet valve'); h.choose('Inlet valve', 'recover'); h.go('Gauge set'); h.slide('Red valve', 1); h.go('Recovery machine'); h.switch('Power'); h.run(4)
    print('  after a shut valve', page.locator('.play-head h2').inner_text(), h.events())
    page.locator('.onward').filter(has_text='Back to work').click()
    assert 'trip' in h.events()
    # Hint and "do this for me" always get a stuck student moving again.
    left = page.evaluate('Bench.STEPS.filter(s=>!s.done(Rig.current.J.S,Rig.current.J)).length')
    page.locator('.play-foot .hint').click()
    assert len(page.locator('.play-body .note').inner_text()) > 20
    for _ in range(left + 2):
        if page.locator('.record').count():
            break
        page.locator('.onward').filter(has_text='Do this step for me').click()
        page.wait_for_timeout(120)
        if page.locator('.onward').filter(has_text='Back to work').count():
            page.locator('.onward').filter(has_text='Back to work').click()
    page.wait_for_timeout(400)
    assert page.locator('.record').count() == 1, h.next()
    # The record stays up while a student looks around.
    page.locator('.places button').filter(has_text='Truck').click()
    page.wait_for_timeout(300)
    spot = page.evaluate('''()=>{const g=Rig.current.rig,r=g.canvas.getBoundingClientRect();
      for(let j=1;j<30;j++)for(let i=1;i<46;i++){const x=r.left+i/46*r.width,y=r.top+j/30*r.height;if(document.elementFromPoint(x,y)===g.canvas&&g.hit({clientX:x,clientY:y})?.name)return[x,y]}}''')
    assert spot, 'nothing to tap after the job'
    page.mouse.click(*spot)
    assert page.locator('.record').count() == 1 and page.locator('.onward').filter(has_text='Do it again').count() == 1
    kept = page.evaluate("Record.tries({kind:'bench',ref:'bench-job'}).filter(t=>t.end&&!t.left).map(t=>[t.right,t.done])")
    assert len(kept) == 1 and kept[0][0] < kept[0][1], ('My record says what went wrong', kept)
    assert not errors + errors2, errors + errors2
    context.close()
    print(f'mistakes: stopped, explained and carried on, {time.time() - began:.0f} s')


def page_checks(browser, part='page'):
    """Phones, keyboard, and a browser with no 3D."""
    began = time.time()
    context, page, errors = visit(browser, 'recover')
    for mode in ('recover', 'evacuate', 'job', 'find-wet'):
        page.evaluate('m=>Bench.page.open(m)', mode)
        for width in (390, 320):
            page.set_viewport_size({'width': width, 'height': 740})
            page.wait_for_timeout(250)
            over = page.evaluate('document.documentElement.scrollWidth-innerWidth')
            tall = page.evaluate('Rig.current.rig.size()')
            assert over <= 0, (mode, width, 'runs off the side by', over)
            # Beside a chart the picture is lower, so that the question and its answers fit under it.
            assert tall[1] >= (145 if page.locator('.play .float').count() else 240) and page.locator('.play-card h2').is_visible(), (mode, width, tall)
            seen(page, (mode, width), wide=False)
            top = page.evaluate('()=>{scrollTo(0,document.querySelector(".play").offsetTop+150);const t=document.querySelector(".play-stage").getBoundingClientRect().top;scrollTo(0,0);return Math.round(t)}')
            assert top == 0, (mode, width, 'the picture has to stay in sight while the controls move under it', top)
    # On a usual phone a question about the chart shows the chart and every answer at once.
    page.set_viewport_size({'width': 390, 'height': 844})
    for mode, step in (('find-leak', 0), ('find-wet', 0), ('find-oil', 0), ('evacuate', 5)):
        page.evaluate('m=>Bench.page.open(m)', mode)
        page.evaluate('i=>Rig.current.api.go(i)', step)
        page.wait_for_timeout(700)
        gone = page.evaluate('''()=>{scrollTo(0,document.querySelector('.play').offsetTop);const low=document.querySelector('.play-foot').getBoundingClientRect().top,chart=document.querySelector('.play .float').getBoundingClientRect();
          return{chart:Math.round(chart.top),answers:[...document.querySelectorAll('.play-body button')].filter(b=>b.offsetHeight&&!b.closest('details')).map(b=>[b.textContent.trim().slice(0,30),Math.round(b.getBoundingClientRect().bottom-low)])}}''')
        assert gone['chart'] >= 0 and len(gone['answers']) == 3 and all(d <= 0 for _, d in gone['answers']), (mode, step, 'an answer is off the screen', gone)
    page.set_viewport_size({'width': 1100, 'height': 700})
    # Three ways to use the bench, by keyboard.
    page.locator('.modes button').nth(1).focus(); page.keyboard.press('Enter')
    assert page.evaluate('Bench.page.mode') == 'job' and page.locator('.modes [aria-current]').count() == 1
    place = page.locator('.places button').filter(has_text='Truck'); place.focus(); page.keyboard.press('Enter')
    page.locator('.ctl:not([hidden]) .do').first.focus(); page.keyboard.press('Enter')
    assert page.evaluate('Rig.current.J.S.wear.gloves&&Rig.current.J.S.wear.glasses') is True
    unnamed = page.evaluate('[...document.querySelectorAll("[data-bench] button,[data-bench] input,[data-bench] select")].filter(e=>!e.closest("[hidden]")&&!(e.getAttribute("aria-label")||e.textContent.trim()||e.closest("label")?.textContent.trim())).map(e=>e.outerHTML.slice(0,120))')
    assert not unnamed, unnamed
    text = page.locator('.benchText').inner_text()
    assert len(text) > 4000 and not re.search('[\u2013\u2014]', text)
    assert not errors, errors
    context.close()
    # No WebGL: the page says so and the job is still there to read.
    context = browser.new_context(viewport={'width': 1000, 'height': 700})
    context.add_init_script('const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return/webgl/.test(t)?null:g.call(this,t,...a)}')
    page, errors = context.new_page(), []
    page.on('pageerror', lambda e: errors.append(str(e)))
    for part in ('recover', 'job'):
        page.goto(f'{BASE}bench.html?part={part}')
        page.wait_for_selector('.play-none')
        assert page.locator('.benchText').is_visible() and page.locator('.benchText li').count() > 20
    assert not errors, errors
    context.close()
    print(f'page: phones, keyboard and no 3D, {time.time() - began:.0f} s')


def answer(page):
    """Give the right answer the way a student does. A slider goes to the middle of what counts as right."""
    page.evaluate('''()=>{const c=Rig.current,s=c.L.stops[c.step],q=s.slide||s.turn,box=document.querySelector('.task input[type=range]');
      if(q&&box){const good=[];for(let v=+box.min;v<=+box.max+1e-9;v+=+box.step||.01)if(q.goal(v,c)===true)good.push(v);box.value=good[good.length>>1];box.dispatchEvent(new Event('input',{bubbles:true}))}
      if(c.api.task)c.api.right()}''')
    page.wait_for_function('document.querySelector(".play-body .why")&&!Rig.current.busy&&!document.querySelector(".onward").disabled', timeout=60_000)


def fit(browser, part='fit'):
    """The same measurements the lessons get from tests/lesson_fit.py, on the same screens. That file runs as soon as it is imported, so only its text is read."""
    began, text, found = time.time(), (Path(__file__).parent / 'lesson_fit.py').read_text('utf8'), {}
    sizes, measure = ast.literal_eval(re.search(r'^SIZES = (.*)$', text, re.M)[1]), re.search(r"^MEASURE = '''(.*?)'''", text, re.M | re.S)[1]
    for chapter in GUIDED:
        context, page, errors = visit(browser, chapter)
        for i in range(page.evaluate('Rig.current.L.stops.length')):
            for state in ('question', 'answer'):
                page.set_viewport_size({'width': 1366, 'height': 650})
                if state == 'question':
                    page.evaluate('i=>{Rig.current.api.go(i)}', i)
                else:
                    answer(page)
                page.wait_for_function('!Rig.current.rig.flying')
                for width, height in sizes:
                    page.set_viewport_size({'width': width, 'height': height})
                    page.wait_for_timeout(50)
                    for bad in page.evaluate(measure):
                        # With a chart on a phone the picture is low on purpose. page_checks looks that the chart and every answer show at once.
                        if 'picture scrolls away' in bad and page.locator('.play .float').count() and page.evaluate('Rig.current.rig.size()[1]>=innerHeight*.195'):
                            continue
                        found.setdefault(f'{chapter} step {i + 1}, {state}: {bad}', []).append(f'{width}x{height}')
        assert not errors, errors
        context.close()
    assert not found, found
    print(f'fit: every step fits every screen, {time.time() - began:.0f} s')


# What stands where, where the student looks from, what the job knows, and what the student reads. Places are in inches. How far a round knob or a rod has turned does not show.
STANDS = '''()=>{const T=THREE,c=Rig.current,Y=c.yard,S=c.J.S,o={},r=(v,k=20)=>Math.round(v*k)/k,q=new T.Quaternion,p=new T.Vector3,f=new T.Vector3,shown=x=>{for(;x;x=x.parent)if(!x.visible)return false;return true};c.rig.world.updateMatrixWorld(true);
 const put=(k,x)=>{let n=k,i=2;while(n in o)n=k+' '+i++;if(!shown(x))return void(o[n]='hidden');x.getWorldPosition(p);x.getWorldQuaternion(q);o[n]=[...p.toArray().map(v=>r(v*12)),...f.set(1,0,0).applyQuaternion(q).toArray(),...f.set(0,1,0).applyQuaternion(q).toArray()].map(v=>r(v))};
 for(const k in Y.W)Y.W[k]?.traverse?.(x=>{const n=x.userData.part||'';if(x===Y.W[k]||n)put(k+' '+n,x);if(/Knob$|Rod2?$|Tip2?$|Screw$/.test(n)&&Array.isArray(o[k+' '+n]))o[k+' '+n].length=3});
 for(const k of ['blue','red','yellow','out','vac']){const h=Y.hose(k);if(h){const l=h.line.userData.path;o['hose '+k]=shown(h.line)?[h.p,l.find(x=>x.d>=l.at(-1).d/2).p].flatMap(v=>v.toArray().map(x=>r(x*12))).concat(h.w.toArray().map(v=>r(v))):'hidden'}}
 let puffs=0;c.rig.world.traverse(x=>{if(x.userData.loose&&(x.isSprite||x.userData.shell)&&shown(x))puffs++});o.puffs=[puffs];
 const flat=(x,at)=>{for(const k in x){const v=x[k];if(v&&typeof v==='object'){if(!Array.isArray(v))flat(v,at+k+'.')}else if(typeof v!=='function')o['job '+at+k]=typeof v==='number'?[v]:String(v)}};for(const k of ['wear','tool','core','ball','hose','valve','mac','n2','pump','fresh','knob','did','air','scale','sys','cyl','rec'])flat(S[k],k+'.');for(const k of ['out','tank','drier'])o['job '+k]=String(S[k]);o['job mistakes']=S.events.map(e=>e.id).join();for(const k of ['dry','vapor','gassy'])delete o['job sys.'+k];const now=c.J.read();o['job microns']=[now.microns];o['job psia']=[now.p];
 o.eye=c.rig.cam.position.toArray().map(v=>r(v));
 const text=s=>[...document.querySelectorAll(s)].filter(e=>!e.hidden).map(e=>e.innerText.replace(/\\s+/g,' ').trim()).join(' | ');o.card=text('.play-body');o.reads=text('.play-reads');o.chart=text('.benchChart,.float');o.caption=text('.play-cap,.play-say,.play-tell');o.arrow=S.hose.gauge?Y.trend||'':'';return o}'''


def differs(was, now):
    """What is not the same. A reading may be off by a hair, since a student's own numbers are never exactly the ones the job is set up with."""
    out, number = [], re.compile(r'\d[\d,]*\.?\d*')
    for key in sorted({*was, *now}):
        a, b = was.get(key, 'hidden'), now.get(key, 'hidden')
        if isinstance(a, list) and isinstance(b, list):
            alike = all(abs(x - y) <= max(.06, .04 * abs(x)) if key.startswith('job') else abs(x - y) <= .11 for x, y in zip(a, b))
        elif isinstance(a, list) or isinstance(b, list):
            alike = key.startswith('job') and {str(a), str(b)} <= {'hidden', 'undefined', 'false', '[0]', 'null', 'None'}
        else:
            x, y = ([float(v.replace(',', '')) for v in number.findall(t)] for t in (a, b))
            alike = a == b or number.sub('#', a) == number.sub('#', b) and all(abs(m - n) <= max(1.01, .04 * m) for m, n in zip(x, y)) or key.startswith('job') and {a, b} <= {'hidden', 'undefined', 'false', 'null'}
        if not alike:
            out.append((key, a, b))
    return out


def half(page):
    """Leave a step half finished: the slider part way, the first of several parts tapped, or a wrong answer given."""
    page.evaluate('''()=>{const c=Rig.current,s=c.L.stops[c.step],want=[].concat(s.order?.want||[]),r=document.querySelector('.task input[type=range]');
      if(r){r.value=+r.min+(+r.max-+r.min)*.55;r.dispatchEvent(new Event('input',{bubbles:true}));return}
      if(want.length)return[...document.querySelectorAll('.task .names button')].find(e=>e.textContent===Rig.PARTS[want[0]][0])?.click();
      if(s.ask)return[...document.querySelectorAll('.task .answers button')].filter((e,i)=>i!==s.ask.c).at(-1)?.click();
      const good=s.pick?[].concat(s.pick.want).map(w=>Rig.PARTS[w][0]):[],spots=s.place?Object.keys(typeof s.place.spots==='function'?s.place.spots(c):s.place.spots):[];
      [...document.querySelectorAll('.task .names button')].filter((e,i)=>!good.includes(e.textContent)&&spots[i]!==s.place?.want).at(-1)?.click()}''')
    # A tool on the wrong spot goes home by itself after .9 s.
    page.wait_for_timeout(1000 if page.evaluate('Rig.current.api.task?.kind==="place"') else 5)


def back(browser, part='back'):
    """Back, the bar, a reload: a step has to look the same however a student gets there, whether the step they left was done, half done or still playing."""
    began, pairs, wrong = time.time(), 0, {}
    for chapter in [a.split(':')[1] for a in sys.argv if a.startswith('--only:')] or GUIDED:
        for moves in (False, True):
            context, page, errors = visit(browser, chapter, reduced_motion='no-preference' if moves else 'reduce')
            page.add_init_script('Math.random=()=>.5')
            page.evaluate('Math.random=()=>.5')

            def to(i, fresh=False, ask=True):
                if fresh:
                    page.evaluate('k=>{Object.keys(localStorage).forEach(x=>localStorage.removeItem(x));Bench.page.open(k)}', chapter)
                    page.wait_for_function('Rig.current.api&&Rig.current.step===0')
                # An answered step comes back with its answer. how.ask puts the question again, so every step can be opened from every state.
                page.evaluate('([i,how])=>{Rig.current.api.go(i,undefined,how)}', [i, {'ask': True} if ask else {}])
                page.wait_for_timeout(1300 if moves else 40)
                page.wait_for_function('!Rig.current.rig.flying', timeout=30_000)

            to(0, True)
            many = page.evaluate('Rig.current.L.stops.length')
            first, read = [], {}
            for i in range(many):
                to(i, True)
                first.append(page.evaluate(STANDS))
            for i in range(many):
                for left in ('playing',) if moves else ('done', 'half'):
                    for j in range(many) if '--all' in sys.argv else sorted({max(0, i - 1), i, min(many - 1, i + 1)}):
                        to(i)
                        came = [('there', x) for x in differs(first[i], page.evaluate(STANDS))]
                        if left == 'done':
                            answer(page)
                            if i not in read:
                                page.wait_for_timeout(950)   # A whiff of vapor hangs in the air for .9 s.
                                read[i] = page.evaluate(STANDS)
                        elif left == 'playing':
                            page.evaluate('()=>{Rig.current.api.right()}')
                            page.wait_for_function('!Rig.current.api.task||Rig.current.api.task.solved')
                            page.wait_for_timeout((150, 700, 1500, 2600)[pairs % 4])
                        else:
                            half(page)
                        to(j)
                        pairs += 1
                        for what, x in came + [('next', x) for x in differs(first[j], page.evaluate(STANDS))]:
                            # The chart of the first pull stays up for the question about it. On a slow machine a step left "playing" may have played to its end by then, and that is the same.
                            if x[0] == 'chart' and chapter == 'evacuate' and left != 'half' and (i if what == 'there' else j) == 3:
                                continue
                            wrong.setdefault((chapter, (i if what == 'there' else j) + 1, x[0]), (x[1:], f'step {i + 1} {left}'))
            # Back to a step they answered: it stands as it did when they read the reason.
            for i in read:
                to(i, ask=False)
                pairs += 1
                for x in differs(read[i], page.evaluate(STANDS)):
                    if x[0] == 'chart' and (chapter, i) == ('evacuate', 3):   # The same reason: with the first pull or without it.
                        continue
                    wrong.setdefault((chapter, i + 1, x[0]), (x[1:], 'answered before'))
            assert not errors, (chapter, errors)
            context.close()
            if moves:
                continue
            # Close the page half way through a step and come back: the page offers to go on from there, and the step stands as it should.
            context, page, errors = visit(browser, chapter)
            page.add_init_script('Math.random=()=>.5')
            for i in range(many):
                if i:
                    page.wait_for_function(f'Rig.current.step==={i}&&!Rig.current.rig.flying')
                    # A wrong answer counts as the answer, and then the page goes on from the next step. So a question is left as it is.
                    if page.evaluate('["slide","turn","order"].includes(Rig.current.api.task?.kind)'):
                        half(page)
                    page.reload()
                    page.wait_for_function('window.Bench&&Bench.page&&Bench.page.on&&Bench.page.on.rig', timeout=60_000)
                    page.locator('.onward').filter(has_text='Continue').click()
                    page.wait_for_function(f'Rig.current.step==={i}&&!Rig.current.rig.flying', timeout=30_000)
                    page.wait_for_timeout(40)
                    pairs += 1
                    for x in differs(first[i], page.evaluate(STANDS)):
                        wrong.setdefault((chapter, i + 1, x[0]), (x[1:], 'after a reload'))
                if page.evaluate('!!Rig.current.api.task'):
                    answer(page)
                if i < many - 1:   # Not a click with the mouse: two on one spot within .6 s count as one.
                    page.evaluate('document.querySelector(".onward").click()')
            assert not errors, (chapter, 'reload', errors)
            context.close()
    assert not wrong, '\n'.join(f'{k}: {v}' for k, v in wrong.items())
    print(f'back: {pairs} ways to leave a step and open one, {time.time() - began:.0f} s')


# Looks at the hoses each time a move has ended, not only at the end of a step. A later move can hide an earlier miss.
AFTER_EACH_MOVE = '''Y=>{const was=Y.arrange;Y.missed=[];let n=0;Y.arrange=ms=>{const me=++n,r=was(ms);r.then(()=>{if(me===n)Y.missed.push(...Y.gaps())});return r}}'''


def moving(browser, part='moving'):
    """With normal motion, everything has to end up where the job says it is: each hose on its port, and the words written after the machine has run."""
    began = time.time()
    for chapter in GUIDED:
        context, page, errors = visit(browser, chapter, reduced_motion='no-preference')
        page.evaluate(f'({AFTER_EACH_MOVE})(Rig.current.yard)')
        for i in range(page.evaluate('Rig.current.L.stops.length')):
            page.wait_for_function(f'Rig.current.step==={i}&&!Rig.current.busy&&!Rig.current.rig.flying', timeout=30_000)
            seen(page, (chapter, i + 1))
            assert not page.evaluate('Rig.current.yard.gaps()'), (chapter, i + 1, 'not in its place', page.evaluate('Rig.current.yard.gaps()'))
            answer(page)
            where = (chapter, i + 1, page.locator('.play-head h2').inner_text())
            words(page, where)
            missed = page.evaluate('[...Rig.current.yard.missed,...Rig.current.yard.gaps()]')
            assert not missed, (*where, 'not on its port', missed)
            page.locator('.play-foot .onward').evaluate('b=>b.click()')   # Playwright's own click scrolls the page about when the button is still gliding, and leaves it there
        assert not page.evaluate('Rig.current.refused||[]') and not errors, (chapter, page.evaluate('Rig.current.refused'), errors)
        context.close()
    # The free job, helped along step by step.
    context, page, errors = visit(browser, 'job', reduced_motion='no-preference')
    page.evaluate(f'({AFTER_EACH_MOVE})(Rig.current.Y)')
    for _ in range(40):
        if page.locator('.record').count():
            break
        page.locator('.onward').filter(has_text='Do this step for me').click()
        page.wait_for_timeout(1100)
        if not page.locator('.record').count():
            missed = page.evaluate('[...Rig.current.Y.missed,...Rig.current.Y.gaps()]')
            assert not missed, ('job', page.locator('.play-body .note').inner_text(), missed)
    assert page.locator('.record').count() == 1 and not errors, errors
    context.close()
    print(f'moving: everything lands where it belongs, {time.time() - began:.0f} s')


# Every way the hoses can be connected, one after the other. A ray follows each hose, and four more run along its sides.
CLEAR = '''async()=>{const T=THREE,c=Rig.current,Y=c.yard,rig=c.rig,bad=[],up=new T.Vector3(0,1,0),ray=new T.Raycaster,inch=v=>v.toArray().map(x=>Math.round(x*12)).join(' '),fat=k=>k==='vac'?.033:.0175;let n=0;
 const shown=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true},name=o=>{for(let p=o;p;p=p.parent){if(p.userData?.part||p.name)return p.userData.part||p.name}return 'something'};
 const look=what=>{n++;rig.scene.updateMatrixWorld(true);const H=['blue','red','yellow','out','vac'].map(k=>[k,Y.hose(k)]).filter(([,h])=>h&&shown(h.line)),own=new Set;for(const [,h] of H)for(const g of [h.line,h.grip])g.traverse(x=>own.add(x));
  const solid=[];rig.scene.traverse(x=>{if(!x.isMesh||x.isInstancedMesh||x===rig.dome||own.has(x)||x.userData.loose||!shown(x)||!x.geometry.attributes.position)return;if(!x.geometry.boundingBox)x.geometry.computeBoundingBox();solid.push([x,x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld)])});
  for(const [k,h] of H){const S=h.line.userData.path,R=fat(k)*.7,L=S.at(-1).d,hit={};
   for(let i=0;i+1<S.length;i++){const a=S[i],b=S[i+1];if(a.d<.16||L-b.d<.16)continue;const near=new T.Box3().setFromPoints([a.p,b.p]).expandByScalar(R),by=solid.filter(([,q])=>q.intersectsBox(near));if(!by.length)continue;const side=new T.Vector3().crossVectors(a.t,up).normalize(),v=new T.Vector3().crossVectors(side,a.t).normalize();
    for(const [x,y] of [[0,0],[R,0],[-R,0],[0,R],[0,-R]]){const o=side.clone().multiplyScalar(x).addScaledVector(v,y),p=a.p.clone().add(o),d=b.p.clone().add(o).sub(p);ray.far=d.length();ray.set(p,d.normalize());for(const [m] of by)for(const t of ray.intersectObject(m,false))hit[name(m)]??=inch(t.point)}}
   for(const m in hit)bad.push(`${what}: ${k} runs through ${m} at ${hit[m]}`)}
  for(let i=0;i<H.length;i++)for(let j=i+1;j<H.length;j++){let best=9,at=null;for(const p of H[i][1].line.userData.path)for(const q of H[j][1].line.userData.path){const d=p.p.distanceTo(q.p);if(d<best){best=d;at=p.p}}if(best<fat(H[i][0])+fat(H[j][0]))bad.push(`${what}: ${H[i][0]} runs through ${H[j][0]} at ${inch(at)}`)}};
 const put=(what,out,o={})=>{const J=Bench.job(),S=J.S;S.wear.glasses=S.wear.gloves=true;S.out=out;for(const [side,k] of [['suction','blue'],['liquid','red']]){const v=o[k]??2;S.tool[side]=v>0;S.core[side]=v<2;S.hose[k]=v>1?side:null}
  S.hose.yellow=o.yellow||null;S.hose.out=o.gray||null;if(out==='recover'&&!o.bare)S.tank='A';if(out!=='recover')S.drier=o.drier||'new';if(o.vac){S.hose.vac='pump';S.hose.blue=null}S.hose.gauge=o.gauge||null;if(out==='charge'){S.fresh.out=true;S.fresh.flip=!!o.flip}Y.choice=!!o.choice;Y.use(J);look(what)};
 const ends=['at rest, no tool','at rest','connected'];
 for(const blue of [0,1,2])for(const red of [0,1,2])put(`blue ${ends[blue]}, red ${ends[red]}`,'recover',{blue,red,bare:true});
 for(const both of [0,2])for(const yellow of [null,'in'])for(const gray of [null,'vapor','liquid'])put(`${both?'gauges connected':'gauges loose'}, yellow ${yellow}, gray ${gray}`,'recover',{blue:both,red:both,yellow,gray});
 put('three cylinders','recover',{bare:true});Y.lineup(true);look('three cylinders in a row');Y.lineup(false);
 for(const blue of [1,2])for(const red of [1,2])for(const [yellow,choice] of [[null,true],[null,false],['n2',false]])put(`nitrogen, blue ${ends[blue]}, red ${ends[red]}, yellow ${yellow}${choice?', oxygen there':''}`,'nitrogen',{blue,red,yellow,choice,drier:'old'});
 for(const drier of ['open','new'])put(`nitrogen, drier ${drier}`,'nitrogen',{yellow:'n2',drier});
 for(const red of [1,2])for(const [blue,vac] of [[1,false],[2,false],[1,true]])for(const gauge of [null,'system','pump'])put(`pump, blue ${ends[blue]}, red ${ends[red]}, vacuum hose ${vac?'on':'off'}, gauge ${gauge}`,'evacuate',{blue,red,vac,gauge});
 for(const red of [1,2])for(const blue of [1,2])for(const [yellow,flip] of [[null,false],['fresh',false],['fresh',true]])put(`charge, blue ${ends[blue]}, red ${ends[red]}, yellow ${yellow}${flip?', cylinder upside down':''}`,'charge',{blue,red,yellow,flip});
 return{n,bad}}'''


def clear(browser, part='clear'):
    """No hose runs through a machine, a cylinder, the concrete or another hose, whatever a student has connected."""
    began = time.time()
    context, page, errors = visit(browser, 'recover')
    seen_all = page.evaluate(CLEAR)
    assert not seen_all['bad'] and not errors, (seen_all['n'], seen_all['bad'], errors)
    context.close()
    print(f"clear: {seen_all['n']} ways to connect the hoses, none runs through anything, {time.time() - began:.0f} s")


def written(browser, part='written'):
    """The deeper page of every step, written out under the job: under the 3D bench, in a browser with no 3D at all, and on paper."""
    began, whole = time.time(), {}
    flat_browser = browser.browser_type.launch(channel='chrome' if browser.version else None, args=['--disable-3d-apis'])
    for flat in (False, True):
        page = (flat_browser if flat else browser).new_context(viewport={'width': 1366, 'height': 768}, reduced_motion='reduce').new_page()
        errors, step = [], 'blue-goes-on-the-low-side'
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(BASE + f'bench.html?rigq=-2#recover/{step}/deeper')
        page.wait_for_function('document.querySelectorAll(".benchDeep .cite-tell").length>40', timeout=60_000)
        assert page.evaluate('!Rig.current') == flat, ('3D', flat)
        drawer = page.locator(f'#flat-recover-{step}')
        assert drawer.evaluate('d=>d.open') == flat, 'without 3D the address opens the page under the job'
        if flat:
            assert 0 < drawer.bounding_box()['y'] < 120, drawer.bounding_box()
            assert page.locator('.play-none').is_visible() and not page.locator('.benchTop nav').first.is_visible() and page.locator('.realWarn:visible').count() >= 1, 'the message, the warning, and no buttons that do nothing'
        page.evaluate('document.querySelectorAll(".benchDeep .flat>details").forEach(d=>d.open=true)')
        page.wait_for_function('[...document.querySelectorAll(".benchDeep .flat-live")].every(x=>x.children.length)', timeout=30_000)
        whole[flat] = page.evaluate("""()=>{const of=[...document.querySelectorAll('.benchDeep .flat')].map(s=>[s.dataset.of,Object.values(Extra['bench-'+s.dataset.of].stops).filter(x=>x.deep).length,s.querySelectorAll(':scope>details').length]),all=document.querySelector('.benchDeep');
          return{of,charts:all.querySelectorAll('.chart-plot').length,sums:all.querySelectorAll('.deep-sum').length,odd:/NaN|undefined|\\[object/.test(all.textContent),bare:[...all.querySelectorAll('.flat>details')].filter(d=>!d.querySelector('.cite-list a[href]')&&!d.querySelector('.cite-list li')).map(d=>d.id),wide:document.documentElement.scrollWidth-innerWidth}}""")
        w = whole[flat]
        assert len(w['of']) == 6 and all(a == b for _, a, b in w['of']) and not w['odd'] and not w['bare'] and w['wide'] <= 0 and not errors, (w, errors)
        see = page.locator('.benchDeep .flat-see')
        assert see.count() == (0 if flat else sum(b for _, _, b in w['of'])), 'a link to the machine, where there is one'
        if not flat:
            page.locator('.benchDeep .flat[data-of="find-wet"] .flat-see').first.click()
            page.wait_for_selector('.play.deeper')
            assert page.evaluate('Rig.current.L.slug') == 'bench-find-wet' and page.evaluate('document.querySelector("[data-bench]").getBoundingClientRect().top') < 200, 'the link opens the step on the machine'
        page.emulate_media(media='print')
        page.evaluate('document.querySelectorAll(".benchDeep .flat>details").forEach((d,i)=>d.open=i===3)')
        assert page.locator('.benchDeep .flat>details:visible').count() == 1 and page.locator('.benchDeep .flat:visible').count() == 1, 'paper shows the page that is open, and only that one'
        page.context.close()
    flat_browser.close()
    assert whole[True] == whole[False], 'the same pages with 3D and without'
    print(f"written: {sum(b for _, _, b in whole[True]['of'])} deeper pages under the job, {whole[True]['charts']} charts and {whole[True]['sums']} sums, with 3D and without, {time.time() - began:.0f} s")


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = launch(p)
        for part in PARTS:
            {'job': job, 'mistakes': mistakes, 'page': page_checks, 'fit': fit, 'clear': clear, 'written': written, 'back': back, 'moving': moving}.get(part, guided)(browser, part)
        browser.close()
    print('The bench works.')
