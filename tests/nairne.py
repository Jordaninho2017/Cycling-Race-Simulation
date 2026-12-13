from playwright.sync_api import sync_playwright
from pathlib import Path

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page()
    page.route("https://**/*", lambda r: r.abort())
    page.route('http://localhost/game',lambda r:r.fulfill(path=Path('Cycling_Race_Simulation_V1.html'),content_type='text/html'))
    page.goto('http://localhost/game',wait_until='domcontentloaded')
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('dialog',lambda d: (errors.append(d.message) if d.type=='alert' and not d.message.startswith("Backup ripristinato") else None,d.accept()))
    page.set_default_timeout(4000)
    prior=page.evaluate("""()=>{
     const riders=Array.from({length:60},(_,i)=>({...base[i%base.length],firstcycling_id:i+1,bib:i+1,name:'Test '+i}));
     const r=riders.map((x,i)=>({...x,energy:65,pts:legacyFinish[i]??0,gpm:0}));
     const e={done:true,km:120.6,r,finishPointsV354:true,results:r.map((_,i)=>({i,time:i})),sprintHistory:[],logs:[]};
     for(const [key,kms,scale,title] of [['pts',[10.8,68.2,99.7],[5,3,1],'Traguardo volante'],['gpm',[44.3,75.8,107.3],[5,3,2,1],'GPM · categoria 3']]){
      kms.forEach((km,j)=>{
       const rows=scale.map((points,k)=>{const i=j*4+k;r[i][key]+=points;return {i,points}});
       e.sprintHistory.push({km,rows,title});
      });
     }
     const deck=r.slice(0,40).map(x=>x.bib);
     const sprintHistory=tduRules.stages[2].events.map(({kind,category,km,points})=>({
       km,title:kind==='finish'?'Arrivo finale':kind==='sprint'?'Traguardo volante':'GPM · categoria '+category,
       rows:r.slice(0,kind==='finish'?59:points.length).map((_,i)=>({i,points:points[i]??0}))
     }));
     const road2={stage:2,rule:33,deck,decisions:deck.map(bib=>({bib,join:false})),engine:{
      r,stage:2,startDeck:deck,officialRoad:true,index:26,results:e.results.slice(0,59),groups:[e.results.slice(0,59).map(x=>x.i)],out:[59],done:true,km:148.1,sprintHistory}};
     const active={id:'tdu-2026',riders,results:Object.fromEntries(riders.map(r=>[r.bib,{seconds:200+r.bib}])),road1:{engine:e},road2};
     seasonWrite({schema:1,year:2026,riders,archive:[],active});seasonSummary();
     return road2;
    }""")
    page.evaluate("document.getElementById('worldEnter').click()")
    assert not errors,errors
    page.fill('#dnsDie','71')
    page.get_by_role('button',name='Conferma dado fisico',exact=True).click()
    page.get_by_role('button',name='CONFERMA E VAI ALLA FUGA').click()
    assert not errors,errors
    page.evaluate("""async ()=>{
      for(let j=0;j<40;j++){
        const input=document.getElementById('roadDie');
        if(input){input.value='1';await crsRoadRoll(true)}
        crsRoadConfirm();
      }
    }""")
    page.get_by_text("PARTENZA · KM 10",exact=True).click()
    page.evaluate("advance()")
    assert page.evaluate('s.stage===3&&s.r.length===57&&s.km===10&&officialDeck(s,s.pendingEvent)===1')
    page.reload()
    page.evaluate("seasonContinue()")
    assert page.evaluate('s.stage===3&&s.pendingEvent.roll===null')
    page.evaluate("setEventRoll(4);groupDie(1);groupContinue();crsOfficialEventDie(1);crsOfficialEventApply()")
    assert page.evaluate("s.out.length===1")
    for j in range(95):
        status=page.evaluate("""()=>{
          if(s.done)return 'done';
          if(s.sprintReview)crsSprintReviewContinue();
          else if(s.pendingEvent){
            setEventRoll(100);
            const o=s.pendingEvent.official;
            if(o.need)throw Error('wrong fixture card '+o.need.need);
            crsOfficialEventApply();
          }else if(s.pendingGpm){
            const q=s.pendingGpm;
            if(q.finish&&flyingWeights(q).SPR!==0.6)throw Error("Flat finish");
            for(const i of s.groups.flat())q.rolls[i]??=i%10+1;
            advance();
            let remaining=1200;
            while(s.pendingGpm?.step!=null&&--remaining)gpmMove(s.pendingGpm.step,1);
            if(!remaining)throw Error("GPM sequence stalled");
          }else if(s.pendingGap){
            while(s.pendingGap){
              setGapDie(30);advance();setGapDie(22);advance();
            }
          }else advance();
          const saved=seasonRead().active.road3.engine;
          if(saved.km!==s.km||saved.index!==s.index||saved.done!==s.done)throw Error('autosave '+s.km);
          return s.km;
        }""")
        if status=='done':
            break
    assert status=='done', status
    assert page.evaluate('seasonRead().active.road2')==prior
    assert page.evaluate("""()=>{
      const info=crsRankData(seasonRead());
      return [info.rows.length,info.third.passages.length,info.rec.stages.length,info.third.results[0].bonusCs>=1000,s.km]
    }""")==[56,5,4,True,140.8]
    with page.expect_download() as save:
        page.evaluate("worldBackup(true)")
    page.evaluate("d=>seasonRestore(new File([d],'backup.json'))",save.value.path().read_text())
    page.reload()
    page.evaluate("seasonContinue()")
    assert page.evaluate("crsRankData(seasonRead()).third.results.length")==56
    assert page.evaluate("Object.keys(crsTabs).every(k=>crsRankOpen(k,true).includes('section'))")
    assert not errors,errors
