import * as THREE from 'three';
function canvasTexture(kind){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;const c=canvas.getContext('2d');
 let seed=77;const r=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const bases={roof:'#a8a8a3',plaster:'#beb3a0',concrete:'#88857b',ground:'#706a58',fabric:'#d8d0be',wood:'#8b7057',leaf:'#657849',paint:'#e2ddd2'};
 c.fillStyle=bases[kind];c.fillRect(0,0,512,512);
 for(let i=0;i<24000;i++){let v= r()>.5?255:0;c.fillStyle='rgba('+v+','+v+','+v+','+(r()*.13)+')';c.fillRect(r()*512,r()*512,1+r()*4,1+r()*3)}
 if(kind==='roof'){for(let i=0;i<512;i+=24){c.fillStyle='#666862';c.fillRect(i,0,2,512);c.fillStyle='#d5d4cf';c.fillRect(i+2,0,3,512)}for(let y=0;y<512;y+=126){c.fillStyle='#73736b';c.fillRect(0,y,512,3)}}
 if(kind==='plaster'||kind==='concrete'||kind==='paint'){for(let i=0;i<140;i++){let x=r()*512,y=r()*512;const g=c.createRadialGradient(x,y,0,x,y,12+r()*55);g.addColorStop(0,'rgba(68,51,30,.17)');g.addColorStop(1,'rgba(68,51,30,0)');c.fillStyle=g;c.fillRect(0,0,512,512)}}
 if(kind==='ground'){for(let i=0;i<1800;i++){let x=r()*512,y=r()*512;c.fillStyle=r()>.5?'#8c8572':'#49483e';c.fillRect(x,y,2+r()*8,2+r()*5)}}
 if(kind==='fabric'){for(let y=0;y<512;y+=6){c.fillStyle='rgba(0,0,0,.06)';c.fillRect(0,y,512,1)}}
 const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
export function enhanceMaterials(mats){
 for(const [key,kind] of Object.entries({steel:'roof',cream:'paint',purple:'paint',blue:'paint',concrete:'concrete',ground:'ground',wood:'wood',green:'leaf',pants:'fabric'})){const m=mats[key];m.map=canvasTexture(kind);m.bumpMap=m.map;m.bumpScale=key==='steel'?.022:.035;m.needsUpdate=true}
 const plaster=canvasTexture('plaster'), fabric=canvasTexture('fabric');
 return {plaster,fabric};
}
export function makeEnvironment(renderer,scene){
 const room=new THREE.Scene();room.background=new THREE.Color(0xaac0d2);
 const panel=(color,x,y,z,sx,sy,sz)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),new THREE.MeshBasicMaterial({color}));m.position.set(x,y,z);room.add(m)};
 panel(0xffecd1,-5,4,-4,3,2,.1);panel(0xffffff,0,7,0,12,.1,12);panel(0x6c5944,0,-5,0,15,.1,15);panel(0x7892ac,6,0,0,.1,8,12);
 const pmrem=new THREE.PMREMGenerator(renderer);const env=pmrem.fromScene(room,.05);scene.environment=env.texture;scene.environmentIntensity=.75;room.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});pmrem.dispose();
}
