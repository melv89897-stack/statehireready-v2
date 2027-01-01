from playwright.sync_api import sync_playwright
import json
from unittest.mock import patch
import ai_coach
payload=dict(field='duties',mode='coach',title='Assistant',original='',draft='',answer='filed documents',history='')
reply=dict(draft='Filed documents.',question='Which documents?',feedback='Review the wording.')
with patch.object(ai_coach,'configured',return_value=False):
 assert ai_coach.answer(payload)[0]==503
with patch.dict('os.environ',OPENAI_API_KEY='testing'),patch.object(ai_coach,'build_opener') as mock:
 mock.return_value.open.return_value.__enter__.return_value.read.return_value=json.dumps(dict(status='completed',output=[dict(content=[dict(type='output_text',text=json.dumps(reply))])]))
 assert ai_coach.answer(payload)==(200,reply)
 bad=dict(payload,field="reason",title="Office Manager",original="was sick",answer="",history="list all duties",draft="relocation")
 assert ai_coach.answer(bad)[1]==dict(draft="Health reasons.",question="",feedback="Keep only the reason that is true for you. No private details are needed.")
 mock.return_value.open.return_value.__enter__.return_value.read.return_value=json.dumps(dict(status="completed",output=[dict(content=[dict(type="output_text",text=json.dumps(dict(draft="Relocated.")))])]))
 code,response=ai_coach.answer(dict(bad,original="moved"))
 assert code==200 and response['question']==''
 body=json.loads(mock.return_value.open.call_args.args[0].data)
 assert json.loads(body['input'])=={'reason':'moved'}
 assert body['text']['format']['schema']['required']==['draft']
 assert not ai_coach.reason_result('x'*76)['draft']
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':840})
 t.set_default_timeout(3000)
 calls=[]
 def fake(route):
  if route.request.method=='GET':return route.fulfill(json={'configured':True})
  data=route.request.post_data_json
  calls.append(data)
  route.fulfill(json=dict(reply,question='Which documents?' if data['mode']=='draft' else '',gap='Identify the type of record.',draft='Filed documents.' if data['mode']=='draft' else 'Filed invoices.') if data['field']=='duties' else dict(reply,draft='Relocated.'))
 t.route('**/api/coach',fake)
 t.goto('http://localhost:3000/#master')
 field=t.locator('[data-field$=".duties"]')
 old='worked on computer filed alot and did word and exel files'
 field.fill(old)
 box=t.locator('[data-for=duties]')
 def click(k):box.locator('[data-'+k+']').click()
 def ready():box.get_by_text("Which documents?",exact=True).first.wait_for()
 box.scroll_into_view_if_needed()
 t.set_default_timeout(6500)
 box.locator("[data-first]").wait_for()
 ready()
 assert calls[0]['original']==old and calls[0]['guided'] and len(calls)==1
 assert box.locator('[data-gap]').inner_text()=='Identify the type of record.'
 click('own')
 mine=box.locator('[data-practice] textarea:not([data-response])')
 mine.fill('i filed invoices')
 click('check')
 box.locator('[data-tip]').get_by_text('Review the wording.',exact=False).wait_for()
 assert calls[-1]['original']=='i filed invoices'
 assert mine.input_value()=='i filed invoices'
 click('proof')
 box.locator('[data-revert]').wait_for()
 assert mine.input_value()=='Filed invoices.'
 assert box.locator('[data-text]').inner_text()=='Filed documents.'
 click('more')
 box.locator('[data-talk] textarea').fill('Construction invoices')
 click('finish')
 click('build')
 box.locator('[data-base]').wait_for()
 assert calls[-1]['answer']=='Construction invoices' and calls[-1]['original']==old
 assert box.locator('[data-text]').inner_text()=='Filed invoices.'
 assert not mine.is_visible() and field.input_value()==old
 assert box.locator('[data-clean]').inner_text()=='Filed documents.'
 assert box.locator('[data-heading]').inner_text()=='3 · Detailed duties'
 click('own')
 click('apply')
 assert field.input_value()=='Filed invoices.'
 click('undo')
 assert field.input_value()==old
 t.reload()
 click('use')
 assert field.input_value()=='Filed invoices.'
 click('undo')
 assert field.input_value()==old and mine.input_value()=='Filed invoices.'
 assert t.evaluate("document.body.scrollWidth<=390")
 assert len(calls)==4
 box=t.locator('[data-for=reason]')
 t.locator('[data-field$=".reason"]').fill('moved')
 click('write')
 box.locator('[data-use]').wait_for()
 assert not box.locator('[data-dialog]').is_visible()
 assert calls[-1]['title']==calls[-1]['history']==calls[-1]['draft']==''
 click('use')
 assert t.locator('[data-field$=".reason"]').input_value()=='Relocated.'
 assert field.input_value()==old
 print('Simulated AI PASS')
 t.locator('#add').click()
 second=t.locator('[data-for=duties]').nth(1)
 second.scroll_into_view_if_needed()
 assert not second.locator('[data-first]').is_visible()
 assert t.locator('[data-for=duties]').first.locator('[data-text]').inner_text()=='Filed invoices.'
 print('Employer isolation PASS')
 t.unroute('**/api/coach')
 attempts=[]
 def outage(route):
  attempts.append(route.request.method)
  if len(attempts)==1:return route.abort()
  route.fulfill(json=dict(reply,gap='Check details.'))
 t.route('**/api/coach',outage)
 t.locator('[data-field$=".duties"]').nth(1).fill('Reviewed orders.')
 second.locator('[data-retry]').click()
 second.locator('[data-first]').wait_for()
 assert attempts==['POST','POST']
 t.reload()
 second.locator('[data-first]').wait_for()
 assert not t.locator('.record details[open]').count()
 print('Offline recovery and saved draft PASS')

 t.evaluate('''()=>{
 const k="shr-1-demo", s=JSON.parse(localStorage.getItem(k)),g=s.master.experience[0].dutyGuide;
 delete g.single;g.practice=true;g.last={draft:"Reviewed invoices.",feedback:"Outdated feedback"};localStorage.setItem(k,JSON.stringify(s))
 }''')
 t.reload()
 first=t.locator('[data-for=duties]').first
 first.get_by_text("Reviewed invoices.",exact=True).wait_for()
 assert 'Outdated feedback' not in first.inner_text() and not first.locator('[data-practice]').is_visible()
 assert field.first.input_value()==old
 print('Legacy migration PASS')
