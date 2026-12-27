import {platformBetween} from './platforms.js';
import {services,activeService,sample,followService,places} from './network.js';
import {laneX} from './spacing.js';
import {compression} from './route.js';

// Independent service paths. A change between station complexes is made by
// boarding a different consist. It isn't a switch between the Dadar lines.
const connections={
 0:{BSR:[3],GMN:[1,2],DDR:[4,5,6]},
 1:{GMN:[0,2]},2:{GMN:[0,1],CLA:[11],NEU:[9]},
 5:{TNA:[7,8]},6:{TNA:[7,8]},8:{BEPR:[10]},11:{TNA:[7,8]}
};
export function initialService(start,roll){
 return services[start===18&&roll>.35?(roll<.67?1:2):0];
}
export function departures(plan,i){
 const id=connections[plan.id]?.[plan.steps[i]?.code];
 if(!id)return [];
 return id.map(n=>services[n]).filter(other=>other.steps[i]?.code===plan.steps[i].code);
}
export function trainPlan(plan,position,lane,dir,number){
 if(dir<0||lane===1)return plan;
 // Parallel locals use different branches after the shared main line.
 const variants=[[1,2],[5,6],[7,8]].find(ids=>ids.includes(plan.id));
 if(!variants)return plan;
 const other=services[variants.find(i=>i!==plan.id)];
 const exit=split(plan,other);
 return position<exit.at-15&&(lane===2||number%3===1)?other:plan;
}
const splits=new Map();
export function split(a,b){
 const key=a.id*100+b.id;
 if(splits.has(key))return splits.get(key);
 let i=0;
 while(a.steps[i+1]&&a.steps[i+1].code===b.steps[i+1]?.code)i++;
 const at=a.marks[i],other=b.marks[i];
 const p=sample(at,a),q=sample(at+100,a);
 const u=sample(other,b),v=sample(other+100,b);
 const cross=(q[1]-p[1])*(v[0]-u[0])-(q[0]-p[0])*(v[1]-u[1]);
 const junction={at,other,side:Math.sign(cross)||1,index:i};
 splits.set(key,junction);
 return junction;
}
export function onBranch(t,p){
 if(t.plan===activeService||!t.plan)return false;
 return p>split(activeService,t.plan).at+1;
}
export function board(t,p){
 if(!t||t.plan===activeService||!t.plan||onBranch(t,p))return false;
 followService(t.plan);
 return true;
}
// Relative branch displacement comes from the two surveyed outgoing headings.
// Ease the first coach length so the switch has no discontinuity at its frog.
export function branchOffset(t,p){
 if(!t?.plan||t.plan===activeService)return 0;
 const {at,other,side}=split(activeService,t.plan);
 const d=p-at;
 if(d<=0)return 0;
 const a=sample(at,activeService),b=sample(at+d,activeService);
 const c=sample(other,t.plan),e=sample(other+d,t.plan);
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
 const separation=Math.abs(dy*(e[0]-c[0])-dx*(e[1]-c[1]))/len*compression;
 return side*Math.min(.42*d,Math.max(.125*d,separation))*Math.min(1,d/36);
}
export function trainX(t,p){
 return (t.switch?turnoutX(t.switch,p):laneX(t.lane))+branchOffset(t,p);
}
export function heading(t,p){
 return Math.atan2(trainX(t,p-10)-trainX(t,p+10),20);
}
export function destination(t){
 return places[t.plan.steps[t.boundary??(t.dir>0?t.plan.steps.length-1:0)].code][2];
}
import {lines,roads} from './network.js';
const catalog=new WeakMap();
// Convert each actual connecting way into station-relative game coordinates.
// Keep the rail vertices, direction of travel and points at both ends.
export function turnouts(plan){
 if(catalog.has(plan))return catalog.get(plan);
 const list=[];
 for(let i=1;i<plan.steps.length;i++){
  const {line,a,b}=plan.steps[i],front=plan.marks[i-1],back=plan.marks[i],dir=Math.sign(b-a);
  for(const points of lines[line].turnouts){
   const mid=(points[0][0]+points.at(-1)[0])/2;
   if((mid-a)*dir<0||(mid-b)*dir>=0)continue;
   const pts=dir>0?points:[...points].reverse(),[s,x]=pts[0],[e,y]=pts.at(-1);
   const from=1+Math.round(dir*x/5.3),to=from+Math.sign((y-x)*dir);
   const center=front+(back-front)*(mid-a)/(b-a);
   const length=Math.max(42,Math.abs(e-s)*.65);
   const start=center-length/2,end=center+length/2;
   const shape=pts.map(([d,o])=>[start+(d-s)/(e-s)*length,laneX(from)+(o-x)/(y-x)*(laneX(to)-laneX(from))]);
   list.push({from,to,start,end,center,shape});
  }
 }
 list.sort((a,b)=>a.center-b.center);
 catalog.set(plan,list);return list;
}
export function turnoutX(link,p){
 if(p<=link.start)return laneX(link.from);
 if(p>=link.end)return laneX(link.to);
 const pts=link.shape;
 for(let i=1;i<pts.length;i++)if(pts[i][0]>=p){
  const [a,x]=pts[i-1],[b,y]=pts[i];
  return x+(y-x)*(p-a)/(b-a);
 }
 return laneX(link.to);
}
export function roadAt(t,p){
 return t.switch&&p>=t.switch.center?t.switch.to:t.lane;
}
export function setPoints(d,t){
 if(!t.routed||t.dir<0||t.terminated)return;
 const half=t.cars*12;
 if(t.switch){
  if(t.position-half-14>t.switch.end){
   t.lane=t.switch.to;t.switch=null;t.lastTile=null;t.lastChange=t.position;
  }
  return;
 }
 if(t.wait>0)return;
 const nose=t.position+half;
 if(t.lastChange&&t.position-t.lastChange<200)return;
 if(t.scanUntil>nose)return;
 const links=turnouts(t.plan);
 const point=links.find(s=>s.from===t.lane&&s.start>nose+1&&s.start<nose+76&&!platformBetween(s.from,s.to,s.start,s.end,d.base??0)&&s.to!==0&&s.to!==4&&roads.includes(s.to));
 t.scanUntil=nose+18;
 if(!point)return;
 // Lock the full crossover until the rear cab clears. Never swing into
 // an opposing or occupied road, even if the lead cab has already passed.
 const busy=d.trains.some(other=>{
  if(other===t||!other.routed)return false;
  if(other.lane!==point.to&&other.switch?.to!==point.to&&other.switch?.to!==point.from)return false;
  const ahead=other.position-other.cars*12-point.end;
  const behind=point.start-other.position-other.cars*12;
  if(ahead>32)return false;
  if(behind>50+other.speed**2/3.3&&other.position+other.cars*12<t.position-half-32)return false;
  if(other.dir===1&&other.speed>t.speed&&other.position-other.cars*12>nose+24&&other.plan.marks[other.target]>point.end+other.cars*12+40)return false;
  return true;
 });
 if(!busy)t.switch=point;
}
