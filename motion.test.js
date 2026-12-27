import test from 'node:test';
import assert from 'node:assert/strict';
import {runningSpeed,advanceRoute,stepChase} from './src/motion.js';
const initial=()=>({speed:0,dwell:0,distance:0,floor:roofY,air:0,vy:0,stride:0,x:0});
import {trafficPlan} from './src/track.js';
import {markers,realMarkers,compression,stationAt,nearestStation} from './src/route.js';
import {signalState,stationSignal} from './src/signals.js';

test('all 37 stations use southbound timetable metres',()=>{
 assert.equal(markers.length,37);
 assert.equal(markers[0],0);
 assert.equal(realMarkers[1],12300);
 assert.equal(markers[16]-markers[15],430);
 assert.equal(realMarkers[36],124400);
 assert.equal(markers[36],Math.round(124400*compression));
 assert.equal(realMarkers[36]-realMarkers[35],1300);
 for(let i=1;i<markers.length;i++){
  assert.ok(markers[i]>markers[i-1]);
  assert.equal(stationAt(markers[i]-1),i-1);
  assert.equal(stationAt(markers[i]),i);
  assert.equal(nearestStation(markers[i]-50),i);
 }
});
for(const service of ['slow','fast','ac']){
 test(service+' brakes, halts and departs while foot speed stays constant',()=>{
  const traffic=trafficPlan(()=>.1);
  const r={...initial(),traffic,x:-3.5},dt=1/60;
  let target=2800,stopped=0,peak=0;
  for(let i=0;i<11500;i++){
   const before=r.distance;
   const {movement,step}=advanceRoute(r,service,target,dt);
   assert.equal(r.distance-before,movement);
   peak=Math.max(peak,r.speed);
   assert.equal(step,runningSpeed*dt);
   assert.ok(movement>=0);
   if(r.dwell>0){
    target=12000;
    assert.equal(r.speed,0);
    if(r.dwell<3){assert.ok(Math.abs(movement-step)<1e-10);stopped+=dt}
   }
  }
  assert.ok(stopped>2.96&&stopped<=3.01);
  assert.ok(r.distance>2800&&r.speed>0);
  assert.equal(peak,{slow:50/3.6,fast:25,ac:75/3.6}[service]);
 });
}
test('same sprint speed on the roof, with train speed added once',()=>{
 const results=[];
 for(const [service,speed] of [['slow',50/3.6],['ac',75/3.6],['fast',25]]){
  const r={...initial(),speed,traffic:trafficPlan(()=>.1),x:-3.5};
  for(let i=0;i<300;i++)advanceRoute(r,service,2000,1/60);
  assert.ok(Math.abs(r.stride-runningSpeed*5)<1e-7);
  assert.ok(Math.abs(r.distance-(speed+runningSpeed)*5)<1e-7);
  results.push(r.distance);
 }
 assert.ok(results[0]<results[1]&&results[1]<results[2]);
});
import {railY,roofY,surfaceAt,moveFeet,rampLane,canEnter} from './src/track.js';
import {pathAt,openingDuration} from './src/path.js';
test('slower train requires more running for the same station interval',()=>{
 const distances={};
 for(const service of ['slow','fast','ac']){
  const r={...initial(),traffic:trafficPlan(()=>.1),x:-3.5};
  for(let i=0;i<25000&&!r.dwell;i++)advanceRoute(r,service,2800,1/120);
  assert.ok(r.distance>=2800&&r.distance-2800<runningSpeed/120+.001);
  distances[service]=r.stride;
 }
 assert.ok(distances.slow>distances.ac&&distances.ac>distances.fast);
});
test('both characters land on the same roof at the gameplay positions',()=>{
 for(const tc of [false,true]){
  const [x,y,z]=pathAt(openingDuration,tc);
  assert.equal(y,4.13);assert.ok(Math.abs(z+5.3-(tc?2.15:0))<.03);
  assert.equal(x,0);
 }
});
import {newPursuit,advancePursuit,impact} from './src/pursuit.js';
test('TC drops back, returns on impact and catches a subsequent crash',()=>{
 for(const gap of [1.4,7]){
  const p=newPursuit();
  advancePursuit(p,5);
  assert.equal(p.remaining,0);
  assert.equal(impact(p),'warning');
  assert.equal(p.remaining,5);
  advancePursuit(p,.2);
  assert.equal(impact(p),'recovering');
  advancePursuit(p,gap);
  assert.equal(p.remaining>0,gap<5);
  assert.equal(p.crashes,gap<5?1:0);
  assert.equal(impact(p),gap<5?'caught':'warning');
 }
});
test('new runs always start with a spare chance and visible TC',()=>{
 const p=newPursuit();
 assert.equal(impact(p),'warning');
 assert.equal(newPursuit().crashes,0);
 assert.ok(newPursuit().remaining>0);
});
test('five clean seconds clear the warning even with fractional steps',()=>{
 const p=newPursuit();
 for(let cycle=0;cycle<3;cycle++){
  assert.equal(impact(p),'warning');
  for(let i=0;i<300;i++)advancePursuit(p,1/60);
  assert.deepEqual(p,{remaining:0,crashes:0,recovery:0});
 }
});
import {nextCoachPair,railwayProps} from './src/railway-props.js';
import * as THREE from 'three';
test('track signals stay out of roof spawns and one forward lane stays open',()=>{
 const mat=new THREE.MeshStandardMaterial();
 const props=railwayProps({steel:mat,rail:mat,yellow:mat,dark:mat,cream:mat});
 for(const v of [.1,.43,.81]){
  const {lane,type,clearLane}=nextCoachPair(()=>v);
  assert.notEqual(lane,clearLane);
  assert.notEqual(type,'signal');
  const bounds=new THREE.Box3().setFromObject(props[type]);
  assert.ok(bounds.min.y<=0&&bounds.max.y<(type==='pantograph'?6:2));
 }
});
import {openingTime} from './src/path.js';
test('opening pace increases only during the sprint',()=>{
 assert.equal(openingTime(2),2);
 assert.ok(openingTime(6)>6);
 assert.ok(Math.abs(openingTime(10)-openingTime(9)-1)<1e-6);
});
test('track drop, ramp climb and cab collision use the visible coach boundaries',()=>{
 for(const dt of [1/60,.06]){
  const r={...initial(),x:-3.5,shield:1};
  let foundRail=false,foundSlope=false,backUp=false,hit=false;
  while(r.stride<304){
   r.stride+=runningSpeed*dt;
   if(!moveFeet(r,dt)){hit=true;break}
   if(r.floor===railY&&!r.air)foundRail=true;
   if(r.floor>railY&&r.floor<roofY&&foundRail)foundSlope=true;
   if(foundSlope&&r.floor===roofY)backUp=true;
  }
  assert.ok(foundRail&&foundSlope&&backUp&&hit);
  assert.equal(surfaceAt(0,r.stride).kind,'front');
  assert.equal(surfaceAt(1,r.stride).kind,'ramp');
 }
});
test('every open stretch has a normal cab and a ramp within one lane',()=>{
 const seen=new Set();
 for(let lane=0;lane<3;lane++){
  for(let m=0;m<8000;m+=.5){
   const s=surfaceAt(lane,m);
   if(s.kind!=='track'||s.distance<=13)continue;
   const other=[lane-1,lane+1].find(i=>i>=0&&i<=2&&surfaceAt(i,m).kind==='track'&&surfaceAt(i,m).ahead!==s.ahead);
   assert.notEqual(other,undefined);
   const exit=rampLane(lane,m);
   seen.add(lane+s.ahead);
   assert.equal(surfaceAt(exit,m).ahead,'ramp');
   assert.ok(canEnter({...initial(),stride:m,floor:railY},exit));
  }
 }
 assert.equal(seen.size,6);
});
test('switching to the indicated ramp clears every approach at low and high frame rates',()=>{
 for(const dt of [.04,1/120]){
  for(const start of [60,228,396,564]){
   const lane=[0,1,2].find(i=>surfaceAt(i,start).ahead==='front');
   const r={...initial(),stride:start,floor:railY,x:(lane-1)*3.5};
   const exit=rampLane(lane,start);
   while(r.stride<start+70){
    stepChase(r,dt);
    if(r.stride>start+35)r.x+=((exit-1)*3.5-r.x)*(1-Math.exp(-dt*13));
    assert.ok(moveFeet(r,dt));
   }
   assert.equal(r.floor,roofY);
  }
 }
});
test('ground pace matches running pace on exposed rails and rises on a moving roof',()=>{
 const track={...initial(),stride:65,x:-3.5,floor:railY,speed:12};
 const roof={...initial(),speed:12};
 const a=advanceRoute(track,'slow',220,.04),b=advanceRoute(roof,'slow',220,.04);
 assert.equal(a.movement,a.step);assert.ok(b.movement>b.step);
 assert.equal(track.stride,65+a.step);
});
import {fleet,coachPose} from './src/fleet.js';
import {createTrainTemplate} from './src/models.js';
test('instanced coach and ramp meet at the collision surface on all three lanes',()=>{
 const scene=new THREE.Scene();
 const mid=createTrainTemplate(),cab=createTrainTemplate(true);
 const draw=fleet(scene,mid,cab);
 const plate=scene.children[mid.children.length+cab.children.length];
 const matrix=new THREE.Matrix4();
 for(let s=0;s<350;s+=3){
  draw(s,s);
  assert.ok(plate.count<=plate.instanceMatrix.count);
  for(let i=0;i<plate.count;i++){
   plate.getMatrixAt(i,matrix);
   const p=new THREE.Vector3(0,0,0).applyMatrix4(matrix);
   const lane=Math.round(p.x/3.5)+1;
   const at=surfaceAt(lane,s-p.z);
   assert.equal(at.kind,'slope');
   const pose=coachPose(s,lane,p.z-12-13/2);
   assert.ok(Math.abs(at.y+pose.lift-p.y)<.001);
   const end=new THREE.Vector3(0,0,-Math.hypot(13,roofY-railY)/2).applyMatrix4(matrix);
   assert.ok(Math.abs(end.y-roofY-pose.lift)<.001);
   assert.ok(Math.abs(end.z-p.z+6.5)<.001);
  }
 }
});
test('approach speeds never change the speed of the through train or the runner',()=>{
 for(const a of [.1,.8])for(const b of [.1,.8])for(const c of [.1,.85,.95]){
  const choices=[a,b,c],traffic=trafficPlan(()=>choices.shift(),1);
  const {front,ramp,incoming}=traffic[0];
  assert.equal(incoming,c<.8?0:c<.9?80/3.6:100/3.6);
  assert.equal(Math.abs(front-ramp),1);
  const r={...initial(),traffic,speed:50/3.6,stride:55,floor:railY,x:(front-1)*3.5};
  for(let i=0;i<800&&(r.trackDistance??r.stride)<128;i++){
   const {movement,sideStep,trackStep}=advanceRoute(r,'slow',2000,.04);
   assert.ok(Math.abs((movement-sideStep)/.04-50/3.6)<1e-8);
   if(i===0){
    const allowed=Math.sqrt(36+12*(126.7-55-13));
    assert.ok(Math.abs(trackStep/.04-(runningSpeed+(incoming?Math.min(incoming,allowed):-3.2)))<1e-8);
    assert.equal(movement,runningSpeed*.04);
   }
   if(i>25)r.x+=((ramp-1)*3.5-r.x)*(1-Math.exp(-13*.04));
   assert.ok(moveFeet(r,.04));
  }
  assert.equal(r.floor,roofY);
  const hit={...initial(),traffic,stride:55,floor:railY,x:(front-1)*3.5};
  let crashed=false;
  for(let i=0;i<700&&!crashed;i++){
   advanceRoute(hit,'slow',2000,.04);crashed=!moveFeet(hit,.04);
  }
  assert.ok(crashed);
 }
});
test('intermediate signal changes from green to red only during the matching halt',()=>{
 const scene=new THREE.Scene(),mat=new THREE.MeshStandardMaterial();
 const props=railwayProps({steel:mat,rail:mat,yellow:mat,dark:mat,cream:mat});
 const show=stationSignal(scene,props.signal);
 const run={startIndex:33,distance:markers[34]-markers[33],dwell:0};
 const signal=scene.children[0];
 show(signalState(run));
 assert.equal(signal.getObjectByName('clear').material.color.getHex(),0x2cff82);
 run.dwell=3;run.haltAt=run.distance;
 show({...signalState(run),lane:0});
 assert.ok(signal.position.x<0&&signal.position.z<0);
 assert.equal(signal.getObjectByName('stop').material.color.getHex(),0xff2512);
 run.distance+=9;run.dwell=0;
 assert.equal(signalState(run).red,false);
 run.distance=markers.at(-1)-markers[33];
 show(signalState(run));assert.equal(signal.visible,false);
});
import {obstacles,clearsObstacle} from './src/railway-props.js';
test('every obstacle is anchored to the roof and has a viable counter',()=>{
 const mat=new THREE.MeshStandardMaterial();
 const props=railwayProps({steel:mat,rail:mat,yellow:mat,dark:mat,cream:mat});
 const seen=new Set();
 for(let n=0;n<4;n++){
  const {type}=nextCoachPair(()=>(n+.5)/4);
  seen.add(type);
  const bounds=new THREE.Box3().setFromObject(props[type]);
  assert.ok(bounds.min.y<-.1&&bounds.max.y>.5&&bounds.max.x<1.45);
  assert.equal(clearsObstacle(type,0,0),false);
  assert.equal(clearsObstacle(type,0,.55),type==='gantry');
  assert.equal(clearsObstacle(type,1.2,0),['roofUnit','barrier'].includes(type));
 }
 assert.deepEqual(seen,new Set(Object.keys(obstacles)));
});
import {followWire,contactY,wireOffset,wireRadius} from './src/railway-props.js';
test('pantograph carbon strip meets the underside of the wire through coach roll',()=>{
 const g=new THREE.Group();
 for(const center of [-3.5,0,3.5])for(const roll of [-1,-.5,0,.5,1]){
  g.rotation.z=.004*roll;
  g.position.set(center-roofY*g.rotation.z,roofY+.01*roll,0);
  followWire(g,center);
  const p=g.worldToLocal(new THREE.Vector3(center+wireOffset,contactY-wireRadius,0));
  assert.ok(Math.abs(p.y-4.4785)<.00001);
  assert.ok(Math.abs(p.x)<.94);
 }
});
test('roof distance and route distance agree at different frame rates',()=>{
 for(const fps of [12,24,30,60,90,120,144]){
  const r={...initial(),traffic:trafficPlan(()=>.1),x:-3.5};
  for(let f=0;f<fps*10;f++){
   const steps=Math.ceil(runningSpeed/(.38*fps));
   for(let i=0;i<steps;i++)advanceRoute(r,'slow',12300,1/(steps*fps));
  }
  assert.ok(Math.abs(r.stride-runningSpeed*10)<1e-6);
  assert.ok(Math.abs(r.sideDistance-runningSpeed*10)<1e-6);
  assert.ok(Math.abs(r.distance-runningSpeed*10-40)<1e-6);
 }
});
import {passingService,jumpSpeed} from './src/motion.js';
test('both jumps and bridge launch clear the conductor with room for raised arms',()=>{
 const reach=2.23;
 for(const vy of Object.values(jumpSpeed)){
  const r={...initial(),vy};
  for(let i=0;i<200;i++){
   assert.ok(moveFeet(r,1/120));
   assert.ok(r.floor+r.air+reach<contactY-wireRadius);
  }
 }
 for(let t=0;t<openingDuration;t+=.01){
  const [x,y,z]=pathAt(t,false);
  // The departure bridge has an unwired span between the first two masts.
  if(Math.abs(x)<4.5&&y+reach>=contactY-wireRadius)assert.ok(Math.abs(z)<12);
 }
});
test('nearby slow and fast coaches move independently in the rendered frame',()=>{
 for(const service of ['slow','fast','ac']){
  const traffic=trafficPlan(()=>.1);
  const r={...initial(),traffic,...passingService()};
  const expected=25;
  for(let i=0;i<180;i++)advanceRoute(r,service,12300,1/60);
  assert.ok(Math.abs(r.distance-r.sideDistance-expected*3)<1e-6);
  assert.ok(Math.abs(r.distance-r.trackDistance-3.6)<1e-6);
  assert.ok(Math.abs(r.sideDistance-r.trackDistance)>35);
  r.x=-3.5;
  const before=r.distance;
  for(let i=0;i<60;i++)advanceRoute(r,service,12300,1/60);
  assert.ok(Math.abs(r.distance-before-expected-runningSpeed)<1e-6);
 }
});
test('the runner crosses the ramp and each roof at the same pace while the train accelerates',()=>{
 for(const service of ['slow','ac','fast']){
  const traffic=trafficPlan(()=>.15);
  const r={...initial(),traffic,speed:routeSpeeds[service],trackDistance:114,...passingService()};
  r.x=(traffic[0].ramp-1)*3.5;
  for(let i=0;i<240;i++){
   const before=r.trackDistance;
   const previous=r.pairSpeed??3.2;
   advanceRoute(r,service,12300,1/60);
   assert.ok(Math.abs(r.trackDistance-before-runningSpeed/60)<1e-8);
   assert.ok(Math.abs(r.pairSpeed-previous)<.26);
  }
  assert.equal(r.speed,routeSpeeds[service]);
  assert.ok(Math.abs(r.pairSpeed-r.speed)<1e-8);
 }
});
import {routeSpeeds} from './src/motion.js';
import {newEnergy,updateEnergy,collectPower,hasMagnet} from './src/energy.js';
import {newPass,sideSurface} from './src/passing.js';
test('finite services pass both ways and leave a clear gap behind the last cab',()=>{
 const traffic=trafficPlan(()=>.1);
 const r={...initial(),traffic,x:3.5,...passingService()};
 const kinds=new Set();
 for(let i=0;i<60*135;i++){
  const t=r.passing;
  const s=sideSurface(t,r.sideDistance);
  if(s.kind==='roof')kinds.add(t.kind);
  const {movement,sideStep}=advanceRoute(r,'slow',12300,1/60);
  assert.ok(moveFeet(r,1/60));
  if(t.kind==='reverse')assert.ok(Math.abs(sideStep-movement-25/60)<1e-8);
 }
 assert.deepEqual(kinds,new Set(['fast','slow','reverse']));
 for(let i=0;i<3;i++){
  const t=newPass(i,0);
  assert.equal(sideSurface(t,t.first*24-5.3-26).kind,'track');
  assert.equal(sideSurface(t,t.last*24-5.3+13).kind,'track');
 }
});
test('running off a moving nose does not immediately hit the same train',()=>{
 const traffic=trafficPlan(()=>.1);
 const r={...initial(),traffic,...passingService(),x:-3.5};
 for(let i=0;i<260;i++){
  advanceRoute(r,'slow',12300,1/60);
  assert.ok(moveFeet(r,1/60));
 }
 assert.equal(r.floor,railY);
 assert.equal(r.passing.kind,'slow');
});
test('exhaustion recalls TC without taking a strike, and stamina restores running pace',()=>{
 const energy=newEnergy(),chase=newPursuit();
 for(let i=0;i<2400;i++){advancePursuit(chase,1/60);updateEnergy(energy,chase,1/60)}
 assert.equal(energy.tired,true);assert.equal(chase.remaining,5);
 assert.equal(chase.crashes,0);
 updateEnergy(energy,chase,.6);
 assert.ok(energy.pace<.8);
 collectPower(energy,'stamina');
 assert.equal(energy.stamina,100);assert.equal(energy.pace,1);
 assert.equal(energy.tired,false);
 energy.stamina=0;
 updateEnergy(energy,chase,.01);
 for(let i=0;i<300;i++)updateEnergy(energy,chase,1/60);
 assert.equal(energy.tired,false);
});
test('magnet pickups work for all runners and expire separately from character powers',()=>{
 const energy=newEnergy(),chase=newPursuit();
 collectPower(energy,'magnet');
 for(const role of ['magnet','shield','jump'])assert.ok(hasMagnet({energy,power:0},role));
 updateEnergy(energy,chase,9.1);
 assert.ok(!hasMagnet({energy,power:1},'jump'));
 assert.ok(hasMagnet({energy,power:1},'magnet'));
});
import {passingSpeeds,approaches} from './src/speeds.js';
test('all cruising locals and moving approaches outrun a full-stamina runner',()=>{
 for(const v of [...Object.values(routeSpeeds),...Object.values(passingSpeeds),...approaches.slice(1)]){
  assert.ok(Math.abs(v)>runningSpeed);
 }
 assert.ok(routeSpeeds.slow<routeSpeeds.ac&&routeSpeeds.ac<routeSpeeds.fast);
});
import {gaitFor} from './src/gait.js';
test('reverse roofs carry a runner north while the stride advances towards Churchgate',()=>{
 const traffic=trafficPlan(()=>.1);
 const r={...initial(),traffic,...passingService(true),distance:460,x:0};
 r.sideDistance=(r.passing.first+1)*24-5.3;
 assert.ok(canEnter(r,0));r.x=-3.5;
 const start=r.sideDistance;
 for(let i=0;i<180;i++){
  advanceRoute(r,'fast',1300,1/60);
  assert.ok(moveFeet(r,1/60));assert.equal(r.reverse,true);
 }
 assert.ok(Math.abs(r.distance-(460-(90/3.6-runningSpeed)*3))<1e-6);
 assert.ok(Math.abs(r.sideDistance-start-runningSpeed*3)<1e-6);
 assert.ok(Math.abs(r.stride-runningSpeed*3)<1e-6);
});
test('fatigue transitions through three gaits, with a 75% exhausted pace',()=>{
 const energy=newEnergy(),chase=newPursuit();
 assert.equal(gaitFor(energy),'sprint');
 energy.stamina=23;assert.equal(gaitFor(energy),'winded');
 energy.stamina=0;updateEnergy(energy,chase,.01);updateEnergy(energy,chase,2);
 assert.equal(gaitFor(energy),'exhausted');
 assert.ok(Math.abs(runningSpeed*energy.pace-runningSpeed*.75)<1e-5);
 collectPower(energy,'stamina');assert.equal(gaitFor(energy),'sprint');
});
import {itinerary,places,routes,selectRoute,journey,sample,curve} from './src/network.js';
import {progressOf} from './src/careers.js';
import {rampSpeed as chaseSpeed,maxRunningSpeed} from './src/speeds.js';

test('each planned connection has increasing distances and finite signed turns',()=>{
 const codes=new Set();
 try{
  for(let i=0;i<routes.length;i++){
   const route=routes[i];
   const roll=i===0?0:.4+.6*(i-.5)/(routes.length-1);
   selectRoute(0,roll);
   assert.deepEqual(journey,itinerary(route));
   assert.equal(markers.length,journey.length);
   for(const [j,s] of journey.entries()){
    codes.add(s.code);
    if(s.code==='DDR'&&s.transfer!=null)codes.add('DR');
    if(j)assert.ok(markers[j]>markers[j-1]);
    assert.ok(sample(markers[j]).every(Number.isFinite));
    assert.ok(Math.abs(curve(markers[j]))<=1);
   }
  }
  assert.deepEqual([...codes].sort(),Object.keys(places).sort());
  for(const start of [0,8,15,18])for(let n=0;n<100;n++){
   selectRoute(start,n/100);
   assert.equal(journey[start].line,0);
   assert.ok(journey.length>start+1);
  }
 }finally{selectRoute(0,0)}
});
test('foot pace rises continuously to its cap, independent of the service',()=>{
 for(let t=1;t<=180;t++)assert.ok(chaseSpeed(t)>chaseSpeed(t-1));
 assert.equal(chaseSpeed(300),maxRunningSpeed);
 assert.equal(progressOf('vendor',{stride:502.9,distance:1400}),502);
});
test('entering the track cannot trigger a brake in either stream',()=>{
 for(const roll of [.15,.85,.95]){
  const traffic=trafficPlan(()=>roll);
  const states=[0,1,2].map(lane=>({...initial(),traffic,x:(lane-1)*3.5,lane,trackDistance:60,speed:14,...passingService(),sideDistance:-140}));
  for(let i=0;i<15;i++){
   for(const state of states)advanceRoute(state,'fast',3000,1/60);
   for(const state of states){
    assert.equal(state.sideSpeed,25);
    assert.equal(state.pairSpeed,states[0].pairSpeed);
    assert.notEqual(state.pairSpeed,0);
   }
  }
 }
});
test('reverse services are separated by forward traffic',()=>{
 const plan=trafficPlan(()=>.99);
 let previous=-3;
 for(const [i,t] of plan.entries())if(t.incoming){assert.ok(i-previous>=3);previous=i}
 assert.equal(Array.from({length:100},(_,i)=>newPass(i,0)).filter(t=>t.kind==='reverse').length,20);
});
import {local,stepTrain,hasPlatform,dispatch,stepDispatch,trackSurface,enterTrack,laneX,boundsAt,scheduledStop} from './src/dispatch.js';
import {laneAt as currentLane} from './src/track.js';
test('every visible rail has its own train and correctly spaced lane target',()=>{
 const d=dispatch(18,'slow',()=>.43);
 const r={dispatch:d,floor:roofY,air:0,distance:0};
 const {lo,hi}=boundsAt(d.base);
 assert.ok(hi-lo+1>3);
 for(let lane=lo;lane<=hi;lane++){
  assert.equal(currentLane(laneX(lane)),lane);
  assert.ok(Math.abs(laneX(lane)-laneX(lane-1)-4.5)<1e-6);
  assert.ok(d.trains.some(t=>t.lane===lane));
  assert.ok(enterTrack({...r,x:laneX(lane)},lane));
 }
 assert.equal(enterTrack(r,lo-1),false);
 assert.equal(enterTrack(r,hi+1),false);
});
test('slow and AC locals dwell at every stop in both directions and depart from rest',()=>{
 for(const service of ['slow','ac'])for(const dir of [1,-1]){
  const station=16;
  const t=local(1,service,dir,markers[station]-dir*195,14);
  const speed=t.speed;
  let decelerated=false;
  for(let i=0;i<4000&&!t.wait;i++){
   stepTrain(t,1/60);
   assert.ok((markers[station]-t.position)*dir>=0);
   if(t.speed>0&&t.speed<speed)decelerated=true;
  }
  assert.equal(t.position,markers[station]);
  assert.ok(decelerated);
  assert.equal(t.wait,5);
  assert.equal(t.speed,0);
  for(let i=0;i<300;i++)assert.equal(stepTrain(t,1/60),0);
  stepTrain(t,1/60);
  assert.ok(stepTrain(t,1/60)*dir>0);
  assert.equal(t.target,station+dir);
 }
});
test('fast local passes Kandivali and Malad then brakes at Andheri',()=>{
 const t=local(1,'fast',1,markers[15],0);
 assert.equal(t.target,21);
 for(let i=0;i<12000&&!t.wait;i++)stepTrain(t,.01);
 assert.equal(t.position,markers[21]);
 assert.equal(t.wait,5);
 assert.equal(t.speed,0);
});
test('station clocks and train displacement are independent of boarding, while feet keep moving',()=>{
 const init=x=>({...initial(),dispatch:dispatch(18,'ac',()=>.3),lane:currentLane(x),x,energy:newEnergy(),elapsed:0});
 const a=init(0),b=init(-3.9);
 for(let i=0;i<450;i++){
  if(i===90)b.x=3.9;
  stepDispatch(a,.01);stepDispatch(b,.01);
  for(let j=0;j<9;j++){
   const t=a.dispatch.trains[j],u=b.dispatch.trains[j];
   assert.equal(t.position,u.position);assert.equal(t.wait,u.wait);
  }
  const carrier=a.dispatch.trains.find(t=>t.lane===1);
  assert.ok(Math.abs(a.distance-a.stride-(carrier.position-a.dispatch.base))<1e-7);
 }
 assert.ok(a.distance>a.stride);
 assert.ok(a.speed>0);
});
test('an approaching ramp keeps its velocity as the runner boards',()=>{
 const d=dispatch(18,'slow',()=>.4);
 const t=d.trains.find(t=>t.lane===0);
 t.ramp=true;t.position=d.base+64;t.speed=4;
 const run={...initial(),dispatch:d,energy:newEnergy(),lane:0,x:-3.9,elapsed:0,floor:railY};
 let onRamp=false;
 for(let i=0;i<180;i++){
  stepDispatch(run,.01);
  assert.ok(moveFeet(run,.01));
  if(trackSurface(run,0).kind==='slope'){onRamp=true;assert.ok(t.speed>4)}
 }
 assert.ok(onRamp);assert.equal(run.floor,roofY);
});
import {operatingBounds,visibleCars,reserveTrack,halfLength as halfTrain} from './src/dispatch.js';
test('an outer train retains all its coaches and rails as the corridor narrows at Kandivali',()=>{
 const d=dispatch(15,'slow',()=>.25);
 const stop=markers[16],lane=-3;
 assert.ok(boundsAt(stop).lo>lane);
 const t=local(lane,'slow',1,stop-85,12);
 let frames=0;
 for(let i=0;i<2400;i++){
  stepTrain(t,.01);
  reserveTrack(d,t);
  const cars=visibleCars(t,t.position-60);
  assert.equal(cars.length,t.cars);
  for(const {car} of cars){
   const at=t.position-halfTrain(t)+12+24*car;
   assert.ok(operatingBounds(d,at).lo<=lane);
  }
  if(t.terminated)frames++;
 }
 assert.ok(frames>500);
 assert.equal(t.position,stop);
 assert.equal(t.speed,0);
});
test('a through train keeps its entire formation while passing a skipped platform',()=>{
 const d=dispatch(15,'fast',()=>.11);
 const stop=markers[16],t=local(-3,'fast',1,stop-120,25);
 for(let i=0;i<600;i++){
  stepTrain(t,.02);reserveTrack(d,t);
  assert.equal(t.speed,25);assert.equal(t.wait,0);
  assert.equal(visibleCars(t,t.position-72).length,t.cars);
 }
 assert.ok(t.position>stop+120);
});
import {railPiece,followRail,trainStops,connectServices} from './src/dispatch.js';
import {activeService,services,followService} from './src/network.js';
import {setPoints,turnouts,trainX,board,roadAt} from './src/junctions.js';
import {bodyWidth,pitch} from './src/spacing.js';
import {clearance} from './src/concourse.js';
test('on foot, left and right merges follow the rendered piece with no delay at its end',()=>{
 for(const base of [0,markers[15],markers[18]])for(const lane of [-2,0,2,4]){
  const center=base+96,from={lo:-2,hi:4},to={lo:0,hi:2};
  if(lane===0||lane===2){to.lo=1;to.hi=1}
  const d={base,reserved:new Map([-1,0,1].map(i=>[Math.round((center+24*i)/24),i===1?to:from]))};
  const r={dispatch:d,lane};
  const stop=Math.min(to.hi,Math.max(to.lo,lane));
  const start=center-12;
  for(let step=0;step<96;step++){
   const p=start+step*.25;
   const piece=railPiece(d,p,lane);
   followRail(r,p,p+.25);
   const expected=laneX(lane)+(laneX(stop)-laneX(lane))*(step+1)/96;
   assert.ok(Math.abs(r.followX-expected)<1e-8);
   assert.equal(piece.end,center+12);
   assert.equal(r.lane,step===95?stop:lane);
  }
 }
});
test('a locked switch carries the whole train from the leading cab to the final car',()=>{
 const t=local(1,'slow',1,0,12);
 const s=turnouts(t.plan).find(p=>p.from===1&&p.to===2);
 t.position=s.start-halfTrain(t)-10;
 setPoints({trains:[t]},t);
 assert.equal(t.switch,s);
 assert.equal(trainX(t,s.start),0);
 assert.equal(trainX(t,s.end),laneX(2));
 assert.equal(roadAt(t,s.end),2);
 t.position=s.end+halfTrain(t)+15;
 setPoints({trains:[t]},t);
 assert.equal(t.lane,2);assert.equal(t.switch,null);
});
test('boarding a connecting service follows its destination without changing the previous train',()=>{
 try{
  const d=dispatch(15,'slow',()=>.31);
  connectServices(d,markers[18]-180);
  const other=d.trains.find(t=>t.connection);
  const original=d.trains.find(t=>t.lane===1);
  assert.ok(other);
  const r={dispatch:d,lane:other.lane,x:laneX(other.lane),distance:other.position-d.base,energy:newEnergy(),stride:0,elapsed:0};
  stepDispatch(r,.008);
  assert.equal(r.carrier,other);assert.equal(activeService,other.plan);
  assert.equal(original.plan.destination,'CCG');
  assert.notEqual(other.plan.destination,'CCG');
 }finally{followService(services[0])}
});
test('Vande Bharat runs only up to Mumbai Central, with Borivali as an intermediate stop',()=>{
 const t=dispatch(8,'slow',()=>.1).trains.find(t=>t.stock==='vande');
 assert.equal(t.plan.steps[t.target].code,'BVI');
 assert.equal(t.plan.steps[t.boundary].code,'MMCT');
 assert.equal(trainStops(t,16),false);
 for(let j=0;j<30000&&!t.terminated;j++)stepTrain(t,.02);
 assert.ok(t.terminated);assert.equal(t.position,markers[32]);
});
test('the stair canopy stays outside the train envelope across the station throat',()=>{
 const d=dispatch(0,'slow',()=>.2);
 for(const position of markers){
  const {left,right}=clearance(d,position);
  const {lo,hi}=operatingBounds(d,position);
  assert.ok(left+1.325<laneX(lo)-bodyWidth/2);
  assert.ok(right-1.325>laneX(hi)+bodyWidth/2);
 }
});
import {departure,land} from './src/departure.js';
test('opening and chase share coach identities and every departure supports both landings',()=>{
 try{
  for(const startIndex of [0,8,15,18])for(const kind of ['slow','fast','ac'])for(const roll of [.1,.55,.93]){
   selectRoute(startIndex,roll);
   const d=dispatch(startIndex,kind,()=>roll),r={dispatch:d,startIndex,distance:0};
   const layout=departure(r);
   const roster=d.trains.map(t=>t.number);
   assert.ok(hasPlatform(d,layout.arriving,startIndex));
   assert.ok(layout.arriving.position+halfTrain(layout.arriving)<d.base-60);
   assert.equal(land(r),layout.landing);
   assert.equal(trackSurface(r,1,-2.15).train,layout.landing);
   assert.equal(trackSurface(r,1,-2.66).train,layout.landing);
   assert.ok(roster.includes(r.carrier.number));
   assert.equal(r.floor,roofY);
   assert.equal(r.carrier,trackSurface(r,r.lane).train);
  }
 }finally{followService(services[0])}
});
import {advanceOpening} from './src/departure.js';
test('opening traffic moves on the live clock, with no chase progress or reset on skip and landing',()=>{
 try{
  for(const startIndex of [0,8,15,18])for(const service of ['slow','fast','ac'])for(const seconds of [.5,7,14.95]){
   selectRoute(startIndex,.1);
   const d=dispatch(startIndex,service,()=>.41);
   const r={dispatch:d,startIndex,distance:0,stride:0,elapsed:0};
   const opening=departure(r);
   const forward=d.trains.find(t=>t.routed&&t.dir===1&&t.speed>0);
   const reverse=d.trains.find(t=>t.routed&&t.dir===-1&&t.speed>0);
   const start=forward.position,opposite=reverse.position;
   advanceOpening(r,seconds);
   assert.ok(forward.position>start);assert.ok(reverse.position<opposite);
   assert.ok(hasPlatform(d,opening.arriving,startIndex));
   assert.ok(opening.arriving.position>d.base-226);
   if(seconds>14)assert.equal(trackSurface(r,opening.landing.lane,-2.15).train,opening.landing);
   const before=d.trains.map(t=>[t.number,t.position,t.speed,t.wait]);
   land(r);
   if(seconds>14)assert.deepEqual(d.trains.map(t=>[t.number,t.position,t.speed,t.wait]),before);
   assert.equal(r.distance,0);assert.equal(r.stride,0);assert.equal(r.elapsed,0);
   assert.equal(r.carrier,opening.landing);
  }
 }finally{followService(services[0])}
});

import {boardDoor,leaveDoor,clearExit,doorEdge} from './src/doors.js';
import {available} from './src/dispatch.js';
import {airTime} from './src/track.js';

test('jump and slide travel 35% farther without changing the vertical jump',()=>{
 for(const action of ['jump','slide']){
  const duration=action==='jump'?airTime(jumpSpeed.normal):.7;
  const r={...initial(),dispatch:dispatch(18,'slow',()=>.4),energy:newEnergy(),
    elapsed:0,lane:1,vy:action==='jump'?jumpSpeed.normal:0,jumpDuration:duration,[action]:duration};
  const control={...initial(),vy:r.vy};
  for(let i=0;i<100;i++){
   stepDispatch(r,duration/100);
   moveFeet(r,duration/100);moveFeet(control,duration/100);
   assert.equal(r.air,control.air);
   r[action]-=duration/100;
  }
  assert.ok(Math.abs(r.stride/(chaseSpeed(0)*duration)-1.35)<.001);
 }
});

test('board either side of a moving local, hold the same doorway and reject unsafe exits',()=>{
 for(const dir of [-1,1]){
  const d=dispatch(18,'slow',()=>.4),lane=1-dir;
  d.base-=200;
  d.trains=d.trains.filter(t=>t.lane!==lane);
  const t=d.trains.find(t=>t.lane===1);
  t.position=d.base;t.wait=0;t.speed=10;t.target=19;
  const r={...initial(),dispatch:d,energy:newEnergy(),lane,x:laneX(lane),floor:railY,elapsed:0};
  assert.ok(boardDoor(r,dir));
  const phases=new Set();
  let offset,stride;
  for(let i=0;i<360;i++){
   stepDispatch(r,1/120);
   const b=d.boarding;
   phases.add(b.phase);
   if(b.phase==='chase')assert.equal(r.floor,railY);
   if(b.phase==='ride'){
    offset??=r.distance+d.base-t.position;stride??=r.stride;
    assert.ok(Math.abs(r.distance+d.base-t.position-offset)<1e-6);
    assert.equal(r.stride,stride);
    assert.equal(r.floor,1.305);
    assert.ok(Math.abs(r.x+dir*doorEdge)<.001);
    assert.ok(Math.abs(b.yaw-dir*Math.PI/2)<.001);
   }
  }
  assert.deepEqual([...phases],['chase','grip','climb','turn','ride']);
  const behind=local(lane,'fast',1,d.base+r.distance-80,25);
  d.trains.push(behind);
  assert.equal(leaveDoor(r,available),false);
  d.trains.pop();
  assert.ok(clearExit(r,available));
  assert.ok(leaveDoor(r,available));
  for(let i=0;i<68;i++)stepDispatch(r,1/120);
  assert.equal(d.boarding,null);assert.equal(r.lane,lane);assert.equal(r.x,laneX(lane));
  assert.ok(moveFeet(r,.01));assert.equal(r.floor,railY);
 }
});

test('both sides of every local door have a clear opening through the coach',()=>{
 for(const cab of [false,true]){
  const coach=createTrainTemplate(cab);
  coach.updateMatrixWorld(true);
  for(const x of coach.userData.doors){
   for(const side of [-1,1]){
    const ray=new THREE.Raycaster(new THREE.Vector3(side*3,2.3,-x*coach.scale.x+.28),new THREE.Vector3(-side,0,0));
    assert.equal(ray.intersectObject(coach).length,0);
   }
  }
 }
});

import {stationLayout,platformCenters,platformSides,trackView} from './src/platforms.js';
test('mapped platform faces are alongside the rendered tracks in either direction on every route',()=>{
 const stations=new Set(),inferred=new Set();
 try{
  for(const plan of services){
   followService(plan);
   for(const [i,step] of plan.steps.entries()){
    const {lo,hi,platforms,estimated}=stationLayout(i);
    stations.add(stationLayout(i).code);if(estimated)inferred.add(step.code);
    assert.ok(platforms.length,step.code);
    const centers=platformCenters(i);
    for(let lane=lo;lane<=hi;lane++){
     const x=trackView(laneX(lane),markers[i]);
     for(const c of centers)assert.ok(Math.abs(c-x)>bodyWidth/2+2.67,step.code);
     const s=platformSides(i,lane);
     if(s.left)assert.ok(centers.some(c=>c<x&&x-c<5.1),step.code);
     if(s.right)assert.ok(centers.some(c=>c>x&&c-x<5.1),step.code);
    }
   }
  }
 }finally{followService(services[0])}
 assert.equal(stations.size,133);
 assert.deepEqual([...inferred].sort(),['DIGH','GAVN','NVRD']);
});
test('locals stop on either face of the Dahanu island and pass on the two inside through lines',()=>{
 const d=dispatch(0,'slow',()=>.2);
 for(const dir of [-1,1])for(const lane of [-1,0,1,2,3]){
  const t=local(lane,'slow',dir,d.base-dir*85,12);
  assert.equal(hasPlatform(d,t,0),lane===1||lane===2);
  // Timetable simulation starts inside the mapped route at the first station.
  if(dir===1)continue;
  for(let j=0;j<1800&&!t.wait&&t.position>=d.base-5;j++)stepTrain(t,.01,Infinity,d);
  if(lane===1||lane===2){assert.ok(t.wait>0);assert.equal(t.position,d.base)}
  else {assert.ok(t.position<d.base);assert.equal(t.wait,0);assert.ok(t.speed>10)}
 }
});
test('the opening walk stays on the platform before the ticket check',()=>{
 for(let t=-4.6;t<.08;t+=.04){
  const [x,y,z,,clip]=pathAt(t);
  assert.ok(x>7.5&&x<9.3);assert.equal(y,1.12);assert.ok(z>=17.15);assert.equal(clip,'brisk walk');
 }
 assert.equal(pathAt(.5)[4],'idle');assert.ok(pathAt(.5)[3]>1.8);
 assert.equal(pathAt(2.7)[4],'idle');
 assert.equal(pathAt(4.4,true)[4],'sprint');
});

import {blockedByPlatform} from './src/dispatch.js';
import {platformBetween} from './src/platforms.js';
test('islands prevent crossing on foot, in midair, on either roof, and in a queued lane change',()=>{
 const d=dispatch(0,'slow',()=>.4);
 for(const [from,to] of [[1,2],[2,1]]){
  const r={...initial(),lane:from,x:laneX(from),dispatch:d};
  for(const floor of [railY,roofY])for(const air of [0,1.3]){
   Object.assign(r,{floor,air});
   assert.ok(blockedByPlatform(r,to));assert.equal(enterTrack(r,to),false);
   assert.equal(boardDoor(r,to-from),false);
  }
  r.distance=39;r.routeSpeed=-25;
  assert.ok(blockedByPlatform(r,to));
  r.distance=71;
  assert.equal(blockedByPlatform(r,to),false);
 }
 assert.equal(platformBetween(0,1,0),false);
 assert.ok(platformBetween(0,3,0));
 assert.equal(blockedByPlatform({...initial(),lane:1,x:laneX(0),dispatch:d},2),true);
});
test('a scheduled service passes through an unsided middle track in both directions',()=>{
 const i=18,d=dispatch(i,'slow',()=>.4);
 const layout=stationLayout(i);
 const lane=Array.from({length:layout.hi-layout.lo+1},(_,k)=>layout.lo+k).find(l=>{
  const sides=platformSides(i,l);return !sides.left&&!sides.right;
 });
 assert.notEqual(lane,undefined);
 for(const dir of [1,-1]){
  const t=local(lane,'slow',dir,d.base-dir*64,12);
  for(let k=0;k<640;k++){
   stepTrain(t,.01,Infinity,d);
   assert.equal(t.wait,0);assert.ok(t.speed>11);
  }
  assert.ok((t.position-d.base)*dir>0);
 }
});
