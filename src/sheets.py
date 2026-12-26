"""Makes the numbered picture on a lab sheet: the lesson's own machine on white, so it prints clean, and where each number goes.

Run it after a sheet or its machine changed, then run make_site.py:  python src/sheets.py [slug ...]      or, to look for a good view first,  python src/sheets.py --try OUTDIR slug
Or, for the page for teachers, a picture of one filled-in sheet (assets/sheet-paper.webp):  python src/sheets.py --paper
Or only the small pictures for the list beside the sheets (assets/sheets/small/SLUG.webp), made from the big ones:  python src/sheets.py --small
src/sheets/SLUG.json says under pic:
  stop    the step of the lesson the machine stands in, for example "ask-the-pressure"
  view    {at:[x,y,z] in feet, yaw, pitch, dist}. Left out, it is the view of that step.
  hide    parts that are not on the sheet, by name          run    a line of script for everything else, with c (rig, data, sys) and rig at hand
  wipe    [left, top, width, height] in percent: paint it white, for what is left of a hidden part.
          With two more, dx and dy, it takes the ground from that far away instead, for a spot in front of a panel
  at      [number, part or [x,y,z], dx, dy]: the number stands dx, dy percent of the picture away from its thing, with a line to it.
          Two more numbers move the end of the line, for a thing whose middle is not where the eye looks
It writes assets/sheets/SLUG.webp and the size and the dots back into the file. Needs Playwright for Python and Chrome.
"""
import base64
import functools
import http.server
import json
import re
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
W, H = 1200, 800
PIC = r'''async ({pic, W, H}) => {
 const c = Rig.current, rig = c.rig, T = rig.THREE;
 rig.pad({left: 0, right: 0, top: 0, bottom: 0, roof: 0}, false); rig.measure && rig.measure();
 rig.scenery(null);
 // Paper wants light from everywhere and hardly a shadow.
 rig.light({sky: '#dfe6ea', haze: '#ffffff', env: .8, exposure: .98, shade: .75, key: ['#fffdf8', 2.5, -.75, 1.1, .75], rim: ['#ffffff', .5, .9, .5, -1], hemi: ['#ffffff', '#8b979d', .62], floor: null, mirror: 0,
  panels: [['#ffffff', 5, 0, 9, 0, 14, 14], ['#ffffff', 3.4, -9, 3, 4, 9, 9], ['#ffffff', 2.6, 9, 3, 4, 9, 9], ['#dfe6ea', 1.6, 0, 2, 9, 14, 8], ['#c3cdd2', 1.1, 0, -6, 0, 18, 18]]});
 rig.dome.visible = false; if (rig.floor) rig.floor.mesh.visible = false;
 for (const k of ['want', 'bad', 'good', 'hover']) rig.mark(k)
 for (const n of pic.hide || []) { const p = rig.part(n); if (p) p.visible = false; else throw Error('no part ' + n) }
 if (pic.run) await (new Function('c', 'rig', 'T', 'return (async()=>{' + pic.run + '})()'))(c, rig, T);
 if (pic.view) rig.jump(pic.view);
 const read = document.createElement('canvas'); read.width = W; read.height = H; const x = read.getContext('2d', {willReadFrequently: true});
 const take = (bg, world) => { rig.scene.background = new T.Color(bg); rig.world.visible = world; rig.dome.visible = false; rig.frame(3, 2); x.clearRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(rig.canvas, 0, 0, W, H); return x.getImageData(0, 0, W, H).data };
 take(0, true); const b0 = take(0, false), w0 = take(0xffffff, false), w = take(0xffffff, true), b = take(0, true);
 // How much of the ground shows through each dot, from a picture on black and one on white. Then the ground becomes paper.
 const out = x.createImageData(W, H), o = out.data; let l = W, r = 0, t = H, d = 0;
 for (let i = 0; i < o.length; i += 4) { let s = 0, m = 0; for (let k = 0; k < 3; k++) { s += w[i + k] - b[i + k]; m += w0[i + k] - b0[i + k] } const g = Math.min(1, Math.max(0, s / Math.max(1, m)));
  for (let k = 0; k < 3; k++) o[i + k] = Math.min(255, b[i + k] - b0[i + k] * g + 255 * g); o[i + 3] = 255; if (g < .97) { const X = i / 4 % W, Y = i / 4 / W | 0; l = Math.min(l, X); r = Math.max(r, X); t = Math.min(t, Y); d = Math.max(d, Y) } }
 x.putImageData(out, 0, 0); x.fillStyle = '#fff'; for (const [a, e, q, z, u, v] of pic.wipe || []) { const r = [a * W / 100, e * H / 100, q * W / 100, z * H / 100]; u == null ? x.fillRect(...r) : x.drawImage(read, r[0] + u * W / 100, r[1] + v * H / 100, r[2], r[3], ...r) }
 rig.world.visible = true; rig.world.updateMatrixWorld(true); rig.cam.updateMatrixWorld(true);
 const dots = (pic.at || []).map(([n, what, dx = 0, dy = 0, ex = 0, ey = 0]) => { const p = Array.isArray(what) ? new T.Vector3(...what) : (rig.part(what) || (() => { throw Error('no part ' + what) })(), rig.middle(what).clone()); p.project(rig.cam); const a = (p.x + 1) * 50, e = (1 - p.y) * 50, f = v => Math.round(v * 10) / 10; return dx || dy ? [n, f(a + dx), f(e + dy), f(a + ex), f(e + ey)] : [n, f(a), f(e)] });
 return {url: read.toDataURL('image/webp', .86), dots, box: [l, t, r, d].map((v, i) => Math.round(100 * v / (i % 2 ? H : W))), parts: rig.parts(), view: rig.view()} }'''


def take(page, base, slug, pic):
    page.goto(f'{base}/course/{slug}.html?rush&rigq=-2#{pic["stop"]}')
    page.wait_for_function('window.Rig&&Rig.current&&Rig.current.rig&&Rig.current.api')
    page.wait_for_timeout(pic.get('wait', 1800))
    return page.evaluate(PIC, {'pic': pic, 'W': W, 'H': H})


# A sheet somebody has filled in, for the page for teachers. The numbers are the ones the simulator teaches with.
PAPER = {'superheat': {'name': 'Sample Student', 'date': 'Lab day', 'unit': 'Practice unit 2', 'ref': 'R-410A', 'plate': '10', 'a': '71', 'b': '72', 'low': '118', 'boil': '40', 'big': '52', 'out': '85', 'high': '340', 'cond': '105', 'small': '94',
                       'ask1': 'Subcooling. This unit has an expansion valve, so superheat stays about the same even when it is low.', 'ask2': 'It reads too high. Somebody would add refrigerant the unit does not need.'}}


def paper(b, base):
    slug, me = next(iter(PAPER.items()))
    page = b.new_page(viewport={'width': 816, 'height': 1056}, device_scale_factor=2)   # a letter page at 96 dots an inch
    page.goto(f'{base}/lab-sheets.html#{slug}')
    page.wait_for_selector(f'#{slug}.now')
    page.evaluate('''async ([slug, me]) => { const l = document.getElementById(slug), put = (k, v) => { const f = l.querySelector(`[data-k="${k}"]`); f.value = v; f.dispatchEvent(new Event('input', {bubbles: true})) };
      for (const [k, v] of Object.entries(me)) put(k, v);
      for (const li of l.querySelectorAll('[data-of]')) put(li.querySelector('.res input').dataset.k, LabSheets.show(LabSheets.work(li.dataset.of, k => LabSheets.num(l.querySelector(`input[data-k="${k}"]`).value)), +li.dataset.dp));
      l.querySelectorAll('.can td:nth-child(3) input').forEach(f => f.click()); for (const i of l.querySelectorAll('img')) { i.loading = 'eager'; await i.decode() } await document.fonts.ready }''', [slug, me])
    page.evaluate("document.body.classList.add('pr-mine')")
    page.emulate_media(media='print')
    page.add_style_tag(content='@media print{html,body{background:#fff!important}.lab.now .pp{padding:.36in .5in!important}}')
    shot = page.screenshot(clip={'x': 0, 'y': 0, 'width': 816, 'height': 1056})
    url = page.evaluate('''async s => { const i = new Image; i.src = 'data:image/png;base64,' + s; await i.decode(); const w = 900, h = Math.round(w * i.height / i.width), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, w, h); return c.toDataURL('image/webp', .84) }''', base64.b64encode(shot).decode())
    to = ROOT / 'assets/sheet-paper.webp'
    to.write_bytes(base64.b64decode(url.split(',', 1)[1]))
    print('assets/sheet-paper.webp', f'{to.stat().st_size / 1000:.0f} KB')


def small(slug):
    """The machine alone, close, for the list: what is on the picture without the white around it, twice the size it is shown in."""
    from PIL import Image, ImageChops
    m = Image.open(ROOT / f'assets/sheets/{slug}.webp').convert('RGB')
    box = ImageChops.difference(m, Image.new('RGB', m.size, '#fff')).convert('L').point(lambda v: 255 * (v > 14)).getbbox() or (0, 0, *m.size)
    w, h = max(box[2] - box[0], 1.5 * (box[3] - box[1])) * 1.06, 0
    w = min(w, m.width)
    h = w / 1.5
    x, y = (min(max(c - s / 2, 0), full - s) for c, s, full in (((box[0] + box[2]) / 2, w, m.width), ((box[1] + box[3]) / 2, h, m.height)))
    to = ROOT / f'assets/sheets/small/{slug}.webp'
    to.parent.mkdir(exist_ok=True)
    m.crop(tuple(round(v) for v in (x, y, x + w, y + h))).resize((168, 112), Image.LANCZOS).save(to, 'WEBP', quality=82, method=6)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def main():
    args = sys.argv[1:]
    out = None
    if args[:1] == ['--small']:
        for f in sorted((ROOT / 'assets/sheets').glob('*.webp')):
            small(f.stem)
        return
    if args[:1] == ['--try']:
        out = Path(args[1]); args = args[2:]; out.mkdir(parents=True, exist_ok=True)
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{srv.server_port}'
    (ROOT / 'assets/sheets').mkdir(exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(channel='chrome', args=['--no-proxy-server', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        if args[:1] == ['--paper']:
            paper(b, base)
            return b.close()
        for f in sorted((ROOT / 'src/sheets').glob('*.json')):
            text = f.read_text(encoding='utf-8')
            sheet = json.loads(text)
            pic = sheet.get('pic')
            if not pic or args and f.stem not in args:
                continue
            page = b.new_page(viewport={'width': W, 'height': H})
            bad = []
            page.on('pageerror', lambda e: bad.append(str(e)))
            r = take(page, base, sheet.get('lesson', f.stem), pic)
            page.close()
            to = (out or ROOT / 'assets/sheets') / f'{f.stem}.webp'
            to.write_bytes(base64.b64decode(r['url'].split(',', 1)[1]))
            print(f.stem, f'{to.stat().st_size / 1000:.0f} KB, the machine fills', r['box'], 'dots', r['dots'], *bad[:3])
            if out:
                print('  view', json.dumps({k: [round(x, 2) for x in v] if isinstance(v, list) else round(v, 2) if isinstance(v, (int, float)) else v for k, v in r['view'].items()}), '\n  parts', ' '.join(r['parts']))
                (out / f'{f.stem}.json').write_text(json.dumps(r['dots']))
                continue
            new = re.sub(r', "w": \d+, "h": \d+, "dots": \[.*?\]\]', '', text)
            line = f', "w": {W}, "h": {H}, "dots": {json.dumps(r["dots"])}'
            new, n = re.subn(r'(?m)^("pic": \{.*?)(\},?)$', lambda m: m[1] + line + m[2], new, count=1)
            assert n == 1, f'{f.name}: pic has to stand on a line of its own'
            json.loads(new)
            f.write_text(new, encoding='utf-8')
            small(f.stem)
        b.close()


if __name__ == '__main__':
    main()
