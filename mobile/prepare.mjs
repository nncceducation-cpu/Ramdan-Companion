// Reproduce native projects from the same static release, without any signing credentials.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import sharp from 'sharp'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
fs.cpSync('../dist','www',{recursive:true})
const modify=(file,update)=>fs.writeFileSync(file,update(fs.readFileSync(file,'utf8')))
// The English source permits republication with source, publisher and version.
// Keep the packaged verse files and notes unchanged. Include attribution in
// the offline Settings and reader views, not just in the product listing.
const translation='Saheeh International, v1.1.2 · Noor International Center · QuranEnc.com'
const source='https://quranenc.com/en/browse/english_saheeh'
modify('www/app.js', js=>{
  if(!js.includes('Saheeh International')) throw Error('Translation credit missing')
  return js.replaceAll('Saheeh International',translation)
})
modify('www/credits.txt', text=>text+'\n\nEnglish translation: '+translation+'\n'+source+'\nThe text and notes are distributed unchanged via Quranpedia. See QuranEnc.com for corrections.\n')
const corpusNotice = [
  'Quranic Arabic Corpus (Version 0.4)',
  'Copyright (C) 2011 Kais Dukes',
  'License: GNU General Public License',
  'This app uses morphological annotations via Quranics, with the underlying verified text from the Tanzil project. The original annotation file must be distributed verbatim. Applications must credit the Corpus, link to its site and retain the copyright notice.',
  'https://corpus.quran.com/',
  'https://corpus.quran.com/download/'
].join('\n')
const pluginNotices=['core','ios','android','local-notifications','haptics','geolocation'].map(pkg=>'@capacitor/'+pkg+'\n'+fs.readFileSync('node_modules/@capacitor/'+pkg+'/LICENSE','utf8'))
fs.appendFileSync('www/credits.txt','\n'+[corpusNotice,...pluginNotices].join('\n\n')+'\n')
const cap=(...args)=>execFileSync('node_modules/.bin/cap',args,{stdio:'inherit'})
const icon=()=>sharp('../dist/mark.svg',{density:1800}).flatten({background:'#09554d'})
const version=process.env.BUILD_NUMBER||'1'
if(!/^\d+$/.test(version))throw Error('Invalid build number')
for(const platform of process.argv.slice(2)){
 if(!['ios','android'].includes(platform))throw Error('Unknown platform')
 if(!fs.existsSync(platform))cap('add',platform,...(platform==='ios'?['--packagemanager','SPM']:[]))
 else cap('sync',platform)
 if(platform==='ios'){
  const base='ios/App/App/'
  await icon().resize(1024).png().toFile(base+'Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')
  const entries={NSLocationWhenInUseUsageDescription:'Use your location for prayer times and Qibla direction. You can choose a city instead.',NSLocationAlwaysAndWhenInUseUsageDescription:'Only your current location is requested for local prayer times and Qibla direction.',NSMotionUsageDescription:'Use the compass to help you face the Qibla.'}
  modify(base+'Info.plist',x=>x.replace(/<\/dict>\s*<\/plist>/,Object.entries(entries).filter(([k])=>!x.includes('<key>'+k+'</key>')).map(([k,v])=>'<key>'+k+'</key><string>'+v+'</string>').join('\n')+'\n</dict>\n</plist>'))
  modify('ios/App/App.xcodeproj/project.pbxproj',x=>x.replace(/CURRENT_PROJECT_VERSION = \d+;/g,'CURRENT_PROJECT_VERSION = '+version+';'))
 }else{
  const base='android/app/src/main/'
  modify(base+'AndroidManifest.xml',x=>x.replace('</manifest>',['ACCESS_COARSE_LOCATION','ACCESS_FINE_LOCATION','VIBRATE'].filter(k=>!x.includes('android.permission.'+k)).map(k=>'<uses-permission android:name="android.permission.'+k+'" />').join('\n')+'\n</manifest>'))
  modify(base+'res/values/ic_launcher_background.xml',x=>x.replace('#FFFFFF','#09554D'))
  for(const [dpi,size] of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192})){
   const path=base+'res/mipmap-'+dpi+'/ic_launcher'
   await icon().resize(size).png().toFile(path+'.png')
   fs.copyFileSync(path+'.png',path+'_round.png')
   const side=size*108/48,margin=(side-size)/2
   await icon().resize(size).extend({top:margin,right:margin,bottom:margin,left:margin,background:'#09554d'}).png().toFile(path+'_foreground.png')
  }
  modify('android/app/build.gradle',x=>x.replace(/versionCode \d+/,'versionCode '+version))
 }
}
