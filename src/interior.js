import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function fitInterior(group,block,mats){
 const steel=new T.MeshStandardMaterial({color:0xc3c9c9,metalness:.62,roughness:.26,emissive:0x252a2b});
 const lining=new T.MeshStandardMaterial({color:0xe6e0cd,roughness:.63,emissive:0x534f42});
 const seats=new T.MeshStandardMaterial({color:0x37658a,roughness:.54,emissive:0x0c2334});
 const fluorescent=new T.MeshBasicMaterial({color:0xfffdf4});
 const tubes=[];
 function tube(x,y,z,r,h,axis='y'){
  const g=new T.CylinderGeometry(r,r,h,12);
  if(axis==='z')g.rotateX(Math.PI/2);
  if(axis==='x')g.rotateZ(Math.PI/2);
  tubes.push(g.translate(x,y,z));
 }
 // Keep the whole vestibule clear from one open doorway to the other.
 const floor=new T.MeshStandardMaterial({color:0x777b78,roughness:.85});
 block(lining,3.52,3.56,17.15,2.91,.09,6.3);
 block(floor,3.54,1.125,17.15,3.03,.07,6.3);
 for(const z of [14,20.3]){
  block(lining,3.54,2.31,z,2.94,2.36,.075);

 }
 for(const z of [15.05,19.25]){
  block(lining,2.13,1.51,z,.1,.76,2.04);
  block(lining,2.13,3.21,z,.1,.75,2.04);
  block(lining,2.13,2.365,z-1.01,.1,1,.32);
  block(lining,2.13,2.365,z+1.01,.1,1,.32);
  for(const dz of [-.88,.88])block(steel,2.2,2.36,z+dz,.054,1.03,.045);
  for(const y of [1.88,2.84])block(steel,2.2,y,z,.06,.06,1.82);
  for(let i=0;i<6;i++)tube(2.225,1.96+i*.15,z,.012,1.78,'z');
  for(const x of [2.35,2.48,2.61,2.74])tube(x,3.02,z,.016,2.1,'z');
  for(const dz of [-.93,.93])tube(2.46,3,z+dz,.025,.64,'x');
  block(mats.wood,2.47,3.17,z,.4,.25,.67);
 }
 // Transverse bays: two facing three-place benches per side, no
 // seats in the cross-passage between the opposing doorways.
 for(const z of [14.12,15.91,18.39,20.18]){
  const dir=z===14.12||z===18.39?1:-1;
  for(const side of [-1,1]){
   const center=3.54+side*.885;
   block(steel,center,1.47,z+dir*.23,1.115,.08,.43);
   block(steel,center,1.89,z,1.115,.79,.055);
   for(let i=-1;i<=1;i++){
    const x=center+i*.369;
    block(seats,x,1.558,z+dir*.24,.361,.101,.445);
    block(seats,x,1.906,z+dir*.048,.361,.578,.075);
    block(seats,x,2.212,z+dir*.046,.34,.057,.074);
   }
   for(const off of [-.46,.46])tube(center+off,1.315,z+dir*.228,.028,.34);
   tube(center,2.296,z,.021,1.13,'x');
   tube(center-side*.555,1.927,z,.021,.74);
   if(z===15.91||z===18.39){
    tube(center-side*.555,2.34,z,.024,2.34);
    block(lining,center,1.89,z-dir*.05,1.1,.71,.054);
    block(steel,center,2.025,z-dir*.081,.8,.082,.021);
   }
  }
 }
 for(const z of [15.05,19.25]){
  for(const x of [4.41,4.54,4.67,4.8])tube(x,3.02,z,.016,2.06,'z');
  for(const dz of [-.93,.93])tube(4.61,3,z+dz,.023,.64,'x');
 }
 for(const side of [-1,1]){
  const x=3.54+side*1.45;
  for(const z of [16.03,18.27]){
   block(mats.purple,x,2.31,z,.12,2.4,.15);
   tube(x+side*.11,2.26,z,.028,2.16);
   tube(x-side*.13,2.26,z,.023,2.16);
  }
  block(lining,x,3.428,17.15,.13,.235,2.15);
  block(steel,x+side*.12,1.111,17.15,.46,.078,2.16);
  for(let i=0;i<4;i++)block(floor,x+side*(.055+.065*i),1.155,17.15,.018,.01,2.1);
  block(mats.yellow,x-side*.11,1.166,17.15,.055,.012,2.1);
  block(fluorescent,x-side*.04,3.305,17.15,.12,.052,2.06);
 }
 for(const z of [16.03,18.27])tube(3.41,2.32,z,.031,2.36);
 for(const x of [3.13,4.34]){
  tube(x,3.34,17.15,.03,5.77,'z');
  for(let z=14.55;z<20;z+=.43){
   tube(x,3.225,z,.013,.21);
   tubes.push(new T.TorusGeometry(.089,.012,8,24).rotateY(Math.PI/2).translate(x,3.045,z));
  }
 }
 for(const x of [2.95,3.79,4.67])block(fluorescent,x,3.49,17.15,.094,.038,5.7);

 // Mumbai local details: ceiling fans, grab loops, and route advertisements.
 const fanMetal=new T.MeshStandardMaterial({color:0x9ca4a6,metalness:.7,roughness:.24});
 const fanDark=new T.MeshStandardMaterial({color:0x303639,metalness:.55,roughness:.3});
 for(const z of [15.25,17.15,19.05]){
  const stem=new T.Mesh(new T.CylinderGeometry(.025,.025,.28,10),fanMetal);
  stem.position.set(3.54,3.31,z); group.add(stem);
  const hub=new T.Mesh(new T.CylinderGeometry(.12,.12,.055,16),fanDark);
  hub.rotation.x=Math.PI/2; hub.position.set(3.54,3.14,z); group.add(hub);
  for(let i=0;i<4;i++){
   const blade=new T.Mesh(new T.BoxGeometry(.07,.018,.47),fanMetal);
   blade.position.set(3.54+Math.cos(i*Math.PI/2)*.19,3.14,z+Math.sin(i*Math.PI/2)*.19);
   blade.rotation.y=i*Math.PI/2; group.add(blade);
  }
 }
 const handleMat=new T.MeshStandardMaterial({color:0xd4a72c,metalness:.35,roughness:.32});
 for(const z of [14.55,15.2,19.1,19.75]){
  for(const x of [3.18,3.52,3.86,4.2]){
   const strap=new T.Mesh(new T.CylinderGeometry(.009,.009,.22,8),handleMat);
   strap.position.set(x,3.28,z); group.add(strap);
   const loop=new T.Mesh(new T.TorusGeometry(.075,.014,8,16,Math.PI),handleMat);
   loop.rotation.x=Math.PI/2; loop.position.set(x,3.14,z); group.add(loop);
  }
 }
 const adMat=new T.MeshStandardMaterial({color:0xf0b323,roughness:.48,emissive:0x2a1e06});
 for(const z of [14.82,19.48]){
  for(const x of [2.22,4.86]){
   const ad=new T.Mesh(new T.BoxGeometry(.035,.46,.92),adMat);
   ad.position.set(x,2.83,z); group.add(ad);
   const stripe=new T.Mesh(new T.BoxGeometry(.041,.035,.7),new T.MeshBasicMaterial({color:0x7d2557}));
   stripe.position.set(x+(x<3?-.022:.022),2.88,z); group.add(stripe);
  }
 }

 group.add(new T.Mesh(mergeGeometries(tubes),steel));
 const lamp=new T.PointLight(0xe3f2ff,4.6,4.8);lamp.position.set(3.17,3.17,16.47);group.add(lamp);
 const map=document.createElement('canvas');map.width=1024;map.height=128;
 const c=map.getContext('2d');c.fillStyle='#fcf5df';c.fillRect(0,0,1024,128);
 c.fillStyle='#7d2557';c.fillRect(33,59,958,9);
 c.font='bold 22px Arial';c.textAlign='center';
 ['Churchgate','Dadar','Bandra','Andheri','Borivali','Virar','Palghar','Dahanu Rd'].forEach((s,i)=>{
  const x=75+i*125;c.beginPath();c.arc(x,64,12,0,Math.PI*2);c.fill();c.fillText(s,x,i%2?104:37);
 });
 const tex=new T.CanvasTexture(map);tex.colorSpace=T.SRGBColorSpace;
 const strip=new T.Mesh(new T.PlaneGeometry(3.5,.44),new T.MeshBasicMaterial({map:tex}));strip.rotation.y=Math.PI/2;strip.position.set(2.21,3.23,17.15);group.add(strip);
}
