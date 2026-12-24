"""Takes the pictures of the lessons, the tools and the places from the live 3D pages. Run it again whenever one lands or changes, then run make_site.py.

Serve the site folder, then run:  python src/posters.py http://127.0.0.1:8111/ [name ...] [--missing] [--quick] [--to=folder]
With no name it takes every lesson in course/play and every place in PLACES. --missing takes only the ones with no picture yet.
--quick draws plain pictures, to check the view. --to puts them in another folder.
Needs Playwright for Python, Chrome and Pillow.

A lesson is opened with nothing drawn, taken to a step, cleared of its question card and buttons, and drawn once at the best level. Each picture is saved twice:
assets/play/NAME.webp        720 by 450, 45 KB at most, for a tile
assets/play/NAME-wide.webp   1600 by 900, 130 KB at most, with the machine on the right, for the top of a page
The front page has one more, home-phone.webp, 780 by 670, 60 KB at most.
Then every picture on the site gets a copy at 240 by 150 in assets/small, for the menu. --copies makes only those, without a browser.
"""
import base64
import io
import json
import sys
import time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'play'

# Where to stand for each lesson. step: the step to show, counted from 1. view: a camera the page can work out for itself (see rig/stage.js). run: anything else to set, with c the lesson and rig the stage.
# A lesson that is not listed is taken from its own opening view.
SHOTS = {}

# Everything else. page: its address, with Q where the picture level goes. ready: what has to be true. hide: what is not part of the picture. run: what to set up, with one frame drawn at the end. sizes: which files to save.
CITY = "const s=Frostline.scene;s.calm(true);s.refit();if(ZOOM)Object.assign(s.S.cam,ZOOM(s.S.cam));for(let i=0;i<3;i++)s.step(.016)"
CITY_HIDE = '.mn,.tour-go,.go-deep,.panel,.stage .top,.layers,.in-door,.skip,#pins,.look,.caption,.card,.weather{display:none!important}.app,.stage,.glass,#view{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-height:none!important;display:block!important;border:0!important;border-radius:0!important}'
WALK_HIDE = CITY_HIDE + '.walk-ui,.walk-map,.walk-tip,.walk-bar,.walk-use,.walk-dot,.walk-stick,.in-head,.in-tools,.in-card,.in-note{display:none!important}'
FIRST = 'climate=reno&grid=local'
GOOD = FIRST + '&reject=dry&n=3&supply=64&liquid=true&site=town&wrap=true&quiet=true&wall=true&backup=batt&reuse=district&rain=true&solar=0&store=0&offsite=geo:9&it=1000'


def city(address, zoom='null'):
    return {'page': 'system.html#' + address, 'ready': "window.Frostline&&Frostline.scene&&Frostline.scene.S.at&&!Frostline.scene.S.fly", 'hide': CITY_HIDE, 'run': CITY.replace('ZOOM', f'({zoom})')}


def walk(place, stop, run='', add=''):
    return {'page': f'system.html?rigq=Q#{place}?{add}inside={stop}', 'ready': 'window.Inside&&Inside.now&&Inside.now.ready', 'hide': WALK_HIDE, 'run': run, 'wait': 2500}


EXAM_HIDE = '.mn,.skip,.desk,.where,.under,.hud,.curtain,.rig-tags{display:none!important}.exam,.room{display:block!important}.stage{position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-height:none!important;border-radius:0!important;z-index:9}#view{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;-webkit-mask:none!important;mask:none!important}'


def asked(scene, near=1):
    """One of the machines the practice exam explains its answers with."""
    return {'page': 'exam.html?rigq=-2', 'ready': 'window.Frost608&&Frost608.stage&&window.ExamScenes&&window.Rig&&Rig.current&&Rig.current.rig', 'hide': EXAM_HIDE, 'first': f"await Frost608.stage.visit('{scene}')",
            'run': f"const r=Rig.current.rig,h={{...r.home}};r.pad({{left:SMALL?0:560,right:0,top:0,bottom:0}});r.jump({{at:[h.x,h.y,h.z],yaw:h.yaw,pitch:h.pitch,dist:h.dist*{near}}});r.frame(LEVEL)"}


PLACES = {
    'home': {'page': 'index.html?rigq=-2', 'ready': "document.querySelector('[data-machine]').machine", 'hide': '.mn,.heroTxt,.try,.open3d,.skip{display:none!important}.home .hero{position:fixed!important;inset:0;max-height:none!important;min-height:0!important;height:100vh;z-index:9}.heroPic{position:absolute!important;inset:0!important;height:auto!important}.hero::after,.heroPic::after{display:none!important}.rig-tags{display:none}.rig-canvas{opacity:1!important}',
             'run': "const r=document.querySelector('[data-machine]').machine.rig;r.pad({left:SMALL?0:672,right:0,top:0,bottom:SMALL?0:120});r.jump(SMALL==='phone'?{at:[-.75,2.4,0],yaw:-18,pitch:10,dist:14.8}:{at:[-.75,2.35,0],yaw:-18,pitch:10,dist:SMALL?14.6:14.4});r.frame(LEVEL)",
             'phone': True},   # stands where home.js puts it on a phone
    'bench': {'page': 'bench.html?rigq=-2&rush', 'ready': 'window.Rig&&Rig.current&&Rig.current.api&&!Rig.current.rig.flying', 'hide': '.mn,.skip,.play-card,.play-top,.play-tools,.play-reads,.play-hint,.play-tell,.play-bar,.rig-tags{display:none!important}.play-stage{position:fixed!important;inset:0!important;width:auto!important;height:auto!important;z-index:9}',
              'run': "const c=Rig.current,r=c.rig,L=c.L,s=L.stops[c.step]||{},v=s.view||L.view;r.pad({left:SMALL?0:560,right:0,top:0,bottom:0});r.jump(typeof v==='function'?v(c):v);r.frame(LEVEL)"},
    'faults': {'page': 'faults.html?rigq=-2', 'ready': 'window.Rig&&Rig.current&&Rig.current.H', 'hide': '.mn,.skip,.play-card,.play-tools,.play-hint,.play-tell,.rig-tags{display:none!important}.play{position:fixed!important;inset:0!important;height:100vh!important;max-height:none!important;z-index:9}.play-stage{position:absolute!important;inset:0!important;height:100%!important}',
               'run': "const c=Rig.current,r=c.rig;c.H.put({gauges:1},0);const p=c.H.gauges.position;r.pad({left:SMALL?0:560,right:0,top:0,bottom:0});r.jump({at:[p.x-.35,p.y-.75,p.z],yaw:17,pitch:9,dist:SMALL?6.6:7.4});r.frame(LEVEL)"},
    'exam': asked('recovery', .92), 'exam-core': asked('cylinder', .8), 'exam-type1': asked('fridge', .92), 'exam-type2': asked('gauges'), 'exam-type3': asked('chiller', .95),
    'data-first': city('data?' + FIRST), 'data-passes': city('data?' + GOOD),
    'hospital': city('hospital'), 'mine': city('mine'), 'kitchen': city('kitchen'), 'cold': city('cold'), 'shop': city('shop'),
    'inside-data': walk('data', 'cold', add=FIRST + '&'), 'inside-yard': walk('data', 'yard', add=FIRST + '&'), 'inside-hospital': walk('hospital', 'or'), 'inside-mine': walk('mine', 'drift'),
}

HIDE = '.play{position:fixed!important;inset:0!important;height:100vh!important;max-height:none!important;z-index:999}.play>:not(.play-stage),.play-stage>:not(.play-view),.play-hint,.rig-tags{display:none!important}body{overflow:hidden!important}'
READY = 'window.Rig&&Rig.current&&Rig.current.api&&!Rig.current.rig.flying'


def squeeze(png, size, most):
    """The best looking file that stays under the size limit."""
    im = Image.open(io.BytesIO(png)).convert('RGB')
    if im.size != size:
        im = im.resize(size, Image.LANCZOS)
    for quality in range(86, 30, -4):
        buf = io.BytesIO()
        im.save(buf, 'WEBP', quality=quality, method=6)
        if buf.tell() <= most * 1024:
            break
    return buf.getvalue()


def take(browser, base, slug, level):
    shot, began = SHOTS.get(slug, {}), time.time()
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, reduced_motion='reduce')
    page.set_default_navigation_timeout(170_000)
    page.goto(f'{base}course/{slug}.html?rigq=-2&rush')
    page.wait_for_function(READY, timeout=90_000)
    if shot.get('step', 1) > 1:
        page.evaluate(f'Rig.current.api.go({shot["step"] - 1})')
        page.wait_for_function(f'Rig.current.step==={shot["step"] - 1}&&!Rig.current.rig.flying', timeout=90_000)
    page.add_style_tag(content=HIDE)
    page.wait_for_timeout(400)
    sizes = []
    for name, size, pads, most in ((slug, (720, 450), '{left:0,right:0,top:0,bottom:0}', 45), (slug + '-wide', (1600, 900), '{left:560,right:0,top:20,bottom:0}', 130)):
        page.set_viewport_size({'width': 1440, 'height': 900} if size[0] == 720 else {'width': 1600, 'height': 900})
        page.wait_for_timeout(250)
        page.evaluate('''([shot,pads,level])=>{const c=Rig.current,rig=c.rig,f=x=>new Function('c','rig','return '+x)(c,rig);rig.mark('want',[]);rig.mark('hover',[]);
          if(shot.run)f(shot.run);const L=c.L,s=L.stops[c.step]||{},v=shot.view?f(shot.view):s.view||L.view;rig.pad(f('('+pads+')'));rig.jump(typeof v==='function'?v(c):v);rig.frame(level)}''', [shot, pads, level])
        data = squeeze(page.screenshot(timeout=90_000), size, most)
        (OUT / f'{name}.webp').write_bytes(data)
        sizes.append(f'{len(data) // 1024} KB')
    page.close()
    print(slug, *sizes, f'{time.time() - began:.0f}s', flush=True)


def visit(browser, base, name, level):
    d, began, sizes = PLACES[name], time.time(), []
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    page.set_default_navigation_timeout(170_000)
    page.goto(base + d['page'].replace('Q', str(max(1, level))) if 'rigq=Q' in d['page'] else base + d['page'])
    page.wait_for_function(d['ready'], timeout=170_000)
    page.add_style_tag(content=d['hide'])
    if 'first' in d:
        page.evaluate(f"async()=>{{{d['first']}}}")
    files = [(name, (720, 450), 'true', 45), (name + '-wide', (1600, 900), 'false', 130)] + ([(name + '-phone', (780, 670), '"phone"', 60)] if d.get('phone') else [])
    for file, size, small, most in files:
        page.set_viewport_size({720: {'width': 1440, 'height': 900}, 780: {'width': 1560, 'height': 1340}}.get(size[0], {'width': 1600, 'height': 900}))
        page.wait_for_timeout(d.get('wait', 600))
        page.evaluate('()=>{const SMALL=%s,LEVEL=%d;%s}' % (small, level, d['run']))
        page.wait_for_timeout(300)
        data = squeeze(page.screenshot(timeout=120_000), size, most)
        (OUT / f'{file}.webp').write_bytes(data)
        sizes.append(f'{len(data) // 1024} KB')
    page.close()
    print(name, *sizes, f'{time.time() - began:.0f}s', flush=True)


def tiny():
    """Every wide picture again at 24 pixels, for the soft copy that shows while the real one loads. make_site.py puts it in the page."""
    small = {}
    for file in sorted([*(ROOT / 'assets').glob('*.webp'), *(ROOT / 'assets' / 'play').glob('*.webp')]):
        pic = Image.open(file)
        if pic.width > pic.height * 1.2 and pic.width >= 600:
            out = io.BytesIO()
            pic.convert('RGB').resize((24, round(24 * pic.height / pic.width)), Image.LANCZOS).save(out, 'WEBP', quality=30, method=6)
            small[file.relative_to(ROOT).as_posix()] = base64.b64encode(out.getvalue()).decode()
    (ROOT / 'assets' / 'play' / 'tiny.json').write_text(json.dumps(small, indent=0) + '\n', encoding='utf-8')
    print(len(small), 'tiny copies', flush=True)


def small():
    """A copy of every picture at 240 by 150, for the lists in the menu. A cut-out tool sits on a dark ground."""
    to = ROOT / 'assets' / 'small'
    to.mkdir(exist_ok=True)
    files = [f for f in [*(ROOT / 'assets').glob('*.webp'), *(ROOT / 'assets' / 'play').glob('*.webp'), *(ROOT / 'studio' / 'pics').glob('*.webp')] if not f.stem.endswith(('-wide', '-phone')) and not f.stem.startswith('city')]
    for file in files:
        pic = Image.open(file).convert('RGBA')
        ground = Image.new('RGBA', (240, 150), (13, 31, 45, 255))
        scale = 138 / pic.height if pic.width == pic.height else max(240 / pic.width, 150 / pic.height)
        pic = pic.resize((max(1, round(pic.width * scale)), max(1, round(pic.height * scale))), Image.LANCZOS)
        ground.alpha_composite(pic.crop(((pic.width - 240) // 2, (pic.height - 150) // 2, (pic.width + 240) // 2, (pic.height + 150) // 2)))
        ground.convert('RGB').save(to / f'{file.stem}.webp', 'WEBP', quality=72, method=6)
    print(len(files), 'small copies', flush=True)


def main():
    global OUT
    if '--copies' in sys.argv:
        tiny()
        return small()
    words = [a for a in sys.argv[1:] if not a.startswith('--')]
    base = next((w for w in words if '://' in w), 'http://127.0.0.1:8111/')
    slugs = [w for w in words if '://' not in w] or sorted(p.stem for p in (ROOT / 'course' / 'play').glob('*.js')) + list(PLACES)
    OUT = next((Path(a[5:]) for a in sys.argv if a.startswith('--to=')), OUT)
    if '--missing' in sys.argv:
        slugs = [s for s in slugs if not (OUT / f'{s}.webp').exists()]
    OUT.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for slug in slugs:
            try:
                (visit if slug in PLACES else take)(browser, base, slug, 0 if '--quick' in sys.argv else 3)
            except Exception as e:
                print(slug, 'FAILED', str(e).split('\n')[0], flush=True)
        browser.close()
    tiny()
    small()


if __name__ == '__main__':
    main()
