// Optional Capacitor bridge. Foreground adhan and vibration are independent
// of the OS notification schedule. OS reminders are visual, not full recordings.
const phone=window.Capacitor?.isNativePlatform?.()?window.Capacitor.Plugins:null
let refreshToken='',refreshQueue=Promise.resolve()
function refreshReminders(){
 if(!phone)return
 const signature=JSON.stringify([s.notify,s.lang,today,s.zone,s.lat,s.lon,s.method,s.school,s.rule,s.offsets,s.alarms])
 if(signature===refreshToken)return
 refreshToken=signature
 refreshQueue=refreshQueue.then(async()=>{
  if(signature!==refreshToken)return
  const api=phone.LocalNotifications
  const existing=(await api.getPending()).notifications.map(({id})=>({id}))
  if(existing.length)await api.cancel({notifications:existing})
  if(!s.notify||!s.alarms.length)return
  if((await api.checkPermissions()).display!=='granted'){s.notify=false;save();return}
  const android=window.Capacitor.getPlatform()==='android'
  if(android)await api.createChannel({id:'prayer_info',name:'Prayer reminders',importance:2,vibration:false})
  const notifications=[]
  for(let n=0;n<10;n++)for(const {date,i,name} of schedule(move(today,n),s)){
   if(s.alarms.includes(i)&&date>new Date())notifications.push({
    id:1000+n*6+i,title:t(name),body:time(date)+' · '+s.city,schedule:{at:date},...(android?{channelId:'prayer_info'}:{})
   })
  }
  if(notifications.length)await api.schedule({notifications})
 }).catch(()=>{refreshToken='';toast('Notifications unavailable')})
}
function vibratePhone(pattern){
 if(typeof navigator.vibrate==='function')return navigator.vibrate(pattern)
 if(!phone||!pattern)return false
 phone.Haptics.vibrate({duration:pattern[0]}).catch(()=>toast('Vibration unavailable'))
 if(pattern.length===3)secondPulse=setTimeout(()=>phone.Haptics.vibrate({duration:pattern[2]}).catch(()=>{}),pattern[0]+pattern[1])
 return true
}
let secondPulse
document.addEventListener('visibilitychange',()=>{
 if(phone&&!document.hidden){refreshToken='';tick();refreshReminders()}
})
