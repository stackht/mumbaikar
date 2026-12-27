import {stationLayout,platformSides,platformBetween} from './platforms.js';
import {stepDoor} from './doors.js';
import {laneX} from './spacing.js';
import {setPoints,trainX,roadAt,board,departures,trainPlan,onBranch,split} from './junctions.js';
import {sample,journey,lines,activeService,roads} from './network.js';
import {markers,stationAt,nearestStation} from './route.js';
import {routeSpeeds,rampSpeed} from './speeds.js';
import {laneAt,roofY,railY,coachLength,rampLength} from './track.js';

export {laneX} from './spacing.js';
const major=new Set('DRD BOR PLG VR BSR BYR BVI ADH BA DDR MMCT CCG DR CSMT BY CLA GC TNA DI KYN ABH BUD NRL KJT KHPI TLA ASO KSRA'.split(' '));
export function scheduledStop(kind,i,journey=activeService.steps){
 const s=journey[i];
 if(!s)return false;
 if(kind!=='fast'||i===0||i===journey.length-1||s.transfer!=null||major.has(s.code))return true;
 // Suburban fast services become all-stops beyond the express corridor.
 if(s.line===0)return i<8;
 return ![1,2,3].includes(s.line)||lines[s.line].codes.indexOf(s.code)>=lines[s.line].codes.indexOf('KYN');
}
const cache=new Map();
let cacheService;
export function resetWidths(){cache.clear()}
// Retain the surveyed number of lines, including single-line sections and yards.
export function boundsAt(position){
 if(cacheService!==activeService){cache.clear();cacheService=activeService}
 const tile=Math.round(position/24);
 if(cache.has(tile))return cache.get(tile);
 const station=nearestStation(tile*24);
 const center=Math.abs(markers[station]-tile*24)<72?markers[station]:tile*24;
 const [,,left,right]=sample(center);
 const l=left>=right?Math.ceil((left+right)/2):Math.floor((left+right)/2);
 const layout=stationLayout(station);
 const bounds=Math.abs(markers[station]-tile*24)<72?{lo:layout.lo,hi:layout.hi}:{lo:1-l,hi:1+left+right-l};
 cache.set(tile,bounds);return bounds;
}
export function includesLane(bounds,lane){return lane>=bounds.lo&&lane<=bounds.hi}
export const halfLength=t=>t.cars*coachLength/2;
// A consist acquires a route as a unit, before it enters the camera.
// Keep its rails through the station throat, including the cab and ramp.
export function operatingBounds(d,position){
 return d?.reserved.get(Math.round(position/24))??boundsAt(position);
}
// Tiles are centred on the departure station, which can be offset from
// the global 24 m grid. Rendering and foot placement share these endpoints.
export function railPiece(d,position,lane){
 const center=d.base+Math.round((position-d.base)/coachLength)*coachLength;
 const bounds=operatingBounds(d,center);
 if(!includesLane(bounds,lane))return null;
 const previous=operatingBounds(d,center-coachLength),next=operatingBounds(d,center+coachLength);
 const clamp=b=>Math.min(b.hi,Math.max(b.lo,lane));
 const from=clamp(previous),to=clamp(next);
 const start=center-coachLength/2,end=center+coachLength/2;
 const x0=laneX(from),x1=laneX(to);
 return {start,end,from,to,x0,x1,x:x0+(x1-x0)*(position-start)/coachLength};
}
export function followRail(run,p,next){
 const d=run.dispatch;
 const piece=railPiece(d,p,run.lane);
 if(!piece||piece.to===run.lane||next<p)return;
 const t=Math.min(1,Math.max(0,(next-piece.start)/coachLength));
 run.followX=piece.x0+(piece.x1-piece.x0)*t;
 if(next>=piece.end-1e-7)run.lane=piece.to;
}
export function reserveTrack(d,t){
 if(!t.routed||t.lane===1)return;
 const tile=Math.round(t.position/24);
 if(t.lastTile===tile)return;
 t.lastTile=tile;
 const extent=Math.ceil(halfLength(t)/24)+4;
 for(let j=tile-extent-(t.dir<0?7:0);j<=tile+extent+(t.dir>0?7:0);j++){
  const old=operatingBounds(d,j*24);
  if(!includesLane(old,t.lane)){
   d.reserved.set(j,{lo:Math.min(old.lo,t.lane),hi:Math.max(old.hi,t.lane)});
   d.layoutVersion=(d.layoutVersion||0)+1;
  }
 }
}
export function visibleCars(t,eye,behind=25){
 if(!t.routed)return [];
 const result=[];
 for(let car=0;car<t.cars;car++){
  const center=t.position-halfLength(t)+12+car*coachLength;
  const z=eye-center;
  if(z<=behind&&z>=-196)result.push({car,z});
 }
 return result;
}
const accel=1.25,brake=1.65;
const mainStops={
 vande:new Set(['MMCT','BVI','CSMT','DDR','DR','TNA','KYN']),
 passenger:new Set(['MMCT','BVI','BSR','VR','PLG','BOR','DRD','CSMT','DDR','DR','TNA','KYN','KJT','KSRA'])
};
// Match the exact tile and track edges used by showTracks. A timetable
// alone can describe a call, but a live train needs a platform face too.
export function hasPlatform(d,t,index){
 const stop=t.plan.marks[index];
 if(stop==null||!t.routed)return false;
 const tile=d.base+Math.round((stop-d.base)/coachLength)*coachLength;
 const {lo,hi}=operatingBounds(d,tile);
 const lane=roadAt(t,stop);
 const i=nearestStation(stop);
 if(!includesLane({lo,hi},lane)||Math.abs(markers[i]-stop)>24)return false;
 const sides=platformSides(i,lane);
 if(!sides.left&&!sides.right)return false;
 return Math.abs(trainX(t,stop)-laneX(lane))<.25;
}
export function trainStops(t,index,d){
 const s=t.plan.steps[index];
 if(!s||d&&!hasPlatform(d,t,index))return false;
 if(!t.stock)return scheduledStop(t.service,index,t.plan.steps);
 return index===t.boundary||mainStops[t.stock].has(s.code);
}
function findTarget(t,index,d){
 while(t.plan.steps[index]&&!trainStops(t,index,d))index+=t.dir;
 t.target=index;
}
export function local(lane,service,dir,position,speed,number=0,plan=activeService){
 const markers=plan.marks;
 const t={plan,lane,service,dir,position,number,routed:true,cars:service==='fast'?6:4,
  speed,wait:0,ramp:dir===1||number%3!==2,spawned:new Set()};
 const i=stationAt(position,markers);
 findTarget(t,dir>0?i+1:markers[i]<position?i:i-1);
 const gap=(markers[t.target]-position)*dir;
 if(gap>=0)t.speed=Math.min(speed,Math.sqrt(2*brake*gap));
 return t;
}
// Station targets are absolute line metres, independent of the runner.
// Integrate the train's velocity first, then add its displacement to riders.
export function stepTrain(t,dt,clearance=Infinity,d){
 const {marks:markers,steps:journey}=t.plan;
 const before=t.position;
 if(t.terminated)return 0;
 if(d&&t.routed&&t!==d.opening?.arriving){
  if(t.wait>0&&!hasPlatform(d,t,t.target)){t.wait=0;t.callTile=null}
  // Reservations can add an outer line, and points can move the train
  // to a different face. Recheck before braking, including on approach.
  const tile=Math.round(t.position/24);
  if(!t.wait&&(t.callTile!==tile||t.callVersion!==d.layoutVersion||
    t.callSwitch!==t.switch||t.callService!==activeService)){
   const i=stationAt(t.position,markers);
   findTarget(t,t.dir>0?(t.position<markers[0]?0:i+1):markers[i]<t.position?i:i-1,d);
   t.callTile=tile;t.callVersion=d.layoutVersion;t.callSwitch=t.switch;t.callService=activeService;
  }
 }
 if(t.wait>0){
  t.wait=Math.max(0,t.wait-dt);
  if(!t.wait)findTarget(t,t.target+t.dir,d);
  return 0;
 }
 const stop=markers[t.target];
 const gap=stop==null?Infinity:(stop-t.position)*t.dir;
 const old=t.speed;
 const limit=Math.sqrt(2*brake*Math.max(0,Math.min(gap,clearance)));
 t.speed=Math.min(t.stock==="vande"?31:t.stock?23:routeSpeeds[t.service],old+accel*dt,limit);
 const travel=Math.max(0,Math.min(clearance,(old+t.speed)*dt/2));
 if(gap<=travel+1e-5){
  t.position=stop;t.speed=0;t.wait=journey[t.target].transfer!=null?7:5;
  // A platform road ending here cannot carry a service beyond the station.
  const endsHere=t.boundary===t.target||!journey[t.target+t.dir]||(!t.connection&&t.plan===activeService&&!includesLane(boundsAt(stop+t.dir*120),t.lane));
  if(endsHere&&t.routed)t.terminated=true;
 }else t.position+=t.dir*travel;
 return t.position-before;
}
function spawn(d,lane,position,dir,kind,speed,initial=false){
 const t=local(lane,kind,dir,position,speed,d.serial++,trainPlan(activeService,position,lane,dir,d.serial-1));
 t.routed=includesLane(boundsAt(initial?d.base:position),lane);
 const western=t.plan.id===0,central=[4,5,6].includes(t.plan.id);
 const endCode=western?'MMCT':t.plan.id===6?'KJT':t.plan.destination;
 const end=t.plan.steps.findIndex(s=>s.code===endCode);
 const begin=western?0:t.plan.steps.findIndex(s=>s.code==='DDR');
 const special=initial?(lane===2?'vande':lane===-1?'passenger':null):
  lane!==1&&d.serial%4===0?(d.serial%8?'passenger':'vande'):null;
 if(special&&(western||central)&&position>=t.plan.marks[begin]&&position<t.plan.marks[end]){
  t.stock=special;t.cars=8;t.ramp=false;t.service='fast';t.boundary=dir>0?end:begin;
  const i=stationAt(position,t.plan.marks);
  findTarget(t,dir>0?i+1:i);
  t.speed=Math.min(special==='vande'?29:21,Math.sqrt(2*brake*Math.abs(t.plan.marks[t.target]-position)));
 }
 reserveTrack(d,t);
 d.trains.push(t);return t;
}
export function dispatch(start,service,random){
 resetWidths();
 const base=markers[start],d={base,layoutVersion:0,scheduled:new Set(),reserved:new Map(),surface:trackSurface,serial:0,trains:[],random,service};
 for(const lane of roads){
  const dir=lane===0||lane===4?-1:1;
  const kind=lane===1?service:lane===2?'fast':['slow','ac','fast'][(lane+30)%3];
  const offset=lane===1?0:lane===0?148:lane===2?54:dir<0?85:Math.round(random()*180)-55;
  const t=spawn(d,lane,base+offset,dir,kind,lane===1?0:routeSpeeds[kind]*.75,true);
  if(lane===1){
   t.cars=9;
   if(hasPlatform(d,t,start)){t.wait=2;t.target=start}
   else t.speed=3;
  }
 }
 return d;
}
export function trackSurface(run,lane,ahead=0){
 const d=run.dispatch,p=d.base+run.distance+ahead;
 let next=null,distance=Infinity;
 for(const t of d.trains){
  if(!t.routed||roadAt(t,p)!==lane||onBranch(t,p))continue;
  const rear=t.position-halfLength(t),offset=p-rear;
  if(offset>=0&&offset<2*halfLength(t))return {kind:'roof',y:roofY,train:t,index:Math.floor(offset/coachLength)};
  if(offset<0&&-offset<distance){distance=-offset;next=t}
 }
 if(next?.ramp&&distance<=rampLength)return {kind:'slope',train:next,y:roofY-(roofY-railY)*distance/rampLength,distance};
 return {kind:'track',y:railY,distance,next,ahead:next?(next.ramp?'ramp':'front'):null,incoming:next?.dir<0};
}
export function available(run,lane){
 const pos=run.dispatch.base+run.distance;
 const piece=railPiece(run.dispatch,pos,lane);
 return !!piece&&piece.from===lane&&(piece.to===lane||piece.end-pos>9);
}
export function blockedByPlatform(run,lane){
 const d=run.dispatch,p=d.base+run.distance,from=laneAt(run.x);
 const train=trackSurface(run,lane).train;
 const next=(train?train.speed*train.dir:0)+rampSpeed(run.elapsed||0)*(run.jump||run.slide?1.55:1);
 const speed=run.routeSpeed??next;
 const start=p+.19*Math.min(0,speed,next),end=p+.19*Math.max(0,speed,next);
 return platformBetween(from,lane,start,end,d.base)||
  (run.lane!=null&&run.lane!==from&&platformBetween(run.lane,lane,start,end,d.base));
}
export function enterTrack(run,lane){
 if(!available(run,lane)||blockedByPlatform(run,lane))return false;
 const s=trackSurface(run,lane);
 if(s.ahead==='front'&&s.distance<20)return false;
 return s.y<=run.floor+run.air+.5;
}
// A connecting service enters on its own platform road. It has a fixed
// departure time, independent of the player's lane or whether anyone boards.
export function connectServices(d,p){
 for(let i=stationAt(p);i<=stationAt(p+245);i++)connectAt(d,p,i);
}
function connectAt(d,p,i){
 if(markers[i]<p-8||markers[i]>p+245)return;
 const key=activeService.id+'/'+i;
 if(d.scheduled.has(key))return;
 d.scheduled.add(key);
 const plans=departures(activeService,i);
 if(!plans.length)return;
 for(const plan of plans){
  const where=markers[i];
  const side=split(activeService,plan).side;
  const tile=d.base+Math.round((where-d.base)/coachLength)*coachLength;
  const {lo,hi}=operatingBounds(d,tile);
  const lane=roads.filter(l=>{
   const faces=platformSides(i,l);
   return Math.abs(l-1)>1&&l>=lo&&l<=hi&&(faces.left||faces.right);
  }).sort((a,b)=>Math.abs(a-1)-Math.abs(b-1)||side*(b-a))
   .find(l=>l!==4&&!d.trains.some(t=>t.routed&&t.lane===l&&Math.abs(t.position-where)<halfLength(t)+92));
  if(lane==null)continue;
  const t=local(lane,'slow',1,where,0,d.serial++,plan);
  t.target=i;t.wait=where<=p+8?5:26;t.connection=true;
  reserveTrack(d,t);
  d.trains.push(t);
 }
}
export function circulate(d,p,dt){
 connectServices(d,p);
 for(const t of d.trains){
  // Keep the platform roads locked until the opening has cleared the bridge.
  if(t!==d.opening?.landing&&t!==d.opening?.arriving)setPoints(d,t);
  if(t.switch&&t.reservePoint!==t.switch){
   t.reservePoint=t.switch;
   for(let pos=t.switch.start-48;pos<t.switch.end+120;pos+=24){
    const b=operatingBounds(d,pos);
    d.layoutVersion++;
    d.reserved.set(Math.round(pos/24),{lo:Math.min(b.lo,t.switch.from,t.switch.to),hi:Math.max(b.hi,t.switch.from,t.switch.to)});
   }
  }
 }
 for(const lane of roads){
  const traffic=d.trains.filter(t=>t.lane===lane);
  if(!traffic.length){
   spawn(d,lane,p+335,lane===0||lane===4?-1:1,d.service,12);
   continue;
  }
  const dir=traffic[0].dir;
  traffic.sort((a,b)=>(b.position-a.position)*dir);
  for(let i=0;i<traffic.length;i++){
   const t=traffic[i];
   let lead=traffic[i-1];
   if(lead&&!lead.routed)lead=traffic.slice(0,i).reverse().find(other=>other.routed);
   const separated=lead&&lead.plan!==t.plan&&Math.min(lead.position,t.position)>split(lead.plan,t.plan).at;
   let clearance=lead&&t.routed&&!separated?(lead.position-t.position)*dir-halfLength(lead)-halfLength(t)-32:Infinity;
   if(t.routed&&t.dir>0){
    for(const other of d.trains){
     if(!other.routed||other===t||other.position<=t.position)continue;
     if(other.switch?.to!==lane&&t.switch?.to!==other.lane)continue;
     clearance=Math.min(clearance,other.position-t.position-halfLength(other)-halfLength(t)-22);
    }
   }
   t.delta=stepTrain(t,dt,clearance,d);
   reserveTrack(d,t);
  }
  const back=traffic.at(-1),front=traffic[0];
  const nextKind=()=>['slow','fast','ac'][Math.floor(d.random()*3)];
  if(dir<0&&back.position-p<48)
   spawn(d,lane,p+335,dir,nextKind(),20);
  if(dir>0&&front.position-p<64&&(!front.terminated||front.position+halfLength(front)<p-30))
   spawn(d,lane,p+298,dir,nextKind(),12);
  if(dir>0&&back.position-p>150)
   spawn(d,lane,p-145,dir,nextKind(),20);
 }
 // Retire only once the entire train has cleared the viewing window.
 d.trains=d.trains.filter(t=>t.position+halfLength(t)>p-220&&t.position-halfLength(t)<p+525);
}
export function stepDispatch(run,dt){
 const d=run.dispatch,p=d.base+run.distance,lane=laneAt(run.x);
 const riding=d.boarding,train=riding?.train??trackSurface(run,lane).train;
 if(board(train,p)){
  resetWidths();
  run.routeChanged=true;run.announced=-1;
 }
 // Horizontal impulse only. Neither vertical gravity nor train clocks change.
 const duration=run.jump ? run.jumpDuration : run.slide ? .7 : 0;
 const left=run.jump||run.slide;
 const boost=duration ? .55*Math.sin(Math.PI*Math.max(0,left-dt/2)/duration) : 0;
 const foot=riding?0:rampSpeed(run.elapsed)*run.energy.pace*dt*(1+boost);
 run.stride+=foot;
 circulate(d,p,dt);
 // Preserve forward momentum on dropping from a leading cab, until the
 // runner has separated from it. Never change the train's speed to board.
 if(train)run.coast=train.dir>0?train:null;
 else if(run.coast?.lane!==lane||p-run.coast.position>halfLength(run.coast)+28)run.coast=null;
 const movement=riding?stepDoor(run,dt):foot+(train?.delta??run.coast?.delta??0);
 run.distance+=movement;run.routeSpeed=dt?movement/dt:0;
 run.reverse=train?.dir===-1;
 run.speed=train?.speed??0;
 run.service=train?.service??d.service;
 run.arrival=train?.wait>0&&train!==run.lastStop?train.target:null;
 if(train?.wait>0)run.lastStop=train;else if(train===run.lastStop)run.lastStop=null;
 run.dwell=train?.wait??0;
 run.haltAt=run.dwell?markers[train.target]-d.base:null;
 run.signalLane=lane;
 run.carrier=train;
 if(riding){run.coast=null;run.signalLane=run.lane;return movement}
 if(train?.switch&&run.lane===lane){
  run.lane=roadAt(train,p+movement);
  run.followX=trainX(train,p+movement);
 }else run.followX=null;
 if(!train&&(run.laneT==null||run.laneT>=1))followRail(run,p,p+movement);
 const limits=operatingBounds(d,d.base+Math.round(run.distance/coachLength)*coachLength);
 run.lane=Math.max(limits.lo,Math.min(limits.hi,run.lane));
 return movement;
}

