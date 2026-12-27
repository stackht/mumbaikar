import {Vector3,Quaternion} from 'three';
import {treads,railEdge,railOffset,doorEdge,stance} from './doors.js';
import {railY} from './track.js';

const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
const pos=o=>o.getWorldPosition(new Vector3());
function aim(bone,child,target,weight){
 const origin=pos(bone),axis=pos(child).sub(origin).normalize();
 const delta=new Quaternion().setFromUnitVectors(axis,target.clone().sub(origin).normalize());
 const parent=bone.parent.getWorldQuaternion(new Quaternion());
 const local=parent.clone().invert().multiply(delta).multiply(parent).multiply(bone.quaternion);
 bone.quaternion.slerp(local,weight);
}
// Solve a shoulder/elbow or hip/knee chain using the actual rig's segment lengths.
function place([upper,lower,end],target,pole,weight,flat=false){
 if(!upper||!lower||!end||weight<=0)return;
 const a=pos(upper),b=pos(lower),c=pos(end),ab=a.distanceTo(b),bc=b.distanceTo(c);
 const direction=target.clone().sub(a),length=Math.min(direction.length(),ab+bc-.001);
 if(length<.001)return;
 direction.normalize();
 const along=(ab*ab-bc*bc+length*length)/(2*length);
 pole.addScaledVector(direction,-pole.dot(direction)).normalize();
 const bend=a.addScaledVector(direction,along).addScaledVector(pole,Math.sqrt(Math.max(0,ab*ab-along*along)));
 const rotation=flat&&end.getWorldQuaternion(new Quaternion());
 aim(upper,lower,bend,weight);aim(lower,end,target,weight);
 if(flat)end.quaternion.slerp(lower.getWorldQuaternion(new Quaternion()).invert().multiply(rotation),weight);
}
const rigs=new WeakMap();
function limbs(root){
 if(!rigs.has(root))rigs.set(root,['Left','Right'].map(side=>{
  const bone=(name,alias)=>root.getObjectByName(side+name)||root.getObjectByName(alias+'_'+side[0]);
  return {arm:[bone('Arm','UpperArm'),bone('ForeArm','LowerArm'),bone('Hand','Hand')],
   leg:[bone('UpLeg','UpperLeg'),bone('Leg','LowerLeg'),bone('Foot','Foot')]};
 }));
 return rigs.get(root);
}
export function poseDoor(root,b){
 if(!b?.door||b.phase==='drop'||!b.grip)return;
 const {door,side,turn,grip,climb}=b;
 const point=(x,y,z)=>new Vector3(side*(x-doorEdge),y,z).applyAxisAngle(new Vector3(0,1,0),door.yaw).add(new Vector3(door.x,0,0));
 const rig=limbs(root),near=side===-1?1:0;
 const post=railOffset-stance;
 // Reach low first, pull up, then change hands during the outward pivot.
 const height=1.79+.71*smooth(climb);
 place(rig[near].arm,point(railEdge+.05,height,post),new Vector3(side*.55,-1,.45),grip*(1-smooth(turn/.46)));
 place(rig[1-near].arm,point(railEdge+.065,2.48,post+.045),new Vector3(side*.66,-1,.35),smooth((turn-.46)/.54));
 if(turn>=1)return;
 const levels=[{x:doorEdge+.62,y:railY},...treads];
 for(let leg=0;leg<2;leg++){
  const first=leg===0;
  const z=first?.105:-.105;
  const step=i=>point(levels[i].x,levels[i].y+.10,z);
  const lift=(from,to,t)=>{
   const f=smooth(t);
   const foot=step(from).lerp(step(to),f);
   foot.y+=.14*Math.sin(Math.PI*f);
   return foot;
  };
  const foot=first?(climb<.56?lift(0,1,climb/.17):lift(1,3,(climb-.56)/.21)):
    (climb<.82?lift(0,2,(climb-.27)/.21):lift(2,3,(climb-.82)/.18));
  place(rig[first?near:1-near].leg,foot,new Vector3(-side,0,z),grip*(1-smooth(turn*3)),true);
 }
}
