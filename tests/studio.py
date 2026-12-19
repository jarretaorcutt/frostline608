"""Browser test of the Lab Design Studio: every challenge, drag and keyboard editing, turning in, grading, sharing, 3D, print and phone.

Serve the site folder, then run:  python tests/studio.py http://127.0.0.1:8111/ [folder for screenshots]
"""
import json
import re
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
SHOTS = Path(sys.argv[2]) if len(sys.argv) > 2 else None
tmp = Path(tempfile.mkdtemp())

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    errors, outside = [], []

    def fresh(width=1440, height=900, **more):
        context = browser.new_context(viewport={'width': width, 'height': height}, accept_downloads=True, permissions=['clipboard-read', 'clipboard-write'], **more)
        page = context.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        page.on('request', lambda r: outside.append(r.url) if not r.url.startswith((BASE, 'data:', 'blob:')) else None)
        page.on('dialog', lambda d: d.accept())
        return page

    def shot(page, name):
        if SHOTS:
            page.screenshot(path=str(SHOTS / f'st_{name}.png'))

    def check(page):
        page.locator('#check').click()
        page.wait_for_function("document.querySelector('#check').textContent!=='Checking'")

    items = 'studio.state.S.items.map(i=>({id:i.id,t:i.t,x:i.x,y:i.y,r:i.r}))'
    page = fresh()

    # First visit offers the challenges. Pick the inspection.
    page.goto(BASE + 'design.html')
    assert page.locator('#choose').is_visible() and page.locator('#cards li').count() == 5
    shot(page, '1_choose')
    page.locator('[data-open=inspect]').click()
    assert page.locator('#title').inner_text() == 'Find the five violations'

    # Checking before flagging asks for flags. Then find all five by flagging pieces on the plan.
    page.locator('#check').click()
    assert 'Flag first' in page.locator('#pane').inner_text()
    want = page.evaluate("(()=>{const S=studio.state.S,R=StudioEngine.check(S,['safety-hvac','access'].map(p=>STUDIO_DATA.packs[p]),[]);return R.results.filter(r=>r.status==='fail').map(r=>r.items[0])})()")
    assert len(want) == 5
    for id in want:
        page.evaluate('id=>studio.plan.show([id])', id)
        page.locator(f'#plan [data-id="{id}"]').first.click(force=True)
        page.locator('[data-do=flag]').click()
    check(page)
    assert re.search(r'5 of 5\s+found', page.locator('#pane').inner_text()), page.locator('#pane').inner_text()[:200]
    shot(page, '2_found')
    page.locator('[data-find]').first.click()
    assert page.locator('.find.open a').get_attribute('href').startswith('https://')

    # The other starting rooms report what their briefs promise.
    for name, count in (('accommodate', 5), ('sandbox', 0)):
        page.goto(BASE + 'design.html#' + name)
        check(page)
        page.wait_for_function('studio.state.R')
        c = page.evaluate('studio.state.R.counts')
        assert c['fail'] + c['warn'] + c['note'] == count, (name, c)
    shot(page, '3_clear')

    # Drag a bench with the mouse, then undo it.
    before = page.evaluate(items)
    bench = next(i for i in before if i['t'] == 'station')
    box = page.locator(f'#plan [data-id="{bench["id"]}"]').first.bounding_box()
    x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + 60, y + 30, steps=6)
    shot(page, '4_drag')
    page.mouse.up()
    moved = next(i for i in page.evaluate(items) if i['id'] == bench['id'])
    assert moved['x'] > bench['x'] + 2 and moved['y'] > bench['y'] + 1 and moved['x'] * 2 % 1 == 0
    page.keyboard.press('Control+z')
    assert next(i for i in page.evaluate(items) if i['id'] == bench['id']) == bench
    page.keyboard.press('Control+y')
    assert next(i for i in page.evaluate(items) if i['id'] == bench['id']) == moved

    # Keyboard only: move, turn, remove.
    page.evaluate('id=>document.querySelector(`#plan [data-id="${id}"]`).focus()', bench['id'])
    page.keyboard.press('ArrowLeft')
    page.keyboard.press('Shift+ArrowUp')
    page.keyboard.press('r')
    now = next(i for i in page.evaluate(items) if i['id'] == bench['id'])
    assert now['x'] == moved['x'] - .5 and now['y'] == moved['y'] - 5 and now['r'] == 90, (moved, now)
    page.keyboard.press('Delete')
    assert bench['id'] not in [i['id'] for i in page.evaluate(items)]

    # Add by dragging from the list and by clicking. A reload keeps the work.
    n = len(page.evaluate(items))
    tile, plan = page.locator('[data-add=condenser]').bounding_box(), page.locator('#plan').bounding_box()
    page.mouse.move(tile['x'] + 20, tile['y'] + 15)
    page.mouse.down()
    page.mouse.move(plan['x'] + plan['width'] / 2, plan['y'] + plan['height'] / 2, steps=8)
    page.mouse.up()
    page.wait_for_timeout(120)   # the studio ignores clicks for 50 ms after a drop, as a person never clicks that fast
    page.locator('[data-add=table]').click()
    assert len(page.evaluate(items)) == n + 2
    page.reload()
    assert len(page.evaluate(items)) == n + 2

    # Answer, save the file, and print.
    page.goto(BASE + 'design.html#budget')
    check(page)
    page.locator('#tab-turnin').click()
    page.locator('#who').fill('Test Student')
    page.locator('#ana').fill('A cylinder can fall. <b>Chain it.</b>')
    page.locator('#pro').fill('I checked twice.')
    with page.expect_download() as d:
        page.locator('[data-do=submit]').click()
    work = tmp / d.value.suggested_filename
    d.value.save_as(work)
    assert work.name == 'test-student-budget-cut.json' and json.loads(work.read_text('utf8'))['kind'] == 'frostline-lab'
    page.evaluate('window.print=()=>{}')
    page.locator('#pane [data-do=print]').click()
    pdf = page.pdf(format='Letter')
    assert pdf[:4] == b'%PDF' and 1 <= len(re.findall(rb'/Type\s*/Page\b', pdf)) <= 4
    if SHOTS:
        (SHOTS / 'st_report.pdf').write_bytes(pdf)

    # An instructor opens the file, scores it and saves it.
    teacher = fresh()
    teacher.goto(BASE + 'design.html#sandbox')
    teacher.locator('#file').set_input_files(str(work))
    teacher.locator('#pane').get_by_text('Test Student').first.wait_for()
    assert 'Test Student' in teacher.locator('#pane').inner_text() and '<b>Chain it.</b>' in teacher.locator('#pane').inner_text()
    for part, level in (('analysis', 4), ('process', 3), ('accuracy', 2)):
        teacher.locator(f'[data-score={part}][value="{level}"]').check()
    assert '80 of 100' in teacher.locator('.score').inner_text()
    teacher.locator('#fb').fill('Good reasoning.')
    shot(teacher, '5_grade')
    with teacher.expect_download() as d:
        teacher.locator('[data-do=savefb]').click()
    graded = tmp / 'graded.json'
    d.value.save_as(graded)
    assert json.loads(graded.read_text('utf8'))['total'] == 80

    # The instructor turns a room into a challenge and shares the link.
    teacher.locator('[data-do=leave]').click()
    teacher.locator('#menuBtn').click()
    teacher.locator('[data-do=setup]').click()
    teacher.locator('#s-title').fill('Night section')
    teacher.locator('#s-brief').fill('Make room for 20 students.')
    teacher.locator('[data-do=goal]').click()
    shot(teacher, '6_setup')
    teacher.locator('[data-do=link]').click()
    teacher.wait_for_timeout(300)
    link = teacher.evaluate('navigator.clipboard.readText()')
    assert link.startswith(BASE + 'design.html#c=') and len(link) < 8000, len(link)
    student = fresh()
    student.goto(link)
    assert student.locator('#title').inner_text() == 'Night section' and 'Make room for 20 students.' in student.locator('#pane').inner_text()
    assert len(student.evaluate(items)) == len(teacher.evaluate(items))

    # Files from strangers cannot run code or break the room.
    bad = student.evaluate('studio.asChallenge()')
    bad['challenge'].update(title='<img src=x onerror=window.pwned=1>', brief='<script>window.pwned=1</script>', hints=['<img src=x onerror=window.pwned=1>'])
    bad['challenge']['items'] += [['station', 1e9, 'x', 45, {'bench': '"><img src=x onerror=window.pwned=1>'}], ['nothing', 1, 1], None]
    (tmp / 'bad.json').write_text(json.dumps(bad), 'utf8')
    student.locator('#file').set_input_files(str(tmp / 'bad.json'))
    student.wait_for_timeout(300)
    assert student.evaluate('window.pwned') is None and student.locator('#title').inner_text().startswith('<img')
    assert student.evaluate('studio.state.S.items.every(i=>isFinite(i.x)&&isFinite(i.y)&&i.x<=studio.state.S.room.w)')
    (tmp / 'junk.json').write_text('{"a":1}', 'utf8')
    student.locator('#file').set_input_files(str(tmp / 'junk.json'))

    # 3D: overhead, standing, seated and the picture.
    page.goto(BASE + 'design.html#sandbox')
    page.locator('[data-mode="3d"]').click()
    page.wait_for_timeout(900)
    shot(page, '7_3d')
    for eye in ('stand', 'sit', 'orbit'):
        page.locator(f'[data-eye={eye}]').click()
        page.wait_for_timeout(400)
        shot(page, '8_' + eye)
    page.locator('#menuBtn').click()
    with page.expect_download() as d:
        page.locator('[data-do=picture]').click()
    d.value.save_as(tmp / 'lab.png')
    assert (tmp / 'lab.png').stat().st_size > 100_000
    page.locator('[data-mode=plan]').click()

    # A phone can add, move, check and read results without side scrolling.
    phone = fresh(390, 844, has_touch=True, is_mobile=True)
    phone.goto(BASE + 'design.html')
    shot(phone, '9_phone_choose')
    phone.locator('[data-open=accommodate]').tap()
    assert phone.evaluate('document.documentElement.scrollWidth') <= 390
    shot(phone, '9_phone_brief')
    n = len(phone.evaluate(items))
    phone.locator('#tab-add').tap()
    shot(phone, '9_phone_add')
    phone.locator('[data-add=table]').tap()
    assert len(phone.evaluate(items)) == n + 1
    phone.locator('#check').tap()
    phone.wait_for_function('studio.state.R')
    phone.wait_for_timeout(200)
    shot(phone, '9_phone_results')
    phone.locator('[data-mode="3d"]').tap()
    phone.wait_for_timeout(900)
    shot(phone, '9_phone_3d')

    assert not errors, errors
    assert not outside, outside
    browser.close()
print('Lab Design Studio passed in the browser: challenges, editing, turning in, grading, sharing, hostile files, 3D, print and phone.')
