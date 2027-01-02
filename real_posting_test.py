"""Optional integration test with public CalCareers postings and no AI calls."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for code in ['536935','532122']:
  t=b.new_page()
  t.goto('http://localhost:'+os.getenv('TEST_PORT','3000')+'/#new')
  t.fill('[data-field=url]','JC-'+code)
  t.click('#read')
  t.wait_for_selector('#create:enabled',timeout=60000)
  def field(k):return t.input_value('[data-field='+k+']')
  print(code,field('title'),field('agency'),field('soqNeed'),field('supplementNeed'))
  assert field('code')=='JC-'+code and field('duty')
  if code=='536935':
   assert 'customer service experience' in field('supplementInstructions')
   assert not field('soqInstructions') and field('supplementNeed')=='Required'
  t.uncheck('#draftAI')
  t.click('#create')
  t.wait_for_selector('[data-task=application]')
  route=t.url
  if code=='536935':
   t.goto(route+'/supplement')
   assert t.get_by_text('Open original supplemental form',exact=False).first.get_attribute('href').startswith('https://')
  else:
   t.goto(route+'/soq')
   answers=t.locator('#planner textarea')
   assert answers.count()==5
   for i in range(5): answers.nth(i).fill('Test response '+str(i+1))
   t.click('[data-combine]')
   t.get_by_text('Finish Statement',exact=False).first.click()
   assert t.locator('[data-task=soq]').is_checked()
  t.goto(route+'/review')
  with t.expect_download() as file:t.get_by_text('Download filled STD 678 PDF').click()
  assert code in file.value.suggested_filename
  print('Review and STD 678 passed',code)
  t.close()
 b.close()
