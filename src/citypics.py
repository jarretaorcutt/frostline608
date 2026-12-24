"""Takes the still pictures of the town for the menu. Run it again whenever a place in the town changes.

Serve the site folder, then run:  python src/citypics.py http://127.0.0.1:8111/ [name ...] [--to=folder]
Or without a server:              python src/citypics.py file:///path/to/the/site/
Needs Playwright for Python, Chrome and Pillow.

assets/city.webp         1366 by 621, 220 KB at most: what stands in the menu until the living town takes over
assets/city-phone.webp   780 by 600, 120 KB at most: the same for a phone
assets/city-strip.webp   1366 by 407, 160 KB at most: for a wide, flat box on a computer without WebGL
assets/home-library.webp 1400 by 900, 140 KB at most: the library, for its card on the front page
The cameras are in city.js (STILLS). There are no words and no student in these pictures, so they are the same in every language and for everybody.
"""
import io
import sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PICTURES = {'desk': ('city.webp', 1366, 621, 1366, 220), 'phone': ('city-phone.webp', 390, 300, 780, 120), 'strip': ('city-strip.webp', 1366, 407, 1366, 160)}
CLOSE = {'library': ('home-library.webp', 1400, 900, 1400, 140, '-258,14,60,34,11,185,42,.05')}   # one building from nearby, for a card on the front page


def save(pic, file, limit):
    for quality in range(88, 30, -3):
        buf = io.BytesIO()
        pic.save(buf, 'WEBP', quality=quality, method=6)
        if buf.tell() <= limit * 1024:
            break
    file.write_bytes(buf.getvalue())
    print(f'{file.name}  {pic.width} by {pic.height}  {round(buf.tell() / 1024)} KB  quality {quality}')


def main():
    base = next((a for a in sys.argv[1:] if a.startswith(('http', 'file:'))), 'http://127.0.0.1:8111/').rstrip('/') + '/'
    out = Path(next((a[5:] for a in sys.argv[1:] if a.startswith('--to=')), ROOT / 'assets'))
    out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        only = [x for x in sys.argv[1:] if x in PICTURES or x in CLOSE]
        for name, (file, w, h, wide, limit, *eye) in {**PICTURES, **CLOSE}.items():
            if only and name not in only:
                continue
            page = browser.new_page(viewport={'width': w, 'height': h}, device_scale_factor=2)
            page.goto(f'{base}tests/city_map.html?rigq=-2&still={name if name in PICTURES else "desk"}&box={w}x{h}{"&eye=" + eye[0] if eye else ""}', timeout=120000)
            page.wait_for_function('window.ready', timeout=120000)
            wrong = page.evaluate("bad.join(' / ')")
            if wrong:
                raise SystemExit(f'{name}: {wrong}')
            page.evaluate('rig.frame(3)')
            shot = Image.open(io.BytesIO(page.screenshot(timeout=120000))).convert('RGB')
            light = sum(shot.convert('L').resize((40, 20)).tobytes()) / 800
            if light < 38:
                raise SystemExit(f'{name}: the picture is dark ({light:.0f}). Was it taken before the town was there?')
            save(shot.resize((wide, round(wide * h / w)), Image.LANCZOS) if shot.width != wide else shot, out / file, limit)
            page.close()
        browser.close()


if __name__ == '__main__':
    main()
