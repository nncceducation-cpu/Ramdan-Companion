const tones={
 madinah:['Madinah','athan.mp3','3:07'],azeez:['Aaqib Azeez','athan-azeez.mp3','1:27'],
 alternate:['Adhan · Andrewler','athan-andrewler.mp3','3:03'],
 beep:['Single beep','beep.mp3',''],double:['Double beep','double.mp3',''],silent:['No sound','','']
}
const pulses={off:[],short:[220],double:[220,130,220],long:[650]}
const canBuzz=!!phone||typeof navigator.vibrate==='function'
const prayerIds=[0,2,3,4,5]
const profile=i=>s.alertsByPrayer[i]||s.defaultAlert
let playing=null,playId=0,pulseTimer
function alertRow(i){
 const custom=!!s.alertsByPrayer[i],enabled=s.alarms.includes(i)
 return `<div class="alertRow">
 <button class="prayerChoice" data-a="editAlert:${i}"><b>${t(names[i])}</b><span>${custom?alertSummary(profile(i)):t('Default')}</span></button>
 <button type="button" class="bellToggle" data-a="alarm:${i}" role="switch" aria-label="${t(names[i])}" aria-checked="${enabled}"><span class="switch ${enabled?'on':''}"></span></button></div>`
}
function alertSummary(p){
 return t(tones[p.tone][0])+(p.pulse!=='off'?' · '+t('Vibration'):'')
}
function alerts(){
 pop('Adhan & alerts',`<div class="alertPanel">
 <button class="baseChoice" data-a="editAlert:all">${ico('volume-2',24)}<span><small>${t('Default alert')}</small><b>${alertSummary(s.defaultAlert)}</b></span>${ico('pencil',18)}</button>
 <p>Tap a prayer to change its sound or vibration.</p>
 ${prayerIds.map(alertRow).join('')}
 <button class="soft" data-a="editAlert:all">${ico('play',17)}Edit & preview</button>
 <p>Keep the app open for sound and vibration. Locked phones may pause alerts.</p>
 ${btn('notify',ico('bell')+(phone?(s.notify?'Disable phone reminders':'Enable phone reminders'):(s.notify?'Disable browser notifications':'Enable browser notifications')),'pill')}
 ${phone?'<p>Visual reminders cover the next 10 days. Reopen the app to refresh them. Sound and vibration need an active app.</p>':''}
 <details><summary>Calendar reminders</summary><p>Import the next 30 days for reminders while the app is closed. Your calendar controls the sound.</p>
 ${btn('ics',ico('calendar-plus')+'Export selected prayers','primary')}</details></div>`)
}
function editAlert(id){
 if(playing?.preview)stop()
 const i=Number(id),all=id==='all',p=all?s.defaultAlert:profile(i)
 const choices=Object.fromEntries(Object.entries(tones).map(([id,[label,,duration]])=>[id,t(label)+(duration?' · '+duration:'')]))
 const pulseChoices={off:'Off',short:'Short',double:'Two pulses',long:'Long'}
 pop(all?'Default alert':names[i],`<form id="tonePrefs">
 <label>Sound<select id="tone">${opt(choices,p.tone)}</select></label>
 <label>Vibration<select id="pulse" ${canBuzz?'':'disabled'}>${opt(pulseChoices,p.pulse)}</select></label>
 ${canBuzz?'':'<p>This browser does not support vibration.</p>'}
 <label>Volume <output id="level">${s.volume}%</output><input id="vol" type="range" value="${s.volume}" min="1" max="100"></label>
 <p>Volume applies to all prayers.</p>
 ${btn('play',ico('play')+'Preview','soft')}
 <div id="alertStatus" role="status"></div>
 <button class="primary">Save</button>
 ${!all&&s.alertsByPrayer[i]?btn('useDefault:'+i,'Use default','soft'):''}
 ${btn('alerts','Back to alerts','plain')}</form>`)
 const form=$('tonePrefs')
 for(const b of form.querySelectorAll('[data-a]'))b.type='button'
 form.onsubmit=e=>{
  e.preventDefault()
  if(playing?.preview)stop()
  const value=draftAlert()
  if(all)s.defaultAlert=value
  else s.alertsByPrayer[i]=value
  s.volume=+$('vol').value
  save();render();alerts()
 }
 $('vol').oninput=e=>{
  $('level').textContent=e.target.value+'%'
  if(playing?.preview)sound.volume=+e.target.value/100
 }
 $('tone').onchange=$('pulse').onchange=()=>{if(playing?.preview)stop();$('alertStatus').textContent=''}
}
function draftAlert(){return {tone:$('tone').value,pulse:$('pulse').value}}
function playLabel(){
 const b=$('tonePrefs')?.querySelector('[data-a=play]')
 if(b)b.innerHTML=ico(playing?'pause':'play')+t(playing?'Stop':'Preview')
}
function stop(){
 ++playId
 clearTimeout(pulseTimer);clearTimeout(secondPulse)
 if(playing?.buzz&&navigator.vibrate)try{navigator.vibrate(0)}catch{}
 if(playing?.audio){sound.pause();sound.currentTime=0}
 playing=null
 $('playing').hidden=true
 playLabel()
}
function alertMessage(msg,preview){
 if(preview&&$('alertStatus'))$('alertStatus').textContent=t(msg)
 else toast(msg)
}
async function play(p,preview=false,prayer=''){
 stop()
 const token=playId,[label,file]=tones[p.tone]
 let buzz=false
 if(preview)$('alertStatus').textContent=''
 if(canBuzz&&p.pulse!=='off')try{buzz=vibratePhone(pulses[p.pulse])}catch{}
 if(!file&&!buzz)return alertMessage(p.pulse==='off'?'Silent alert':'Vibration unavailable',preview)
 playing={preview,buzz,audio:!!file}
 $('playingName').textContent=(prayer?t(prayer)+' · ':'')+t(file?label:'Vibration')
 $('playing').hidden=false;playLabel()
 if(!file){
  pulseTimer=setTimeout(stop,pulses[p.pulse].reduce((a,b)=>a+b,0)+80)
  return
 }
 try{
  if(sound.getAttribute('src')!==file)sound.src=file
  sound.volume=(preview?+$('vol').value:s.volume)/100
  await sound.play()
 }catch{
  if(token!==playId)return
  playing.audio=false
  if(buzz)pulseTimer=setTimeout(stop,800)
  else stop()
  alertMessage('Audio unavailable. Try Preview and check your device volume.',preview)
 }
}
async function notifyPrayer(x){
 if(phone||!s.notify||window.Notification?.permission!=='granted')return
 const msg=t(x.name)+' · '+time(x.date)
 const options={silent:true,tag:'prayer-'+x.i}
 try{
  const reg=await navigator.serviceWorker?.getRegistration()
  if(reg)await reg.showNotification(msg,options)
  else new Notification(msg,options)
 }catch{toast('Notifications unavailable')}
}
