"""The lab sheets in a browser (lab-sheets.html).

Serve the site folder, then run:  python tests/sheets_page.py http://127.0.0.1:8111/ [page paper work plain]
  page    from a wide window to a small phone: no sideways scrolling, every picture there, the numbers inside it
  paper   every sheet prints on one side of letter paper: blank, with numbers, and the teacher's page. Printing them all gives one page each
  work    readings go into the sums, a wrong answer is noticed, a right one is too, and it is all still there the next day
  plain   without its script the page still shows and prints every sheet
"""
import re
import sys
import zlib
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = next((a for a in sys.argv[1:] if '://' in a), 'http://127.0.0.1:8111/')
PARTS = [a for a in sys.argv[1:] if '://' not in a] or ['page', 'paper', 'work', 'plain']
SLUGS = re.findall(r'<article class="lab" id="([\w-]+)"', (ROOT / 'lab-sheets.html').read_text('utf8'))
bad = checks = 0


def check(ok, what, more=''):
    global bad, checks
    checks += 1
    if not ok:
        bad += 1
        print('FAIL', what, more, flush=True)


def launch(p):
    try:
        return p.chromium.launch(channel='chrome')
    except Exception:
        return p.chromium.launch()


def visitor(b, w=1366, h=768, **more):
    c = b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce', **more)
    g = c.new_page()
    g.on('pageerror', lambda e: check(False, 'no script error', str(e)[:300]))
    g.on('console', lambda m: check(False, 'nothing in the console', m.text[:200]) if m.type == 'error' and 'favicon' not in m.text else None)
    return g


def go(g, slug):
    g.goto(BASE + 'lab-sheets.html#' + slug)
    g.wait_for_selector(f'#{slug}.now')


# Every reading gets a number. A reading without a unit is a word.
FILL = '''([slug, long]) => { const l = document.getElementById(slug), set = (f, v) => { f.value = v; f.dispatchEvent(new Event('input', {bubbles: true})) };
 [...l.querySelectorAll('.do input')].forEach((f, i) => set(f, f.inputMode === 'decimal' ? String(12 + 7 * i) : 'R-410A'));
 if (long) { l.querySelectorAll('.res input').forEach(f => set(f, '888')); l.querySelectorAll('textarea').forEach(f => set(f, 'The path stops at the open switch, so all of the push sits there and the coil gets none of it.')); l.querySelectorAll('.can input').forEach(f => f.click());
  l.querySelectorAll('.who input').forEach((f, i) => set(f, ['Sample Student', '12/25/2026', 'Example 24ABC636'][i])) } }'''


def pages(pdf):
    """How many pages a PDF has, without another tool: each page is an object of its own."""
    n = len(re.findall(rb'/Type\s*/Page\b', pdf))
    for m in re.finditer(rb'stream\r?\n(.*?)endstream', pdf, re.S):
        try:
            n += len(re.findall(rb'/Type\s*/Page\b', zlib.decompress(m[1])))
        except zlib.error:
            pass
    return n


def page(b):
    for w, h in ((1920, 1080), (1366, 768), (1024, 768), (768, 1024), (390, 844), (320, 640)):
        g = visitor(b, w, h)
        for slug in SLUGS:
            go(g, slug)
            g.evaluate("() => Promise.all([...document.querySelectorAll('.lab.now img')].map(i => { i.loading = 'eager'; return i.decode() }))")
            check(g.evaluate('document.documentElement.scrollWidth') <= w, f'{slug} at {w}: nothing hangs over the side', g.evaluate('document.documentElement.scrollWidth'))
            r = g.evaluate('''() => { const l = document.querySelector('.lab.now'), i = l.querySelector('figure img'), p = i.getBoundingClientRect(), sheet = l.querySelector('.pp').getBoundingClientRect();
              return {pic: i.naturalWidth > 0 && p.width > 200, dots: [...l.querySelectorAll('figure b')].every(d => { const q = d.getBoundingClientRect(); return q.left >= p.left - 3 && q.right <= p.right + 3 && q.top >= p.top - 3 && q.bottom <= p.bottom + 3 }),
                out: [...l.querySelectorAll('.pp:not(.key) input, .pp:not(.key) p, .pp:not(.key) li')].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.right > sheet.right + 1 || q.left < sheet.left - 1) }).length,
                shown: [...document.querySelectorAll('.lab')].filter(x => x.offsetParent).length, on: document.querySelector('.labPick [aria-current]').getAttribute('href'), odd: [...document.querySelectorAll('.labDo [hidden]')].filter(x => x.offsetParent).length} }''')
            check(r['pic'], f'{slug} at {w}: the picture is there')
            check(r['dots'], f'{slug} at {w}: the numbers stand inside the picture')
            check(r['out'] == 0, f'{slug} at {w}: everything stays on the paper', r['out'])
            check(r['shown'] == 1 and r['on'] == '#' + slug, f'{slug} at {w}: one sheet at a time, and the list says which', r)
            check(r['odd'] == 0, f'{slug} at {w}: a button that has nothing to do is hidden')
            top = g.evaluate("() => { const b = document.querySelector('.labDo').getBoundingClientRect(), h = document.querySelector('.mn').getBoundingClientRect(); return [b.top - h.bottom, innerHeight - b.top] }")
            check(w < 600 or top[0] > -2 and top[1] > 60, f'{slug} at {w}: a link to a sheet lands where its buttons can be seen', top)
            sight = g.evaluate("() => { const n = document.querySelector('.labPick'), a = n.querySelector('[aria-current]'), p = n.getBoundingClientRect(), q = a.getBoundingClientRect(); return n.scrollHeight <= n.clientHeight + 4 || q.top >= p.top - 1 && q.bottom <= p.bottom + 1 }")
            check(sight, f'{slug} at {w}: the chosen sheet is in sight in the list')
        small = g.evaluate('''async () => { const a = [...document.querySelectorAll('.labPick a')], bad = [];
          for (const l of a) { const i = l.querySelector('img'), b = l.querySelector('b'); i.loading = 'eager'; await i.decode().catch(() => {}); const p = l.getBoundingClientRect(), q = i.getBoundingClientRect(), t = b.getBoundingClientRect(); if (!i.naturalWidth || q.right > t.left || q.top < p.top - 1 || q.bottom > p.bottom + 1 || t.right > p.right + 1) bad.push(l.hash) }
          return [a.length, bad] }''')
        check(small == [len(SLUGS), []], f'at {w}: every sheet in the list has its small picture, beside its name', small)
        back = g.locator('.labDo .back')
        check(back.is_visible() == (w <= 980), f'at {w}: a way back to the list only where the list is above the sheet')
        if w <= 980:
            back.click()
            g.wait_for_timeout(150)
            r = g.evaluate("() => { const n = document.querySelector('.labPick').getBoundingClientRect(); return [Math.round(n.top), innerHeight, document.activeElement === document.querySelector('.labPick [aria-current]')] }")
            check(-5 < r[0] < r[1] / 2 and r[2], f'at {w}: it leads to the top of the list', r)
        g.context.close()


def paper(b):
    g = visitor(b, 720, 960)
    for slug in SLUGS:
        go(g, slug)
        g.evaluate(FILL, [slug, True])
        g.evaluate("() => Promise.all([...document.querySelectorAll('.lab.now img')].map(i => { i.loading = 'eager'; return i.decode() }))")
        for kind in ('blank', 'mine', 'key'):
            g.evaluate("k => { document.body.className = document.body.className.replace(/ ?pr-\\w+/g, '') + ' pr-' + k }", kind)
            n = pages(g.pdf(prefer_css_page_size=True))
            check(n == 1, f'{slug}, {kind}: one page', n)
            g.emulate_media(media='print')
            r = g.evaluate('''k => { const l = document.querySelector('.lab.now'), one = l.querySelector(k === 'key' ? '.pp.key' : '.pp');
              return {w: one.scrollWidth - one.clientWidth, blank: k === 'blank' ? getComputedStyle(l.querySelector('.do input')).color : '', seen: [...document.querySelectorAll('.mn, .siteFoot, .labPick, .labDo')].filter(e => e.offsetParent).length, by: one.querySelector('footer').textContent.includes('Jarret Orcutt')} }''', kind)
            g.emulate_media(media='null')
            check(r['w'] <= 1, f'{slug}, {kind}: nothing is cut off at the side', r['w'])
            check(r['seen'] == 0, f'{slug}, {kind}: only the sheet is on the paper')
            check(r['by'], f'{slug}, {kind}: it says who made it')
            check(kind != 'blank' or r['blank'].replace(' ', '') in ('rgba(0,0,0,0)', 'transparent'), f'{slug}: a blank one shows no numbers', r['blank'])
        # The longest remark under every step and every sum: the print gets smaller, and it stays one page.
        size = g.evaluate("""() => { const l = document.querySelector('.lab.now'); l.querySelectorAll('.do input, .res input').forEach(f => { f.value = f.inputMode === 'decimal' ? '0' : 'R-410A'; f.dispatchEvent(new Event('input', {bubbles: true})) });
          let n = 0; for (const li of l.querySelectorAll('[data-see]')) { const o = li.querySelector('.see'), t = JSON.parse(li.dataset.see).map(x => x[x.length - 1]).sort((a, b) => b.length - a.length)[0]; if (o && t) { o.textContent = t; o.className = 'see odd'; n++ } }
          const by = getComputedStyle(l).getPropertyValue('--small'); l.style.setProperty('--small', n > 1 ? Math.max(.86, 1 - .014 * n) : 1); document.body.className = document.body.className.replace(/ ?pr-\\w+/g, '') + ' pr-mine'; return by }""")
        n = pages(g.pdf(prefer_css_page_size=True))
        check(n == 1 and float(size) <= 1, f'{slug}, every remark at once: one page', f'{n} pages, size {size}')
    g.evaluate("() => { document.body.className = document.body.className.replace(/ ?pr-\\w+/g, '') }")
    # The buttons themselves: what they ask the printer for.
    g.evaluate("() => { window.printed = []; window.print = () => { printed.push(document.body.className.match(/pr-\\w+/g).join(' ') + ' ' + [...document.querySelectorAll('.lab.now img')].every(i => i.complete && i.naturalWidth)); dispatchEvent(new Event('afterprint')) } }")
    for do, want in (('blank', 'pr-blank true'), ('mine', 'pr-mine true'), ('all', 'pr-all pr-blank true')):
        g.click(f'[data-do="{do}"]')
        g.wait_for_function('n => printed.length === n', arg=['blank', 'mine', 'all'].index(do) + 1)
        check(g.evaluate('printed.at(-1)') == want, f'the button {do} prints that', g.evaluate('printed.at(-1)'))
        check('pr-' not in g.evaluate('document.body.className'), 'and afterward the page is as before')
    g.click('[data-do="key"]')
    check(g.is_visible('.lab.now .key') and not g.evaluate('printed.length > 3'), 'the first press shows the page for the teacher')
    g.click('[data-do="key"]')
    g.wait_for_function('printed.length === 4')
    check(g.evaluate('printed.at(-1)') == 'pr-key true', 'the second one prints it')
    g.evaluate("() => { document.body.classList.add('pr-all', 'pr-blank') }")
    n = pages(g.pdf(prefer_css_page_size=True))
    check(n == len(SLUGS), 'all of them: one page each', f'{n} pages for {len(SLUGS)} sheets')
    g.context.close()


def work(b):
    g = visitor(b)
    for slug in SLUGS:
        go(g, slug)
        check(g.is_hidden('[data-do="mine"]') and g.is_hidden('[data-do="clear"]'), f'{slug}: nothing to clear yet')
        g.evaluate(FILL, [slug, False])
        sums = g.evaluate('''s => { const l = document.getElementById(s), get = k => LabSheets.num(l.querySelector(`input[data-k="${k}"]`).value);
          return [...l.querySelectorAll('[data-of]')].map(li => ({key: li.querySelector('.res input').dataset.k, want: LabSheets.show(LabSheets.work(li.dataset.of, get), +li.dataset.dp), empty: [...li.querySelectorAll('.v u')].filter(u => !u.textContent).length, says: JSON.parse(li.dataset.see).map(r => r[1])})) }''', slug)
        for s in sums:
            box, says = f'#{slug} [data-k="{s["key"]}"]', f'#{slug} li:has([data-k="{s["key"]}"]) .see'
            check(s['empty'] == 0, f'{slug}, {s["key"]}: the readings stand in the sum')
            g.fill(box, '98765')
            check('Look again' in g.inner_text(says) and s['want'] in g.inner_text(says), f'{slug}, {s["key"]}: a wrong answer is noticed', g.inner_text(says))
            g.fill(box, s['want'])
            check(g.inner_text(says) in ['That is right.', *s['says']], f'{slug}, {s["key"]}: a right one is too', [s['want'], g.inner_text(says)])
        g.fill(f'#{slug} .do input >> nth=0', '')
        first = g.evaluate("s => document.querySelector('#' + s + ' .do input').dataset.k", slug)
        check(g.evaluate("([s, k]) => [...document.querySelectorAll('#' + s + ' [data-v=\"' + k + '\"] u')].every(u => !u.textContent)", [slug, first]), f'{slug}: a reading taken out leaves the sums')
        g.fill(f'#{slug} textarea >> nth=0', 'My own words')
    # The name is asked for once. Everything stays for the next day, and goes when somebody clears it.
    one, two = SLUGS[0], SLUGS[-1]
    go(g, one)
    g.fill(f'#{one} [data-k="name"]', 'Sample Student')
    check(g.input_value(f'#{two} [data-k="name"]') == 'Sample Student', 'the name goes on every sheet')
    g.reload()
    g.wait_for_selector(f'#{one}.now')
    check(g.input_value(f'#{one} textarea >> nth=0') == 'My own words' and g.input_value(f'#{one} [data-k="name"]') == 'Sample Student', 'it is all still there after the page was closed')
    g.click('[data-do="clear"]')
    check(g.input_value(f'#{one} textarea >> nth=0') == '' and g.input_value(f'#{one} [data-k="name"]') == 'Sample Student', 'clearing takes the readings of this sheet and leaves the name')
    check(g.input_value(f'#{two} textarea >> nth=0') == 'My own words', 'and leaves the other sheets')
    check(g.evaluate("document.activeElement.dataset.do") == 'undo', 'the way back is right there')
    g.keyboard.press('Enter')
    check(g.input_value(f'#{one} textarea >> nth=0') == 'My own words', 'and brings it all back')
    # By keyboard: from the list to the sheet.
    g.focus(f'.labPick a[href="#{two}"]')
    g.keyboard.press('Enter')
    g.wait_for_selector(f'#{two}.now')
    check(g.evaluate('document.activeElement.id') == two + '-t', 'the focus goes to the sheet', g.evaluate('document.activeElement.id'))
    g.context.close()


def plain(b):
    g = visitor(b, java_script_enabled=False)
    g.goto(BASE + 'lab-sheets.html')
    for slug in SLUGS:
        check(g.locator(f'#{slug} .pp').count() == 2 and all(x.is_visible() for x in g.locator(f'#{slug} .pp').all()), f'{slug}: both pages can be read without the script')
    check(g.locator('.labDo').is_hidden(), 'no buttons that do nothing')
    n = pages(g.pdf(prefer_css_page_size=True))
    check(n == 2 * len(SLUGS), 'the printer gets every page', f'{n} pages')
    g.context.close()


with sync_playwright() as p:
    b = launch(p)
    for name in PARTS:
        {'page': page, 'paper': paper, 'work': work, 'plain': plain}[name](b)
    b.close()
print(f'{checks} checks, {bad} failed' if bad else f'All {checks} checks passed ({", ".join(PARTS)}).')
sys.exit(1 if bad else 0)
