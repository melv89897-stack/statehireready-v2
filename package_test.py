from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page()
 t.set_default_timeout(6000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.goto('http://localhost:'+os.getenv('TEST_PORT','3000')+'/#new')
 t.fill('[data-field=requirements]',"""Job Posting: Coordinator
Department of Examples
JC-555555 - Coordinator
Classification: ANALYST II
$5,000 - $6,000 per Month
Final Filing Date: 10/18/2027
Work Location: Sacramento
Telework: Hybrid
Job Description and Duties
Review contract invoices and research grant policies.
A Statement of Qualifications is required.
Live Scan and background checks are required.
If using education, include transcripts.
Address for Mailing Application Packages
Example Dept
123 Main St.
Address for Drop-Off Application Packages
Test Office
1 Other Road
Required Application Package Documents
Resume is optional.""")
 t.set_input_files('[data-load=duty]',dict(name='work.txt',mimeType='text/plain',buffer=b'Analyze invoices and summarize policy changes.'))
 t.wait_for_function("document.querySelector('[data-field=duty]').value.includes('Analyze')")
 t.select_option('[data-field=policy]',label='Assistance allowed')
 t.uncheck('#draftAI')
 t.click('#create')
 t.wait_for_url('**/#job/0')
 assert t.locator('[data-task=prints]').count()==1
 t.check('[data-task=prints]')
 t.select_option('#jobReview select','Mail')
 assert '123 Main' in t.locator('#jobReview').inner_text()
 t.select_option('#jobReview select','Hand delivery')
 assert '1 Other' in t.locator('#jobReview').inner_text()
 t.select_option('#jobReview select','Online')
 assert t.locator('[data-copy]').count()>0
 t.click('a[href="#job/0/soq"]')
 def coach(route):
  data=route.request.post_data_json
  assert data['field']=='soq' and 'Describe' in data['draft']
  route.fulfill(json=dict(draft='' if data['mode']=='coach' else 'I reviewed invoices.',feedback='Check examples.',question='What did you review?' if data['mode']=='coach' else ''))
 t.route('**/api/coach',coach)
 t.click('[data-mode=coach]')
 t.fill('[data-prompts]','1. Describe your experience.')
 t.click('[data-interview]')
 t.fill('[data-reply]','Invoices')
 t.click('[data-finish]')
 t.get_by_text('Use this version',exact=True).click()
 assert t.input_value('[data-field=soq]')=='I reviewed invoices.'
 t.get_by_text('Finish Statement',exact=False).first.click()
 assert t.locator('[data-task=soq]').is_checked()
 t.click('a[href="#exams/0"]')
 t.click('#add')
 t.locator('[data-field$=".completed"]').last.fill('2025-03-01')
 t.click('a[href="#job/0"]')
 assert t.locator('[data-task=exam]').is_checked()
 t.click('a[href="#copy/0"]')
 t.click('[data-step="3"]')
 t.get_by_text('Finish STD 678',exact=False).click()
 assert t.locator('[data-task=application]').is_checked()
 assert t.locator('[data-task=prints]').is_checked()
 with t.expect_download() as download:t.get_by_text('Download filled STD 678 PDF').click()
 assert download.value.suggested_filename=='JC-555555-STD678.pdf'
 assert not errors, errors
 print('Package, upload, checklist, delivery, exam and form PASS')
