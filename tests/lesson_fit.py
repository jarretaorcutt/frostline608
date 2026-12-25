"""Does every step of every 3D lesson fit the screen?

Serve the site folder, then run:  python tests/lesson_fit.py http://127.0.0.1:8111/ [slug ...]
On laptops the whole question has to show without scrolling. On phones nothing may run off the side, and the picture has to stay on the screen above the question.
On a phone held sideways the slider and the start of the reason have to be in sight. In a reading tile the words have to stay inside. Nothing invisible may lie over the picture.
Everything a student has to tap, turn or carry has to lie in the free part of the picture, big enough for a finger (tests/touch.js). A part that stands behind something solid is only reported.
It draws nothing, so it takes a few seconds a lesson. tests/play.py checks the pictures and the answers.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8111/'
SLUGS = sys.argv[2:] or sorted(p.stem for p in (ROOT / 'course' / 'play').glob('*.js'))
SIZES = ((1366, 650), (1366, 600), (1280, 720), (390, 760), (320, 640), (844, 390))
THREE = (ROOT / 'vendor/three.js').read_text('utf8') + ''';(()=>{const R=THREE.WebGLRenderer,f=function(o){const r=new R(o);r.render=()=>{};return r};
try{THREE.WebGLRenderer=f}catch{}if(THREE.WebGLRenderer!==f)window.THREE=new Proxy(THREE,{get:(t,k)=>k==='WebGLRenderer'?f:t[k]})})();'''
# The card settles in the frame after the window changes, so wait for that first.
MEASURE = '''async()=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const q=s=>document.querySelector(s),b=q('.play-body'),c=q('.play-card').getBoundingClientRect(),side=matchMedia('(min-width:640px) and (max-height:500px)').matches,wide=innerWidth>=900,bad=[],words=e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()};
 if(document.documentElement.scrollWidth>innerWidth)bad.push('the page scrolls sideways');
 if(wide&&b.scrollHeight-b.clientHeight>2)bad.push(`the card is ${b.scrollHeight-b.clientHeight}px too tall`);
 if(wide&&q('.play-foot').getBoundingClientRect().bottom>innerHeight)bad.push('Continue is off the screen');
 const warn=q('.play-card .realWarn'),aside=c&&q('.play-card.aside')&&warn;   // on a short screen the warning stands beside the card
 if(warn){const x=warn.getBoundingClientRect(),t=q('.play-tools').getBoundingClientRect();if(!x.width||!x.height)bad.push('the warning is not shown');if(aside&&(x.left<c.right||x.top<q('.play').getBoundingClientRect().top||x.right>innerWidth||x.right>t.left&&x.bottom>t.top))bad.push('the warning beside the card is cut off or lies on a button')}
 for(const e of document.querySelectorAll('.play-card button,.play-card h2,.play-card p')){if(e===aside)continue;const x=e.getBoundingClientRect();if(x.width&&(x.left<c.left-1||x.right>c.right+1)){bad.push('runs out of the card: '+e.textContent.slice(0,30));break}}
 if(wide)for(const t of document.querySelectorAll('.rig-tag:not(.tip)')){const x=t.getBoundingClientRect();if(x.width&&t.offsetParent&&+getComputedStyle(t).opacity>.2&&getComputedStyle(t).visibility!=='hidden'&&x.left<c.right-6&&x.right>c.left&&x.top<c.bottom&&x.bottom>c.top){bad.push('label behind the card: '+t.textContent.trim().slice(0,30));break}}
 for(const t of document.querySelectorAll('.play-reads:not([hidden])>div')){const x=t.getBoundingClientRect();if([...t.querySelectorAll('dt,b,small')].some(e=>{const y=words(e);return y.width&&(y.right>x.right-3||y.left<x.left||y.bottom>x.bottom+1)})){bad.push('runs out of its tile: '+t.innerText.replace(/\\s+/g,' '));break}}
 const k=side&&(q('.play-body .range')||q('.play-body .why .yes'));if(k){const x=k.getBoundingClientRect();if(x.bottom>c.bottom+1||x.top<c.top-1)bad.push(k.className==='yes'?'the start of the reason is out of sight':'the slider is out of sight')}
 if(!wide&&!side){scrollTo(0,q('.play').offsetTop+90);const s=q('.play-stage').getBoundingClientRect();if(s.bottom<innerHeight*.3)bad.push('the picture scrolls away from the question');scrollTo(0,0)}
 return bad}'''

# Nothing that cannot be seen may lie over the picture, because it would swallow the tap.
CLEAR = '''()=>{const cv=Rig.current.rig.canvas,r=cv.getBoundingClientRect(),end=Math.min(innerHeight,r.bottom,document.querySelector('.play-view').getBoundingClientRect().bottom),n={};   // on a phone the canvas is taller than what shows of it
 const seen=e=>{for(let q=e;q&&!q.matches('.play-stage,.play-view,.play,body');q=q.parentElement){const s=getComputedStyle(q);if(q.matches('button,input,a,summary,label')||s.backgroundColor!=='rgba(0, 0, 0, 0)'||s.backgroundImage!=='none'||parseFloat(s.borderTopWidth)>0)return true}return false};
 for(let y=Math.max(0,r.top)+4;y<end;y+=14)for(let x=Math.max(0,r.left)+4;x<Math.min(innerWidth,r.right);x+=14){const e=document.elementFromPoint(x,y);if(e&&e!==cv&&!seen(e)){const k=e.className.baseVal??e.className;n[k]=(n[k]||0)+1}}
 return Object.keys(n).filter(k=>n[k]>8).map(k=>`something invisible lies over the picture: ${k}`)}'''

TOUCH = '(' + (ROOT / 'tests/touch.js').read_text('utf8') + ')()'
TOUCHED = ((1366, 650), (390, 760))
# Everything that still moves comes to its end at once.
REST = '''async()=>{const f=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));await f();const g=Rig.current.rig;for(let k=0;k<3;k++){g.swift=true;g.swift=false;await f()}}'''

# The right answer, with everything it plays out, up to the reason. A slider takes its answer a moment later, and a long play shows "Watch the machine" until it is over: measure only when the reason stands there.
ANSWER = '''async()=>{const a=Rig.current.api,q=s=>document.querySelector('.play-body '+s),until=async(f,ms)=>{const t=performance.now();while(!f()&&performance.now()-t<ms)await new Promise(r=>setTimeout(r,20));return !!f()};
 await Promise.race([a.right(),new Promise(r=>setTimeout(r,2500))]);await until(()=>q('.why'),4000);await a.settle();return until(()=>q('.why')&&!q('.watch'),9000)}'''

# How much the card had to give way, on arriving and after the fourth step is answered.
LEVEL = "document.querySelector('.play-card').className.split(' ').filter(k=>['aside','tight','lean','fine'].includes(k)).sort().join(' ')||'nothing'"


def levels(browser, slug, motion):
    """The same on a page with or without motion. A part that slides in from below counts as height while it moves, and then every card looks too tall."""
    page, got = browser.new_context(reduced_motion=motion, viewport={'width': 1366, 'height': 650}).new_page(), []
    page.route('**/vendor/three.js', lambda r: r.fulfill(body=THREE, content_type='text/javascript'))
    page.goto(f'{BASE}course/{slug}.html?rigq=-1&rush')
    page.wait_for_function('window.Rig&&Rig.current&&Rig.current.api', timeout=60_000)
    page.wait_for_timeout(500)
    got.append(page.evaluate(LEVEL))
    page.evaluate('Rig.current.api.go(3)')
    page.wait_for_timeout(500)
    page.evaluate(ANSWER)
    page.wait_for_timeout(500)
    got.append(page.evaluate(LEVEL))
    page.context.close()
    return got

with sync_playwright() as p:
    try:
        browser = p.chromium.launch(channel='chrome')
    except Exception:
        browser = p.chromium.launch()
    page = browser.new_context(reduced_motion='reduce').new_page()
    page.route('**/vendor/three.js', lambda r: r.fulfill(body=THREE, content_type='text/javascript'))
    failed = 0
    for slug in SLUGS:
        page.set_viewport_size({'width': 1366, 'height': 650})
        page.goto(f'{BASE}course/{slug}.html?rigq=-1&rush')
        page.wait_for_function('window.Rig&&Rig.current&&Rig.current.api', timeout=60000)
        steps, found, seen = page.evaluate('Rig.current.L.stops.length'), {}, {}
        for i in range(steps):
            page.set_viewport_size({'width': 1366, 'height': 650})
            page.evaluate(REST)
            page.evaluate(f'Rig.current.api.go({i})')
            page.wait_for_timeout(60)
            for w, h in TOUCHED:
                page.set_viewport_size({'width': w, 'height': h})
                page.evaluate(REST)
                can = page.evaluate(TOUCH)
                for bad in can['bad']:
                    found.setdefault(f'step {i + 1}, {can["kind"]}: {bad}', []).append(f'{w}x{h}')
                for bad in can['look']:
                    seen.setdefault(f'step {i + 1}: {bad}', []).append(f'{w}x{h}')
            for state in ('question', 'answer'):
                for w, h in SIZES:
                    page.set_viewport_size({'width': w, 'height': h})
                    for bad in page.evaluate(MEASURE) + (page.evaluate(CLEAR) if i == 0 else []):
                        found.setdefault(f'step {i + 1}, {state}: {bad}', []).append(f'{w}x{h}')
                if state == 'question':
                    if not page.evaluate(ANSWER):
                        found.setdefault(f'step {i + 1}: the reason never came', []).append('1366x650')
                    page.wait_for_timeout(60)
        still, moving = (levels(browser, slug, m) for m in ('reduce', 'no-preference'))
        if still != moving:
            found[f'with motion the card gives way differently: {" / ".join(still)} becomes {" / ".join(moving)}'] = ['1366x650']
        failed += len(found)
        for k, v in seen.items():
            print(f'{slug}: look at {k} ({", ".join(v)})', flush=True)
        print(f'{slug}: {steps} steps ' + ('fit every screen.' if not found else '\n  ' + '\n  '.join(f'{k} ({", ".join(v)})' for k, v in found.items())), flush=True)
    browser.close()
assert not failed, f'{failed} places do not fit'
