const worker=new Worker('/engine.js'), queue=new Map()
let seq=0
worker.onmessage=({data})=>{const cb=queue.get(data.id);queue.delete(data.id);if(data.error)cb.reject(Error(data.error));else cb.resolve(data.response)}
worker.onerror=e=>{for(const cb of queue.values())cb.reject(Error(e.message));queue.clear()}
const request=window.fetch.bind(window)
const dbOpen=new Promise((res,rej)=>{const op=indexedDB.open('retrace',1);op.onupgradeneeded=()=>op.result.createObjectStore('history');op.onsuccess=()=>res(op.result);op.onerror=()=>rej(op.error)})
async function historyStore(update){
const db=await dbOpen
return new Promise((resolve,reject)=>{const tx=db.transaction('history','readwrite'),s=tx.objectStore('history')
const op=s.get('runs');let runs
op.onsuccess=()=>{runs=op.result||[];if(update){runs.unshift(update);runs=runs.slice(0,25);s.put(runs,'runs')}}
tx.oncomplete=()=>resolve('['+runs.join(',')+']');tx.onabort=()=>reject(tx.error)})
}
window.fetch=async(path,opt={})=>{
 if(typeof path!=='string'||!path.startsWith('/api/'))return request(path,opt)
 try{
 let response=path==='/api/logs'?await historyStore():await new Promise((resolve,reject)=>{const id=++seq;queue.set(id,{resolve,reject});worker.postMessage({id,path,body:opt.body||'{}'})})
 if(path==='/api/run')await historyStore(response)
 return new Response(response,{headers:{'Content-Type':'application/json'}})
 }catch(e){console.error(String(e));if(path.startsWith('/api/run')||path.includes('investigate'))return new Response(JSON.stringify({detail:String(e)}),{status:422});throw e}
}
if(window.NativeReports){
 const click=HTMLAnchorElement.prototype.click
 HTMLAnchorElement.prototype.click=function(){
 if(this.download&&this.href.startsWith('blob:')){request(this.href).then(r=>r.text()).then(text=>NativeReports.save(text,this.download.endsWith(".txt")));return}
 return click.call(this)
 }
}

