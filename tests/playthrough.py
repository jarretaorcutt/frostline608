"""End-to-end test. Python 3 + Playwright + Google Chrome. Run from any directory."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,sys

entry = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'simulator.html'
errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(channel=os.getenv("BROWSER_CHANNEL","chrome"))
    page=browser.new_page(viewport={'width':1366,'height':768})
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_default_timeout(6000)
    page.goto(entry.as_uri()+"#guided")
    def click(s):
        page.locator(s).first.click()
    def do(a):
        click('dialog [data-do="'+a+'"]')
    def step(n):
        assert page.evaluate("run.step")==n,(n,page.evaluate("run"),errors)
    def point(k):
        if page.evaluate("tool !== needed()"):
            click('[data-tool="'+str(page.evaluate("needed()"))+'"]')
        click('[data-site="'+k+'"] label')
    def answer(i=0):
        click('[data-answer="'+str(i)+'"]')
    def nxt():
        do('next')
    def drag(i,k):
        page.locator('[data-tool="'+str(i)+'"]').drag_to(page.locator('[data-site="'+k+'"] label'))
    def choose(n):
        if page.locator('dialog[open]').count(): do('close')
        click('#card [data-do=missions]')
        click('[data-job="'+str(n)+'"]')
    def shot(title):
        if os.getenv("CAPTURE"):
            page.wait_for_timeout(350)
            page.screenshot(path=str(Path(os.environ["CAPTURE"])/(title+'.png')))
    def scale(site):
        point(site)
        point(site)
        answer()
        nxt()
        nxt()
        nxt()
        step(3)
    def cycle(site):
        point(site)
        answer()
        nxt()
        do("operate")
        shot('gauge')
        nxt()
        step(4)
        point(site)
        do("operate")
        # Both choices look the same until one is picked.
        assert page.locator('dialog [data-do=resumeCycle]').get_attribute('class')==page.locator('dialog [data-do=finishCycle]').get_attribute('class')
        do("finishCycle")
        assert page.locator("#reason").inner_text()
        do("resumeCycle")
        do("operate")
        nxt()
        do("operate")
        do("finishCycle")
        step(5)
    try:
        click('nav [data-do=lab]')
        click('#sound')
        click('[data-do=prefs]')
        do("still")
        do("close")
        step(0)
        # Objectives not reached yet are shown but cannot open the coach.
        assert page.locator('#card .step.upcoming').count()==4
        assert page.locator('#card button[data-step]').count()==1
        page.keyboard.press('h')
        do('next')
        drag(2,'plate')
        step(0)
        drag(0,'plate')
        shot('plate')
        answer(1)
        answer()
        nxt()
        step(1)
        assert not page.locator('dialog[open]').count()
        assert 'Objective 1 complete' in page.locator('#flash').inner_text()
        assert page.locator('#card button[data-step]').count()==2
        drag(1,'low')
        page.reload()
        step(1)
        assert page.evaluate('run.hoses')==['low']
        point('high')
        do("close")
        point('man')
        nxt()
        shot('hoses')
        step(2)
        scale('pad')
        shot('staged')
        cycle("man")
        print('Split system passed',flush=True)
        choose(1)
        point('joint')
        step(1)
        assert not page.locator('dialog[open]').count()
        for site in ['valve','joint']:
            point(site)
            assert not page.locator('dialog[open]').count()
        point('coil')
        nxt()
        step(2)
        # The three sites look alike while the student compares readings.
        assert page.locator('.tag.ready').count()==0
        point('coil')
        step(2)
        assert not page.locator('dialog[open]').count()
        point('joint')
        step(3)
        assert 'Repeat signal confirmed' in page.locator('#flash').inner_text()
        for n in (3,4):
            step(n)
            point('valve')
            answer()
            nxt()
        step(5)
        print('Leak survey passed',flush=True)
        page.set_viewport_size(dict(width=390,height=844))
        choose(2)
        for r in range(2):
            point('wplate')
            answer()
            nxt()
            point('tag')
            nxt()
            scale('bench')
            point('access')
            page.locator('#mass').press("Home")
            for _ in range(18-2*r): page.locator('#mass').press("ArrowRight")
            nxt()
            do('operate')
            nxt()
            point('bench')
            answer()
            nxt()
            step(5)
            if r==0:do('restart')
        print('Window unit passed for both compressors',flush=True)
        choose(3)
        shot('chiller')
        for site in ['cplate','log','water']:
            point(site)
            answer()
            nxt()
        point('port')
        answer()
        nxt()
        do('operate')
        nxt()
        point('log')
        do('operate')
        do('resumeCycle')
        do('operate')
        nxt()
        do('operate')
        do('finishCycle')
        step(5)
        assert page.evaluate('xp()')==1000
        print('Chiller passed',flush=True)
        for kind in range(4):
            if page.locator('dialog[open]').count():do('close')
            click('[data-do=exam]')
            click('[data-quiz="'+str(kind)+'"]')
            for i in range(8):
                answer(2 if i==0 else 0)
                if i==0:
                    # Four options, and a wrong pick explains why it is wrong.
                    assert page.locator('dialog .choice').count()==4
                    assert page.locator('dialog .note .why').count()==1
                nxt()
        assert page.evaluate('state.missed.length')==4
        click('[data-quiz=missed]')
        for _ in range(4):
            answer()
            nxt()
        do('close')
        page.reload()
        assert page.evaluate('xp()')==1320
        assert page.evaluate('state.missed.length')==0
        print('Question bank, retry queue, scoring and persistence passed',flush=True)
        # Changing the hash on the open page switches views.
        page.evaluate("location.hash='#exam'")
        page.wait_for_function("document.querySelector('#dialog-title')?.textContent==='Choose a practice set'")
        page.evaluate("location.hash='#calls'")
        page.wait_for_function("state.fieldActive&&!document.querySelector('#overlay').open")
        click('[data-do=prefs]')
        assert page.locator('dialog [data-do=independent]').count()==1
        do('close')
        page.evaluate("location.hash='#guided'")
        page.wait_for_function("!state.fieldActive")
        for a in ['guide','progress','prefs','pause']:
            click('[data-do="'+a+'"]')
            page.keyboard.press('Escape')
        assert not errors,errors
    except Exception:
        shot('error')
        print(errors,page.evaluate('run'),page.locator('body').inner_text()[:1000].encode('ascii','replace'))
        raise
    finally:
        browser.close()
