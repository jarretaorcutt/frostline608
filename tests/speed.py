"""How fast do the 3D lessons draw on this computer?

    python tests/speed.py --out NAME.csv

It starts its own server and its own Chrome window, needs nobody, takes ten minutes at most and ends with a short table. Needs Playwright for Python and Chrome. Plug a laptop in and close other programs first.
Two kinds of row:
  visit   the page picks its own quality, the screen keeps its rhythm: what a visitor gets. The camera turns for --warm seconds, then the clock runs for five.
  parts   one quality level is held and the screen's rhythm is off: what each part of a frame costs the graphics chip, in thousandths of a second.
Other uses:
  --kind visit|parts   --only cycle,heat   --q 3   --size 1366x768   --against FOLDER (the same rows from another copy of the site, turn about)
"""
import argparse, csv, functools, http.server, sys, tempfile, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EIGHT = 'cycle superheat chillers heat recovery vehicles walk-ins a2l bench'.split()
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('--out', default='speed.csv'); ap.add_argument('--kind', default='visit,parts'); ap.add_argument('--only', default='')
ap.add_argument('--q', default='3'); ap.add_argument('--size', default='1920x1080'); ap.add_argument('--against', default='')
ap.add_argument('--warm', type=float, default=0); ap.add_argument('--rounds', type=int, default=1); ap.add_argument('--show', action='store_true', help='keep the window on the screen')
A = ap.parse_args()
lessons = sorted(p.stem for p in (ROOT / 'course' / 'play').glob('*.js'))


class Pages(http.server.SimpleHTTPRequestHandler):
    """This copy of the site at /, and the other copy at /other/."""
    def translate_path(self, path):
        other = path.startswith('/other/')
        self.directory = str(Path(A.against).resolve() if other else ROOT)
        return super().translate_path(path[6:] if other else path)
    def log_message(self, *a): pass
    def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()


class Server(http.server.ThreadingHTTPServer): request_queue_size = 128


server = Server(('127.0.0.1', 0), Pages); threading.Thread(target=server.serve_forever, daemon=True).start()
SITE = f'http://127.0.0.1:{server.server_port}/'
FLAGS = ['--ignore-gpu-blocklist', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion']
try:
    import ctypes; ctypes.windll.kernel32.SetThreadExecutionState(0x80000003)   # keep the screen awake while this runs
except Exception: pass
def ticks():
    """Idle and total time of the whole processor, to spot a row that something else on the computer spoiled. Windows only."""
    try:
        v = [ctypes.c_ulonglong() for _ in range(3)]; ctypes.windll.kernel32.GetSystemTimes(*map(ctypes.byref, v)); return v[0].value, v[1].value + v[2].value
    except Exception: return 0, 0
rows = []; t00 = time.time()
with sync_playwright() as p:
    for size in A.size.split(','):
        w, h = map(int, size.split('x')); phone = w < 500
        for kind in A.kind.split(','):
            free = ['--disable-gpu-vsync', '--disable-frame-rate-limit'] if kind == 'parts' else []
            with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prof:
                ctx = p.chromium.launch_persistent_context(prof, channel='chrome', headless=False, args=FLAGS + free, viewport={'width': w, 'height': h}, device_scale_factor=3 if phone else 1, is_mobile=phone, has_touch=phone)
                page = ctx.pages[0]; bad = []
                page.on('pageerror', lambda e: bad.append(str(e)[:120])); page.on('console', lambda m: bad.append(m.text[:300]) if m.type == 'error' else None)
                if not A.show:   # beside the screen, where nobody touches it. It draws at the same speed there
                    c = ctx.new_cdp_session(page); c.send('Browser.setWindowBounds', {'windowId': c.send('Browser.getWindowForTarget')['windowId'], 'bounds': {'left': -4000, 'top': 0}})
                page.goto(SITE + 'tests/speed.html'); print(page.evaluate('chip()'), size, kind, flush=True)
                names = A.only.split(',') if A.only else lessons if kind == 'visit' else EIGHT
                turn = 0; page.evaluate("measure({url:'/course/boilers.html',q:'3',warm:4,secs:1})")   # the first page pays for Chrome's own start, so it does not count
                for r in range(A.rounds):
                    for n in names:
                        for q in (A.q.split(',') if kind == 'parts' else [None]):
                            turn += 1
                            for who in (['after', 'before'][::1 if turn % 2 else -1] if A.against else ['']):   # turn about, because the second one finds its shaders ready
                                bad.clear(); o = {'name': n, 'url': ('/other/' if who == 'before' else '/') + ('bench.html' if n == 'bench' else f'course/{n}.html'), 'warm': A.warm or (3 if kind == 'parts' else 9), 'secs': 3 if kind == 'parts' else 5}
                                if q is not None: o.update(q=q, parts=2.5)
                                i0, a0 = ticks()
                                try: row = page.evaluate('o=>measure(o)', o)
                                except Exception as e: row = {'page': n, 'error': str(e)[:150]}
                                i1, a1 = ticks(); row['processor_busy'] = round(100 * (1 - (i1 - i0) / (a1 - a0))) if a1 > a0 else ''
                                if bad: row['error'] = (row.get('error', '') + ' ' + ' | '.join(dict.fromkeys(bad))).strip()
                                row = {'kind': kind, 'window': size, 'who': who, **row}; rows.append(row)
                                print(' '.join(f'{k}={v}' for k, v in row.items() if k not in ('kind', 'window', 'meshes', 'triangles', 'size', 'q', 'timed') and v != ''), flush=True)
                ctx.close()
cols = list(dict.fromkeys(k for r in rows for k in r)); Path(A.out).parent.mkdir(parents=True, exist_ok=True)
with open(A.out, 'w', newline='', encoding='utf-8') as f: W = csv.DictWriter(f, cols); W.writeheader(); W.writerows(rows)
print(f'\n{len(rows)} rows in {A.out}, {time.time() - t00:.0f} s')
for size in A.size.split(','):
    for who in dict.fromkeys(r['who'] for r in rows):
        v = [r for r in rows if r['kind'] == 'visit' and r['window'] == size and r['who'] == who and 'fps' in r]
        if v: print(f"{size} {who} visit: {sum(r['level'] >= 2 and r['sharp'] >= .75 and r['fps'] >= 50 for r in v)} of {len(v)} hold level 2 or better, sharp .75 or better, 50 fps or more. Level 3 at 50 or more: {sum(r['level'] >= 3 and r['fps'] >= 50 for r in v)}. Middle fps {sorted(r['fps'] for r in v)[len(v) // 2]}. Errors: {sum('error' in r for r in v)}")
        for q in A.q.split(','):
            v = [r for r in rows if r['kind'] == 'parts' and r['window'] == size and r['who'] == who and r.get('q') == q and 'gpu' in r]
            if v: print(f'{size} {who} level {q}: ' + '  '.join(f"{k} {sum(r.get(k, 0) for r in v) / len(v):.2f}" for k in ('fps', 'gpu', 'shadow', 'mirror', 'main', 'shade', 'glow', 'edge', 'last', 'outline', 'js_ms')))
