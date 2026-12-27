import {platformBetween} from './platforms.js';
import {rampSpeed} from './speeds.js';
import {bodyWidth,laneX,laneAt,pitch} from './spacing.js';
import {heading,roadAt,trainX} from './junctions.js';
import {railY,coachLength} from './track.js';

export const localDoors=cab=>cab?[-7.40,-2.875,1.65,6.175]:[-6.79,-2.26,2.26,6.79];
export const coachScale=cab=>coachLength/(cab?21.65:20.5);
export const doorEdge=bodyWidth/2-.09;
export const chaseTime=.52,gripTime=.22,climbTime=1.05,turnTime=.46,dropTime=.56;
export const treads=[{y:.58,x:2.02},{y:.94,x:1.91},{y:1.305,x:doorEdge}];
export const railOffset=.57,railEdge=1.87,stance=.27;
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};

// Project the chosen vestibule from the coach's own centre and yaw on points.
function doorway(b){
 const center=b.train.position+b.center,yaw=heading(b.train,center);
 const c=Math.cos(yaw),s=Math.sin(yaw),edge=b.side*doorEdge;
 return {x:trainX(b.train,center)+edge*c-b.offset*s,
  p:center+b.offset*c+edge*s,yaw};
}
export function doorTarget(run,dir){
 const d=run.dispatch,lane=laneAt(run.x);
 if(d.boarding||run.air||run.jump||run.floor>railY+.05||run.lane!==lane||
    Math.abs(run.x-laneX(lane))>.55||d.surface(run,lane).kind!=='track')return;

 const {train,index}=d.surface(run,lane+dir);
 if(!train||train.stock||index==null)return;
 const p=d.base+run.distance;
 if(platformBetween(lane,lane+dir,p,p+train.speed*train.dir*(chaseTime+gripTime),d.base))return;
 const pace=rampSpeed(run.elapsed)*run.energy.pace;
 // Intercept the door that will pass the runner at the end of the approach.
 const expected=(pace-train.dir*train.speed)*chaseTime;
 let best,gap=Infinity;
 for(let car=Math.max(0,index-2);car<=Math.min(train.cars-1,index+2);car++){
  const cab=car===0||car===train.cars-1;
  const center=(car+.5-train.cars/2)*coachLength;
  for(const [i,local] of localDoors(cab).entries()){
   const offset=(car===0?-1:1)*local*coachScale(cab)-stance;
   const b={train,car,i,center,offset,side:-dir};
   const door=doorway(b),delta=p-door.p;
   const error=Math.abs(delta+.8*expected);
   if(error<gap&&Math.abs(door.x-run.x-dir*(pitch-doorEdge))<.65){
    best={...b,delta,pace,fromX:run.x,phase:'chase',time:0,weight:0,yaw:0};
    gap=error;
   }
  }
 }
 return gap<4.2?best:undefined;
}
export function boardDoor(run,dir){
 const b=doorTarget(run,dir);
 if(!b)return false;
 run.dispatch.boarding=b;
 run.slide=run.landing=0;run.buffer=null;run.coast=null;
 return true;
}

// Reserve enough room for the entire descent and a reaction interval.
export function clearExit(run,available){
 const b=run.dispatch.boarding;
 if(!b||b.phase!=='ride')return false;
 const {train,side}=b,door=doorway(b),lane=roadAt(train,door.p)+side;
 if(platformBetween(lane,lane-side,door.p,door.p+train.speed*train.dir*dropTime,run.dispatch.base)||!available(run,lane)||Math.abs(laneX(lane)-door.x-side*(pitch-doorEdge))>.45||
    run.dispatch.surface(run,lane).kind!=='track')return false;
 for(const t of run.dispatch.trains){
  if(t===train||!t.routed)continue;
  const gap=t.position-door.p;
  for(const time of [0,dropTime,dropTime+.8]){
   const p=door.p+train.speed*train.dir*Math.min(time,dropTime)+6*Math.max(0,time-dropTime);
   if(roadAt(t,p)!==lane&&Math.abs(trainX(t,p)-laneX(lane))>3.6)continue;
   if(Math.sign(gap)*(t.position+t.speed*t.dir*time-p)<t.cars*12+6)return false;
  }
 }
 return true;
}
export function leaveDoor(run,available){
 if(!clearExit(run,available))return false;
 const b=run.dispatch.boarding;
 b.phase='drop';b.time=0;b.exit=roadAt(b.train,doorway(b).p)+b.side;
 return true;
}
export function stepDoor(run,dt){
 const b=run.dispatch.boarding,{train,side}=b;
 b.time+=dt;
 const time=b.time;
 if(b.phase!=='drop'){
  b.phase=time<chaseTime?'chase':time<chaseTime+gripTime?'grip':
   time<chaseTime+gripTime+climbTime?'climb':
   time<chaseTime+gripTime+climbTime+turnTime?'turn':'ride';
 }
 const door=doorway(b),drop=b.phase==='drop';
 // Keep the lens in the gap between coaches as another train passes.
 const adjacent=roadAt(train,door.p)+side;
 const tight=run.dispatch.trains.some(t=>t!==train&&t.routed&&roadAt(t,door.p)===adjacent&&
  Math.abs(t.position-door.p)<t.cars*12+12);
 b.cameraSpace=tight?.43:2.48;
 const u=Math.min(1,time/dropTime),approach=Math.min(1,time/chaseTime);
 const grip=smooth((time-chaseTime+.12)/(gripTime+.09));
 const climb=Math.min(1,Math.max(0,(time-chaseTime-gripTime)/climbTime));
 const turn=smooth((time-chaseTime-gripTime-climbTime)/turnTime);
 b.grip=grip;b.climb=climb;b.turn=turn;b.door=door;
 b.weight=drop?1-smooth(u):smooth(time/(chaseTime+gripTime+.45));
 b.yaw=door.yaw*b.weight-side*Math.PI/2*(drop?b.weight:
  -smooth((approach-.46)/.54)+2*turn);
 const start=drop?laneX(b.exit):b.fromX;
 const steps=[smooth((climb-.12)/.24),smooth((climb-.42)/.24),smooth((climb-.72)/.24)];
 const stand=door.x+side*(.62-.22*steps[0]-.17*steps[1]-.23*steps[2]);
 run.x=drop?door.x+(start-door.x)*smooth(u):start+(stand-start)*smooth(approach);
 run.floor=drop?railY+(1.305-railY)*(1-smooth((u-.12)/.83))+.17*Math.sin(Math.PI*u):
  railY+steps.reduce((y,v,i)=>y+v*(treads[i].y-(treads[i-1]?.y??railY)),0);
 b.crouch=.07*grip*(1-steps[2]);
 // Blend running velocity into the exact moving door position at hand contact.
 const rel=b.pace-train.dir*train.speed;
 const p=door.p+(drop?0:b.delta*(1-smooth(approach))+rel*chaseTime*approach*(1-approach)**2);
 if(!drop&&time<=chaseTime)run.stride+=b.pace*dt;
  run.lane=roadAt(train,p);run.followX=null;
 if(drop&&u>=1){
  run.lane=b.exit;run.laneT=1;run.laneGoal=run.laneFrom=run.x;
  run.landing=.22;run.lateral=0;run.coast=null;run.carrier=null;
  run.dispatch.boarding=null;
 }
 return p-(run.dispatch.base+run.distance);
}
