import {localDoors,coachScale,treads,railEdge,railOffset} from './doors.js';
import {bodyWidth} from './spacing.js';
import {runningClip,groundGait} from './gait.js';
import * as THREE from 'three';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import buildEmu from './mumbai-emu.js';
export function createTrainTemplate(cab=false){
 const source=buildEmu(THREE,{unit:cab?'endCar':'middleCar',livery:cab?'alt':'std'},false);
 const batches=new Map();
 source.updateMatrixWorld(true);
 source.traverse(o=>{
   if(!o.isMesh||Array.isArray(o.material)||o.name==='interiorSeat')return;
   // The moving door leaves include trim and a false interior. Keep only
   // the fixed shell, jambs and actual vestibule behind both openings.
   if(o.parent.name.startsWith('door'))return;
   for(let p=o;p&&p!==source;p=p.parent){if(p.name.startsWith('pantograph'))return}
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();
   g.applyMatrix4(o.matrixWorld);const material=o.material;
   if(o.parent.name==='interior'){
    const colors={interiorWall:0xfff3da,interiorSeat:0x366390,interiorFloor:0x96948b,interiorGlass:0xb7d5df};
    material.color.setHex(colors[o.name]||0xbaafa2);
    material.emissive.copy(material.color).multiplyScalar(.48);
    material.side=THREE.DoubleSide;
   }
   if(!batches.has(material))batches.set(material,[]);
   batches.get(material).push(g);
 });
 const template=new THREE.Group();
 for(const [material,gs] of batches){
   const grouped=new Map();
   for(const g of gs){const key=Object.keys(g.attributes).sort().join(',');if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(g)}
   for(const group of grouped.values()){
     const geometry=mergeGeometries(group);if(!geometry)continue;
     const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;template.add(mesh);
   }
 }
 // Vestibule lights, stainless stanchions and overhead hand straps.
 const doors=localDoors(cab);
 template.userData.doors=doors;
 const bulbs=[],hardware=[],benches=[],steel=[];
 // Each bay sits between two door vestibules. The gangway stays open
 // down the centre and the rows face along the direction of travel.
 for(let i=1;i<doors.length;i++){
  const mid=(doors[i]+doors[i-1])/2;
  for(const side of [-1,1])for(const dir of [-1,1]){
   const z=side*.942,x=mid+dir*1.055;
   benches.push(new THREE.BoxGeometry(.43,.095,1.148).translate(x-dir*.224,1.659,z));
   benches.push(new THREE.BoxGeometry(.079,.618,1.148).translate(x,1.987,z));
   hardware.push(new THREE.BoxGeometry(.038,.045,1.17).translate(x,2.306,z));
   hardware.push(new THREE.BoxGeometry(.04,1.79,.04).translate(x,2.107,side*.36));
   for(const k of [-1,1]){
    hardware.push(new THREE.BoxGeometry(.05,.406,.043).translate(x-dir*.2,1.425,z+k*.481));
   }
  }
 }
 const seat=new THREE.Mesh(mergeGeometries(benches),new THREE.MeshStandardMaterial({color:0x35678f,roughness:.55,emissive:0x0b202f}));
 seat.name='transverseBays';template.add(seat);
 for(const x of doors){
  for(const sign of [-1,1]){
   const scaleZ=bodyWidth/3.295;
   for(const step of treads.slice(0,2)){
    steel.push(new THREE.BoxGeometry(1.12,.045,.19).translate(x,(step.y-.0225)/1.07,sign*step.x/scaleZ));
   }
   for(const end of [-1,1]){
    const post=x+end*railOffset/coachScale(cab);
    steel.push(new THREE.CylinderGeometry(.018,.018,1.34,8).translate(post,1.92,sign*railEdge/scaleZ));
    steel.push(new THREE.BoxGeometry(.024,.71,.052).translate(post,.87,sign*1.76));
    for(const y of [1.25,2.59])steel.push(new THREE.BoxGeometry(.04,.04,.2).translate(post,y,sign*1.62));
   }
   bulbs.push(new THREE.BoxGeometry(1.1,.034,.092).translate(x,3.034,sign*1.19));
   hardware.push(new THREE.CylinderGeometry(.021,.021,1.79,8).translate(x+sign*.53,2.12,sign*1.45));
   hardware.push(new THREE.BoxGeometry(1.21,.045,.2).translate(x,1.215,sign*1.55));
   for(const dx of [-.36,0,.36]){
    hardware.push(new THREE.BoxGeometry(.018,.185,.02).translate(x+dx,2.955,sign*.96));
    hardware.push(new THREE.TorusGeometry(.068,.012,5,12).translate(x+dx,2.81,sign*.96));
   }
  }
 }
 template.add(new THREE.Mesh(mergeGeometries(steel),new THREE.MeshStandardMaterial({color:0x76838c,roughness:.42,metalness:.52})));
 template.add(new THREE.Mesh(mergeGeometries(bulbs),new THREE.MeshBasicMaterial({color:0xfff8da})),
  new THREE.Mesh(mergeGeometries(hardware),new THREE.MeshStandardMaterial({color:0xbac4c6,metalness:.48,roughness:.36,emissive:0x383939})));
 // Coach-side destination boards and safety strips, visible from platforms and tracks.
 const boardMat=new THREE.MeshStandardMaterial({color:0x0a477b,roughness:.4,metalness:.18,emissive:0x03111d});
 const boardTrim=new THREE.MeshStandardMaterial({color:0xf2d14b,roughness:.35,metalness:.3});
 for(const side of [-1,1]){
  const board=new THREE.Mesh(new THREE.BoxGeometry(1.62,.26,.035),boardMat);
  board.position.set(0,2.72,side*1.525); template.add(board);
  const trim=new THREE.Mesh(new THREE.BoxGeometry(1.7,.035,.042),boardTrim);
  trim.position.set(0,2.88,side*1.53); template.add(trim);
  const lower=new THREE.Mesh(new THREE.BoxGeometry(1.7,.035,.042),boardTrim);
  lower.position.set(0,2.56,side*1.53); template.add(lower);
 }
 template.rotation.y=Math.PI/2;template.scale.set(coachScale(cab),1.07,bodyWidth/3.295);
 return template;
}
const models={student:'man-in-hoodie',worker:'woman-in-denim-jacket',cricket:'man-in-shorts-and-cap',checker:'man-in-flannel-shirt'};
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const animationSources=['a1-locomotion','a4-jumps-climbing','a11-action-death','a2-idles'];
export async function prepareRunners(){
 const result={};
 await Promise.all([...Object.entries(models),['aarav','indian-boy'],['inspector','inspector'],['vendor','prakash'],['kabir','kabir'],['meera','meera'],...animationSources.map(name=>[name,name])].map(async([id,name])=>{
  try{const gltf=await loader.loadAsync('/models/'+name+'.glb');if(['vendor','kabir','meera','inspector'].includes(id)){
   gltf.rig=id==='kabir'?'scan':'avatar';
   gltf.scene.traverse(o=>{if(o.isBone)o.name=o.name.replace(/_0[0-9]+$/,'')});
  }
  result[id]=gltf}catch(e){console.warn('Model unavailable',id,e)}
 }));
 return result;
}
const aliases={Spine2:'Chest',LeftArm:'UpperArm_L',RightArm:'UpperArm_R',LeftForeArm:'LowerArm_L',RightForeArm:'LowerArm_R',LeftHand:'Hand_L',RightHand:'Hand_R',LeftUpLeg:'UpperLeg_L',RightUpLeg:'UpperLeg_R',LeftLeg:'LowerLeg_L',RightLeg:'LowerLeg_R',LeftFoot:'Foot_L',RightFoot:'Foot_R',LeftToeBase:'Toe_L',RightToeBase:'Toe_R'};
// The avatar uses a bone-local Y axis along limbs. Transfer each rotation
// through the bind pose, excluding the gameplay holder and facing rotation.
function bindRotation(bone){
 const q=new THREE.Quaternion();
 while(bone?.isBone){q.premultiply(bone.quaternion);bone=bone.parent}
 return q.normalize();
}
function adaptClip(clip,root,source,avatar){
 const tracks=[];
 for(const track of clip.tracks){
  const dot=track.name.lastIndexOf('.');const boneName=track.name.slice(0,dot),property=track.name.slice(dot+1),name=avatar||root.userData.scan?boneName:aliases[boneName]||boneName;
  const target=root.getObjectByName(name);if(!target?.isBone)continue;
  if(property==='position'){
   if(name!=='Hips')continue;
   const sourceHip=source.scene.getObjectByName('Hips');
   const values=track.values.slice();
   for(let i=0;i<values.length;i+=3){
     values[i]=target.position.x;
     const offset=values[i+1]-(sourceHip?.position.y||.96);
     values[i+1]=target.position.y+(root.userData.scan?target.position.y/.961:1)*(clip.name.startsWith('Ladder')?0:clip.name==='Running Jump'?Math.min(0,offset):offset);
     values[i+2]=target.position.z;
   }
   tracks.push(new THREE.VectorKeyframeTrack(name+'.position',track.times,values));
  }else{
   const copy=track.clone();copy.name=name+'.'+property;
   if(avatar&&property==='quaternion'){
    const src=source.scene.getObjectByName(boneName);
    if(!src)continue;
    const left=bindRotation(target.parent).invert().multiply(bindRotation(src.parent));
    const right=bindRotation(src).invert().multiply(bindRotation(target));
    const q=new THREE.Quaternion();
    for(let i=0;i<copy.values.length;i+=4)
     q.fromArray(copy.values,i).premultiply(left).multiply(right).normalize().toArray(copy.values,i);
   }
   if(!avatar&&property==='quaternion'&&/^(Left|Right)(Arm|ForeArm|Hand)$/.test(boneName)){
    // Source arms are horizontal. Casual meshes have a 50 degree A-pose.
    const correction=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),(boneName.startsWith('Left')?1:-1)*(root.userData.scan?1.06:.873));
    const inverse=correction.clone().invert(),q=new THREE.Quaternion();
    for(let i=0;i<copy.values.length;i+=4){
     q.fromArray(copy.values,i);
     if(!/^(Left|Right)Arm$/.test(boneName))q.premultiply(inverse);
     q.multiply(correction).normalize().toArray(copy.values,i);
    }
   }
   tracks.push(copy);
  }
 }
 return new THREE.AnimationClip(clip.name,clip.duration,tracks);
}
export function attachRunner(model,parent,library={},options={}){
 const avatar=model===library.aarav||model.rig==='avatar';const root=clone(model.scene);root.userData.scan=model.rig==='scan';root.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(root,!!model.rig);
 const height=bounds.max.y-bounds.min.y;root.scale.setScalar((options.height||1.76)/height);
 root.position.y=-bounds.min.y*root.scale.y;root.rotation.y=Math.PI;
 root.traverse(o=>{if(o.isMesh){o.castShadow=!options.crowd;o.receiveShadow=true}});
 parent.add(root);
 const mixer=new THREE.AnimationMixer(root),clips={};
 for(const clip of model.animations)clips[clip.name.toLowerCase()]=mixer.clipAction(clip);
 for(const name of animationSources){
  const source=library[name];if(!source)continue;
  for(const clip of source.animations){
   if(!options.crowd&&(clip.name==='Sprint'||clip.name==='Jog')){
    const versions=clip.name==='Jog'?[['exhausted',1]]:[['sprint',0],['winded',.42]];
    for(const [label,effort] of versions){
     const gait=adaptClip(runningClip(clip,effort,label,!!options.inspector),root,source,avatar);
     if(gait.tracks.length)clips[label]=mixer.clipAction(gait);
    }
    continue;
   }
   if(options.crowd&&clip.name.startsWith('Ladder'))continue;
   if(!['Ladder Climb Down','Sprint','Run Slide','Running Jump','Brisk Walk','Phone Idle','Look Around','Weight Shift','Death Collapse'].includes(clip.name))continue;
   const adapted=adaptClip(clip,root,source,avatar);
   if(adapted.tracks.length)clips[clip.name.toLowerCase()]=mixer.clipAction(adapted);
  }
 }
 if(avatar||model.rig)clips.idle=clips['weight shift']||clips.avaturn_animation;
 let current,activeName;
 function play(name,duration){
  const a=clips[name]||clips.run||clips.idle;if(!a||a===current)return;
  const changingPace=groundGait(name)&&groundGait(activeName);
  const blend=changingPace?.32:groundGait(name)?.17:name==='run slide'?.065:.09;
  const resume=changingPace?current.time/current.getClip().duration*a.getClip().duration:groundGait(name)?a.time:0;
  if(current)current.fadeOut(blend);
  a.reset();a.time=resume;a.enabled=true;a.setEffectiveWeight(1);a.setEffectiveTimeScale(duration?a.getClip().duration/duration:1);
  const once=['ladder climb down','running jump','run slide','death collapse'].includes(name);
  a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);a.clampWhenFinished=once;a.fadeIn(blend).play();current=a;activeName=name;
 }
 play('idle');return {root,mixer,play,clips};
}

export function dressInspector(root){
 root.traverse(o=>{
  if(!o.isMesh)return;
  const swatch={Flannel_Red:0x202534,Denim:0x262935,Hair_Copper:0x211c1b,Leather_Brown:0x251d1a}[o.material.name];
  if(!swatch)return;
  o.material=o.material.clone();o.material.map=null;o.material.color.setHex(swatch);
 });
 const chest=root.getObjectByName('Chest')||root.getObjectByName('Spine2');
 if(!chest)return;
 const c=document.createElement('canvas');c.width=256;c.height=112;
 const ctx=c.getContext('2d');ctx.fillStyle='#151d2a';ctx.fillRect(0,0,256,112);
 ctx.strokeStyle=ctx.fillStyle='#efdb9e';ctx.lineWidth=5;ctx.strokeRect(3,3,250,106);
 ctx.font='bold 65px Arial';ctx.textAlign='center';ctx.fillText('T C',128,66);
 ctx.font='bold 19px Arial';ctx.fillText('WESTERN RAILWAY',128,95);
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
 const badge=new THREE.Mesh(new THREE.PlaneGeometry(.295,.129),new THREE.MeshStandardMaterial({map}));
 badge.position.set(0,.1,-.168);badge.rotation.y=Math.PI;if(chest.name==='Spine2'){badge.scale.setScalar(.39);badge.position.set(.075,.07,.136);badge.rotation.y=.22}chest.add(badge);
}
