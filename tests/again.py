"""Look back at a step, and cut an answer short: python3 tests/again.py URL SLUG [SLUG ...]

A student may press Go deeper while an answer is still playing out. The answer then comes to its end at once, and the reason stands complete.
A student may also go back to a step they answered. The machine does it all again out of sight, and the step stands as it did, with its reason and its buttons.
This goes through every step of a lesson and checks both. Nothing is drawn, so it is quick."""
import sys
from playwright.sync_api import sync_playwright

LOOK = '''()=>{const q=s=>document.querySelector(s);return{why:q('.play-body .why')?.innerText||'',ask:!!q('.play-body .task:not([hidden])'),again:q('.play-foot .auto')?.innerText||'',busy:!!Rig.current.busy,bad:[...document.querySelectorAll('.play-body,.play-reads')].map(e=>e.innerText).join(' ').match(/undefined|NaN|\\[object/)?.[0]||''}}'''


def look(page, slug):
    page.goto(sys.argv[1].rstrip('/') + f'/course/{slug}.html?rigq=-2&rush')
    page.wait_for_function('window.Rig&&Rig.current&&Rig.current.api', timeout=90000)
    n, asks = page.evaluate('[Rig.current.L.stops.length,Rig.current.L.stops.map(s=>["pick","order","ask","slide","turn","place"].some(k=>s[k]))]')
    wrong = []
    for i in range(n):
        name = page.evaluate(f'Rig.current.L.stops[{i}].title')
        page.evaluate(f'Rig.current.api.go({i})')
        page.wait_for_function('!Rig.current.rig.flying', timeout=30000)
        if not asks[i]:
            continue
        page.evaluate('void Rig.current.api.right()')
        page.wait_for_function(f'Rig.current.api.score[{i}]!==null', timeout=30000)
        page.wait_for_timeout(120)
        done = page.evaluate('async()=>{const t=performance.now(),ok=await Rig.current.api.settle();return[ok,Math.round(performance.now()-t)]}')
        now = page.evaluate(LOOK)
        if not done[0] or now['busy']:
            wrong.append(f'{i + 1} {name}: the answer did not come to its end ({done[1]} ms)')
        if 'Watch the machine' in now['why'] or now['bad']:
            wrong.append(f'{i + 1} {name}: the reason is not all there: {now["bad"] or now["why"][:60]}')
        first = now['why']
        page.evaluate(f'Rig.current.api.go({(i + 1) % n if i + 1 < n else 0})')
        page.wait_for_timeout(60)
        page.evaluate(f'Rig.current.api.go({i})')
        page.wait_for_function('!Rig.current.rig.flying', timeout=30000)
        page.wait_for_timeout(500)
        now = page.evaluate(LOOK)
        if now['ask'] or not now['why']:
            wrong.append(f'{i + 1} {name}: it asks again instead of showing the answer')
        elif now['why'] != first:
            wrong.append(f'{i + 1} {name}: another reason than before. First: {first[-90:]!r} Now: {now["why"][-90:]!r}')
        if now['bad']:
            wrong.append(f'{i + 1} {name}: {now["bad"]} on the card')
    return wrong


if __name__ == '__main__':
    with sync_playwright() as p:
        gl = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
        try:
            b = p.chromium.launch(channel='chrome', args=gl)
        except Exception:
            b = p.chromium.launch(args=gl)
        out = 0
        for slug in sys.argv[2:]:
            page, errors = b.new_page(viewport={'width': 1280, 'height': 800}), []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text[:200]) if m.type == 'error' else None)
            wrong = look(page, slug) + [f'error: {e}' for e in errors]
            print(f'{slug}: ' + ('ok' if not wrong else f'{len(wrong)} to look at'))
            for w in wrong:
                print('   ' + w)
            out += len(wrong)
            page.close()
        b.close()
    sys.exit(1 if out else 0)
