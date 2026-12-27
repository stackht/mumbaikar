import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
export function createPost(renderer,scene,camera){
 const composer=new EffectComposer(renderer);
 composer.addPass(new RenderPass(scene,camera));
 const glow=new UnrealBloomPass(new THREE.Vector2(innerWidth/2,innerHeight/2),.055,.14,1.5);
 composer.addPass(glow);
 composer.addPass(new OutputPass());
 composer.addPass(new SMAAPass());
 return {
  weather(kind){glow.enabled=kind==="night"},
  resize(){composer.setPixelRatio(renderer.getPixelRatio());composer.setSize(innerWidth,innerHeight)},
  render(){
   const compactMobile=innerWidth<750&&renderer.getPixelRatio()<1.15;
   if(compactMobile)renderer.render(scene,camera);else composer.render();
  }
 };
}
// A single batch for the distant buildings. Only occupied windows light up.
export function skyline(scene){
 const facade=document.createElement('canvas'),light=document.createElement('canvas');
 for(const c of [facade,light]){c.width=128;c.height=256}
 const walls=facade.getContext('2d'),windows=light.getContext('2d');
 walls.fillStyle='#dfdcd4';walls.fillRect(0,0,128,256);
 windows.fillStyle='#000';windows.fillRect(0,0,128,256);
 for(let j=0;j<12;j++)for(let i=0;i<6;i++){
  const x=6+i*21,y=6+j*21;
  walls.fillStyle='#989794';walls.fillRect(0,y+14,128,2);
  walls.fillStyle=(j+i)%4?'#596570':'#94a0a2';walls.fillRect(x,y,12,11);
  if(Math.sin(i*129+j*87)>0.63){
   windows.fillStyle=(i+j)%3?'#efb96b':'#ffdfae';windows.fillRect(x,y,12,11);
  }
 }
 const map=new THREE.CanvasTexture(facade),emissiveMap=new THREE.CanvasTexture(light);
 map.colorSpace=emissiveMap.colorSpace=THREE.SRGBColorSpace;
 const material=new THREE.MeshLambertMaterial({map,emissiveMap,emissive:0xffe3bf,emissiveIntensity:0});
 const city=new THREE.InstancedMesh(new THREE.BoxGeometry(),material,180);
 const m=new THREE.Object3D(),colors=[0xb8a991,0x8f9aa0,0xc4b7a4,0x7f8c93,0x8193a8];
 for(let i=0;i<180;i++){
  const h=5+(i*37%17),side=i%2?1:-1;
  m.position.set(side*(48+i*29%45),h/2-.5,30-(i*53%230));
  m.scale.set(6+i%5,h,6+i%7);m.updateMatrix();
  city.setMatrixAt(i,m.matrix);city.setColorAt(i,new THREE.Color(colors[i%5]));
 }
 scene.add(city);
 return material;
}
