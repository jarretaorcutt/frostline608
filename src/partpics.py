"""Takes one picture of every part the search knows, lit up on its own machine. Run it again when a machine changes, then run make_site.py.

Serve the site folder, then run:  python src/partpics.py http://127.0.0.1:8145/ [part name ...] [--missing] [--most=8] [--hand] [--to=folder]
With no name it takes every part on the list. --missing takes only the ones with no picture yet, --most=8 stops after eight of them, --hand takes the parts written down in src/slang.json first and only.
python src/partpics.py --small   cuts a small square out of each picture, for the rows of the search. Do this after taking new ones.
Needs Playwright for Python, Chrome and Pillow.

A lesson is opened with nothing drawn and taken to the step that is about the part, so the panels that step takes off are off. Then the camera tries a few places to stand and keeps
the one that sees most of the part. What still stands in the way turns to glass. The picture is drawn twice, once as it is and once with only the part in white,
and the second one is used to dim everything else.
assets/find/NAME.webp         720 by 450, 22 KB at most
assets/find/small/NAME.webp   96 by 96, about 2 KB
"""
import base64
import io
import json
import re
import sys
import time
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'assets' / 'find'
SIZE = (720, 450)
# Where a part looks best, when that is not the lesson the search opens.
WHERE = {'Dual run capacitor': ('motors', 'runCap', 'measure-what-is-left'), 'Condenser fan': ('cycle', 'fan', ''), 'Thermal protector': ('motors', 'npProt', 'read-the-plate'), 'Electric elements': ('water-heater', 'hpElements', 'a-heater-with-no-flame'), 'Gas water heater': ('a2l-safety', 'waterHeater', ''), 'Gas control': ('a2l-safety', 'gasValve', ''), 'Sensing bulb': ('compressors', 'valveBulb', 'pick-the-one-that-adapts')}
# These would be taken from behind: how far to walk around first.
TURN = {'Suction gauge': 180, 'Vacuum gauge': 180}
HIDE = '.play{position:fixed!important;inset:0!important;height:100vh!important;max-height:none!important;z-index:999}.play>:not(.play-stage),.play .rig-tags,.rig-tags,.play canvas~*{display:none!important}body{overflow:hidden!important}'
READY = 'window.Rig&&Rig.current&&Rig.current.rig&&!Rig.current.rig.flying'

# Finds the best place to stand, then gives back the two drawings.
SHOOT = r'''async([key,yaws,level,reach])=>{
 const c=Rig.current,rig=c.rig,T=rig.THREE||THREE,cam=rig.cam,world=rig.world,R=rig.renderer;let p=rig.part(key);if(!p)return{no:'no such part here'};
 for(const k of ['want','hover','good','bad'])rig.mark(k,[]);rig.pad({left:0,right:0,top:0,bottom:0});
 const up=x=>{while(x){if(!x.visible)return false;if(x===world)break;x=x.parent}return true},within=(m,q)=>{while(m){if(m===q)return true;m=m.parent}return false},nameOf=m=>{while(m&&!m.userData.part)m=m.parent;return m&&m.userData.part};
 for(let x=p;x&&x!==world;x=x.parent)x.visible=true;
 const quiet=()=>{const d=R.render;R.render=()=>{};try{rig.frame(-1)}finally{R.render=d}world.updateMatrixWorld(true);cam.updateMatrixWorld(true)};quiet();
 let thin=.4;const list=()=>{const l=[];(function walk(o){if(!o.visible)return;if(o.isMesh&&!o.userData.shell&&!o.userData.ghost&&!o.userData.flow&&o.layers.isEnabled(0)&&!(o.material&&o.material.transparent&&o.material.opacity<thin))l.push(o);for(const q of o.children)walk(q)})(world);return l};
 let all=list(),mine=all.filter(m=>within(m,p));if(!mine.length){rig.glass([key],false,0);await new Promise(r=>setTimeout(r,60));all=list();mine=all.filter(m=>within(m,p));if(!mine.length){thin=.04;all=list();mine=all.filter(m=>within(m,p))}if(!mine.length)return{no:'nothing to see'}}
 const ray=new T.Raycaster(),q=new T.Vector3();ray.layers.set(0);
 const v0=(typeof c.L.view==='function'?c.L.view(c):c.L.view)||{},whole=rig.solve(v0).dist||12,b=rig.boxOf(key),mid=b.getCenter(new T.Vector3());
 const look=(yaw,pitch)=>{const near=rig.solve({part:key,yaw,pitch,fill:.4}).dist,dist=Math.max(Math.min(near,whole*1.05),Math.min(whole*.2,near*reach));return{at:[mid.x,mid.y,mid.z],yaw,pitch,dist}};
 const judge=v=>{rig.jump(v);quiet();let x0=9,y0=9,x1=-9,y1=-9;for(let k=0;k<8;k++){q.set(k&1?b.max.x:b.min.x,k&2?b.max.y:b.min.y,k&4?b.max.z:b.min.z).project(cam);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)}
  x0=Math.max(-1,x0);x1=Math.min(1,x1);y0=Math.max(-1,y0);y1=Math.min(1,y1);let alone=0,seen=0;const front={},N=11,M=8;for(let i=0;i<N;i++)for(let j=0;j<M;j++){ray.setFromCamera(new T.Vector2(x0+(x1-x0)*(i+.5)/N,y0+(y1-y0)*(j+.5)/M),cam);const a=ray.intersectObjects(mine,false)[0];if(!a)continue;alone++;const h=ray.intersectObjects(all,false)[0];if(!h||within(h.object,p)||h.distance>a.distance-.004)seen++;else{const n=nameOf(h.object);if(n)front[n]=(front[n]||0)+1}}
  const share=alone?seen/alone:0,area=alone/(N*M)*(x1-x0)*(y1-y0);return{v,share,area,front,s:share*(.35+Math.min(1,Math.sqrt(area)*1.6))}};
 let best=null;const gone=[];
 for(let round=0;round<4;round++){best=null;yaws.forEach(([yaw,pitch],i)=>{const j=judge(look(yaw,pitch));j.s-=i*.012;if(!best||j.s>best.s)best=j});if(best.share>.5||round===3)break;
  const off=Object.entries(best.front).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]).filter(n=>n!==key&&!gone.includes(n)&&!within(p,rig.part(n)));if(!off.length)break;gone.push(...off);rig.glass(off,true,0);await new Promise(r=>setTimeout(r,40));all=list();mine=all.filter(m=>within(m,p))}
 rig.jump(best.v);quiet();const spot=[9,9,-9,-9];for(let k=0;k<8;k++){q.set(k&1?b.max.x:b.min.x,k&2?b.max.y:b.min.y,k&4?b.max.z:b.min.z).project(cam);spot[0]=Math.min(spot[0],q.x/2+.5);spot[2]=Math.max(spot[2],q.x/2+.5);spot[1]=Math.min(spot[1],.5-q.y/2);spot[3]=Math.max(spot[3],.5-q.y/2)}
 const shell=[],scene=(()=>{let s=world;while(s.parent)s=s.parent;return s})();
 rig.frame(level);const pic=R.domElement.toDataURL('image/png');
 // The same view again: everything black, then only the part in white where nothing stands in front of it.
 world.traverse(o=>{if((o.isMesh||o.isPoints||o.isLine||o.isSprite)&&o.visible&&(o.userData.shell||o.userData.flow||o.material&&o.material.transparent&&!within(o,p))){shell.push(o);o.visible=false}});
 const bg=scene.background,fog=scene.fog,over=scene.overrideMaterial,mask=cam.layers.mask,auto=R.autoClear,was=new T.Color();R.getClearColor(was);const wa=R.getClearAlpha(),tone=R.toneMapping;scene.background=null;scene.fog=null;R.toneMapping=0;R.setRenderTarget(null);R.setClearColor(0,1);R.autoClear=true;
 cam.layers.set(0);scene.overrideMaterial=new T.MeshBasicMaterial({color:0,side:2});R.render(scene,cam);R.autoClear=false;p.traverse(m=>m.isMesh&&!m.userData.shell&&m.layers.enable(30));cam.layers.set(30);scene.overrideMaterial=new T.MeshBasicMaterial({color:0xffffff,side:2,depthFunc:3,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});R.render(scene,cam);
 const lit=R.domElement.toDataURL('image/png');p.traverse(m=>m.isMesh&&m.layers.disable(30));scene.overrideMaterial=over;scene.background=bg;scene.fog=fog;cam.layers.mask=mask;R.autoClear=auto;R.setClearColor(was,wa);R.toneMapping=tone;for(const o of shell)o.visible=true;
 if(gone.length)rig.glass(gone,false,0);
 return{pic,lit,spot,share:best.share,yaw:best.v.yaw,gone}}'''


def dash(s):
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', s.lower().replace("'", '').replace('\u2019', '')))


def wanted(saved=''):
    """Every part on the list: its name, the lesson it is taken in, its key there, the step, and whether it is written down in src/slang.json. `saved` is a file with a list made earlier."""
    if saved:
        yield from json.loads(Path(saved).read_text())
        return
    sys.path.insert(0, str(ROOT))
    import make_index
    import make_site
    hand, hits = make_index.collect(make_site)
    order = {}
    for h in hits:
        if h.kind == 'step':
            order.setdefault(h.id.split('#')[0], []).append(h.id)
    for h in hits:
        if h.kind == 'part':
            slug, key = h.key.split(':')
            step = next((s for s in h.links['step'] if s.split('#')[0] == slug), None)
            if h.name in WHERE:
                slug, key, step = WHERE[h.name]
                step = step and f'{slug}#{step}'
            yield h.name, slug, key, order[slug].index(step) if step else 0, h.name in hand['parts']


def picture(name, got):
    base, lit = [Image.open(io.BytesIO(base64.b64decode(got[k].split(',')[1]))).convert('RGB') for k in ('pic', 'lit')]
    # A flame or a sheet of glass cannot be lit up. It gets a soft spot of light around it.
    w, h = base.size
    soft = sum(lit.convert('L').histogram()[90:]) < w * h * .0005
    if soft:
        x0, y0, x1, y1 = (min(max(v, 0), 1) * s for v, s in zip(got['spot'], (w, h, w, h)))
        rx, ry, cx, cy = max(w * .05, (x1 - x0) * .66), max(w * .05, (y1 - y0) * .66), (x0 + x1) / 2, (y0 + y1) / 2
        lit = Image.new('RGB', (w, h))
        ImageDraw.Draw(lit).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill='white')
    # The camera can only come so close. A part that is still a speck is cut out of the big picture.
    box = lit.convert('L').point(lambda v: 255 if v > 90 else 0).getbbox()
    big = max((box[2] - box[0]) / w, (box[3] - box[1]) / h) if box else 1
    if big < .17:
        zoom = min(2, .21 / big)
        x, y = (min(max((a + b) / 2, s / zoom / 2), s - s / zoom / 2) for a, b, s in ((box[0], box[2], w), (box[1], box[3], h)))
        cut = [round(v) for v in (x - w / zoom / 2, y - h / zoom / 2, x + w / zoom / 2, y + h / zoom / 2)]
        base, lit = base.crop(cut), lit.crop(cut)
    base, lit = base.resize(SIZE, Image.LANCZOS), lit.resize(SIZE, Image.LANCZOS)
    lit = lit.convert('L')
    if soft:
        lit = lit.filter(ImageFilter.GaussianBlur(16))
    share = sum(i * n for i, n in enumerate(lit.histogram())) / 255 / (SIZE[0] * SIZE[1])
    # Everything else goes quiet: darker, less color, a little blue. The part keeps its own light, with a warm edge and a glow around it.
    calm = ImageEnhance.Brightness(ImageEnhance.Color(base).enhance(.5)).enhance(.64)
    calm = Image.blend(calm, Image.new('RGB', SIZE, '#0b1c29'), .22)
    grow = lit.filter(ImageFilter.MaxFilter(5))
    edge = ImageChops.subtract(grow.filter(ImageFilter.GaussianBlur(.8)), lit)
    glow = grow.filter(ImageFilter.GaussianBlur(26)).point(lambda v: min(255, int(v * 1.25)))
    warm = Image.new('RGB', SIZE, '#ffb648')
    calm = ImageChops.screen(calm, ImageChops.multiply(warm, Image.merge('RGB', [glow.point(lambda v: int(v * .34))] * 3)))
    bright = ImageEnhance.Color(ImageEnhance.Brightness(base).enhance(1.16)).enhance(1.12)
    out = Image.composite(bright, calm, lit.filter(ImageFilter.GaussianBlur(.6)))
    if not soft:
        out = Image.composite(warm, out, edge.point(lambda v: min(255, int(v * 1.1))))
    for quality in range(80, 30, -4):
        buf = io.BytesIO()
        out.save(buf, 'WEBP', quality=quality, method=6)
        if buf.tell() <= 22 * 1024:
            break
    (OUT / f'{dash(name)}.webp').write_bytes(buf.getvalue())
    box = lit.point(lambda v: 255 if v > 90 else 0).getbbox() or (260, 125, 460, 325)
    return share, box, len(buf.getvalue())


def small():
    """A square around each part, for the rows of the search. boxes.json says where the part is in its picture."""
    boxes, total = json.loads((OUT / 'boxes.json').read_text()), 0
    (OUT / 'small').mkdir(exist_ok=True)
    for name, (x0, y0, x1, y1) in boxes.items():
        if not (OUT / f'{name}.webp').exists():
            continue
        side = min(450, max(130, max(x1 - x0, y1 - y0) * 1.4))
        cx, cy = min(720 - side / 2, max(side / 2, (x0 + x1) / 2)), min(450 - side / 2, max(side / 2, (y0 + y1) / 2))
        cut = Image.open(OUT / f'{name}.webp').convert('RGB').crop([round(v) for v in (cx - side / 2, cy - side / 2, cx + side / 2, cy + side / 2)])
        ImageEnhance.Brightness(cut.resize((96, 96), Image.LANCZOS)).enhance(1.12).save(OUT / 'small' / f'{name}.webp', 'WEBP', quality=76, method=6)
        total += (OUT / 'small' / f'{name}.webp').stat().st_size
    print(len(list((OUT / 'small').glob('*.webp'))), 'small ones,', total // 1024, 'KB')


def main():
    global OUT
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    flag = {a.split('=')[0]: a.partition('=')[2] for a in sys.argv[1:] if a.startswith('--')}
    OUT = Path(flag.get('--to') or OUT)
    OUT.mkdir(exist_ok=True, parents=True)
    if '--small' in flag:
        return small()
    from playwright.sync_api import sync_playwright
    base = next((a for a in args if '://' in a), 'http://127.0.0.1:8145/')
    names = {a for a in args if '://' not in a}
    todo = [w for w in wanted(flag.get('--list')) if (not names or w[0] in names) and ('--hand' not in flag or w[4]) and not ('--missing' in flag and (OUT / f'{dash(w[0])}.webp').exists())]
    todo = sorted(todo, key=lambda w: (w[1], w[3]))[:int(flag.get('--most') or 999)]
    print(len(todo), 'to take', flush=True)
    slugs = list(dict.fromkeys(w[1] for w in todo))
    if not todo:
        return
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for slug in slugs:
            page = browser.new_page(viewport={'width': 1080, 'height': 675})
            page.set_default_timeout(170_000)
            try:
                page.goto(f"{base}{'bench' if slug == 'bench' else 'course/' + slug}.html?rigq=-2&rush")
                page.wait_for_function(READY, timeout=120_000)
                page.add_style_tag(content=HIDE)
                page.wait_for_timeout(500)
            except Exception as e:
                print(slug, 'FAILED', str(e).split('\n')[0], flush=True)
                continue
            at = 0
            for name, _, key, step, _ in [w for w in todo if w[1] == slug]:
                began = time.time()
                try:
                    if step != at:
                        page.evaluate(f'Rig.current.api.go({step})')
                        page.wait_for_function(f'Rig.current.step==={step}&&!Rig.current.rig.flying', timeout=60_000)
                        page.wait_for_timeout(250)
                        at = step
                    yaw = page.evaluate("()=>{const c=Rig.current,s=c.L.stops[c.step]||{},f=v=>typeof v==='function'?v(c):v,v=f(s.view)||f(c.L.view)||{};return v.yaw??-20}") + TURN.get(name, 0)
                    places = [[yaw + d, t] for d, t in ((0, 12), (24, 12), (-24, 12), (0, 34), (55, 16), (-55, 16), (110, 14), (-110, 14), (180, 14))[:4 if name in TURN else 9]]
                    for reach in (3.2, 1.6):   # a part that comes out tiny is taken again from closer
                        got = page.evaluate(SHOOT, [key, places, 2, reach])
                        if got.get('no'):
                            break
                        share, box, size = picture(name, got)
                        if share > .0042:
                            break
                    if got.get('no'):
                        print(name, '-', got['no'], flush=True)
                        continue
                    file = OUT / 'boxes.json'
                    boxes = json.loads(file.read_text()) if file.exists() else {}
                    boxes[dash(name)] = box
                    file.write_text(json.dumps(dict(sorted(boxes.items())), separators=(',', ':')).replace('],', '],\n') + '\n')
                    print(f"{name}: {slug} {step + 1}, sees {got['share']:.0%}, fills {share:.1%}, yaw {got['yaw']:.0f}{', glass ' + ' '.join(got['gone']) if got['gone'] else ''}, {size // 1024} KB, {time.time() - began:.0f}s", flush=True)
                except Exception as e:
                    print(name, 'FAILED', str(e).split('\n')[0][:200], flush=True)
            page.close()
        browser.close()


if __name__ == '__main__':
    main()
