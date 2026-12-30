from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':840})
 t.set_default_timeout(2000)
 t.goto('http://localhost:3000/#master')
 def click(s):t.get_by_text(s,exact=True).first.click()
 field=t.locator('[data-field$=".duties"]')
 original=field.input_value()+" Performed computer tasks and handled files. Prepared documents on a computer. Entered or updated records on a computer. Organized electronic files. WORK ON COMPUTER ALL DAY AND NIGHT GOT EXHAUSTED. HELPED ORGANIZE FOLDER ON COMPUTER SEWEEPFLOOR."
 field.fill(original)
 click('Review wording')
 assert t.locator('[data-apply]').is_disabled()
 click('Yes, I swept the floor')
 edit=t.locator('.coach textarea')
 print(edit.input_value())
 assert 'Swept floors.' in edit.input_value()
 click('Undo draft change')
 click('Leave this note out')
 t.locator('[data-revise]').fill('vendor invoices')
 click('Describe these files')
 for task in ['I used Excel to track payments','I prepared reports']:
  t.locator('[data-revise]').fill(task)
  click('Add to draft')
 assert 'vendor invoices' in edit.input_value() and 'Swept floors' not in edit.input_value()
 assert field.input_value()==original
 click('Use suggestion');click('Undo')
 assert field.input_value()==original
 print('Refine PASS')
