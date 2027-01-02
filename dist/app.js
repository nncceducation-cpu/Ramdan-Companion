const $=id=>document.getElementById(id), main=$('main'),modal=$('modal'),sound=$('audio')
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const ico=(name,size=20)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
const btn=(a,html,cls='',label='')=>`<button class="${cls}" data-a="${a}" ${label?'aria-label="'+esc(label)+'" title="'+esc(label)+'"':''}>${html}</button>`
const opt=(obj,x)=>Object.entries(obj).map(([v,t])=>`<option value="${esc(v)}" ${v==x?'selected':''}>${esc(t)}</option>`).join('')
let s={lang:"en",defaultAlert:{tone:"madinah",pulse:"off"},alertsByPrayer:{},...locationAt(cities[0]),method:'NorthAmerica',rule:'auto',school:'Shafi',offsets:[0,0,0,0,0,0],alarms:[],notify:false,volume:80,page:1,marks:[],saved:[],read:[],size:30,flow:false,span:30}
try{Object.assign(s,JSON.parse(localStorage.getItem('ramdan1')))}catch{}
let timer,route,today,selected,rows,next,reading,compassOn=false,heading=null,currentSound,wordFocus
const dataCache={}
const save=()=>{try{localStorage.setItem('ramdan1',JSON.stringify(s))}catch{toast('Storage unavailable. Changes will last only this session.')}}
function toast(msg){$('toast').textContent=t(msg);$('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,4500)}
function pop(title,content){
 modal.innerHTML=`<div class="row"><h2>${title}</h2>${btn('close',ico('x'),'round','Close')}</div>${content}`
 localize(modal)
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
const localDay=()=>dayIn(new Date(),s.zone)
const dateText=(day,opts={month:'long',day:'numeric',year:'numeric',weekday:'long'},locale=locales[s.lang])=>new Date(day+'T12:00:00Z').toLocaleDateString(locale.replace("en-US-u-",locales[s.lang]+"-u-"),{...opts,timeZone:'UTC'})
const time=d=>isNaN(d)?t('Unavailable'):d.toLocaleTimeString(locales[s.lang],{hour:'numeric',minute:'2-digit',hour12:!s.military,timeZone:s.zone})
const pad=n=>String(n).padStart(2,'0')
const clock=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(pad).join(':')
const iconList=['cloud-moon','sunrise','sun','sun-medium','sunset','moon-star']
const bearing=()=>direction(s)
const directionLabel=()=>bearing()==null?'No unique direction':bearing().toFixed(1)+'° '+compassPoint()
const compassPoint=()=>['N','NE','E','SE','S','SW','W','NW'][Math.round(bearing()/45)%8]
const navs={today:['house','Today'],quran:['book-open','Quran'],qibla:['compass','Qibla'],khitma:['book-open-check','Khitma']}
let textOnly=false
function render(){
 madinah.dispose()
 setLanguage()
 route=Object.hasOwn(navs,location.hash.slice(1))?location.hash.slice(1):'today'
 if(route!='qibla')stopCompass()
 document.querySelector('nav').innerHTML=Object.entries(navs).map(([id,[icon,title]])=>`<a href="#${id}" ${route===id?'aria-current="page"':''}>${ico(icon)}${title}</a>`).join('')
 $('place').innerHTML=ico('map-pin',18)+'<span>'+esc(s.city)+'</span>'+ico('chevron-down',16)
 $('config').innerHTML=ico('settings')
 eventDay=null;today=localDay()
 selected=selected||today
 rows=schedule(selected,s)
 next=upcoming(today,s,new Date())
 refreshReminders()
 main.innerHTML=({today:home,quran:reader,qibla:qiblaView,khitma:khitma})[route]()
 localize(document.querySelector('header'));localize(main)
 $('legal').innerHTML=btn('privacy',t('Privacy statement'))+btn('disclaimer',t('Disclaimer'))
 if(route==='quran')showPage()
 tick()
}
function home(){
 const focus=next?next.name:'Check local times'
 return `<section class="hero"><div class="heroData"><div class="over">${ico('clock-3',17)} Next prayer</div>
 <h1>${focus} <span>${next?time(next.date):''}</span></h1>
 <div class="count"><strong id="countdown"></strong> ${next?'remaining':''}</div>
 <div class="dates">${ico('calendar-days',17)}${dateText(today)} <i></i> <span>${dateText(today,{day:'numeric',month:'long',year:'numeric'},'en-US-u-ca-islamic-umalqura')}</span></div></div></section>
 <section class="card prayers"><div class="row"><h2>Prayer times</h2>
 <div class="actions">${btn('alerts',ico(s.alarms.length?'volume-2':'bell',17)+(s.alarms.length?'Alerts on':'Alerts off'),'pill'+(s.alarms.length?' active':''))}
 <div class="dateSwitch">${btn('prev',ico('chevron-left',17),'','Previous day')}${btn('date',selected===today?'Today':dateText(selected,{month:'short',day:'numeric'}),'','Choose date')}${btn('next',ico('chevron-right',17),'','Next day')}</div></div></div>
 <div class="times">${rows.map(({i,date,name})=>{
 let active=i===next?.i&&selected===next?.day
 return `<div class="timeBox ${active?'active':''}"><div class="row">${ico(iconList[i],26)}${i===1?'':btn('toggle:'+i,ico(s.alarms.includes(i)?'bell-ring':'bell-off',16),'bell',(s.alarms.includes(i)?'Disable':'Enable')+' '+name+' adhan')}</div>
 <span>${ramadan(selected)&&i===0?'Imsak · Fajr':ramadan(selected)&&i===4?'Iftar · Maghrib':name}</span><b>${time(date).replace(/ (AM|PM)/,' <small>$1</small>')}</b></div>`}).join('')}</div>
 <div class="row sub">${btn('settings',ico('settings-2',15)+methods[s.method],'plain')} ${btn('month',ico('calendar-days',15)+'Monthly timetable','plain')}</div>
 ${rows.some(x=>isNaN(x.date))?'<p>Some times are unavailable. Check your adjustments and local timetable.</p>':''}
 ${fastCard()}</section>
 <div class="split">
 <section class="card flexCard"><div class="row"><h2>${ico('book-open',23)} Quran</h2>${btn('marks',ico('bookmark',19),'round','Bookmarks')}</div>
 <div class="row grow"><div><h3>${surahAt(s.page)}</h3><p>Page ${s.page} of 604 &nbsp; · &nbsp; Juz ${meta.pages[s.page-1][1]}</p></div><span class="arabic" lang="ar">${meta.surahs[meta.pages[s.page-1][0]-1][1]}</span></div>
 <a class="primary" href="#quran">${s.opened?'Continue':'Start'} reading</a></section>
 <section class="card flexCard"><h2>${ico('book-open-check',23)} My Khitma</h2>
 <div class="row grow"><div><h3>${s.read.length} <small>/ 604 pages</small></h3><p>${s.start?targetText():'Set a daily reading goal'}</p></div>${ring()}</div>
 <a class="soft" href="#khitma">${s.start?'View reading plan':'Plan my Khitma'}</a></section>
 <section class="card flexCard"><h2>${ico('compass',23)} Qibla</h2><div class="row grow"><div><h3>${directionLabel()}</h3><p>From true north</p></div>${bearing()==null?'':dial(true)}</div><a href="#qibla" class="soft">Open compass</a></section></div>`
}
function localNote(){
 return Math.abs(s.lat-51.045)<.25&&Math.abs(s.lon+114.072)<.4?
 '<p class="localNote">Calculated times can differ from Calgary Islamic Centre SW. For Feb 8 to 28, 2027, default Iftar was 1 to 2 minutes earlier at the Calgary preset. <a href="https://cicsw.ca/#Prayer-times" target="_blank" rel="noopener">Check the mosque timetable</a> before fasting.</p>':''
}
function fastCard(){
 const f=fasting(rows)
 return `<details class="fast" ${ramadan(selected)?'open':''}><summary>${ramadan(selected)?'Ramadan · ':''}Suhoor &amp; Iftar</summary>
 ${f?`<div class="fastTimes"><div>${ramadan(selected)?'Imsak · Fajr':'Suhoor ends · Fajr'}<b>${time(f.suhoorEnd)}</b></div><div>Iftar · Maghrib<b>${time(f.iftar)}</b></div></div>
 <p>${Math.floor(f.minutes/60)}h ${f.minutes%60}m fast · ${dateText(selected,{month:'short',day:'numeric'})} · ${esc(s.zone)}</p>
 <p>Finish Suhoor before Fajr. These times follow your selected method and adjustments. Confirm local dates and high-latitude guidance with your mosque.</p>`:'<p>Fasting times unavailable. Consult a local timetable.</p>'}
 ${btn('ramadan','Ramadan timetable','plain')}</details>${localNote()}`
}
function ring(){const pc=s.read.length/604*100;return `<div class="ring" style="--v:${pc}%"><b>${pc===100?100:Math.floor(pc)}%</b></div>`}
function surahAt(p){return meta.surahs[meta.pages[p-1][0]-1][0]}
function targetText(){
 const a=plan(s.start,s.span,today)
 if(s.read.length===604)return 'Khitma complete'
 if(a.passed<0)return 'Starts '+dateText(s.start,{day:'numeric',month:'short'})
 let left=Array.from({length:a.goal},(_,i)=>i+1).filter(x=>!s.read.includes(x)).length
 return left?left+' pages to goal':'Daily goal reached'
}
function dial(mini=false){
 return `<div class="dial ${mini?'mini':''}"><div id="face" style="transform:rotate(${mini?0:-(heading||0)}deg)">${['N','E','S','W'].map((n,i)=>`<span style="transform:rotate(${i*90}deg)"><b style="transform:rotate(${-i*90}deg)">${n}</b></span>`).join('')}<div class="needle" style="transform:rotate(${bearing()}deg)"></div></div></div>`
}
function qiblaView(){return `<section class="card centered"><h1>Qibla direction</h1>${btn('location',ico('map-pin')+esc(s.city),'pill')}
 ${bearing()==null?'<p>There is no unique bearing at these coordinates.</p></section>':compassView()}`}
function compassView(){return `
 ${dial()}<h2>${bearing().toFixed(1)}° ${compassPoint()} from true north</h2>
 <p id="orient">Point the top of your screen north. The gold tip points toward the Kaaba.</p>
 ${btn('compass',ico('compass')+(compassOn?'Stop compass':'Use device compass'),'primary')}
 <p>Keep your phone flat in portrait mode, away from metal. Sensor readings may use magnetic north. Check against a true-north compass.</p></section>`}
function onDirection(e){
 const h=e.webkitCompassHeading??(e.absolute&&e.alpha!=null?360-e.alpha:null)
 if(h==null||!compassOn||!$('face'))return
 heading=h
 $('face').style.transform='rotate('+-h+'deg)'
 const angle=(bearing()-h+540)%360-180
 $('orient').textContent=Math.abs(angle)<4?'Aligned with the Qibla estimate':('Turn '+Math.round(Math.abs(angle))+'° '+(angle<0?'left':'right'))
}
function stopCompass(){compassOn=false;heading=null;for(let e of ['deviceorientationabsolute','deviceorientation'])window.removeEventListener(e,onDirection)}
async function compass(){
 if(compassOn){stopCompass();render();return}
 try{
 const o=window.DeviceOrientationEvent
 if(!o||o.requestPermission&&await o.requestPermission(true)!=='granted')throw Error()
 compassOn=true;render()
 for(let e of ['deviceorientationabsolute','deviceorientation'])window.addEventListener(e,onDirection)
 setTimeout(()=>{if(compassOn&&heading==null){stopCompass();render();toast('No compass reading. Use the true-north bearing shown.')}},4500)
 }catch{toast('Compass unavailable. Use the true-north bearing shown.')}
}
function khitma(){
 const a=s.start?plan(s.start,s.span,today):null
 const resume=Array.from({length:604},(_,i)=>i+1).find(i=>!s.read.includes(i))
 return `<section class="card narrow"><div class="row"><h1>My Khitma</h1>${ring()}</div>
 <h3>${s.read.length} of 604 pages read</h3>
 <p>${a?targetText():'Choose when to begin and how many days to finish. You can mark pages as you read.'}</p>
 <progress max="604" value="${s.read.length}"></progress>
 ${resume?btn('page:'+resume,ico('book-open')+'Read page '+resume,'primary'):''}
 <details ${a?'':'open'}><summary>${a?'Edit reading plan':'Set a reading goal'}</summary>
 <form id="plan"><label>Start date<input id="start" type="date" min="1900-01-01" max="2100-12-31" required value="${s.start||today}"></label>
 <label>Days to finish<input id="days" type="number" value="${s.span}" min="1" max="604" required></label>
 <button class="soft">Save plan</button></form></details>
 <details><summary>Record pages already read</summary><form id="record"><label>From<input id="from" type="number" min="1" max="604" value="1" required></label><label>Through<input id="through" type="number" min="1" max="604" required></label><button class="soft">Mark range read</button></form></details>
 ${a?`<h2>${s.span}-day plan</h2>`+Array.from({length:s.span},(_,i)=>{
 const from=a.end(i)+1,to=a.end(i+1),date=move(s.start,i)
 const done=s.read.filter(p=>p>=from&&p<=to).length
 const page=Array.from({length:to-from+1},(_,n)=>n+from).find(p=>!s.read.includes(p))
 return btn('page:'+(page||from),`<span>${date===today?'Today':dateText(date,{month:'short',day:'numeric'})}</span><span>Pages ${from} to ${to}</span>${!page?ico('circle-check'):`<b>${done}/${to-from+1}</b>`}`,'day '+(date===today?'active':''))
 }).join(''):''}
 <p>Saved on this device. Your bookmarks are separate from your plan.</p>${s.read.length?btn('reset','Restart Khitma','plain'):''}</section>`
}
function spread(){return madinah.supported&&madinah.wide?.matches&&!s.single&&!s.flow&&!textOnly}
function leaves(){
 const first=s.page-(s.page%2===0?1:0)
 return spread()?[first,first+1]:[s.page]
}
function turn(dir){
 const pages=leaves(),p=dir>0?pages.at(-1)+1:pages[0]-1
 if(p>0&&p<=604)go(p)
}
function reader(){
 const p=s.page,pages=leaves(),both=pages.length===2
 const mark=n=>btn('bookmark'+(both?':'+n:''),ico(s.marks.includes(n)?'bookmark-check':'bookmark'),'round '+(s.marks.includes(n)?'active':''),(s.marks.includes(n)?'Remove bookmark from page ':'Bookmark page ')+n)
 const read=n=>btn('read'+(both?':'+n:''),ico('check')+(s.read.includes(n)?'Page '+n+' read':'Mark page '+n+' read'),s.read.includes(n)?'soft':'primary')
 const prev=pages[0]>1?btn('page:'+(pages[0]-1),ico('chevron-right'),'round','Previous page'):'<span></span>'
 const next=pages.at(-1)<604?btn('page:'+(pages.at(-1)+1),ico('chevron-left'),'round','Next page'):'<span></span>'
 const indicator=btn('jump',(both?'Pages ':'Page ')+pages.join(' / ')+' of 604','plain')
 return `<section class="card reader ${both?'spread':''}"><div class="row"><h2>Madinah Quran</h2><div class="actions">
 ${btn('jump',ico('search'),'round','Find surah, juz or page')}${btn('marks',ico('book-marked'),'round','Saved pages and words')}${both?'':mark(p)}</div></div>
 <div class="row readerBar">${btn('jump',esc(surahAt(p))+' · Juz '+meta.pages[p-1][1]+ico('chevron-down',16),'plain')}
 <div class="actions">${!s.flow&&!textOnly&&madinah.supported&&madinah.wide?.matches?btn('spread',both?'Single page':'Two pages','pill'):''}
 ${s.flow?btn('smaller','A-','round')+btn('larger','A+','round'):''}</div></div>
 <div class="modeTabs">${['Reading Quran','Quran with Tafseer'].map((label,i)=>`<button aria-pressed="${!!i===s.flow}" ${!!i===s.flow?'':'data-a="layout"'}>${t(label)}</button>`).join('')}</div>
 <div class="pager">${next}${indicator}${prev}</div>
 <p class="hint">Tap a word for its meaning and root<br><span lang="ar" dir="rtl">اضغط على كلمة لمعرفة معناها وجذرها</span></p>
 ${s.flow||textOnly||!madinah.supported?'':`<div id="printBook" dir="rtl">${pages.map(n=>`<div class="leaf"><canvas data-p="${n}" aria-hidden="true"></canvas>${both?`<div class="actions" dir="ltr">${mark(n)}${read(n)}</div>`:''}</div>`).join('')}</div>`}
 <div id="paper" lang="ar" dir="rtl" class="${s.flow?'flow':''}" style="--size:${s.size}px">…</div>
 ${s.flow?'<section id="tafseer"><h3>'+t('Tafseer')+'</h3></section>':''}
 <div class="pager bottom">${next}${both?indicator:read(p)}${prev}</div>
 <p class="hint">Hafs · Madinah 1441 AH · King Fahd Complex via Quran.ws</p></section>`
}
async function json(file){
 if(!dataCache[file])dataCache[file]=fetch(file+'.json').then(r=>{if(!r.ok)throw Error();return r.json()}).catch(e=>{delete dataCache[file];throw e})
 return dataCache[file]
}
async function showPage(){
 const paper=$('paper'),p=s.page;s.opened=true;save()
 try{
 const data=await json('pages')
 if($('paper')!==paper)return
 reading=data[p-1].flat()
 madinah.show($('printBook'),s.saved,word,turn,()=>{
  textOnly=true;render();toast('Print could not load. Showing Hafs text. Reopen the reader to retry.')
 })
 paper.classList.toggle('opening',p<=2)
 let index=0
 paper.innerHTML=data[p-1].map(line=>{
 const [surah,aya]=line[0][3].split(':').map(Number)
 const first=aya===1&&meta.surahs[surah-1][2]===p&&reading.findIndex(w=>w[3]===line[0][3])===index
 const title=first?`<div class="sura">سورة ${meta.surahs[surah-1][1]}</div>`+([1,9].includes(surah)?'':'<div class="bism">'+data[0][0].map(w=>w[0]).join(' ')+'</div>'):''
 return title+'<div class="line">'+line.map(([text,en,tr,key,end])=>{
 const i=index++
 return btn('word:'+i,esc(text),'word '+(s.saved.some(x=>x.p===p&&x.i===i)?'saved':''))+(end?' <span class="ayah">'+end+'</span>':'')
 }).join(' ')+'</div>'
 }).join('')
 if(s.flow)fillTafseer($('tafseer'),reading)
 await document.fonts.load('32px Hafs')
 fit()
 if(wordFocus!=null){word(wordFocus);wordFocus=null}
 }catch{paper.innerHTML=btn('retry','Reload page','pill')}
}
async function fillTafseer(panel,words){
 const verses=[...new Set(words.map(w=>w[3]))]
 try{
  const lines=await Promise.all(verses.map(async ref=>{
   const [ar,en]=(await json('context'+Math.floor((parseInt(ref)-1)/19)))[ref]
   const clean=x=>esc(x.replace(/<[^>]*>/g,' ').trim())
   return `<article><b dir="ltr">${ref}</b><p lang="ar" dir="rtl">${clean(ar)}</p><p dir="ltr" lang="en">${clean(en.split('<div')[0])}</p></article>`
  }))
  if(panel.isConnected)panel.innerHTML+=`<small>المختصر في تفسير القرآن الكريم · Saheeh International</small>`+lines.join('')
 }catch{panel.innerHTML+=btn('retry',t('Reload explanation'),'pill')}
}
function fit(){
 let paper=$('paper')
 if(!paper||s.flow||$('printBook')?.classList.contains('ready'))return
 const lines=[...paper.querySelectorAll('.line')]
 for(const l of lines)l.style.fontSize=''
 const max=Math.max(...lines.map(l=>l.scrollWidth))
 const width=paper.clientWidth-2*parseFloat(getComputedStyle(paper).paddingLeft)
 if(max>width-2)for(const l of lines)l.style.fontSize=(parseFloat(getComputedStyle(l).fontSize)*(width-4)/max)+'px'
}
function jump(){
 pop('Go to',`<form id="jump"><label>Page<input id="pg" min="1" max="604" value="${s.page}" type="number" required></label><button class="primary">Go</button></form>
 <label>Juz<select id="juz"><option value="">Select juz</option>${meta.juz.map((p,i)=>`<option value="${p}">Juz ${i+1} · Page ${p}</option>`).join('')}</select></label>
 <label>Surah<input id="find" placeholder="Search by name or number" type="search"></label><div id="surahs">${meta.surahs.map(([en,ar,p],i)=>btn('page:'+p,`<span>${i+1}. ${en}</span><span lang="ar" class="arabic">${ar}</span>`,'day')).join('')}</div>`)
 $('juz').onchange=e=>{if(e.target.value)go(+e.target.value)}
 $('find').oninput=e=>{for(const b of $('surahs').children)b.hidden=!norm(b.textContent).includes(norm(e.target.value))}
}
const norm=t=>t.normalize('NFD').toLowerCase().replace(/[ٱأإآ]/g,'ا').replace(/[ى]/g,'ي').replace(/[^a-z0-9ء-ي]/g,'')
const basics={'لله':['الحمد والثناء لله وحده','To Allah'],'الله':['المعبود بحق','Allah, the one God'],'الرحمن':['الذي تشمل رحمته جميع الخلق','The One whose mercy reaches all creation'],'الرحيم':['الذي يرحم عباده','The Merciful'],'العلمين':['كل ما خلقه الله','All of creation'],'نستعين':['نطلب العون','We ask for help'],'اهدنا':['دلنا على الطريق الصحيح وثبتنا عليه','Guide us and keep us on the right path'],'نعبد':['نخصك بالعبادة','We worship'],'المستقيم':['الواضح الذي لا انحراف فيه','Straight and right'],'الصرط':['الطريق','The path'],'اياك':['أنت وحدك','You alone'],'رب':['المالك والمدبّر','Lord and Sustainer'],'الدين':['الجزاء والحساب','Judgment'],'قل':['أمر بالكلام','Say'],'احد':['واحد لا شريك له','One, without a partner'],'الحمد':['الثناء على الله وشكره','Praise and thanks'],'بسم':['أبدأ باسم الله','In the name of'],'يوم':['يوم الحساب في هذه الآية','Day'],'ملك':['صاحب الملك والسلطان','Master']}
Object.assign(basics,{
 'واياك':['وأنت وحدك','And You alone'],'صرط':['طريق','The path'],'الذين':['الأشخاص الذين','Those who'],
 'انعمت':['تفضّلت وأحسنت','You blessed'],'عليهم':['على هؤلاء','Upon them'],'غير':['ليس طريق هؤلاء','Not the path of'],
 'المغضوب':['من عرفوا الحق ولم يتبعوه','Those who earned Your anger'],'ولا':['وليس طريق','Nor the path of'],
 'الضالين':['من ابتعدوا عن الطريق الصحيح','Those who lost their way'],'هو':['المقصود هنا هو الله','He']
})
// Brief reading aids only for specific glosses. Use the full verse for context.
const glosses={
 'allah':'الله، المعبود بحق','(of) allah':'الله، المعبود بحق','and allah':'والله، المعبود بحق','indeed':'للتأكيد على ما يأتي','and indeed':'وتأكيدًا لما يأتي',
 'say':'أمر بأن تقول','he said':'تكلّم فقال','they said':'تكلّموا فقالوا','those who':'الأشخاص الذين','when':'حين','and when':'وحين','or':'لبيان بديل أو احتمال آخر',
 'your lord':'ربّك الذي خلقك ويدبّر أمرك','the earth':'الأرض التي نعيش عليها','and the earth':'والأرض التي نعيش عليها','the heavens':'السماوات','believe':'يصدّقون ويؤمنون',
 'before':'في وقت سابق','after':'في وقت لاحق','they':'هؤلاء الأشخاص أو الأشياء المذكورة','every':'كلّ واحد','therein':'في ذلك المكان أو الشيء','until':'إلى أن','among':'من بين',
 'and whoever':'وأيّ شخص يفعل ذلك','thing':'أمر أو شيء','he wills':'يريد ويختار','this':'إشارة إلى ما هو قريب أو مذكور','except':'للاستثناء مما سبق','if':'تدلّ على شرط',
 'for them':'لهم','to them':'إليهم','in it':'في ذلك الشيء','for him':'له','for you':'لك أو لكم','to you':'إليك أو إليكم','and if':'وإذا تحقق الشرط',
 'the most merciful':'الذي يرحم عباده','the most gracious':'الذي تشمل رحمته جميع الخلق','the book':'الكتاب المذكور في الآية','the last day':'يوم القيامة','the hereafter':'الحياة بعد الموت',
 'the believers':'الذين آمنوا بالله','the people':'الناس','the truth':'الحق الذي لا باطل فيه','the day':'اليوم المذكور في الآية','a sign':'علامة تدلّ على أمر','the messenger':'من أرسله الله ليبلّغ رسالته'
}
async function word(i,p=s.page){
 const [text,en,tr,key]=(await json('pages'))[p-1].flat()[i]
 let entry
 try{
  const dict=await json('lexicon')
  entry=dict.lex[dict.pages[p-1][i]]
 }catch{}
 const [root,arabic,lemma]=entry||[]
 const plain=basics[norm(text)],simple=(key.startsWith('1:')||key==='112:1')?plain:null
 const hint=simple?.[0]||glosses[en.toLowerCase()]
 const saved=s.saved.some(x=>x.p===p&&x.i===i)
 pop('Word meaning · '+key,`<div class="focusWord" dir="rtl" lang="ar">${esc(text)}</div>
 <div class="meaning"><div lang="ar" dir="rtl">${esc(hint||arabic||'تعذّر تحميل المعنى')}</div>
 <strong>${esc(simple?.[1]||en)}</strong><p>${esc(tr)}</p></div>
 <div class="rootCard"><div><small>Arabic root · الجذر</small>
 ${!entry?'Unavailable':root?`<b lang="ar" dir="rtl" title="${esc(root)}">${esc([...root].join(' '))}</b>`:'<span>No root listed · لا جذر مُدرَج</span>'}</div>
 ${lemma?`<div><small>Dictionary form · المدخل</small><b lang="ar" dir="rtl">${esc(lemma)}</b></div>`:''}</div>
 ${hint&&arabic&&hint!==arabic?`<p class="lexGloss" lang="ar" dir="rtl">المعنى المعجمي: ${esc(arabic)}</p>`:''}
  <div id="ctx">Loading verse context...</div>
 ${btn('keep:'+i+(p===s.page?'':':'+p),ico(saved?'bookmark-check':'bookmark')+(saved?'Remove saved word':'Save word'),'soft')}`)
 const box=$('ctx')
 try{
 const [ar,eng,list]=(await json('context'+Math.floor((parseInt(key)-1)/19)))[key]
 const match=list.find(([k])=>norm(k)===norm(text))||list.find(([k])=>k.split(/\s+/).some(w=>norm(w)===norm(text)))
 const bits=eng.split('<div'),clean=t=>esc(t.replace(/<[^>]*>/g,' ').trim())
 const def=match&&!simple?`<div dir="rtl" lang="ar" class="definition"><b>${esc(match[0])}</b> · ${esc(match[1])}<p>${esc(match[2])}</p></div>`:''
 box.innerHTML=def+`<details><summary>Verse in context · معنى الآية</summary>
 <p dir="rtl" lang="ar">${clean(ar)}</p><small>المختصر في تفسير القرآن الكريم</small>
 <p>${clean(bits[0])}</p><small>Saheeh International</small>
 ${bits[1]?'<details><summary>Translation notes</summary>'+clean('<div'+bits.slice(1).join('<div'))+'</details>':''}</details>`
 }catch{box.innerHTML=btn('word:'+i+':'+p,'Reload explanation','pill')}
}
function marks(){
 pop('Bookmarks',`<h3>Pages</h3>${s.marks.map(p=>btn('page:'+p,surahAt(p)+' · '+p,'day')).join('')||'<p>Tap the bookmark in the Quran reader to save a page.</p>'}<h3>Words</h3>${s.saved.map(x=>btn('open:'+x.p+':'+x.i,`<span class="arabic">${esc(x.text)}</span>${esc(x.en)} · ${x.key}`,'day')).join('')||'<p>Tap any word in the Quran to save its meaning.</p>'}`)
}
function go(p){modal.close();s.page=p;save();if(route!=='quran')location.hash='quran';else{render();scrollTo(0,0)}}
function choosePlace(){
 pop('Prayer location',`<p>Selected: ${esc(s.city)} · ${esc(s.zone)}</p>
 ${btn('gps',ico('locate-fixed')+'Use my location','primary')}<p id="locmsg">Coordinates stay on your device.</p>
 <label>Search cities<input id="city" type="search" placeholder="City name"></label>
 <div id="cities"></div>
 <details><summary>Enter coordinates</summary><form id="coords"><label>Latitude<input type="number" step="any" min="-89.99" max="89.99" required id="lat" value="${s.lat}"></label><label>Longitude<input type="number" step="any" min="-180" max="180" required id="lon" value="${s.lon}"></label><button class="soft">Use coordinates</button></form></details>`)
 const list=()=>{
 const q=norm($('city').value)
 const results=[]
 for(const [i,[name]] of allCities.entries()){
 if(norm(name).includes(q))results.push(btn('city:'+i,esc(name)+ico('map-pin',15),'day'))
 if(results.length>=40)break
 }
 $('cities').innerHTML=results.join('')||'<p>Use coordinates for other cities.</p>'
 }
 $('city').oninput=list;list()
}
const allCities=[...cities,...locations]
function locate(c){
 Object.assign(s,locationAt(c));selected=null;save();modal.close();render()
 if(c[0]==='Custom'||c[0]==='My location')settings()
 else toast('Using '+s.city+' · '+s.zone)
}
function settings(){
 pop('Settings',`<form id="prefs">
 <label>Local time zone<select id="zone">${opt(Object.fromEntries([...new Set([s.zone,...(Intl.supportedValuesOf?.('timeZone')||[]),'UTC'])].map(z=>[z,z])),s.zone)}</select></label>
 <p>Check this zone after changing location, especially near a border.</p>
 <label>Calculation method<select id="method">${opt(methods,s.method)}</select></label>
 <label>Asr calculation<select id="school">${opt({Shafi:'Standard',Hanafi:'Hanafi'},s.school)}</select></label>
 <label>High latitude rule<select id="rule">${opt({auto:'Adhan recommended',MiddleOfTheNight:'Middle of the night',SeventhOfTheNight:'One seventh of the night',TwilightAngle:'Twilight angle'},s.rule)}</select></label>
 <label>Time format<select id="format">${opt({12:'12 hours',24:'24 hours'},s.military?24:12)}</select></label>
 <details><summary>Adjust times in minutes</summary><div class="adjust">${names.map((name,i)=>`<label>${name}<input type="number" id="adj${i}" required min="-45" max="45" value="${s.offsets[i]}"></label>`).join('')}</div></details>
 <p>Compare with your local mosque. Hijri dates follow Umm al-Qura and may differ from local moon sightings. The Umm al-Qura method uses a 120-minute Isha interval during Ramadan.</p>
 <button class="primary">Save settings</button></form>
 ${btn('alerts',ico('bell')+'Adhan & alerts','soft')}<p>Hafs 1441 AH print via Quran.ws. Arabic word glosses from Quranics. Roots and dictionary forms from the Quranic Arabic Corpus. Arabic commentary and Saheeh International via <a href="https://quranpedia.net" target="_blank" rel="noopener">Quranpedia</a>. </p><a href="credits.txt" target="_blank">Sources and licences</a> · <a href="print-notice.txt" target="_blank">Madinah print notice</a>`)
}
sound.onended=stop
modal.addEventListener('close',()=>{if(playing?.preview)stop()})
function closePreview(){if(playing?.preview)stop()}
function calendar(){
 if(!s.alarms.length){pop('Select prayers',btn('alerts','Choose prayer reminders','primary'));return}
 const stamp=date=>date.toISOString().replace(/[-:]/g,'').split('.')[0]+'Z'
 let list=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Ramadan & Prayer Times//Prayer Times//EN']
 for(let n=0;n<30;n++)for(const {name,i,date,day} of schedule(move(today,n),s)){
 if(s.alarms.includes(i)&&!isNaN(date)&&date>new Date())list.push('BEGIN:VEVENT','UID:'+day+'-'+i+'@ramdan-companion','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(date),'DTEND:'+stamp(new Date(+date+300000)),'SUMMARY:'+name+' prayer','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+name,'TRIGGER:PT0M','END:VALARM','END:VEVENT')
 }
 if(list.length===3){pop('No available times','Check your location and prayer settings.');return}
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([[...list,'END:VCALENDAR',''].join('\r\n')+'\r\n'],{type:'text/calendar'}))
 a.download='Prayer-times.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function ramadanTable(){
 let start=selected
 for(let n=0;n<370&&!ramadan(start);n++)start=move(start,1)
 if(!ramadan(start))return pop('Calendar unavailable','Check your device calendar support.')
 while(ramadan(move(start,-1)))start=move(start,-1)
 let table=''
 for(let d=start;ramadan(d);d=move(d,1)){
  const f=fasting(schedule(d,s))
  table+='<tr class="'+(d===today?'active':'')+'"><td>'+dateText(d,{month:'short',day:'numeric'})+'</td>'+(f?'<td>'+time(f.suhoorEnd)+'</td><td>'+time(f.iftar)+'</td>':'<td colspan="2">Check locally</td>')+'</tr>'
 }
 pop('Ramadan '+start.slice(0,4),`<p>${esc(s.city)} · ${methods[s.method]} · ${esc(s.zone)}</p><p>Umm al-Qura dates are estimates. Confirm local moon sightings.</p>${localNote()}<div class="scroll"><table><thead><tr><th>Date</th><th>Imsak · Fajr</th><th>Iftar</th></tr></thead><tbody>${table}</tbody></table></div>`)
}
const lunarSupported=hijri.resolvedOptions().calendar==='islamic-umalqura'
function calendarMonth(day,lunar){
 if(!lunar){
  const start=day.slice(0,8)+'01'
  return {start,end:move(start,32).slice(0,8)+'01'}
 }
 if(!lunarSupported)throw Error('Hijri calendar unavailable')
 const number=d=>hijri.format(new Date(d+'T12:00:00Z'))
 const month=number(day)
 let start=day
 for(let i=0;i<30&&number(move(start,-1))===month;i++)start=move(start,-1)
 let end=move(start,29)
 if(number(end)===month)end=move(end,1)
 return {start,end}
}
function month(day){
 const lunar=s.lunar&&lunarSupported
 const {start,end}=calendarMonth(day,lunar)
 const fmt=(d,opts,isLunar=lunar)=>dateText(d,{...opts,calendar:isLunar?'islamic-umalqura':'gregory'})
 let table=''
 for(let d=start;d<end;d=move(d,1)){
  const isFast=ramadan(d),values=schedule(d,s),valid=fasting(values)
  table+=`<tr class="${d===today?'active':''}"><td>${btn('chooseDay:'+d,fmt(d,{day:'numeric'})+'<small>'+fmt(d,{day:'numeric',month:'short'},!lunar)+'</small>','calDay')}</td>`
  table+=values.map(({date,i})=>{
   const tag=isFast&&(i===0||i===4)
   return `<td>${tag?'<small>'+t(i===0?'Imsak':'Iftar')+'</small>':''}${tag&&!valid?t('Check locally'):time(date)}</td>`
  }).join('')+'</tr>'
 }
 pop('Prayer timetable',`<div class="modeTabs">
 <button data-a="calendarType:g:${day}" aria-pressed="${!lunar}">Gregorian</button>
 <button data-a="calendarType:h:${day}" aria-pressed="${!!lunar}" ${!lunarSupported?'disabled':''}>Hijri (lunar)</button></div>
 <div class="row">${btn('month:'+move(start,-1),ico('chevron-left'),'round','Previous month')}<b>${fmt(day,{month:'long',year:'numeric'})}</b>${btn('month:'+end,ico('chevron-right'),'round','Next month')}</div>
 <p>${esc(s.city)} · ${methods[s.method]}</p>
 <div class="scroll calendarScroll"><table><thead><tr><th>Day</th>${names.map(n=>'<th>'+n+'</th>').join('')}</tr></thead><tbody>${table}</tbody></table></div>
 <p>Imsak is shown at Fajr. Iftar is shown at Maghrib.</p>
 <p>Umm al-Qura dates are estimates. Confirm local moon sightings.</p>${localNote()}`)
}
function toggle(arr,k){if(arr.includes(k))arr.splice(arr.indexOf(k),1);else arr.push(k)}
function tick(){
 const now=new Date()
 if(today!==localDay()||route==='today'&&next&&+next.date<=+now){
 if(selected===today)selected=null
 render();return
 }
 if($('countdown')&&next)$('countdown').textContent=clock(Math.ceil((next.date-now)/1000))
}
let events=[],eventDay
function checkAlerts(){
 if(!s.alarms.length)return
 if(eventDay!==today){events=[-1,0,1].flatMap(n=>schedule(move(today,n),s));eventDay=today}
 for(let x of events){
 let delta=Date.now()-x.date
 if(delta>=0&&delta<60000&&s.alarms.includes(x.i)&&s.fired!==+x.date){
 s.fired=+x.date;save()
 play(profile(x.i),false,x.name)
 toast(t('Time for')+' '+t(x.name))
 notifyPrayer(x)
 }
 }
}
window.addEventListener('hashchange',()=>{textOnly=false;modal.close();render();scrollTo(0,0)})
window.addEventListener('resize',fit)
madinah.wide?.addEventListener('change',()=>{if(route==='quran')render()})
window.addEventListener('keydown',e=>{
 if(route!=='quran'||modal.open||e.altKey||e.metaKey||e.ctrlKey)return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowLeft'?1:-1)}
})
modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)modal.close()}
document.addEventListener('submit',e=>{
 e.preventDefault()
 if(e.target.id==='tonePrefs')return
 switch(e.target.id){
 case 'plan':s.start=$('start').value;s.span=+$('days').value;break
 case 'coords':return locate(['Custom',+$('lat').value,+$('lon').value])
 case 'jump':return go(+$('pg').value)
 case 'record':if(+$('from').value>+$('through').value)return toast('Check the page range')
 for(let p=+$('from').value;p<=+$('through').value;p++)if(!s.read.includes(p))s.read.push(p)
 break
 case 'prefs':s.zone=$('zone').value;selected=null;s.rule=$('rule').value;s.method=$('method').value;s.school=$('school').value;s.military=$('format').value==='24';s.offsets=names.map((_,i)=>+$('adj'+i).value);break
 }
 modal.close();save();render()
})
$('language').onchange=e=>{s.lang=e.target.value;save();render()}
document.addEventListener('click',async e=>{
 const el=e.target.closest('[data-a]');if(!el)return
 const [a,id,w]=el.dataset.a.split(':'),n=+id
 switch(a){
 case 'close':return modal.close()
 case 'location':return choosePlace()
 case 'city':return locate(allCities[n])
 case 'gps':{
 const m=$('locmsg');m.textContent='Finding your location...'
 const fail=()=>{m.textContent='Location unavailable. Select a city or enter coordinates.'}
 if(phone){
  try{
   const pos=await phone.Geolocation.getCurrentPosition({timeout:10000})
   if(m.isConnected&&modal.open)locate(['My location',pos.coords.latitude,pos.coords.longitude])
  }catch{fail()}
  return
 }
 if(!navigator.geolocation)return fail()
 return navigator.geolocation.getCurrentPosition(p=>{if(m.isConnected&&modal.open)locate(['My location',p.coords.latitude,p.coords.longitude])},fail,{timeout:10000})
 }
 case 'settings':return settings()
 case 'retry':return render()
 case 'compass':return compass()
 case 'alerts':closePreview();return alerts()
 case 'editAlert':return editAlert(id)
 case 'useDefault':closePreview();delete s.alertsByPrayer[n];save();return alerts()
 case 'date':pop('Choose date','<label>Date<input type="date" id="when" value="'+selected+'" min="1900-01-01" max="2100-12-31"></label>'+btn('today','Return to today','soft'));$('when').onchange=e=>{if(e.target.value&&e.target.checkValidity()){selected=e.target.value;modal.close();render()}};return
 case 'today':selected=today;modal.close();break
 case 'prev':selected=move(selected,-1);break
 case 'next':selected=move(selected,1);break
 case 'toggle':case 'alarm':toggle(s.alarms,n);save();render();if(a==='alarm'||s.alarms.includes(n)&&!s.prompted){s.prompted=true;save();alerts()}return
 case 'notify':
 if(s.notify)s.notify=false
 else if(phone){
  try{s.notify=(await phone.LocalNotifications.requestPermissions()).display==='granted'}catch{s.notify=false}
  if(!s.notify)return pop('Notifications unavailable',btn('alerts','Back to alerts','soft'))
 }
 else if(!window.Notification||await Notification.requestPermission()!=='granted'){pop('Notifications unavailable','Allow notifications in browser settings if supported, or use calendar reminders.'+btn('alerts','Back to alerts','soft'));return}
 else s.notify=true
 save();refreshReminders();alerts();return
 case 'play':if(playing)return stop();return play(draftAlert(),true)
 case 'stop':return stop()
 case 'ics':return calendar()
 case 'month':return month(id||selected)
 case 'calendarType':s.lunar=id==='h';save();return month(w)
 case 'chooseDay':selected=id;modal.close();break
 case 'privacy':return pop('Privacy statement',`<p>Your location, alerts, bookmarks and reading progress are stored on this device. Clear app or site data to erase them. The app uses no ads or analytics. Hosting providers may process network requests. Calendar exports and external links follow their own privacy rules.</p><a href="privacy.html" target="_blank" rel="noopener">Privacy statement · English</a>`)
 case 'disclaimer':return pop('Disclaimer',`<p>Prayer and fasting times are estimates. Confirm them with your mosque, especially at high latitudes. Compass accuracy depends on your device. Word meanings are study aids. Consult a qualified scholar for religious rulings.</p><p>Keep the app open for sound and vibration. Locked phones may pause alerts.</p>`)
 case 'ramadan':return ramadanTable()
 case 'jump':return jump()
 case 'marks':return marks()
 case 'open':wordFocus=+w;return go(n)
 case 'page':return go(n)
 case 'word':return word(n,+w||s.page)
 case 'keep':{
 const p=+w||s.page,idx=s.saved.findIndex(x=>x.p===p&&x.i===n)
 const [text,en,,key]=(await json("pages"))[p-1].flat()[n]
 if(idx<0)s.saved.push({i:n,p,text,en,key});else s.saved.splice(idx,1)
 modal.close();break}
 case 'bookmark':toggle(s.marks,n||s.page);toast(s.marks.includes(n||s.page)?'Page bookmarked':'Bookmark removed');break
 case 'read':toggle(s.read,n||s.page);toast(s.read.includes(n||s.page)?'Added to your Khitma':'Page marked unread');break
 case 'reset':pop('Restart Khitma?','<p>This clears your reading progress. Saved words and bookmarks will stay.</p>'+btn('confirmReset','Clear progress','primary'));return
 case 'confirmReset':s.read=[];s.start=today;modal.close();break
 case 'smaller':s.size=Math.max(22,s.size-3);break
 case 'larger':s.size=Math.min(60,s.size+3);break
 case 'layout':textOnly=false;s.flow=!s.flow;break
 case 'spread':s.single=!s.single;break
 }
 save();render()
})
render()
setInterval(()=>{tick();checkAlerts()},1000)
if(!phone&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})
