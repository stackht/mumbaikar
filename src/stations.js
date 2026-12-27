import * as THREE from 'three';
const regional=[
 ['डहाणू रोड','DN','rural',1],['वाणगाव','VGN','rural',0],['बोईसर','BOR','industrial',2],['उमरोळी','UOI','rural',0],['पालघर','PLG','town',2],['केळवे रोड','KLV','rural',0],['सफाळे','SAH','rural',1],['वैतरणा','VTN','river',0],['विरार','VR','hub',3],['नालासोपारा','NSP','suburb',2],['वसई रोड','BSR','junction',3],['नायगाव','NIG','creek',1],['भाईंदर','BYR','creek',2],['मीरा रोड','MIRA','suburb',2],['दहिसर','DIC','suburb',1],['बोरिवली','BVI','hub',4],['कांदिवली','KILE','suburb',2],['मालाड','MDD','suburb',2],['गोरेगाव','GMN','junction',3],['राम मंदिर','RMAR','modern',1],['जोगेश्वरी','JOS','suburb',2],['अंधेरी','ADH','hub',4],['विलेपार्ले','VLP','town',2],['सांताक्रुझ','STC','town',2],['खार रोड','KHAR','town',1],['वांद्रे','BA','heritage',3],['माहीम जंक्शन','MM','junction',2],['माटुंगा रोड','MRU','town',1],['दादर','DDR','hub',4],['प्रभादेवी','PBHD','bridge',2],['लोअर परळ','PL','industrial',2],['महालक्ष्मी','MX','depot',2],['मुंबई सेंट्रल','MMCT','terminus',4],['ग्रँट रोड','GTR','oldcity',2],['चर्नी रोड','CYR','coast',2],['मरीन लाइन्स','MEL','coast',2],['चर्चगेट','CCG','terminal',4]
];
const platformCounts=[5,3,3,null,3,3,2,null,8,4,7,3,6,4,4,10,4,4,7,4,6,9,6,6,6,7,6,2,7,2,3,3,4,4,4,4,4];
export const stationDetails=regional.map(([marathi,code,kind,scale],i)=>({marathi,code,kind,scale,platforms:platformCounts[i]}));
const stone=new THREE.MeshStandardMaterial({color:0x8a7661,roughness:.92}),tileRed=new THREE.MeshStandardMaterial({color:0x753f31,roughness:.75}),cream=new THREE.MeshStandardMaterial({color:0xe1d5bd,roughness:.75}),metal=new THREE.MeshStandardMaterial({color:0x65747b,metalness:.55,roughness:.54}),water=new THREE.MeshStandardMaterial({color:0x4d777d,metalness:.45,roughness:.22}),dark=new THREE.MeshStandardMaterial({color:0x38413c,roughness:.75}),foliage=new THREE.MeshStandardMaterial({color:0x4b6333,roughness:.93}),signBlue=new THREE.MeshStandardMaterial({color:0x164b78,roughness:.46,metalness:.12}),signWhite=new THREE.MeshStandardMaterial({color:0xf4f0df,roughness:.62}),platformEdge=new THREE.MeshStandardMaterial({color:0xd3a52f,roughness:.5});
const cube=new THREE.BoxGeometry(1,1,1),cone=new THREE.ConeGeometry(1,1,4),tree=new THREE.IcosahedronGeometry(1,1);
const signTextures=new Map();
function stationSign(spec){
 if(signTextures.has(spec.code))return signTextures.get(spec.code);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=160;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#164b78';ctx.fillRect(0,0,1024,160);
 ctx.strokeStyle='#f4f0df';ctx.lineWidth=7;ctx.strokeRect(8,8,1008,144);
 ctx.fillStyle='#fffdf4';ctx.textAlign='center';ctx.font='bold 46px Arial';ctx.fillText(spec.marathi,512,67,920);
 ctx.font='bold 30px Arial';ctx.fillText(spec.code+'  •  WESTERN RAILWAY',512,116,920);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const material=new THREE.MeshBasicMaterial({map:tex});signTextures.set(spec.code,material);return material;
}
function box(p,mat,x,y,z,w,h,d){const m=new THREE.Mesh(cube,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=true;p.add(m);return m}
const archGeo=new THREE.TorusGeometry(.67,.12,8,18,Math.PI);
function arch(p,x,y,z){const a=new THREE.Mesh(archGeo,stone);a.position.set(x,y,z);p.add(a);box(p,stone,x-.67,y-.65,z,.22,1.3,.45);box(p,stone,x+.67,y-.65,z,.22,1.3,.45)}
function gabledRoof(p,x,y,z,w,d){for(const s of [-1,1]){const m=box(p,tileRed,x+s*w*.25,y,z,w*.57,.2,d);m.rotation.z=-s*.42}}
export function createStationFeature(index,spec=stationDetails[index]){
 const p=new THREE.Group();
 const platformTotal=Math.max(2,Math.min(10,spec.platforms||2));
 const platformSpan=Math.max(3.8,(platformTotal-1)*1.18);
 for(let platform=0;platform<platformTotal;platform++){
  const x=-platformSpan/2+platform*1.18;
  box(p,metal,x,3.12,0,.08,4.9,18);
  box(p,cream,x,5.62,0,1.02,.12,18);
  box(p,platformEdge,x,5.70,0,1.06,.035,18);
  for(let z=-8;z<=8;z+=2)box(p,signWhite,x,5.735,z,.82,.018,.035);
  for(let z=-8;z<=8;z+=4)box(p,metal,x,3.03,z,.08,5.05,.08);
 }
 const markerX=-platformSpan/2;
 const stationMarker=box(p,signBlue,markerX,6.38,-8.55,.96,.68,.12);
 stationMarker.material=stationSign(spec);
 box(p,signWhite,markerX,6.38,-8.91,.82,.08,.025);
 stationMarker.userData.stationDetail=spec.code;
 const coveredKinds=['hub','junction','terminal','terminus','modern'];
 if(coveredKinds.includes(spec.kind)){
  const canopyMat=new THREE.MeshStandardMaterial({color:0x5a6870,metalness:.5,roughness:.38,transparent:true,opacity:.9});
  const canopySpan=Math.min(9.5,platformSpan+1.2);
  for(let platform=0;platform<platformTotal;platform++){
   const x=-platformSpan/2+platform*1.18;
   box(p,canopyMat,x,7.02,0,1.02,.12,13.5);
   for(const z of [-5.8,0,5.8]){
    box(p,metal,x-.43,5.95,z,.07,2.0,.07);
    box(p,metal,x+.43,5.95,z,.07,2.0,.07);
   }
  }
  const clockPole=box(p,metal,0,6.05,-8.85,.12,3.1,.12);
  const clockFace=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.08,24),signWhite);
  clockFace.rotation.x=Math.PI/2;clockFace.position.set(0,7.55,-8.85);p.add(clockFace);
  const clockCenter=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.1,12),signBlue);
  clockCenter.rotation.x=Math.PI/2;clockCenter.position.set(0,7.55,-8.91);p.add(clockCenter);
  for(const [x,y] of [[0,7.82],[.24,7.55],[0,7.28],[-.24,7.55]]){
   const mark=new THREE.Mesh(new THREE.BoxGeometry(.035,.11,.025),signBlue);mark.position.set(x,y,-8.96);p.add(mark);
  }
 }
 if(['rural','river','creek'].includes(spec.kind)){
  if(spec.kind!=='rural')for(const s of [-1,1]){box(p,water,s*23,-.05,0,16,.1,24);box(p,stone,s*11,.25,0,.7,1.3,24)}
 }
 if(spec.kind==='heritage'){
  box(p,stone,-11,2.25,0,5.5,4.5,19);for(let j=-7;j<=7;j+=3)arch(p,-8.1,2.4,j);
  gabledRoof(p,-11,5,0,6.6,20);box(p,stone,-11,5.2,0,4,7.6,4);
  const spire=new THREE.Mesh(cone,tileRed);spire.position.set(-11,10.2,0);spire.rotation.y=Math.PI/4;spire.scale.set(3,3.5,3);p.add(spire);
  for(let z=-8;z<9;z+=2)box(p,cream,-8.3,3.5,z,.15,.15,1.4);
 }
 if(spec.kind==='terminal'||spec.kind==='terminus'){
  const z=-10;box(p,cream,0,14.9,z,20,.5,23);
  for(const x of [-9,9])for(const zz of [-10,-3,4,10])box(p,metal,x,7.35,zz,.34,14.7,.34);
  for(let zz=-11;zz<12;zz+=3)box(p,metal,0,14.5,zz,20,.35,.22);
  box(p,cream,-14,4.5,0,5,9,22);for(let y=2;y<8;y+=2)for(let z=-9;z<10;z+=2)box(p,dark,-11.45,y,z,.08,1.35,1.3);
 }
 if(spec.kind==='depot'||spec.kind==='industrial'){box(p,stone,13,2.8,0,6,5.5,21);gabledRoof(p,13,6,0,7,22);for(let z=-8;z<9;z+=4)box(p,dark,9.95,2.2,z,.1,3,2.8);box(p,stone,17,6,6,1,12,1)}
 if(spec.kind==='coast'){box(p,water,23,-.05,0,21,.1,24);box(p,stone,13,.5,0,1,1.1,24);}
 if(spec.kind==='oldcity'||spec.kind==='town'){for(let z=-8;z<10;z+=6){box(p,cream,-12,2.7,z,4.2,5.4,5);for(let y=1.5;y<5;y+=1.6)box(p,dark,-9.85,y,z,.1,.9,2);box(p,tileRed,-12,5.5,z,4.5,.3,5.3)}}
 if(spec.kind==='modern'){box(p,cream,-9.4,6.1,0,3.2,.45,24);for(let z=-10;z<12;z+=4)box(p,metal,-10,3.1,z,.18,6.2,.18)}
 return p;
}

