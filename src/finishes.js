import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const loader=new THREE.TextureLoader();
function texture(id,channel='Diffuse'){
 const t=loader.load('/surfaces/'+id+'_'+channel+'.jpg');
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;
 if(channel==='Diffuse')t.colorSpace=THREE.SRGBColorSpace;
 return t;
}
const panel=texture('metal_plate_02'),iron=texture('corrugated_iron_02');
const ribs=texture('corrugated_iron_02','nor_gl'),wear=texture('corrugated_iron_02','Rough');
const plateNormal=texture('metal_plate_02','nor_gl'),plateWear=texture('metal_plate_02','Rough');
const rust=texture('rusty_painted_metal');
export const wallFinish=texture('worn_plaster_wall');
// Second UV set follows a whole coach, independent of the tiled metal grain.
// Bake drainage, panel joints and shade under the vents once per template.
function coachWear(roof,details){
 const c=document.createElement('canvas');c.width=2048;c.height=384;
 const ctx=c.getContext('2d');
 let seed=roof?94021:93007;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const wash=ctx.createLinearGradient(0,0,0,c.height);
 for(const [stop,tone] of (roof?[[0,'#777'],[.21,'#ccc'],[.47,'#fafafa'],[.75,'#ddd'],[1,'#777']]:
 [[0,'#929292'],[.17,'#ddd'],[.52,'#fcfcfc'],[.85,'#eee'],[1,'#aaa']]))wash.addColorStop(stop,tone);
 ctx.fillStyle=wash;ctx.fillRect(0,0,c.width,c.height);
 for(let i=0;i<3800;i++){
  const x=random()*2048,y=random()*384;
  ctx.fillStyle='rgba(60,48,34,'+(.025+random()*.12)+')';
  if(roof)ctx.fillRect(x,y,random()*150,random()*2);
  else ctx.fillRect(x,y,random()*2,random()*59);
 }
 for(let x=26;x<2048;x+=roof?200:128){
  ctx.fillStyle='#44362a40';ctx.fillRect(x,0,2,384);
  ctx.fillStyle='#ffffff66';ctx.fillRect(x+2,0,1,384);
  for(let y=22;y<384;y+=28){
   ctx.fillStyle='#3d38337a';ctx.fillRect(x+5,y,2.4,2.4);
   ctx.fillStyle='#ffffffa0';ctx.fillRect(x+5,y+2,2.4,1);
  }
 }
 if(roof&&details){
  function shadow(x,z,w,h){
   ctx.save();ctx.translate((x/20.5+.5)*2048,(.5-z/3.295)*384);
   ctx.scale(w*100,h*116);
   const g=ctx.createRadialGradient(0,0,.31,0,0,.92);
   g.addColorStop(0,'#161410c0');g.addColorStop(1,'#382d1b00');
   ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  for(const x of [-6.2,-1,4.1,8.6])shadow(x,0,1.34,.85);
  for(const x of [-8,-3.6,1.8,6.6])for(const z of [-.81,.81])shadow(x,z,.78,.48);
 }
 const map=new THREE.CanvasTexture(c);map.anisotropy=8;map.channel=1;
 return map;
}
export function finishCoach(group,addDetails){
 const roofWear=coachWear(true,addDetails),enamel=coachWear(false,false);
 for(const part of group.children){
  const mat=part.material,key=mat.color.getHexString();
  if(key==='26323f'){mat.metalness=.59;mat.roughness=.18}
  if(!['c6c8c6','cfcdc8','ece9e4','c8c8c0','b4b6b3','e3e5e6','a68fd4','c4c8cb','cf2430','f47a1c'].includes(key))continue;
  const roof=key==='c6c8c6'||key==='cfcdc8';
  const {position,normal}=part.geometry.attributes,uv=[],uv1=[];
  for(let i=0;i<position.count;i++){
   const y=position.getY(i),z=position.getZ(i);
   uv1.push(.5+position.getX(i)/(addDetails?20.5:21.65),roof?.5+z/3.295:y/3.87);
   uv.push((Math.abs(normal.getY(i))>.52?z:y)/2.7,position.getX(i)/3.5);
  }
  part.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  part.geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(uv1,2));
  mat.aoMap=roof?roofWear:enamel;mat.aoMapIntensity=1;
  if(roof){
   mat.color.setRGB(2.06,2.09,2.12);mat.map=iron;mat.normalMap=ribs;
   mat.normalScale.set(.85,.85);mat.roughnessMap=wear;mat.roughness=.94;mat.metalness=.24;
  }else{
   mat.map=enamel;mat.aoMapIntensity=.25;
   mat.normalMap=plateNormal;mat.normalScale.set(.09,.09);
   mat.roughnessMap=plateWear;mat.roughness=.79;mat.metalness=.24;
  }
 }
 if(!addDetails)return;
 // Geometry here is in the coach's longitudinal frame before arcade scaling.
 const ducts=[],frames=[],seams=[];
 function plate(parts,x,y,z,l,h,w){parts.push(new THREE.BoxGeometry(l,h,w).translate(x,y,z))}
 for(const side of [-1,1]){
  for(const z of [.53,.61,.69,.77,.85]){
   plate(seams,0,3.858-(z-.52)*.115,side*z,19.85,.022,.025);
  }
  for(const x of [-8,-3.6,1.8,6.6]){
   plate(frames,x,3.825,.81*side,.58,.044,.33);
   plate(ducts,x,3.855,.81*side,.48,.057,.29);
   for(let k=-3;k<=3;k++)plate(seams,x+.06*k,3.891,.81*side,.024,.021,.28);
  }
 }
 for(const x of [-6.2,-1,4.1,8.6]){
  plate(frames,x,3.865,0,1.23,.035,.68);
  plate(ducts,x,3.885,0,1.12,.04,.59);
  for(let i=-7;i<=7;i++)plate(seams,x+i*.071,3.915,0,.031,.026,.58);
 }
 for(const x of [-9.7,-4.9,.2,5.2,9.7])plate(frames,x,3.876,0,.041,.015,1.08);
 for(const [parts,material] of [
  [frames,new THREE.MeshStandardMaterial({map:panel,normalMap:plateNormal,roughnessMap:plateWear,metalness:.35})],
  [seams,new THREE.MeshStandardMaterial({color:0x99978e,roughness:.4,metalness:.55})],
  [ducts,new THREE.MeshStandardMaterial({color:0x252625,roughness:.84})]
 ])group.add(new THREE.Mesh(mergeGeometries(parts),material));
}
export function stationFinish(mats){
 mats.rail.map=panel;mats.rail.color.setRGB(1.6,1.65,1.75);mats.rail.normalMap=plateNormal;
 mats.blue.normalMap=ribs;mats.blue.roughnessMap=wear;
 mats.dark.bumpMap=rust;mats.dark.bumpScale=.018;
 mats.concrete.map=wallFinish;mats.concrete.color.setRGB(1.18,1.22,1.35);
}
