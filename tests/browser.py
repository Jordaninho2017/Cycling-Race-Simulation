"""Run from repository root with Python Playwright, Chromium and a local season JSON."""
import json
import shutil
import subprocess
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

season = json.loads(Path(sys.argv[1]).read_text())
filename = "Cycling_Race_Simulation_V1.html"
stable = subprocess.check_output(["git", "show", "d45395300a8e21c915b806188f2c4fda52f52285:" + filename])
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    def dialog(d):
        if d.type != "confirm" and not d.message.startswith("Backup ripristinato"):
            errors.append(d.message)
        d.accept()

    def route(r):
        if r.request.url == "http://localhost/stable":
            r.fulfill(body=stable, content_type="text/html")
        elif r.request.url == "http://localhost/dev":
            r.fulfill(path=filename, content_type="text/html")
        else:
            r.abort()

    page.on("dialog", dialog)
    page.route("**/*", route)
    page.goto("http://localhost/stable")
    page.evaluate("d=>seasonWrite(d)", season)
    page.goto("http://localhost/dev")
    page.evaluate("seasonContinue()")
    assert page.evaluate("seasonRead().active") == season["active"]
    assert page.locator("#card tbody tr").count() == len(season["active"]["riders"])
    with page.expect_popup() as popup:
        page.evaluate("crsRankPrint()")
    paper = popup.value
    paper.wait_for_load_state()
    keys = page.evaluate("Object.keys(crsTabs)")
    assert paper.locator("section").count() == len(keys)
    for i, key in enumerate(keys):
        page.evaluate("key=>crsRankOpen(key)", key)
        assert page.locator("#card section").inner_html() == paper.locator("section").nth(i).inner_html(), key
    assert paper.pdf(format="A4").startswith(b"%PDF")
    page.evaluate("document.getElementById('card').close()")
    with page.expect_download() as downloaded:
        page.evaluate("worldBackup()")
    restored = json.loads(downloaded.value.path().read_text())
    assert restored["active"] == season["active"]
    page.evaluate("d=>seasonRestore(new File([JSON.stringify(d)],'test.json'))", restored)
    page.reload()
    assert page.evaluate("seasonRead().active") == season["active"]
    assert page.evaluate("JSON.parse(localStorage.getItem('crs-official-2026-before-v356')).active") == season["active"]
    assert page.evaluate("""()=>{
        const d=seasonRead();
        d.active.road1.engine.results[0].time++;
        try {seasonWrite(d);return false} catch(e){return e.message.includes('Tanunda')}
    }""")
    page.evaluate("void crsVisualDice([5],10,'test')")
    page.wait_for_timeout(2600)
    assert page.evaluate("crsVisualBusy")
    page.get_by_role("button", name="CONTINUA", exact=True).last.click(timeout=3000)
    assert not page.evaluate("crsVisualBusy")
    # Exercise race completion twice on an isolated copy without writing it.
    assert page.evaluate("""()=>{
        const original=seasonRead().active.road1.engine;
        s=structuredClone(original);
        s.done=false;
        s.r.forEach(r=>{r.pts=0;r.gpm=0});
        const energy=s.r.map(r=>r.energy);
        completeTimes();completeTimes();
        return s.r.reduce((n,r)=>n+r.pts,0)===140 &&
          s.r.every((r,i)=>r.gpm===0&&r.energy===energy[i]) &&
          JSON.stringify(s.results)===JSON.stringify(original.results);
    }""")
    assert not errors, errors
    page.set_default_timeout(5000)
    page.evaluate("seasonContinue()")
    page.locator("#card").get_by_text("INIZIA TAPPA 2", exact=False).first.click()
    page.locator("#dnsDie").fill("40")
    page.get_by_role("button",name="Conferma dado fisico",exact=True).click()
    page.get_by_role("button",name="CONFERMA E VAI ALLA FUGA").click()
    assert page.evaluate("seasonRead().active.road2.deck.length")==40, errors
    page.evaluate("""async ()=>{
      for(let j=0;j<40;j++){
        const input=document.getElementById('roadDie');
        if(input){input.value='6';await crsRoadRoll(true)}
        crsRoadConfirm();
      }
    }""")
    page.get_by_text("PARTENZA · KM 10",exact=True).click()
    assert page.evaluate("s.stage===2&&s.km===0&&route.length===26"), errors
    page.evaluate("advance()")
    page.reload()
    page.evaluate("seasonContinue()")
    assert page.evaluate("s.km===10&&s.pendingEvent.roll===null")
    assert page.evaluate("officialDeck(s,s.pendingEvent)===4")
    page.evaluate("setEventRoll(2)")
    page.locator("#groupPhysical").fill("1")
    page.get_by_role("button", name="Conferma D100 gruppo fisico").click()
    assert page.evaluate("s.pendingEvent.groupDraw.index===0&&!s.pendingEvent.official")
    page.reload()
    page.evaluate("seasonContinue()")
    assert page.evaluate("s.pendingEvent.groupDraw.dice.join()==='1'&&!s.pendingEvent.official")
    page.locator("#gpmpanel").get_by_role("button", name="CONTINUA", exact=True).click()
    assert page.evaluate("s.pendingEvent.official.need===6")
    page.evaluate("crsOfficialEventDie(1);crsOfficialEventApply();advance()")
    page.evaluate("""()=>{
        const i=s.groups.flat().find(i=>!s.pendingGpm.autoRolls?.[i]);
        gpmRoll(i,7);
    }""")
    assert page.evaluate("s.pendingGpm.reviewRider!=null")
    with page.expect_download() as save:
        page.evaluate("worldBackup(true)")
    mid=json.loads(save.value.path().read_text())
    page.evaluate("d=>seasonRestore(new File([JSON.stringify(d)],'stage2.json'))",mid)
    page.reload()
    page.evaluate("seasonContinue()")
    assert page.evaluate("s.pendingGpm.rolls[s.pendingGpm.reviewRider]===7")
    page.evaluate("crsGpmContinue()")
    # Accelerate only the isolated test. The game itself waits for user input.
    for j in range(65):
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
            if(q.finish&&flyingWeights(q).MM!==0.6)throw Error("MM finish");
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
          const saved=seasonRead().active.road2.engine;
          if(saved.km!==s.km||saved.index!==s.index||saved.done!==s.done)throw Error('autosave '+s.km);
          return s.km;
        }""")
        if status=='done':
            break
    assert status=='done', status
    page.reload()
    page.evaluate("seasonContinue()")
    assert page.evaluate("""()=>{
     const d=seasonRead(),info=crsRankData(d);
     return [info.rows.length,info.second.passages.length,info.points.reduce((n,r)=>n+r.points,0),info.rec.bonuses.reduce((n,r)=>n+r.bonusCs,0),d.active.road2.engine.km]
    }""")==[140,6,675,7000,148.1]
    assert page.evaluate("seasonRead().active.road1")==season["active"]["road1"]
    assert page.evaluate("seasonRead().active.results")==season["active"]["results"]
    assert not errors, errors

    page.evaluate("crsRankOpen('uraidla')")
    assert page.locator('#card tbody tr').count()==140
    with page.expect_popup() as popup:
        page.evaluate("crsRankPrint()")
    paper=popup.value
    paper.wait_for_load_state()
    assert 'Dopo Uraidla' in paper.locator('body').inner_text()
    assert paper.pdf(format='A4').startswith(b'%PDF')
    with page.expect_download() as save:
        page.evaluate("worldBackup()")
    final=json.loads(save.value.path().read_text())
    page.evaluate("d=>seasonRestore(new File([JSON.stringify(d)],'finish.json'))",final)
    assert page.evaluate('seasonRead().active')==final['active']
    assert not errors, errors
    browser.close()
    print("OK: V3.55, restore, export, protected save, dice, finish, PDF and", len(keys), "views")
