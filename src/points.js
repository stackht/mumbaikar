import {trackView,platformBetween} from './platforms.js';
import * as T from 'three';
import {turnouts,turnoutX,split,trainX,destination} from './junctions.js';
import {activeService} from './network.js';
import {operatingBounds,includesLane} from './dispatch.js';
import {contactY,wireOffset} from './railway-props.js';

export function pointsRenderer(scene,materials,metal){
 const unit=new T.BoxGeometry(),matrix=new T.Object3D(),root=new T.Group();
 scene.add(root);
 const panels=new Map(),tags=[];
 function pool(mat,capacity){
  const mesh=new T.InstancedMesh(unit,mat,capacity);
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.count=0;mesh.receiveShadow=true;root.add(mesh);return mesh;
 }
 const tracks=pool(metal,1536),ties=pool(materials.wood,2688),beds=pool(materials.ground,840),wire=pool(materials.dark,840);
 function bar(mesh,x,y,z,w,h,d,yaw){
  if(mesh.count>=mesh.instanceMatrix.count)return;
  matrix.position.set(x,y,z);matrix.rotation.y=yaw;matrix.scale.set(w,h,d);
  matrix.updateMatrix();mesh.setMatrixAt(mesh.count++,matrix.matrix);
 }
 function segment(eye,a,b,x,y,branch){
  x=trackView(x,a);y=trackView(y,b);
  const l=Math.hypot(x-y,b-a),yaw=Math.atan2(x-y,b-a),mid=(x+y)/2,z=eye-(a+b)/2;
  if(l<.01||Math.abs(mid)>46)return;
  for(const side of [-1,1]){
   const off=.72*side;
   bar(tracks,mid+off*Math.cos(yaw),.183,z-off*Math.sin(yaw),.102,.115,l+.025,yaw);
  }
  if(branch)bar(beds,mid,-.034,z,3.38,.105,l+.02,yaw);
  const count=Math.max(1,Math.round(l/.8));
  for(let k=0;k<count;k++){
   const t=(k+.5)/count;
   bar(ties,x+(y-x)*t,.065,eye-a-(b-a)*t,2.48,.112,.21,yaw);
  }
  bar(wire,mid+wireOffset,contactY,z,.023,.023,l+.02,yaw);
 }
 function board(t,x,z,n){
  const title=(t.stock==='vande'?'VANDE BHARAT':t.stock?'EXPRESS':t.service.toUpperCase())+'  •  '+destination(t).toUpperCase();
  if(!panels.has(title)){
   const c=document.createElement('canvas');c.width=512;c.height=80;
   const ctx=c.getContext('2d');ctx.fillStyle='#101718';ctx.fillRect(0,0,512,80);
   ctx.font='bold 39px Arial';ctx.textAlign='center';ctx.fillStyle='#ffbf4a';ctx.fillText(title,256,54,486);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
   panels.set(title,new T.MeshBasicMaterial({map,toneMapped:false}));
  }
  if(!tags[n]){tags[n]=new T.Mesh(new T.PlaneGeometry(2.78,.435),panels.get(title));root.add(tags[n])}
  const tag=tags[n];tag.visible=true;tag.material=panels.get(title);
  tag.rotation.y=0;tag.position.set(x,3.55,z+.42);
 }
 return function render(d,eye){
  root.visible=!!d;if(!d)return;
  for(const mesh of [tracks,ties,beds,wire])mesh.count=0;
  tags.forEach(tag=>tag.visible=false);
  let n=0;
  const switches=new Set(),branches=new Set();
  for(const s of turnouts(activeService)){
   if(s.start>eye+204)break;
   if(s.end<eye-24||platformBetween(s.from,s.to,s.start,s.end,d.base))continue;
   const bounds=operatingBounds(d,s.center);
   if(includesLane(bounds,s.from)&&includesLane(bounds,s.to))switches.add(s);
  }
  for(const t of d.trains){
   if(!t.routed)continue;
   if(t.switch)switches.add(t.switch);
   const tail=t.position-t.cars*12,z=eye-tail;
   if(z<0&&z>-125&&Math.abs(trainX(t,tail))<30)board(t,trackView(trainX(t,tail),tail),z,n++);
   if(t.plan===activeService)continue;
   const key=t.lane+'/'+t.plan.id;
   if(branches.has(key))continue;
   branches.add(key);
   const {at}=split(activeService,t.plan);
   for(let a=Math.max(at,Math.floor((eye-24)/4)*4);a<eye+198;a+=4){
    const x=trainX(t,a),y=trainX(t,a+4);
    if(Math.abs(x)>46)break;
    segment(eye,a,a+4,x,y,true);
   }
  }
  for(const s of switches){
   for(let j=1;j<s.shape.length;j++){
    const a=s.shape[j-1][0],b=s.shape[j][0];
    segment(eye,a,b,turnoutX(s,a),turnoutX(s,b),false);
   }
  }
  for(const mesh of [tracks,ties,beds,wire])mesh.instanceMatrix.needsUpdate=true;
 };
}
