"""The step player and the deeper layer in a real browser: python3 tests/deep.py URL [part ...]

Goes through the things that broke once: the phone, links to a step, the score, the second time through, the Back button, a phone turned on its side, the keyboard, a double tap, the page behind a sheet, tools in the hand, the charts, what "Tell us" sends, paper, the other machines, what stays in memory, the bench, a computer without 3D, and whether every word passes through T().
It uses course/cycle.html, and the other lessons with a page made up here. With no part named it does them all, one after another, which takes about ten minutes. Name a few to run several copies side by side. words:superheat,heating does the word test on those lessons. Nothing is drawn.
Serve the folder first. Needs Playwright for Python and Chrome."""
import json
import sys
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright

SITE = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/').rstrip('/')
URL = SITE + '/course/cycle.html'
GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
SIZE = {'desk': (1440, 900), 'chromebook': (1366, 625), 'tablet': (768, 1024), 'phone': (390, 844), 'small': (360, 640), 'tiny': (320, 568), 'side': (844, 390), 'low side': (667, 375)}
TOUCH = ('tablet', 'phone', 'small', 'tiny', 'side', 'low side')
wrong, browser, now = [], None, ''


def launch(kind, args):
    try:
        return kind.launch(channel='chrome', args=args)
    except Exception:
        return kind.launch(args=args)


def check(ok, what, got=''):
    if not ok:
        wrong.append(f'{now}: {what}' + (f' ({str(got)[:300]})' if got != '' else ''))
    return ok


def fresh(size='desk', calm=False, store=None, **more):
    """A browser of its own, with nothing remembered, or with what `store` says."""
    w, h = SIZE[size]
    c = browser.new_context(viewport={'width': w, 'height': h}, is_mobile=size in TOUCH, has_touch=size in TOUCH, reduced_motion='reduce' if calm else 'no-preference', **more)
    if store:
        c.add_init_script('if(!sessionStorage.kept){sessionStorage.kept=1;for(const [k,v] of Object.entries(' + json.dumps(store) + '))localStorage.setItem(k,JSON.stringify(v))}')
    p = c.new_page()
    p.set_default_timeout(40000)
    p.on('pageerror', lambda e: wrong.append(f'{now}: error {str(e)[:200]}'))
    return p


def lesson(p, at='', q='rigq=-2&rush', slug='cycle'):
    p.goto(f'{SITE}/course/{slug}.html?{q}{at}')
    p.wait_for_function('window.Rig&&Rig.current&&Rig.current.api')
    rest(p)


def layer(p, slug, stops):
    """Give a lesson deeper pages that are made up here, so the other machines can be tried before their real pages are written. `stops` is what src/extra/slug.json would hold."""
    def serve(route):
        got = route.fetch()
        html = got.text()
        need = [f for f in ('cite', 'rig/fluid', 'rig/air', 'rig/chart', 'rig/deep') if f'"../{f}.js"' not in html]
        add = ''.join(f'<script src="../{f}.js"></script>' for f in need) + f'<script>window.Extra={{...window.Extra,{json.dumps(slug)}:{json.dumps({"slug": slug, "stops": stops})}}}</script>'
        play = '<script src="../rig/play.js'
        assert play in html, 'no step player on this page'
        route.fulfill(response=got, body=html.replace(play, add + play, 1))
    p.route(f'**/course/{slug}.html*', serve)


def rest(p, ms=150):
    """Wait until the camera stands still."""
    p.wait_for_function('!Rig.current.rig.flying')
    p.wait_for_timeout(ms)


def out(p):
    """Wait until the second page is all the way out."""
    p.wait_for_function('!!document.querySelector(".deep.open")')
    rest(p, 750)


def answer(p, i, played=True):
    """Go to step i and give the right answer, the way a tap would."""
    p.evaluate(f'Rig.current.api.go({i})')
    rest(p)
    p.evaluate('void Rig.current.api.right()')
    p.wait_for_function('document.querySelector(".play-body .why")')
    if played:
        p.wait_for_function('!Rig.current.busy')
        rest(p, 450)


BOX = '''s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return{t:Math.round(r.top),b:Math.round(r.bottom),l:Math.round(r.left),r:Math.round(r.right)}}'''
FOCUS = '''()=>{const e=document.activeElement;return e.id||(e.className&&e.className.split?e.className.split(' ')[0]:'')||e.tagName}'''
STANDS = '''()=>{const c=Rig.current,s=c.sys;return JSON.stringify([s.state,s.opened,s.xrayed,!!s.airy,Object.values(c.rig.view()).map(v=>typeof v==='number'?+v.toFixed(1):0)])}'''


def phone():
    """On a phone what a tap brings up is in sight: above the buttons, under the picture. The picture stays, and keeps moving."""
    for size in ('phone', 'small'):
        p = fresh(size)
        lesson(p)
        asks = p.evaluate('Rig.current.L.stops.map(s=>s.ask?s.ask.c:s.pick?-1:-2)')
        for i, right in enumerate(asks):
            p.evaluate(f'Rig.current.api.go({i})')
            rest(p, 500)
            what = f'{size}, step {i + 1}'
            stage = p.evaluate(BOX, '.play-stage')
            over = p.evaluate('(e=>e?Math.max(0,Math.round(e.getBoundingClientRect().bottom)):0)(document.querySelector(".mn:not(.mnHid)"))')
            check(abs(stage['t'] - over) < 3, f'{what}: the picture is not at the top of the screen, right under the menu bar', {'picture': stage, 'bar ends': over})
            if right == -2:
                p.evaluate('void Rig.current.api.right()')
            else:
                if right >= 0:
                    p.locator('.play .answers button').nth((right + 1) % 3).tap()
                else:
                    p.evaluate('()=>{const c=Rig.current,w=[].concat(c.L.stops[c.step].pick.want),n=["thermostat","cabinet","condensate","lineSuction","coil","compressor"].find(n=>!w.includes(n));c.api.task.tried(n)}')
                p.wait_for_timeout(700)
                note, foot, stage = (p.evaluate(BOX, s) for s in ('.play-body .note', '.play-foot', '.play-stage'))
                check(note and note['b'] <= foot['t'] + 1 and note['t'] >= stage['b'] - 1, f'{what}: the reason for a wrong answer is out of sight', [note, foot, stage])
                p.evaluate('void Rig.current.api.right()')
            p.wait_for_function('document.querySelector(".play-body .why")&&!Rig.current.busy', timeout=30000)
            rest(p, 900)
            why, row, foot, stage = (p.evaluate(BOX, s) for s in ('.play-body .why', '.play-body .dig-row', '.play-foot', '.play-stage'))
            last = row or why
            room = foot['t'] - stage['b']
            check(abs(stage['t']) < 3, f'{what}: the picture left the screen after the answer', stage)
            if last['b'] - why['t'] <= room - 18:
                check(why['t'] >= stage['b'] - 1 and last['b'] <= foot['t'] + 1, f'{what}: the reason or Go deeper is out of sight', [stage, why, row, foot])
            else:
                check(why['t'] >= stage['b'] - 1 and why['t'] < stage['b'] + 60, f'{what}: the reason does not start under the picture', [stage, why, row, foot])
            check(not p.evaluate('Rig.current.rig.paused') and p.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'{what}: the machine stopped, or the page scrolls sideways')
        p.context.close()


def waits():
    """Nothing moves on by itself while Go deeper is still under the bar, and nothing at all once somebody opened it."""
    p = fresh('small')
    lesson(p, q='rigq=-2')
    p.evaluate('Rig.current.api.go(1)')
    rest(p)
    # The row is pushed out of sight before it is there. Once it has been in sight the count is right to run.
    p.evaluate('document.head.insertAdjacentHTML("beforeend","<style id=low>.play-body .dig-row{margin-top:900px!important}</style>")')
    p.evaluate('void Rig.current.api.right()')
    p.wait_for_function('!Rig.current.busy&&document.querySelector(".play-body .dig-row")', timeout=60000)
    p.evaluate('scrollTo(0,0)')
    p.wait_for_timeout(1200)
    check(not p.evaluate('!!document.querySelector(".onward.count")'), 'it counts down while Go deeper cannot be seen')
    p.evaluate('document.querySelector("#low").remove();document.querySelector(".play-body .dig-row").scrollIntoView({block:"center"})')   # on a small phone the row lies under the buttons until they scroll
    try:
        p.wait_for_function('!!document.querySelector(".onward.count")', timeout=4000)
    except Exception:
        pass
    check(p.evaluate('!!document.querySelector(".onward.count")'), 'it does not move on by itself although everything is in sight')
    p.locator('.dig-deep').tap()
    out(p)
    check(not p.evaluate('!!document.querySelector(".onward.count")'), 'it still counts down while the second page is out')
    p.locator('.deep-foot .back').tap()
    p.wait_for_timeout(900)
    check(p.evaluate('Rig.current.step') == 1 and not p.evaluate('!!document.querySelector(".onward.count")'), 'it moves on by itself after the second page was read')
    p.context.close()


SAVED = {'frostline-play-1': {'cycle': {'step': 7}}}


def links():
    """A link to one step shows that step, and the student keeps the place they had."""
    p = fresh(store=SAVED)
    lesson(p, '#find-the-pump')
    check(p.evaluate('Rig.current.step') == 1, 'the link does not open its step')
    saved = lambda: p.evaluate('(JSON.parse(localStorage["frostline-play-1"]).cycle||{}).step')
    check(saved() == 7, 'following a link moved the saved place', saved())
    locked = p.evaluate('[...document.querySelectorAll(".play-bar button")].filter(b=>b.disabled).length')
    check(locked == 0, 'a step is locked, and every one should be open', f'{locked} locked')
    p.evaluate('void Rig.current.api.right()')
    p.wait_for_function('!Rig.current.busy&&!document.querySelector(".onward").disabled')
    check('8' in p.locator('.play-foot .onward').inner_text(), 'the button does not lead back to the saved place', p.locator('.play-foot .onward').inner_text())
    p.locator('.play-foot .onward').click()
    rest(p)
    check(p.evaluate('Rig.current.step') == 7 and p.evaluate('location.hash') == '', 'moving on does not go back to the saved place, or the # stays', p.evaluate('[Rig.current.step,location.hash]'))
    p.context.close()
    # The same link a second time, after they went on by themselves.
    p = fresh()
    lesson(p, '#find-the-pump')
    p.evaluate('document.body.insertAdjacentHTML("beforeend",\'<a id="again" href="#find-the-pump">Again</a>\')')
    for on in (2, None):
        if on:
            p.evaluate(f'Rig.current.api.go({on})')
            rest(p)
        p.evaluate('document.getElementById("again").click()')
        p.wait_for_timeout(400)
        rest(p)
        check(p.evaluate('Rig.current.step') == 1, 'the same link a second time does nothing')
    p.context.close()
    for at, sel in (('#find-the-pump/deeper', '.deep.open'), ('#find-the-pump/more-1', '.play-body .answers')):
        p = fresh()
        lesson(p, at)
        p.wait_for_selector(sel)
        check(p.evaluate('Rig.current.step') == 1, f'{at} opens another step')
        p.context.close()
    p = fresh(store={'frostline-play-1': {'cycle': {'step': 40}}})   # the lesson got shorter since
    lesson(p)
    check('13' in p.locator('.play-head').inner_text() or '13' in p.locator('.play-body').inner_text(), 'a saved place past the end is not brought back to the last step', p.locator('.play-card').inner_text()[:90])
    p.context.close()


def score():
    """Follow-ups never change the score. One step and Finish is not a finished lesson. A finished one stays finished."""
    p = fresh()
    lesson(p)
    answer(p, 0)
    p.locator('.dig-more').click()
    good = p.evaluate('Extra.cycle.stops[Rig.current.L.stops[0].title].more[0].c')
    p.locator('.play-body .answers button').nth((good + 1) % 3).click()
    p.locator('.play-body .answers button').nth(good).click()
    p.wait_for_selector('.play-body .why')
    t = p.evaluate('(()=>{const t=Record.tries({kind:"lesson",ref:"cycle"}).pop();return[t.right,t.done]})()')
    check(t == [1, 1], 'a wrong follow-up changed the score', t)
    p.evaluate('Rig.current.api.finish()')
    p.wait_for_timeout(200)
    head = p.locator('.play-head').inner_text()
    check('Not finished' in head and '100' not in p.locator('.play-body').inner_text(), 'one step and Finish counts as the whole lesson', head)
    n = p.evaluate('Rig.current.L.stops.length')
    for i in range(1, n):
        answer(p, i)
    p.evaluate('Rig.current.api.finish()')
    p.wait_for_timeout(200)
    check(p.evaluate('JSON.parse(localStorage["frostline-play-1"]).cycle.done') is True and 'Lesson finished' in p.locator('.play-head').inner_text(), 'every step has an answer and the lesson is not finished', p.locator('.play-head').inner_text())
    check('Go deeper' in p.locator('.play-body').inner_text(), 'the last card does not list the deeper pages')
    p.evaluate('Rig.current.api.go(2)')
    rest(p)
    done = p.evaluate('(()=>{const t=Record.tries({kind:"lesson",ref:"cycle"}).filter(t=>!t.open&&!t.left);return[t.length,t[0]&&t[0].right,t[0]&&t[0].done]})()')
    check(p.evaluate('JSON.parse(localStorage["frostline-play-1"]).cycle.done') is True and done == [1, done[2], done[2]], 'looking back at a step undid the finish', done)
    p.context.close()


def back():
    """The browser's Back button puts the second page away and stays in the lesson."""
    p = fresh()
    p.goto(URL.replace('course/cycle.html', 'course.html'))
    lesson(p)
    answer(p, 1)
    for open_, gone in (('.dig-deep', '.deep.open'), ('.dig-more', '.play-body .answers')):
        p.locator(open_).click()
        p.wait_for_selector(gone)
        p.wait_for_timeout(700)
        p.go_back()
        p.wait_for_timeout(900)
        check('cycle.html' in p.url and not p.locator(gone).count() and p.evaluate('!!Rig.current&&Rig.current.step') == 1, f'Back does not put {open_} away', p.url[-60:])
        check(p.locator('.play-body .why').count() == 1, 'the answered step is gone after Back')
    p.locator('.dig-deep').click()
    out(p)
    p.locator('.deep-foot .back').click()
    p.wait_for_timeout(900)
    check(p.evaluate('location.hash') in ('', '#find-the-pump'), 'the address still says the page is out', p.evaluate('location.hash'))
    p.go_back()
    p.wait_for_timeout(700)
    check('course.html' in p.url, 'one Back too many to leave the lesson after the page was closed', p.url[-60:])
    p.context.close()


def turn():
    """The window turns or shrinks while the page is out: the drawer becomes a sheet and back, and nothing is cut off."""
    p = fresh('phone')
    lesson(p)
    answer(p, 1)
    p.locator('.dig-deep').tap()
    out(p)
    for w, h in ((390, 844), (844, 390), (390, 844), (1024, 768), (768, 1024), (1440, 900), (320, 568)):
        p.set_viewport_size({'width': w, 'height': h})
        p.wait_for_timeout(900)
        d = p.evaluate('''()=>{const q=s=>document.querySelector(s),b=e=>{const r=e.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom].map(Math.round)},r=q('.deep-roll');
          return{cls:q('.deep').className,deep:b(q('.deep')),foot:b(q('.deep-foot')),roll:r.clientHeight,wide:r.scrollWidth-r.clientWidth,chart:b(q('.deep .chart-plot')),btn:[...document.querySelectorAll('.deep-foot button')].map(e=>e.scrollWidth-e.clientWidth)}}''')
        ok = d['deep'][0] >= -1 and d['deep'][2] <= w + 1 and d['foot'][3] <= h + 1 and d['roll'] > 150 and d['wide'] <= 1 and all(b <= 1 for b in d['btn']) and d['chart'][2] <= d['deep'][2]
        check(ok and ('out' in d['cls']) == (w >= 900 and h > 500), f'at {w} by {h} part of the page is cut off', d)
    p.context.close()


def keys():
    """By keyboard: the focus goes to the reason, into the page, stays in the sheet, and comes back. Escape closes. Every slider says its name and its unit."""
    p = fresh(calm=True)
    lesson(p)
    p.evaluate('Rig.current.api.go(5)')
    rest(p)
    first = p.evaluate('Rig.current.L.stops[5].ask?Rig.current.L.stops[5].ask.c:-1')
    if first >= 0:
        p.locator('.play-body .answers button').nth(first).focus()
        p.keyboard.press('Enter')
    else:
        p.locator('.play-body summary').focus()
        p.evaluate('void Rig.current.api.right()')
    p.wait_for_selector('.play-body .dig-deep')
    p.wait_for_timeout(200)
    check(p.evaluate(FOCUS) == 'why', 'the focus is not on the reason after the right answer', p.evaluate(FOCUS))
    p.locator('.dig-deep').focus()
    p.keyboard.press('Enter')
    out(p)
    check(p.evaluate(FOCUS) == 'deep-title', 'the focus is not on the title of the page', p.evaluate(FOCUS))
    knob = p.locator('.deep-hand input')
    check(knob.get_attribute('aria-label') and '°F' in (knob.get_attribute('aria-valuetext') or ''), 'the slider has no name or no unit', [knob.get_attribute('aria-label'), knob.get_attribute('aria-valuetext')])
    knob.focus()
    was = p.locator('.deep-out b').inner_text()
    for _ in range(12):
        p.keyboard.press('ArrowRight')
    p.wait_for_timeout(1100)
    said = p.locator('.deep .play-live').inner_text()
    check(p.locator('.deep-out b').inner_text() != was and p.locator('.deep-out b').inner_text() in said, 'the arrow keys do not move the sum, or a screen reader is not told', [was, p.locator('.deep-out b').inner_text(), said])
    p.keyboard.press('Escape')
    p.wait_for_timeout(300)
    check(not p.locator('.deep.open').count() and p.evaluate(FOCUS) == 'dig-btn' or p.evaluate(FOCUS).startswith('dig'), 'Escape does not bring the focus back to Go deeper', p.evaluate(FOCUS))
    n = p.evaluate('Rig.current.L.stops.findIndex(s=>s.slide)')
    p.evaluate(f'Rig.current.api.go({n})')
    rest(p)
    knob = p.locator('.play-body input[type=range]').first
    check(knob.get_attribute('aria-label') and '°F' in (knob.get_attribute('aria-valuetext') or ''), 'the slider of the lesson has no name or no unit', [knob.get_attribute('aria-label'), knob.get_attribute('aria-valuetext')])
    p.context.close()


def sheet():
    """While the sheet is up on a phone the page behind it holds still. A double tap on Go deeper is one tap."""
    p = fresh('phone')
    lesson(p)
    answer(p, 1)
    p.locator('.dig-deep').scroll_into_view_if_needed()
    p.wait_for_timeout(300)
    at = p.evaluate(BOX, '.dig-deep')
    x, y = (at['l'] + at['r']) / 2, (at['t'] + at['b']) / 2
    p.touchscreen.tap(x, y)
    p.wait_for_timeout(90)
    p.touchscreen.tap(x, y)
    out(p)
    check(p.locator('.deep.open').count() == 1 and p.evaluate('Rig.current.step') == 1, 'the second tap of a double tap pressed something else')
    behind = p.evaluate('''()=>{const d=document.querySelector('.deep'),free=e=>{for(let x=e;x;x=x.parentElement)if(x.inert)return false;return true};return[...document.querySelectorAll('a[href],button,input,summary')].filter(e=>!d.contains(e)&&e.getClientRects().length&&free(e)&&!e.closest('.play-stage')).map(e=>e.className||e.textContent.slice(0,30))}''')
    check(not behind, 'these can still be reached behind the sheet', behind)
    seen = set()
    for _ in range(40):
        p.keyboard.press('Tab')
        seen.add(p.evaluate('(()=>{const e=document.activeElement;return e.closest(".deep")?"sheet":e.closest(".play-stage")?"picture":e===document.body?"none":(e.className||e.tagName)+""})()'))
    check(seen <= {'sheet', 'picture', 'none'}, 'Tab leaves the sheet', seen)
    check(p.locator('.deep').get_attribute('role') == 'dialog', 'the sheet does not say that it is a dialog')
    top = p.evaluate('scrollY')
    p.mouse.move(195, 200)
    p.mouse.wheel(0, 500)
    p.wait_for_timeout(300)
    check(p.evaluate('scrollY') == top, 'the page scrolls behind the sheet')
    p.locator('.deep-foot .back').tap()
    p.wait_for_timeout(800)
    check(not p.evaluate('[...document.querySelectorAll("*")].some(e=>e.inert)'), 'something stays switched off after the sheet is closed')
    p.context.close()


CLASH = '''()=>{const list=[...document.querySelectorAll('.deep .chart-plot text')].filter(e=>e.textContent.trim()&&e.getClientRects().length&&+getComputedStyle(e).opacity>.15&&getComputedStyle(e).visibility==='visible').map(e=>{const r=e.getBoundingClientRect();return{t:e.textContent.trim(),l:r.left,r:r.right,a:r.top+r.height*.18,b:r.bottom-r.height*.18}}),bad=[];
 for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const a=list[i],b=list[j],w=Math.min(a.r,b.r)-Math.max(a.l,b.l),h=Math.min(a.b,b.b)-Math.max(a.a,b.a);if(w>2&&h>1.5)bad.push(a.t+' / '+b.t+' '+Math.round(w)+'x'+Math.round(h))}
 const c=document.querySelector('.deep .chart-plot').getBoundingClientRect();for(const a of list)if(a.l<c.left-2||a.r>c.right+2)bad.push(a.t+' runs out of the chart');
 // The dew point line runs through no name.
 const d=(document.querySelector('.deep .chart-plot .dewline')?.getAttribute('d')||'').match(/^M([0-9.]+) ([0-9.]+)H([0-9.]+)V([0-9.]+)/);
 if(d){const [x0,y0,x1,y1]=d.slice(1).map(Number);for(const e of document.querySelectorAll('.deep .chart-plot text.lab')){if(!e.textContent||!e.getClientRects().length)continue;const b=e.getBBox(),r=b.x+b.width,l=b.x,a=b.y+4,u=b.y+b.height-4;if((y0>a&&y0<u&&Math.min(r,Math.max(x0,x1))-Math.max(l,Math.min(x0,x1))>2)||(x1>l+1&&x1<r-1&&Math.min(u,Math.max(y0,y1))-Math.max(a,Math.min(y0,y1))>1))bad.push('the dew point line runs through "'+e.textContent+'"')}}
 return bad}'''


SAME = r'''()=>{const box=document.querySelector('.deep .chart'),svg=box.querySelector('svg'),n=Rig.current.sys.shown||Rig.current.sys.now,bad=[],R=Math.round,num=s=>parseFloat(String(s).replace(/,/g,'').replace('−','-').replace(/^[^\d-]*/,'')),
 say=s=>svg.querySelector(s)?.textContent||'',rows=[...box.querySelectorAll('tbody tr')].map(r=>[...r.children].map(c=>c.textContent)),same=(what,a,b)=>{if(a!==b)bad.push(what+': '+a+' on the chart, '+b+' in the table or on the machine')};
 if(!rows.length)return['the table is empty'];const cell=(r,c)=>num(rows[r][c]),kind=box.className.match(/chart-(\w+)/)[1];
 if(kind==='ph'){same('picked up',num(say('.lab.evap .b')),cell(0,3)-cell(3,3));same('added',num(say('.lab.comp .b')),cell(1,3)-cell(0,3));same('given off',num(say('.lab.cond .b')),cell(1,3)-cell(2,3));
  same('suction',cell(0,1),R(n.suction));same('head',cell(1,1),R(n.head));same('suction line',cell(0,2),R(n.suctionT));same('discharge',cell(1,2),R(n.discharge));same('liquid line',cell(2,2),R(n.liquidT));same('heat across the valve',cell(2,3),cell(3,3))}
 if(kind==='pt')['low','high'].forEach((k,r)=>{same(k+' boils at',num(say('.pill.x.'+k)),cell(r,2));same(k+' pressure',num(say('.pill.y.'+k)),cell(r,1));same(k+' difference',num(say('.lab.'+k+' .b')),cell(r,4));same(k+' gauge',cell(r,1),R(r?n.head:n.suction));same(k+' pipe',cell(r,3),R(r?n.liquidT:n.suctionT))});
 if(kind==='psych'){same('room air',num(say('.lab.p0 .b')),cell(0,1));same('supply air',num(say('.lab.p1 .b')),cell(1,1));same('supply air on the machine',cell(1,1),R(n.supply));if(getComputedStyle(svg.querySelector('.pill.dew')).display!=='none')same('dew point',num(say('.pill.dew text')),cell(0,3));
  const wet=cell(1,4)<cell(0,4)-.5;if(cell(0,3)<R(n.evap)&&wet)bad.push('water comes out although the coil, '+R(n.evap)+', is warmer than the dew point, '+cell(0,3));if(cell(0,3)>R(n.evap)+4&&!wet)bad.push('no water comes out although the coil is well below the dew point')}
 if(kind==='xy'){const x=document.querySelector('.deep-hand input')?.value,row=rows.find(r=>num(r[0])===+x);if(!say('.dotname .b'))return bad;const L=Rig.current.L,dot=Extra[L.slug].stops[L.stops[Rig.current.step].title].deep.chart.dot,r=typeof dot?.[1]==='string'&&(L.reads?.[dot[1]]||Rig.READ[dot[1]]);if(r)same('now',num(say('.dotname .b')),num((typeof r[1]==='function'?r[1](Rig.current,n):n[r[1]]).toFixed(Math.max(0,r[2]))));if(row&&r)same('the line at '+x,num(row[1]),num(say('.dotname .b')))}
 return bad}'''


def charts():
    """No words on a chart lie on other words, wherever the slider stands. What the chart says, its table and the machine agree: every pressure and temperature, and the heat on each side of the loop is the difference between two rows."""
    for size in ('desk', 'chromebook', 'phone', 'tiny', 'low side'):
        p = fresh(size, calm=True)
        lesson(p)
        steps = p.evaluate('Object.keys(Extra.cycle.stops).map(t=>Rig.current.L.stops.findIndex(s=>s.title===t))')
        for i in steps:
            answer(p, i)
            p.evaluate(f'Rig.current.api.deep.open({i})')
            out(p)
            if not p.evaluate('(()=>{const t=document.querySelector(".deep .chart-table");if(t)t.open=true;return!!t})()'):
                p.keyboard.press('Escape')
                p.wait_for_timeout(250)
                continue
            knob = p.evaluate('(()=>{const e=document.querySelector(".deep-hand input");return e&&[+e.min,+e.max,+e.step||1]})()')
            for k in range(6 if knob else 1):
                v = None
                if knob:
                    v = round(knob[0] + round((knob[1] - knob[0]) * k / 5 / knob[2]) * knob[2], 4)
                    p.evaluate('v=>{const e=document.querySelector(".deep-hand input");e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}', v)
                p.wait_for_timeout(260)
                bad = p.evaluate(CLASH)
                check(not bad, f'{size}, step {i + 1} with the slider at {v}: words on words', bad[:3])
                for _ in range(8):   # A chart that just opened takes about half a second to follow the slider. After that it has to agree.
                    bad = p.evaluate(SAME)
                    if not bad:
                        break
                    p.wait_for_timeout(200)
                check(not bad, f'{size}, step {i + 1} with the slider at {v}: two different numbers for one thing', bad[:4])
            h = p.evaluate('document.querySelector(".deep .chart-plot").getBoundingClientRect().height')
            check(h > 215, f'{size}, step {i + 1}: the chart is only {h:.0f} px tall')
            p.keyboard.press('Escape')
            p.wait_for_timeout(250)
        p.context.close()


def tell():
    """What "Tell us" and "Copy this" carry: the place, the question, every answer and the reason."""
    p = fresh()
    lesson(p)
    answer(p, 5)
    says = lambda sel: parse_qs(urlparse(p.evaluate('s=>{const a=document.querySelector(s);a.dispatchEvent(new Event("focus"));return a.href}', sel)).query)
    a = says('.play-body .cite-tell a')
    q = p.evaluate('(()=>{const s=Rig.current.L.stops[5];return[s.title,typeof s.ask?.a==="function"?null:s.ask?.a]})()')
    check(q[0] in a['where'][0] and '#the-big-drop' in a['where'][0], 'the report does not say where', a['where'])
    check('Question:' in a['says'][0] and 'Why:' in a['says'][0] and (not q[1] or all(x in a['says'][0] for x in q[1])), 'the report leaves out the question, an answer or the reason', a['says'][0])
    p.locator('.dig-deep').click()
    out(p)
    d = says('.deep .cite-tell a')
    check('/deeper' in d['where'][0] and 'flash gas' in d['says'][0], 'the report from the second page does not carry its words', d['where'])
    p.context.close()


def paper():
    """Printed with the page out: the page in ink, nothing cut off, and nothing of the picture."""
    p = fresh()
    lesson(p)
    answer(p, 1)
    p.locator('.dig-deep').click()
    out(p)
    p.emulate_media(media='print')
    p.evaluate('dispatchEvent(new Event("beforeprint"))')
    p.wait_for_timeout(300)
    d = p.evaluate('''()=>{const v=s=>{const e=document.querySelector(s);return!!e&&e.getClientRects().length>0},r=document.querySelector('.deep-roll');return{deep:v('.deep h2'),chart:v('.deep .chart-plot'),sum:v('.deep-out'),rule:v('.deep-note.rule p'),src:v('.deep .cite-list'),stage:v('.play-stage'),buttons:v('.deep-foot'),cut:r.scrollHeight-r.clientHeight,ink:getComputedStyle(document.querySelector('.deep .say p')).color,back:getComputedStyle(document.querySelector('.deep')).backgroundColor}}''')
    check(all(d[k] for k in ('deep', 'chart', 'sum', 'rule', 'src')) and not d['stage'] and not d['buttons'] and d['cut'] <= 1 and d['ink'] == 'rgb(0, 0, 0)', 'the printed page is not right', d)
    p.context.close()


def putback():
    """Whatever a page changes on the machine goes back, also a setting that was empty and one that is a list. The lesson's own tools rest meanwhile."""
    p = fresh()
    lesson(p)
    p.evaluate('()=>{Rig.current.sys.state.probe=null;Rig.current.sys.state.notes=[1,2];Object.assign(Extra.cycle.stops["The big drop"].deep,{set:{stuck:"closed",outdoor:100,probe:"in",notes:[3]}})}')
    answer(p, 5)
    was = p.evaluate(STANDS)
    p.locator('.dig-deep').click()
    out(p)
    mid = p.evaluate('(()=>{const s=Rig.current.sys.state;return[s.stuck,s.outdoor,s.probe,s.notes]})()')
    check(mid == ['closed', 100, 'in', [3]], 'the page does not set the machine', mid)
    check(p.locator('.deep-hand b').first.inner_text().startswith('100'), 'the slider does not start where the page put the machine', p.locator('.deep-hand').inner_text())
    p.keyboard.press('Escape')
    p.wait_for_timeout(1300)
    rest(p, 300)
    check(p.evaluate(STANDS) == was, 'the machine does not stand as it did', [was, p.evaluate(STANDS)])
    # Moving on while the page is out: the next step starts the way it always does.
    p.locator('.dig-deep').click()
    out(p)
    p.evaluate('Rig.current.api.go(6)')
    rest(p, 1200)
    gone = p.evaluate('[Rig.current.step,!!document.querySelector(".deep"),Rig.current.sys.state.stuck,Rig.current.sys.state.outdoor,[...document.querySelectorAll("*")].some(e=>e.inert)]')
    check(gone == [6, False, None, json.loads(was)[0]['outdoor'], False], 'moving on while the page is out leaves something behind', gone)
    p.context.close()


def flat():
    """No 3D on this computer: the same pages stand folded under the written lesson, with a chart, a slider and a sum that work."""
    global browser
    keep = browser
    browser = launch(keep.browser_type, ['--disable-gpu', '--disable-software-rasterizer', '--disable-3d-apis'])
    for size in ('desk', 'phone', 'tiny'):
        p = fresh(size)
        p.goto(URL + '#the-big-drop/deeper')
        p.wait_for_selector('#flat-the-big-drop[open] .chart-plot')
        check(p.locator('.play.off').count() == 1 and abs(p.evaluate(BOX, '#flat-the-big-drop')['t']) < 90, f'{size}: the link does not lead to the folded page', p.evaluate(BOX, '#flat-the-big-drop'))
        for d in p.locator('#flat>details').all():
            if not d.evaluate('e=>e.open'):
                d.locator('summary').first.click()
        p.wait_for_timeout(300)
        for d in p.locator('#flat>details').all():
            name, live = d.get_attribute('id'), d.locator('.deep-hand input').count() and d.locator('.deep-out b').count()
            was = d.inner_text()
            check(d.locator('.chart-plot').count() <= 1 and 'NaN' not in was, f'{size}, {name}: the chart or the sum is not there')
            if live:
                d.locator('.deep-hand input').evaluate('e=>{e.value=e.value===e.min?e.max:e.min;e.dispatchEvent(new Event("input",{bubbles:true}))}')   # they all share one machine
                check(d.inner_text() != was and 'NaN' not in d.inner_text(), f'{size}, {name}: the slider moves nothing')
            check(d.locator('.cite-tell').count() == 1 + d.locator('.flat-more').count() and d.locator('.cite-list a[href]').count() == d.locator('.cite-list li').count(), f'{size}, {name}: a source has no link, or there is no way to tell us')
        check(p.evaluate('document.documentElement.scrollWidth<=innerWidth'), f'{size}: the page scrolls sideways')
        p.context.close()
    browser.close()
    browser = keep


def words(slug='cycle'):
    """In another language. The table here answers everything with the same text in brackets, so whatever stands outside brackets did not pass through T()."""
    p = fresh()
    p.add_init_script('''const mark=new Proxy({},{get:(t,k)=>typeof k==='string'?'⟦'+k+'⟧':undefined});Object.defineProperty(window,'WORDS',{value:{xx:mark}});new MutationObserver((l,o)=>{if(document.documentElement){document.documentElement.lang='xx';o.disconnect()}}).observe(document,{childList:true,subtree:true})''')
    lesson(p, slug=slug)
    p.evaluate('''()=>{window.look=s=>{const bad=new Set;for(const root of document.querySelectorAll(s)){let depth=0;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);for(let n;n=w.nextNode();){let free='';for(const ch of n.data){if(ch==='⟦')depth++;else if(ch==='⟧')depth--;else if(!depth)free+=ch}if(/[A-Za-z]{3}/.test(free)&&!n.parentElement.closest('style,script'))bad.add(free.trim())}
       for(const e of root.querySelectorAll('[aria-label],[title],[aria-valuetext]'))for(const k of ['aria-label','title','aria-valuetext']){let v=e.getAttribute(k)||'',l;const all=v;while(l!==v){l=v;v=v.replace(/⟦[^⟦⟧]*⟧/g,'')}if(/[A-Za-z]{3}/.test(v))bad.add(k+': '+all)}}return[...bad]};
      // Every wrong answer has a word to say as well.
      window.miss=()=>{const s=Rig.current.L.stops[Rig.current.step],t=Rig.current.api.task,bad=new Set,see=()=>look('.play').forEach(x=>bad.add(x));if(s.ask)document.querySelectorAll('.task .answers button').forEach((b,k)=>{if(k!==s.ask.c){b.click();see()}});
        if(s.pick)for(const n of s.pick.list||Object.keys(s.pick.hints||{}))if(![s.pick.want].flat().includes(n)&&!t.solved){t.tried(n);see()}return[...bad]}}''')
    free = {}
    def see(at, s='.play'):
        for t in p.evaluate('s=>look(s)', s):
            free.setdefault(t, at)
    for i in range(p.evaluate('Rig.current.L.stops.length')):
        p.evaluate(f'Rig.current.api.go({i})')
        p.wait_for_function(f'Rig.current.step==={i}')
        rest(p)
        see(i + 1)
        if p.locator('.task').count():
            for t in p.evaluate('miss()'):
                free.setdefault(t, i + 1)
            p.evaluate('void Rig.current.api.right()')
            p.wait_for_function('document.querySelector(".play-body .why")&&!Rig.current.busy', timeout=60000)
            see(i + 1)
        if p.locator('.dig-deep').count():
            p.locator('.dig-deep').click()
            out(p)
            see(f'{i + 1} deeper')
            p.keyboard.press('Escape')
            p.wait_for_timeout(700)
        if p.locator('.dig-more').count():
            p.locator('.dig-more').click()
            p.wait_for_selector('.play-body .answers')
            see(f'{i + 1} question')
            for b in p.locator('.play-body .answers button').all():
                if b.count() and b.is_enabled():
                    b.click()
                    see(f'{i + 1} question')
                    if p.locator('.play-body .why').count():
                        break
    p.evaluate('Rig.current.api.finish()')
    p.wait_for_timeout(300)
    see('end')
    # The same pages, folded, under the written lesson.
    for d in p.locator('#flat>details').all():
        d.evaluate('d=>{d.open=true;for(const x of d.querySelectorAll("details"))x.open=true}')
        p.wait_for_timeout(250)
    see('folded', '#flat')
    names = p.evaluate('Object.values(window.Sources||{}).flatMap(s=>[s.title,s.short,s.by]).filter(Boolean)')   # a book keeps its own name
    left = [f'{k}: {t}' for t, k in free.items() if not any(t in n or n in t for n in names)]
    check(not left, f'{slug}: these never went through T()', left[:14])
    p.context.close()


def second():
    """The second time through a finished lesson: a student who stops halfway finds the place and the answers again."""
    p = fresh()
    lesson(p)
    n = p.evaluate('Rig.current.L.stops.length')
    for i in range(n):
        answer(p, i)
    p.evaluate('Rig.current.api.finish()')
    p.wait_for_timeout(200)
    p.locator('.play-foot .back').click()
    for i in range(5):
        p.wait_for_function(f'Rig.current.step==={i}')
        rest(p)
        p.evaluate('void Rig.current.api.right()')
        p.wait_for_function('!Rig.current.busy&&!!document.querySelector(".play-body .why")')
        p.locator('.play-foot .onward').click()
    p.wait_for_function('Rig.current.step===5')
    lesson(p)
    text = p.locator('.play-card').inner_text()
    check('Welcome back' in text and 'step 6' in text, 'the place is gone the second time through', text[:160])
    check(p.locator('.play-bar button.first').count() == 5, 'the bar forgot the answers', p.locator('.play-bar button.first').count())
    t = p.evaluate('(()=>{const r=Record.open("lesson","cycle");return r&&[r.data.items.length,r.data.place&&r.data.place.step]})()')
    check(t == [5, 5], 'My record lost the open try', t)
    p.context.close()


def tools():
    """The lesson's own tools rest while the page or a follow-up is out: dragging the clamp home does not answer the step behind it."""
    p = fresh(calm=True)
    more = [{'q': 'A question', 'a': ['One', 'Two'], 'c': 0, 'not': ['', 'No.'], 'why': 'Because.', 'src': []}]
    layer(p, 'superheat', {'Which pipe?': {'deep': {'title': 'More', 'say': '<p>Words.</p>', 'try': False}, 'more': more}})
    drag = """to=>{const c=Rig.current,q=c.L.stops[c.step].place,s=typeof q.spots==='function'?q.spots(c):q.spots,r=c.rig.canvas.getBoundingClientRect(),v=to?s[q.want]:q.tool(c).position;
      const w=(typeof v==='function'?v():Array.isArray(v)?new THREE.Vector3(...v):v).clone().project(c.rig.cam);return[r.left+(w.x+1)/2*r.width,r.top+(1-w.y)/2*r.height]}"""
    for part, solved in (('/more-1', False), ('/deeper', False), ('', True)):
        lesson(p, '#which-pipe' + part, slug='superheat')
        p.wait_for_selector({'/more-1': '.play-body .answers', '/deeper': '.deep.open', '': '.task'}[part])
        rest(p, 500)
        (x, y), (u, v) = p.evaluate(drag, False), p.evaluate(drag, True)
        p.mouse.move(x, y)
        p.mouse.down()
        for k in range(1, 9):
            p.mouse.move(x + (u - x) * k / 8, y + (v - y) * k / 8)
            p.wait_for_timeout(20)
        p.mouse.up()
        p.wait_for_timeout(1500)
        got = p.evaluate('Rig.current.api.score[0]!==null')
        check(got == solved, f'dragging the clamp home with {part or "nothing"} out ' + ('does not answer the step' if solved else 'answers the step behind it'), [x, y, u, v])
    p.context.close()


def quick():
    """Opened again while the camera is still flying home: closed the second time, the machine stands the way the step left it. And what counts as a double tap."""
    p = fresh()
    lesson(p)
    answer(p, 1)
    rest(p, 600)
    was = p.evaluate(STANDS)
    p.locator('.dig-deep').click()
    out(p)
    p.keyboard.press('Escape')
    p.wait_for_timeout(260)
    check(p.evaluate('!!Rig.current.rig.flying'), 'the camera is home already, so this checks nothing')
    p.evaluate('document.querySelector(".dig-deep").click()')
    out(p)
    p.keyboard.press('Escape')
    p.wait_for_timeout(1500)
    rest(p, 300)
    check(p.evaluate(STANDS) == was, 'the machine does not stand as it did', [was, p.evaluate(STANDS)])
    # Two quick taps on one place of the card are one tap. With a tap on the picture in between they are two.
    for between, lands in ((False, 2), (True, 1)):
        p.evaluate('Rig.current.api.go(3)')
        p.wait_for_function('Rig.current.step===3&&!Rig.current.rig.flying')
        p.wait_for_timeout(700)
        at = p.evaluate(BOX, '.play-foot .back')
        x, y = (at['l'] + at['r']) / 2, (at['t'] + at['b']) / 2
        p.mouse.click(x, y)
        if between:
            p.mouse.click(1000, 300)
            at = p.evaluate(BOX, '.play-foot .back')   # the card of that step may be taller
            x, y = (at['l'] + at['r']) / 2, (at['t'] + at['b']) / 2
        p.mouse.click(x, y)
        got = p.evaluate('Rig.current.step')
        check(got == lands, f'two taps on Back {"with a tap on the picture in between " if between else ""}lead to step {got + 1}, not {lands + 1}')
    p.context.close()


def tidy():
    """Opening the page again and again leaves nothing behind, and neither does going from one part of the bench to the next."""
    def left(p, c):
        c.send('HeapProfiler.collectGarbage')
        p.wait_for_timeout(100)
        c.send('HeapProfiler.collectGarbage')
        m = {x['name']: x['value'] for x in c.send('Performance.getMetrics')['metrics']}
        return m['Nodes'], m['JSEventListeners']
    p = fresh(calm=True)
    layer(p, 'heating', {})
    lesson(p, slug='heating')
    p.evaluate('()=>{const L=Rig.current.L,k=Object.keys(L.reads)[0];Extra.heating.stops[L.stops[0].title]={deep:{title:"More",say:"<p>Words.</p>",try:{key:"outdoor",label:"Outdoor air",min:0,max:60,unit:"°F"},sum:{title:"One",rows:[["Now",k,""]],eq:k+"*2",out:["Twice","",0]}}}}')
    c = p.context.new_cdp_session(p)
    c.send('Performance.enable')
    answer(p, 0)
    seen = []
    for n in range(16):
        p.evaluate('void Rig.current.api.deep.open(0)')
        p.wait_for_function('!!document.querySelector(".deep.open")')   # not wait_for_selector: it hands back the element, and that keeps it alive
        p.wait_for_timeout(60)
        p.evaluate('Rig.current.api.deep.close()')
        p.wait_for_function('!document.querySelector(".deep")')
        if n in (3, 15):
            seen.append(left(p, c))
    more = [b - a for a, b in zip(*seen)]
    check(more[0] < 60 and more[1] < 12, 'twelve times out and back leaves nodes or listeners behind', [seen, more])
    p.context.close()
    p = fresh(calm=True)
    p.goto(SITE + '/bench.html?rigq=-2&rush')
    p.wait_for_function('window.Bench&&Bench.page&&Bench.page.on')
    c = p.context.new_cdp_session(p)
    c.send('Performance.enable')
    seen = []
    for n in range(12):
        p.evaluate('k=>Bench.page.open(k)', ['repair', 'recover', 'evacuate', 'recover'][n % 4])
        p.wait_for_timeout(500)
        if n in (3, 11):
            seen.append(left(p, c))
    more = [b - a for a, b in zip(*seen)]
    check(more[0] < 400 and more[1] < 60, 'eight changes of part on the bench leave the old players behind', [seen, more])
    p.context.close()


# One setting that changes something on each machine, how far it goes, and a reading that follows it. `vary` when the machine can also say what it would do at another setting.
MACHINES = {'airflow': ('dirt', 0, 1, 'static', True), 'boilers': ('outdoor', -10, 50, 'out', False), 'charging': ('outdoor', 70, 115, 'head', True), 'chillers': ('load', 50, 250, 'back', True), 'evaporative': ('db', 80, 115, 'out', True),
            'filters': ('dirt', 0, 1, 'cfm', True), 'heating': ('cfm', 800, 1800, 'rise', True), 'loads': ('outdoor', 80, 115, 'load', True), 'moist-air': ('coil', 40, 75, 'sens', True), 'superheat': ('outdoor', 70, 115, 'head', True), 'walk-ins': ('gap', 5, 25, 'press', True)}


def machines():
    """Every lesson with a running machine takes a deeper page: the slider moves its machine, a line follows what it would do, and everything goes back."""
    for slug, (key, low, high, read, vary) in MACHINES.items():
        p = fresh(calm=True)
        layer(p, slug, {})
        lesson(p, slug=slug)
        now_ = p.evaluate('k=>Rig.current.sys.state[k]', key)
        other = high if abs(high - now_) > abs(low - now_) else low
        chart = {'title': 'A line', 'x': ['Setting', '', low, high], 'y': ['Reading', '', -100, 100000], 'lines': [{'name': 'This machine', 'vary': key, 'read': read}], 'dot': [key, read]} if vary else None
        p.evaluate('([key,low,high,read,other,chart])=>{const L=Rig.current.L;Extra[L.slug].stops[L.stops[0].title]={deep:{title:"More",say:"<p>Words.</p>",set:{[key]:other},try:{key,label:"Setting",min:low,max:high,step:(high-low)/20},sum:{title:"One",rows:[["Reading",read,""]],eq:read,out:["Reading","",2]},...(chart?{chart}:{})}}}', [key, low, high, read, other, chart])
        answer(p, 0)
        faults = p.evaluate('Rig.current.api.deep.check(0)')
        check(not faults, f'{slug}: its page cannot be shown', faults)
        if vary:
            p.evaluate('()=>{const L=Rig.current.L,e=Extra[L.slug].stops[L.stops[0].title];window.good=e.deep;e.deep={...e.deep,sum:{title:"One",rows:[["A number",5,""]]},chart:undefined}}')
            check(any('moves nothing' in f for f in p.evaluate('Rig.current.api.deep.check(0)')), f'{slug}: a slider that moves nothing on the page is not noticed')
            p.evaluate('()=>{const L=Rig.current.L;Extra[L.slug].stops[L.stops[0].title].deep=window.good}')
        rest(p, 500)
        was = p.evaluate('()=>JSON.stringify(Rig.current.sys.state)')
        p.locator('.dig-deep').click()
        out(p)
        knob = p.locator('.deep-hand input')
        if check(knob.count() == 1, f'{slug}: no slider'):
            check(abs(float(knob.input_value()) - other) < 1e-6 and p.evaluate('k=>Rig.current.sys.state[k]', key) == other, f'{slug}: the page does not set the machine', [knob.input_value(), other])
            first = p.locator('.deep-out b').inner_text()
            knob.evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}', low + high - other)
            p.wait_for_timeout(500)
            check(p.locator('.deep-out b').inner_text() != first and 'NaN' not in p.locator('.deep').inner_html(), f'{slug}: the slider does not move the sum', [first, p.locator('.deep-out b').inner_text()])
            if vary:
                check(p.evaluate('(document.querySelector(".deep .chart .line")?.getAttribute("d")||"").split("L").length') > 20, f'{slug}: the line of the machine is not drawn')
                check(p.evaluate('getComputedStyle(document.querySelector(".deep .chart .spot.now")).display') != 'none', f'{slug}: the dot on the line is not drawn')
        p.keyboard.press('Escape')
        p.wait_for_timeout(500)
        rest(p, 600)
        back_ = p.evaluate('()=>JSON.stringify(Rig.current.sys.state)')
        a, b = json.loads(was), json.loads(back_)
        moved = {k: [a.get(k), b.get(k)] for k in {*a, *b} if a.get(k) != b.get(k) and not (isinstance(a.get(k), float) and isinstance(b.get(k), (int, float)) and abs(a[k] - b[k]) < .02 * max(1, abs(a[k])))}
        check(not moved, f'{slug}: the machine does not stand as it did', moved)
        p.context.close()


def bench():
    """An address on the bench opens its part and its step: bench.html#recover/name-of-the-step, and the same for a case."""
    p = fresh(calm=True)
    for part, slug in (('evacuate', 'evacuate'), ('find-b', 'find-wet')):
        p.goto(SITE + f'/bench.html?rigq=-2&rush#{part}')
        p.wait_for_function('window.Bench&&Bench.page&&Bench.page.on')
        title = p.evaluate('Rig.current.L.stops[1].title')
        at = p.evaluate('t=>Rig.slug(t)', title)
        p.goto('about:blank')
        p.goto(SITE + f'/bench.html?rigq=-2&rush#{part}/{at}')
        p.wait_for_function('window.Bench&&Bench.page&&Bench.page.on')
        rest(p, 400)
        check(p.evaluate('[Rig.current.L.slug,Rig.current.step]') == ['bench-' + slug, 1], f'#{part}/{at} opens another step', p.evaluate('[Rig.current.L.slug,Rig.current.step,location.hash]'))
    # The list of the whole site calls a case by its name. The address then shows its letter.
    p.goto('about:blank')
    p.goto(SITE + f'/bench.html?rigq=-2&rush#find-wet/{at}')
    p.wait_for_function('window.Bench&&Bench.page&&Bench.page.on')
    rest(p, 400)
    got = p.evaluate('[Rig.current.L.slug,Rig.current.step,location.hash]')
    check(got == ['bench-find-wet', 1, '#find-b'], 'a case by its name opens another step', got)
    # From here on another part starts at its own beginning.
    p.evaluate('Bench.page.open("find-a")')
    rest(p, 400)
    got = p.evaluate('[Rig.current.L.slug,Rig.current.step,location.hash]')
    check(got[0] == 'bench-find-leak' and got[1] in (0, -1) and got[2] == '#find-a', 'the next case does not start at its beginning', got)
    # "Another one" gives the case after the one they are on, however they came to it.
    for want in ('wet', 'oil', 'leak'):
        p.evaluate('Bench.page.open("find")')
        rest(p, 300)
        got = p.evaluate('Rig.current.L.slug')
        check(got == 'bench-find-' + want, f'Another one opens {got}, not the {want} case')
    p.context.close()


PARTS = {f.__name__: f for f in (phone, waits, links, second, score, back, turn, keys, sheet, tools, quick, charts, tell, paper, putback, machines, tidy, bench, flat, words)}

if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = launch(pw.chromium, GL)
        for now in sys.argv[2:] or PARTS:
            before = len(wrong)
            name, _, slugs = now.partition(':')
            try:
                for slug in slugs.split(',') if slugs else [None]:
                    PARTS[name](*([slug] if slug else []))
            except Exception as e:
                wrong.append(f'{now}: stopped. {str(e)[:400]}')
            print(f'{now[:40]:9}', 'ok' if len(wrong) == before else f'{len(wrong) - before} to look at', flush=True)
        browser.close()
    print(*wrong, sep='\n')
    sys.exit(1 if wrong else 0)
