from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':1350,'height':960});t.on('pageerror',lambda e:print(e));t.set_default_timeout(2000)
 t.goto('http://localhost:8383/index.html');t.screenshot(path='/tmp/home.png')
 def click(s):t.get_by_text(s,exact=True).first.click()
 click('Continue application');click('Review wording');click('Continue →');click('Save and exit')
 click('Add job');t.locator('[data-field=title]').fill('Tester');click('Create job copy');click('STD 678 worksheet');click('1 Questions');t.locator('input').first.fill('Taylor');t.reload();assert t.locator('input').first.input_value()=='Taylor'
 click('Master application');click('1 Questions');assert t.locator('input').first.input_value()=='Jordan Lee'
 click('Résumé');click('Use master details');assert 'Jordan Lee' in t.locator('article').inner_text()
 click('Eligibility');click('+ Add exam');click('Demo · Use my workspace');t.wait_for_selector('.hero');assert 'Jordan' not in t.locator('body').inner_text()
 t.set_viewport_size({'width':375,'height':800})
 for route in ['home','master','jobs','resume','exams','new']:
  t.goto('http://localhost:8383/index.html#'+route);t.wait_for_timeout(80);assert t.evaluate('document.body.scrollWidth<=375'),route
 print('PASS')
