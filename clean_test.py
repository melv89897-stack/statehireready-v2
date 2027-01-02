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

  r.fulfill(json=dict(jobQuote='Organize invoice files.',draftQuote='Filed invoices.',draft='Filed invoices.' if answer else 'Filed documents.',question='Which documents?' if not answer else '',feedback='The action is clearer.',gap=''))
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
 assert box.locator('[data-finish]').is_disabled()
 box.locator('[data-talk] textarea').fill('N/A')
 assert box.locator('[data-finish]').is_disabled()
 box.locator('[data-talk] textarea').fill('invoices')
 click('send')
 box.get_by_text('Which program?',exact=True).wait_for()
 assert not box.locator('[data-base]').is_visible()
 box.locator('[data-talk] textarea').fill('Excel')
 click('finish')
 click('build')
 box.locator('[data-base]').wait_for()
 assert f.input_value()=='Filed documents.'
 click('use')
 assert f.input_value()=='Filed invoices.'
 click('edit-initial')
 assert box.locator('[data-practice] textarea').first.input_value()=='Filed documents.'
 assert f.input_value()=='Filed invoices.'
 click('own')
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
 assert 'MASTER APPLICATION' in t.locator('.applicationContext').inner_text()
 print('Clean application PASS')

 t.goto('http://localhost:3000/#new')
 assert 'MASTER APPLICATION' not in t.locator('main').inner_text()
 t.fill('[data-field=title]','Real Estate Coordinator')
 t.fill('[data-field=agency]','Example Department')
 t.fill('[data-field=code]','JC-123456')
 t.fill('[data-field=duty]','Organize invoice files.')
 t.select_option('[data-field=policy]',label='Assistance allowed')
 t.click('#create')
 t.wait_for_url('**/#job/0')
 t.get_by_text('Review duties',exact=True).click()
 box.get_by_text('Use this version',exact=True).wait_for()
 assert f.input_value()=='Filed invoices.'
 assert not box.locator('[data-talk]').is_visible()
 click('use')
 assert f.input_value()=='Filed documents.'
 click('own')
 mine=box.locator('[data-practice] textarea:not([data-response])')
 assert mine.input_value()=='Filed documents.'
 mine.fill('Filed vendor documents.')
 click('apply')
 assert f.input_value()=='Filed vendor documents.'
 print('Automatic draft, use and edit without interview PASS')
 assert all(x in t.locator('.applicationContext').inner_text() for x in ['Real Estate Coordinator','Example Department','JC-123456'])
 f.fill('did filing')
 click('review')
 click('more')
 assert box.locator('[data-finish]').is_disabled()
 box.locator('[data-talk] textarea').fill('N/A')
 assert box.locator('[data-finish]').is_disabled()
 box.locator('[data-talk] textarea').fill('invoices')
 click('send')
 box.get_by_text('Which program?',exact=True).wait_for()
 box.locator('[data-talk] textarea').fill('Excel')
 click('finish')
 click('build')
 notes=box.locator('[data-evidence]')
 notes.get_by_text('“Organize invoice files.”',exact=True).wait_for()
 assert '“Filed invoices.”' in notes.inner_text()
 click('use')
 assert f.input_value()=='Filed invoices.'
 click('initial')
 assert f.input_value()=='Filed documents.'
 click('keep')
 assert f.input_value()=='did filing'
 assert t.evaluate("JSON.parse(localStorage['shr-1-clean']).master.experience[0].duties")=='Filed invoices.'
 print('Job evidence and three choices PASS')
 def extra(r):
  data=r.request.post_data_json
  if data['interview']=='finish':
   assert 'restocked supplies' in data['answer']
   assert data['question']=='What else did you do?'
   return r.fulfill(json=dict(draft='Filed documents and restocked supplies.',question='',feedback='Added supplies.',gap=''))
  coach(r)
 t.route('**/api/coach',extra)
 f.fill('filed docs')
 click('review')
 click('more')
 click('list')
 box.locator('[data-talk] textarea').fill('restocked supplies')
 click('ask')
 click('list')
 assert box.locator('[data-talk] textarea').input_value()=='restocked supplies'
 click('finish')
 click('build')
 box.locator('[data-base]').wait_for()
 click('use')
 assert f.input_value()=='Filed documents and restocked supplies.'
 print('Quick list PASS')
 def flow(r):
  d=r.request.post_data_json
  if d['interview']=='next':return r.fulfill(json=dict(question='Next task?',readiness='ready' if d['answer']=='work 5' else 'continue',reason='Your examples cover the tasks.'))
  assert d['practicing']
  r.fulfill(json=dict(draft='Filed tax forms.',question='' if d['answer'] else 'What forms?',feedback='Name the forms.'))
 t.route('**/api/coach',flow)
 click('own')
 click('check')
 box.locator('[data-response]').fill('tax forms')
 click('saveAnswer')
 assert 'Saved' in box.locator('[data-saved]').inner_text()
 t.reload()
 assert box.locator('[data-response]').input_value()=='tax forms'
 click('revise')
 box.locator('[data-revert]').wait_for()
 assert box.locator('[data-practice] textarea:not([data-response])').input_value()=='Filed tax forms.'
 assert f.input_value()=='Filed documents and restocked supplies.'
 click('more')
 click('list')
 box.locator('[data-talk] textarea').fill('answered calls')
 click('send')
 assert box.locator('[data-listtip]').is_visible()
 click('ask')
 for i in range(1,6):
  box.locator('[data-talk] textarea').fill('work '+str(i))
  click('send')
  if i<5:box.get_by_text('Question '+str(i+1),exact=True).wait_for()
 box.locator('[data-now]').wait_for()
 click('continue')
 box.get_by_text('Question 6',exact=True).wait_for()
 assert box.locator('[data-finish]').is_enabled()
 print('Personal reply, list and adaptive interview PASS')

 click('finish')
 box.locator('[data-extra]').fill('Answered calls')
 assert '2 words' in box.locator('[data-extraCount]').inner_text()
 click('return')
 assert box.locator('[data-question]').is_visible()
 click('finish')
 assert box.locator('[data-extra]').input_value()=='Answered calls'
 print('Final notes and return PASS')
 click('return')
 t.route('**/api/coach',coach)
 f.fill('scheduled visits and called clients')
 click('review')
 click('more')
 def repeat(r):
  d=r.request.post_data_json
  assert 'Real Estate Coordinator' in d['posting'] and 'Organize invoice files' in d['posting']
  assert d['original']=='scheduled visits and called clients'
  r.fulfill(json=dict(question=d['question'],readiness='continue',reason=''))
 t.route('**/api/coach',repeat)
 for short in ['yes','no','N/A','']:
  current=box.locator('[data-question]').inner_text()
  box.locator('[data-talk] textarea').fill(short)
  assert box.locator('[data-skip]').is_enabled()
  click('send' if short else 'skip')
  t.wait_for_function("q=>document.querySelector('[data-question]').innerText!==q",arg=current)
 print('Job context, short replies, repeated questions and skip PASS')
