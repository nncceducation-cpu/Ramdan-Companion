const {CalculationMethod,Coordinates,PrayerTimes,Qibla,HighLatitudeRule,Madhab}=lib.adhan
const names=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha']
const methods={NorthAmerica:'North America (ISNA)',MuslimWorldLeague:'Muslim World League',Egyptian:'Egyptian General Authority',Karachi:'Karachi',UmmAlQura:'Umm al-Qura',Dubai:'Dubai',MoonsightingCommittee:'Moonsighting Committee',Kuwait:'Kuwait',Qatar:'Qatar',Singapore:'Singapore',Turkey:'Turkey',Tehran:'Tehran'}
const cities=[['Calgary',51.0447,-114.0719],['Edmonton',53.546,-113.494],['Toronto',43.65,-79.38],['Vancouver',49.28,-123.12],['Montreal',45.5,-73.57],['Ottawa',45.42,-75.69],['New York',40.71,-74],['Chicago',41.88,-87.63],['Los Angeles',34.05,-118.24],['Houston',29.76,-95.37],['London',51.51,-.128],['Paris',48.86,2.35],['Istanbul',41.01,28.98],['Cairo',30.04,31.24],['Amman',31.95,35.93],['Damascus',33.51,36.29],['Jerusalem',31.77,35.21],['Makkah',21.39,39.86],['Madinah',24.47,39.61],['Riyadh',24.71,46.68],['Dubai',25.2,55.27],['Doha',25.29,51.53],['Karachi',24.86,67.01],['Kuala Lumpur',3.14,101.69],['Jakarta',-6.21,106.85],['Singapore',1.35,103.82],['Dhaka',23.81,90.41],['Sydney',-33.87,151.21],['Delhi',28.61,77.21],['Casablanca',33.57,-7.59]]
function locationAt([city,lat,lon,zone]){
 if(!zone&&typeof locations!=='undefined'){
  let limit=0.08**2
  const scale=Math.cos(lat*Math.PI/180)
  for(const [,x,y,z] of locations){
   const delta=(lat-x)**2+((lon-y)*scale)**2
   if(delta<limit){zone=z;limit=delta}
  }
 }
 zone=zone||lib.tz(lat,lon)
 try{dayIn(new Date(),zone)}catch{zone=Intl.DateTimeFormat().resolvedOptions().timeZone}
 return {city,lat,lon,zone}
}
const zoneFormats=new Map()
function dayIn(date,zone){
 if(!zoneFormats.has(zone))zoneFormats.set(zone,new Intl.DateTimeFormat('sv-SE',{timeZone:zone}))
 return zoneFormats.get(zone).format(date)
}
const hijri=new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{month:'numeric',timeZone:'UTC'})
function ramadan(day){return hijri.format(new Date(day+'T12:00:00Z'))==='9'}
function fasting(rows){
 const [fajr,sunrise,noon,asr,maghrib]=rows.map(x=>x.date)
 if(!(fajr<sunrise&&sunrise<noon&&noon<maghrib&&maghrib-fajr<86400000))return null
 return {suhoorEnd:fajr,iftar:maghrib,minutes:Math.round((maghrib-fajr)/60000)}
}
function direction({lat,lon}){
 const d=Math.abs(lon-39.8261818)
 if(Math.abs(lat-21.4225241)<1e-7&&d<1e-7||Math.abs(lat+21.4225241)<1e-7&&Math.abs(d-180)<1e-7||Math.abs(lat)>=90)return null
 return Qibla(new Coordinates(lat,lon))
}
function move(day,n){return new Date(Date.parse(day)+86400000*n).toISOString().slice(0,10)}
function schedule(day,pref){
 const c=new Coordinates(pref.lat,pref.lon), param=CalculationMethod[pref.method]()
 param.madhab=Madhab[pref.school]
 param.highLatitudeRule=HighLatitudeRule[pref.rule]||HighLatitudeRule.recommended(c)
 const d=new Date(day+'T12:00:00')
 if(pref.method==='UmmAlQura'&&ramadan(day))param.ishaInterval=120
 let pt=new PrayerTimes(c,d,param)
 // Civil and astronomical dates can differ across the International Date Line.
 const transitDay=dayIn(pt.dhuhr,pref.zone)
 if(transitDay!==day)pt=new PrayerTimes(c,new Date(move(day,transitDay>day?-1:1)+'T12:00:00'),param)
 const valid=dayIn(pt.dhuhr,pref.zone)===day
 const rows=names.map((name,i)=>({name,i,date:new Date(valid?(Math.round(+pt[name.toLowerCase()]/60000)+(pref.offsets?.[i]||0))*60000:NaN),day}))
 if(!(rows[1].date<rows[2].date&&rows[2].date<rows[4].date)){
  for(const i of [0,1,3,4,5])rows[i].date=new Date(NaN)
 }
 if(!(rows[3].date>rows[2].date&&rows[3].date<rows[4].date))rows[3].date=new Date(NaN)
 if(!(rows[0].date<rows[1].date))rows[0].date=new Date(NaN)
 if(!(rows[5].date>rows[4].date))rows[5].date=new Date(NaN)
 return rows
}
function upcoming(day,pref,now){
 return [-1,0,1,2].flatMap(n=>schedule(move(day,n),pref)).filter(x=>x.i!==1&&x.date>now).sort((a,b)=>a.date-b.date)[0]
}
function plan(start,length,today){
 const passed=Math.floor((Date.parse(today)-Date.parse(start))/86400000)
 const current=Math.max(1,Math.min(length,passed+1))
 const end=n=>Math.ceil(n*604/length)
 return {current,passed,end,goal:end(current),from:end(current-1)+1}
}
