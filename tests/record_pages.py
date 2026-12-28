"""Uses My record, the class page and the paper test the way a student and a teacher would, and hands them broken and hostile files.

Serve the site folder, then run:  python tests/record_pages.py http://127.0.0.1:8111/ [lesson tools student shared kept written trouble move list class teacher hostile paper]
Needs Playwright for Python and Chrome. With no part named it runs them all, in about a minute. What a record means has its own tests: node tests/record.js, tally.js, qr.js and paper.js
"""
import csv
import datetime
import io
import json
import re
import sys
import tempfile
import zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
PARTS = sys.argv[2:] or ['lesson', 'tools', 'student', 'shared', 'kept', 'written', 'trouble', 'move', 'list', 'class', 'teacher', 'hostile', 'paper']
TMP = Path(tempfile.mkdtemp())
bad = []


def check(ok, what):
    assert ok, what
    print('  ok', what, flush=True)


def fresh(b, width=1280, height=900, **more):
    """A new browser: another student, or another computer."""
    c = b.new_context(viewport={'width': width, 'height': height}, accept_downloads=True, reduced_motion='reduce', **more)
    g = c.new_page()
    g.on('pageerror', lambda e: bad.append(str(e)))
    g.on('console', lambda m: bad.append(m.text) if m.type == 'error' else None)
    g.on('request', lambda r: bad.append('outside: ' + r.url) if not r.url.startswith((BASE, 'data:', 'blob:')) else None)
    return g


def go(g, where):
    g.goto('about:blank')
    g.goto(BASE + where)


def add(g, kind, ref, marks, of=None, close=True, skill=''):
    """One try, made the way the tools make it. marks is a text such as '110': right, right, wrong."""
    g.evaluate('''([kind,ref,marks,of,close,skill])=>{const a=Record.begin({kind,ref,title:ref,of:of||marks.length});[...marks].forEach((m,i)=>a.answer({id:kind==='exam'||kind==='mock'?'exam/'+ref.split('+')[0]+'-'+String(i+1).padStart(2,'0'):ref+'/part-'+(i+1),skill,ok:m==='1',tries:m==='1'?1:2}));if(close)a.end();else a.place({step:marks.length})}''',
               [kind, ref, marks, of, close, skill])


def save(g, button='[data-do=save]'):
    with g.expect_download() as d:
        g.locator(button).first.click()
    f = TMP / (str(len(list(TMP.iterdir()))) + '-' + d.value.suggested_filename)
    d.value.save_as(f)
    return f


def give(g, button, *files):
    with g.expect_file_chooser() as fc:
        g.locator(button).first.click()
    fc.value.set_files([str(f) for f in files])


def person(b, name, work, room='HVAC 101'):
    """A student who did this work and saved the file."""
    g = fresh(b)
    go(g, 'report.html')
    g.evaluate('w=>Record.who(w)', {'name': name, 'class': room})
    for w in work:
        add(g, *w)
    go(g, 'report.html')
    f = save(g)
    g.context.close()
    return f


def sheets(g):
    """Prints the page to a PDF and counts the sheets."""
    return len(re.findall(rb'/Type\s*/Page[^s]', g.pdf(prefer_css_page_size=True)))


def table(g, rows):
    """Saves one of the three spreadsheets of the class page: student, skill or try."""
    g.click('[data-do=csv]')
    g.check(f'.recAsk input[value={rows}]')
    with g.expect_download() as d:
        g.click('.recAsk button[value=yes]')
    f = TMP / d.value.suggested_filename
    d.value.save_as(f)
    raw = f.read_bytes()
    return raw, list(csv.reader(io.StringIO(raw.decode('utf-8-sig'))))


def plain(g):
    """Nothing half made on the page."""
    t = g.inner_text('main')
    assert not re.search(r'undefined|NaN|\[object|\{[a-z]+\}|\bnull\b', t), re.search(r'.{0,60}(undefined|NaN|\[object|\{[a-z]+\}|\bnull\b).{0,60}', t)[0]
    return t


def press_on(g):
    """Continue. The press goes to the button in one piece, the way the Enter key does it: the player makes the row of buttons new when the machine has stopped moving, and a key that falls in that moment is lost. (It also takes a second tap on the same spot within 0.6 seconds for a double tap and drops it. A test is that fast, a key always counts.)"""
    g.evaluate("()=>{const b=document.querySelector('.play-foot .onward');b.focus();b.click()}")


def step(g, ok=True, on=True):
    """Answer the step on the screen: right away, or wrong once and then right. Then press on."""
    g.wait_for_function('window.Rig&&Rig.current&&Rig.current.api.task&&!Rig.current.rig.flying')
    kind = g.evaluate('Rig.current.api.task.kind')
    if not ok and kind == 'ask':
        right = g.evaluate('Rig.current.L.stops[Rig.current.step].ask.c')
        g.locator('.task .answers button').nth(1 if right == 0 else 0).press('Enter')
    elif not ok and kind in ('pick', 'order'):
        g.evaluate("()=>{const c=Rig.current,s=c.L.stops[c.step],p=s.pick||s.order,want=[].concat(p.want),n=Object.keys(Rig.PARTS).find(k=>!want.includes(k));c.api.task.tried(s.order?want[1]:n)}")
    g.evaluate('Rig.current.api.right()')
    g.wait_for_function('(b=>b&&!b.disabled)(document.querySelector(".play-foot .onward"))', timeout=20000)
    if on:
        press_on(g)


def lesson(b):
    print('A 3D lesson and what it leaves in the record')
    g, play = fresh(b, 1100, 700), 'course/cycle.html?rigq=-2&rush'
    last = "Record.tries({kind:'lesson',ref:'cycle'})"
    card = lambda: g.inner_text('.play-card')
    go(g, play)
    g.wait_for_function('window.Rig&&Rig.current&&Rig.current.api')
    n = g.evaluate('Rig.current.L.stops.length')
    check(not g.evaluate('Record.tries().length') and not g.evaluate("localStorage['frostline-play-1']"), 'looking at a lesson leaves no mark')
    for i in range(6):
        step(g, i % 2 == 0)
    go(g, 'report.html')
    text = plain(g)
    check('Step 7 of 13' in text, 'halfway: My record knows the step')
    go(g, play)
    g.wait_for_function('document.querySelector(".play-card h2")')
    check('You stopped at step 7' in card(), 'and the lesson picks up there')
    press_on(g)
    for i in range(6, n):
        step(g, i % 2 == 0, i < n - 1)
    t = g.evaluate(last)
    miss = t[0]['done'] - t[0]['right']
    check(len(t) == 1 and not t[0]['open'] and t[0]['done'] == n and miss >= 3, f'the last answer finishes the lesson, before anyone presses Finish: {t[0]["right"]} of {n}')
    score = t[0]['score']
    g.evaluate("localStorage['frostline-lists-1']=JSON.stringify(['#list=lesson/cycle,lesson/recovery'])")
    press_on(g)
    g.wait_for_selector('.after .afterRow a')
    big = g.locator('.play-foot a.onward')
    check(big.inner_text() == 'Next on your list' and big.get_attribute('href').endswith('course/recovery.html'), 'with a list from a teacher, the big button goes on with the list')
    g.evaluate("localStorage.removeItem('frostline-lists-1')")
    check(f"{t[0]['right']} of {n} on the first try" in card() and 'Saved in My record' in g.inner_text('.after'), 'the last card has the score, and the way to My record')

    print('Practice after the end')
    g.locator('.play-body .answers button').first.click()
    g.wait_for_function('!Rig.current.rig.flying')
    check(len(g.evaluate('Record.tries()')) == 1 and g.evaluate('Record.last()') is None, 'opening a missed step again changes nothing')
    step(g, True)
    t = g.evaluate(last)
    check(len(t) == 2 and t[1].get('part') and not t[0]['open'] and t[0]['score'] == score and g.evaluate('Record.last()') is None, 'one right answer is practice. The lesson keeps its score and stays finished')
    at = g.evaluate('Rig.current.step')
    check(g.evaluate("Record.misses('lesson','cycle').left.length") == miss - 1 and at == g.evaluate("(i=>Rig.current.L.stops.findIndex(s=>i.endsWith('/'+s.title.toLowerCase().replace(/<[^>]+>|['\u2019]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''))))(Record.misses('lesson','cycle').left[0])"), 'and it goes on to the next missed step')
    for _ in range(miss - 1):
        step(g, False)
    text = card()
    check(f'1 of {miss} missed steps fixed' in text and f'It is still {score}%' in text and g.locator('.play-body .answers button').count() == miss - 1, 'the card says how many are fixed, what the lesson score is, and what is left')
    go(g, 'report.html')
    row = g.locator('[data-k="lesson/cycle"] summary').inner_text()
    check(f'{score}%' in row and '100%' not in row and 'tries' not in row and 'Where you stopped' not in plain(g), 'My record: ' + row.replace('\n', ' '))

    print('Going again, and a step from a link')
    go(g, play)
    g.wait_for_function('window.Rig&&Rig.current&&Rig.current.api.task')
    for _ in range(3):
        step(g)
    go(g, play)
    g.wait_for_function('document.querySelector(".play-card h2")')
    check('You stopped at step 4' in card(), 'a second go left at step 4 picks up at step 4, though the lesson was finished before')
    check(g.evaluate('Record.last().place.step') == 3, 'and opening it did not move the place')
    go(g, 'report.html')
    check(g.locator('.resume a').get_attribute('href').startswith('course/cycle.html') and 'Step 4 of 13' in plain(g), 'My record says the same')
    g.context.close()

    g = fresh(b, 1100, 700)
    go(g, 'course/cycle.html?rigq=-2&rush#' + 'break-it-on-purpose')
    g.wait_for_function('window.Rig&&Rig.current&&Rig.current.api.task')
    at = g.evaluate('Rig.current.step')
    for _ in range(n - at):
        step(g)
    check('Not finished yet' in g.inner_text('.play-card') and not g.evaluate("Record.tries({kind:'lesson'}).filter(t=>!t.open).length") and not g.evaluate("localStorage['frostline-course-1']"), f'a new student who opened step {at + 1} from a link has not finished the lesson')
    for _ in range(at):
        press_on(g) if g.locator('.play-foot .onward', has_text='Go to step').count() else None
        step(g, True, False)
        press_on(g)
    t = g.evaluate(last)
    check(len(t) == 1 and not t[0]['open'] and t[0]['score'] == 100 and t[0]['done'] == n and 'Lesson finished' in g.inner_text('.play-card'), 'with the skipped steps answered it is finished, in one try')

    print('Deeper, and a place that makes no sense')
    g.evaluate('Rig.current.api.go(4)')
    more = [i for i, s in enumerate(g.evaluate("Rig.current.L.stops.map(s=>s.title)")) if g.evaluate("t=>!!Extra.cycle.stops[t]?.more?.length", s)]
    g.evaluate(f'Rig.current.api.go({more[0]})')
    step(g, True, False)
    g.locator('.dig-more').click()
    right = g.evaluate('Extra.cycle.stops[Rig.current.L.stops[Rig.current.step].title].more[0].c')
    g.locator('.task .answers button').nth((right + 1) % 2).press('Enter')
    t = g.evaluate(last)
    check(t[0]['score'] == 100 and not t[0]['open'] and t[-1].get('part') and t[-1]['extra']['done'] == 1, 'a follow-up answered wrong, after the end: the lesson stays 100% and finished')
    g.evaluate("""()=>{Record.wipe();const a=Record.begin({kind:'lesson',ref:'cycle',title:'x',of:13});a.answer({id:'cycle/a',ok:true});a.place({step:40,of:13})}""")
    go(g, play)
    g.wait_for_function('document.querySelector(".play-card h2")')
    check('You stopped at step 13' in g.inner_text('.play-card'), 'a step number past the end is the last step')
    g.context.close()

    print('A browser that keeps nothing')
    c = b.new_context(viewport={'width': 1100, 'height': 700}, accept_downloads=True, reduced_motion='reduce')
    c.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
    g = c.new_page()
    go(g, play)
    step(g)
    g.wait_for_selector('.afterNote')
    check('is not keeping your work' in g.inner_text('.afterNote'), 'it says so after the first answer')
    with g.expect_download() as d:
        g.click('.afterNote button')
    f = json.loads(Path(d.value.path()).read_text(encoding='utf-8'))
    check('Saved as frostline-' in g.inner_text('.afterNote'), 'and where the file went')
    check(len(f['tries']) == 1 and len(f['tries'][0]['items']) == 1, 'and the file it offers has the work in it')
    c.close()


def tools(b):
    """The rest of the site: work left halfway goes on where it was, nothing is finished by one press, and time counts from the moment the work opens."""
    g = fresh(b)
    tries = lambda kind, ref=None: g.evaluate('([kind,ref])=>Record.tries({kind,...(ref?{ref}:{})}).map(t=>({ref:t.ref,open:t.open,left:!!t.left,right:t.right,done:t.done,of:t.of,score:t.score,used:t.used,place:t.place||{}}))', [kind, ref])
    onward = lambda: g.evaluate('Tally.on(Record.last())')

    def call(where):
        go(g, where + ('&' if '?' in where else '?') + 'rigq=-2')
        g.wait_for_function('window.Rig?.current&&!Rig.current.busy', timeout=30_000)
    # Find the fault: one check, one wrong name, then the bell rings.
    call('faults.html?call=4')
    best, key = g.evaluate('[Rig.faults.best(Rig.current.call),Rig.current.call.key]')
    g.click(f'.kit button[data-k={best[0]}]')
    g.wait_for_function('!Rig.current.busy')
    g.click('.play-foot .onward')
    g.click(f'.names8 button:not([data-k={key}])')
    clock = g.evaluate('Rig.current.clock')
    go(g, 'report.html')
    check(onward() == 'faults.html?call=4' and g.evaluate('Tally.keeps(Record.last())'), 'a service call left halfway has its own address')
    call('faults.html')
    check('left this call halfway' in g.inner_text('.went') and g.evaluate('Rig.current.clock') == clock and g.locator('.proof dt').count() > 0, 'the same call comes back with what they found and the minutes they used')
    for k in best[1:]:
        g.click(f'.kit button[data-k={k}]')
        g.wait_for_function('!Rig.current.busy')
    check(len(best) < 2 or g.locator('.went').count() == 0, 'and the note goes away once they go on')
    g.click('.play-foot .onward')
    check(g.locator('.names8 button:disabled').count() == 1, 'the name that was wrong is still crossed out')
    g.click(f'.names8 button[data-k={key}]')
    g.reload()
    g.wait_for_function('window.Rig?.current&&!Rig.current.busy', timeout=30_000)
    check(g.evaluate('Rig.current.phase') == 'fix', 'found but not fixed: it opens at the repair')
    g.click('.answers button[data-ok]')
    g.wait_for_function('Rig.current.phase==="done"&&!Rig.current.busy', timeout=30_000)
    g.wait_for_selector('.play-body .after a')
    t = tries('fault')
    check(len(t) == 1 and not t[0]['open'] and t[0]['ref'] == key and [t[0]['right'], t[0]['done']] == [2, 3], f'one try, finished, with the wrong name in it: {t}')
    # The bench job, start to finish.
    go(g, 'bench.html?rigq=-2#job')
    ready = lambda: g.wait_for_function('window.Rig?.current?.J', timeout=30_000)
    ready()
    helpme = g.locator('.onward', has_text='Do this step for me')
    g.click('.play-foot .hint')
    for i in range(6):
        helpme.click()
        g.wait_for_timeout(120)
    did, minutes = g.evaluate('[Rig.current.J.S.did,Rig.current.J.S.t]')
    left = tries('bench', 'bench-job')[0]
    go(g, 'report.html')
    check(onward() == 'bench.html#job' and g.evaluate('Tally.keeps(Record.last())') and left['place']['step'] == left['done'] > 3, 'the bench job keeps its place')
    go(g, 'bench.html?rigq=-2#job')
    ready()
    check(f"{left['done']} of {left['of']} steps done" in g.inner_text('.went') and abs(g.evaluate('Rig.current.J.S.t') - minutes) < .2 and g.evaluate('Rig.current.J.S.did') == did, 'and opens with the same steps done and the same clock: ' + g.inner_text('.went p'))
    was = g.evaluate('Rig.current.J.S.t')
    g.wait_for_timeout(700)
    check(g.evaluate('Rig.current.J.S.t') == was, 'the clock waits until they are ready')
    g.click('text=Run the clock and go on')
    g.click('.play-foot .hint')
    for i in range(40):
        if g.locator('.record').count():
            break
        if helpme.count():
            helpme.click()
        elif g.locator('.onward', has_text='Back to work').count():
            g.locator('.onward', has_text='Back to work').click()
        g.wait_for_timeout(120)
    t = tries('bench', 'bench-job')
    check(g.locator('.record').count() == 1 and len(t) == 1 and not t[0]['open'] and t[0]['done'] == t[0]['of'], 'one try, finished, every step in it')
    # Exam prep in the simulator.
    go(g, 'simulator.html#exam')
    g.click('[data-quiz=mixed]')
    for i in range(3):
        g.click('.choice >> nth=0')
        g.click('#answers [data-do=next]')
    go(g, 'simulator.html#exam')
    check('4 / 8' in g.inner_text('[data-do=continueQuiz]'), 'exam prep in the simulator goes on at question 4')
    g.click('[data-do=continueQuiz]')
    for i in range(5):
        g.click('.choice >> nth=0')
        g.click('#answers [data-do=next]')
    t = tries('sim', 'questions')
    said = g.locator('#overlay').text_content()
    check('Practice complete' in said and len(t) == 1 and not t[0]['open'] and t[0]['done'] == 8 and f"{t[0]['right']} of 8 correct" in said, 'one set, all eight, and the page and the record agree')
    # A call in the simulator, and one in a building: the time counts from the start.
    go(g, 'simulator.html#calls')
    number = g.evaluate('state.career.current.id')
    g.wait_for_timeout(1200)
    g.click('[data-site2=plate]')
    g.click('[data-svc=logplate]')
    check(tries('sim', 'calls')[0]['open'] and tries('sim', 'calls')[0]['used'] >= 1, 'a call in the simulator is in the record once they begin')
    go(g, 'report.html')
    check(onward() == 'simulator.html#calls' and g.evaluate('Tally.keeps(Record.last())'), 'and this browser can go on with it')
    go(g, 'simulator.html#calls')
    check(g.evaluate('state.career.current.id') == number and len(tries('sim', 'calls')) == 1, 'it is the same call')
    go(g, 'system.html?rigq=-2#house?call=filter')
    g.wait_for_selector('#p-calls [data-pick]')
    right = g.evaluate('SystemContent.CALLS.house.list.find(c=>c.id==="filter").right')
    g.wait_for_timeout(1200)
    g.click(f'#p-calls [data-pick="{(right + 1) % 4}"]')
    g.reload()
    g.wait_for_selector('#p-calls [data-pick]')
    g.click(f'#p-calls [data-pick="{right}"]')
    g.wait_for_selector('#p-calls .after a')
    t = tries('fault', 'system-house-filter')
    check(len(t) == 1 and not t[0]['open'] and t[0]['right'] == 0 and t[0]['used'] >= 1, f'a building call left with a wrong answer is one try, and its time counts: {t}')
    # Lab design: a flag on everything is not a perfect inspection.
    go(g, 'design.html#inspect')
    g.click('[data-mode=plan]')
    ids = g.evaluate('studio.state.S.items.map(i=>i.id)')
    g.evaluate('ids=>{for(const id of ids)studio.state.flags.add(id)}', ids)
    g.click('#check')
    g.wait_for_selector('#pane .after a')
    t = tries('lab', 'inspect')
    check(len(t) == 1 and not t[0]['open'] and t[0]['right'] == 5 and t[0]['done'] == t[0]['of'] > 20 and t[0]['score'] < 25, f"flagging all {len(ids)} pieces finds five and scores {t[0]['score']}%")
    g.context.close()
    # The hospital walk, in words, for a computer with no 3D.
    g = fresh(b)
    g.add_init_script("const G=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return/webgl/.test(t)?null:G.call(this,t,...a)}")
    here = len(bad)

    def walk():
        go(g, 'system.html#hospital?inside=1')
        g.wait_for_selector('.inside.flat .hq', state='attached', timeout=20_000)

    def answer(stop, ok):
        """Press the right answer, or a wrong one."""
        g.evaluate('''([stop,ok])=>{const d=document.querySelector(`.hq[data-of="${stop}"]`),W=InsideWorlds.hospital,c=(typeof W.asks==='function'?W.asks(Inside.now.d||{},{}):W.asks)[stop].c,b=[...d.querySelectorAll('[data-a]')].find(b=>(+b.dataset.a===c)===ok&&b.getAttribute('aria-disabled')!=='true');b.click()}''', [stop, ok])
    walk()
    stops = g.evaluate("[...document.querySelectorAll('.hq')].map(d=>d.dataset.of)")
    answer(stops[0], False)
    for s in stops[1:4]:
        answer(s, True)
    walk()
    check(g.evaluate("[...document.querySelectorAll('.hq-a.done')].length") == 3, 'a hospital walk left halfway comes back with its three right answers')
    for s in stops[4:]:
        answer(s, True)
    t = tries('walk')
    check(len(t) == 1 and t[0]['open'] and t[0]['done'] == t[0]['of'] == len(stops), 'every stop tried, one still wrong: the walk is not finished yet')
    answer(stops[0], True)
    t = tries('walk')
    check(len(t) == 1 and not t[0]['open'] and t[0]['right'] == len(stops) - 1, 'the last right answer finishes it, and it stays one walk')
    del bad[here:]   # a browser with no 3D says so in the console
    g.context.close()


def student(b):
    print('One student')
    g = fresh(b)
    go(g, 'report.html')
    check('Nothing here yet' in plain(g) and g.locator('.resume a').get_attribute('href') == 'course/heat.html' and not g.locator('[data-do=over]').count(), 'an empty record says where to start, and has nothing to erase')

    # The questions under a written lesson.
    go(g, 'course/heat.html?rigq=-2&rush')
    sets = g.locator('.quiz fieldset')
    n = sets.count()
    for i in range(n):
        box, right = sets.nth(i), int(sets.nth(i).get_attribute('data-c'))
        if i == 0:
            box.locator('button').nth((right + 1) % 3).click()
        box.locator('button').nth(right).click()
    t = g.evaluate("Record.tries({kind:'check',ref:'heat'})")
    check(len(t) == 1 and t[0]['end'] and t[0]['done'] == n and t[0]['right'] == n - 1 and [i['tries'] for i in t[0]['items']] == [2] + [1] * (n - 1), 'the questions under a lesson: one finished try, and the first answer is the one that counts')

    add(g, 'lesson', 'cycle', '11011', 13, False)
    add(g, 'exam', 'core', '1101100000')
    add(g, 'exam', 'core', '1111111110')
    add(g, 'mock', 'core+type2', '1' * 20 + '0' * 5)
    go(g, 'report.html')
    text = plain(g)
    check('Where you stopped' in text and 'Step 6 of 13' in text and g.locator('.resume a').get_attribute('href') == 'course/cycle.html', 'it opens on where you stopped, with a button to go on')
    row = g.locator('[data-k="exam/core"]')
    check('90%' in row.locator('summary').inner_text() and 'from 40%' in row.locator('summary').inner_text() and '2 tries' in row.locator('summary').inner_text(), 'first try and best try, side by side')
    row.locator('summary').click()
    check(not row.locator('a', has_text='you missed').count(), 'a question you got right later is not one you missed')
    row = g.locator('[data-k="mock/core+type2"]')
    row.locator('summary').click()
    ask = row.locator('a', has_text='you missed').get_attribute('href')
    check(ask == 'exam.html#only=core-21,core-22,core-23,core-24,core-25', 'only the ones I missed: ' + ask)
    g.evaluate("a=>{location.href=a.replace('#','?flat=1#')}", ask)
    g.wait_for_selector('h2.ask')
    check('of 5' in g.inner_text('.where'), 'the link opens just those five')

    print('Name, print, start over')
    go(g, 'report.html')
    g.click('[data-do=who]')
    g.fill('.recAsk [name=name]', 'Ana Reyes')
    g.fill('.recAsk [name=class]', 'HVAC 101')
    g.click('.recAsk button[value=yes]')
    g.wait_for_selector('.who b')
    check('Ana Reyes' in g.inner_text('.who') and 'HVAC 101' in g.inner_text('.who'), 'a name and a class, if you want them')
    g.evaluate('window.printed=0;window.print=()=>printed++;0')   # Without the 0, Playwright would call the function it gets back.
    g.click('[data-do=print]')
    p = g.inner_text('#paper') if g.locator('#paper').is_visible() else g.evaluate("document.querySelector('#paper').textContent")
    check(g.evaluate('printed') == 1 and all(x in p for x in ('Ana Reyes', 'Score report', 'What to study next', 'It is not a certificate', '20 of 25, pass')), 'the printed report has the name, the scores and the line that says it is practice')
    check(len(re.findall(rb'/Type\s*/Page[^s]', g.pdf(prefer_css_page_size=True))) in (1, 2), 'it is one or two pages')
    g.evaluate("dispatchEvent(new Event('afterprint'))")
    check(not g.evaluate("document.body.classList.contains('printing')||document.querySelector('#paper').innerHTML"), 'the page comes back after printing')
    g.evaluate("dispatchEvent(new Event('beforeprint'))")
    check('Score report' in g.evaluate("document.querySelector('#paper').textContent"), "the browser's own Print gives the report too")
    g.evaluate("dispatchEvent(new Event('afterprint'))")

    check(not g.locator('.recRise').count(), 'work of one day draws no line of progress')

    n = g.evaluate('Record.tries().length')
    g.locator('[data-k="exam/core"] summary').click()
    g.click('[data-over="exam/core"]')
    g.keyboard.press('Escape')
    g.wait_for_selector('.recAsk', state='detached')
    check(g.evaluate('Record.tries().length') == n, 'changing your mind keeps it')
    g.click('[data-over="exam/core"]')
    check(g.evaluate('document.activeElement.value') == '', 'the safe button has the focus')
    g.click('.recAsk button[value=yes]')
    g.wait_for_selector('[data-k="exam/core"]', state='detached')
    check(g.evaluate('Record.tries().length') == n - 2 and not g.locator('[data-k="exam/core"]').count(), 'start one over erases that one only')
    g.click('[data-do=over]')
    with g.expect_download() as d:
        g.click('.recAsk button[value=also]')
    g.wait_for_selector('.recAsk')
    check(d.value.suggested_filename.startswith('frostline-ana-reyes-') and g.locator('.recAsk').is_visible(), 'a copy can be saved from the question itself')
    g.click('.recAsk button[value=yes]')
    g.wait_for_selector('.recNone')
    check(not g.evaluate('Record.tries().length') and 'Ana' not in g.inner_text('main'), 'start everything over: the next person gets a clean page')
    g.context.close()

    print('Progress over time')
    g = fresh(b)
    go(g, 'report.html')
    f = TMP / 'ada.txt'
    f.write_text(g.evaluate(WEEK), encoding='utf-8')
    give(g, '[data-do=open]', f)
    g.wait_for_selector('.recRise .grow')
    cols = g.evaluate("[...document.querySelectorAll('.recRise .grow li[data-say]')].map(l=>l.dataset.say.replace(/^.*?: /,''))")
    check(cols == ['1 needs work', '1 getting there', '1 strong', '1 strong, 1 getting there'], 'one column for each day of work: weak, better, strong')
    check(re.search(r'Strong skills: 0 on \w+ \d+, 1 on \w+ \d+', g.inner_text('.recRise')) is not None, 'and a sentence that says the same')
    was = g.inner_text('.recRise [data-each]')
    g.locator('.recRise .grow li[data-say]').nth(2).hover()
    now = g.inner_text('.recRise [data-each]')
    g.locator('h1').hover()
    check('1 strong' in now and now != was and g.inner_text('.recRise [data-each]') == was, 'pointing at a day reads its numbers, and they go away again')
    g.locator('.recRise summary').click()
    rows = g.evaluate("[...document.querySelectorAll('.recRise tbody tr')].map(r=>[...r.children].slice(1).map(c=>c.textContent.trim()))")
    check(len(rows) == 4 and rows[0][:3] == ['1', '1', '0'] and rows[3][:3] == ['0', '0', '1'], 'the same numbers as a table, the newest day on top')
    g.evaluate('window.print=()=>{};0')
    g.click('[data-do=print]')
    check(g.locator('#paper .up .grow li[data-say]').count() == 4 and sheets(g) == 1, 'the progress is on the printed report too, on one page')
    g.context.close()


# A record of six days: one lesson that starts all wrong and ends all right, then a new one.
WEEK = '''()=>{const noon=new Date;noon.setHours(12,0,0,0);let k=0;const t=(ago,ref,marks)=>{const d=new Date(noon);d.setDate(d.getDate()-ago);return{id:'w'+(++k),kind:'lesson',ref,title:ref,of:marks.length,start:+d-6e5,end:+d,used:600,n:k,items:[...marks].map((m,i)=>({id:ref+'/part-'+i,skill:'',ok:m==='1',tries:1}))}};
const body={frostline:'record',about:'',v:1,saved:Date.now(),who:{name:'Ada',class:''},tries:[t(6,'cycle','000'),t(4,'cycle','111'),t(2,'cycle','111'),t(0,'heat','110')]};return JSON.stringify({...body,sum:Record.sum(JSON.stringify(body))})}'''
HERE = "(e=>e&&(e.dataset.do||e.dataset.over||e.textContent.trim().slice(0,60)))(document.activeElement)"
QUESTION = '''ok=>{const q=ExamBank.questions.find(q=>q.q===document.querySelector('h2.ask').textContent.trim()),b=[...document.querySelectorAll('.answers [data-pick],.answers input')].find(b=>(+(b.dataset.pick??b.value)===q.c)===ok);b.click();return q.id}'''


def ask_box(g, value):
    """Press a button in the question box, and wait until the box is gone."""
    g.click(f'.recAsk button[value="{value}"]')
    g.wait_for_selector('.recAsk', state='detached')


def shared(b):
    print('One computer, two students')
    today = datetime.date.today()
    soon, late = (today + datetime.timedelta(days=3)).isoformat(), (today + datetime.timedelta(days=20)).isoformat()
    first, second = f'report.html#list=lesson/heat,lesson/cycle&due={late}&class=HVAC%20101', f'report.html#list=exam/core,mock/core%2Btype1,lesson/heat&due={soon}&class=Law'
    g = fresh(b)
    go(g, first)
    text = plain(g)
    check('0 of 2 done' in text and not g.locator('[data-do=save]').count() and 'Once you have done something on this list' in text, 'with nothing done there is no file to hand in, and it says why')
    add(g, 'lesson', 'heat', '1101')
    g.evaluate("Record.who({name:'Ana Reyes',class:'HVAC 101'})")
    go(g, second)
    text = plain(g)
    names = g.locator('.recList h2').all_inner_texts()
    check(names == ['Law', 'HVAC 101'] and 'Next on your list' in text and 'Practice exam: Core' in g.inner_text('.resume h2'), 'two lists: the one that is due first comes first, and so does the next thing to do')
    check("The work in this browser is Ana Reyes’s." in text and 'That is not me' in text, 'a teacher’s link says whose work is here')

    g.click('[data-do=who]')
    g.fill('.recAsk [name=name]', 'Ana Reyes Ruiz')
    ask_box(g, 'yes')
    g.click('[data-do=who]')
    g.fill('.recAsk [name=name]', 'Anna Reyes Ruiz')
    ask_box(g, 'yes')
    check('Anna Reyes Ruiz' in g.inner_text('.who') and g.evaluate('Record.tries().length') == 1, 'a longer name or one letter more is the same student')
    g.click('[data-do=who]')
    g.fill('.recAsk [name=name]', 'Ben Okoye')
    g.click('.recAsk button[value=yes]')
    g.wait_for_function("document.querySelector('.recAsk h2')?.textContent==='Is this a new person?'")
    check('Anna Reyes Ruiz' in g.inner_text('.recAsk') and '1 try' in g.inner_text('.recAsk').replace('one try', '1 try'), 'another name asks first')
    ask_box(g, '')
    check('Anna Reyes Ruiz' in g.inner_text('.who') and g.evaluate('Record.tries().length') == 1, 'and Cancel changes nothing')
    g.click('[data-do=fresh]')
    with g.expect_download() as d:
        g.click('.recAsk button[value=yes]')
    g.wait_for_selector('.recAsk', state='detached')
    left = g.evaluate('[Record.tries().length,Record.who().name,Record.who().class]')
    check(d.value.suggested_filename.startswith('frostline-anna-reyes-ruiz-') and left == [0, '', 'HVAC 101'], 'the next student starts clean, and the last one’s work is in a file first')
    g.wait_for_timeout(200)
    check(g.locator('.recList h2').all_inner_texts() == ['Law'] and g.evaluate("document.activeElement.tagName") == 'H1', 'the list from the link stays, and the keys are at the top of the page')
    f = TMP / 'anna.txt'
    d.value.save_as(f)
    check(g.evaluate('t=>Record.read(t).tries.length', f.read_text(encoding='utf-8')) == 1, 'nothing of that work is lost')

    print('Where the keys go after something is erased')
    for r in ('heat', 'cycle', 'tubing'):
        add(g, 'lesson', r, '110')
    go(g, second)
    g.locator('[data-k="lesson/heat"]>summary').click()
    g.click('[data-over="lesson/heat"]')
    ask_box(g, 'yes')
    check(g.evaluate("document.activeElement.parentNode.dataset.k") in ('lesson/cycle', 'lesson/tubing') and 'Erased: ' in g.evaluate("new Promise(r=>setTimeout(()=>r(document.querySelector('[data-part=say]').textContent),120))"), 'start one over: on the next row, and it says so')
    g.click('[data-do=unlist]')
    check(g.evaluate('document.activeElement.tagName') in ('H1', 'H2') and not g.locator('.recList').count(), 'take a list off: on a heading')
    g.click('[data-do=over]')
    text = g.inner_text('.recAsk')
    check(all(x in text for x in ('your name', 'your teacher’s lists', 'the simulator', 'drawings in the lab design tool')), 'start everything over says what goes and what stays')
    ask_box(g, 'yes')
    check(g.evaluate('document.activeElement.tagName') == 'H1' and g.evaluate("Object.keys(localStorage).filter(k=>/try-|lists/.test(k)&&localStorage[k]!=='[]')") == [], 'and lands at the top of a clean page')

    print('Calls by number, a mock exam that was not passed, old scores')
    g.evaluate("""()=>{for(const n of [12,31]){const a=Record.begin({kind:'fault',ref:'call',title:'Service call '+n});a.place({call:n,checks:2,did:'look.0',out:'',tried:'',at:'',minutes:9});if(n===12)a.answer({id:'fault/call/name',ok:false});a.pause()}}""")
    go(g, 'report.html')
    check(g.locator('.recRow').count() == 2 and '2 checks made' in plain(g), 'two calls that were not finished are two rows')
    g.locator('[data-k="fault/call-12"]>summary').click()
    g.click('[data-over="fault/call-12"]')
    ask_box(g, 'yes')
    check([t['place']['call'] for t in g.evaluate('Record.tries()')] == [31], 'and start one over leaves the other alone')
    g.evaluate("""()=>{const a=Record.begin({kind:'mock',ref:'core+type1',title:'Mock exam',of:50});for(const [s,r] of [['core',24],['type1',15]])for(let i=1;i<=25;i++)a.answer({id:`exam/${s}-${String(i).padStart(2,'0')}`,ok:i<=r});a.end()}""")
    go(g, second)
    row = g.locator('.recList li', has_text='Mock exam: Core and Type I')
    check('Type I 15 of 25, not passed' in row.inner_text() and row.locator('.mk.weak').count() == 1 and 'a section not passed' in g.inner_text('.recList .key'), 'a failed section is not a clean check mark')
    f = g.evaluate("""()=>{const mk=(id,kind,items,sum)=>({id,kind,ref:'before',title:'',of:0,start:0,end:1,used:0,n:1,items,right:items.filter(i=>i.ok).length,done:items.length,old:true,score:null,...(sum?{sum}:{})});
      const all=[mk('a','exam',[{id:'exam/core-01',ok:true},{id:'exam/core-02',ok:false}]),mk('b','mock',[],{right:20,done:25})];const f=Report.facts(all),only=Report.facts([all[1]]);return[f.right,f.all,only.right,only.all]}""")
    check(f == [1, 2, 20, 25], 'old mock exams are not counted twice next to the old practice list')
    two = g.context.new_page()
    two.goto(BASE + 'report.html')
    g.locator('.recRow summary').first.focus()
    was = g.evaluate('document.activeElement.parentNode.dataset.k')
    add(two, 'lesson', 'loads', '11')
    g.wait_for_selector('[data-k="lesson/loads"]')
    check(g.evaluate('document.activeElement.parentNode.dataset.k') == was, 'work from another tab shows up here, and the focus stays where it was')
    g.context.close()


def kept(b):
    print('The practice exam goes on where it stopped')
    g = fresh(b)
    ex = 'exam.html?flat=1'
    go(g, ex + '#section=type3')
    g.wait_for_selector('h2.ask')
    for ok in (True, False, True):
        g.evaluate(QUESTION, ok)
        g.click('[data-do=next]')
    go(g, 'report.html')
    check('Practice exam, Type III: low pressure' in g.inner_text('.resume h2') and '3 of 45 questions answered' in g.inner_text('.resume') and g.locator('.resume a').get_attribute('href') == 'exam.html#section=type3', 'My record knows the section and how far')
    go(g, ex + '#section=type3')
    g.wait_for_selector('.went')
    g.evaluate(QUESTION, True)
    t = g.evaluate("Record.tries({kind:'exam'})")
    check('3 of 45 done' in plain(g) or len(t) == 1 and t[0]['done'] == 4 and t[0]['right'] == 3, 'the section goes on, as the same try')
    small = g.evaluate("(()=>{const n={};for(const q of ExamBank.questions){const k=q.section+'.'+q.topic;(n[k]??=[]).push(q.id)}return Object.entries(n).sort((a,b)=>a[1].length-b[1].length)[0]})()")
    for turn in (1, 2):
        go(g, ex + '#topic=' + small[0])
        g.wait_for_selector('h2.ask')
        for i in range(len(small[1])):
            g.evaluate(QUESTION, turn == 2 or i > 0)
            g.click('[data-do=next]')
        g.wait_for_selector('.score')
    t = g.evaluate("r=>Record.tries({kind:'exam',ref:r})", small[0])
    check([x['open'] for x in t] == [False, False] and t[1]['score'] == 100 > t[0]['score'], f'a set that is finished can be taken again: {t[0]["score"]}%, then {t[1]["score"]}%')

    print('A mock exam moves to another computer in the middle')
    go(g, ex + '#mock=type1')
    g.click('[data-do=begin]')
    g.wait_for_selector('.answers input')
    for i in range(6):
        g.evaluate(QUESTION, i != 1)
        g.click('[data-do=on]')
    g.click('[data-do=flag]')
    paper = g.evaluate("Record.tries({kind:'mock'})[0].place.run")
    go(g, 'report.html')
    check('6 of 50 answered' in g.inner_text('.resume') and '#exam=' in g.locator('.resume a').get_attribute('href'), 'My record: 6 of 50 answered')
    g.evaluate("Record.who({name:'Ana Reyes',class:''})")
    f = save(g)
    h = fresh(b)
    go(h, 'report.html')
    give(h, '[data-do=open]', f)
    h.wait_for_selector('.recTop')
    h.evaluate("a=>{location.href=a.replace('#','?flat=1#')}", h.locator('.resume a').get_attribute('href'))
    h.wait_for_selector('.answers input')
    check(h.evaluate("Record.tries({kind:'mock'})[0].place.run") == paper and '6 of 50 answered' in h.inner_text('.map') and h.locator('.map .flagged').count() == 1, 'the same paper there: questions, order, answers and the mark to come back')
    for i in range(6, 50):
        h.locator(f'[data-at="{i}"]').click()
        h.evaluate(QUESTION, i % 5 > 0)
    h.click('[data-do=on]')
    h.click('#done [data-done=yes]')
    h.wait_for_selector('.cards')
    t = h.evaluate("Record.tries({kind:'mock'})")
    check(len(t) == 1 and not t[0]['open'] and t[0]['done'] == 50 and t[0]['right'] == 41, f'finished there as the same try: {t[0]["right"]} of 50')
    link = h.locator('a', has_text='Print this test').get_attribute('href')
    check(link == 'report.html#test=' + t[0]['id'], 'the result has a way to print it: ' + link)

    print('A test read back')
    go(h, link)
    h.wait_for_selector('.tk')
    order = h.evaluate("[...document.querySelectorAll('.tk .q>span')].map(e=>e.textContent.replace(/\\u2011/g,'-'))")
    want = h.evaluate("r=>r.split(',').map(x=>ExamBank.questions.find(q=>q.id===x.split(':')[0]).q)", t[0]['place']['run'])
    check(order == want and h.locator('.tk .right').count() == 50 and h.locator('.tk .wrong').count() == 9, '50 questions in the order they came, 9 with the wrong answer marked')
    check('Mock exam: Core and Type I' in h.inner_text('h1') and h.locator('.recHead tbody tr').count() == 2, 'the score of each section is at the top')
    h.check('[data-in=only]')
    check(h.locator('.tk .q').count() == 9 and h.locator('a', has_text='Try the 9 you missed').count() == 1, 'only the ones they missed')
    h.uncheck('[data-in=only]')
    h.evaluate('window.print=()=>{};0')
    h.click('[data-do=print]')
    p = h.evaluate("document.querySelector('#paper').textContent")
    check(all(x in p for x in ('Mock exam, with the answers', 'Ana Reyes', 'It is not a certificate', 'To pass')) and 'Score report' not in p, 'it prints as a test, not as the score report')
    h.evaluate("dispatchEvent(new Event('afterprint'))")
    h.evaluate("location.hash='#test=nope'")
    h.wait_for_function("document.querySelector('h1').textContent.includes('not here')")
    check(True, 'a test that is not in this browser says so')
    go(h, 'report.html')
    f = save(h)
    go(g, 'report.html')
    give(g, '[data-do=open]', f)
    g.wait_for_function("document.querySelector('[data-part=say]').textContent.includes('Opened')")
    go(g, ex + '#exam')
    g.wait_for_selector('.secs')
    check(not g.evaluate("Record.open('mock','core+type1')"), 'back on the first computer the finished exam is finished too')

    print('Clear it, on the exam page')
    add(g, 'lesson', 'heat', '11')
    go(g, ex)
    g.click('[data-do=wipe]')
    text = g.inner_text('#wipe')
    check('1 mock exam' in text and '3 practice tries' in text and 'My record' in text, 'it says how much goes: ' + text.split('\n')[1][:90])
    with g.expect_download() as d:
        g.click('[data-wipe=copy]')
    check(d.value.suggested_filename.startswith('frostline-ana-reyes-'), 'a copy first')
    g.click('[data-wipe=yes]')
    left = g.evaluate('Record.tries().map(t=>t.kind)')
    check(left == ['lesson'], 'then the exams are gone, and nothing else')

    print('A test whose questions have left the site')
    go(h, 'report.html')
    old = h.evaluate("(()=>{const t=Record.begin({kind:'exam',ref:'core.ozone',title:'Ozone',of:2});t.answer({id:'exam/gone-1',ok:false,pick:1});t.answer({id:'exam/gone-2',ok:true,pick:0});t.end();return t.data.id})()")
    go(h, 'report.html#test=' + old)
    h.wait_for_selector('.tks')
    text = h.inner_text('main')
    check('2 questions of this test are not on the site any more' in text and 'Every answer was right' not in text and 'Try the' not in text, 'it says so, and does not say that every answer was right')
    h.context.close()
    g.context.close()


def written(b):
    print('Written questions, skills by name, and the way back to the list')
    g = fresh(b)
    due = (datetime.date.today() + datetime.timedelta(days=5)).isoformat()
    go(g, f'report.html#list=lesson/heat,lesson/loads&due={due}&class=HVAC%20101')
    page = 'course/heat.html?rigq=-2&rush'
    go(g, page)
    sets = g.locator('.quiz fieldset')
    n = sets.count()

    def one(i, ok=True):
        box, right = sets.nth(i), int(sets.nth(i).get_attribute('data-c'))
        if not ok:
            box.locator('button').nth((right + 1) % 3).click()
        box.locator('button').nth(right).click()
    one(0, False)
    one(1)
    go(g, 'report.html')
    check(f'2 of {n} questions answered' in g.inner_text('.resume') and g.locator('.resume a').get_attribute('href') == 'course/heat.html#check', f'2 of {n}, and the way back to them')
    go(g, page + '#check')
    g.wait_for_selector('.quiz fieldset')
    t = g.evaluate("Record.tries({kind:'check'})[0]")
    for i in range(2, n):
        one(i)
    u = g.evaluate("Record.tries({kind:'check'})")
    check(len(u) == 1 and u[0]['id'] == t['id'] and u[0]['end'] and u[0]['done'] == n and u[0]['right'] == n - 1, f'they go on as the same try: {n - 1} of {n}')
    g.wait_for_selector('.after .afterRow a')
    text = g.inner_text('.after')
    check('1 of 2 done on your list.' in text and 'Due ' in text and 'Next: ' in text and g.locator('.after a', has_text='Back to my list').get_attribute('href').endswith('report.html#lists'), 'under them: the list, what is next and the way back')
    g.locator('.after a', has_text='Back to my list').click()
    g.wait_for_selector('.recList')
    check(g.evaluate("document.activeElement.closest('.recList')!==null") and 'Only the written questions, best' in plain(g) and g.locator('.recList .mk.weak').count() >= 1, 'which opens at the list, and says that the lesson itself is still to do')

    g.evaluate("""()=>{const a=Record.begin({kind:'lesson',ref:'cycle',title:'cycle',of:4});a.answer({id:'cycle/find-the-pump',ok:true,skill:'cyc-02'});a.answer({id:'cycle/a-hotter-day',ok:false,skill:'cyc-03'});a.answer({id:'cycle/the-way-back',ok:false,skill:'cyc-05'});a.answer({id:'cycle/find-the-pump/more-1',ok:false});a.end()}""")
    go(g, 'report.html')
    weak = g.evaluate("[...document.querySelectorAll('.recKnow>.skills li.weak')].map(l=>[l.querySelector('.nm').lastChild.textContent,l.querySelector('a').getAttribute('href')])")
    names = g.evaluate("['cyc-03','cyc-05'].map(k=>Skills[k].can)")
    check([names[0], 'course/cycle.html#a-hotter-day'] in weak and [names[1], 'course/cycle.html#the-way-back'] in weak, 'weak skills by name, each with the step that teaches it: ' + names[0])
    check('Going deeper: 0 of 1' in plain(g), 'follow-up questions are counted apart')
    g.locator('[data-k="lesson/cycle"]>summary').click()
    fix = g.locator('[data-k="lesson/cycle"] .missed a').evaluate_all('l=>l.map(a=>a.getAttribute("href"))')
    check(fix == ['course/cycle.html#a-hotter-day', 'course/cycle.html#the-way-back'], 'and the row links to the steps to fix')
    g.context.close()


def trouble(b):
    print('A browser that keeps nothing, and one that is full')
    no = "Storage.prototype.setItem=function(){throw new DOMException('no','SecurityError')};"
    g = fresh(b)
    g.add_init_script(no)
    go(g, 'report.html')
    text = plain(g)
    check('does not let the site keep anything' in text and 'full' not in g.inner_text('.recWarn'), 'nothing is kept: My record says so, and does not call it full')
    go(g, 'course/heat.html?rigq=-2&rush')
    sets = g.locator('.quiz fieldset')
    for i in range(sets.count()):
        sets.nth(i).locator('button').nth(int(sets.nth(i).get_attribute('data-c'))).click()
    g.wait_for_selector('.after .afterNo')
    with g.expect_download() as d:
        g.click('.after .afterNo button')
    f = TMP / 'rescued.txt'
    d.value.save_as(f)
    check(g.evaluate('t=>Record.read(t).tries.length', f.read_text(encoding='utf-8')) == 1, 'the finished page hands over a file with the work in it')
    g.context.close()

    g = fresh(b)
    go(g, 'report.html')
    for r in ('heat', 'cycle'):
        add(g, 'lesson', r, '1101')
    g.add_init_script("""(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){let n=v.length+k.length;for(let i=0;i<this.length;i++){const j=this.key(i);if(j!==k)n+=j.length+this.getItem(j).length}if(n>2200)throw new DOMException('full','QuotaExceededError');return set.call(this,k,v)}})()""")
    go(g, 'report.html')
    g.evaluate("()=>{const a=Record.begin({kind:'lesson',ref:'superheat',title:'superheat',of:40});for(let i=0;i<40;i++)a.answer({id:'superheat/a-long-name-for-a-step-'+i,ok:i%2>0,skill:'cyc-02'});a.end()}")
    g.wait_for_selector('.recWarn')
    text = g.inner_text('.recWarn')
    check('This browser is full' in text and 'file' in text, 'a full browser says so: ' + text.strip()[:88])
    g.context.close()


def move(b):
    print('To another computer and back')
    a = person(b, 'Ana Reyes', [('lesson', 'heat', '11101'), ('lesson', 'cycle', '1111'), ('exam', 'core', '110')])
    check(re.fullmatch(r'\d+-frostline-ana-reyes-\d{4}-\d\d-\d\d\.txt', a.name), a.name)
    g = fresh(b)
    go(g, 'report.html')
    give(g, '[data-do=open]', a)
    g.wait_for_selector('[data-k="lesson/heat"]')
    check(g.evaluate('Record.tries().length') == 3 and 'Ana Reyes' in g.inner_text('.who'), 'an empty browser takes the file without asking anything')
    give(g, '[data-do=open]', a)
    g.wait_for_function("document.querySelector('[data-part=say]').textContent.includes('already')")
    check(g.evaluate('Record.tries().length') == 3, 'the same file twice changes nothing')
    go(g, 'course.html')
    check(g.locator('.tile a.done').count() == 2, 'the course page knows about the lessons in the file')

    other = person(b, 'Ben Okoye', [('lesson', 'tubing', '10')])
    go(g, 'report.html')
    give(g, '[data-do=open]', other)
    g.wait_for_selector('.recAsk')
    check('Ben Okoye' in g.inner_text('.recAsk') and 'Ana Reyes' in g.inner_text('.recAsk'), "somebody else's file: it asks first")
    g.keyboard.press('Escape')
    check(g.evaluate('Record.tries().length') == 3, 'and leaving it alone leaves it alone')
    give(g, '[data-do=open]', other)
    g.click('.recAsk button[value=also]')
    g.wait_for_selector('[data-k="lesson/tubing"]')
    check(g.evaluate('Record.tries().length') == 1 and 'Ben Okoye' in g.inner_text('.who'), 'use only the file')

    raw = a.read_text(encoding='utf-8')
    for name, text, say in (('cut.txt', raw[:len(raw) // 2], 'broken'), ('empty.txt', '', 'empty'), ('homework.txt', 'My essay about compressors', 'broken'), ('other.json', '{"a":1}', 'not a Frostline record')):
        f = TMP / name
        f.write_text(text, encoding='utf-8')
        give(g, '[data-do=open]', f)
        g.wait_for_selector('.recAsk')
        check(say in g.inner_text('.recAsk'), f'{name}: {g.inner_text(".recAsk p")}')
        g.keyboard.press('Escape')
    f = TMP / 'changed.txt'
    f.write_text(raw.replace('"ok":false', '"ok":true'), encoding='utf-8')
    give(g, '[data-do=open]', f)
    g.wait_for_selector('.recAsk')
    check('changed or damaged' in g.inner_text('.recAsk'), 'an edited file says so before it opens')
    g.keyboard.press('Escape')
    g.context.close()


def lists(b):
    print("A teacher's list")
    t = fresh(b)
    go(t, 'class.html')
    t.wait_for_function('window.Find', timeout=30_000)   # the search arrives when the page is idle
    t.fill('[data-in=find]', 'superheat')
    t.wait_for_function('Find.list', timeout=30_000)
    t.wait_for_timeout(200)
    shown = t.evaluate("[...document.querySelectorAll('.it')].filter(l=>!l.hidden).map(l=>[l.dataset.k,l.dataset.find])")
    teach = t.evaluate("[...new Set(Find.search('superheat').map(x=>/course\\/([\\w-]+)/.exec(x.h||'')).filter(Boolean).map(m=>'lesson/'+m[1]))]")
    check(0 < len(shown) < 15 and shown[0][0] == 'lesson/superheat' and all('superheat' in f or k in teach for k, f in shown), f'the search narrows it to {len(shown)}: called that, or a lesson that teaches it')
    t.fill('[data-in=find]', '')
    for k in ('lesson/cycle', 'bench/bench-recover', 'mock/core+type2', 'fault/call'):
        t.evaluate("k=>{const i=document.querySelector(`.it input[value=\"${k}\"]`);i.closest('details').open=true}", k)
        t.check(f'.it input[value="{k}"]')
    t.fill('[data-in=class]', 'HVAC 101, évening & more')
    due = datetime.date.today() + datetime.timedelta(days=9)
    t.fill('[data-in=due]', due.isoformat())
    link = t.input_value('[data-in=link]')
    check(link.startswith(BASE + 'report.html#list=') and 'lesson/cycle' in link and due.isoformat() in link and t.locator('.outs svg').count() >= 1, link)
    go(t, 'class.html')
    check(t.input_value('[data-in=link]') == link, 'the list is still there tomorrow')

    s = fresh(b, 390, 800)
    s.goto(link)
    text = plain(s)
    check('HVAC 101, évening & more' in text and '0 of 4 done' in text, 'the student sees exactly that list')
    add(s, 'lesson', 'cycle', '1101')
    add(s, 'fault', 'leak', '101')
    add(s, 'bench', 'bench-recover', '11', 5, False)
    go(s, 'report.html')
    text = plain(s)
    check('2 of 4 done' in text and 'best 75%' in text and s.locator('.recList li.started').count() == 1, 'with their own progress on it, also without the link')
    check(s.evaluate('document.documentElement.scrollWidth') <= 390, 'and it fits a phone')
    s.evaluate('window.print=()=>{};0')
    s.click('[data-do=print]')
    p = s.evaluate("document.querySelector('#paper .work')?.textContent||''")
    check('Assigned work' in p and '2 of 4 done' in p and s.locator('#paper .work li').count() == 4, 'their own print says what was assigned, and how each of it went')
    s.evaluate("dispatchEvent(new Event('afterprint'))")
    s.click('[data-do=unlist]')
    check(not s.locator('.recList').count(), 'a list can be taken off')
    s.context.close()
    t.click('[data-do=clear]')
    check(not t.locator('[data-in=link]').count() and t.evaluate('document.activeElement.dataset.do') == 'again', 'the teacher can clear it, and the focus is on the button that brings it back')
    t.click('[data-do=again]')
    check(t.input_value('[data-in=link]') == link, 'which brings back the same list')
    t.fill('[data-in=find]', 'type iii safety')
    names = t.evaluate("[...document.querySelectorAll('.it')].filter(l=>!l.hidden).map(l=>l.innerText.split('\\n')[0])")
    check(names == ['Type III: Safety'], 'two exam sections have a topic called Safety, so the name says which one')
    t.context.close()


def room(b):
    print('A class of files')
    done = [('lesson', 'cycle', '1' * 9 + '0'), ('lesson', 'heat', '11111')]
    ana = person(b, 'Ana Reyes', done)
    ben = person(b, 'Ben Okoye', [('lesson', 'cycle', '1000000000'), ('lesson', 'heat', '00011')])
    cam = person(b, 'Cam Diaz', [('lesson', 'tubing', '1')])
    twin = person(b, 'ana  reyes', [('lesson', 'tubing', '11')])
    edited = TMP / 'edited.txt'
    edited.write_text(ben.read_text(encoding='utf-8').replace('Ben Okoye', 'Bea Okoye').replace('"ok":false', '"ok":true'), encoding='utf-8')
    junk = TMP / 'photo.txt'
    junk.write_bytes(bytes(range(256)) * 40)

    g = fresh(b)
    go(g, 'class.html#')
    for k in ('lesson/cycle', 'lesson/heat'):
        g.evaluate("k=>{const i=document.querySelector(`.it input[value=\"${k}\"]`);i.closest('details').open=true}", k)
        g.check(f'.it input[value="{k}"]')
    give(g, '[data-do=files]', ana, ben, cam, junk)
    g.wait_for_selector('.clsBar')
    text = plain(g)
    ps = g.evaluate("Class.people().map(p=>({name:p.name,done:p.done,need:p.need,changed:p.changed,shared:p.shared.length,twin:p.twin,files:p.files}))")
    check([(p['name'], p['done']) for p in ps] == [('Ana Reyes', 2), ('Ben Okoye', 2), ('Cam Diaz', 0)], 'three students, and who is done')
    check('photo.txt' in text and 'could not be read' in g.inner_text('[data-part=say]'), 'a file that is not a record is named, and the rest still opens')
    first = g.locator('.need li').first.inner_text()
    check(('Ben' in first or 'Cam' in first) and 'Ana' not in first, 'who needs help first: ' + first.replace('\n', '. ')[:80])

    give(g, '[data-do=files]', ana)
    g.wait_for_function("document.querySelector('[data-part=say]').textContent.includes('already')")
    check(g.evaluate('Class.people().length') == 3, 'the same file twice is one student')
    give(g, '[data-do=files]', edited)
    g.wait_for_selector('.odd')
    odd = g.inner_text('.odd')
    check('changed or damaged' in odd and 'Bea Okoye' in odd and 'one computer' in odd, 'an edited copy of somebody else is flagged twice: changed, and the same tries')
    give(g, '[data-do=files]', twin)
    g.wait_for_selector('[data-join]')
    n = g.evaluate('Class.people().length')
    g.click('[data-join]')
    check(g.evaluate('Class.people().length') == n - 1 and g.evaluate("Class.people().find(p=>p.name.toLowerCase().startsWith('ana')).tries.length") == 3, 'two files with one name go together when the teacher says so')

    print('Who has not handed in, one student, a spreadsheet')
    g.evaluate("document.querySelector('.ros').open=true")
    g.fill('[data-in=roster]', '1. Reyes, Ana\nBen Okoye\nCam A. Diaz\nDee Fox\n')
    check('1 missing' in g.inner_text('.miss') and 'Dee Fox' in g.inner_text('.miss') and 'Cam' not in g.inner_text('.miss'), 'the roster finds the one who is missing, however the names are written')
    g.locator('.need .nm, .clsT .nm').filter(has_text='Ben Okoye').first.click()
    g.wait_for_selector('.one h2')
    text = plain(g)
    check('Ben Okoye' in g.inner_text('.one h2') and 'What to study next' in text and not g.locator('.one [data-over]').count(), "one student's page, with nothing on it that erases")
    g.click('.one [data-who=""]')
    g.wait_for_selector('.clsT')
    raw, rows = table(g, 'student')
    check(raw.startswith(b'\xef\xbb\xbf') and len({len(r) for r in rows}) == 1 and rows[0][0] == 'Name' and [r[0] for r in rows[1:]] == [p['name'] for p in g.evaluate('Class.people().map(p=>({name:p.name}))')], f'a spreadsheet with {len(rows) - 1} students, {len(rows[0])} columns, every row as long as the first')
    ben_row = dict(zip(rows[0], next(r for r in rows if r[0] == 'Ben Okoye')))
    check(ben_row['Done'] == '2' and '10' in ben_row.values() and '40' in ben_row.values(), 'with plain numbers in it')
    raw, rows = table(g, 'skill')
    n = g.evaluate('Class.people().length')
    check(rows[0][:6] == ['Area', 'Skill', 'Students strong', 'Getting there', 'Need work', 'Not tried'] and all(sum(map(int, r[2:6])) == n for r in rows[1:]) and len(rows) > g.evaluate("Object.values(window.Skills||{}).filter(s=>!s.gap).length"), f'a spreadsheet with {len(rows) - 1} skills, also the ones nobody tried, and every student is in one column of each')
    raw, rows = table(g, 'try')
    check(len(rows) - 1 == g.evaluate('Class.people().reduce((a,p)=>a+p.tries.length,0)') and len({len(r) for r in rows}) == 1, f'and one with all {len(rows) - 1} tries')

    # What the class knows, against the same thing counted here by hand.
    hand = g.evaluate("""()=>{const m={};for(const p of Class.people())for(const s of p.skills)(m[s.name]??=[]).push([p.name,s.level]);return m}""")
    g.evaluate("for(const d of document.querySelectorAll('.recKnow details'))d.open=true")
    said = g.evaluate("""()=>[...document.querySelectorAll('.recKnow .bySkill>li:not(.rest)')].map(l=>[l.querySelector('.nm').textContent,l.querySelector('.s p').textContent])""")
    ok = len(said) >= 3
    for name, line in said:
        got = next((v for k, v in hand.items() if k == name or k.endswith(name) or name.endswith(k) or name in k or k in name), None)
        weak = sorted(who for who, level in got or [] if level == 'weak')
        ok = ok and got is not None and (f"{sum(level == 'strong' for _, level in got)} strong" in line or not any(level == 'strong' for _, level in got)) and all(w in line for w in weak[:3]) and ('need' in line) == bool(weak)
    check(ok, f'what the class knows: {len(said)} skills, with the names of those who need work')
    g.locator('.clsTools select').first.select_option(index=1)
    check(g.evaluate("[...document.querySelectorAll('.recKnow details')].every(d=>d.open)"), 'an area stays open when the table is sorted')

    g.evaluate('window.print=()=>{}')
    g.click('[data-do=summary]')
    p = g.evaluate("document.querySelector('#paper').textContent")
    check('Class report' in p and 'Bea Okoye *' in p and 'Dee Fox' in p, 'the class report prints, with a mark on the changed file and the missing name')
    heads = g.evaluate("[...document.querySelectorAll('#paper .mini thead th')].map(e=>e.textContent)")
    check('The refrigeration cycle' in heads and 'Class average' in p and g.locator('#paper .mini td.low').count() >= 1 and 'What the class knows' in p and sheets(g) <= 2, 'with the names of a short list over the columns, an average, and low scores that show')
    g.evaluate("dispatchEvent(new Event('afterprint'))")
    g.click('[data-do=reports]')
    g.click('.recAsk button[value=yes]')
    g.wait_for_selector('#paper .paper', state='attached')
    check(g.locator('#paper .paper').count() == g.evaluate('Class.people().length'), 'one report for each student in one print')
    g.evaluate("dispatchEvent(new Event('afterprint'))")

    print('A zip, a paste, a drop')
    g.click('[data-do=forget]')
    check(not g.locator('.clsBar').count() and not g.evaluate("Object.keys(localStorage).some(k=>/ana|reyes/i.test(localStorage[k]))"), 'the files are gone from the page, and none of it was kept')
    z = TMP / 'submissions.zip'
    with zipfile.ZipFile(z, 'w') as x:
        x.write(ana, 'reyesana_101_' + ana.name, zipfile.ZIP_DEFLATED)
        x.write(ben, 'late/okoyeben_102_' + ben.name, zipfile.ZIP_STORED)
        x.writestr('__MACOSX/._' + ana.name, b'\x00\x05\x16')
        x.writestr('readme.pdf', b'%PDF')
    give(g, '[data-do=files]', z)
    g.wait_for_selector('.clsBar')
    check(g.evaluate('Class.people().map(p=>p.name).join()') == 'Ana Reyes,Ben Okoye' and not g.locator('.odd').count(), 'the zip a school system makes, packed and not packed')
    broken = TMP / 'broken.zip'
    broken.write_bytes(z.read_bytes()[:400])
    give(g, '[data-do=files]', broken)
    g.wait_for_selector('.odd')
    check('Unzip it first' in g.inner_text('.odd'), 'a broken zip says what to do')
    g.click('[data-do=paste]')
    g.fill('.recAsk textarea', cam.read_text(encoding='utf-8'))
    g.click('.recAsk button[value=yes]')
    g.wait_for_function("Class.people().length===3")
    check(True, 'a record pasted as text')
    g.evaluate('''t=>{const d=new DataTransfer;d.items.add(new File([t],'dropped.txt',{type:'text/plain'}));dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}))}''', twin.read_text(encoding='utf-8'))
    g.wait_for_function("Class.files.length===5")
    check(True, 'a file dropped on the page')
    g.click('[data-do=forget]')
    g.click('[data-do=sample]')
    g.wait_for_selector('.clsBar')
    check(g.evaluate('Class.people().length') == 8 and g.locator('.need li').count() > 0 and g.locator('.trouble li').count() > 0 and plain(g), 'the made-up class')
    for w in (390, 320):
        g.set_viewport_size({'width': w, 'height': 800})
        check(g.evaluate('document.documentElement.scrollWidth') <= w, f'it fits {w} px')
    g.context.close()


def desk(b):
    print("The teacher's desk: one student has an address")
    mock = ''.join('1' if i < 24 else '0' for i in range(25)) + ''.join('1' if i < 15 else '0' for i in range(25))
    ana = person(b, 'Ana Reyes', [('lesson', 'cycle', '1111111111'), ('lesson', 'heat', '11111')])
    ben = person(b, 'Ben Okoye', [('lesson', 'cycle', '1100000000'), ('lesson', 'heat', '00011'), ('lesson', 'superheat', '10000')])
    cam = person(b, 'Cam Diaz', [('check', 'cycle', '111')])
    s = fresh(b)
    go(s, 'report.html')
    s.evaluate("Record.who({name:'Dee Fox',class:'HVAC 101'})")
    s.evaluate('''m=>{const a=Record.begin({kind:'mock',ref:'core+type1',title:'Core and Type I',of:50});[...m].forEach((x,i)=>a.answer({id:'exam/'+(i<25?'core-':'type1-')+String(i%25+1).padStart(2,'0'),ok:x==='1',pick:x==='1'?undefined:3}));a.end()}''', mock)
    go(s, 'report.html')
    dee = save(s)
    s.context.close()

    g = fresh(b, 1366, 625)
    go(g, 'class.html#student=4')
    check(g.evaluate('location.hash') == '' and not g.locator('.one').count(), 'the address of a student with no files open is dropped')
    for k in ('lesson/cycle', 'lesson/heat', 'mock/core+type1'):
        g.evaluate("k=>{const i=document.querySelector(`.it input[value=\"${k}\"]`);i.closest('details').open=true}", k)
        g.check(f'.it input[value="{k}"]')
    g.fill('[data-in=class]', 'HVAC 101')
    g.evaluate("document.querySelector('.giveTwo').scrollIntoView({behavior:'instant'})")
    g.wait_for_timeout(100)
    spot = g.evaluate("['.card','[data-do=copy]','.code','.lst'].map(s=>{const r=document.querySelector(s).getBoundingClientRect();return[r.top,r.bottom]})")
    check(all(0 < top < bottom <= 625 for top, bottom in spot), f'on a small laptop the link, the code and the list are on the screen together {spot}')
    g.click('.code')
    check(g.locator('.recAsk .big svg').bounding_box()['width'] > 200, 'the code can be shown big, for the board')
    g.keyboard.press('Escape')
    give(g, '[data-do=files]', ana, ben, cam, dee)
    g.wait_for_selector('.clsT')
    g.locator('.clsT .nm', has_text='Ben Okoye').click()
    g.wait_for_selector('.one h2')
    check(re.fullmatch(r'#student=\d+', g.evaluate('location.hash')) and g.evaluate('document.activeElement.textContent') == 'Ben Okoye', 'a student has an address with a number, not a name, and the focus is on the heading')
    g.click('.one [data-who]:nth-of-type(4)')
    g.wait_for_function("document.querySelector('.one h2')?.textContent!=='Ben Okoye'")
    name = g.inner_text('.one h2')
    g.go_back()
    g.wait_for_selector('.clsT')
    check(g.evaluate('document.activeElement.textContent') == name and g.evaluate('Class.people().length') == 4, f'Back goes to the class with every file still there, and the focus is on {name}')
    g.go_forward()
    g.wait_for_selector('.one h2')
    check(g.inner_text('.one h2') == name, 'and Forward opens the student again')
    g.click('.one [data-who=""]')
    g.wait_for_selector('.clsT')
    links = g.evaluate("[...document.querySelectorAll('[data-part=class] a[href]')].filter(a=>a.target!=='_blank').length")
    check(links == 0 and g.evaluate("dispatchEvent(new Event('beforeunload',{cancelable:true}))") is False, 'lessons open in a new tab, and leaving asks first, because the files live only here')

    print('Who needs help, and why')
    ps = {p['name']: p for p in g.evaluate("Class.people().map(p=>({name:p.name,done:p.done,need:p.need,why:p.why.join('. ')}))")}
    check('Type I 15 of 25' in ps['Dee Fox']['why'] and 'mock exam' in ps['Dee Fox']['why'], 'a mock exam that was not passed says which section: ' + ps['Dee Fox']['why'][:90])
    row = g.locator('.clsT tbody tr', has_text='Dee Fox')
    check(row.locator('td.c').nth(2).locator('.mk.weak').count() == 1 and 'not Type I' in row.locator('td.c').nth(2).inner_text(), 'and it is no clean check in the table')
    check(ps['Ben Okoye']['why'].count('Superheat') <= 1 and 'Low scores: ' in ps['Ben Okoye']['why'], 'each thing is said once: ' + ps['Ben Okoye']['why'][:110])
    help_n = sum(p['need'] >= 3 for p in ps.values())
    tile = g.locator('.recTop li').nth(3).locator('.v').inner_text()
    check(help_n > 0 and int(tile) == help_n == g.locator('.need:not(.too) li').count(), f'the number that need help ({tile}) is the number of names under it')
    row = g.locator('.clsT tbody tr', has_text='Cam Diaz').locator('td.c').nth(1)
    check('questions' in row.inner_text() and row.locator('.mk.fair').count() == 1, 'only the written questions of a lesson is said as that')

    print('The next list does not change what this class is checked against')
    before = g.evaluate("Class.people().map(p=>[p.name,p.done,p.st.length])")
    put = g.locator('[data-put]').first
    key = put.get_attribute('data-put')
    put.click()
    check(g.evaluate("Class.people().map(p=>[p.name,p.done,p.st.length])") == before, 'putting a lesson on the next list leaves every student as they were')
    check(g.evaluate('document.activeElement.dataset.put') == key and 'Take it off' in g.evaluate('document.activeElement.textContent') and 'Your next list' in g.inner_text('.card h3') and g.locator('.chosen li').count() == 1, 'the button keeps the focus and can take it off again, and the card holds the next list')
    g.select_option('[data-in=by]', index=0)
    check(g.evaluate('Class.people()[0].st.length') == 1, 'the teacher can check them against the new list')
    g.select_option('[data-in=by]', index=1)
    check(g.evaluate("Class.people().map(p=>[p.name,p.done,p.st.length])") == before, 'and against the old one again')
    g.click('[data-do=forget]')
    check(g.evaluate('document.activeElement.dataset.do') == 'files' and g.evaluate("dispatchEvent(new Event('beforeunload',{cancelable:true}))") is True, 'with the files gone the focus is on the button that opens more, and leaving asks nothing')
    go(g, 'class.html')
    give(g, '[data-do=files]', ana, ben)
    g.wait_for_selector('.clsT')
    check(g.evaluate('Class.people()[0].st.length') == 3, 'tomorrow the files are still checked against the list the class was given')

    print('A changed file next to a good one')
    old = json.loads(ben.read_text(encoding='utf-8')[ben.read_text(encoding='utf-8').index('{'):])
    forged = TMP / 'ben-forged.txt'
    forged.write_text(ben.read_text(encoding='utf-8').replace('"ok":false', '"ok":true', 3), encoding='utf-8')
    was = g.evaluate("Class.people().find(p=>p.name==='Ben Okoye').f.right")
    give(g, '[data-do=files]', forged)
    g.wait_for_selector('.odd')
    now = g.evaluate("(p=>({right:p.f.right,changed:p.changed,files:p.files}))(Class.people().find(p=>p.name==='Ben Okoye'))")
    check(old['frostline'] == 'record' and now == {'right': was, 'changed': False, 'files': 1} and 'left out' in g.inner_text('.odd'), 'the good file still counts, and the changed one is left out')
    g.click('.odd [data-gone]')
    check(not g.locator('.odd').count() and g.evaluate('Class.files.length') == 2 and g.evaluate("document.activeElement!==document.body"), 'and it can be removed')

    print('On paper')
    g.evaluate('window.print=()=>{}')
    give(g, '[data-do=files]', dee)
    g.wait_for_function('Class.people().length===3')
    g.click('[data-do=reports]')
    asked = g.inner_text('.recAsk')
    n = int(re.search(r'about (\d+) pages', asked)[1])
    check('Print 3 reports?' in asked and 3 <= n <= 6, f'printing every report says first how much paper it takes: {n} pages')
    g.click('.recAsk button[value=yes]')
    g.wait_for_selector('#paper .paper', state='attached')
    real = len(re.findall(rb'/Type\s*/Page\b', g.pdf(prefer_css_page_size=True)))
    check(real == n, f'and it takes {real}')
    g.evaluate("dispatchEvent(new Event('afterprint'))")
    g.locator('.clsT .nm', has_text='Dee Fox').click()
    g.wait_for_selector('.one h2')
    g.evaluate("dispatchEvent(new Event('beforeprint'))")
    check(g.locator('#paper .paper').count() == 1 and g.inner_text('#paper h1') == 'Dee Fox', "the browser's own Print gives the student on the screen")
    g.evaluate("dispatchEvent(new Event('afterprint'))")
    g.evaluate("for(const d of document.querySelectorAll('.one details'))d.open=true")
    g.locator('.one [data-test]').first.click()
    g.wait_for_selector('.recAsk')
    check('Only the ones Dee Fox missed' in g.inner_text('.recAsk'), 'a test can be printed whole, or only what was missed')
    g.click('.recAsk button[value=also]')
    check(g.locator('#paper .tk>ol>li').count() == 11 and 'Dee Fox' in g.inner_text('#paper h1'), 'eleven missed, eleven printed')
    g.evaluate("dispatchEvent(new Event('afterprint'))")
    g.click('.one [data-who=""]')
    g.wait_for_selector('.clsT')
    many = g.evaluate("Object.keys(Catalog).filter(k=>/^lesson/.test(k))")
    g.evaluate("l=>localStorage.setItem('frostline-class-1',JSON.stringify({list:l,due:'',class:'HVAC 101'}))", many)
    go(g, 'class.html')
    g.evaluate('window.print=()=>{}')
    give(g, '[data-do=files]', ana, ben)
    g.wait_for_selector('.clsT')
    g.click('[data-do=summary]')
    heads = g.evaluate("[...document.querySelectorAll('#paper .mini thead th')].map(e=>e.textContent)")
    check(len(heads) == 6 and 'Not done' in heads, 'a long list prints the numbers of what is not done, not a column for each: ' + ', '.join(heads))
    g.evaluate("dispatchEvent(new Event('afterprint'))")
    g.evaluate("localStorage.removeItem('frostline-class-1')")
    go(g, 'class.html')
    g.evaluate('window.print=()=>{}')
    g.click('[data-do=sample]')
    g.wait_for_selector('.clsT')
    g.click('[data-do=reports]')
    g.click('.recAsk button[value=yes]')
    g.wait_for_selector('#paper .paper', state='attached')   # the reports are drawn after the box is gone
    n = g.locator('#paper .paper').count()
    check(n == 8 and sheets(g) <= 2 * n, 'the report of each made-up student is one sheet of paper, front and back')
    g.evaluate("dispatchEvent(new Event('afterprint'))")
    g.evaluate("l=>localStorage.setItem('frostline-class-1',JSON.stringify({list:l,due:'',class:'HVAC 101'}))", many)
    go(g, 'class.html')
    give(g, '[data-do=files]', ana, ben)
    g.wait_for_selector('.clsT')

    print('On a phone')
    g.set_viewport_size({'width': 360, 'height': 780})
    size = g.evaluate("(r=>[r.width,document.documentElement.scrollWidth,getComputedStyle(document.querySelector('.clsT thead')).display])(document.querySelector('.clsT tbody tr').getBoundingClientRect())")
    check(size[0] <= 340 and size[1] <= 360 and size[2] == 'none' and g.locator('.heads li').count() == len(many) and g.locator('.heads').is_visible(), 'each student is a card, and the numbers on it stand for the list over the table')
    g.context.close()


def hostile(b):
    print('Files made to do harm')
    X = '<img src=x onerror="window.hacked=1">'
    g = fresh(b)
    go(g, 'report.html')
    text = g.evaluate('''X=>{const now=Date.now(),it=(id,skill,ok=false)=>({id,skill,ok,tries:2}),t=(i,o)=>({id:'t'+i,kind:'lesson',ref:'cycle',title:X,of:3,start:now-9e5,end:now-8e5,used:60,n:i,items:[it('cycle/'+X,X)],...o});
      const body={frostline:'record',about:'',v:1,saved:now,who:{name:X+'"\\'\\\\ {n}',class:'"}</style>'+X},tries:[t(1),t(2,{kind:'exam',ref:'core',items:[it('exam/core-01','core.ozone'),it('exam/x"'+X,X),it('exam/core-02"><b>',X)]}),t(3,{kind:'exam',ref:X,items:[it('exam/'+X,X)]}),t(4,{kind:'mock',ref:'core+'+X,items:[it('exam/core-03',X)]}),
       t(5,{kind:'fault',ref:'call',end:0,place:{call:X,step:X}}),t(6,{kind:'fault',ref:'call',title:X,end:0,place:{call:417,step:1}}),t(7,{kind:'constructor',ref:'constructor'}),t(8,{ref:X}),t(9,{ref:'javascript:window.hacked=2'}),t(10,{kind:'lab',ref:X,sum:{right:1,done:2,skills:{[X]:[1,2],__proto__:[1,1]}}}),t(11,{kind:'walk',ref:'hospital',items:[it('walk/hospital/'+X,X)]}),t(12,{kind:'zzz',ref:X,start:-1,end:1e99,used:'a lot',of:X}),t(13,{kind:'lab',ref:'long',title:'W'.repeat(400)}),t(14,{kind:'lab',ref:'back',title:'\\u202Egnp.exe'}),t(15,{kind:'lab',ref:'sum',title:'=HYPERLINK("http://example.invalid","x")',used:1e300}),t(16,{kind:'mock',ref:'core',items:[],place:{parts:{core:[1e9,1]}}}),t(17,{items:[],sum:{right:1e9,done:3,skills:{a:[1e9,1e9]}}})]};
      return JSON.stringify({...body,sum:Record.sum(JSON.stringify(body))})}''', X)
    f = TMP / 'gift.txt'
    f.write_text(text, encoding='utf-8')

    def clean(p, where):
        for d in p.locator('details').all():
            d.evaluate('d=>{d.open=true}')
        p.wait_for_timeout(60)
        check(p.evaluate('document.documentElement.scrollWidth<=innerWidth'), where + ', and nothing pushes it wide')
        harm = p.evaluate('''()=>[window.hacked,...[...document.querySelectorAll('img[src="x"],b b,[onerror],[onload],[onmouseover],a[href^="javascript:"]')].map(e=>e.outerHTML.slice(0,120))].filter(Boolean)''')
        check(not harm, where + ('' if not harm else f': {harm[:3]}'))

    give(g, '[data-do=open]', f)
    g.wait_for_function("Record.tries().length>8")
    clean(g, 'My record writes out names and never runs them')
    text = g.inner_text('main')
    check(not [n for n in re.findall(r'([\d,.]+)%', text) if float(n.replace(',', '')) > 100] and '1000000000' not in text and '2777' not in text, 'no score over 100 percent, and no lesson of a hundred days')
    g.evaluate("window.print=()=>{};document.querySelector('[data-do=print]').click()")
    clean(g, 'the printed report too')
    check('{n}' in g.evaluate("document.querySelector('#paper h1').textContent") and g.pdf(prefer_css_page_size=True)[:4] == b'%PDF', 'a name with braces in it stays a name')
    g.evaluate("dispatchEvent(new Event('afterprint'))")
    g.click('[data-do=who]')
    clean(g, 'the name box')
    g.keyboard.press('Escape')
    go(g, 'report.html#list=lesson/cycle,constructor/constructor,lesson/__proto__&due=2027-13-45&class=' + '%3Cimg%20src%3Dx%20onerror%3Dwindow.hacked%3D1%3E')
    clean(g, 'a link with a hostile class name')
    go(g, 'course.html')
    clean(g, 'the course page after that file')
    g.context.close()

    t = fresh(b)
    go(t, 'class.html')
    t.fill('[data-in=class]', X + '"}')
    t.evaluate("document.querySelector('.it input').closest('details').open=true")
    t.locator('.it input').first.check()
    two = TMP / (re.sub(r'[<>:"/\\|?*]', '', X) + '.txt')
    two.write_text('no', encoding='utf-8')
    give(t, '[data-do=files]', f, two)
    t.wait_for_selector('.clsBar')
    clean(t, 'the class page')
    t.locator('.clsT .nm').first.click()
    t.wait_for_selector('.one h2')
    clean(t, "that student's page")
    t.evaluate("window.print=()=>{};document.querySelector('[data-do=report]').click()")
    clean(t, "that student's print")
    t.evaluate("dispatchEvent(new Event('afterprint'))")
    t.click('.one [data-who=""]')
    t.wait_for_selector('.clsT')
    for k in ('summary', 'handout'):
        t.evaluate("k=>document.querySelector(`[data-do=${k}]`).click()", k)
        clean(t, 'the printed ' + k)
        check(t.pdf(prefer_css_page_size=True)[:4] == b'%PDF', 'and it prints')
        t.evaluate("dispatchEvent(new Event('afterprint'))")
    for k in ('student', 'skill', 'try'):
        raw, rows = table(t, k)
        check(len({len(r) for r in rows}) == 1 and not any(re.match(r'\s*[=+@\-]', c) for r in rows for c in r), f'the spreadsheet by {k} stays in its columns, and no cell can run as a formula')
    t.context.close()


def paper(b):
    print('A paper test')
    g = fresh(b)
    go(g, 'paper.html')
    n = g.locator('.look .tst').count()
    code = g.inner_text('[data-part=code]')
    check(n == 3 and re.fullmatch(r'E25-\d{4}-[0-9A-F]{2}', code) and '50 questions' in g.inner_text('[data-part=sum]'), f'Core and Type II, 25 each: {code}')
    test = g.inner_text('.look .tst >> nth=0')
    g.click('[data-do=again]')
    check(g.inner_text('[data-part=code]') != code and g.inner_text('.look .tst >> nth=0') != test, 'a new version is another test')
    g.fill('[data-in=code]', code.lower().replace('-', ' '))
    g.press('[data-in=code]', 'Enter')
    check(g.inner_text('[data-part=code]') == code and g.inner_text('.look .tst >> nth=0') == test and 'that test again' in g.inner_text('[data-part=note]'), 'the old number brings the same test back, word for word')
    slip = code[:4] + str((int(code[4]) + 1) % 10) + code[5:]
    g.fill('[data-in=code]', slip)
    g.click('[data-do=back]')
    check('do not fit' in g.inner_text('[data-part=note]'), 'a slip in the number is noticed')
    g.fill('[data-in=code]', 'my test')
    g.click('[data-do=back]')
    check('not a version number' in g.inner_text('[data-part=note]'), 'and so is something that is no number at all')
    go(g, 'paper.html#v=' + code)
    check(g.inner_text('.look .tst >> nth=0') == test, 'the number works in the address')
    for odd in ('%', '%E0%A4%A', '<b>', 'E25'):
        go(g, 'paper.html#v=' + odd)
        check(g.locator('.look .tst').count() == 3, f'an address that ends in {odd} still gives a test')
    go(g, 'paper.html#v=' + code)

    # The key says what the test says.
    bank = {q['q']: q for q in json.loads((Path(__file__).resolve().parents[1] / 'src' / 'exam' / 'bank.json').read_text(encoding='utf-8'))['questions']}
    soft = lambda s: s.replace('\u2011', '-').strip()
    asks = [soft(x) for x in g.locator('.look .qs>li:not(.end)>p').all_inner_texts()]
    answers = g.evaluate("[...document.querySelectorAll('.look .qs>li:not(.end)')].map(l=>[...l.querySelectorAll('ol li')].map(a=>a.lastChild.textContent))")
    letters = g.locator('.look .why li>b').all_inner_texts()
    check(len(asks) == len(letters) == 50 and all(soft(a['ABCD'.index(k)]) == soft(bank[q]['a'][bank[q]['c']]) for q, a, k in zip(asks, answers, letters)), 'all 50 letters in the key point at the right answer on the test')
    refs = {int(x) for t in g.locator('.look .ref').all_inner_texts() for x in re.findall(r'\d+', t)}
    check(refs == set(range(1, g.locator('.look .srcs li').count() + 1)), f'{len(refs)} sources, every one used and every one listed')

    g.fill('[data-in=title]', 'Quiz <b>1</b>')
    g.wait_for_function("document.querySelector('.look .for')?.textContent==='Quiz <b>1</b>'")
    for k in ('core', 'type2'):
        g.uncheck(f'[name=sec][value={k}]')
    check(g.locator('[data-do=print]').is_disabled() and 'at least one' in g.inner_text('[data-part=sum]'), 'nothing picked, nothing to print')
    g.check('[name=sec][value=type3]')
    g.check('[name=per][value="10"]')
    g.uncheck('[name=on][value=sheet]')
    check('Circle its letter' in g.inner_text('.look') and '70 percent' not in g.inner_text('.look .how >> nth=0') and '7 right is a pass' in g.inner_text('.look .how >> nth=0'), 'ten questions with no answer sheet: circle the letter, 7 to pass')
    g.evaluate('window.print=()=>{}')
    said = g.inner_text('[data-part=pages]')
    each, key = (range(int(low or n), int(n) + 1) for low, n in re.findall(r'(?:(\d+) or )?(\d+) pages?', said))   # "1 or 2 pages" when the text ends at the edge of a page
    sheets = lambda: len(re.findall(rb'/Type\s*/Page\b', g.pdf(prefer_css_page_size=True)))
    g.click('[data-do=print]')
    check(g.locator('#paper .tst').count() == 1 and not g.locator('#paper .akey').count() and 'Practice only' in g.locator('#paper .tst').first.get_attribute('data-foot') and sheets() in each, f'printing the test never prints the key, and it says it is practice. {said}')
    g.evaluate("dispatchEvent(new Event('afterprint'))")
    g.click('[data-do=key]')
    check(g.locator('#paper .tst').count() == g.locator('#paper .akey').count() == 1 and sheets() in key, f'the key prints by itself, on as many pages as it said. {said}')
    g.evaluate("dispatchEvent(new Event('afterprint'))")
    g.check('[name=per][value="0"]')
    for k in ('core', 'type1', 'type2'):
        g.check(f'[name=sec][value={k}]')
    g.check('[name=on][value=sheet]')
    each = int(re.search(r'about (\d+) pages', g.inner_text('[data-part=pages]'))[1])
    g.evaluate("dispatchEvent(new Event('beforeprint'))")
    check(not g.locator('#paper .akey').count() and each > 12 and abs(sheets() - each) < 2, f"every question there is takes about {each} pages, as it said, and the browser's own Print leaves the key out too")
    for w in (390, 320):
        g.evaluate("dispatchEvent(new Event('afterprint'))")
        g.set_viewport_size({'width': w, 'height': 800})
        check(g.evaluate('document.documentElement.scrollWidth') <= w, f'it fits {w} px')
    g.context.close()


with sync_playwright() as p:
    try:
        browser = p.chromium.launch(channel='chrome')
    except Exception:
        browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for part in PARTS:
        {'lesson': lesson, 'tools': tools, 'student': student, 'shared': shared, 'kept': kept, 'written': written, 'trouble': trouble, 'move': move, 'list': lists, 'class': room, 'teacher': desk, 'hostile': hostile, 'paper': paper}[part](browser)
        assert not bad, bad[:5]
    browser.close()
print('Record pages passed: ' + ', '.join(PARTS) + '.')
