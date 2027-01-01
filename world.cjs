// npm ci; node world.cjs [year]. Tests against independent astronomical and vector calculations.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {Worker,isMainThread,parentPort,workerData}=require('node:worker_threads')
for(const f of ['lib','locations','core'])vm.runInThisContext(fs.readFileSync('dist/'+f+'.js','utf8'))
const {cityMapping}=require('city-timezones')
const year=+(process.argv[2]||2027)
const points=locations.slice()
points.push(['Kiritimati',1.87,-157.4],['Apia',-13.8,-171.8],['Chatham',-43.95,-176.55],['Kanton',-2.81,-171.68],['Pago Pago',-14.27,-170.7],['Tromso',69.65,18.96],['Nuuk',64.18,-51.72],['Kathmandu',27.71,85.32])
const dates=[]
for(let d=year+'-01-01';d.startsWith(year+'-');d=move(d,1))dates.push(d)
const fastingDays=dates.filter(ramadan)
const rad=Math.PI/180
function unit(a,b){return [Math.cos(a)*Math.cos(b),Math.cos(a)*Math.sin(b),Math.sin(a)]}
const kaaba=unit(21.4225241*rad,39.8261818*rad)
function checkQ(lat,lon){
 const north=unit((lat+90)*rad,lon*rad),east=unit(0,(lon+90)*rad)
 const dot=a=>a.reduce((s,e,i)=>s+e*kaaba[i],0)
 const expected=Math.atan2(dot(east),dot(north))/rad
 const error=Math.abs((direction({lat,lon})-expected+540)%360-180)
 assert(error<1e-7,JSON.stringify({lat,lon,error}))
 return error
}
const defaults={method:'NorthAmerica',school:'Shafi',rule:'auto'}
if(isMainThread){
 const zones=new Set(points.map(x=>locationAt(x).zone))
 const geo=require('geo-tz/all')
 const mismatches=points.filter(x=>!geo.find(x[1],x[2]).includes(locationAt(x).zone))
 console.log('Outside mapped zones:',mismatches.length,mismatches.slice(0,3))
 let n=0,maxError=0
 for(let a=-89.5;a<=89.5;a++)for(let b=-179.5;b<=179.5;b++){
  maxError=Math.max(maxError,checkQ(a,b));n++
 }
 for(const [,a,b] of points){maxError=Math.max(maxError,checkQ(a,b));n++}
 for(const [lat,lon] of [[21.4225241,39.8261818],[-21.4225241,-140.1738182],[90,0],[-90,10]])assert.equal(direction({lat,lon}),null)
 console.log({year,cities:points.length,countries:new Set(cityMapping.map(x=>x.iso2).filter(Boolean)).size,zones:zones.size,fastingDays:fastingDays.length,bearings:n,maxError})
 const result={},threads=5
 for(let i=0;i<threads;i++){
  const worker=new Worker(__filename,{workerData:{index:i,threads}})
  worker.on('message',v=>{
   for(const [k,x] of Object.entries(v))result[k]=k.startsWith('max')?Math.max(result[k]||0,x):(result[k]||0)+x
  })
 }
 process.on('beforeExit',()=>console.log(JSON.stringify(result)))
}else{
 const r={days:0,missing:0,nonChronological:0,ramadanDays:0,unavailableFasts:0,badCivilDay:0,zoneDisagree:0}
 const refFmt=new Map()
 function localTime(d,z){
  if(!refFmt.has(z))refFmt.set(z,new Intl.DateTimeFormat('en-GB',{timeZone:z,hour:'2-digit',minute:'2-digit',day:'numeric'}))
  return refFmt.get(z).format(d)
 }
 const samples={}
 function note(k,values){if(workerData.index===0&&!(k in samples)){samples[k]=true;console.log(k,...values)}}
 const fastSet=new Set(fastingDays)
 for(let i=workerData.index;i<points.length;i+=workerData.threads){
  const p={...locationAt(points[i]),...defaults}
 const z=cityMapping[i]?.timezone
  if(z&&z!==p.zone){
   try{
    if(['01','07'].some(m=>{let d=new Date(year+'-'+m+'-15T12:00Z');return localTime(d,z)!==localTime(d,p.zone)})){
     r.zoneDisagree++;note('zone difference',[p.city,z,p.zone])
    }
   }catch{r.unknownReferenceZone=(r.unknownReferenceZone||0)+1}
  }
  for(const d of dates){
   const x=schedule(d,p),t=x.map(y=>+y.date)
   r.days++
   if(isNaN(t[2])||dayIn(x[2].date,p.zone)!==d)r.badCivilDay++
   if(t.some(isNaN)){r.missing++;note('unavailable',[p.city,d])}
   if(t.some((v,k)=>k&&v<=t[k-1])){r.nonChronological++;note('order',[p.city,d,x.map(v=>v.date)])}
   if(fastSet.has(d)){
    r.ramadanDays++
    const f=fasting(x)
    if(!f){r.unavailableFasts++;continue}
    assert.equal(+f.suhoorEnd,t[0])
    assert.equal(+f.iftar,t[4])
    assert.equal(f.minutes,(t[4]-t[0])/60000)
   }
  }
 }
 parentPort.postMessage(r)
}
