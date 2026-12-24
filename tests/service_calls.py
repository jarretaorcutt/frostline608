"""Verify dispatch, evidence, correction, interlocks, cycles, ranks, coaching and persistence."""
from pathlib import Path
import sys,os
from playwright.sync_api import sync_playwright
entry=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'simulator.html'
with sync_playwright() as p:
    browser=p.chromium.launch(channel=os.getenv('BROWSER_CHANNEL','chrome'))
    tab=browser.new_page(viewport={'width':1280,'height':720},reduced_motion="reduce")
    errors=[]
    tab.on('pageerror',lambda e: errors.append(str(e)))
    tab.set_default_timeout(6000)
    tab.goto(entry.as_uri()+"#calls")
    click=lambda s:tab.locator(s).first.click()
    svc=lambda n:click('[data-svc="'+n+'"]')
    kit=lambda n:click('[data-kit="'+n+'"]')
    site=lambda n:click('[data-site2="'+str(n)+'"]')
    read=lambda:tab.evaluate('state.career.current')
    def drag(k,n):
        tab.locator('[data-kit="'+k+'"]').drag_to(tab.locator('[data-site2="'+str(n)+'"]'))
    if not tab.evaluate("state.still"):
        click('[data-do=prefs]');click('[data-do=still]');click('[data-do=close]')
    for f in range(3):
        assert read()['family']==f
        if f==1:
            tab.set_viewport_size({'width':390,'height':844})
        if f==2:
            tab.set_viewport_size({'width':1366,'height':768})
        site('plate')
        if not f:
            svc('unsafe')
            assert not read()['discovered'] and read()['safety']==80
        svc('logplate')
        if f==0:
            drag('probe',0)
            assert len(read()['scans'][0])==1
        for i in range(3):
            if f or i: site(i)
            if not f: site(i)
        svc('plan')
        c=read()
        ans=[next(i for i,d in enumerate(c['signals']) if min(d)>70),int(not c['works']),int(not c['anomaly'])][f]
        for idx,j in enumerate([ans,0,2 if f==2 else 0]):
            if f==idx==0:svc('pick-'+str((j+1)%3))
            svc('pick-'+str(j));svc('accepted')
        if f==0:
            kit('blue');site('high')
            assert len(read()['events'])==3
            site('low')
        else:kit('blue');site('low')
        kit('red');site('high');svc('tare')
        if not f:
            svc('runMotor');assert not read()['running']
        svc('valve-0');svc('valve-1')
        for num in range(1+int(c['needsHold'])):
            svc('runMotor')
            tab.wait_for_function("state.career.current.fraction===1",timeout=16000)
            svc('runMotor')
            tab.wait_for_function('state.career.current.step===4',timeout=10000)
            svc('resolve');svc('verdict-0')
        assert read()['done']
        print('Passed family', f,'at',read()['amount'],'lb.',flush=True)
        if f<2:svc('new')
    click('dialog [data-svc=career]');svc('adaptive')
    for i in range(3):
        svc('drill-0');svc('more')
    assert '3 / 3' in tab.locator('dialog').inner_text()
    kept=tab.evaluate("Record.tries({kind:'sim'}).map(t=>[t.ref,t.done,t.end>0])")
    assert kept==[['calls',1,True]]*3+[['coach',3,True]],kept
    tab.reload()
    assert tab.evaluate('state.career.cleared===3 && state.career.clean===2 && state.career.drills===1')
    assert not errors,errors
    print('Passed coaching, persistence and score.')
    browser.close()
