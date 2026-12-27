import {trackView} from './platforms.js';
import {difficulty,rampSpeed} from './speeds.js';
import {gaitFor} from './gait.js';
import {newEnergy,updateEnergy,collectPower,hasMagnet} from './energy.js';
import {leaderboard} from './league.js';
import {stationSignal} from './signals.js';
import {openingTime,entranceLead} from './path.js';
import {newPursuit,advancePursuit,impact} from './pursuit.js';
import {commuters} from './commuters.js';
import {openingStage,openingFrame,openingDuration} from './opening.js';
import {roofSound} from './roof-sound.js';
import {finishCoach,stationFinish} from './finishes.js';
import {railwayProps,nextCoachPair,obstacles,clearsObstacle,contactY,wireOffset,wireRadius,followWire} from './railway-props.js';
import {contact,token,pickup} from './details.js';
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js';
import {poseDoor} from './doorPose.js';
import {boardDoor,doorTarget,clearExit,leaveDoor,dropTime} from './doors.js';
import {available,blockedByPlatform,dispatch,stepDispatch,trainStops,scheduledStop,operatingBounds,includesLane,enterTrack,laneX as trackX,halfLength} from './dispatch.js';
import {laneAt,underfoot,moveFeet,airTime,roofY} from './track.js';
import {cadenceScale,jumpSpeed} from './motion.js';
import {fleet,coachPose} from './fleet.js';
import {updateDistricts} from './districts.js';
import * as THREE from 'three';
import './style.css';
import {createPost,skyline} from './post.js';
import {announceStation,stopAnnouncement,pauseAnnouncement,resumeAnnouncement} from './announcements.js';
import {loadScenery,createStreet,updateStreet,createCrowd,updateCrowd} from './environment.js';
import {pointsRenderer} from './points.js';
import {departure,land,advanceOpening} from './departure.js';
import {platformBridge} from './concourse.js';
import {roadAt,initialService,trainX,heading,destination,branchOffset} from './junctions.js';
import {roads,places,lines,journey,followService} from './network.js';
import {bendWorld,addTracks,showTracks} from './corridor.js';
import {stationDetails as westernDetails,createStationFeature} from './stations.js';
import {dressInspector,createTrainTemplate,prepareRunners,attachRunner} from './models.js';
import {enhanceMaterials} from './visuals.js';
import {setupMap} from './rail-map.js';
const $=id=>document.getElementById(id);
setupMap(()=>run);
const westernNames=['Dahanu Road','Vangaon','Boisar','Umroli','Palghar','Kelva Road','Saphale','Vaitarna','Virar','Nalasopara','Vasai Road','Naigaon','Bhayandar','Mira Road','Dahisar','Borivali','Kandivali','Malad','Goregaon','Ram Mandir','Jogeshwari','Andheri','Vile Parle','Santacruz','Khar Road','Bandra','Mahim','Matunga Road','Dadar','Prabhadevi','Lower Parel','Mahalaxmi','Mumbai Central','Grant Road','Charni Road','Marine Lines','Churchgate'];
let stations=westernNames,stationDetails=westernDetails;
$("allStations").replaceChildren(...stations.map((station)=>{const node=document.createElement("span");node.textContent=station;return node}));
const fastStops=new Set(['Dahanu Road','Boisar','Palghar','Virar','Vasai Road','Bhayandar','Borivali','Andheri','Bandra','Dadar','Mumbai Central','Churchgate']);
const profiles={vendor:{name:'Prakash',departure:18,story:'Deliver the lunch orders. Run 500 metres on foot.',power:'Chai break · refill stamina',type:'tea',goal:500,color:0x156957},student:{name:'Aarav',departure:0,story:'Late for college. Collect 30 coins to save your canteen fund.',power:'Canteen rush · coin magnet',type:'magnet',goal:30,color:0xe39e39},worker:{name:'Meera',departure:8,story:'Make your morning meeting. Survive 3 station segments.',power:'Office shield · absorb a hit',type:'shield',goal:3,color:0x527e94},cricket:{name:'Kabir',departure:15,story:'Get to practice. Jump over 10 obstacles.',power:'Powerplay · high jump',type:'jump',goal:10,color:0x307b9a}};
const read=()=>{try{return JSON.parse(localStorage.getItem('mumbaikar-v1'))||{}}catch{return {}}};
const save=Object.assign({best:0,bank:0,unlocked:0,day:'',daily:0},read());
const persist=()=>{try{localStorage.setItem('mumbaikar-v1',JSON.stringify(save))}catch{}};
const date=new Date().toLocaleDateString('en-CA');if(save.day!==date){save.day=date;save.daily=0;persist()}
let service='slow',weather='sun',profile=profiles.student,mode='menu',run,muted=false,clock=0;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(63,innerWidth/innerHeight,.1,260);
const renderer=new THREE.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
const post=createPost(renderer,scene,camera),skylineMaterial=skyline(scene);
const stripLight=new THREE.MeshBasicMaterial({color:0xeae5ce});
const hemi=new THREE.HemisphereLight(0xb6dafa,0x78644b,2);scene.add(hemi);const sunlight=new THREE.DirectionalLight(0xffd1a0,3);sunlight.position.set(23,23,-6);sunlight.castShadow=true;sunlight.shadow.normalBias=.025;sunlight.shadow.bias=-.00018;sunlight.shadow.mapSize.set(2048,2048);Object.assign(sunlight.shadow.camera,{left:-18,right:18,top:35,bottom:-18,near:.5,far:75});sunlight.target.position.set(0,0,-12);scene.add(sunlight,sunlight.target);
function material(color,roughness=.75,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
const mats={ground:material(0x514f43),steel:material(0xadb3b5,.36,.65),dark:material(0x292b2e),purple:material(0x713f81,.48),cream:material(0xe2d7c2),yellow:material(0xf0c94a),rail:material(0x6b6e6b,.3,.8),concrete:material(0x827d70),blue:material(0x487b94),glass:material(0x21383d,.2,.5),wood:material(0x74513c),green:material(0x536b38),gold:material(0xffbf2d,.25,.7),red:material(0xb73c36),white:material(0xf3e6d0),skin:material(0xc18d64),hair:material(0x211b18),pants:material(0x293e4a)};
const textures=enhanceMaterials(mats);let sky;
new HDRLoader().load('/day.hdr',map=>{
 map.mapping=THREE.EquirectangularReflectionMapping;sky=map;
 scene.environment=map;atmosphere();
});
const boxGeo=new THREE.BoxGeometry(1,1,1),cylGeo=new THREE.CylinderGeometry(1,1,1,10),sphereGeo=new THREE.SphereGeometry(1,24,16);
function mesh(g,mat,x,y,z,sx,sy,sz,parent=scene){const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m}
const box=(mat,x,y,z,sx,sy,sz,p)=>mesh(boxGeo,mat,x,y,z,sx,sy,sz,p);
const cyl=(mat,x,y,z,sx,sy,sz,p)=>mesh(cylGeo,mat,x,y,z,sx,sy,sz,p);
const ball=(mat,x,y,z,sx,sy,sz,p)=>mesh(sphereGeo,mat,x,y,z,sx,sy,sz,p);
function signTexture(text,sub){
 const c=document.createElement('canvas');c.width=1024;c.height=256;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#063580';ctx.fillRect(0,0,1024,256);
 ctx.strokeStyle='#f5faff';ctx.lineWidth=6;ctx.strokeRect(10,10,1004,236);
 ctx.fillStyle='#fff';ctx.textAlign='center';
 ctx.font='bold 88px "Nirmala UI", Arial, sans-serif';ctx.fillText(sub.split('  •  ')[0],512,109,946);
 ctx.font='bold 94px Arial, sans-serif';ctx.fillText(text,512,212,952);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
const westernSigns=stations.map((s,i)=>new THREE.MeshBasicMaterial({map:signTexture(s.toUpperCase(),stationDetails[i].marathi+'  •  '+stationDetails[i].code)}));
let signMats=westernSigns;
const extraSigns=new Map();
function planRun(start,roll){
 followService(initialService(start,roll));
 updateRouteSigns(journey);
 bendWorld(null);drawPoints(null);
 for(const t of tiles){showTracks(t,null);if(t.bridge)t.bridge.visible=false;for(const roof of t.roofs)roof.visible=true}
}
function updateRouteSigns(steps){
 for(const t of tiles)t.featureIndex=-1;
 stations=steps.map(({code,line},i)=>line===0?westernNames[i]:places[code][2]);
 stationDetails=steps.map(({code,line,transfer},i)=>{
  if(line===0)return westernDetails[i];
  const hub=transfer!=null||['KYN','CSMT','CLA','TNA','PNVL','DIVA','NEU','VSH'].includes(code);
  return {code,marathi:places[code][3],kind:hub?'hub':places[code][0]>45000?'rural':'suburb',scale:hub?4:2,platforms:hub?6:2};
 });
 signMats=stationDetails.map(({code,marathi},i)=>{
  if(steps[i].line===0)return westernSigns[i];
  if(!extraSigns.has(code))extraSigns.set(code,new THREE.MeshBasicMaterial({map:signTexture(stations[i].toUpperCase(),[marathi,code].filter(Boolean).join('  •  '))}));
  return extraSigns.get(code);
 });
}
const laneX=[0,1,2].map(trackX), tiles=[],tileLength=24,tileCount=9;
let seed=Math.random()*4294967296>>>0;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const trainTemplate=createTrainTemplate(),cabTemplate=createTrainTemplate(true);
finishCoach(trainTemplate,true);finishCoach(cabTemplate,false);stationFinish(mats);
const runnerBank={};
const drawTrains=fleet(scene,trainTemplate,cabTemplate,()=>runnerBank);
drawTrains(0,0);
function person(color,z){
 const g=new THREE.Group(),shirt=material(color),limbs=[];
 scene.add(g);g.position.set(0,4.13,z);
 ball(shirt,0,1.1,0,.24,.36,.16,g);
 ball(mats.skin,0,1.55,0,.15,.19,.15,g);
 ball(mats.hair,0,1.67,0,.158,.105,.16,g);
 function segment(parent,x,y,mat,len,w){
  const group=new THREE.Group();parent.add(group);group.position.set(x,y,0);
  cyl(mat,0,-len/2,0,w,len,w,group);return group;
 }
 for(const side of [-1,1]){
  const leg=segment(g,side*.11,.84,mats.pants,.4,.09),arm=segment(g,side*.24,1.33,shirt,.3,.068);
  const knee=segment(leg,0,-.4,mats.pants,.38,.08),elbow=segment(arm,0,-.3,mats.skin,.3,.06);
  box(mats.dark,0,-.38,-.06,.16,.11,.28,knee);
  limbs.push({leg,arm,knee,elbow});
 }
 return {g,shirt,limbs};
}
const player=person(profile.color,0),checker=person(0x212433,2.1);
player.g.scale.setScalar(1.14);checker.g.visible=false;
const footprint=contact(scene,1.08,1.4,4.16),tcShadow=contact(scene,1.04,1.32,4.16);
const bag=box(material(0x3c342d),0,1.1,.185,.34,.45,.19,player.g);
let playerModel,checkerModel,selectedRunner='student';
function applyRunner(id){
 selectedRunner=id;const model=runnerBank[({student:'aarav',worker:'meera',cricket:'kabir',vendor:'vendor'})[id]]||runnerBank[id]||(id==='vendor'&&runnerBank.student);if(!model)return;
 if(playerModel){player.g.remove(playerModel.root);playerModel.mixer.stopAllAction()}
 for(const c of player.g.children)c.visible=false;
 playerModel=attachRunner(model,player.g,runnerBank);
}
prepareRunners().then(models=>{
 $('loading').hidden=true;
 Object.assign(runnerBank,models);applyRunner(selectedRunner);
 if(runnerBank.inspector||runnerBank.checker){
  for(const c of checker.g.children)c.visible=false;
  checkerModel=attachRunner(runnerBank.inspector||runnerBank.checker,checker.g,runnerBank,{height:1.88,inspector:true});
  dressInspector(checkerModel.root);
 }
 for(const t of tiles)t.crowd=createCrowd(t,runnerBank);
});

const equipment=railwayProps(mats);
const signals=Array.from(roads,()=>stationSignal(scene,equipment.signal));
function showSignal(state){for(const signal of signals)signal(state)}
function drawSignals(){
 const p=run.dispatch.base+run.distance;
 const index=nearestStation(p+48);
 const where=markers[index],bounds=operatingBounds(run.dispatch,where);
 for(const lane of roads){
  const stopped=run.dispatch.trains.find(t=>t.routed&&roadAt(t,t.position)===lane&&t.wait>0&&Math.abs(t.position-p)<110);
  const z=stopped?p-stopped.position-stopped.dir*(halfLength(stopped)+3):p-where-51;
  signals[lane-roads[0]](includesLane(bounds,lane)&&z>=-193&&z<10?{z,lane,x:trackView(trackX(lane),p-z),red:!!stopped,dir:stopped?.dir??1}:null);
 }
}
const ballast=material(0xaaa397,.95);
ballast.map=mats.ground.map.clone();ballast.map.repeat.set(1,7);ballast.map.needsUpdate=true;
ballast.bumpMap=ballast.map;ballast.bumpScale=.075;
const railHead=material(0xbebdb9,.27,.7);
const drawPoints=pointsRenderer(scene,mats,railHead);
const copper=new THREE.MeshStandardMaterial({color:0x57392b,metalness:.55,roughness:.46});
function tile(index){const p=new THREE.Group();scene.add(p);box(mats.ground,0,-.35,0,260,.6,tileLength,p);const core=[];
for(const x of laneX){
 const track=new THREE.Group();p.add(track);core.push(track);
box(ballast,0,-.033,0,3.48,.12,24,track);for(const s of [-1,1])box(mats.rail,s*.72,.16,0,.09,.11,tileLength,track);for(let j=-11.6;j<12;j+=.8)box(mats.wood,0,.06,j,2.46,.115,.22,track);
 for(const side of [-1,1]){
  box(railHead,side*.72,.22,0,.105,.025,24,track);
  box(mats.dark,side*.72,.124,0,.18,.028,24,track);
  for(let j=-11.6;j<12;j+=.8)box(mats.dark,side*.72,.131,j,.32,.046,.13,track);
 }}
const stationParts=new THREE.Group();p.add(stationParts);for(const side of [-1,1]){const x=side*7.35;box(mats.concrete,x,.58,0,5.34,1.05,24,stationParts);for(const edge of [-1,1])box(mats.yellow,x+edge*2.49,1.13,0,.16,.05,24,stationParts);box(mats.blue,x,5.35,0,5.22,.19,24,stationParts);
 for(let k=-9;k<=9;k+=6)box(stripLight,side*6.23,5.22,k,.095,.045,3.7,stationParts);
 for(let z=-10;z<=10;z+=5){box(mats.dark,side*8.4,3.15,z,.18,4,.18,stationParts);box(mats.cream,side*8.4,5.13,z,1.7,.17,.13,stationParts);}}
const sign=box(signMats[0],-7,3.6,-5,3.5,.88,.1,stationParts);const signRight=box(signMats[0],7,3.6,4,3.5,.88,.1,stationParts);box(mats.dark,7,2.2,4,.16,2.5,.16,stationParts);box(mats.dark,-7,2.2,-5,.16,2.5,.16,stationParts);
const lines=new THREE.Group();p.add(lines);
const messenger=contactY+.61,beam=messenger+.37,top=beam+.49;
const poles=new THREE.Group();p.add(poles);for(const side of [-1,1]){
 box(mats.concrete,side*5.05,top/2,-10,.17,top,.17,poles);
 box(mats.rail,side*4.35,top-.12,-10,1.42,.10,.12,poles);
 for(const dx of [-.48,0,.48])box(mats.cream,side*4.35+dx,top+.02,-10,.08,.14,.08,poles);
 box(mats.dark,side*4.35,top-.42,-10,.07,.62,.07,poles);
}
// Low boundary fencing sits outside the playable rails and gives the corridor
// a clear railway edge without becoming a runner obstacle.
for(const side of [-1,1]){
 const fenceX=side*10.1;
 for(let z=-11;z<12;z+=2.2){
  box(mats.concrete,fenceX,.62,z,.08,1.24,.08,poles);
  box(mats.rail,fenceX,.98,z,.08,.06,2.15,poles);
  box(mats.rail,fenceX,.42,z,.08,.05,2.15,poles);
 }
}
const span=new THREE.Group();p.add(span);
box(mats.rail,0,top,-10,12.2,.10,.14,span);
for(let x=-5.7;x<5.9;x+=.55){const a=box(mats.rail,x,beam+.24,-10,.045,.53,.05,span);a.rotation.z=.65}
box(mats.rail,0,beam,-10,12.2,.09,.14,span);
for(const x of laneX){
 const line=wireOffset;
 const wire=new THREE.Group();lines.add(wire);core[laneX.indexOf(x)].userData.wire=wire;
 box(copper,line,contactY,0,2*wireRadius,2*wireRadius,tileLength,wire);
 box(copper,line,messenger,0,.019,.019,tileLength,wire);
 for(let z=-10;z<12;z+=6)box(copper,line,(contactY+messenger)/2,z,.013,messenger-contactY,.013,wire);
 box(mats.rail,line,messenger+.175,-10,.05,.35,.05,wire);
 for(let k=0;k<4;k++)box(mats.dark,line,messenger+.045+k*.072,-10,.15,.039,.13,wire);
}
p.position.z=-index*tileLength;return {p,poles,span,core,extra:addTracks(p,ballast,mats.wood,railHead),lines,stationParts,sign,signRight,index,feature:null,featureIndex:-1}}
for(let i=0;i<tileCount;i++)tiles.push(tile(i));loadScenery().then(()=>{for(const t of tiles)t.street=createStreet(t)});
// Batch repeated static geometry by material and shape to keep draw calls low.
function batchStatic(parent, excluded){
  const batches=new Map();parent.updateMatrixWorld(true);
  for(const child of [...parent.children]){
    if(!child.isMesh||excluded.has(child))continue;
    const key=child.geometry.uuid+child.material.uuid;
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key).push(child);
  }
  for(const members of batches.values()){
    if(members.length<2)continue;
    const first=members[0], inst=new THREE.InstancedMesh(first.geometry,first.material,members.length);
    members.forEach((m,i)=>{m.updateMatrix();inst.setMatrixAt(i,m.matrix);parent.remove(m)});
    inst.receiveShadow=true;inst.castShadow=parent!==scene&&first.material!==mats.ground;inst.instanceMatrix.needsUpdate=true;parent.add(inst);
  }
}
for(const t of tiles){batchStatic(t.p,new Set());batchStatic(t.span,new Set());for(const part of t.core){batchStatic(part,new Set());batchStatic(part.userData.wire,new Set())}t.roofs=[];for(const side of [-1,1]){
 const platform=new THREE.Group();platform.position.x=side*7.35;t.stationParts.add(platform);
 for(const part of [...t.stationParts.children])if(part.isMesh&&Math.sign(part.position.x)===side){
  part.position.x-=platform.position.x;platform.add(part);
 }
 const roof=new THREE.Group();platform.add(roof);t.roofs.push(roof);
 for(const m of [...platform.children])if(m.isMesh&&m.position.y>1.2)roof.add(m);
 batchStatic(roof,new Set([t.sign,t.signRight]));
}showTracks(t,null);}
const items=[];
function makeItem(type,lane,z){
 const surface=underfoot(run,lane,-z);
 if(equipment[type]&&surface.kind!=='roof')return;
 if(!equipment[type]&&surface.kind==='track'&&surface.ahead==='front')return;
 const g=new THREE.Group();scene.add(g);g.position.set(trackX(lane),surface.y+.02,z);
 if(type==='coin'){token(g)}
 else if(type==='stamina'||type==='magnet')pickup(g,type);
 else if(equipment[type])g.add(equipment[type].clone());
 else{ball(mats.blue,0,.75,0,.35,.35,.35,g);ball(mats.white,0,.75,.29,.13,.13,.09,g)}if(type!=='coin'&&type!=='boost')g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 const train=surface.train;
 items.push({g,type,lane,train,anchor:run.dispatch.base+run.distance-z-(train?.position??0),passed:false})}
const rainGeo=new THREE.BufferGeometry(),rainCount=900,rainArray=new Float32Array(rainCount*6);for(let i=0;i<rainCount;i++){let b=i*6;rainArray[b]=rand()*36-18;rainArray[b+1]=rand()*18;rainArray[b+2]=-rand()*65+8;rainArray[b+3]=rainArray[b]-.12;rainArray[b+4]=rainArray[b+1]-.75;rainArray[b+5]=rainArray[b+2]+.12}rainGeo.setAttribute('position',new THREE.BufferAttribute(rainArray,3));const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0xb9d2df,transparent:true,opacity:.4}));scene.add(rain);rain.visible=false;
function atmosphere(){
 const night=weather==='night',wet=weather==='rain';document.body.dataset.sky=weather;
 const haze=new THREE.Color(night?0x192939:wet?0x85919b:0xbfc7cb);
 scene.background=sky&&!night?sky:haze;
 post.weather(weather);
 skylineMaterial.emissiveIntensity=night?.62:wet?.035:0;
 stripLight.color.set(night?0xffe2ad:wet?0xd8ddcf:0xb7bdba);
 scene.backgroundIntensity=wet?.43:.78;scene.backgroundBlurriness=wet?.34:.035;
 scene.environmentIntensity=night?.11:wet?.30:.39;
 scene.fog=new THREE.FogExp2(haze,wet?.016:night?.012:.0078);
 sunlight.color.set(night?0xa7beee:wet?0xd7e3e9:0xffebcf);
 sunlight.intensity=night?.54:wet?.94:2.42;
 hemi.intensity=night?.73:wet?1.22:1.05;
 rain.visible=wet;mats.steel.roughness=wet?.19:.44;
 renderer.toneMappingExposure=night?1.16:wet?.99:.93;
}
atmosphere();
function setQuality(){
 const mobile=innerWidth<750||matchMedia('(pointer:coarse)').matches;
 const compact=innerWidth<430||innerHeight<700;
 const memory=navigator.deviceMemory||4;
 const highMobile=mobile&&memory>=4;
 const selectedQuality=localStorage.getItem('mumbaikar-quality')||'auto';
 const high=selectedQuality==='high'||(selectedQuality==='auto'&&highMobile);
 const pixelCap=mobile?(high?(compact?1.05:1.25):(compact?.9:1.08)):selectedQuality==='balanced'?1.25:1.5;
 renderer.setPixelRatio(Math.min(devicePixelRatio,pixelCap));
 renderer.shadowMap.enabled=!mobile||high;
 renderer.shadowMap.autoUpdate=true;
 renderer.shadowMap.type=high?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;
 sunlight.shadow.mapSize.set(high?1024:2048,high?1024:2048);
 renderer.outputColorSpace=THREE.SRGBColorSpace;
 post.resize();
}
setQuality();
const qualityControl=$('qualityControl'),qualitySelect=$('quality');
qualitySelect.value=localStorage.getItem('mumbaikar-quality')||'auto';
qualityControl.hidden=false;
qualitySelect.onchange=()=>{localStorage.setItem('mumbaikar-quality',qualitySelect.value);setQuality()};
const league=leaderboard();
function refresh(){league.select(selectedRunner); $('best').textContent=save.best.toLocaleString();$('bank').textContent=save.bank;$('daily').textContent=save.daily>=60?'Completed · 50 bonus coins earned':save.daily+' / 60 coins today';$('story').textContent=profile.story+'  '+profile.power}
refresh();
$('characters').onclick=e=>{const b=e.target.closest('button[data-runner]');if(!b)return;profile=profiles[b.dataset.runner];applyRunner(b.dataset.runner);player.shirt.color.set(profile.color);$('characters').querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));refresh()};
function randomizeJourney(){
  service=['slow','fast','ac'][Math.floor(rand()*3)];
  weather=['sun','sun','sun','rain','night'][Math.floor(rand()*5)];
  const outfits=[profile.color,0x404b3c,0xe6e4da];
  player.shirt.color.set(outfits[Math.floor(rand()*outfits.length)]);
  bag.visible=!playerModel&&rand()>.5;
  mats.purple.color.set(service==='ac'?0x4192ad:0x713f81);for(const mat of trainTemplate.children.map(x=>x.material)){if(!mat.userData.baseColor)mat.userData.baseColor=mat.color?.getHexString();if(mat.userData.baseColor==='a68fd4')mat.color.set(service==='ac'?0x468ba9:0xa68fd4)}
  atmosphere();
}const music=new Audio('/audio/background.mp3');music.loop=true;music.volume=.36;
const memeClips=import.meta.glob('/public/audio/memes/*.mp3',{eager:true,query:'?url',import:'default'});
let activeMeme=null;
function voiceReaction(kind,index){
 if(muted)return;
 const key='/public/audio/memes/'+kind+'-'+(index+1)+'.mp3';
 const fallback='/public/audio/memes/'+kind+'-1.mp3';
 const url=memeClips[key]||memeClips[fallback];if(!url)return;
 if(activeMeme)activeMeme.pause();
 activeMeme=new Audio(url);activeMeme.volume=.85;activeMeme.play().catch(()=>{});
}const rolling=new Audio('/audio/rolling.mp3');rolling.loop=true;rolling.preservesPitch=false;
function startMusic(){if(!muted){music.play().catch(()=>{});rolling.play().catch(()=>{})}}
function stopMusic(){music.pause();rolling.pause()}
const powerFx=new THREE.Group();scene.add(powerFx);
const shieldFx=new THREE.Mesh(new THREE.SphereGeometry(1.05,32,20),new THREE.MeshBasicMaterial({color:0x55cfff,transparent:true,opacity:.23,wireframe:true}));
const magnetFx=new THREE.Group();
for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.7+i*.34,.032,8,64),new THREE.MeshBasicMaterial({color:0xffca40,transparent:true,opacity:.8-i*.17}));ring.rotation.x=Math.PI/2;ring.position.y=.3+i*.22;magnetFx.add(ring)}
const jumpFx=new THREE.Group();
for(let i=0;i<12;i++){const spark=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),new THREE.MeshBasicMaterial({color:0x8ee8ff}));spark.position.set(Math.cos(i*Math.PI/6)*.8,-.2,Math.sin(i*Math.PI/6)*.8);jumpFx.add(spark)}
powerFx.add(shieldFx,magnetFx,jumpFx);powerFx.visible=false;
function updatePowerFx(){
 const active=mode==='play'&&run&&(run.power>0||run.shield>0||run.energy.magnet>0);
 powerFx.visible=!!active;if(!active)return;
 powerFx.position.copy(player.g.position);powerFx.position.y+=.8;
 shieldFx.visible=profile.type==='shield'&&run.shield>0;
 magnetFx.visible=hasMagnet(run,profile.type);
 jumpFx.visible=profile.type==='jump'&&run.power>0;
 magnetFx.rotation.y=clock*3;magnetFx.scale.setScalar(1+Math.sin(clock*7)*.13);
 shieldFx.rotation.y=clock*1.1;shieldFx.scale.setScalar(1+Math.sin(clock*4)*.055);
 jumpFx.rotation.y=clock*5;jumpFx.position.y=-.45+Math.sin(clock*11)*.17;
}let audio;function beep(freq=500,d=.09){if(muted)return;try{audio??=new AudioContext();audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(freq*.65,audio.currentTime+d);g.gain.setValueAtTime(.06,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+d)}catch{}}
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'Sound off':'Sound on';if(muted){stopMusic();stopAnnouncement(music);if(activeMeme)activeMeme.pause()}else if(mode==='play')startMusic()};
const memes={hit:[['Arre bhai, sambhal!','That obstacle had a personal grudge.','😵'],['Aaj toh lag gaye!','Next time, side se jaana.','😬'],['Mummy ko mat batana.','One very expensive shortcut.','🙈']],station:[['Wah, kya speed hai!','One station closer to the city.','😎'],['Mumbai spirit, boss!','The commute continues.','😃']],power:[['Full power, boss!','Special ability activated.','⚡']],combo:[['Paisa hi paisa!','Coin combo!','🤩']],near:[['Bas bach gaye!','That was a close call.','😳']],best:[['Apna time aa gaya!','Personal best!','🥳']]};
let reactionUntil=0;function react(kind){const list=memes[kind],index=Math.floor(rand()*list.length),m=list[index];voiceReaction(kind,index);$('meme').textContent=m[0];$('memeDetail').textContent=m[1];$('face').textContent=m[2];reactionUntil=clock+2.5;beep(kind==='hit'?110:640,.18)}
function clearItems(){for(const a of items)scene.remove(a.g);items.length=0}
const stages=new Map();
let prologue;
function start(){
 beginRun();
 mode='opening';run.introTime=0;
 $('hud').hidden=true;$('opening').hidden=false;$('dialogue').hidden=true;
 $('origin').textContent=stations[run.startIndex]+'  •  '+stationDetails[run.startIndex].marathi;
 const layout=departure(run),key=[layout.lo,layout.hi,layout.left,layout.offset].join('/');
 // The player can skip at any point. Seed the coaches approaching the
 // bridge too, so every possible landing has a trail in front of it.
 for(let z=24;z>=-14;z-=2.5)makeItem('coin',layout.landing.lane,z);
 populateCoaches();
 for(const a of items)if(a.type==='pantograph')followWire(a.g,trackX(a.lane));
 if(prologue)prologue.stage.visible=false;
 if(!stages.has(key))stages.set(key,openingStage(mats,layout));
 prologue=stages.get(key);
 drawTrains(0,0,null,0,null,layout.offset,run.dispatch);
 drawPoints(run.dispatch,run.dispatch.base);
 drawSignals();
 const {stage,board,station}=prologue;
 tiles[0].p.add(stage);stage.visible=true;
 // The waiting shot looks back along the approach, so use the rear
 // half of the tile pool behind the platform until the chase begins.
 for(let k=1;k<=5;k++){
  const tile=tiles.at(-k);tile.p.position.z=k*tileLength;tile.index=-k;
 }
 footprint.visible=tcShadow.visible=false;
 for(const t of tiles){
  if(t.feature)t.feature.visible=false;
  t.sign.material=t.signRight.material=signMats[run.startIndex];
  t.stationParts.visible=t.p.position.z<0&&t.p.position.z>-48;
 }
 board.material=station.material=signMats[run.startIndex];
 stage.add(player.g,checker.g);
 rolling.volume=0;
}
function startChase(){
 if(mode!=='opening')return;
 land(run);
 league.start(selectedRunner,run);
 scene.add(player.g,checker.g);footprint.visible=tcShadow.visible=true;
 player.g.scale.setScalar(1.14);player.g.position.set(run.x,run.floor,0);checker.g.position.set(run.x,run.floor,2.15);
 for(const a of [player,checker])a.g.rotation.set(0,0,0);
 camera.position.set(run.x,7,6);camera.lookAt(run.x,3.1044,-12);
 prologue.stage.visible=false;
 for(let k=2;k<=5;k++){
  const tile=tiles.at(-k);tile.index=tileCount-k;tile.p.position.z=-tile.index*tileLength;
 }
 updateRailway(0,0,0);
 drawTrains(0,0,null,0,null,run.x,run.dispatch);
 $('opening').hidden=true;$('hud').hidden=false;mode='play';
}
$('skipIntro').onclick=startChase;
function showOpening(dt){
 if(document.hidden)return;
 const previousTime=run.introTime,prev=openingTime(previousTime-entranceLead);
 if(playerModel&&checkerModel||run.waited>=4)run.introTime+=dt;
 else run.waited=(run.waited||0)+dt;
 const t=openingTime(run.introTime-entranceLead);
 const elapsed=run.introTime-previousTime;
 advanceOpening(run,elapsed);
 const d=run.dispatch;
 updateCoachItems(elapsed,0,0,true);
 drawTrains(0,0,null,0,null,player.g.position.x+prologue.stage.position.x,d);
 drawSignals();drawPoints(d,d.base);
 const nearby=d.trains.reduce((v,train)=>train.routed?Math.max(v,train.speed/(1+Math.abs(train.position-d.base)/65+Math.abs(train.lane-1)*.35)):v,0);
 rolling.volume=Math.min(.19,nearby*.011);
 rolling.playbackRate=.82+nearby*.014;
 if(playerModel&&checkerModel)prologue.people??=commuters(prologue.stage,runnerBank);
 prologue.people?.(run.introTime,dt);
 if(t>=openingDuration){startChase();return}
 const dialogue=$('dialogue');
 dialogue.hidden=t<2.08||t>3.91;
 if(!dialogue.hidden)dialogue.textContent='TC   “Ticket dikhao, please!”';
 openingFrame(t,dt,camera,player,checker,playerModel,checkerModel,run.dispatch.opening);
 if(!muted){
  for(const hit of [10.64,11.2])if(prev<hit&&t>=hit)roofSound(audio,'land');
  if(t>3.7&&t<9.46&&playerModel?.clips.sprint){
   const sprint=playerModel.clips.sprint;
   const beat=Math.floor(2*sprint.time/sprint.getClip().duration);
   if(run.introBeat!==beat)roofSound(audio,'step',beat===1);
   run.introBeat=beat;
  }
 }
 updateRailway(dt,0,0);
 updateWeather(dt);
 for(const [shadow,g] of [[footprint,player.g],[tcShadow,checker.g]]){
  shadow.visible=true;
  const bridge=g.position.z<3.3&&g.position.y>6.75&&g.position.z>=1.55;
  const floor=bridge?6.816:g.position.z<1.55?4.16:g.position.y+.016;
  shadow.position.set(g.position.x+prologue.stage.position.x,floor,g.position.z+5.3);
  shadow.material.opacity=Math.max(.05,.75-Math.abs(floor-g.position.y)*.5);
 }
 renderCorridor(true);
}
function beginRun(){
 $('event').textContent='';
 $('reaction').classList.remove('show');
 stopAnnouncement(music);document.activeElement?.blur();clearItems();randomizeJourney();const startIndex=profile.departure;planRun(startIndex,rand());run={energy:newEnergy(),pickupRow:0,dispatch:dispatch(startIndex,service,rand),service,chase:newPursuit(),floor:roofY,air:0,vy:0,stride:0,speed:0,routeSpeed:0,dwell:0,landing:0,startIndex,station:startIndex,furthest:startIndex,lane:1,x:0,distance:0,score:0,coins:0,jumps:0,charge:100,power:0,jump:0,slide:0,shield:0,elapsed:0,event:'',announced:-1,bestShown:false,done:false};mode='play';startMusic();$('menu').hidden=true;$('overlay').hidden=true;$('hud').hidden=false;document.body.classList.add('play');checker.g.visible=true;checker.g.position.set(0,4.13,2.15);player.g.position.set(0,4.13,0);tiles.forEach((t,i)=>{t.p.position.z=-i*tileLength;t.index=i;t.featureIndex=-1});$('powerName').textContent=profile.power;beep(350,.2);hud();showSignal(null);updateDistricts(scene,markers[startIndex])}
import {markers,stationAt,nearestStation} from './route.js';
function stationDistance(index){return markers[index]-markers[run.startIndex]}
function stopsAt(i){return run.carrier?trainStops(run.carrier,i,run.dispatch):scheduledStop(run.service,i)}
function nextStop(){
 if(run.carrier&&run.dwell===0&&journey[run.carrier.target])return run.carrier.target;
 let n=Math.min(run.station+1,stations.length-1);
 while(n<stations.length-1&&!stopsAt(n))n++;
 return n;
}
function hud(){
 const energy=run.energy;
 const remaining=Math.ceil(energy.stamina);
 $('staminaFill').style.width=remaining+'%';
 $('staminaMeter').classList.toggle('low',remaining<25||energy.tired);
 $('staminaName').textContent=(energy.tired?'Recovering ':'Stamina ')+remaining+'%';
 $('pickupTimer').textContent=profile.type==='tea'&&run.power>0?'Chai break · '+Math.ceil(run.power)+'s':energy.magnet>0?'Magnet · '+Math.ceil(energy.magnet)+'s':'';
 const warning=$('lastChance');
 warning.hidden=!run.chase.crashes&&!energy.tired;
 warning.textContent='TC closing in · Avoid a crash for '+Math.ceil(run.chase.remaining)+'s';

 if(energy.tired&&!run.chase.crashes)warning.textContent='Out of stamina · TC is back!';
 const surface=underfoot(run);
 const lane=laneAt(run.x),exit=[lane-1,lane+1].find(i=>enterTrack(run,i)&&underfoot(run,i).ahead==='ramp');
 const cue=surface.distance<13?'Train ahead!':exit==null?'Change track':exit<lane?'← Ramp left':'Ramp right →';
 const approach=surface.incoming?'Oncoming · ':'';
 
 let hint=surface.kind==='track'?approach+(surface.ahead==='front'?cue:surface.ahead?'Ramp ahead':'Track'):surface.kind==='slope'?'Climbing ramp':'Roof';
 if(surface.ahead==='ramp'&&surface.next?.dir>0&&surface.next?.speed>rampSpeed(run.elapsed)*run.energy.pace)hint='Train pulling away';
 if(surface.kind==='track'){
  const p=run.dispatch.base+run.distance;
  const approaching=run.dispatch.trains.find(t=>{
   const gap=p-t.position-halfLength(t);
   return t.routed&&t.lane===lane&&t.dir>0&&gap>=0&&gap<(t.speed-run.routeSpeed)*3;
  });
  if(approaching)hint='Train behind · Change track';
 }
 const aboard=run.dispatch.boarding;
 if(aboard){
  hint=aboard.phase==='chase'?'Catching door…':aboard.phase==='drop'?'Stepping down':aboard.phase!=='ride'?'Boarding…':
   clearExit(run,available)?'Doorway · ↓ Step down':'Doorway · Waiting for clear track';
 }else if(surface.kind==='track'){
  const left=doorTarget(run,-1),right=doorTarget(run,1);
  if(left||right)hint=(hint.startsWith('Train behind')?'Train behind · ':'')+(left?'← ':'')+'Board'+(right?' →':'');
 }
 if(hint==='Roof'){
  let nearest=rampSpeed(run.elapsed)*1.45;
  for(const a of items){
   const ahead=-a.g.position.z;
   if(a.lane===lane&&!a.passed&&obstacles[a.type]&&ahead>0&&ahead<nearest){
    nearest=ahead;hint=obstacles[a.type].hint;
   }
  }
 }
 $('runMeters').textContent=Math.floor(run.stride+1e-7)+' m run · '+Math.floor(run.distance+1e-7)+' m route · '+hint;
 $('runMeters').style.color=surface.ahead==='front'?'#ffac8c':'';
 if(run.reverse&&hint==='Roof')$('runMeters').textContent=Math.floor(run.stride)+' m run · '+Math.floor(run.distance)+' m route · Reverse train';
 const n=run.dwell?run.carrier.target:run.reverse?(journey[run.carrier.target]?run.carrier.target:run.station):nextStop();$('next').previousElementSibling.textContent=run.dwell?'AT STATION':run.reverse?'REVERSE':'NEXT STATION';$('next').textContent=run.reverse&&run.distance<0&&n===0?'Beyond Dahanu':stations[n];
 $('dist').textContent=run.reverse&&!run.dwell?Math.ceil(Math.abs(run.distance-stationDistance(n)))+' m':run.dwell?(run.carrier.terminated?'Terminating here':'Train stopped · '+Math.ceil(run.dwell)+'s'):Math.max(0,Math.ceil(stationDistance(n)-(run.carrier?run.carrier.position-run.dispatch.base:run.distance)))+' m';$('journeyText').textContent=stations[run.startIndex]+' → '+(run.carrier?destination(run.carrier):stations.at(-1))+' · '+(run.carrier?(run.carrier.stock==='vande'?'VANDE BHARAT':run.carrier.stock?'PASSENGER':run.service.toUpperCase()):'TRACK');$('progress').style.width=Math.max(0,Math.min(100,run.distance/stationDistance(stations.length-1)*100))+'%';$('points').textContent=Math.floor(run.score)+' / '+run.coins;$('powerFill').style.width=run.charge+'%';$('power').disabled=run.charge<100}
function action(a){if($('league').open)return;if(mode==='opening'){if(a==='pause')startChase();return}if(a==='pause'){if(mode==='play')pause();else if(mode==='pause')resume();return}if(mode!=='play')return;
 const aboard=run.dispatch.boarding;
 const dir=a==='left'?-1:a==='right'?1:0;
 if(aboard){
  if(aboard.phase==='ride'&&(a==='slide'||dir===aboard.side)){
   if(!leaveDoor(run,available)){beep(140,.08);$('event').textContent='Wait for a clear track';run.event=clock+1.4}
  }
  return;
 }
 if(dir){
 const lane=(run.followX!=null?laneAt(run.x):run.lane)+dir;
 if(blockedByPlatform(run,lane)){
  $('event').textContent='Platform in the way';run.event=clock+.9;beep(140,.08);return;
 }
 if(boardDoor(run,dir))return;
 if(!enterTrack(run,lane)){run.lateral=(a==='left'?-3:3);beep(140,.08);return}
 run.lane=lane;
 return;
 }
 if(a==='jump'||a==='slide'){
  if(run.air>0||run.vy>0){
   if(a==='slide'){
    run.vy=Math.min(run.vy,-14);run.jump=0;
    run.buffer={a,t:Infinity};
   }else run.buffer={a,t:.15};
   return;
  }
  run.buffer=null;
  if(a==='jump'){
   run.slide=run.landing=0;
   run.vy=run.power&&profile.type==='jump'?jumpSpeed.powered:jumpSpeed.normal;
   run.jumpDuration=run.jump=airTime(run.vy);
   playerModel?.play('running jump',run.jump);beep(350);
  }else if(!run.slide){
   run.jump=0;run.slide=.7;playerModel?.play('run slide',run.slide);
   if(!muted)roofSound(audio,'slide');
  }
  return;
 }
 if(a==='power'&&run.charge>=100){run.charge=0;run.power=9;if(profile.type==='tea'){collectPower(run.energy,'stamina');beep(520,.2)}else if(profile.type==='shield'){run.shield=1;beep(180,.3)}else if(profile.type==='magnet'){beep(740,.2)}else{beep(1100,.2)}react('power')}}
const keys={ArrowLeft:'left',a:'left',ArrowRight:'right',d:'right',ArrowUp:'jump',w:'jump',ArrowDown:'slide',s:'slide',' ':'pause',Escape:'pause',e:'power'};addEventListener('keydown',e=>{if($('railMap').open)return;if(keys[e.key]&& !['SELECT','INPUT'].includes(document.activeElement?.tagName)){e.preventDefault();if(!e.repeat)action(keys[e.key])}if(e.key==='m')$('sound').click()});$('touch').onclick=e=>{const a=e.target.dataset.action;if(a)action(a)};let touch;renderer.domElement.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')renderer.domElement.setPointerCapture?.(e.pointerId);touch=[e.clientX,e.clientY,performance.now()]});renderer.domElement.addEventListener('pointerup',e=>{if(!touch)return;const x=e.clientX-touch[0],y=e.clientY-touch[1],held=performance.now()-touch[2];touch=null;if(Math.max(Math.abs(x),Math.abs(y))<24){if(held>520)action('power');return}const threshold=Math.max(24,Math.max(Math.abs(x),Math.abs(y))*.48);
 if(Math.abs(y)>=threshold)action(y<0?'jump':'slide');
 if(Math.abs(x)>=threshold)action(x<0?'left':'right')});
$('start').onclick=start;$('retry').onclick=start;$('power').onclick=()=>action('power');$('pause').onclick=pause;$('resume').onclick=resume;
function pause(){if(mode!=='play')return;league.sync(run,false,true);mode='pause';stopMusic();pauseAnnouncement();$('overlay').hidden=false;$('resultTitle').textContent='Mind the gap.';$('resultText').textContent='Journey paused near '+stations[run.station]+'.';$('resultStats').replaceChildren();$('resume').hidden=false;$('share').hidden=true}
function resume(){document.activeElement?.blur();if(mode==='pause'){mode='play';startMusic();resumeAnnouncement();$('overlay').hidden=true}}
$('home').onclick=()=>{planRun(0,0);mode='menu';footprint.visible=true;if(prologue)prologue.stage.visible=false;showSignal(null);drawTrains(0,0);for(const [i,t] of tiles.entries()){t.lines.visible=true;t.p.position.z=-i*tileLength;t.stationParts.visible=i<3;if(t.feature)t.feature.visible=false}stopMusic();stopAnnouncement(music);clearItems();$('overlay').hidden=true;$('hud').hidden=true;$('menu').hidden=false;document.body.classList.remove('play');checker.g.visible=false;player.shirt.color.set(profile.color);refresh()};
function finish(win=false){if(run.done)return;league.sync(run,true,true);run.done=true;mode='over';stopMusic();if(!win)stopAnnouncement(music);const completed=profile.type==='tea'?run.stride>=profile.goal:profile.type==='magnet'?run.coins>=profile.goal:profile.type==='shield'?run.furthest-run.startIndex>=profile.goal:run.jumps>=profile.goal;save.bank+=run.coins+(completed?25:0);save.best=Math.max(save.best,Math.floor(run.score));if(save.daily<60&&save.daily+run.coins>=60)save.bank+=50;save.daily+=run.coins;save.unlocked=Math.max(save.unlocked,run.station);persist();if(!win)react('hit');$('overlay').hidden=false;$('resultTitle').textContent=win?stations.at(-1)+' reached!':run.trainHit?'Hit by a train':'Caught by the TC!';$('resultText').textContent=win?'Journey complete.':(run.trainHit?'Head-on collision near ':'Second crash near ')+stations[run.station]+'.';$('resultStats').innerHTML=[['Score',Math.floor(run.score)],['Coins',run.coins],['Distance run',Math.floor(run.stride+1e-7)+' m'],['Route distance',Math.floor(run.distance+1e-7)+' m'],['Last station',stations[run.station]],['Character objective',completed?'Complete · +25 coins':'Keep trying'],['Personal best',save.best]].map(([k,v])=>'<div class="result-row"><span>'+k+'</span><b>'+v+'</b></div>').join('');$('resume').hidden=true;$('share').hidden=false}
$('share').onclick=async()=>{const s='Mumbaikar • '+profile.name+' • '+service.toUpperCase()+' local • '+Math.floor(run.score)+' points • '+run.coins+' coins • '+stations[run.station];try{await navigator.clipboard.writeText(s);$('share').textContent='Scorecard copied!'}catch{$('share').textContent=s}};
// Fixtures belong to one coach. A stationary train keeps its equipment
// even when another service overtakes it or the player changes lanes.
function populateCoaches(){
 const p=run.dispatch.base+run.distance;
 for(const train of run.dispatch.trains){
  if(!train.routed||Math.abs(branchOffset(train,p))>3)continue;
  const {lane,cars}=train;
  for(let i=0;i<cars;i++){
   const center=train.position-halfLength(train)+12+24*i;
   const z=p-center;
   if(z>4||z< -138||train.spawned.has(i))continue;
   train.spawned.add(i);
   if(z>-12||train.stock&&z>-28)continue;
   if((train!==run.dispatch.opening?.landing||z< -24)&&!train.stock&&i>0&&i<cars-1&&train.dir>0&&(i+lane+train.number)%2===0){
    const type=nextCoachPair(rand).type;
    if(!items.some(a=>obstacles[a.type]&&Math.abs(a.g.position.z-z)<9))makeItem(type,lane,z);
   }
   const row=run.pickupRow++,bonus=row%8===3?'magnet':row%8===6?'stamina':row%13===9?'boost':'coin';
   for(let j=0;j<4;j++)makeItem(j===1?bonus:'coin',lane,z+8-j*2);
   if(!i&&train.ramp)for(let j=0;j<4;j++)makeItem('coin',lane,z+15+j*2.5);
  }
 }
}
function updateRailway(dt,sceneStep,viewDistance){
for(const t of tiles){t.p.position.z+=sceneStep;if(t.p.position.z< -tileLength*(tileCount-1)){t.p.position.z+=tileLength*tileCount;t.index-=tileCount}if(mode!=='opening'&&t.p.position.z>tileLength){t.p.position.z-=tileLength*tileCount;t.index+=tileCount}const routeZ=viewDistance-t.p.position.z;
 const idx=nearestStation(markers[run.startIndex]+routeZ);
 const offset=routeZ-stationDistance(idx);

 const firstTile=t===tiles[0]&&t.index===0&&run.stride<24;
 // The departure bridge interrupts the contact line over the launch area.
 const rear=mode==='opening'&&t===tiles.at(-1);
 t.lines.visible=!(firstTile&&run.stride<24)&&!rear;
 if(t===tiles[0])prologue.stage.visible=mode==='opening';
 const nearStation=!rear&&(!firstTile||mode!=='opening')&&Math.abs(offset)<48;
 // The previous low-detail footbridge crossed the playable rails and clipped
 // the runner. Keep the corridor open until a station-specific bridge model
 // with verified clearances is available.
 const stairs=false;
 platformBridge(t,run.dispatch,markers[run.startIndex]+routeZ,false);
 for(const roof of t.roofs)roof.visible=true;
 t.sign.material=signMats[idx];t.signRight.material=signMats[idx];t.stationParts.visible=nearStation;
 if(t.featureIndex!==idx){
  if(t.feature)t.p.remove(t.feature);
  t.feature=createStationFeature(idx,stationDetails[idx]);t.p.add(t.feature);t.featureIndex=idx;
 }
 showTracks(t,markers[run.startIndex]+routeZ,run.dispatch);
 t.feature.visible=!stairs&&!rear&&!firstTile&&((offset>=-12&&offset<12)||['river','creek','coast','rural'].includes(stationDetails[idx].kind));
 if(t.street)updateStreet(t.street,stationDetails[idx].kind,run.service,clock,nearStation&&!stairs,stations[journey.findIndex((step,j)=>j>=idx&&step.transfer!=null)]||stations.at(-1));if(t.crowd)updateCrowd(t.crowd,dt,clock,stationDetails[idx].scale>=2&&localStorage.getItem('mumbaikar-quality')!=='balanced',nearStation&&!stairs&&t.p.position.z>-75&&t.p.position.z<18)}
}
function updateWeather(dt){
 rain.position.z=mode==='opening'?Math.max(0,camera.position.z-6.4):0;
 if(weather==='rain'){for(let i=0;i<rainArray.length;i+=6){rainArray[i+1]-=dt*15;rainArray[i+4]-=dt*15;if(rainArray[i+1]<0){rainArray[i+1]+=18;rainArray[i+4]+=18}}rainGeo.attributes.position.needsUpdate=true}
}
function crash(obstacle){
 obstacle.passed=true;

 const result=impact(run.chase);
 if(result==='recovering')return;
 if(!checker.g.visible||checker.g.position.z>4.8){
  checker.g.position.set(run.x,run.floor,4.8);
  checker.g.visible=true;
 }
 run.slide=run.jump=0;
 if(result==='warning'){
  react('hit');
  hud();
  return;
 }
 mode='caught';
 run.capture=0;
 run.catchStart=checker.g.position.clone();
 run.catchEnd=new THREE.Vector3(run.x+(run.x<0?.53:-.53),run.floor,.46);
 run.catchHeight=player.g.position.y;
 if(checkerModel)checkerModel.mixer.timeScale=1.3;
 $('lastChance').hidden=true;
 $('event').textContent='Caught by the TC!';
 stopAnnouncement(music);stopMusic();
 if(!muted)roofSound(audio,'land');
}
function catchFrame(dt){
 run.capture+=dt;
 const u=THREE.MathUtils.smoothstep(run.capture,0,.61);
 const side=run.x<0?1:-1;
 player.g.position.y=THREE.MathUtils.lerp(run.catchHeight,run.floor,u);
 player.g.rotation.set(-.12*(1-u),-side*u*1.96,0);
 checker.g.position.lerpVectors(run.catchStart,run.catchEnd,u);
 checker.g.rotation.set(-.09,side*.86,0);
 playerModel?.play('idle');playerModel?.mixer.update(dt);
 checkerModel?.play(u<.92?'sprint':'idle');checkerModel?.mixer.update(dt);
 const arm=checkerModel?.root.getObjectByName(side<0?'UpperArm_R':'UpperArm_L')||checkerModel?.root.getObjectByName(side<0?'RightArm':'LeftArm');
 if(arm&&u>.92)arm.rotation.x=-1.28;
 if(run.capture>1.42)finish(false);
}
// Collision substeps share one scene update and HUD refresh per frame.
function drawChase(dt,previousDistance){
 bendWorld(markers[run.startIndex]+run.distance,dt);
 const viewDistance=run.distance,speed=run.speed;
 drawTrains(viewDistance,0,null,0,null,run.x,run.dispatch);
 drawSignals();drawPoints(run.dispatch,run.dispatch.base+viewDistance);
 updateDistricts(scene,markers[run.startIndex]+viewDistance);
 rolling.playbackRate=.82+speed*.014;rolling.volume=Math.min(1,speed/4)*(.07+.009*speed);
 updateRailway(dt,viewDistance-previousDistance,viewDistance);
 league.sync(run);
 hud();
}
function updateCoachItems(dt,viewDistance,height,intro){
populateCoaches();
for(let i=items.length-1;i>=0;i--){
 const a=items[i],center=a.anchor+(a.train?.position??0);
 const z=run.dispatch.base+viewDistance-center;
 const approachingBridge=intro&&a.train===run.dispatch.opening?.landing;
 if(!a.flying&&(z< -146||z>12&&!approachingBridge||a.train&&!run.dispatch.trains.includes(a.train))){
  scene.remove(a.g);items.splice(i,1);continue;
 }
 if(!a.flying){a.g.position.z=z;if(a.train)a.g.position.x=trainX(a.train,center)}
 if(obstacles[a.type]){
  const {lift,tilt}=coachPose(viewDistance,a.lane,z);
  const x=trainX(a.train,center);
  a.g.position.set(x-roofY*tilt,roofY+lift,z);
  a.g.rotation.y=heading(a.train,center);
  a.g.rotation.z=tilt;
  if(a.type==='pantograph')followWire(a.g,x);
 }
 if(a.type==='coin')a.g.rotation.y+=dt*1.7;
 if(a.type==='stamina'||a.type==='magnet')a.g.children[0].position.y=.86+.11*Math.sin(clock*4+i);
 if(intro)continue;
 const pos=a.g.position;
 const match=!run.dispatch.boarding&&Math.abs(pos.x-run.x)<.95&&Math.abs(pos.y-run.floor)<.85;
 const close=Math.abs(pos.z)<(obstacles[a.type]?.depth??.55);
 if(!a.passed&&a.type==='coin'&&(a.flying||hasMagnet(run,profile.type))){
  // The field reaches every spawned coin, including the ground and other coaches.
  a.flying=true;
  const f=1-Math.exp(-dt*12);
  pos.x+=(run.x-pos.x)*f;pos.y+=(player.g.position.y+.18-pos.y)*f;
  pos.z*=1-f;
 }
 if(!a.passed&&obstacles[a.type]){
  if(close&&match){
   a.touched=true;
   if(!clearsObstacle(a.type,height,run.slide)){
    if(run.shield){run.shield=0;a.passed=true;react('near')}
    else{crash(a);if(mode==='caught')return}
   }
  }else if(a.touched&&pos.z>0){a.passed=true;run.score+=30;if(obstacles[a.type].height)run.jumps++;react('near')}
 }else if(!a.passed&&((close&&match)||(a.flying&&Math.abs(pos.z)<.6&&Math.abs(pos.x-run.x)<.5))){
  if(a.type==='coin'){
   run.coins++;run.score+=15;run.charge=Math.min(100,run.charge+2);
   if(!a.flying||run.coins%4===0)beep(880,.07);
   if(run.coins%15===0)react('combo');
  }else if(a.type==='stamina'||a.type==='magnet'){
   collectPower(run.energy,a.type);beep(1050,.15);
   $('event').textContent=a.type==='stamina'?'Stamina restored':'Coin magnet active';run.event=clock+2;
  }else if(a.type==='boost'){run.charge=100;react('power')}
  a.passed=true;
 }
 if((a.passed&&!obstacles[a.type])||pos.z>10&&!a.flying){
  scene.remove(a.g);items.splice(i,1);
 }
}
}
function tick(dt){
 const b=run.buffer;
 if(b){b.t-=dt;if(run.vy===0&&run.air===0){run.buffer=null;action(b.a)}else if(b.t<=0&&!(b.a==='slide'&&run.air>0))run.buffer=null}
 advancePursuit(run.chase,dt);
 if(profile.type==='tea'&&run.power>0)collectPower(run.energy,'stamina');
 const aboard=run.dispatch.boarding;
 if(updateEnergy(run.energy,run.chase,dt,!!aboard)){
  checker.g.position.set(run.x,run.floor,4.6);
  checker.g.visible=true;beep(155,.23);
 }

 const movement=stepDispatch(run,dt);
 if(run.routeChanged){
  run.routeChanged=false;updateRouteSigns(journey);
  $('event').textContent='On board · '+destination(run.carrier);
  run.event=clock+3;
 }
 const viewDistance=run.distance;
 const oldAir=run.air;
 if(!aboard){
 const goal=trackX(run.lane);
 const oldX=run.x;
 if(run.followX!=null){run.laneGoal=goal;run.laneT=1;run.laneFrom=goal}
 if(run.laneGoal!==goal){run.laneGoal=goal;run.laneFrom=run.x;run.laneT=0}
 run.laneT=Math.min(1,run.laneT+dt/.19);
 run.x=run.followX??(run.laneFrom+(goal-run.laneFrom)*THREE.MathUtils.smootherstep(run.laneT,0,1));
 if(dt)run.lateral=THREE.MathUtils.damp(run.lateral||0,THREE.MathUtils.clamp((run.x-oldX)/dt*.6,-17,17),26,dt);
 if(!moveFeet(run,dt)){
  run.trainHit=true;mode='trainHit';run.capture=0;
  checker.g.visible=false;stopMusic();stopAnnouncement(music);
  $('event').textContent='Train collision';
  if(!muted)roofSound(audio,'land');
  return;
 }
 if(oldAir>0&&run.air===0){
  run.jump=0;
  if(run.buffer?.a==='slide')action('slide');
 }
 }
 if(oldAir>0&&run.air===0&&!muted)roofSound(audio,'land');
  const phase=playerModel?.clips[gaitFor(run.energy)];
 const halfStride=(phase?.getClip().duration||.56)/2;
 const beat=Math.floor(((phase?.time??run.elapsed)+.02)/halfStride);
 if(!aboard&&!muted&&!run.air&&!run.jump&&!run.slide&&beat!==run.beat&&run.landing===0)roofSound(audio,'step',beat%2);
 run.beat=beat;
 run.landing=Math.max(0,run.landing-dt);
 run.elapsed+=dt;run.score+=Math.max(0,movement);run.charge=Math.min(100,run.charge+dt*3);run.power=Math.max(0,run.power-dt);run.jump=Math.max(0,run.jump-dt);run.slide=Math.max(0,run.slide-dt);const height=run.air;
 player.g.position.set(run.x,run.floor+height-.075*Math.sin(Math.PI*run.landing/.22),0);
 player.g.scale.setScalar(1.14-.17*(aboard?.weight??0));
 if(aboard){
  player.g.position.y-=aboard.crouch;
  player.g.rotation.set(-.12*Math.sin(Math.PI*aboard.weight),aboard.yaw,0);
 }else{
 player.g.rotation.x+=( (run.slide?0:run.jump?-.055:run.energy.tired?-.102:-.065-.095*Math.sin(Math.PI*run.landing/.22))-player.g.rotation.x)*(1-Math.exp(-dt*12));player.g.rotation.z+=( run.lateral*-.009-player.g.rotation.z)*(1-Math.exp(-dt*10));player.g.scale.y=1.14;
player.g.rotation.y+=(-.016*run.lateral-player.g.rotation.y)*(1-Math.exp(-dt*11));
 const stumble=Math.sin(Math.PI*run.chase.recovery/.72);
 player.g.rotation.x-=.22*stumble*(1-Math.exp(-dt*12));
 player.g.position.y-=.12*stumble;
 }
 checker.g.visible=!aboard&&run.chase.remaining>0;
 const pursuit=run.x-checker.g.position.x;
 checker.g.position.x+=pursuit*(1-Math.exp(-dt*12));
 checker.g.rotation.y=-Math.atan2(pursuit,5);
 checker.g.rotation.z=-.055*pursuit;
 checker.g.rotation.x=-.09;
 const retreat=1-THREE.MathUtils.smoothstep(run.chase.remaining,0,.83);
 const gap=2.15+Math.min(.6,Math.abs(pursuit)*.18)+.2*Math.sin(run.elapsed*1.7)+retreat*4.4;
 checker.g.position.z+=(gap-checker.g.position.z)*(1-Math.exp(-dt*5));
 const tcFloor=underfoot(run,laneAt(checker.g.position.x),-checker.g.position.z).y;
 if(tcFloor<checker.g.position.y-.55)run.tcFall=true;
 if(run.tcFall){
  run.tcVelocity=(run.tcVelocity||0)-9.81*dt;
  checker.g.position.y+=run.tcVelocity*dt;
  if(checker.g.position.y<=tcFloor){checker.g.position.y=tcFloor;run.tcFall=false;run.tcVelocity=0}
 }else
 checker.g.position.y+=(tcFloor-checker.g.position.y)*(1-Math.exp(-dt*14));
 if(playerModel)playerModel.mixer.timeScale=1;
 if(checkerModel){
  const pace=run.tcFall?1:cadenceScale*(1+.18*difficulty(run.elapsed));
  checkerModel.mixer.timeScale=THREE.MathUtils.damp(checkerModel.mixer.timeScale,pace,10,dt);
 }

 updateCoachItems(dt,viewDistance,height,false);
 if(mode==='caught')return;

const idx=stationAt(markers[run.startIndex]+run.distance);if(idx<run.station){run.station=idx;run.announced=-1}
if(idx>run.station){run.station=idx;const firstVisit=idx>run.furthest;run.furthest=Math.max(run.furthest,idx);save.unlocked=Math.max(save.unlocked,idx);persist();{const stops=stopsAt(idx);if(stops){react('station');if(firstVisit)run.score+=150;if(!run.carrier&&journey[idx].line===0)announceStation(idx,'arrival',music,muted)}$('event').textContent=stations[idx]+(journey[idx].transfer!=null?' • Switch to '+lines[journey[idx].transfer].title:stops?' • Station reached':' • Passing station');run.event=clock+3}if(!run.dwell&&journey[idx].transfer==null&&idx%5===0){$('event').textContent=idx%10===0?'Festival rush • Keep moving!':'Peak hour • Stay sharp!';run.event=clock+4}}
if(run.arrival!=null&&run.arrival!==run.startIndex){
 const arrival=run.arrival;
 if(journey[arrival].line===0)announceStation(arrival,'arrival',music,muted);
 $('event').textContent=stations[arrival]+(run.carrier.terminated?' • Last stop':' • Train stopped');
 run.event=clock+3;
}
if(idx===stations.length-1&&(!run.carrier||run.carrier.terminated||run.reverse||!journey[run.carrier.target])){finish(true);return}
const approaching=nextStop();const remaining=stationDistance(approaching)-(run.carrier?run.carrier.position-run.dispatch.base:run.distance);if(!run.reverse&&!run.dwell&&stopsAt(approaching)&&run.announced!==approaching&&remaining<Math.min(170,Math.max(68,run.speed*6))){run.announced=approaching;if(journey[approaching].line===0&&stopsAt(approaching))announceStation(approaching,'next',music,muted)}if(run.event&&run.event<clock)$('event').textContent='';if(!run.bestShown&&save.best>0&&run.score>save.best){run.bestShown=true;react('best')}}
function animatePerson(p,phase){
 const stride=Math.sin(phase),counter=Math.cos(phase);
 for(let i=0;i<2;i++){
  const step=Math.sin(phase+i*Math.PI);
  p.limbs[i].leg.rotation.x=step*.62;p.limbs[i].arm.rotation.x=-step*.66;
  p.limbs[i].knee.rotation.x=Math.max(0,Math.sin(phase+i*Math.PI+.9))*.95;
  p.limbs[i].elbow.rotation.x=-.75+step*.18;
 }
 // Whole-body counter-rotation keeps the runner from looking like a sliding
 // mannequin when the stride changes or the train sways underneath.
 p.g.rotation.z+=(counter*.035-p.g.rotation.z)*.18;
 p.g.rotation.x+=(-stride*.018-p.g.rotation.x)*.18;
}
let previous=performance.now();function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-previous)/1000,.2);previous=now;if(mode==='opening'){clock+=dt;showOpening(dt);return}if(mode!=="pause")clock+=dt;if(mode==='play'){
 const steps=Math.max(1,Math.ceil(dt*120));
 const before=run.distance;
 let count=0;
 while(count<steps&&mode==='play'){tick(dt/steps);count++}
 drawChase(dt*count/steps,before);
}else if(mode==='caught')catchFrame(dt);else if(mode==='trainHit'){run.capture+=dt;if(run.capture>1.05)finish(false)}if(mode==='play'||mode==='menu'){const cadence=12*cadenceScale;animatePerson(player,(run?.elapsed||0)*cadence);animatePerson(checker,(run?.elapsed||0)*cadence+2);if(mode==='menu'){updateDistricts(scene,markers[profile.departure]);player.g.rotation.set(0,0,0);for(const t of tiles){t.sign.material=signMats[profile.departure];t.signRight.material=signMats[profile.departure];if(t.street)updateStreet(t.street,stationDetails[profile.departure].kind,service,clock,true);if(t.crowd)updateCrowd(t.crowd,dt,clock,true,t.p.position.z>-60&&t.p.position.z<18)}player.g.position.set(0,4.13,0);player.g.rotation.set(0,0,0);player.g.scale.setScalar(1.14);for(const l of player.limbs){l.leg.rotation.x=0;l.arm.rotation.x=0}}updateWeather(dt)}
if(reactionUntil<clock)$('reaction').classList.remove('show');const menu=mode==='menu';const follow=1-Math.exp(-dt*6.5);
const riding=menu?null:run.dispatch.boarding;
const framing=riding?.weight??0;
const viewX=menu?0:runnerViewX();
const targetX=menu?4.9:THREE.MathUtils.lerp(viewX*.96,viewX+(riding?.side??0)*(riding?.cameraSpace??0),framing);
const travel=menu?0:run.distance-run.stride;
const shake=menu?0:Math.min(1.3,Math.abs(run.routeSpeed-rampSpeed(run.elapsed)*run.energy.pace)/25);
const lift=menu?0:run.air;
 const level=menu?0:(run.floor-roofY);
 const camLift=level*.87;
 // Chase framing follows the runner, independent of pursuit state.
camera.position.x+=(targetX+.035*shake*Math.sin(travel*.45)-camera.position.x)*follow;
camera.position.y+=((menu?6.75:7+camLift+lift*.48-1.25*framing)+.019*shake*Math.cos(travel*1.35)-camera.position.y)*follow;
camera.position.z+=((menu?7.9:mode==='caught'?4.8:6.0-3.5*framing)-camera.position.z)*follow;
const lens=(menu?57:50+3*shake+(run?7*difficulty(run.elapsed):0))+Math.max(0,1-camera.aspect)*22;
camera.fov=THREE.MathUtils.damp(camera.fov,lens,5,dt);
camera.updateProjectionMatrix();
camera.lookAt(menu?-.9:THREE.MathUtils.lerp(viewX*.88,viewX,framing),
 menu?4.6:THREE.MathUtils.lerp(3.1044+level*.88+lift*.42,run.floor+.91,framing),-12*(1-framing));
updatePowerFx();if(mode!=='caught'&&playerModel){if(riding&&mode!=='over'){
  const chasing=riding.phase==='chase'&&riding.grip<.18;
  playerModel.play(chasing?'sprint':riding.phase==='drop'?'ladder climb down':'weight shift',riding.phase==='drop'?dropTime:undefined);
 }else playerModel.play(mode==='menu'?'idle':run?.trainHit?'death collapse':mode==='over'?'idle':run?.jump>.08||run?.air>.12?'running jump':run?.slide?'run slide':gaitFor(run.energy),run?.slide?.7:undefined);if(mode==='play'||mode==='menu'||mode==='over'||mode==='trainHit')playerModel.mixer.update(dt*(!riding&&mode==='play'&&!run.jump&&!run.slide&&run.air<.12?cadenceScale*(1+.25*difficulty(run.elapsed)):1));
 if(riding&&mode==='play')poseDoor(playerModel.root,riding);
 }if(mode!=='caught'&&checkerModel){checkerModel.play(run?.tcFall?'running jump':run?.energy?.tired?'exhausted':'sprint');if(mode==='play')checkerModel.mixer.update(dt)}footprint.position.set(player.g.position.x,menu?4.16:run.floor+.03,0);
footprint.visible=!riding;
footprint.material.opacity=Math.max(.12,.84-(player.g.position.y-footprint.position.y)*.52);
tcShadow.visible=checker.g.visible;tcShadow.position.y=checker.g.position.y+.03;tcShadow.position.x=checker.g.position.x;tcShadow.position.z=checker.g.position.z;
if(menu)post.render();else renderCorridor(false)}
function runnerViewX(){
 const p=run.dispatch.base+run.distance,b=run.dispatch.boarding;
 if(b){
  const x=trainX(b.train,p);
  return trackView(x,p)+run.x-x;
 }
 return trackView(run.x,p);
}
// Physics remains in lane coordinates. Move only the drawn actors and props
// through the same platform approaches as their coaches, then restore them.
function renderCorridor(intro){
 const p=run.dispatch.base+run.distance,restore=[];
 function place(g,x){
  restore.push([g,g.position.x]);g.position.x=x;
 }
 for(const {g} of items)place(g,trackView(g.position.x,p-g.position.z));
 if(!intro){
  const x=runnerViewX();
  for(const g of [player.g,footprint,powerFx])place(g,x);
  for(const g of [checker.g,tcShadow])place(g,trackView(g.position.x,p-g.position.z));
 }
 try{post.render()}finally{for(const [g,x] of restore)g.position.x=x}
}
camera.position.set(4.9,6.2,9.5);requestAnimationFrame(animate);addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);setQuality()});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

















