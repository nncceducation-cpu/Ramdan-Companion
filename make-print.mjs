import printedWord from './dist/print.js'
import fs from 'node:fs'
import {brotliDecompressSync,gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {QvpEngine} from '@quran.ws/engine'
import assert from 'node:assert/strict'
const dir='node_modules/.madinah/'
const pages=JSON.parse(fs.readFileSync('dist/pages.json'))
const manifest=JSON.parse(fs.readFileSync(dir+'manifest.json'))
const tar=brotliDecompressSync(fs.readFileSync(dir+'pages.br'))
const files={}
for(let i=0;i<tar.length&&tar[i];){
 const file=tar.toString('ascii',i,i+100).split('\0')[0],n=parseInt(tar.toString('ascii',i+124,i+136),8)
 const bytes=tar.subarray(i+512,i+512+n)
 if(/^\d{3}\.qvp$/.test(file)){
  assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.release.files[file])
  files[parseInt(file)]=bytes
 }
 i+=512+Math.ceil(n/512)*512
}
for(const f of ['qvp.js','qvp_ffi.wasm'])fs.copyFileSync('node_modules/@quran.ws/engine/web/'+f,'dist/'+f)
const engine=await QvpEngine.init(fs.readFileSync('dist/qvp_ffi.wasm'))
const set=engine.loadOrnaments(fs.readFileSync('dist/all.qvo'))
set.add(fs.readFileSync('dist/opening-frames.qvo'))
const groups=[],root='dist/print/'
fs.mkdirSync(root,{recursive:true})
let total=0
for(let p=1;p<=604;p++){
 const page=engine.loadPage(files[p]),data=pages[p-1].flat()
 assert.equal(page.page,p)
 assert.equal(page.nWords,data.length,p+' word count')
 page.dress(set,{style:'hafs-kfgqpc-1441',labels:true})
 page.layout({viewportW:520,viewportH:790})
 const areas=page.hitAreasView()
 assert.equal(areas.length,data.length)
 for(const box of areas){
  const hit=printedWord(page,areas,(box.x0+box.x1)/2,(box.y0+box.y1)/2)
  assert.equal(hit,box.word,p+' word '+box.word)
 }
 for(const [i,w] of page.words.entries()){
  assert.equal(w.surah+':'+w.ayah,data[i][3])
  assert(data[i][0].includes(w.text),p+':'+i+' '+data[i][0]+' '+w.text)
  total++
 }
 const group=p<=2?0:1+Math.floor((p-3)/24)
 ;(groups[group]??=[]).push(files[p])
 page.free()
}
for(const [i,arr] of groups.entries()){
 const header=Buffer.alloc(4*(arr.length+1))
 arr.forEach((b,k)=>header.writeUInt32LE(b.length,4*(k+1)))
 header.writeUInt32LE(arr.length)
 const packed=gzipSync(Buffer.concat([header,...arr]),{level:6})
 fs.writeFileSync(root+i+'.bin',packed)
}
console.log('Verified',total,'printed word positions in',groups.length,'packs')
engine.free()
