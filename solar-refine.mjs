// Keep Adhan's method parameters, adjustments, calendars and high latitude policies.
// Refine its event solver with the same interpolated solar coordinates.
import astro from './node_modules/adhan/lib/esm/Astronomical.js'
import SolarTime from './node_modules/adhan/lib/esm/SolarTime.js'
const rad=Math.PI/180
const original=astro.correctedHourAngle
astro.correctedHourAngle=function(m,angle,c,after,theta,a,a1,a3,d,d1,d3){
 const estimate=original(...arguments)
 if(Math.abs(c.latitude)<47&&Math.abs(estimate-24*m)>.6)return estimate
 function altitude(t){
  const H=theta+360.985647*t+c.longitude-astro.interpolateAngles(a,a1,a3,t)
  return astro.altitudeOfCelestialBody(c.latitude,astro.interpolate(d,d1,d3,t),H)-angle
 }
 const center=astro.correctedTransit(m,c.longitude,theta,a,a1,a3)/24
 let hi=center,lo=center+(after?.5:-.5)
 // Do not report an event if no crossing brackets this transit.
 if(!(altitude(hi)>=0&&altitude(lo)<0))return NaN
 for(let j=0;j<18;j++){
  const t=(hi+lo)/2
  if(altitude(t)>0)hi=t
  else lo=t
 }
 return 12*(hi+lo)
}
SolarTime.prototype.afternoon=function(shadow){
 const dec=astro.interpolate(this.solar.declination,this.prevSolar.declination,this.nextSolar.declination,this.transit/24)
 const distance=Math.abs(this.observer.latitude-dec)
 if(distance>=90)return NaN
 const alt=Math.atan(1/(shadow+Math.tan(distance*rad)))/rad
 return this.hourAngle(alt,true)
}
