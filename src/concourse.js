import {platformCenters} from './platforms.js';
import {nearestStation} from './route.js';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pitch,platformShift} from './spacing.js';
import {operatingBounds} from './dispatch.js';

const palette=[0x315966,0xb3b8b6,0xe7bd50,0x458399,0xefece1,0x202c35].map((color,i)=>
 new T.MeshStandardMaterial({color,roughness:i===1?.39:.71,metalness:i<2?.4:.12}));
const cache=new Map();
function build(width){
 const g=new T.Group(),bins=palette.map(()=>[]);
 function box(i,x,y,z,w,h,d,rx=0,rz=0){
  bins[i].push(new T.BoxGeometry(w,h,d).rotateX(rx).rotateZ(rz).translate(x,y,z));
 }
 const rise=9.54/54,step=.31,angle=Math.atan2(rise,step);
 const deck=1.11+54*rise,span=width+2.38;
 for(const side of [-1,1]){
  const x=side*width/2;
  for(let flight=0;flight<3;flight++){
   const y=1.11+18*flight*rise,z=10.95-flight*(18*step+1.04);
   for(let i=0;i<18;i++){
    const a=y+(i+1)*rise,b=z-step*(i+.5);
    box(1,x,a-rise/2,b,2.23,rise,.318);
    box(2,x,a+.005,b+.129,2.24,.012,.054);
    if(i%3===0)for(const k of [-1,1])box(0,x+k*1.09,a+.51,b,.054,1.02,.053);
   }
   const my=y+9*rise,mz=z-9*step,len=18*Math.hypot(step,rise);
   for(const k of [-1,1]){
    box(0,x+k*.91,my-.23,mz,.14,.22,len,angle);
    for(const h of [.52,1.07])box(1,x+k*1.09,my+h,mz,.064,.06,len,angle);
    for(const off of [-.38,.38])box(0,x+k*1.13,my+1.45-off*18*rise,mz+off*18*step,.083,2.95,.09);
   }
   box(3,x,my+2.87,mz,2.65,.095,len+.18,angle);
   box(4,x,my+2.78,mz,.1,.06,2.2,angle);
   if(flight<2){
    const top=y+18*rise,land=z-18*step-.52;
    box(1,x,top-.1,land,2.3,.2,1.06);box(3,x,top+2.87,land,2.65,.1,1.1);
    for(const k of [-1,1]){
     box(0,x+k*.92,(top+1.11)/2,land,.18,top-1.11,.18);
     box(1,x+k*1.09,top+1.07,land,.064,.064,1.06);
    }
   }
  }
  for(const k of [-1,1])box(0,x+k*.95,(deck+1.11)/2,-9.47,.23,deck-1.11,.24);
 }
 box(1,0,deck-.155,-9.34,span,.31,3.04);
 box(3,0,deck+2.9,-9.34,span+.4,.18,3.43);
 for(const s of [-1,1]){
  const z=-9.34+s*1.47;
  box(0,0,deck-.21,z,span,.37,.16);
  box(0,0,deck+2.67,z,span,.17,.16);
  const clear=s<0?span:width-2.25;
  box(4,0,deck+.47,z,clear,.88,.085);
  box(0,0,deck+1,z,clear,.08,.11);
  const bays=Math.ceil(clear/2.55),bay=clear/bays;
  for(let i=0;i<=bays;i++){
   const x=-clear/2+bay*i;
   box(0,x,deck+1.35,z,.11,2.72,.13);
   if(i<bays)box(0,x+bay/2,deck+1.74,z,.078,Math.hypot(1.64,bay),.08,0,(i%2?1:-1)*Math.atan2(bay,1.64));
  }
 }
 bins.forEach((parts,i)=>{
  if(!parts.length)return;
  const mesh=new T.Mesh(mergeGeometries(parts),palette[i]);
  mesh.castShadow=mesh.receiveShadow=true;g.add(mesh);
 });
 return g;
}
export function clearance(d,position){
 const {lo,hi}=operatingBounds(d,position);
 return {left:-7.35-platformShift+lo*pitch,right:7.35+platformShift+(hi-2)*pitch};
}
export function platformBridge(tile,d,position,visible){
 if(tile.bridge)tile.bridge.visible=false;
 if(!visible)return;
 const centers=platformCenters(nearestStation(position));
 const left=centers[0],right=centers.at(-1),width=right-left;
 if(width<4)return;
 const key=width.toFixed(2);
 if(!cache.has(key))cache.set(key,build(width));
 if(tile.bridgeKey!==key){
  if(tile.bridge)tile.p.remove(tile.bridge);
  tile.bridge=cache.get(key).clone();tile.p.add(tile.bridge);tile.bridgeKey=key;
 }
 tile.bridge.position.x=(left+right)/2;tile.bridge.visible=true;
}
