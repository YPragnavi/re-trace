const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const dir='../Visuals/',tmp='../../work/capture/',record=process.argv.includes('--record')
fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(tmp,{recursive:true})
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}),p=await browser.newPage({viewport:{width:1366,height:820}})
const errors=[],stats=[],cdp=await p.context().newCDPSession(p)
let frames=[],id='',enabled=false
cdp.on('Page.screencastFrame',async f=>{if(enabled){const name=id+'-'+frames.length+'.jpg';fs.writeFileSync(tmp+name,Buffer.from(f.data,'base64'));frames.push({name,t:f.metadata.timestamp})}await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})})
const sleep=ms=>p.waitForTimeout(ms),click=name=>p.getByRole('button',{name,exact:true}).first().click()
p.setDefaultTimeout(28000)
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
try{
await p.goto('http://127.0.0.1:8139');await click('Run three-incident demo')
await click('Cross-incident network')
const dialog=p.locator('.theatre'),space=dialog.locator('.threeArea')
await dialog.waitFor()
const names=['Cross-incident network','Financial flow','Threat intelligence','Evidence fragments','Pattern decisions','Incident timeline','Hypothesis tree','Contradictions','Forensic provenance','Amount anomalies','Algorithm execution','Threat response','Intelligence updates','Financial Sankey','Missing evidence','Counterfactual comparison']
async function show(i){
 await click('Analysis views');await dialog.locator('.picker').getByRole('button',{name:names[i],exact:true}).click()
 await dialog.locator('[data-view="'+i+'"]').waitFor()
}
async function edit(){
 await click('Edit evidence')
 await click('Chat and dispute')
 const a=p.getByLabel('Record 3',{exact:true})
 await a.fill((await a.inputValue()).replace('AC77','AC98').replace('7,500','7,400'))
 await click('Recalculate evidence');await dialog.locator('.veil').waitFor({state:'hidden'})
}
for(const i of [0,1,13,9,5,2,3,4,6,7,8,10,11,14,15,12]){
 const t=Date.now()
 if(i===15)await edit()
 if(i)await show(i)
 await sleep(190)
 assert.equal(await p.locator('.emptyFig').count(),0)
 const renderer=await space.count()?await space.getAttribute('data-renderer'):'2D'
 const labels=await dialog.locator('.pin').allTextContents()
 const text=await dialog.innerText()
 if(i===1){assert(text.includes('20,000'));assert(text.includes('12,500'));assert(text.includes('7,500'))}
 if(i===13){const amounts=await dialog.locator('[data-band]').evaluateAll(v=>v.map(x=>Number(x.dataset.band)));assert.deepEqual(amounts,[2100,2300,2200,12500,7500,2000,850])}
 if(i===9)assert(text.includes('4400'),text.slice(-400))
 if(i===7)assert(text.includes('AC78'))
 if(i===10)assert(text.includes('AC77'))
 if(i===15)assert(text.includes('19,900'),text.slice(-400))
 id=String(i+1).padStart(2,'0')+'-'+names[i].replaceAll(' ','-')
 const entry={id,renderer,openMs:Date.now()-t,labels}
 console.log(id,renderer)
 await p.screenshot({path:dir+id+'.png'})
 if(i===1||i===6||i===3||i===9){
 await p.setViewportSize({width:390,height:844});await sleep(220);await p.screenshot({path:dir+id+'-mobile.png'});await p.setViewportSize({width:1366,height:820});await sleep(180)}
 if(record&&(!process.argv.includes('--resume')||!fs.existsSync(tmp+id+'.json'))){
 frames=[];enabled=true;await cdp.send('Page.startScreencast',{format:'jpeg',quality:83,everyNthFrame:1})
 await sleep(320)
 if(renderer==='WebGL'){
 const b=await space.boundingBox()
 await p.mouse.move(b.x+98,b.y+142);await p.mouse.down();await p.mouse.move(b.x+180,b.y+185,{steps:12});await p.mouse.up()
 }
 if(i===6){await dialog.locator('.fork > div > .tile').nth(1).click();await sleep(600);await dialog.getByText('Focus branch').first().click()}
 else if(i===3){await dialog.locator('mark').first().click();await sleep(1100);await dialog.locator('[title="Close details"]').click()}
 else if([7,8,14,11,4].includes(i)){await dialog.locator('.tile').first().click();await sleep(1050);await dialog.locator('[title="Close details"]').click()}
 else {await dialog.locator('[title="Play"]').click();await sleep(1830);if(await dialog.locator('[title="Pause"]').count())await dialog.locator('[title="Pause"]').click()}
 await sleep(450)
 if(i===10)await click('DFS')
 if(i===13)await dialog.locator('[data-band]').first().dispatchEvent('click')
 await sleep(620);enabled=false;await cdp.send('Page.stopScreencast')
 assert(frames.length>=2,id);fs.writeFileSync(tmp+id+'.json',JSON.stringify(frames));entry.frames=frames.length
 if(await dialog.locator('.evidencePanel').count())await dialog.locator('[title="Close details"]').click()
 }
 stats.push(entry)
}
await show(1);assert((await dialog.innerText()).includes('AC98'));await click('2D');assert.equal(await space.getAttribute('data-renderer'),'2D')
for(const width of [390,768,1024,1440,1920]){await p.setViewportSize({width,height:900});await sleep(160);assert((await space.boundingBox()).height>520)}
await dialog.locator('[title="Back"]').click();await dialog.waitFor({state:'hidden'})
assert.deepEqual(errors,[])
fs.writeFileSync('../Visual-validation.json',JSON.stringify({browser:browser.version(),stats,errors},null,2))
}catch(e){console.log((await p.locator('body').innerText()).slice(-380));throw e}finally{await browser.close()}
})()
