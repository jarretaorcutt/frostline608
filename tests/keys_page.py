"""Plays the lessons, the recovery bench, a service call for each of the eight faults and a practice test with the keyboard alone: Tab, Enter, Space, Home and the arrow keys.
No mouse, no touch, and nothing is pressed by a script. The script only looks up which answer is right.
At every stop of the Tab key it also asks: is there a ring around the thing, is it inside the window, and does nothing lie on top of it?

  python tests/keys_page.py http://127.0.0.1:8000/ cycle heat       these lessons
  python tests/keys_page.py http://127.0.0.1:8000/ bench call exam  the bench, the service calls, a practice test
  python tests/keys_page.py http://127.0.0.1:8000/                  all of it
"""
import sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8000/'
LESSONS = sorted(p.stem for p in (ROOT / 'course' / 'play').glob('*.js'))
CHAPTERS = ('recover', 'repair', 'evacuate', 'find-leak', 'find-wet', 'find-oil')
CALLS = range(101, 109)   # one for each fault, see byNumber in faults/faults.js
WHAT = sys.argv[2:] or [*LESSONS, 'bench', 'call', 'exam']
MOST = 45   # Tab presses to get from one thing to the next. More than that and nobody would find it.

# What is wrong with the place the keyboard is at, or ''.
SEEN = '''()=>{const e=document.activeElement;if(!e||e===document.body||e.tabIndex<0)return'';
 const name=(e.tagName.toLowerCase()+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\\s+/).join('.'):'')+' "'+(e.ariaLabel||e.textContent||'').trim().slice(0,40)+'"'),r=e.getBoundingClientRect(),w=innerWidth,h=innerHeight;
 if(r.width<2||r.height<2)return name+': nothing to see';
 const x=Math.min(Math.max((r.left+r.right)/2,r.left+1),r.right-1),y=(Math.max(r.top,0)+Math.min(r.bottom,h))/2;
 if(x<0||x>w||r.bottom<2||r.top>h-2)return name+': outside the window '+[r.left,r.top,r.right,r.bottom].map(Math.round);
 /* A link in running text can take two lines. The middle of the box around both can lie on the words next to it, so each line is looked at by itself. */
 const lines=[...e.getClientRects()].filter(q=>q.width>2&&q.height>2&&q.top>=0&&q.bottom<=h);if(lines.length>1){const over=lines.map(q=>document.elementFromPoint((q.left+q.right)/2,(q.top+q.bottom)/2)).find(m=>m&&!e.contains(m));if(over)return name+': a line of it is under '+over.tagName.toLowerCase()+'.'+(over.className.baseVal??over.className)}
 const lies=lines.length>1?null:document.elementFromPoint(x,y);if(lies&&!e.contains(lies)&&!lies.contains(e)&&!(e.type==='range'&&lies.closest('label')===e.closest('label')))return name+': under '+lies.tagName.toLowerCase()+'.'+(lies.className.baseVal??lies.className);
 const ring=q=>{const s=getComputedStyle(q);return s.outlineStyle!=='none'&&parseFloat(s.outlineWidth)>0||s.boxShadow!=='none'&&/rgb/.test(s.boxShadow)};
 let q=e,n=0;while(q&&n++<4){if(ring(q))return'';q=q.parentElement}return name+': no ring'}'''


class Lost(Exception):
    pass


def tab_to(page, so, bad, what, most=MOST):
    """Press Tab until the keyboard is at the thing. so: a JavaScript test of e, the thing the keyboard is at."""
    for n in range(most + 1):
        if page.evaluate(f'(()=>{{const e=document.activeElement;return !!e&&e!==document.body&&!!({so})}})()'):
            return n
        page.keyboard.press('Tab')
        if (wrong := page.evaluate(SEEN)) and wrong not in bad:
            bad.append(wrong)
    raise Lost(f'{most} times Tab, and no way to {what}')


def answer(page, slug, i, bad):
    """Do the task of the step that is open, with keys."""
    stop = f'Rig.current.L.stops[{i}]'
    kind = page.evaluate('Rig.current.api.task&&Rig.current.api.task.kind')
    if not kind:
        return 0
    if kind == 'ask':
        right = page.evaluate(f'{stop}.ask.c')
        n = tab_to(page, f'e.matches(".task .answers button")&&[...e.parentElement.children].indexOf(e)==={right}', bad, f'the answers of step {i + 1}')
        page.keyboard.press('Enter')
        return n
    if kind in ('slide', 'turn'):
        n = tab_to(page, 'e.matches(".task input[type=range]")', bad, f'the slider of step {i + 1}')
        low, high, now, by = page.evaluate('(e=>[+e.min,+e.max,+e.value,+e.step])(document.activeElement)')
        best = page.evaluate('''()=>{const e=document.activeElement,was=e.value;const ok=Rig.current.api.task.aim();const b=+e.value;e.value=was;return ok?b:null}''')
        assert best is not None, (slug, i + 1, 'no place on the slider is right')
        key, presses = ('ArrowRight' if best > now else 'ArrowLeft'), round(abs(best - now) / by)
        if presses > 60:   # from the near end it is fewer presses, and a person would do the same
            ends = {'Home': (low, 'ArrowRight'), 'End': (high, 'ArrowLeft')}
            jump = min(ends, key=lambda k: abs(ends[k][0] - best))
            if abs(ends[jump][0] - best) / by < presses:
                page.keyboard.press(jump)
                key, presses = ends[jump][1], round(abs(ends[jump][0] - best) / by)
        for _ in range(presses):
            page.keyboard.press(key)
        return n
    # A part to tap, parts in order, a thing to carry: each has a list to choose from.
    n = tab_to(page, 'e.matches(".task .names summary")', bad, f'the list of step {i + 1}')
    page.keyboard.press('Enter')
    if kind == 'place':
        want = [page.evaluate(f'(k=>Object.keys(typeof {stop}.place.spots==="function"?{stop}.place.spots(Rig.current):{stop}.place.spots).indexOf(k))({stop}.place.want)')]
        where = '[...e.parentElement.children].indexOf(e)===%s'
    else:
        want = page.evaluate(f'[].concat(({stop}.pick||{stop}.order).want)')
        want = [page.evaluate('n=>Rig.PARTS[n][0]', w) for w in want]
        if kind == 'pick':   # Several parts can count. The list has to hold at least one of them.
            listed = page.evaluate('[...document.querySelectorAll(".task .names button")].map(b=>b.textContent)')
            want = [w for w in want if w in listed][:1]
            assert want, (slug, i + 1, 'no right answer in the list', listed)
        where = 'e.textContent==="%s"'
    for w in want:
        # The names stand in the order of the alphabet, so the next one can lie above. Then Shift and Tab goes back up, as a person would.
        up = kind == 'order' and page.evaluate(f'(()=>{{const b=[...document.querySelectorAll(".task .names button")],e=document.activeElement;return b.includes(e)&&b.findIndex(x=>x.textContent===`{w}`)<b.indexOf(e)}})()')
        if up:
            for _ in range(MOST):
                page.keyboard.press('Shift+Tab')
                if page.evaluate(f'document.activeElement.textContent===`{w}`'):
                    break
            else:
                raise Lost(f'no way back up to {w} in step {i + 1}')
        else:
            tab_to(page, f'e.matches(".task .names button")&&{where % w}', bad, f'{w} in the list of step {i + 1}')
        page.keyboard.press('Space')
    return n


def walk(page, name, bad):
    """From the first step to the last. Gives back how many steps there were and the longest way with Tab."""
    stops = page.evaluate('Rig.current.L.stops.length')
    longest = 0
    for i in range(stops):
        page.wait_for_function(f'Rig.current.step==={i}&&!Rig.current.rig.flying')
        solved = f'Rig.current.api.score[{i}]!==null'
        asks = page.evaluate('!!Rig.current.api.task')
        n = answer(page, name, i, bad)
        if asks:
            page.wait_for_function(solved, timeout=15_000)
        page.wait_for_function('!Rig.current.busy&&document.querySelector(".play-foot .onward:not(:disabled)")', timeout=45_000)
        page.wait_for_timeout(120)
        longest = max(longest, n if i else 0, tab_to(page, 'e.matches(".play-foot .onward")', bad, f'the button for the next step after step {i + 1}'))
        page.keyboard.press('Enter')
    page.wait_for_function('document.querySelector(".tallyPlay")')
    first, of = page.evaluate('(s=>[s.filter(v=>v===true).length,s.filter(v=>v!==null).length])(Rig.current.api.score)')
    assert first == of, (name, 'not every answer counted as right the first time', first, of)
    return stops, longest


def open_page(browser, address):
    page = browser.new_context(viewport={'width': 1366, 'height': 768}, reduced_motion='reduce').new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE + address)
    page.wait_for_function('window.Rig&&Rig.current', timeout=60_000)
    return page, errors


def lesson(browser, slug):
    page, errors = open_page(browser, f'course/{slug}.html?rigq=-2&rush')
    page.wait_for_function('Rig.current.api')
    bad = []
    said = walk(page, slug, bad)
    page.context.close()
    return said, bad, errors


def bench(browser):
    """The six guided chapters of the recovery bench."""
    bad, errors, steps, longest = [], [], 0, 0
    for chapter in CHAPTERS:
        page, more = open_page(browser, f'bench.html?rigq=-2&rush#{chapter}')
        page.wait_for_function('Rig.current.api')
        n, far = walk(page, 'bench/' + chapter, bad)
        steps, longest, errors = steps + n, max(longest, far), errors + more
        page.context.close()
    return (steps, longest), bad, errors


def calls(browser):
    """Whole service calls, one for each fault: the checks that prove it, the name of the fault, the repair, and on to the next call."""
    bad, errors, steps, longest, seen = [], [], 0, 0, set()
    for number in CALLS:
        page, more = open_page(browser, f'faults.html?call={number}&rush&rigq=-2')
        ready = 'Rig.current.call?.key&&Rig.current.phase==="check"&&!Rig.current.busy'
        page.wait_for_function(ready, timeout=30_000)
        seen.add(page.evaluate('Rig.current.call.key'))

        def press(so, what, done):
            nonlocal longest, steps
            longest, steps = max(longest, tab_to(page, so, bad, f'{what} in call {number}')), steps + 1
            page.keyboard.press('Enter')
            page.wait_for_function(f'({done})&&!Rig.current.busy', timeout=30_000)
            page.wait_for_timeout(120)
        for k in page.evaluate('Rig.faults.best(Rig.current.call)'):
            press(f'e.dataset.k==="{k}"', f'the check "{k}"', f'Rig.current.taken.includes("{k}")')
        press('e.matches(".onward")', 'the button to name the fault', 'Rig.current.phase==="name"')
        press('e.dataset.k===Rig.current.call.key', 'the name of the fault', 'Rig.current.phase==="fix"')
        press('e.dataset.ok==="1"', 'the right repair', 'Rig.current.phase==="done"')
        stars = page.evaluate('Rig.current.call.stars')
        assert stars == 3, (number, 'three stars were due', stars)
        press('e.matches(".onward")', 'the next call', f'Rig.current.call.call!=={number}')
        errors += more
        page.context.close()
    assert len(seen) == 8, ('not every fault was there', sorted(seen))
    return (steps, longest), bad, errors


def exam(browser):
    """A practice test on one topic, on a laptop, on the same laptop at 200 % and on a small window: every answer, all the way through the reason and its sources, and the score."""
    errors, bad, steps, longest = [], [], 0, 0
    for w, h in ((1366, 768), (683, 384), (390, 760)):
        page = browser.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce').new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(BASE + 'exam.html?rigq=-2&rush#topic=core.hfc')
        page.wait_for_function('window.Frost608?.run?.ids?.length&&document.querySelector("[data-pick]")', timeout=60_000)
        many, wrong = page.evaluate('Frost608.run.ids.length'), []
        for i in range(many):
            page.wait_for_function('document.querySelector("[data-pick]:not([disabled])")', timeout=20_000)
            right = page.evaluate('(r=>ExamBank.questions.find(q=>q.id===r.stops[r.s].list[r.i]).c)(Frost608.run)')
            longest = max(longest, tab_to(page, f'e.dataset.pick==="{right}"', wrong, f'the answers of question {i + 1}'))
            page.keyboard.press('Space')
            page.wait_for_function('document.querySelector("[data-do=next]")', timeout=20_000)
            page.wait_for_timeout(120)
            longest = max(longest, tab_to(page, 'e.dataset.do==="next"', wrong, f'the button after question {i + 1}'))
            for back in ('Shift+Tab', 'Tab'):   # up through the sources again, and down
                for _ in range(8):
                    page.keyboard.press(back)
                    if (x := page.evaluate(SEEN)) and x not in wrong:
                        wrong.append(f'{x} with {back}')
            assert page.evaluate('document.activeElement.dataset.do') == 'next', (w, h, i + 1, 'eight back and eight forth ends somewhere else')
            page.keyboard.press('Enter')
            page.wait_for_timeout(200)
        page.wait_for_function('document.querySelector(".score")', timeout=20_000)
        said = page.locator('.score').first.inner_text()
        assert said.startswith(f'{many} of {many}'), (w, h, 'the score', said[:120])
        steps, bad = steps + many, bad + [f'{w}x{h}: {x}' for x in wrong]
        page.context.close()
    return (steps, longest), bad, errors


if __name__ == '__main__':
    with sync_playwright() as p:
        try:
            browser = p.chromium.launch(channel='chrome')
        except Exception:
            browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        failed = []
        for what in WHAT:
            began = time.time()
            try:
                (steps, far), bad, errors = {'bench': bench, 'call': calls, 'exam': exam}[what](browser) if what in ('bench', 'call', 'exam') else lesson(browser, what)
                if bad or errors:
                    failed.append(what)
                print(f'{what}: {steps} steps with keys alone, at most {far} times Tab in between, {time.time() - began:.0f} s', *(f'\n   {b}' for b in [*bad, *errors]), flush=True)
            except (Lost, AssertionError, Exception) as e:
                failed.append(what)
                print(f'{what}: STUCK. {type(e).__name__}: {str(e)[:400]}', flush=True)
        browser.close()
    if failed:
        sys.exit('The keyboard is not enough for: ' + ', '.join(failed))
    print('Everything works with the keyboard alone.')
