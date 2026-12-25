const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const dir='../Scenarios/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu']}),errors=[],checks=[]
 const p=await browser.newPage({viewport:{width:1440,height:965}})
 p.setDefaultTimeout(35000);p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const button=name=>p.getByRole('button',{name,exact:true,disabled:false}).first()
 const click=name=>button(name).click()
 const see=async name=>{await p.getByText(name,{exact:true}).first().waitFor();checks.push(name)}
 const shot=async name=>{for(const width of [390,1440]){await p.setViewportSize({width,height:950});await p.waitForTimeout(180);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.screenshot({path:dir+name+'-'+width+'.png'})}}
 const choose=async(name,adv=false)=>{
 console.log(name);await click('Analyze Evidence');await p.getByText('Choose Ready-to-Use Scenario').click()
 if(adv)await click('Advanced workbook library')
 await p.getByPlaceholder(/Name, keyword/).fill(name)
 await p.locator('.sheet .row').first().click()
 await button('Run Investigation').waitFor()
 }
 try{
 await p.goto(process.env.RETRACE_TEST_URL||'http://127.0.0.1:8139')
 await click('Analyze Evidence');await shot('Launch');await p.getByText('Choose Ready-to-Use Scenario').click();await p.locator('.sheet .row').first().waitFor();await shot('Library');await click('Intelligence Overview')
 await choose('Credential phishing');await click('Run Investigation');await see('Review signal');await click('Customize Scenario')
 await p.getByLabel('Requests sensitive credentials').selectOption('false');await see('No match');await click('Compare Results');await see('Finding changed');await shot('Comparison');await p.keyboard.press('Escape')
 await click('Reset to Original');await click('Run Investigation');await see('Review signal')
 await choose('P-001-N',true);await click('Customize Scenario');await p.getByLabel('Requests sensitive credentials').selectOption('true');await p.getByLabel('Verified source').selectOption('false');await see('Review signal')
 await p.locator('input[list=list-domain]').fill('bad host');await p.locator('[role=alert]').first().waitFor();assert.equal(await button('Compare Results').count(),0)
 await choose('Unusual transaction amounts');await click('Customize Scenario')
 const amount=p.getByLabel('Observed value')
 for(const v of ['-1','0','1000000000001','']){await amount.fill(v);await p.locator('[role=alert]').first().waitFor();assert.equal(await button('Recalculate Investigation').count(),0);checks.push('invalid '+v)}
 await amount.fill('999');await see('Below experimental threshold');await amount.fill('1000');await see('Review deviation');await shot('Boundary')
 await click('Compare Results');await see('Finding unchanged');await p.keyboard.press('Escape')
 await click('Save as Custom Scenario');await p.getByText('Saved locally').waitFor();await p.reload();await p.locator('.sheet .row').first().click();assert.equal(await amount.inputValue(),'1000')
 await choose('P-068-E',true);await click('Customize Scenario');await p.getByLabel('Historical median').fill('500');await see('Review deviation')
 await choose('Connected fraud incidents');await click('Run Investigation');await click('Connect evidence');await p.getByText('Shared recipient',{exact:true}).waitFor();await click('Customize Scenario')
 const record=p.locator('label').filter({hasText:/^Artifact/}).locator('select').first()
 await record.selectOption('6');const tx=p.getByLabel('Transaction ID',{exact:true})
 await tx.fill('TX101');await p.locator('[role=alert]').first().waitFor();checks.push('duplicate transaction');await tx.fill('TX102')
 await p.getByLabel('Recipient account').fill('AC98');await p.getByLabel('Amount',{exact:true}).fill('7400');await click('Recalculate Investigation');await click('Connect evidence')
 assert.equal(await p.getByText('Shared recipient',{exact:true}).count(),0);await see('AC98');await shot('ChangedGraph')
 await click('Compare Results');assert((await p.locator('dialog').innerText()).includes('19900'));await p.keyboard.press('Escape')
 await click('Customize Scenario');await record.selectOption('0');await p.getByLabel('Original record text').fill('2026-12-03T09:01:00+05:30 user=U01 Travel reminder');await click('Recalculate Investigation');await click('Connect evidence');await click('Investigate cause');await p.locator('.caseLead').waitFor();assert.match(await p.locator('.caseLead').innerText(),/unresolved/i);await shot('ChangedCause')
 await choose('English');await click('Run Investigation');await p.getByText(/Equivalent concepts/).first().waitFor();checks.push('language comparison')
 await click('Customize Scenario')
 const original=p.getByLabel('Original record text'),text=await original.inputValue()
 for(const v of ['',text.replace('2026-12-03','2026-13-55'),String.fromCharCode(0x4e2d,0x6587)]){await original.fill(v);await p.locator('[role=alert]').first().waitFor();checks.push('rejected '+v.slice(0,11))}
 await choose('TC-INV-016',true);await click('Run Investigation');await click('Connect evidence');await click('Investigate cause');await click('Verify findings');await see('Supplemental Synthetic Demonstration')
 assert.deepEqual(errors,[]);fs.writeFileSync('../Scenario-browser.json',JSON.stringify({checks,errors,graph:'AC77 split to AC98',exposure:'19900',customPersistence:true},null,2))
 }catch(e){console.log((await p.locator('body').innerText()).slice(-560));throw e}finally{await browser.close()}
})()


