import {trackView} from './platforms.js';
import {trainX,heading} from './junctions.js';
import {passengerCoach} from './intercity.js';
import {widthScale} from './spacing.js';
import {visibleCars} from './dispatch.js';
import {doorPassengers} from './passengers.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {railY,roofY,rampLength} from './track.js';

function slope(){
 const group=new THREE.Group();
 const bins=[[],[],[]];
 function plate(i,x,y,z,w,h,d){
  bins[i].push(new THREE.BoxGeometry(w,h,d).translate(x,y,z));
 }
 const rise=roofY-railY,length=Math.hypot(rampLength,rise);
 plate(0,0,-.105,0,2.86,.2,length);
 for(const side of [-1,1]){
  plate(1,side*1.34,.05,0,.15,.12,length);
  plate(2,side*1.17,.006,0,.13,.015,length);
 }
 for(let z=-length/2+.2;z<length/2;z+=.49)plate(2,0,.018,z,2.18,.035,.075);
 for(let z=-5;z<=5;z+=2.5)for(const side of [-1,1]){
  bins[1].push(new THREE.BoxGeometry(.84,.025,.17).rotateY(-side*.55).translate(side*.34,.05,z));
 }
 // A level tongue bridges the sloping cab nose to the first roof panel.
 const angle=Math.atan2(rise,rampLength);
 function bracket(bin,x,y,z,w,h,d){
  const g=new THREE.BoxGeometry(w,h,d).translate(x,y+rise/2,z-rampLength/2);
  bins[bin].push(g.rotateX(-angle));
 }
 bracket(0,0,-.079,-.99,2.75,.158,2.1);
 for(const side of [-1,1]){
  const x=side*1.16;
  bracket(2,x,-.21,-1.58,.24,.44,.79);
  bracket(1,x,.013,-1.03,.11,.026,2);
  bracket(0,x,-.59,-.94,.115,.11,2.35);
  bracket(0,x,-.32,-.18,.13,.65,.17);
  for(const z of [-1.8,-1.36,-.24])bracket(2,x,.037,z,.076,.04,.076);
  const hinge=new THREE.CylinderGeometry(.107,.107,.42,16).rotateZ(Math.PI/2);
  bins[2].push(hinge.translate(x,rise/2-.072,-rampLength/2).rotateX(-angle));
 }
 const materials=[new THREE.MeshStandardMaterial({color:0x53606a,metalness:.5}),new THREE.MeshStandardMaterial({color:0xffb721,emissive:0x664309}),new THREE.MeshStandardMaterial({color:0xb3b7b4})];
 bins.forEach((gs,i)=>{const mesh=new THREE.Mesh(mergeGeometries(gs),materials[i]);mesh.receiveShadow=true;group.add(mesh)});
 group.rotation.x=Math.atan2(rise,rampLength);
 return group;
}
function batch(scene,source,count){
 const parts=source.children.map(part=>{
  part.updateMatrix();
  const mesh=new THREE.InstancedMesh(part.geometry,part.material,count);
  mesh.receiveShadow=true;mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(mesh);
  return {mesh,matrix:part.matrix};
 });
 const matrix=new THREE.Matrix4();
 let used=0;
 return {
  place(pose){
   pose.updateMatrix();
   for(const b of parts)b.mesh.setMatrixAt(used,matrix.multiplyMatrices(pose.matrix,b.matrix));
   used++;
  },
  flush(){
   for(const b of parts){b.mesh.count=used;b.mesh.instanceMatrix.needsUpdate=true}
   used=0;
  }
 };
}
export function coachPose(distance,lane,z){
 // Suspension response is visual only. It follows travel distance and lane
 // curvature without changing the train's actual route velocity.
 const phase=distance*.39+lane*3+z*.08;
 const roll=Math.sin(phase),bounce=Math.sin(phase*1.7+lane)*.5;
 return {lift:.018*roll+.006*bounce,tilt:.010*roll};
}
export function fleet(scene,template,cab,library){
 const riders=library?doorPassengers(scene,library):null;
 const ramp=slope(),regular=batch(scene,template,180),ends=batch(scene,cab,84),inclines=batch(scene,ramp,52);
 const express={};
 for(const kind of ['passenger','vande'])express[kind]=[batch(scene,passengerCoach(kind,false),160),batch(scene,passengerCoach(kind,true),52)];
 const pose=new THREE.Object3D();
 return (distance,stride,plan,sideDistance=stride,passing,eyeX=0,dispatch)=>{
  const eye=(dispatch?.base||0)+distance;
  const view=(t,p)=>dispatch?trackView(trainX(t,p),p):trainX(t,p);
  const angle=(t,p)=>dispatch?Math.atan2(view(t,p-10)-view(t,p+10),20):heading(t,p);
  if(dispatch&&!dispatch.opening)eyeX=trackView(eyeX,eye);
  riders?.begin(eyeX);
  const opening=dispatch?.opening;
  const rows=dispatch?dispatch.trains:[0,1,2].map(lane=>({lane,cars:9,position:90.7,routed:true}));
  for(const train of rows){
   const {lane,cars}=train;

   for(const {car,z} of visibleCars(train,(dispatch?.base||0)+distance,opening?125:25)){
    const center=(dispatch?.base||0)+distance-z;
    const x=view(train,center),yaw=angle(train,center);
    if(Math.abs(x-eyeX)>58)continue;
    const near=car===0&&!!dispatch;
    const end=near||car===cars-1;
    const kind=near&&train.ramp?'ramp':'roof';
    const {lift,tilt}=coachPose(distance,lane,z);
    pose.position.set(x,lift,z);
    pose.rotation.set(0,(near?-Math.PI/2:Math.PI/2)+yaw,tilt,'ZXY');
    if(train.stock){
     pose.scale.setScalar(1);
     express[train.stock][+end].place(pose);
     continue;
    }
    pose.scale.copy(end?cab.scale:template.scale);
    (end?ends:regular).place(pose);
    if(riders&&Math.abs(z)<60)riders.coach(end?cab:template,pose,lane,car,near,train,dispatch?.boarding);
    if(kind==='ramp'){
     ramp.scale.x=widthScale;
     ramp.rotation.set(Math.atan2(roofY-railY,rampLength),angle(train,center-12-rampLength/2),tilt,'YXZ');
     ramp.position.set(view(train,center-12-rampLength/2)-tilt*(roofY+railY)/2,lift+(roofY+railY)/2,z+12+rampLength/2);
     inclines.place(ramp);
    }
   }
  }
  for(const pair of Object.values(express))for(const pool of pair)pool.flush();
  regular.flush();ends.flush();inclines.flush();riders?.flush(distance);
 };
}
