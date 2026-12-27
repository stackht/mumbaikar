import {doorEdge} from './doors.js';
import * as T from 'three';
import {attachRunner} from './models.js';

// Pool the nearby commuters and keep each one on the same doorway while
// the coach crosses the view. Different models idle at different phases.
export function doorPassengers(scene,library){
 const slots=[],doors=[];
 const models=['worker','cricket','student','checker'];
 const clips=['weight shift','look around','phone idle'];
 let last=0,eyeX=0;
 return {
  begin(x){doors.length=0;eyeX=x},
  coach(template,pose,lane,car,near,train,boarding){
   const dx=eyeX-pose.position.x;
   const yaw=pose.rotation.y-(near?-Math.PI/2:Math.PI/2);
   const c=Math.cos(yaw),s=Math.sin(yaw);
   const facing=Math.sign(dx)||1;
   for(const side of [facing,-facing]){
    template.userData.doors.forEach((local,i)=>{
     if(boarding?.train===train&&boarding.car===car&&boarding.i===i&&boarding.side===side)return;
     const seed=Math.abs(car*7+lane*3+i+(train.number||0));
     // Stand beside the centre pole. Leave some vestibules open to see through.
     if(side!==facing&&seed%3!==0)return;
     const along=(near?1:-1)*local*pose.scale.x+(seed%2?.27:-.27);
     const z=pose.position.z+along*c-side*doorEdge*s;
     if(z>5||z< -48)return;
     const x=pose.position.x+side*doorEdge*c+along*s;
     const penalty=side===facing?0:Math.abs(dx)<1.85?0:16;
     doors.push({x,y:1.305+pose.position.y+side*pose.rotation.z*doorEdge,z,side,seed,yaw,
      key:[train.number??lane,car,i,side].join('/'),priority:Math.abs(z)+Math.abs(eyeX-x)*2+penalty});
    });
   }
  },
  flush(){
   const now=performance.now()*.001,dt=Math.min(.1,now-last);last=now;
   const bank=library();
   if(!bank.student)return;
   doors.sort((a,b)=>a.priority-b.priority);
   doors.length=Math.min(doors.length,22);
   const visible=new Set(doors.map(d=>d.key));
   for(const slot of slots)slot.g.visible=visible.has(slot.key);
   for(const d of doors){
    let slot=slots.find(s=>s.key===d.key)||slots.find(s=>!s.g.visible);
    if(!slot){
     const g=new T.Group(),src=bank[models[slots.length%4]]||bank.student;
     const actor=attachRunner(src,g,bank,{height:1.64+(slots.length%3)*.05,crowd:true});
     actor.play(clips[slots.length%3]);actor.mixer.update(slots.length*.52);
     scene.add(g);slot={g,actor};slots.push(slot);
    }
    slot.key=d.key;slot.g.visible=true;
    slot.g.position.set(d.x,d.y,d.z);
    slot.g.rotation.set(0,d.yaw-d.side*Math.PI/2+.18*(d.seed%3-1),.013*Math.sin(now*2+d.seed));
    slot.actor.mixer.update(dt);
   }
  }
 };
}
