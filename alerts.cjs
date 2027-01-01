const {JSDOM}=require('jsdom'),fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const src=f=>fs.readFileSync('dist/'+f,'utf8')
const dom=new JSDOM(src('index.html'),{url:'https://example.org/',runScripts:'outside-only'})
const w=dom.window,d=w.document,ctx=dom.getInternalVMContext()
const run=s=>vm.runInContext(s,ctx)
const clicks=[],vibes=[],notifications=[]
w.HTMLMediaElement.prototype.play=async function(){clicks.push(this.getAttribute('src'))}
w.HTMLMediaElement.prototype.pause=()=>{}
w.navigator.vibrate=pattern=>{vibes.push(pattern);return true}
w.Notification=class{static permission='granted';constructor(msg,opts){notifications.push([msg,opts])}}
w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
w.HTMLDialogElement.prototype.close=function(){this.open=false}
w.scrollTo=()=>{}
d.fonts={load:async()=>[]}
w.fetch=async f=>({ok:true,json:async()=>require('./dist/'+f)})
w.localStorage.ramdan1=JSON.stringify({alarms:[0],volume:41})
for(const script of d.scripts)run(src(script.getAttribute('src')))
const wait=()=>new Promise(r=>setImmediate(r))
function action(a){const el=d.querySelector('[data-a="'+a+'"]');assert(el,a);el.click()}
function select(id,v){const el=d.getElementById(id);el.value=v;el.dispatchEvent(new w.Event('change'))}
async function test(){
 assert.equal(run('profile(0).tone'),'madinah')
 assert.deepEqual([...d.getElementById('language').options].map(v=>v.value),['en','ar','ur','fr','tr','id'])
 assert(run('[...phrases.values()].every(c=>c.length===6&&c.every(Boolean))'))
 for(const lang of ['ar','ur','fr','tr','id','en']){
  select('language',lang)
  assert.equal(d.documentElement.dir,['ar','ur'].includes(lang)?'rtl':'ltr')
  assert.equal(JSON.parse(w.localStorage.ramdan1).lang,lang)
  action('alerts')
  assert.equal(d.querySelectorAll('.alertRow').length,5)
  action('editAlert:all');select('tone','double');select('pulse','double');action('play')
  assert.equal(clicks.at(-1),'double.mp3')
  assert.equal(vibes.at(-1).length,3)
  d.querySelector('#tonePrefs .primary').click()
  assert.equal(run('profile(2).tone'),'double')
  action('editAlert:0');select('tone','silent');select('pulse','long')
  d.querySelector('#tonePrefs .primary').click()
  assert.equal(run('profile(0).tone'),'silent')
  assert.equal(run('profile(2).tone'),'double')
  action('close')
 }
 for(let year=2026;year<=2029;year++)for(let m=1;m<=12;m++){
  const day=year+'-'+String(m).padStart(2,'0')+'-15'
  for(const lunar of [true,false]){
   const {start,end}=run('calendarMonth("'+day+'",'+lunar+')')
   assert(start<=day&&day<end)
   const length=(Date.parse(end)-Date.parse(start))/86400000
   assert(lunar?[29,30].includes(length):[28,29,30,31].includes(length))
   assert.equal(run('calendarMonth("'+end+'",'+lunar+').start'),end)
  }
 }
 run('s.lunar=true;month("2027-02-20")')
 const rows=d.querySelectorAll('.calendarScroll tbody tr')
 assert([29,30].includes(rows.length))
 for(const row of rows){
  assert(row.cells[1].textContent.startsWith('Imsak'))
  assert(row.cells[5].textContent.startsWith('Iftar'))
 }
 action('close')
 run('s.notify=true;s.alarms=prayerIds')
 let tests=0
 for(const i of [0,2,3,4,5])for(const tone of Object.keys(run('tones')))for(const pulse of ['off','short','double','long']){
  run('stop()')
  const c=clicks.length,v=vibes.length,n=notifications.length
  run('s.alertsByPrayer['+i+']='+JSON.stringify({tone,pulse})+';s.fired=null;eventDay=today;events=[{name:names['+i+'],i:'+i+',date:new Date()}];checkAlerts();checkAlerts()')
  await wait()
  const file=run('tones.'+tone+'[1]')
  if(file){assert.equal(clicks.at(-1),file);assert(fs.statSync('dist/'+file).size>1000)}
  assert.equal(clicks.length,c+Number(!!file));assert.equal(vibes.length,v+Number(pulse!=='off'))
  assert.equal(notifications.length,n+1)
  assert(notifications.at(-1)[1].silent)
  tests++
 }
 run('stop();s.alarms=[];checkAlerts()')
 assert.equal(notifications.length,120)
 w.location.hash='quran';await new Promise(r=>w.addEventListener('hashchange',r,{once:true}))
 action('layout');await wait()
 assert.equal(d.querySelectorAll('#tafseer article').length,7)
 for(let p=1;p<=604;p++){
  if(p>1)action('page:'+p)
  await wait()
  const refs=[...new Set(require('./dist/pages.json')[p-1].flat().map(w=>w[3]))]
  assert.deepEqual([...d.querySelectorAll('#tafseer article b')].map(e=>e.textContent),refs)
  assert([...d.querySelectorAll('#tafseer article p')].every(e=>e.textContent.trim().length))
 }
 console.log('96 month checks, '+tests+' scheduled combinations passed, 6 language settings, 604 Tafseer pages')
}
test().finally(()=>dom.window.close())
