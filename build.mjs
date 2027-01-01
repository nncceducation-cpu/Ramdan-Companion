import fs from 'node:fs'
import {build} from 'esbuild'
import {Mushaf} from '@quran.ws/text'
import {quran} from 'quran-meta'
import raw from '@kmaslesa/holy-quran-word-by-word-full-data/data.json' with {type:'json'}
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const require=createRequire(import.meta.url)
const {find}=require('geo-tz/all')
const save=(name,data)=>fs.writeFileSync('dist/'+name,data)
const read=file=>fs.readFileSync('node_modules/'+file,'utf8')
const m=await Mushaf.hafs()
const groups=Object.groupBy(raw.flatMap(p=>p.ayahs.flatMap(a=>a.words)).filter(w=>w.char_type_name==='word'),w=>w.parentAyahVerseKey)
const info={surahs:m.surahs.map(s=>[s.nameEn,s.nameAr,s.firstPage.number]),juz:Array.from({length:30},(_,i)=>m.juz(i+1).page.number),pages:[]}
const words=[]
let verses=0
for(const s of m.surahs){
 assert.equal(s.ayahCount,quran.getAyahCountInSurah(s.number))
 for(const a of s.ayahs){
  verses++
  let gloss=groups[a.key].map(w=>[w.translation.text,w.transliteration.text||''])
  // Explicit phrase boundaries across the two editions (zero-based).
  const i={'2:181':2,'8:6':3,'13:37':7,'37:130':2}[a.key]
  if(i!=null){
    assert.equal(gloss[i][1],i===2 && a.key==='37:130'?'il yāsīna':'baʿdamā')
    gloss[i][0]='Phrase: '+gloss[i][0]
    gloss.splice(i,0,gloss[i])
  }
  if(a.key==='15:7')gloss.splice(0,2,['Phrase: '+gloss[0][0]+' '+gloss[1][0],'law mā'])
  assert.equal(a.length,gloss.length,a.key)
  a.wordList.forEach((w,j)=>{
    assert.ok(gloss[j][0])
    assert.equal(words.length,w.position)
    words.push([w.render(true),...gloss[j],a.key,j===a.length-1?a.marker:''])
  })
 }
}
assert.equal(verses,6236)
assert.equal(words.length,77432)
let last=0
const pages=[]
for(let p=1;p<=604;p++){
 const page=m.page(p)
 assert.equal(page.start,last)
 last=page.end
 info.pages.push([page.firstAyah.surah.number,page.juz.number,page.firstAyah.key,page.lastAyah.key])
 const lines=page.lines.map(l=>words.slice(l.start,l.end))
 assert.deepEqual(lines.flat().map(w=>w[0]),page.wordList.map(w=>w.render(true)))
 pages.push(lines)
}
assert.equal(last,words.length)
assert.equal(pages.flat(2).filter(w=>w[4]).length,6236)
save('pages.json',JSON.stringify(pages))
save('meta.js','const meta='+JSON.stringify(info))
console.log('Checked all 604 pages, 6236 verses, 77432 word positions.')
const icons='sunrise sun sunset sun-medium sun-dim moon moon-star cloud-moon book-open book-open-check book-marked bookmark bookmark-check calendar-days compass house clock-3 bell bell-ring bell-off settings-2 settings chevron-left chevron-right chevron-down map-pin x navigation check volume-2 volume-x play pause target circle-check circle-help globe locate-fixed search minus plus rotate-ccw calendar-plus download headphones list pencil'.split(' ')
const svg=Object.fromEntries(icons.map(k=>[k,read('lucide-static/icons/'+k+'.svg').replace(/^[^]*?<svg[^>]*>/,'').replace('</svg>','').trim()]))
save('icons.js','const icons='+JSON.stringify(svg))
for(const [src,name] of [['@quran.ws/text/data/UthmanicHafs-v-3.0.ttf','hafs.ttf'],['@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2','manrope.woff2'],['@fontsource/lora/files/lora-latin-500-normal.woff2','lora.woff2']])fs.copyFileSync('node_modules/'+src,'dist/'+name)
const locations=require('city-timezones').cityMapping.map(x=>{
 const zones=find(x.lat,x.lng)
 const zone=zones.includes(x.timezone)?x.timezone:zones[0]
 return [[x.city,x.province,x.iso2].filter(Boolean).join(', '),x.lat,x.lng,zone]
})
save('locations.js','const locations='+JSON.stringify(locations))
save('credits.txt',read('../CREDITS.md')+'\n'+['@quran.ws/text','adhan','@photostructure/tz-lookup','lucide-static','@fontsource-variable/manrope','@fontsource/lora'].map(pkg=>pkg+'\n'+read(pkg+'/LICENSE')).join('\n')+'\nCity-timezones MIT: Kevin Roberts (city-timezones).\n'+read('geo-tz/LICENSE.md')+'\nQuran.ws engine:\n'+read('@quran.ws/engine/LICENSES/MIT.txt')+'\n'+read('../dist/print-notice.txt')+'\n'+read('../GPL-3.txt'))
await build({stdin:{contents:"import './solar-refine.mjs';import * as adhan from 'adhan';import tz from '@photostructure/tz-lookup';export {adhan,tz}",resolveDir:process.cwd()},bundle:true,minify:true,globalName:'lib',outfile:'dist/lib.js'})
