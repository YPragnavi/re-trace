const {chromium}=require('playwright'),fs=require('fs')
const base='http://127.0.0.1:8139', dir='../Screenshots/'
fs.mkdirSync(dir,{recursive:true})
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const errors=[]
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}})
 page.setDefaultTimeout(15000)
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 const click=name=>page.getByRole('button',{name,exact:true}).first().click()
 const shot=name=>page.screenshot({path:dir+name+'.png',animations:'disabled'})
 const api=await page.request.post(base+'/api/run',{data:{scope:'suite'}})
 if(!api.ok())throw Error(await api.text())
 const b=await api.json()
 if(!b.results[0].analysis)throw Error('stale build')
 const d=await (await page.request.get(base+'/api/catalog')).json()
 b.results.forEach((r,i)=>{r.expected=d.cases[i]['Expected output'];if(r.id!==d.cases[i]['Test ID'])throw Error(r.id)})
 fs.writeFileSync('../Workbook-run.json',JSON.stringify(b,null,2))
 await page.goto(base+'/#lab')
 await page.waitForSelector('table');await shot('Dashboard')
 const cases={Fraud:['P-001-P','Analytics'],Control:['P-057-P','Analytics'],Case:['P-060-P','Timeline'],Feature:['P-067-P','Analytics'],Proposal:['P-073-E','Workflow'],Graph:['P-081-P','Evidence'],AFHE:['P-089-P','Root cause'],NBE:['P-093-P','Analytics'],Integrity:['P-098-P','Analytics'],Privacy:['P-102-P','Validation'],Legacy:['TC-INV-017','Evidence']}
 for(const [lab,[id,tab]] of Object.entries(cases)){
 await click(lab);await page.locator('.case').filter({hasText:id}).first().click()
 await page.locator('.tabs button').getByText(tab,{exact:true}).click()
 await page.waitForSelector('.stage')
 const tabs=page.locator('.tabs button')
 if(await tabs.count()!==16)throw Error('Missing tabs')
 for(let i=0;i<16;i++){
 await tabs.nth(i).click()
 if(i===0)await page.waitForSelector('.monaco-editor')
 if(!await tabs.nth(i).evaluate(b=>b.classList.contains('selected')))throw Error('Selection '+i)
 }
 await page.locator('.tabs button').getByText(tab,{exact:true}).click()
 await page.waitForTimeout(300)
 await shot(lab)
 await click('Master Dashboard')
 }
 await click('Guided Investigation')
 const pick=page.locator('.gbar select')
 await pick.selectOption('P-081-P')
 await page.locator('.guide nav button').filter({hasText:'Observed links'}).click()
 await page.waitForSelector('.map canvas')
 await page.waitForTimeout(350);await shot('Guided')
 await click('Next');await click('Previous');await click('Restart')
 await page.locator('.gfoot select').selectOption('1375')
 await click('Auto Play');await page.waitForTimeout(1600);await click('Pause')
 await page.locator('.guide nav button').filter({hasText:'Execution'}).click()
 await page.locator('.react-flow__node').first().click()
 await page.waitForSelector('.picked')
 await pick.selectOption('TC-INV-030');await page.locator('.guide nav button').filter({hasText:'Synthetic exhibit'}).click()
 await page.locator('.stage details').nth(2).locator('summary').click();await shot('Supplement')
 console.log('Screens complete')
 const results=[]
 for(let start=0;start<354;start+=20){
 const rows=await page.evaluate(async start=>{
 const el=s=>document.querySelector(s),pause=()=>new Promise(ok=>setTimeout(ok,0))
 const sel=el('.gbar select'),rows=[]
 for(const opt of Array.from(sel.options).slice(start,start+20)){
 sel.value=opt.value;sel.dispatchEvent(new Event('change',{bubbles:true}))
 for(let t=0;t<100&&!el('.gmain>p')?.textContent.startsWith(opt.value);t++)await pause()
 if(!el('.gmain>p')?.textContent.startsWith(opt.value))throw Error(opt.value)
 const seen=[]
 for(const btn of document.querySelectorAll('.guide nav button')){
 btn.click();await pause()
 for(let t=0;t<60&&!btn.classList.contains('current');t++)await pause()
 const title=el('.gmain h2')?.textContent
 if(!title||!btn.textContent.includes(title)||!el('.stage')||!el('.gnotes'))throw Error(opt.value+' '+btn.textContent+' '+title)
 if(el('.stage summary'))el('.stage summary').click()
 seen.push(title)
 }
 rows.push({id:opt.value,seen})
 }
 return rows
 },start)
 results.push(...rows);console.log(results.length)
 fs.writeFileSync('../Browser-checks.json',JSON.stringify({errors,results},null,2))
 }
 if(errors.length)throw Error(errors.join(','))
 }finally{await browser.close()}
})()

