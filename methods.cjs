const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')
for(const f of ['lib','locations','core'])vm.runInThisContext(fs.readFileSync('dist/'+f+'.js','utf8'))
const points=locations.concat([['Kiritimati',1.87,-157.4],['Apia',-13.8,-171.8],['Chatham',-43.95,-176.55],['Kanton',-2.81,-171.68],['Pago Pago',-14.27,-170.7],['Tromso',69.65,18.96],['Nuuk',64.18,-51.72],['Kathmandu',27.71,85.32]])
if(isMainThread){
 const jobs=Object.keys(methods)
 function next(){
  if(!jobs.length)return
  new Worker(__filename,{workerData:jobs.shift()}).on('message',m=>{console.log(m);next()})
 }
 for(let i=0;i<4;i++)next()
}else{
 const result={method:workerData,count:0,missingFast:0,incomplete:0}
 for(const x of points){
  const p={...locationAt(x),method:workerData,school:'Shafi',rule:'auto'}
  for(let j=0;j<31;j++){
   const d=move('2027-02-07',j),rows=schedule(d,p)
   const v=rows.map(x=>+x.date).filter(Number.isFinite)
   assert(v.every((x,i)=>!i||v[i-1]<x))
   assert.equal(dayIn(rows[2].date,p.zone),d)
   assert(v.every(x=>x%60000===0))
   if(v.length!==6)result.incomplete++
   const f=fasting(rows)
   if(!f)result.missingFast++
   else {
    assert(f.suhoorEnd===rows[0].date&&f.iftar===rows[4].date)
    assert(f.minutes>0&&f.minutes<1440)
   }
   if(workerData==='UmmAlQura'&&v.length===6)assert.equal((v[5]-v[4])/60000,ramadan(d)?120:90)
   result.count++
  }
 }
 parentPort.postMessage(result)
}
