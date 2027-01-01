from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport=dict(width=390,height=840))
 t.set_default_timeout(3500)
 t.on('pageerror',lambda e:print(e))
 def coach(r):
  data=r.request.post_data_json
  answer=data['answer']
  if data['interview']=='next':
   assert data['question']=='Which documents?' and answer=='invoices'
   return r.fulfill(json=dict(question='Which program?'))
  if data['interview']=='finish':
   assert 'invoices' in data['history'] and data['question']=='Which program?' and answer=='Excel'

  r.fulfill(json=dict(draft='Filed invoices.' if answer else 'Filed documents.',question='Which documents?' if not answer else '',feedback='The action is clearer.',gap=''))
 t.route('**/api/coach',coach)
 t.goto('http://localhost:3000/#clean')
 f=t.locator('[data-field$=".duties"]')
 assert f.input_value()==''
 box=t.locator('[data-for=duties]')
 def click(k):box.locator('[data-'+k+']').click()
 f.fill('did filing')
 click('review')
 click('keep')
 assert f.input_value()=='did filing'
 click('use')
 assert f.input_value()=='Filed documents.'
 click('more')
 box.locator('[data-talk] textarea').fill('invoices')
 click('send')
 box.get_by_text('Which program?',exact=True).wait_for()
 assert not box.locator('[data-base]').is_visible()
 box.locator('[data-talk] textarea').fill('Excel')
 click('finish')
 box.locator('[data-base]').wait_for()
 assert f.input_value()=='Filed documents.'
 click('use')
 assert f.input_value()=='Filed invoices.'
 click('initial')
 assert f.input_value()=='Filed documents.'
 click('keep')
 assert f.input_value()=='did filing'
 click('use')
 t.reload()
 assert f.input_value()=='Filed invoices.'
 assert t.evaluate("document.body.scrollWidth<=390")
 t.locator('header .switch').click()
 t.goto('http://localhost:3000/#master')
 t.get_by_text('Resume clean application').click()
 assert f.input_value()=='Filed invoices.'
 print('Clean application PASS')
