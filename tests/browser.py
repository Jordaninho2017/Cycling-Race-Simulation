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
    browser.close()
    print("OK: V3.55, restore, export, protected save, dice, finish, PDF and", len(keys), "views")
