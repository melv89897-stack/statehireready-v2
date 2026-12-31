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
 def click(s):t.locator('.coach '+s).first.click()
 click('[data-ai]')
 for key in ['duties','reason']:
  if key=='reason':
   click('[data-key=reason]')
   click('[data-ai]')
  field=t.locator('[data-field$=".'+key+'"]')
  if key=='duties':
   field.fill('Checked invoices and filed records.')
   assert t.locator('.coach textarea').first.input_value()==field.input_value()
  old=field.input_value()
  t.locator('.coach textarea').first.fill('filed documents' if key=='duties' else 'moved')
  click('[data-send-ai]')
  t.get_by_text('Which documents?',exact=True).wait_for()
  assert old==field.input_value()
  if key=='duties':
   t.locator('.coach textarea').first.fill('Invoices')
   click('[data-send-ai]')
  click('[data-use]')
  assert field.input_value()!=old
  t.get_by_text('Undo',exact=True).click()
  assert field.input_value()==old
 assert calls[0]['original']==calls[1]['original']=='filed documents' and not calls[0]['answer'] and calls[1]['answer']=='Invoices' and not calls[-1]['history']
 print('Simulated AI PASS')
