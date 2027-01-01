const {CalculationMethod,Coordinates,PrayerTimes,Qibla,HighLatitudeRule,Madhab}=lib.adhan
const names=['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha']
const methods={NorthAmerica:'North America (ISNA)',MuslimWorldLeague:'Muslim World League',Egyptian:'Egyptian General Authority',Karachi:'Karachi',UmmAlQura:'Umm al-Qura',Dubai:'Dubai',MoonsightingCommittee:'Moonsighting Committee',Kuwait:'Kuwait',Qatar:'Qatar',Singapore:'Singapore',Turkey:'Turkey',Tehran:'Tehran'}
const cities=[['Calgary',51.0447,-114.0719],['Edmonton',53.546,-113.494],['Toronto',43.65,-79.38],['Vancouver',49.28,-123.12],['Montreal',45.5,-73.57],['Ottawa',45.42,-75.69],['New York',40.71,-74],['Chicago',41.88,-87.63],['Los Angeles',34.05,-118.24],['Houston',29.76,-95.37],['London',51.51,-.128],['Paris',48.86,2.35],['Istanbul',41.01,28.98],['Cairo',30.04,31.24],['Amman',31.95,35.93],['Damascus',33.51,36.29],['Jerusalem',31.77,35.21],['Makkah',21.39,39.86],['Madinah',24.47,39.61],['Riyadh',24.71,46.68],['Dubai',25.2,55.27],['Doha',25.29,51.53],['Karachi',24.86,67.01],['Kuala Lumpur',3.14,101.69],['Jakarta',-6.21,106.85],['Singapore',1.35,103.82],['Dhaka',23.81,90.41],['Sydney',-33.87,151.21],['Delhi',28.61,77.21],['Casablanca',33.57,-7.59]]
function locationAt([city,lat,lon]){return {city,lat,lon,zone:lib.tz(lat,lon)}}
function dayIn(date,zone){return new Intl.DateTimeFormat('sv-SE',{timeZone:zone}).format(date)}
function move(day,n){return new Date(Date.parse(day)+86400000*n).toISOString().slice(0,10)}
function schedule(day,pref){
 const c=new Coordinates(pref.lat,pref.lon), param=CalculationMethod[pref.method]()
 param.madhab=Madhab[pref.school]
 param.highLatitudeRule=HighLatitudeRule[pref.rule]||HighLatitudeRule.recommended(c)
 const d=new Date(day+'T12:00:00')
 if(pref.method==='UmmAlQura'&&new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{month:'numeric'}).format(d)==='9')param.ishaInterval=120
 const pt=new PrayerTimes(c,d,param)
 return names.map((name,i)=>({name,i,date:new Date(+pt[name.toLowerCase()]+(pref.offsets?.[i]||0)*60000),day}))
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
