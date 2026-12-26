"""The search panel in a real browser: keys, focus, what a screen reader hears, a phone, an old Chromebook, and that nothing leaves the device.
Serve the site, then run:  python tests/find_page.py http://127.0.0.1:8145/
Needs Playwright for Python. It draws no 3D, so it takes about half a minute."""
import sys
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

base = next((a for a in sys.argv[1:] if '://' in a), 'http://127.0.0.1:8145/')
PAGE = 'course/superheat.html?rigq=-2&rush'
bad = 0


def check(ok, what, more=''):
    global bad
    if not ok:
        bad += 1
    if not ok or '-v' in sys.argv:
        print('ok  ' if ok else 'FAIL', what, '' if ok else more)


def start(browser, w=1366, h=768, phone=False, page=PAGE):
    c = browser.new_context(viewport={'width': w, 'height': h}, is_mobile=phone, has_touch=phone, reduced_motion='reduce')
    p = c.new_page()
    p.seen = []
    p.on('request', lambda r: p.seen.append(r.url))
    p.on('pageerror', lambda e: check(False, 'no script error', str(e)[:200]))
    p.goto(base + page, wait_until='load')
    p.wait_for_function('window.Menu')   # The menu brings find.js when somebody asks for it.
    return p


ON = 'window.Find?.on&&Find.list'


def opened(p, text=''):
    p.evaluate("t=>{const b=document.querySelector('.mnFind,.bar a,a');b.focus();Menu.find(b,'')}", text)
    p.wait_for_function(ON)
    if text:
        p.keyboard.type(text)


FIRST = "()=>{const a=document.querySelector('.fdBox [role=option][aria-selected=true]');return a?a.querySelector('.fdT>b').textContent:''}"

with sync_playwright() as pw:
    gl = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
    try:
        b = pw.chromium.launch(channel='chrome', args=gl)
    except Exception:
        b = pw.chromium.launch(args=gl)

    # ---------- keys and focus ----------
    p = start(b)
    p.evaluate("()=>document.body.focus()")
    p.keyboard.press('/')
    p.wait_for_function(ON)
    check(p.evaluate("()=>document.activeElement.getAttribute('role')") == 'combobox', '"/" opens the search and the field has the focus')
    check(p.evaluate("()=>document.querySelector('.fdBox input').value") == '', 'the "/" itself is not typed')
    p.keyboard.press('Escape')
    check(not p.evaluate('Find.on') and p.evaluate("()=>document.querySelector('.fdBox').hidden"), 'Escape closes it')
    p.keyboard.press('Control+k')
    p.wait_for_function(ON)
    check(True, 'Ctrl K opens it')
    p.keyboard.type('txv')
    check(p.evaluate(FIRST) == 'Thermostatic expansion valve', 'typing txv puts the valve first', p.evaluate(FIRST))
    wait = p.evaluate("()=>document.querySelector('.fdBox input').getAttribute('aria-activedescendant')")
    check(wait is None, 'the reader is not dragged to the first row while typing')
    p.wait_for_timeout(900)
    said = p.evaluate("()=>document.querySelector('.fdBox [role=status]').textContent")
    check('things found' in said and 'Thermostatic expansion valve' in said, 'a screen reader hears how many and which is first', said)
    p.keyboard.press('ArrowDown')
    at = p.evaluate("()=>{const i=document.querySelector('.fdBox input'),e=document.getElementById(i.getAttribute('aria-activedescendant'));return e&&e.getAttribute('aria-selected')==='true'&&e.getAttribute('role')==='option'}")
    check(at, 'the arrows move from row to row')
    for _ in range(60):
        p.keyboard.press('ArrowDown')
    check(p.evaluate("()=>{const r=document.querySelector('.fdBox [aria-selected=true]').getBoundingClientRect(),l=document.querySelector('.fdList').getBoundingClientRect();return r.bottom<=l.bottom+1&&r.top>=l.top-1}"), 'the lit row stays in sight')
    p.keyboard.press('Control+a')
    p.keyboard.type('txv')
    p.keyboard.press('ArrowRight')
    check(p.evaluate("()=>!!document.activeElement.closest('.fdPane')"), 'the right arrow looks inside')
    p.keyboard.press('ArrowLeft')
    check(p.evaluate("()=>document.activeElement.tagName") == 'INPUT', 'the left arrow comes back')
    seen = set()
    for _ in range(40):
        p.keyboard.press('Tab')
        seen.add(p.evaluate("()=>!!document.activeElement.closest('.fdBox')"))
    check(seen == {True}, 'Tab stays inside the panel')
    p.keyboard.press('Escape')
    # the opener gets the focus back
    p.evaluate("()=>{const a=document.querySelector('.mnFind,.logo,a');a.id='opener';a.focus();Menu.find(a,'')}")
    p.wait_for_function(ON)
    p.keyboard.press('Escape')
    check(p.evaluate("()=>document.activeElement.id") == 'opener', 'closing gives the focus back')
    # a letter is a letter while somebody writes
    p.evaluate("()=>{const i=document.createElement('input');i.id='mine';document.body.append(i);i.focus()}")
    p.keyboard.type('a/b')
    check(not p.evaluate('Find.on') and p.evaluate("()=>document.getElementById('mine').value") == 'a/b', '"/" in a text field is only a "/"')
    p.evaluate("()=>document.getElementById('mine').remove()")
    # Enter opens the exact step
    opened(p, 'find the pump')
    p.keyboard.press('Enter')
    p.wait_for_url('**/course/cycle.html#find-the-pump', timeout=15000)
    check(True, 'Enter opens the exact step')
    off = [u for u in p.seen if urlsplit(u).netloc != urlsplit(base).netloc and not u.startswith(('data:', 'blob:'))]
    check(not off, 'nothing is asked of another site', str(off[:3]))
    check(not any(w in u.lower() for u in p.seen for w in ('txv', 'find%20the', 'find+the', '?q=')), 'what was typed is in no address')
    p.context.close()

    # ---------- roles ----------
    p = start(b)
    opened(p, 'superheat')
    faults = p.evaluate("""()=>{const o=[],box=document.querySelector('.fdBox'),i=box.querySelector('input');
     if(box.getAttribute('role')!=='dialog'||box.getAttribute('aria-modal')!=='true'||!box.getAttribute('aria-label'))o.push('dialog');
     if(!document.getElementById(i.getAttribute('aria-controls')))o.push('aria-controls');
     for(const g of box.querySelectorAll('[role=listbox] [role=group]'))if(!document.getElementById(g.getAttribute('aria-labelledby'))?.textContent)o.push('group name');
     for(const e of box.querySelectorAll('[role=listbox] *'))if(e.matches('a,button')&&e.getAttribute('role')!=='option')o.push('a stray control in the list: '+e.outerHTML.slice(0,80));
     for(const e of box.querySelectorAll('button'))if(!(e.textContent.trim()||e.getAttribute('aria-label')))o.push('button without a name');
     for(const e of box.querySelectorAll('img'))if(e.alt===null||!e.hasAttribute('alt'))o.push('picture without alt');
     const ids=[...box.querySelectorAll('[id]')].map(e=>e.id);if(new Set(ids).size!==ids.length)o.push('two things with one id');
     if(!document.querySelector('main')?.closest('[inert]')&&!document.querySelector('main')?.inert)o.push('the page behind is not inert');
     if(document.querySelector('main').getBoundingClientRect().right>0)o.push('the page behind is still in the view, so a 3D page goes on drawing');return o}""")
    check(not faults, 'roles, names and ids are right', str(faults[:4]))
    # a pressure answer has a slider of its own, and its arrows belong to it
    p.keyboard.press('Control+a')
    p.keyboard.type('410a 118 psi 52 f')
    p.wait_for_selector('.fdGraph input')
    check(p.evaluate(FIRST) == '12°F of superheat', 'a pressure and a line temperature are answered at once', p.evaluate(FIRST))
    p.focus('.fdGraph input')
    p.keyboard.press('ArrowRight')
    p.keyboard.press('ArrowRight')
    now = p.evaluate("()=>[document.activeElement.type,document.activeElement.value,document.activeElement.getAttribute('aria-valuetext'),document.querySelector('.fdGraph .fdWarm text').textContent]")
    check(now[0] == 'range' and now[1] == '42' and now[2].startswith('42°F') and now[3] == '10° of superheat', 'the arrows move the slider, and the superheat follows', str(now))
    p.focus('.fdBox input[role=combobox]')
    p.keyboard.press('Control+a')
    p.keyboard.type('superheat')
    p.wait_for_timeout(200)
    small = p.evaluate("()=>[...document.querySelectorAll('.fdBox button,.fdBox .fdHit,.fdBox .fdPane a')].filter(e=>e.getClientRects().length).map(e=>[e.getBoundingClientRect().height,e.textContent.trim().slice(0,30)]).filter(x=>x[0]<33.5)")
    check(not small, 'nothing to press is under 34 pixels high', str(small[:4]))
    p.context.close()

    # ---------- a phone ----------
    for w, h in ((390, 844), (320, 568)):
        p = start(b, w, h, True)
        opened(p, 'txv')
        wide = p.evaluate("()=>[...document.querySelectorAll('.fdBox,.fdList,.fdPane')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.className+' '+e.scrollWidth+'>'+e.clientWidth)")
        check(not wide, f'nothing sticks out sideways at {w}', str(wide))
        rows = p.evaluate("()=>Math.min(...[...document.querySelectorAll('.fdBox .fdHit')].map(e=>e.getBoundingClientRect().height))")
        check(rows >= 42, f'every row is big enough for a thumb at {w}', str(rows))
        p.tap('.fdHit')
        check(p.evaluate("()=>document.querySelector('.fdBox').classList.contains('fdDeep')&&document.activeElement.tagName==='H2'"), f'a tap on a part shows the part at {w}')
        wide = p.evaluate("()=>[...document.querySelectorAll('.fdBox,.fdPane')].filter(e=>e.scrollWidth>e.clientWidth+1).length")
        check(not wide, f'the part fits at {w}')
        p.go_back()
        p.wait_for_timeout(150)
        check(p.evaluate("()=>Find.on&&!document.querySelector('.fdBox').classList.contains('fdDeep')"), f'Back goes back to the list at {w}')
        p.go_back()
        p.wait_for_timeout(150)
        check(not p.evaluate('Find.on') and 'superheat' in p.url, f'Back again closes the search and stays on the page at {w}')
        p.context.close()
    p = start(b, 390, 844, True)
    n = p.evaluate('history.length')
    opened(p, 'subcooling')
    p.tap('.fdHit:not([data-i="0"])[href*="course/"]')
    p.wait_for_function('!window.Find||!Find.on', timeout=15000)
    check(p.evaluate('history.length') <= n + 1, 'opening a hit leaves no extra stop for the Back button', str(p.evaluate('history.length') - n))
    p.context.close()

    # ---------- an old Chromebook: everything takes six times as long ----------
    p = start(b)
    cdp = p.context.new_cdp_session(p)
    cdp.send('Emulation.setCPUThrottlingRate', {'rate': 6})
    p.evaluate("()=>Menu.find(document.querySelector('.mnFind'),'')")
    p.wait_for_function(ON)
    p.wait_for_timeout(1500)
    times = p.evaluate("""async()=>{const i=document.querySelector('.fdBox input'),out=[];
     for(const q of ['txv','low on gas','why is my superheat high','capasitor','r410a','evaporater coil','heat pump','no cooling','hospital'])for(let n=1;n<=q.length;n++){i.value=q.slice(0,n);const t=performance.now();i.dispatchEvent(new Event('input',{bubbles:true}));out.push([performance.now()-t,i.value]);await new Promise(r=>setTimeout(r,25))}return out}""")
    first, slow = times[0][0], max(times)
    middle = sorted(t for t, _ in times)[len(times) // 2]
    print(f'At a sixth of the speed: the first letter {first:.0f} ms, the middle one {middle:.0f} ms, the slowest {slow[0]:.0f} ms ("{slow[1]}").')
    check(first < 50, 'the first result is there in 50 ms', f'{first:.0f}')
    check(middle < 30, 'a letter in the middle takes 30 ms', f'{middle:.0f}')
    p.context.close()
    b.close()
print(f'{bad} failed' if bad else 'All passed.')
sys.exit(1 if bad else 0)
