import * as T from 'three';
const clamp=x=>Math.max(0,Math.min(1,x));
export const phase=(t,start,end)=>clamp((t-start)/(end-start));
export const smooth=x=>x*x*(3-2*x);
export const lerp=T.MathUtils.lerp;
export const openingDuration=11.55,entranceLead=4.6;
export const jumpTime=1.16;
const takeoff=9.48;
const delay=.56;
// Accelerate the chase portion only. Preserve dialogue, flight time and landing.
export function openingTime(seconds){
 const start=3.65,end=9.48,pace=1.28;
 const running=Math.max(0,Math.min(seconds-start,(end-start)/pace));
 return seconds+running*(pace-1);
}
export function gait(t,tc){
 const time=t-(tc?delay:0);
 const stairs=smooth(phase(time,4.58,4.97))*(1-smooth(phase(time,7.58,7.94)));
 const launch=smooth(phase(time,3.58,3.99))*(1-smooth(phase(time,4.05,4.57)));
 const bank=Math.sin(Math.PI*phase(time,7.49,8.26))-Math.sin(Math.PI*phase(time,9.08,9.55));
 return {stairs,launch,bank};
}

export function pathAt(t,tc=false){
 const lag=tc?delay:0, time=t-lag;
 const x=tc?8.34:7.94;
 if(time<3.65){
  if(tc){
   const a=smooth(phase(t,.65,2.42));
   return [lerp(7.72,x,a),1.12,lerp(12,15.38,a),Math.PI-.22,t>.65&&t<2.42?'brisk walk':'idle'];
  }
  // Walk in from the concourse. Watch the approaching train, then face the TC.
  const u=phase(t,-entranceLead,.08);
  const a=u<.8?u/.9:(.8+(u-.8)*(1-(u-.8)/.4))/.9;
  const look=smooth(phase(t,-.68,.33))*(1-smooth(phase(t,1.47,2.29)));
  const face=smooth(phase(t,1.56,2.32))*(1-smooth(phase(t,3.33,3.65)));
  return [x+1.18*(1-a),1.12,lerp(26.22,17.15,a),
   .13*(1-a)+2.04*look-.22*face,t<.08?'brisk walk':'idle'];
 }
 if(time<4.82){
  const a=phase(time,3.65,4.82);
  const progress=a*a*(2-a);
  return [x,1.12,lerp(tc?15.38:17.15,11.4,progress),tc?Math.PI*(1-smooth(phase(a,0,.29))):0,'sprint'];
 }
 if(time<7.86){
  const a=phase(time,4.82,7.86);
  const bend=smooth(phase(a,.92,1));
  const lift=.043*Math.sin(Math.PI*32*a);
  return [x-.36*bend,1.12+5.68*a+lift,lerp(11.4,3.3,a),smooth(phase(a,.91,1.05))*1.47,'sprint'];
 }
 if(time<takeoff){
  const a=phase(time,7.86,takeoff);
  const yaw=lerp(.92,1.49,smooth(phase(a,0,.12)))*(1-smooth(phase(a,.79,1)));
  const stride=a+.11*a*(1-a);
  return [lerp(x-.36,tc?-.65:.35,stride),6.8-.09*smooth(phase(a,.88,1)),3.3-.86*(.5*a+.5*a*a),yaw,'sprint'];
 }
 const s=time-takeoff,u=clamp(s/jumpTime);
 // Ballistic vertical arc with the landing elevation fixed by the coach roof.
 const y=lerp(6.71,4.13,u)+4.905*jumpTime*jumpTime*u*(1-u);
 const after=Math.max(0,s-jumpTime);
 return [lerp(tc?-.65:.35,0,u),y-.115*Math.sin(Math.PI*clamp(after/.23)),
  lerp(2.44,tc?-2.0825:-2.6428,u)-after*(tc?3.05:2.92),0,u<1?'running jump':'sprint'];
}


