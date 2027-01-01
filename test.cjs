const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
for(const f of ['lib','meta','core'])vm.runInThisContext(fs.readFileSync('dist/'+f+'.js','utf8'))
const pages=require('./dist/pages.json')
const context=Object.assign({},...Array.from({length:6},(_,i)=>require('./dist/context'+i+'.json')))
assert.equal(pages.length,604)
assert.equal(meta.surahs.length,114)
assert.equal(meta.juz.length,30)
const words=pages.flat(2)
assert.equal(words.length,77432)
assert.equal(words.filter(w=>w[4]).length,6236)
assert.equal(new Set(words.map(w=>w[3])).size,6236)
for(const [word,en,tr,k] of words){
 const [ar,english]=context[k]
 assert(word&&en&&ar&&english)
}
for(const [i,[,,p]] of meta.surahs.entries())assert(pages[p-1].some(line=>line[0][3]===i+1+':1'),i+1)
for(let n=1;n<=604;n++){
 const a=plan('2027-01-01',n,'2027-01-01')
 assert.equal(a.end(n),604)
 for(let i=1;i<=n;i++)assert(a.end(i)>a.end(i-1))
}
const params={method:'NorthAmerica',rule:'auto',school:'Shafi'}
let count=0
for(const city of cities){
 const p={...params,...locationAt(city)},q=Qibla(new Coordinates(p.lat,p.lon))
 assert(q>=0&&q<360)
 const rad=Math.PI/180,dl=(39.8262-p.lon)*rad
 const ref=(Math.atan2(Math.sin(dl),Math.cos(p.lat*rad)*Math.tan(21.4225*rad)-Math.sin(p.lat*rad)*Math.cos(dl))/rad+360)%360
 assert(Math.abs(q-ref)<.2,city[0])
 for(let i=0;i<365;i++){
 const d=move('2027-01-01',i),r=schedule(d,p)
 assert.equal(dayIn(r[2].date,p.zone),d)
 assert(r.every((v,i)=>Number.isFinite(+v.date)&&(!i||v.date>r[i-1].date)),p.city+d)
 count++
 }
}
const p={...params,...locationAt(cities[0])},d='2027-01-01',r=schedule(d,p)
assert.equal(upcoming(d,p,r[0].date).name,'Dhuhr')
assert.equal(upcoming(d,p,r[5].date).name,'Fajr')
assert.equal(+schedule(d,{...p,offsets:[2]})[0].date- r[0].date,120000)
assert(schedule(d,{...p,school:'Hanafi'})[3].date>r[3].date)
for(const method of Object.keys(methods))assert(schedule(d,{...p,method}).every(x=>!isNaN(x.date)),method)
for(const [date,m] of [['2027-02-17',120],['2027-01-01',90]]){
 const a=schedule(date,{...params,...locationAt(cities[17]),method:'UmmAlQura'})
 assert.equal((a[5].date-a[4].date)/60000,m)
}
console.log('Passed: '+count+' city-days, '+cities.length+' bearings, '+Object.keys(methods).length+' calculation methods, 604 plan lengths, 6236 verses and 77432 gloss positions.')
