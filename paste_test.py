from playwright.sync_api import sync_playwright
import os
posting="""Working Title: Real Estate Coordinator
Department: California Department of Transportation
Job Control Number: JC-543210
Classification: ANALYST II
Job Description and Duties
Review lease agreements and prepare reports.
Working Conditions
Hybrid
Statement of Qualifications (SOQ) Instructions
Submit two pages.
1. Describe a lease you reviewed.
Required Application Package Documents
SOQ required
Resume required"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for field in ['url','requirements']:
  t=b.new_page()
  t.set_default_timeout(3500)
  t.on('pageerror',lambda e:print(e))
  t.goto('http://localhost:'+os.getenv('TEST_PORT','3000')+'/#new')
  def box(k):return t.locator('[data-field='+k+']')
  if field=='url':
   box(field).evaluate("""(el,text)=>{const d=new DataTransfer(); d.setData('text/plain',text);el.dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,cancelable:true}))}""",posting)
  else:box(field).fill(posting)
  assert box('code').input_value()=='JC-543210'
  assert box('agency').input_value()=='California Department of Transportation'
  assert box('duty').input_value()=='Review lease agreements and prepare reports.'
  assert box('soqInstructions').input_value()=='Submit two pages.\n1. Describe a lease you reviewed.'
  assert 'Résumé · Required' in t.inner_text('#brief')
  box('duty').fill('Corrected duty')
  box('requirements').fill(posting.replace('Resume required','Resume optional'))
  assert box('duty').input_value()=='Corrected duty'
  assert box('resumeNeed').input_value()=='Optional'
  t.uncheck('#draftAI')
  t.click('#create')
  t.wait_for_selector('[data-task=soq]')
  t.goto(t.url+'/soq')
  t.get_by_text('SOQ instructions from this job').wait_for()
  print(field,'passed')
 b.close()
