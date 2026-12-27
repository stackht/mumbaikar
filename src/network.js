import data from './network.json' with {type:'json'};
import {markers,stationAt,useItinerary,markerList} from './route.js';
export const {lines,stations:places,rails}=data;
const maxTracks=lines.reduce((max,line)=>line.samples.reduce((n,p)=>Math.max(n,p[2]+p[3]+1),max),1);
const reach=Math.ceil((maxTracks-1)/2);
export const roads=Array.from({length:2*reach+1},(_,i)=>i+1-reach);
// Each leg ends at a real interchange. DR and DDR are the adjoining Dadar stations.
export const routes=[
 [[0,'CCG']],
 [[0,'GMN'],[5,'CSMT']],
 [[0,'GMN'],[5,'VDLR'],[4,'PNVL']],
 [[0,'BSR'],[10,'DIVA'],[11,'PNVL']],
 [[0,'DDR'],[1,'CSMT']],
 [[0,'DDR'],[2,'KSRA']],
 [[0,'DDR'],[3,'KHPI']],
 [[0,'DDR'],[1,'TNA'],[6,'VSH']],
 [[0,'DDR'],[1,'TNA'],[7,'PNVL']],
 [[0,'GMN'],[5,'VDLR'],[4,'NEU'],[8,'UNCT']],
 [[0,'DDR'],[1,'TNA'],[7,'BEPR'],[9,'UNCT']],
 [[0,'GMN'],[5,'VDLR'],[4,'CLA'],[1,'KYN']]
];
export function itinerary(legs){
 const steps=[{code:'DRD',line:0,a:0,b:0}];
 for(const [line,end] of legs){
  const {codes,stops}=lines[line],prev=steps.at(-1);
  const start=codes.indexOf(prev.code==='DDR'?'DR':prev.code),last=codes.indexOf(end);
  if(start<0||last<0||last===start)throw Error('Invalid connection to '+end);
  const dir=Math.sign(last-start);
  if(line!==prev.line)prev.transfer=line;
  for(let i=start+dir;i!==last+dir;i+=dir){
   const a=stops[i-dir],b=stops[i];
   steps.push({code:codes[i],line,a,b,metres:Math.abs(b-a)});
  }
 }
 return steps;
}
// Retain each mapped vertex for heading, junction geometry and the inspector map.
for(const line of lines){
 let total=0;
 line.arc=line.shape.map(([x,y],i)=>{
  if(i)total+=Math.hypot(x-line.shape[i-1][0],y-line.shape[i-1][1]);
  return total;
 });
}
export function pointOnLine(line,d){
 const i=Math.min(stationAt(d,line.arc),line.arc.length-2);
 const a=line.shape[i],b=line.shape[i+1],f=Math.max(0,Math.min(1,(d-line.arc[i])/(line.arc[i+1]-line.arc[i]||1)));
 return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
}
export const services=routes.map((legs,id)=>{
 const steps=itinerary(legs);
 return {steps,id,marks:markerList(steps),destination:steps.at(-1).code};
});
export let journey,activeService;
export function followService(plan){
 activeService=plan;
 journey=plan.steps;
 useItinerary(journey);
 return journey;
}
export function selectRoute(start,roll){
 const choices=services.filter(plan=>lines[0].codes.indexOf(routes[plan.id][0][1])>=start);
 return followService(choices[roll<.4?0:1+Math.floor((roll-.4)/.6*(choices.length-1))]);
}
selectRoute(0,0);
export function sample(position,plan=activeService){
 const {steps:journey,marks:markers}=plan;
 const i=Math.min(stationAt(position,markers),journey.length-2);
 const {line,a,b}=journey[i+1],points=lines[line].samples;
 const t=Math.min(1,Math.max(0,(position-markers[i])/(markers[i+1]-markers[i])));
 const f=(a+(b-a)*t)/80,j=Math.min(points.length-2,Math.floor(f));
 const p=points[j],q=points[j+1],l=a>b?3:2,r=5-l;
 return [...pointOnLine(lines[line],a+(b-a)*t),p[l],p[r]];
}
// Signed course change. Never blend the direction of two different trains at a transfer.
export function curve(position){
 const i=Math.min(stationAt(position),journey.length-2);
 const start=journey[i].transfer!=null?markers[i]:-Infinity;
 const end=journey[i+1].transfer!=null?markers[i+1]:Infinity;
 const a=sample(Math.max(start,position-14)),b=sample(Math.min(end,position+14)),c=sample(Math.min(end,position+76));
 const x=b[0]-a[0],y=b[1]-a[1],u=c[0]-b[0],v=c[1]-b[1];
 return Math.max(-1,Math.min(1,(y*u-x*v)/Math.max(1,Math.hypot(x,y)*Math.hypot(u,v))*2.6));
}
