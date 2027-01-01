// Run after downloading the three named sources into the parent folder (README).
const fs=require('fs'), assert=require('assert/strict')
const get=n=>JSON.parse(require('zlib').gunzipSync(fs.readFileSync('../'+n+'.gz')))
const ar=get('meanings'),t=get('tafsir-book-2003'),en=require('../english.json')
const data={}
for(const x of t.ayahs)data[x.surah+':'+x.ayah]=[x.content.map(y=>y.text).join('\n'),'',[]]
for(const x of en.ayahs)data[x.surah_number+':'+x.ayah_number][1]=x.translated_text
for(const x of ar.data)for(const {book_info:b,words} of x.meanings){
 if(![491,1424,327].includes(b.id))continue
 for(const w of words)data[x.surah+':'+x.ayah][2].push([w.text,w.meaning,b.name])
}
assert.equal(Object.keys(data).length,6236)
for(const w of require('./dist/pages.json').flat(2)){const [a,b]=data[w[3]];assert(a&&b)}
for(let n=0;n<6;n++){
 fs.writeFileSync('dist/context'+n+'.json',JSON.stringify(Object.fromEntries(Object.entries(data).filter(([k])=>Math.floor((Number(k.split(':')[0])-1)/19)===n))))
}
console.log(ar.license.version,t.license.version,en.source.version)
