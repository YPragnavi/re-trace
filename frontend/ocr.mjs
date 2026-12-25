import {copyFileSync,mkdirSync} from 'node:fs'
mkdirSync('dist/audit',{recursive:true})
for(const name of ['Audit.html','Regression-log.txt','Audit-summary.json','Boundary-review.md'])copyFileSync('../../'+name,'dist/audit/'+name)
const dest='dist/ocr/'
mkdirSync(dest,{recursive:true})
for(const [src,name] of [
 ['tesseract.js/dist/worker.min.js','worker.min.js'],
 ['tesseract.js-core/tesseract-core-lstm.wasm.js','core.wasm.js'],
 ...['eng','tel'].map(lang=>['@tesseract.js-data/'+lang+'/4.0.0_best_int/'+lang+'.traineddata.gz',lang+'.traineddata.gz'])
])copyFileSync('node_modules/'+src,dest+name)

