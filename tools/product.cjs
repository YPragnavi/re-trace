const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-gpu']}),errors=[],dir='../After/',checked=[]
 fs.mkdirSync(dir,{recursive:true})
 try{
 const p=await browser.newPage()
 p.setDefaultTimeout(9000)
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 const button=name=>p.getByRole('button',{name,exact:true,disabled:false}).first()
 const click=async name=>{await button(name).click()}
 const esc=async()=>{await p.keyboard.press('Escape');await p.locator('dialog').waitFor({state:'hidden'})}
 const shot=async(name,width=1440)=>{
 await p.setViewportSize({width,height:width===390?844:960});await p.waitForTimeout(130)
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' '+width)
  await p.screenshot({path:dir+name+'-'+width+'.png',fullPage:false,timeout:30000});checked.push(name+' '+width)
 }
 async function sizes(name){console.log(name);for(const w of [390,768,1024,1920,1440])await shot(name,w)}
 await p.goto('http://127.0.0.1:8139/')
 await button('Start guided tour').waitFor()
 await shot('Empty')
 await click('Start guided tour')
 await button('Analyze evidence').waitFor()
 await shot('Tour')
 await click('End tour')
 await p.route('**/api/raw/investigate',async r=>{await new Promise(ok=>setTimeout(ok,400));await r.fulfill({status:422,json:{detail:'Test refusal'}})},{times:1})
 await click('Analyze evidence');await p.getByText('Analyzing evidence…').waitFor();await p.getByText('Test refusal').waitFor()
 await click('Analyze evidence')
 await button('Continue').waitFor()
 await sizes('01-Evidence')
 await click('Continue')
 await sizes('02-Patterns')
 await button('Rule details').focus();await p.keyboard.press('Enter');await p.locator('dialog summary').last().click();await shot('Analysis');await esc()
 await click('Connect evidence');await sizes('03-Connections')
 for(const c of ['.connector','.vertex']){await p.locator(c).first().focus();await p.keyboard.press('Enter');await p.locator('dialog').waitFor();await shot(c.slice(1));await esc()}
 await click('Expand connections');await click('Zoom in');await click('Fit graph');await click('Fullscreen');await shot('Expanded');await click('Fullscreen')
 await p.getByLabel('Relationship filter').selectOption('Disputed');assert(await p.locator('.connector.Disputed').count())
 await p.locator('summary').filter({hasText:'Other transactions'}).click();assert((await p.locator('.sheet').first().innerText()).includes('850'))
 await click('Investigate cause');await sizes('04-Cause')
 for(const a of ['View timeline','Why this explanation?','Compare alternatives','View missing evidence','Test without this evidence']){
 await click(a);await p.locator('dialog').waitFor()
 if(a.startsWith('Test')){await click('Run comparison');await p.getByText(/Impact on TX/).waitFor();await shot('Comparison')}
 await esc()}
 await click('Verify findings');await click('Track request');await sizes('05-Verify')
 await click('Generate investigation summary');await sizes('06-Summary')
 const save=async name=>{const [dl]=await Promise.all([p.waitForEvent('download'),click(name)]);return fs.readFileSync(await dl.path(),'utf8')}
 const report=await save('Export report')
 for(const v of ['TX101','TX102','AC77','AC78','20,000'])assert(report.includes(v),v)
 await click('Technical appendix');const appendix=JSON.parse(await save('Export appendix'));assert(appendix.sources.length);await esc()
 await click('Save investigation');await p.getByText('Saved locally').waitFor();await p.reload();await p.getByText('INR 20,000',{exact:true}).first().waitFor()
 await sizes('Overview')
 for(const n of ['Investigations','Reports','Settings']){await click(n);await shot(n)}
 await click('Reports');await p.locator('.row').first().click();await click('Back');await button('Mark reviewed').waitFor()
 await click('Analyze Evidence');await p.getByText('Submit My Own Evidence',{exact:true}).click();await click('Paste text');await p.locator('textarea').fill('Please send OTP');await click('Add evidence');await click('Upload files');await p.locator('input[type=file]').setInputFiles({name:'sample.txt',mimeType:'text/plain',buffer:Buffer.from('Send PIN now')})
 await click('Enter transaction')
 for(const [k,v] of Object.entries({tx:'TX951',from:'AC01',to:'AC02',amount:'1800'}))await p.locator('input[name='+k+']').fill(v)
 await p.locator('[name=disputed]').selectOption('true');await click('Add evidence');await click('Analyze evidence');await click('Continue');await button('View analysis').waitFor()
 await p.setViewportSize({width:390,height:844});await click('Open navigation');await click('Intelligence Overview');await p.getByText('INR 21,800').waitFor()
 await click('Open navigation');await click('Settings');await p.getByText('Technical Laboratory',{exact:true}).click();await p.waitForSelector('.app');await click('Audit & regression');await p.frameLocator('iframe').locator('body').waitFor();await p.getByText('← Technical Laboratory').click();await click('Exit laboratory');await button('Start guided tour').waitFor()
 assert.deepEqual(errors,[])
 fs.writeFileSync('../Product-checks.json',JSON.stringify({checked,keyboard:'Enter, Escape, graph, analysis',report:'export checked',appendixSources:appendix.sources.length,persistence:'reload and tracked request',loadingAndError:'delayed 422 then retry',upload:'text file and transaction',errors},null,2))
 }catch(e){console.log(await browser.contexts()[0].pages()[0].locator('body').innerText().then(x=>x.slice(-440)));throw e}finally{await browser.close()}
})()



