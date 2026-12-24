"""How fast do the walks through the buildings and the town draw on this computer?

    python tests/speed_walks.py --out NAME.csv

It starts its own server and its own Chrome window and needs nobody. The visitor looks around for --warm seconds, then the clock runs for five. The page picks its own quality, unless --q holds a level (then the screen's rhythm is off, so the number says what the picture costs).
  --only hospital,town   --size 1366x768   --against FOLDER (the same rows from another copy of the site, turn about)   --slow 6 (the processor runs eight times slower for the first six seconds)
"""
import argparse, csv, http.server, tempfile, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
for k, v in dict(out='walks.csv', only='', q='', size='1920x1080', against='').items(): ap.add_argument('--' + k, default=v)
ap.add_argument('--warm', type=float, default=10); ap.add_argument('--slow', type=float, default=0); A = ap.parse_args()


class Pages(http.server.SimpleHTTPRequestHandler):
    """This copy of the site at /, and the other copy at /other/."""
    def translate_path(self, path):
        other = path.startswith('/other/'); self.directory = str(Path(A.against).resolve() if other else ROOT)
        return super().translate_path(path[6:] if other else path)
    def log_message(self, *a): pass


class Server(http.server.ThreadingHTTPServer): request_queue_size = 128


server = Server(('127.0.0.1', 0), Pages); threading.Thread(target=server.serve_forever, daemon=True).start()
VIEWS = {'hospital': 'system.html{q}#hospital?inside=1', 'hospital-or': 'system.html{q}#hospital?inside=or', 'data': 'system.html{q}#data?inside=1', 'data-cold': 'system.html{q}#data?inside=cold', 'data-yard': 'system.html{q}#data?inside=yard', 'mine': 'system.html{q}#mine?inside=1', 'mine-face': 'system.html{q}#mine?inside=face', 'town': 'tests/city_map.html{q}'}
JS = '''async o=>{const nap=ms=>new Promise(r=>setTimeout(r,ms)),t0=performance.now();let see,turn,R;
while(!see){await nap(50);if(performance.now()-t0>60000)return{error:'nothing after 60 s'};const I=window.Inside,N=I?.now,W=window.rig;
 if(N?.ready&&N.walk){R=I.gl.R;const b=N.walk.body,y=b.yaw;turn=s=>{b.yaw=y+Math.sin(s/5*Math.PI*2)*.6};see=()=>I.gl.level+'@'+Math.round(I.gl.ratio*100)/100}
 else if(window.ready&&W?.at){R=W.renderer;const y=W.at.yaw;turn=s=>{W.hand();W.at.yaw=y+Math.sin(s/5*Math.PI*2)*25};see=()=>(W.level??1)+'@'+Math.round(R.getPixelRatio()*100)/100}}
const row={start_s:Math.round(performance.now()-t0)/1000},t1=performance.now(),at=[],path=[];let was=R.info.render.frame,last='',on=true;
(function go(t){if(!on)return;const f=R.info.render.frame;if(f!==was){at.push(t);was=f}turn((performance.now()-t1)/1000);const k=see();if(k!==last){path.push(((performance.now()-t1)/1000).toFixed(1)+'s '+k);last=k}requestAnimationFrame(go)})(t1);
await nap(o.warm*1000);const a=at.length;await nap(5000);on=false;const gaps=l=>l.slice(1).map((t,i)=>t-l[i]),g=gaps(at.slice(a)),e=gaps(at.slice(3,a)).sort((x,y)=>y-x);
const s=[...g].sort((x,y)=>x-y);Object.assign(row,{fps:Math.round(10*1000*g.length/g.reduce((x,y)=>x+y,0))/10,slowest_ms:Math.round(s.at(-1)),early_slowest_ms:Math.round(e[0]),early_over_60:e.filter(x=>x>60).length,level:last.split('@')[0],sharp:last.split('@')[1],size:R.domElement.width+'x'+R.domElement.height,path:path.join(' > ')});return row}'''
rows = []; t0 = time.time()
with sync_playwright() as p, tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as prof:
    w, h = map(int, A.size.split('x')); phone = w < 500; flags = ['--ignore-gpu-blocklist', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-features=CalculateNativeWinOcclusion', '--window-position=-4000,0']
    ctx = p.chromium.launch_persistent_context(prof, channel='chrome', headless=False, args=flags + (['--disable-gpu-vsync', '--disable-frame-rate-limit'] if A.q else []), viewport={'width': w, 'height': h}, device_scale_factor=3 if phone else 1, is_mobile=phone, has_touch=phone)
    for i, n in enumerate(A.only.split(',') if A.only else VIEWS):
        for who in (['after', 'before'][::1 if i % 2 else -1] if A.against else ['']):   # turn about, because the second one finds its shaders ready
            page = ctx.new_page(); bad = []; page.on('pageerror', lambda e: bad.append(str(e)[:150]))
            page.goto(f"http://127.0.0.1:{server.server_port}/{'other/' if who == 'before' else ''}" + VIEWS[n].format(q=f'?rigq={A.q}' if A.q else ''))
            if A.slow:
                c = ctx.new_cdp_session(page); page.wait_for_function('window.Inside?.now?.ready||window.ready', timeout=60000); c.send('Emulation.setCPUThrottlingRate', {'rate': 8})
                page.evaluate(f'new Promise(r=>setTimeout(r,{A.slow * 1000}))'); c.send('Emulation.setCPUThrottlingRate', {'rate': 1})
            row = {'window': A.size, 'who': who, 'view': n, 'q': A.q or 'auto', **page.evaluate(JS, {'warm': A.warm})}
            if bad: row['error'] = ' | '.join(dict.fromkeys(bad))
            rows.append(row); print(' '.join(f'{k}={v}' for k, v in row.items() if v != ''), flush=True); page.close()
    ctx.close()
cols = list(dict.fromkeys(k for r in rows for k in r)); Path(A.out).parent.mkdir(parents=True, exist_ok=True)
with open(A.out, 'w', newline='', encoding='utf-8') as f: W = csv.DictWriter(f, cols); W.writeheader(); W.writerows(rows)
print(f'{len(rows)} rows in {A.out}, {time.time() - t0:.0f} s')
