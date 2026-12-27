import {approaches as closingSpeeds} from './speeds.js';
import {sideSurface} from './passing.js';
export const railY=.22,roofY=4.13,coachLength=24,origin=5.3,rampLength=13;
// Each open stretch has a full three-coach approach. The two adjacent
// trains reach the decision point together. Alternate both the pair and exit.
const approaches=[
 {ramp:0,front:1},{ramp:1,front:0},
 {ramp:2,front:1},{ramp:1,front:2}
];
// Freeze the random choices for an entire run. Distant meshes, route
// guidance and collision tests must use the very same approach.
export function trafficPlan(random,count=96){
 // The outside through train has its own position clock for the entire run.
 const side=random()<.5?0:2;
 let lastReverse=-3;
 const plan=Array.from({length:count},(_,index)=>{
  const pair=approaches[(side===0?2:0)+Math.floor(random()*2)];
  const roll=random();
  const incoming=index-lastReverse>=3 && roll>=.8 ? closingSpeeds[roll<.9?1:2] : 0;
  if(incoming)lastReverse=index;
  return {...pair,incoming};
 });
 plan.side=side;
 return plan;
}
export function formation(index,plan=approaches){
 return plan[(Math.floor(index/7)%plan.length+plan.length)%plan.length];
}
export function coachAt(lane,index,plan){

 const {ramp,front}=formation(index,plan);
 const slot=(index%7+7)%7;
 if(slot<3||lane!==ramp&&lane!==front)return 'roof';
 if(slot<6)return 'gap';
 return lane===ramp?'ramp':'front';
}
export function surfaceAt(lane,progress,plan){
 const s=progress+origin;
 const index=Math.floor((s+12)/coachLength);
 const within=s-index*coachLength;
 const kind=coachAt(lane,index,plan);
 if(kind!=='gap')return {kind,y:roofY,index};
 let next=index+1;
 while(coachAt(lane,next,plan)==='gap')next++;
 const ahead=coachAt(lane,next,plan);
 const distance=12-within+(next-index-1)*coachLength;
 const incoming=formation(index,plan).incoming||0;
 if(ahead==='ramp'&&distance<=rampLength)
  return {kind:'slope',y:roofY-(roofY-railY)*distance/rampLength,index,incoming,distance};
 return {kind:'track',y:railY,index,ahead,distance,incoming};
}
import {laneAt} from './spacing.js';
export {laneAt};
export function rampLane(lane,progress,plan){
 const here=surfaceAt(lane,progress,plan);
 if(here.kind==='slope'||here.ahead==='ramp')return lane;
 if(here.ahead!=='front')return null;
 return [lane-1,lane+1].find(other=>{
  if(other<0||other>2)return false;
  const s=surfaceAt(other,progress,plan);
  return s.kind==='slope'||s.ahead==='ramp';
 });
}
export function canEnter(run,lane){
 const next=underfoot(run,lane);
 if(run.passing&&lane===run.traffic.side){
  // Do not strand the player in front of opposing traffic or a passing nose.
  if(run.passing.kind==='reverse'&&(next.kind!=='roof'||run.floor<roofY-.25))return false;
  if(next.kind==='track'&&!next.ahead)return false;
  if(next.kind==='roof'&&run.passing.last===next.index&&
    (run.passing.last*coachLength-origin-run.sideDistance+12)<6)return false;
 }
 // Don't allow a late drop from a roof into a dead end past the ramp entrance.
 if(next.ahead==='front'&&next.distance<34&&run.floor>railY+.5)return false;
 return next.y<=run.floor+run.air+.5;
}
export function underfoot(run,lane=laneAt(run.x),ahead=0){
 if(run.dispatch)return run.dispatch.surface(run,lane,ahead);
 if(run.passing&&lane===run.traffic.side)return sideSurface(run.passing,run.sideDistance+ahead);
 return surfaceAt(lane,(run.trackDistance??run.stride)+ahead,run.traffic);
}
export const riseGravity=28.9,fallGravity=38.5;
export const airTime=v=>v/riseGravity+v/Math.sqrt(riseGravity*fallGravity);
export function moveFeet(run,dt){
 const surface=underfoot(run);
 const rise=surface.y-run.floor;
 // Step onto a continuous incline but never vault the vertical side of a car.
 if(rise>.82 && surface.y>run.floor+run.air+.18)return false;
 if(rise<-.25){
  run.air-=rise;
  run.floor=surface.y;
 }else{
  run.floor=surface.y;
 }
 if(run.air>0||run.vy>0){
  let left=dt;
  if(run.vy>0){const t=Math.min(left,run.vy/riseGravity);run.air+=run.vy*t-.5*riseGravity*t*t;run.vy-=riseGravity*t;left-=t}
  if(left>0){run.air+=run.vy*left-.5*fallGravity*left*left;run.vy-=fallGravity*left}
  if(run.air<=0){run.air=0;run.vy=0;run.landing=.22}
 }
 return true;
}
