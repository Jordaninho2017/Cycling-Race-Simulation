"""Open the downloaded HTML on a local test origin, with an isolated Chromium profile."""
import shutil
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    page.set_default_timeout(4500)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("dialog", lambda d: d.accept())
    page.route("https://**/*", lambda route: route.abort())
    source = Path(sys.argv[2] if len(sys.argv)>2 else "Cycling_Race_Simulation_V1.html")
    page.route("http://localhost/game", lambda r: r.fulfill(path=source,content_type="text/html"))
    page.goto("http://localhost/game")
    action = page.locator("#stageTwoHome [data-stage-two]")
    with page.expect_file_chooser() as picker:
        action.click()
    picker.value.set_files(sys.argv[1])
    page.locator("#stageTwoHome").get_by_text("INIZIA TAPPA 2", exact=True).wait_for()
    assert action.bounding_box()["y"] < 650
    page.get_by_text("Calendario 2026", exact=True).first.click()
    page.locator("#calRows").get_by_text("22/01 · Tappa 2",exact=False).click()
    page.locator("#card [data-stage-two]").wait_for()
    page.get_by_role("button", name="Chiudi", exact=True).click()
    page.reload()
    action.click()
    page.locator("#dnsDie").fill("40")
    page.get_by_role("button",name="Conferma dado fisico",exact=True).click()
    page.get_by_role("button",name="CONFERMA E VAI ALLA FUGA").click()
    page.locator("#crsOfficial").get_by_text("Estrazione 1/2 · Carta 1/20",exact=True).wait_for()
    page.get_by_role("button", name="Homepage", exact=True).click()
    assert action.inner_text()=="RIPRENDI TAPPA 2"
    page.reload()
    action.click()
    page.locator("#crsOfficial").get_by_text("Estrazione 1/2 · Carta 1/20",exact=True).wait_for()
    assert not errors, errors
    print("OK local HTML, restore, calendar, start and resume")
    browser.close()
