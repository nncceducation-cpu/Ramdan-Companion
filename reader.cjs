// Offline DOM integration test. Layout, sensors and audio require real devices.
const {JSDOM}=require('jsdom'),vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const src=f=>fs.readFileSync('dist/'+f,'utf8')
const dom=new JSDOM(src('index.html'),{url:'https://example.org/#quran',runScripts:'outside-only'})
const w=dom.window,doc=w.document,ctx=dom.getInternalVMContext()
w.scrollTo=()=>{}
w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
w.HTMLDialogElement.prototype.close=function(){this.open=false}
w.fetch=async f=>({ok:true,json:async()=>require('./dist/'+f)})
doc.fonts={load:async()=>[]}
const run=s=>vm.runInContext(s,ctx)
for(const script of doc.scripts)run(src(script.getAttribute('src')))
const wait=()=>new Promise(r=>setImmediate(r))
const action=a=>{const el=doc.querySelector('[data-a="'+a+'"]');assert(el,a);el.click()}
async function test(){
 await wait()
 const data=require('./dist/pages.json')
 const dict=require('./dist/lexicon.json')
 let total=0,rooted=0
 for(let i=0;i<604;i++){
  if(i)action('page:'+(i+1))
  await wait()
  const words=data[i].flat(),buttons=[...doc.querySelectorAll('#paper .word')]
  assert.equal(buttons.length,words.length)
  for(const [j,b] of buttons.entries()){
   assert.equal(b.textContent,words[j][0]);assert.equal(b.dataset.a,'word:'+j)
   assert(words[j][1]&&words[j][2])
   const [root,ar]=dict.lex[dict.pages[i][j]]
   assert(ar.trim().length>0)
   if(root)rooted++
  }
  total+=buttons.length
  assert.deepEqual([...doc.querySelectorAll('.ayah')].map(x=>x.textContent),words.map(w=>w[4]).filter(Boolean))
  action('word:'+(buttons.length-1));await wait()
  assert(doc.querySelector('#ctx details'),i+1)
  assert(doc.querySelector('#modal h2').textContent.includes(words.at(-1)[3]))
  if(i===0){
   action('keep:'+(buttons.length-1));await wait()
   action('bookmark');await wait()
   action('marks')
   assert.equal(doc.querySelectorAll('#modal .day').length,2)
  }
  action('close');action('read');await wait()
 }
 assert.equal(total,77432)
 assert.equal(rooted,50268)
 const state=JSON.parse(w.localStorage.ramdan1)
 assert.equal(new Set(state.read).size,604)
 assert.deepEqual(state.marks,[1]);assert.equal(state.saved.length,1)
 action('layout');await wait();assert(doc.querySelector('#paper.flow'))
 action('jump');assert.equal(doc.querySelectorAll('#surahs button').length,114)
 assert.equal(doc.getElementById('juz').options.length,31)
 doc.getElementById('juz').value='1';doc.getElementById('juz').dispatchEvent(new w.Event('change'));await wait()
 assert.equal(JSON.parse(w.localStorage.ramdan1).page,1)
 action('word:0');await wait()
 assert(doc.querySelector('.meaning').textContent.includes('In the name of'))
 assert(doc.querySelector('.meaning').textContent.includes('باسم الله'))
 assert(doc.querySelector('.rootCard').textContent.includes('س م و'))
 for(const [index,root] of [[13,'No root listed'],[16,'ع و ن']]){
  action('word:'+index);await wait()
  assert(doc.querySelector('.rootCard').textContent.includes(root))
 }
 action('close')
 w.location.hash='today';await new Promise(r=>w.addEventListener('hashchange',r,{once:true}))
 action('ramadan');assert([29,30].includes(doc.querySelectorAll('tbody tr').length))
 action('close');action('location')
 const input=doc.getElementById('city');input.value='Pago Pago';input.dispatchEvent(new w.Event('input'))
 doc.querySelector('#cities button').click()
 assert.equal(JSON.parse(w.localStorage.ramdan1).zone,'Pacific/Pago_Pago')
 console.log('Reader passed: 604 pages, 77432 word buttons, all verse markers, 604 meaning dialogs, saved word, page bookmark, full Khitma, text mode, jumps, Ramadan table and time zone.')
}
test().finally(()=>dom.window.close())
