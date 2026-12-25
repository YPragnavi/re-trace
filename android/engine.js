importScripts('/pyodide.js')
const ready=(async()=>{
const py=await loadPyodide({indexURL:location.origin+'/'})
const data=await fetch('/engine.zip')
py.unpackArchive(await data.arrayBuffer(),'zip',{extractDir:'/home/pyodide'})
py.runPython('from backend.main import handle')
return py.globals.get('handle')
})()
onmessage=async({data:{id,path,body}})=>{
try{const fn=await ready;postMessage({id,response:fn(path,body)})}
catch(e){postMessage({id,error:String(e)})}
}

