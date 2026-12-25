const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 const errors=[]
 try{
 const page=await browser.newPage({viewport:{width:1600,height:1000}})
 page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 await page.goto(pathToFileURL(path.resolve('../Audit.html')).href)
 for(let i=0;i<3;i++){
 await page.locator('nav button').nth(i).click()
 if(await page.locator('tbody tr').count()!==354)throw Error('matrix row count')
 await page.locator('#q').fill('P-081-P')
 await page.getByRole('button',{name:'P-081-P',exact:true}).click()
 await page.waitForSelector('dialog[open]')
 await page.locator('dialog button').click()
 await page.locator('#q').fill('')
 }
 await page.goto('http://127.0.0.1:8139/#lab')
 await page.getByRole('button',{name:'Test Case Explorer',exact:true}).click()
 await page.waitForSelector('.monaco-editor')
 let rows=[]
 for(let i=0;i<354;i+=10){
 const group=await page.evaluate(async start=>{
 const el=s=>document.querySelector(s),pause=()=>new Promise(ok=>setTimeout(ok,0))
 const out=[]
 const wait=async test=>{for(let t=0;t<400;t++){if(test())return;await pause()}throw Error('timeout at '+start+' '+String(test))}
 for(const target of Array.from(document.querySelectorAll('.case')).slice(start,start+10)){
 const id=target.querySelector('code').textContent.split(' ')[0]
 target.click()
 await wait(()=>el('.workspace .flex-1>p')?.textContent.startsWith(id))
 const sections=[]
 for(const btn of document.querySelectorAll('.tabs button')){
 btn.click()
 await wait(()=>btn.classList.contains('selected'))
 const content=el('.tabs').nextElementSibling
 if(!content)throw Error(id+' '+btn.textContent)
 if(btn.textContent==='Fixture')await wait(()=>el('.monaco-editor'))
 if(btn.textContent==='Validation'&&!el('.stage'))throw Error('Missing decision '+id)
 sections.push(btn.textContent)
 }
 out.push({id,sections})
 }
 return out
 },i)
 rows.push(...group)
 console.log(rows.length)
 fs.writeFileSync('../Workspace-checks.json',JSON.stringify({errors,rows},null,2))
 }
 if(rows.length!==354||errors.length)throw Error('section checks')
 }finally{await browser.close()}
})()

