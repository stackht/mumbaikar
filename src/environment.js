import * as THREE from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {attachRunner} from './models.js';
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const assetNames=['auto-rickshaw','indian-state-transport-bus','taxi-01','hatchback-01','indian-apartment-building','indian-village-house','indian-market-shop-row','coconut-palm','mangrove-tree','bus-stand','indian-tea-stall','indian-railway-station'];
const assets={};
export async function loadScenery(){
 await Promise.all(assetNames.map(async name=>{try{const data=await loader.loadAsync('/models/'+name+'.glb');assets[name]=data.scene}catch(error){console.warn('Scenery unavailable:',name)}}));
 return assets;
}
const geo=new THREE.BoxGeometry(1,1,1);
const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
const asphalt=mat(0x414447),kerb=mat(0xa29d94),white=mat(0xdacfc4),yellow=mat(0xcda043),brass=mat(0x8e7a48),black=mat(0x2a2e2f),rail=mat(0x6c7075,.48),green=mat(0x7b874e),earth=mat(0x907b57),red=mat(0x8e4136);
const steelBench=mat(0x52606a,.42),binMat=mat(0x27634e,.56);
function box(group,material,x,y,z,w,h,d){const m=new THREE.Mesh(geo,material);m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=true;group.add(m);return m}
function place(group,name,x,y,z,height,angle=0){
 const source=assets[name];if(!source)return null;
 const model=source.clone(true);model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 if(!Number.isFinite(size.y)||size.y<=0)return null;
 const factor=height/size.y,container=new THREE.Group();container.position.set(x,y,z);container.rotation.y=angle;
 model.scale.multiplyScalar(factor);model.position.sub(new THREE.Vector3(center.x*factor,bounds.min.y*factor,center.z*factor));
 model.traverse(o=>{if(o.isMesh){o.receiveShadow=true;o.castShadow=false}});
 container.add(model);group.add(container);return container;
}
function label(text,sub='',bg='#172d35',fg='#ffebbf'){
 const c=document.createElement('canvas');c.width=512;c.height=160;const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,512,160);ctx.strokeStyle=fg;ctx.lineWidth=4;ctx.strokeRect(5,5,502,150);ctx.fillStyle=fg;ctx.textAlign='center';ctx.font='bold 54px Arial';ctx.fillText(text,256,sub?70:100,475);if(sub){ctx.font='bold 28px Arial';ctx.fillText(sub,256,125,470)}const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return new THREE.MeshBasicMaterial({map:tex})
}
const boards=new Map();
function destinationLabel(service,name='Churchgate'){
 const key=service+name;
 if(!boards.has(key))boards.set(key,label(name.toUpperCase(),service.toUpperCase()+'  •  LOCAL','#181a15','#ffb544'));
 return boards.get(key);
}
const stallLabel=label('चहा • नाश्ता','TEA  •  SNACKS','#d7c08b','#34261c'),numberLabel=label('2','PLATFORM','#244879','#fff9e8'),exitLabel=label('बाहेर जाण्याचा मार्ग','EXIT  →','#234d67','#fff');
export function createStreet(tile){
 const root=new THREE.Group();tile.p.add(root);
 const urban=new THREE.Group(),country=new THREE.Group();root.add(urban,country);
 const traffic=[];
 for(const side of [-1,1]){
  const x=side*15.8;
  box(urban,asphalt,x,.025,0,6.6,.1,24);
  for(let z=-10;z<12;z+=4)box(urban,white,x,.085,z,.11,.025,1.8);
  for(const d of [-1,1]){
   box(urban,kerb,x+d*3.6,.12,0,.65,.2,24);
   box(urban,white,x+d*3.16,.085,0,.09,.025,24);
  }
  for(let z=-9;z<=9;z+=9){box(urban,rail,side*19.5,2.4,z,.09,4.8,.09);box(urban,rail,side*18.9,4.65,z,1.35,.08,.08);box(urban,white,side*18.25,4.59,z,.34,.13,.23)}
  box(country,earth,side*20,-.09,0,25,.13,24);
  for(let z=-9;z<12;z+=6){box(country,green,side*21,.03,z,22,.08,3.6)}
  for(const [name,z,h] of [['coconut-palm',-8,7.8],['mangrove-tree',6,4.9]]){
   place(urban,name,side*11.8,0,z,h,side*.4);const seed=tile.index*7+side*3+z;
   place(country,name,side*(14+2*Math.cos(seed)),0,z,h*(1+.23*Math.sin(seed)),seed);
   if(name==='mangrove-tree')place(country,name,side*(20+Math.sin(seed)*3),0,z-9,6.4+Math.cos(seed),-seed);
  }
  place(urban,'indian-apartment-building',side*24,0,-6,13+((tile.index+2)%4)*2,side>0?-Math.PI/2:Math.PI/2);
  place(urban,'indian-market-shop-row',side*24,0,6,5.5,side>0?-Math.PI/2:Math.PI/2);
  place(country,'indian-village-house',side*23,0,5,4.8,side*Math.PI/2);
  const choices=['auto-rickshaw','indian-state-transport-bus','taxi-01','hatchback-01'];
  for(let i=0;i<2;i++){
   const name=choices[(tile.index+i+(side>0?1:0))%choices.length];const size=name.includes('bus')?3.1:name.includes('rickshaw')?1.8:1.55;
   const direction=i===0?1:-1;const car=place(urban,name,x+(i===0?1.5:-1.5),.12,-5+i*9,size,direction===1?0:Math.PI);
   if(car)traffic.push({car,origin:-5+i*9,direction,speed:3.4+(tile.index%4)*1.4});
  }
  if(tile.index%3===0)place(urban,'bus-stand',side*20.5,.12,1,2.5,side*Math.PI/2);
 }
 const platformProps=new THREE.Group();tile.stationParts.add(platformProps);
 for(const side of [-1,1]){
  const x=side*8.2;
  for(const z of [-8,4]){
   box(platformProps,rail,x,1.59,z,.42,.11,1.95);
   box(platformProps,rail,x+side*.12,1.86,z,.09,.47,1.95);
   for(const d of [-1,1])box(platformProps,black,x,1.29,z+d*.7,.10,.42,.10);
   box(platformProps,rail,x+side*.15,2.74,z,.09,3.2,.09);
  }
  const led=box(platformProps,destinationLabel('slow'),side*7.1,4.7,-7,2.5,.56,.10);
  led.name='service-indicator';
  box(platformProps,numberLabel,side*8,4.48,5,.52,.58,.12);
  box(platformProps,exitLabel,side*8,4.55,10,1.95,.55,.12);
  box(platformProps,red,side*8.6,1.55,-1,.35,.85,.38);
  box(platformProps,brass,side*8.55,2.14,-1,.39,.12,.4);
  // Platform furniture: long metal benches and compact waste bins.
  for(const z of [-5.2,2.2,7.1]){
   box(platformProps,steelBench,side*8.05,1.62,z,1.55,.12,.42);
   box(platformProps,steelBench,side*8.05,1.96,z,1.42,.58,.06);
   box(platformProps,steelBench,side*7.62,1.34,z, .08,.62,.08);
   box(platformProps,steelBench,side*8.48,1.34,z, .08,.62,.08);
  }
  for(const z of [-2.8,4.8]){
   const bin=box(platformProps,binMat,side*7.42,1.73,z,.28,.48,.28);
   bin.rotation.y=.15;
  }
 }
 place(platformProps,'indian-railway-station',-12,0,5,4.1,Math.PI/2);const stall=place(platformProps,'indian-tea-stall',-8.65,1.1,-1,2.4,Math.PI/2);
 if(!stall){box(platformProps,kerb,-8.4,1.58,-1,1.05,.95,2.1);box(platformProps,red,-8.4,3.05,-1,1.45,.16,2.45);box(platformProps,stallLabel,-7.84,2.63,-1,.06,.47,2.05)}
 return {root,country,urban,traffic,platformProps};
}
export function updateStreet(street,kind,service,clock,stationVisible,destination){
 const rural=['rural','river','creek'].includes(kind);
 street.urban.visible=!rural;street.country.visible=rural;
 street.platformProps.visible=stationVisible;
 for(const v of street.traffic)v.car.position.z=((v.origin+v.direction*v.speed*clock+120000)%24+24)%24-12;
 for(const m of street.platformProps.children)if(m.name==='service-indicator')m.material=destinationLabel(service,destination);
}
export function createCrowd(tile,bank){
 const models=['student','worker','cricket','checker'];const crowd=[];
 const group=new THREE.Group();tile.stationParts.add(group);
 for(let i=0;i<8;i++){
  const id=models[(i+tile.index)%models.length];if(!bank[id])continue;
  const holder=new THREE.Group();group.add(holder);const side=i%2===0?-1:1;
  const x=side*(6.6+(i%3)*.48),origin=-10+(i%4)*5.3;
  const runner=attachRunner(bank[id],holder,bank,{crowd:true,height:1.58+(i%4)*.065});
  const walking=i%3!==0;runner.play(walking?'walk':i%2?'phone idle':'look around');
  runner.mixer.update((i*.217)%1);holder.position.set(x,1.11,origin);holder.rotation.y=walking?(i%2?0:Math.PI):side*Math.PI/2;
  crowd.push({holder,runner,origin,x,walking,direction:i%2?1:-1,speed:.72+(i%3)*.24});
 }
 return {group,crowd};
}
export function updateCrowd(c,dt,clock,dense,visible){
 c.group.visible=visible;if(!visible)return;
 for(let i=0;i<c.crowd.length;i++){
  const p=c.crowd[i];p.holder.visible=dense||i<4;if(!p.holder.visible)continue;
  if(p.walking){const v=(p.origin+12+clock*p.speed*p.direction+40000)%40;
   const phase=v*Math.PI/20;
   p.holder.position.z=9.5*Math.sin(phase);
   p.holder.position.x=p.x+.26*Math.cos(phase);
   p.holder.rotation.y=Math.atan2(.26*Math.sin(phase)*p.direction,-9.5*Math.cos(phase)*p.direction);
   p.runner.mixer.timeScale=.48+.7*p.speed*Math.abs(Math.cos(phase));}
  const gesture=Math.sin(clock*(1.1+(i%3)*.27)+i)*.12;
  const hand=p.runner.root.getObjectByName('RightArm')||p.runner.root.getObjectByName('UpperArm_R');
  const head=p.runner.root.getObjectByName('Head');
  if(!p.walking&&hand)hand.rotation.z=gesture-(i%2?.08:0);
  if(!p.walking&&head)head.rotation.y=gesture*.45;
  p.runner.mixer.update(dt);
 }
}

