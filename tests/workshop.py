"""Test the WebGL model, schematic, learning checks, P–T and simulated voltmeter."""
import sys,os
from pathlib import Path
from playwright.sync_api import sync_playwright
entry=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'simulator.html'
with sync_playwright() as p:
    b=p.chromium.launch(channel=os.getenv('BROWSER_CHANNEL','chrome'),args=['--enable-unsafe-swiftshader'])
    t=b.new_page(viewport=dict(width=1280,height=720),reduced_motion="reduce")
    t.set_default_timeout(13000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.goto(entry.as_uri()+"#calls")
    def w(cmd): t.locator('[data-w="'+cmd+'"]').first.click()
    t.locator('nav [data-svc=inside]').click()
    assert t.locator('#wOrbit canvas').count()==1, errors
    w('explode');w('spinL');w('home');w('diagram')
    for part,idx in enumerate([1,0,2,1]):
        w('p'+str(part));w('ans'+str((idx+1)%3));w('ans'+str(idx))
        assert 'Correct' in t.locator('.w-response').inner_text()
    print("WebGL and cycle diagram passed",flush=True)
    w('pt');w('clamp0');w('clamp1')
    lines=[int(v.split()[0]) for v in t.locator('.w-lcd').all_text_contents()]
    saturation=[int(x) for x in t.eval_on_selector_all('.hi','ns=>ns.map(n=>n.closest("table").rows[1].cells[n.cellIndex].innerText)')]
    def submit(a,c):
        t.fill('#temp0',str(a));t.fill('#temp1',str(c));t.click('#wForm button')
    submit(0,0)
    assert 'Recheck' in t.inner_text('#wFeedback')
    submit(lines[0]-saturation[0],saturation[1]-lines[1])
    assert 'Correct' in t.inner_text('#wFeedback')
    w('ai')
    for k in [1,0,2,1]:
        w('claim'+str(k))
        assert 'Correct' in t.inner_text('.w-response')
        w('advance')
    w('controls')
    for _ in range(3):
        for i in range(3):w('probe'+str(i))
        live=sum('24 V' in s for s in t.locator('.w-probes button').all_text_contents())
        w('fault'+str(live))
        assert 'Correct' in t.inner_text('#wFeedback')
        w('newAC')
    t.keyboard.press('Escape')
    assert t.evaluate('Object.values(state.career.concepts).filter(Boolean).length')==10
    print("P–T, controls, tracking passed",flush=True)
    t.set_viewport_size({'width':375,'height':820})
    t.add_init_script('HTMLCanvasElement.prototype.getContext=new Proxy(HTMLCanvasElement.prototype.getContext,{apply(fn,obj,args){if(args[0]==="webgl2")return null;return Reflect.apply(fn,obj,args)}})')
    t.reload()
    t.locator('nav [data-svc=inside]').click()
    assert t.locator('.w-schematic').count()
    for k in ['inside','pt','controls','ai']:
        w(k)
        assert t.evaluate('overlay.scrollWidth<=overlay.clientWidth+1')
    assert not errors,errors
    print("Mobile fallback passed")
    b.close()
