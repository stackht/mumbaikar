import layouts from './platforms.json' with {type:'json'};
import {lines,activeService} from './network.js';
import {nearestStation,markers,stationAt} from './route.js';
import {pitch,laneX} from './spacing.js';

// Slots are ordered across the train's direction of travel. A slot numbered
// N is after N rails, and may serve one or both of the adjacent tracks.
const plans=new WeakMap();
export function stationLayout(index,plan=activeService){
 if(!plans.has(plan))plans.set(plan,[]);
 const cached=plans.get(plan);
 if(cached[index])return cached[index];
 const step=plan.steps[index];
 // Dadar's two station codes share a game checkpoint. Use the Central
 // platforms when the onward service crosses to the Central main line.
 const central=step.code==='DDR'&&[1,2,3].includes(step.transfer);
 const line=lines[central?step.transfer:step.line];
 const code=central?'DR':step.code;
 const entry=layouts[line.title][code];
 const direction=central?plan.steps[index+1]:step;
 const reverse=direction.a>direction.b;
 const count=entry.count;
 const lo=1-Math.floor((count-1)/2),hi=lo+count-1;
 const platforms=Object.entries(entry.slots).map(([key,[a,b,ids]])=>{
  const right=lo+(reverse?count-Number(key):Number(key));
  return {right,left:right-1,servesLeft:!!(reverse?b:a),servesRight:!!(reverse?a:b),ids};
 }).sort((a,b)=>a.right-b.right);
 return cached[index]={code,lo,hi,platforms,estimated:!!entry.estimated};
}
export function platformSides(index,lane,plan=activeService){
 const {platforms}=stationLayout(index,plan);
 return {left:platforms.some(p=>p.right===lane&&p.servesRight),
  right:platforms.some(p=>p.left===lane&&p.servesLeft)};
}
// Keep dispatch coordinates in track units. Spread rails around island
// platforms over the approach, keeping lane 1 fixed through the opening.
const spread=5.5;
function shiftAt(i,x){
 let shift=0;
 for(const gap of stationLayout(i).platforms){
  const from=laneX(gap.left);
  shift+=Math.max(0,Math.min(1,(x-from)/pitch))-(gap.right<=1?1:0);
 }
 return shift*spread;
}
export function trackView(x,p){
 const first=stationAt(p),a=markers[first],b=markers[first+1];
 // Blend the two station throats where compressed approaches overlap.
 if(p>a&&b-a<308){
  const flat=Math.min(62,(b-a)*.37);
  const t=Math.max(0,Math.min(1,(p-a-flat)/(b-a-2*flat)));
  const f=t*t*(3-2*t);
  return x+shiftAt(first,x)*(1-f)+shiftAt(first+1,x)*f;
 }
 const i=nearestStation(p),distance=Math.abs(p-markers[i]);
 if(distance>=154)return x;
 const t=Math.min(1,(154-distance)/88);
 return x+shiftAt(i,x)*t*t*(3-2*t);
}
export function platformCenters(i){
 const p=markers[i];
 return stationLayout(i).platforms.map(gap=>trackView(laneX(gap.left)+pitch/2,p));
}
// Use the same 24 m tiles and ±48 m station window as updateRailway.
// Sweep the whole move, including queued inputs, in both travel directions.
export function platformBetween(lane,other,p,end=p,base=0){
 if(lane===other)return false;
 const lo=Math.min(lane,other),hi=Math.max(lane,other);
 const first=Math.round((Math.min(p,end)-base-.35)/24);
 const last=Math.round((Math.max(p,end)-base+.35)/24);
 for(let tile=first;tile<=last;tile++){
  const center=base+tile*24,i=nearestStation(center);
  if(Math.abs(center-markers[i])<48&&stationLayout(i).platforms.some(g=>g.right>lo&&g.right<=hi))return true;
 }
 return false;
}
