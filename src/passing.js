import {passingSpeeds} from './speeds.js';
import {coachLength as length,origin,railY,roofY,rampLength} from './track.js';

// Indices increase towards Churchgate. Keep them stable for the entire pass,
// including when the runner changes lanes or the camera overtakes a train.
export function newPass(index,progress,fromTrack=false){
 const kind=fromTrack?'slow':['fast','reverse','slow','fast','slow'][index%5];
 const cars=kind==='fast'?4:kind==='reverse'?5:3;
 const base=(progress+origin)/length;
 const first=kind==='fast'?Math.floor(base)-cars+1:Math.ceil(base+(kind==='reverse'?7:4));
 return {index,kind,first,last:first+cars-1,age:0,
  boarding:fromTrack,speed:fromTrack?3.2:passingSpeeds[kind]};
}
export function sideSurface(train,progress){
 const center=train.first*length-progress-origin;
 const distance=center-length/2;
 const index=Math.floor((progress+origin+length/2)/length);
 if(index>=train.first&&index<=train.last)return {kind:'roof',index,y:roofY};
 if(distance>0&&train.kind!=='reverse'){
  if(distance<=rampLength)return {kind:'slope',y:roofY-(roofY-railY)*distance/rampLength,index};
  return {kind:'track',y:railY,index,distance,ahead:'ramp'};
 }
 return {kind:'track',y:railY,index,distance:Infinity};
}
export function nextPass(run,onSide){
 const t=run.passing;
 const tail=t.first*length-origin-run.sideDistance;
 const nose=t.last*length-origin-run.sideDistance;
 if(nose< -24||tail>210){
  run.runOff=0;
  run.passing=newPass(t.index+1,run.sideDistance,onSide||run.lane===run.traffic.side);
 }
}
export function passTravel(t,dt,limit,waiting){
 t.age+=dt;
 const old=t.speed;
 if(t.kind==='reverse')return old*dt;
 // A moving boarding service runs at yard speed. A departing local never waits for the runner.
 const cruise=t.boarding?3.2:passingSpeeds[t.kind];
 t.speed=waiting?0:Math.min(cruise,t.speed+1.2*dt,limit);
 return (old+t.speed)*.5*dt;
}
