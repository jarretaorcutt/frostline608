"""When things go wrong around the 3D picture: the browser takes the graphics chip away, a file does not arrive, the window changes.
Run: python tests/rig_lost.py http://127.0.0.1:8111/   (needs the site running at that address)"""
from playwright.sync_api import sync_playwright
import os
import sys

BASE = sys.argv[1]
STAGE = BASE + 'tests/rig_stage.html?rigq=-1&gear=outdoor&load=gear/outdoor'
GONE = "()=>{const g=(window.rig&&rig.canvas?rig:Rig.current.rig).renderer.getContext();(window.X=g.getExtension('WEBGL_lose_context')).loseContext()}"
# How full the picture is, asked last in each frame, after the stage has looked at its size and before the browser shows the page.
DRAG = """async()=>{const s=document.getElementById('s'),c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d',{willReadFrequently:true}),end=[];
 const ro=new ResizeObserver(()=>{g.clearRect(0,0,8,8);g.drawImage(rig.canvas,0,0,8,8);const d=g.getImageData(0,0,8,8).data;let a=0;for(let i=3;i<d.length;i+=4)a+=d[i];end.push(a/64)}),raf=()=>new Promise(r=>requestAnimationFrame(r));
 rig.wake(9e5);await raf();ro.observe(s);await raf();end.length=0;for(let i=0;i<30;i++){s.style.right=i%15*4+4+'px';await raf()}ro.disconnect();s.style.right='';return[end.length,end.filter(a=>a<1).length]}"""
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(channel=os.getenv('BROWSER_CHANNEL', 'chrome'))

    def visit(url, block=None, **kw):
        page = browser.new_context(**{'viewport': {'width': 1100, 'height': 700}, **kw}).new_page()
        page.set_default_timeout(90000)
        page.on('pageerror', lambda e: errors.append(str(e)))
        if block:
            page.route('**/' + block, lambda r: r.abort())
        page.goto(url)
        return page

    # A lesson whose picture stops says so beside the card, and can still be finished.
    page = visit(BASE + 'course/cycle.html?rigq=-1')
    page.wait_for_function('window.Rig&&Rig.current&&Rig.current.rig')
    page.wait_for_timeout(1500)
    page.evaluate(GONE)
    words = page.locator('.rig-gone')
    words.wait_for()
    assert 'Reload the page' in words.inner_text()
    over = page.evaluate("()=>{const b=document.querySelector('.play-card').getBoundingClientRect(),e=document.elementsFromPoint(b.x+b.width/2,b.y+b.height/2);return e[0].closest('.play-card')!==null&&getComputedStyle(document.querySelector('.rig-gone')).zIndex}")
    assert over == 'auto', ('the message must not cover the card', over)
    page.evaluate('Rig.current.api.right()')
    page.wait_for_function("()=>{const b=document.querySelector('.play-card .onward');return b&&!b.disabled&&!Rig.current.busy}")
    page.evaluate('X.restoreContext()')
    words.wait_for(state='detached')
    page.close()

    # One file of the engine that does not arrive: the page says so instead of loading for ever.
    for file in ('rig/pace.js', 'rig/skin.js'):
        page = visit(BASE + 'course/cycle.html?rigq=-1', block=file)
        page.wait_for_function("()=>/cannot show the 3D/.test(document.querySelector('[data-play]').innerText)")
        page.close()

    # The front page goes back to its still picture.
    page = visit(BASE + '?rigq=-1')
    page.evaluate("()=>document.querySelector('.open3d:not([hidden])')?.click()")
    page.wait_for_function("()=>document.querySelector('.hero.live')?.machine")
    page.evaluate("()=>{(window.X=document.querySelector('.hero').machine.rig.renderer.getContext().getExtension('WEBGL_lose_context')).loseContext()}")
    page.wait_for_function("()=>!document.querySelector('.hero').classList.contains('live')")
    page.evaluate('X.restoreContext()')
    page.wait_for_selector('.hero.live')
    page.close()

    # Another size, another screen, and a stage that is closed.
    page = visit(STAGE, viewport={'width': 400, 'height': 300})
    page.wait_for_function('window.ready&&window.rig')
    page.wait_for_timeout(1500)
    seen, empty = page.evaluate(DRAG)
    assert seen > 10 and not empty, ('the picture was empty while the window changed', seen, empty)
    chrome = page.context.new_cdp_session(page)
    for dots in (2, 1):
        chrome.send('Emulation.setDeviceMetricsOverride', {'width': 400, 'height': 300, 'deviceScaleFactor': dots, 'mobile': False})
        page.wait_for_function(f'rig.canvas.width==={400 * dots}')
    assert page.evaluate('()=>{const g=rig.renderer.getContext();rig.close();return new Promise(r=>setTimeout(()=>r(g.isContextLost()),300))}'), 'a closed stage must give its chip back'
    browser.close()
assert not [e for e in errors if "'trim'" not in e], errors   # a shader that was being built when the chip went away
print('Lost pictures passed: words beside the lesson, a still front page, no empty frame, other screens, closed stages.')
