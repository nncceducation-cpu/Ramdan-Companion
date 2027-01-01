const fs=require('node:fs'),assert=require('node:assert/strict')
const {parse}=require('csv-parse/sync')
const csv=require('node:child_process').execFileSync('unzip',['-p','node_modules/.madinah/words.zip','quranics-words.csv'],{maxBuffer:25000000})
const verses={}
for(const seg of parse(csv,{columns:true,bom:true})){
 const verse=verses[seg.ref]??=[]
 ;(verse[Number(seg.word)-1]??=[]).push(seg)
}
const table=Object.groupBy(require('./dist/pages.json').flat(2),w=>w[3])
const lex=[],index=new Map(),positions=[]
let missing=0,rooted=0,diffs=0
const pronouns={'3MP':'هم، ضمير لجماعة الغائبين','1P':'نحن، ضمير المتكلمين','2MP':'أنتم، ضمير لجماعة المخاطبين','3MS':'هو، ضمير للمفرد الغائب','2MS':'أنتَ، ضمير للمخاطب','3FS':'هي، ضمير للمفردة الغائبة','1S':'أنا، ضمير المتكلم','3D':'هما، ضمير لاثنين غائبين','3FP':'هنّ، ضمير لجماعة الإناث الغائبات','2FS':'أنتِ، ضمير للمخاطبة','2D':'أنتما، ضمير لمخاطبَيْن'}
const norm=t=>t.normalize('NFD').replaceAll('ٱ','ا').replaceAll('ى','ي').replace(/[^ا-غف-ي]/g,'')
for(const [key,words] of Object.entries(table)){
 const parts=verses[key]
 const split={'2:181':2,'8:6':3,'13:37':7}[key]
 if(split!=null){
  const [a,b]=parts[split]
  assert(a.root==='بعد'&&!b.root)
  parts.splice(split,1,[a],[b])
 }
 if(key==='15:7')parts.splice(0,2,parts[0].concat(parts[1]))
 if(key==='37:130'){
  const pair=parts[2][0]
  parts.splice(2,1,...pair.form_uthmani.split(' ').map(t=>[{...pair,form_uthmani:t}]))
 }
 assert.equal(parts.length,words.length,key)
 words.forEach(([text],i)=>{
  const seg=parts[i]
  const form=seg.map(s=>s.form_uthmani).join('')
  if(norm(form)!==norm(text)){
   assert(['12:39','12:41'].includes(key))
   assert.deepEqual([text,form],['يَٰصَٰحِبَيِ','يَٰصَىٰحِبَىِ'])
   diffs++
  }
  const stem=seg.find(s=>s.root)||seg.find(s=>!s.features.includes('PREF')&&!s.features.includes('SUFF'))||seg.at(-1)
  const ar=key==='15:7'&&i===0?'هلا، أي لماذا لا':stem.gloss_ar||(stem.features==='INL|'?'من الحروف المقطّعة في أوائل السور':pronouns[stem.features.split('|')[1]])
  if(!ar&&missing++<6)console.log('blank',key,text,stem)
  if(stem.root)rooted++
  const entry=[stem.root,ar,stem.lemma]
  const id=JSON.stringify(entry)
  if(!index.has(id)){index.set(id,lex.length);lex.push(entry)}
  positions.push(index.get(id))
 })
}
console.log({size:lex.length,missing,rooted,diffs})
assert.equal(positions.length,77432)
assert.equal(missing,0)
assert.equal(diffs,2)
assert.equal(rooted,50268)
let j=0
const pages=require('./dist/pages.json').map(p=>p.flat().map(()=>positions[j++]))
fs.writeFileSync('dist/lexicon.json',JSON.stringify({lex,pages}))
