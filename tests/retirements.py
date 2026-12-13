from playwright.sync_api import sync_playwright
from pathlib import Path

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page()
    page.route("https://**/*", lambda r: r.abort())
    page.route('http://localhost/game',lambda r:r.fulfill(path=Path('Cycling_Race_Simulation_V1.html'),content_type='text/html'))
    page.goto('http://localhost/game',wait_until='domcontentloaded')
    for card, die in [(4,2),(9,6)]:
        result = page.evaluate("""([card,die])=>{
          autoSave=()=>{};render=()=>{};
          s={officialRoad:true,r:[{name:'A',energy:70},{name:'B',energy:70}],km:10,groups:[[0,1]],out:[],logs:[],pendingEvent:{roll:null}};
          setEventRoll(card);
          groupDie(1);groupContinue();
          crsOfficialEventDie(die);
          crsOfficialEventApply();
          return [s.out.length,s.groups.flat().length,s.logs.join(' ')]
        }""",[card,die])
        assert result[:2]==[1,1] and 'Ritirati:' in result[2],result
    page.reload()
    page.evaluate("""()=>{
      const riders=Array.from({length:50},(_,i)=>({bib:i+1,name:'Test '+i,attributes:{HIL:70,STA:80}}));
      seasonWrite({schema:1,year:2026,riders,archive:[],active:{id:'tdu-2026',riders,results:Object.fromEntries(riders.map(r=>[r.bib,{seconds:200}]))}});
      crsRoadStart()
    }""")
    page.set_default_timeout(3000)
    page.fill('#dnsDie','100')
    page.get_by_role('button',name='Conferma dado fisico',exact=True).click()
    ids=page.evaluate('seasonRead().active.dns[1].bibs')
    assert len(set(ids))==5
    page.reload()
    page.evaluate('seasonContinue()')
    page.get_by_role('button',name='CONFERMA E VAI ALLA FUGA').click()
    assert page.evaluate('seasonRead().active.dns[1].bibs')==ids
    assert not set(ids).intersection(page.evaluate('seasonRead().active.road1.deck'))
    page.evaluate("""()=>{
      const d=seasonRead(),b=d.active.road1;
      b.decisions=b.deck.map(bib=>({bib,join:false}));
      seasonWrite(d);crsRoadEngineOpen()
    }""")
    assert page.evaluate('s.r.length')==45
