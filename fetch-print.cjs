// Versioned upstream data for the Madinah reader. Downloads are build inputs only.
const fs=require('fs'),{execFileSync}=require('child_process'),crypto=require('crypto')
const base='https://cdn.quran.ws/qvp/v1.1.0/',style='hafs-kfgqpc-1441'
function get(url,dest,hash){
 const data=dest&&fs.existsSync(dest)?fs.readFileSync(dest):execFileSync('curl',['--fail','-sSL','--retry','2',url],{maxBuffer:55000000})
 if(hash&&crypto.createHash('sha256').update(data).digest('hex')!==hash)throw Error('Unexpected content: '+url)
 if(dest&&!fs.existsSync(dest))fs.writeFileSync(dest,data)
 return data
}
const folder='node_modules/.madinah/'
fs.mkdirSync(folder,{recursive:true})
const pages=JSON.parse(get(base+style+'/manifest.json',folder+'manifest.json'))
const ornaments=JSON.parse(get(base+'ornaments/manifest.json',folder+'ornaments.json'))
for(const file of ornaments.files.filter(x=>x.mushaf===style&&['all','opening-frames'].includes(x.kind))){
 get(base+'ornaments/'+file.file,'dist/'+file.kind+'.qvo',file.sha256)
}
get(base+style+'/NOTICE.txt','dist/print-notice.txt',pages.release.files['NOTICE.txt'])
get(base+style+'/'+pages.bundle.name,folder+'pages.br',pages.bundle.sha256)
get('https://quranics.net/downloads/quranics-words-v5-20261125.zip',folder+'words.zip','028821208381491d0c41ca8fcfe250d11c266be74651764885a8340f6bc675ae')
