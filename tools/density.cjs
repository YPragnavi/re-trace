const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const dir='../Visuals/',tmp='../../work/capture/',record=process.argv.includes('--record')
fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(tmp,{recursive:true})
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']}),p=await browser.newPage({viewport:{width:404,height:850},deviceScaleFactor:1.8})
const errors=[],stats=[],cdp=await p.context().newCDPSession(p)
let frames=[],id='',enabled=false
cdp.on('Page.screencastFrame',async f=>{if(enabled){const name=id+'-'+frames.length+'.jpg';fs.writeFileSync(tmp+name,Buffer.from(f.data,'base64'));frames.push({name,t:f.metadata.timestamp})}await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})})
const sleep=ms=>p.waitForTimeout(ms),click=name=>p.getByRole('button',{name,exact:true}).first().click()
p.setDefaultTimeout(28000)
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
try{
await p.goto('http://127.0.0.1:8139');await click('Run three-incident demo')
await click('Explore financial flow')
await p.waitForSelector('.theatre canvas')
await sleep(1600)
const sizes=await p.evaluate(()=>['canvas','.overlay','.threeArea'].map(s=>{const r=document.querySelector('.theatre '+s).getBoundingClientRect();return [r.width,r.height]}))
console.log(sizes)
assert.deepEqual(sizes[0],sizes[1])
await p.screenshot({path:dir+'Mobile-density.png'})
}finally{await browser.close()}
})()
