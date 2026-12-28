"""Plays the 3D lessons from start to finish the way a student would, and checks each step.

Serve the site folder, then run:  python tests/play.py http://127.0.0.1:8111/ [slug ...]
With no slug it plays every lesson in course/play. Name a few to run several copies side by side.
Needs Playwright for Python and Chrome.

For every step it answers wrong once, then right, and checks that the lesson reacts, explains and moves on. Nothing is drawn, so it is quick; look at pictures separately.
Where the student has to tap a part, it also checks that the part can really be reached from that view.
Once in each lesson that has them, it also opens the deeper page, moves its slider, closes it again and answers the follow-up question. The machine has to stand as it did before.
"""
import re
import sys
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
ROOT = Path(__file__).resolve().parents[1]
SLUGS = sys.argv[2:] or sorted(p.stem for p in (ROOT / 'course' / 'play').glob('*.js'))
MOST_TRIANGLES, MOST_MESHES = 450_000, 300

# Whether the part can be reached from this view, and the best spot to tap it.
TOUCH = '(' + (ROOT / 'tests' / 'touch.js').read_text('utf8') + ')()'


# How the machine and the camera stand, to compare before and after.
STANDS = '''()=>{const c=Rig.current,s=c.sys||{},v=c.rig.view();return JSON.stringify({set:Object.fromEntries(Object.entries(s.state||{}).filter(([k,v])=>typeof v!=='object')),
 look:[!!s.opened,!!s.xrayed,!!s.airy],labels:document.querySelectorAll('.rig-tag').length,view:[v.x,v.y,v.z,v.yaw,v.pitch,v.dist].map(n=>+n.toFixed(1))})}'''


def deeper(page, slug, where):
    """Pull the second page out, use it, put it back, and answer one more question."""
    page.evaluate('()=>{window.ANSWERS=[];addEventListener("play:answer",e=>ANSWERS.push(e.detail))}')
    before = page.evaluate(STANDS)
    page.wait_for_timeout(650)   # A person reads the reason first. The player takes two quick taps on one spot as one.
    page.locator('.dig-deep').click()
    page.wait_for_function('document.querySelector(".deep.open")&&!Rig.current.rig.flying')
    assert page.evaluate('document.activeElement.closest(".deep")&&document.querySelector(".play-body").inert'), (*where, 'the focus did not move to the deeper page')
    assert page.locator('.deep h2').inner_text().strip() and page.locator('.deep .say').inner_text().strip(), where
    assert page.evaluate('(e=>e.scrollWidth-e.clientWidth)(document.querySelector(".deep-roll"))') <= 1, (*where, 'the deeper page runs off its side')
    knob = page.locator('.deep input[type=range]')
    if knob.count():
        said = '[...document.querySelectorAll(".deep-sum,.deep .chart-plot")].map(e=>e.textContent+(e.ariaLabel||"")).join()'
        was = page.evaluate(said)
        page.evaluate('()=>{const e=document.querySelector(".deep input[type=range]");e.value=+e.value===+e.max?e.min:e.max;e.dispatchEvent(new Event("input",{bubbles:true}))}')
        page.wait_for_function(f'was=>{said}!==was', arg=was, timeout=8000)
    assert 'NaN' not in page.evaluate('document.querySelector(".deep").innerHTML'), where
    page.keyboard.press('Escape')
    page.wait_for_function('!document.querySelector(".deep")&&!Rig.current.rig.flying')
    page.wait_for_timeout(300)
    after = page.evaluate(STANDS)
    assert after == before, (*where, 'the machine does not stand as it did', before, after)
    assert page.evaluate('!document.querySelector(".play-body").inert&&document.activeElement.matches(".dig-deep")'), (*where, 'the focus did not come back')
    page.locator('.dig-more').click()
    right = page.evaluate('Extra[Rig.current.L.slug].stops[Rig.current.L.stops[Rig.current.step].title].more[0].c')
    buttons = page.locator('.task .answers button')
    buttons.nth((right + 1) % buttons.count()).click()
    assert page.locator('.task .note').inner_text().strip(), (*where, 'no reason for a wrong answer')
    buttons.nth(right).click()
    assert page.locator('.play-body .why').inner_text().strip(), where
    told = page.evaluate('ANSWERS')
    assert [a['ok'] for a in told] == [False, False] and [a['tries'] for a in told] == [1, 2] and re.fullmatch(re.escape(slug) + r'/[a-z0-9-]+/more-1', told[0]['id']), (*where, told)
    page.locator('.play-foot .back').click()
    assert page.locator('.dig-more').is_visible() and page.locator('.onward').is_enabled(), (*where, 'no way back to the lesson')


def launch(p):
    try:
        return p.chromium.launch(channel='chrome')
    except Exception:
        return p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])


def play(browser, slug):
    began = time.time()
    context = browser.new_context(viewport={'width': 1100, 'height': 700}, reduced_motion='reduce')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(f'{BASE}course/{slug}.html?rigq=-2&rush')
    page.wait_for_function('window.Rig&&Rig.current&&Rig.current.api', timeout=60_000)
    stats = page.evaluate('Rig.current.rig.stats()')
    assert stats['triangles'] <= MOST_TRIANGLES and stats['meshes'] <= MOST_MESHES, (slug, stats)
    stops = page.evaluate('Rig.current.L.stops.length')
    asked, dug = 0, False
    for i in range(stops):
        page.wait_for_function(f'Rig.current.step==={i}&&!Rig.current.rig.flying')
        where = (slug, i + 1, page.locator('.play-head h2').inner_text())
        kind = page.evaluate('Rig.current.api.task&&Rig.current.api.task.kind')
        note = page.locator('.task .note')
        solved = f'Rig.current.api.score[{i}]!==null'
        if kind:
            asked += 1
            assert page.locator('.onward').is_disabled(), where
        if kind == 'ask':
            right = page.evaluate(f'Rig.current.L.stops[{i}].ask.c')
            buttons = page.locator('.task .answers button')
            buttons.nth((right + 1) % buttons.count()).click()
            assert note.inner_text().strip(), where
            buttons.nth(right).click()
        elif kind in ('pick', 'order'):
            page.wait_for_timeout(1000)   # Slow walls and lids have to finish moving first.
            reach = page.evaluate(TOUCH)
            assert not reach['bad'], (*where, 'from this view', reach['bad'])
            page.locator('.task .names summary').click()
            want = page.evaluate(f'[].concat((Rig.current.L.stops[{i}].pick||Rig.current.L.stops[{i}].order).want)')
            names = page.evaluate('[...document.querySelectorAll(".task .names button")].map(b=>b.textContent)')
            told = {w: page.evaluate('n=>Rig.PARTS[n]?.[0]', w) for w in want}
            assert all(told.values()), (*where, 'a part with no name in Rig.PARTS', told)
            press = lambda label: page.locator('.task .names button').filter(has_text=re.compile(f'^{re.escape(label)}$')).click()
            wrong = [n for n in names if n not in told.values()] if kind == 'pick' else [told[want[1]]]
            if wrong:
                press(wrong[0])
                assert note.inner_text().strip(), where
            if kind == 'pick':
                page.mouse.click(*reach['spot'])
                page.wait_for_function(solved, timeout=8000)
            else:
                for w in want:
                    press(told[w])
        elif kind in ('slide', 'turn'):
            low, high, now = page.evaluate('(e=>[+e.min,+e.max,+e.value])(document.querySelector(".task input[type=range]"))')
            far = high if high - now >= now - low else low
            for way in (far, low if far == high else high):
                for k in range(1, 17):
                    # The slider goes away once the answer is right.
                    page.evaluate('v=>{const e=document.querySelector(".task input[type=range]");if(e){e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}))}}', now + (way - now) * k / 16)
                    page.wait_for_timeout(110)
                    if page.evaluate(solved):
                        break
                if page.evaluate(solved):
                    break
        elif kind == 'place':
            page.locator('.task .names summary').click()
            spots = page.evaluate(f'(s=>Object.keys(typeof s==="function"?s(Rig.current):s))(Rig.current.L.stops[{i}].place.spots)')
            right = page.evaluate(f'Rig.current.L.stops[{i}].place.want')
            buttons = page.locator('.task .names button')
            for s in [x for x in spots if x != right][:1]:
                buttons.nth(spots.index(s)).click()
                page.wait_for_function('document.querySelector(".task .note")?.textContent.trim()', timeout=8000)
                page.wait_for_timeout(1200)
            buttons.nth(spots.index(right)).click()
        if kind:
            page.wait_for_function(solved, timeout=12_000)
            assert page.locator('.play-body .why').inner_text().strip(), where
        page.wait_for_function('!Rig.current.busy', timeout=45_000)
        faults = page.evaluate(f'Rig.current.api.deep?.check({i})||[]')
        assert not faults, (*where, 'on the deeper page:', faults)
        if not dug and page.locator('.dig-deep').count() and page.locator('.dig-more').count():
            deeper(page, slug, where)
            dug = i + 1
        assert not errors, (*where, errors)
        page.wait_for_timeout(650)   # The player takes two clicks this close to each other for one double tap.
        page.locator('.onward').click()
    page.wait_for_function('document.querySelector(".tallyPlay")')
    saved = page.evaluate('JSON.parse(localStorage.getItem("frostline-play-1"))')[slug]
    assert saved['done'] and saved['of'] == asked, (slug, saved, asked)
    assert page.locator('.rail a.done').count() >= 1, (slug, 'the course list does not show it as done')
    # On a phone nothing runs off the side, and the picture and the question both show.
    for width in (360, 320):
        page.set_viewport_size({'width': width, 'height': 740})
        page.evaluate('Rig.current.api.go(0)')
        page.wait_for_timeout(300)
        assert page.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0, (slug, width)
        tall = page.evaluate('Rig.current.rig.size()')
        # After the answer the title may give way to the reason (rig/play.js, seat): then the reason has to be there, and the warning too.
        gave_way = page.locator('.play-card.bare .why').count() and page.locator('.play-card.bare .realWarn').is_visible()
        assert tall[1] >= 240 and (gave_way or page.locator('.play-card h2').is_visible()), (slug, width, tall)
        if dug:   # There the deeper page is a sheet from the bottom.
            page.evaluate(f'Rig.current.api.go({dug - 1})')
            page.wait_for_function('!Rig.current.rig.flying')
            page.evaluate(f'Rig.current.api.deep.open({dug - 1})')
            page.wait_for_function('document.querySelector(".deep.open")')
            page.wait_for_timeout(300)
            box = page.evaluate('(r=>[r.left,document.documentElement.getBoundingClientRect().right-r.right,Math.round(innerHeight-r.bottom),r.height/innerHeight])(document.querySelector(".deep").getBoundingClientRect())')   # a narrow window on a desk keeps the strip where the scroll bar was, so nothing jumps
            assert box[:3] == [0, 0, 0] and .5 < box[3] < .7 and page.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0, (slug, width, 'the sheet does not sit on the bottom', box)
            page.locator('.deep-foot .back').click()
            page.wait_for_function('!document.querySelector(".deep")')
    assert not errors, (slug, errors)
    context.close()
    print(f'{slug}: {stops} steps, {asked} tasks, {f"deeper page of step {dug}, " if dug else ""}{stats["meshes"]} pieces, {stats["triangles"]:,} triangles, {time.time() - began:.0f} s')


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = launch(p)
        for slug in SLUGS:
            play(browser, slug)
        browser.close()
    print('Lessons play through.')
