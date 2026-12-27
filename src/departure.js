import {platformSides,trackView,platformCenters} from './platforms.js';
import {hasPlatform,circulate,operatingBounds,halfLength,trackSurface,connectServices} from './dispatch.js';
import {laneX,pitch} from './spacing.js';
import {roofY} from './track.js';

// A local arrives on the runner's side of the island. On a different
// bridge road, a through train must remain under the jump at touchdown.
export function departure(run){
 const d=run.dispatch;
 connectServices(d,d.base);
 const {lo,hi}=operatingBounds(d,d.base);
 const landing=trackSurface(run,1).train;
 if(!landing||!landing.routed)throw Error('Missing departure train');
 const arriving=d.trains.filter(t=>t.routed&&t.dir>0&&t.lane>=1&&platformSides(run.startIndex,t.lane).right)
  .sort((a,b)=>a.lane-b.lane)[0];
 if(!arriving)throw Error('No platform approach at departure');
 if(arriving!==landing){
  arriving.stock=null;arriving.service='slow';delete arriving.boundary;
  if(hasPlatform(d,landing,run.startIndex)){
   landing.wait=5;landing.speed=0;landing.target=run.startIndex;
  }else{
   landing.position=d.base-90;landing.speed=1;landing.wait=0;
  }
 }
 arriving.cars=9;arriving.ramp=false;
 arriving.position=d.base-226;arriving.speed=13;arriving.wait=0;
 arriving.target=run.startIndex;
 // An arrival on the opening approach is already assigned to this station.
 // Keep that assignment through an early skip from the first route marker.
 arriving.callTile=null;
 const offset=trackView(laneX(arriving.lane),d.base)-pitch;
 d.opening={landing,arriving,offset,left:Math.min(0,platformCenters(run.startIndex)[0]-offset+8.15),lo,hi};
 return d.opening;
}
export function advanceOpening(run,dt){
 const d=run.dispatch;
 const count=Math.max(1,Math.ceil(dt*120));
 for(let i=0;i<count;i++)circulate(d,d.base,dt/count);

}
export function land(run){
 const d=run.dispatch,t=d.opening.landing;
 // An early skip advances the same train clock to the first usable coach.
 if(t===d.opening.arriving&&t.position+halfLength(t)<d.base+30){
  for(let n=0;n<900&&t.position+halfLength(t)<d.base+30;n++)circulate(d,d.base,1/60);
 }
 const under=trackSurface(run,t.lane);
 if(under.train!==t||under.kind!=='roof')throw Error('Departure coach moved before touchdown');
 run.lane=t.lane;run.x=laneX(t.lane);run.floor=roofY;
 run.carrier=t;run.speed=t.speed;run.service=t.service;run.dwell=t.wait;
 d.opening=null;
 return t;
}
