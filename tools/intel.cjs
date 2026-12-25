const {stripTypeScriptTypes}=require('node:module'),fs=require('fs'),assert=require('node:assert/strict')
const bundle=['intel','models'].map(f=>stripTypeScriptTypes(fs.readFileSync('frontend/src/'+f+'.ts','utf8').replace(/^import.*/gm,'').replaceAll('export ',''))).join('\n')
const {derive,model}=new Function('money',bundle+';return {derive,model}')(JSON.stringify)
const raw=require('../../Synthetic-investigation.json')
const q={updated:Date.now(),id:'A',analysis:raw.analysis,items:raw.inputs,title:'A'}
assert.equal(derive([]).flows.length,0)
assert.equal(derive([q]).shared.length,0)
const d=derive([q,{...q,id:'B'}])
assert.equal(d.totals.INR,20000);assert.equal(d.flows.length,3)
assert(d.shared.some(([k])=>k==='Account · AC77'));assert(d.observations.every(x=>x.source==='Unavailable'))
assert.equal(d.routes.find(x=>x.root==='AC77').fanIn,2)
assert(d.events.filter(r=>r.time).every((r,i,a)=>i===0||r.time>=a[i-1].time))
for(let i=0;i<14;i++){
 const m=model([q],i)
 assert(m.links.every(l=>[l.a,l.b].every(k=>m.nodes.some(n=>n.id===k))))
 if(i===1)assert.deepEqual(m.links.map(l=>l.data.amount),[12500,7500,850])
 if(i===8)assert.equal(m.links.filter(l=>l.label==='SHA-256').length,11)
 if(i===10)assert.deepEqual(m.nodes.map(n=>n.label),q.analysis.stages.map(x=>x.name))
}
const copy=structuredClone(q),row=copy.analysis.rows[2]
row.fields.to='AC89'
assert(!derive([copy]).routes.some(x=>x.fanIn>1))
assert.equal(derive([q,copy]).totals.INR,7500)
copy.history=[q]
copy.analysis.reportedTotals.INR='7500'
assert(model([copy],12).nodes.some(x=>x.label.includes('reportedTotals')))
copy.analysis.rows=Array.from({length:250},(_,i)=>({...row,id:'R'+i,utc:new Date(1700000000000+i*1000).toISOString(),fields:{...row.fields,tx:'X'+i,from:'A'+i%5,to:'A'+(i+1)%5}}))
const g=derive([copy])
assert(g.routes.every(x=>x.cycle&&x.bfs.order.length===5&&x.dfs.order.length===5))
assert.equal(g.history.at(-1).median,12500)
console.log('Passed model checks including 250 synthetic postings, duplicate and conflicting ledger copies, cycle traversal, timing and provenance')


