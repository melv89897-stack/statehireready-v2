from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport={'width':390,'height':840})
 t.set_default_timeout(3000)
 t.on('pageerror',lambda e:print(e))
 t.goto('http://localhost:3000/#master')
 def click(s):t.get_by_text(s,exact=True).first.click()
 duties=t.locator('[data-field$=".duties"]')
 before=duties.input_value()
 rough=before+' DID LOTS OD COMPUTER WORJ AND FILES'
 duties.fill(before+" Entered or updated records on a computer. WORK ON COMPUTER.")
 t.locator('[data-detail]').fill('WORKED ION COMPUTERS')
 click('Send answer')
 assert 'What did you do on the computer?' in t.locator('.coach').inner_text()
 assert t.locator('.coach textarea').input_value()==before+" Entered or updated records on a computer."
 assert duties.input_value().endswith('WORK ON COMPUTER.')
 t.locator('[data-detail]').fill('')
 duties.fill(rough)
 assert 'Did you organize electronic files?' in t.locator('.coach').inner_text()
 edit=t.locator('.coach textarea')
 assert edit.input_value()==before+' Performed computer tasks and handled files.'
 t.locator('[data-detail]').fill('I used Excel to track orders')
 click('Send answer')
 assert 'Used Microsoft Excel to track orders.' in edit.input_value()
 click('No / skip');assert 'Used Microsoft Excel to track orders.' in edit.input_value()
 click('Use suggestion');click('Undo')
 assert duties.input_value()==rough
 duties.fill(before)
 click('Yes');click('No / skip')
 assert duties.input_value()==before
 edit=t.locator('.coach textarea')
 assert 'Tracked expenses' in edit.input_value()
 edit.fill('a'*1501)
 assert t.locator('[data-apply]').is_disabled()
 edit.fill('Reviewed invoices.')
 click('Use suggestion');assert duties.input_value()=='Reviewed invoices.'
 click('Undo');assert duties.input_value()==before
 reason=t.locator('[data-field$=".reason"]')
 reason.fill('moved out of state')
 click('Coach me');click('Yes, show a draft')
 assert edit.input_value()=='Left the position to relocate out of state.'
 click('Write it for me')
 assert reason.input_value()=='moved out of state'
 click('Use suggestion');click('Undo')
 assert reason.input_value()=='moved out of state'
 reason.fill('went to another job')
 assert edit.input_value()=='Accepted another position.'
 reason.fill('it was complicated')
 assert 'Accepted another position.' not in t.locator('.coach').inner_text()
 answer=t.locator('[data-answer]')
 click('Coach me')
 answer.fill('had ahard toime getting to work')
 click('Send answer')
 assert edit.input_value()=='Left because getting to work was difficult.'
 assert reason.input_value()=='it was complicated'
 click('Long commute')
 assert edit.input_value()=='Left because the commute was too long.'
 answer.fill('I moved out of state')
 click('Send answer')
 assert edit.input_value()=='Left the position to relocate out of state.'
 assert reason.input_value()=='it was complicated'
 click('Write it for me')
 answer.fill('went to another job')
 assert edit.count()==0
 answer.press('Enter')
 assert edit.input_value()=='Accepted another position.'
 click('Use suggestion');click('Undo')
 assert reason.input_value()=='it was complicated'
 reason.fill('went to another job')
 click('I’ll write it myself');click('Review wording')
 assert edit.input_value()=='Accepted another position.'
 click('Use suggestion')
 t.reload();assert reason.input_value()=='Accepted another position.'
 assert t.evaluate('document.body.scrollWidth<=390')
 print('Coach PASS')
