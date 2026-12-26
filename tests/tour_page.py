"""Takes the five-minute tour (demo.html) the way a visitor would: by itself, by hand, by keyboard, on a phone and with no 3D.

Serve the site folder, then run:  python tests/tour_page.py http://127.0.0.1:8111/ [stops:1/3 stops:2/3 stops:3/3 keys apart self small folder bare plain]
At every stop it waits for the real page, lets the hand do the step, and looks whether the page itself knows that it was done.
"""
import re
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ARGS = sys.argv[1:]
BASE = next((a for a in ARGS if '://' in a), 'http://127.0.0.1:8111/')
PARTS = [a for a in ARGS if '://' not in a] or ['stops:1/3', 'stops:2/3', 'stops:3/3', 'keys', 'apart', 'self', 'small', 'folder', 'bare', 'plain']
STOPS = ['ask', 'deeper', 'bench', 'fault', 'inside', 'plan', 'exam', 'class', 'course']
bad = checks = 0


def check(ok, what, more=''):
    global bad, checks
    checks += 1
    if not ok:
        bad += 1
        print('FAIL', what, more, flush=True)


def launch(p):
    try:
        return p.chromium.launch(channel='chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    except Exception:
        return p.chromium.launch()


def visitor(browser, w=1366, h=650, calm=True, **more):
    c = browser.new_context(viewport={'width': w, 'height': h}, **({'reduced_motion': 'reduce'} if calm else {}), **more)
    c.on('weberror', lambda e: check(False, 'no script error', str(e.error)[:300]))
    g = c.new_page()
    g.on('console', lambda m: check(False, 'nothing in the console', m.text[:200]) if m.type == 'error' and 'favicon' not in m.text else None)
    g.on('request', lambda r: check(False, 'no other address is asked', r.url[:120]) if not r.url.startswith((BASE, 'data:', 'blob:', 'file:', 'about:')) else None)
    return g


def arrive(g, i, ms=60000):
    """Wait until stop i is on the screen."""
    try:
        g.wait_for_function(f'Tour.on&&Tour.at==={i}', timeout=ms)
        return True
    except Exception:
        check(False, f'stop {i + 1} opens', g.evaluate('JSON.stringify({at:Tour.at,on:Tour.on,page:Tour.page?.location.href})'))
        return False


def shown(g):
    try:
        g.wait_for_function('Tour.did', timeout=45000)
        return True
    except Exception:
        return False


# How the page itself says that the step was done.
PROOF = {
    'ask': "w.Rig.current.api.task.solved&&w.Record.tries().some(t=>t.ref==='cycle'&&t.items.some(i=>i.ok&&i.id==='cycle/find-the-pump'))",
    'deeper': "w.Record.tries().some(t=>t.ref==='cycle'&&t.items.some(i=>i.ok&&/find-the-pump\\/more-1$/.test(i.id)))",
    'bench': "w.Rig.current.api.task.solved&&w.Record.tries().some(t=>t.items.some(i=>i.ok&&/blue-goes/.test(i.id)))",
    'fault': "w.Rig.current.taken.length===1&&w.Rig.current.phase==='done'&&w.Record.tries().some(t=>t.kind==='fault'&&t.score===100)",
    'inside': "w.Inside.inside&&w.Inside.now.st.fan===true&&/inside=heading/.test(w.location.hash)",
    'plan': "!!w.document.querySelector('.kits[data-all]')",
    'exam': "w.Record.tries().some(t=>t.items.some(i=>i.ok&&/core-48/.test(i.id)))",
    'class': "/^#student=\\d+$/.test(w.location.hash)&&!!w.document.querySelector('.one h2')",
    'course': "!!w.document.querySelector('dialog[open] details[name=school][open]')"}


def stops(g, some):
    g.goto(BASE + 'demo.html?rush&frames=-1')
    g.locator('[data-go=start]').click()
    for i in some:
        name = STOPS[i]
        if i:
            g.evaluate(f'void Tour.go({i})')
        if not arrive(g, i):
            continue
        check(g.evaluate("!Tour.page.document.querySelector('.mn')?.getClientRects().length"), f'{name}: the page has no menu of its own in the tour')
        check(g.locator('.tourPipe [aria-current=step]').count() == 1, f'{name}: one joint of the pipe is the present one')
        g.locator('[data-do=show]').click()
        check(shown(g), f'{name}: the hand does the step')
        check(g.evaluate(f"(()=>{{const w=Tour.page;return !!({PROOF[name]})}})()"), f'{name}: the page knows that it was done', g.evaluate('Tour.page.location.href'))
        check(g.evaluate("document.activeElement?.dataset.do==='next'"), f'{name}: then Next is waiting')
    if some[-1] != 8:
        return
    g.locator('[data-do=next]').click()
    g.wait_for_selector('.tourStage .tourEnd.on')
    g.wait_for_timeout(250)
    check(g.evaluate("document.activeElement?.closest('.tourEnd')!==null"), 'the end takes the focus')
    check(g.locator('.tourStage iframe').count() == 0, 'the last page is gone at the end')
    links = g.evaluate("[...document.querySelectorAll('.tourEnd a')].map(a=>a.getAttribute('href'))")
    check('instructor.html#cite' in links and 'schools.html' in links, 'the end says how to name the author and where a school reads on', links)
    g.locator('[data-do=next]').click()
    arrive(g, 0)
    check(g.locator('.tour>.tourEnd').count() == 1, 'the end is back in the page')


def keys(g):
    g.goto(BASE + 'demo.html?rush&frames=-1')
    for _ in range(30):
        g.keyboard.press('Tab')
        if g.evaluate("document.activeElement?.dataset.go==='start'"):
            break
    check(g.evaluate("document.activeElement?.dataset.go==='start'"), 'Tab comes to the start button')
    g.keyboard.press('Enter')
    arrive(g, 0)
    check(g.evaluate("[...document.body.children].filter(e=>!e.matches('script,style,link,.tourRun')).every(e=>e.inert)"), 'the page behind the tour cannot be reached')
    check(g.evaluate("document.activeElement?.closest('.tourSay')!==null"), 'the words of the stop have the focus')
    g.keyboard.press('ArrowRight')
    arrive(g, 1)
    g.keyboard.press('PageUp')
    arrive(g, 0)
    # From inside the page: Page Down goes on, Escape comes back to the bar.
    g.wait_for_timeout(1900)
    check(g.evaluate("document.activeElement?.closest('.tourBar')!==null"), 'the page does not take the keyboard by itself')
    g.frame_locator('.tourPage iframe').locator('.play-card h2,.play-body h2').first.click()
    check(g.evaluate("document.activeElement?.tagName") == 'IFRAME', 'a press in the page gives it the keyboard')
    g.keyboard.press('PageDown')
    arrive(g, 1)
    g.frame_locator('.tourPage iframe').locator('.deep h2,.deep h3').first.click()
    g.keyboard.press('Escape')
    g.wait_for_timeout(200)
    out = g.evaluate("document.activeElement?.closest('.tourBar')!==null")
    if not out:   # Escape first closes the deeper page, then it comes back to the bar
        g.keyboard.press('Escape')
        g.wait_for_timeout(200)
        out = g.evaluate("document.activeElement?.closest('.tourBar')!==null")
    check(out, 'Escape comes out of the page to the bar')
    g.keyboard.press('Escape')
    check(g.evaluate("document.querySelector('.tourRun').hidden&&document.activeElement?.dataset.go==='start'"), 'Escape leaves the tour, and the start button has the focus again')
    check(g.evaluate("[...document.body.children].every(e=>!e.inert)"), 'the page can be used again')
    check(g.evaluate('location.hash') == '', 'the address is clean again')
    g.goto(BASE + 'demo.html?rush&frames=-1#exam')
    g.reload()
    arrive(g, 6)
    check(True, 'an address opens its stop')


def apart(g):
    """What a visitor does on the tour never touches the record of this browser."""
    g.goto(BASE + 'report.html')
    g.evaluate("(()=>{const a=Record.begin({kind:'lesson',ref:'cycle',title:'The refrigeration cycle',of:13});a.answer({id:'cycle/find-the-pump',skill:'cyc-02',ok:false,tries:1});a.place({step:3})})()")
    all_ = "JSON.stringify(Object.keys(localStorage).filter(k=>k!=='frostline-sound').sort().map(k=>[k,localStorage.getItem(k)]))"
    before = g.evaluate(all_)
    check('find-the-pump' in before, 'there is a record to protect')
    g.goto(BASE + 'demo.html?rush&frames=-1')
    before = g.evaluate(all_)
    g.evaluate('void Tour.start(0)')
    arrive(g, 0)
    check(g.evaluate('Tour.page.Record.tries().length') == 0, 'the page in the tour starts with an empty record')
    check(g.evaluate("!Tour.page.document.querySelector('.play-card')?.innerText.includes('Start over')"), 'it does not offer to go on where this browser stopped')
    g.locator('[data-do=show]').click()
    shown(g)
    g.evaluate('void Tour.go(5)')
    arrive(g, 5)
    g.locator('[data-do=show]').click()
    shown(g)
    g.evaluate('void Tour.leave()')
    g.wait_for_timeout(300)
    check(g.evaluate(all_) == before, 'the record of this browser is the same as before the tour', g.evaluate(all_)[:300])
    g.goto(BASE + 'course/cycle.html?rush&rigq=-1#find-the-pump')
    check(g.evaluate("!document.documentElement.classList.contains('toured')&&Record.tries().length===1"), 'opened by itself, the lesson is the normal one, with its record')


def itself(g):
    g.goto(BASE + 'demo.html?rush&frames=-1')
    g.evaluate('void Tour.start(6,true)')
    arrive(g, 6)
    check(g.evaluate("document.querySelector('[data-do=run]').innerText.trim()") == 'Pause', 'while it runs, the button says Pause')
    try:
        g.wait_for_selector('.tourStage .tourEnd.on', timeout=60000)
    except Exception:
        check(False, 'it runs to the end by itself', g.evaluate('Tour.at'))
    check(not g.evaluate('Tour.running'), 'at the end it stops')
    # A visitor who presses something in the page takes over.
    g.evaluate('Tour.leave()')
    g.goto(BASE + 'demo.html?frames=-1')
    g.evaluate('void Tour.start(7,true)')
    arrive(g, 7)
    g.frame_locator('.tourPage iframe').locator('h2').first.click()
    g.wait_for_timeout(200)
    check(not g.evaluate('Tour.running') and g.evaluate("document.querySelector('[data-do=run]').innerText.trim()") == 'Let it run', 'a press in the page pauses it')
    g.wait_for_timeout(2500)
    check(g.evaluate('Tour.at') == 7, 'and it stays there')
    # Pause, and go on from there.
    g.evaluate('void Tour.play()')
    check(g.evaluate('Tour.running'), 'it goes on when asked')
    g.evaluate('Tour.pause()')
    check(not g.evaluate('Tour.running'), 'Pause works')


FIT = """()=>{const r=q=>{const e=document.querySelector(q);if(!e||!e.getClientRects().length)return null;const b=e.getBoundingClientRect();return[b.left,b.top,b.right,b.bottom]};
 const W=innerWidth,H=innerHeight,l=[...document.querySelectorAll('.tourBar button')].filter(e=>e.getClientRects().length&&!e.closest('.tourPipe')).map(e=>[e.dataset.do||e.dataset.way,...(b=>[b.left,b.top,b.right,b.bottom])(e.getBoundingClientRect())]);
 const out=l.filter(b=>b[1]<-1||b[2]<-1||b[3]>W+1||b[4]>H+1).map(b=>b[0]),hit=[];
 for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++)if(Math.min(l[i][3],l[j][3])-Math.max(l[i][1],l[j][1])>1&&Math.min(l[i][4],l[j][4])-Math.max(l[i][2],l[j][2])>1)hit.push(l[i][0]+'+'+l[j][0]);
 const s=document.querySelector('.tourStage').getBoundingClientRect(),low=l.filter(b=>b[4]-b[2]<35.5).map(b=>b[0]);
 return{out,hit,low,page:Math.round(s.height),part:s.height/H,wide:document.documentElement.scrollWidth>W+1}}"""


def small(browser):
    for w, h, least in ((390, 760, .5), (320, 568, .36), (844, 390, .6), (1024, 600, .7), (1920, 1080, .8)):
        g = visitor(browser, w, h)
        g.goto(BASE + 'demo.html?rush&frames=-2')
        check(g.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), f'{w}: the page itself is not too wide')
        g.evaluate('void Tour.start(0)')
        for i in (0, 1, 4, 6, 8):
            if i:
                g.evaluate(f'void Tour.go({i})')
            if not arrive(g, i):
                continue
            for did in (False, True):
                if did:
                    g.evaluate("document.querySelector('.tourRun').classList.add('did')")
                f = g.evaluate(FIT)
                check(not f['out'] and not f['hit'] and not f['low'] and not f['wide'], f'{w}x{h} {STOPS[i]}: every button of the bar is in view, apart from the others and big enough', f)
                check(f['part'] >= least, f'{w}x{h} {STOPS[i]}: the page gets most of the screen', f)
        g.evaluate('void Tour.go(9)')
        g.wait_for_selector('.tourStage .tourEnd.on')
        g.wait_for_timeout(200)
        check(g.evaluate("(()=>{const e=document.querySelector('.tourEnd'),b=e.lastElementChild.getBoundingClientRect(),s=document.querySelector('.tourStage').getBoundingClientRect();return e.scrollHeight>e.clientHeight+1||b.bottom<=s.bottom+1})()"), f'{w}x{h}: the end can be read to its last button')
        g.context.close()


def folder(browser):
    """Opened from a folder the browser does not let the tour look into a page. Then it is a walk from page to page."""
    g = visitor(browser)
    g.goto((ROOT / 'demo.html').as_uri() + '?rush&frames=-2')
    g.locator('[data-go=start]').click()
    for i in (0, 1, 2):
        arrive(g, i)
        check(g.locator('[data-do=show]').is_disabled(), 'no hand from a folder')
        check(g.evaluate("document.querySelector('.tourTry p').innerText.length>5"), 'but the words say what to try')
        g.locator('[data-do=next]').click()
    arrive(g, 3)
    g.context.close()


def bare(browser):
    """No 3D at all, as on a computer with it switched off: the written lesson shows, and the tour goes on."""
    c = browser.new_context(viewport={'width': 1366, 'height': 650}, reduced_motion='reduce')
    c.add_init_script('const G=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:G.call(this,t,...a)}')
    c.on('weberror', lambda e: check(False, 'no script error without 3D', str(e.error)[:300]))
    g = c.new_page()
    g.goto(BASE + 'demo.html?rush')
    g.locator('[data-go=start]').click()
    for i in range(9):
        if i:
            g.evaluate(f'void Tour.go({i})')
        if not arrive(g, i):
            continue
        check(g.evaluate("(Tour.page.document.querySelector('main')||Tour.page.document.body).innerText.trim().length>60"), f'{STOPS[i]}: without 3D there is still something to read')
    c.close()


def plain(browser):
    """The page without its script: the nine stops as a list, each with a link that works."""
    c = browser.new_context(java_script_enabled=False, viewport={'width': 1280, 'height': 800})
    g = c.new_page()
    g.goto(BASE + 'demo.html')
    check(g.locator('.tourStops>li').count() == 9 and g.locator('[data-go=start]').is_hidden(), 'nine stops, and no button that cannot work')
    links = [a.get_attribute('href') for a in g.locator('.tourStops .go a').all()]
    check(len(links) == 9, 'every stop has a link', links)
    text = g.locator('main').inner_text()
    check(not re.search(r'\{\w+\}', text), 'every number is filled in')
    check('Created by' in text and g.locator('.tourTop a[rel~=author]').count() == 1, 'it says who made it')
    check('Moodle 4.5' in text and 'SCORM 1.2' in text, 'it says which school system is in the picture, and what kind of file the others take')
    for u in dict.fromkeys(links):
        r = g.goto(BASE + u)
        check(r is None or r.ok, 'the link opens', u)
    c.close()


with sync_playwright() as p:
    browser = launch(p)
    for part in PARTS:
        t0 = time.time()
        if part.startswith('stops'):
            k = int(part.split(':')[1].split('/')[0]) - 1 if ':' in part else 0
            g = visitor(browser)
            stops(g, list(range(9)) if ':' not in part else list(range(3 * k, 3 * k + 3)))
            g.context.close()
        elif part in ('keys', 'apart', 'self'):
            g = visitor(browser)
            {'keys': keys, 'apart': apart, 'self': itself}[part](g)
            g.context.close()
        else:
            {'small': small, 'folder': folder, 'bare': bare, 'plain': plain}[part](browser)
        print(f'{part}: {time.time() - t0:.0f} s', flush=True)
    browser.close()
if bad:
    sys.exit(f'{bad} of {checks} checks failed')
print(f'{checks} checks passed: the five-minute tour.')
