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
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':840})
 t.set_default_timeout(3000)
 calls=[]
 def fake(route):
  if route.request.method=='GET':return route.fulfill(json={'configured':True})
  data=route.request.post_data_json
  calls.append(data)
  route.fulfill(json=reply if data['field']=='duties' else dict(reply,draft='Relocated.'))
 t.route('**/api/coach',fake)
 t.goto('http://localhost:3000/#master')
 field=t.locator('[data-field$=".duties"]')
 old='worked on computer filed alot and did word and exel files'
 field.fill(old)
 box=t.locator('[data-for=duties]')
 def click(k):box.locator('[data-'+k+']').click()
 def ready():box.get_by_text("Which documents?",exact=True).first.wait_for()
 click('write')
 ready()
 assert calls[0]['mode']=='draft' and calls[0]['original']==old
 assert field.input_value()==old
 mine=box.locator('[data-personal] textarea')
 mine.fill('i filed invoices')
 click('check')
 box.locator('[data-copy]').wait_for()
 assert calls[-1]['original']=='i filed invoices' and calls[-1]['mode']=='review'
 click('copy')
 assert mine.input_value()==reply['draft']
 mine.fill('I filed invoices.')
 box.locator('[data-dialog] textarea').fill('Construction invoices')
 click('send-ai')
 box.locator('summary').wait_for()
 assert calls[-1]['answer']=='Construction invoices' and mine.input_value()=='I filed invoices.'
 click('apply')
 assert field.input_value()=='I filed invoices.'
 click('undo')
 assert field.input_value()==old
 click('coach')
 ready()
 assert calls[-1]['mode']=='coach'
 click('use')
 assert field.input_value()==reply['draft']
 click('undo')
 click('own')
 assert mine.input_value()==old
 click('keep')
 assert field.input_value()==old
 click('proof')
 ready()
 assert calls[-1]['mode']=='review'
 assert t.evaluate("document.body.scrollWidth<=390")
 box=t.locator('[data-for=reason]')
 t.locator('[data-field$=".reason"]').fill('moved')
 click('write')
 ready()
 click('use')
 assert t.locator('[data-field$=".reason"]').input_value()=='Relocated.'
 assert field.input_value()==old
 print('Simulated AI PASS')
