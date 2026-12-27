import {newPass,nextPass,passTravel} from './passing.js';
import {laneAt,underfoot,rampLength,surfaceAt,formation,origin,coachLength} from './track.js';

export const dwellSeconds=3;
// Arcade pace in metres per second relative to the running surface.
// The route clock adds carrier displacement separately.
import {runningSpeed,routeSpeeds,rampSpeed} from './speeds.js';
export {runningSpeed,routeSpeeds};
export const cadenceScale=1.04;

const acceleration=.8,braking=1;
export const jumpSpeed={normal:8.67,powered:11};
export function passingService(reverseFirst=false){
 const passing=newPass(reverseFirst===true?1:0,0);
 return {passing,sideSpeed:passing.speed,sideDistance:0};
}


export function stepChase(run,dt){
 const step=rampSpeed(run.elapsed)*(run.energy?.pace??1)*dt;
 run.stride+=step;
 return step;
}

// Solve d = (v*v/2 + runner*v)/braking for the maximum safe train speed.
function brakeLimit(distance,runner,deceleration=braking){
 return Math.sqrt(runner*runner+2*deceleration*Math.max(0,distance))-runner;
}
// The middle lane always belongs to the matched cab/ramp pair. A train's
// direction is fixed for the entire consist, including the inclined deck.
export function pairVelocity(progress,plan,serviceSpeed,limit,waiting){
 const s=surfaceAt(1,progress,plan);
 if(!plan||s.index<3)return serviceSpeed;
 const block=Math.floor((s.index-3)/7);
 const {incoming}=formation(block*7+6,plan);
 const crest=(block*7+6)*coachLength-12-origin;
 const fromCrest=progress-crest;
 if(incoming){
  const approach=Math.max(0,-fromCrest-rampLength);
  return -Math.min(incoming,Math.sqrt(36+12*approach));
 }
 if(waiting)return 0;
 const crawl=Math.min(3.2,limit);
 const u=Math.max(0,Math.min(1,fromCrest/20));
 return crawl+(serviceSpeed-crawl)*u*u*(3-2*u);
}

export function advanceRoute(run,service,target,dt){
 const previous=run.distance;
 const lane=laneAt(run.x),surface=underfoot(run);
 const onRail=surface.kind==='track';
 const progress=run.trackDistance??run.stride;
 const side=run.traffic?.side;
 const step=stepChase(run,dt);
 const foot=step;
 const pace=rampSpeed(run.elapsed)*(run.energy?.pace??1);
 const waiting=run.dwell>0;
 const oldSpeed=run.speed;
 const limit=brakeLimit(target-previous,pace);
 run.speed=waiting?0:Math.min(routeSpeeds[service],oldSpeed+acceleration*dt,limit);
 run.dwell=Math.max(0,run.dwell-dt);
 const aboard=lane===side&&!onRail;
 // Advance both traffic streams first. Lane selection only determines which
 // displacement to add to the runner, never whether a train should brake.
 const forward=(oldSpeed+run.speed)*.5;
 const sideTravel=run.passing?passTravel(run.passing,dt,limit,waiting):forward*dt;
 run.sideSpeed=run.passing?.speed??run.speed;
 const alongside=lane===side&&onRail;
 run.pairSpeed=pairVelocity(progress,run.traffic,forward,limit,waiting);
 const pairTravel=run.pairSpeed*dt;
 // Keep the horizontal momentum of the cab during the drop off its nose.
 // Otherwise the same cab overtakes the runner in the very next frame.
 run.reverse=!onRail&&(aboard?run.sideSpeed:run.pairSpeed)<0;
 if(aboard)run.runOff=Math.max(0,run.sideSpeed);
 else if(!alongside||surface.ahead)run.runOff=0;
 const carried=aboard?sideTravel:alongside?(run.runOff||0)*dt:onRail?0:pairTravel;
 const movement=foot+carried;
 const trackStep=movement-pairTravel,sideStep=movement-sideTravel;
 run.trackDistance=progress+trackStep;
 run.sideDistance=(run.sideDistance??progress)+sideStep;
 if(run.passing)nextPass(run,lane===side);
 run.distance=previous+movement;
 if(!run.reverse&&run.distance>=target-1e-6){
  run.distance=Math.max(target,run.distance);
  run.speed=run.pairSpeed=0;
  if(aboard&&run.passing)run.passing.speed=run.sideSpeed=0;
  run.dwell=dwellSeconds;
  run.haltAt=target;
  run.signalLane=onRail?(side??1):lane;
 }
 run.routeSpeed=dt>0?(run.distance-previous)/dt:0;
 return {step,trackStep,sideStep,movement:run.distance-previous};
}

