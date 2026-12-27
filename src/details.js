import * as THREE from 'three';

function canvasMap(size,paint){
 const c=document.createElement('canvas');c.width=c.height=size;
 paint(c.getContext('2d'),size);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 tex.anisotropy=4;return tex;
}
const shadowMap=canvasMap(128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'#100e0cd9');g.addColorStop(.45,'#16140e80');g.addColorStop(1,'#00000000');
 c.fillStyle=g;c.fillRect(0,0,128,128);
});
const plane=new THREE.PlaneGeometry();
export function contact(parent,w,d,y){
 const shadow=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 shadow.rotation.x=-Math.PI/2;shadow.scale.set(w,d,1);shadow.position.y=y;
 parent.add(shadow);return shadow;
}
const face=canvasMap(256,c=>{
 c.fillStyle='#edbd61';c.fillRect(0,0,256,256);
 c.lineWidth=5;c.strokeStyle='#805425';
 for(const r of [105,115]){c.beginPath();c.arc(128,128,r,0,2*Math.PI);c.stroke()}
 c.fillStyle='#69431c';c.textAlign='center';c.font='bold 128px Arial';c.fillText('₹',128,164);
 c.font='bold 21px Arial';c.fillText('INDIA',128,195);
});
const stamp=new THREE.MeshStandardMaterial({map:face,bumpMap:face,bumpScale:.016,metalness:.6,roughness:.32});
const edge=new THREE.MeshStandardMaterial({color:0xd9a348,metalness:.75,roughness:.28});
const coin=new THREE.CylinderGeometry(.235,.235,.052,48);
export function token(g){
 const m=new THREE.Mesh(coin,[edge,stamp,stamp]);m.rotation.x=Math.PI/2;m.position.y=.72;g.add(m);
}
const stencil=new THREE.MeshStandardMaterial({map:canvasMap(256,c=>{
 c.fillStyle='#e3dcc3';c.fillRect(0,0,256,256);c.fillStyle='#242320';
 c.font='bold 54px Arial';c.fillText('WR  12',28,70);
 for(let x=20;x<236;x+=7)c.fillRect(x,100,(x%5)+1,74);
 c.font='bold 27px Arial';c.fillText('BCT   4021',40,215);
})});
export function crate(g,box,m){
 box(m.wood,0,.77,0,1.45,1.46,1.08,g);
 for(const x of [-.67,.67])box(m.rail,x,.77,0,.082,1.52,1.13,g);
 for(const y of [.1,.76,1.45])box(m.wood,0,y,.57,1.45,.11,.075,g);
 for(const x of [-.4,.4])box(m.dark,x,.77,0,.035,1.55,1.23,g);
 const label=new THREE.Mesh(plane,stencil);label.position.set(.12,1.14,.563);label.scale.set(.39,.32,1);g.add(label);
}
const pickups={};
export function pickup(g,type){
 if(!pickups[type]){
  const green=type==='stamina',color=green?'#45ffae':'#62ceff';
  const map=canvasMap(256,c=>{
   c.fillStyle='#0a252b';c.beginPath();c.arc(128,128,124,0,Math.PI*2);c.fill();
   c.strokeStyle=color;c.lineWidth=13;c.beginPath();c.arc(128,128,111,0,Math.PI*2);c.stroke();
   if(green){
    c.fillStyle=color;c.beginPath();
    for(const [x,y] of [[145,34],[69,144],[119,144],[99,224],[186,105],[134,105]])c.lineTo(x,y);
    c.fill();
   }else{
    c.lineWidth=34;c.strokeStyle='#ff5450';c.beginPath();c.moveTo(79,89);c.lineTo(79,143);
    c.arc(128,143,49,Math.PI,0,true);c.lineTo(177,89);c.stroke();
    c.fillStyle='#fff';for(const x of [62,160])c.fillRect(x,55,34,29);
   }
  });
  pickups[type]=new THREE.Mesh(new THREE.PlaneGeometry(.94,.94),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}));
 }
 const m=pickups[type].clone();m.position.y=.86;g.add(m);
}
