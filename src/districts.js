import {wallFinish} from './finishes.js';
import * as THREE from 'three';
import route from './route-map.json' with {type:'json'};
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';


// Local track frame. The runner faces south, so west is screen right.
const cube=new THREE.BoxGeometry();
const cache=new Map();
const facade=new THREE.MeshStandardMaterial({vertexColors:true,map:wallFinish,color:new THREE.Color(3,3.45,4),roughness:.88});
const asphalt=new THREE.MeshStandardMaterial({color:0x464647});
function district(index){
 if(cache.has(index))return cache.get(index);
 const area=route[index],group=new THREE.Group(),walls=[],streets=[];
 const temp=new THREE.Object3D();
 function strip(x,y,z,w,h,d,angle){
  temp.position.set(x,y,z);temp.scale.set(w,h,d);temp.rotation.y=angle;temp.updateMatrix();
  streets.push(temp.matrix.clone());
 }
 const palette=[0xb5ab99,0xc1b5a0,0x9a998d,0xc5b29c,0x98897b];
 for(const [j,[height,points]] of area.buildings.entries()){
  const h=height?height*.58:3+(j*17%11)*(index<8?.34:1.34);
  const path=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x+Math.sign(x)*20,-z)));
  const g=new THREE.ExtrudeGeometry(path,{depth:h,bevelEnabled:false}).rotateX(-Math.PI/2);
  const {uv,position,normal}=g.attributes;
  for(let k=0;k<uv.count;k++)uv.setXY(k,(Math.abs(normal.getX(k))>.6?position.getZ(k):position.getX(k))/5,position.getY(k)/5);
  const colors=[],color=new THREE.Color(palette[j%5]);
  for(let n=0;n<g.attributes.position.count;n++)colors.push(...color.toArray());
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));walls.push(g);
  // Recessed glazing rows along the actual perimeter.
  for(let k=0;k<points.length;k++){
   let [x,z]=points[k],[u,v]=points[(k+1)%points.length];
   const len=Math.hypot(x-u,z-v);
   if(len<2||Math.abs(x)>63)continue;
   for(let y=1.5;y<h-.5;y+=2.25){
    strip((x+u)/2+Math.sign(x)*20,y,(z+v)/2,len*.87,.82,.09,Math.atan2(z-v,u-x));
   }
  }
 }
 for(const road of area.roads)for(let k=1;k<road.length;k++){
  const [x,z]=road[k-1],[u,v]=road[k];
  if(x*u<=0||Math.abs(x)>100||Math.abs(z)>106||Math.abs(v)>106)continue;
  strip((u+x)/2+Math.sign(x)*20,0,(z+v)/2,Math.hypot(u-x,v-z)+.3,.04,2.2,Math.atan2(z-v,u-x));
 }
 if(walls.length)group.add(new THREE.Mesh(mergeGeometries(walls),facade));
 if(streets.length){
  const instances=new THREE.InstancedMesh(cube,asphalt,streets.length);
  streets.forEach((m,i)=>instances.setMatrixAt(i,m));group.add(instances);
 }
 cache.set(index,group);
 return group;
}
import {journey} from './network.js';
import {markers,stationAt} from './route.js';
export function updateDistricts(scene,position){
 for(const g of cache.values())g.visible=false;
 const center=stationAt(position);
 for(let i=center;i<=Math.min(center+1,route.length-1);i++){
  if(journey[i]?.line!==0)continue;
  const g=district(i);
  if(!g.parent)scene.add(g);
  g.visible=true;g.position.z=position-markers[i];
 }
}
