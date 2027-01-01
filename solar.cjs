// Independent sea-level reference for the default method, Ramadan 1448 plus both possible boundary dates.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')
const A=require('astronomy-engine')
for(const f of ['lib','locations','core'])vm.runInThisContext(fs.readFileSync('dist/'+f+'.js','utf8'))
const points=locations.concat([['Kiritimati',1.87,-157.4],['Apia',-13.8,-171.8],['Chatham',-43.95,-176.55],['Kanton',-2.81,-171.68],['Pago Pago',-14.27,-170.7],['Tromso',69.65,18.96],['Nuuk',64.18,-51.72],['Kathmandu',27.71,85.32]])
const threads=5
if(isMainThread){
 const result={}
 for(let i=0;i<threads;i++){
  new Worker(__filename,{workerData:i}).on('message',v=>{
   for(const [k,x] of Object.entries(v))result[k]=k.startsWith('max')?Math.max(result[k]||0,x):(result[k]||0)+x
  })
 }
 process.on('beforeExit',()=>console.log(result))
}else{
 const r={days:0,unavailable:0,polarRef:0,nightRule:0}
 const examples={}
 for(let i=workerData;i<points.length;i+=threads){
  const p={...locationAt(points[i]),method:'NorthAmerica',school:'Shafi',rule:'auto'}
  const o=new A.Observer(p.lat,p.lon,0)
  function altitude(direction,start,alt){
   return A.SearchAltitude('Sun',o,direction,new Date(start),1.05,alt)?.date.getTime()
  }
  function compare(k,value,ref,day){
   const diff=Math.abs(+value-ref)/60000
   if(!isFinite(diff)){r.noReference=(r.noReference||0)+1;return}
   r[k]=(r[k]||0)+1
   r['max'+k]=Math.max(r['max'+k]||0,diff)
   if(diff>1)r[k+'Over1']=(r[k+'Over1']||0)+1
   if(diff>2){
    r[k+'Over2']=(r[k+'Over2']||0)+1
    if(!examples[k]&&workerData===0){console.log(k,p.city,day,diff);examples[k]=true}
   }
  }
  let previous
  for(let j=0;j<31;j++){
   const d=move('2027-02-07',j),x=schedule(d,p),f=fasting(x)
   r.days++
   const middle=Date.parse(d+'T12:00Z')-p.lon*240000
   const anchor=middle+Math.round((Date.parse(d)-Date.parse(dayIn(new Date(middle),p.zone)))/86400000)*86400000
   const noon=A.SearchHourAngle('Sun',o,0,new Date(anchor-12*3600000)).time.date.getTime()
   assert.equal(dayIn(new Date(noon),p.zone),d)
   compare('Noon',x[2].date,noon+60000,d)
   const sunrise=previous||altitude(1,noon-43200000,-50/60)
   const sunset=altitude(-1,noon,-50/60)
   const tomorrow=previous=altitude(1,noon+43200000,-50/60)
   if(!f){r.unavailable++;continue}
   if(!(sunrise<noon&&sunset>noon&&sunset-noon<43200000&&sunset<tomorrow)){r.polarRef++;continue}
   const dawn=altitude(1,noon-43200000,-15),dusk=altitude(-1,noon,-15)
   const limit=(tomorrow-sunset)/(p.lat>48?7:2)
   const fajr=dawn<sunrise&&dawn>sunrise-limit?dawn:sunrise-limit
   if(fajr!==dawn)r.nightRule++
   const isha=dusk>sunset&&dusk<sunset+limit?dusk:sunset+limit
   compare('Fajr',f.suhoorEnd,fajr,d)
   compare('Iftar',f.iftar,sunset,d)
   compare('Sunrise',x[1].date,sunrise,d)
   compare('Isha',x[5].date,isha,d)
   // Independent Asr shadow relation using solar declination at local transit.
   const dec=A.Equator('Sun',new Date(noon),o,true,true).dec
   const rad=Math.PI/180
   const alt=Math.atan(1/(1+Math.tan(Math.abs(p.lat-dec)*rad)))/rad
   compare('Asr',x[3].date,altitude(-1,noon,alt),d)
  }
 }
 parentPort.postMessage(r)
}
