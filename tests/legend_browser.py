"""Browser regression using synthetic ratings; never touches a user's real save."""
import base64
import json
import os
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

header="ID;Nome;Cognome;Squadra;ID_squadra;ID_regione;Data_nascita_PCM;Foto;MTN;MM;HIL;DHI;BA_PCM;TTR;PRL;FLA;COB;SPR;ACC;STA;RES;REC"
rows=[header]
evidence=[]
for team in range(1,38):
    for j in range(1,9):
        rid=str(team*100+j)
        name=f"Nome{team} Corridore{j}"
        rows.append(";".join([rid,f"Nome{team}",f"Corridore{j}",f"Club {team}",str(team),"201","20020101",f"photo{rid}"]+["75"]*14))
        evidence.append([rid,name,1970,"Fixture"])
bundle=dict(schema=1,kind="crs-legend-catalog",csv="\n".join(rows),evidence=evidence)
if len(sys.argv)>1:
    bundle=json.loads(Path(sys.argv[1]).read_text())
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    fixture=Path(tmp)/"catalog.json"
    fixture.write_text(json.dumps(bundle))
    exe=os.environ.get("PLAYWRIGHT_CHROMIUM_EXECUTABLE")
    browser=pw.chromium.launch(**({"executable_path":exe} if exe else {}))
    page=browser.new_page(viewport={"width":1280,"height":800})
    errors=[];alerts=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    def dialog(d):
        if d.type=="alert":
            alerts.append(d.message)
        d.accept()
    page.on("dialog",dialog)
    page.route("https://**/*",lambda r:r.abort())
    page.route("http://localhost/game*",lambda r:r.fulfill(path=Path("Cycling_Race_Simulation_V1.html"),content_type="text/html"))
    page.goto("http://localhost/game")
    # Existing 2026 season with prologue and two completed road stages.
    # Fixture mirrors the pre-Legend Nairne regression, not a real user save.
    page.evaluate("""()=>{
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
     seasonWrite({schema:1,year:2026,riders:base,archive:[],active});seasonSummary();crsDbSync();
         }""")
    prior_rank=page.evaluate("JSON.stringify(crsRankData(seasonRead()))")
    prior=page.evaluate("localStorage.getItem('crs-official-2026')")
    assert prior and page.evaluate("!crsIsLegend&&seasonRead().riders.length>0")
    page.select_option("#worldSeason","legends")
    page.wait_for_url("**/game?season=legend")
    assert page.evaluate("crsIsLegend&&seasonRead().riders.length===0")
    page.locator("#legendArchiveInput").set_input_files(fixture)
    page.wait_for_function("seasonRead().riders.length>0")
    assert page.evaluate("seasonRead().riders.length===legendCatalog(legendGetBundle()).length")
    assert page.evaluate("localStorage.getItem('crs-official-2026')")==prior
    assert page.evaluate("crsDbSync().riders.every(r=>r.firstcycling_id.startsWith('legend:'))")
    assert page.evaluate("(()=>{let r=seasonRead().riders.find(r=>r.eligible);return crsPhotoMatch(r.photoKey+'.png',seasonRead().riders)===r.firstcycling_id})()")
    assert page.locator('#worldHome').get_by_role('button',name='Carica foto Legend',exact=True).is_visible()
    page.locator("#worldEnter").click()
    assert page.locator('#card').get_by_role('button',name='Carica foto Legend',exact=True).is_visible()
    assert page.locator("#legendDraftCount").inner_text().startswith("140 / 140")
    assert page.locator('[id^="legendRoles"] tbody tr').count()==140
    assert page.locator('#legendRoles0 tbody tr').count()==7
    assert page.evaluate("legendDraft.every(slot=>new Set(slot.riderIds).size===7)")
    # Real UI: substitute a WorldTour club with a Continental and recall a protected leader.
    continental=page.evaluate("legendTeams(seasonRead().riders).find(t=>t.category==='Continental').id")
    page.locator('#legendSlot0').click()
    page.get_by_label('Sostituisci squadra 1',exact=True).select_option(continental)
    assert page.evaluate("legendDraft[0].teamId")==continental
    ids=page.evaluate("""()=>{const t=legendTeams(seasonRead().riders).find(t=>t.id===legendDraft[0].teamId);
      const automatic=legendAutomaticTeam(t);return [legendDraft[0].riderIds[0],automatic.restIds[0]||t.eligible.find(r=>!legendDraft[0].riderIds.includes(r.pcmId)).pcmId]}""")
    team_panel=page.locator('#legendSlot0').locator('..')
    team_panel.get_by_text('Modifica i convocati',exact=True).click()
    team_panel.locator(f'input[value="{ids[0]}"]').uncheck()
    assert page.locator('#legendConfirmButton').is_disabled()
    team_panel.locator(f'input[value="{ids[1]}"]').check()
    assert page.locator('#legendConfirmButton').is_enabled()
    chosen=page.evaluate("legendDraft.flatMap(x=>x.riderIds).sort()")
    page.reload()
    page.locator('#worldEnter').click()
    assert page.evaluate("legendDraft.flatMap(x=>x.riderIds).sort()")==chosen
    assert page.evaluate("legendDraft[0].teamId")==continental
    page.get_by_role("button",name="Conferma e inizia il prologo").click()
    assert page.evaluate("seasonRead().active.riders.map(r=>r.pcmId).sort()")==chosen
    assert page.evaluate("seasonRead().active.riders.every(r=>r.legendRole&&r.legendRoleKey)")
    assert page.evaluate("seasonRead().active.legend&&seasonRead().active.riders.length===140")
    # Load a real PNG via the visible button in the prologue, not the database.
    first=page.evaluate("seasonRead().active.riders[0]")
    second=page.evaluate("seasonRead().active.riders[1]")
    png=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf5sAAAAASUVORK5CYII=')
    folder=Path(tmp)/'ProCyclistPhoto'
    folder.mkdir()
    (folder/(first['photoKey']+'.png')).write_bytes(png)
    page.locator('#tduD1').fill('6')
    page.locator('#tduD2').fill('7')
    with page.expect_file_chooser() as picker:
        page.locator('#crsOfficial').get_by_role('button',name='Carica foto Legend',exact=True).click()
    picker.value.set_files(str(folder))
    page.wait_for_function('id=>privatePhotos.has(id)',arg=first['firstcycling_id'])
    page.wait_for_function("document.querySelector('.tduRider img').naturalWidth>0")
    assert page.locator('#tduD1').input_value()=='6' and page.locator('#tduD2').input_value()=='7'
    assert page.locator('#crsOfficial .legendPhotoStatus').inner_text().endswith('1 / 140 partenti con foto')
    assert page.evaluate("Object.keys(seasonRead().active.results).length===0")
    assert page.evaluate("legendPrologueCalculation({prl:79,d1:1,d2:5,total:85,seconds:245})")==['PRL 79 + 1 + 5 = 85','330 − 85 = 245 s','Tempo: 4 min 05 s']
    page.evaluate("""async()=>{$('tduD1').value='6';$('tduD2').value='7';await crsTduRoll(true)}""")
    steps=page.evaluate("legendPrologueCalculation(seasonRead().active.pendingPrologue)")
    assert all(x in page.locator('.tduTime').inner_text() for x in steps)
    page.get_by_role('button',name='CONFERMA ARRIVO E SALVA').click()
    assert all(x in page.locator('.tduLast').inner_text() for x in steps[:2])
    assert page.evaluate("Object.keys(seasonRead().active.results).length===1")
    assert page.evaluate("(()=>{let r=Object.values(seasonRead().active.results)[0];return r.seconds===330-r.prl-13})()")
    page.reload()
    page.evaluate("seasonContinue()")
    assert page.evaluate("Object.keys(seasonRead().active.results).length===1")
    page.wait_for_function('id=>privatePhotos.has(id)',arg=first['firstcycling_id'])
    single=Path(tmp)/'single.png';single.write_bytes(png)
    with page.expect_file_chooser() as picker:
        page.get_by_role('button',name='Foto del ciclista',exact=True).click()
    picker.value.set_files(str(single))
    page.wait_for_function('id=>privatePhotos.has(id)',arg=second['firstcycling_id'])
    page.wait_for_function("document.querySelector('.tduRider img').naturalWidth>0")
    assert page.evaluate("Object.keys(seasonRead().active.results).length===1")
    # Synthetic continuation of the prologue, using the existing formula.
    page.evaluate("""()=>{
      const d=seasonRead(),a=d.active;
      const remaining=a.riders.filter(r=>!a.results[r.bib]);
      for(const r of remaining){
       const prl=r.attributes.PRL,total=prl+10,result={bib:r.bib,prl,d1:5,d2:5,total,seconds:330-total};
       if(r===remaining.at(-1))a.pendingPrologue=result;else a.results[r.bib]=result;
      }
      seasonWrite(d);
    }""")
    page.evaluate("crsTduOpen()")
    page.get_by_role('button',name='CONFERMA ARRIVO E SALVA').click()
    assert page.locator('#prologueFinish').is_visible()

    assert page.evaluate("(()=>{let x=crsRankData(seasonRead());return !x.originalField&&x.field.every(r=>r.team===seasonRead().active.riders.find(a=>a.bib===r.bib).team)&&x.nations.length===0})()")
    # Completed prologue opens the final 140-row results view without writing DNS.
    completed=page.evaluate("localStorage.getItem('crs-official-legend')")
    page.evaluate("crsTduOpen()")
    assert page.locator('#prologueFinish').is_visible()
    assert page.locator('#prologueFinalTable tbody tr').count()==140
    assert page.evaluate("!seasonRead().active.dns&&!seasonRead().active.road1")
    assert page.evaluate("localStorage.getItem('crs-official-legend')")==completed
    page.locator('#prologueFinish').get_by_role('button',name='Generale',exact=True).click()
    assert page.locator('#card').is_visible()
    page.locator('#card').get_by_role('button',name='Chiudi',exact=True).click()
    page.get_by_role('button',name='PROSEGUI ALLA TAPPA 1 · TANUNDA').click()
    assert page.locator('#dnsDie').is_visible()
    assert page.evaluate("localStorage.getItem('crs-official-legend')")==completed
    page.evaluate("dnsRoll(1,40);crsRoadStart(true)")
    page.evaluate("""async()=>{
      for(let j=0;j<40;j++){
        const input=$('roadDie');
        if(input){input.value='6';await crsRoadRoll(true)}
        crsRoadConfirm();
      }
    }""")
    assert page.evaluate("seasonRead().active.road1.decisions.length===40")
    page.evaluate("crsRoadEngineOpen();advance()")
    assert page.evaluate("s.officialRoad&&s.km===10&&seasonRead().active.road1.engine.km===10")
    with page.expect_download() as save:
        page.evaluate("worldBackup(true)")
    backup=save.value.path().read_text()
    d=json.loads(backup)
    assert d["mode"]=="legend" and d["legendCatalog"]["kind"]=="crs-legend-catalog"
    assert "riders" not in d and d["active"]["road1"]["engine"]["km"]==10
    assert page.evaluate("localStorage.getItem('crs-official-2026')")==prior
    page.goto("http://localhost/game")
    assert page.evaluate("localStorage.getItem('crs-official-2026')")==prior
    page.evaluate("async d=>seasonRestore(new File([d],'legend.json'))",backup)
    assert any("Backup ufficiale non valido" in a for a in alerts),alerts
    assert page.evaluate("localStorage.getItem('crs-official-2026')")==prior
    page.goto("http://localhost/game?season=legend")
    page.evaluate("async d=>seasonRestore(new File([d],'2026.json'))",prior)
    assert any("backup LEGEND" in a for a in alerts),alerts
    page.evaluate("seasonContinue()")
    assert page.evaluate("s.km===10&&s.officialRoad")
    # Finish the actual first stage with deterministic test rolls, then verify the
    # historical club names, points, and the next-stage DNS/fuga handover.
    for step in range(110):
        status=page.evaluate("""()=>{
          if(s.done)return 'done';
          if(s.sprintReview)crsSprintReviewContinue();
          else if(s.pendingEvent){
            setEventRoll(100);
            const o=s.pendingEvent.official;
            if(o.need)throw Error('unexpected fixture card');
            crsOfficialEventApply();
          }else if(s.pendingGpm){
            const q=s.pendingGpm;
            for(const i of s.groups.flat()){
              q.rolls[i]??=i%10+1;
              if(q.energy)q.energy[i]??=i%6+1;
            }
            advance();
            let remaining=1200;
            while(s.pendingGpm?.step!=null&&--remaining)gpmMove(s.pendingGpm.step,1);
            if(!remaining)throw Error('GPM sequence stalled');
          }else if(s.pendingGap){
            let remaining=500;
            while(s.pendingGap&&--remaining){setGapDie(30);advance();setGapDie(22);advance()}
            if(!remaining)throw Error('Gap sequence stalled');
          }else advance();
          const saved=seasonRead().active.road1.engine;
          if(saved.km!==s.km||saved.index!==s.index||saved.done!==s.done)throw Error('autosave '+s.km);
          return s.km;
        }""")
        if status=="done": break
    assert status=="done",status
    assert page.evaluate("""()=>{
      const d=seasonRead(),x=crsRankData(d);
      return x.road&&x.rec.stages.length===2&&x.field.every(r=>r.team===d.active.riders.find(a=>a.bib===r.bib).team)&&x.nations.length===0&&x.points.length>0;
    }""")
    page.evaluate("worldRace(false);stageTwoEnter();dnsRoll(2,40);uraidlaStart(true)")
    page.evaluate("""async()=>{
      for(let j=0;j<40;j++){
        const input=$('roadDie');
        if(input){input.value='6';await crsRoadRoll(true)}
        crsRoadConfirm();
      }
      crsRoadEngineOpen();
    }""")
    assert page.evaluate("""()=>s.stage===2&&s.r.every(r=>r.team===seasonRead().active.riders.find(a=>a.bib===r.bib).team)""")
    assert page.evaluate("localStorage.getItem('crs-official-2026')")==prior
    # Round-trip through homepage picker after saving Legend stage 2.
    page.evaluate("worldRace(false)")
    legend_before=page.evaluate("localStorage.getItem('crs-official-legend')")
    page.select_option("#worldSeason","2026")
    page.wait_for_url("**/game")
    assert page.evaluate("localStorage.getItem('crs-official-2026')")==prior
    assert page.evaluate("JSON.stringify(crsRankData(seasonRead()))")==prior_rank
    assert page.evaluate("seasonRead().active.road2.engine.done")
    page.select_option("#worldSeason","legends")
    page.wait_for_url("**/game?season=legend")
    assert page.evaluate("localStorage.getItem('crs-official-legend')")==legend_before
    assert page.evaluate("localStorage.getItem('crs-official-2026')")==prior
    assert not errors,errors
    print("OK Legend import, editable startlist, physical dice, DNS, breakaway, saved race, backup and cross-season isolation")
    browser.close()
