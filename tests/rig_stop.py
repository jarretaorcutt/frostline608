"""Leaving a step while the machine is still changing. Walls that were turning to glass must end as glass, and a machine
that was coming apart must end apart, or the "See inside" button says one thing and the picture another.
Run: python tests/rig_stop.py http://127.0.0.1:8111/   (needs the site running at that address)"""
from playwright.sync_api import sync_playwright
import os
import sys

BASE = sys.argv[1]
GLASS = """()=>{const o=[];rig.world.traverse(m=>{const p=m.userData.pane;if(p&&m.userData.clear!==undefined)o.push([p.material.uniforms.k.value,m.userData.clear?1:0,m.layers.mask&1])});return o}"""
HALF = """([on,ms])=>new Promise(res=>{sys.open(on,ms);setTimeout(()=>{const k=[];rig.world.traverse(m=>{const p=m.userData.pane;if(p)k.push(p.material.uniforms.k.value)});rig.stop();res(k)},ms/2)})"""
APART = """ms=>new Promise(res=>{const at=()=>{const o=[];rig.world.traverse(p=>{if(p.userData.out)o.push(p.position.toArray())});return o};
 rig.apart(1,ms);setTimeout(()=>{const mid=at();rig.stop();const end=at();rig.apart(1,0);res({mid,end,whole:at()})},ms/2)})"""
errors = []
with sync_playwright() as p:
    browser = p.chromium.launch(channel=os.getenv('BROWSER_CHANNEL', 'chrome'))
    page = browser.new_context(viewport={'width': 900, 'height': 600}).new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(BASE + 'tests/rig_stage.html?split=1&load=hands,parts,cycle,flow,gear/outdoor,gear/indoor,gear/tools,gear/split&rigq=-2')
    page.wait_for_function('window.ready&&window.sys', timeout=60000)
    for on in (True, False):
        half = page.evaluate(HALF, [on, 900])
        assert any(.02 < k < .98 for k in half), ('the change should be caught half way', on, half[:6])
        panes = page.evaluate(GLASS)
        assert panes, 'there are walls to look through'
        for k, clear, solid in panes:
            assert k == clear and bool(solid) != bool(clear), ('a wall was left half glass', on, k, clear, solid)
    moved = page.evaluate(APART, 900)
    if moved['mid']:
        assert moved['mid'] != moved['whole'], 'the machine should be caught half way'
        assert moved['end'] == moved['whole'], 'a machine left while coming apart ends apart'
    assert not errors, errors
    print(f"Stopping passed: {len(panes)} walls end as glass or solid, {len(moved['mid'])} parts end where they belong.")
    browser.close()
