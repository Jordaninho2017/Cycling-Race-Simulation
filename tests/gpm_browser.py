"""Compare a pending GPM across two HTML builds, using isolated browser contexts."""
from pathlib import Path
import json,sys,shutil
from playwright.sync_api import sync_playwright
d=json.loads(Path(sys.argv[1]).read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which("chromium"))
 errors=[]
 def setup(path):
  p=b.new_page()
  p.set_default_timeout(4000)
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.on('dialog',lambda a:(errors.append(a.message),a.accept()))
  p.route('**/*',lambda r:r.fulfill(path=path,content_type='text/html') if r.request.url=='http://localhost/game' else r.abort())
  p.goto('http://localhost/game')
  p.evaluate('d=>seasonWrite(d)',d)
  p.evaluate('seasonContinue()')
  p.locator('#next').click()
  return p
 old=setup(sys.argv[2])
 expected=old.evaluate('s')
 assert not expected.get('pendingGpm')
 old.close()
 p=setup('Cycling_Race_Simulation_V1.html')
 assert not errors,errors
 raw=d['active']['road2']['engine']
 next_button=p.locator('[data-gpm-next]').first
 for j in range(1000):
  if not p.evaluate('!!s.pendingGpm'):break
  assert p.evaluate('s.pendingGpm.step')==j
  title=p.locator('#gpmpanel h2').inner_text()
  if j==0 or j==10:print(title,p.locator('#gpmpanel').inner_text()[:250])
  if j==10:
   before=p.locator('#gpmpanel').inner_text()
   p.reload()
   p.evaluate('seasonContinue()')
   assert p.locator('#gpmpanel').inner_text()==before
   p.locator('#gpmpanel button.secondary').first.click()
   assert p.evaluate('s.pendingGpm.step')==9
   next_button.click()
   assert p.locator('#gpmpanel').inner_text()==before
  if 'Conferma i gruppi' in title:
   state=p.evaluate('s')
   del state['pendingGpm']['step']
   assert state==raw
  next_button.click()
  assert not errors,errors
 assert p.evaluate('s')==expected
 assert p.evaluate('seasonRead().active.road2.engine')==expected
 print('OK',j,'steps, same state, groups, history and points',list(map(len,expected['groups'])))
 b.close()
