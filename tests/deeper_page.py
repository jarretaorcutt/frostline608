"""Reads the Go deeper panel and its printable page the way a visitor would.

Serve the site folder, then run:  python tests/deeper_page.py http://127.0.0.1:8111/
It opens every part of every chapter, checks that each claim can show its source, and tries the keyboard, a phone and a page with no JavaScript.
The words themselves are checked by tests/deeper.js.
"""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
DATA = json.loads((Path(__file__).resolve().parents[1] / 'src/deeper/data-center.json').read_text(encoding='utf-8'))
PARTS = ('worry', 'science', 'good', 'limits', 'law', 'ask')


def launch(p):
    try:
        return p.chromium.launch(channel='chrome')
    except Exception:
        return p.chromium.launch()


with sync_playwright() as p:
    browser = launch(p)
    errors, outside = [], []
    context = browser.new_context(viewport={'width': 1280, 'height': 800}, reduced_motion='reduce')
    page = context.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.on('request', lambda r: outside.append(r.url) if not r.url.startswith((BASE, 'data:', 'blob:')) else None)

    # The printable page: every chapter, every claim numbered to a source that is on the page.
    page.goto(BASE + 'data-center.html')
    assert page.locator('h1').count() == 1
    for c in DATA['chapters']:
        assert page.locator(f'section#{c["key"]} h2').inner_text() == c['title'], c['key']
        assert page.locator(f'section#{c["key"]} li').count() == sum(len(c[k]) for k in ('science', 'good', 'limits', 'law')), c['key']
    bad = page.evaluate('[...document.querySelectorAll("sup a,.toc a")].filter(a=>!document.querySelector(a.getAttribute("href"))).length')
    assert not bad, f'{bad} links on the page go nowhere'
    refs = page.evaluate('[...document.querySelectorAll(".refs li a")].map(a=>a.href)')
    assert refs and all(u.startswith('http') for u in refs) and len(set(refs)) == len(refs), 'sources'
    assert page.locator('#checklist li').count() == len(DATA['checklist']) and page.locator('#ask li').count() == sum(len(c['ask']) for c in DATA['chapters'])

    # The panel, on a plain host so this runs without the 3D picture.
    page.add_style_tag(url=BASE + 'system/deeper.css')
    page.evaluate('document.body.innerHTML=\'<button id="from">Go deeper</button><div id="host" style="position:fixed;inset:0;left:200px;overflow:hidden"></div>\'')
    page.add_script_tag(url=BASE + 'system/deeper.data.js')
    page.add_script_tag(url=BASE + 'system/deeper.js')
    page.evaluate('''()=>{window.seen=[];window.tried=[];window.shut=0;const b=document.getElementById('from');
      b.onclick=()=>Deeper.open(null,{host:document.getElementById('host'),onshow:s=>seen.push(s),ontry:(k,c)=>tried.push([c,k]),onclose:()=>shut++})}''')
    page.locator('#from').click()
    assert page.locator('.dp-all button').count() == len(DATA['chapters'])
    page.locator('.dp-all button').first.click()
    for c in DATA['chapters']:
        for part in PARTS:
            where = f'{c["key"]}/{part}'
            assert page.locator('.dp-title').inner_text() == c['title'], where
            assert page.evaluate('[seen.at(-1).key,seen.at(-1).tab]') == [c['key'], part], where
            assert len(page.locator('.dp-part').inner_text()) > 80, where
            want = {'worry': 2, 'ask': 0}.get(part, len(c.get(part, [])))
            assert page.locator('.dp-claim').count() == want, where
            for claim in page.locator('.dp-claim').all():
                assert claim.locator('.dp-cite').count(), (where, 'a claim shows no source')
                claim.locator('.dp-cite').first.click()
                assert claim.locator('.dp-source a').get_attribute('href').startswith('http'), where
                claim.locator('.dp-cite').first.click()
                assert claim.locator('.dp-source').is_hidden(), where
            if part == 'good':
                page.locator('.dp-try .dp-go').click()
                assert page.evaluate('tried.at(-1)') == [c['key'], [c['try'], *(c.get('tryAlso') or [])]], where
            page.locator('.dp-foot .dp-go').click()
    assert page.locator('.dp-title').inner_text() == DATA['chapters'][0]['title'], 'the last chapter leads back to the first'

    # Keyboard: arrows move along the tabs, Escape closes and hands the focus back.
    page.locator('.dp-tab[aria-selected=true]').focus()
    page.keyboard.press('ArrowRight')
    assert page.evaluate('document.activeElement.textContent') == 'What we know'
    page.keyboard.press('Escape')
    assert page.locator('.dp').count() == 0 and page.evaluate('[document.activeElement.id,shut]') == ['from', 1]
    page.locator('#from').click()
    assert page.locator('.dp-all button.read').count() == len(DATA['chapters']), 'chapters read are not marked'

    # Phones: the panel leaves room for the picture and nothing runs off the side.
    for width in (390, 320):
        page.set_viewport_size({'width': width, 'height': 740})
        page.evaluate('document.getElementById("host").style.left=0')
        for part in ('worry', 'law'):
            page.evaluate(f'Deeper.now.go("noise","{part}")')
            box = page.locator('.dp').bounding_box()
            assert box['height'] <= 740 * .66 and box['x'] >= 0 and box['x'] + box['width'] <= width + 1, (width, box)
            assert page.evaluate('document.querySelector(".dp-body").scrollWidth<=document.querySelector(".dp-body").clientWidth'), (width, part)
            assert page.locator('.dp-shut').is_visible() and page.locator('.dp-foot .dp-go').is_visible(), width
    for width in (768, 360, 320):
        page.set_viewport_size({'width': width, 'height': 740})
        page.goto(BASE + 'data-center.html')
        assert page.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0, (width, 'the page scrolls sideways')

    plain = browser.new_context(java_script_enabled=False).new_page()
    plain.goto(BASE + 'data-center.html')
    assert plain.locator('section').count() == len(DATA['chapters']) + 4
    assert not errors, errors
    assert not outside, outside[:3]
    browser.close()
print(f'Go deeper: {len(DATA["chapters"])} chapters, {len(refs)} sources, panel, keyboard, phone and print page all work.')
